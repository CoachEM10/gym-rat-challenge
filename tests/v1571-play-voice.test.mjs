import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const s=read('training/play-v151.js');
const m=await import('data:text/javascript;base64,'+Buffer.from(s).toString('base64'));
class FakeAudio{
 static instances=[];
 constructor(src){this.src=src;this.currentTime=0;this.events=new Map();this.pauses=0;this.plays=0;FakeAudio.instances.push(this)}
 addEventListener(t,fn){this.events.set(t,fn)}
 removeEventListener(t,fn){if(this.events.get(t)===fn)this.events.delete(t)}
 play(){this.plays++;return Promise.resolve()}
 pause(){this.pauses++}
 load(){}
 removeAttribute(k){if(k==='src')this.src=''}
 emit(t){this.events.get(t)?.()}
}
test('voice starts on the current gesture and plays the dedicated asset',()=>{
 let finished=0,blocked=0;const handle=m.playBrandCue({AudioCtor:FakeAudio,onEnded:()=>finished++,onBlocked:()=>blocked++});
 const a=FakeAudio.instances.at(-1);assert.equal(a.src,m.PLAY_VOICE_URL);assert.equal(a.plays,1);assert.equal(a.volume,.78);assert.equal(finished,0);
 a.emit('ended');assert.equal(finished,1);assert.equal(blocked,0);assert.equal(a.pauses,1);handle.stop();assert.equal(a.pauses,1);
});
test('autoplay rejection reports one fallback and never retries automatically',async()=>{
 class Restricted extends FakeAudio{play(){this.plays++;return Promise.reject(Error('NotAllowedError'))}}
 let blocked=0,ended=0;m.playBrandCue({AudioCtor:Restricted,onBlocked:()=>blocked++,onEnded:()=>ended++});
 await new Promise(r=>setImmediate(r));const a=FakeAudio.instances.at(-1);assert.equal(blocked,1);assert.equal(ended,0);assert.equal(a.plays,1);assert.equal(a.pauses,1);
});
test('skip or navigation stops immediately and ignores late playback failures',async()=>{
 let reject;class Pending extends FakeAudio{play(){this.plays++;return new Promise((_,r)=>{reject=r})}}
 let blocked=0,ended=0;const cue=m.playBrandCue({AudioCtor:Pending,onBlocked:()=>blocked++,onEnded:()=>ended++});cue.stop();reject(Error('late'));
 await new Promise(r=>setImmediate(r));assert.equal(blocked+ended,0);assert.equal(FakeAudio.instances.at(-1).pauses,1);
});
test('missing Audio constructor safely exposes fallback',async()=>{
 let blocked=0;m.playBrandCue({AudioCtor:null,onBlocked:()=>blocked++});await new Promise(r=>setImmediate(r));assert.equal(blocked,1);
});
test('explicit mute survives between accounts, with new account enabled at Play entry',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.equal(m.playSoundEnabled(storage,'a'),true);
 m.setPlaySound(storage,'a',false);assert.equal(m.playSoundEnabled(storage,'a'),false);assert.equal(m.playSoundEnabled(storage,'b'),true);
 assert.equal(m.playSoundEnabled(null,'a'),false);
});
test('original caption, manual replay, bounded opening and teardown are present',()=>{
 assert.equal(m.PLAY_VOICE_TEXT,'Vamos lá, meus atletas. Disciplina constrói lendas.');
 assert.ok(m.PLAY_VOICE_MAX_MS<=8000);assert.match(s,/Pular abertura/);assert.match(s,/Silenciar/);assert.match(s,/Ouvir abertura/);assert.match(s,/Ouvir vinheta/);assert.match(s,/prefers-reduced-motion: reduce/);
 assert.match(s,/if\(!root.isConnected\)stopVoice\(\)/);assert.match(s,/function reset\(\)\{stopVoice\(\)/);assert.match(s,/clearTimeout\(timeout\);stopVoice\(\);splash.remove\(\)/);
 const css=read('training/play-v151.css');assert.match(css,/play-intro-actions \[hidden\]/);assert.match(css,/play-intro-caption/);
});
test('opening recording exists in the repository as a compact MP3 asset',()=>{
 const data=readFileSync(new URL('../training/play-intro-v1571.mp3',import.meta.url));
 assert.ok(data.length>10000&&data.length<300000);
 assert.ok(data.subarray(0,3).toString()==='ID3'||(data[0]===0xff&&(data[1]&0xe0)===0xe0));
 assert.match(m.PLAY_VOICE_URL,/^\/training\/play-intro-v1571\.mp3\?v=15710$/);
});
