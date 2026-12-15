/* Presentation-only sections. Original stored keys stay intact for reports and nutrition. */
export function anamSections(groups){
 const result=[];
 const take=(id,label,group,filter=()=>true)=>{const fields=(groups[group]||[]).filter(filter).map(question=>({group,question}));if(fields.length)result.push({id,label,fields})};
 const medication=q=>q==='Medicamentos em uso';
 const exams=q=>q==='Exames e orientações nutricionais (opcional)';
 const allergies=q=>['Alergias e intolerâncias','Reações alimentares e gravidade relatada','Restrições alimentares e culturais'].includes(q);
 const female=q=>q==='Ciclo menstrual e lactação (opcional)';
 take('Dados pessoais','Dados pessoais','Dados pessoais');
 take('Saúde','Histórico de saúde','Saúde',q=>!medication(q));
 take('Medicamentos','Medicamentos','Saúde',medication);
 take('Exames','Exames','Nutrição',exams);
 take('Alergias','Alergias e restrições','Nutrição',allergies);
 take('Treino','Treino','Treino');
 take('Sono','Sono','Sono');
 take('Dieta','Alimentação','Dieta');
 take('Nutrição','Hábitos alimentares','Nutrição',q=>!exams(q)&&!allergies(q)&&!female(q));
 take('Ciclo','Saúde feminina','Nutrição',female);
 take('Medidas','Peso e medidas','Medidas');
 take('Comportamento','Rotina','Comportamento');
 const used=new Set(result.flatMap(s=>s.fields.map(f=>JSON.stringify([f.group,f.question]))));
 for(const [group,questions] of Object.entries(groups)){const fields=questions.filter(q=>!used.has(JSON.stringify([group,q]))).map(question=>({group,question}));if(fields.length)result.push({id:'extra:'+group,label:group,fields})}
 return result;
}
