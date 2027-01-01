import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const data=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const plans=data(read('training/play-training.js')),refs=data(read('training/play-references.js')),extra=data(read('training/play-extra-videos.js'));
const {buildGuidedPlan,guidedLevels,guidedLocations}=await import(plans);
const {referenceVideos,referenceCategories,filterReferences}=await import(data(read('training/play-extension-v165.js').replace('./play-training.js?v=16500',plans).replace('./play-references.js?v=17300',refs).replace('./play-extra-videos.js?v=17300',extra)));
test('34 unique attributed provisional videos, searchable by level and modality',()=>{
 assert.equal(referenceVideos.length,34);assert.equal(new Set(referenceVideos.map(v=>v.id)).size,34);
 assert.equal(referenceCategories.length,9);
 for(const v of referenceVideos){assert.match(v.id,/^[A-Za-z0-9_-]{11}$/);assert.ok(v.source&&v.description);assert.ok(guidedLevels.includes(v.level))}
 assert.ok(filterReferences({category:'Tabata',level:'Iniciante'}).length>=2);
 assert.ok(filterReferences({category:'HIIT na bike'}).length>=3);
 assert.ok(filterReferences({query:'abdomen'}).length);
});
test('all modalities and effort levels have warmup, positive duration and cooldown',()=>{
 for(const mode of ['tabata','bike','hybrid'])for(const level of guidedLevels)for(const [location] of guidedLocations){
  const plan=buildGuidedPlan({mode,level,location});assert.ok(plan.steps.length>=4);assert.equal(plan.steps[0].kind,'preparação');assert.equal(plan.steps.at(-1).kind,'volta à calma');
  assert.ok(plan.steps.every(s=>s.seconds>0&&s.guide));if(mode==='hybrid')assert.equal(plan.manual,true);
 }
 for(const level of guidedLevels)for(let phase=1;phase<=4;phase++){const plan=buildGuidedPlan({mode:'hybrid',level,format:'run',phase});assert.ok(plan.minutes>0);assert.equal(plan.manual,false)}
});
test('integrates without replacing official data and limits student search to their workout',()=>{
 const html=read('training/index.html'),play=read('training/play-v151.js'),extension=read('training/play-extension-v165.js');
 assert.match(html,/if\(!coach&&tab==='Exercícios'\)tab='Treinar'/);assert.match(html,/allowSearch:coach/);assert.match(html,/btn\(compact\?tools:a,'Como fazer'/);assert.match(html,/mountExtras:mountPlayExtras/);assert.match(html,/accessCard\('Desafio'/);
 assert.match(play,/gc_play_progress/);assert.match(play,/gc_play_programs/);assert.match(extension,/'gc165:'\+user.id/);
 assert.ok(!extension.includes('db.from('));
});
