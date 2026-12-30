import {auditDraft} from './roadmap-v24.js?v=2400';
/* EM Squad Coach Engine V17.1 — deterministic, no external AI or automatic publishing. */
import {sessionProgram,exerciseBank,matchExercise,instantiate} from './programs-v16.js?v=5200';
import {estimateSeconds,analyzePlan} from './prescription-analysis-v17.js?v=16800';
import {seriesPlan} from './series-v12.js?v=1200';
import {renderPreviewEditor} from './em-preview-editor-v53.js?v=5300';
import {renderMethodSettings,adjustMethod} from './em-method-v60.js?v=6001';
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
export function designProgram({focus,priorities,level,available,minutes}){
 if(priorities!==undefined){if(!Array.isArray(priorities)||!priorities.length||new Set(priorities).size!==priorities.length||priorities.some(v=>!focusOptions.some(x=>x[0]===v))||priorities.includes('general')&&priorities.length>1)throw Error('Escolha prioridades válidas ou Geral.');if(priorities.length>1||!Object.hasOwn(plans,priorities[0]))return designMulti({priorities,level,available,minutes});focus=priorities[0];}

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
const prioritySources={glute:['lower','glute',['hip','abductor']],quad:['lower','quad',['squat','extension']],post:['lower','post',['lying','stiff']],back:['upper','upperA',['closePull','wideRow']],shoulder:['upper','shoulderFirst',['shoulder','unilateralLateral']],chest:['upper','chestPriority',['press']],biceps:['upper','bicepsPriority',['biceps']],triceps:['upper','tricepsPriority',['triceps','overheadTri']],calf:['lower','calfPriority',['calf']]};
function designMulti({priorities,level,available,minutes}){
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
  while(duration()>minutes*60){const target=[...group].reverse().find(x=>x.seriesPlan.filter(z=>z.seriesType==='valid').length>1);if(!target)break;target.seriesPlan.splice(target.seriesPlan.findLastIndex(z=>z.seriesType==='valid'),1);target.sets=target.seriesPlan.length}
  if(duration()<original)notes.push('Treino '+day+': séries reduzidas conforme tempo; confira todas as prioridades.');
  if(duration()>minutes*60)notes.push('Treino '+day+': tempo mínimo excedido. Aumente a duração ou reduza prioridades.');
  items.push(...group);
 }
 return {id:'coach-engine',level,category:'Musculação',title:'EM Squad · '+names.join(' + ')+' · '+count+' dias',split:letters,week,progression,items,minutes,notes,priorities:[...priorities]};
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
export function renderCoachEngine(parent,{el,btn,sel,field,catalog,onLoad,hasAthlete,userId,loadAnam,openAnam,onManual}){
 const panel=el('details',null,parent);panel.className='gc14-fold gc51-engine';panel.open=hasAthlete();el('summary','Gerar treino pelo perfil da aluna',panel);
 el('small','Hipertrofia para adultos · sugestão automática com revisão do professor.',panel);
 el('h3','1. Escolha o perfil do treino',panel);
 const controls=el('div',null,panel);controls.className='gc51-controls';
 const focus=el('details',null,controls);focus.className='gc52-priorities';const focusTitle=el('summary','Prioridade: Geral',focus);const focusChecks=new Map();for(const [id,name] of focusOptions){const l=el('label',null,focus),c=el('input',null,l);c.type='checkbox';c.style.width='auto';c.checked=id==='general';l.append(' '+name);focusChecks.set(id,c);c.onchange=()=>{if(c.checked){if(id==='general'){for(const [k,v] of focusChecks)if(k!=='general')v.checked=false;}else focusChecks.get('general').checked=false;}if(![...focusChecks.values()].some(v=>v.checked))focusChecks.get('general').checked=true;syncFocus();clear()}}const selectedFocus=()=>[...focusChecks].filter(([,v])=>v.checked).map(([id])=>id);function syncFocus(){focusTitle.textContent='Prioridade: '+selectedFocus().map(id=>focusOptions.find(x=>x[0]===id)[1]).join(', ')}const level=sel(controls,'Nível',[['1','Iniciante'],['2','Intermediário'],['3','Avançado']]),frequency=sel(controls,'Dias por semana',[2,3,4,5,6].map(n=>[String(n),String(n)+' dias'])),time=field(controls,'Minutos por treino','number','60');
 syncFocus();level.value='2';frequency.value='4';time.min=15;time.max=120;
 const settings=el('details',null,panel);el('summary','Configurações adicionais',settings);el('small','Use apenas se precisar adaptar os dias disponíveis ou retirar exercícios/equipamentos.',settings);
 const daybox=el('div',null,settings);daybox.className='gc51-days';const checks=days.map((d,i)=>{const l=el('label',null,daybox),c=el('input',null,l);c.type='checkbox';c.style.width='auto';l.append(' '+d);c.checked=weekdaysDefault[4].includes(i);return c});
 const weekText=el('small','',panel);const syncWeek=()=>weekText.textContent='Dias escolhidos: '+checks.flatMap((c,i)=>c.checked?[days[i]]:[]).join(' · ');
 frequency.onchange=()=>{checks.forEach((c,i)=>c.checked=weekdaysDefault[+frequency.value]?.includes(i)||false);syncWeek();clear()};checks.forEach(c=>c.onchange=()=>{frequency.value=String(checks.filter(x=>x.checked).length);syncWeek();clear()});
 if(userId){try{const key='gc.em33.draft:'+userId,p=JSON.parse(sessionStorage.getItem(key)||'null');if(hasAthlete())sessionStorage.removeItem(key);if(p&&Number.isFinite(p.at)&&Date.now()-p.at>=0&&Date.now()-p.at<300000&&focusOptions.some(x=>x[0]===p.focus)&&[1,2,3].includes(p.level)&&[2,3,4,5,6].includes(p.frequency)&&Number.isInteger(p.minutes)&&p.minutes>=20&&p.minutes<=120){for(const [id,c] of focusChecks)c.checked=id===p.focus;syncFocus();level.value=String(p.level);frequency.value=String(p.frequency);time.value=String(p.minutes);checks.forEach((c,i)=>c.checked=weekdaysDefault[p.frequency].includes(i));panel.open=true}}catch{}}
 syncWeek();
 if(loadAnam){
  const intake=el('div',null,panel);intake.className='gc168-intake';panel.insertBefore(intake,panel.querySelector('h3'));
  const info=el('div',null,intake);info.setAttribute('role','status');
  btn(intake,'Utilizar dados da anamnese',async()=>{if(!hasAthlete())throw Error('Selecione o aluno acima.');const row=await loadAnam();if(!intake.isConnected)return;info.replaceChildren();if(!row){el('p','Nenhuma anamnese registrada. Preencha ou revise manualmente.',info);return}const a=row.answers||{},tr=a.Treino||{},personal=a['Dados pessoais']||{},health=a['Saúde']||{},imported=[];
    const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const byDay=['segunda','terca','quarta','quinta','sexta','sabado','domingo'];const availability=norm(tr['Dias disponíveis']);const ds=byDay.flatMap((x,i)=>new RegExp('\\b'+x+'\\b').test(availability)?[i]:[]);
    const freq=Number(tr['Dias de musculação por semana (0 a 7)']);const n=ds.length>=2&&ds.length<=6?ds.length:freq>=2&&freq<=6?freq:null;
    if(n){frequency.value=String(n);checks.forEach((c,i)=>c.checked=(ds.length===n?ds:weekdaysDefault[n]).includes(i));syncWeek();imported.push(n+' dias/semana')}
    const raw=String(tr['Duração disponível por sessão']||'');const m=raw.match(/^(\d{1,3})\s*(?:min(?:utos?)?)?$/i);if(m&&+m[1]>=15&&+m[1]<=120){time.value=m[1];imported.push(m[1]+' min/sessão')}
    const exp=norm(tr['Experiência com musculação']);if(/^(iniciante|nunca treinei|intermediario|avancado)$/.test(exp)){level.value=/iniciante|nunca/.test(exp)?'1':exp==='intermediario'?'2':'3';imported.push('nível informado')}
    confirmed.checked=false;clear();el('strong','Anamnese de '+new Date(row.created_at).toLocaleDateString('pt-BR'),info);el('p',imported.length?'Preenchido: '+imported.join(' · '):'Sem dados estruturados suficientes para preencher automaticamente.',info);
    for(const [k,v] of [['Objetivo',personal['Objetivo principal']],['Experiência',tr['Experiência com musculação']],['Disponibilidade',tr['Dias disponíveis']],['Duração informada',tr['Duração disponível por sessão']],['Equipamentos',tr['Equipamentos disponíveis']],['Recuperação',tr['Intensidade percebida e recuperação']],['Limitações',tr['Histórico de lesões e limitações']],['Desconforto',tr['Exercícios que causam desconforto']],['Restrições de saúde',health['Restrições médicas e orientações profissionais']],['Sintomas relatados',health['Dor no peito, desmaios ou falta de ar incomum']]])if(v)el('p',k+': '+String(v),info);
    el('small','Confirme o nível, a disponibilidade, as limitações e a adequação da hipertrofia ao objetivo. Dados ausentes não são inferidos.',info);
  });
  if(openAnam)btn(intake,'Abrir anamnese do aluno',openAnam);
  if(onManual)btn(intake,'Adicionar exercícios manualmente',onManual);
 }
 const readMethod=renderMethodSettings(settings,{el,btn,sel,userId,onChange:()=>clear()});const equipment=el('details',null,settings);el('summary','Excluir exercícios indisponíveis',equipment);const search=field(equipment,'Buscar exercício ou equipamento','search'),choices=el('div',null,equipment);let exclusions=[];
 equipment.addEventListener('toggle',()=>{if(!equipment.open||exclusions.length)return;exclusions=catalog.map(x=>{const l=el('label',null,choices),c=el('input',null,l);c.type='checkbox';c.style.width='auto';l.append(' '+x.name+(x.equipment?' · '+x.equipment:''));c.onchange=clear;return {id:x.id,c,label:l,text:(x.name+' '+(x.equipment||'')).toLowerCase()}})});
 search.oninput=()=>{for(const x of exclusions)x.label.hidden=!x.text.includes(search.value.toLowerCase())};
 el('h3','2. Gerar sugestão',panel);
 const consent=el('label',null,panel),confirmed=el('input',null,consent);confirmed.type='checkbox';confirmed.style.width='auto';consent.append(' Revisei avaliação, aptidão, limitações e equipamentos deste aluno adulto; não há impedimento pendente.');
 const area=el('div',null,panel);area.className='gc51-preview';
 function clear(){area.replaceChildren()}level.onchange=time.oninput=clear;confirmed.onchange=clear;
 const generate=btn(panel,'Gerar treino',()=>{if(!hasAthlete())throw Error('Selecione o aluno acima.');if(!confirmed.checked)throw Error('Confirme a revisão individual antes de gerar.');const available=checks.flatMap((c,i)=>c.checked?[i]:[]),program=designProgram({priorities:selectedFocus(),level:+level.value,available,minutes:+time.value}),prefs=readMethod(),adjusted=adjustMethod(program.items,prefs),excluded=exclusions.filter(x=>x.c.checked).map(x=>x.id),pool=catalog.filter(x=>!excluded.includes(x.id));program.items=adjusted.items;program.notes.push(...adjusted.notes);clear();
 el('h3','3. Confira e use o rascunho',area);el('strong',program.title,area);
 const week=el('div',null,area);week.className='gc51-week';program.week.forEach((d,i)=>{const c=el('div',null,week);el('small',days[i],c);el('strong',d==='Descanso'?'–':d,c)});
 const status=el('div',null,area),mapping=el('details',null,area),title=el('summary','Conferir ou trocar exercícios',mapping),mapped=el('div',null,mapping);
 const keys=[...new Set(program.items.map(x=>x.key))],bindings={};for(const key of keys)bindings[key]=matchExercise(key,pool)?.id||'';
 let built=false;function buildMapping(){if(built)return;built=true;for(const key of keys){const c=sel(mapped,exerciseBank[key][0],[['','Selecione equivalente'],...pool.map(x=>[x.id,x.name+(x.equipment?' · '+x.equipment:'')])]);c.value=bindings[key];c.onchange=()=>{bindings[key]=c.value;refresh()}}}
 mapping.addEventListener('toggle',()=>{if(mapping.open&&!editedItems)buildMapping()});
 let editedItems=null;const opened=new Set(['A']);const notes=el('details',null,area);el('summary','Critérios científicos e observações',notes);for(const n of program.notes)el('p',n,notes);
 const load=btn(area,'Usar sugestão e revisar ficha',()=>{if(!confirmed.checked||!hasAthlete())throw Error('Revise a avaliação e o aluno.');const result=currentResult();if(result.missing.length||result.issues.length)throw Error([...result.issues,...result.missing.map(k=>exerciseBank[k][0])].join(' · '));if(!confirm('Confirma a adequação dos exercícios e equipamentos? Será apenas um rascunho.'))return;return onLoad(program,result.items)});
 function currentResult(){if(!editedItems){const r=resolveProgram(program,catalog,bindings,excluded);if(prefs.maxExercises!=='auto'&&!r.missing.length&&[...new Set(r.items.map(x=>x.day))].some(d=>r.items.filter(x=>x.day===d).length>+prefs.maxExercises))r.issues.push('Limite de exercícios excedido; ajuste na prévia.');return r;}const issues=auditDraft(editedItems,program.week,catalog);const durations=[...new Set(editedItems.map(x=>x.day))].map(day=>({day,seconds:sessionReserve+editedItems.filter(x=>x.day===day).reduce((n,x)=>n+estimateSeconds(x),0)}));if(durations.some(x=>x.seconds>program.minutes*60))issues.push('Tempo estimado excedido: reduza séries/exercícios ou revise a duração.');if(prefs.maxExercises!=='auto'&&durations.some(d=>editedItems.filter(x=>x.day===d.day).length>+prefs.maxExercises))issues.push('Limite de exercícios excedido; ajuste na prévia.');return {items:editedItems,missing:[],issues,durations};}
 function refresh(){status.replaceChildren();const result=currentResult();title.textContent=result.missing.length?'Resolver '+result.missing.length+' exercícios não encontrados':'Conferir ou trocar exercícios';load.disabled=!!(result.missing.length||result.issues.length);
 if(result.missing.length){el('p','Selecione equivalentes para: '+result.missing.map(k=>exerciseBank[k][0]).join(', '),status);mapping.open=true;buildMapping();return}
 const analysis=analyzePlan({items:result.items,week:program.week,catalog,starts:'2026-01-05'});el('p',analysis.sets+' séries válidas/semana · '+result.durations.length+' tipos de treino',status);
 for(const d of result.durations)el('small','Treino '+d.day+' · ~'+Math.ceil(d.seconds/60)+' min',status);
 renderPreviewEditor(status,{el,btn,sel,field,items:result.items,pool,opened,onChange:next=>{editedItems=next;mapping.hidden=true;refresh()}});
 if(analysis.warnings.length){const review=el('details',null,status);el('summary','Revisar '+analysis.warnings.length+' sobreposições de estímulo',review);for(const w of analysis.warnings)el('p',w.letters+': '+w.muscles.join(', '),review)}
 for(const m of result.issues)el('p',m,status);if(result.issues.length&&!editedItems){mapping.open=true;buildMapping()}
 el('small','Estimativa inclui 5 min de margem. Confira equivalências, volume e recuperação. Cargas não são definidas automaticamente.',status);}
 refresh();area.scrollIntoView({block:'nearest'});
 });panel.insertBefore(generate,area);return panel
}

