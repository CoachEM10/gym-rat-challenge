/* Presentation-only sections. Original stored keys stay intact for reports and nutrition. */
export function anamSections(groups,classification={}){
 const result=[];
 const take=(id,label,group,filter=()=>true)=>{const fields=(groups[group]||[]).filter(filter).map(question=>({group,question}));if(fields.length)result.push({id,label,fields})};
 const medication=q=>classification.medicationFields?.has(q)||q==='Medicamentos em uso';
 const exams=q=>classification.examFields?.has(q)||q==='Exames e orientações nutricionais (opcional)';
 const allergies=q=>classification.allergyFields?.has(q)||['Alergias e intolerâncias','Reações alimentares e gravidade relatada','Restrições alimentares e culturais'].includes(q);
 const female=q=>classification.femaleFields?.has(q)||q==='Ciclo menstrual e lactação (opcional)';
 take('Dados pessoais','Dados pessoais','Dados pessoais');
 const basic=['Peso (kg)','Altura (cm)'];const personal=result.find(x=>x.id==='Dados pessoais');if(personal){const metrics=basic.filter(q=>(groups.Medidas||[]).includes(q)).map(question=>({group:'Medidas',question}));const i=personal.fields.findIndex(f=>f.question==='Referência antropométrica (opcional)');personal.fields.splice(i<0?personal.fields.length:i+1,0,...metrics)}
 take('Saúde','Histórico de saúde','Saúde',q=>!medication(q));
 take('Medicamentos','Medicamentos','Saúde',medication);
 take('Exames','Exames','Nutrição',exams);
 take('Alergias','Alergias e restrições','Nutrição',allergies);
 const med=result.find(x=>x.id==='Medicamentos');if(med&&(groups.Nutrição||[]).includes('Suplementos e doses'))med.fields.push({group:'Nutrição',question:'Suplementos e doses'});
 take('Treino','Treino','Treino');
 take('Sono','Sono','Sono');
 take('Dieta','Alimentação','Dieta');
 take('Nutrição','Hábitos alimentares','Nutrição',q=>!exams(q)&&!allergies(q)&&!female(q)&&!(med&&q==='Suplementos e doses'));
 take('Ciclo','Saúde feminina','Nutrição',female);
 take('Medidas','Medidas corporais','Medidas',q=>!basic.includes(q)||!personal);
 take('Comportamento','Rotina','Comportamento');
 const used=new Set(result.flatMap(s=>s.fields.map(f=>JSON.stringify([f.group,f.question]))));
 for(const [group,questions] of Object.entries(groups)){const fields=questions.filter(q=>!used.has(JSON.stringify([group,q]))).map(question=>({group,question}));if(fields.length)result.push({id:'extra:'+group,label:group,fields})}
 return result;
}

/* Age in completed years at a calendar date, never inferred from a profile. */
export function ageAtDate(birth,reference){const parse=s=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s)))return null;const [y,m,d]=s.split('-').map(Number);const x=new Date(Date.UTC(y,m-1,d));return y>=1900&&x.getUTCFullYear()===y&&x.getUTCMonth()===m-1&&x.getUTCDate()===d?[y,m,d]:null};const a=parse(birth),b=parse(reference);if(!a||!b||birth>reference)return null;const years=b[0]-a[0]-Number(b[1]<a[1]||(b[1]===a[1]&&b[2]<a[2]));return years>=0&&years<=120?years:null}
