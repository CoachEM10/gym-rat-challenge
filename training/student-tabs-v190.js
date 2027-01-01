/* Three persistent panels; switching does not remount exercise inputs or timers. */
let serial=0;
export function studentTabs(parent,{el,onChange}){
 const id='gc190-'+(++serial),root=el('div',null,parent);root.className='gc190-student-tabs';
 const bar=el('div',null,root);bar.className='gc190-tabs';bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Meu treino');
 const labels=[['workout','O treino do dia'],['cardio','Meu cárdio'],['notes','Observações gerais']];
 const panels={},buttons={};
 function select(key){if(!panels[key])return;for(const [k] of labels){const active=k===key;panels[k].hidden=!active;buttons[k].setAttribute('aria-selected',String(active));buttons[k].tabIndex=active?0:-1}onChange?.(key)}
 for(const [key,label] of labels){const b=el('button',label,bar);b.type='button';b.id=id+'-'+key;b.setAttribute('role','tab');b.setAttribute('aria-controls',id+'-panel-'+key);b.onclick=()=>select(key);buttons[key]=b}
 for(const [key] of labels){const panel=el('div',null,root);panel.id=id+'-panel-'+key;panel.className='gc190-panel';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',buttons[key].id);panels[key]=panel}
 for(const [i,[key]] of labels.entries())buttons[key].onkeydown=e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const k=labels[e.key==='Home'?0:e.key==='End'?2:(i+(e.key==='ArrowRight'?1:2))%3][0];select(k);buttons[k].focus()};
 select('workout');return {root,panels,select};
}
/* Shared read-only orientation for the student, including the trainer's entire written prescription. */
export function renderGeneralNotes(parent,{el,notes='',goal=''}){
 const section=el('div',null,parent);section.className='gc194-general-notes';
 el('h3','Bem-vinda ao programa!',section);
 el('p','Vamos treinar com consistência e atenção à execução de cada exercício.',section);
 el('h3','Orientações do treinador',section);
 const list=el('ul',null,section);
 for(const text of ['Siga a ordem dos exercícios e as orientações de cada série.','Respeite as repetições, as cargas indicadas e os intervalos de descanso.','Registre a carga e as repetições realizadas, marque cada série e finalize o treino ao concluir.','Siga a prescrição da aba Meu cárdio, quando houver.'])el('li',text,list);
 if(String(notes||'').trim()){el('h4','Instruções específicas do programa',section);el('p',String(notes).trim(),section).className='gc190-notes'}
 if(String(goal||'').trim()){el('h4','Orientação de hoje',section);el('p',String(goal).trim(),section).className='gc190-notes'}
 el('p','Em caso de dúvida sobre qualquer exercício, carga ou orientação do programa, consulte seu professor antes de continuar.',section).className='gc194-contact';
 return section;
}
export function validCardio(z){return !!z&&Array.isArray(z.seq)&&z.seq.length>0&&z.seq.every(n=>Number.isFinite(+n)&&+n>0)&&['warm','cool','rest'].every(k=>z[k]==null||Number.isFinite(+z[k])&&+z[k]>=0)}
export function cardioInstructions(z){
 if(!validCardio(z))return [];
 if(z.guide)return [];
 const lines=[];
 if(+z.warm>0)lines.push(['Aquecimento · '+z.warm+' min','Comece em ritmo leve e aumente gradualmente até o esforço prescrito.']);
 lines.push(['Parte principal',z.seq.length===1?'Mantenha o ritmo orientado durante '+duration(z.seq[0])+'.':'Realize os '+z.seq.length+' intervalos na ordem prescrita: '+z.seq.map(duration).join(' / ')+'.'+(+z.rest>0?' Entre esforços, recupere por '+duration(z.rest)+'.':'')]);
 if(+z.cool>0)lines.push(['Volta à calma · '+z.cool+' min','Reduza o ritmo gradualmente.']);
 return lines;
}
export const duration=seconds=>{const n=Math.max(0,Math.round(Number(seconds)||0));return (Math.floor(n/60)?Math.floor(n/60)+' min':'')+(n%60?(Math.floor(n/60)?' ':'')+n%60+' s':'')||'0 s'};
