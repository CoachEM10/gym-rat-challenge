/* V160 — preserve exercise identities and protected coach uploads. */
import {EXERCISE_VIDEO_CATALOG} from './exercise-video-catalog-v159.js?v=17300';
const normalized=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g,' ');
const index=new Map(Object.entries(EXERCISE_VIDEO_CATALOG).map(([key,value])=>[normalized(key),value]));
const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{11}$/.test(id);
export const hasOwnExerciseVideo=exercise=>typeof exercise?.video_path==='string'&&!!exercise.video_path.trim();
export function exerciseReference(exercise){
 if(!exercise?.name||!exercise?.equipment)return null;
 const item=index.get(normalized(exercise.name+'|'+exercise.equipment));
 return item&&validId(item.id)?item:null;
}
export function exerciseVideoSource(exercise){return hasOwnExerciseVideo(exercise)?'own':exerciseReference(exercise)?'reference':'none'}
export const hasExerciseVideo=exercise=>exerciseVideoSource(exercise)!=='none';
export const exerciseReviewKey=exercise=>hasOwnExerciseVideo(exercise)?'own:'+exercise.video_path:exerciseReference(exercise)?'reference:'+exerciseReference(exercise).id:null;
/* The public thumbnail is only used when the matched reference is the actual
 * video source. Private uploads keep their own covers and signed access. */
