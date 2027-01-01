/* The published prescription is the primary read-only view, not an attendance or history report. */
import {renderStudentWorkout,displayPlanTitle} from './student-workout-v187.js?v=19500';
import {dateLabel} from './student-directory-v181.js?v=19500';
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export function currentPlans(plans,athlete,today){
 if(!athlete||!validDate(today))return [];
 return (Array.isArray(plans)?plans:[]).filter(p=>p?.athlete===athlete&&validDate(p.starts)&&validDate(p.ends)&&p.starts<=today&&today<=p.ends)
  .sort((a,b)=>b.starts.localeCompare(a.starts)||a.ends.localeCompare(b.ends)||String(b.created_at||'').localeCompare(String(a.created_at||''))||String(a.id).localeCompare(String(b.id)));
}
export function currentItems(plan,today){
 if(!validDate(today)||!Array.isArray(plan?.days))return [];
 return plan.days.filter(x=>x&&typeof x.day==='string'&&x.day.trim()&&(!x.phaseStart||(validDate(x.phaseStart)&&validDate(x.phaseEnd)&&x.phaseStart<=today&&today<=x.phaseEnd)));
}
export function scheduledLetter(plan,today){
 const active=currentItems(plan,today),week=active.find(x=>Array.isArray(x.week))?.week||plan?.days?.find?.(x=>Array.isArray(x?.week))?.week;
 const letter=week?.[(new Date(today+'T12:00:00Z').getUTCDay()+6)%7];
 return active.some(x=>x.day===letter)?letter:null;
}
export function renderCurrentWorkout(parent,{el,btn,sel,plans,athlete,today,catalog=[],initialPlan,initialDay,historyProvider,hasVideo,showVideo,hasDraft=()=>false,onStart,onChange,coach=false}){
 const root=el('div',null,parent);root.className='gc188-current-workout';
 const active=currentPlans(plans,athlete,today);
 if(!active.length){el('p',coach?'Nenhuma ficha vigente para este aluno.':'Ainda não há ficha de treino vigente.',root);return {root,plan:null}}
 let selected=active.find(p=>p.id===initialPlan)||active[0];
 let pick=null;
 if(active.length>1){pick=sel(root,'Ficha vigente',active.map(p=>[String(p.id),displayPlanTitle(p.title)+' · '+dateLabel(p.starts)+' a '+dateLabel(p.ends)]));pick.value=String(selected.id)}
 const area=el('div',null,root);
 function draw(preferredDay){
  area.replaceChildren();const items=currentItems(selected,today),scheduled=scheduledLetter(selected,today);
  const title=el('div',null,area);title.className='gc188-validity';el('small','Vigência até '+dateLabel(selected.ends),title);
  if(!items.length){
   el('p','A ficha está vigente, mas nenhum exercício está liberado no bloco de hoje.',area);
   if(coach&&Array.isArray(selected.days)&&selected.days.some(x=>x?.day)){
    const archive=el('details',null,area);el('summary','Consultar blocos da ficha',archive);
    const groups=new Map();
    for(const x of selected.days.filter(x=>x?.day)){const key=x.phaseStart||x.phaseEnd?(dateLabel(x.phaseStart)+' – '+dateLabel(x.phaseEnd)):'Sem período específico';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x)}
    for(const [name,rows] of groups){const group=el('details',null,archive);el('summary',name,group);renderStudentWorkout(group,{el,btn,sel,plan:selected,items:rows,catalog,hasVideo,showVideo,history:[],showHistory:false})}
   }
   return;
  }
  const existing=[...new Set(items.map(x=>x.day))].find(d=>hasDraft(selected,d));
  renderStudentWorkout(area,{el,btn,sel,plan:selected,items,initialDay:preferredDay||existing,todayLetter:scheduled,catalog,hasVideo,showVideo,history:[],historyProvider,showHistory:!coach,hasDraft:d=>hasDraft(selected,d),onStart:onStart?d=>onStart(selected,d):null,startLabel:coach?'Registrar treino':'Iniciar treino',onDayChange:d=>onChange?.(selected,d)});
 }
 if(pick)pick.onchange=()=>{selected=active.find(p=>String(p.id)===pick.value)||active[0];draw(null)};
 draw(initialDay);
 return {root,get plan(){return selected}}
}
