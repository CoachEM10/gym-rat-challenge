// Read-only directory presentation. Training validity is not a billing status.
const dateParts=value=>{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;
 const ms=Date.parse(value+'T00:00:00Z');
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value?ms:null;
};
export function studentCycle(active,today){
 const now=dateParts(today);
 if(now===null)return null;
 const plans=(active||[]).filter(p=>dateParts(p.starts)!==null&&dateParts(p.ends)!==null&&p.starts<=today&&p.ends>=today)
  .sort((a,b)=>b.starts.localeCompare(a.starts)||a.ends.localeCompare(b.ends)||String(a.id).localeCompare(String(b.id)));
 if(!plans.length)return null;
 const plan=plans[0], elapsed=Math.floor((now-dateParts(plan.starts))/86400000)+1,total=Math.floor((dateParts(plan.ends)-dateParts(plan.starts))/86400000)+1;
 return {plan,week:Math.ceil(elapsed/7),weeks:Math.ceil(total/7),percent:Math.round(elapsed/total*100),multiple:plans.length>1};
}
export function needsAttention(p,incomplete=false){
 return !p.active.length||p.expiring||(!incomplete&&!p.ss.length);
}
export function studentAttention(p,incomplete=false){
 return p.expiring?{label:'Ficha a vencer',status:'expiring'}:!p.active.length?{label:'Sem ficha ativa',status:'inactive'}:incomplete?{label:'Frequência parcial',status:'unknown'}:!p.ss.length?{label:'Sem frequência',status:'attention'}:{label:'Em dia',status:'active'};
}
export function dateLabel(date){return dateParts(date)===null?'—':date.split('-').reverse().join('/')}
export function renderCycle(parent,cycle,el){
 parent.classList.add('gc181-cycle');
 el('strong',cycle?'Semana '+cycle.week+'/'+cycle.weeks:'Não iniciado',parent);
 if(!cycle){el('small','Sem ficha vigente',parent);return;}
 const bar=el('progress',null,parent);bar.max=100;bar.value=cycle.percent;bar.setAttribute('aria-label','Tempo do ciclo decorrido');bar.title='Tempo decorrido da ficha, não percentual de exercícios concluídos';
 el('small',(cycle.multiple?'Ficha mais recente · ':'')+'Até '+dateLabel(cycle.plan.ends),parent);
}
export function profileTabs(section,el,btn,entries,{initial=entries[0][0],onSelect=()=>{}}={}){
 const nav=el('div',null,section);nav.className='gc181-profile-tabs';nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Ficha do aluno');
 const panels=el('div',null,section);panels.className='gc181-profile-panels';
 const list=entries.map(([key,label])=>{
  const b=btn(nav,label,()=>select(key));b.id='gc181-tab-'+key;b.setAttribute('role','tab');b.setAttribute('aria-controls','gc181-panel-'+key);
  const p=el('div',null,panels);p.id='gc181-panel-'+key;p.className='gc181-profile-panel';p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id);
  b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const i=list.findIndex(x=>x.key===key),index=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length;select(list[index].key);list[index].b.focus()});
  return {key,b,p};
 });
 function select(key){for(const x of list){const on=x.key===key;x.b.setAttribute('aria-selected',String(on));x.b.tabIndex=on?0:-1;x.p.hidden=!on}onSelect(key)}
 select(entries.some(([key])=>key===initial)?initial:entries[0][0]);
 return {...Object.fromEntries(list.map(x=>[x.key,x.p])),select};
}
