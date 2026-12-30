/* V41–50 workstation: bounded local operations, no new network requests or services. */
import {cardioStages} from './cardio-protocols-v168.js?v=16800';
const clone=x=>structuredClone(x);
export function weeklyCardioMinutes(items,week){let seconds=0;for(const x of items){if(x.kind!=='cardio'||!Array.isArray(x.cardio?.seq))continue;const repetitions=week.filter(d=>d===x.day&&d!=='Descanso').length;seconds+=repetitions*cardioStages(x.cardio).reduce((n,v)=>n+v[1],0)}return Math.round(seconds/60*10)/10;}
export const normalizeSearch=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
export function searchExercises(catalog,query){const q=normalizeSearch(query);return catalog.filter(x=>normalizeSearch([x.name,x.muscle,x.equipment].join(' ')).includes(q))}
export function draftSummary(items,week,validCount){
 const active=new Set(week.filter(d=>d&&d!=='Descanso')),rows=[...active].map(day=>{const xs=items.filter(x=>x.day===day);return {day,exercises:xs.filter(x=>x.kind!=='cardio').length,valid:xs.filter(x=>x.kind!=='cardio').reduce((n,x)=>n+validCount(x),0),times:week.filter(d=>d===day).length}});
 return {rows,sessions:week.filter(d=>d&&d!=='Descanso').length,sets:rows.reduce((n,x)=>n+x.valid*x.times,0),unscheduled:items.filter(x=>!active.has(x.day)).length,empty:rows.filter(x=>!items.some(y=>y.day===x.day)).map(x=>x.day)};
}
export function renewalDraft(plan,athlete){if(!plan||plan.athlete!==athlete||!Array.isArray(plan.days)||!plan.days.length)throw Error('Escolha uma ficha anterior deste aluno.');return clone(plan.days).map(x=>({...x,phaseStart:'',phaseEnd:'',load:null,...(Array.isArray(x.seriesPlan)?{seriesPlan:x.seriesPlan.map(s=>{const y={...s};delete y.load;delete y.kg;return y})}:{})}));}
export function applyBatch(items,indices,patch,override=false){
 const ids=new Set(indices);if(!ids.size||[...ids].some(i=>!Number.isInteger(i)||i<0||i>=items.length||items[i].kind==='cardio'))throw Error('Selecione exercícios de musculação válidos.');
 const p={};for(const [key,lo,hi] of [['sets',1,20],['rest',0,3600],['rir',0,10]])if(patch[key]!==undefined&&patch[key]!==''){const v=Number(patch[key]);if(!Number.isInteger(v)||v<lo||v>hi)throw Error('Valor inválido: '+key);p[key]=v;}
 if(typeof patch.reps==='string'&&patch.reps.trim())p.reps=patch.reps.trim();
 if(!Object.keys(p).length)throw Error('Informe pelo menos um campo.');
 return items.map((x,i)=>{if(!ids.has(i))return x;const next={...x,...p};if(Array.isArray(x.seriesPlan)){next.seriesPlan=x.seriesPlan.slice(0,next.sets).map(z=>{if(!override)return {...z};const y={...z};for(const k of ['rest','rir','reps'])if(Object.hasOwn(p,k))y[k]=p[k];return y})}return next});
}
export function createUndo(limit=10){const stack=[];return {push(snapshot){stack.push(clone(snapshot));if(stack.length>limit)stack.shift()},pop(){return stack.pop()||null},clear(){stack.length=0},size(){return stack.length}}}
export function renderWorkstation(parent,{el,btn,sel,validCount,read,renew,undo,canUndo,onFilter,openAnalysis,save,remodeling=false}){
 const root=el('section',null,parent);root.className='gc50-workstation gc177-review';el('h4','Resumo da ficha',root);
 const metrics=el('div',null,root);metrics.className='gc50-metrics';const alerts=el('div',null,root);alerts.setAttribute('role','status');const actions=el('div',null,root);actions.className='gc50-actions';
 
 btn(actions,'Ver distribuição do treino',openAnalysis);btn(actions,'Salvar rascunho local',save);const un=btn(actions,'Desfazer última operação',()=>{undo();refresh()});const analysisHost=el('div',null,root);analysisHost.className='gc177-analysis';const renewal=el('details',null,root);el('summary','Renovar ficha anterior',renewal);const previous=sel(renewal,'Renovar ficha deste aluno',[['','Selecione uma ficha anterior']]);btn(renewal,'Carregar renovação sem cargas',()=>{if(!previous.value)throw Error('Selecione uma ficha anterior.');renew(previous.value);refresh()});
 el('small','A renovação copia exercícios e orientações, limpa cargas e datas de bloco. Revise datas, equivalências e intensidade antes de publicar.',renewal);const advanced=el('details',null,root);el('summary','Planejamento e progressão',advanced);
 let lastPlans='';
 function refresh(){const x=read(),a=draftSummary(x.items,x.week,validCount);metrics.replaceChildren();alerts.replaceChildren();const problems=x.issues||[],overlaps=x.warnings||[];if(problems.length||overlaps.length){const alert=el('div',null,alerts);alert.className='gc178-review-warning';el('strong',problems.length+overlaps.length+' ponto(s) para conferir',alert);for(const text of problems.slice(0,4))el('p',text,alert);if(overlaps.length)el('p',overlaps.length+' dia(s) consecutivos com estímulo muscular sobreposto. Confira recuperação.',alert)}for(const [t,v] of [['Sessões/semana',a.sessions],['Séries válidas/semana',a.sets],['Cárdio semanal (min)',weeklyCardioMinutes(x.items,x.week)],['Treinos vazios',a.empty.length],['Itens sem dia',a.unscheduled]]){const b=el('div',null,metrics);el('strong',String(v),b);el('small',t,b)}for(const r of a.rows)el('small',r.day+' · '+r.exercises+' exercícios · '+r.valid+' válidas × '+r.times,metrics);un.disabled=!canUndo();const key=JSON.stringify(x.plans.map(p=>[p.id,p.title,p.ends]));if(key!==lastPlans){lastPlans=key;previous.replaceChildren();for(const [v,t] of [['','Selecione uma ficha anterior'],...x.plans.map(p=>[String(p.id),p.title+' · '+p.ends])]){const o=el('option',t,previous);o.value=v}}}
 root.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save()}});
 renewal.hidden=!remodeling;advanced.hidden=!remodeling;refresh();return {root,refresh,analysisHost,renewal,advanced,resetFilter(){onFilter('')}};
}
