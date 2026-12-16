/* Shared intake: optional declarations, not medical diagnoses or treatment recommendations. */
export const medicationNames=['Mounjaro (tirzepatida)','Tirzepatida','Ozempic (semaglutida)','Wegovy (semaglutida)','Semaglutida','Rybelsus (comprimido)','Saxenda (liraglutida)','Victoza (liraglutida)','Liraglutida','Trulicity (dulaglutida)','Retatrutida (experimental)','Outro','Não sei o nome'];
const yesNo=['','Sim','Não','Não sei','Prefiro não informar'];
export const intakeFields={
 'Saúde':[
 ['Histórico familiar (opcional)','Há doenças na família que você considera importantes informar?',''],
 ['Acompanhamento médico atual','Está em acompanhamento médico atualmente?',''],
 ['Uso de canetas ou medicamentos para peso','Você usa alguma caneta ou medicamento para emagrecer ou controlar o peso?','Ex.: Mounjaro, Ozempic ou Wegovy.'],
 ['Nome da caneta ou medicamento','Qual medicamento você usa?','Informe apenas o uso atual, não é uma lista de indicações.'],
 ['Outro nome do medicamento','Qual o nome na embalagem ou receita?',''],
 ['Prescrição médica da caneta','Tem prescrição e acompanhamento médico?',''],
 ['Início do uso da caneta','Quando começou a usar?','Mês e ano, se souber.'],
 ['Apetite durante uso da caneta','Como está seu apetite desde que começou?',''],
 ['Sintomas durante uso da caneta','Percebeu algum desconforto ou mudança?','Ex.: enjoo, prisão de ventre, diarreia, azia. Dor abdominal intensa, vômitos persistentes, incapacidade de manter líquidos ou desmaio exigem atendimento urgente.'],
 ['Outros medicamentos e orientações','Há horários ou orientações médicas relevantes sobre os remédios que usa?','Não altere o tratamento por conta própria.']
 ],
 'Nutrição':[
 ['Exames recentes','Fez exames de sangue recentemente?','Não é necessário enviar laudos nesta ficha.'],
 ['Data do exame recente','Qual a data do exame mais recente?','Se souber.'],
 ['Exames avaliados por profissional','Os exames já foram avaliados por médico ou nutricionista?',''],
 ['Diagnóstico de deficiência informado','Algum profissional informou deficiência nutricional ou recomendou acompanhamento?','Informe somente o que lhe foi comunicado.'],
 ['Restrições confirmadas','Tem alguma alergia, intolerância ou restrição confirmada?',''],
 ['Orientações para evitar alimentos','Quais alimentos ou ingredientes recebeu orientação para evitar?','Inclua risco de contato cruzado se informado.'],
 ['Ciclo menstrual atual (opcional)','Como está seu ciclo menstrual atualmente?','Pode deixar em branco.'],
 ['Sintomas do ciclo (opcional)','Percebe mudanças de disposição, fome ou desconforto durante o ciclo?',''],
 ['Contraceptivo ou terapia hormonal (opcional)','Usa contraceptivo ou terapia hormonal?','Se quiser, informe o nome em Medicamentos.']
 ],
 'Sono':[
 ['Horários variáveis de sono','Seus horários de dormir e acordar variam muito?',''],
 ['Recuperação ao acordar','Como você costuma se sentir ao acordar?','']
 ],
 'Dieta':[
 ['Refeições fora de casa','Com que frequência come fora de casa?',''],
 ['Horário de treino habitual','Em que horário costuma treinar?',''],
 ['Dificuldade para comer o suficiente','Tem dificuldade de comer a quantidade habitual?',''],
 ['Organização das refeições','Prefere refeições rápidas, marmitas ou refeições preparadas na hora?',''],
 ['Orçamento alimentar semanal (R$)','Qual o orçamento aproximado para alimentação por semana? (Opcional)','Informe somente se desejar, em reais.']
 ],
 'Comportamento':[
 ['Relação com alimentação (opcional)','Há algo sobre sua relação com a comida que gostaria de compartilhar com o profissional?','Sem obrigação de responder.'],
 ['Preferência de acompanhamento','Como prefere receber orientações e acompanhar sua evolução?','']
 ]
};
export const medicationFields=new Set(['Medicamentos em uso','Uso de canetas ou medicamentos para peso','Nome da caneta ou medicamento','Outro nome do medicamento','Prescrição médica da caneta','Início do uso da caneta','Apetite durante uso da caneta','Sintomas durante uso da caneta','Outros medicamentos e orientações']);
export const examFields=new Set(['Exames e orientações nutricionais (opcional)','Exames recentes','Data do exame recente','Exames avaliados por profissional','Diagnóstico de deficiência informado']);
export const allergyFields=new Set(['Alergias e intolerâncias','Reações alimentares e gravidade relatada','Restrições alimentares e culturais','Restrições confirmadas','Orientações para evitar alimentos']);
export const femaleFields=new Set(['Ciclo menstrual e lactação (opcional)','Ciclo menstrual atual (opcional)','Sintomas do ciclo (opcional)','Contraceptivo ou terapia hormonal (opcional)']);
export function extendClinicalIntake(groups,plain){for(const [g,items] of Object.entries(intakeFields))for(const [key,label,hint] of items){if(!groups[g].includes(key))groups[g].push(key);plain[key]=[label,hint]}}
export function intakeOptions(q){if(['Acompanhamento médico atual','Uso de canetas ou medicamentos para peso','Prescrição médica da caneta','Exames recentes','Exames avaliados por profissional','Restrições confirmadas','Horários variáveis de sono','Dificuldade para comer o suficiente'].includes(q))return yesNo;if(q==='Nome da caneta ou medicamento')return ['',...medicationNames];if(q==='Apetite durante uso da caneta')return ['','Habitual','Reduzido','Muito reduzido','Aumentado','Não sei'];if(q==='Ciclo menstrual atual (opcional)')return ['','Regular','Irregular','Ausente','Menopausa','Não se aplica','Prefiro não informar'];if(q==='Recuperação ao acordar')return ['','Descansado(a)','Parcialmente descansado(a)','Cansado(a)','Varia muito'];return null}
export function intakeVisible(q,answers){const h=answers?.Saúde||{};if(q==='Outro nome do medicamento')return h['Uso de canetas ou medicamentos para peso']==='Sim'&&h['Nome da caneta ou medicamento']==='Outro';if(['Nome da caneta ou medicamento','Prescrição médica da caneta','Início do uso da caneta','Apetite durante uso da caneta','Sintomas durante uso da caneta'].includes(q))return h['Uso de canetas ou medicamentos para peso']==='Sim';return true}
export function updateIntakeAnswer(data,g,q,value){const group=data[g]??={};group[q]=value;if(g==='Saúde'&&q==='Uso de canetas ou medicamentos para peso'&&value!=='Sim'){for(const key of medicationFields)if(!['Medicamentos em uso','Uso de canetas ou medicamentos para peso','Outros medicamentos e orientações'].includes(key))delete group[key]}if(g==='Saúde'&&q==='Nome da caneta ou medicamento'&&value!=='Outro')delete group['Outro nome do medicamento'];}
export function intakeReview(answers={}){const h=answers.Saúde||{},n=answers.Nutrição||{},d=answers.Dieta||{},s=answers.Sono||{};const items=[];const add=(label,value)=>{if(typeof value==='string'&&value.trim())items.push({label,value:value.trim()})};const use=h['Uso de canetas ou medicamentos para peso'];add('Uso de caneta informado',use||'Não informado');if(use==='Sim'){add('Medicamento',h['Nome da caneta ou medicamento']==='Outro'?h['Outro nome do medicamento']:h['Nome da caneta ou medicamento']);add('Acompanhamento médico',h['Prescrição médica da caneta']);add('Apetite relatado',h['Apetite durante uso da caneta']);add('Sintomas relatados',h['Sintomas durante uso da caneta'])}add('Medicamentos em uso',h['Medicamentos em uso']);add('Alergias e intolerâncias',n['Alergias e intolerâncias']);add('Alimentos a evitar',n['Orientações para evitar alimentos']);add('Exames recentes',n['Exames recentes']);add('Deficiência informada por profissional',n['Diagnóstico de deficiência informado']);add('Horário habitual de treino',d['Horário de treino habitual']);add('Dificuldade de alimentação',d['Dificuldade para comer o suficiente']);add('Rotina de sono',s['Horários variáveis de sono']);return items}

export function medicationContext(answers={}){const h=answers.Saúde||{},yes=x=>x==='Sim'?'yes':x==='Não'?'no':'unknown',use=yes(h['Uso de canetas ou medicamentos para peso']),drugMap=['mounjaro','tirzepatida','ozempic','wegovy','semaglutida','rybelsus','saxenda','victoza','liraglutida','dulaglutida','retatrutida','other','unknown'];return {use,drug:use==='yes'?drugMap[medicationNames.indexOf(h['Nome da caneta ou medicamento'])]||'unknown':'',medical:use==='yes'?yes(h['Prescrição médica da caneta']):'unknown',appetite:use==='yes'?({'Habitual':'usual','Reduzido':'reduced','Muito reduzido':'very-low'}[h['Apetite durante uso da caneta']]||'unknown'):'unknown',other:use==='yes'&&h['Nome da caneta ou medicamento']==='Outro'?String(h['Outro nome do medicamento']||''):''}}
