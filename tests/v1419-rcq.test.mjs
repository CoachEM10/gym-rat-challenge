import test from 'node:test';
import assert from 'node:assert/strict';
import {buildReport} from '../training/anam-report-v104.js';

const rcq=(waist,hip,reference='Feminina',age='35',pregnancy='Não')=>buildReport({
 'Dados pessoais':{'Idade':age,'Referência antropométrica (opcional)':reference},
 Medidas:{'Cintura (cm)':waist,'Quadril (cm)':hip},
 'Saúde':{'Gestação atual (opcional)':pregnancy}
}).cards.find(c=>c.name==='RCQ');

test('RCQ explains health purpose and current risk without changing thresholds',()=>{
 for(const [ref,cuts] of [['Feminina',[0.85,0.90]],['Masculina',[0.90,1.00]]]){
  const samples=[[cuts[0]-0.01,'Faixa de menor risco','faixa de menor risco'],[cuts[0],'Risco aumentado','faixa de risco aumentado'],[cuts[1]-0.01,'Risco aumentado','faixa de risco aumentado'],[cuts[1],'Risco substancialmente aumentado','faixa de risco substancialmente aumentado']];
  for(const [ratio,status,meaning] of samples){
   const result=rcq(String(Math.round(ratio*100)),'100',ref);
   assert.equal(result.status,status);
   assert.deepEqual(result.scale.segments.slice(0,2).map(s=>s.to),cuts);
   assert.deepEqual(result.scale.segments.map(s=>s.label),['Menor risco','Risco aumentado','Risco substancialmente aumentado']);
   assert.match(result.detail,/distribuição da gordura corporal/);
   assert.match(result.detail,/diabetes tipo 2, pressão alta e doenças cardiovasculares/);
   assert.match(result.detail,/indicador de triagem, não um diagnóstico/);
   assert.ok(result.detail.includes(meaning));
  }
 }
});
test('Missing, underage, pregnant and unspecified reference remain unclassified',()=>{
 const missing=rcq('','100');
 assert.equal(missing.status,'Sem dados');
 assert.match(missing.detail,/informe as medidas/);
 for(const result of [rcq('88','100',''),rcq('88','100','Feminina','17'),rcq('88','100','Feminina','35','Sim')]){
  assert.equal(result.status,'Sem classificação automática');
  assert.equal(result.scale,undefined);
  assert.match(result.detail,/distribuição da gordura corporal/);
  assert.match(result.detail,/Sem classificação automática/);
 }
});
