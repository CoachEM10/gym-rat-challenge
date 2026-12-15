/* EM 40: local scientific review tools; no network, automatic prescriptions or clinical scores. */
const n=v=>v===null||v===undefined||v===''?null:Number.isFinite(Number(v))?Number(v):null;
const rounded=v=>Math.round(v*100)/100;
const fmt=v=>v===null?'—':v.toLocaleString('pt-BR',{maximumFractionDigits:2});
const clock=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?Number(v.slice(0,2))*60+Number(v.slice(3)):null;
export function mealTimeline(meals,training,wake){
 const t=clock(training),w=clock(wake);if(t===null||w===null)throw Error('Informe horários válidos.');
 const offset=x=>(x-w+1440)%1440,train=offset(t);
 const rows=meals.map((m,i)=>{const c=clock(m.time);return {index:i,name:String(m.name||'Refeição'),time:m.time||'',delta:c===null?null:offset(c)-train}}).sort((a,b)=>(a.delta??Infinity)-(b.delta??Infinity));
 return {rows,missing:rows.filter(x=>x.delta===null).length};
}
export function energyAvailability({intake,exercise,ffm}){
 const a=n(intake),b=n(exercise),c=n(ffm);if(a===null||b===null||c===null||a<=0||a>15000||b<0||b>10000||c<=0||c>250)throw Error('Confira energia ingerida, gasto líquido do exercício e massa livre de gordura.');
 return rounded((a-b)/c);
}
export function nutrientCoverage(sums){return Object.entries(sums||{}).map(([key,v])=>({key,known:n(v?.known)??0,count:n(v?.count)??0,complete:v?.complete===true,value:n(v?.value)})).filter(x=>!x.complete).sort((a,b)=>a.known-b.known)}
export function volumeReview(analysis){
 return {unmapped:[...(analysis.unclassified||[])],unscheduled:[...(analysis.unscheduled||[])],rows:(analysis.rows||[]).map(r=>({name:r.name,direct:r.direct,secondary:r.secondary,weighted:rounded(r.direct+r.secondary),frequency:r.frequency,indirectOnly:r.direct===0&&r.secondary>0})),overlaps:(analysis.warnings||[]).length};
}
export function executionReview(sessions){
 let planned=0,performed=0,compared=0,missing=0,extras=0,unknown=0;
 for(const r of sessions){const expected=n(r.performance?.prescribedValidSets),sets=Array.isArray(r.sets)?r.sets:[];const work=sets.filter(s=>s&&s.kind!=='cardio'&&s.seriesType==='valid'&&n(s.kg)!==null&&+s.kg>=0&&n(s.reps)!==null&&+s.reps>0);
 const unclassified=sets.filter(s=>s&&s.kind!=='cardio'&&!s.seriesType).length;unknown+=unclassified;extras+=work.filter(s=>s.extra===true).length;
 const invalidWork=sets.some(s=>s&&s.kind!=='cardio'&&s.seriesType==='valid'&&(n(s.kg)===null||+s.kg<0||n(s.reps)===null||+s.reps<=0));
 if(expected===null||!Number.isInteger(expected)||expected<0||!Array.isArray(r.sets)||unclassified||invalidWork||work.some(s=>s.extra!==true&&s.extra!==false&&s.extra!==undefined)){missing++;continue;}
 planned+=expected;performed+=work.filter(s=>!s.extra).length;compared++;
 }return {planned,performed,compared,missing,extras,unknown};
}
export function renderVolumeReview(parent,{el,analysis}){
 const v=volumeReview(analysis),box=el('details',null,parent);el('summary','EM Science · qualidade da distribuição muscular',box);
 for(const r of v.rows)el('p',r.name+' · '+fmt(r.direct)+' diretas / '+fmt(r.secondary)+' indiretas ponderadas · '+r.frequency+' dias'+(r.indirectOnly?' · sem série direta mapeada':''),box);
 el('p',v.unmapped.length+' classificações ausentes · '+v.unscheduled.length+' itens sem dia na semana · '+v.overlaps+' sobreposições entre dias.',box);
 el('small','Schoenfeld et al. (IUSCA 2021): interprete volume, frequência, recuperação e prioridade em conjunto. Contagem ponderada não mede ativação, nem impõe meta universal.',box);
 return box;
}
export function renderNutritionReview(parent,{el,btn,field,authorized,getMeals,getTotals}){
 const panel=el('details',null,parent);panel.className='gc-simple-module';el('summary','EM Metabolism · crononutrição e qualidade dos dados',panel);
 el('small','Ferramenta de conferência de refeições planejadas. Nenhum horário ou valor é prescrito automaticamente.',panel);
 const wake=field(panel,'Início da rotina / despertar','time','07:00'),train=field(panel,'Início do treino','time','18:00'),result=el('div',null,panel);
 btn(panel,'Revisar horários e nutrientes',()=>{result.replaceChildren();const meals=getMeals(),timeline=mealTimeline(meals,train.value,wake.value);if(!meals.length){el('p','Adicione refeições para revisar.',result);return;}for(const x of timeline.rows)el('p',x.name+' · '+(x.delta===null?'horário ausente':x.time+' · '+(x.delta===0?'no início do treino':fmt(Math.abs(x.delta))+' min '+(x.delta<0?'antes':'depois')+' do início do treino')),result);el('small','Dia contado a partir do despertar; não é uma janela anabólica obrigatória.',result);
 const incomplete=nutrientCoverage(getTotals());el('p',incomplete.length+' nutrientes com informação incompleta.',result);for(const x of incomplete)el('small',x.key+': '+x.known+'/'+x.count+' ingredientes informados; ausência não equivale a zero.',result);});
 if(authorized){const d=el('details',null,panel);el('summary','Disponibilidade energética · estimativa profissional',d);el('small','COI 2023: cálculo educacional, não é diagnóstico de REDs. Use ingestão e gasto líquido do exercício do mesmo dia e massa livre de gordura válida. Não usa limiares automáticos.',d);const a=field(d,'Energia ingerida (kcal)','number'),b=field(d,'Gasto líquido de exercício (kcal)','number'),c=field(d,'Massa livre de gordura (kg)','number'),o=el('p','',d);btn(d,'Calcular estimativa',()=>{o.textContent='';o.textContent=fmt(energyAvailability({intake:a.value,exercise:b.value,ffm:c.value}))+' kcal/kg MLG/dia · estimativa, revisar incertezas.';});for(const f of [a,b,c])f.oninput=()=>o.textContent='';}
 return {clear:()=>result.replaceChildren()};
}
export function renderExecutionReview(parent,{el,sessions}){
 const v=executionReview(sessions),box=el('details',null,parent);el('summary','EM Performance · execução comparável',box);el('p',v.compared+' sessões comparáveis · '+v.missing+' sem snapshot ou classificação suficiente.',box);if(v.compared)el('p',v.performed+' séries de trabalho registradas / '+v.planned+' previstas nas sessões comparáveis.',box);el('p',v.extras+' séries extras explicitamente marcadas · '+v.unknown+' séries sem classificação.',box);el('small','Não mede adesão global: sessões não registradas não entram no denominador. Não atribui alterações à alimentação ou recuperação.',box);
 return box;
}
