/* Gym Club student onboarding: guide the real Central UI, not a screenshot.
 * No workouts, messages, records, or profile details are edited by the tour. */
import {TOUR_STEPS,TOUR_REVISION,TEST_ACCOUNT_SHA256} from './tour-steps-v158.js?v=15810';
import {WELCOME_AVATAR,afterAppEntrance,hasSeenWelcome,rememberWelcome,installWelcome as installCoachWelcome} from './welcome-v158.js?v=15800';
const CLIP_MAX_MS=35000;
export const STEP_COUNT=TOUR_STEPS.length;
export async function isRepeatTestAccount(user,cryptoObj=globalThis.crypto){
 if(!user?.id||!cryptoObj?.subtle)return false;
 try{
  const digest=await cryptoObj.subtle.digest('SHA-256',new TextEncoder().encode(String(user.id)));
  const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  return hash===TEST_ACCOUNT_SHA256;
 }catch{return false}
}
export function shouldStartTour({user,coach=false,repeat=false,seen=false,central=true}={}){
 return Boolean(user?.id&&!coach&&central&&(repeat||!seen));
}
export function targetFromStep(step,{main,nav}){
 const {kind,name}=step.target;
 if(kind==='hero')return main.querySelector('.gc-hero-intro')||main.querySelector('.gc-central-hero');
 if(kind==='card')return Array.from(main.querySelectorAll('[data-tour-target]')).find(el=>el.dataset.tourTarget===name)||null;
 return Array.from(nav.querySelectorAll('[data-tab]')).find(el=>el.dataset.tab===name)||null;
}
export function clippedRect(rect,{width,height,dockTop,clip=null,padding=5}){
 if(!rect||rect.width<=0||rect.height<=0)return null;
 const l=Math.max(2,rect.left-padding,clip?clip.left:0);
 const t=Math.max(2,rect.top-padding,clip?clip.top:0);
 const r=Math.min(width-2,rect.right+padding,clip?clip.right:width);
 const b=Math.min(height-2,dockTop-4,rect.bottom+padding,clip?clip.bottom:height);
 return r-l>=12&&b-t>=12?{left:l,top:t,width:r-l,height:b-t}:null;
}
export function makeTourAudio({src,win,onEnded=()=>{},onState=()=>{},onBlocked=()=>{}}){
 let audio,closed=false,pending=false,deadline=null;
 const clear=()=>{win.clearTimeout(deadline);deadline=null};
 const emit=v=>{if(!closed)onState(v)};
 function stop(){
  if(closed)return;closed=true;clear();
  if(audio){try{audio.pause();audio.removeAttribute('src');audio.load()}catch{}}
 }
 function play(){
  if(closed||pending)return;
  try{
   if(!audio){
    audio=new win.Audio(src);audio.preload='auto';audio.volume=.92;
    audio.addEventListener('play',()=>{emit('playing');clear();deadline=win.setTimeout(()=>{if(!closed){pause();onBlocked('Áudio interrompido. Continue pelo texto.')}},CLIP_MAX_MS)});
    audio.addEventListener('pause',()=>{clear();emit('paused')});
    audio.addEventListener('ended',()=>{if(!closed){clear();emit('ended');onEnded()}});
    audio.addEventListener('error',()=>{if(!closed){clear();emit('blocked');onBlocked('Áudio indisponível. Continue pelo texto.')}});
   }
   if(audio.ended)audio.currentTime=0;
   pending=true;
   Promise.resolve(audio.play()).catch(()=>{if(!closed){clear();emit('blocked');onBlocked('Toque em Ouvir para ativar o som.')}}).finally(()=>{pending=false});
  }catch{pending=false;emit('blocked');onBlocked('Áudio indisponível. Continue pelo texto.')}
 }
 function pause(){if(audio)try{audio.pause()}catch{}clear()}
 return {play,pause,stop,get playing(){return !!audio&&!audio.paused&&!audio.ended}};
}
function getStorage(win){try{return win.localStorage}catch{return null}}
function node(doc,tag,cls,text,parent){
 const e=doc.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;if(parent)parent.append(e);return e;
}
function button(doc,text,cls,handler,parent){
 const e=node(doc,'button',cls,text,parent);e.type='button';e.addEventListener('click',handler);return e;
}
function safeFocus(el){try{el?.focus({preventScroll:true})}catch{}}
function getClipAncestor(el,win){
 for(let a=el.parentElement;a&&a!==win.document.body;a=a.parentElement){
  const s=win.getComputedStyle(a);if(['auto','scroll','hidden','clip'].includes(s.overflowY)||['auto','scroll','hidden','clip'].includes(s.overflowX))return a.getBoundingClientRect();
 }
 return null;
}
export function openStudentTour({user,auth,main,nav,manual=false,repeat=false,doc=document,win=window,preview=false}={}){
 if((!preview&&!user?.id)||!main||!nav||!main.querySelector('.gc-central-hero'))return null;
 const existing=doc.getElementById('gc-student-tour');if(existing)return existing;
 const storage=getStorage(win);
 if(!manual&&!preview&&!repeat&&hasSeenWelcome(user,false,storage))return null;
 const activeBefore=doc.activeElement;
 const menu=nav.querySelector('.more-menu'),more=nav.querySelector('.more-toggle');
 const groups=Array.from(nav.querySelectorAll('.gc-nav-group'));
 const initial={expanded:nav.classList.contains('expanded'),open:groups.map(g=>g.open),moreAria:more?.getAttribute('aria-expanded'),search:menu?.querySelector('input[type=search]')?.value};
 const search=menu?.querySelector('input[type=search]');
 const appAside=nav.closest('aside'),inertNodes=[main,appAside].filter(Boolean).map(el=>[el,el.inert]);
 let index=0,controller=null,finished=false,playing=false,wantsSound=false,raf=0,settle=0,observePanel=null,highlightTarget=null;
 try{wantsSound=!preview&&storage?.getItem('gc-app-intro-sound')!=='0'&&!win.matchMedia('(prefers-reduced-motion: reduce)').matches&&!doc.hidden}catch{}
 const overlay=node(doc,'div','gc-student-tour',null,doc.body);overlay.id='gc-student-tour';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','gc-tour-title');overlay.setAttribute('aria-describedby','gc-tour-caption');
 const veil=node(doc,'div','gc-tour-veil',null,overlay);veil.setAttribute('aria-hidden','true');
 const spotlight=node(doc,'div','gc-tour-spotlight',null,overlay);spotlight.setAttribute('aria-hidden','true');spotlight.hidden=true;
 const dock=node(doc,'div','gc-tour-dock',null,overlay);
 const header=node(doc,'div','gc-tour-header',null,dock);
 const avatar=node(doc,'div','gc-tour-avatar',null,header),portrait=node(doc,'img','',null,avatar);
 portrait.src=WELCOME_AVATAR;portrait.alt='Treinador do Gym Club';portrait.decoding='async';
 const info=node(doc,'div','gc-tour-info',null,header);
 const label=node(doc,'div','gc-tour-byline','GYM CLUB · Guia de boas-vindas',info);
 const title=node(doc,'h2','gc-tour-title',null,info);title.id='gc-tour-title';title.tabIndex=-1;
 const stepCount=node(doc,'small','gc-tour-count',null,info);
 const skip=button(doc,'Pular','gc-tour-skip',()=>finish(),header);
 const progress=node(doc,'div','gc-tour-progress',null,dock);progress.setAttribute('aria-label','Etapas do guia');
 const dots=TOUR_STEPS.map((s,i)=>{const b=button(doc,'','gc-tour-dot',()=>select(i),progress);b.setAttribute('aria-label','Etapa '+(i+1)+': '+s.title);return b});
 const caption=node(doc,'p','gc-tour-caption',null,dock);caption.id='gc-tour-caption';caption.setAttribute('aria-live','polite');
 const controls=node(doc,'div','gc-tour-controls',null,dock);
 const back=button(doc,'Voltar','gc-tour-back',()=>select(index-1),controls);
 const listen=button(doc,'Ouvir','gc-tour-listen',toggleAudio,controls);
 const next=button(doc,'Continuar','gc-tour-next',()=>index===STEP_COUNT-1?finish():select(index+1),controls);
 const status=node(doc,'p','gc-tour-status','Narração por IA',dock);status.setAttribute('role','status');
 function clearScheduled(){if(raf)win.cancelAnimationFrame(raf);if(settle)win.clearTimeout(settle);raf=settle=0}
 function schedule(){
  if(finished)return;
  if(!raf)raf=win.requestAnimationFrame(()=>{raf=0;position()});
 }
 function position(){
  const height=Math.ceil(dock.getBoundingClientRect().height);
  if(doc.body.style.getPropertyValue('--gc-tour-dock-height')!==height+'px')doc.body.style.setProperty('--gc-tour-dock-height',height+'px');
  let rect=null;
  if(highlightTarget?.isConnected&&highlightTarget.getClientRects().length){
   rect=clippedRect(highlightTarget.getBoundingClientRect(),{width:win.innerWidth,height:win.innerHeight,dockTop:dock.getBoundingClientRect().top,clip:getClipAncestor(highlightTarget,win)});
  }
  spotlight.hidden=!rect;veil.hidden=!!rect;
  if(rect){Object.assign(spotlight.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'})}
 }
 function expandMenu(isOpen){
  nav.classList.toggle('expanded',isOpen);
  more?.setAttribute('aria-expanded',String(isOpen));
 }
 function showTarget(step){
  if(search?.value){search.value='';search.dispatchEvent(new win.Event('input',{bubbles:true}))}
  groups.forEach(g=>g.open=false);
  expandMenu(step.target.kind==='menu');
  highlightTarget=targetFromStep(step,{main,nav});
  if(step.target.kind==='menu'&&highlightTarget){
   const group=highlightTarget.closest('.gc-nav-group');if(group)group.open=true;
   // For anamnese/assessment, illuminate the real Minha saúde group so the two areas are visible.
   if(step.key==='saude'&&group&&group.getClientRects().length)highlightTarget=group;
  }
  clearScheduled();
  position();
  try{highlightTarget?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}catch{}
  schedule();
  settle=win.setTimeout(()=>{settle=0;try{highlightTarget?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}catch{}schedule()},110);
 }
 function paintAudio(state){
  playing=state==='playing';avatar.classList.toggle('speaking',playing);listen.textContent=playing?'Pausar':state==='paused'?'Retomar':'Ouvir';
  status.textContent='Narração por IA';listen.setAttribute('aria-label',playing?'Pausar narração':state==='paused'?'Retomar narração':'Ouvir narração');
 }
 function loadAudio(){
  controller?.stop();controller=null;paintAudio('ready');
  const step=TOUR_STEPS[index];
  controller=makeTourAudio({src:step.src,win,
   onState:paintAudio,
   onBlocked:message=>{wantsSound=false;paintAudio('blocked');status.textContent=message+' · Voz IA'},
   onEnded:()=>{
    if(finished)return;
    if(index===STEP_COUNT-1){wantsSound=false;listen.textContent='Ouvir novamente';status.textContent='Apresentação concluída · Voz IA';return}
    if(wantsSound)select(index+1);
   }});
  if(wantsSound)controller.play();
 }
 function select(i){
  if(finished||i<0||i>=STEP_COUNT)return;
  index=i;const step=TOUR_STEPS[i];title.textContent=step.title;stepCount.textContent='Etapa '+(i+1)+' de '+STEP_COUNT;caption.textContent=step.text;
  back.disabled=i===0;next.textContent=i===STEP_COUNT-1?'Começar a usar':'Continuar';
  dots.forEach((b,j)=>{b.setAttribute('aria-current',i===j?'step':'false');b.classList.toggle('done',j<i)});
  showTarget(step);loadAudio();
 }
 function toggleAudio(){
  if(controller?.playing||playing){wantsSound=false;controller?.pause();paintAudio('paused')}
  else{wantsSound=true;controller?.play()}
 }
 function onVisibility(){if(doc.hidden){wantsSound=false;controller?.pause();paintAudio('paused')}}
 function onKey(e){
  if(e.key==='Escape'){e.preventDefault();finish();return}
  if(e.key!=='Tab')return;
  const focusable=Array.from(dock.querySelectorAll('button:not([disabled])'));
  if(!focusable.length)return;
  const first=focusable[0],last=focusable.at(-1);
  if(e.shiftKey&&(doc.activeElement===first||!dock.contains(doc.activeElement))){e.preventDefault();safeFocus(last)}
  else if(!e.shiftKey&&(doc.activeElement===last||!dock.contains(doc.activeElement))){e.preventDefault();safeFocus(first)}
 }
 function finish({remember=true}={}){
  if(finished)return;finished=true;controller?.stop();clearScheduled();observePanel?.disconnect();
  win.removeEventListener('resize',schedule);doc.removeEventListener('scroll',schedule,true);doc.removeEventListener('visibilitychange',onVisibility);doc.removeEventListener('keydown',onKey,true);win.removeEventListener('pagehide',onPageHide);
  doc.body.classList.remove('gc-spotlight-active');doc.body.style.removeProperty('--gc-tour-dock-height');
  inertNodes.forEach(([el,previous])=>el.inert=previous);
  expandMenu(initial.expanded);if(more&&initial.moreAria!==null&&initial.moreAria!==undefined)more.setAttribute('aria-expanded',initial.moreAria);
  groups.forEach((g,i)=>g.open=initial.open[i]);
  if(search&&initial.search!==undefined&&search.value!==initial.search){search.value=initial.search;search.dispatchEvent(new win.Event('input',{bubbles:true}))}
  overlay.remove();safeFocus(activeBefore);
  if(remember&&!preview&&!repeat)void rememberWelcome(user,false,{storage,auth});
 }
 function onPageHide(){finish({remember:false})}
 doc.body.classList.add('gc-spotlight-active');inertNodes.forEach(([el])=>el.inert=true);
 win.addEventListener('resize',schedule);doc.addEventListener('scroll',schedule,true);doc.addEventListener('visibilitychange',onVisibility);doc.addEventListener('keydown',onKey,true);win.addEventListener('pagehide',onPageHide,{once:true});
 if(win.ResizeObserver){observePanel=new win.ResizeObserver(schedule);observePanel.observe(dock)}
 select(0);safeFocus(title);
 return overlay;
}
export function installStudentTour({user,coach,auth,menu,nav,main,show,doc=document,win=window}){
 if(coach)return installCoachWelcome({user,coach,auth,nav:menu,doc,win});
 const replay=button(doc,'Conhecer o Gym Club','gc-welcome-replay',async()=>{
  if(!main.querySelector('.gc-central-hero')){await show('Central');if(!main.querySelector('.gc-central-hero'))return}
  openStudentTour({user,auth,main,nav,manual:true,doc,win});
 },menu);
 // Authenticated test account gets the tour on every fresh Central entry.
 // The digest is a display preference, not an authorization or database policy.
 void isRepeatTestAccount(user,win.crypto).then(repeat=>{
  const central=!!main.querySelector('.gc-central-hero');
  if(shouldStartTour({user,coach,repeat,seen:hasSeenWelcome(user,false,getStorage(win)),central})){
   afterAppEntrance(()=>{if(main.querySelector('.gc-central-hero'))openStudentTour({user,auth,main,nav,repeat,doc,win})},win);
  }
 }).catch(()=>{});
 return replay;
}
