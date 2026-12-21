import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const load=p=>import('data:text/javascript;base64,'+Buffer.from(read(p)).toString('base64'));
const {suggestFoodExchanges,withDraftFoodExchanges,appendFoodExchanges}=await load('training/food-exchanges-v1505.js');
const {tacoFoods}=await load('training/brazil-foods-v251.js');
const byId=id=>tacoFoods.find(f=>f.id===id);
const original=(id,grams=100)=>({food:byId(id),grams,alternatives:[]});
test('cooked rice offers cooked starches at the same carbohydrate quantity',()=>{
 const item=original('taco-3'),out=suggestFoodExchanges(item,tacoFoods);
 assert.ok(out.some(a=>a.food.id==='taco-91'));assert.ok(out.some(a=>a.food.id==='taco-129'));
 assert.ok(!out.some(a=>/\\bcr[ua]o?\\b/i.test(a.food.name)));
 for(const a of out){assert.equal(a.metric,'carbs');assert.ok(Math.abs(a.grams*a.food.values.carbs-item.grams*item.food.values.carbs)<.00001)}
 const doubled=suggestFoodExchanges({...item,grams:200},tacoFoods);for(const a of out){const b=doubled.find(x=>x.food.id===a.food.id);assert.ok(b);assert.ok(Math.abs(b.grams-a.grams*2)<.00001)}
});
test('cooked proteins, vegetables, fruit and oils use the appropriate numerical reference',()=>{
 for(const [id,metric] of [['taco-408','protein'],['taco-100','weight'],['taco-182','carbs'],['taco-260','fat'],['taco-561','kcal'],['taco-448','protein'],['taco-163','fat'],['taco-7','carbs']]){
  const item=original(id),out=suggestFoodExchanges(item,tacoFoods);assert.ok(out.length>0,id);
  for(const a of out){assert.equal(a.metric,metric);assert.ok(a.grams>0);assert.notEqual(a.food.id,id);assert.ok(metric==='weight'?a.grams===item.grams:Math.abs(a.grams*a.food.values[metric]-item.grams*item.food.values[metric])<.00001)}
 }
 const protein=suggestFoodExchanges(original('taco-408'),tacoFoods,{terms:['peixe','ovo','soja']});assert.ok(protein.every(a=>!['taco-301','taco-273','taco-274','taco-276','taco-293','taco-294','taco-317','taco-315','taco-318','taco-488','taco-486','taco-584'].includes(a.food.id)));
 assert.deepEqual(suggestFoodExchanges(original('taco-448'),tacoFoods,{terms:['leite']}),[]);
 const milk={id:'171265',name:'Leite integral',basis:'g',source:'USDA',values:{protein:3.15}};assert.ok(suggestFoodExchanges({food:milk,grams:100},tacoFoods).length>0);
 assert.deepEqual(suggestFoodExchanges(original('taco-458'),tacoFoods),[]); // Source has no protein value; never invent it.
});
test('unsupported foods, missing sources and incomparable carbohydrates are not fabricated',()=>{
 assert.deepEqual(suggestFoodExchanges(original('taco-4'),tacoFoods),[]);
 assert.deepEqual(suggestFoodExchanges({food:{...byId('taco-3'),source:''},grams:100},tacoFoods),[]);
 assert.deepEqual(suggestFoodExchanges({food:{...byId('taco-3'),carbBasis:'label'},grams:100},tacoFoods),[]);
});
test('draft inclusion preserves main portions and manual alternatives without duplicate IDs',()=>{
 const it=original('taco-3'),first=suggestFoodExchanges(it,tacoFoods)[0];it.alternatives=[first];
 const out=withDraftFoodExchanges([{name:'Test',items:[it]}],tacoFoods)[0].items[0];
 assert.equal(out.grams,it.grams);assert.equal(it.alternatives.length,1);assert.equal(new Set(out.alternatives.map(a=>a.food.id)).size,out.alternatives.length);
 assert.equal(appendFoodExchanges(out,tacoFoods).length,out.alternatives.length)
});
