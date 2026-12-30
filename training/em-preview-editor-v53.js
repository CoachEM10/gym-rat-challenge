/* Inline smart prescription preview: changes are local until the coach loads the draft. */
import {seriesPlan,seriesText,editSeries,validCount} from './series-v12.js?v=1200';
const copy=x=>structuredClone(x);
const num=(v,lo,hi)=>v!==null&&v!==undefined&&v!==''&&Number.isInteger(Number(v))&&Number(v)>=lo&&Number(v)<=hi;
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const combinedMethods=['Bi-set','Tri-set','Circuito'];
export function updatePreviewItem(x,{sets,reps,rest,rir,instructions},override=false){
 if(!num(sets,1,20)||typeof reps!=='string'||!reps.trim()||!num(rest,0,3600)||!num(rir,0,10))throw Error('Confira séries, repetições, descanso e RIR.');
 const next={...x,sets:+sets,reps:String(reps).trim(),rest:+rest,rir:+rir,instructions:String(instructions??'').trim()};
 next.method=[next.technique||'Tradicional',next.instructions].filter(Boolean).join(' — ');
 const plan=Array.from({length:Math.min(+x.sets,next.sets)},(_,i)=>seriesPlan(x,i));
 while(plan.length<next.sets)plan.push({...seriesPlan(x,-1),seriesType:'valid',intensity:'default'});
 next.seriesPlan=plan.map(z=>override?{...z,reps:next.reps,rest:next.rest,rir:next.rir}:z);
 return next;
}
export function substitutePreviewItem(x,e){
 if(!e?.id||!e.name)throw Error('Escolha um exercício da biblioteca.');
 if(x.combinationId)throw Error('Desfaça a combinação antes de substituir.');
 const next={...x,exercise_id:e.id,name:e.name,load:null,rpe:null,tempo:'',primaryMuscle:'',secondaryMuscles:[],technique:'Tradicional',instructions:'',method:'Tradicional'};
 next.seriesPlan=Array.from({length:next.sets},(_,i)=>({...seriesPlan(x,i),method:'',note:''}));
 return next;
}
export function combinePreview(items,indices,method,id){
 if(!combinedMethods.includes(method)||!id)throw Error('Método inválido.');
 const chosen=[...new Set(indices)].sort((a,b)=>a-b),count=chosen.length;
 if((method==='Bi-set'&&count!==2)||(method==='Tri-set'&&count!==3)||(method==='Circuito'&&count<2)||chosen.some((i,j)=>!items[i]||items[i].kind==='cardio'||items[i].combinationId||items[i].day!==items[chosen[0]]?.day||(j&&i!==chosen[j-1]+1)))throw Error('Escolha exercícios consecutivos do mesmo treino, sem combinação existente.');
 const rows=chosen.map(i=>items[i]);if(new Set(rows.map(x=>x.exercise_id)).size!==count)throw Error('Escolha exercícios diferentes.');
 const label=rows.map(x=>x.name).join(' + ');
 return items.map((x,i)=>{const j=chosen.indexOf(i);if(j<0)return x;const note='Combinação '+method+' '+(j+1)+'/'+count+': '+label+'. Revise sequência, intervalos e voltas individualmente.';
 return {...x,combinationId:id,combinationOrder:j+1,combinationSize:count,technique:method,combinationPrevious:{technique:x.technique,instructions:x.instructions,method:x.method},instructions:[x.instructions,note].filter(Boolean).join(' — '),method:method+' — '+note};});
}
export function uncombinePreview(items,id){return items.map(x=>{if(x.combinationId!==id)return x;const y={...x,...x.combinationPrevious};for(const k of ['combinationId','combinationOrder','combinationSize','combinationPrevious'])delete y[k];return y})}
export function combinationIssues(items){
 const groups=new Map();for(const [i,x] of items.entries())if(x.combinationId){const g=groups.get(x.combinationId)||[];g.push({x,i});groups.set(x.combinationId,g)}
 const issues=[];for(const g of groups.values()){const first=g[0].x,count=g.length,method=first.technique,names=g.map(v=>v.x.name).join(' + ');if(!combinedMethods.includes(method)||count!==first.combinationSize||(method==='Bi-set'&&count!==2)||(method==='Tri-set'&&count!==3)||(method==='Circuito'&&count<2)||new Set(g.map(v=>v.x.exercise_id)).size!==count||g.some(({x,i},j)=>x.day!==first.day||x.technique!==method||x.combinationOrder!==j+1||x.combinationSize!==count||i!==g[0].i+j||!String(x.method).includes(names)))issues.push('Treino '+first.day+': combinação alterada ou incompleta. Desfaça e refaça a combinação antes de publicar.')}
 return issues;
}
export function renderPreviewEditor(parent,{el,btn,sel,field,items,pool,onChange,opened}){
 const dialog=(title,build)=>{const d=el('dialog',null,document.body);d.className='gc53-editor-dialog';el('h3',title,d);build(d);btn(d,'Cancelar',()=>d.close());d.addEventListener('close',()=>d.remove(),{once:true});d.showModal()};
 const icon=(p,t,label,fn)=>{const b=btn(p,t,fn);b.setAttribute('aria-label',label);b.title=label;b.className='gc53-icon';return b};
 const choose=(p,initial,exclude=[])=>{const q=field(p,'Buscar exercício','search'),pick=sel(p,'Exercício',[['','Selecione']]),list=[...pool].filter(e=>!exclude.includes(e.id)).sort((a,b)=>Number(b.muscle===initial?.muscle)-Number(a.muscle===initial?.muscle)||a.name.localeCompare(b.name));function draw(){const old=pick.value;pick.replaceChildren();for(const [id,t] of [['','Selecione'],...list.filter(e=>norm([e.name,e.muscle,e.equipment].join(' ')).includes(norm(q.value))).map(e=>[e.id,e.name+(e.equipment?' · '+e.equipment:'')])]){const o=el('option',t,pick);o.value=id}if([...pick.options].some(o=>o.value===old))pick.value=old}q.oninput=draw;draw();return ()=>list.find(e=>e.id===pick.value)};
 const days=[...new Set(items.map(x=>x.day))];if(!days.length)return;
 const active=days.find(d=>opened.has(d))||days[0],tabs=el('div',null,parent);tabs.className='gc179-workout-tabs gc182-preview-tabs';tabs.style.setProperty('--gc182-tabs',String(days.length));tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Treinos da sugestão');
 const panels=new Map(),buttons=new Map();
 function select(day){opened.clear();opened.add(day);for(const [d,p] of panels)p.hidden=d!==day;for(const [d,b] of buttons){b.setAttribute('aria-selected',String(d===day));b.tabIndex=d===day?0:-1}}
 for(const day of days){const b=el('button',day,tabs);b.type='button';b.setAttribute('role','tab');b.id='gc182-preview-tab-'+day;b.setAttribute('aria-label','Treino '+day);b.setAttribute('aria-controls','gc182-preview-panel-'+day);b.onclick=()=>select(day);b.onkeydown=e=>{const i=days.indexOf(day),next=e.key==='ArrowRight'?days[(i+1)%days.length]:e.key==='ArrowLeft'?days[(i+days.length-1)%days.length]:e.key==='Home'?days[0]:e.key==='End'?days.at(-1):null;if(next){e.preventDefault();select(next);buttons.get(next).focus()}};buttons.set(day,b)}
 for(const day of days){const group=el('div',null,parent);group.className='gc53-day gc182-preview-panel';group.id='gc182-preview-panel-'+day;group.setAttribute('role','tabpanel');group.setAttribute('aria-labelledby','gc182-preview-tab-'+day);panels.set(day,group);const rows=items.map((x,i)=>({x,i})).filter(v=>v.x.day===day);
 el('h4','Treino '+day+(rows[0].x.dayFocus?' · '+rows[0].x.dayFocus:''),group);
 const selected=new Set();for(const {x,i} of rows){const row=el('details',null,group);row.className='gc53-row gc182-preview-row';el('summary',x.name,row);const name=el('div',null,row);el('small',validCount(x)+' válidas / '+x.sets+' séries · '+x.reps+' · RIR '+x.rir,name);if(x.combinationId)el('small',x.technique+' '+x.combinationOrder+'/'+x.combinationSize,name);
 const actions=el('div',null,row);actions.className='gc53-icons';
 icon(actions,'✎','Editar '+x.name,()=>dialog('Editar '+x.name,d=>{if(x.combinationId)el('small','Desfaça a combinação para editar as orientações gerais.',d);const st=field(d,'Total de séries','number',x.sets),rp=field(d,'Repetições','text',x.reps),rt=field(d,'Descanso (s)','number',x.rest),ri=field(d,'RIR','number',x.rir),nt=field(d,'Observações','text',x.instructions||'');nt.disabled=!!x.combinationId;const l=el('label',null,d),all=el('input',null,l);all.type='checkbox';all.checked=true;all.style.width='auto';l.append(' Atualizar reps, descanso e RIR nas séries individualizadas');btn(d,'Salvar exercício',()=>{const next=updatePreviewItem(x,{sets:st.value,reps:rp.value,rest:rt.value,rir:ri.value,instructions:nt.value},all.checked);const out=copy(items);out[i]=next;d.close();onChange(out)})}));
 icon(actions,'⇄','Substituir '+x.name,()=>{if(x.combinationId)throw Error('Desfaça a combinação primeiro.');dialog('Substituir '+x.name,d=>{el('small','Sugestões por músculo cadastrado; revise a equivalência e a carga.',d);const get=choose(d,pool.find(e=>e.id===x.exercise_id),rows.map(v=>v.x.exercise_id));btn(d,'Confirmar substituição',()=>{const next=substitutePreviewItem(x,get()),out=copy(items);out[i]=next;d.close();onChange(out)})})});
 icon(actions,'≡','Editar séries de '+x.name,()=>editSeries(x,{el,btn,field,sel,onSave:seriesPlan=>{const out=copy(items);out[i]={...x,seriesPlan};onChange(out)}}));
 icon(actions,'−','Remover '+x.name,()=>{if(x.combinationId)throw Error('Desfaça a combinação primeiro.');if(rows.length===1)throw Error('Mantenha pelo menos um exercício neste treino.');if(confirm('Remover '+x.name+' do rascunho?'))onChange(items.filter((_,j)=>j!==i))});
 if(!x.combinationId){const l=el('label',null,actions),check=el('input',null,l);check.type='checkbox';check.style.width='auto';check.setAttribute('aria-label','Selecionar '+x.name+' para combinação');check.onchange=()=>check.checked?selected.add(i):selected.delete(i);l.append(' ⛓')}else icon(actions,'⛓','Desfazer combinação de '+x.name,()=>onChange(uncombinePreview(items,x.combinationId)));
 }
 const footer=el('div',null,group);footer.className='gc53-icons';
 btn(footer,'+ Exercício',()=>dialog('Acrescentar ao treino '+day,d=>{const get=choose(d,null,rows.map(v=>v.x.exercise_id)),st=field(d,'Séries válidas','number','2'),rp=field(d,'Repetições','text','8–12'),rt=field(d,'Descanso (s)','number','90'),ri=field(d,'RIR','number','2'),nt=field(d,'Observações');btn(d,'Adicionar exercício',()=>{const e=get();if(!e)throw Error('Selecione o exercício.');const base={day,dayFocus:rows[0].x.dayFocus,programLevel:rows[0].x.programLevel,programProgression:rows[0].x.programProgression,exercise_id:e.id,name:e.name,sets:0,seriesType:'valid',technique:'Tradicional',load:null};const next=updatePreviewItem(base,{sets:st.value,reps:rp.value,rest:rt.value,rir:ri.value,instructions:nt.value},true);const out=copy(items);out.splice(rows.at(-1).i+1,0,next);d.close();onChange(out)})}));
 btn(footer,'⛓ Combinar exercícios',()=>{if(selected.size<2)throw Error('Marque pelo menos dois exercícios consecutivos neste treino.');dialog('Combinar exercícios',d=>{const p=sel(d,'Método',combinedMethods.map(v=>[v,v]));el('small','A combinação registra a sequência e o método nos exercícios. Não reduz automaticamente o tempo ou os descansos.',d);btn(d,'Aplicar combinação',()=>{const out=combinePreview(items,[...selected],p.value,crypto.randomUUID());d.close();onChange(out)})})});
  }
 select(active);
}
