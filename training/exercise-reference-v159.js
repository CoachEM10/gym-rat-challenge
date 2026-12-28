/* V159 — the coach's protected upload always takes precedence over a public reference. */
import {EXERCISE_VIDEO_CATALOG} from './exercise-video-catalog-v159.js?v=15900';
const normalized=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g,' ');
const index=new Map(Object.entries(EXERCISE_VIDEO_CATALOG).map(([key,value])=>[normalized(key),value]));
export const hasOwnExerciseVideo=exercise=>typeof exercise?.video_path==='string'&&!!exercise.video_path.trim();
export function exerciseReference(exercise){
 if(!exercise?.name||!exercise?.equipment)return null;
 const item=index.get(normalized(exercise.name+'|'+exercise.equipment));
 return item&&/^[A-Za-z0-9_-]{11}$/.test(item.id)?item:null;
}
export function exerciseVideoSource(exercise){return hasOwnExerciseVideo(exercise)?'own':exerciseReference(exercise)?'reference':'none'}
export const hasExerciseVideo=exercise=>exerciseVideoSource(exercise)!=='none';
export function closeExerciseVideo(host){
 for(const player of host.querySelectorAll(':scope > .gc159-video, :scope > video.gc-exercise-player')){
  for(const media of player.querySelectorAll('video'))media.pause();
  if(player.tagName==='VIDEO')player.pause();
  player.remove();
 }
}
export async function renderExerciseVideo({host,exercise,db,run,doc=document}){
 if(!hasExerciseVideo(exercise))return;
 const source=exerciseVideoSource(exercise),ref=exerciseReference(exercise);
 closeExerciseVideo(host);
 const panel=doc.createElement('div');panel.className='gc159-video';
 const header=doc.createElement('div');header.className='gc159-video-header';panel.append(header);
 const caption=doc.createElement('strong');caption.textContent=source==='own'?'Vídeo do treinador':'Demonstração provisória';header.append(caption);
 const close=doc.createElement('button');close.type='button';close.textContent='Fechar';close.setAttribute('aria-label','Fechar vídeo');close.onclick=()=>closeExerciseVideo(host);header.append(close);
 host.append(panel);
 if(source==='own'){
  const loading=doc.createElement('small');loading.textContent='Carregando vídeo…';panel.append(loading);
  try{
   const data=await run(db.storage.from('gr6-exercise-videos').createSignedUrl(exercise.video_path,600));
   if(!panel.isConnected)return;
   loading.remove();const player=doc.createElement('video');player.className='gc-exercise-player';player.controls=true;player.playsInline=true;player.src=data.signedUrl;panel.append(player);await player.play().catch(()=>{});
  }catch{if(panel.isConnected)loading.textContent='Não foi possível carregar o vídeo. Feche e tente novamente.'}
 }else{
  const iframe=doc.createElement('iframe');iframe.className='gc159-youtube';iframe.title='Demonstração: '+exercise.name;iframe.src='https://www.youtube-nocookie.com/embed/'+ref.id+'?rel=0&playsinline=1';iframe.allow='encrypted-media; fullscreen; picture-in-picture';iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';panel.append(iframe);
  const attribution=doc.createElement('small');attribution.textContent='Referência externa · '+ref.source+' · requer internet.';panel.append(attribution);
  const link=doc.createElement('a');link.href='https://www.youtube.com/watch?v='+ref.id;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Abrir no YouTube';link.className='gc159-external';panel.append(link);
  const hint=doc.createElement('small');hint.textContent='Siga a prescrição e as orientações do seu treinador.';panel.append(hint);
 }
 if(panel.isConnected)panel.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
