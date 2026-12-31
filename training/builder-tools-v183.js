/* V183 — local drafting helpers. No storage or network calls. */
import {seriesPlan,intensities} from './series-v12.js?v=16500';
import {searchExercises} from './em-workstation-v50.js?v=17900';
const integer=(value,min,max)=>value!==''&&value!=null&&Number.isInteger(Number(value))&&Number(value)>=min&&Number(value)<=max;
const kinds=[['valid','Válida'],['warmup','Aquecimento'],['prep','Preparatória']];
export function saveInlineSeries(item,rows){
 if(!Array.isArray(rows)||rows.length!==Number(item.sets)||rows.length<1||rows.length>20)throw Error('Confira o total de séries.');
 return rows.map((row,i)=>{
  if(!String(row.reps??'').trim()||!integer(row.rest,0,3600)||!integer(row.rir,0,10)||!kinds.some(([v])=>v===row.seriesType)||!Object.hasOwn(intensities,row.intensity))throw Error('Confira repetições, descanso, RIR e tipo da série '+(i+1)+'.');
  return {...item.seriesPlan?.[i],...seriesPlan(item,i),reps:String(row.reps).trim(),rest:Number(row.rest),rir:Number(row.rir),seriesType:row.seriesType,intensity:row.intensity,method:String(row.method??'').trim(),note:String(row.note??'').trim()};
 });
}
export function reorderDayExercises(items,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||!items[from]||!items[to]||items[from].kind==='cardio'||items[to].kind==='cardio'||items[from].day!==items[to].day)throw Error('Mova apenas exercícios do mesmo treino.');
 if(from===to)return items;
 if(items[from].combinationId||items[to].combinationId)throw Error('Desfaça a combinação antes de mover seus exercícios.');
 const slots=items.map((x,i)=>x.day===items[from].day&&x.kind!=='cardio'?i:-1).filter(i=>i>=0);
 const a=slots.indexOf(from),b=slots.indexOf(to),ordered=slots.map(i=>items[i]);const [moved]=ordered.splice(a,1);ordered.splice(b,0,moved);
 const out=items.slice();slots.forEach((i,j)=>out[i]=ordered[j]);
 // Never split an existing combination, even if it was crossed by a drag.
 for(const x of items.filter(x=>x.combinationId)){
  const old=items.map((v,i)=>v.combinationId===x.combinationId?i:-1).filter(i=>i>=0);
  const now=out.map((v,i)=>v.combinationId===x.combinationId?i:-1).filter(i=>i>=0);
  if(now.some((i,j)=>i-now[0]!==old[j]-old[0]))throw Error('Mantenha os exercícios combinados juntos.');
 }
 return out;
}
export function copyDay(items,from,to,makeId){
 if(!from||!to||from===to)throw Error('Escolha outro treino.');
 const ids=new Map(),source=items.filter(x=>x.day===from);
 if(!source.length)throw Error('O treino está vazio.');
 return source.map(item=>{const x=structuredClone(item);x.day=to;if(x.combinationId){if(!ids.has(x.combinationId))ids.set(x.combinationId,makeId());x.combinationId=ids.get(x.combinationId)}return x});
}
export function reusableItems(items){
 return structuredClone(items).map(x=>{x.phaseStart='';x.phaseEnd='';x.load=null;delete x.generalNotes;if(Array.isArray(x.seriesPlan))x.seriesPlan=x.seriesPlan.map(v=>{const y={...v};delete y.load;delete y.kg;return y});return x});
}
export function renderExerciseLibrary(parent,{el,btn,field,catalog,onChoose,getDay}){
 const shell=el('details',null,parent);shell.className='gc183-library';shell.open=matchMedia('(min-width: 1050px)').matches;
 el('summary','Biblioteca de exercícios',shell);
 const target=el('small','',shell);target.className='gc183-library-target';
 const input=field(shell,'Buscar exercício, músculo ou equipamento','search');input.placeholder='Ex.: agachamento, glúteos';input.autocomplete='off';
 const results=el('div',null,shell);results.className='gc183-library-results';
 const status=el('small','',shell);status.setAttribute('role','status');
 const more=btn(shell,'Mostrar mais',()=>{limit+=12;draw()});let limit=12;
 function draw(){const matches=searchExercises(catalog,input.value).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));results.replaceChildren();for(const x of matches.slice(0,limit)){
  const b=btn(results,'',()=>onChoose(x,getDay()));b.className='gc183-library-item';b.setAttribute('aria-label','Adicionar '+x.name+' da biblioteca');
  const label=el('span',null,b);el('strong',x.name,label);const info=[x.muscle,x.equipment].filter(Boolean).join(' · ');if(info)el('small',info,label);el('span','+',b).setAttribute('aria-hidden','true');
 }status.textContent=matches.length?Math.min(limit,matches.length)+' de '+matches.length+' exercícios':'Nenhum exercício encontrado.';more.hidden=matches.length<=limit}
 input.addEventListener('input',()=>{limit=12;draw()});draw();
 function refresh(){target.textContent='Adicionar ao treino '+(getDay()||'—')}refresh();return {root:shell,refresh,open(){shell.open=true;input.focus()}};
}
export function renderInlineSeries(parent,{el,btn,field,sel,item,onSave,onCancel}){
 const box=el('div',null,parent);box.className='gc183-inline-series';el('h4','Editar séries',box);
 const rows=[];
 for(let i=0;i<Number(item.sets);i++){
  const s=seriesPlan(item,i),row=el('div',null,box);row.className='gc183-series-edit-row';
  el('strong','Série '+(i+1),row);
  const fields=el('div',null,row);fields.className='gc183-series-fields';
  const type=sel(el('div',null,fields),'Tipo',kinds);type.value=s.seriesType;
  const reps=field(el('div',null,fields),'Reps','text',s.reps),rest=field(el('div',null,fields),'Pausa (s)','number',s.rest),rir=field(el('div',null,fields),'RIR','number',s.rir??'');
  rest.min=0;rest.max=3600;rir.min=0;rir.max=10;
  for(const [input,label] of [[type,'Tipo'],[reps,'Repetições'],[rest,'Descanso'],[rir,'RIR']])input.setAttribute('aria-label',label+' — série '+(i+1));
  const advanced=el('details',null,row);el('summary','Intensidade e observações',advanced);
  const intensity=sel(advanced,'Intensidade',Object.entries(intensities).map(([k,v])=>[k,v[0]]));intensity.value=s.intensity;
  const method=field(advanced,'Método específico','text',s.method),note=field(advanced,'Observação adicional','text',s.note);
  rows.push({type,reps,rest,rir,intensity,method,note});
 }
 const actions=el('div',null,box);actions.className='gc183-inline-actions';
 btn(actions,'Cancelar edição de séries',onCancel);btn(actions,'Salvar séries',()=>onSave(saveInlineSeries(item,rows.map(r=>({seriesType:r.type.value,reps:r.reps.value,rest:r.rest.value,rir:r.rir.value,intensity:r.intensity.value,method:r.method.value,note:r.note.value})))));
 return box;
}

