import {auditDraft} from './roadmap-v24.js?v=2400';
/* EM Squad Coach Engine V17.1 — deterministic, no external AI or automatic publishing. */
import {sessionProgram,exerciseBank,matchExercise,instantiate} from './programs-v16.js?v=1630';
import {estimateSeconds,analyzePlan} from './prescription-analysis-v17.js?v=2400';
import {seriesPlan} from './series-v12.js?v=1200';
const plans={
 glute:{2:['fullGlute','fullGlute'],3:['glute','upperA','post'],4:['glute','upperA','quad','upperB'],5:['glute','upperA','quad','upperB','post'],6:['quad','upperA','post','quad','upperA','post']},
 back:{2:['fullBack','fullBack'],3:['upperA','lower','upperB'],4:['upperA','lower','upperB','post'],5:['upperA','quad','upperB','post','upperA'],6:['upperA','lower','upperB','upperA','lower','upperB']},
 shoulder:{2:['fullShoulder','fullShoulder'],3:['shoulderFirst','lower','upperB'],4:['shoulderFirst','lower','upperB','post'],5:['shoulderFirst','quad','upperB','post','shoulderFirst'],6:['shoulderFirst','lower','upperB','shoulderFirst','lower','upperB']},
 general:{2:['fullGeneral','fullGeneral'],3:['fullGeneral','fullGeneral','fullGeneral'],4:['lower','upperA','lower','upperA'],5:['lower','upperA','post','upperB','quad'],6:['quad','upperA','post','quad','upperA','post']}
};
export const focusOptions=[['glute','Glúteos'],['back','Dorsais e upper back'],['shoulder','Ombros'],['general','Geral · metodologia EM Squad']];
const sessionReserve=300; // five minutes for general preparation and unforeseen transitions
const days=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const weekdaysDefault={2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,4,5],6:[0,1,2,3,4,5]};
const repeatedSets=(x)=>Array.from({length:x.sets},(_,i)=>seriesPlan(x,i));
function focusedSession(type,level,day,repeated){
 if(!type.startsWith('full')||type==='full')return sessionProgram(type,level,day,repeated);
 const base=sessionProgram('full',level,day,repeated),source=type==='fullGlute'?'glute':type==='fullBack'?'upperA':type==='fullShoulder'?'shoulderFirst':'upperA';
 const priority=sessionProgram(source,level,day,repeated);
 const keys=type==='fullGlute'?['hip','abductor']:type==='fullBack'?['closePull','wideRow']:type==='fullShoulder'?['shoulder','unilateralLateral']:['closePull','lateral','triceps'];
 const additions=priority.items.filter(x=>keys.includes(x.key));const focus='Corpo inteiro · '+(type==='fullGlute'?'glúteos':type==='fullBack'?'dorsais':type==='fullShoulder'?'ombros':'geral');
 const ordered=type==='fullGeneral'?[...base.items,...additions]:[...additions,...base.items];
 base.items=ordered.filter((x,i)=>ordered.findIndex(y=>y.key===x.key)===i).map((x,i)=>{const plan=repeatedSets(x);if(i===0&&!plan.some(v=>v.seriesType==='warmup'))plan.unshift({intensity:'light',seriesType:'warmup',reps:'12–15',rir:4,rest:60,note:'Aquecimento leve, sem fadiga.'});return {...x,dayFocus:focus,sessionType:type,sets:plan.length,seriesPlan:plan}});
 return base;
}
export function designProgram({focus,level,available,minutes}){
 if(!Object.hasOwn(plans,focus)||![1,2,3].includes(level)||!Array.isArray(available)||available.length<2||available.length>6||new Set(available).size!==available.length||available.some(n=>!Number.isInteger(n)||n<0||n>6)||!Number.isInteger(minutes)||minutes<15||minutes>120)throw Error('Confira prioridade, nível, 2–6 dias e duração de 15–120 minutos.');
 const sequence=plans[focus][available.length],types=[...new Set(sequence)],letters='ABCDEF'.slice(0,types.length),week=Array(7).fill('Descanso'),items=[];
 [...available].sort((a,b)=>a-b).forEach((d,i)=>week[d]=letters[types.indexOf(sequence[i])]);
 const notes=['Base de hipertrofia EM Squad; escolha e disponibilidade informadas pelo treinador.'];
 if(available.length===2&&focus!=='general')notes.push('Dois dias: corpo inteiro com exercícios extras da prioridade escolhida. Confira recuperação entre sessões.');
 if(available.length===3&&focus==='glute')notes.push('Três dias: dois inferiores e um superior; quadríceps precisa ser conferido individualmente.');
 if(available.length===4&&focus==='glute')notes.push('Quatro dias: dois inferiores e dois superiores; confira posteriores de coxa.');
 let progression='';
 for(const [i,type] of types.entries()){
  const p=focusedSession(type,level,letters[i],sequence.filter(t=>t===type).length>1);progression=p.progression;
  const group=p.items.map(x=>({...x,seriesPlan:repeatedSets(x)}));let duration=()=>sessionReserve+group.reduce((sum,x)=>sum+estimateSeconds(x),0);
  const original=duration();
  // Keep each exercise, its warm-up and at least one valid set; remove only surplus work sets from later exercises first.
  while(duration()>minutes*60){let target=[...group].reverse().find(x=>x.seriesPlan.filter(z=>z.seriesType==='valid').length>1);if(!target)break;target.seriesPlan.splice(target.seriesPlan.findLastIndex(z=>z.seriesType==='valid'),1);target.sets=target.seriesPlan.length}
  if(duration()<original)notes.push('Treino '+letters[i]+': séries válidas reduzidas para respeitar a estimativa de tempo; confira o estímulo.');
  if(duration()>minutes*60)notes.push('Treino '+letters[i]+': tempo mínimo estimado acima do disponível. Aumente a duração ou revise a seleção.');
  items.push(...group)
 }
 return {id:'coach-engine',level,category:'Musculação',title:'EM Squad · '+focusOptions.find(x=>x[0]===focus)[1]+' · '+available.length+' dias',split:letters,week,progression,items,minutes,notes};
}
export function resolveProgram(program,catalog,bindings,excluded=[]){
 const pool=catalog.filter(x=>!excluded.includes(x.id));
 const result=instantiate(program,pool,bindings);
 if(result.missing.length)return {...result,issues:['Vincule exercícios disponíveis antes de carregar.']};
 const issues=auditDraft(result.items,program.week,catalog);
 const durations=[...new Set(result.items.map(x=>x.day))].map(day=>({day,seconds:sessionReserve+result.items.filter(x=>x.day===day).reduce((s,x)=>s+estimateSeconds(x),0)}));
 if(durations.some(x=>x.seconds>program.minutes*60))issues.push('Há sessões acima do limite estimado; revise o tempo antes de carregar.');
 // Do not silently map different exercise roles onto the same exercise within a workout.
 for(const d of durations){const ids=result.items.filter(x=>x.day===d.day).map(x=>x.exercise_id);if(new Set(ids).size!==ids.length)issues.push('Treino '+d.day+': exercícios duplicados; confirme equivalências distintas.')}
 return {...result,durations,issues};
}
export function renderCoachEngine(parent,{el,btn,sel,field,catalog,onLoad,hasAthlete,userId}){
 const panel=el('details',null,parent);panel.className='gc14-fold';el('summary','Prescrição inteligente · EM Squad',panel);el('small','Motor de regras próprio, sem IA externa. Base de hipertrofia para adultos após avaliação profissional.',panel);
 const focus=sel(panel,'Prioridade',focusOptions),level=sel(panel,'Nível',[['1','Iniciante'],['2','Intermediário'],['3','Avançado']]),frequency=sel(panel,'Frequência',[2,3,4,5,6].map(n=>[String(n),n+' dias por semana'])),time=field(panel,'Tempo disponível por sessão (min)','number','60');level.value='2';frequency.value='5';time.min=15;time.max=120;
 const daybox=el('div',null,panel),checks=days.map((d,i)=>{const l=el('label',null,daybox),c=el('input',null,l);c.type='checkbox';c.style.width='auto';l.append(' '+d);c.checked=weekdaysDefault[5].includes(i);return c});frequency.onchange=()=>{checks.forEach((c,i)=>c.checked=weekdaysDefault[+frequency.value].includes(i));clear()};checks.forEach(c=>c.onchange=()=>{frequency.value=String(checks.filter(x=>x.checked).length);clear()});
 if(userId){try{const key='gc.em33.draft:'+userId,p=JSON.parse(sessionStorage.getItem(key)||'null');sessionStorage.removeItem(key);if(p&&Number.isFinite(p.at)&&Date.now()-p.at>=0&&Date.now()-p.at<300000&&focusOptions.some(x=>x[0]===p.focus)&&[1,2,3].includes(p.level)&&[2,3,4,5,6].includes(p.frequency)&&Number.isInteger(p.minutes)&&p.minutes>=20&&p.minutes<=120){focus.value=p.focus;level.value=String(p.level);frequency.value=String(p.frequency);time.value=String(p.minutes);checks.forEach((c,i)=>c.checked=weekdaysDefault[p.frequency].includes(i));panel.open=true;el('small','Parâmetros recebidos da EM Intelligence. Confira dias, aluno, avaliação e exercícios antes de gerar.',panel)}}catch{}}
 const equipment=el('details',null,panel);el('summary','Equipamentos e exercícios indisponíveis',equipment);el('small','Marque os exercícios que devem ser excluídos. Confirme também cada equivalência antes de carregar.',equipment);
 const search=field(equipment,'Buscar exercício ou equipamento','search');const exclusions=catalog.map(x=>{const l=el('label',null,equipment),c=el('input',null,l);c.type='checkbox';c.style.width='auto';l.append(' '+x.name+(x.equipment?' · '+x.equipment:''));c.onchange=clear;return {id:x.id,c,label:l,text:(x.name+' '+(x.equipment||'')).toLowerCase()}});search.oninput=()=>{for(const x of exclusions)x.label.hidden=!x.text.includes(search.value.toLowerCase())};
 const consent=el('label',null,panel),confirmed=el('input',null,consent);confirmed.type='checkbox';confirmed.style.width='auto';consent.append(' Revisei anamnese, aptidão, dores/limitações, equipamentos e adequação para este aluno adulto. Não há impedimento pendente que exija avaliação antes de prescrever.');
 const area=el('div',null,panel);function clear(){area.replaceChildren()}focus.onchange=level.onchange=time.oninput=clear;
 btn(panel,'Gerar sugestão',()=>{if(!hasAthlete())throw Error('Selecione o aluno.');if(!confirmed.checked)throw Error('Revise a avaliação individual antes de gerar.');const available=checks.flatMap((c,i)=>c.checked?[i]:[]),program=designProgram({focus:focus.value,level:+level.value,available,minutes:+time.value}),excluded=exclusions.filter(x=>x.c.checked).map(x=>x.id),pool=catalog.filter(x=>!excluded.includes(x.id));clear();
 el('h3',program.title,area);el('p',program.week.map((d,i)=>days[i]+': '+d).join(' · '),area);for(const n of program.notes)el('p',n,area);
 const mapping=el('details',null,area);el('summary','Exercícios e equivalências da biblioteca',mapping);const bindings={};let missing=0;
 const status=el('div',null,area);const refresh=()=>{status.replaceChildren();const result=resolveProgram(program,catalog,bindings,excluded);if(result.missing.length){el('p','Vincule: '+result.missing.map(k=>exerciseBank[k][0]).join(', '),status);return}const analysis=analyzePlan({items:result.items,week:program.week,catalog,starts:'2026-01-05'});for(const d of result.durations){const g=result.items.filter(x=>x.day===d.day);const detail=el('details',null,status);el('summary',d.day+' · '+g[0].dayFocus+' · ~'+Math.ceil(d.seconds/60)+' min',detail);for(const x of g)el('p',x.name+' · '+x.seriesPlan.filter(z=>z.seriesType==='valid').length+' válidas · '+x.reps+' · RIR '+x.rir,detail)}el('p',analysis.sets+' séries válidas na semana · '+analysis.warnings.length+' pares de dias consecutivos com sobreposição mapeada.',status);for(const w of analysis.warnings)el('small',w.letters+': '+w.muscles.join(', '),status);for(const m of result.issues)el('p',m,status);el('small','Estimativa inclui 5 min de margem para preparação geral e imprevistos; mapeamento depende da biblioteca. Sem cargas prescritas automaticamente. Confira prioridades, recuperação e grupos musculares.',status)};
 for(const key of [...new Set(program.items.map(x=>x.key))]){const match=matchExercise(key,pool);const c=sel(mapping,exerciseBank[key][0],[['','Selecione equivalente'],...pool.map(x=>[x.id,x.name+(x.equipment?' · '+x.equipment:'')])]);c.value=match?.id||'';bindings[key]=c.value;if(!c.value)missing++;c.onchange=()=>{bindings[key]=c.value;refresh()}}mapping.open=missing>0;refresh();
 btn(area,'Carregar rascunho editável',()=>{if(!confirmed.checked||!hasAthlete())throw Error('Revise a avaliação e o aluno.');const result=resolveProgram(program,catalog,bindings,excluded);if(result.missing.length||result.issues.length)throw Error([...result.issues,...result.missing.map(k=>exerciseBank[k][0])].join(' · '));if(!confirm('Confirma a adequação dos exercícios e equipamentos selecionados? A ficha será apenas um rascunho.'))return;return onLoad(program,result.items)});
 });return panel
}
