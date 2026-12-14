const label=k=>k==='weekly'?'Semanal':'Mensal';
const date=d=>String(d||'').slice(0,10).split('-').reverse().join('/');
const format=r=>label(r.kind)+' · '+date(r.period_start)+' a '+date(r.period_end);
const state=r=>r.reviewed_at?'Revisado':r.submitted_at?'Para revisar':'Pendente';
const fields=[
 ['planned','Em quantos dias você planejou treinar?'],['done','Em quantos dias você realmente treinou?'],['sleep','Como foi seu sono? (0 = muito ruim, 10 = muito bom)'],['energy','Como esteve sua disposição? (0 a 10)'],['recovery','Como foi sua recuperação entre os treinos? (0 a 10)'],['pain','Sentiu dor ou incômodo fora do normal?'],['pain_detail','Onde sentiu dor e em que momento?'],['difficulty','O que dificultou seus treinos neste período?'],['goal','O que você quer melhorar no próximo período?'],['strength','Percebeu melhora nas cargas, repetições ou resistência?'],['routine','Como foi sua rotina de alimentação, hidratação e descanso?'],['feedback','O que você gostaria que seu treinador ajustasse?'],['weight','Peso atual, se souber (kg)'],['waist','Medida da cintura, se souber (cm)']
];
export async function cyclePage({db,run,el,btn,sel,field,sec,main,user,coach,people,selected=null}){
 const s=sec('Acompanhamento inteligente');el('p','Um resumo do seu progresso, sem depender da divisão de treino. Check-in semanal: domingo às 21h. Check-in mensal: último dia do mês às 21h (horário de Brasília).',s);
 const rows=await run(db.from('gc_cycle_checkins').select('*').order('period_end',{ascending:false}));
 if(!s.isConnected)return;
 const contacts=await run(db.from('gc_cycle_contact').select('athlete,phone,whatsapp_opt_in'));
 if(!s.isConnected)return;
 const link=location.origin+'/?acompanhamento=1';
 const area=el('div',null,s);
 const stats=el('div',null,s);stats.className='gc-cycle-stats';
 const detail=el('div',null,s);
 function statusRow(p,txt){let n=el('p',txt,p);n.setAttribute('role','status');return n}
 const name=id=>people.find(p=>p.id===id)?.name||'Aluno';
 if(!coach){
  const settings=el('details',null,area);el('summary','Receber lembretes pelo WhatsApp',settings);
  el('p','Opcional. Autorize receber apenas lembretes de acompanhamento. O formulário e suas respostas ficam dentro do Gym Club. O envio automático pelo WhatsApp ainda depende da conexão comercial.',settings);
  const c=contacts.find(x=>x.athlete===user.id),phone=field(settings,'Seu WhatsApp com DDD','tel',c?.phone||'');
  const l=el('label',null,settings),check=el('input',null,l);check.type='checkbox';check.style.width='auto';check.checked=!!c?.whatsapp_opt_in;l.append(' Aceito receber lembretes de acompanhamento pelo WhatsApp. Posso desativar quando quiser.');
  btn(settings,'Salvar preferência',async()=>{let n=phone.value.replace(/\D/g,'');if(n.length===10||n.length===11)n='55'+n;if(n&&!/^55\d{10,11}$/.test(n))throw Error('Informe o número com DDD');if(check.checked&&!n)throw Error('Informe seu WhatsApp');await run(db.from('gc_cycle_contact').upsert({athlete:user.id,phone:n,whatsapp_opt_in:check.checked,updated_at:new Date().toISOString()}));statusRow(settings,'Preferência salva.')});
 }
 let subset=coach&&selected?rows.filter(r=>r.athlete===selected):rows;
 if(coach){const pick=sel(area,'Aluno',[['','Todos'],...people.map(p=>[p.id,p.name])]);if(selected&&people.some(p=>p.id===selected))pick.value=selected;const kind=sel(area,'Período',[['','Todos'],['weekly','Semanal'],['monthly','Mensal']]);const filter=sel(area,'Situação',[['','Todas'],['Pendente','Pendentes'],['Para revisar','Para revisar'],['Revisado','Revisados']]);function change(){subset=rows.filter(r=>(!pick.value||r.athlete===pick.value)&&(!kind.value||r.kind===kind.value)&&(!filter.value||state(r)===filter.value));draw()};pick.onchange=kind.onchange=filter.onchange=change;el('small','Envio automático por WhatsApp: não conectado. O botão de lembrete abre a conversa, sem enviar sozinho.',area)}
 function draw(){
  stats.replaceChildren();detail.replaceChildren();for(const [title,num] of [['Pendentes',subset.filter(r=>!r.submitted_at).length],['Para revisar',subset.filter(r=>r.submitted_at&&!r.reviewed_at).length],['Revisados',subset.filter(r=>r.reviewed_at).length]]){const x=el('div',null,stats);el('strong',String(num),x);el('small',title,x)}
  if(!subset.length){el('p','Nenhum acompanhamento neste filtro. Os formulários serão liberados automaticamente no fechamento do período.',detail);return}
  for(const r of subset){const card=el('article',null,detail);card.className='gc-cycle-card';el('h3',(coach?name(r.athlete)+' · ':'')+format(r),card);el('p',state(r),card);
   if(coach&&!r.submitted_at){const c=contacts.find(x=>x.athlete===r.athlete&&x.whatsapp_opt_in);if(c){const a=el('a','Abrir lembrete no WhatsApp',card);a.href='https://wa.me/'+c.phone+'?text='+encodeURIComponent('Olá! Seu acompanhamento '+label(r.kind).toLowerCase()+' do Gym Club está disponível. Acesse '+link+' e responda no aplicativo.');a.target='_blank';a.rel='noopener noreferrer'}else el('small','Sem autorização ou telefone confirmado para lembretes.',card)}
   if(!coach&&!r.submitted_at){btn(card,'Responder agora',()=>form(card,r));continue}
   if(!r.submitted_at)continue;
   const a=r.answers||{};const summary=el('div',null,card);summary.className='gc-cycle-stats';for(const [t,v] of [['Treinos (dias)',(a.done??'—')+' / '+(a.planned??'—')],['Sono',(a.sleep??'—')+'/10'],['Disposição',(a.energy??'—')+'/10'],['Recuperação',(a.recovery??'—')+'/10']]){const x=el('div',null,summary);el('strong',v,x);el('small',t,x)}
   if(a.pain==='Sim')el('p','Atenção: dor relatada. Converse com o aluno antes de ajustar o treino.',card);
   const old=rows.find(x=>x.athlete===r.athlete&&x.kind===r.kind&&x.period_end<r.period_end&&x.submitted_at);if(old){const comparison=el('div',null,card);el('h4','Comparação com o período anterior',comparison);for(const [key,t] of [['done','Dias treinados'],['sleep','Sono'],['energy','Disposição'],['recovery','Recuperação']]){let x=Number(a[key]),y=Number(old.answers?.[key]);if(a[key]!=null&&old.answers?.[key]!=null&&Number.isFinite(x)&&Number.isFinite(y))el('p',t+': '+y+' → '+x+' ('+(x-y>0?'+':'')+(x-y)+')',comparison)}}
   const d=el('details',null,card);el('summary','Ver todas as respostas',d);for(const [key,t] of fields){if(a[key]){el('strong',t,d);el('p',a[key],d)}}
   if(coach&&!r.reviewed_at)btn(card,'Marcar como revisado',async()=>{const out=await run(db.from('gc_cycle_checkins').update({reviewed_at:new Date().toISOString()}).eq('id',r.id).select().single());Object.assign(r,out);draw()});
  }
 }
 function form(card,r){
  card.replaceChildren();el('h3',format(r),card);el('p','Responda com sinceridade. Não existe resposta certa ou errada.',card);
  const inputs={},lim=r.kind==='weekly'?7:Number(r.period_end.slice(-2));
  for(const [key,t] of fields){
   if(r.kind==='weekly'&&['weight','waist','feedback'].includes(key))continue;
   if(['planned','done'].includes(key))inputs[key]=sel(card,t,[['','Selecione'],...Array.from({length:lim+1},(_,i)=>[String(i),String(i)])]);
   else if(['sleep','energy','recovery'].includes(key))inputs[key]=sel(card,t,[['','Selecione'],...Array.from({length:11},(_,i)=>[String(i),String(i)])]);
   else if(key==='pain')inputs[key]=sel(card,t,[['','Selecione'],['Não','Não'],['Sim','Sim']]);
   else {const wrap=el('div',null,card);el('label',t,wrap);const n=el('textarea',null,wrap);n.maxLength=1000;inputs[key]=n;if(key==='pain_detail'){wrap.hidden=true;inputs.pain.onchange=()=>{wrap.hidden=inputs.pain.value!=='Sim';if(wrap.hidden)n.value=''}}}
  }
  const l=el('label',null,card),check=el('input',null,l);check.type='checkbox';check.style.width='auto';l.append(' Autorizo meu treinador a consultar estas respostas para meu acompanhamento.');
  btn(card,'Enviar acompanhamento',async()=>{if(!check.checked)throw Error('Confirme a autorização');const a=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]));for(const k of ['planned','done','sleep','energy','recovery','pain','difficulty','goal'])if(!a[k])throw Error('Responda as perguntas principais');if(a.pain==='Sim'&&!a.pain_detail)throw Error('Descreva a dor');const out=await run(db.from('gc_cycle_checkins').update({answers:a,submitted_at:new Date().toISOString()}).eq('id',r.id).is('submitted_at',null).select().single());Object.assign(r,out);draw();statusRow(s,'Acompanhamento enviado ao treinador!')});btn(card,'Voltar',draw);
 }
 draw();
}
