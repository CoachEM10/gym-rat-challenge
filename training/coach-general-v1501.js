/* Ferramentas gerais do treinador. Sem vínculo com cadastro ou prescrição. */
export function packGeneralModel(title,meals){
 title=String(title??'').trim();if(!title||title.length>80)throw Error('Informe um nome genérico de até 80 caracteres.');
 if(!Array.isArray(meals)||!meals.length||meals.length>12)throw Error('Inclua de 1 a 12 refeições.');
 const names=['Café da manhã','Lanche da manhã','Almoço','Lanche da tarde','Jantar','Ceia'];
 let count=0;const parsed=meals.map((m,i)=>{
   if(!Array.isArray(m.items)||!m.items.length||m.items.length>30)throw Error('Confira os alimentos de cada refeição.');
   count+=m.items.length;if(count>120)throw Error('Máximo de 120 ingredientes por modelo.');
   return {name:names.find(n=>n===m.name)||'Refeição '+(i+1),items:m.items.map(it=>{
     const id=it.food?.id,grams=Number(it.grams);
     if(typeof id!=='string'||!id||id.length>100||!Number.isFinite(grams)||grams<=0||grams>10000)throw Error('Ingrediente ou quantidade inválida.');
     return {id,grams,locked:!!it.locked};
   })};
 });
 return {title,meals:parsed};
}
export function restoreGeneralModel(model,catalog){
 if(!model||!Array.isArray(model.meals))throw Error('Modelo inválido.');
 const items=model.meals.map(m=>({name:m.name,items:(m.items||[]).map(it=>({food:catalog.find(f=>f.id===it.id),grams:it.grams,locked:it.locked}))}));
 const packed=packGeneralModel(model.title,items);
 return packed.meals.map(m=>({name:m.name,time:'',instructions:'',items:m.items.map(it=>({food:structuredClone(catalog.find(f=>f.id===it.id)),grams:it.grams,unit:'g',amount:it.grams,locked:it.locked,alternatives:[]}))}));
}
export function renderCoachGeneralTools(parent,{el,btn,field,userId,getMeals,getFoods,replaceMeals,canReplace,navigateTo,modelPanel,energy}){
 const section=el('details',null,parent);section.className='gc-simple-module gc-coach-general-tools';el('summary','Ferramentas do treinador',section);
 const intro=el('small','Modelos gerais, receitas, cálculos e comparações. Estes recursos não publicam dieta individual nem usam a ficha do aluno.',section);
 const jump=el('div',null,section);jump.className='gc-nutrition-quicklinks';btn(jump,'Modelos de alimentação',()=>navigateTo(modelPanel));btn(jump,'Calculadora de gasto energético',()=>navigateTo(energy));
 const library=el('details',null,section);el('summary','Meus modelos gerais',library);el('small','Biblioteca privada deste navegador. Não salve nomes de alunos, horários pessoais, diagnósticos ou orientações individuais.',library);
 const title=field(library,'Nome genérico do modelo','text');title.maxLength=80;title.setAttribute('aria-label','Nome genérico do modelo');
 const key='gc150.general-models:'+userId;let models=[];try{const stored=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(stored))models=stored.slice(0,30)}catch{}
 const list=el('div',null,library),status=el('small','',library);status.setAttribute('role','status');
 function save(next){try{localStorage.setItem(key,JSON.stringify(next));models=next;draw()}catch{throw Error('Não foi possível salvar neste navegador. Verifique o armazenamento local.')}}
 function draw(){list.replaceChildren();if(!models.length)el('small','Nenhum modelo geral salvo.',list);models.forEach((m,i)=>{
   const card=el('article',null,list);el('strong',String(m.title||'Modelo'),card);el('small',(m.meals?.length||0)+' refeições',card);
   btn(card,'Carregar modelo geral',()=>{if(!canReplace())return;const next=restoreGeneralModel(m,getFoods());replaceMeals(next);status.textContent='Modelo geral carregado.'});
   btn(card,'Remover modelo geral',()=>{if(confirm('Remover este modelo da biblioteca local?'))save(models.filter((_,j)=>j!==i))});
 })}
 btn(library,'Salvar modelo geral atual',()=>{const packed=packGeneralModel(title.value,getMeals());if(!confirm('Salvar como modelo geral, sem vínculo com aluno?'))return;save([packed,...models.filter(m=>m.title!==packed.title)].slice(0,30));status.textContent='Modelo geral salvo neste navegador.'});draw();
 return section;
}
// Pure reference arithmetic, reusing the existing portion optimizer. The output is
// a general model, not a prescription; exact energy is kept while macros are estimates.
export function fitGeneralMacros(meals,energy,targets,{scale,fit,total,terms=[]}){
 const base=scale(meals,energy);
 if(!targets)return {meals:base,note:''};
 try{
  const result=fit(base,targets,{change:25,terms});
  const adjusted=scale(result.meals,energy);
  const before=base.flatMap(m=>m.items),after=adjusted.flatMap(m=>m.items);
  if(before.length!==after.length)throw Error('Ingredientes incompatíveis.');
  // Both endpoints have equal energy. Interpolate to keep each adjustable
  // portion within 25% of the energy-scaled base, respecting locked quantities.
  let mix=1;
  before.forEach((a,i)=>{const b=after[i];if(a.locked&&Math.abs(b.grams-a.grams)>1e-7)throw Error('Quantidade fixada alterada.');if(!a.locked&&Math.abs(b.grams-a.grams)>a.grams*.25)mix=Math.min(mix,a.grams*.25/Math.abs(b.grams-a.grams));});
  let index=0;const next=base.map(m=>({...m,items:m.items.map(a=>{const b=after[index++];if(a.locked)return structuredClone(a);const grams=a.grams+(b.grams-a.grams)*mix,ratio=grams/a.grams;return {...a,grams,amount:a.amount==null?null:a.amount*ratio,alternatives:[]}})}));
  const score=rows=>{const sum=total(rows.flatMap(m=>m.items));return ['carbs','protein','fat'].reduce((n,k)=>{if(!sum[k]?.complete)throw Error('Dados incompletos.');return n+((sum[k].value-targets[k])/Math.max(targets[k],10))**2},0)};
  return score(next)+1e-10<score(base)?{meals:next,note:'Porções aproximadas à distribuição; confira os totais reais.'}:{meals:base,note:'A composição atual não permite aproximar mais os macros dentro do limite de ajuste.'};
 }catch{return {meals:base,note:'Não foi possível aproximar os macros com os alimentos disponíveis. Confira os totais reais e ajuste os ingredientes.'}}
}
export function renderGeneralMacroEditor(parent,{el,btn,field,getEnergy,getTotals,onChange,onApply,macroSharesToGrams,rebalanceMacroShares,normalizeMacroShares,format}){
 const macro=el('details',null,parent);macro.className='gc-simple-module gc-diet-macro-goals gc-general-model-macros';macro.open=true;el('summary','Distribuição de macronutrientes',macro);
 el('small','Ajuste os três macros com a energia de referência escolhida acima. As proporções iniciais são apenas ilustrativas até você escolher a distribuição ou um modelo.',macro);
 const wrap=el('div',null,macro);wrap.className='gc-macro-pie-wrap';const pie=el('div',null,wrap);pie.className='gc-macro-pie';pie.setAttribute('role','img');const center=el('div',null,pie);center.className='gc-macro-pie-center';el('strong','100%',center);const energyText=el('small','— kcal',center);
 const grid=el('div',null,macro);grid.className='gc-macro-sliders';const colors=['#81424F','#C9A66B','#6D9188'],labels=['Carboidratos','Proteínas','Lipídios'],keys=['carbs','protein','fat'],factors=[4,4,9];let shares=[34,33,33],manual=false,chosen=false;
 const controls=labels.map((label,i)=>{
  const row=el('div',null,grid);row.className='gc-macro-slider-row';row.style.setProperty('--macro-color',colors[i]);const top=el('div',null,row);top.className='gc-macro-slider-top';const l=el('label',label,top),pct=el('strong','',top);
  const slider=el('input',null,row);slider.type='range';slider.min='1';slider.max='98';slider.step='.1';slider.id='gc-general-macro-'+i;l.htmlFor=slider.id;
  const info=el('div',null,row);info.className='gc-macro-slider-info';info.style.flexWrap='wrap';const grams=field(info,label+' (g)','number');grams.setAttribute('aria-label',label+' (g)');grams.min='0';grams.max='1000';grams.step='any';grams.style.width='7rem';const kcal=el('span','— kcal',info);
  function change(percent){const next=rebalanceMacroShares(shares,i,percent);if(next){shares=next;manual=true;chosen=true;onChange?.()}render()}
  slider.oninput=()=>change(Number(slider.value));
  grams.onchange=()=>{const e=Number(getEnergy()),v=Number(grams.value);if(!grams.value.trim()||!Number.isFinite(v)||v<0||e<=0||v*factors[i]>e){render();return}change(v*factors[i]/e*100)};
  return {slider,pct,grams,kcal};
 });
 const status=el('p','',macro);status.className='gc-macro-distribution-status';status.setAttribute('role','status');
 const apply=btn(macro,'Ajustar porções do modelo',()=>{if(!targets())throw Error('Escolha uma energia e ajuste a distribuição primeiro.');onApply(targets())});apply.className='gc-nutrition-primary';
 function targets(){return chosen?macroSharesToGrams(getEnergy(),shares):null}
 function setFromTotals(sum){if(manual)return;const v=keys.map((k,i)=>sum?.[k]?.complete?sum[k].value*factors[i]:NaN);const p=normalizeMacroShares(v);if(p&&p.every(x=>x>=1&&x<=98)){shares=p;chosen=true}render()}
 function render(){const result=macroSharesToGrams(getEnergy(),shares),p1=shares[0],p2=p1+shares[1];pie.style.background='conic-gradient('+colors[0]+' 0 '+p1+'%, '+colors[1]+' '+p1+'% '+p2+'%, '+colors[2]+' '+p2+'% 100%)';pie.setAttribute('aria-label',labels.map((l,i)=>l+': '+format(shares[i],1)+'%').join('; '));energyText.textContent=result?format(result.kcal,0)+' kcal':'— kcal';controls.forEach((c,i)=>{c.slider.value=String(shares[i]);c.pct.textContent=format(shares[i],1)+'%';c.grams.value=result?String(result[keys[i]]):'';c.kcal.textContent=result?format(result[keys[i]]*factors[i],1)+' kcal':'— kcal';c.grams.disabled=!result;c.slider.disabled=!result;c.slider.setAttribute('aria-valuetext',format(shares[i],1)+'%')});
  const sum=getTotals?.();status.textContent=!result?'Selecione a energia de referência.':!chosen?'Proporções ilustrativas. Ajuste uma das barras para escolher a distribuição.':sum?.kcal?.complete?'Referência: '+format(result.kcal,0)+' kcal · refeições: '+format(sum.kcal.value,1)+' kcal. Os nutrientes reais aparecem no resumo.':'Referência mantida em '+format(result.kcal,0)+' kcal; selecione um modelo para carregar as refeições.';apply.disabled=!targets()||!sum?.kcal?.complete;
 }
 render();return {element:macro,refresh:render,targets,setFromTotals,reset:()=>{manual=false;chosen=false;shares=[34,33,33];render()}};
}
