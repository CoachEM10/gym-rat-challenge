const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const filled=value=>value!==null&&value!==undefined&&value!==''&&(!Array.isArray(value)||value.length>0);
export function answerText(value){if(Array.isArray(value))return value.map(answerText).join(', ');if(value&&typeof value==='object')return Object.entries(value).map(([k,v])=>k+': '+answerText(v)).join(' · ');return String(value??'Não informado')}
export function anamneseTrainingProfile(input){
 const a=input&&typeof input==='object'&&!Array.isArray(input)?input:{},tr=a.Treino||{},personal=a['Dados pessoais']||{},health=a['Saúde']||{};
 const groups=Object.entries(a).map(([section,answers])=>[section,answers&&typeof answers==='object'&&!Array.isArray(answers)?Object.entries(answers).filter(([,v])=>filled(v)):filled(answers)?[[section,answers]]:[]]);
 const days=['segunda','terca','quarta','quinta','sexta','sabado','domingo'].flatMap((day,i)=>new RegExp('\\b'+day+'\\b').test(norm(answerText(tr['Dias disponíveis'])))?[i]:[]);
 const f=norm(tr['Dias de musculação por semana (0 a 7)']).match(/^([2-6])(?:\s*dias?)?$/),explicit=f?+f[1]:null;
 const warnings=[];let frequency=days.length>=2&&days.length<=6?days.length:explicit;
 if(explicit&&days.length&&explicit!==days.length){warnings.push('A frequência e os dias disponíveis não coincidem. Confirme a agenda.');frequency=null;}
 const raw=norm(tr['Duração disponível por sessão']).match(/^(\d{1,3})\s*(?:min(?:utos?)?)?$/);const sessionMinutes=raw&&+raw[1]>=15&&+raw[1]<=120?+raw[1]:null;
 const experience=norm(tr['Experiência com musculação']);const level=/^(iniciante|nunca treinei)$/.test(experience)?1:experience==='intermediario'?2:experience==='avancado'?3:null;
 const objective=norm(personal['Objetivo principal']);const secondary=norm(personal['Objetivos secundários']);const priorityCandidates=[['glute',/\bgluteos?\b/],['quad',/\bquadriceps\b/],['post',/\bposteriores de coxa\b/],['back',/\bdorsais\b/],['shoulder',/\bombros\b/],['chest',/\bpeitoral\b/],['biceps',/\bbiceps\b/],['triceps',/\btriceps\b/],['calf',/\bpanturrilhas?\b/]].filter(([,r])=>r.test(objective+' '+secondary));const priority=priorityCandidates.length===1?priorityCandidates[0][0]:null;
 for(const [label,value] of [['Limitações',tr['Histórico de lesões e limitações']],['Desconforto',tr['Exercícios que causam desconforto']],['Restrições de saúde',health['Restrições médicas e orientações profissionais']],['Sintomas relatados',health['Dor no peito, desmaios ou falta de ar incomum']]])if(filled(value)&&!/^(nao|nenhum(a)?|sem restricoes|nunca|nao tenho)[.!]?$/.test(norm(answerText(value))))warnings.push(label+': '+answerText(value));
 const summary=[['Objetivo',personal['Objetivo principal']],['Experiência',tr['Experiência com musculação']],['Frequência',frequency?frequency+' dias/semana':null],['Duração',sessionMinutes?sessionMinutes+' min/sessão':null],['Disponibilidade',tr['Dias disponíveis']],['Equipamentos',tr['Equipamentos disponíveis']]].map(([k,v])=>[k,filled(v)?answerText(v):'Não informado']);
 return {frequency,sessionMinutes,level,days,priority,summary,groups,warnings};
}
