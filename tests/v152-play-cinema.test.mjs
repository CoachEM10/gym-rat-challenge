import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=read('training/play-v151.js');
const {groupPlayLessons,normalizePlayText,PLAY_INTRO_MS,PLAY_CUE_NOTES,playSoundEnabled,setPlaySound,playBrandCue}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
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

test('premium visual system loads after previous styles on the training and public pages',()=>{
 const html=read('training/index.html'),root=read('index.html'),css=read('premium-v153.css');
 assert.ok(html.indexOf('/premium-v153.css?v=15300')>html.indexOf('./play-v151.css?v=15200'));
 assert.match(root,/premium-v153\.css\?v=15300/);
 assert.match(html,/meal-covers-v153\.css\?v=15300/);
 assert.match(css,/data-gc-theme=light/);assert.match(css,/data-gc-theme=dark/);
 assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/focus-visible/);
 assert.match(source,/continueCard\(\);hero\(\)/);
});
test('Play sound is optional, per device and account, safe with inaccessible storage and absent audio',async()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 assert.equal(playSoundEnabled(storage,'coach'),false);
 setPlaySound(storage,'coach',true);assert.equal(playSoundEnabled(storage,'coach'),true);
 assert.equal(playSoundEnabled(storage,'student'),false);
 setPlaySound(storage,'coach',false);assert.equal(playSoundEnabled(storage,'coach'),false);
 assert.equal(playSoundEnabled({getItem:()=>{throw Error('blocked')}},'coach'),false);
 assert.doesNotThrow(()=>setPlaySound(null,'coach',true));
 assert.equal(PLAY_CUE_NOTES.length,3);assert.ok(PLAY_CUE_NOTES.every(x=>x>150&&x<1000));
 await playBrandCue();
 assert.match(source,/Som da abertura: ligado/);assert.match(source,/Som da abertura: desligado/);assert.match(source,/aria-pressed/);
});
test('illustrative meal art is bounded, included only for known meal labels and separated from the prescription',async()=>{
 const css=read('training/meal-covers-v153.css'),nut=read('training/nutrition-v112.js');
 const b64=css.match(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/)[1];
 const bytes=Buffer.from(b64,'base64');assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');assert.ok(bytes.length<150000);
 const classifier=nut.slice(nut.indexOf('export function mealArtworkKind'),nut.indexOf('function mealHeader'));
 const {mealArtworkKind}=await import('data:text/javascript;base64,'+Buffer.from(classifier).toString('base64'));
 for(const [name,kind] of [['Café da manhã','breakfast'],['Lanche da manhã','morning'],['Almoço','lunch'],['Lanche da tarde','afternoon'],['Jantar','dinner'],['Ceia','supper'],['Pós-treino','']])assert.equal(mealArtworkKind(name),kind);
 assert.match(nut,/Foto ilustrativa/);assert.match(nut,/não representa os alimentos ou quantidades/);
});
