import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../training/nutrition-v112.js',import.meta.url),'utf8').replace(/^import .+;$/gm,'');
const {mealTemplates,baseFoods,templateForGoal,loadMealTemplate,total,scaleMealSet,validWeightModelReference}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
test('general weight-oriented template has complete energy data, four editable meals and goal mapping',()=>{
 const t=mealTemplates.find(x=>x.id==='weight-loss');assert.ok(t);assert.ok(!t.clinical);
 assert.equal(templateForGoal('weight'),t.id);
 const meals=loadMealTemplate(t.id,baseFoods);
 assert.deepEqual(meals.map(m=>m.name),['Café da manhã','Almoço','Lanche','Jantar']);
 assert.ok(meals.every(m=>m.items.length>0&&m.items.every(it=>it.grams>0&&!it.locked)));
 assert.ok(total(meals.flatMap(m=>m.items)).kcal.complete);
 const ref=2300,scaled=scaleMealSet(meals,ref);
 assert.ok(Math.abs(total(scaled.flatMap(m=>m.items)).kcal.value-ref)<.01);
});
test('weight model reference guard rejects excessive general reductions and invalid energy',()=>{
 assert.equal(validWeightModelReference(2300,2500),true);
 assert.equal(validWeightModelReference(2500,2500),true);
 assert.equal(validWeightModelReference(1200,2500),false);
 assert.equal(validWeightModelReference(1800,2500),false);
 assert.equal(validWeightModelReference(1500,1900),false);
 assert.equal(validWeightModelReference('',null),false);
});
