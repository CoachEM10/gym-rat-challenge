import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const {packGeneralModel,restoreGeneralModel}=await import('data:text/javascript;base64,'+Buffer.from(read('training/coach-general-v1501.js')).toString('base64'));
const food={id:'rice',name:'Arroz',values:{kcal:130}};
test('general models are data-minimized and not bound to an athlete',()=>{
 const out=packGeneralModel('Receitas de exemplo',[{name:'Almoço',athlete:'secret',time:'13:00',instructions:'patient note',items:[{food,grams:120,alternatives:[{}],locked:true}]}]);
 assert.deepEqual(out,{title:'Receitas de exemplo',meals:[{name:'Almoço',items:[{id:'rice',grams:120,locked:true}]}]});
 const restored=restoreGeneralModel(out,[food]);assert.equal(restored[0].items[0].grams,120);assert.equal(restored[0].time,'');assert.deepEqual(restored[0].items[0].alternatives,[]);assert.throws(()=>restoreGeneralModel(out,[]));assert.throws(()=>packGeneralModel('Test',[{items:[{food,grams:0}]}]));
});
test('coach general tools retain professional publication and clinical import separation',()=>{
 const s=read('training/nutrition-v112.js');assert.match(s,/if\(authorized\)\{const publish=/);assert.match(s,/if\(t.clinical&&!authorized\)throw Error/);assert.match(s,/if\(!authorized\)\{modelPanel.open=false;const general=renderCoachGeneralTools/);assert.match(s,/if\(authorized&&\(!athlete\|\|!snapshot\?\.anam_id\|\|!await checkImportAccess\(athlete\)\)\)throw Error\('Aluno sem autorização ativa\.'/);
});