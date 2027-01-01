import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {nextPendingSeries,restSeconds,restClock,createRestAlert,resolveSeriesRest,boxingGongSamples} from '../training/workout-flow-v191.js';
const read=p=>readFileSync(p,'utf8');
const row=(exerciseIndex,series,checked=false)=>({exerciseIndex,series,done:{checked}});
test('all divisions, exercise changes, gaps and extra series use the next actual incomplete row',()=>{
 for(const letters of ['A','AB','ABC','ABCD','ABCDE','ABCDEF']){
  for(const d of letters){const a=row(0,1,true),b=row(0,2),c=row(0,3),e=row(2,1),f=row(2,2),rs=[e,c,a,b,f];assert.equal(nextPendingSeries(rs,a),b,d);b.done.checked=true;assert.equal(nextPendingSeries(rs,b),c);c.done.checked=true;assert.equal(nextPendingSeries(rs,c),e);e.done.checked=true;assert.equal(nextPendingSeries(rs,e),f);f.done.checked=true;assert.equal(nextPendingSeries(rs,f),null);a.done.checked=false;assert.equal(nextPendingSeries(rs,f),a)}
 }
});
test('countdown uses wall time and can reach zero after background time',()=>{
 assert.equal(restSeconds(60000,0),60);assert.equal(restSeconds(60000,59999),1);assert.equal(restSeconds(60000,61000),0);assert.equal(restClock(65),'01:05');assert.equal(restClock(0),'00:00');
});
test('boxing gong is an original bounded metallic double strike with fading tail',()=>{
 for(const rate of [44100,48000]){
  const wave=boxingGongSamples(rate);assert.equal(wave.length,Math.ceil(rate*1.85));assert.ok(wave.every(Number.isFinite));
  const peak=wave.reduce((n,v)=>Math.max(n,Math.abs(v)),0);assert.ok(peak>.64&&peak<.66);
  const rms=(a,b)=>Math.sqrt(wave.slice(Math.floor(rate*a),Math.floor(rate*b)).reduce((n,v)=>n+v*v,0)/Math.floor(rate*(b-a)));
  assert.ok(rms(.24,.29)>rms(.17,.22));assert.ok(rms(1.75,1.84)<rms(.05,.14)*.1);
  assert.equal(wave[0],0);assert.ok(Math.abs(wave.at(-1))<.001);
 }
});
test('shared gong plays once per signal, reuses the buffer, and vibrates if supported',()=>{
 const old=globalThis.window,oldNav=Object.getOwnPropertyDescriptor(globalThis,'navigator');let starts=0,vibrates=0,closed=0,buffers=0,stops=0;
 class Audio{state='running';sampleRate=44100;destination={};resume(){return Promise.resolve()}close(){closed++;return Promise.resolve()}createBuffer(n,length,rate){buffers++;assert.equal(n,1);assert.equal(rate,44100);const data=new Float32Array(length);return {getChannelData:()=>data}}createBufferSource(){return {connect(){},disconnect(){},start(){starts++},stop(){stops++}}}}
 try{globalThis.window={AudioContext:Audio};Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vibrate(){vibrates++}}});const a=createRestAlert();a.unlock();a.signal();a.signal();a.close();assert.equal(starts,2);assert.equal(buffers,1);assert.equal(stops,2);assert.equal(vibrates,2);assert.equal(closed,1)}finally{if(old===undefined)delete globalThis.window;else globalThis.window=old;if(oldNav)Object.defineProperty(globalThis,'navigator',oldNav);else delete globalThis.navigator}
});
test('both execution paths mount fixed footer and only start rest after valid series; the offline cache retains the encrypted pack',()=>{
 const html=read('training/index.html'),offline=read('training/offline-screen-v14.js'),css=read('training/workout-flow-v191.css');
 assert.match(html,/restBar.hidden=true/);assert.match(html,/restSourceKey=r.key;rest\(resolveSeriesRest\(prescribed.rest,x.rest\)\)/);assert.match(html,/completeRest\(\{sound:true\}\)/);assert.match(html,/btn\(dock,'Finalizar treino'/);assert.match(html,/footer.attach\(\)/);
 assert.match(offline,/source=r;timer\(resolveSeriesRest\(target.rest,x.rest\)\)/);assert.match(offline,/btn\(dock,'Finalizar treino'/);assert.match(css,/position:fixed!important/);
 assert.match(read('training/session-drafts.js'),/restSourceKey:v.restSourceKey/);
 for(const p of ['sw.js','training/offline-pack-v14.js'])assert.match(read(p),/workout-flow-v191.js\?v=19800/);assert.match(read('training/offline-pack-v14.js'),/PACK_KEY='gc.offline.pack.v14'/);
});

test('first set rest resolves legacy empty and zero overrides against the exercise prescription',()=>{
 for(const value of [0,'0','',null,undefined,'invalid',-1])assert.equal(resolveSeriesRest(value,90),90);
 assert.equal(resolveSeriesRest(45,90),45);
 assert.equal(resolveSeriesRest('30',90),30);
 assert.equal(resolveSeriesRest(undefined,undefined),60);
 assert.equal(resolveSeriesRest(0,0),0);
 assert.equal(resolveSeriesRest(undefined,0),0);
});

test('exercise cards are collapsed by default and rest completion opens the next exercise without replacing inputs',()=>{
 const flow=read('training/workout-flow-v191.js'),html=read('training/index.html'),offline=read('training/offline-screen-v14.js'),preview=read('training/student-workout-v187.js'),css=read('training/compact-session-v192.css');
 assert.match(flow,/wrapExerciseDetails\(card,name,\{el,open=false/);
 assert.match(flow,/else body.append\(node\)/);
 assert.match(html,/openExerciseDetails\(exerciseCards\[focusIndex\]\)/);
 assert.match(offline,/openExerciseDetails\(cards\[ix\]\)/);
 assert.match(preview,/el\('strong',x.name,summary\)/);
 assert.match(preview,/el\('p',prescriptionLine\(x\),body\)/);
 assert.match(css,/\.gc197-exercise:not\(\[open\]\)>\.gc197-exercise-body\{display:none!important\}/);
});
