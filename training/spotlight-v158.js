/* Gym Club student onboarding: guide the real Central UI, not a screenshot.
 * No workouts, messages, records, or profile details are edited by the tour. */
import {TOUR_STEPS,TOUR_REVISION,TEST_ACCOUNT_SHA256} from './tour-steps-v158.js?v=16700';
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
export function routeButton(step,nav){
 if(!step.mobileNav)return null;
 if(step.mobileNav==='Mais')return nav.querySelector('.more-toggle');
 return Array.from(nav.querySelectorAll('button[data-mobile-tab],button[data-tab]')).find(el=>el.dataset.mobileTab===step.mobileNav&&el.getClientRects().length)
  ||Array.from(nav.querySelectorAll('button[data-tab]')).find(el=>el.dataset.tab===step.mobileNav&&el.getClientRects().length)||null;
}
export function narrationFor(step){return {src:step.originalSrc||step.src,label:step.originalSrc?'Narração do treinador':'Narração por IA · temporária'}}
export function targetFromStep(step,{main,nav,mobile=false}){
 const {kind,name}=step.target;
 if(mobile&&['treino','play','desafio'].includes(step.key)){const b=routeButton(step,nav);if(b)return b}
 if(kind==='hero')return main.querySelector('.gc-hero-intro')||main.querySelector('.gc-central-hero');
 if(kind==='card')return Array.from(main.querySelectorAll('[data-tour-target]')).find(el=>el.dataset.tourTarget===name)||null;
 return Array.from(nav.querySelectorAll('[data-tab]')).find(el=>el.dataset.tab===name)||null;
}
export function clippedRect(rect,{width,height,dockTop=height+4,dockRect=null,clip=null,padding=5}){
 if(!rect||rect.width<=0||rect.height<=0)return null;
 const l=Math.max(2,rect.left-padding,clip?clip.left:0);
 let t=Math.max(2,rect.top-padding,clip?clip.top:0);
 const r=Math.min(width-2,rect.right+padding,clip?clip.right:width);
 let b=Math.min(height-2,dockTop-4,rect.bottom+padding,clip?clip.bottom:height);
 if(dockRect&&l<dockRect.right&&r>dockRect.left&&t<dockRect.bottom&&b>dockRect.top){
  const above=Math.max(0,dockRect.top-4-t),below=Math.max(0,b-dockRect.bottom-4);
  if(above>=below)b=Math.min(b,dockRect.top-4);else t=Math.max(t,dockRect.bottom+4);
 }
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
export function openStudentTour({user,auth,main,nav,show=null,manual=false,repeat=false,doc=document,win=window,preview=false}={}){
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
 let index=0,controller=null,finished=false,playing=false,wantsSound=false,raf=0,settle=0,observePanel=null,highlightTarget=null,activeNav=null,demo=false,busy=false;
 try{wantsSound=!preview&&storage?.getItem('gc-app-intro-sound')!=='0'&&!win.matchMedia('(prefers-reduced-motion: reduce)').matches&&!doc.hidden}catch{}
 const overlay=node(doc,'div','gc-student-tour',null,doc.body);overlay.id='gc-student-tour';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','gc-tour-title');overlay.setAttribute('aria-describedby','gc-tour-caption');
 const veil=node(doc,'div','gc-tour-veil',null,overlay);veil.setAttribute('aria-hidden','true');
 // Two independent cutouts: the real target and the actual mobile navigation bar.
 const svgEl=(tag,attrs,parent)=>{const e=doc.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e};
 const svg=svgEl('svg',{width:'100%',height:'100%'},veil),defs=svgEl('defs',{},svg);
 const mask=svgEl('mask',{id:'gc-tour-mask',maskUnits:'userSpaceOnUse',x:0,y:0,width:'100%',height:'100%'},defs);
 svgEl('rect',{width:'100%',height:'100%',fill:'white'},mask);
 const cut=svgEl('rect',{fill:'black',rx:12,width:0,height:0},mask),barCut=svgEl('rect',{fill:'black',rx:8,width:0,height:0},mask);
 svgEl('rect',{width:'100%',height:'100%',fill:'#090909','fill-opacity':'.74',mask:'url(#gc-tour-mask)'},svg);
 const spotlight=button(doc,'','gc-tour-spotlight',()=>void showDemo(),overlay);spotlight.tabIndex=-1;spotlight.hidden=true;
 const dock=node(doc,'div','gc-tour-dock',null,overlay);
 const header=node(doc,'div','gc-tour-header',null,dock);
 const avatar=node(doc,'div','gc-tour-avatar',null,header),portrait=node(doc,'img','',null,avatar);
 portrait.src=WELCOME_AVATAR;portrait.alt='Treinador do Gym Club';portrait.decoding='async';
 const info=node(doc,'div','gc-tour-info',null,header);
 const label=node(doc,'div','gc-tour-byline','Guia do Gym Club',info);
 const title=node(doc,'h2','gc-tour-title',null,info);title.id='gc-tour-title';title.tabIndex=-1;
 const stepCount=node(doc,'small','gc-tour-count',null,info);
 const skip=button(doc,'Pular','gc-tour-skip',()=>finish(),header);
 const progress=node(doc,'div','gc-tour-progress',null,dock);progress.setAttribute('aria-label','Etapas do guia');
 const dots=TOUR_STEPS.map((s,i)=>{const b=button(doc,'','gc-tour-dot',()=>select(i),progress);b.setAttribute('aria-label','Etapa '+(i+1)+': '+s.title);return b});
 const caption=node(doc,'p','gc-tour-caption',null,dock);caption.id='gc-tour-caption';caption.setAttribute('aria-live','polite');
 const path=node(doc,'div','gc-tour-path',null,dock);
 const pathText=node(doc,'span','gc-tour-path-text',null,path);
 const demoButton=button(doc,'Ver aba','gc-tour-demo',()=>void showDemo(),path);
 const transcriptToggle=button(doc,'Ler texto completo','gc-tour-transcript-toggle',()=>{full.hidden=!full.hidden;transcriptToggle.setAttribute('aria-expanded',String(!full.hidden));transcriptToggle.textContent=full.hidden?'Ler texto completo':'Ocultar texto';schedule()},dock);
 transcriptToggle.setAttribute('aria-expanded','false');
 const full=node(doc,'p','gc-tour-transcript',null,dock);full.hidden=true;
 const controls=node(doc,'div','gc-tour-controls',null,dock);
 const back=button(doc,'Voltar','gc-tour-back',()=>select(index-1),controls);
 const listen=button(doc,'Ouvir','gc-tour-listen',toggleAudio,controls);
 const next=button(doc,'Continuar','gc-tour-next',()=>index===STEP_COUNT-1?finish():select(index+1),controls);
 const footer=node(doc,'div','gc-tour-footer',null,dock);
 const status=node(doc,'p','gc-tour-status','Narração por IA · temporária',footer);status.setAttribute('role','status');footer.append(transcriptToggle);
 function clearScheduled(){if(raf)win.cancelAnimationFrame(raf);if(settle)win.clearTimeout(settle);raf=settle=0}
 function schedule(){
  if(finished)return;
  if(!raf)raf=win.requestAnimationFrame(()=>{raf=0;position()});
 }
 function mobile(){return win.innerWidth<=850}
 function position(){
  const isMobile=mobile(),navBox=nav.getBoundingClientRect();
  const navHeight=isMobile?Math.ceil(navBox.height):0;
  const setVar=(k,v)=>{if(doc.body.style.getPropertyValue(k)!==v)doc.body.style.setProperty(k,v)};
  setVar('--gc-tour-nav-height',navHeight+'px');
  setVar('--gc-tour-dock-height',Math.ceil(dock.getBoundingClientRect().height)+'px');
  const dockRect=dock.getBoundingClientRect(),viewport={width:win.innerWidth,height:win.innerHeight,dockRect};
  let rect=null;
  if(highlightTarget?.isConnected&&highlightTarget.getClientRects().length){
   rect=clippedRect(highlightTarget.getBoundingClientRect(),{...viewport,clip:getClipAncestor(highlightTarget,win)});
  }
  function hole(el,r){for(const [k,v] of Object.entries(r?{x:r.left,y:r.top,width:r.width,height:r.height}:{width:0,height:0}))el.setAttribute(k,v)}
  hole(cut,rect);hole(barCut,isMobile?clippedRect(navBox,{...viewport,padding:2}):activeNav?.getClientRects().length?clippedRect(activeNav.getBoundingClientRect(),{...viewport,padding:2}):null);
  spotlight.hidden=!rect;
  if(rect)Object.assign(spotlight.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
 }
 function expandMenu(isOpen){
  nav.classList.toggle('expanded',isOpen);
  more?.setAttribute('aria-expanded',String(isOpen));
 }
 function showTarget(step){
  if(search?.value){search.value='';search.dispatchEvent(new win.Event('input',{bubbles:true}))}
  // Keep the real fixed bottom navigation uncovered. Move the guide up for menu chapters.
  overlay.dataset.dock=mobile()&&step.target.kind==='menu'&&!demo?'top':'bottom';
  groups.forEach(g=>g.open=false);
  expandMenu(!demo&&step.target.kind==='menu');
  activeNav?.classList.remove('gc-tour-route-active');
  activeNav=routeButton(step,nav);
  activeNav?.classList.add('gc-tour-route-active');
  highlightTarget=demo?(main.querySelector('h2')||main.querySelector('section')||main.firstElementChild):targetFromStep(step,{main,nav,mobile:mobile()});
  if(!demo&&step.target.kind==='menu'&&highlightTarget){
   const group=highlightTarget.closest('.gc-nav-group');if(group)group.open=true;
  }
  spotlight.setAttribute('aria-label',demo?'Voltar para o guia':'Ver '+step.title);
  spotlight.classList.toggle('gc-tour-tappable',!!show&&(step.route!=='Central'||demo));
  clearScheduled();position();
  const scroll=()=>{try{if(highlightTarget&&(!nav.contains(highlightTarget)||highlightTarget.closest('.more-menu')))highlightTarget?.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})}catch{}};
  scroll();schedule();
  settle=win.setTimeout(()=>{settle=0;scroll();schedule()},120);
 }
 function setBusy(value){
  busy=value;skip.disabled=value;back.disabled=value||index===0;next.disabled=value;demoButton.disabled=value;
  dots.forEach(b=>b.disabled=value);spotlight.disabled=value;
  demoButton.textContent=value?'Abrindo…':demo?'Voltar ao guia':'Explorar aba';
 }
 async function navigate(route){
  // A guide preview changes only the screen, not records or navigation history.
  await show(route,'Todos',null,{tab:route,filter:'Todos',selected:null},false,{tour:true});
 }
 async function showDemo(){
  if(finished||busy||!show||TOUR_STEPS[index].route==='Central')return;
  setBusy(true);
  try{
   const nextDemo=!demo;
   await navigate(nextDemo?TOUR_STEPS[index].route:'Central');
   if(finished)return;
   demo=nextDemo;showTarget(TOUR_STEPS[index]);
   pathText.textContent=demo?'Você está em: '+TOUR_STEPS[index].title:TOUR_STEPS[index].path;
  }catch{if(!finished)status.textContent='Não foi possível abrir a aba. Continue o guia.'}
  finally{if(!finished)setBusy(false)}
 }
 function paintAudio(state){
  playing=state==='playing';avatar.classList.toggle('speaking',playing);listen.textContent=playing?'Pausar':state==='paused'?'Retomar':'Ouvir';
  status.textContent=narrationFor(TOUR_STEPS[index]).label;listen.setAttribute('aria-label',playing?'Pausar narração':state==='paused'?'Retomar narração':'Ouvir narração');
 }
 function loadAudio(){
  controller?.stop();controller=null;paintAudio('ready');
  const step=TOUR_STEPS[index];
  controller=makeTourAudio({src:narrationFor(step).src,win,
   onState:paintAudio,
   onBlocked:message=>{wantsSound=false;paintAudio('blocked');status.textContent=message},
   onEnded:()=>{
    if(finished)return;
    if(index===STEP_COUNT-1){wantsSound=false;listen.textContent='Ouvir novamente';status.textContent='Apresentação concluída';return}
    if(wantsSound&&!busy&&!demo)void select(index+1);else if(demo)status.textContent='Continue quando estiver pronta(o).';
   }});
  if(wantsSound)controller.play();
 }
 async function select(i){
  if(finished||busy||i<0||i>=STEP_COUNT)return;
  if(demo){
   setBusy(true);controller?.stop();
   try{await navigate('Central');demo=false}catch{status.textContent='Não foi possível voltar à Central.';return}finally{if(!finished)setBusy(false)}
   if(finished)return;
  }
  index=i;const step=TOUR_STEPS[i];title.textContent=step.title;stepCount.textContent='Etapa '+(i+1)+' de '+STEP_COUNT;caption.textContent=step.short||step.text;
  pathText.textContent=step.path||step.title;full.textContent=step.text;full.hidden=true;transcriptToggle.textContent='Ler texto completo';transcriptToggle.setAttribute('aria-expanded','false');
  demoButton.hidden=!show||step.route==='Central'; demoButton.textContent='Explorar aba';
  back.disabled=i===0;next.textContent=i===STEP_COUNT-1?'Começar':'Continuar';
  dots.forEach((b,j)=>{b.setAttribute('aria-current',i===j?'step':'false');b.classList.toggle('done',j<i)});
  showTarget(step);loadAudio();
 }
 function toggleAudio(){
  if(controller?.playing||playing){wantsSound=false;controller?.pause();paintAudio('paused')}
  else{wantsSound=true;controller?.play()}
 }
 function onVisibility(){if(doc.hidden){wantsSound=false;controller?.pause();paintAudio('paused')}}
 function onKey(e){
  if(e.key==='Escape'){e.preventDefault();if(!busy)void finish();return}
  if(e.key!=='Tab')return;
  const focusable=Array.from(dock.querySelectorAll('button:not([disabled]):not([hidden])'));
  if(!focusable.length)return;
  const first=focusable[0],last=focusable.at(-1);
  if(e.shiftKey&&(doc.activeElement===first||!dock.contains(doc.activeElement))){e.preventDefault();safeFocus(last)}
  else if(!e.shiftKey&&(doc.activeElement===last||!dock.contains(doc.activeElement))){e.preventDefault();safeFocus(first)}
 }
 async function finish({remember=true}={}){
  if(finished||(busy&&remember))return;
  if(demo&&remember){setBusy(true);controller?.stop();try{await navigate('Central')}catch{}}
  finished=true;controller?.stop();clearScheduled();observePanel?.disconnect();
  win.removeEventListener('resize',schedule);doc.removeEventListener('scroll',schedule,true);doc.removeEventListener('visibilitychange',onVisibility);doc.removeEventListener('keydown',onKey,true);win.removeEventListener('pagehide',onPageHide);
  doc.body.classList.remove('gc-spotlight-active');doc.body.style.removeProperty('--gc-tour-dock-height');doc.body.style.removeProperty('--gc-tour-nav-height');activeNav?.classList.remove('gc-tour-route-active');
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
  openStudentTour({user,auth,main,nav,show,manual:true,doc,win});
 },menu);
 // Authenticated test account gets the tour on every fresh Central entry.
 // The digest is a display preference, not an authorization or database policy.
 void isRepeatTestAccount(user,win.crypto).then(repeat=>{
  const central=!!main.querySelector('.gc-central-hero');
  if(shouldStartTour({user,coach,repeat,seen:hasSeenWelcome(user,false,getStorage(win)),central})){
   afterAppEntrance(()=>{if(main.querySelector('.gc-central-hero'))openStudentTour({user,auth,main,nav,show,repeat,doc,win})},win);
  }
 }).catch(()=>{});
 return replay;
}
