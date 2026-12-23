import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const source=readFileSync(new URL('../training/play-v151.js',import.meta.url),'utf8');
const {parseSteps,durationOf,classifyVideo,progressKey,programProgress,remainingSeconds,fmtTime}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('validates guided lesson entries and duration',()=>{
 const steps=parseSteps('40 | Marcha | Sem saltos\n20 | Pausa | Respire\n60 | Mobilidade | Devagar');
 assert.equal(steps.length,3);assert.equal(durationOf(steps),2);
 for(const v of ['0 | Pausa','-4 | Pausa','31.2 | Movimento','5 | ','Infinity | X','2000 | X'])assert.throws(()=>parseSteps(v));
 assert.throws(()=>parseSteps(Array(101).fill('30 | Pausa').join('\n')));
});
test('video accepts only supported HTTPS resources',()=>{
 assert.deepEqual(classifyVideo('https://youtu.be/abcdefghijk'),{kind:'youtube',src:'https://www.youtube-nocookie.com/embed/abcdefghijk'});
 assert.equal(classifyVideo('https://cdn.example.com/a.mp4?token=abc').kind,'video');
 for(const x of ['javascript:alert(1)','http://example.com/a.mp4','https://user:secret@example.com/a.mp4','https://example.com/iframe','https://youtube.com.evil.com/watch?v=abcdefghijk'])assert.throws(()=>classifyVideo(x));
});
test('completion is distinct per session and standalone lesson',()=>{
 const p={id:'home',lesson_ids:['a','b','a']},map=new Map([['a',{}],['b',{}]]);
 const keys=new Set([progressKey('a'),progressKey('a','home',1),progressKey('a','home',3),progressKey('a','different',1)]);
 assert.equal(programProgress(p,map,keys),2);assert.equal(programProgress(p,new Map([['b',{}]]),keys),0);
});
test('timer clamps expired values and uses elapsed time',()=>{
 assert.equal(remainingSeconds(10000,8501),2);assert.equal(remainingSeconds(10000,10001),0);assert.equal(fmtTime(65),'1:05');
});
test('navigation and privacy schema integrated',()=>{
 const h=readFileSync(new URL('../training/index.html',import.meta.url),'utf8');
 assert.match(h,/import \{playPage\}/);assert.match(h,/tab==='Play'/);assert.match(h,/Gym Club Play/);
 const css=readFileSync(new URL('../training/play-v151.css',import.meta.url),'utf8');
 assert.match(css,/gc-student-view/);assert.match(css,/repeat\(4,minmax/);
});
