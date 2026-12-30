import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarizeExercise} from '../training/exercise-card-v175.js';
test('compact metrics display exact defaults and effective series count',()=>{
 const v=summarizeExercise({sets:3,reps:'10–15',rest:120,rir:2});
 assert.deepEqual([v.count,v.valid,v.reps,v.rest,v.rir],[3,3,'10–15','120 s','2']);
});
test('individualized prescriptions show variations instead of inventing a single parameter',()=>{
 const v=summarizeExercise({sets:3,reps:'12',rest:60,rir:2,seriesPlan:[{reps:'15',rest:30,rir:4,seriesType:'warmup'},{reps:'10–12',rest:120,rir:2,seriesType:'valid'},{reps:'10–12',rest:120,rir:2,seriesType:'valid'}]});
 assert.deepEqual([v.count,v.valid,v.reps,v.rest,v.rir],[3,2,'Por série','Por série','Por série']);
 assert.equal(v.series[0].seriesType,'warmup');
});
test('zero rest and zero RIR remain visible, an empty exercise is not invented',()=>{
 const v=summarizeExercise({sets:1,reps:'20',rest:0,rir:0});
 assert.equal(v.rest,'0 s');assert.equal(v.rir,'0');
 assert.equal(summarizeExercise({sets:0}).count,0);
});
