/* EM Squad V16 — editable starting programs, never published automatically. */
export const exerciseBank={
 rdl:['RDL','Levantamento terra romeno','Romanian deadlift'],
 bulgaro:['Agachamento búlgaro','Búlgaro','Afundo búlgaro'],
 hip:['Elevação pélvica','Hip thrust','Elevação pélvica com barra','Elevação pélvica máquina'],
 abductor:['Cadeira abdutora','Abdutora'],
 cross:['Abdução cruzada no cross','Abdução cruzada na polia','Abdução de quadril cruzada no cross'],
 lying:['Mesa flexora','Flexora deitada'],
 seated:['Flexora sentada','Cadeira flexora'],
 stiff:['Stiff','Stiff com barra','Stiff com halteres','Stiff com halter'],
 squat:['Agachamento livre','Agachamento com barra','Agachamento'],
 squat2:['Agachamento hack','Hack squat','Agachamento no smith','Agachamento guiado'],
 leg:['Leg press 45°','Leg press 45','Leg press','Leg press horizontal'],
 extension:['Cadeira extensora','Extensora'],
 press:['Supino reto com halteres','Supino reto','Supino máquina','Chest press'],
 row:['Remada baixa','Remada sentada','Remada baixa na polia'],
 pulldown:['Puxada alta','Puxada frontal','Pulley frente'],
 shoulder:['Desenvolvimento com halteres','Desenvolvimento máquina','Desenvolvimento'],
 lateral:['Elevação lateral','Elevação lateral com halteres'],
 biceps:['Rosca direta','Rosca bíceps','Rosca com halteres'],
 triceps:['Tríceps na polia','Tríceps corda','Tríceps pulley'],
 bench:['Agachamento no banco','Sentar e levantar do banco','Agachamento com banco'],
 carry:['Farmer\'s Carry','Farmers carry','Caminhada do fazendeiro','Caminhada com halteres'],
 lunge:['Afundo com halteres','Afundo','Passada com halteres'],
 pullover:['Pullover na polia','Puxada de braços estendidos na polia','Pulldown braços retos'],
 medball:['Agachamento com medicine ball','Agachamento com bola medicinal','Agachamento goblet'],
 closePull:['Puxada fechada','Puxada alta pegada fechada','Puxada com triângulo','Pulley frente pegada fechada'],
 wideRow:['Remada aberta','Remada baixa pegada aberta','Remada alta horizontal pegada aberta','Remada máquina pegada aberta','Remada com pegada aberta'],
 rearDelt:['Crucifixo inverso','Crucifixo invertido','Peck deck inverso','Posterior de ombro na máquina'],
 facePull:['Face pull','Face pull na polia','Face pull com corda'],
 overheadTri:['Tríceps francês na polia','Tríceps francês','Tríceps acima da cabeça na polia','Tríceps francês com halter'],
 frontRaise:['Elevação frontal','Elevação frontal com halteres','Elevação frontal na polia'],
 unilateralLateral:['Elevação lateral unilateral','Elevação lateral unilateral na polia','Abdução unilateral de ombro','Elevação lateral unilateral com halter'],
 abs:['Abdominal','Abdominal no solo','Abdominal crunch','Abdominal na máquina','Crunch abdominal'],
 calf:['Panturrilha em pé','Elevação de panturrilha em pé','Panturrilha no leg press','Panturrilha sentada','Elevação de panturrilha']
};
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function matchExercise(key,catalog){for(const alias of exerciseBank[key]||[]){const hits=catalog.filter(e=>norm(e.name)===norm(alias));if(hits.length===1)return hits[0];if(hits.length>1)return null}return null}
const lifts=(focus,keys)=>({focus,keys});
const glute=lifts('Glúteos — prioridade',[['hip',3,'8–12'],['abductor',2,'12–20'],['bulgaro',2,'8–12'],['cross',1,'12–20']]);
const quad=lifts('Quadríceps + glúteos',[['squat',3,'8–12'],['leg',2,'10–15'],['extension',2,'12–15'],['cross',1,'12–20']]);
const post=lifts('Posteriores + glúteos',[['lying',2,'10–15'],['stiff',3,'8–12'],['seated',2,'10–15'],['hip',2,'10–12']]);
const upperA=lifts('Superiores — dorsais, ombros e tríceps',[['closePull',2,'8–12'],['pullover',2,'10–15'],['wideRow',2,'8–12'],['lateral',2,'12–15'],['rearDelt',2,'12–15'],['triceps',2,'10–15'],['overheadTri',2,'10–15'],['abs',2,'12–20']]);
const upperB=lifts('Superiores — upper back e deltoide anterior',[['wideRow',2,'8–12'],['facePull',2,'12–15'],['closePull',2,'8–12'],['triceps',2,'10–15'],['shoulder',2,'8–12'],['frontRaise',2,'12–15'],['unilateralLateral',2,'12–15'],['abs',2,'12–20']]);
const upper=upperA;
const lower=lifts('Inferiores + glúteos',[['squat',2,'8–12'],['hip',2,'8–12'],['lying',2,'10–15'],['abductor',1,'12–20']]);
const full=lifts('Corpo inteiro',[['leg',2,'10–12'],['rdl',2,'8–12'],['press',2,'8–12'],['row',2,'8–12']]);
const D='Descanso';
const shapes=[
 {id:'full',name:'Full Body · 3 dias',split:'A',week:['A',D,'A',D,'A',D,D],days:[full]},
 {id:'ab',name:'AB · 4 dias',split:'AB',week:['A','B',D,'A','B',D,D],days:[lower,upper]},
 {id:'abc',name:'ABC · 3 dias',split:'ABC',week:['A',D,'B',D,'C',D,D],days:[lifts('Inferiores A',[['hip',2,'8–12'],['squat',2,'8–12'],['abductor',1,'12–20']]),upper,lifts('Inferiores B',[['rdl',2,'8–12'],['lying',2,'10–15'],['leg',2,'10–15']])]},
 {id:'abcd',name:'ABCD · 4 dias',split:'ABCD',week:['A','B',D,'C','D',D,D],days:[lower,upperA,lifts('Posteriores + glúteos',[['rdl',2,'8–12'],['seated',2,'10–15'],['bulgaro',2,'8–12']]),upperB]},
 {id:'abcde',name:'ABCDE · 5 dias · prioridade glúteos',split:'ABCDE',week:['A','B','C',D,'D','E',D],days:[glute,upperA,quad,upperB,post]},
 {id:'abc2',name:'ABC 2× · 6 dias',split:'ABC 2×',week:['A','B','C','A','B','C',D],days:[lifts('Quadríceps + glúteos',[['squat2',2,'8–12'],['leg',2,'10–15'],['extension',1,'12–15']]),upper,lifts('Posteriores + glúteos',[['rdl',2,'8–12'],['lying',2,'10–15'],['hip',2,'8–12'],['abductor',1,'12–20']])]}
];
const levelName=['Adaptação','Desenvolvimento','Avançado'];
const progressions=[
 'Semanas 1–2: dominar a técnica e manter 3–4 RIR. Semanas 3–4: subir repetições dentro da faixa se tolerado. Semanas 5–7: aumentar carga apenas após atingir o topo com técnica e RIR adequados. Semana 8: revisar recuperação e ajustar.',
 'Semanas 1–2: estabelecer cargas. Semanas 3–4: progressão de repetições; depois carga quando cumprir a faixa e RIR. Semanas 5–7: ajustar volume apenas se recuperação adequada. Semana 8: reavaliar.',
 'Semanas 1–2: calibrar carga e volume. Semanas 3–7: progressão por desempenho, respeitando fadiga e RIR. Técnicas avançadas são opcionais e prescritas pelo treinador. Semana 8: reavaliar e reduzir estímulo se necessário.'
];
function lift(key,base,reps,level,focus,first=false,repeated=false){const valid=level===1?Math.max(1,base-1):repeated?Math.min(2,base):base;const rir=level===1?3:level===2?2:1;const prep=first?1:0;const seriesPlan=[...(prep?[{intensity:'light',seriesType:'warmup',reps:'12–15',rir:4,rest:60,note:'Aquecimento leve, sem fadiga.'}]:[]),...Array.from({length:valid},()=>({intensity:'main',seriesType:'valid',reps,rir,rest:['squat','squat2','leg','hip','rdl','stiff','bulgaro','press','row','closePull','wideRow','shoulder'].includes(key)?120:75,note:'Respeite a técnica e as repetições em reserva.'}))];return {key,dayFocus:focus,sets:seriesPlan.length,reps,rir,rest:seriesPlan.at(-1).rest,seriesType:'valid',seriesPlan,technique:'Tradicional',instructions:'Progressão dupla: aumente repetições antes da carga. Ajuste volume conforme avaliação e recuperação.',method:'Tradicional — Progressão dupla, sem aumento automático.',load:null,tempo:'',rpe:null}}
function cardio(focus,seconds,eff,note,equip='Esteira',recovery=0){return {kind:'cardio',dayFocus:focus,name:'Híbrido adaptado · '+equip,cardio:{model:'Personalizado',equip,work:seconds,rest:recovery,rounds:1,warm:0,cool:0,seq:[seconds],target:'RPE 0–10',eff,rec:'Leve',incline:'',note}}}
const hybridStages=[
 [1,'A',60,'2–3','Caminhada leve ou bicicleta; 30–60 s se necessário.'],[1,'B',120,'2–4','Caminhada confortável, sem corrida obrigatória.'],[1,'C',180,'3–4','Caminhada 3 min, até 5 min se tolerado.'],
 [2,'A',210,'4–5','3 min caminhada + 30 s trote opcional.'],[2,'B',180,'4–6','2 min caminhada + 1 min trote opcional.'],[2,'C',180,'4–6','1 min caminhada + 2 min trote, apenas se tolerado.'],
 [3,'A',240,'5–7','Corrida 400–500 m, ajuste o tempo ao ritmo.'],[3,'B',360,'5–7','Corrida 600–800 m, ajuste o tempo ao ritmo.'],[3,'C',480,'5–7','Corrida até 1 km, ajuste o tempo ao ritmo; não é simulação oficial.']
];
function hybridDays(level,seconds,eff,note){return ['A','B'].map((day,index)=>{const focus=(index?'Circuito · força e tração':'Circuito · resistência e deslocamento')+' · '+levelName[level-1];const keys=level===1?(index?['leg','pullover','carry']:['bench','row','carry']):index?['leg','pullover','medball','carry']:['squat','row','lunge','carry'];const result=[cardio(focus,180,'2–3','Aquecimento confortável.',level===1?'Bicicleta':'Esteira')];for(let i=0;i<keys.length;i++){result.push(cardio(focus,seconds,eff,note));const k=keys[i],reps=k==='carry'?'1 percurso':k==='lunge'?'8 por perna':'8–12';const x=lift(k,1,reps,level,focus,false);x.rir=level===1?4:3;x.sets=1;x.seriesPlan=[{intensity:'default',seriesType:'valid',reps,rir:x.rir,rest:level===1?120:90,note:k==='carry'?'Caminhe '+(level===1?'15–20':'20–30')+' m com carga confortável; registre 1 percurso.':'Sem pressa, descanse mais se necessário.'}];x.rest=x.seriesPlan[0].rest;x.instructions=x.seriesPlan[0].note;x.method='Circuito adaptado — '+x.instructions;result.push(x)}result.push(cardio(focus,120,'1–2','Desaquecimento.', 'Bicicleta'));return result.map(x=>({...x,day}))}).flat()}
export const programs=[...shapes.flatMap(shape=>[1,2,3].map(level=>({id:shape.id+'-'+level,category:'Musculação',title:'EM Squad · '+shape.name+' · Nível '+level,level,split:shape.split,week:shape.week,progression:progressions[level-1],items:shape.days.flatMap((d,i)=>d.keys.map(([key,base,reps],j)=>({...lift(key,base,reps,level,d.focus,j===0,shape.id==='abc2'||shape.id==='ab'||shape.id==='full'),day:'ABCDEF'[i]})))}))),...hybridStages.map(([level,stage,seconds,eff,note])=>({id:'hybrid-'+level+stage,category:'Híbrido adaptado',title:'EM Squad Hybrid · '+level+stage+' · '+levelName[level-1],level,split:'AB',week:['A',D,D,'B',D,D,D],progression:'Avance somente após boa tolerância, técnica e recuperação. '+note+' Reduza estações e duração conforme necessidade; não é competição oficial.',items:hybridDays(level,seconds,eff,note)}))];
export function instantiate(program,catalog,bindings={}){const missing=[],items=[];for(const raw of program.items){const x=structuredClone(raw);if(x.kind==='cardio'){items.push({...x,programProgression:program.progression});continue}const e=Object.hasOwn(bindings,x.key)?catalog.find(v=>v.id===bindings[x.key]):matchExercise(x.key,catalog);if(!e){if(!missing.includes(x.key))missing.push(x.key);continue}delete x.key;items.push({...x,exercise_id:e.id,name:e.name,programLevel:program.level,programProgression:program.progression})}return {items,missing}}
export function swapDays(items,a,b,letters){if(a===b||!letters.includes(a)||!letters.includes(b))throw Error('Selecione duas letras diferentes.');if(!items.some(x=>x.day===a)||!items.some(x=>x.day===b))throw Error('Os dois treinos devem conter exercícios.');return items.map(x=>({...x,day:x.day===a?b:x.day===b?a:x.day})).sort((x,y)=>letters.indexOf(x.day)-letters.indexOf(y.day))}
/* V16.3: choose the emphasis of any individual workout independently of the split. */
const shoulderFirst=lifts('Superiores — prioridade deltoide anterior',[['shoulder',2,'8–12'],['frontRaise',2,'12–15'],['unilateralLateral',2,'12–15'],['wideRow',2,'8–12'],['closePull',2,'8–12'],['triceps',2,'10–15'],['abs',2,'12–20']]);
export const sessionTypes=[
 ['glute',glute],['quad',quad],['post',post],['lower',lower],
 ['upperA',upperA],['upperB',upperB],['shoulderFirst',shoulderFirst],['full',full],
 ['upperBalanced',lifts('Superiores · empurrar e puxar',[['press',2,'8–12'],['row',2,'8–12'],['pulldown',2,'8–12'],['lateral',2,'12–15'],['biceps',2,'10–15'],['triceps',2,'10–15']])],
 ['upperAlt',lifts('Superiores · costas, peitoral e ombros',[['wideRow',2,'8–12'],['press',2,'8–12'],['closePull',2,'8–12'],['shoulder',2,'8–12'],['rearDelt',2,'12–15'],['overheadTri',2,'10–15']])],
 ['fullBalanced',lifts('Corpo inteiro',[['leg',2,'10–12'],['rdl',2,'8–12'],['press',2,'8–12'],['row',2,'8–12'],['lateral',2,'12–15'],['calf',2,'12–20']])]
].map(([id,d])=>({id,label:d.focus,definition:d}));
const prioritySessionTypes=[
 ['chestPriority',lifts('Peitoral — prioridade',[['press',3,'8–12']])],['bicepsPriority',lifts('Bíceps — prioridade',[['biceps',2,'10–15']])],['tricepsPriority',lifts('Tríceps — prioridade',[['triceps',2,'10–15'],['overheadTri',2,'10–15']])],['calfPriority',lifts('Panturrilhas — prioridade',[['calf',2,'12–20']])]
].map(([id,d])=>({id,label:d.focus,definition:d}));
export function sessionProgram(id,level,day,repeated=false){
 const d=[...sessionTypes,...prioritySessionTypes].find(x=>x.id===id);if(!d||![1,2,3].includes(level)||!['A','B','C','D','E','F'].includes(day))throw Error('Escolha uma divisão e nível válidos.');
 return {id,title:d.label,level,progression:progressions[level-1],items:d.definition.keys.map(([key,base,reps],j)=>({...lift(key,base,reps,level,d.label,j===0,repeated),day,sessionType:id}))};
}
export function replaceSession(draft,day,items,letters){
 if(!letters.includes(day)||!items.length||items.some(x=>x.day!==day||(!x.exercise_id&&x.kind!=='cardio')))throw Error('Confira os exercícios do treino.');
 return [...draft.filter(x=>x.day!==day),...structuredClone(items)].sort((a,b)=>letters.indexOf(a.day)-letters.indexOf(b.day));
}
export function editSessionType({el,btn,sel,day,current,catalog,level=2,repeated=false,onApply,onRename}){
 const dialog=el('dialog',null,document.body);el('h3','Divisão do treino '+day,dialog);el('small','Escolha uma base para este treino. As outras letras e os dias da semana permanecem iguais.',dialog);
 const pick=sel(dialog,'Ênfase',[['','Selecione'],...sessionTypes.filter(x=>!x.id.endsWith('Priority')).map(x=>[x.id,x.label]),['custom','Personalizado · manter exercícios']]);
 const levelPick=sel(dialog,'Nível',[['1','1 · Iniciante'],['2','2 · Intermediário'],['3','3 · Avançado']]);levelPick.value=String([1,2,3].includes(level)?level:2);
 const preview=el('div',null,dialog);let bindings={},name=null;
 function draw(){preview.replaceChildren();bindings={};name=null;if(pick.value==='custom'){name=el('input',null,preview);name.value=current||'';name.placeholder='Nome do treino';name.setAttribute('aria-label','Nome personalizado');el('small','Altera apenas a identificação, sem modificar os exercícios.',preview);return}if(!pick.value)return;const p=sessionProgram(pick.value,+levelPick.value,day,repeated);const list=el('details',null,preview);el('summary','Conferir exercícios ('+p.items.length+')',list);for(const x of p.items)el('p',exerciseBank[x.key][0]+' · '+x.sets+' séries · '+x.reps,list);
 const mapping=el('details',null,preview);el('summary','Vincular exercícios à biblioteca',mapping);let missing=0;for(const key of [...new Set(p.items.map(x=>x.key))]){const match=matchExercise(key,catalog);const input=sel(mapping,exerciseBank[key][0],[['','Selecione exercício'],...catalog.map(e=>[e.id,e.name])]);input.value=match?.id||'';bindings[key]=input.value;input.onchange=()=>bindings[key]=input.value;if(!match)missing++}mapping.open=missing>0;if(missing)el('small','Vincule '+missing+' exercício(s) antes de aplicar.',preview);
 el('small','A substituição troca somente os exercícios desta letra no rascunho. Revise volume e recuperação.',preview)}
 pick.onchange=levelPick.onchange=draw;btn(dialog,'Aplicar divisão',()=>{if(!pick.value)throw Error('Escolha uma ênfase.');if(pick.value==='custom'){if(!name?.value.trim())throw Error('Informe um nome.');onRename(name.value.trim());dialog.close();return}const p=sessionProgram(pick.value,+levelPick.value,day,repeated),{items,missing}=instantiate(p,catalog,bindings);if(missing.length)throw Error('Vincule: '+missing.map(k=>exerciseBank[k][0]).join(', '));if(!confirm('Substituir os exercícios do treino '+day+' pelo modelo '+p.title+'?'))return;onApply(items);dialog.close()});btn(dialog,'Cancelar',()=>dialog.close());dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();return dialog;
}
export function renderProgramPicker(parent,{el,btn,sel,catalog,onLoad}){const panel=el('details',null,parent);panel.className='gc14-fold';el('summary','Modelos EM Squad · carregar treino pronto',panel);const category=sel(panel,'Tipo',[['Musculação','Musculação'],['Híbrido adaptado','HYROX Gym adaptado']]),level=sel(panel,'Nível',[['1','1 · Iniciante'],['2','2 · Intermediário'],['3','3 · Avançado']]),pick=sel(panel,'Programa',[]),preview=el('div',null,panel);let bindings={};function refresh(){pick.replaceChildren();for(const p of programs.filter(p=>p.category===category.value&&p.level===+level.value)){const o=el('option',p.title,pick);o.value=p.id}draw()}function draw(){bindings={};preview.replaceChildren();const p=programs.find(x=>x.id===pick.value);if(!p)return;el('small',p.week.map((d,i)=>['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]+': '+d).join(' · '),preview);el('p',p.progression,preview);const days=el('details',null,preview);el('summary','Ver exercícios do programa',days);for(const d of [...new Set(p.items.map(x=>x.day))]){const group=p.items.filter(x=>x.day===d);el('h4',d+' · '+group[0].dayFocus,days);for(const x of group)el('small',x.kind==='cardio'?x.name+' · '+x.cardio.work+' s · '+x.cardio.note:exerciseBank[x.key][0]+' · '+x.sets+' séries · '+x.reps,days)}const mapping=el('details',null,preview);el('summary','Conferir exercícios da sua biblioteca',mapping);let missing=0;for(const key of [...new Set(p.items.map(x=>x.key).filter(Boolean))]){const match=matchExercise(key,catalog);const input=sel(mapping,exerciseBank[key][0],[['','Selecionar exercício equivalente'],...catalog.map(e=>[e.id,e.name])]);input.value=match?.id||'';bindings[key]=input.value;input.onchange=()=>bindings[key]=input.value;if(!match)missing++}mapping.open=missing>0;if(missing)el('small',missing+' exercícios precisam ser vinculados à biblioteca. Cadastre ou selecione equivalentes antes de carregar.',preview)}category.onchange=level.onchange=refresh;pick.onchange=draw;btn(panel,'Carregar como rascunho editável',()=>{const p=programs.find(x=>x.id===pick.value);if(!p)throw Error('Escolha um programa.');const {items,missing}=instantiate(p,catalog,bindings);if(missing.length)throw Error('Vincule: '+missing.map(k=>exerciseBank[k][0]).join(', '));return onLoad(p,items)});refresh();return panel}
