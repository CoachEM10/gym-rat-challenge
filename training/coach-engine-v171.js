import {anamneseTrainingProfile,answerText} from './anamnese-profile-v178.js?v=17800';
import {auditDraft} from './roadmap-v24.js?v=2400';
/* EM Squad Coach Engine V17.1 — deterministic, no external AI or automatic publishing. */
import {sessionProgram,exerciseBank,matchExercise,instantiate} from './programs-v16.js?v=17900';
import {estimateSeconds,analyzePlan} from './prescription-analysis-v17.js?v=16800';
import {seriesPlan} from './series-v12.js?v=1200';
import {renderPreviewEditor} from './em-preview-editor-v53.js?v=18200';
import {renderMethodSettings,adjustMethod} from './em-method-v60.js?v=18500';
const plans={
 glute:{2:['fullGlute','fullGlute'],3:['glute','upperA','post'],4:['glute','upperA','quad','upperB'],5:['glute','upperA','quad','upperB','post'],6:['quad','upperA','post','quad','upperA','post']},
 back:{2:['fullBack','fullBack'],3:['upperA','lower','upperB'],4:['upperA','lower','upperB','post'],5:['upperA','quad','upperB','post','upperA'],6:['upperA','lower','upperB','upperA','lower','upperB']},
 shoulder:{2:['fullShoulder','fullShoulder'],3:['shoulderFirst','lower','upperB'],4:['shoulderFirst','lower','upperB','post'],5:['shoulderFirst','quad','upperB','post','shoulderFirst'],6:['shoulderFirst','lower','upperB','shoulderFirst','lower','upperB']},
 general:{2:['fullGeneral','fullGeneral'],3:['fullGeneral','fullGeneral','fullGeneral'],4:['lower','upperA','lower','upperA'],5:['lower','upperA','post','upperB','quad'],6:['quad','upperA','post','quad','upperA','post']}
};
export const focusOptions=[['general','Geral · sem prioridade'],['glute','Glúteos'],['quad','Quadríceps'],['post','Posteriores de coxa'],['back','Dorsais e upper back'],['shoulder','Ombros'],['chest','Peitoral'],['biceps','Bíceps'],['triceps','Tríceps'],['calf','Panturrilhas']];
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
export const threeDayDivisions=[['single','A · treino único (corpo inteiro)'],['lower','ABC · foco em inferiores'],['mixed','ABC · misto'],['upper','ABC · foco em superiores']];
const threeDayLayouts={single:['fullBalanced'],lower:['quad','upperBalanced','post'],mixed:['lower','upperBalanced','fullBalanced'],upper:['upperBalanced','lower','upperAlt']};
export function designProgram({focus,priorities,level,available,minutes,division3,preserveVolume=false}){
 if(division3!==undefined)return designThreeDays({focus,priorities,level,available,minutes,division3,preserveVolume});
 if(priorities!==undefined){if(!Array.isArray(priorities)||!priorities.length||new Set(priorities).size!==priorities.length||priorities.some(v=>!focusOptions.some(x=>x[0]===v))||priorities.includes('general')&&priorities.length>1)throw Error('Escolha prioridades válidas ou Geral.');if(priorities.length>1||!Object.hasOwn(plans,priorities[0]))return designMulti({priorities,level,available,minutes,preserveVolume});focus=priorities[0];}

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
  while(!preserveVolume&&duration()>minutes*60){let target=[...group].reverse().find(x=>x.seriesPlan.filter(z=>z.seriesType==='valid').length>1);if(!target)break;target.seriesPlan.splice(target.seriesPlan.findLastIndex(z=>z.seriesType==='valid'),1);target.sets=target.seriesPlan.length}
  if(duration()<original)notes.push('Treino '+letters[i]+': séries válidas reduzidas para respeitar a estimativa de tempo; confira o estímulo.');
  if(duration()>minutes*60)notes.push('Treino '+letters[i]+': tempo mínimo estimado acima do disponível. Aumente a duração ou revise a seleção.');
  items.push(...group)
 }
 return {id:'coach-engine',level,category:'Musculação',title:'EM Squad · '+focusOptions.find(x=>x[0]===focus)[1]+' · '+available.length+' dias',split:letters,week,progression,items,minutes,notes};
}
const prioritySources={glute:['lower','glute',['hip','abductor']],quad:['lower','quad',['squat','extension']],post:['lower','post',['lying','stiff']],back:['upper','upperA',['closePull','wideRow']],shoulder:['upper','shoulderFirst',['shoulder','unilateralLateral']],chest:['upper','chestPriority',['press']],biceps:['upper','bicepsPriority',['biceps']],triceps:['upper','tricepsPriority',['triceps','overheadTri']],calf:['lower','calfPriority',['calf']]};
function designThreeDays({focus,priorities,level,available,minutes,division3,preserveVolume=false}){
 if(!Object.hasOwn(threeDayLayouts,division3)||available?.length!==3)throw Error('Escolha uma divisão válida para três dias.');
 designProgram({focus:'general',level,available,minutes});
 const chosen=priorities??[focus||'general'];
 if(!Array.isArray(chosen)||!chosen.length||new Set(chosen).size!==chosen.length||chosen.some(v=>!focusOptions.some(x=>x[0]===v))||chosen.includes('general')&&chosen.length>1)throw Error('Confira as prioridades.');
 const types=threeDayLayouts[division3],letters='ABC'.slice(0,types.length),week=Array(7).fill('Descanso'),notes=['Divisão escolhida pelo treinador. Confira o volume e a recuperação individual.'],items=[],groups=types.map(()=>[]);let progression='';
 [...available].sort((a,b)=>a-b).forEach((d,i)=>week[d]=letters[types.length===1?0:i]);
 const region=t=>t.startsWith('full')?'full':t.startsWith('upper')?'upper':'lower';
 for(const id of chosen.filter(v=>v!=='general')){const [r]=prioritySources[id];const candidates=types.flatMap((t,i)=>region(t)===r||region(t)==='full'?[i]:[]);const target=candidates.reduce((a,b)=>groups[a].length<=groups[b].length?a:b);groups[target].push(id)}
 for(const [i,type] of types.entries()){
 const day=letters[i],repeated=types.length===1,base=sessionProgram(type,level,day,repeated),head=[];progression=base.progression;
 for(const id of groups[i]){const [,source,keys]=prioritySources[id];head.push(...sessionProgram(source,level,day,repeated).items.filter(x=>keys.includes(x.key)))}
 const label=base.items[0].dayFocus+(groups[i].length?' · ênfase '+groups[i].map(id=>focusOptions.find(x=>x[0]===id)[1]).join(', '):'');
 const group=[...head,...base.items].filter((x,j,all)=>all.findIndex(y=>y.key===x.key)===j).map((x,j)=>{const plan=repeatedSets(x);if(j===0&&!plan.some(z=>z.seriesType==='warmup'))plan.unshift({intensity:'light',seriesType:'warmup',reps:'12–15',rir:4,rest:60,note:'Aquecimento leve, sem fadiga.'});return {...x,day,dayFocus:label,sets:plan.length,seriesPlan:plan}});
 const duration=()=>sessionReserve+group.reduce((n,x)=>n+estimateSeconds(x),0),original=duration();
 while(!preserveVolume&&duration()>minutes*60){const target=[...group].reverse().find(x=>x.seriesPlan.filter(z=>z.seriesType==='valid').length>1);if(!target)break;target.seriesPlan.splice(target.seriesPlan.findLastIndex(z=>z.seriesType==='valid'),1);target.sets=target.seriesPlan.length}
 if(duration()<original)notes.push('Treino '+day+': séries ajustadas à duração disponível.');
 if(duration()>minutes*60)notes.push('Treino '+day+': duração mínima excedida. Revise a seleção ou o tempo.');
 items.push(...group)
 }
 return {id:'coach-engine',level,category:'Musculação',title:'EM Squad · '+threeDayDivisions.find(x=>x[0]===division3)[1]+' · 3 dias',split:letters,week,progression,items,minutes,notes,priorities:chosen,division3};
}
function designMulti({priorities,level,available,minutes,preserveVolume=false}){
 // Validate standard settings before building additional priority sessions.
 designProgram({focus:'general',level,available,minutes});
 const daysSorted=[...available].sort((a,b)=>a-b),count=daysSorted.length,letters='ABCDEF'.slice(0,count),week=Array(7).fill('Descanso');
 const types=count<=3?Array(count).fill('full'):plans.general[count],groups=types.map(()=>[]),cursor={lower:0,upper:0};
 const names=priorities.map(v=>focusOptions.find(x=>x[0]===v)[1]);
 for(const id of priorities){const [region]=prioritySources[id];const candidates=types.flatMap((t,i)=>t==='full'||(region==='lower'?['lower','quad','post'].includes(t):['upperA','upperB'].includes(t))?[i]:[]);const chosen=candidates[cursor[region]++%candidates.length];groups[chosen].push(id)}
 const items=[],notes=['Prioridades combinadas: '+names.join(', ')+'. Os exercícios prioritários entram no início de sessões compatíveis; os outros grupos permanecem na base. Não há meta universal de séries.'];let progression='';
 for(let i=0;i<count;i++){
  const day=letters[i],base=focusedSession(types[i],level,day,types.filter(t=>t===types[i]).length>1),priority=groups[i],head=[];
  week[daysSorted[i]]=day;progression=base.progression;
  for(const id of priority){const [,source,keys]=prioritySources[id],p=sessionProgram(source,level,day,false);head.push(...p.items.filter(x=>keys.includes(x.key)))}
  const label=priority.length?base.items[0].dayFocus+' · ênfase '+priority.map(v=>focusOptions.find(x=>x[0]===v)[1]).join(', '):base.items[0].dayFocus;
  const group=[...head,...base.items].filter((x,j,all)=>all.findIndex(y=>y.key===x.key)===j).map((x,j)=>{const plan=repeatedSets(x);if(j===0&&!plan.some(z=>z.seriesType==='warmup'))plan.unshift({intensity:'light',seriesType:'warmup',reps:'12–15',rir:4,rest:60,note:'Aquecimento leve, sem fadiga.'});return {...x,day,dayFocus:label,sets:plan.length,seriesPlan:plan}});
  const duration=()=>sessionReserve+group.reduce((n,x)=>n+estimateSeconds(x),0),original=duration();
  while(!preserveVolume&&duration()>minutes*60){const target=[...group].reverse().find(x=>x.seriesPlan.filter(z=>z.seriesType==='valid').length>1);if(!target)break;target.seriesPlan.splice(target.seriesPlan.findLastIndex(z=>z.seriesType==='valid'),1);target.sets=target.seriesPlan.length}
  if(duration()<original)notes.push('Treino '+day+': séries reduzidas conforme tempo; confira todas as prioridades.');
  if(duration()>minutes*60)notes.push('Treino '+day+': tempo mínimo excedido. Aumente a duração ou reduza prioridades.');
  items.push(...group);
 }
 return {id:'coach-engine',level,category:'Musculação',title:'EM Squad · '+names.join(' + ')+' · '+count+' dias',split:letters,week,progression,items,minutes,notes,priorities:[...priorities]};
}
const priorityRank={none:0,minimum:1,medium:2,maximum:3};
const muscleKeys={glute:['hip','abductor','bulgaro','cross'],quad:['squat','squat2','leg','extension','lunge','bench','medball'],post:['lying','seated','stiff','rdl'],back:['row','pulldown','closePull','wideRow','pullover'],shoulder:['shoulder','lateral','rearDelt','facePull','frontRaise','unilateralLateral'],chest:['press'],biceps:['biceps'],triceps:['triceps','overheadTri'],calf:['calf'],core:['abs']};
const keyMuscle=key=>Object.keys(muscleKeys).find(m=>muscleKeys[m].includes(key))||'other';
const lowerMuscles=new Set(['glute','quad','post','calf']);
export function normalizePriorityLevels(levels={}){
 const out={};for(const [id] of focusOptions)if(id!=='general')out[id]=Object.hasOwn(priorityRank,levels?.[id])?levels[id]:'none';return out;
}
export function designPreferredProgram({priorityLevels={},level,available,minutes,division3,exerciseCount='auto',catalog=[]}){
 const ranks=normalizePriorityLevels(priorityLevels),rank=x=>priorityRank[ranks[keyMuscle(x.key)]]??0,fillRank=x=>rank(x)===1?-1:rank(x);
 const selected=Object.keys(ranks).filter(id=>priorityRank[ranks[id]]>=2).sort((a,b)=>priorityRank[ranks[b]]-priorityRank[ranks[a]]);
 const explicit=exerciseCount!=='auto',target=explicit?Number(exerciseCount):null;
 if(explicit&&(!Number.isInteger(target)||target<4||target>8))throw Error('Escolha de 4 a 8 exercícios por treino.');
 const program=designProgram({priorities:selected.length?selected:['general'],level,available,minutes,division3,preserveVolume:explicit});
 const days=[...new Set(program.items.map(x=>x.day))],items=[];
 for(const day of days){
  const base=program.items.filter(x=>x.day===day),label=base[0].dayFocus;
  const region=base.some(x=>lowerMuscles.has(keyMuscle(x.key)))?base.some(x=>!lowerMuscles.has(keyMuscle(x.key)))?'full':'lower':'upper';
  const allowed=x=>region==='full'||(region==='lower')===lowerMuscles.has(keyMuscle(x.key));
  const templates=region==='lower'?['glute','quad','post','lower','calfPriority','fullBalanced']:region==='upper'?['upperBalanced','upperAlt','upperA','upperB','shoulderFirst','chestPriority','bicepsPriority','tricepsPriority']:['fullBalanced','glute','quad','post','upperBalanced','upperAlt','upperA','upperB','calfPriority'];
  const pool=templates.flatMap(t=>sessionProgram(t,level,day,false).items).filter(allowed).filter((x,i,a)=>a.findIndex(y=>y.key===x.key)===i);
  const ordered=base.slice().sort((a,b)=>rank(b)-rank(a));
  let group=ordered.slice();
  if(explicit){
   if(group.length>target){
    // Keep coverage across the original muscle groups, then allocate remaining slots by priority.
    const distinct=[],seen=new Set();for(const x of ordered){const m=keyMuscle(x.key);if(!seen.has(m)){seen.add(m);distinct.push(x)}}
    const chosen=new Set([...distinct.slice(0,target),...ordered.filter(x=>!distinct.includes(x)).slice(0,Math.max(0,target-distinct.length))].map(x=>x.key));group=ordered.filter(x=>chosen.has(x.key));
   }
   while(group.length<target){
    const used=new Set(group.map(x=>x.key)),matched=new Set(group.map(x=>matchExercise(x.key,catalog)?.id).filter(Boolean));
    const candidates=pool.filter(x=>!used.has(x.key)&&(!matchExercise(x.key,catalog)||!matched.has(matchExercise(x.key,catalog).id)));
    // Prefer catalog matches, higher priority and variety; never duplicate a movement ID.
    candidates.sort((a,b)=>Number(!!matchExercise(b.key,catalog))-Number(!!matchExercise(a.key,catalog))||fillRank(b)-fillRank(a)||Number(group.some(x=>keyMuscle(x.key)===keyMuscle(a.key)))-Number(group.some(x=>keyMuscle(x.key)===keyMuscle(b.key))));
    const next=candidates[0];if(!next)throw Error('Não há exercícios distintos suficientes para completar o treino '+day+'. Revise a biblioteca ou a quantidade.');
    const plan=repeatedSets(next).filter(x=>x.seriesType==='valid');
    group.push({...next,day,dayFocus:label,sessionType:base[0].sessionType,sets:plan.length,seriesPlan:plan});
   }
   if(group.length!==target)throw Error('Não foi possível completar o treino '+day+'.');
  }
  group.sort((a,b)=>rank(b)-rank(a));
  // Maximum priority gets one extra valid series per session when the selected profile permits.
  const emphasized=group.find(x=>rank(x)===3&&x.seriesPlan.filter(z=>z.seriesType==='valid').length<(level===1?2:4));
  if(emphasized){const plan=repeatedSets(emphasized),last=plan.findLast(x=>x.seriesType==='valid');if(last){const proposed={...emphasized,sets:plan.length+1,seriesPlan:[...plan,{...last}]},i=group.indexOf(emphasized);if(explicit||sessionReserve+group.reduce((n,x,j)=>n+estimateSeconds(j===i?proposed:x),0)<=minutes*60)group[i]=proposed}}
  if(group.length&&!group[0].seriesPlan.some(x=>x.seriesType==='warmup')){const x=group[0],plan=[{intensity:'light',seriesType:'warmup',reps:'12–15',rir:4,rest:60,note:'Aquecimento leve, sem fadiga.'},...repeatedSets(x)];group[0]={...x,sets:plan.length,seriesPlan:plan}}
  items.push(...group.map(x=>({...x,dayFocus:label})));
 }
 program.items=items;program.exerciseTarget=target;program.priorityLevels=ranks;
 if(explicit)program.notes.push('Quantidade definida pelo treinador: '+target+' exercícios distintos em cada treino. A estimativa de duração será mostrada sem reduzir automaticamente a quantidade.');
 return program;
}
function countIssues(items,program){if(!program.exerciseTarget)return [];return [...new Set(program.week.filter(d=>d!=='Descanso'))].flatMap(day=>{const count=items.filter(x=>x.day===day&&x.kind!=='cardio').length;return count===program.exerciseTarget?[]:['Treino '+day+': '+count+' de '+program.exerciseTarget+' exercícios solicitados. Ajuste a ficha ou a preferência.']})}
const durationMessage='Há sessões acima do tempo estimado disponível. Confira duração, volume e recuperação antes de usar a ficha.';
export function resolveProgram(program,catalog,bindings,excluded=[]){
 const pool=catalog.filter(x=>!excluded.includes(x.id));
 const result=instantiate(program,pool,bindings);
 if(result.missing.length)return {...result,issues:['Vincule exercícios disponíveis antes de carregar.']};
 const issues=[...auditDraft(result.items,program.week,catalog),...countIssues(result.items,program)],warnings=[];
 const durations=[...new Set(result.items.map(x=>x.day))].map(day=>({day,seconds:sessionReserve+result.items.filter(x=>x.day===day).reduce((s,x)=>s+estimateSeconds(x),0)}));
 if(durations.some(x=>x.seconds>program.minutes*60)){if(program.exerciseTarget)warnings.push(durationMessage);else issues.push('Há sessões acima do limite estimado; revise o tempo antes de carregar.')}
 // Do not silently map different exercise roles onto the same exercise within a workout.
 for(const d of durations){const ids=result.items.filter(x=>x.day===d.day).map(x=>x.exercise_id);if(new Set(ids).size!==ids.length)issues.push('Treino '+d.day+': exercícios duplicados; confirme equivalências distintas.')}
 return {...result,durations,issues,warnings};
}
export function renderCoachEngine(parent,{el,btn,sel,field,catalog,onLoad,hasAthlete,userId,loadAnam,openAnam,onManual}){
 const panel=el('details',null,parent);panel.className='gc14-fold gc51-engine';panel.open=hasAthlete();el('summary','Preferências do treino',panel);
 el('h3','Perfil do treino',panel);
 const controls=el('div',null,panel);controls.className='gc51-controls';
 const focus=el('details',null,controls);focus.className='gc52-priorities';const focusTitle=el('summary','Prioridade: Geral',focus);const focusChecks=new Map();let priorityDirty=false;const labels={maximum:'Máxima',medium:'Média',minimum:'Mínima',none:'Sem prioridade'};const priorityGrid=el('div',null,focus);priorityGrid.className='gc185-priorities';for(const [id,name] of focusOptions.filter(([id])=>id!=='general')){const row=el('div',null,priorityGrid),c=sel(row,name,[['none','Sem prioridade'],['maximum','Máxima'],['medium','Média'],['minimum','Mínima']]);focusChecks.set(id,c);c.onchange=()=>{priorityDirty=true;syncFocus();clear()}}const selectedLevels=()=>Object.fromEntries([...focusChecks].map(([id,c])=>[id,c.value]));function syncFocus(){const counts=['maximum','medium','minimum'].map(v=>{const count=[...focusChecks.values()].filter(c=>c.value===v).length;return count?labels[v]+': '+count:null}).filter(Boolean);focusTitle.textContent='Prioridade: '+(counts.join(' · ')||'Geral')}const level=sel(controls,'Nível',[['1','Iniciante'],['2','Intermediário'],['3','Avançado']]),frequency=sel(controls,'Dias por semana',[2,3,4,5,6].map(n=>[String(n),String(n)+' dias'])),time=field(controls,'Minutos por treino','number','60');
 syncFocus();level.value='2';frequency.value='4';time.min=15;time.max=120;
 const divisionWrap=el('div',null,panel);divisionWrap.className='gc179-division-options';
 const division3=sel(divisionWrap,'Divisão para 3 dias',threeDayDivisions);division3.onchange=()=>clear();
 const divisionHint=el('small','A: repetir a mesma ficha. ABC: três fichas diferentes.',divisionWrap);
 function syncDivision(){divisionWrap.hidden=frequency.value!=='3';}syncDivision();
 const settings=el('details',null,panel);el('summary','Configurações adicionais',settings);el('small','Use apenas se precisar adaptar os dias disponíveis ou retirar exercícios/equipamentos.',settings);
 const daybox=el('div',null,settings);daybox.className='gc51-days';const checks=days.map((d,i)=>{const l=el('label',null,daybox),c=el('input',null,l);c.type='checkbox';c.style.width='auto';l.append(' '+d);c.checked=weekdaysDefault[4].includes(i);return c});
 const weekText=el('small','',panel);const syncWeek=()=>{weekText.textContent='Dias escolhidos: '+checks.flatMap((c,i)=>c.checked?[days[i]]:[]).join(' · ');syncDivision()};
 frequency.onchange=()=>{checks.forEach((c,i)=>c.checked=weekdaysDefault[+frequency.value]?.includes(i)||false);syncWeek();clear()};checks.forEach(c=>c.onchange=()=>{frequency.value=String(checks.filter(x=>x.checked).length);syncWeek();clear()});
 if(userId){try{const key='gc.em33.draft:'+userId,p=JSON.parse(sessionStorage.getItem(key)||'null');if(hasAthlete())sessionStorage.removeItem(key);if(p&&Number.isFinite(p.at)&&Date.now()-p.at>=0&&Date.now()-p.at<300000&&focusOptions.some(x=>x[0]===p.focus)&&[1,2,3].includes(p.level)&&[2,3,4,5,6].includes(p.frequency)&&Number.isInteger(p.minutes)&&p.minutes>=20&&p.minutes<=120){for(const [id,c] of focusChecks)c.value=id===p.focus?'maximum':'none';priorityDirty=true;syncFocus();level.value=String(p.level);frequency.value=String(p.frequency);time.value=String(p.minutes);checks.forEach((c,i)=>c.checked=weekdaysDefault[p.frequency].includes(i));panel.open=true}}catch{}}
 syncWeek();
 if(loadAnam){
  const intake=el('section',null,panel);intake.className='gc168-intake gc178-profile';panel.insertBefore(intake,panel.querySelector('h3'));
  el('h4','Anamnese da aluna',intake);const info=el('div',null,intake);info.setAttribute('role','status');
  const fetchButton=btn(intake,'Trazer anamnese',()=>loadProfile(true));let loaded=false,pending=null,intelligent=false;
  let profile=null;
  async function loadProfile(force=false){
   if(!hasAthlete())return;if(pending)return pending;if(loaded&&!force)return;
   info.replaceChildren();el('p','Carregando anamnese…',info);fetchButton.hidden=true;generate.disabled=true;
   pending=(async()=>{try{const row=await loadAnam();if(!intake.isConnected)return;info.replaceChildren();loaded=true;
    if(!row){el('p','Nenhuma anamnese cadastrada. Confira os dados antes de montar o treino.',info);fetchButton.textContent='Atualizar anamnese';fetchButton.hidden=false;return}
    profile=anamneseTrainingProfile(row.answers);const {frequency:n,sessionMinutes:minutes,level:experience,days:available,priority,summary,groups,warnings}=profile;
    if(n){frequency.value=String(n);checks.forEach((c,i)=>c.checked=(available.length===n?available:weekdaysDefault[n]).includes(i));syncWeek()}
    if(minutes)time.value=String(minutes);if(experience)level.value=String(experience);
    if(priority&&!priorityDirty){for(const [id,c] of focusChecks)c.value=id===priority?'medium':'none';syncFocus()}
    confirmed.checked=false;clear();el('strong','Anamnese carregada · '+new Date(row.created_at).toLocaleDateString('pt-BR'),info);
    const brief=el('div',null,info);brief.className='gc178-profile-summary';
    for(const [key,value] of summary){const cell=el('div',null,brief);el('small',key,cell);el('strong',value,cell)}
    if(warnings.length){const caution=el('div',null,info);caution.className='gc178-caution';el('strong','Pontos a conferir antes do treino',caution);for(const w of warnings)el('p',w,caution)}
    const full=el('details',null,info);el('summary','Ver anamnese completa',full);for(const [section,answers] of groups){const part=el('details',null,full);el('summary',section,part);if(answers.length){for(const [question,value] of answers){el('strong',question,part);el('p',answerText(value),part)}}else el('p','Sem respostas preenchidas.',part)}
    if(openAnam)btn(full,'Abrir cadastro da anamnese',openAnam);
    }catch(e){if(!intake.isConnected)return;info.replaceChildren();el('p','Não foi possível carregar a anamnese. Tente novamente ou confira os dados manualmente.',info);fetchButton.textContent='Tentar novamente';fetchButton.hidden=false;loaded=false}
    finally{pending=null;if(intake.isConnected)generate.disabled=false}})();return pending;
  }
  panel.profile=intake;
  panel.setProfileMode=mode=>{intelligent=mode==='intelligent';if(intelligent){if(!loaded&&!pending)loadProfile();}else if(!loaded&&!pending)fetchButton.hidden=false;};
  panel.getTrainingProfile=()=>profile;
 }
 const readMethod=renderMethodSettings(settings,{el,btn,sel,userId,countParent:controls,onChange:()=>clear()});const equipment=el('details',null,settings);el('summary','Excluir exercícios indisponíveis',equipment);const search=field(equipment,'Buscar exercício ou equipamento','search'),choices=el('div',null,equipment);let exclusions=[];
 equipment.addEventListener('toggle',()=>{if(!equipment.open||exclusions.length)return;exclusions=catalog.map(x=>{const l=el('label',null,choices),c=el('input',null,l);c.type='checkbox';c.style.width='auto';l.append(' '+x.name+(x.equipment?' · '+x.equipment:''));c.onchange=clear;return {id:x.id,c,label:l,text:(x.name+' '+(x.equipment||'')).toLowerCase()}})});
 search.oninput=()=>{for(const x of exclusions)x.label.hidden=!x.text.includes(search.value.toLowerCase())};
 
 const consent=el('label',null,panel),confirmed=el('input',null,consent);confirmed.type='checkbox';confirmed.style.width='auto';consent.append(' Revisei avaliação, aptidão, limitações e equipamentos deste aluno adulto; não há impedimento pendente.');
 const area=el('div',null,panel);area.className='gc51-preview';
 function clear(){area.replaceChildren()}level.onchange=time.oninput=clear;confirmed.onchange=clear;
 const generate=btn(panel,'Gerar treino',()=>{if(!hasAthlete())throw Error('Selecione o aluno acima.');if(!confirmed.checked)throw Error('Confirme a revisão individual antes de gerar.');const available=checks.flatMap((c,i)=>c.checked?[i]:[]),prefs=readMethod(),excluded=exclusions.filter(x=>x.c.checked).map(x=>x.id),pool=catalog.filter(x=>!excluded.includes(x.id)),program=designPreferredProgram({priorityLevels:selectedLevels(),level:+level.value,available,minutes:+time.value,exerciseCount:prefs.maxExercises,catalog:pool,...(available.length===3?{division3:division3.value}:{})}),adjusted=adjustMethod(program.items,prefs);program.items=adjusted.items;program.notes.push(...adjusted.notes);clear();
 const initialBindings={};for(const key of new Set(program.items.map(x=>x.key)))initialBindings[key]=matchExercise(key,pool)?.id||'';
 const initial=resolveProgram(program,catalog,initialBindings,excluded);
 if(!initial.missing.length&&!initial.issues.length){if(initial.warnings?.length&&!confirm(initial.warnings.join('\n')+'\n\nManter os '+program.exerciseTarget+' exercícios por treino e revisar a ficha?'))return;return onLoad(program,initial.items)}

 el('h3','Confira a sua ficha',area);el('strong',program.title,area);
 const week=el('div',null,area);week.className='gc51-week';program.week.forEach((d,i)=>{const c=el('div',null,week);el('small',days[i],c);el('strong',d==='Descanso'?'–':d,c)});
 const status=el('div',null,area),mapping=el('details',null,area),title=el('summary','Conferir ou trocar exercícios',mapping),mapped=el('div',null,mapping);
 const keys=[...new Set(program.items.map(x=>x.key))],bindings={};for(const key of keys)bindings[key]=matchExercise(key,pool)?.id||'';
 let built=false;function buildMapping(){if(built)return;built=true;for(const key of keys){const c=sel(mapped,exerciseBank[key][0],[['','Selecione equivalente'],...pool.map(x=>[x.id,x.name+(x.equipment?' · '+x.equipment:'')])]);c.value=bindings[key];c.onchange=()=>{bindings[key]=c.value;refresh()}}}
 mapping.addEventListener('toggle',()=>{if(mapping.open&&!editedItems)buildMapping()});
 let editedItems=null;const opened=new Set(['A']);const notes=el('details',null,area);el('summary','Orientações do treino',notes);for(const n of program.notes)el('p',n,notes);
 const load=btn(area,'Usar sugestão e revisar ficha',()=>{if(!confirmed.checked||!hasAthlete())throw Error('Revise a avaliação e o aluno.');const result=currentResult();if(result.missing.length||result.issues.length)throw Error([...result.issues,...result.missing.map(k=>exerciseBank[k][0])].join(' · '));if(!confirm((result.warnings?.length?result.warnings.join('\n')+'\n\n':'')+'Confirma a adequação dos exercícios e equipamentos? Será apenas um rascunho.'))return;return onLoad(program,result.items)});
 function currentResult(){if(!editedItems)return resolveProgram(program,catalog,bindings,excluded);const issues=[...auditDraft(editedItems,program.week,catalog),...countIssues(editedItems,program)],warnings=[];const durations=[...new Set(editedItems.map(x=>x.day))].map(day=>({day,seconds:sessionReserve+editedItems.filter(x=>x.day===day).reduce((n,x)=>n+estimateSeconds(x),0)}));if(durations.some(x=>x.seconds>program.minutes*60)){if(program.exerciseTarget)warnings.push(durationMessage);else issues.push('Tempo estimado excedido: reduza séries/exercícios ou revise a duração.')}return {items:editedItems,missing:[],issues,durations,warnings};}
 function refresh(){status.replaceChildren();const result=currentResult();title.textContent=result.missing.length?'Resolver '+result.missing.length+' exercícios não encontrados':'Conferir ou trocar exercícios';load.disabled=!!(result.missing.length||result.issues.length);
 if(result.missing.length){el('p','Selecione equivalentes para: '+result.missing.map(k=>exerciseBank[k][0]).join(', '),status);mapping.open=true;buildMapping();return}
 const analysis=analyzePlan({items:result.items,week:program.week,catalog,starts:'2026-01-05'});el('p',analysis.sets+' séries válidas/semana · '+result.durations.length+' tipos de treino',status);
 for(const d of result.durations)el('small','Treino '+d.day+' · '+result.items.filter(x=>x.day===d.day&&x.kind!=='cardio').length+' exercícios · ~'+Math.ceil(d.seconds/60)+' min',status);for(const warning of result.warnings||[])el('p',warning,status);
 renderPreviewEditor(status,{el,btn,sel,field,items:result.items,pool,opened,onChange:next=>{editedItems=next;mapping.hidden=true;refresh()}});
 if(analysis.warnings.length){const review=el('details',null,status);el('summary','Revisar '+analysis.warnings.length+' sobreposições de estímulo',review);for(const w of analysis.warnings)el('p',w.letters+': '+w.muscles.join(', '),review)}
 for(const m of result.issues)el('p',m,status);if(result.issues.length&&!editedItems){mapping.open=true;buildMapping()}
 el('small','Estimativa inclui 5 min de margem. Confira equivalências, volume e recuperação. Cargas não são definidas automaticamente.',status);}
 refresh();area.scrollIntoView({block:'nearest'});
 });panel.insertBefore(generate,area);return panel
}

