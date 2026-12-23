import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('training/play-v151.js');
const {groupPlayLessons,normalizePlayText,PLAY_INTRO_MS}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const lessons=[{id:'f',title:'Força e ritmo',category:'Full Body',published:true,level:'Iniciante',equipment:'Halteres'},{id:'a',title:'Abdômen',category:'Abdômen',published:true,level:'Todos os níveis'},{id:'m',title:'Mobilidade',category:'Mobilidade',published:false,level:'Iniciante'}];
test('Play grouping preserves published catalog, categories, levels and accent-insensitive search',()=>{
 const all=groupPlayLessons(lessons);
 assert.deepEqual(all.map(x=>[x.category,x.lessons.map(l=>l.id)]),[['Full Body',['f']],['Abdômen',['a']]]);
 assert.equal(groupPlayLessons(lessons,{query:'forca'})[0].lessons[0].id,'f');
 assert.equal(groupPlayLessons(lessons,{query:'halteres'})[0].lessons[0].id,'f');
 assert.equal(groupPlayLessons(lessons,{category:'Abdômen',level:'Iniciante'}).length,0);
 assert.equal(groupPlayLessons(lessons,{category:'Abdômen'})[0].lessons[0].id,'a');
 assert.equal(normalizePlayText('GLÚTEOS'),'gluteos');
});
test('intro is short, skippable, reduced-motion aware and separate from lesson navigation',()=>{
 assert.ok(PLAY_INTRO_MS<=1800);
 assert.match(source,/prefers-reduced-motion: reduce/);
 assert.match(source,/Pular abertura/);
 assert.match(source,/Promise\.all\(\[refresh\(\),intro\(\)\]\)/);
 assert.match(source,/let tab='catalog'/);
});
test('image covers use original GC monogram and self-contained WebP, and keep prior navigation',()=>{
 const css=read('training/play-covers-v152.css');
 const b64=css.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/)[1];
 const bytes=Buffer.from(b64,'base64');assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');
 assert.ok(bytes.length<200000);
 const html=read('training/index.html');assert.match(html,/play-covers-v152\.css\?v=15200/);assert.match(html,/play-v151\.js\?v=15300/);assert.match(html,/Gym Club V153 · Premium/);
 assert.match(source,/club-monogram\.svg/);assert.match(source,/openLesson\(l\)/);assert.match(source,/editLesson/);
});
