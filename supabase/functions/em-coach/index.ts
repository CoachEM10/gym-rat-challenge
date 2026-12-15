// EM Coach: structured, generic training consultation. No athlete data, free text, tools or write actions.
const tasks={program:'Estruturar uma sugestão de divisão semanal de treino resistido.',progression:'Explicar como aplicar progressão dupla e critérios de ajuste.',review:'Criar checklist de revisão de um bloco de treino.',deload:'Explicar critérios para considerar uma semana de redução de estímulo.',biomechanics:'Propor critérios de escolha e substituição de exercícios, considerando padrão de movimento, estabilidade, amplitude tolerada e equipamentos.',methods:'Comparar métodos de intensificação e quando não utilizá-los.',recovery:'Preparar roteiro de revisão do desempenho e recuperação autorrelatada, sem diagnóstico.'};
const goals={hypertrophy:'hipertrofia',strength:'força',general:'condicionamento geral'};
const levels={beginner:'iniciante',intermediate:'intermediário',advanced:'avançado'};
const equipment={gym:'academia completa',limited:'equipamentos limitados',home:'treino em casa'};
const focuses={general:'corpo inteiro',lower:'membros inferiores',glutes:'glúteos',upper:'membros superiores',back:'dorsais e upper back',shoulders:'ombros',quads:'quadríceps',hamstrings:'posteriores de coxa'};
const playbookVersion='EM-33.0';
const styles={balanced:'Equilíbrio de detalhes e praticidade',simple:'Resposta objetiva e simples',volume:'Dar destaque à revisão do volume, sem impor alvo universal'};
const methodsPrefs={conservative:'Priorizar séries tradicionais; métodos avançados apenas quando úteis',optional:'Comparar opções de métodos avançados quando justificadas, sem exigir uso'};
const sourceNotes={acsm26:'ACSM 2026, adultos saudáveis: treino resistido progressivo, carga e volume conforme objetivo; não há configuração universal.',rir24:'Robinson et al. 2024: RIR estimado e relação com adaptação; meta-regressão exploratória, incerteza.',failure23:'Refalo et al. 2023: falha momentânea não demonstrada como requisito para hipertrofia.'};
const taskSources={program:['acsm26'],progression:['acsm26','rir24','failure23'],review:['acsm26'],deload:['acsm26'],biomechanics:['acsm26'],methods:['acsm26','failure23'],recovery:['acsm26']};
// Draft conventions derived from the app's existing per-set and volume-analysis modules; not a clinically validated protocol.
const conventions={program:'Organize dias e sessões conforme disponibilidade; diferencie aquecimento, preparação e séries de trabalho. Considere tempo de descanso e transição; indique limites da estimativa.',progression:'Use a faixa de repetições e RIR prescrito como critérios. Compare séries válidas do mesmo exercício e condições semelhantes; se atingir o topo da faixa com RIR adequado, avalie o menor incremento disponível. Não altere carga automaticamente.',review:'Revise frequência, séries válidas, distribuição muscular, execução e tempo. Diferencie dados medidos de estimativas. Não trate ausência de registro como ausência de treino.',deload:'Avalie sinais relatados, histórico e contexto do bloco. Sugira opções individualizáveis de redução de estímulo, sem calendário obrigatório ou percentual universal.',biomechanics:'Diferencie músculo-alvo primário e contribuição secundária. A contagem direta/ponderada é uma convenção de planejamento, não medição de ativação muscular. Compare padrão de movimento, estabilidade e amplitude tolerada; não prometa isolamento regional.',methods:'Diferencie back-off, drop-set, rest-pause, cluster, bi-set, tri-set e Muscle Round. Métodos são opcionais; descreva execução, objetivo e custo de fadiga. Não exija falha muscular, nem combine várias intensificações por padrão.',recovery:'Distinguir recuperação autorrelatada, sono, disposição, dor e desempenho registrado. Não inferir fadiga clínica ou lesão; sintomas relevantes precisam de avaliação adequada. Não inventar registros.'};
const schema={type:'object',additionalProperties:false,properties:{summary:{type:'string'},proposal:{type:'array',items:{type:'string'}},review:{type:'array',items:{type:'string'}},limitations:{type:'array',items:{type:'string'}}},required:['summary','proposal','review','limitations']};
const has=(obj:object,key:unknown):key is string=>typeof key==='string'&&Object.hasOwn(obj,key);
function isInput(v:unknown):v is {task:keyof typeof tasks;goal:keyof typeof goals;level:keyof typeof levels;equipment:keyof typeof equipment;focus:keyof typeof focuses;days:number;minutes:number;confirmed:true;style?:keyof typeof styles;methodsPreference?:keyof typeof methodsPrefs}{
 if(!v||typeof v!=='object'||Array.isArray(v))return false;
 const x=v as Record<string,unknown>,keys=['task','goal','level','equipment','focus','days','minutes','confirmed'];
 return Object.keys(x).every(k=>keys.includes(k)||k==='style'||k==='methodsPreference')&&keys.every(k=>Object.hasOwn(x,k))&&(!Object.hasOwn(x,'style')||has(styles,x.style))&&(!Object.hasOwn(x,'methodsPreference')||has(methodsPrefs,x.methodsPreference))&&has(tasks,x.task)&&has(goals,x.goal)&&has(levels,x.level)&&has(equipment,x.equipment)&&has(focuses,x.focus)&&typeof x.days==='number'&&Number.isInteger(x.days)&&x.days>=2&&x.days<=6&&typeof x.minutes==='number'&&Number.isInteger(x.minutes)&&x.minutes>=20&&x.minutes<=120&&x.confirmed===true;
}
function isOutput(v:unknown):boolean{if(!v||typeof v!=='object'||Array.isArray(v))return false;const x=v as Record<string,unknown>;return Object.keys(x).length===4&&typeof x.summary==='string'&&x.summary.length>0&&x.summary.length<=2000&&['proposal','review','limitations'].every(k=>Array.isArray(x[k])&&(x[k] as unknown[]).length<=12&&(x[k] as unknown[]).every(y=>typeof y==='string'&&y.length>0&&y.length<=1000))}
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'',allow=(Deno.env.get('EM_AI_ALLOWED_ORIGINS')||'').split(',').map(x=>x.trim()).filter(Boolean);
 const headers:Record<string,string>={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Vary':'Origin','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'};
 if(origin&&allow.includes(origin))headers['Access-Control-Allow-Origin']=origin;
 const reply=(status:number,body:object)=>new Response(JSON.stringify(body),{status,headers});
 if(origin&&!allow.includes(origin))return reply(403,{error:'Origem não autorizada.'});
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(req.method!=='POST')return reply(405,{error:'Método inválido.'});
 const auth=req.headers.get('authorization')||'';
 if(!/^Bearer [^\s]+$/i.test(auth))return reply(401,{error:'Autenticação necessária.'});
 const url=Deno.env.get('SUPABASE_URL'),anon=Deno.env.get('SUPABASE_ANON_KEY'),service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),apiKey=Deno.env.get('OPENAI_API_KEY'),model=Deno.env.get('EM_AI_MODEL');
 if(Deno.env.get('EM_AI_ENABLED')!=='true'||!url||!anon||!service||!apiKey||!model)return reply(503,{error:'EM Intelligence ainda não ativada.'});
 try{
 const userHeaders={Authorization:auth,apikey:anon,'Content-Type':'application/json'};
 const identity=await fetch(url+'/auth/v1/user',{headers:userHeaders,signal:AbortSignal.timeout(8000)});
 if(!identity.ok)return reply(401,{error:'Sessão inválida.'});
 const user=await identity.json();if(typeof user.id!=='string')return reply(401,{error:'Sessão inválida.'});
 const role=await fetch(url+'/rest/v1/rpc/is_coach',{method:'POST',headers:userHeaders,body:'{}',signal:AbortSignal.timeout(8000)});
 if(!role.ok||await role.json()!==true)return reply(403,{error:'Acesso exclusivo do treinador.'});
 const reader=req.body?.getReader();if(!reader)return reply(400,{error:'Dados ausentes.'});
 const decoder=new TextDecoder('utf-8',{fatal:true});let raw='',size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return reply(413,{error:'Dados excedem o limite.'})}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();
 let input:unknown;try{input=JSON.parse(raw)}catch{return reply(400,{error:'Dados inválidos.'})}
 if(!isInput(input))return reply(400,{error:'Use apenas os campos de cenário disponíveis, sem dados pessoais.'});
 const quota=await fetch(url+'/rest/v1/rpc/gc_em_ai_take_quota',{method:'POST',headers:{Authorization:'Bearer '+service,apikey:service,'Content-Type':'application/json'},body:JSON.stringify({p_coach:user.id}),signal:AbortSignal.timeout(8000)});
 if(!quota.ok)return reply(503,{error:'Controle de utilização indisponível.'});
 if(await quota.json()!==true)return reply(429,{error:'Limite diário de consultas atingido.'});
 const scenario={tarefa:tasks[input.task],objetivo:goals[input.goal],nivel:levels[input.level],equipamento:equipment[input.equipment],foco:focuses[input.focus],dias:input.days,minutos:input.minutes,preferencia:styles[input.style||'balanced'],tecnicas:methodsPrefs[input.methodsPreference||'conservative']};
 const result=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},signal:AbortSignal.timeout(45000),body:JSON.stringify({model,store:false,max_output_tokens:1800,instructions:'Você é EM Coach, assistente educacional de treinamento resistido para profissional de educação física. Responda em português brasileiro, usando somente cenário genérico fornecido. Não invente dados, estudos ou referências. Use somente a síntese de evidências fornecida; não afirme que uma referência demonstra uma técnica específica quando não demonstra. Se evidência específica estiver ausente, diga isso. Não faça diagnóstico, prescrição clínica ou alimentar, nem recomendações de uso de substâncias. Não presuma aptidão ou ausência de contraindicações. Sugira opções conservadoras e justificativas, com critérios de revisão, limites e pontos que dependem de avaliação presencial. Não publique ou altere fichas. Seja conciso; até seis itens por seção. Toda saída é rascunho para revisão profissional.',input:JSON.stringify({scenario,evidencias:taskSources[input.task].map(id=>({id,resumo:sourceNotes[id as keyof typeof sourceNotes]})),metodologia:{versao:playbookVersion,convencao:conventions[input.task],regra:'Convenções de trabalho do aplicativo, não protocolo clínico validado. Não inventar dados de atletas nem atribuir evidência inexistente.'}}),text:{format:{type:'json_schema',name:'em_coach_review',strict:true,schema}}})});
 if(!result.ok)return reply(502,{error:'Serviço de IA indisponível. Nenhuma ficha foi alterada.'});
 const data=await result.json();if(data.status!=='completed'||!Array.isArray(data.output))return reply(502,{error:'Resposta incompleta da IA.'});
 const parts=data.output.flatMap((x:{content?:unknown[]})=>Array.isArray(x.content)?x.content:[]);
 if(parts.some((x:{type?:string})=>x.type==='refusal'))return reply(422,{error:'Não foi possível gerar uma sugestão para este cenário.'});
 const text=parts.filter((x:{type?:string})=>x.type==='output_text').map((x:{text?:string})=>x.text||'').join('');
 let output:unknown;try{output=JSON.parse(text)}catch{return reply(502,{error:'Resposta não validada.'})}
 if(!isOutput(output))return reply(502,{error:'Resposta não validada.'});
 return reply(200,{draft:output,methodology:playbookVersion,referenceIds:taskSources[input.task]});
 }catch{return reply(503,{error:'Consulta indisponível. Tente novamente mais tarde.'})}
});
