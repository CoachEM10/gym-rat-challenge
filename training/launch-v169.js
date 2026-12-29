/* Launch hardening: no writes, no inferred adherence, no new student identifiers. */
const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
export const clubDate=(date=new Date())=>fmt.format(date);
export function shiftClubDate(day,offset){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)}
const dayIndex=day=>(new Date(day+'T12:00:00Z').getUTCDay()+6)%7;
const names=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const validStamp=(x,now)=>Number.isFinite(Date.parse(x))&&Date.parse(x)<=+now;
export function weekStatus({athlete,plans=[],sessions=null,now=new Date()}){
 const today=clubDate(now),start=shiftClubDate(today,-dayIndex(today));
 const own=plans.filter(p=>p.athlete===athlete&&Array.isArray(p.days)),known=Array.isArray(sessions);
 const byDay=new Map();if(known)for(const r of sessions){if(r.athlete!==athlete||!validStamp(r.performed_at,now))continue;const key=clubDate(new Date(r.performed_at));if(!byDay.has(key))byDay.set(key,[]);byDay.get(key).push(r)}
 const days=names.map((name,i)=>{const date=shiftClubDate(start,i),active=own.filter(p=>p.starts<=date&&p.ends>=date);
  const scheduled=active.flatMap(p=>{const items=p.days.filter(x=>!x.phaseStart||(x.phaseStart<=date&&x.phaseEnd>=date));const week=items.find(x=>Array.isArray(x.week)&&x.week.length===7)?.week;
   if(!week)return [{id:p.id,day:null}];const letter=week[i];if(letter==='Descanso')return [];return [{id:p.id,day:letter&&items.some(x=>x.day===letter)?letter:null}]});
  const rows=byDay.get(date)||[],planned=scheduled.filter(x=>x.day),unknown=scheduled.some(x=>!x.day);
  const logged=known&&rows.length>0;
  // Completion is tied to the prescribed plan/day only, not an unrelated record.
  const matched=known&&planned.some(p=>rows.some(r=>r.plan_id===p.id&&r.performance?.day===p.day));
  let state=logged?'registered':!known&&date<=today?'unknown':planned.length?date>today?'future':date===today?'today':'unrecorded':(unknown||!active.length)?'unknown':'rest';
  return {name,date,today:date===today,state,planned:planned.length>0,unknown,matched,logged,letter:planned.map(p=>p.day).filter((x,i,a)=>a.indexOf(x)===i).join('/')}
 });
 return {today,days,known,hasPlan:own.some(p=>p.starts<=shiftClubDate(start,6)&&p.ends>=start),scheduled:days.filter(d=>d.planned).length,recorded:known?days.filter(d=>d.logged).length:null,matched:known?days.filter(d=>d.matched).length:null};
}
const labels={registered:'Registrado',unknown:'Sem informação',future:'Previsto',today:'Hoje',unrecorded:'Sem registro',rest:'Descanso'};
export function renderWeekStatus(parent,{el,btn,summary,open}){
 const block=el('div',null,parent);block.className='gc169-weekly';
 const title=el('div',null,block);title.className='gc169-weekly-heading';el('strong','Minha semana',title);el('small',summary.recorded===null?'Registros indisponíveis':summary.recorded+' '+(summary.recorded===1?'dia':'dias')+' com treino registrado',title);
 const grid=el('div',null,block);grid.className='gc169-days';
 for(const d of summary.days){const cell=el('div',null,grid);cell.dataset.state=d.state;cell.classList.toggle('today',d.today);cell.setAttribute('aria-label',d.name+' · '+labels[d.state]+(d.letter?' · treino '+d.letter:''));el('small',d.name,cell);el('strong',d.state==='registered'?'✓':d.letter||'–',cell);el('span',d.state==='registered'?'Feito':d.state==='unrecorded'?'Sem reg.':d.state==='unknown'?'—':d.state==='rest'?'Descanso':d.state==='today'?'Hoje':'Previsto',cell)}
 if(!summary.hasPlan)el('small','Aguarde a próxima ficha do seu treinador.',block);
 else if(summary.known)el('small',summary.scheduled+' dias previstos na ficha. Registro não equivale necessariamente a treino completo.',block);
 if(open)btn(block,'Abrir minha ficha',open);
 return block;
}
