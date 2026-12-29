import {playVideos} from './play-references.js?v=17300';
import {extraPlayVideos} from './play-extra-videos.js?v=17300';
import {guidedModes,guidedLevels,createPlayTrainer} from './play-training.js?v=16500';
export const referenceVideos=[...playVideos,...extraPlayVideos];
export const referenceCategories=[...new Set(referenceVideos.map(v=>v.category))];
export function filterReferences({category='Todas',level='Todos',query=''}={}){
 const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const q=norm(query.trim());
 return referenceVideos.filter(v=>(category==='Todas'||v.category===category)&&(level==='Todos'||v.level===level)&&(!q||norm([v.title,v.category,v.description,v.source].join(' ')).includes(q)));
}
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export function mountPlayExtras({root,user,coach}){
 const doc=root.ownerDocument;
 const make=(tag,t,p,c)=>{const n=doc.createElement(tag);if(t!=null)n.textContent=t;if(c)n.className=c;p.append(n);return n};
 const button=(p,t,fn,c='play-secondary')=>{const b=make('button',t,p,c);b.type='button';b.onclick=fn;return b};
 const area=make('section',null,root,'gc165-play-extension play-panel');
 make('h3','Treinos guiados',area);
 make('p','Escolha seu nível e siga o relógio, em casa ou ao ar livre.',area);
 const grid=make('div',null,area,'gc165-guided-grid');
 const modal=make('dialog',null,doc.body,'gc165-dialog');modal.setAttribute('aria-label','Gym Club Play');
 const modalContent=make('div',null,modal,'gc165-dialog-content');
 const storage={get(k,fallback){try{return JSON.parse(localStorage.getItem('gc165:'+user.id+':'+k))??fallback}catch{return fallback}},set(k,v){try{localStorage.setItem('gc165:'+user.id+':'+k,JSON.stringify(v))}catch{}}};
 const trainer=createPlayTrainer({modal,modalContent,esc,ic:()=>'',storage});
 modalContent.addEventListener('click',e=>{if(e.target.closest('[data-action="close-modal"]'))modal.close()});
 modal.addEventListener('close',()=>modalContent.replaceChildren());
 for(const mode of guidedModes){
  const b=button(grid,'',()=>trainer.open(mode.id),'gc165-mode');
  make('strong',mode.title,b);make('small',mode.sub,b);make('span','›',b,'gc165-chevron');
 }
 const history=storage.get('play-guided-history',{});
 if(Object.keys(history).length)make('small',Object.values(history).filter(r=>r.complete).length+' configurações concluídas neste aparelho.',area,'gc165-local');
 make('h3','Aulas em vídeo',area,'gc165-video-heading');
 make('small',coach?referenceVideos.filter(v=>v.metadataStatus==='title-found').length+' de '+referenceVideos.length+' referências com título localizado. Áudio, reprodução e técnica ainda exigem conferência.':'Aulas complementares · referências provisórias. Siga as orientações do seu treinador.',area);
 const filter=make('div',null,area,'gc165-filters');
 function select(label,values){const lab=make('label',label,filter);const s=make('select',null,lab);values.forEach(v=>{const o=make('option',v,s);o.value=v});return s}
 const cat=select('Modalidade',['Todas',...referenceCategories]),lvl=select('Nível',['Todos',...guidedLevels]);
 const searchLabel=make('label','Pesquisar aula',filter),search=make('input',null,searchLabel);search.type='search';search.placeholder='Ex.: bike, abdômen';
 const results=make('div',null,area,'gc165-reference-list');
 let limit=6;
 function openVideo(v){
  modalContent.replaceChildren();
  const head=make('div',null,modalContent,'row between');make('h3',v.title,head);button(head,'Fechar',()=>modal.close());
  make('small',[v.level,v.duration,v.source].filter(Boolean).join(' · '),modalContent);
  make('p',v.description,modalContent);if(coach)make('small',v.metadataStatus==='title-found'?'Título localizado: '+v.publicTitle:'Metadados públicos não confirmados.',modalContent);
  const playback=make('p',null,modalContent);playback.setAttribute('role','status');playback.textContent='Este vídeo externo precisa de internet. Se não abrir, use o link abaixo ou escolha um treino guiado.';let frame;function loadVideo(){if(doc.defaultView?.navigator?.onLine===false){playback.textContent='Você está sem internet. Volte aos treinos guiados ou tente novamente quando a conexão voltar.';return}frame?.remove();frame=make('iframe',null,modalContent,'gc165-player');frame.title=v.title;frame.src='https://www.youtube-nocookie.com/embed/'+v.id+'?rel=0&playsinline=1&hl=pt-BR&cc_lang_pref=pt';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.addEventListener('error',()=>{playback.textContent='O vídeo não abriu dentro do aplicativo. Tente novamente ou use o link do YouTube.'},{once:true});playback.after(frame)}loadVideo();button(modalContent,'Tentar carregar vídeo novamente',loadVideo);
  const link=make('a','Se não reproduzir, abrir no YouTube',modalContent,'play-secondary');link.href='https://www.youtube.com/watch?v='+v.id;link.target='_blank';link.rel='noopener noreferrer';
  make('small','Vídeo externo. O idioma da faixa de áudio e a execução ainda precisam de revisão completa pelo treinador.',modalContent);
  modal.showModal();
 }
 function draw(reset=true){
  if(reset)limit=6;results.replaceChildren();
  const filtered=filterReferences({category:cat.value,level:lvl.value,query:search.value});
  make('small',filtered.length+' aulas encontradas',results,'gc165-count');
  for(const v of filtered.slice(0,limit)){
   const b=button(results,'',()=>openVideo(v),'gc165-lesson');
   const pic=make('div',null,b,'gc165-thumb');const img=make('img',null,pic);img.alt='';img.loading='lazy';img.src='https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg';img.onerror=()=>img.remove();make('span','▶',pic);
   const detail=make('span',null,b,'gc165-lesson-info');make('strong',v.title,detail);make('small',[v.level,v.duration,v.source].filter(Boolean).join(' · '),detail);
  }
  if(!filtered.length)make('p','Nenhuma aula encontrada.',results);
  if(filtered.length>limit)button(results,'Mostrar mais aulas',()=>{limit+=8;draw(false)},'play-secondary');
 }
 cat.onchange=lvl.onchange=search.oninput=()=>draw();draw();
 let disposed=false;
 const observer=new MutationObserver(()=>{if(!root.isConnected)dispose()});observer.observe(doc.body,{childList:true,subtree:true});
 function dispose(){if(disposed)return;disposed=true;observer.disconnect();trainer.destroy();modal.remove()}
 return dispose;
}
