/* Gym Club: private release rehearsal. Uses existing records, never enrolls or messages anyone. */
import {clubDate,shiftClubDate} from './launch-v169.js?v=16900';
export const PILOT_LENGTH=7, PILOT_SIZE=5;
export function eligiblePilotStudents(people,plans,today){
 const active=new Set(plans.filter(p=>p.starts<=today&&p.ends>=today).map(p=>p.athlete));
 return people.filter(p=>p.coach===false&&active.has(p.id));
}
export function pilotPeriod(starts){return starts?{start:starts,end:shiftClubDate(starts,PILOT_LENGTH-1),reviewOn:shiftClubDate(starts,PILOT_LENGTH)}:null}
export function pilotProgress(ids,sessions,starts,today){
 const period=pilotPeriod(starts);
 if(!period)return [];
 const known=Array.isArray(sessions);
 const scope=new Set(ids),seen=new Set(),daysByAthlete=new Map(ids.map(id=>[id,new Set()])),counts=new Map(ids.map(id=>[id,0]));
 if(known)for(const row of sessions){
  if(!scope.has(row.athlete)||!row.id||seen.has(row.id)||!Number.isFinite(Date.parse(row.performed_at)))continue;
  const day=clubDate(new Date(row.performed_at));if(day<period.start||day>period.end||day>today)continue;
  seen.add(row.id);daysByAthlete.get(row.athlete).add(day);counts.set(row.athlete,counts.get(row.athlete)+1);
 }
 return ids.map(id=>({id,sessions:known?counts.get(id):null,days:known?daysByAthlete.get(id).size:null}));
}
export function canBeginPilot(ids,eligible,consent){return !!consent&&Array.isArray(ids)&&ids.length===PILOT_SIZE&&new Set(ids).size===PILOT_SIZE&&ids.every(id=>eligible.some(p=>p.id===id))}
export const launchMessages=Object.freeze({
 pilot:'Olá! Estou preparando o lançamento do Gym Club e quero convidar você para um teste de 7 dias. Você vai acessar sua ficha, registrar cargas e repetições, explorar o Gym Club Play e me contar o que ficou fácil ou difícil. A participação é opcional. Posso contar com você? Acesse https://gym-rat-challenge.nazireunv.workers.dev/',
 official:'O Gym Club chegou! Seu treino, sua evolução e seu acompanhamento em um só lugar. Acesse a ficha preparada pelo seu treinador, confira as orientações de execução, registre cada série, explore o Gym Club Play e participe dos desafios disponíveis. Entre com seu e-mail cadastrado: https://gym-rat-challenge.nazireunv.workers.dev/\nDisciplina · Performance · Saúde. EM SQUAD.'
});
export async function downloadLaunchPoster(format,doc=document){
 const w=1080,h=format==='story'?1920:1350,canvas=doc.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)throw Error('O aparelho não oferece a criação da arte.');
 const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#090909');bg.addColorStop(.56,'#27171d');bg.addColorStop(1,'#702637');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#b28a75';ctx.lineWidth=3;ctx.strokeRect(46,46,w-92,h-92);
 const text=(value,x,y,size,color,weight=600)=>{ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui, sans-serif';ctx.textAlign='left';ctx.fillText(value,x,y)};
 const top=format==='story'?255:170;
 text('G',86,top,155,'#b36a7c',850);text('C',206,top,155,'#f1ddc2',850);
 text('GYM CLUB',86,top+110,65,'#f1ddc2',800);
 ctx.fillStyle='#f1ddc2';ctx.fillRect(86,top+149,90,5);
 text('SUA EVOLUÇÃO',86,top+275,87,'#fff',850);text('COMEÇA AQUI.',86,top+379,87,'#fff',850);
 for(const [i,v] of ['Treino e orientações','Acompanhe sua evolução','Aulas Gym Club Play','Desafios e acompanhamento'].entries())text(v,88,top+510+i*70,43,'#f2dfca',500);
 const bottom=h-280;ctx.fillStyle='#f1ddc2';ctx.fillRect(86,bottom,w-172,82);text('ACESSE COM SEU E-MAIL CADASTRADO',110,bottom+53,34,'#381b25',800);
 text('DISCIPLINA · PERFORMANCE · SAÚDE',86,h-125,30,'#f1ddc2',650);text('EM SQUAD',86,h-84,29,'#f1ddc2',700);
 const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw Error('Não foi possível gerar a arte.');
 const url=URL.createObjectURL(blob),a=doc.createElement('a');a.href=url;a.download='Gym_Club_Lancamento_'+(format==='story'?'Stories_1080x1920':'Feed_1080x1350')+'.png';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function renderReleasePage({root,db,run,el,btn,user,coach,openStudent,openMedia}){
 if(!coach||!user?.id)return;
 root.classList.add('gc173-release');
 const mk=(tag,text,parent=root,cls)=>{const node=el(tag,text,parent);if(cls)node.className=cls;return node};
 const action=(parent,text,fn,cls)=>{const b=btn(parent,text,fn);if(cls)b.className=cls;return b};
 const status=mk('p','Consultando registros…');status.setAttribute('role','status');
 let saved,people,plans,today=clubDate(),sessions=null;
 async function retrieve(){
  [saved,people,plans]=await Promise.all([
   run(db.from('gc_launch_pilots').select('coach_id,athlete_ids,starts_on,completed_on,consent_confirmed,updated_at').eq('coach_id',user.id).maybeSingle()),
   run(db.from('profiles').select('id,name,coach').eq('coach',false).order('name')),
   run(db.from('gr6_plans').select('id,athlete,starts,ends').lte('starts',today).gte('ends',today))
  ]);
  if(!Array.isArray(people)||!Array.isArray(plans))throw Error('Dados de alunos e fichas indisponíveis.');
  if(saved?.starts_on&&saved.athlete_ids?.length){const period=pilotPeriod(saved.starts_on);try{sessions=await run(db.from('gr6_sessions').select('id,athlete,performed_at').in('athlete',saved.athlete_ids).gte('performed_at',period.start+'T00:00:00-03:00').lt('performed_at',period.reviewOn+'T00:00:00-03:00').limit(1000));if(!Array.isArray(sessions)||sessions.length===1000)sessions=null}catch{sessions=null}}
 }
 try{await retrieve()}catch{status.textContent='Não foi possível consultar a preparação do lançamento. Nenhum dado foi alterado.';action(root,'Tentar novamente',()=>location.reload());return}
 if(!root.isConnected)return;status.remove();
 const intro=mk('div',null,root,'gc173-release-intro');mk('strong',saved?.completed_on?'Piloto encerrado · revisão final':saved?.starts_on?'Piloto em acompanhamento':'Preparação para lançamento',intro);mk('p','Selecione alunos que aceitaram participar. O piloto usa fichas e registros reais; não envia convites nem muda o acesso de ninguém.',intro);
 const media=mk('div',null,root,'gc173-release-panel');mk('h3','Revisão audiovisual',media);mk('p','Confira reprodução, idioma e correspondência do exercício. A biblioteca mostra referências provisórias e revisões registradas pelo professor.',media);action(media,'Abrir biblioteca de exercícios',openMedia);
 const panel=mk('div',null,root,'gc173-release-panel');
 const nameOf=id=>people.find(p=>p.id===id)?.name||'Aluno indisponível';
 const eligible=eligiblePilotStudents(people,plans,today),eligibleIds=new Set(eligible.map(x=>x.id));
 let ids=[...new Set(saved?.athlete_ids||[])].slice(0,PILOT_SIZE),consent=saved?.consent_confirmed===true;
 const renderStatus=mk('p','',panel);renderStatus.setAttribute('role','status');
 async function save(row){
  const payload={coach_id:user.id,athlete_ids:ids,starts_on:saved?.starts_on||null,completed_on:saved?.completed_on||null,consent_confirmed:consent,updated_at:new Date().toISOString(),...row};
  const q=saved?.updated_at?db.from('gc_launch_pilots').update(payload).eq('coach_id',user.id).eq('updated_at',saved.updated_at):db.from('gc_launch_pilots').insert(payload);
  const result=await run(q.select('coach_id,athlete_ids,starts_on,completed_on,consent_confirmed,updated_at').maybeSingle());if(!result?.coach_id)throw Error('O piloto mudou em outra sessão. Atualize a página antes de continuar.');
  saved=result;
 }
 if(!saved?.starts_on){
  mk('h3','Selecionar cinco alunos',panel);
  const info=mk('p','',panel),label=mk('label','Aluno',panel),select=mk('select',null,label);select.setAttribute('aria-label','Selecionar aluno para o piloto');
  const blank=mk('option','Selecione…',select);blank.value='';
  for(const p of people){const o=mk('option',(p.name||'Aluno')+(eligibleIds.has(p.id)?' · ficha vigente':' · sem ficha vigente'),select);o.value=p.id}
  const list=mk('div',null,panel,'gc173-pilot-list');
  const add=action(panel,'Adicionar aluno',()=>{const id=select.value;if(!id||ids.includes(id)||ids.length>=PILOT_SIZE)return;ids.push(id);select.value='';consent=false;draw();});
  const suggest=action(panel,'Sugerir alunos com ficha vigente',()=>{ids=eligible.slice(0,PILOT_SIZE).map(p=>p.id);consent=false;draw();});
  const consentLabel=mk('label',null,panel,'gc173-check'),check=mk('input',null,consentLabel);check.type='checkbox';mk('span','Confirmo que os alunos selecionados aceitaram participar.',consentLabel);check.onchange=()=>{consent=check.checked;draw()};
  const controls=mk('div',null,panel,'gc173-actions');
  action(controls,'Salvar seleção',async()=>{await save({});renderStatus.textContent='Seleção salva. Nenhum aluno foi inscrito ou notificado.'});
  const begin=action(controls,'Iniciar piloto de 7 dias',async()=>{if(!canBeginPilot(ids,eligible,consent))return;if(!confirm('Iniciar hoje o acompanhamento dos cinco alunos selecionados? Não serão enviadas mensagens.'))return;await save({starts_on:today,completed_on:null,consent_confirmed:true});location.reload()},'gc173-primary');
  function draw(){
   info.textContent=ids.length+'/5 selecionados · '+eligible.length+' com ficha vigente no cadastro.';
   list.replaceChildren();for(const id of ids){const row=mk('div',null,list,'gc173-pilot-row'),copy=mk('div',null,row);mk('strong',nameOf(id),copy);mk('small',eligibleIds.has(id)?'Ficha vigente':'Aguardando ficha vigente',copy);if(!eligibleIds.has(id))action(row,'Montar ficha',()=>openStudent(id,'plan'));action(row,'Remover',()=>{ids=ids.filter(x=>x!==id);consent=false;draw()})}
   add.disabled=ids.length>=PILOT_SIZE; suggest.disabled=!eligible.length; check.checked=consent;
   begin.disabled=!canBeginPilot(ids,eligible,consent);
  }
  draw();
 }else{
  const period=pilotPeriod(saved.starts_on),progress=pilotProgress(ids,sessions,saved.starts_on,today),elapsed=Math.max(0,Math.min(7,Math.floor((Date.parse(today)-Date.parse(period.start))/86400000)+1));
  mk('h3','Piloto · '+elapsed+'/7 dias',panel);mk('p','De '+period.start.split('-').reverse().join('/')+' a '+period.end.split('-').reverse().join('/')+'.',panel);
  const bar=mk('progress',null,panel);bar.max=7;bar.value=elapsed;bar.setAttribute('aria-label','Dias de acompanhamento do piloto');
  const list=mk('div',null,panel,'gc173-pilot-list');
  for(const person of progress){const row=mk('div',null,list,'gc173-pilot-row');const copy=mk('div',null,row);mk('strong',nameOf(person.id),copy);mk('small',person.sessions===null?'Registros indisponíveis':person.sessions+' treino(s) registrado(s) em '+person.days+' dia(s)',copy);action(row,'Ver aluno',()=>openStudent(person.id))}
  if(saved.completed_on)mk('p','Piloto encerrado pelo professor. Revise segurança, vídeos e feedbacks antes de anunciar a estreia.',panel);
  else{
   const ready=today>=period.reviewOn&&progress.length===PILOT_SIZE&&progress.every(x=>x.sessions>0);
   mk('p',ready?'Período completo, com registros de todos os participantes. Confira os feedbacks antes de encerrar.':'O encerramento exige sete dias completos e pelo menos um treino registrado por participante.',panel);
   const reviewLabel=mk('label',null,panel,'gc173-check'),review=mk('input',null,reviewLabel);review.type='checkbox';review.disabled=!ready;mk('span','Revisei os feedbacks e os problemas do piloto.',reviewLabel);
   const finish=action(panel,'Encerrar piloto',async()=>{if(!ready||!review.checked)return;await save({completed_on:today});location.reload()},'gc173-primary');finish.disabled=true;review.onchange=()=>finish.disabled=!ready||!review.checked;
  }
 }
 const kit=mk('details',null,root,'gc173-release-panel');mk('summary','Materiais de divulgação e tutorial',kit);
 mk('p','Textos prontos para copiar. A comunicação oficial só deve ser enviada após a aprovação do piloto e da revisão audiovisual.',kit);
 function copyBlock(title,text){mk('h3',title,kit);const area=mk('textarea',null,kit);area.value=text;area.readOnly=true;area.rows=5;area.setAttribute('aria-label',title);const state=mk('small','',kit);state.setAttribute('role','status');action(kit,'Copiar texto',async()=>{try{await navigator.clipboard.writeText(text);state.textContent='Texto copiado.'}catch{area.focus();area.select();state.textContent='Selecione e copie o texto.'}})}
 copyBlock('Convite para o teste',launchMessages.pilot);copyBlock('Anúncio do lançamento',launchMessages.official);
 mk('h3','Artes prontas para divulgação',kit);mk('p','Identidade Marsala e champanhe. Adicione o link na publicação ou no sticker dos Stories apenas quando a estreia estiver autorizada.',kit);
 const art=mk('div',null,kit,'gc173-actions');action(art,'Baixar arte para Stories',()=>downloadLaunchPoster('story'));action(art,'Baixar arte para Feed',()=>downloadLaunchPoster('feed'));
 mk('h3','Primeiro acesso do aluno',kit);const steps=mk('ol',null,kit);for(const t of ['Abra o link e entre com seu e-mail cadastrado.','Na Central, toque em Como usar para rever o guia.','Abra seu treino, confira as instruções, registre cada série e conclua a sessão.','Use o Gym Club Play e o desafio quando estiverem disponíveis.','Em caso de dificuldade, use Meu treinador para enviar seu feedback.'])mk('li',t,steps);
}
