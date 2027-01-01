import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const catalogURL=data(read('training/exercise-video-catalog-v159.js'));
const {EXERCISE_VIDEO_CATALOG:catalog}=await import(catalogURL);
const refURL=data(read('training/exercise-reference-v159.js').replace('./exercise-video-catalog-v159.js?v=17300',catalogURL));
const {exerciseReference,exerciseVideoSource,hasExerciseVideo,hasOwnExerciseVideo,renderExerciseVideo,closeExerciseVideo,exerciseThumbnailURL}=await import(refURL);
const {filterMediaExercises}=await import(data(read('training/media-library-v155.js').replace('./exercise-reference-v159.js?v=17300',refURL)));
test('all 181 references are specific public video IDs with attribution and equipment',()=>{
 assert.equal(Object.keys(catalog).length,181);
 for(const [key,value] of Object.entries(catalog)){
  const [name,equipment]=key.split('|');assert.ok(name&&equipment&&value.source&&value.title);assert.match(value.id,/^[A-Za-z0-9_-]{11}$/);
  assert.equal(exerciseReference({name,equipment}),value);
 }
});
test('matches exact variant and equipment; never guesses a reference for unknown movements',()=>{
 const x={name:'Agachamento búlgaro Smith',equipment:'Smith'};
 assert.ok(exerciseReference(x));assert.equal(exerciseVideoSource(x),'reference');assert.equal(hasExerciseVideo(x),true);
 assert.equal(exerciseVideoSource({...x,equipment:'Halteres'}),'none');
 assert.equal(exerciseReference({...x,name:'Agachamento búlgaro Smith inventado'}),null);
 assert.ok(exerciseReference({name:'AGACHAMENTO BULGARO SMITH',equipment:'smith'}));
});
test('a coach upload takes precedence and existing private media is not relabeled',()=>{
 const a={id:'a',name:'Cadeira extensora',equipment:'Máquina',video_path:null};
 const b={...a,id:'b',video_path:'coach/own.mp4'};
 const c={id:'c',name:'Novo exercício',equipment:'Halteres'};
 assert.equal(hasOwnExerciseVideo(a),false);assert.equal(exerciseVideoSource(b),'own');
 assert.deepEqual(filterMediaExercises([a,b,c],{media:'reference'}).map(x=>x.id),['a']);
 assert.deepEqual(filterMediaExercises([a,b,c],{media:'own'}).map(x=>x.id),['b']);
 assert.deepEqual(filterMediaExercises([a,b,c],{media:'no-video'}).map(x=>x.id),['c']);
});
function stub(tag='div',parent=null){
 return {tagName:tag.toUpperCase(),parent,children:[],className:'',isConnected:true,
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}},
  remove(){this.isConnected=false;if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)},
  querySelectorAll(q){if(q.includes(':scope'))return this.children.filter(n=>n.className==='gc159-video'||n.className==='gc-exercise-player');return this.children.filter(n=>n.tagName==='VIDEO')},
  setAttribute(k,v){this[k]=v},pause(){this.paused=true},play(){return Promise.resolve()},scrollIntoView(){}};
}
const doc={createElement:tag=>stub(tag)};
test('external player embeds only after a request, attributes source, links directly, and closes without storage calls',async()=>{
 const host=stub(),exercise={name:'Cadeira extensora',equipment:'Máquina'};
 const db={storage:{from(){throw Error('no storage read for public references')}}};
 await renderExerciseVideo({host,exercise,db,run:x=>x,doc});
 const panel=host.children[0],frame=panel.children.find(x=>x.tagName==='IFRAME'),link=panel.children.find(x=>x.tagName==='A');
 assert.match(frame.src,/^https:\/\/www\.youtube-nocookie\.com\/embed\/[A-Za-z0-9_-]{11}\?/);
 assert.equal(link.href,'https://www.youtube.com/watch?v='+exerciseReference(exercise).id);
 assert.equal(link.target,'_blank');assert.equal(link.rel,'noopener noreferrer');
 assert.match(panel.children.find(x=>x.tagName==='SMALL').textContent,/requer internet/);
 panel.children[0].children[1].onclick();assert.equal(host.children.length,0);
});
test('owned upload uses the protected signed URL and does not introduce a third-party player',async()=>{
 const host=stub(),exercise={name:'Cadeira extensora',equipment:'Máquina',video_path:'coach/video.mp4'},calls=[];
 const db={storage:{from(bucket){assert.equal(bucket,'gr6-exercise-videos');return {createSignedUrl(path,seconds){calls.push([path,seconds]);return {signedUrl:'signed-url'}}}}}};
 await renderExerciseVideo({host,exercise,db,run:x=>x,doc});
 assert.deepEqual(calls,[['coach/video.mp4',600]]);
 const panel=host.children[0],video=panel.children.find(x=>x.tagName==='VIDEO');
 assert.ok(video);assert.equal(video.src,'signed-url');assert.ok(!panel.children.some(x=>x.tagName==='IFRAME'));
 closeExerciseVideo(host);assert.equal(video.paused,true);assert.equal(host.children.length,0);
});
test('wired into professional library, prescription and student execution; uploads remain private',()=>{
 const html=read('training/index.html'),lib=read('training/media-library-v155.js');
 assert.match(html,/hasExerciseVideo\(exercise\)/);assert.match(html,/if\(!compact&&hasExerciseVideo\(e\)\)btn\(a,'Como fazer'/);
 assert.match(lib,/Enviar meu vídeo/);assert.match(lib,/if\(play\)play.hidden=!hasOwnExerciseVideo\(x\)/);
 assert.match(lib,/if\(hasOwnExerciseVideo\(x\)\)action\(coverBox,'Extrair imagem/);
 assert.match(lib,/closeExerciseVideo\(body\)/);
});

test('V160: revised international sources and ambiguous channel IDs are no longer catalog defaults',()=>{
 const old=['CNHS2OoUi30','XY8KzdDcMFg','h_GFj05NehY','Q2k3kYbtOcI','FCIZZvIM-I0','M5uxEQH5BUM','lRo9zZ7EwpM','EeRz0yzXUvk','2QJ4UfbzdUk','bxn9FBrt4-A','YNK3eQVevIs','pEleWAwLHTU','f51wNnB_gWo','eTCBSFlCJ_s','hQOu7Qwv298','PAauHMIhWKg','Ru51BhiNCbA','scs5XcsZuc8','HrOhaEnwDQY','GfTQ0RLZ7GA','Ko_kZoahbAw','2HYAeF6o7Bc','lYoYwBYU3tQ','jfaJcqGjIJs','lHXShY-FivU','5cTh21BfXzI','A30YKvpWGu4','3QZFTr3v35g','wWLSErG8qGk','FTwvmczf7bE','KBe-D_1Tf7c','VGkF2NTtao0','AX1Lm4c4-Uc','GcY6TZxfS0k','DxUNi119Qzs','Hpnfqiik0i8','4I6txKzGkzk','h4eE6-Hs2hQ','PCQCwP1Xy0g'];
 for(const x of Object.values(catalog)){assert.ok(!old.includes(x.id));if(x.alternative){assert.match(x.alternative.id,/^[A-Za-z0-9_-]{11}$/);assert.notEqual(x.alternative.id,x.id)}}
 assert.equal(Object.values(catalog).filter(x=>x.language).length,73);
});
test('V160: embed parameters preserve privacy, locale, origin and exercise chapter',async()=>{
 const {exerciseEmbedURL,exerciseSearchURL}=await import(refURL);
 const url=new URL(exerciseEmbedURL(exerciseReference({name:'Panturrilha donkey',equipment:'Máquina'}),'https://gym-rat-challenge.nazireunv.workers.dev'));
 assert.equal(url.hostname,'www.youtube-nocookie.com');assert.equal(url.searchParams.get('hl'),'pt-BR');assert.equal(url.searchParams.get('cc_lang_pref'),'pt');assert.equal(url.searchParams.get('start'),'166');assert.equal(url.searchParams.get('origin'),'https://gym-rat-challenge.nazireunv.workers.dev');
 const q=new URL(exerciseSearchURL({name:'Remada com apoio peitoral',equipment:'Máquina'}));assert.match(q.searchParams.get('search_query'),/Remada com apoio peitoral Máquina.*português Brasil/)
});
test('V160: blocked embed gives clear repair options and can open a different reference',async()=>{
 const host=stub(),exercise={name:'Elevação lateral máquina',equipment:'Máquina'};let callbacks;
 const apiLoader=async()=>({Player:class{constructor(_iframe,options){callbacks=options.events}destroy(){}}});
 await renderExerciseVideo({host,exercise,doc,apiLoader});
 await new Promise(resolve=>setImmediate(resolve));
 callbacks.onError({data:150});
 const panel=host.children[0];assert.ok(panel.children.some(x=>x.textContent?.includes('não pôde ser reproduzido')));
 const alt=panel.children.find(x=>x.textContent==='Ver outra demonstração');assert.ok(alt);alt.onclick();
 assert.match(panel.children.find(x=>x.tagName==='IFRAME').src,/7KmaeJ4z66s/);
 assert.ok(panel.children.some(x=>x.textContent==='Abrir no YouTube'));closeExerciseVideo(host);assert.equal(host.children.length,0);
});
test('V160: failed private video preserves its path and offers retry plus reference',async()=>{
 const host=stub(),exercise={name:'Abdução de quadril na polia',equipment:'Polia',video_path:'coach/video.mp4'},calls=[];
 const db={storage:{from(){return {createSignedUrl(path){calls.push(path);throw Error('storage unavailable')}}}}};
 await renderExerciseVideo({host,exercise,db,run:x=>x,doc});
 const panel=host.children[0];assert.ok(panel.children.some(x=>x.textContent?.includes('Vídeo do treinador indisponível')));
 await panel.children.find(x=>x.textContent==='Tentar vídeo do treinador novamente').onclick();
 assert.deepEqual(calls,['coach/video.mp4','coach/video.mp4']);assert.equal(exercise.video_path,'coach/video.mp4');
 assert.match(panel.children.find(x=>x.tagName==='IFRAME').src,/Qk0X4x03hR0/);assert.equal(exercise.video_path,'coach/video.mp4')
});
test('V165: student playback never exposes search and automatically tries the specific alternative on error',async()=>{
 const host=stub(),exercise={name:'Elevação lateral máquina',equipment:'Máquina',instructions:'Mantenha o movimento controlado.'};let callbacks;
 const apiLoader=async()=>({Player:class{constructor(_iframe,options){callbacks=options.events}destroy(){}}});
 await renderExerciseVideo({host,exercise,doc,apiLoader,allowSearch:false});await new Promise(resolve=>setImmediate(resolve));
 const panel=host.children[0];assert.ok(!panel.children.some(x=>x.textContent?.includes('Buscar outra demonstração')));
 callbacks.onError({data:150});await new Promise(resolve=>setImmediate(resolve));
 assert.match(panel.children.find(x=>x.tagName==='IFRAME').src,/7KmaeJ4z66s/);
 assert.ok(panel.children.some(x=>x.textContent==='Mantenha o movimento controlado.'));
 assert.ok(!panel.children.some(x=>x.textContent?.includes('Buscar outra demonstração')));
 closeExerciseVideo(host);
});

test('video thumbnails match the selected reference, never replace private uploads',()=>{const ref={name:'Cadeira extensora',equipment:'Máquina'};assert.equal(exerciseThumbnailURL(ref),'https://i.ytimg.com/vi/'+exerciseReference(ref).id+'/hqdefault.jpg');assert.equal(exerciseThumbnailURL({...ref,video_path:'coach/own.mp4'}),null);assert.equal(exerciseThumbnailURL({name:'Sem referência',equipment:'Nenhum'}),null);assert.match(read('training/index.html'),/mountExerciseCover\(host,/);});
