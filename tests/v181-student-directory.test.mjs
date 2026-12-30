import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studentCycle,studentAttention,needsAttention,dateLabel} from '../training/student-directory-v181.js';
test('cycles use inclusive validity dates, select latest active ficha and never invent plan or billing status',()=>{
 const a={id:'a',title:'Ficha A',starts:'2026-12-01',ends:'2026-12-31'}, b={id:'b',title:'Ficha B',starts:'2026-12-24',ends:'2027-01-20'};
 assert.deepEqual(studentCycle([a,b], '2026-12-30'),{plan:b,week:1,weeks:4,percent:25,multiple:true});
 assert.equal(studentCycle([a], '2027-01-01'),null);
 assert.equal(studentCycle([{starts:'2026-02-30',ends:'2026-12-31'}], '2026-12-30'),null);
 assert.equal(studentCycle([a], '2026-12-31').percent,100);
 assert.equal(dateLabel('2026-12-31'),'31/12/2026');
});
test('attention uses actual workout data and partial session data is never treated as absence',()=>{
 const p={active:[{}],ss:[],expiring:false};
 assert.equal(needsAttention(p),true);assert.equal(needsAttention(p,true),false);
 assert.equal(studentAttention(p,true).status,'unknown');assert.equal(studentAttention(p).status,'attention');
 assert.equal(studentAttention({...p,active:[]},true).status,'inactive');
 assert.equal(studentAttention({...p,expiring:true},true).status,'expiring');
 assert.equal(studentAttention({...p,ss:[{}]}).label,'Em dia');
});
test('V181 uses actual existing routes, preserved admin tools, and no synthetic records',()=>{
 const h=readFileSync(new URL('../training/index.html',import.meta.url),'utf8'),w=readFileSync(new URL('../training/workspace-v10.js',import.meta.url),'utf8');
 assert.match(h,/studentCycle\(p.active/);assert.match(h,/needsAttention\(p,incomplete\)/);
 assert.match(h,/\+ Novo aluno/);assert.match(h,/assignmentTools\(s,list,update\)/);
 assert.match(w,/profileTabs\(section/);assert.match(w,/\['Remontagem de treino','Prescrição','Remontagem'\]/);
 assert.match(w,/\['Mensalidades','Financeiro'\]/);
 assert.doesNotMatch(h,/Mariana Costa|Juliana Almeida/);
});
