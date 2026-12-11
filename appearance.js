/* Gym Club 9.2 — device-local, per-account appearance */
(function(){
'use strict';
const root=document.documentElement, allowed=['light','dark','system'], mq=window.matchMedia('(prefers-color-scheme: dark)');
const base='gym-club.appearance.v1';
let account='', preference='dark';
function key(){return account?base+':'+account:base}
function read(k){try{let v=localStorage.getItem(k);return allowed.includes(v)?v:null}catch{return null}}
function write(k,v){try{localStorage.setItem(k,v)}catch{}}
function apply(){let theme=preference==='system'?(mq.matches?'dark':'light'):preference;root.dataset.gcTheme=theme;root.dataset.gcPreference=preference;let meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=theme==='dark'?'#090909':'#F7F4EF';document.querySelectorAll('[data-gc-appearance] input[type=radio]').forEach(n=>n.checked=n.value===preference);document.querySelectorAll('[data-gc-current]').forEach(n=>n.textContent=theme==='dark'?'Tema ativo: escuro':'Tema ativo: claro')}
function set(value){if(!allowed.includes(value))return;preference=value;write(key(),value);write(base,value);apply()}
function setAccount(id){account=typeof id==='string'?id:'';preference=read(key())||'dark';apply()}
function open(){let dialog=document.getElementById('gc-appearance-dialog');if(dialog){if(!dialog.open)dialog.showModal();apply();return}dialog=document.createElement('dialog');dialog.id='gc-appearance-dialog';dialog.setAttribute('aria-labelledby','gc-appearance-title');dialog.dataset.gcAppearance='';const title=document.createElement('h2');title.id='gc-appearance-title';title.textContent='Aparência';dialog.append(title);const intro=document.createElement('p');intro.textContent='Escolha o tema do Gym Club. A mudança é imediata.';dialog.append(intro);
for(const [value,icon,label,detail] of [['light','☀','Modo claro','Off-white, Marsala e champanhe'],['dark','☾','Modo escuro','Preto, Marsala e champanhe · padrão'],['system','◐','Acompanhar sistema','Segue automaticamente o tema do celular ou computador']]){let item=document.createElement('label');item.className='gc-appearance-option';let radio=document.createElement('input');radio.type='radio';radio.name='gc-appearance';radio.value=value;radio.checked=preference===value;radio.addEventListener('change',()=>{if(radio.checked)set(value)});let symbol=document.createElement('span');symbol.className='gc-appearance-symbol';symbol.setAttribute('aria-hidden','true');symbol.textContent=icon;let body=document.createElement('span');let strong=document.createElement('strong');strong.textContent=label;let small=document.createElement('small');small.textContent=detail;body.append(strong,small);item.append(radio,symbol,body);dialog.append(item)}
let current=document.createElement('small');current.dataset.gcCurrent='';dialog.append(current);let note=document.createElement('small');note.textContent='Preferência salva neste navegador ou dispositivo.';dialog.append(note);let close=document.createElement('button');close.type='button';close.className='gc-appearance-close';close.textContent='Concluir';close.onclick=()=>dialog.close();dialog.append(close);document.body.append(dialog);dialog.showModal();apply()}
preference=read(base)||'dark';apply();
if(mq.addEventListener)mq.addEventListener('change',()=>{if(preference==='system')apply()});else mq.addListener(()=>{if(preference==='system')apply()});
window.addEventListener('storage',e=>{if(e.key===key()||e.key===base||e.key===null){preference=read(key())||'dark';apply()}});
window.GymClubAppearance=Object.freeze({open,set,setAccount,get:()=>preference});
})();