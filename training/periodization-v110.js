import {prepareFeedback,renderMediaComposer,renderMediaMessage} from './gc-upgrades-v150.js?v=15000';
/* Gym Club Professional — calendar and local prescription drafts */
export const clubToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const statusOf=(p,t=clubToday())=>p.starts>t?'Programado':p.ends<t?'Encerrado':'Ativo';
export const overlaps=(a,b)=>a.starts<=b.ends&&a.ends>=b.starts;
export const categories=['Geral','Hipertrofia feminina','Hipertrofia masculina','Slim Pro Max','Glúteos','Quadríceps','Emagrecimento','Iniciantes','Avançados','Deload'];
export function calendarPage({el,btn,sel,sec,people,plans,show,selected}){
 const root=sec('Central de periodização');el('p','Planeje os ciclos do aluno, acompanhe vencimentos e organize a liberação das fichas por data.',root);
 const pick=sel(root,'Aluno',[['','Todos'],...people.map(p=>[p.id,p.name])]);if(people.some(p=>p.id===selected))pick.value=selected;
 const now=clubToday(),year=+now.slice(0,4),yearPick=sel(root,'Ano',Array.from({length:7},(_,i)=>[String(year+i-2),String(year+i-2)]));yearPick.value=String(year);
 const months=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
 const monthPick=sel(root,'Visualização',[['all','Ano completo'],...months.map((n,i)=>[String(i+1),n])]);const area=el('div',null,root);
 const name=id=>people.find(p=>p.id===id)?.name||'Aluno';
 function draw(){
  area.replaceChildren();const mine=plans.filter(p=>!pick.value||p.athlete===pick.value),soon=new Date(now+'T12:00:00Z');soon.setUTCDate(soon.getUTCDate()+14);const limit=soon.toISOString().slice(0,10);
  const expiring=mine.filter(p=>p.starts<=now&&p.ends>=now&&p.ends<=limit);const grid=el('div',null,area);grid.className='gc-cycle-stats';
  for(const [label,n] of [['Ativas',mine.filter(p=>statusOf(p,now)==='Ativo').length],['Programadas',mine.filter(p=>statusOf(p,now)==='Programado').length],['Vencem em 14 dias',expiring.length]]){let c=el('div',null,grid);el('strong',String(n),c);el('small',label,c)}
  if(expiring.length){const alert=el('article',null,area);el('h3','Fichas próximas do vencimento',alert);for(const p of expiring.sort((a,b)=>a.ends.localeCompare(b.ends))){el('p',name(p.athlete)+' · '+p.title+' · '+p.ends.split('-').reverse().join('/'),alert);btn(alert,'Preparar próxima ficha',()=>show('Prescrição','Todos',p.athlete))}}
  const cal=el('div',null,area);cal.className='gc-period-grid';const y=+yearPick.value;const list=monthPick.value==='all'?months.map((_,i)=>i):[+monthPick.value-1];
  for(const i of list){const start=y+'-'+String(i+1).padStart(2,'0')+'-01',end=new Date(Date.UTC(y,i+1,0)).toISOString().slice(0,10);const rows=mine.filter(p=>overlaps(p,{starts:start,ends:end}));const c=el('article',null,cal);el('h3',months[i],c);if(!rows.length)el('small','Sem ficha programada',c);for(const p of rows){const st=statusOf(p,now),box=el('div',null,c);box.className='gc-period-item '+(st==='Ativo'?'gc-period-active':st==='Programado'?'gc-period-future':'gc-period-ended');el('strong',p.title,box);el('small',name(p.athlete)+' · '+st,box);el('small',p.starts.split('-').reverse().join('/')+' a '+p.ends.split('-').reverse().join('/'),box);const phases=[...new Set((p.days||[]).filter(x=>x.phase&&(!x.phaseStart||overlaps({starts:x.phaseStart,ends:x.phaseEnd},{starts:start,ends:end}))).map(x=>x.phase))];if(phases.length)el('small',phases.join(' · '),box)}
  if(monthPick.value!=='all'){const days=el('div',null,c);days.className='gc-period-days';for(let d=1;d<=+end.slice(-2);d++){const v=start.slice(0,8)+String(d).padStart(2,'0'),active=rows.filter(p=>p.starts<=v&&p.ends>=v);const cell=el('div',String(d),days);if(active.length){cell.className='gc-period-day-active';cell.title=active.map(p=>p.title).join(', ');el('small',String(active.length),cell)}if(v===now)cell.setAttribute('aria-current','date')}}}
  btn(area,'Nova prescrição',()=>show('Prescrição','Todos',pick.value||null));
 }
 pick.onchange=yearPick.onchange=monthPick.onchange=draw;draw();
}
export function draftStore(id,athlete=null){const legacy='gymclub-prescription-v110:'+id,key=athlete?legacy+':'+athlete:legacy;return {load(){try{const own=JSON.parse(localStorage.getItem(key)||'null');if(own)return own;if(athlete){const old=JSON.parse(localStorage.getItem(legacy)||'null');if(old?.athlete===athlete)return old}return null}catch{return null}},save(value){try{if(athlete&&value.athlete!==athlete)return false;localStorage.setItem(key,JSON.stringify({...value,updatedAt:Date.now()}));if(athlete){const old=JSON.parse(localStorage.getItem(legacy)||'null');if(old?.athlete===athlete)localStorage.removeItem(legacy)}return true}catch{return false}},clear(){try{localStorage.removeItem(key);if(athlete){const old=JSON.parse(localStorage.getItem(legacy)||'null');if(old?.athlete===athlete)localStorage.removeItem(legacy)}}catch{}}}}

