import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../training/nutrition-v112.js',import.meta.url),'utf8');
const isolated=source.slice(source.indexOf('const n=v=>'),source.indexOf('export const nutrients='))+source.slice(source.indexOf('export function metabolic('),source.indexOf('export function grams('));
const {metabolic,energyActivityLabel,energyBreakdown,redistributeMacros}=await import('data:text/javascript;base64,'+Buffer.from(isolated).toString('base64'));
test('energy cards use the same existing estimate and PAL, including exact display decomposition',()=>{const result=metabolic({age:30,weight:65,height:165,sex:'F',gestation:'no'});assert.equal(result.suggested,'msj');const rest=result.values.find(r=>r.id===result.suggested).kcal;assert.equal(rest,1370.25);const e=energyBreakdown(rest,1.6);assert.equal(e.total,rest*1.6);assert.equal(e.rest+e.extra,e.total);assert.equal(e.restPercent,62.5);assert.equal(energyBreakdown(rest,1).extra,0);for(const v of [null,0,.9,3.01,NaN,Infinity])assert.equal(energyBreakdown(rest,v),null)});
test('activity labels reflect unchanged PAL ranges and clinical guards',()=>{assert.equal(energyActivityLabel(1.4),'Atividade leve');assert.equal(energyActivityLabel(1.69),'Atividade leve');assert.equal(energyActivityLabel(1.7),'Atividade moderada');assert.equal(energyActivityLabel(2),'Atividade elevada');assert.equal(energyActivityLabel(2.4),'Atividade elevada');assert.equal(energyActivityLabel(2.5),'PAL personalizado');assert.throws(()=>metabolic({age:30,weight:65,height:165,sex:'F',gestation:'yes'}))});

test('macro redistribution uses the professionally entered split, conserves energy to rounding precision, and changes both residual macros',()=>{
 const a=redistributeMacros(2000,200,45),b=redistributeMacros(2000,225,45);
 assert.ok(a&&b);assert.equal(b.carbs,225);assert.ok(b.protein<a.protein&&b.fat<a.fat);
 for(const r of [a,b]){assert.ok(Math.abs(r.kcal-2000)<=.05);assert.ok(Math.abs(r.protein*4/r.remaining-.45)<.001)}
 const c=redistributeMacros(2200,225,45);assert.ok(c.protein>b.protein&&c.fat>b.fat);
 for(const args of [[2000,500,45],[2000,600,45],[2000,200,''],[2000,200,0],[2000,200,100],[2000,-1,45],[NaN,200,45],[2000,Infinity,45],[0,200,45]])assert.equal(redistributeMacros(...args),null);
});
