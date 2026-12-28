/* Gym Club — first-access guided presentation (V158).
   The real coach portrait is supplied by the Gym Club owner.
   Audio is intentionally not synthesized: fill the file and cue timings after the
   owner's real recording has been approved. */
export const WELCOME_REVISION='158';
export const WELCOME_META='gc_welcome_v158_seen';
export const WELCOME_AVATAR='/training/welcome-coach-v158.png?v=15800';
export const WELCOME_MEDIA=Object.freeze({
 student:{src:null,cues:[]},
 coach:{src:null,cues:[]}
});
export const WELCOME_STEPS=Object.freeze({
 student:[
  {title:'Boas-vindas ao Gym Club',text:'Vamos lá, meus atletas! Bem-vindos ao Gym Club. Aqui você vai ter tudo o que precisa para acompanhar seu treino e a sua evolução.',items:[]},
  {title:'Seu treino, do seu jeito',text:'Na área de treino, você encontra sua ficha, as séries, repetições, descansos e orientações de execução. Registre suas cargas e acompanhe seu progresso.',items:['Ficha de treino','Registro de carga','Vídeos de execução']},
  {title:'Acompanhe sua evolução',text:'Na área de saúde, acompanhe as avaliações, os check-ins e, quando disponibilizado pelo profissional, seu plano alimentar. Tudo organizado para você.',items:['Avaliações','Acompanhamento','Plano alimentar']},
  {title:'Gym Club Play e desafios',text:'No Gym Club Play, você encontra aulas e treinos guiados. No desafio, acompanhe suas metas, conquistas e o ranking, quando estiver participando.',items:['Aulas guiadas','Metas e conquistas','Ranking']},
  {title:'Seu treinador, mais perto',text:'Use as mensagens para falar com seu treinador. Agora, vamos juntos em busca da sua melhor versão. Disciplina constrói lendas!',items:['Mensagens','Feedbacks']}
 ],
 coach:[
  {title:'Boas-vindas ao Gym Club',text:'Organize sua rotina profissional e acompanhe cada atleta em uma única plataforma.',items:[]},
  {title:'Alunos e prescrição',text:'Gerencie seus alunos, monte treinos, consulte a biblioteca de exercícios e organize a periodização.',items:['Alunos','Treino','Periodização']},
  {title:'Avaliação e nutrição',text:'Organize anamnese, avaliações, evolução e os planos alimentares dentro das atribuições do profissional.',items:['Anamnese','Avaliações','Nutrição']},
  {title:'Acompanhamento e gestão',text:'Acompanhe check-ins e feedbacks, utilize as mensagens e organize sua gestão. O Gym Club Play também permite organizar aulas e treinos guiados.',items:['Feedbacks','Gestão','Gym Club Play']},
  {title:'Vamos para cima!',text:'Seu trabalho, seus alunos e sua evolução em um só lugar. Disciplina constrói lendas!',items:[]}
 ]
});
const roleOf=coach=>coach?'coach':'student';
export const welcomeKey=(id,coach)=>'gc-welcome:'+WELCOME_REVISION+':'+roleOf(coach)+':'+id;
export function hasSeenWelcome(user,coach,storage){
 if(!user?.id)return true;
 const role=roleOf(coach);
 if(user.user_metadata?.[WELCOME_META]?.[role]===true)return true;
 try{return storage?.getItem(welcomeKey(user.id,coach))==='1'}catch{return false}
}
// The marker is display preference only, not authorization. Local storage is a
// network-failure fallback; user metadata preserves completion across devices.
export function rememberWelcome(user,coach,{storage,auth}={}){
 if(!user?.id)return Promise.resolve(false);
 const role=roleOf(coach);
 try{storage?.setItem(welcomeKey(user.id,coach),'1')}catch{}
 if(user.user_metadata?.[WELCOME_META]?.[role]===true)return Promise.resolve(true);
 const existing=user.user_metadata?.[WELCOME_META];
 const flags={student:existing?.student===true,coach:existing?.coach===true,[role]:true};
 if(!auth?.updateUser)return Promise.resolve(false);
 return Promise.resolve().then(()=>auth.updateUser({data:{[WELCOME_META]:flags}})).then(r=>{
  if(r?.error)return false;
  return true;
 }).catch(()=>false);
}
export function validWelcomeMedia(media,steps){
 return !!media&&typeof media.src==='string'&&/^\/training\/[a-z0-9-]+\.(mp3|wav)(\?v=\d+)?$/i.test(media.src)&&Array.isArray(media.cues)&&media.cues.length===steps.length&&media.cues[0]===0&&media.cues.every((n,i)=>Number.isFinite(n)&&n>=0&&(!i||n>media.cues[i-1]));
}
export function welcomeChapterAt(cues,seconds){
 let chapter=0;
 for(let i=1;i<cues.length;i++){if(seconds>=cues[i])chapter=i;else break}
 return chapter;
}
// Auto opening must never interrupt the app's own narrated entrance.
export function afterAppEntrance(callback,win=window){
 let doc;
 try{doc=win.parent!==win?win.parent.document:win.document}catch{doc=win.document}
 if(!doc?.getElementById('gym-splash')){callback();return ()=>{}}
 let observer,timeout,done=false;
 const cancel=()=>{if(done)return;done=true;observer?.disconnect();win.clearTimeout(timeout)};
 const check=()=>{if(!doc.getElementById('gym-splash')){cancel();callback()}};
 observer=new win.MutationObserver(check);
 observer.observe(doc.body,{childList:true,subtree:true});
 timeout=win.setTimeout(cancel,20000);
 check();return cancel;
}
function getStorage(){try{return window.localStorage}catch{return null}}
function element(doc,tag,content,host,cls){
 const el=doc.createElement(tag);if(cls)el.className=cls;if(content!=null)el.textContent=content;if(host)host.append(el);return el;
}
function action(doc,label,host,handler,cls){
 const b=element(doc,'button',label,host,cls);b.type='button';b.addEventListener('click',handler);return b;
}
export function openWelcome({user,coach=false,auth,manual=false,doc=document,win=window,media=null,preview=false}={}){
 if(!preview&&!user?.id)return null;
 const existing=doc.getElementById('gc-welcome-dialog');if(existing)return existing;
 const storage=getStorage();
 if(!manual&&!preview&&hasSeenWelcome(user,coach,storage))return null;
 const role=roleOf(coach),steps=WELCOME_STEPS[role],configured=media||WELCOME_MEDIA[role],hasAudio=validWelcomeMedia(configured,steps);
 let current=0,audio=null,finished=false,started=false,playPending=false;
 const d=element(doc,'dialog',null,doc.body,'gc-welcome-dialog');d.id='gc-welcome-dialog';d.setAttribute('aria-labelledby','gc-welcome-title');d.setAttribute('aria-describedby','gc-welcome-text');
 const close=action(doc,'Pular apresentação',d,()=>finish(),'gc-welcome-skip');
 const layout=element(doc,'div',null,d,'gc-welcome-layout');
 const portrait=element(doc,'div',null,layout,'gc-welcome-portrait');
 const img=element(doc,'img',null,portrait);img.src=WELCOME_AVATAR;img.alt='Treinador do Gym Club';img.width=1080;img.height=896;img.decoding='async';
 const identity=element(doc,'div',null,portrait,'gc-welcome-identity');element(doc,'strong','GYM CLUB',identity);element(doc,'small','Disciplina constrói lendas.',identity);
 const content=element(doc,'div',null,layout,'gc-welcome-content');
 const progress=element(doc,'div',null,content,'gc-welcome-progress');progress.setAttribute('aria-label','Etapas da apresentação');
 const dots=steps.map((_,i)=>action(doc,'',progress,()=>select(i),'gc-welcome-dot'));
 dots.forEach((b,i)=>b.setAttribute('aria-label','Etapa '+(i+1)+': '+steps[i].title));
 const title=element(doc,'h2',null,content);title.id='gc-welcome-title';title.tabIndex=-1;
 const body=element(doc,'p',null,content);body.id='gc-welcome-text';body.setAttribute('aria-live','polite');
 const tags=element(doc,'ul',null,content,'gc-welcome-tags');
 const audioRow=element(doc,'div',null,content,'gc-welcome-audio');audioRow.hidden=!hasAudio;
 const listen=action(doc,'Ouvir apresentação',audioRow,toggleAudio,'gc-welcome-sound');
 const message=element(doc,'span',null,audioRow);message.setAttribute('role','status');
 const controls=element(doc,'div',null,content,'gc-welcome-controls');
 const previous=action(doc,'Voltar',controls,()=>select(current-1),'gc-welcome-back');
 const next=action(doc,'Continuar',controls,()=>current===steps.length-1?finish():select(current+1),'gc-welcome-next');
 function render(){
  const s=steps[current];title.textContent=s.title;body.textContent=s.text;
  tags.replaceChildren();s.items.forEach(t=>element(doc,'li',t,tags));tags.hidden=!s.items.length;
  dots.forEach((b,i)=>{b.setAttribute('aria-current',i===current?'step':'false');b.classList.toggle('complete',i<current)});
  previous.disabled=current===0;next.textContent=current===steps.length-1?'Começar a usar':'Continuar';
 }
 function select(i,{seek=true}={}){
  if(finished)return;current=Math.max(0,Math.min(steps.length-1,i));render();
  if(seek&&audio){try{audio.currentTime=configured.cues[current]}catch{}}
 }
 function setPlaying(playing){listen.textContent=playing?'Pausar narração':(started?'Continuar narração':'Ouvir apresentação');portrait.classList.toggle('speaking',playing)}
 function stopAudio(){if(!audio)return;try{audio.pause();audio.removeAttribute('src');audio.load()}catch{}audio=null;setPlaying(false)}
 function tryPlay(){
  if(!hasAudio||finished||playPending)return;
  try{
   if(!audio){
    audio=new win.Audio(configured.src);audio.preload='metadata';audio.volume=.9;
    audio.addEventListener('timeupdate',()=>{if(audio&&!finished){const i=welcomeChapterAt(configured.cues,audio.currentTime);if(i!==current)select(i,{seek:false})}});
    audio.addEventListener('play',()=>{if(finished)return;started=true;message.textContent='';setPlaying(true)});
    audio.addEventListener('pause',()=>setPlaying(false));
    audio.addEventListener('ended',()=>{setPlaying(false);started=false;listen.textContent='Ouvir novamente';message.textContent='Narração concluída.';select(steps.length-1,{seek:false})});
    audio.addEventListener('error',()=>{message.textContent='Áudio indisponível. Continue pela apresentação em texto.';setPlaying(false)});
    if(current)audio.currentTime=configured.cues[current];
   }else if(audio.ended){audio.currentTime=0;select(0,{seek:false})}
   playPending=true;
   Promise.resolve(audio.play()).catch(()=>{if(!finished){message.textContent='Toque em Ouvir apresentação para ativar o som.';setPlaying(false)}}).finally(()=>{playPending=false});
  }catch{playPending=false;message.textContent='Áudio indisponível. Continue pela apresentação em texto.';setPlaying(false)}
 }
 function toggleAudio(){if(audio&&!audio.paused)audio.pause();else tryPlay()}
 function onHide(){if(doc.hidden&&audio)audio.pause()}
 function finish({seen=true}={}){
  if(finished)return;finished=true;stopAudio();
  doc.removeEventListener('visibilitychange',onHide);win.removeEventListener('pagehide',onPageHide);
  if(d.open)d.close();d.remove();
  if(seen&&!preview&&hasAudio)void rememberWelcome(user,coach,{storage,auth});
 }
 function onPageHide(){finish({seen:false})}
 d.addEventListener('cancel',e=>{e.preventDefault();finish()});
 d.addEventListener('close',()=>finish());
 doc.addEventListener('visibilitychange',onHide);
 win.addEventListener('pagehide',onPageHide,{once:true});
 render();
 try{d.showModal();title.focus({preventScroll:true})}catch{finish({seen:false});return null}
 // A browser may block autoplay, and the existing app sound setting is honored.
 // Manual play remains available; reduced motion disables automatic playback.
 let sound=true;try{sound=storage?.getItem('gc-app-intro-sound')!=='0'}catch{sound=false}
 if(hasAudio&&!manual&&!preview&&sound&&!doc.hidden&&!win.matchMedia('(prefers-reduced-motion: reduce)').matches)tryPlay();
 return d;
}
export function installWelcome({user,coach,auth,nav,doc=document,win=window}){
 const replay=action(doc,'Conhecer o Gym Club',nav,()=>openWelcome({user,coach,auth,manual:true,doc,win}),'gc-welcome-replay');
 // Start the full experience only once the matching real narration has been configured.
 // This is deliberate so an incomplete text-only draft never consumes first access.
 const role=roleOf(coach),media=WELCOME_MEDIA[role];
 if(validWelcomeMedia(media,WELCOME_STEPS[role])&&!hasSeenWelcome(user,coach,getStorage())){
  afterAppEntrance(()=>openWelcome({user,coach,auth,doc,win}),win);
 }
 return replay;
}
