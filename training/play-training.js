// Treinos guiados do Gym Club Play. A programação é uma sugestão ajustável, não prescrição individual.
export const guidedModes = [
 {id:'tabata',category:'Tabata',title:'Tabata guiado',sub:'Blocos curtos · cronômetro'},
 {id:'bike',category:'HIIT na bike',title:'Bike intervalada',sub:'Ergométrica · esforço e recuperação'},
 {id:'hybrid',category:'HYROX adaptado',title:'HYROX adaptado',sub:'Casa e rua · praça ou campo'}
];
export const guidedLevels=['Iniciante','Intermediário','Avançado'];
export const guidedLocations=[['outdoor','Casa e rua'],['park','Praça ou campo'],['inside','Somente em casa']];
const step=(kind,title,seconds,guide)=>({kind,title,seconds,guide});
const easy=(title,sec,guide)=>step('recuperação',title,sec,guide);
const warm=(bike=false)=>step('preparação','Aquecimento',300,bike?'Pedale sentada, leve, e aumente o ritmo aos poucos.':'Caminhe ou marche devagar; movimente as articulações sem forçar.');
const cool=(bike=false)=>step('volta à calma','Volta à calma',300,bike?'Pedale cada vez mais leve até recuperar a respiração.':'Caminhe devagar e recupere a respiração.');
const stationList=[
 {name:'Agachamento com alcance',guide:'Agache em amplitude confortável e alcance os braços à frente; sem peso.',easy:'Sente e levante de uma cadeira firme, se precisar.'},
 {name:'Agachamento e empurrar',guide:'Agache e estenda os braços à frente ao subir. Sem trenó e sem empurrar objetos pesados.',easy:'Agachamento curto com apoio, braços à frente.'},
 {name:'Remada com mochila',guide:'Incline pouco o tronco, puxe uma mochila leve ou duas garrafas bem fechadas.',easy:'Faça o movimento de remada sem carga, com tronco estável.'},
 {name:'Burpee adaptado',guide:'Apoie as mãos em uma superfície fixa e leve um pé de cada vez para trás. Retorne sem salto.',easy:'Faça a versão em pé apoiando as mãos numa parede firme, alternando os passos.'},
 {name:'Dobradiça de quadril',guide:'Leve o quadril para trás, com joelhos soltos. Volte ao ficar em pé; sem carga ou carga leve.',easy:'Amplitude curta e sem carga.'},
 {name:'Caminhada com carga',guide:'Caminhe em trecho plano, com dois pesos leves e firmes nas mãos. Não carregue objetos durante a corrida.',easy:'Caminhe sem carga ou com duas garrafas leves.'},
 {name:'Afundo alternado',guide:'Dê um passo curto para trás, abaixe com controle e alterne. Use apoio se necessário.',easy:'Dê um passo para trás com apoio, sem aprofundar.'},
 {name:'Agachamento com braços acima',guide:'Agache e eleve os braços ao subir. Use carga leve apenas se já domina a execução.',easy:'Agache parcialmente e alcance à frente, sem peso.'},
];
const runGuide=(loc,level)=>loc==='inside'?'Marche ou trote no lugar, apenas se houver espaço livre e piso seguro.':loc==='park'?
 'Percurso plano e livre. Volte ao ponto de treino antes da próxima estação.':
 'Use um percurso curto de ida e volta perto de casa. Retorne em segurança; não entre no trânsito nem olhe o celular correndo.';
