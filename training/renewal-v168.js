import {seriesPlan,validCount} from './series-v12.js?v=1200';
import {muscleMap} from './prescription-analysis-v17.js?v=16800';
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const muscles=[[/glute/,'Glúteos'],[/posterior.*coxa|isquio|^posterior(es)?$/,'Posteriores de coxa'],[/quadriceps/,'Quadríceps'],[/deltoide|ombro/,'Ombros'],[/latissimo|upper back|costas|dorsal|trapezio/,'Costas'],[/peitoral|peito/,'Peitoral'],[/biceps/,'Bíceps'],[/triceps/,'Tríceps'],[/panturrilha/,'Panturrilhas']];
export const groupOf=(x,catalog)=>{const name=muscleMap(x,catalog).primary;return muscles.find(([r])=>r.test(norm(name)))?.[1]||name};
export function planWeek(plan){
 const meta=plan.days?.[0]||{};
 if(Array.isArray(meta.week)&&meta.week.length===7)return [...meta.week];
 const letters=[...new Set((plan.days||[]).map(x=>x.day).filter(Boolean))].sort();
 return Array.from({length:7},(_,i)=>meta.split==='ABC 2×'&&i<6?['A','B','C'][i%3]:letters[i]||'Descanso');
}
export function volumes(items,week,catalog){
 const out={};
 for(const x of items){if(x.kind==='cardio')continue;const frequency=week.filter(d=>d===x.day).length;if(!frequency)continue;const key=groupOf(x,catalog);out[key]=(out[key]||0)+validCount(x)*frequency}
 return out;
}
export function renewalSource(plan){
 const rows=plan.days||[],dated=rows.filter(x=>x.phaseStart&&x.phaseEnd);
 // In a periodized plan, use the final planned block only, together with
 // unphased exercises, rather than counting all historic phases together.
 if(!dated.length)return {rows,block:null};
 const last=dated.map(x=>x.phaseEnd).sort().at(-1);
 const day=plan.ends&&plan.ends<last?plan.ends:last;
 return {rows:rows.filter(x=>!x.phaseStart||(x.phaseStart<=day&&x.phaseEnd>=day)),block:day};
}
export function renewPlan(plan,targets,catalog){
 const week=planWeek(plan),source=renewalSource(plan),items=structuredClone(source.rows).map(x=>({...x,phaseStart:'',phaseEnd:''})),before=volumes(items,week,catalog);
 for(const [group,old] of Object.entries(before)){
  if(group==='Não classificado')continue;
  const delta=Math.max(-4,Math.min(4,Math.round(Number(targets[group])||0)));
  if(!delta)continue;
  let remaining=Math.abs(delta);
  // Preserve exercises, prescribed warm-ups, cadence, load and methods.
  // Only conventional, valid sets are changed; complex methods stay intact.
  const eligible=items.filter(x=>x.kind!=='cardio'&&groupOf(x,catalog)===group&&!x.combinationId&&(!x.technique||x.technique==='Tradicional')&&validCount(x)>0)
   .sort((a,b)=>week.filter(d=>d===a.day).length-week.filter(d=>d===b.day).length||validCount(a)-validCount(b));
  for(const x of eligible){
   const n=week.filter(d=>d===x.day).length;if(!n||n>remaining)continue;
   const sets=Array.from({length:Math.min(20,+x.sets||0)},(_,i)=>seriesPlan(x,i));
   const candidates=sets.map((s,i)=>s.seriesType==='valid'&&!s.method&&!['high','backoff'].includes(s.intensity)?i:-1).filter(i=>i>=0);
   if(!candidates.length)continue;
   const last=candidates.at(-1);
   if(delta>0&&sets.length<20&&validCount(x)<6){const s=sets[last];sets.splice(last+1,0,{...s,note:'Série adicional de trabalho; mantenha técnica e RIR prescritos.'});}
   else if(delta<0&&validCount(x)>1){sets.splice(last,1);}
   else continue;
   x.seriesPlan=sets;x.sets=sets.length;remaining-=n;if(!remaining)break;
  }
 }
 const after=volumes(items,week,catalog);
 return {items,week,before,after,block:source.block,split:plan.days?.[0]?.split||[...new Set(items.map(x=>x.day))].sort().join('')};
}
export function renderRenewal(parent,{el,btn,sel,field,catalog,plans,getAthlete,onLoad}){
 const panel=el('details',null,parent);panel.className='gc14-fold gc168-renewal';el('summary','Renovar treino com progressão',panel);
 el('small','Compara séries válidas semanais por grupo principal. Aquecimento e cardio não contam.',panel);
 const pick=sel(panel,'Ficha de origem',[['','Selecione a ficha anterior']]),area=el('div',null,panel);
 let source=null,targets={},controls=new Map(),confirmed;
 function refreshPick(){const athlete=getAthlete();pick.replaceChildren();for(const [id,label] of [['','Selecione a ficha anterior'],...plans.filter(p=>p.athlete===athlete&&p.days?.length).sort((a,b)=>String(b.starts).localeCompare(String(a.starts))).map(p=>[String(p.id),p.title+' · '+p.starts+' a '+p.ends])]){const o=el('option',label,pick);o.value=id}if(pick.options.length>1)pick.selectedIndex=1;load();}
 function load(){area.replaceChildren();source=plans.find(p=>String(p.id)===pick.value&&p.athlete===getAthlete());targets={};controls=new Map();if(!source){el('p','Nenhuma ficha anterior deste aluno. Monte um treino novo.',area);return}
  const initial=renewPlan(source,{},catalog);el('p','Treino anterior: '+Object.values(initial.before).reduce((a,b)=>a+b,0)+' séries válidas por semana.',area);if(initial.block)el('small','Base: último bloco previsto em '+initial.block.split('-').reverse().join('/')+' e exercícios sem bloco; os blocos anteriores não são somados.',area);
  const quick=btn(area,'Manter volume',()=>{for(const [k,c] of controls){targets[k]=0;c.value='0'}draw()});quick.className+=' gc168-quiet';
  el('small','Escolha os grupos prioritários. +1 equivale a uma série válida a mais na semana, não por exercício.',area);
  const table=el('div',null,area);table.className='gc168-volume';let summary;
  for(const [name,old] of Object.entries(initial.before)){const row=el('div',null,table);el('strong',name,row);const result=el('small','',row);const c=sel(row,'Alteração semanal',[['-2','−2'],['-1','−1'],['0','Manter'],['1','+1'],['2','+2']]);c.value='0';c.disabled=name==='Não classificado';controls.set(name,c);c.onchange=()=>{targets[name]=+c.value;draw()};c.result=result}
  summary=el('p','',area);summary.setAttribute('role','status');const label=el('label',null,area);confirmed=el('input',null,label);confirmed.type='checkbox';confirmed.style.width='auto';label.append(' Revisei adesão, desempenho, técnica e recuperação; a nova ficha é adequada ao aluno.');
  btn(area,'Carregar renovação para revisão',()=>{if(!confirmed.checked)throw Error('Confirme a revisão individual antes de renovar.');if(!source||source.athlete!==getAthlete())throw Error('Selecione a ficha do aluno atual.');const r=renewPlan(source,targets,catalog);if(!r.items.length)throw Error('Ficha sem exercícios.');return onLoad({title:source.title+' · novo ciclo',split:r.split,week:r.week},r.items)});
  function draw(){const r=renewPlan(source,targets,catalog);for(const [k,c] of controls){const desired=r.before[k]+(targets[k]||0),actual=r.after[k];c.result.textContent=r.before[k]+' → '+actual+' séries/semana'+(actual!==desired?' · meta '+desired+' (ajuste manual necessário)':'')}const total=Object.values(r.after).reduce((a,b)=>a+b,0);summary.textContent='Volume proposto: '+total+' séries válidas/semana. Revise o tempo e as recuperações antes de publicar.';if(confirmed)confirmed.checked=false}
  draw();
 }
 panel.addEventListener('toggle',()=>{if(panel.open)refreshPick()});pick.onchange=load;return panel;
}
