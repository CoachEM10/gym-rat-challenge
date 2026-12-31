import test from 'node:test';
import assert from 'node:assert/strict';
import {designPreferredProgram,resolveProgram,normalizePriorityLevels,threeDayDivisions} from '../training/coach-engine-v171.js';
import {exerciseBank} from '../training/programs-v16.js';
import {validCount} from '../training/series-v12.js';
const catalog=Object.entries(exerciseBank).map(([id,n])=>({id,name:n[0]}));
const base={level:2,available:[0,2,4],minutes:60,division3:'lower',catalog};
const tiers={glute:'maximum',quad:'medium',post:'minimum'};
test('quantity is exact for all workout divisions and 4–8 exercises, with unique catalog bindings',()=>{
 for(const [division3] of threeDayDivisions)for(let n=4;n<=8;n++){
  const p=designPreferredProgram({...base,division3,exerciseCount:String(n),priorityLevels:tiers});
  for(const day of p.split){const list=p.items.filter(x=>x.day===day);assert.equal(list.length,n,division3+' '+day);assert.equal(new Set(list.map(x=>x.key)).size,n);assert.ok(list.every(x=>validCount(x)>0&&x.load===null));}
  const r=resolveProgram(p,catalog,{});assert.deepEqual(r.missing,[]);assert.deepEqual(r.issues,[]);
 }
 for(let days=2;days<=6;days++){const p=designPreferredProgram({...base,division3:undefined,available:Array.from({length:days},(_,i)=>i),priorityLevels:tiers,exerciseCount:'7'});for(const day of p.split)assert.equal(p.items.filter(x=>x.day===day).length,7);assert.deepEqual(resolveProgram(p,catalog,{}).issues,[]);}
});
test('maximum priority leads, gets more valid work than minimum, and does not change the selected split',()=>{
 const high=designPreferredProgram({...base,priorityLevels:tiers,exerciseCount:'7'}),low=designPreferredProgram({...base,priorityLevels:{glute:'minimum'},exerciseCount:'7'});
 assert.equal(high.split,'ABC');assert.equal(high.items.find(x=>x.day==='A').key,'hip');
 const sum=p=>p.items.filter(x=>['hip','abductor','bulgaro','cross'].includes(x.key)).reduce((n,x)=>n+validCount(x),0);
 assert.ok(sum(high)>sum(low));assert.equal(normalizePriorityLevels({glute:'invalid'}).glute,'none');
});
test('exact count does not silently cut work to meet time; coach receives warning and unavailable items require mapping',()=>{
 const p=designPreferredProgram({...base,minutes:15,priorityLevels:tiers,exerciseCount:'7'});
 assert.equal(p.items.filter(x=>x.day==='A').length,7);
 const r=resolveProgram(p,catalog,{});assert.deepEqual(r.issues,[]);assert.equal(r.warnings.length,1);
 assert.ok(resolveProgram(p,catalog,{},[p.items[0].key]).missing.length);
 const missing=structuredClone(p);missing.items.shift();assert.ok(resolveProgram(missing,catalog,{}).issues.some(x=>x.includes('de 7 exercícios')));
});
