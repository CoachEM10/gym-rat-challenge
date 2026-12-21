import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const load=p=>import('data:text/javascript;base64,'+Buffer.from(read(p)).toString('base64'));
const {suggestFoodExchanges,withDraftFoodExchanges,appendFoodExchanges,foodPortionEnergy,sameCalorieExchange}=await load('training/food-exchanges-v1505.js');
const {tacoFoods}=await load('training/brazil-foods-v251.js');
const byId=id=>tacoFoods.find(f=>f.id===id);
const original=(id,grams=100)=>({food:byId(id),grams,alternatives:[]});
const equivalent=(item,out)=>{assert.ok(out.length>0,item.food.id);for(const a of out){assert.equal(a.metric,'kcal');assert.ok(a.grams>0);assert.notEqual(a.food.id,item.food.id);assert.ok(Math.abs(foodPortionEnergy(item)-foodPortionEnergy(a))<.00001);assert.equal(sameCalorieExchange(item,a),true)}};
test('breakfast bread offers cuscuz, tapioca with butter and cooked sweet potato at equal calories',()=>{
 const item=original('taco-53',50),out=suggestFoodExchanges(item,tacoFoods);equivalent(item,out);
 for(const id of ['taco-533','taco-551','taco-88'])assert.ok(out.some(a=>a.food.id===id),id);
 const doubled=suggestFoodExchanges({...item,grams:100},tacoFoods);
 for(const a of out){const b=doubled.find(x=>x.food.id===a.food.id);assert.ok(b);assert.ok(Math.abs(b.grams-a.grams*2)<.00001)}
});
test('cooked rice, proteins, vegetables, fruit and oils preserve the energy of the original food',()=>{
 for(const id of ['taco-3','taco-408','taco-100','taco-182','taco-260','taco-561','taco-448','taco-163','taco-7']){const item=original(id),out=suggestFoodExchanges(item,tacoFoods);equivalent(item,out)}
 const rice=suggestFoodExchanges(original('taco-3'),tacoFoods);assert.ok(rice.some(a=>a.food.id==='taco-91'));assert.ok(rice.some(a=>a.food.id==='taco-129'));assert.ok(!rice.some(a=>/\\bcr[ua]o?\\b/i.test(a.food.name)));
 const protein=suggestFoodExchanges(original('taco-408'),tacoFoods,{terms:['peixe','ovo','soja']});assert.ok(protein.every(a=>!['taco-301','taco-273','taco-274','taco-276','taco-293','taco-294','taco-317','taco-315','taco-318','taco-488','taco-486','taco-584'].includes(a.food.id)));
 assert.deepEqual(suggestFoodExchanges(original('taco-448'),tacoFoods,{terms:['leite']}),[]);
 const milk={id:'171265',name:'Leite integral',basis:'g',source:'USDA',values:{kcal:61,protein:3.15}};equivalent({food:milk,grams:100},suggestFoodExchanges({food:milk,grams:100},tacoFoods));
});
test('unsupported foods, missing sources or unavailable calories never invent exchanges',()=>{
 assert.deepEqual(suggestFoodExchanges(original('taco-4'),tacoFoods),[]);
 assert.deepEqual(suggestFoodExchanges({food:{...byId('taco-3'),source:''},grams:100},tacoFoods),[]);
 assert.deepEqual(suggestFoodExchanges(original('taco-458'),tacoFoods),[]);
 assert.deepEqual(suggestFoodExchanges({food:{...byId('taco-3'),values:{carbs:28}},grams:100},tacoFoods),[]);
});
test('draft inclusion preserves manual alternatives; old macro exchanges are not labeled calorie-equivalent',()=>{
 const it=original('taco-3'),first=suggestFoodExchanges(it,tacoFoods)[0];it.alternatives=[{...first,metric:'carbs',grams:first.grams*.8}];
 assert.equal(sameCalorieExchange(it,it.alternatives[0]),false);
 const out=withDraftFoodExchanges([{name:'Test',items:[it]}],tacoFoods)[0].items[0];
 assert.equal(out.grams,it.grams);assert.equal(it.alternatives.length,1);assert.deepEqual(out.alternatives[0],it.alternatives[0]);assert.equal(new Set(out.alternatives.map(a=>a.food.id)).size,out.alternatives.length);
 assert.equal(appendFoodExchanges(out,tacoFoods).length,out.alternatives.length)
});
