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
export function renderCoachGeneralTools(parent,{el,btn,field,userId,getMeals,getFoods,replaceMeals,canReplace,macroSharesToGrams,rebalanceMacroShares,format,navigateTo,modelPanel,energy}){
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
 const macro=el('details',null,section);el('summary','Simulador de macronutrientes',macro);el('small','Simulação aritmética independente. Informe uma energia hipotética e ajuste as três proporções. Não define metas individuais ou altera cardápios.',macro);
 const kcal=field(macro,'Energia hipotética (kcal)','number');kcal.setAttribute('aria-label','Energia hipotética (kcal)');kcal.min='1';kcal.max='10000';kcal.step='any';
 const wrap=el('div',null,macro);wrap.className='gc-macro-pie-wrap';const pie=el('div',null,wrap);pie.className='gc-macro-pie';pie.setAttribute('role','img');const center=el('div',null,pie);center.className='gc-macro-pie-center';el('strong','100%',center);const energyText=el('small','— kcal',center);
 const grid=el('div',null,macro);grid.className='gc-macro-sliders';const colors=['#81424F','#C9A66B','#6D9188'],labels=['Carboidratos','Proteínas','Lipídios'],keys=['carbs','protein','fat'];let shares=[34,33,33];const controls=labels.map((label,i)=>{
  const row=el('div',null,grid);row.className='gc-macro-slider-row';row.style.setProperty('--macro-color',colors[i]);const top=el('div',null,row);top.className='gc-macro-slider-top';const l=el('label',label,top),pct=el('strong','',top);const slider=el('input',null,row);slider.type='range';slider.min='1';slider.max='98';slider.step='.1';slider.id='gc-general-macro-'+i;l.htmlFor=slider.id;const grams=el('small','— g',row);
  slider.oninput=()=>{const next=rebalanceMacroShares(shares,i,Number(slider.value));if(next)shares=next;render()};return {slider,pct,grams};
 });
 function render(){const result=macroSharesToGrams(kcal.value,shares),p1=shares[0],p2=p1+shares[1];pie.style.background='conic-gradient('+colors[0]+' 0 '+p1+'%, '+colors[1]+' '+p1+'% '+p2+'%, '+colors[2]+' '+p2+'% 100%)';pie.setAttribute('aria-label',labels.map((l,i)=>l+': '+format(shares[i],1)+'%').join('; '));energyText.textContent=result?format(result.kcal,0)+' kcal':'— kcal';controls.forEach((c,i)=>{c.slider.value=String(shares[i]);c.pct.textContent=format(shares[i],1)+'%';c.grams.textContent=result?format(result[keys[i]],1)+' g':'— g';c.slider.setAttribute('aria-valuetext',format(shares[i],1)+'%')})}
 kcal.oninput=render;render();return section;
}
