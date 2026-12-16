/* V140 · integrated additions, no additional navigation or automatic prescription. */
export const dayLocal=(d=new Date())=>d.toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'});
export function shiftDay(day,offset){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)}
const finite=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(+v);
const fmt=v=>Number(v).toLocaleString('pt-BR',{maximumFractionDigits:1});
const dateText=s=>s.split('-').reverse().join('/');
export function hydrationSeries(rows,days=7,today=dayLocal()){
 if(![7,14,30].includes(days))throw Error('Período inválido');
 const byDay=new Map(rows.map(r=>[r.day,r]));
 const data=Array.from({length:days},(_,i)=>{const day=shiftDay(today,i-days+1),r=byDay.get(day);return {day,ml:finite(r?.water_ml)&&+r.water_ml>=0?+r.water_ml:null,goal:finite(r?.water_goal_ml)&&+r.water_goal_ml>0?+r.water_goal_ml:null}});
 const recorded=data.filter(r=>r.ml!==null),withGoal=recorded.filter(r=>r.goal!==null),total=recorded.reduce((n,r)=>n+r.ml,0);
 return {data,recorded:recorded.length,total,average:recorded.length?total/recorded.length:null,withGoal:withGoal.length,met:withGoal.filter(r=>r.ml>=r.goal).length};
}
export function hydrationHistory(parent,{el,btn,load}){
 const d=el('details',null,parent);d.className='gc-simple-module';el('summary','Histórico de hidratação · 7, 14 e 30 dias',d);
 const control=el('label','Período ',d),sel=el('select',null,control);sel.setAttribute('aria-label','Período de hidratação');for(const p of [7,14,30]){const o=el('option',p+' dias',sel);o.value=p}
 const status=el('small','Abra para consultar.',d),body=el('div',null,d);let generation=0;
 async function refresh(){if(!d.open)return;const id=++generation;status.textContent='Consultando…';try{const today=dayLocal(),rows=await load(shiftDay(today,-29),today);if(id!==generation||!d.isConnected)return;const h=hydrationSeries(rows,+sel.value,today);body.replaceChildren();status.textContent='';
 const summary=el('div',null,body);summary.className='gc25-grid';for(const [k,v] of [['Dias registrados',h.recorded+'/'+h.data.length],['Média por dia registrado',h.average===null?'—':fmt(h.average)+' mL'],['Total informado',fmt(h.total)+' mL'],['Meta pessoal atingida',h.withGoal?h.met+'/'+h.withGoal:'—']]){const c=el('article',null,summary);el('small',k,c);el('strong',v,c)}
 const chart=el('div',null,body);chart.className='gc140-hydration';const max=Math.max(1,...h.data.map(x=>Math.max(x.ml||0,x.goal||0)));
 for(const r of h.data){const line=el('div',null,chart);line.className='gc140-hydration-row';el('small',dateText(r.day).slice(0,5),line);const p=el('progress',null,line);p.max=max;p.value=r.ml??0;p.setAttribute('aria-label',dateText(r.day)+(r.ml===null?' sem registro':': '+r.ml+' mL'));if(r.ml===null)p.style.opacity='.2';el('small',r.ml===null?'Sem registro':fmt(r.ml)+' mL'+(r.goal?' / '+fmt(r.goal):''),line)}
 el('small','Dias sem registro não entram na média. Metas são as informadas em cada dia; o histórico não altera XP ou pontuação.',body);
 }catch{if(id===generation){body.replaceChildren();status.textContent='Histórico indisponível. Tente atualizar.'}}}
 d.ontoggle=()=>{if(d.open)refresh()};sel.onchange=refresh;btn(d,'Atualizar histórico',refresh);return refresh;
}
export const noticeKinds={workout:['Aviso · Treino','Orientação ou lembrete sobre treino.'],meal:['Aviso · Refeições','Orientação sobre a rotina alimentar.'],water:['Aviso · Hidratação','Lembrete sobre o registro de hidratação.'],plan:['Aviso · Atualização do plano','Avise sobre as atualizações disponíveis.'],notice:['Aviso geral','Escreva o comunicado.']};
export function broadcastRows(people,title,message){const body=title+'\n\n'+String(message).trim();if(!String(message).trim()||body.length>2000)throw Error('Confira a mensagem (até 2.000 caracteres no total).');return [...new Set(people.map(p=>p.id).filter(Boolean))].map(athlete=>({athlete,body}))}
export function renderBroadcast(parent,{db,run,el,btn,sel,people}){
 const d=el('details',null,parent);d.className='gc-simple-module';el('summary','Comunicado coletivo',d);el('small','O comunicado entra em cada conversa privada. Não compartilhe informações pessoais de alunos.',d);
 const audience=sel(d,'Destinatários',[['','Selecione'],['all','Todos os alunos da sua lista']]),type=sel(d,'Assunto',Object.entries(noticeKinds).map(([k,v])=>[k,v[0]]));
 const input=el('textarea',null,d);input.placeholder='Escreva o comunicado';input.maxLength=1950;input.setAttribute('aria-label','Comunicado coletivo');
 const status=el('small','',d);status.setAttribute('role','status');let busy=false;
 btn(d,'Enviar comunicado',async()=>{if(busy)return;if(audience.value!=='all')throw Error('Selecione os destinatários.');const rows=broadcastRows(people,noticeKinds[type.value][0],input.value);if(!rows.length)throw Error('Nenhum aluno disponível.');if(!confirm('Enviar este comunicado a '+rows.length+' alunos individualmente?'))return;busy=true;try{await run(db.from('gc_messages').insert(rows));input.value='';status.textContent='Comunicado enviado a '+rows.length+' conversas.'}finally{busy=false}});
 return d;
}
export function mealReminders(plans,logs,now){return plans.flatMap(p=>(p.payload?.meals||[]).flatMap((m,i)=>{const t=String(m.time||'');return /^\d{2}:\d{2}$/.test(t)&&t<=now&&!logs.some(r=>r.plan_id===p.id&&r.meal_index===i)?[{key:p.id+':'+i,title:m.name||'Refeição'}]:[]}))}
// Only read records visible to the signed-in account. System reminders are opt-in and run while the page is open.
export function renderReminders(parent,{db,run,el,btn,user,show,todayPlans,workoutDue}){
 const d=el('details',null,parent);d.className='gc-simple-module';el('summary','Lembretes do dia e mensagens',d);
 const body=el('div',null,d);const key='gc140.reminders:'+user.id;let busy=false;
 function opted(){try{return localStorage.getItem(key)==='1'}catch{return false}}
 const opt=btn(d,opted()?'Desativar alertas no dispositivo':'Ativar alertas no dispositivo',async()=>{if(opted()){localStorage.removeItem(key);opt.textContent='Ativar alertas no dispositivo';return}if(!('Notification' in globalThis)||!isSecureContext)throw Error('Este navegador não oferece alertas no dispositivo. Use os lembretes internos.');if(await Notification.requestPermission()!=='granted')throw Error('Permissão não concedida.');localStorage.setItem(key,'1');opt.textContent='Desativar alertas no dispositivo';await refresh()});
 el('small','Alertas internos e, se autorizados, no dispositivo enquanto esta tela está aberta.',d);
 async function refresh(){if(busy||!d.isConnected)return;busy=true;try{const date=dayLocal(),now=new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const queries=await Promise.allSettled([run(db.from('gc_messages').select('id,sender,body,created_at').eq('athlete',user.id).order('created_at',{ascending:false}).limit(12)),run(db.from('gc_daily_nutrition_v25').select('water_ml,water_goal_ml').eq('athlete',user.id).eq('day',date).maybeSingle()),run(db.from('gc_nutrition_plans').select('id,title,payload,created_at,professional').eq('athlete',user.id).eq('published',true).order('created_at',{ascending:false}).limit(50)),run(db.from('gc_nutrition_diary_v15').select('plan_id,meal_index,status').eq('athlete',user.id).eq('day',date).limit(200))]);if(!d.isConnected)return;body.replaceChildren();
 const get=i=>queries[i].status==='fulfilled'?queries[i].value:null,reminders=[],messages=(get(0)||[]).filter(r=>r.sender!==user.id);
 if(workoutDue)reminders.push(['Treino programado para hoje','Treinar','workout']);
 const water=get(1);if(water?.water_goal_ml>0&&(+water.water_ml||0)<water.water_goal_ml)reminders.push(['Seu registro de hidratação está abaixo da meta informada','Nutrição','water']);
 if(get(2)&&get(3)){const due=mealReminders(todayPlans(get(2)),get(3),now);if(due.length)reminders.push([due.length+' refeição(ões) programada(s) sem registro','Nutrição','meal:'+due.map(x=>x.key).join(',')])}
 for(const [label,target] of reminders)btn(body,label,()=>show(target));if(messages.length){el('h4','Mensagens recentes',body);for(const m of messages.slice(0,5)){const line=String(m.body||'').split('\n')[0];el('p',line.slice(0,120)+' · '+new Date(m.created_at).toLocaleDateString('pt-BR'),body)}btn(body,'Abrir mensagens',()=>show('Mensagens'))}
 if(!reminders.length&&!messages.length)el('p','Nenhum lembrete ou mensagem disponível.',body);if(queries.some(r=>r.status==='rejected'))el('small','Alguns registros não puderam ser consultados.',body);
 if(opted()&&globalThis.Notification?.permission==='granted'){const ids=[...reminders.map(r=>date+':'+r[2]),...messages.map(r=>'msg:'+r.id)],historyKey=key+':seen';let seen=[];try{seen=JSON.parse(localStorage.getItem(historyKey)||'[]')}catch{}if(ids.some(id=>!seen.includes(id))){try{const reg=await navigator.serviceWorker?.getRegistration();if(reg)await reg.showNotification('Gym Club',{body:'Você tem lembretes ou atualizações no aplicativo.',tag:'gc140-reminder'});else new Notification('Gym Club',{body:'Você tem lembretes ou atualizações no aplicativo.'});localStorage.setItem(historyKey,JSON.stringify([...new Set([...seen,...ids])].slice(-300)))}catch{}}}
 }finally{busy=false}}
 btn(d,'Atualizar lembretes',refresh);d.ontoggle=()=>{if(d.open)refresh()};refresh();const interval=setInterval(()=>{if(!d.isConnected)clearInterval(interval);else refresh()},60000);
}
export function integratedSnapshot({sessions=[],cycles=[],assess=[],messages=[],athlete,days=30,today=dayLocal()}){
 const start=shiftDay(today,1-days),inside=s=>typeof s==='string'&&s>=start&&s<=today,stamp=v=>Number.isFinite(Date.parse(v))?dayLocal(new Date(v)):'';
 const valid=s=>s.kind!=='cardio'&&!s.extra&&(!s.seriesType||s.seriesType==='valid')&&finite(s.kg)&&+s.kg>=0&&finite(s.reps)&&Number.isInteger(+s.reps)&&+s.reps>0;
 const workouts=sessions.filter(s=>inside(stamp(s.performed_at))),sets=workouts.flatMap(s=>(s.sets||[]).filter(valid)),checkins=cycles.filter(c=>c.submitted_at&&inside(stamp(c.submitted_at))&&c.period_end<=today),evaluations=assess.filter(a=>inside(a.assessed_on)),feedback=messages.filter(m=>m.sender!==athlete&&inside(stamp(m.created_at))&&/^Feedback (semanal|quinzenal|de troca de treino)(\n|$)/.test(m.body||''));
 const timeline=[...workouts.map(s=>({day:stamp(s.performed_at),text:'Treino registrado'})),...checkins.map(c=>({day:stamp(c.submitted_at),text:c.kind==='weekly'?'Check-in semanal':'Check-in enviado'})),...evaluations.map(a=>({day:a.assessed_on,text:'Avaliação registrada'})),...feedback.map(m=>({day:stamp(m.created_at),text:String(m.body).split('\n')[0]}))].sort((a,b)=>b.day.localeCompare(a.day));
 return {sessions:workouts.length,days:new Set(workouts.map(s=>stamp(s.performed_at))).size,sets:sets.length,volume:sets.reduce((n,s)=>n+s.kg*s.reps,0),maxLoad:sets.length?Math.max(...sets.map(s=>+s.kg)):null,checkins:checkins.length,evaluations:evaluations.length,feedback:feedback.length,timeline};
}
export function renderIntegrated(parent,{el,btn,snapshot,feedbackAvailable,coach,show,days}){
 const s=snapshot,d=el('details',null,parent);d.className='gc-simple-module';el('summary','Evolução integrada · '+days+' dias',d);const grid=el('div',null,d);grid.className='gc25-grid';
 for(const [label,value] of [['Sessões registradas',s.sessions],['Dias de treino',s.days],['Séries válidas',s.sets],['Volume (kg × reps)',fmt(s.volume)],['Maior carga registrada',s.maxLoad===null?'—':fmt(s.maxLoad)+' kg'],['Avaliações',s.evaluations],['Check-ins enviados',s.checkins],['Feedbacks',feedbackAvailable?s.feedback:'Indisponível']]){const c=el('article',null,grid);el('small',label,c);el('strong',String(value),c)}
 el('small','Somente registros disponíveis no período. Carga registrada não compara desempenho entre exercícios diferentes.',d);
 const timeline=el('details',null,d);el('summary','Linha do tempo',timeline);for(const item of s.timeline.slice(0,30))el('p',dateText(item.day)+' · '+item.text,timeline);if(!s.timeline.length)el('p','Sem eventos registrados neste período.',timeline);if(s.timeline.length>30)el('small','Exibindo os 30 eventos mais recentes.',timeline);
 if(show)btn(d,coach?'Abrir feedbacks':'Abrir mensagens',show);if(!coach&&s.sessions)renderAchievement(d,{el,btn,title:'Minha evolução',stats:[['Dias de treino',s.days],['Sessões registradas',s.sessions],['Séries válidas',s.sets]],subtitle:'Últimos '+days+' dias'});
}
export function renderAchievement(parent,{el,btn,title,stats,subtitle='Treino registrado'}){
 const d=el('details',null,parent);d.className='gc-simple-module';el('summary','Compartilhar conquista',d);el('small','Card Gym Club para Stories, sem nome, fotos ou dados corporais. Você decide se deseja compartilhar.',d);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;const c=canvas.getContext('2d');if(!c)return;
 c.fillStyle='#111012';c.fillRect(0,0,1080,1920);c.fillStyle='#673642';c.fillRect(0,0,1080,24);c.fillStyle='#d7bb98';c.font='bold 94px system-ui';c.fillText('GC',90,170);c.font='bold 37px system-ui';c.fillText('GYM CLUB',90,235);c.fillStyle='#f5eee6';c.font='bold 73px system-ui';c.fillText(title,90,440,900);c.fillStyle='#d7bb98';c.font='40px system-ui';c.fillText(subtitle,90,515,900);
 stats.slice(0,4).forEach(([label,value],i)=>{const y=675+i*235;c.fillStyle='#282328';c.fillRect(80,y-55,920,192);c.fillStyle='#d7bb98';c.font='39px system-ui';c.fillText(label,115,y,850);c.fillStyle='#fff';c.font='bold 75px system-ui';c.fillText(String(value),115,y+87,850)});
 c.fillStyle='#d7bb98';c.font='bold 35px system-ui';c.fillText('DISCIPLINA CONSTRÓI LENDAS',90,1780,900);
 canvas.style.cssText='width: min(100%, 245px);height:auto;display:block;margin:12px 0;border-radius:12px';d.append(canvas);
 function download(blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Gym_Club_Conquista.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000)}
 let blob;canvas.toBlob(b=>{blob=b},'image/png');
 btn(d,'Baixar card (Stories)',()=>{if(blob)download(blob);else canvas.toBlob(b=>{if(b)download(b)},'image/png')});
 if(navigator.share)btn(d,'Compartilhar',async()=>{if(!blob)throw Error('O card ainda está sendo preparado. Tente novamente.');const file=new File([blob],'Gym_Club_Conquista.png',{type:'image/png'});if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'Gym Club'})}catch(e){if(e.name!=='AbortError')download(blob)}}else download(blob)});
}
