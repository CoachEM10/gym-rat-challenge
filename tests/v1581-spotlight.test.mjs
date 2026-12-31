import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const stepsSource=read('training/tour-steps-v158.js'),steps=await import(data(stepsSource));
const source=read('training/spotlight-v158.js');
const m=await import(data(source.replace('./tour-steps-v158.js?v=16700',data(stepsSource)).replace('./welcome-v158.js?v=15800',data(read('training/welcome-v158.js')))));
test('nine narrated chapters reference the actual student Central and navigation',()=>{
 assert.equal(m.STEP_COUNT,9);assert.equal(steps.TOUR_STEPS[0].key,'central');
 const html=read('training/index.html');
 for(const s of steps.TOUR_STEPS){
  assert.ok(s.text.length>90);assert.match(s.src,/^\/training\/welcome-tour-[a-z]+-v158\.mp3\?v=15810$/);
  const mp3=readFileSync(new URL('../'+s.src.split('?')[0].slice(1),import.meta.url));assert.ok(mp3.length>10000&&mp3.length<300000);
  assert.ok(mp3.subarray(0,3).toString()==='ID3'||(mp3[0]===0xff&&(mp3[1]&0xe0)===0xe0));
  if(s.target.kind==='card')assert.ok(html.includes("'"+s.target.name+"'"));if(s.target.kind==='menu'||s.target.kind==='nav')assert.ok(html.includes("'"+s.target.name+"'"));
 }
 assert.match(html,/b\.dataset\.tourTarget=target/);assert.match(html,/installStudentTour\(\{user,coach,auth:db.auth,menu,nav,main,show\}\)/);
 assert.match(html,/spotlight-v158\.css\?v=16700/);assert.match(html,/Gym Club V189 · Premium/);
});
test('normal athlete sees initial guide once while the chosen test account repeats',async()=>{
 const u={id:'synthetic'};
 assert.equal(m.shouldStartTour({user:u,seen:false}),true);
 assert.equal(m.shouldStartTour({user:u,seen:true}),false);
 assert.equal(m.shouldStartTour({user:u,seen:true,repeat:true}),true);
 assert.equal(m.shouldStartTour({user:u,repeat:true,coach:true}),false);
 assert.equal(m.shouldStartTour({user:u,central:false}),false);
 assert.equal(m.shouldStartTour({repeat:true}),false);
 assert.match(steps.TEST_ACCOUNT_SHA256,/^[a-f0-9]{64}$/);
 const fakeCrypto={subtle:{digest:async()=>Uint8Array.from(steps.TEST_ACCOUNT_SHA256.match(/../g),v=>parseInt(v,16)).buffer}};
 assert.equal(await m.isRepeatTestAccount(u,fakeCrypto),true);
 assert.equal(await m.isRepeatTestAccount(u,{subtle:{digest:async()=>new Uint8Array(32).buffer}}),false);
 assert.equal(await m.isRepeatTestAccount(u,null),false);
});
test('spotlight follows real card/nav targets and gracefully handles missing targets',()=>{
 const card={dataset:{tourTarget:'Nutrição'}},other={dataset:{tourTarget:'Play'}},navButton={dataset:{tab:'Acompanhamento'}},hero={};
 const main={querySelector:s=>s==='.gc-hero-intro'?hero:null,querySelectorAll:()=>[other,card]},nav={querySelectorAll:()=>[navButton]};
 assert.equal(m.targetFromStep({target:{kind:'hero'}},{main,nav}),hero);
 assert.equal(m.targetFromStep({target:{kind:'card',name:'Nutrição'}},{main,nav}),card);
 assert.equal(m.targetFromStep({target:{kind:'menu',name:'Acompanhamento'}},{main,nav}),navButton);
 assert.equal(m.targetFromStep({target:{kind:'card',name:'Missing'}},{main,nav}),null);
});
test('spotlight rectangle is limited above the narration dock and within viewport/scroll ancestor',()=>{
 const rect={left:10,top:200,right:340,bottom:470,width:330,height:270};
 assert.deepEqual(m.clippedRect(rect,{width:360,height:700,dockTop:420}),{left:5,top:195,width:340,height:221});
 assert.deepEqual(m.clippedRect(rect,{width:360,height:700,dockTop:420,clip:{left:20,top:210,right:300,bottom:390}}),{left:20,top:210,width:280,height:180});
 assert.equal(m.clippedRect(rect,{width:360,height:700,dockTop:190}),null);
});
class FakeAudio{
 static all=[];
 constructor(src){this.src=src;this.paused=true;this.ended=false;this.currentTime=0;this.events=new Map();this.plays=0;FakeAudio.all.push(this)}
 addEventListener(k,f){this.events.set(k,f)}
 emit(k){this.events.get(k)?.()}
 play(){this.plays++;this.paused=false;this.ended=false;this.emit('play');return Promise.resolve()}
 pause(){this.paused=true;this.emit('pause')}
 removeAttribute(){this.src=''}
 load(){}
}
function fakeWin(Audio=FakeAudio){let id=0;const timers=new Map();return {Audio,setTimeout:fn=>{timers.set(++id,fn);return id},clearTimeout:i=>timers.delete(i),timers}}
const tick=()=>new Promise(r=>setImmediate(r));
test('per-step audio plays, pauses, ends and is stopped when leaving a chapter',async()=>{
 const win=fakeWin(),states=[];let ended=0,blocked=0;
 const a=m.makeTourAudio({src:'/one.mp3',win,onEnded:()=>ended++,onState:s=>states.push(s),onBlocked:()=>blocked++});
 a.play();await tick();const el=FakeAudio.all.at(-1);assert.equal(el.src,'/one.mp3');assert.equal(a.playing,true);
 a.pause();assert.equal(a.playing,false);a.play();await tick();assert.equal(el.plays,2);
 el.ended=true;el.emit('ended');assert.equal(ended,1);a.stop();el.emit('ended');assert.equal(ended,1);assert.equal(blocked,0);assert.equal(el.src,'');
});
test('blocked autoplay preserves manual fallback instead of skipping or retrying',async()=>{
 class Blocked extends FakeAudio{play(){this.plays++;return Promise.reject(Error('not allowed'))}}
 const win=fakeWin(Blocked);let blocked=0,ended=0;
 const a=m.makeTourAudio({src:'/one.mp3',win,onBlocked:()=>blocked++,onEnded:()=>ended++});
 a.play();await tick();assert.equal(blocked,1);assert.equal(ended,0);assert.equal(FakeAudio.all.at(-1).plays,1);a.stop();
});
test('dock anchors to lower edge, has real portrait, handles mute, skip, and reduced motion',()=>{
 const css=read('training/spotlight-v158.css');
 assert.match(css,/\.gc-tour-dock\{position:absolute;bottom:0/);
 assert.match(source,/maskUnits:'userSpaceOnUse'/);assert.match(source,/hole\(barCut,isMobile/);
 assert.match(css,/body\.gc-student-view\.gc-spotlight-active aside>#nav\{inset:auto 0 0!important;bottom:0!important/);
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(source,/Narração por IA/);
 assert.match(source,/inertNodes\.forEach/);assert.match(source,/afterAppEntrance/);assert.match(source,/if\(remember&&!preview&&!repeat\)/);
 assert.match(source,/win\.addEventListener\('pagehide',onPageHide/);assert.match(source,/Conhecer o Gym Club/);
 assert.match(source,/gc-app-intro-sound/);
});

test('compact guide preserves genuine recording support and every student route',()=>{
 for(const step of steps.TOUR_STEPS){assert.ok(step.short.length<90);assert.ok(step.path);assert.ok(step.route);assert.ok(step.mobileNav)}
 assert.deepEqual(m.narrationFor({src:'/ai.mp3'}),{src:'/ai.mp3',label:'Narração por IA · temporária'});
 assert.deepEqual(m.narrationFor({src:'/ai.mp3',originalSrc:'/coach.mp3'}),{src:'/coach.mp3',label:'Narração do treinador'});
 const b={dataset:{mobileTab:'Treinar'},getClientRects:()=>[{}]}, hidden={dataset:{tab:'Treinar'},getClientRects:()=>[]};
 const nav={querySelectorAll:()=>[b,hidden]};
 assert.equal(m.routeButton({mobileNav:'Treinar'},nav),b);
 assert.equal(m.targetFromStep(steps.TOUR_STEPS[1],{main:{},nav,mobile:true}),b);
});
test('bottom nav stays visible below compact guide and menu can use top dock',()=>{
 const dock={left:8,right:352,top:410,bottom:623};
 const nav={left:0,right:360,top:630,bottom:700,width:360,height:70};
 assert.deepEqual(m.clippedRect(nav,{width:360,height:700,dockRect:dock}),{left:2,top:625,width:356,height:73});
 const menuButton={left:30,right:330,top:450,bottom:503,width:300,height:53};
 assert.ok(m.clippedRect(menuButton,{width:360,height:700,dockRect:{left:8,right:352,top:8,bottom:235}}));
 assert.match(source,/options|tour:true/);assert.match(source,/demoButton/);assert.match(source,/overlay.dataset.dock/);
});
