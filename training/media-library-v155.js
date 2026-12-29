/* Gym Club V155 — media coverage and coach editing over the existing protected catalog. */
export const VIDEO_LIMIT=50*1024*1024;
export const VIDEO_TYPES=['video/mp4','video/webm','video/quicktime'];
export const normalizeMediaText=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
import {hasExerciseVideo,hasOwnExerciseVideo,exerciseVideoSource,closeExerciseVideo} from './exercise-reference-v159.js?v=17000';
export {hasExerciseVideo};
export function mediaCoverage(exercises,coverIds){
 const total=exercises.length,video=exercises.filter(hasExerciseVideo).length;
 const cover=coverIds instanceof Set?exercises.filter(x=>coverIds.has(x.id)).length:null;
 const complete=cover!==null?exercises.filter(x=>coverIds.has(x.id)&&hasExerciseVideo(x)).length:null;
 return {total,video,cover,complete,pending:complete===null?null:total-complete};
}
export function filterMediaExercises(exercises,{query='',muscle='',equipment='',media='all',coverIds=null}={}){
 const terms=normalizeMediaText(query).split(/\s+/).filter(Boolean);
 return exercises.filter(x=>{
  const hay=normalizeMediaText([x.name,x.muscle,x.equipment].join(' ')),video=hasExerciseVideo(x),cover=coverIds instanceof Set?coverIds.has(x.id):null;
  if(!terms.every(term=>hay.includes(term))||(muscle&&x.muscle!==muscle)||(equipment&&x.equipment!==equipment))return false;
  if(media==='video')return video;
  if(media==='own')return hasOwnExerciseVideo(x);
  if(media==='reference')return exerciseVideoSource(x)==='reference';
  if(media==='no-video')return !video;
  if(media==='cover')return cover===true;
  if(media==='no-cover')return cover===false;
  if(media==='complete')return video&&cover===true;
  if(media==='pending')return !video||cover===false;
  return true;
 }).sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'pt-BR',{sensitivity:'base'}));
}
export function validateExerciseVideo(file){
 if(!file||!VIDEO_TYPES.includes(file.type)||!Number.isFinite(file.size)||file.size<=0||file.size>VIDEO_LIMIT)throw Error('Escolha um vídeo MP4, WebM ou MOV de até 50 MB.');
 return ({'video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'})[file.type];
}
// Read identifiers only; image bodies are loaded after the user expands one exercise.
export async function fetchCoverIds(db,run,exercises){
 const ids=[...new Set(exercises.map(x=>x.id).filter(Boolean))],result=new Set();
 for(let i=0;i<ids.length;i+=100){
  const scope=ids.slice(i,i+100);
  const rows=await run(db.from('gc_exercise_covers').select('exercise_id').in('exercise_id',scope));
  if(!Array.isArray(rows))throw Error('Não foi possível verificar as imagens.');
  for(const row of rows)if(scope.includes(row.exercise_id))result.add(row.exercise_id);
 }
 return result;
}
export async function attachExerciseVideo({db,user,exercise,file,makeId=()=>crypto.randomUUID()}){
 const ext=validateExerciseVideo(file);
 if(!user?.id||!exercise?.id)throw Error('Exercício ou acesso inválido.');
 const previous=exercise.video_path??null,path=user.id+'/'+makeId()+'.'+ext;
 const storage=db.storage.from('gr6-exercise-videos');
 const upload=await storage.upload(path,file,{contentType:file.type,upsert:false});
 if(upload.error)throw Error(upload.error.message||'Falha ao enviar o vídeo.');
 // Compare the original pointer before updating; no old asset is overwritten or deleted.
 const update=()=>{let query=db.from('gr6_exercises').update({video_path:path}).eq('id',exercise.id);query=previous===null?query.is('video_path',null):query.eq('video_path',previous);return query.select('id,video_path').maybeSingle()};
 let response;
 try{response=await update()}catch{}
 if(response?.data?.id===exercise.id&&response.data.video_path===path&&!response.error)return path;
 // On an uncertain network outcome, verify the reference before declaring failure.
 let current;
 try{current=await db.from('gr6_exercises').select('id,video_path').eq('id',exercise.id).maybeSingle()}catch{}
 if(!current?.error&&current?.data?.id===exercise.id&&current.data.video_path===path)return path;
 // Only clean this newly uploaded file when the update definitively matched no row.
 // Ambiguous writes retain it rather than risk breaking a committed reference.
 if(response&&!response.error&&!response.data&&current?.data?.id===exercise.id&&current.data.video_path!==path){
  try{await storage.remove([path])}catch{}
  throw Error('O vídeo foi alterado em outra sessão. Reabra a biblioteca e tente novamente.');
 }
 throw Error('Não foi possível confirmar o vínculo do vídeo. Reabra a biblioteca e confira antes de tentar novamente.');
}
export async function renderMediaLibrary({root,db,run,el,btn,field,sel,ex,coach,user,video,loadCover,saveCover,compressCover,frameFromVideo,openPlayExercise}){
 root.classList.add('gc155-library');
 const create=(tag,text,parent=root,cls)=>{const n=el(tag,text,parent);if(cls)n.className=cls;return n};
 const action=(parent,text,fn,cls)=>{const b=btn(parent,text,fn);b.type='button';if(cls)b.className=cls;return b};
 const metrics=create('div',null,root,'gc155-metrics'),metricNodes={};
 for(const [key,label] of [['total','Exercícios'],['video','Com vídeo'],['own','Vídeos próprios'],['reference','Referências externas'],['cover','Com imagem offline'],['pending','Mídia pendente']]){
  const metric=create('div',null,metrics,'gc155-metric');metricNodes[key]=create('strong','—',metric);create('span',label,metric);
 }
 const filterBox=create('div',null,root,'gc155-filter-box');
 const searchBox=create('div',null,filterBox,'exercise-search');
 const magnifier=document.createElementNS('http://www.w3.org/2000/svg','svg');magnifier.setAttribute('viewBox','0 0 24 24');magnifier.setAttribute('aria-hidden','true');
 const circle=document.createElementNS(magnifier.namespaceURI,'circle');circle.setAttribute('cx','10.5');circle.setAttribute('cy','10.5');circle.setAttribute('r','6.5');
 const handle=document.createElementNS(magnifier.namespaceURI,'path');handle.setAttribute('d','M16 16l5 5');magnifier.append(circle,handle);searchBox.append(magnifier);
 const search=create('input',null,searchBox);search.type='search';search.placeholder='Pesquisar exercício...';search.setAttribute('aria-label','Pesquisar por nome, músculo ou equipamento');
 const filters=create('div',null,filterBox,'gc155-filters');
 const options=key=>[['','Todos'],...[...new Set(ex.map(x=>x[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR')).map(v=>[v,v])];
 function pick(label,opts){const p=create('div',null,filters);const n=sel(p,label,opts);n.setAttribute('aria-label',label);return n}
 const muscle=pick('Músculo',options('muscle')),equipment=pick('Equipamento',options('equipment')),media=pick('Mídia',[['all','Todas'],['video','Com vídeo'],['own','Vídeos próprios'],['reference','Referências externas'],['no-video','Sem vídeo'],['cover','Com imagem offline'],['no-cover','Sem imagem offline'],['complete','Vídeo e imagem'],['pending','Mídia pendente']]);
 const results=create('div',null,root,'gc155-results');
 const resultLabel=create('strong','',results);
 const status=create('small','Verificando imagens offline…',results);status.setAttribute('role','status');
 const list=create('div',null,root,'gc155-grid');
 const more=action(root,'Carregar mais exercícios',()=>{limit+=24;draw()},'gc155-more');
 let covers=null,limit=24,coverError=false;
 function updateMetrics(){const m=mediaCoverage(ex,covers);for(const key of Object.keys(metricNodes))metricNodes[key].textContent=key==='own'?ex.filter(hasOwnExerciseVideo).length.toLocaleString('pt-BR'):key==='reference'?ex.filter(x=>exerciseVideoSource(x)==='reference').length.toLocaleString('pt-BR'):m[key]===null?'—':m[key].toLocaleString('pt-BR')}
 function mediaOptions(){for(const o of media.options)if(['cover','no-cover','complete','pending'].includes(o.value))o.disabled=covers===null;if(media.selectedOptions[0]?.disabled)media.value='all'}
 function refreshAfterChange(id,message){updateMetrics();draw();const target=[...list.querySelectorAll('details.gc155-exercise')].find(n=>n.dataset.exerciseId===String(id));if(target)target.open=true;if(message)status.textContent=message}
 function pill(parent,label,isReady){const n=create('span',label,parent,'gc155-pill');if(isReady)n.classList.add('gc155-ready');return n}
 function card(x){
  const a=create('details',null,list,'exercise-item gc155-exercise');a.dataset.exerciseId=String(x.id);
  const summary=create('summary',null,a,'gc155-summary');
  const copy=create('div',null,summary,'gc155-copy');create('strong',x.name||'Exercício',copy);
  create('small',[x.muscle,x.equipment].filter(Boolean).join(' · ')||'Sem classificação',copy);
  const badges=create('div',null,summary,'gc155-badges');
  const source=exerciseVideoSource(x);
  const videoBadge=pill(badges,source==='own'?'Vídeo próprio':source==='reference'?'Vídeo de referência':'Sem vídeo',hasExerciseVideo(x));
  if(source==='reference')videoBadge.classList.add('gc159-reference-pill');
  const imageBadge=pill(badges,covers===null?'Imagem não verificada':covers.has(x.id)?'Imagem offline':'Sem imagem',covers?.has(x.id));
  const body=create('div',null,a,'gc155-body'),preview=create('div',null,body,'gc155-preview');
  const instructions=create('p',x.instructions||'Sem instruções cadastradas.',body,'gc155-instructions');
  const buttons=create('div',null,body,'gc155-buttons');
  const watch=action(buttons,'Assistir vídeo',()=>video(body,x));watch.hidden=!hasExerciseVideo(x);watch.classList.add('gc160-watch');
  const play=coach&&openPlayExercise?action(buttons,'Usar no Gym Club Play',()=>openPlayExercise(x)):null;
  if(play)play.hidden=!hasOwnExerciseVideo(x);
  function paint(image,known=true){
   preview.replaceChildren();
   if(image){const im=create('img',null,preview,'gc14-exercise-cover');im.src=image;im.alt='Referência de '+x.name;im.loading='lazy';}
   else create('small',known?'Nenhuma imagem cadastrada.':'Não foi possível carregar a imagem.',preview);
  }
  let loaded=false;a.addEventListener('toggle',async()=>{if(a.open&&!loaded){loaded=true;preview.replaceChildren();create('small','Carregando imagem…',preview);const image=await loadCover(db,run,x.id);if(a.isConnected&&a.open){paint(image,!!image||(covers instanceof Set&&!covers.has(x.id)));if(!image&&(covers===null||covers.has(x.id)))loaded=false}else{loaded=false}}else if(!a.open){closeExerciseVideo(body)}});
  if(!coach)return;
  const edit=create('details',null,body,'gc155-edit');
  create('summary','Gerenciar mídia',edit);
  const videoBox=create('div',null,edit,'gc155-edit-part');
  const videoLabel=create('strong','Vídeo de execução',videoBox),file=field(videoBox,'Selecionar vídeo até 50 MB','file');file.accept=VIDEO_TYPES.join(',');file.setAttribute('aria-label','Selecionar vídeo de '+x.name);
  if(source==='reference')create('small','O vídeo de referência será substituído automaticamente quando você enviar o seu.',videoBox);
  const upload=action(videoBox,hasOwnExerciseVideo(x)?'Substituir vídeo':source==='reference'?'Enviar meu vídeo':'Salvar vídeo',async()=>{
   if(!coach)throw Error('Ação restrita ao treinador.');validateExerciseVideo(file.files[0]);
   if(hasOwnExerciseVideo(x)&&!confirm('Substituir o vídeo deste exercício? O vídeo anterior permanecerá disponível para aulas que já o reutilizam.'))return;
   const path=await attachExerciseVideo({db,user,exercise:x,file:file.files[0]});
   x.video_path=path;file.value='';refreshAfterChange(x.id,'Vídeo salvo no exercício.');
  },'gc155-primary');
  const coverBox=create('div',null,edit,'gc155-edit-part');create('strong','Imagem do exercício (offline)',coverBox);
  const photo=field(coverBox,'Selecionar imagem','file');photo.accept='image/jpeg,image/png,image/webp';photo.setAttribute('aria-label','Selecionar imagem de '+x.name);
  action(coverBox,'Salvar imagem',async()=>{
   if(!coach)throw Error('Ação restrita ao treinador.');const img=await compressCover(photo.files[0]);
   await saveCover(db,run,x.id,img);paint(img);photo.value='';if(covers)covers.add(x.id);else await refreshCoverStatus();refreshAfterChange(x.id,'Imagem offline salva.');
  },'gc155-primary');
  if(hasOwnExerciseVideo(x))action(coverBox,'Extrair imagem do vídeo',async()=>{
   const signed=await run(db.storage.from('gr6-exercise-videos').createSignedUrl(x.video_path,600));
   const img=await frameFromVideo(signed.signedUrl);if(!img)throw Error('Não foi possível extrair uma imagem. Envie uma foto manualmente.');
   if(!a.isConnected)return;paint(img);
   if(confirm('Salvar este quadro como referência offline do exercício?')){await saveCover(db,run,x.id,img);if(covers)covers.add(x.id);else await refreshCoverStatus();refreshAfterChange(x.id,'Imagem offline salva.')}else{loaded=false;paint(await loadCover(db,run,x.id))}
  });
 }
 function draw(){
  if(!root.isConnected)return;
  for(const v of list.querySelectorAll('video'))v.pause();
  list.replaceChildren();
  const matches=filterMediaExercises(ex,{query:search.value,muscle:muscle.value,equipment:equipment.value,media:media.value,coverIds:covers});
  resultLabel.textContent=matches.length+' exercício(s) · '+Math.min(limit,matches.length)+' exibidos';
  for(const x of matches.slice(0,limit))card(x);
  if(!matches.length)create('p','Nenhum exercício encontrado. Ajuste os filtros.',list,'gc155-empty');
  more.hidden=matches.length<=limit;
 }
 function change(){limit=24;draw()}
 search.oninput=muscle.onchange=equipment.onchange=media.onchange=change;
 action(filterBox,'Limpar filtros',()=>{search.value=muscle.value=equipment.value='';media.value='all';change()},'gc155-clear');
 async function refreshCoverStatus(){
  status.textContent='Verificando imagens offline…';
  try{covers=await fetchCoverIds(db,run,ex);coverError=false;status.textContent='Imagens verificadas no catálogo.'}
  catch{covers=null;coverError=true;status.textContent='Imagens offline: status indisponível. Tente novamente.'}
  if(root.isConnected){retry.hidden=!coverError;mediaOptions();updateMetrics();draw()}
 }
 const retry=action(results,'Atualizar imagens',refreshCoverStatus);retry.hidden=true;
 updateMetrics();mediaOptions();draw();await refreshCoverStatus();
}
