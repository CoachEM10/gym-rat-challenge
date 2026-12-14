/* Gym Club Professional — calendar and local prescription drafts */
export const clubToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const statusOf=(p,t=clubToday())=>p.starts>t?'Programado':p.ends<t?'Encerrado':'Ativo';
export const overlaps=(a,b)=>a.starts<=b.ends&&a.ends>=b.starts;
export const categories=['Geral','Hipertrofia feminina','Hipertrofia masculina','Slim Pro Max','Glúteos','Quadríceps','Emagrecimento','Iniciantes','Avançados','Deload'];
export function calendarPage({el,btn,sel,sec,people,plans,show,selected}){
 const root=sec('Central de periodização');el('p','Planeje os ciclos do aluno, acompanhe vencimentos e organize a liberação das fichas por data.',root);
 const pick=sel(root,'Aluno',[['','Todos'],...people.map(p=>[p.id,p.name])]);if(people.some(p=>p.id===selected))pick.value=selected;
 const now=clubToday(),year=+now.slice(0,4),yearPick=sel(root,'Ano',Array.from({length:7},(_,i)=>[String(year+i-2),String(year+i-2)]));yearPick.value=String(year);
 const months=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
 const monthPick=sel(root,'Visualização',[['all','Ano completo'],...months.map((n,i)=>[String(i+1),n])]);const area=el('div',null,root);
 const name=id=>people.find(p=>p.id===id)?.name||'Aluno';
 function draw(){
  area.replaceChildren();const mine=plans.filter(p=>!pick.value||p.athlete===pick.value),soon=new Date(now+'T12:00:00Z');soon.setUTCDate(soon.getUTCDate()+14);const limit=soon.toISOString().slice(0,10);
  const expiring=mine.filter(p=>p.starts<=now&&p.ends>=now&&p.ends<=limit);const grid=el('div',null,area);grid.className='gc-cycle-stats';
  for(const [label,n] of [['Ativas',mine.filter(p=>statusOf(p,now)==='Ativo').length],['Programadas',mine.filter(p=>statusOf(p,now)==='Programado').length],['Vencem em 14 dias',expiring.length]]){let c=el('div',null,grid);el('strong',String(n),c);el('small',label,c)}
  if(expiring.length){const alert=el('article',null,area);el('h3','Fichas próximas do vencimento',alert);for(const p of expiring.sort((a,b)=>a.ends.localeCompare(b.ends))){el('p',name(p.athlete)+' · '+p.title+' · '+p.ends.split('-').reverse().join('/'),alert);btn(alert,'Preparar próxima ficha',()=>show('Prescrição','Todos',p.athlete))}}
  const cal=el('div',null,area);cal.className='gc-period-grid';const y=+yearPick.value;const list=monthPick.value==='all'?months.map((_,i)=>i):[+monthPick.value-1];
  for(const i of list){const start=y+'-'+String(i+1).padStart(2,'0')+'-01',end=new Date(Date.UTC(y,i+1,0)).toISOString().slice(0,10);const rows=mine.filter(p=>overlaps(p,{starts:start,ends:end}));const c=el('article',null,cal);el('h3',months[i],c);if(!rows.length)el('small','Sem ficha programada',c);for(const p of rows){const st=statusOf(p,now),box=el('div',null,c);box.className='gc-period-item '+(st==='Ativo'?'gc-period-active':st==='Programado'?'gc-period-future':'gc-period-ended');el('strong',p.title,box);el('small',name(p.athlete)+' · '+st,box);el('small',p.starts.split('-').reverse().join('/')+' a '+p.ends.split('-').reverse().join('/'),box);const phases=[...new Set((p.days||[]).filter(x=>x.phase&&(!x.phaseStart||overlaps({starts:x.phaseStart,ends:x.phaseEnd},{starts:start,ends:end}))).map(x=>x.phase))];if(phases.length)el('small',phases.join(' · '),box)}
  if(monthPick.value!=='all'){const days=el('div',null,c);days.className='gc-period-days';for(let d=1;d<=+end.slice(-2);d++){const v=start.slice(0,8)+String(d).padStart(2,'0'),active=rows.filter(p=>p.starts<=v&&p.ends>=v);const cell=el('div',String(d),days);if(active.length){cell.className='gc-period-day-active';cell.title=active.map(p=>p.title).join(', ');el('small',String(active.length),cell)}if(v===now)cell.setAttribute('aria-current','date')}}}
  btn(area,'Nova prescrição',()=>show('Prescrição','Todos',pick.value||null));
 }
 pick.onchange=yearPick.onchange=monthPick.onchange=draw;draw();
}
export function draftStore(id){const key='gymclub-prescription-v110:'+id;return {load(){try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}},save(value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}},clear(){try{localStorage.removeItem(key)}catch{}}}}
