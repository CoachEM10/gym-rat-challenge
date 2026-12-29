/* Demonstration library: original, adaptable sessions rather than maximal test protocols.
   Source guidance: AHA warm-up/cool-down; CDC relative effort; Tabata et al. (1996). */
const HIIT='HIIT / intervalado na esteira',TABATA='Tabata adaptado';
const treadmillWarm='Comece caminhando devagar. Aumente o ritmo gradualmente até ficar confortável para os intervalos. Prenda o clipe de segurança.';
const treadmillCool='Reduza primeiro a inclinação, se houver, e caminhe em ritmo decrescente até a respiração se aproximar do normal. Não pare abruptamente.';
const homeWarm='Marche no lugar e movimente braços, quadril e tornozelos. Aumente o ritmo aos poucos; faça uma passagem lenta dos movimentos.';
const homeCool='Marche devagar, reduza os movimentos dos braços e respire naturalmente. Alongue de forma leve, se desejar, sem forçar.';
const bikeWarm='Pedale com pouca resistência, ajustando o selim e aumentando a cadência gradualmente.';
const bikeCool='Diminua a resistência e a cadência aos poucos. Desça da bicicleta somente após desacelerar.';
const shortWarning='Pare se sentir dor no peito, tontura ou mal-estar. Se houver dor no peito, desmaio, falta de ar intensa ou sintomas persistentes, procure atendimento de urgência. Não retome até estar seguro.';
const base=(x)=>Object.freeze({...x,warning:shortWarning});
export const CARDIO_PROTOCOLS=Object.freeze([
 base({id:'esteira-entrada',family:'HIIT',title:'Esteira · adaptação 30/90',label:'Iniciante · intervalado moderado',equipment:'Esteira',warm:5,cool:5,work:30,rest:90,rounds:6,blocks:1,between:0,effort:'5–6/10 (moderado)',recovery:'2–3/10 (leve)',warmText:treadmillWarm,coolText:treadmillCool,workText:'Caminhe mais rápido ou trote apenas se já estiver adaptado. Mantenha a respiração controlada.',restText:'Volte à caminhada leve. Ajuste a velocidade antes do próximo intervalo.',tip:'Opção preparatória; não precisa correr. Se a recuperação não for suficiente, prolongue a caminhada ou encerre o bloco.'}),
 base({id:'esteira-3060',family:'HIIT',title:'Esteira · 30/60',label:'Intermediário',equipment:'Esteira',warm:6,cool:5,work:30,rest:60,rounds:8,blocks:1,between:0,effort:'7/10 (forte controlado)',recovery:'2–3/10 (leve)',warmText:treadmillWarm,coolText:treadmillCool,workText:'Aumente o ritmo para uma corrida controlada ou caminhada rápida intensa. Sem sprint máximo.',restText:'Reduza para caminhada confortável, mantendo-se sobre a esteira em movimento.',tip:'Escolha a velocidade pelo esforço, não pela velocidade de outro aluno.'}),
 base({id:'esteira-4575',family:'HIIT',title:'Esteira · 45/75',label:'Intermediário',equipment:'Esteira',warm:6,cool:6,work:45,rest:75,rounds:6,blocks:1,between:0,effort:'7/10 (forte controlado)',recovery:'2–3/10 (leve)',warmText:treadmillWarm,coolText:treadmillCool,workText:'Sustente ritmo forte que consiga manter por todo o intervalo sem perder a postura.',restText:'Caminhe em ritmo leve e volte a acelerar progressivamente.',tip:'Se não conseguir sustentar os últimos segundos com controle, reduza o ritmo.'}),
 base({id:'esteira-6090',family:'HIIT',title:'Esteira · 60/90',label:'Avançado · já adaptado',equipment:'Esteira',warm:8,cool:6,work:60,rest:90,rounds:6,blocks:1,between:0,effort:'7–8/10 (forte, não máximo)',recovery:'2–3/10 (leve)',warmText:treadmillWarm,coolText:treadmillCool,workText:'Corra em ritmo forte sustentável por um minuto; não acelere até a falha.',restText:'Caminhe ou trote bem leve por 90 segundos. Só inicie o próximo intervalo se estiver recuperado.',tip:'Reserve para alunos já habituados a intervalos. Se necessário, reduza as repetições.'}),
 base({id:'esteira-inclinacao',family:'HIIT',title:'Esteira · caminhada inclinada 45/75',label:'Intermediário · sem corrida',equipment:'Esteira com inclinação',warm:6,cool:6,work:45,rest:75,rounds:6,blocks:1,between:0,effort:'6–7/10 (moderado a forte)',recovery:'2–3/10 (leve)',warmText:treadmillWarm,coolText:treadmillCool,workText:'Caminhe em subida moderada, ajustando inclinação e velocidade para o esforço proposto.',restText:'Diminua a inclinação e a velocidade para caminhar confortavelmente.',tip:'Faça os ajustes gradualmente; não pule nas laterais da esteira. Não aumente inclinação e velocidade de uma vez.'}),
 base({id:'tabata-marcha',family:'Tabata',title:'Tabata · marcha e passo lateral',label:'Iniciante · baixo impacto',equipment:'Sem equipamento',warm:5,cool:5,work:20,rest:10,rounds:8,blocks:1,between:0,effort:'5–6/10 (moderado)',recovery:'Parado ou marcha leve',warmText:homeWarm,coolText:homeCool,workText:'Alterne marcha acelerada no lugar e passo lateral com toque de pé. Mantenha um pé no solo; movimente os braços.',restText:'Diminua o ritmo por 10 segundos e prepare o próximo movimento.',tip:'Não é necessário saltar. Faça 4 intervalos de cada movimento, alternando.',moves:['Marcha acelerada no lugar','Passo lateral com toque']}),
 base({id:'tabata-cadeira',family:'Tabata',title:'Tabata · pernas sem salto',label:'Iniciante / intermediário · baixo impacto',equipment:'Cadeira firme (opcional)',warm:5,cool:5,work:20,rest:10,rounds:8,blocks:1,between:0,effort:'5–7/10 (progressivo)',recovery:'Parado ou marcha leve',warmText:homeWarm,coolText:homeCool,workText:'Alterne sentar e levantar de uma cadeira firme e marcha com joelhos confortavelmente elevados. Controle a descida; não busque o máximo de repetições.',restText:'Recupere por 10 segundos, respirando e preparando a postura.',tip:'Mantenha amplitude confortável. Se o movimento perder qualidade, diminua a velocidade.',moves:['Sentar e levantar','Marcha com joelhos elevados']}),
 base({id:'tabata-boxe',family:'Tabata',title:'Tabata · boxe sem impacto',label:'Intermediário · sem salto',equipment:'Sem equipamento',warm:5,cool:5,work:20,rest:10,rounds:8,blocks:1,between:0,effort:'6–7/10 (controlado)',recovery:'Marcha leve',warmText:homeWarm,coolText:homeCool,workText:'Alterne socos no ar na altura confortável do peito e passos laterais com braços ativos. Mantenha ombros relaxados, sem hiperestender os cotovelos.',restText:'Solte os braços e marche lentamente.',tip:'Sem pesos nas mãos. Faça movimentos controlados, sem disputar velocidade.',moves:['Socos alternados no ar','Passos laterais']}),
 base({id:'tabata-corpo',family:'Tabata',title:'Tabata · corpo inteiro',label:'Intermediário · circuito adaptado',equipment:'Sem equipamento',warm:6,cool:5,work:20,rest:10,rounds:8,blocks:1,between:0,effort:'6–7/10 (moderado a forte)',recovery:'Parado ou marcha leve',warmText:homeWarm,coolText:homeCool,workText:'Execute os quatro movimentos em sequência, um por intervalo; repita a sequência duas vezes. Mantenha controle e amplitude confortável.',restText:'Use os 10 segundos para recuperar e preparar o próximo movimento.',tip:'Polichinelo sem salto: abra uma perna de cada vez. Se necessário, troque agachamento por sentar e levantar.',moves:['Agachamento controlado','Polichinelo sem salto','Marcha acelerada','Boxe sombra']}),
 base({id:'tabata-bike',family:'Tabata',title:'Tabata · bicicleta ergométrica',label:'Intermediário / avançado · controlado',equipment:'Bike ergométrica',warm:7,cool:6,work:20,rest:10,rounds:8,blocks:1,between:0,effort:'7–8/10 (forte, não máximo)',recovery:'Pedalada muito leve',warmText:bikeWarm,coolText:bikeCool,workText:'Aumente a cadência ou a resistência por 20 segundos, sentado e com controle. Não procure esforço máximo.',restText:'Pedale devagar por 10 segundos; mantenha movimento leve, sem travar a pedalada.',tip:'Inspirado na estrutura 20/10, não no esforço supramáximo do estudo original. Se o descanso for insuficiente, aumente-o ou pare.'})
]);
export const CARDIO_REFERENCES=Object.freeze([
 {label:'American Heart Association · aquecimento e volta à calma',url:'https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down'},
 {label:'CDC · intensidade relativa do exercício',url:'https://www.cdc.gov/physical-activity-basics/measuring/'},
 {label:'Tabata et al. (1996) · estudo original',url:'https://pubmed.ncbi.nlm.nih.gov/8897392/'},
 {label:'ACSM · prescrição e progressão do treino resistido (2026)',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/'}
]);
export const familyLabel=p=>p.family==='Tabata'?TABATA:HIIT;
export const cardioSeconds=p=>60*(p.warm+p.cool)+p.blocks*p.rounds*(p.work+p.rest)+Math.max(0,p.blocks-1)*p.between;
export function durationLabel(p){let seconds=cardioSeconds(p);return Math.floor(seconds/60)+' min'+(seconds%60?' '+seconds%60+' s':'')}
export function createCardio(protocolId,uid){const p=CARDIO_PROTOCOLS.find(x=>x.id===protocolId);if(!p)return null;return {...JSON.parse(JSON.stringify(p)),protocolId:p.id,id:uid,position:'Depois da musculação',note:''}}

// The existing plan stores cardio inside its days JSON. Snapshot the guide so
// existing prescriptions remain intact even if the library changes later.
export function presetCardio(id,{day,phase='',phaseStart='',phaseEnd='',note=''}={}){
 const p=CARDIO_PROTOCOLS.find(x=>x.id===id);
 if(!p)throw Error('Selecione um protocolo.');
 return {kind:'cardio',name:p.title,day,phase,phaseStart,phaseEnd,cardio:{
  model:p.id,equip:p.equipment,work:p.work,rest:p.rest,rounds:p.rounds,warm:p.warm,cool:p.cool,
  seq:Array(p.rounds).fill(p.work),target:'RPE 0–10',eff:p.effort,rec:p.recovery,incline:'',note,
  guide:structuredClone(p),finalRecovery:true
 }};
}
export function cardioStages(z){
 const stages=[];
 if(z.warm)stages.push(['Aquecimento',z.warm*60]);
 z.seq.forEach((n,i)=>{
  const move=z.guide?.moves?.[i%z.guide.moves.length];
  stages.push(['Esforço '+(i+1)+'/'+z.seq.length+(move?' · '+move:''),n]);
  if(z.rest&&(z.finalRecovery||i<z.seq.length-1))stages.push(['Recuperação',z.rest]);
 });
 if(z.cool)stages.push(['Volta à calma',z.cool*60]);
 return stages;
}
export function guideLines(z){
 const p=z.guide;if(!p)return [];
 return [
  ['Aquecimento · '+z.warm+' min',p.warmText],
  ['Execução · '+z.seq.length+' × '+z.work+' s / '+z.rest+' s de recuperação',p.workText+' '+p.restText+' Esforço: '+z.eff+'. Recuperação: '+z.rec+'.'+(p.moves?.length?' Ordem: '+p.moves.join(' → ')+'.':'')],
  ['Volta à calma · '+z.cool+' min',p.coolText],
  ['Orientação',p.tip],
  ['Segurança',p.warning]
 ];
}
export function renderCardioGuide(parent,z,el){
 const lines=guideLines(z);if(!lines.length)return;
 const guide=el('div',null,parent);guide.className='gc168-cardio-guide';
 for(const [title,body] of lines){const section=el('div',null,guide);el('strong',title,section);el('p',body,section)}
}
