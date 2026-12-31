import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prescriptionOverview,prescriptionLine,prescribedSeries,displayPlanTitle} from '../training/student-workout-v187.js';
import {exerciseTrend} from '../training/personal-tempo-v241.js';
const base={exercise_id:'hip',name:'Hip thrust',sets:4,reps:'8–12',rest:90,rir:1};
test('prescription remains four work sets even with no historical workouts',()=>{
 assert.deepEqual(exerciseTrend([],'hip'),[]);
 assert.equal(prescriptionOverview(base).work,4);
 assert.equal(prescriptionLine(base),'4 séries de trabalho × 8–12 reps · RIR 1 · 90 s de descanso');
});
test('mixed series types retain their real classification and prescription',()=>{
 const x={...base,seriesPlan:[{seriesType:'warmup',reps:'15'},{seriesType:'prep',reps:'10'},{seriesType:'valid',rir:2},{seriesType:'valid',rir:1}]};
 const p=prescriptionOverview(x);
 assert.deepEqual(p,{total:4,work:2,warmup:1,prep:1,reps:'8–12',rir:null,rest:90});
 assert.equal(prescribedSeries(x).length,4);
 assert.match(prescriptionLine(x),/2 séries de trabalho.*1 aquecimento.*1 preparatória/);
 assert.equal(prescriptionOverview({...base,seriesType:'warmup'}).work,0);
 assert.match(prescriptionLine({...base,sets:0}),/sem séries/);
});
test('student hides internal generated plan titles but preserves custom program titles',()=>{
 assert.equal(displayPlanTitle('EM Squad · Geral · sem prioridade · 5 dias'),'Minha ficha de treino');
 assert.equal(displayPlanTitle('Treino da Ana'),'Treino da Ana');
});
test('student view separates history and prescription and no longer creates an unprescribed cadence guide',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),html=read('training/index.html'),perf=read('training/performance.js'),tempo=read('training/personal-tempo-v241.js');
 assert.match(perf,/if\(!coach\)\{[\s\S]*renderStudentWorkout\(start/);
 assert.match(html,/if\(parseTempo\(x.tempo\)\)\{guide=renderTempoGuide\(tools/);
 assert.match(tempo,/As séries prescritas não foram alteradas/);
 assert.match(html,/séries de trabalho concluídas/);
});
