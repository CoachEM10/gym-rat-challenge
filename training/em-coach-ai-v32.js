import {localConsultation} from './em-local-v33.js?v=3301';
import {evidence,readMethodPrefs} from './em-lab-v33.js?v=3300';
/* EM Coach assistant, opt-in generic scenarios only. No athlete records or free text. */
export function renderCoachAI(parent,{db,el,btn,sel,user,show,externalAllowed=false}){
 const panel=el('details',null,parent);panel.className='gc-simple-module';
 el('summary','EM Coach IA · assistente de treino',panel);
 el('p','Crie um roteiro de planejamento ou revisão de treino. O modo gratuito funciona por regras locais, sem enviar dados a um fornecedor de IA. Não altera fichas automaticamente.',panel);
 const task=sel(panel,'O que você precisa?',[['program','Planejar divisão semanal'],['progression','Estratégia de progressão'],['review','Revisar um bloco'],['deload','Planejar critérios de deload'],['biomechanics','Biomecânica e substituições'],['methods','Técnicas avançadas de treino'],['recovery','Revisar recuperação']]);
 const goal=sel(panel,'Objetivo',[['hypertrophy','Hipertrofia'],['strength','Força'],['general','Condicionamento geral']]);
 const level=sel(panel,'Nível',[['beginner','Iniciante'],['intermediate','Intermediário'],['advanced','Avançado']]);
 const focus=sel(panel,'Ênfase',[['general','Corpo inteiro'],['lower','Inferiores'],['glutes','Glúteos'],['upper','Superiores'],['back','Dorsais e upper back'],['shoulders','Ombros'],['quads','Quadríceps'],['hamstrings','Posteriores de coxa']]);
 const equipment=sel(panel,'Equipamentos',[['gym','Academia completa'],['limited','Equipamentos limitados'],['home','Em casa']]);
 const days=sel(panel,'Dias por semana',[2,3,4,5,6].map(n=>[String(n),String(n)]));
 const minutes=sel(panel,'Tempo por treino',[20,30,40,45,60,75,90,120].map(n=>[String(n),n+' min']));
 days.value='4';minutes.value='60';
 const localRules={
 program:['Organize os dias disponíveis e os grupos prioritários.','Separe aquecimento, preparatórias e séries válidas.','Confira duração estimada, intervalos e transições.'],
 progression:['Compare séries válidas com exercício, faixa de reps e técnica semelhantes.','Se alcançar o limite superior de reps com RIR adequado, avalie incremento mínimo; caso contrário, revise execução ou reps.'],
 review:['Confira frequência, volume direto e indireto, RIR e tempo.','Ausência de registro não significa ausência de treino.'],
 deload:['Revise objetivo do bloco, desempenho e recuperação relatada.','Não adote calendário ou redução universal; ajuste à situação individual.'],
 biomechanics:['Compare padrão de movimento, equipamento, estabilidade e amplitude tolerada.','Séries indiretas ponderadas são estimativas de planejamento, não medidas de ativação.'],
 methods:['Back-off, drop-set, rest-pause, cluster, bi-set, tri-set e Muscle Round: revise execução, objetivo e custo de fadiga.','Não acumule intensificações por padrão.'],
 recovery:['Considere sono, disposição, recuperação e desempenho registrados.','Dor relatada exige revisão antes da progressão; não é diagnóstico de lesão.']
 };
 const guide=el('details',null,panel);el('summary','Guia EM Squad · disponível sem IA externa',guide);const guidance=el('div',null,guide);
 function drawGuide(){guidance.replaceChildren();for(const item of localRules[task.value]||[])el('p',item,guidance);el('small','Convenções de trabalho do aplicativo para revisão profissional.',guidance)}
 task.addEventListener('change',drawGuide);drawGuide();
 btn(panel,'Preparar rascunho editável no motor local',()=>{if(task.value!=='program'||goal.value!=='hypertrophy'||equipment.value!=='gym')throw Error('O motor local inicial é de hipertrofia em academia. Selecione planejamento, hipertrofia e academia completa.');const map={general:'general',glutes:'glute',back:'back',shoulders:'shoulder'};if(!Object.hasOwn(map,focus.value))throw Error('O motor local possui prioridades geral, glúteos, dorsais e ombros. Use o editor manual para as demais.');const preset={focus:map[focus.value],level:{beginner:1,intermediate:2,advanced:3}[level.value],frequency:Number(days.value),minutes:Number(minutes.value),at:Date.now()};sessionStorage.setItem('gc.em33.draft:'+user.id,JSON.stringify(preset));return show('Prescrição');});
 el('small','O rascunho usa o motor determinístico já existente, não interpreta texto da IA. Seleção de aluno, equivalências e revisão continuam obrigatórias.',panel);

 const localResult=el('div',null,panel);
 const localStatus=el('p','Modo gratuito · sem consulta externa.',panel);localStatus.setAttribute('role','status');
 for(const input of [task,goal,level,focus,equipment,days,minutes])input.addEventListener('change',()=>{localResult.replaceChildren();localStatus.textContent='Modo gratuito · revise o cenário.'});
 btn(panel,'Gerar roteiro gratuito',()=>{
  const prefs=readMethodPrefs(user.id),d=localConsultation({task:task.value,goal:goal.value,level:level.value,focus:focus.value,equipment:equipment.value,days:Number(days.value),minutes:Number(minutes.value),style:prefs.style,methodsPreference:prefs.methods});
  localResult.replaceChildren();localStatus.textContent='Roteiro local gerado — revisão profissional obrigatória.';
  el('h3','Resumo do cenário',localResult);el('p',d.summary,localResult);
  for(const [key,title] of [['proposal','Proposta'],['review','O que revisar'],['limitations','Limites e cuidados']]){el('h3',title,localResult);const ul=el('ul',null,localResult);for(const line of d[key])el('li',line,ul)}
  btn(localResult,'Copiar roteiro gratuito',async()=>{await navigator.clipboard.writeText([d.summary,...d.proposal,...d.review,...d.limitations].join('\n'));localStatus.textContent='Roteiro copiado.'});
 });
 if(!externalAllowed){el('small','IA generativa externa desativada nesta edição. O motor local continua disponível sem custo de API.',panel);return panel;}
 const label=el('label',null,panel),confirm=el('input',null,label);confirm.type='checkbox';confirm.style.width='auto';label.append(' Autorizo enviar apenas este cenário genérico à API de IA. Revisarei a resposta antes de utilizá-la.');
 const status=el('p','A integração requer ativação no servidor. Até 10 consultas diárias após ativação.',panel);status.setAttribute('role','status');
 const result=el('div',null,panel);
 let generation=0;
 const inputs=[task,goal,level,focus,equipment,days,minutes,confirm];
 for(const input of inputs)input.addEventListener('change',()=>{generation++;result.replaceChildren();if(input!==confirm)confirm.checked=false;status.textContent='Revise o cenário e confirme o envio.'});
 btn(panel,'Gerar sugestão de IA',async()=>{
  if(!confirm.checked){status.textContent='Confirme o envio do cenário genérico.';return;}
  const token=++generation;result.replaceChildren();status.textContent='Gerando rascunho…';confirm.checked=false;
  const prefs=readMethodPrefs(user.id);const body={style:prefs.style,methodsPreference:prefs.methods,task:task.value,goal:goal.value,level:level.value,focus:focus.value,equipment:equipment.value,days:Number(days.value),minutes:Number(minutes.value),confirmed:true};
  try{
   const {data,error}=await db.functions.invoke('em-coach',{body});
   if(token!==generation||!panel.isConnected)return;
   if(error||!data?.draft){let message='IA indisponível ou ainda não ativada. As análises locais continuam funcionando.';if(error?.context?.status===429)message='Limite diário de consultas atingido.';status.textContent=message;return;}
   const d=data.draft;
   if(typeof d.summary!=='string'||!['proposal','review','limitations'].every(k=>Array.isArray(d[k])&&d[k].every(v=>typeof v==='string'))){status.textContent='Resposta inválida; tente novamente.';return;}
   status.textContent='Rascunho gerado por IA — revise antes de utilizar.';if(typeof data.methodology==='string')el('small','Base de convenções: '+data.methodology,result);
   if(Array.isArray(data.referenceIds)){const ref=el('details',null,result);el('summary','Referências de contexto enviadas à IA',ref);for(const r of evidence.filter(x=>data.referenceIds.includes(x.id))){const a=el('a',r.title,ref);a.href=r.url;a.target='_blank';a.rel='noopener noreferrer';el('p',r.scope,ref)}el('small','Referências selecionadas pelo servidor, não comprovação de cada afirmação da resposta.',ref);}el('h3','Resumo',result);el('p',d.summary,result);
   for(const [key,title] of [['proposal','Proposta'],['review','O que revisar'],['limitations','Limites e cuidados']]){el('h3',title,result);const ul=el('ul',null,result);for(const line of d[key])el('li',line,ul);}
   el('small','Não é diagnóstico nem prescrição individual. Nenhuma informação foi salva na ficha.',result);btn(result,'Copiar rascunho para revisão',async()=>{const lines=['Rascunho EM Coach — revisão profissional obrigatória',d.summary,...[['Proposta',d.proposal],['O que revisar',d.review],['Limites',d.limitations]].flatMap(([title,items])=>[title,...items.map(x=>'• '+x)])];await navigator.clipboard.writeText(lines.join('\n'));status.textContent='Rascunho copiado. Nenhuma ficha foi modificada.';});btn(result,'Nova consulta de revisão',()=>{task.value='review';task.dispatchEvent(new Event('change'));panel.open=true;task.focus();});
  }catch{if(token===generation&&panel.isConnected)status.textContent='Consulta indisponível. Nenhuma ficha foi alterada.';}
 });
 return panel;
}
