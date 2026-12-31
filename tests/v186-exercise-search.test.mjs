import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {matchExerciseOptions} from '../training/exercise-search-v186.js';
const catalog=[{id:'1',name:'Agachamento livre',muscle:'Quadríceps',equipment:'Barra'},{id:'2',name:'Agachamento Smith',muscle:'Quadríceps'},{id:'3',name:'Cadeira abdutora',muscle:'Glúteos'},{id:'4',name:'Agachamento',muscle:'Inferiores'}];
test('instant search accepts partial names, accents, case and muscle/equipment terms',()=>{
 assert.deepEqual(matchExerciseOptions(catalog,'AGACHA').map(x=>x.id),['4','1','2']);
 assert.deepEqual(matchExerciseOptions(catalog,'quadriceps').map(x=>x.id),['1','2']);
 assert.deepEqual(matchExerciseOptions(catalog,'gluteos').map(x=>x.id),['3']);
 assert.deepEqual(matchExerciseOptions(catalog,'barra agachamento').map(x=>x.id),['1']);
 assert.deepEqual(matchExerciseOptions(catalog,'agachamento').map(x=>x.id),['4','1','2']);
 assert.deepEqual(matchExerciseOptions(catalog,'não existe'),[]);
 assert.equal(matchExerciseOptions(catalog,'').length,4);
});
test('both add flows use live search and require a chosen exercise; no duplicate dropdown',()=>{
 const html=readFileSync(new URL('../training/index.html',import.meta.url),'utf8'),src=html.slice(html.indexOf('function addExerciseDialog'),html.indexOf('dialog.showModal();pick.input.focus()}')+34);
 assert.match(src,/renderExerciseSearch\(dialog,\{el,field,catalog:ex,initial\}\)/);
 assert.match(src,/ex.find\(v=>v.id===pick.value\)/);
 assert.doesNotMatch(src,/sel\(dialog,'Exercício'/);
});
