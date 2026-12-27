/* Gym Club V156 — operational follow-up, no external notifications or new records. */
const dayFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'});
export const clubDay=(date=new Date())=>dayFmt.format(date);
export const addDay=(day,n)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const dateStart=day=>day+'T00:00:00-03:00';
const stamp=v=>typeof v==='string'?Date.parse(v):NaN;
const timestampDay=v=>Number.isFinite(stamp(v))?clubDay(new Date(v)):null;
const brDay=v=>v?v.split('-').reverse().join('/'):'—';
const textNorm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
export const followupFlags={
 review:{label:'Check-in para revisar',weight:50,source:'checks'},
 late:{label:'Check-in aberto há 48h',weight:40,source:'checks'},
 frequency:{label:'Sem treino registrado em 7 dias',weight:30,source:'frequency'},
 feedback:{label:'Feedback a preparar',weight:25,source:'feedback'},
 expiring:{label:'Ficha vence em até 7 dias',weight:20,source:'plans'},
 noPlan:{label:'Sem ficha ativa',weight:10,source:'plans'}
};
const mapRows=(rows)=>{if(rows===null||!Array.isArray(rows))return null;const out=new Map();for(const r of rows){if(!out.has(r.athlete))out.set(r.athlete,[]);out.get(r.athlete).push(r)}return out};
const forId=(map,id)=>map===null?null:map.get(id)||[];
const periodDays=(rows,from,to,now)=>{if(rows===null)return null;const valid=rows.filter(r=>{const d=timestampDay(r.performed_at);return d&&d>=from&&d<=to&&stamp(r.performed_at)<=now});return {sessions:valid.length,days:new Set(valid.map(r=>timestampDay(r.performed_at))).size}};
export function buildFollowup(people,{plans=null,sessions=null,checks=null,feedback=null}={},now=new Date(),cadence=7){
 cadence=cadence===15?15:7;
 const ms=+now,today=clubDay(now),recentStart=addDay(today,-6),previousStart=addDay(today,-13),previousEnd=addDay(today,-7),due=addDay(today,7),feedbackSince=addDay(today,1-cadence);
 const byPlan=mapRows(plans),bySession=mapRows(sessions),byCheck=mapRows(checks),byFeedback=mapRows(feedback);
 return people.map(person=>{
  const p=forId(byPlan,person.id),s=forId(bySession,person.id),c=forId(byCheck,person.id),f=forId(byFeedback,person.id);
  const active=p===null?null:p.filter(r=>r.starts<=today&&r.ends>=today);
  const oldest=active?.map(r=>r.starts).sort()[0]??null;
  const ending=active?.filter(r=>r.ends<=due&&!p.some(next=>next.id!==r.id&&next.starts>r.starts&&next.starts<=addDay(r.ends,1)&&next.ends>r.ends)).sort((a,b)=>a.ends.localeCompare(b.ends))[0]?.ends??null;
  const recent=periodDays(s,recentStart,today,ms),previous=periodDays(s,previousStart,previousEnd,ms);
  const opened=c===null?null:c.filter(r=>Number.isFinite(stamp(r.opens_at))&&stamp(r.opens_at)<=ms&&r.period_end<=today);
  const reviews=opened===null?null:opened.filter(r=>Number.isFinite(stamp(r.submitted_at))&&stamp(r.submitted_at)<=ms&&!r.reviewed_at);
  const pending=opened===null?null:opened.filter(r=>!r.submitted_at&&!r.reviewed_at);
  const overdue=pending===null?null:pending.filter(r=>ms-stamp(r.opens_at)>=48*3600000);
  const lastFeedback=f===null?null:f.filter(r=>['weekly','fortnightly'].includes(r.kind)&&Number.isFinite(stamp(r.created_at))&&stamp(r.created_at)<=ms).sort((a,b)=>stamp(b.created_at)-stamp(a.created_at))[0]??null;
  const flags=[];
  if(reviews?.length)flags.push('review');
  if(overdue?.length)flags.push('late');
  if(oldest&&oldest<=recentStart&&recent!==null&&recent.days===0)flags.push('frequency');
  if(oldest&&oldest<=feedbackSince&&f!==null&&(!lastFeedback||timestampDay(lastFeedback.created_at)<feedbackSince))flags.push('feedback');
  if(ending)flags.push('expiring');
  if(active!==null&&!active.length)flags.push('noPlan');
  const partial=[p,s,c,f].some(x=>x===null);
  return {id:person.id,name:person.name,flags,partial,active:active?.length??null,ending,recent,previous,
   review:reviews?.length??null,pending:pending?.length??null,overdue:overdue?.length??null,
   oldestReview:reviews?.map(r=>r.submitted_at).sort()[0]??null,feedbackKnown:f!==null,lastFeedback:timestampDay(lastFeedback?.created_at),
   priority:flags.reduce((n,k)=>Math.max(n,followupFlags[k].weight),0)};
 }).sort((a,b)=>b.priority-a.priority||b.flags.length-a.flags.length||(a.oldestReview||'9999').localeCompare(b.oldestReview||'9999')||String(a.name).localeCompare(String(b.name),'pt-BR'));
}
// Page requests are ordered by unique ID and checked against the exact total.
// If a query errors, changes mid-pagination, or exceeds the bound, it is unknown.
export async function readPages(build,{pageSize=200,max=10000}={}){
 const out=[],ids=new Set();let expected=null;
 for(let start=0;start<=max;start+=pageSize){
  const {data,error,count}=await build().order('id',{ascending:true}).range(start,start+pageSize-1);
  if(error)throw Error('Consulta indisponível');
  if(!Array.isArray(data)||!Number.isSafeInteger(count)||count<0||count>max||expected!==null&&expected!==count)throw Error('Consulta incompleta');
  expected=count;
  if(data.length!==Math.min(pageSize,Math.max(0,count-start)))throw Error('Página incompleta');
  for(const r of data){if(!r.id||ids.has(r.id))throw Error('Registros inconsistentes');ids.add(r.id);out.push(r)}
  if(out.length===expected)return out;
 }
 throw Error('Limite de consulta atingido');
}
async function scopedRows(ids,build){
 const rows=[];
 for(let i=0;i<ids.length;i+=50){
  rows.push(...await readPages(()=>build(ids.slice(i,i+50))));
  if(rows.length>10000)throw Error('Limite de consulta atingido');
 }
 return rows;
}
export async function fetchFollowup(db,people,coachId,now=new Date()){
 if(!coachId)throw Error('Acesso exclusivo da equipe profissional.');
 const ids=[...new Set(people.map(p=>p.id).filter(Boolean))],today=clubDay(now),iso=now.toISOString();
 const query=(table,columns,chunk)=>db.from(table).select(columns,{count:'exact'}).in('athlete',chunk);
 const feedback=(kind,prefix)=>scopedRows(ids,chunk=>query('gc_messages','id,athlete,created_at',chunk).eq('sender',coachId).like('body',prefix+'\n\n%').gte('created_at',dateStart(addDay(today,-29))).lte('created_at',iso)).then(rows=>rows.map(r=>({...r,kind})));
 const res=await Promise.allSettled([
  scopedRows(ids,chunk=>query('gr6_plans','id,athlete,starts,ends',chunk).gte('ends',today).lte('starts',addDay(today,8))),
  scopedRows(ids,chunk=>query('gr6_sessions','id,athlete,performed_at',chunk).gte('performed_at',dateStart(addDay(today,-13))).lte('performed_at',iso)),
  scopedRows(ids,chunk=>query('gc_cycle_checkins','id,athlete,period_end,opens_at,submitted_at,reviewed_at',chunk).gte('period_end',addDay(today,-35)).lte('opens_at',iso).lte('period_end',today)),
  Promise.all([feedback('weekly','Feedback semanal'),feedback('fortnightly','Feedback quinzenal')]).then(parts=>parts.flat())
 ]);
 return Object.fromEntries(['plans','sessions','checks','feedback'].map((k,i)=>[k,res[i].status==='fulfilled'?res[i].value:null]));
}
export function filterFollowup(rows,search,filter){
 const q=textNorm(search).trim();
 return rows.filter(r=>textNorm(r.name).includes(q)&&(filter==='all'||filter==='attention'&&r.flags.length>0||filter==='clear'&&!r.partial&&!r.flags.length||filter==='partial'&&r.partial||r.flags.includes(filter)));
}
export async function renderFollowup(root,{db,el,btn,sel,people,user,coach,show}){
 if(!coach||!user?.id)throw Error('Acesso exclusivo do treinador.');
 root.classList.add('gc156-followup');
 el('p','Organize as próximas ações com base nos registros do aluno.',root);
 const controls=el('div',null,root);controls.className='gc156-controls';
 const search=el('input',null,controls);search.type='search';search.placeholder='Buscar aluno';search.setAttribute('aria-label','Buscar aluno no acompanhamento');
 const cadenceBox=el('div',null,controls);const cadence=sel(cadenceBox,'Cadência de feedback',[['7','Semanal (7 dias)'],['15','Quinzenal (15 dias)']]);
 const filterBox=el('div',null,controls);const select=sel(filterBox,'Prioridade',[['attention','Com pendências'],['all','Todos'],...Object.entries(followupFlags).map(([k,v])=>[k,v.label]),['clear','Sem pendências identificadas'],['partial','Dados indisponíveis']]);
 cadence.setAttribute('aria-label','Cadência de feedback');select.setAttribute('aria-label','Prioridade de acompanhamento');
 const status=el('p','Carregando registros…',root);status.setAttribute('role','status');
 const metrics=el('div',null,root);metrics.className='gc156-metrics';
 const list=el('div',null,root);list.className='gc156-list';
 const more=btn(root,'Mostrar mais alunos',()=>{visible+=20;draw()});more.hidden=true;
 const info=el('details',null,root);el('summary','Como os indicadores são calculados',info);
 el('p','Frequência: dias com sessão registrada nos últimos 7 dias (inclui hoje), comparados aos 7 anteriores. Não é uma medida de presença real ou de cumprimento da ficha. O dia atual ainda pode ter novos registros.',info);
 el('p','Check-ins: formulários já liberados, com período encerrado nos últimos 35 dias; sinal de atraso após 48 horas. Feedback: busca mensagens periódicas enviadas por você nos últimos 30 dias, conforme a cadência escolhida. Não inclui conversas livres, WhatsApp ou feedback de troca de treino. Alertas de frequência e feedback exigem ficha ativa com início anterior ou igual ao início da janela. Nenhuma mensagem é enviada automaticamente.',info);
 let visible=20,rows=[],snapshot=null,asOf=null,loading=false;
 const filterTo=k=>{select.value=k;visible=20;draw()};
 function draw(){
  list.replaceChildren();metrics.replaceChildren();
  if(!snapshot){more.hidden=true;return}
  rows=buildFollowup(people,snapshot,asOf,Number(cadence.value));const incomplete=Object.values(snapshot).some(v=>v===null);
  const sourceOK=k=>k==='frequency'?snapshot.plans!==null&&snapshot.sessions!==null:k==='feedback'?snapshot.plans!==null&&snapshot.feedback!==null:snapshot[followupFlags[k].source]!==null;
  const tile=(label,value,key,subtitle)=>{const b=btn(metrics,'',()=>filterTo(key));b.className='gc156-metric';b.setAttribute('aria-pressed',String(select.value===key));el('small',label,b);el('strong',String(value),b);if(subtitle)el('small',subtitle,b)};
  tile('Alunos',rows.length,'all');tile('Com ação pendente',(incomplete?'≥ ':'')+rows.filter(r=>r.flags.length).length,'attention',incomplete?'Consulta parcial':'');
  for(const k of ['review','late','frequency','feedback','expiring','noPlan'])tile(followupFlags[k].label,sourceOK(k)?rows.filter(r=>r.flags.includes(k)).length:'—',k);
  const filtered=filterFollowup(rows,search.value,select.value);
  if(!filtered.length)el('p',incomplete?'Nenhum resultado com os dados disponíveis. Confira as fontes indisponíveis.':'Nenhum aluno neste filtro.',list);
  for(const r of filtered.slice(0,visible)){
   const card=el('article',null,list);card.className='gc156-card';
   const head=el('div',null,card);head.className='gc156-card-head';el('h3',r.name,head);
   const badge=el('span',r.flags.length?(r.priority>=40?'Atenção prioritária':'Acompanhar'):r.partial?'Dados parciais':'Sem pendência',head);badge.className='gc156-badge '+(r.flags.length?(r.priority>=40?'urgent':'watch'):r.partial?'partial':'clear');
   const tags=el('div',null,card);tags.className='gc156-tags';
   for(const k of r.flags){let label=followupFlags[k].label;if(k==='review')label+=' ('+r.review+')';if(k==='late')label+=' ('+r.overdue+')';if(k==='expiring')label+=' · '+brDay(r.ending);el('span',label,tags)}
   if(r.partial)el('small','Parte dos indicadores está indisponível',card);
   const details=el('div',null,card);details.className='gc156-records';
   const metric=(label,value)=>{const item=el('div',null,details);el('small',label,item);el('strong',value,item)};
   metric('Dias com treino · últimos 7',r.recent===null?'—':r.recent.days+' / 7');
   metric('7 dias anteriores',r.previous===null?'—':r.previous.days+' / 7');
   metric('Sessões registradas',r.recent===null?'—':String(r.recent.sessions));
   metric('Último feedback periódico',!r.feedbackKnown?'Indisponível':r.lastFeedback?brDay(r.lastFeedback):'Não localizado em 30 dias');
   if(r.pending!==null&&r.pending>0)el('small',r.pending+' check-in(s) aberto(s) · '+r.overdue+' há pelo menos 48h.',card);
   const actions=el('div',null,card);actions.className='gc156-actions';
   if(r.flags.includes('review')||r.flags.includes('late'))btn(actions,'Ver check-ins',()=>show('Acompanhamento','Todos',r.id));
   if(r.flags.includes('feedback')||r.flags.includes('frequency'))btn(actions,'Preparar feedback',()=>show('Feedbacks','Todos',r.id,null,false,{feedback:Number(cadence.value)===15?'fortnightly':'weekly'}));
   if(r.flags.includes('expiring')||r.flags.includes('noPlan'))btn(actions,'Abrir ficha',()=>show('Prescrição','Todos',r.id));
   btn(actions,'Abrir aluno',()=>show('Aluno','Todos',r.id));
   if(!r.flags.includes('feedback')&&!r.flags.includes('frequency'))btn(actions,'Feedback',()=>show('Feedbacks','Todos',r.id,null,false,{feedback:Number(cadence.value)===15?'fortnightly':'weekly'}));
  }
  more.hidden=filtered.length<=visible;
  if(filtered.length>visible)more.textContent='Mostrar mais · '+Math.min(visible,filtered.length)+' de '+filtered.length;
 }
 const sources={plans:'fichas',sessions:'treinos',checks:'check-ins',feedback:'feedbacks'};
 async function refresh(){
  if(loading)return;loading=true;status.textContent='Atualizando registros…';
  try{const now=new Date(),data=await fetchFollowup(db,people,user.id,now);if(!root.isConnected)return;snapshot=data;asOf=now;visible=20;draw();const unavailable=Object.keys(sources).filter(k=>data[k]===null).map(k=>sources[k]);status.textContent=(unavailable.length?'Consulta parcial · indisponível: '+unavailable.join(', '):'Dados atualizados')+' · '+now.toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'})+' (Brasília).';
  }finally{loading=false}
 }
 const refreshButton=btn(controls,'Atualizar',refresh);refreshButton.className='gc156-refresh';
 search.oninput=select.onchange=()=>{visible=20;draw()};cadence.onchange=()=>{visible=20;draw()};
 await refresh();
 return root;
}
