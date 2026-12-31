/* Prescribed exercise presentation. The workout editor owns every mutation. */
import {seriesPlan,validCount,intensities} from './series-v12.js?v=16500';
const display=(v,suffix='')=>v===null||v===undefined||v===''?'—':String(v)+suffix;
const unique=(values,suffix='')=>{
 const result=[...new Set(values.map(v=>display(v,suffix)))];
 return result.length===1?result[0]:result.length===0?'—':'Por série';
};
export function summarizeExercise(item){
 const count=Math.max(0,Math.min(20,Number(item.sets)||0));
 const series=Array.from({length:Math.floor(count)},(_,i)=>seriesPlan(item,i));
 return {count:series.length,valid:validCount(item),reps:unique(series.map(v=>v.reps)),rest:unique(series.map(v=>v.rest),' s'),rir:unique(series.map(v=>v.rir)),series};
}
const typeLabel={valid:'Válida',warmup:'Aquecimento',prep:'Preparatória'};
export function exerciseCard(row,{el,item,check,exercise,position}){
 row.classList.add('gc175-exercise-card');
 const summary=summarizeExercise(item);
 const fold=el('details',null,row);fold.className='gc182-exercise-fold';
 const head=el('summary',null,fold);head.className='gc175-exercise-head gc182-exercise-summary';
 const identity=el('div',null,head);identity.className='gc175-identity';
 const order=el('span',String(position).padStart(2,'0'),identity);order.className='gc175-position';order.setAttribute('aria-label','Exercício '+position+' na ordem do treino');
 const text=el('div',null,identity);text.className='gc175-exercise-title';
 el('h4',item.name||exercise?.name||'Exercício',text);
 if(item.combinationId){const tag=el('small',(item.technique||'Combinação')+' · '+item.combinationOrder+'/'+item.combinationSize,text);tag.className='gc183-combination-tag';row.dataset.combination=item.combinationId}
 const chevron=el('span','⌄',head);chevron.className='gc182-chevron';chevron.setAttribute('aria-hidden','true');
 const body=el('div',null,fold);body.className='gc182-exercise-body';
 const info=[item.primaryMuscle||exercise?.muscle,item.technique||'Tradicional'].filter(Boolean).join(' · ');
 if(info)el('small',info,body);
 if(item.combinationId){const combination=el('small','Combinação · '+item.combinationOrder+'/'+item.combinationSize,body);combination.className='gc175-combination'}
 const move=el('div',null,body);move.className='gc175-order-actions';
 check.classList.add('gc183-select');check.title='Selecionar para edição em massa';
 const metrics=el('div',null,body);metrics.className='gc175-exercise-metrics';
 for(const [label,value] of [['Séries',summary.count],['Repetições',summary.reps],['Descanso',summary.rest],['RIR',summary.rir]]){
  const metric=el('div',null,metrics);metric.className='gc175-exercise-metric';
  el('small',label,metric);el('strong',String(value),metric);
 }
 const quick=el('div',null,body);quick.className='gc175-exercise-quick';
 const volume=el('div',null,quick);volume.className='gc16-volume-control gc175-volume';
 const volumeLabel=el('small','Séries válidas: '+summary.valid+' de '+summary.count,volume);volumeLabel.className='gc175-volume-label';
 const primary=el('div',null,quick);primary.className='gc175-primary';
 const expandGrid=el('div',null,body);expandGrid.className='gc175-expand-grid';
 const detailed=el('details',null,expandGrid);detailed.className='gc175-series';
 el('summary','Detalhes das séries ('+summary.count+')',detailed);
 const seriesList=el('div',null,detailed);seriesList.className='gc175-series-list';
 for(const [index,series] of summary.series.entries()){
  const entry=el('div',null,seriesList);entry.className='gc175-series-entry';
  const type=el('div',null,entry);type.className='gc175-series-type';
  el('strong','Série '+(index+1),type);const tag=el('small',typeLabel[series.seriesType]||'Série',type);tag.dataset.seriesType=series.seriesType;
  const values=el('div',null,entry);values.className='gc175-series-values';
  for(const [label,value] of [['Reps',display(series.reps)],['Descanso',display(series.rest,' s')],['RIR',display(series.rir)]]){
   const cell=el('div',null,values);el('small',label,cell);el('b',value,cell);
  }
  const intensity=intensities[series.intensity];
  const notes=[intensity&&series.intensity!=='default'?intensity.join(' — '):'',series.method,series.note].filter(Boolean);
  if(notes.length){const note=el('p',notes.join(' · '),entry);note.className='gc175-series-note'}
 }
 const options=el('details',null,expandGrid);options.className='gc175-options';
 el('summary','Mais ações',options);
 const actions=el('div',null,options);actions.className='gc175-secondary';
 return {move,volume,primary,actions,options,detailed,fold,body};
}
