import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {eligiblePilotStudents,pilotPeriod,pilotProgress,canBeginPilot,launchMessages} from '../training/release-v173.js';
import {exerciseReviewKey,exerciseReference} from '../training/exercise-reference-v159.js';
import {currentMediaReview,filterMediaExercises} from '../training/media-library-v155.js';
import {EXERCISE_VIDEO_CATALOG as catalog} from '../training/exercise-video-catalog-v159.js';
import {referenceVideos} from '../training/play-extension-v165.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('metadata found is not actual review; all 181 entries preserve exact movement keys',()=>{
 assert.equal(Object.keys(catalog).length,181);assert.equal(Object.values(catalog).filter(x=>x.metadataStatus==='title-found').length,82);
 assert.equal(catalog['Paralelas com foco tríceps|Peso corporal'].id,'WDkgjWaPj5Y');assert.equal(catalog['Hip thrust|Barra'].id,'WA2Q1auA1zY');
 assert.equal(exerciseReference({name:'Hip thrust',equipment:'Smith'}),null);assert.equal(exerciseReference({name:'Hip thrust Smith',equipment:'Smith'}).id,catalog['Hip thrust Smith|Smith'].id);
 assert.equal(referenceVideos.length,34);assert.ok(referenceVideos.find(x=>x.id==='MP-QmIOHHEE'&&x.level==='Avançado'));
});
test('manual review is per source and stale approval cannot validate a replacement',()=>{
 const exercise={id:'e',name:'Cadeira extensora',equipment:'Máquina'},key=exerciseReviewKey(exercise),review=new Map([['e',{source_key:key,state:'approved'}]]);
 assert.equal(currentMediaReview(exercise,review),'approved');assert.equal(currentMediaReview({...exercise,video_path:'own.mp4'},review),'pending');
 assert.equal(currentMediaReview(exercise,null),'pending');
 assert.deepEqual(filterMediaExercises([exercise],{media:'reviewed',reviews:review}),[exercise]);
 assert.deepEqual(filterMediaExercises([exercise],{media:'review-pending',reviews:review}),[]);
});
test('pilot requires five distinct eligible students and explicit consent',()=>{
 const people=[...Array.from({length:6},(_,i)=>({id:String(i),coach:false})),{id:'coach',coach:true}];
 const plans=[...people.slice(0,5).map(p=>({athlete:p.id,starts:'2026-12-15',ends:'2027-01-10'})),{athlete:'5',starts:'2027-01-01',ends:'2027-02-01'},{athlete:'coach',starts:'2026-12-20',ends:'2027-01-07'}];
 const eligible=eligiblePilotStudents(people,plans,'2026-12-29');assert.equal(eligible.length,5);
 assert.ok(canBeginPilot(['0','1','2','3','4'],eligible,true));assert.ok(!canBeginPilot(['0','1','2','3','4'],eligible,false));assert.ok(!canBeginPilot(['0','1','2','3','3'],eligible,true));assert.ok(!canBeginPilot(['0','1','2','3','5'],eligible,true));
});
test('seven days use Sao Paulo calendar date, count actual unique sessions and preserve unknown data',()=>{
 assert.deepEqual(pilotPeriod('2026-12-29'),{start:'2026-12-29',end:'2027-01-04',reviewOn:'2027-01-05'});
 const rows=[{id:'a',athlete:'one',performed_at:'2026-12-29T03:01:00Z'},{id:'a',athlete:'one',performed_at:'2026-12-29T03:01:00Z'},{id:'b',athlete:'one',performed_at:'2026-12-29T04:00:00Z'},{id:'c',athlete:'one',performed_at:'2026-12-29T02:59:00Z'},{id:'d',athlete:'other',performed_at:'2026-12-29T04:00:00Z'},{id:'e',athlete:'two',performed_at:'2027-01-05T03:00:00Z'}];
 assert.deepEqual(pilotProgress(['one','two'],rows,'2026-12-29','2027-01-05'),[{id:'one',sessions:2,days:1},{id:'two',sessions:0,days:0}]);assert.deepEqual(pilotProgress(['one'],null,'2026-12-29','2026-12-29'),[{id:'one',sessions:null,days:null}]);
});
test('release controls remain coach-only, database policies isolate reviewer/coach, copy does not contact students',()=>{
 const html=read('training/index.html'),sql=read('sql/gc_launch_v173.sql'),source=read('training/release-v173.js');
 assert.match(html,/if\(tab==='Lançamento'&&coach\)/);assert.match(html,/if\(!coach&&tab==='Lançamento'\)tab='Central'/);
 assert.match(sql,/gc_launch_pilots ENABLE ROW LEVEL SECURITY/);assert.match(sql,/gc_launch_media_checks ENABLE ROW LEVEL SECURITY/);assert.match(sql,/coach_id=\(SELECT auth.uid\(\)\) AND \(SELECT public.is_coach\(\)\)/);
 assert.ok(!source.includes("db.from('gc_messages')"));assert.match(launchMessages.pilot,/opcional/);assert.match(source,/if\(main|downloadLaunchPoster/);
});
