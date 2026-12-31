/* Immediate, local exercise selection for the shared add-to-workout dialog. */
const normalize=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
export function matchExerciseOptions(catalog,query){
 const q=normalize(query),words=q.split(/\s+/).filter(Boolean);
 return catalog.filter(x=>x.id!=null&&x.name&&words.every(w=>normalize([x.name,x.muscle,x.equipment].join(' ')).includes(w)))
  .sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'pt-BR'));
 function rank(x){const name=normalize(x.name);return name===q?0:name.startsWith(q)?1:name.includes(q)?2:3}
}
export function renderExerciseSearch(parent,{el,field,catalog,initial=null}){
 const root=el('div',null,parent);root.className='gc186-exercise-search';
 const input=field(root,'Buscar por exercício ou músculo','search');input.placeholder='Ex.: agachamento, glúteos';input.autocomplete='off';
 const status=el('small','',root);status.className='gc186-search-status';status.setAttribute('role','status');
 const results=el('div',null,root);results.className='gc186-search-results';results.setAttribute('role','group');results.setAttribute('aria-label','Exercícios encontrados');
 let selected=null,limit=40,matches=[];
 function choose(x){
  selected=x;input.value=x.name;results.hidden=true;results.replaceChildren();
  status.textContent='Selecionado: '+x.name;input.focus({preventScroll:true});
 }
 function draw(){
  matches=matchExerciseOptions(catalog,input.value);results.replaceChildren();results.hidden=!matches.length;
  status.textContent=matches.length?matches.length+' exercício(s) encontrado(s) · toque para selecionar':'Nenhum exercício encontrado.';
  for(const x of matches.slice(0,limit)){
   const b=el('button',null,results);b.type='button';b.className='gc186-search-option';
   el('strong',x.name,b);const info=[x.muscle,x.equipment].filter(Boolean).join(' · ');if(info)el('small',info,b);
   b.addEventListener('click',()=>choose(x));
  }
  if(matches.length>limit){const more=el('button','Mostrar mais exercícios',results);more.type='button';more.className='gc186-search-more';more.addEventListener('click',()=>{limit+=40;draw();results.children[Math.max(0,limit-40)]?.focus()})}
  results.scrollTop=0;
 }
 input.addEventListener('input',()=>{selected=null;limit=40;draw()});
 input.addEventListener('keydown',event=>{
  if(!results.hidden&&matches.length&&['ArrowDown','Enter'].includes(event.key)){event.preventDefault();if(event.key==='Enter')choose(matches[0]);else results.querySelector('button')?.focus()}
 });
 results.addEventListener('keydown',event=>{
  if(!['ArrowDown','ArrowUp'].includes(event.key))return;
  event.preventDefault();const buttons=[...results.querySelectorAll('button')],i=buttons.indexOf(event.target);
  if(event.key==='ArrowUp'&&i===0)input.focus();else buttons[i+(event.key==='ArrowDown'?1:-1)]?.focus();
 });
 const existing=initial&&catalog.find(x=>x.id===initial.id);
 if(existing)choose(existing);else draw();
 return {input,get value(){return selected?.id??''}};
}