export function bindReorderHandle(handle,{row,root,index,canDrag,onMove}){
 let active=null,target=null;
 function mark(next){if(target!==next){target?.classList.remove('gc183-drag-over');target=next;target?.classList.add('gc183-drag-over')}}
 function candidate(ev){const next=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-draft-index]');return next&&next!==row&&root.contains(next)?next:null}
 function clear(){mark(null);row.classList.remove('gc183-dragging');active=null}
 handle.addEventListener('pointerdown',ev=>{if(!ev.isPrimary||ev.button!==0||!canDrag())return;ev.preventDefault();active={id:ev.pointerId,x:ev.clientX,y:ev.clientY,moved:false};handle.setPointerCapture(ev.pointerId)});
 handle.addEventListener('pointermove',ev=>{if(!active||active.id!==ev.pointerId)return;if(!active.moved&&Math.hypot(ev.clientX-active.x,ev.clientY-active.y)<5)return;active.moved=true;row.classList.add('gc183-dragging');mark(candidate(ev));ev.preventDefault()});
 handle.addEventListener('pointerup',ev=>{if(!active||active.id!==ev.pointerId)return;const next=active.moved?candidate(ev):null;clear();if(handle.hasPointerCapture(ev.pointerId))handle.releasePointerCapture(ev.pointerId);if(next&&canDrag()){try{onMove(index,Number(next.dataset.draftIndex))}catch(err){alert(err.message)}}});
 handle.addEventListener('pointercancel',clear);handle.addEventListener('lostpointercapture',clear);
}
