import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studentTabs,validCardio,cardioInstructions,duration,renderGeneralNotes} from '../training/student-tabs-v190.js';
const read=p=>readFileSync(p,'utf8');
function el(tag,text,parent){const n={tag,text,children:[],attributes:{},hidden:false,setAttribute(k,v){this.attributes[k]=v},focus(){this.focused=true}};parent?.children.push(n);return n}
test('three sections keep the same mounted nodes, keyboard navigation and selected state',()=>{
 const root=el('main'),changes=[],tabs=studentTabs(root,{el,onChange:k=>changes.push(k)});
 assert.deepEqual(Object.keys(tabs.panels),['workout','cardio','notes']);
 const input=el('input','',tabs.panels.workout);input.value='20';
 const bar=tabs.root.children[0];assert.deepEqual(bar.children.map(b=>b.text),['O treino do dia','Meu cárdio','Observações gerais']);
 assert.equal(tabs.panels.workout.hidden,false);assert.equal(tabs.panels.cardio.hidden,true);
 bar.children[1].onclick();assert.equal(tabs.panels.cardio.hidden,false);assert.equal(tabs.panels.workout.hidden,true);
 bar.children[1].onkeydown({key:'ArrowRight',preventDefault(){}});assert.equal(tabs.panels.notes.hidden,false);
 tabs.select('workout');assert.equal(tabs.panels.workout.children[0],input);assert.equal(input.value,'20');assert.deepEqual(changes,['workout','cardio','notes','workout']);
});
test('cardio directions follow the actual prescribed intervals and do not invent additional duration',()=>{
 const z={warm:3,cool:3,seq:[840],rest:0};
 assert.ok(validCardio(z));assert.deepEqual(cardioInstructions(z).map(x=>x[0]),['Aquecimento · 3 min','Parte principal','Volta à calma · 3 min']);
 assert.match(cardioInstructions(z)[1][1],/14 min/);assert.equal(duration(1200),'20 min');
 assert.ok(!validCardio({seq:[]}));assert.ok(!validCardio({seq:[-1]}));assert.deepEqual(cardioInstructions({seq:[60],guide:{}}),[]);
});
test('execution keeps original set and rest engine, separate cardio and trainer notes, light default',()=>{
 const html=read('training/index.html');assert.match(html,/renderStudentTabs\(s,\{el\}\)/);assert.match(html,/cardioRun\(cardioPanel,x,cardioRecords\)/);assert.match(html,/rest\(resolveSeriesRest\(prescribed.rest,x.rest\)\)/);assert.match(html,/generalNotesOf\(p.days\)/);assert.match(html,/renderGeneralNotes\(notesPanel,/);
 assert.match(read('appearance.js'),/preference='light'/);assert.match(read('appearance.css'),/--gc-card:#fff/);
});

test('general notes welcome students, retain coach instructions and direct students to the professor',()=>{const parent=el('div');const section=renderGeneralNotes(parent,{el,notes:'Orientação individual do professor',goal:'Objetivo do dia'});const text=section.children.map(x=>x.text||'').join(' ');assert.match(text,/Bem-vinda ao programa/);assert.match(text,/Orientação individual do professor/);assert.match(text,/Objetivo do dia/);assert.match(text,/consulte seu professor/);assert.doesNotMatch(text,/sono|Mais opções/i);assert.equal(section.children.find(x=>x.tag==='ul').children.length,4)});
