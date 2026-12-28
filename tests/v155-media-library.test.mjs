import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const dataURL=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const reference=dataURL(read('training/exercise-reference-v159.js').replace('./exercise-video-catalog-v159.js?v=16000',dataURL(read('training/exercise-video-catalog-v159.js'))));
const {mediaCoverage,filterMediaExercises,validateExerciseVideo,fetchCoverIds,attachExerciseVideo,VIDEO_LIMIT}=await import('data:text/javascript;base64,'+Buffer.from(read('training/media-library-v155.js').replace('./exercise-reference-v159.js?v=16000',reference)).toString('base64'));
const catalog=[
 {id:'a',name:'Elevação pélvica',muscle:'Glúteos',equipment:'Barra',video_path:'coach/hip.mp4'},
 {id:'b',name:'Agachamento',muscle:'Quadríceps',equipment:'Barra',video_path:null},
 {id:'c',name:'Cadeira extensora',muscle:'Quadríceps',equipment:'Máquina',video_path:'coach/leg.mp4'},
 {id:'d',name:'Abdução cruzada',muscle:'Glúteos',equipment:'Cabo',video_path:''}
];
const covers=new Set(['b','c','external']);
test('coverage reflects actual catalog records, not external or guessed cover identifiers',()=>{
 assert.deepEqual(mediaCoverage(catalog,covers),{total:4,video:2,cover:2,complete:1,pending:3});
 assert.deepEqual(mediaCoverage(catalog,new Set()),{total:4,video:2,cover:0,complete:0,pending:4});
 assert.deepEqual(mediaCoverage(catalog,null),{total:4,video:2,cover:null,complete:null,pending:null});
});
test('accent-insensitive term search and exact facets compose with media filters',()=>{
 const ids=o=>filterMediaExercises(catalog,{...o,coverIds:covers}).map(x=>x.id);
 assert.deepEqual(ids({query:'pelvica barra'}),['a']);
 assert.deepEqual(ids({query:'quadriceps',equipment:'Máquina',media:'complete'}),['c']);
 assert.deepEqual(ids({media:'no-video'}),['d','b']);
 assert.deepEqual(ids({media:'no-cover'}),['d','a']);
 assert.deepEqual(ids({media:'pending'}),['d','b','a']);
 assert.deepEqual(filterMediaExercises(catalog,{media:'no-cover',coverIds:null}),[]);
});
test('video uploads accept only supported types and the 50 MiB limit',()=>{
 assert.equal(validateExerciseVideo({type:'video/mp4',size:VIDEO_LIMIT}),'mp4');
 assert.equal(validateExerciseVideo({type:'video/webm',size:1}),'webm');
 assert.equal(validateExerciseVideo({type:'video/quicktime',size:1}),'mov');
 for(const bad of [null,{type:'text/html',size:30},{type:'video/mp4',size:VIDEO_LIMIT+1},{type:'video/mp4',size:0}])assert.throws(()=>validateExerciseVideo(bad),/até 50 MB/);
});
test('cover status retrieves only IDs in bounded batches and never fetches image bodies',async()=>{
 const calls=[],exercises=Array.from({length:251},(_,i)=>({id:'id'+i}));
 const db={from:table=>({select:columns=>({in:(key,ids)=>{calls.push({table,columns,key,ids});return Promise.resolve([{exercise_id:ids[0]},{exercise_id:'outside'}])}})})};
 const result=await fetchCoverIds(db,x=>x,exercises);
 assert.deepEqual([...result],['id0','id100','id200']);
 assert.deepEqual(calls.map(c=>c.ids.length),[100,100,51]);
 assert.ok(calls.every(x=>x.table==='gc_exercise_covers'&&x.columns==='exercise_id'&&x.key==='exercise_id'));
 await assert.rejects(()=>fetchCoverIds(db,()=>Promise.reject(Error('offline')),exercises));
});
function fakeDB({mode='success',previous='old/vid.mp4'}={}){
 const calls=[],path='coach/new.mp4';
 const storage={upload:async(p,f,opts)=>{calls.push(['upload',p,opts]);return {error:null}},remove:async paths=>{calls.push(['remove',...paths]);return {error:null}}};
 const db={storage:{from:bucket=>{assert.equal(bucket,'gr6-exercise-videos');return storage}},from:table=>{
  assert.equal(table,'gr6_exercises');let write=false;
  const q={update:payload=>{write=true;calls.push(['update',payload]);return q},eq:(k,v)=>{calls.push(['eq',k,v]);return q},is:(k,v)=>{calls.push(['is',k,v]);return q},select:fields=>{calls.push(['select',fields]);return q},maybeSingle:async()=>{
   if(write){if(mode==='success')return {data:{id:'a',video_path:path},error:null};if(mode==='conflict')return {data:null,error:null};if(mode==='uncertain'||mode==='verified')throw Error('network');}
   if(mode==='verified')return {data:{id:'a',video_path:path},error:null};
   if(mode==='conflict')return {data:{id:'a',video_path:'other/path.mp4'},error:null};
   if(mode==='uncertain')throw Error('network');
   return {data:{id:'a',video_path:previous},error:null};
  }};
  return q;
 }};
 return {db,calls};
}
const file={type:'video/mp4',size:1024};
test('replacement adds a new private object and compares the old reference; never deletes reused media',async()=>{
 const {db,calls}=fakeDB();
 assert.equal(await attachExerciseVideo({db,user:{id:'coach'},exercise:{id:'a',video_path:'old/vid.mp4'},file,makeId:()=> 'new'}),'coach/new.mp4');
 assert.ok(calls.some(x=>x[0]==='eq'&&x[1]==='video_path'&&x[2]==='old/vid.mp4'));
 assert.ok(calls.some(x=>x[0]==='upload'&&x[2].upsert===false));
 assert.ok(!calls.some(x=>x[0]==='remove'));
});
test('attaches a first video only if the stored reference is null',async()=>{
 const {db,calls}=fakeDB({previous:null});
 await attachExerciseVideo({db,user:{id:'coach'},exercise:{id:'a',video_path:null},file,makeId:()=> 'new'});
 assert.ok(calls.some(x=>x[0]==='is'&&x[1]==='video_path'&&x[2]===null));
});
test('concurrent pointer change cleans only the unlinked new upload; ambiguous network results retain it',async()=>{
 const args={user:{id:'coach'},exercise:{id:'a',video_path:'old/vid.mp4'},file,makeId:()=> 'new'};
 const conflict=fakeDB({mode:'conflict'});await assert.rejects(()=>attachExerciseVideo({db:conflict.db,...args}),/outra sessão/);
 assert.deepEqual(conflict.calls.filter(x=>x[0]==='remove'),[['remove','coach/new.mp4']]);
 const uncertain=fakeDB({mode:'uncertain'});await assert.rejects(()=>attachExerciseVideo({db:uncertain.db,...args}),/confirmar o vínculo/);
 assert.ok(!uncertain.calls.some(x=>x[0]==='remove'));
 const verified=fakeDB({mode:'verified'});assert.equal(await attachExerciseVideo({db:verified.db,...args}),'coach/new.mp4');
});
test('catalog is integrated without new database schema, authenticated video or cover policies, or automatic Play publication',()=>{
 const html=read('training/index.html'),play=read('training/play-v151.js'),source=read('training/media-library-v155.js'),css=read('training/media-library-v155.css');
 assert.match(html,/Gym Club V159 · Premium/);
 assert.match(html,/renderMediaLibrary\(\{root:b/);
 assert.match(html,/openPlayExercise:coach\?exercise=>show\('Play'/);
 assert.match(play,/if\(coach&&initialExercise\?\.video_path&&initialExercise\?\.name\)/);
 assert.match(play,/video_ref:initialExercise\.video_path,published:false/);
 assert.match(play,/Acrescente pelo menos uma etapa guiada/);
 assert.match(source,/if\(!coach\)return/);
 assert.match(source,/loadCover\(db,run,x\.id\)/);
 assert.match(source,/Salvar imagem/);
 assert.match(source,/limit=24/);
 assert.match(css,/@media\(max-width:680px\)/);
 for(const [file,source] of [['training/index.html',html.match(/<script type="module">([\s\S]*?)<\/script>/)[1]],['training/media-library-v155.js',read('training/media-library-v155.js')],['training/play-v151.js',play]]){const r=spawnSync(process.execPath,['--input-type=module','--check'],{input:source,encoding:'utf8'});assert.equal(r.status,0,file+' '+r.stderr)}
});
