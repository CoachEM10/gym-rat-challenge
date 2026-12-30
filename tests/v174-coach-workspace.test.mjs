import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coachRosterMetrics} from '../training/coach-workspace-v174.js';
const today='2026-12-30',deadline='2027-01-06';
const roster=[{id:'a'},{id:'b'},{id:'c'},{id:'d'}];
const plan=(athlete,starts,ends)=>({athlete,starts,ends});

test('counts distinct students, not number of plans; includes boundaries',()=>{
 const plans=[plan('a','2026-12-20',today),plan('a','2026-12-21','2027-02-01'),plan('b',today,deadline),plan('c','2026-12-01','2026-12-29'),plan('d','2027-01-01','2027-02-01'),plan('unknown',today,deadline)];
 assert.deepEqual(coachRosterMetrics(roster,plans,today,deadline),{total:4,active:2,expiring:2,without:2});
});
test('empty valid read is distinguishable from failed read',()=>{
 assert.deepEqual(coachRosterMetrics([],[],today,deadline),{total:0,active:0,expiring:0,without:0});
 assert.throws(()=>coachRosterMetrics(roster,null,today,deadline),/incompleta/);
 assert.throws(()=>coachRosterMetrics(null,[],today,deadline),/incompleta/);
});
test('dashboard uses a complete scoped read and leaves student central unchanged',()=>{
 const html=readFileSync(new URL('../training/index.html',import.meta.url),'utf8');
 assert.match(html,/if\(coach\)\{renderCoachOverview/);
 assert.match(html,/readPages\(\(\)=>db\.from\('profiles'\)\.select\('id',\{count:'exact'\}\)\.eq\('coach',false\)\)/);
 assert.match(html,/studentListState=\{filter,search:''\};return show\('Alunos',filter\)/);
 assert.match(html,/if\(!coach\)el\('small','DISCIPLINA/);
});
test('existing prescription publication action is kept with draft status',()=>{
 const html=readFileSync(new URL('../training/index.html',import.meta.url),'utf8');
 assert.match(html,/groupCoachFields\(manual,\[\[search,true\],\[e,true\]/);
 assert.match(html,/groupCoachFields\(settings,\[\[a,true\],\[t,true\]/);
 assert.match(html,/publishArea\.append\(draftStatus\)/);
 assert.match(html,/btn\(publishArea,'Publicar programa',async\(\)=>/);
 assert.match(html,/await run\(db\.from\('gr6_plans'\)\.insert/);
});
