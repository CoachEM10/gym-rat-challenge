import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {currentPlans,currentItems,scheduledLetter} from '../training/current-workout-v188.js';
const today='2026-12-30',older={id:'older',athlete:'student',starts:'2026-11-30',ends:'2026-12-30',days:[{day:'A'}]},active={id:'active',athlete:'student',starts:'2026-12-20',ends:'2027-01-30',days:[{day:'A',name:'Leg press',week:Array(7).fill('Descanso')},{day:'B',name:'Remada'},{day:'C',phaseStart:'2027-01-01',phaseEnd:'2027-01-30'}]};
test('current prescription follows inclusive validity and athlete, independent of modality and schedule',()=>{
 const all=[older,active,{...active,id:'other',athlete:'another'},{...active,id:'future',starts:'2027-01-01'},{...active,id:'expired',ends:'2026-12-29'}];
 const before=JSON.stringify(all);
 assert.deepEqual(currentPlans(all,'student',today).map(x=>x.id),['active','older']);
 assert.deepEqual(currentPlans(all,'another',today).map(x=>x.id),['other']);
 assert.deepEqual(currentPlans(all,'unknown',today),[]);
 assert.equal(JSON.stringify(all),before);
});
test('rest day still exposes workout A and B, without leaking future block',()=>{
 assert.deepEqual(currentItems(active,today).map(x=>x.day),['A','B']);
 assert.equal(scheduledLetter(active,today),null);
 assert.equal(scheduledLetter({...active,days:[{day:'B',week:Array(7).fill('B')}]},today),'B');
 assert.equal(scheduledLetter(older,today),null);
});
test('published prescription is direct, consultation for coach and direct student execution',()=>{
 const html=readFileSync('training/index.html','utf8'),workspace=readFileSync('training/workspace-v10.js','utf8'),perf=readFileSync('training/performance.js','utf8');
 assert.match(html,/Treino atual',\(\)=>show\('Aluno','Treinos',p.id\)/);
 assert.match(html,/renderCurrentWorkout\(s,\{el,btn,sel,plans,athlete:user.id/);
 assert.match(workspace,/renderCurrentWorkout\(currentTraining,\{[^}]+coach:true/);
 assert.match(perf,/id!==user.id\)\|\|!currentPlans/);
});
