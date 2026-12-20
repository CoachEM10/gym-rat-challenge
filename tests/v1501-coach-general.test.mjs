import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {packGeneralModel,restoreGeneralModel,fitGeneralMacros}=await import('data:text/javascript;base64,'+Buffer.from(read('training/coach-general-v1501.js')).toString('base64'));
const food={id:'rice',name:'Arroz',values:{kcal:130}};
test('general models are data-minimized and not bound to an athlete',()=>{
 const out=packGeneralModel('Receitas de exemplo',[{name:'Almoço',athlete:'secret',time:'13:00',instructions:'patient note',items:[{food,grams:120,alternatives:[{}],locked:true}]}]);
 assert.deepEqual(out,{title:'Receitas de exemplo',meals:[{name:'Almoço',items:[{id:'rice',grams:120,locked:true}]}]});
 const restored=restoreGeneralModel(out,[food]);assert.equal(restored[0].items[0].grams,120);assert.equal(restored[0].time,'');assert.deepEqual(restored[0].items[0].alternatives,[]);assert.throws(()=>restoreGeneralModel(out,[]));assert.throws(()=>packGeneralModel('Test',[{items:[{food,grams:0}]}]));
});
test('coach general tools retain professional publication and clinical import separation',()=>{
 const s=read('training/nutrition-v112.js');assert.match(s,/if\(authorized\)\{const publish=/);assert.match(s,/if\(t.clinical&&!authorized\)throw Error/);assert.match(s,/if\(!authorized\)\{modelPanel.open=false;const general=renderCoachGeneralTools/);assert.match(s,/if\(authorized&&\(!athlete\|\|!snapshot\?\.anam_id\|\|!await checkImportAccess\(athlete\)\)\)throw Error\('Aluno sem autorização ativa\.'/);
});
test('general macro fitting maintains reference energy, locks and bounded adjustments',()=>{
 const a={id:'a',values:{kcal:100,carbs:25,protein:0,fat:0}},b={id:'b',values:{kcal:100,carbs:0,protein:25,fat:0}},c={id:'c',values:{kcal:100,carbs:0,protein:0,fat:100/9}};
 const meals=[{name:'Synthetic',items:[{food:a,grams:100,locked:true},{food:b,grams:100},{food:c,grams:100}]}];
 const total=items=>Object.fromEntries(['kcal','carbs','protein','fat'].map(k=>[k,{value:items.reduce((v,x)=>v+x.grams*x.food.values[k]/100,0),complete:true}]));
 const scale=(ms,e)=>{const clone=structuredClone(ms),items=clone.flatMap(m=>m.items),fixed=total(items.filter(x=>x.locked)).kcal.value,flex=total(items.filter(x=>!x.locked)).kcal.value;items.filter(x=>!x.locked).forEach(x=>x.grams*=(e-fixed)/flex);return clone};
 const fit=ms=>{const clone=structuredClone(ms);clone[0].items[1].grams=130;clone[0].items[2].grams=70;return {meals:clone}};
 const result=fitGeneralMacros(meals,300,{kcal:300,carbs:25,protein:32.5,fat:70/9},{scale,fit,total});
 assert.equal(result.meals[0].items[0].grams,100);assert.equal(result.meals[0].items[1].grams,125);assert.equal(result.meals[0].items[2].grams,75);assert.ok(Math.abs(total(result.meals[0].items).kcal.value-300)<1e-8);assert.equal(meals[0].items[1].grams,100);
 const fallback=fitGeneralMacros(meals,300,{kcal:300,carbs:25,protein:32.5,fat:70/9},{scale,fit:()=>{throw Error('data incomplete')},total});assert.match(fallback.note,/Não foi possível/);assert.equal(fallback.meals[0].items[1].grams,100);
});
