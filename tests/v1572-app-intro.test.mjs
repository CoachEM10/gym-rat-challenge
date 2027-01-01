import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html');
const script=html.match(/<script>\s*\(function\(\)\{\s*const splash[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g,'');
function setup({muted=false,embedded=false,reduce=false,blocked=false,initialReady=false,hidden=false,hang=false}={}){
 let onMutation,now=0,next=0;const timers=new Map(),storage=new Map(),sounds=[];
 if(muted)storage.set('gc-app-intro-sound','0');
 const node=()=>({hidden:true,querySelector(s){return this.children?.[s]},classList:{add(v){this.value=v}},remove(){this.removed=true}});
 const actions=node(),caption=node(),listen=node(),mute=node(),skip=node(),status=node(),splash=node();
 actions.children={'[data-entry-listen]':listen,'[data-entry-mute]':mute,'[data-entry-skip]':skip};
 splash.children={'.gc-entry-actions':actions,'.gc-entry-caption':caption,'.gym-splash-status':status};
 const app={dataset:initialReady?{gcReady:'central'}:{},querySelector:()=>null,querySelectorAll:()=>[]};
 function advance(ms){const end=now+ms;for(;;){const t=[...timers].filter(([,v])=>v.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!t)break;timers.delete(t[0]);now=t[1].at;t[1].fn()}now=end}
 const docEvents=new Map(),winEvents=new Map();
 const document={hidden,getElementById:id=>id==='gym-splash'?splash:app,addEventListener:(t,f)=>docEvents.set(t,f),removeEventListener:t=>docEvents.delete(t)};
 const window={self:{},addEventListener:(t,f)=>winEvents.set(t,f),removeEventListener:t=>winEvents.delete(t)};window.top=embedded?{}:window.self;
 class Audio{constructor(src){this.src=src;sounds.push(this)}play(){this.played=true;if(hang)return new Promise(()=>{});return blocked&&sounds.length===1?Promise.reject(Error('blocked')):Promise.resolve()}pause(){this.paused=true}removeAttribute(){this.src=''}load(){}}
 vm.runInNewContext(script,{document,window,Audio,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},matchMedia:()=>({matches:reduce}),Date:{now:()=>now},setTimeout:(fn,ms)=>{const id=++next;timers.set(id,{fn,at:now+ms});return id},clearTimeout:id=>timers.delete(id),MutationObserver:class{constructor(f){onMutation=f}observe(){}disconnect(){}}});
 return {actions,caption,listen,mute,skip,splash,sounds,storage,advance,ready(){app.dataset.gcReady='central';onMutation()},hide(){document.hidden=true;docEvents.get('visibilitychange')?.()}};
}
const tick=()=>new Promise(r=>setImmediate(r));
test('the real app entrance starts the same voice once and waits for app readiness too',()=>{
 const h=setup();assert.equal(h.sounds.length,1);assert.equal(h.sounds[0].src,'/training/play-intro-v1571.mp3?v=15710');assert.equal(h.caption.hidden,false);
 h.ready();h.advance(1500);assert.equal(h.splash.removed,undefined);
 h.sounds[0].onended();h.advance(500);assert.equal(h.splash.removed,true);assert.equal(h.sounds[0].paused,true);assert.equal(h.sounds.length,1);
});
test('skip ends the recording immediately without uncovering an unready app',()=>{
 const h=setup();h.skip.onclick();assert.equal(h.sounds[0].paused,true);h.advance(2000);assert.equal(h.splash.removed,undefined);h.ready();h.advance(500);assert.equal(h.splash.removed,true);
});
test('autoplay rejected: manual play is offered; fallback closes without interaction',async()=>{
 const h=setup({blocked:true,initialReady:true});await tick();assert.equal(h.listen.hidden,false);h.advance(3200);assert.equal(h.splash.removed,true);assert.equal(h.sounds.length,1);
 const manual=setup({blocked:true,initialReady:true});await tick();manual.listen.onclick();assert.equal(manual.sounds.length,2);manual.advance(3000);assert.equal(manual.splash.removed,undefined);manual.sounds[1].onended();manual.advance(500);assert.equal(manual.splash.removed,true);
});
test('mute is device-local and muted, reduced-motion, hidden and embedded opens do not attempt playback',()=>{
 const h=setup({initialReady:true});h.mute.onclick();assert.equal(h.storage.get('gc-app-intro-sound'),'0');h.advance(1400);assert.equal(h.splash.removed,true);
 for(const opts of [{muted:true},{reduce:true},{embedded:true},{hidden:true}]){const x=setup({...opts,initialReady:true});assert.equal(x.sounds.length,0);x.advance(1400);assert.equal(x.splash.removed,true)}
});
test('backgrounding and an unresponsive recording have bounded playback',()=>{
 const h=setup({initialReady:true});h.hide();assert.equal(h.sounds[0].paused,true);
 const stalled=setup({hang:true,initialReady:true});stalled.advance(8500);assert.equal(stalled.sounds[0].paused,true);assert.equal(stalled.splash.removed,true);
});
test('settings allow the entrance sound to be re-enabled independently of Play',()=>{
 const settings=read('appearance.js');assert.match(settings,/Som da entrada do app/);assert.match(settings,/write\('gc-app-intro-sound',audioToggle.checked\?'1':'0'\)/);
 assert.match(html,/\/appearance\.js\?v=19600/);assert.match(read('training/index.html'),/\/appearance\.js\?v=19600/);
 assert.match(read('training/play-v151.js'),/gc-play-sound:/);assert.match(html,/Disciplina constrói lendas!/);
});
