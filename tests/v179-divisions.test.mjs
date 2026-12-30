import test from 'node:test';
import assert from 'node:assert/strict';
import {designProgram,resolveProgram,threeDayDivisions} from '../training/coach-engine-v171.js';
import {exerciseBank} from '../training/programs-v16.js';
const catalog=Object.entries(exerciseBank).map(([id,n])=>({id,name:n[0]}));
const standard={priorities:['general'],level:2,available:[0,2,4],minutes:60};
test('3-day choices represent an actual split and preserve the selected weekdays',()=>{
 for(const [division3] of threeDayDivisions){
 const p=designProgram({...standard,division3});assert.equal(p.split,division3==='single'?'A':'ABC');assert.deepEqual(p.week,division3==='single'?['A','Descanso','A','Descanso','A','Descanso','Descanso']:['A','Descanso','B','Descanso','C','Descanso','Descanso']);
 assert.deepEqual(resolveProgram(p,catalog,{}).issues,[]);assert.deepEqual(resolveProgram(p,catalog,{}).missing,[]);
 assert.equal(new Set(p.items.map(x=>x.day)).size,p.split.length);
 }
});
test('lower, mixed and upper selections actually define different muscle day distributions',()=>{
 const types=division3=>['A','B','C'].map(d=>designProgram({...standard,division3}).items.find(x=>x.day===d).sessionType);
 assert.deepEqual(types('lower'),['quad','upperBalanced','post']);assert.deepEqual(types('mixed'),['lower','upperBalanced','fullBalanced']);assert.deepEqual(types('upper'),['upperBalanced','lower','upperAlt']);
});
test('priorities do not override the selected split; invalid frequency is rejected',()=>{
 for(const [division3] of threeDayDivisions){let p=designProgram({...standard,priorities:['glute','chest'],division3});assert.ok(p.items.some(x=>x.key==='hip'));assert.ok(p.items.some(x=>x.key==='press'));assert.equal(p.split,division3==='single'?'A':'ABC')}
 assert.throws(()=>designProgram({...standard,available:[0,2],division3:'mixed'}));
});
