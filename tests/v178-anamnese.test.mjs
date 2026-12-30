import test from 'node:test';import assert from 'node:assert/strict';
import {anamneseTrainingProfile,answerText} from '../training/anamnese-profile-v178.js';
test('imports structured data and retains the full questionnaire without inventing missing fields',()=>{
 const p=anamneseTrainingProfile({'Dados pessoais':{'Objetivo principal':'Hipertrofia'},Treino:{'Dias disponíveis':['segunda','quarta','sexta'],'Dias de musculação por semana (0 a 7)':3,'Duração disponível por sessão':'45 minutos','Experiência com musculação':'Intermediário'},'Saúde':{'Restrições médicas e orientações profissionais':'Não'},'Rotina':{'Sono':'7 horas'}});
 assert.equal(p.frequency,3);assert.deepEqual(p.days,[0,2,4]);assert.equal(p.sessionMinutes,45);assert.equal(p.level,2);assert.equal(p.groups.length,4);assert.equal(p.warnings.length,0);assert.equal(p.priority,null);assert.equal(answerText(['a','b']),'a, b');
});
test('flags contradictory schedules and restrictions instead of silently resolving them',()=>{
 const p=anamneseTrainingProfile({Treino:{'Dias disponíveis':'segunda, quarta','Dias de musculação por semana (0 a 7)':4,'Histórico de lesões e limitações':'Dor relatada'}});
 assert.equal(p.frequency,null);assert.equal(p.warnings.length,2);assert.equal(p.sessionMinutes,null);
});
