import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {saveInlineSeries,reorderDayExercises,copyDay,reusableItems} from '../training/builder-tools-v183.js';
const one={day:'A',exercise_id:'one',sets:2,reps:'10',rest:60,rir:2,seriesPlan:[{seriesType:'warmup',reps:'15',rir:4,rest:30,load:12,note:'Keep'},{seriesType:'valid',reps:'10',rir:2,rest:60}]};
test('inline series keeps classifications, load and untouched fields; validates all rows atomically',()=>{
 const rows=[{seriesType:'warmup',reps:'12',rest:'30',rir:'4',intensity:'light',method:'',note:'Keep'},{seriesType:'valid',reps:'8–10',rest:'0',rir:'0',intensity:'main',method:'',note:''}];
 const saved=saveInlineSeries(one,rows);assert.equal(saved[0].load,12);assert.equal(saved[0].seriesType,'warmup');assert.equal(saved[1].rest,0);assert.equal(saved[1].rir,0);assert.equal(one.seriesPlan[0].reps,'15');
 assert.throws(()=>saveInlineSeries(one,[rows[0],{...rows[1],rir:''}]),/série 2/);assert.throws(()=>saveInlineSeries(one,[rows[0]]),/total/);
});
test('reorder only within the current workout; leaves cardio and other days fixed',()=>{
 const two={day:'A',exercise_id:'two'},cardio={kind:'cardio',day:'A'},other={day:'B',exercise_id:'b'},input=[one,cardio,other,two];
 const out=reorderDayExercises(input,0,3);assert.deepEqual(out,[two,cardio,other,one]);assert.equal(input[0],one);assert.throws(()=>reorderDayExercises(input,0,2),/mesmo treino/);assert.throws(()=>reorderDayExercises(input,1,3),/mesmo treino/);
 assert.throws(()=>reorderDayExercises([{...one,combinationId:'k'},two],0,1),/combinação/);
});
test('copy remaps every combination ID and keeps other workouts untouched',()=>{
 const a={...one,combinationId:'old',combinationOrder:1,combinationSize:2},b={day:'A',exercise_id:'two',combinationId:'old',combinationOrder:2,combinationSize:2};
 const out=copyDay([a,b,{day:'B'}],'A','C',()=> 'new');assert.deepEqual(out.map(x=>[x.day,x.combinationId]),[['C','new'],['C','new']]);assert.equal(a.combinationId,'old');assert.notEqual(out[0].seriesPlan,a.seriesPlan);
 assert.throws(()=>copyDay([a],'A','A',()=> 'new'),/outro treino/);
});
test('reusable models do not carry loads, old dates or general student notes',()=>{
 const source={...one,load:80,generalNotes:'Individual',phaseStart:'2026-01-01',phaseEnd:'2026-02-01'};
 const [out]=reusableItems([source]);assert.equal(out.load,null);assert.equal(out.phaseStart,'');assert.equal(out.phaseEnd,'');assert.equal(out.generalNotes,undefined);assert.equal(out.seriesPlan[0].load,undefined);assert.equal(out.seriesPlan[0].seriesType,'warmup');assert.equal(source.load,80);
});
test('shared editor includes library, inline series, opt-in bulk controls and model reuse',()=>{
 const html=readFileSync(new URL('../training/index.html',import.meta.url),'utf8');
 assert.match(html,/renderExerciseLibrary\(workspace/);assert.match(html,/renderInlineSeries\(card.body/);assert.match(html,/bulkPanel.hidden=!bulkMode/);assert.match(html,/extras.hidden=!editor\|\|\(!remodeling&&smart\)/);assert.match(html,/copyDay\(draft,d,letter/);assert.match(html,/reorderDayExercises\(draft,from,to\)/);
});

test('V184 exposes one add flow, and attaches the full editor only to a selected exercise',()=>{
 const html=readFileSync(new URL('../training/index.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/Adicionar ou editar exercício/);assert.match(html,/manualHome=document.createDocumentFragment\(\)/);assert.match(html,/card.body.append\(manualPanel\)/);assert.match(html,/Use \+ Adicionar exercício no treino/);assert.match(html,/btn\(manual,'Cancelar edição'/);
});
