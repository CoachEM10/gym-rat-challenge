/* Free deterministic consultation: no fetch, model, API, athlete data or automatic publishing. */
const tasks=['program','progression','review','deload','biomechanics','methods','recovery'];
const goals={hypertrophy:'hipertrofia',strength:'força',general:'condicionamento geral'};
const levels={beginner:'iniciante',intermediate:'intermediário',advanced:'avançado'};
const focuses={general:'corpo inteiro',lower:'inferiores',glutes:'glúteos',upper:'superiores',back:'dorsais e upper back',shoulders:'ombros',quads:'quadríceps',hamstrings:'posteriores de coxa'};
const equipment={gym:'academia completa',limited:'equipamentos limitados',home:'em casa'};
const has=(o,k)=>Object.hasOwn(o,k);
export function localConsultation(x){
 if(!x||!tasks.includes(x.task)||!has(goals,x.goal)||!has(levels,x.level)||!has(focuses,x.focus)||!has(equipment,x.equipment)||!Number.isInteger(x.days)||x.days<2||x.days>6||!Number.isInteger(x.minutes)||x.minutes<20||x.minutes>120)throw Error('Confira as opções do cenário.');
 const summary='Cenário genérico: '+goals[x.goal]+' · '+levels[x.level]+' · '+focuses[x.focus]+' · '+x.days+' dias de '+x.minutes+' min · '+equipment[x.equipment]+'.';
 const proposal=[],review=[],limitations=['Roteiro por regras, não IA generativa nem prescrição individual.','Ajuste após avaliação profissional, técnica, equipamento e resposta ao treino.'];
 const p=(...a)=>proposal.push(...a),r=(...a)=>review.push(...a);
 switch(x.task){
 case 'program':{
  const split={2:['Corpo inteiro A','Corpo inteiro B'],3:['Corpo inteiro A','Corpo inteiro B','Corpo inteiro C'],4:['Inferiores A','Superiores A','Inferiores B','Superiores B'],5:['Inferiores A','Superiores A','Inferiores B','Superiores B','Sessão de prioridade'],6:['Inferiores A','Superiores A','Sessão de prioridade A','Inferiores B','Superiores B','Sessão de prioridade B']}[x.days];
  p('Exemplo de distribuição, não calendário obrigatório: '+split.join(' / ')+'.','Prioridade: '+focuses[x.focus]+'. Distribua a ênfase nas sessões compatíveis e preserve recuperação.','Separe aquecimento, preparação e séries de trabalho.');
  if(x.minutes<=30)p('Priorize poucos movimentos e intervalos suficientes; não encurte descanso só para caber no tempo.');
  if(x.level==='beginner')p('Priorize movimentos que possam ser aprendidos com controle; evite intensificações inicialmente.');
  if(x.goal==='strength')p('Dê prioridade à prática dos movimentos de interesse e a descansos adequados; ajuste cargas após avaliação.');
  if(x.goal==='general')p('Combine padrões de movimento adequados à rotina; não use a divisão como meta rígida.');
  if(x.equipment!=='gym')r('Confirme os equipamentos disponíveis; o motor editável de academia não deve ser aplicado automaticamente.');
  r('Confira a duração, a distribuição semanal e a tolerância ao estímulo.','Schoenfeld et al. (IUSCA 2021): considere volume, frequência e descanso em conjunto, sem metas universais.');break;}
 case 'progression':p('Compare séries de trabalho do mesmo exercício, técnica, faixa de repetições e RIR.','Ao atingir o topo da faixa com RIR adequado, avalie o menor incremento disponível; se ainda estiver na faixa, avalie aumentar repetições.','Se os registros não forem comparáveis, não conclua que houve estagnação.');r('Revisar amplitude, equipamento, esforço e recuperação. Nenhuma carga é alterada.');break;
 case 'review':p('Confira frequência prevista e registros concluídos.','Revise séries válidas, volume direto e indireto, RIR e intervalos.','Verifique coerência entre prioridade muscular e distribuição semanal.');r('Ausência de registro não prova ausência de treino.','Schoenfeld et al. (2017, 2019): volume e frequência devem ser interpretados em conjunto; mais séries não significam benefício ilimitado.');break;
 case 'deload':p('Revise objetivo do bloco, desempenho e recuperação relatada.','Considere reduzir séries, carga ou proximidade da falha conforme o contexto, sem percentual obrigatório.');r('Reavalie a resposta antes de retomar a progressão.');break;
 case 'biomechanics':p('Compare padrão de movimento, estabilidade externa, amplitude tolerada e equipamento.','Consulte EM Lab para comparar movimentos cadastrados.','A contribuição muscular indireta ponderada é uma convenção de planejamento, não medição de ativação.');r('Confirme a adequação de cada alternativa; músculos semelhantes não garantem equivalência.','Pelland et al. (2026): contagem fracionada é uma aproximação de volume, não uma medida de ativação.');break;
 case 'methods':p('Back-off, drop-set, rest-pause, cluster, bi-set, tri-set e Muscle Round têm objetivos e custos de fadiga diferentes.','Priorize séries tradicionais e só avalie técnicas avançadas quando houver justificativa.');if(x.level==='beginner')r('Evite métodos complexos como padrão para iniciantes.');r('Não exija falha muscular nem acumule técnicas por rotina.');break;
 case 'recovery':p('Revise sono, disposição, recuperação relatada e desempenho comparável.','Se houver piora, investigue contexto e considere revisão do estímulo, sem inferir causa clínica.');r('Dor ou sintomas relevantes exigem avaliação adequada antes de progressão.');break;
 }
 if(x.style==='volume')r('Revise volume semanal direto e indireto; não imponha uma meta universal.');
 if(x.methodsPreference==='optional'&&x.task==='methods')r('Compare a técnica escolhida com séries tradicionais e sua viabilidade na sessão.');
 return {summary,proposal,review,limitations};
}
