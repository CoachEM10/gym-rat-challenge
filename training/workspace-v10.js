/* Gym Club V135 — individual workspace and recurring appointments */
import {studentCycle,renderCycle,profileTabs,dateLabel} from "./student-directory-v181.js?v=19800";
import {currentPlans,renderCurrentWorkout,scheduledLetter} from './current-workout-v188.js?v=19800';
import {clubToday} from './periodization-v110.js?v=15700';
export const localDay=(d=new Date())=>d.toLocaleDateString('sv-SE');
const dateTime=(v)=>new Date(v).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const hour=v=>new Date(v).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
export function appointmentRange(day,time,minutes){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!/^\d{2}:\d{2}$/.test(time)||!Number.isInteger(minutes)||minutes<15||minutes>240)throw Error('Confira data, horário e duração (15–240 min).');
 const start=new Date(day+'T'+time+':00');
 if(!Number.isFinite(start.getTime())||localDay(start)!==day||start.getHours()!==Number(time.slice(0,2))||start.getMinutes()!==Number(time.slice(3)))throw Error('Horário inválido.');
 return {starts_at:start.toISOString(),ends_at:new Date(start.getTime()+minutes*60000).toISOString()};
}
export function recurringDays(first,last,weekdays){
 const begin=new Date(first+'T12:00:00'),end=new Date(last+'T12:00:00');
 if(!Number.isFinite(+begin)||!Number.isFinite(+end)||localDay(begin)!==first||localDay(end)!==last||end<begin||end-begin>366*86400000||!weekdays.length||weekdays.some(n=>!Number.isInteger(n)||n<0||n>6))throw Error('Escolha dias da semana e um período de até 12 meses.');
 const days=[];for(const d=new Date(begin);d<=end;d.setDate(d.getDate()+1))if(weekdays.includes(d.getDay()))days.push(localDay(d));
 if(!days.length)throw Error('Não há datas que correspondam aos dias selecionados.');return days;
}
export function workspace({db,run,el,btn,field,sel,sec,main,user,coach,ownModality,people,plans,ex=[],show,perf,plannedWorkout,coachStats,hasVideo,showVideo,onProfileTab=()=>{}}){
 const detail=(parent,title)=>{const d=el('details',null,parent);el('summary',title,d);return d};
 const mode=p=>p.modality==='consultoria'?'Consultoria':'Personal';
 const openPerson=p=>show('Aluno','Todos',p.id);
 const findPlan=(id,date)=>plans.find(p=>p.athlete===id&&plannedWorkout(p,date));
 const getFavorites=()=>run(db.from('gc_favorites').select('athlete').eq('coach_id',user.id));
 async function appointments(parent,chosen=null){
  if(!coach&&ownModality!=='personal')return null;
  const panel=el('section',null,parent);panel.className='gc10-agenda';el('h2',coach?'Agenda de atendimento':'Meus atendimentos',panel);if(!coach)el('small','Horários definidos pelo seu personal trainer. Consulte aqui seus atendimentos.',panel);
  const toolbar=el('div',null,panel);toolbar.className='gc10-toolbar';
  const previous=btn(toolbar,'‹',()=>move(-1));previous.setAttribute('aria-label','Dia anterior');
  const date=el('input',null,toolbar);date.type='date';date.value=localDay();date.setAttribute('aria-label','Data do atendimento');
  const next=btn(toolbar,'›',()=>move(1));next.setAttribute('aria-label','Próximo dia');
  btn(toolbar,'Hoje',()=>{date.value=localDay();return draw()});
  const status=el('p','',panel),list=el('div',null,panel);
  let version=0;
  async function move(delta){const d=new Date(date.value+'T12:00');if(!Number.isFinite(+d))return;d.setDate(d.getDate()+delta);date.value=localDay(d);await draw()}
  async function draw(){
   const token=++version,day=date.value;if(!day)return;
   const start=new Date(day+'T00:00:00'),end=new Date(start);end.setDate(end.getDate()+1);
   list.replaceChildren();status.textContent='Carregando…';
   try{
    let q=db.from('gc_appointments').select('id,athlete,starts_at,ends_at,status,series_id').gte('starts_at',start.toISOString()).lt('starts_at',end.toISOString()).order('starts_at');
    if(coach)q=q.eq('coach_id',user.id);else q=q.eq('athlete',user.id);
    if(chosen)q=q.eq('athlete',chosen);
    const rows=await run(q);if(token!==version||!panel.isConnected)return;
    status.textContent=rows.filter(r=>r.status==='scheduled').length+' agendado(s) · '+rows.filter(r=>r.status==='completed').length+' realizado(s)';
    for(const r of rows){
     const row=el('article',null,list);row.className='gc10-appointment';const p=people.find(x=>x.id===r.athlete);
     el('b',hour(r.starts_at)+' – '+hour(r.ends_at),row);el('p',coach?(p?.name||'Aluno'):'Personal',row);
     el('small',({scheduled:'Agendado',completed:'Realizado',cancelled:'Cancelado'})[r.status]+(r.series_id?' · Recorrente':''),row);
     if(coach&&p&&r.status==='scheduled'){
      const tools=el('div',null,row);tools.className='gc10-actions';
      btn(tools,'Abrir aluno',()=>openPerson(p));
      btn(tools,'Realizado',async()=>{await run(db.from('gc_appointments').update({status:'completed'}).eq('id',r.id));await draw()});
      btn(tools,'Cancelar',async()=>{if(!confirm('Cancelar somente este horário?'))return;await run(db.from('gc_appointments').update({status:'cancelled'}).eq('id',r.id));await draw()});
      const edit=detail(row,'Alterar horário');
      const editDate=field(edit,'Data','date',localDay(new Date(r.starts_at)));
      const editTime=field(edit,'Horário','time',hour(r.starts_at));
      const editDuration=field(edit,'Duração (min)','number',String((Date.parse(r.ends_at)-Date.parse(r.starts_at))/60000));
      btn(edit,'Salvar alteração',async()=>{const range=appointmentRange(editDate.value,editTime.value,+editDuration.value);const result=await db.from('gc_appointments').update(range).eq('id',r.id);if(result.error){if(result.error.code==='23P01')throw Error('Esse horário coincide com outro atendimento.');throw Error(result.error.message)}date.value=editDate.value;await draw()});
      if(r.series_id)btn(edit,'Cancelar esta e próximas ocorrências',async()=>{if(!confirm('Cancelar este atendimento e os seguintes desta série? Os anteriores serão preservados.'))return;await run(db.from('gc_appointments').update({status:'cancelled'}).eq('series_id',r.series_id).eq('status','scheduled').gte('starts_at',r.starts_at));await draw()});
     }
    }
    if(!rows.length)el('p','Nenhum atendimento agendado nesta data.',list);
   }catch(e){if(token===version)status.textContent='Não foi possível carregar a agenda: '+e.message}
  }
  if(coach){
   const form=detail(panel,'+ Agendar atendimento');const eligible=people.filter(p=>p.modality==='personal');
   const pick=sel(form,'Aluno',[['','Selecione'],...eligible.map(p=>[p.id,p.name])]);if(chosen&&eligible.some(p=>p.id===chosen))pick.value=chosen;
   const time=field(form,'Horário','time','08:00');const duration=field(form,'Duração (min)','number','60');duration.min=15;duration.max=240;
   const repeat=detail(form,'Repetir semanalmente (opcional)');
   const last=field(repeat,'Repetir até','date');
   const choices=el('div',null,repeat);choices.className='gc-repeat-days';
   const inputs=[];
   for(const [n,label] of [[1,'Seg'],[2,'Ter'],[3,'Qua'],[4,'Qui'],[5,'Sex'],[6,'Sáb'],[0,'Dom']]){const wrap=el('label',null,choices);const input=el('input',null,wrap);input.type='checkbox';wrap.append(label);inputs.push({n,input})}
   el('small','Ao abrir a repetição, selecione os dias e a data final. Feche para salvar apenas um atendimento.',repeat);
   btn(form,'Salvar horário',async()=>{if(!eligible.some(p=>p.id===pick.value))throw Error('Selecione um aluno de Personal.');
    const dates=repeat.open?recurringDays(date.value,last.value,inputs.filter(x=>x.input.checked).map(x=>x.n)):[date.value];
    const series=repeat.open?crypto.randomUUID():null;
    const rows=dates.map(d=>({athlete:pick.value,series_id:series,...appointmentRange(d,time.value,+duration.value)}));
    if(rows.length>1&&!confirm('Criar '+rows.length+' atendimentos recorrentes?'))return;
    const result=await db.from('gc_appointments').insert(rows);
    if(result.error){if(result.error.code==='23P01')throw Error('Existe conflito em pelo menos um horário. Nenhum atendimento deste lote foi criado.');throw Error(result.error.message)}
    repeat.open=false;form.open=false;await draw();
   });
  }
  date.onchange=draw;await draw();return panel;
 }
 async function student(id,initialTab='summary'){
  const p=people.find(x=>x.id===id);if(!coach||!p)throw Error('Aluno não encontrado.');
  const section=sec('Central do aluno');section.className='gc10-student gc1417-profile gc181-profile';
  // The student's name is the only large heading; no duplicate page title.
  section.firstElementChild?.remove();
  const top=el('div',null,section);top.className='gc1417-profile-top';
  const back=btn(top,'‹ Alunos',()=>show('Alunos'));back.className='gc1417-back';back.setAttribute('aria-label','Voltar para alunos');
  const header=el('div',null,section);header.className='gc10-student-head gc1417-identity';
  const avatar=el('span',p.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase(),header);avatar.className='student-avatar';
  const copy=el('div',null,header);copy.className='gc1417-identity-copy';el('h2',p.name,copy);
  const info=el('div',null,copy);info.className='gc1417-meta';
  const modality=el('span',p.modality?mode(p):'Sem modalidade',info);modality.className='gc1417-modality';
  const today=clubToday(),active=currentPlans(plans,id,today);
  const plan=active[0],letter=plan&&scheduledLetter(plan,today);
  el('small',active.length?'Ficha até '+new Date(active[0].ends+'T12:00:00').toLocaleDateString('pt-BR'):'Sem ficha ativa',info);
  if(p.avatar_url)run(db.storage.from('avatars').createSignedUrl(p.avatar_url,600)).then(({signedUrl})=>{if(avatar.isConnected&&signedUrl){avatar.replaceChildren();let img=el('img',null,avatar);img.src=signedUrl;img.alt='Foto de perfil'}}).catch(()=>{});
  let favorite=false,favoritesReady=false;
  const star=btn(header,'☆',async()=>{if(!favoritesReady)return;if(favorite)await run(db.from('gc_favorites').delete().eq('coach_id',user.id).eq('athlete',id));else await run(db.from('gc_favorites').insert({athlete:id}));favorite=!favorite;star.textContent=favorite?'★':'☆';star.setAttribute('aria-pressed',String(favorite))});
  star.className='gc1417-favorite';star.setAttribute('aria-label','Favoritar aluno');star.title='Favoritar aluno';star.setAttribute('aria-pressed','false');star.disabled=true;
  getFavorites().then(rows=>{if(!section.isConnected)return;favorite=rows.some(x=>x.athlete===id);favoritesReady=true;star.textContent=favorite?'★':'☆';star.setAttribute('aria-pressed',String(favorite));star.disabled=false}).catch(()=>{star.title='Favoritos indisponíveis. Reabra o perfil para tentar novamente.'});

  const panes=profileTabs(section,el,btn,[['summary','Visão geral'],['training','Treinos'],['anam','Anamnese'],['evolution','Evolução'],['feedback','Check-ins'],['nutrition','Nutrição'],['plan','Plano']],{initial:initialTab,onSelect:key=>onProfileTab(id,key)});
  const cycle=studentCycle(active,today);const overview=el('div',null,panes.summary);overview.className='gc181-overview';const current=el('article',null,overview);el('h3','Ciclo atual',current);renderCycle(current,cycle,el);const attendance=el('article',null,overview);el('h3','Frequência semanal',attendance);const attendanceValue=el('strong','Consultando…',attendance);attendanceValue.setAttribute('role','status');
  const hero=el('article',null,panes.summary);hero.className='gc1417-today';
  const heroText=el('div',null,hero);heroText.className='gc1417-today-text';
  el('small','Ficha de treino',heroText);
  el('h3',plan?(letter?'Treino '+letter:'Ficha vigente'):'Sem ficha vigente',heroText);
  const todayAction=btn(hero,'Treino atual',()=>panes.select('training'));
  todayAction.className='gc1417-today-action';

  const actions=el('div',null,panes.summary);actions.className='gc1417-actions';actions.setAttribute('role','group');actions.setAttribute('aria-label','Acessos rápidos do aluno');
  const quick=[
   ['Montar treino','Prescrição','Todos','Treino'],
   ['Montar dieta','Nutrição','diet:planner','Nutrição'],
   ['Anamnese e relatório','Anamnese','Todos','Anamnese'],
   ['Avaliação física e fotos','Avaliação','Todos','Avaliação'],
   ['Acompanhamento semanal','Acompanhamento','Todos','Evolução'],
   ['Enviar feedback ou mensagem','Feedbacks','Todos','Feedbacks']
  ];
  function action(parent,[label,target,filter,short],primary=false){
   const b=btn(parent,'',()=>filter&&filter!=='Todos'?show(target,filter,id):show(target,'Todos',id));
   b.className=primary?'gc1417-action':'gc1417-secondary-action';b.setAttribute('aria-label',label);
   const copy=el('span',null,b);copy.className='gc1417-action-label';el('strong',short||label,copy);
   if(primary&&short!==label)el('small',label=== 'Anamnese e relatório'?'Relatório':label==='Avaliação física e fotos'?'Medidas e fotos':label==='Acompanhamento semanal'?'Evolução semanal':label==='Enviar feedback ou mensagem'?'Mensagem':label,copy);
   const arrow=el('span','›',b);arrow.className='gc1417-arrow';arrow.setAttribute('aria-hidden','true');
   return b;
  }
  quick.forEach((item,i)=>{const b=action(actions,item,true);if(i<2)b.classList.add('gc1417-action-main')});

  const group=(parent,title,items)=>{const block=el('article',null,parent);el('h3',title,block);const grid=el('div',null,block);grid.className='gc1417-actions';items.forEach(item=>action(grid,item,true));return block};
  const currentTraining=el('div',null,panes.training);currentTraining.className='gc188-profile-training';
  renderCurrentWorkout(currentTraining,{el,btn,sel,plans,athlete:id,today,catalog:ex,coach:true,hasVideo,showVideo,onStart:(p,d)=>perf(id,p,d,people.find(x=>x.id===id)?.modality==='consultoria'?'consultoria':'personal',undefined,true)});
  if(!plan)btn(currentTraining,'Montar treino',()=>show('Prescrição','Todos',id));
  const trainingTools=detail(panes.training,'Outras opções de treino');
  group(trainingTools,'Prescrição e histórico',[quick[0],['Remontagem de treino','Prescrição','Remontagem'],['Histórico de cargas','Histórico'],['Periodização','Periodização']]);
  if(p.modality)btn(trainingTools,p.modality==='personal'?'Registrar atendimento presencial':'Acompanhamento de consultoria',()=>show(p.modality==='personal'?'Performance':'Consultoria','Todos',id));
  group(panes.anam,'Anamnese e relatório',[quick[2]]);group(panes.evolution,'Avaliação e evolução',[quick[3],quick[4],['Análise de evolução','Inteligência']]);group(panes.feedback,'Acompanhamento e comunicação',[quick[4],quick[5]]);group(panes.nutrition,'Nutrição',[quick[1],['Plano alimentar e anamnese','Nutrição']]);group(panes.plan,'Plano e mensalidades',[['Mensalidades','Financeiro']]);
  const more=el('details',null,panes.summary);more.className='gc1417-fold';el('summary','Mais opções',more);
  const secondary=el('div',null,more);secondary.className='gc1417-secondary';
  for(const item of [
   ['Histórico de cargas','Histórico'],['Periodização','Periodização'],['Plano alimentar e anamnese','Nutrição'],['Análise de evolução','Inteligência'],['Mensalidades','Financeiro']
  ])action(secondary,item);

  const frequency=el('details',null,panes.summary);frequency.className='gc1417-fold';const freqTitle=el('summary','Frequência semanal',frequency);
  const freqStatus=el('p','Consultando frequência…',frequency);freqStatus.setAttribute('role','status');
  const challenge=el('details',null,more);challenge.className='gc1417-challenge';el('summary','Participação no desafio',challenge);
  const access=el('p','Verificando participação…',challenge);access.setAttribute('role','status');

  const monday=new Date();monday.setHours(0,0,0,0);monday.setDate(monday.getDate()-(monday.getDay()+6)%7);
  const end=new Date(monday);end.setDate(end.getDate()+7);
  // Load independent sections in parallel; navigation remains usable immediately.
  await Promise.all([
   (async()=>{try{const sessions=await run(db.from('gr6_sessions').select('performed_at').eq('athlete',id).gte('performed_at',monday.toISOString()).lt('performed_at',end.toISOString()));if(!section.isConnected)return;
    const days=new Set(sessions.map(r=>localDay(new Date(r.performed_at))));freqTitle.textContent='Frequência semanal · '+days.size+'/7 dias';attendanceValue.textContent=days.size+' de 7 dias';freqStatus.remove();
    const week=el('div',null,frequency);week.className='gc10-week gc1417-week';
    for(let i=0;i<7;i++){const d=new Date(monday);d.setDate(d.getDate()+i);const cell=el('div',null,week);el('small',['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i],cell);const mark=el('span',days.has(localDay(d))?'✓':'–',cell);mark.className=days.has(localDay(d))?'gc10-week-done':'gc10-week-empty';mark.setAttribute('aria-label',d.toLocaleDateString('pt-BR')+(days.has(localDay(d))?' treino registrado':' sem registro'))}
   }catch(e){if(section.isConnected){freqStatus.textContent='Não foi possível consultar a frequência.';attendanceValue.textContent='Indisponível';}}})(),
   (async()=>{try{const member=await run(db.from('gc_challenge_members').select('active').eq('athlete',id).maybeSingle());if(!section.isConnected)return;let active=member?.active===true;
    const change=btn(challenge,'',async()=>{const next=!active;if(!confirm(next?'Liberar participação no desafio para este aluno?':'Desativar a participação? O histórico será preservado.'))return;await run(db.rpc('gc_set_challenge',{p_athlete:id,p_active:next}));active=next;render()});
    function render(){access.textContent=active?'Participação ativa':'Não participa do desafio';change.textContent=active?'Desativar desafio':'Liberar desafio'}render();
    el('small','A conta Gym Club e os treinos permanecem ativos independentemente do desafio.',challenge);
   }catch(e){if(section.isConnected)access.textContent='Não foi possível verificar a participação.'}})()
  ]);
 }
 async function alerts(parent,sessions){
  const panel=el('section',null,parent);panel.className='gc10-alerts';el('h2','Notificações inteligentes',panel);
  if(coach){
   const stats=coachStats(people,plans,sessions);const rules=[['Sem treino ativo','Sem treino',stats.filter(x=>!x.active.length)],['Sem frequência em 7 dias','Sem frequência',stats.filter(x=>x.active.length&&!x.ss.length)],['Ficha vence em até 7 dias','Vencimento',stats.filter(x=>x.expiring)]];
   for(const [label,filter,rows] of rules){const b=btn(panel,label+' · '+rows.length,()=>show('Alunos',filter));b.className='gc10-alert-button'}
  }else{
   const today=new Date(),plan=findPlan(user.id,today);
   if(plan)btn(panel,'Treino de hoje · '+plannedWorkout(plan,today),()=>perf(user.id,plan,plannedWorkout(plan,today)));
   const limit=new Date(today);limit.setDate(limit.getDate()+7);
   for(const p of plans.filter(x=>x.athlete===user.id&&x.ends>=localDay(today)&&x.ends<=localDay(limit)))el('p','Ficha vence em '+new Date(p.ends+'T12:00').toLocaleDateString('pt-BR'),panel);
   const {renderReminders,dayLocal}=await import('./nexus-upgrades-v140.js?v=14000');const {todayPlans}=await import('./nutrition-ui-v15.js?v=2500');if(!panel.isConnected)return;renderReminders(panel,{db,run,el,btn,user,show,todayPlans,workoutDue:!!plan&&!sessions.some(r=>r.athlete===user.id&&Number.isFinite(Date.parse(r.performed_at))&&dayLocal(new Date(r.performed_at))===dayLocal())});const reviews=await run(db.from('gc_followup').select('created_at').eq('athlete',user.id).eq('kind','review').gte('created_at',new Date(Date.now()-7*86400000).toISOString()).limit(1));
   if(reviews.length)btn(panel,'Orientação recente do treinador',()=>show('Performance'));
  }
  el('small','Alertas internos atualizados ao abrir a Central.',panel);

 }
 return {student,appointments,alerts,getFavorites};
}