const runTitle=(loc,li)=>loc==='inside'?(li===0?'Marcha em casa':'Marcha ou trote no lugar'):(li===0?'Caminhada rápida ou trote leve':'Corrida controlada');
export function buildGuidedPlan({mode='hybrid',level='Iniciante',location='outdoor',format='circuit',phase=1}={}){
 const li=Math.max(0,guidedLevels.indexOf(level));const levelName=guidedLevels[li];let steps=[],summary='',manual=false,title='';
 if(mode==='tabata'){
  const blocks=[1,2,3][li],rest=li===0?40:10;
  const exercises=li===0?[['Marcha ativa','Sem saltos; mantenha ritmo confortável.'],['Agachamento curto','Use apoio firme se necessário.'],['Passo lateral','Alterne os lados, pés no chão.'],['Flexão na parede','Mãos apoiadas, tronco estável.']]:
   [['Agachamento livre','Controle a descida e a subida.'],['Passo lateral dinâmico','Aumente o ritmo sem perder o controle.'],['Flexão inclinada','Use apoio firme; mantenha o tronco alinhado.'],['Escalador adaptado','Em apoio firme, alterne joelhos sem salto.']];
  steps=[warm()];
  for(let b=0;b<blocks;b++){if(b)steps.push(easy('Pausa entre blocos',120,'Caminhe devagar e recupere a respiração; faça uma pausa maior se precisar.'));
   for(let i=0;i<8;i++){let [name,guide]=exercises[i%exercises.length];steps.push(step('esforço',name,20,guide+' '+(li===0?'Esforço moderado.':'Esforço vigoroso controlado.')));steps.push(easy('Descanse',rest,'Desacelere, respire e prepare o próximo movimento.'))}}
  steps.push(cool()); title=li===0?'Intervalos inspirados no Tabata':'Tabata guiado';summary=li===0?'1 bloco de 8 intervalos · 20 s de movimento / 40 s de recuperação. Adaptação de entrada, não Tabata clássico.':blocks+' blocos de 8 intervalos · 20 s de esforço / 10 s de descanso; 2 min entre blocos.';
 }else if(mode==='bike'){
  const [reps,work,rest]=[[6,20,60],[6,30,90],[8,45,75]][li];steps=[warm(true)];
  for(let i=0;i<reps;i++){steps.push(step('esforço',li===0?'Pedalada moderada':'Pedalada forte controlada',work,'Permaneça sentada. Ajuste a resistência para manter a técnica, sem sprint máximo.'));steps.push(easy('Pedalada leve',rest,'Reduza a resistência e recupere a respiração.'))}
  steps.push(cool(true));title=li===0?'Bike · base intervalada':'HIIT na bike';summary=reps+' intervalos · '+work+' s de esforço / '+rest+' s pedalando leve. '+(li===0?'Adaptação moderada para preparação, não HIIT máximo.':'Intensidade conforme orientação do professor.');
 }else if(format==='run'){
  const n=Math.max(1,Math.min(4,Number(phase)||1));const configs=[
   [[6,30,90],[6,45,90],[6,60,90],[6,90,90]],
   [[5,120,90],[5,150,90],[5,180,90],[6,180,90]],
   [[5,180,60],[5,240,60],[5,300,60],[6,300,60]]
  ];const [reps,work,rest]=configs[li][n-1];steps=[warm()];
  for(let i=0;i<reps;i++){steps.push(step('corrida',location==='inside'?'Trote leve no lugar':'Trote / corrida confortável',work,(li===0?'Se ainda estiver começando, caminhe rápido em vez de correr. ':'Mantenha ritmo sustentável. ')+(location==='inside'?'Marche ou trote no lugar em piso livre e seguro.':'Use uma rota plana, segura e conhecida; não consulte o celular enquanto correr.')));steps.push(easy(location==='inside'?'Marcha leve':'Caminhada de recuperação',rest,'Recupere a respiração. Se precisar, prolongue a pausa.'))}
  steps.push(cool()); title='Corrida progressiva · etapa '+n;summary=reps+' intervalos de '+fmtDuration(work)+' correndo ou caminhando rápido, com '+fmtDuration(rest)+' de recuperação. Avance só quando estiver confortável; mantenha descanso entre corridas.';
 }else{
  manual=true; steps=[warm()];const reps=[4,6,8][li],run=[120,180,240][li],work=[30,45,60][li],pause=[60,45,45][li];
  const inds=li===0?[1,2,5,7]:li===1?[0,1,2,3,5,6]:[0,1,2,3,4,5,6,7];
  for(let i=0;i<reps;i++){const s=stationList[inds[i]];steps.push(step('corrida',runTitle(location,li),run,runGuide(location,li)+(li===0?' Alterne com caminhada se já tolera trote; sem correr é válido.':'')));steps.push(step('estação',s.name,work,li===0?s.easy:s.guide));steps.push(easy('Recuperação e transição',pause,'Recupere o fôlego, prepare a próxima rodada e aumente a pausa se precisar.'))}
  steps.push(cool());title='Circuito inspirado no HYROX';summary=reps+' blocos · '+fmtDuration(run)+' de caminhada/corrida + '+work+' s de exercício + '+pause+' s de recuperação. Sem trenó nem equipamentos profissionais.';
 }
 return {title,summary,steps,manual,minutes:Math.ceil(steps.reduce((s,v)=>s+v.seconds,0)/60),level:levelName,mode,format,phase,location};
}
export const fmtDuration=sec=>sec<60?sec+' s':Math.floor(sec/60)+' min'+(sec%60?' '+sec%60+' s':'');
const clock=sec=>String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');
const keyFor=c=>[c.mode,c.level,c.format,c.format==='run'?c.phase:''].join(':');
export function createPlayTrainer({modal,modalContent,esc,ic,storage}){
 let setup=null,session=null,ticker=null,voice=false,visible=false;
 let history=storage.get('play-guided-history',{})||{};
 const modes=guidedModes.map(x=>x.id);
 const say=t=>{if(!voice||!('speechSynthesis'in window))return;try{const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';u.rate=.97;window.speechSynthesis.cancel();window.speechSynthesis.speak(u)}catch{}};
 const cancelVoice=()=>{try{window.speechSynthesis?.cancel()}catch{}};
 const close=()=>{visible=false;clearInterval(ticker);ticker=null;cancelVoice();setup=null;session=null};
 const button=(val,label,cls='outline',other='')=>'<button type="button" class="'+cls+'" data-training-action="'+val+'" '+other+'>'+label+'</button>';
 const back=()=>'<button class="outline dialog-close" data-action="close-modal" aria-label="Fechar">×</button>';
 const row=(label,value)=>'<div class="row between"><span class="small">'+label+'</span><b>'+value+'</b></div>';
 const select=(name,label,options,v)=>'<label class="field">'+label+'<select data-training-field="'+name+'">'+options.map(([k,t])=>'<option value="'+esc(k)+'" '+(String(v)===String(k)?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
 const fmtType=k=>({preparação:'Aquecimento',esforço:'Esforço',recuperação:'Recuperação',corrida:'Corrida / caminhada',estação:'Estação funcional','volta à calma':'Volta à calma'})[k]||k;
 function showSetup(){
  const cfg=setup, plan=buildGuidedPlan(cfg);const hybrid=cfg.mode==='hybrid';
  const phaseOptions=[1,2,3,4].map(i=>{const r=history[keyFor({...cfg,format:'run',phase:i})];return [i,'Etapa '+i+(r?.complete?' · concluída':r?' · parcial':'')]});
  modalContent.innerHTML='<div class="stack guided-config"><div class="row between"><div><div class="version">GYM CLUB PLAY · TREINO GUIADO</div><h2>'+esc(guidedModes.find(m=>m.id===cfg.mode).title)+'</h2></div>'+back()+'</div>'+
   select('level','Seu nível',guidedLevels.map(x=>[x,x]),cfg.level)+
   (hybrid?select('format','Formato',[['circuit','Circuito híbrido'],['run','Corrida progressiva']],cfg.format)+select('location','Onde você vai treinar?',guidedLocations,cfg.location)+(cfg.format==='run'?select('phase','Etapa de progressão',phaseOptions,cfg.phase):''):'')+
   '<section class="card stack guided-plan-preview"><h3>'+esc(plan.title)+'</h3><p>'+esc(plan.summary)+'</p>'+row('Tempo programado','~ '+plan.minutes+' min')+row('Etapas nomeadas',plan.steps.length)+(hybrid&&cfg.format==='circuit'?'<p class="small">O relógio pausa ao fim de cada etapa; inicie a próxima somente quando voltar ao ponto seguro. O tempo de transição é flexível.</p>':'')+'</section>'+
   (hybrid&&cfg.format==='circuit'?'<details class="guided-method"><summary>Ver estações do circuito</summary><ol class="guided-stations">'+plan.steps.filter(s=>s.kind==='estação').map(s=>'<li><b>'+esc(s.title)+'</b><span class="small">'+fmtDuration(s.seconds)+' · '+esc(s.guide)+'</span></li>').join('')+'</ol></details>':'')+
   (hybrid?'<div class="guided-source-links"><a href="https://www.youtube.com/watch?v=HTLyfOIHP-E" target="_blank" rel="noopener noreferrer">Como adaptar os movimentos · Regina Maruyama</a><a href="https://www.youtube.com/watch?v=G0zrao05tKk" target="_blank" rel="noopener noreferrer">Como começar a correr · Corrida Perfeita</a><a href="https://www.terra.com.br/vida-e-estilo/hyrox-sem-academia-veja-como-adaptar-o-treino-para-casa,2f0b4cc906a5d4fada65708b82fa9cebdhjx9r7c.html" target="_blank" rel="noopener noreferrer">Referência sobre adaptação em casa</a></div>':'')+
   '<details class="guided-method"><summary>Base e referências do método</summary><div class="guided-source-links">'+(cfg.mode==='tabata'?'<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3772611/" target="_blank" rel="noopener noreferrer">Estudo sobre a estrutura de 20 s / 10 s</a>':cfg.mode==='bike'?'<a href="https://contentcdn.eacefitness.com/SAP-Reports/HIIT_SAP_Reports.pdf" target="_blank" rel="noopener noreferrer">ACE · progressão do treino intervalado</a>':'<a href="https://hyrox.com/the-fitness-race/" target="_blank" rel="noopener noreferrer">Formato oficial do HYROX (em inglês)</a><a href="https://www.nhs.uk/better-health/get-active/get-running-with-couch-to-5k/couch-to-5k-running-plan/" target="_blank" rel="noopener noreferrer">NHS · princípios da progressão caminhada/corrida (em inglês)</a>')+'</div><p class="small">Os exercícios e tempos deste programa foram adaptados para treino recreativo; não reproduzem uma competição ou uma prescrição clínica.</p></details>'+
   '<label class="guided-voice"><input type="checkbox" data-training-field="voice" '+(voice?'checked':'')+' '+(!('speechSynthesis'in window)?'disabled':'')+'><span>Avisos por voz em português (quando disponível)</span></label>'+
   '<p class="small">Sugestão para revisão do professor. Adapte o ritmo e interrompa se sentir dor, tontura ou mal-estar. Se houver condições clínicas ou restrições, consulte o profissional responsável antes de iniciar. '+(hybrid?'Sem GPS; mantenha o telefone guardado enquanto se desloca e use-o apenas em local seguro. ':'')+'Mantenha o app aberto; os avisos podem falhar com a tela bloqueada.</p>'+
   button('begin',ic('play')+' Iniciar sessão','primary full')+'</div>';
 }
 function open(mode,level){
  if(!modes.includes(mode))return;
  close();visible=true;voice=false;setup={mode,level:guidedLevels.includes(level)?level:'Iniciante',location:'outdoor',format:'circuit',phase:1};showSetup();if(!modal.open)modal.showModal();
 }
 function showSession(){
  if(!session)return;let s=session,p=s.plan;
  if(s.index>=p.steps.length){
   modalContent.innerHTML='<div class="stack"><div class="row between"><h2>Sessão encerrada</h2>'+back()+'</div><section class="card stack"><h3>'+esc(p.title)+'</h3><p class="'+(s.saved?'green':'warn')+'">'+(s.saved?'Registro salvo neste aparelho.':'Registro disponível nesta sessão, mas não foi possível confirmar a gravação local.')+'</p><p class="small">Etapas cronometradas: '+s.finished+' de '+p.steps.length+'. '+(s.skipped?'Algumas foram encerradas antes do tempo.':'')+'</p></section><p class="small">Este registro é local, somente neste aparelho. Não altera o treino prescrito, XP ou ranking.</p>'+button('again','Voltar aos treinos','primary full')+'</div>';return;
  }
  const st=p.steps[s.index],next=p.steps[s.index+1],pct=Math.round(s.index/p.steps.length*100);
  modalContent.innerHTML='<div class="stack coached-session"><div class="row between"><div><p class="small">'+esc(p.level)+' · '+s.index+' de '+p.steps.length+' etapas passadas</p><h2>'+esc(p.title)+'</h2></div>'+back()+'</div><div class="track"><i style="width:'+pct+'%"></i></div><section class="guided-clock-panel '+(st.kind==='recuperação'?'is-rest':'')+'"><span class="guided-kind" aria-live="polite">'+esc(fmtType(st.kind))+'</span><h3>'+esc(st.title)+'</h3><div class="guided-clock" id="guided-clock" aria-label="Tempo restante">'+clock(s.left)+'</div><p id="guided-status" class="small">'+(s.running?'Em andamento':'Pronto para iniciar')+'</p><p>'+esc(st.guide)+'</p></section>'+
   (next?'<div class="guided-next"><span class="small">A seguir</span><b>'+esc(next.title)+' · '+fmtDuration(next.seconds)+'</b></div>':'')+
   '<div class="guided-controls">'+button('toggle',s.running?'Pausar':'Iniciar etapa','primary full','id="guided-toggle"')+button('next','Encerrar etapa e avançar','outline full')+'</div>'+
   (p.manual?'<p class="small">O treino pausa ao final de cada etapa para permitir uma transição segura.</p>':'<p class="small">As etapas avançam automaticamente enquanto o aplicativo está aberto.</p>')+
   button('finish','Encerrar sessão','outline full')+'<p class="small">Encerrar salva o registro local; fechar o diálogo cancela a sessão sem salvar.</p></div>';
 }
 function updateClock(){
  if(!session||!visible||!modal.open)return;
  const s=session,c=document.getElementById('guided-clock');
  if(c)c.textContent=clock(s.left);
  const b=document.getElementById('guided-toggle');if(b)b.textContent=s.running?'Pausar':s.left===s.plan.steps[s.index]?.seconds?'Iniciar etapa':'Retomar etapa';
  const label=document.getElementById('guided-status');if(label)label.textContent=s.running?'Em andamento':s.left===s.plan.steps[s.index]?.seconds?'Pronto para iniciar':'Pausado';
 }
 function start(){
  if(!session||session.index>=session.plan.steps.length)return;
  const s=session; s.running=true;s.deadline=Date.now()+s.left*1000;say(s.plan.steps[s.index].title);updateClock();
 }
 function pause(){
  if(!session||!session.running)return;
  session.left=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));session.running=false;updateClock();
 }
 function advance(timed,manualOverride=false){
  const s=session;if(!s||s.index>=s.plan.steps.length)return;
  const wasRunning=s.running;if(timed)s.finished++;else s.skipped++;
  s.running=false;s.index++;
  if(s.index===s.plan.steps.length){saveEnd();return}
  s.left=s.plan.steps[s.index].seconds;
  showSession();
  if(timed&&wasRunning&&!s.plan.manual&&!manualOverride&&!document.hidden){start()}
  else if(timed){say('Etapa concluída. A seguir: '+s.plan.steps[s.index].title+'. Inicie quando estiver em segurança.')}
 }
 function saveEnd(){
  if(!session)return;
  const s=session;clearInterval(ticker);ticker=null;s.running=false;
  const k=keyFor(s.plan);const date=new Date().toISOString();history[k]={date,timed:s.finished,total:s.plan.steps.length,skipped:s.skipped,complete:!!history[k]?.complete||s.finished===s.plan.steps.length};storage.set('play-guided-history',history);s.saved=storage.get('play-guided-history',{})?.[k]?.date===date;
  say('Sessão encerrada.');s.index=s.plan.steps.length;showSession()
 }
 function tick(){
  if(!visible||!modal.open||!session?.running)return;
  const s=session;s.left=Math.max(0,Math.ceil((s.deadline-Date.now())/1000));
  if(!s.left){const delayed=Date.now()-s.deadline>2000;advance(true,delayed)}else updateClock();
 }
 modalContent.addEventListener('change',e=>{if(!visible||!setup||session)return;let field=e.target.dataset.trainingField;if(field==='voice'){voice=e.target.checked;if(voice)say('Avisos por voz ativados.');return}if(['level','format','location','phase'].includes(field)){setup[field]=field==='phase'?Number(e.target.value):e.target.value;showSetup()}});
 modalContent.addEventListener('click',e=>{
  const el=e.target.closest('[data-training-action]');if(!el||!visible||!setup)return;
  switch(el.dataset.trainingAction){
   case 'begin':{const plan=buildGuidedPlan(setup);session={plan,index:0,left:plan.steps[0].seconds,running:false,deadline:0,finished:0,skipped:0};showSession();start();clearInterval(ticker);ticker=setInterval(tick,200);break}
   case 'toggle':if(session?.running)pause();else start();break;
   case 'next':if(session)advance(false);break;
   case 'finish':{if(session){pause();session.skipped+=session.plan.steps.length-session.index;saveEnd()}break}
   case 'again':close();modal.close();break;
  }
 });
 const onVisibility=()=>{if(document.hidden&&visible&&session?.running){pause();cancelVoice()}};
 document.addEventListener('visibilitychange',onVisibility);
 modal.addEventListener('close',close);
 return {open,destroy(){close();document.removeEventListener('visibilitychange',onVisibility);modal.removeEventListener('close',close);if(modal.open)modal.close()}};
}
