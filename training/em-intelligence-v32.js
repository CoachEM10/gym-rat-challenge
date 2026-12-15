import {renderCoachAI} from './em-coach-ai-v32.js?v=3302';
/* EM Intelligence: deterministic, review-only operational analysis. No external AI or data export by default. */
export const dayKey=(value=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
export function shiftDay(day,offset){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)}
const num=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
const valid=s=>s&&s.kind!=='cardio'&&s.seriesType==='valid'&&!s.extra&&s.exercise_id&&num(s.kg)&&+s.kg>=0&&num(s.reps)&&+s.reps>0;
const active=(p,d)=>p.starts<=d&&p.ends>=d;
export function expectedDay(plans,day){
 const candidates=plans.filter(p=>active(p,day));
 if(candidates.length!==1)return {state:candidates.length?'overlap':'no-plan'};
 const p=candidates[0],items=(p.days||[]).filter(x=>!x.phaseStart||(x.phaseStart<=day&&x.phaseEnd>=day));
 const weeks=items.filter(x=>Array.isArray(x.week)).map(x=>x.week);
 if(!weeks.length||weeks.some(w=>JSON.stringify(w)!==JSON.stringify(weeks[0])))return {state:'unknown'};
 const slot=weeks[0][(new Date(day+'T12:00:00Z').getUTCDay()+6)%7];
 if(slot==='Descanso')return {state:'rest'};
 if(!slot||!items.some(x=>x.day===slot))return {state:'unknown'};
 return {state:'planned',plan:p.id,slot};
}
export function progression(sessions){
 const rows=[...sessions].sort((a,b)=>String(b.performed_at).localeCompare(String(a.performed_at)));
 const groups=new Map();
 for(const r of rows){if(!r.plan_id||!r.performance?.day)continue;
  for(const s of (r.sets||[]).filter(valid)){if(!num(s.series)||+s.series<1)continue;
   const k=JSON.stringify([r.plan_id,r.performance.day,s.exercise_id,+s.series]),g=groups.get(k)||[];
   if(!g.some(x=>x.id===r.id)&&g.length<2)g.push({id:r.id,at:r.performed_at,s});
   groups.set(k,g);
  }
 }
 const result=[];
 for(const g of groups.values()){if(g.length!==2||!g[0].id||!g[1].id)continue;const [a,b]=g;
  if(+a.s.reps!==+b.s.reps||!num(a.s.rir)||!num(b.s.rir)||+a.s.rir<0||+b.s.rir<0||+a.s.rir>10||+b.s.rir>10||+a.s.rir<+b.s.rir)continue;
  if(+a.s.kg>+b.s.kg)result.push({exercise:a.s.name||'Exercício',series:+a.s.series,previous:+b.s.kg,current:+a.s.kg,reps:+a.s.reps,at:a.at});
 }
 return result.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
}
export function athleteOverview(person,plans,sessions,today){
 const pp=plans.filter(p=>p.athlete===person.id),ss=sessions.filter(s=>s.athlete===person.id&&s.performed_at&&Number.isFinite(Date.parse(s.performed_at))&&dayKey(s.performed_at)<=today);
 const days=Array.from({length:7},(_,i)=>shiftDay(today,i-6));
 const week=days.map(day=>{const expected=expectedDay(pp,day),records=ss.filter(r=>dayKey(r.performed_at)===day);return {day,...expected,records:records.length,matched:expected.state==='planned'&&records.some(r=>r.plan_id===expected.plan&&r.performance?.day===expected.slot)}});
 const past=week.filter(w=>w.day<today&&w.state==='planned'),missing=past.filter(w=>!w.matched),activePlans=pp.filter(p=>active(p,today));
 const flags=[];
 if(!activePlans.length)flags.push('Sem ficha ativa');
 if(activePlans.length>1)flags.push('Fichas ativas sobrepostas');
 if(missing.length)flags.push(missing.length+' dia(s) previsto(s) sem sessão correspondente');
 if(activePlans.some(p=>p.ends<=shiftDay(today,7)))flags.push('Ficha vence em até 7 dias');
 if(week.some(w=>w.state==='unknown'))flags.push('Calendário incompleto');
 return {person,week,planned:past.length,matched:past.length-missing.length,missing:missing.length,active:activePlans.length,reviewBy:activePlans.length===1?activePlans[0].ends:null,flags,progress:progression(ss.filter(r=>dayKey(r.performed_at)>=shiftDay(today,-29)))};
}
async function readPages(db,run,table,columns,configure){
 const rows=[];for(let i=0;i<40;i++){const batch=await run(configure(db.from(table).select(columns)).range(i*250,i*250+249));rows.push(...batch);if(batch.length<250)return rows;}
 throw Error('Limite de consulta atingido; indicadores indisponíveis.');
}
export async function renderEMCentral(parent,{db,run,el,btn,sel,field,user,people,show,compact=false}){
 const root=el('section',null,parent);root.className='gc32-central';
 el('h2','EM Intelligence · Central de acompanhamento',root);
 if(!compact)renderCoachAI(root,{db,el,btn,sel,user,show});
 el('small','Indicadores locais por regras verificáveis. Modo gratuito por regras locais; IA generativa externa desativada. Nenhuma alteração automática.',root);
 const status=el('p','Carregando registros autorizados…',root);
 const today=dayKey(),allowed=new Set(people.map(p=>p.id));
 try{
 const [plans,sessions]=await Promise.all([
  readPages(db,run,'gr6_plans','id,athlete,starts,ends,days',q=>q.lte('starts',today).gte('ends',shiftDay(today,-6)).order('id')),
  readPages(db,run,'gr6_sessions','id,athlete,plan_id,performed_at,sets,performance',q=>q.gte('performed_at',shiftDay(today,-29)+'T03:00:00Z').lt('performed_at',shiftDay(today,1)+'T03:00:00Z').order('id'))
 ]);
 if(!root.isConnected)return;
 const data=people.map(p=>athleteOverview(p,plans.filter(x=>allowed.has(x.athlete)),sessions.filter(x=>allowed.has(x.athlete)),today));
 status.textContent='Atualizado em '+today.split('-').reverse().join('/')+' · últimos 7 dias; cargas: 30 dias.';
 if(!compact){const metrics=el('div',null,root);metrics.className='metrics';
 for(const [title,value] of [['Alunos cadastrados',data.length],['Com ficha ativa',data.filter(x=>x.active).length],['Personal',data.filter(x=>x.person.modality==='personal').length],['Consultoria',data.filter(x=>x.person.modality==='consultoria').length],['Com pontos para revisar',data.filter(x=>x.flags.length).length]]){const card=el('div',null,metrics);card.className='metric gc-compact-metric';el('strong',String(value),card);el('small',title,card);}}
 const queue=el('details',null,root);queue.className='gc-simple-module';el('summary','EM Workflow · fila de revisão do treinador',queue);el('small','Prioridades derivadas dos registros; não são avaliação de risco, inadimplência ou mensagens automáticas.',queue);
 const groups=[['Calendário para revisar',data.filter(x=>x.flags.includes('Calendário incompleto')||x.active>1)],['Fichas sem validade ativa',data.filter(x=>!x.active)],['Fichas próximas do fim',data.filter(x=>x.reviewBy&&x.reviewBy<=shiftDay(today,7))],['Registros de treino para conferir',data.filter(x=>x.missing>0)],['Progressões para revisar',data.filter(x=>x.progress.length>0)]];
 for(const [name,rows] of groups){const section=el('details',null,queue);el('summary',name+' · '+rows.length,section);for(const x of rows){const row=el('div',null,section);el('strong',x.person.name,row);btn(row,'Revisar',()=>show(name.startsWith('Registros')||name.startsWith('Progressões')?'Inteligência':'Prescrição','Todos',x.person.id));}if(!rows.length)el('small','Nenhum registro neste critério.',section);}
 if(!compact){const actions=el('div',null,root);actions.className='actions';
 for(const [label,target] of [['Periodização','Periodização'],['Modo Personal','Performance'],['Nutrição','Nutrição'],['Financeiro','Financeiro'],['Check-ins','Acompanhamento'],['Prescrição','Prescrição']])btn(actions,label,()=>show(target));}
 const filter=sel(root,'Acompanhamento',[['priority','Prioridades'],['all','Todos'],['personal','Personal'],['consultoria','Consultoria'],['progress','Progressões observadas'],['renewal','Revisão de fichas em 7 dias']]);
 const search=field(root,'Buscar atleta','search'),list=el('div',null,root);
 function draw(){list.replaceChildren();
  const items=data.filter(x=>(filter.value==='all'||filter.value==='priority'&&x.flags.length||filter.value==='progress'&&x.progress.length||filter.value==='renewal'&&x.reviewBy&&x.reviewBy<=shiftDay(today,7)||x.person.modality===filter.value)&&x.person.name.toLocaleLowerCase('pt-BR').includes(search.value.toLocaleLowerCase('pt-BR'))).sort((a,b)=>b.flags.length-a.flags.length||b.missing-a.missing||a.person.name.localeCompare(b.person.name,'pt-BR'));
  el('small',items.length+' aluno(s) neste filtro',list);
  for(const x of items){const c=el('details',null,list);c.className='gc-simple-module';el('summary',x.person.name+' · '+(x.flags.length?x.flags.length+' ponto(s) para revisar':'Sem sinal nos critérios atuais'),c);
   for(const flag of x.flags)el('p',flag,c);const coach=el('details',null,c);el('summary','EM Coach · roteiro de atendimento',coach);const steps=[];if(!x.active)steps.push('Confirmar situação do acompanhamento antes de criar uma ficha.');if(x.active>1)steps.push('Revisar fichas sobrepostas antes de orientar execução.');if(x.missing)steps.push('Perguntar sobre os dias sem registro e ajustar a rotina se necessário.');if(x.reviewBy&&x.reviewBy<=shiftDay(today,7))steps.push('Revisar o próximo bloco antes de '+x.reviewBy.split('-').reverse().join('/')+'. Fim da ficha não significa fim do contrato.');if(x.progress.length)steps.push('Conferir séries comparáveis, técnica e esforço antes de considerar progressão.');steps.push('Consultar avaliação e check-in recentes; validar próximos passos com o aluno.');for(const step of steps)el('p',step,coach);btn(coach,'Abrir editor de prescrição',()=>show('Prescrição','Todos',x.person.id));btn(coach,'Abrir relatório de evolução',()=>show('Inteligência','Todos',x.person.id));
   const week=el('div',null,c);week.className='gc14-week';
   for(const w of x.week){const box=el('div',null,week);el('small',w.day.slice(8)+'/'+w.day.slice(5,7),box);el('strong',w.matched?'✓':w.state==='rest'?'–':w.state==='planned'?'?':'—',box);box.dataset.done=String(w.matched);}
   el('small',x.matched+'/'+x.planned+' dias previstos anteriores com sessão correspondente. Ausência de registro não prova ausência de treino. Hoje não é contado como pendência.',c);
   for(const p of x.progress.slice(0,5))el('p',p.exercise+' · série '+p.series+': '+p.previous+' → '+p.current+' kg × '+p.reps+' reps, RIR registrado não inferior. Revisar técnica e recuperação.',c);
   const links=el('div',null,c);links.className='actions';for(const [label,target] of [['Perfil','Aluno'],['Prescrição','Prescrição'],['Evolução','Inteligência'],['Avaliação','Avaliação'],['Check-in','Acompanhamento'],['Financeiro','Financeiro']])btn(links,label,()=>show(target,'Todos',x.person.id));
  }
  if(!items.length)el('p','Nenhum aluno neste filtro.',list);
 }
 filter.onchange=search.oninput=draw;draw();
 el('small','Não estima fadiga, risco clínico ou adesão alimentar; faltas de dados ficam explícitas. Consultas obedecem às permissões existentes.',root);
 }catch{if(root.isConnected)status.textContent='Não foi possível consultar todos os registros. Nenhum indicador parcial será exibido.';}
 return root;
}
