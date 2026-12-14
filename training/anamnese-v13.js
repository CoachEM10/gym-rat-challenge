/* V13: shared anamnese additions and full report; no separate nutrition questionnaire. */
export const additions={
 Dieta:[
 ['Objetivo alimentar','O que você gostaria de melhorar na alimentação?','Ex.: organizar horários, ter mais disposição.'],
 ['Alimentos preferidos e rejeitados','Quais alimentos você prefere e quais evita por gosto?','Inclua preparações e texturas, se quiser.'],
 ['Recordatório alimentar de 24 horas','Conte o que comeu e bebeu nas últimas 24 horas.','Inclua horários e quantidades aproximadas, sem precisar pesar.'],
 ['Alimentação habitual em dias diferentes','Como muda sua alimentação em fins de semana, plantões, viagens ou descanso?',''],
 ['Fome e saciedade','Em quais horários sente mais fome? Como percebe a saciedade?',''],
 ['Histórico de dietas e experiências','Já seguiu algum planejamento alimentar? O que funcionou ou dificultou?',''],
 ['Acesso e orçamento alimentar (opcional)','Há alimentos difíceis de encontrar ou comprar?','Não é necessário informar renda.'],
 ['Preparo e armazenamento','Tem tempo e estrutura para cozinhar, transportar ou guardar refeições?','Ex.: geladeira e micro-ondas no trabalho.']
 ],
 Nutrição:[
 ['Restrições alimentares e culturais','Há alimentos que evita por razões culturais, religiosas ou outras?',''],
 ['Reações alimentares e gravidade relatada','Se relatou alergia ou intolerância, quais alimentos, reações e orientações recebeu?','Não é necessário testar alimentos.'],
 ['Funcionamento intestinal','Como é seu funcionamento intestinal?','Se desejar, relate frequência e desconfortos.'],
 ['Bebidas e hidratação na rotina','Que bebidas consome além de água? Como se hidrata durante o treino?',''],
 ['Tabagismo (opcional)','Utiliza tabaco ou produtos com nicotina?','Pode deixar em branco.'],
 ['Exames e orientações nutricionais (opcional)','Tem resultados de exames ou orientações profissionais relevantes que queira informar?','Não precisa enviar documentos nesta etapa.'],
 ['Ciclo menstrual e lactação (opcional)','Há informações sobre ciclo menstrual, menopausa ou lactação relevantes ao acompanhamento?','Responda apenas se quiser.']
 ]
};
export function extendAnam(groups,plain){for(const [group,items] of Object.entries(additions))for(const [key,label,hint] of items){if(!groups[group].includes(key))groups[group].push(key);plain[key]=[label,hint]}}
export function reportGroups(answers={}){return Object.entries(answers||{}).filter(([,v])=>v&&typeof v==='object'&&!Array.isArray(v)).map(([name,values])=>({name,items:Object.entries(values).map(([question,value])=>({question,value:value==null||String(value).trim()===''?'Não informado':String(value)}))}));}
export function attentionItems(answers={}){const out=[];for(const [g,k] of [['Nutrição','Alergias e intolerâncias'],['Nutrição','Reações alimentares e gravidade relatada'],['Nutrição','Restrições alimentares e culturais'],['Nutrição','Sintomas digestivos'],['Saúde','Medicamentos em uso'],['Saúde','Diagnósticos e condições relevantes'],['Saúde','Restrições médicas e orientações profissionais'],['Saúde','Gestação atual (opcional)'],['Nutrição','Ciclo menstrual e lactação (opcional)']]){const v=answers?.[g]?.[k];if(v!=null&&String(v).trim())out.push({question:k,value:String(v)})}return out}
export function renderFullReport(parent,{row,name,el,btn,buildReport,canExport=async()=>true}){
 parent.replaceChildren();if(!row){el('p','Nenhuma anamnese salva para importar.',parent);return}
 const date=new Date(row.created_at).toLocaleString('pt-BR');el('h3','Relatório integrado de anamnese',parent);el('p',name+' · '+date,parent);
 el('small','Fonte: anamnese original salva. Respostas declaradas; não constituem diagnóstico. Nenhum dado foi copiado para outro cadastro.',parent);
 const groups=reportGroups(row.answers),attention=attentionItems(row.answers),report=buildReport(row.answers);
 const alerts=el('details',null,parent);alerts.open=true;el('summary','Pontos de atenção · revisão profissional',alerts);if(!attention.length)el('p','Sem respostas registradas nestes campos; confirmar diretamente.',alerts);for(const x of attention){el('strong',x.question,alerts);el('p',x.value,alerts)}
 const metrics=el('details',null,parent);el('summary','Indicadores e prioridades do relatório científico',metrics);for(const c of report.cards){el('strong',c.name+' · '+c.value,metrics);el('p',c.status+' — '+c.detail,metrics)}for(const p of report.priorities)el('p',p,metrics);
 const all=el('details',null,parent);all.open=true;el('summary','Todas as respostas · '+groups.length+' seções',all);
 for(const g of groups){const d=el('details',null,all);d.open=g.name==='Dieta'||g.name==='Nutrição';el('summary',g.name,d);for(const x of g.items){el('strong',x.question,d);el('p',x.value,d)}}
 btn(parent,'Baixar relatório completo (PDF)',async()=>{if(!await canExport())throw Error('A autorização nutricional não está mais ativa.');if(!confirm('Exportar informações pessoais e de saúde? Guarde o arquivo de forma segura.'))return;const {jsPDF}=await import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/+esm');if(!await canExport())throw Error('A autorização nutricional não está mais ativa.');const pdf=new jsPDF();let y=18;function line(t,size=10){pdf.setFontSize(size);for(const l of pdf.splitTextToSize(String(t),180)){if(y>280){pdf.addPage();y=18}pdf.text(l,15,y);y+=size*.45+3}}
 pdf.setTextColor(120,63,73);line('EM SQUAD | GYM CLUB',18);pdf.setTextColor(30);line('Relatório integrado de anamnese',15);line(name+' · '+date);line('Confidencial — respostas declaradas, para revisão profissional.');for(const g of groups){line(g.name,13);for(const x of g.items){line(x.question,11);line(x.value)}}line('Indicadores para revisão',13);for(const c of report.cards)line(c.name+' · '+c.value+' — '+c.status+' — '+c.detail);for(const p of report.priorities)line(p);pdf.save('Gym-Club-anamnese-integrada.pdf')});
}
