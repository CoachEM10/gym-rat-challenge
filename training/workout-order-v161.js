/* V16.1: swap complete workout cards with mouse, touch or keyboard. */
export function swapTarget(source,target,letters){return source!==target&&letters.includes(source)&&letters.includes(target)?target:null}
export function renderWorkoutOrder(parent,{el,btn,letters,label,onSwap,onEdit}){
 const box=el('section',null,parent);box.className='gc161-order';
 el('h3','Divisão e ordem dos treinos',box);el('small','Toque na seta para escolher a ênfase. Arraste o ícone ou toque em dois treinos para trocar as posições.',box);
 const status=el('p','',box);status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const rows=el('div',null,box);rows.className='gc161-order-rows';let selected=null,drag=null;
 function clear(){for(const row of rows.children){row.classList.remove('gc161-source','gc161-target');row.querySelector('button').setAttribute('aria-pressed','false')}selected=null}
 function choose(letter){if(drag)return;if(selected===letter){clear();status.textContent='Seleção cancelada.';return}if(selected){const source=selected;clear();apply(source,letter);return}selected=letter;for(const row of rows.children){const yes=row.dataset.letter===letter;row.classList.toggle('gc161-source',yes);row.querySelector('button').setAttribute('aria-pressed',String(yes))}status.textContent='Agora selecione o treino que deve trocar com '+letter+'.'}
 function apply(source,target){const dest=swapTarget(source,target,letters);if(!dest)return;try{onSwap(source,dest)}catch(e){status.textContent=e.message;clear()}}
 function hit(x,y){const row=document.elementFromPoint(x,y)?.closest('.gc161-order-row');return row&&rows.contains(row)?row.dataset.letter:null}
 function mark(target){for(const row of rows.children)row.classList.toggle('gc161-target',row.dataset.letter===target&&target!==drag?.source)}
 for(const letter of letters){
  const row=el('div',null,rows);row.className='gc161-order-row';row.dataset.letter=letter;
  const select=el('button',label(letter),row);select.type='button';select.className='gc161-select';select.setAttribute('aria-pressed','false');select.setAttribute('aria-label','Selecionar treino '+label(letter)+' para troca');select.onclick=()=>choose(letter);
  if(onEdit){const edit=btn(row,'▾',()=>{clear();return onEdit(letter)});edit.className='gc163-focus';edit.title='Alterar divisão do treino '+letter;edit.setAttribute('aria-label',edit.title)}
  const handle=el('span','⠿',row);handle.className='gc161-handle';handle.setAttribute('aria-hidden','true');handle.title='Arrastar treino '+letter;
  handle.addEventListener('pointerdown',ev=>{if(!ev.isPrimary||ev.button!==0||drag)return;ev.preventDefault();clear();drag={source:letter,id:ev.pointerId,x:ev.clientX,y:ev.clientY,moved:false};handle.setPointerCapture(ev.pointerId);row.classList.add('gc161-source');status.textContent='Arraste '+letter+' até o treino desejado.'});
  handle.addEventListener('pointermove',ev=>{if(drag?.id!==ev.pointerId)return;if(Math.hypot(ev.clientX-drag.x,ev.clientY-drag.y)>7)drag.moved=true;if(drag.moved)mark(hit(ev.clientX,ev.clientY))});
  function finish(ev,cancel=false){if(drag?.id!==ev.pointerId)return;const state=drag;const target=cancel?null:hit(ev.clientX,ev.clientY);drag=null;clear();if(handle.hasPointerCapture(ev.pointerId))handle.releasePointerCapture(ev.pointerId);if(cancel){status.textContent='Troca cancelada.';return}if(!state.moved){choose(state.source);return}if(swapTarget(state.source,target,letters))apply(state.source,target);else status.textContent='Nenhum treino trocado.'}
  handle.addEventListener('pointerup',ev=>finish(ev));handle.addEventListener('pointercancel',ev=>finish(ev,true));handle.addEventListener('lostpointercapture',ev=>finish(ev,true));
 }
 btn(box,'Cancelar seleção',()=>{if(!drag){clear();status.textContent='Seleção cancelada.'}});
 return box;
}