export function exerciseThumbnailURL(exercise){
 if(exerciseVideoSource(exercise)!=='reference')return null;
 return 'https://i.ytimg.com/vi/'+exerciseReference(exercise).id+'/hqdefault.jpg';
}
export function mountExerciseCover(host,{exercise,el,btn,onPlay,loadCover,loadOwnFrame,doc=document}){
 if(!hasExerciseVideo(exercise))return null;
 const button=btn(host,'',onPlay);button.type='button';button.className='gc160-watch gc195-cover';
 button.setAttribute('aria-label','Assistir vídeo de '+exercise.name);
 const img=el('img',null,button);img.alt='';img.hidden=true;img.loading='eager';img.decoding='async';img.referrerPolicy='no-referrer';
 const play=el('span','▶',button);play.className='gc195-play';play.setAttribute('aria-hidden','true');
 const caption=el('span','Assistir vídeo',button);caption.className='gc195-cover-caption';
 img.onload=()=>{img.hidden=false};img.onerror=()=>{img.hidden=true;img.removeAttribute('src')};
 const show=src=>{if(src&&button.isConnected)img.src=src};
 const load=async()=>{try{const stored=await loadCover?.(exercise.id);if(!button.isConnected)return;if(stored){show(stored);return}const thumbnail=exerciseThumbnailURL(exercise);if(thumbnail){show(thumbnail);return}if(hasOwnExerciseVideo(exercise)&&loadOwnFrame)show(await loadOwnFrame(exercise))}catch{/* the real play button is usable without a cover */}};
 const Observer=doc.defaultView?.IntersectionObserver;
 if(Observer){const observer=new Observer(entries=>{if(!entries.some(x=>x.isIntersecting))return;observer.disconnect();load()},{rootMargin:'180px'});observer.observe(button)}
 else queueMicrotask(load);
 return button;
}
export function exerciseSearchURL(exercise){
 const query=[exercise?.name,exercise?.equipment,'execução exercício português Brasil'].filter(Boolean).join(' ');
 return 'https://www.youtube.com/results?search_query='+encodeURIComponent(query);
}
export function exerciseEmbedURL(ref,origin){
 const query=new URLSearchParams({rel:'0',playsinline:'1',hl:'pt-BR',cc_lang_pref:'pt',enablejsapi:'1'});
 if(origin&&/^https?:\/\//.test(origin))query.set('origin',origin);
 if(Number.isInteger(ref.start)&&ref.start>0)query.set('start',String(ref.start));
 return 'https://www.youtube-nocookie.com/embed/'+ref.id+'?'+query;
}
const cleanups=new WeakMap();
export function closeExerciseVideo(host){
 for(const player of host.querySelectorAll(':scope > .gc159-video, :scope > video.gc-exercise-player')){
  cleanups.get(player)?.();cleanups.delete(player);
  for(const media of player.querySelectorAll('video'))media.pause();
  if(player.tagName==='VIDEO')player.pause();
  player.remove();
 }
}
// Load the documented IFrame API only on demand. The normal iframe and direct
// link remain usable if extensions or networks block the optional API script.
let youtubeAPI;
function loadYoutubeAPI(doc){
 const win=doc.defaultView;
 if(!win||!doc.head)return Promise.resolve(null);
 if(win.YT?.Player)return Promise.resolve(win.YT);
 if(youtubeAPI)return youtubeAPI;
 youtubeAPI=new Promise(resolve=>{
  let settled=false;
  const script=doc.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;
  const prior=win.onYouTubeIframeAPIReady;
  const done=api=>{if(settled)return;settled=true;win.clearTimeout(timer);resolve(api)};
  const timer=win.setTimeout(()=>done(null),8000);
  win.onYouTubeIframeAPIReady=()=>{try{prior?.()}finally{done(win.YT?.Player?win.YT:null)}};
  script.onerror=()=>done(null);doc.head.append(script);
 });
 youtubeAPI.then(api=>{if(!api)youtubeAPI=undefined});
 return youtubeAPI;
}
export async function renderExerciseVideo({host,exercise,db,run,doc=document,apiLoader=loadYoutubeAPI,allowSearch=true}){
 if(!hasExerciseVideo(exercise))return;
 const source=exerciseVideoSource(exercise),ref=exerciseReference(exercise);
 closeExerciseVideo(host);
 const panel=doc.createElement('div');panel.className='gc159-video';
 const make=(tag,text,parent=panel,cls)=>{const n=doc.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;parent.append(n);return n};
 const button=(text,action,parent=panel)=>{const n=make('button',text,parent);n.type='button';n.onclick=action;return n};
 const anchor=(text,url,parent=panel)=>{const n=make('a',text,parent,'gc159-external');n.href=url;n.target='_blank';n.rel='noopener noreferrer';return n};
 const header=make('div',null,panel,'gc159-video-header');
 const caption=make('strong',source==='own'?'Vídeo do treinador':'Demonstração de execução',header);
 const close=button('Fechar',()=>closeExerciseVideo(host),header);close.setAttribute('aria-label','Fechar vídeo');
 const name=make('span',exercise.name,panel,'gc160-video-name');
 host.append(panel);
 let media=[],ytPlayer=null,generation=0,disposed=false;
 const connected=()=>!disposed&&panel.isConnected;
 function clear(){
  generation++;
  try{ytPlayer?.destroy()}catch{}ytPlayer=null;
  for(const item of media){if(item.tagName==='VIDEO')item.pause();item.remove()}media=[];
 }
 cleanups.set(panel,()=>{disposed=true;clear()});
 function add(tag,text,cls){const n=make(tag,text,panel,cls);media.push(n);return n}
 function addButton(text,action){const b=button(text,action);media.push(b);return b}
 function addLink(text,url){const a=anchor(text,url);media.push(a);return a}
 function addSearch(){if(allowSearch){addLink('Buscar outra demonstração em português',exerciseSearchURL(exercise));add('small','Confira o movimento e o equipamento antes de executar.')}else{const instructions=String(exercise.instructions||'').trim();if(instructions)add('p',instructions,'gc165-instructions');add('small','Se não houver uma demonstração disponível, confirme a execução com seu treinador.')}}
 function external(item,isAlternative=false,fromOwn=false){
  clear();caption.textContent='Demonstração de execução';
  const token=generation;
  if(fromOwn){add('small','Vídeo do treinador indisponível. Mostrando uma referência do mesmo exercício.','gc160-video-status');addButton('Tentar vídeo do treinador novamente',own);}
  if(doc.defaultView?.navigator?.onLine===false){
   add('small','Você está sem internet. Consulte as orientações do treinador e a imagem, se estiver disponível.','gc160-video-status');const instructions=String(exercise.instructions||'').trim();if(instructions)add('p',instructions,'gc165-instructions');addButton('Tentar novamente',()=>external(item,isAlternative,fromOwn));return;
  }
  const frame=add('iframe',null,'gc159-youtube');frame.title='Demonstração: '+exercise.name;
  frame.src=exerciseEmbedURL(item,doc.defaultView?.location?.origin);frame.allow='accelerometer; autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  const attribution=add('small','Referência externa · '+item.source+' · requer internet.');
  const status=add('small','Se a reprodução não abrir aqui, use o link abaixo.','gc160-video-status');status.setAttribute('role','status');
  const url='https://www.youtube.com/watch?v='+item.id+(item.start?'&t='+item.start+'s':'');
  addLink('Abrir no YouTube',url);
  if(!isAlternative&&validId(item.alternative?.id))addButton('Ver outra demonstração',()=>external(item.alternative,true,fromOwn));
  addSearch();
  add('small','Siga a prescrição e as orientações do seu treinador.');
  addButton('Tentar carregar novamente',()=>external(item,isAlternative,fromOwn));
  function failure(){
   if(!connected()||token!==generation)return;
   status.textContent='Este vídeo não pôde ser reproduzido aqui. Abra no YouTube ou escolha outra demonstração.';
   status.className='gc160-video-status gc160-video-error';
   if(!allowSearch&&!isAlternative&&validId(item.alternative?.id)){external(item.alternative,true,fromOwn);return;}
  }
  frame.addEventListener?.('error',failure,{once:true});
  Promise.resolve().then(()=>apiLoader(doc)).then(api=>{
   if(!connected()||token!==generation||!api?.Player)return;
   try{ytPlayer=new api.Player(frame,{events:{onReady:()=>{if(connected()&&token===generation)status.textContent='Se o vídeo não iniciar, toque em reproduzir.'},onError:failure}})}catch{}
  }).catch(()=>{});
 }
 async function own(){
  clear();caption.textContent='Vídeo do treinador';
  const token=generation;
  const loading=add('small','Carregando vídeo…','gc160-video-status');loading.setAttribute('role','status');
  let failed=false;
  function failure(){
   if(failed||!connected()||token!==generation)return;
   failed=true;
   if(ref){external(ref,false,true);return}
   clear();
   add('small','Não foi possível reproduzir o vídeo do treinador.','gc160-video-status gc160-video-error');
   addButton('Tentar novamente',own);addSearch();
  }
  try{
   const data=await run(db.storage.from('gr6-exercise-videos').createSignedUrl(exercise.video_path,600));
   if(!connected()||token!==generation)return;
   if(!data?.signedUrl){failure();return}
   loading.remove();const player=add('video',null,'gc-exercise-player');player.controls=true;player.playsInline=true;player.preload='metadata';
   player.addEventListener?.('error',failure,{once:true});player.src=data.signedUrl;
   await player.play().catch(error=>{if(error?.name==='NotSupportedError')failure()});
  }catch{failure()}
 }
 if(source==='own')await own();else external(ref);
 if(connected())panel.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
