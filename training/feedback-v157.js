/* Gym Club V157 — factual, local feedback assistant. No automatic prescription or message. */
import {clubDay,addDay,readPages} from './followup-v156.js?v=15600';
const KIND={weekly:7,fortnightly:15,training:30};
export const feedbackKinds=Object.freeze(Object.keys(KIND));
const stamp=v=>typeof v==='string'?Date.parse(v):NaN;
const day=v=>Number.isFinite(stamp(v))?clubDay(new Date(v)):null;
const num=v=>(typeof v!=='string'&&typeof v!=='number')||v===''||(typeof v==='string'&&!v.trim())?null:Number.isFinite(Number(v))?Number(v):null;
const integer=(v,min,max)=>{const x=num(v);return Number.isInteger(x)&&x>=min&&x<=max?x:null};
const fmt=v=>v===null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:2});
const shortDate=v=>v?v.split('-').slice(1).reverse().join('/'):'—';
const norm=v=>String(v??'').replace(/\s+/g,' ').trim();
const bounded=(v,n=70)=>{const s=norm(v);return s.length>n?s.slice(0,n-1)+'…':s};
export function feedbackWindow(kind,now=new Date()){
 if(!feedbackKinds.includes(kind)||!Number.isFinite(+now))throw Error('Escolha o tipo de feedback.');
 const period=KIND[kind],end=clubDay(now),start=addDay(end,1-period),previousEnd=addDay(start,-1),previousStart=addDay(previousEnd,1-period);
 return {period,start,end,previousStart,previousEnd};
}
const inWindow=(value,from,to,now)=>{const d=day(value);return d&&d>=from&&d<=to&&stamp(value)<=+now};
const unique=rows=>[...new Map(rows.map(r=>[r.id,r])).values()];
const validSet=x=>{if(!x||x.kind==='cardio'||x.extra||x.seriesType&&x.seriesType!=='valid')return false;const k=num(x.kg),r=integer(x.reps,1,10000);return k!==null&&k>=0&&r!==null};
function periodStats(rows){
 if(rows===null)return null;
 const setsKnown=rows.every(r=>Array.isArray(r.sets)),sets=setsKnown?rows.flatMap(r=>r.sets).filter(validSet):null;
 return {sessions:rows.length,days:new Set(rows.map(r=>day(r.performed_at))).size,validSets:sets?.length??null,volume:sets?sets.reduce((n,x)=>n+num(x.kg)*num(x.reps),0):null};
}
function compareLoads(current,previous){
 if(current===null||previous===null||!current.every(r=>Array.isArray(r.sets))||!previous.every(r=>Array.isArray(r.sets)))return null;
 const peak=rows=>{
  const out=new Map();
  for(const row of rows)for(const x of row.sets){
   if(!validSet(x)||!x.exercise_id||num(x.kg)<=0)continue;
   const rir=integer(x.rir,0,10),reps=integer(x.reps,1,10000);if(rir===null)continue;
   // Same ID, repetitions, actual logged RIR and recorded execution prescription.
   const method=norm(x.prescribed?.method||x.prescribed?.technique||''),tempo=norm(x.prescribed?.tempo||'');
   const key=JSON.stringify([x.exercise_id,reps,rir,method,tempo]),v={exercise:x.exercise_id,name:bounded(x.name||'Exercício'),reps,rir,load:num(x.kg),date:day(row.performed_at)};
   const old=out.get(key);if(!old||v.load>old.load||v.load===old.load&&v.date>old.date)out.set(key,v);
  }
  return out;
 };
 const a=peak(current),b=peak(previous),changes=[];
 for(const [key,v] of a){const old=b.get(key);if(old&&v.load!==old.load)changes.push({...v,previous:old.load,previousDate:old.date,delta:v.load-old.load})}
 changes.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)||a.name.localeCompare(b.name,'pt-BR'));
 const seen=new Set();return changes.filter(x=>{if(seen.has(x.exercise))return false;seen.add(x.exercise);return true}).slice(0,3);
}
function checkSummary(rows,window,now){
 if(rows===null)return null;
 const accepted=unique(rows.filter(r=>['weekly','monthly'].includes(r.kind)&&typeof r.period_end==='string'&&r.period_end<=window.end&&Number.isFinite(stamp(r.submitted_at))&&stamp(r.submitted_at)<=+now));
 const current=accepted.filter(r=>inWindow(r.submitted_at,window.start,window.end,now)).sort((a,b)=>stamp(b.submitted_at)-stamp(a.submitted_at));
 const previous=accepted.filter(r=>inWindow(r.submitted_at,window.previousStart,window.previousEnd,now)).sort((a,b)=>stamp(b.submitted_at)-stamp(a.submitted_at));
 const latest=current[0],prior=latest?previous.find(r=>r.kind===latest.kind):null;
 const answers=r=>{if(!r)return null;const max=r.kind==='weekly'?7:31;return {planned:integer(r.planned,0,max),done:integer(r.done,0,max),sleep:integer(r.sleep,0,10),energy:integer(r.energy,0,10),recovery:integer(r.recovery,0,10),pain:r.pain==='Sim'?true:r.pain==='Não'?false:null}};
 return {current:current.length,previous:previous.length,latest:latest?{kind:latest.kind,end:latest.period_end,sent:day(latest.submitted_at),reviewed:!!latest.reviewed_at,...answers(latest)}:null,prior:prior?{end:prior.period_end,...answers(prior)}:null};
}
function planSummary(rows,today){
 if(rows===null)return null;
 const known=unique(rows.filter(r=>typeof r.starts==='string'&&typeof r.ends==='string'&&r.starts<=r.ends)).map(r=>({id:r.id,title:bounded(r.title||'Ficha sem nome',75),starts:r.starts,ends:r.ends}));
 const active=known.filter(r=>r.starts<=today&&r.ends>=today).sort((a,b)=>b.starts.localeCompare(a.starts));
 const upcoming=known.filter(r=>r.starts>today&&r.starts<=addDay(today,30)).sort((a,b)=>a.starts.localeCompare(b.starts));
 const previous=known.filter(r=>r.ends<today).sort((a,b)=>b.ends.localeCompare(a.ends));
 return {active,upcoming,previous};
}
export function buildFeedbackReport({athlete,name,kind='weekly',sessions=null,checks=null,plans=null,now=new Date()}){
 if(!athlete)throw Error('Selecione o aluno.');
 const window=feedbackWindow(kind,now);
 const own=rows=>Array.isArray(rows)?unique(rows.filter(r=>r.athlete===athlete&&r.id)):null;
 const ss=own(sessions),cc=own(checks),pp=own(plans);
 const slice=(from,to)=>ss===null?null:ss.filter(r=>inWindow(r.performed_at,from,to,now));
 const current=slice(window.start,window.end),previous=slice(window.previousStart,window.previousEnd);
 const stats=periodStats(current),previousStats=periodStats(previous),loads=compareLoads(current,previous),check=checkSummary(cc,window,now),plan=kind==='training'?planSummary(pp,window.end):null;
 const unavailable=[stats===null?'treinos':null,stats&&stats.validSets===null||previousStats&&previousStats.validSets===null?'séries':null,check===null?'check-ins':null,kind==='training'&&plan===null?'fichas':null].filter(Boolean);
 return {athlete,name:bounded(name,90),kind,window,stats,previousStats,loads,check,plan,unavailable,generatedAt:now.toISOString()};
}
export async function fetchFeedbackReport({db,coach,athlete,name,kind,now=new Date()}){
 if(!coach||!athlete)throw Error('Selecione um aluno na área profissional.');
 const window=feedbackWindow(kind,now),start=window.previousStart+'T00:00:00-03:00',end=now.toISOString();
 const query=(table,fields)=>db.from(table).select(fields,{count:'exact'}).eq('athlete',athlete);
 const data=await Promise.allSettled([
  readPages(()=>query('gr6_sessions','id,athlete,performed_at,sets').gte('performed_at',start).lte('performed_at',end),{pageSize:100,max:1000}),
  readPages(()=>query('gc_cycle_checkins','id,athlete,kind,period_end,submitted_at,reviewed_at,planned:answers->>planned,done:answers->>done,sleep:answers->>sleep,energy:answers->>energy,recovery:answers->>recovery,pain:answers->>pain').gte('submitted_at',start).lte('submitted_at',end).lte('period_end',window.end),{pageSize:100,max:500}),
  kind==='training'?readPages(()=>query('gr6_plans','id,athlete,title,starts,ends').gte('ends',window.previousStart).lte('starts',addDay(window.end,30)),{pageSize:100,max:500}):Promise.resolve([])
 ]);
 const v=data.map(x=>x.status==='fulfilled'?x.value:null);
 return buildFeedbackReport({athlete,name,kind,now,sessions:v[0],checks:v[1],plans:v[2]});
}
const fullDate=v=>v?v.split('-').reverse().join('/'):'—';
const periodText=w=>fullDate(w.start)+' a '+fullDate(w.end);
export function feedbackMessage(report){
 const {name,window,kind,stats,previousStats,loads,check,plan,unavailable}=report;
 const first=bounded(name.split(' ')[0],45);
 const out=[first?'Olá, '+first+'!':'Olá!',(kind==='training'?'Vamos revisar a transição da sua ficha.':'Vamos revisar nosso acompanhamento.')+' Período: '+periodText(window)+' ('+window.period+' dias, incluindo hoje).'];
 if(stats!==null){
  out.push('Treinos registrados: '+stats.sessions+' sessão(ões) em '+stats.days+' dia(s).'+(previousStats!==null?' No período anterior: '+previousStats.days+' dia(s) e '+previousStats.sessions+' sessão(ões).':'')+(stats.validSets!==null?' Séries válidas: '+fmt(stats.validSets)+'.':''));
  if(stats.sessions===0)out.push('Não localizei treinos registrados neste período. Vamos conferir se houve treino sem registro ou alguma mudança na rotina.');
 }else out.push('Não consegui consultar os registros de treino neste momento.');
 if(loads?.length){const examples=loads.slice(0,2).map(x=>x.name+': '+fmt(x.previous)+' → '+fmt(x.load)+' kg ('+x.reps+' reps, RIR '+x.rir+')');out.push('Maiores cargas registradas em séries comparáveis: '+examples.join('; ')+'. Vamos conferir a execução e o contexto.')}
 if(check===null)out.push('Os check-ins não puderam ser consultados.');
 else if(check.latest){
  const x=check.latest,details=[];if(x.done!==null&&x.planned!==null)details.push(x.done+' de '+x.planned+' dias planejados, conforme sua resposta');
  if(x.sleep!==null)details.push('sono '+x.sleep+'/10');if(x.energy!==null)details.push('disposição '+x.energy+'/10');if(x.recovery!==null)details.push('recuperação '+x.recovery+'/10');
  out.push('Seu check-in '+(x.kind==='weekly'?'semanal':'mensal')+' enviado em '+shortDate(x.sent)+(details.length?': '+details.join(', '):' foi localizado')+'.'+(x.pain===true?' Você relatou dor ou incômodo; vamos conversar antes de decidir qualquer ajuste.':''));
 }else out.push('Não localizei check-in enviado neste período. Vamos combinar o próximo acompanhamento.');
 if(kind==='training'&&plan!==null){
  const lines=[];if(plan.active.length===1){const x=plan.active[0];lines.push('Ficha ativa: '+x.title+' (até '+shortDate(x.ends)+')');}else if(plan.active.length>1)lines.push('Há '+plan.active.length+' fichas ativas; precisamos confirmar a ficha de referência');else lines.push('Não há ficha ativa no registro');
  if(plan.upcoming.length===1){const x=plan.upcoming[0];lines.push('Ficha programada: '+x.title+' (início '+shortDate(x.starts)+')');}else if(plan.upcoming.length>1)lines.push('Há '+plan.upcoming.length+' fichas programadas nos próximos 30 dias; precisamos confirmar a próxima');
  if(!plan.upcoming.length)lines.push('Não localizei próxima ficha programada para os próximos 30 dias');
  out.push(lines.join('. ')+'.');
 }
 if(unavailable.length)out.push('Parte dos registros ficou indisponível ('+unavailable.join(', ')+'). Vamos conferir antes de concluir.');
 const human=['Pontos positivos: [revisar]','Dificuldades e recuperação: [conversar com o aluno]',kind==='training'?'Orientações para a próxima ficha: [definir após revisão]':'Próximos passos: [definir após revisão]'];
 // Preserve required human review markers even with long names or unexpected records.
 const end=human.join('\n\n'),limit=1750-end.length-2,parts=[];
 for(const paragraph of out){if([...parts,paragraph].join('\n\n').length<=limit-70)parts.push(paragraph)}
 if(parts.length!==out.length)parts.push('Confira os demais dados no relatório antes de concluir.');
 return parts.join('\n\n')+'\n\n'+end;
}
export function validateFeedbackReview({generated,kind,generatedKind,approved,message}){
 if(!generated)return;
 if(kind!==generatedKind)throw Error('O tipo de feedback mudou. Prepare novamente ou descarte o rascunho.');
 if(/\[(?:revisar|conversar com o aluno|definir após revisão)\]/i.test(message))throw Error('Complete os campos do rascunho antes de enviar.');
 if(!approved)throw Error('Confirme que revisou e personalizou o feedback antes de enviar.');
}
export function renderFeedbackEvidence(parent,{el,report}){
 parent.replaceChildren();parent.className='gc157-evidence';
 const heading=el('div',null,parent);heading.className='gc157-report-head';el('strong','Relatório individual',heading);el('small',periodText(report.window)+' · '+report.window.period+' dias, inclui hoje',heading);
 const {stats,previousStats,loads,check,plan,unavailable}=report;
 if(unavailable.length){const warn=el('p','Consulta parcial: '+unavailable.join(', ')+'. Dados ausentes não são tratados como zero.',parent);warn.className='gc157-warning';warn.setAttribute('role','status')}
 const grid=el('div',null,parent);grid.className='gc157-metrics';
 for(const [label,a,b] of [['Dias com treino',stats?.days??null,previousStats?.days??null],['Sessões registradas',stats?.sessions??null,previousStats?.sessions??null],['Séries válidas',stats?.validSets??null,previousStats?.validSets??null],['Volume registrado (kg)',stats?.volume??null,previousStats?.volume??null]]){
  const c=el('div',null,grid);el('small',label,c);el('strong',fmt(a),c);el('small','Anterior: '+fmt(b),c);
 }
 const detail=el('details',null,parent);el('summary','Comparações de carga e check-in',detail);
 if(loads===null)el('p','Comparação de carga indisponível.',detail);
 else if(!loads.length)el('p','Sem variação de carga em séries comparáveis identificada. Isso não significa falta de evolução.',detail);
 else for(const x of loads)el('p',x.name+' · '+fmt(x.previous)+' → '+fmt(x.load)+' kg · '+x.reps+' reps / RIR '+x.rir+' · '+shortDate(x.previousDate)+' → '+shortDate(x.date),detail);
 if(loads?.length)el('small','Comparação da maior carga registrada por período, mesma identificação, repetições e RIR, com os campos de execução registrados coincidentes. Não é diagnóstico nem prova de ganho de força.',detail);
 if(check===null)el('p','Check-ins indisponíveis.',detail);
 else{
  el('p','Check-ins enviados: '+check.current+' · anterior: '+check.previous,detail);
  if(check.latest){const x=check.latest;el('small',(x.kind==='weekly'?'Semanal':'Mensal')+' · período encerrado '+shortDate(x.end)+' · enviado '+shortDate(x.sent)+(x.reviewed?' · revisado':' · para revisar'),detail);
   for(const [k,label] of [['done','Dias treinados'],['planned','Dias planejados'],['sleep','Sono /10'],['energy','Disposição /10'],['recovery','Recuperação /10']])if(x[k]!==null)el('p',label+': '+fmt(x[k])+(check.prior?.[k]!=null?' · anterior: '+fmt(check.prior[k]):''),detail);
   if(x.pain===true){const warning=el('p','Dor ou incômodo autorrelatado: converse antes de decidir qualquer ajuste.',detail);warning.className='gc157-warning';detail.open=true}
  }
 }
 if(plan!==null){const plans=el('details',null,parent);el('summary','Fichas e transição',plans);plans.open=true;
  for(const [title,items] of [['Ativas',plan.active],['Programadas (30 dias)',plan.upcoming],['Encerradas no período consultado',plan.previous]]){el('strong',title,plans);if(!items.length)el('small','Nenhuma localizada.',plans);else for(const p of items.slice(0,3))el('p',p.title+' · '+shortDate(p.starts)+' a '+shortDate(p.ends),plans);if(items.length>3)el('small','+'+(items.length-3)+' registro(s)',plans)}
 }
 el('small','Dados de treinos registrados e check-ins autorrelatados. Revise a mensagem antes de enviar.',parent);
}