export async function messagesPage({db,run,el,btn,sel,sec,user,coach,people,selected,show,initialFeedback=null}){
 const {renderBroadcast,noticeKinds}=await import('./nexus-upgrades-v140.js?v=14000');const root=sec(coach?'Feedbacks e mensagens':'Mensagens');el('small','Conversa privada. Não é canal de urgência.',root);
 const pick=coach?sel(root,'Aluno',[['','Selecione'],...people.map(p=>[p.id,p.name])]):null;if(pick&&people.some(p=>p.id===selected))pick.value=selected;
 if(coach&&show){const followup=el('div',null,root);followup.className='gc-feedback-links';btn(followup,'Central de acompanhamento',()=>show('Prioridades'));btn(followup,'Consultar check-ins',()=>show('Acompanhamento','Todos',pick.value||null));btn(followup,'Consultar evolução',()=>show('Inteligência','Todos',pick.value||null))}
 if(coach&&!selected)renderBroadcast(root,{db,run,el,btn,sel,people});const area=el('div',null,root);let generation=0,channel=null,poll=null,observer=null;
 function detach(){if(channel){db.removeChannel(channel);channel=null}clearInterval(poll);}
 observer=new MutationObserver(()=>{if(!root.isConnected){detach();observer.disconnect()}});observer.observe(document.body,{childList:true,subtree:true});
 async function open(){
  detach();const token=++generation,id=coach?pick.value:user.id;area.replaceChildren();if(!id){if(coach)el('p','Selecione o aluno para escrever um feedback ou consultar a conversa.',area);return;}
  const status=el('small','Carregando conversa…',area),list=el('div',null,area);list.className='gc-msg-list';
  const kinds={...noticeKinds,'weekly':['Feedback semanal','Evolução da semana, frequência, pontos positivos e próximos passos.'],'fortnightly':['Feedback quinzenal','Evolução nos últimos 15 dias, dificuldades, ajustes e metas para a próxima quinzena.'],'training':['Feedback de troca de treino','Explique a mudança de ficha, objetivo do novo bloco e orientações para execução.']};
 const compose=el('div',null,area);compose.className='gc-feedback-compose';const type=coach?sel(compose,'Tipo de feedback',[['','Mensagem livre'],...Object.entries(kinds).map(([k,v])=>[k,v[0]])]):null;
 const input=el('textarea',null,compose);input.maxLength=2000;input.placeholder='Escreva sua mensagem';input.setAttribute('aria-label','Mensagem');let busy=false,again=false,last='';
  const active=()=>token===generation&&root.isConnected;
  async function refresh(){if(!active())return;if(busy){again=true;return}busy=true;try{
   const rows=await run(db.from('gc_messages').select('id,sender,body,created_at').eq('athlete',id).order('created_at',{ascending:false}).limit(100));if(!active())return;
   const signature=JSON.stringify(rows);if(signature!==last){last=signature;list.replaceChildren();if(!rows.length)el('p','Nenhuma mensagem ainda.',list);for(const r of rows.slice().reverse()){const bubble=el('div',null,list);bubble.className='gc-msg-bubble'+(r.sender===user.id?' gc-msg-mine':'');el('small',(r.sender===user.id?'Você':r.sender===id?'Aluno':'Treinador')+' · '+new Date(r.created_at).toLocaleString('pt-BR'),bubble);renderMediaMessage(bubble,{db,run,el,btn,body:r.body,athlete:id})}list.scrollTop=list.scrollHeight}
   status.textContent='Conversa atualizada';
  }catch{if(active())status.textContent='Conexão indisponível. Tentaremos atualizar novamente.'}finally{busy=false;if(again&&active()){again=false;refresh()}}}
  let generated=false;if(coach)btn(compose,'Preparar feedback com meus registros',async()=>{if(input.value.trim()&&!confirm('Substituir o texto atual pelo rascunho dos registros?'))return;const period=type.value==='fortnightly'?15:7;if(!type.value)type.value='weekly';const draft=await prepareFeedback({db,run,id,name:people.find(x=>x.id===id)?.name||'',period});if(!active())return;input.value=draft;generated=true;status.textContent='Rascunho preparado. Revise e complete os campos antes de enviar.'});let sending=false;const send=btn(compose,'Enviar',async()=>{if(sending||!active())return;const message=input.value.trim();if(!message)throw Error('Escreva uma mensagem.');if(generated&&/\[(?:revisar|conversar com o aluno|definir após revisão)\]/.test(message))throw Error('Complete os campos do rascunho antes de enviar.');const kind=type?kinds[type.value]:null;const body=kind?kind[0]+'\n\n'+message:message;if(body.length>2000)throw Error('O texto completo deve ter até 2.000 caracteres.');sending=true;try{await run(db.from('gc_messages').insert({athlete:id,body}));if(active()&&input.value.trim()===message){input.value='';generated=false}await refresh()}finally{sending=false}});
 if(type){type.onchange=()=>{const kind=kinds[type.value];input.placeholder=kind?kind[1]:'Escreva sua mensagem';input.maxLength=kind?2000-kind[0].length-2:2000;send.textContent=noticeKinds[type.value]?'Enviar aviso':kind?'Enviar feedback':'Enviar';};if(id===selected&&['weekly','fortnightly'].includes(initialFeedback)){type.value=initialFeedback;type.onchange();initialFeedback=null;}}
  renderMediaComposer(compose,{db,run,el,btn,athlete:id,active,refresh});btn(area,'Atualizar mensagens',refresh);
  channel=db.channel('gc-msg-'+crypto.randomUUID()).on('postgres_changes',{event:'INSERT',schema:'public',table:'gc_messages',filter:'athlete=eq.'+id},refresh).subscribe();
  poll=setInterval(refresh,12000);await refresh();
 }
 if(pick)pick.onchange=()=>open().catch(e=>alert(e.message));await open();
}
