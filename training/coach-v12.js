import {paymentSummary,chargeMessage,financeCSV,downloadText,billingAlerts} from './roadmap-v24.js?v=2400';
/* V12 coach-only finance and operational reminders. */
const day=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const money=v=>(v/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export async function financePage({db,run,el,btn,sel,field,sec,user,coach,people,selected=null}){
 if(!coach)throw Error('Acesso exclusivo do treinador.');
 const root=sec('Financeiro');el('small','Controle de mensalidades e cobranças manuais. Receba pelo banco que já utiliza; conciliação automática e Pix bancário ainda não conectados.',root);
 const month=field(root,'Competência','month',day(new Date()).slice(0,7)),summary=el('div',null,root),list=el('div',null,root);
 const person=sel(root,'Filtrar aluno',[['','Todos'],...people.map(p=>[p.id,p.name])]);if(selected&&people.some(p=>p.id===selected))person.value=selected;const form=el('details',null,root);el('summary','+ Registrar mensalidade',form);
 const athlete=sel(form,'Aluno',[['','Selecione'],...people.map(p=>[p.id,p.name])]),kind=sel(form,'Modalidade',[['personal','Personal'],['consultoria','Consultoria']]),amount=field(form,'Valor (R$)','number',''),due=field(form,'Vencimento','date',day(new Date()));if(person.value)athlete.value=person.value;amount.min='.01';amount.step='.01';
 const note=field(form,'Descrição','text','Mensalidade');
 let version=0,busy=false;const names=new Map(people.map(p=>[p.id,p.name]));
 async function load(){const token=++version;if(!/^\d{4}-\d{2}$/.test(month.value))return;
 const start=month.value+'-01',d=new Date(start+'T12:00:00Z');d.setUTCMonth(d.getUTCMonth()+1);
 let q=db.from('gc_finance_v12').select('*').eq('coach_id',user.id).gte('due_on',start).lt('due_on',d.toISOString().slice(0,10));if(person.value)q=q.eq('athlete',person.value);const rows=await run(q.order('due_on'));
 if(token!==version||!root.isConnected)return;summary.replaceChildren();list.replaceChildren();const sums=paymentSummary(rows);summary.className='gc24-finance-grid';for(const [title,value] of [['Previsto',sums.expected],['Recebido',sums.received],['A vencer',sums.upcoming],['Atrasado',sums.overdue]]){const c=el('article',null,summary);el('small',title,c);el('h3',money(value),c)}btn(list,'Exportar extrato CSV',()=>downloadText(financeCSV(rows,names),'gym-club-financeiro-'+month.value+'.csv'));el('small','A vencer + atrasado = pendente. Exportação contém dados financeiros: mantenha privada.',list);
 for(const r of rows){const c=el('article',null,list);el('h3',names.get(r.athlete)||'Aluno',c);el('p',r.description+' · '+money(r.amount_cents)+' · '+r.due_on,c);el('small',r.state==='paid'?'Pago':r.state==='cancelled'?'Cancelado':r.due_on<day(new Date())?'Em atraso':'Pendente',c);
 if(r.state==='pending'){btn(c,'Preparar lembrete',()=>{const d=el('dialog',null,document.body);el('h3','Lembrete manual',d);const msg=el('textarea',null,d);msg.value=chargeMessage(r,names.get(r.athlete));msg.readOnly=true;btn(d,'Copiar mensagem',async()=>{await navigator.clipboard.writeText(msg.value);el('p','Copiado. Envie pelo canal habitual.',d)});btn(d,'Fechar',()=>d.close());d.addEventListener('close',()=>d.remove(),{once:true});d.showModal()});btn(c,'Marcar recebido',async()=>{if(!confirm('Confirma que conferiu o recebimento na conta bancária?'))return;await run(db.from('gc_finance_v12').update({state:'paid',paid_at:new Date().toISOString()}).eq('id',r.id).eq('coach_id',user.id).eq('state','pending').select('id').single());await load()});btn(c,'Cancelar lançamento',async()=>{if(!confirm('Cancelar este lançamento?'))return;await run(db.from('gc_finance_v12').update({state:'cancelled'}).eq('id',r.id).eq('coach_id',user.id).eq('state','pending').select('id').single());await load()})}}
 }
 btn(form,'Salvar mensalidade',async()=>{if(busy)return;const cents=Math.round(+amount.value*100);if(!names.has(athlete.value)||!Number.isSafeInteger(cents)||cents<1||cents>100000000||!due.value||!note.value.trim())throw Error('Confira os dados.');busy=true;try{await run(db.from('gc_finance_v12').insert({coach_id:user.id,athlete:athlete.value,modality:kind.value,amount_cents:cents,due_on:due.value,description:note.value.trim()}));month.value=due.value.slice(0,7);amount.value='';await load()}finally{busy=false}});
 person.onchange=()=>{athlete.value=person.value;load().catch(e=>alert(e.message))};month.onchange=()=>load().catch(e=>alert(e.message));try{await load()}catch{el('p','Financeiro indisponível: a migração V12 precisa ser aplicada e validada.',list)}
}
export async function coachReminders({db,run,el,btn,sec,plans,people,user,show}){
 const root=sec('Prioridades de atendimento');const now=new Date(),today=day(now),end=day(new Date(+now+7*86400000));const names=new Map(people.map(p=>[p.id,p.name]));
 const add=(title,detail,target,id)=>{const a=el('article',null,root);el('strong',title,a);el('p',detail,a);btn(a,'Abrir',()=>show(target,'Todos',id))};
 for(const p of plans.filter(p=>p.ends>=today&&p.ends<=end))add('Ficha próxima do vencimento',(names.get(p.athlete)||'Aluno')+' · '+p.ends,'Prescrição',p.athlete);
 const [checks,billing]=await Promise.allSettled([run(db.from('gc_cycle_checkins').select('athlete,kind,period_end,submitted_at,reviewed_at').lte('period_end',today).gte('period_end',day(new Date(+now-35*86400000))).limit(500)),run(db.from('gc_finance_v12').select('athlete,due_on,amount_cents,state').eq('coach_id',user.id).eq('state','pending').lte('due_on',end).order('due_on').limit(200))]);if(!root.isConnected)return;
 if(checks.status==='fulfilled')for(const c of checks.value.filter(c=>!c.reviewed_at).slice(0,50))add(c.submitted_at?'Check-in para revisar':'Check-in pendente',(names.get(c.athlete)||'Aluno')+' · '+c.period_end,'Acompanhamento',c.athlete);else el('small','Não foi possível consultar check-ins.',root);

 if(billing.status==='fulfilled')for(const r of billingAlerts(billing.value,today).slice(0,50))add(r.late?'Mensalidade atrasada':'Mensalidade próxima do vencimento',(names.get(r.athlete)||'Aluno')+' · '+r.due_on+' · '+money(r.amount_cents),'Financeiro',r.athlete);else el('small','Não foi possível consultar mensalidades.',root);
 if(root.children.length===1)el('p','Nenhuma prioridade encontrada nos filtros atuais.',root);
 el('small','Alertas calculados ao abrir a tela; não são notificações externas agendadas.',root);
}
