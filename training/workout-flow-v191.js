/* Shared online/offline workout flow. No changes to prescribed sets or rest. */
// Legacy series may store an empty or zero override even while the exercise
// prescribes a positive interval. Resolve it consistently online and offline.
export function resolveSeriesRest(seriesRest,exerciseRest){
 const seconds=v=>v==null||String(v).trim()===''?null:Number.isFinite(Number(v))&&Number(v)>=0?Math.ceil(Number(v)):null;
 const perSeries=seconds(seriesRest),general=seconds(exerciseRest);
 if(perSeries>0)return perSeries;
 if(general>0)return general;
 if(general===0||perSeries===0)return 0;
 return 60;
}
export const restSeconds=(deadline,now=Date.now())=>Math.max(0,Math.ceil((deadline-now)/1000));
export const restClock=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
export function nextPendingSeries(records,completed,isDone=r=>r.done.checked){
 const sorted=[...records].sort((a,b)=>a.exerciseIndex-b.exerciseIndex||a.series-b.series);
 const i=sorted.indexOf(completed);
 return sorted.slice(i+1).find(r=>!isDone(r))||sorted.slice(0,Math.max(0,i)).find(r=>!isDone(r))||null;
}
export function createRestAlert(){
 let audio=null;
 return {
  unlock(){try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){audio??=new Audio();audio.resume().catch(()=>{})}}catch{}},
  signal(){try{navigator.vibrate?.([180,90,180])}catch{}try{if(audio?.state!=='running')return;const t=audio.currentTime;for(const [at,hz] of [[0,740],[.28,980]]){const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=hz;g.gain.setValueAtTime(.12,t+at);g.gain.exponentialRampToValueAtTime(.001,t+at+.22);o.connect(g);g.connect(audio.destination);o.start(t+at);o.stop(t+at+.23)}}catch{}},
  close(){try{audio?.close().catch(()=>{})}catch{}audio=null}
 };
}
export function mountWorkoutDock(parent,{el,nav=null}){
 const spacer=el('div',null,parent);spacer.className='gc191-dock-spacer';spacer.setAttribute('aria-hidden','true');
 const dock=el('div',null,document.body);dock.className='gc191-dock';dock.setAttribute('role','region');dock.setAttribute('aria-label','Controles do treino');
 let observer,mutation,disposed=false;
 function layout(){
  if(!dock.isConnected||!parent.isConnected||!spacer.isConnected){dispose();return}
  const rect=parent.getBoundingClientRect(),viewport=window.innerWidth;
  const width=Math.max(0,Math.min(rect.width-16,720,viewport-12));
  const left=Math.max(6,Math.min(viewport-width-6,rect.left+(rect.width-width)/2));
  const n=nav?.getBoundingClientRect(),isBottom=n&&n.width>viewport*.55&&n.height>0&&n.bottom>=window.innerHeight-35;
  const bottom=isBottom?Math.min(window.innerHeight*.4,Math.max(8,window.innerHeight-n.top+6)):8;
  dock.style.setProperty('--gc191-width',width+'px');dock.style.setProperty('--gc191-left',left+'px');dock.style.setProperty('--gc191-bottom',bottom+'px');
  spacer.style.height=(dock.getBoundingClientRect().height+18)+'px';
 }
 function dispose(){if(disposed)return;disposed=true;observer?.disconnect();mutation?.disconnect();window.removeEventListener('resize',layout);dock.remove();spacer.remove()}
 function attach(){parent.append(spacer);layout();if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(layout);observer.observe(parent);observer.observe(dock);if(nav)observer.observe(nav)}mutation=new MutationObserver(()=>{if(!dock.isConnected||!spacer.isConnected||!parent.isConnected)dispose()});mutation.observe(document.body,{childList:true,subtree:true});window.addEventListener('resize',layout)}
 return {dock,spacer,attach,layout,dispose};
}

/* Keep the existing inputs and event listeners mounted while hiding details. */
export function wrapExerciseDetails(card,name,{el,open=false,onClose=()=>{},onOpen=()=>{}}){
 const contents=Array.from(card.childNodes);
 const details=el('details',null,card);details.className='gc197-exercise';
 const summary=el('summary',null,details);
 el('strong',name,summary);
 const arrow=el('span','',summary);arrow.className='gc197-chevron';arrow.setAttribute('aria-hidden','true');
 const body=el('div',null,details);body.className='gc197-exercise-body';
 // The old heading is replaced by the accessible native summary.
 for(const node of contents){if(node===contents[0]&&node.nodeName==='H3')node.remove();else body.append(node)}
 details.open=open;
 details.addEventListener('toggle',()=>{if(details.open)onOpen();else onClose()});
 return details;
}
export function openExerciseDetails(card){const details=card?.querySelector(':scope > .gc197-exercise');if(details)details.open=true;return details}
