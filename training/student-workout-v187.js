/* Student-facing workout overview; prescription and completed history are distinct. */
import {seriesPlan,seriesText} from './series-v12.js?v=16500';
import {generalNotesOf} from './builder-v176.js?v=17600';
import {studentTabs,validCardio,cardioInstructions,duration} from './student-tabs-v190.js?v=19000';
import {cardioStages,renderCardioGuide} from './cardio-protocols-v168.js?v=16800';
import {renderExerciseTrend} from './personal-tempo-v241.js?v=18700';
export const seriesLabel=s=>({valid:'Trabalho',warmup:'Aquecimento',prep:'Preparatória'})[s.seriesType]||'Série';
export function prescribedSeries(x){
 if(x.kind==='cardio')return [];
 return Array.from({length:Math.max(0,Math.min(20,Math.floor(Number(x.sets)||0)))},(_,i)=>seriesPlan(x,i));
}
export function prescriptionOverview(x){
 const rows=prescribedSeries(x),work=rows.filter(s=>s.seriesType==='valid'),warmup=rows.filter(s=>s.seriesType==='warmup').length,prep=rows.filter(s=>s.seriesType==='prep').length;
 const uniform=key=>work.length&&work.every(s=>s[key]===work[0][key])?work[0][key]:null;
 return {total:rows.length,work:work.length,warmup,prep,reps:uniform('reps'),rir:uniform('rir'),rest:uniform('rest')};
}
export function prescriptionLine(x){
 if(x.kind==='cardio')return Array.isArray(x.cardio?.seq)?'Cárdio · '+Math.round(cardioStages(x.cardio).reduce((n,s)=>n+s[1],0)/60)+' min':'Cárdio';
 const p=prescriptionOverview(x);
 if(!p.total)return 'Prescrição sem séries · fale com seu treinador';
 const parts=[p.work?p.work+' '+(p.work===1?'série de trabalho':'séries de trabalho')+(p.reps?' × '+p.reps+' reps':''):null,p.warmup?p.warmup+' aquecimento':null,p.prep?p.prep+' preparatória(s)':null,p.total>p.work+p.warmup+p.prep?p.total+' séries prescritas':null,p.rir!=null?'RIR '+p.rir:null,p.rest!=null?p.rest+' s de descanso':null];
 return parts.filter(Boolean).join(' · ');
}
export function displayPlanTitle(title){return /^EM Squad\s*·/i.test(String(title||''))?'Minha ficha de treino':String(title||'Minha ficha de treino')}
let serial=0;
export function renderStudentWorkout(parent,{el,btn,sel,plan,items,initialDay,todayLetter,history=[],catalog=[],hasDraft=()=>false,onStart,showVideo,hasVideo,showHistory=true,historyProvider,onDayChange,startLabel='Iniciar treino'}){
 const id='gc187-'+(++serial),root=el('div',null,parent);root.className='gc187-workout';
 const days=[...new Set(items.map(x=>x.day).filter(Boolean))];
 if(!days.length)return 0;
 const views=studentTabs(root,{el}),{workout,cardio,notes}=views.panels;
 const heading=el('h3',displayPlanTitle(plan.title),workout);heading.className='gc187-plan-title';
 const tabs=el('div',null,workout);tabs.className='gc187-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Dias de treino');
 const panel=el('div',null,workout);panel.id=id+'-panel';panel.setAttribute('role','tabpanel');
 const controls=new Map();
 function draw(d){
  panel.replaceChildren();cardio.replaceChildren();notes.replaceChildren();const xs=items.filter(x=>x.day===d),active=controls.get(d);
  panel.setAttribute('aria-labelledby',active.id);
  for(const [day,b] of controls){b.setAttribute('aria-selected',String(day===d));b.tabIndex=day===d?0:-1}
  const header=el('div',null,panel);header.className='gc187-day-header';
  el('h4','Treino '+d,header);const focus=xs.find(x=>x.dayFocus)?.dayFocus;if(focus)el('small',focus,header);
  el('small',xs.filter(x=>x.kind!=='cardio').length+' exercício(s)'+(xs.some(x=>x.kind==='cardio')?' · Cárdio incluso':''),header);
  if(todayLetter===d)el('small','Previsto para hoje',header).className='gc187-today-label';
  if(onStart){const start=btn(panel,(hasDraft(d)?'Continuar treino ':startLabel+' ')+d,()=>onStart(d));start.className='gc187-start';}
  const general=generalNotesOf(plan.days);
  el('h3','Orientações do treinador',notes);el('p',general||'Nenhuma observação geral prescrita.',notes).className='gc190-notes';
  el('h3','Cárdio · Treino '+d,cardio);const prescribed=xs.filter(x=>x.kind==='cardio');if(!prescribed.length)el('p','Não há cárdio prescrito para este treino.',cardio);
  for(const x of prescribed){const c=x.cardio,box=el('article',null,cardio);el('h4',x.name,box);if(!validCardio(c)){el('p','Prescrição incompleta. Fale com seu treinador.',box);continue}const info=el('div',null,box);info.className='gc190-cardio-summary';el('strong',duration(cardioStages(c).reduce((n,v)=>n+Number(v[1]),0)),info);el('p',[c.equip,c.eff&&'Intensidade: '+c.eff,c.target].filter(Boolean).join(' · '),info);el('h4','Como fazer',box);renderCardioGuide(box,c,el);for(const [title,body] of cardioInstructions(c)){el('strong',title,box);el('p',body,box)}if(c.note)el('p',c.note,box)}
  if(onStart&&prescribed.length)btn(cardio,'Abrir execução do treino '+d,()=>onStart(d));
  const list=el('div',null,panel);list.className='gc187-exercise-list';
  for(const [i,x] of xs.filter(x=>x.kind!=='cardio').entries()){
   const card=el('details',null,list);card.className='gc187-preview-card';
   const summary=el('summary',null,card);const index=el('span',String(i+1).padStart(2,'0'),summary);index.className='gc187-number';index.setAttribute('aria-hidden','true');
   const content=el('span',null,summary);el('strong',x.name,content);el('small',prescriptionLine(x),content);
   const chevron=el('span','⌄',summary);chevron.className='gc187-chevron';chevron.setAttribute('aria-hidden','true');
   const body=el('div',null,card);body.className='gc187-preview-details';
   const exercise=catalog.find(e=>e.id===x.exercise_id);
   if(exercise&&hasVideo?.(exercise))btn(body,'Ver demonstração',()=>showVideo(body,exercise)).className='gc160-watch';
   if(exercise?.instructions)el('p',exercise.instructions,body);
   if(x.technique&&x.technique!=='Tradicional')el('p','Método: '+x.technique,body);
   if(x.method&&x.method!=='Tradicional'&&x.method!==x.technique)el('p',x.method,body);
   if(x.instructions&&x.instructions!==x.method)el('p',x.instructions,body);
   if(x.load!=null)el('p','Carga prescrita: '+x.load+' kg',body);
   if(x.tempo)el('p','Cadência prescrita: '+x.tempo,body);
   const rows=prescribedSeries(x);
   if(rows.length){el('h4','Séries prescritas',body);for(const [j,row] of rows.entries()){const line=el('div',null,body);line.className='gc187-prescribed-row';el('strong',String(j+1)+' · '+seriesLabel(row),line);el('small',seriesText(x,j).replace(/^Série \d+ · /,''),line)}}
   if(showHistory){if(historyProvider){let loaded=false;card.addEventListener('toggle',async()=>{if(!card.open||loaded)return;loaded=true;const pending=el('small','Carregando histórico…',body);try{const rows=await historyProvider();if(!card.isConnected)return;pending.remove();if(rows===null)el('small','Histórico indisponível no momento. A ficha continua disponível.',body);else renderExerciseTrend(body,{el,btn,sel,history:rows,exercise:x})}catch{if(card.isConnected)pending.textContent='Histórico indisponível no momento.'}})}else renderExerciseTrend(body,{el,btn,sel,history,exercise:x})}

  }
  onDayChange?.(d);
 }
 for(const [i,d] of days.entries()){
  const b=el('button','Treino '+d,tabs);b.type='button';b.id=id+'-tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls',panel.id);b.onclick=()=>draw(d);
  b.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const j=e.key==='Home'?0:e.key==='End'?days.length-1:(i+(e.key==='ArrowRight'?1:-1)+days.length)%days.length;draw(days[j]);controls.get(days[j]).focus()};controls.set(d,b)
 }
 draw(days.includes(initialDay)?initialDay:days.includes(todayLetter)?todayLetter:days[0]);
 return days.length
}
