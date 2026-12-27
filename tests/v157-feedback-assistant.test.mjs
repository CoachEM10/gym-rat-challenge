import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const toModule=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const m=await import(toModule(read('training/feedback-v157.js').replace("'./followup-v156.js?v=15600'",JSON.stringify(toModule(read('training/followup-v156.js'))))));
const now=new Date('2026-12-27T22:30:00Z');
const set=(kg,opts={})=>({exercise_id:'e',name:'Leg press',kg,reps:10,rir:2,seriesType:'valid',...opts});
const session=(id,performed_at,sets,athlete='a')=>({id,athlete,performed_at,sets});
const check=(id,submitted_at,options={})=>({id,athlete:'a',kind:'weekly',period_end:'2026-12-20',submitted_at,planned:'5',done:'4',sleep:'7',energy:'8',recovery:'6',pain:'Não',...options});
const plan=(id,title,starts,ends,athlete='a')=>({id,athlete,title,starts,ends});
const report=(v={})=>m.buildFeedbackReport({athlete:'a',name:'Ana Souza',kind:'weekly',sessions:[],checks:[],plans:[],now,...v});
test('weekly, fortnightly and training exchange windows are equal-length and São Paulo based',()=>{
 const w=m.feedbackWindow('weekly',now);assert.deepEqual(w,{period:7,start:'2026-12-21',end:'2026-12-27',previousStart:'2026-12-14',previousEnd:'2026-12-20'});
 assert.equal(m.feedbackWindow('fortnightly',now).period,15);assert.equal(m.feedbackWindow('training',now).period,30);
 assert.equal(m.feedbackWindow('weekly',new Date('2026-12-27T01:00Z')).end,'2026-12-26');
 assert.throws(()=>m.feedbackWindow('workout',now),/tipo/);
});
test('session aggregates ignore other athletes, duplicated IDs, future logs and warmup/cardio/extra sets',()=>{
 const one=session('1','2026-12-21T01:00Z',[set(50)]); // 20 Dec local
 const two=session('2','2026-12-21T15:00Z',[set(60),set(100,{seriesType:'warmup'}),set(100,{extra:true}),set(100,{kind:'cardio'}),set(null),set(30,{reps:0}),set(0)]);
 const r=report({sessions:[one,two,two,session('3','2026-12-21T19:00Z',[set(70)]),session('4','2026-12-28T01:00Z',[set(999)]),session('5','2026-12-23T12:00Z',[set(999)],'b')]});
 assert.deepEqual(r.stats,{sessions:2,days:1,validSets:3,volume:1300});assert.deepEqual(r.previousStats,{sessions:1,days:1,validSets:1,volume:500});
 assert.equal(r.loads[0].load,70);assert.equal(r.loads[0].previous,50);assert.equal(r.loads[0].delta,20);
});
test('load comparison demands same exercise ID, reps, actual RIR and recorded prescription',()=>{
 const r=report({sessions:[session('a','2026-12-18T14:00Z',[set(50),set(50,{exercise_id:'b',name:'Rosca',rir:null}),set(60,{exercise_id:'c',name:'Remada',prescribed:{method:'Tradicional'}}),set(30,{exercise_id:'d',name:'Flexora'})]),session('b','2026-12-24T15:00Z',[set(65,{reps:12}),set(60,{rir:null}),set(90,{exercise_id:'b',rir:null}),set(70,{exercise_id:'c',prescribed:{method:'Drop set'}}),set(20,{exercise_id:'d',name:'Flexora'})])]});
 assert.deepEqual(r.loads.map(x=>[x.name,x.previous,x.load]),[['Flexora',30,20]]);
});
test('unavailable source and incomplete sets are distinct from zero',()=>{
 let r=report({sessions:null,checks:null});assert.equal(r.stats,null);assert.equal(r.loads,null);assert.equal(r.check,null);assert.deepEqual(r.unavailable,['treinos','check-ins']);assert.doesNotMatch(m.feedbackMessage(r),/0 sessão/);
 r=report({sessions:[session('a','2026-12-26T15:00Z',null)]});assert.equal(r.stats.sessions,1);assert.equal(r.stats.validSets,null);assert.equal(r.stats.volume,null);assert(r.unavailable.includes('séries'));assert.equal(r.loads,null);
});
test('check-ins scoped to actual submission and comparable kind, missing values not zero',()=>{
 const r=report({checks:[
  check('1','2026-12-19T12:00Z',{done:'3',sleep:'6'}),
  check('2','2026-12-18T12:00Z',{kind:'monthly',sleep:'3'}),
  check('3','2026-12-26T12:00Z',{planned:'5',done:'0',sleep:'',pain:'Sim'}),
  check('4','2026-12-27T23:00Z',{done:'7'}),
  check('5','2026-12-26T13:00Z',{athlete:'b',done:'6'}),
 ]});
 assert.equal(r.check.current,1);assert.equal(r.check.previous,2);assert.equal(r.check.latest.done,0);assert.equal(r.check.latest.sleep,null);assert.equal(r.check.latest.pain,true);assert.equal(r.check.prior.sleep,6);
 const message=m.feedbackMessage(r);assert.match(message,/zero|0 de 5/);assert.match(message,/relatou dor ou incômodo/);assert.doesNotMatch(message,/sono 0/);
});
test('training feedback shows true active and upcoming plan data; ambiguity is explicit',()=>{
 const r=report({kind:'training',plans:[plan('p1','Bloco anterior','2026-12-01','2026-12-31'),plan('p2','Novo bloco','2027-01-01','2027-02-10'),plan('p3','Outro','2027-01-05','2027-02-09'),plan('p4','Outra pessoa','2027-01-01','2027-01-31','b'),plan('p5','Futuro distante','2027-03-01','2027-03-31')]});
 assert.equal(r.plan.active.length,1);assert.equal(r.plan.upcoming.length,2);
 const msg=m.feedbackMessage(r);assert.match(msg,/Bloco anterior/);assert.match(msg,/2 fichas programadas/);assert.doesNotMatch(msg,/Outra pessoa|Futuro distante/);assert.match(msg,/Orientações para a próxima ficha/);
});
test('no fabricated plan, frequency or check-in when records are absent',()=>{
 const r=report({kind:'training'}),msg=m.feedbackMessage(r);assert.match(msg,/Não localizei treinos registrados/);assert.match(msg,/Não localizei check-in/);assert.match(msg,/Não há ficha ativa/);assert.match(msg,/Não localizei próxima ficha/);assert.doesNotMatch(msg,/não treinou|não cumpriu/);
});
test('message stays under original 2000 chars including type and preserves review fields',()=>{
 const r=report({name:'A'.repeat(200),kind:'training',plans:[plan('p1','N'.repeat(250),'2026-12-01','2026-12-31'),plan('p2','P'.repeat(250),'2027-01-01','2027-02-01')],sessions:[session('1','2026-11-20T16:00Z',[set(10,{name:'E'.repeat(250)})]),session('2','2026-12-26T16:00Z',[set(20,{name:'E'.repeat(250)})])],checks:[check('1','2026-12-26T12:00Z',{pain:'Sim'})]});
 const msg=m.feedbackMessage(r);assert(('Feedback de troca de treino\n\n'+msg).length<=2000);for(const marker of ['[revisar]','[conversar com o aluno]','[definir após revisão]'])assert(msg.includes(marker));
});
test('human review gate blocks unresolved placeholders, unapproved draft and changed type',()=>{
 const valid={generated:true,kind:'weekly',generatedKind:'weekly',approved:true,message:'Texto revisado'};
 assert.doesNotThrow(()=>m.validateFeedbackReview(valid));assert.doesNotThrow(()=>m.validateFeedbackReview({generated:false}));
 assert.throws(()=>m.validateFeedbackReview({...valid,approved:false}),/Confirme/);
 assert.throws(()=>m.validateFeedbackReview({...valid,message:'A [revisar]'}),/Complete/);
 assert.throws(()=>m.validateFeedbackReview({...valid,kind:'fortnightly'}),/tipo/);
});
test('query restricts athlete, selects numeric check-in projections, and suppresses failed sources',async()=>{
 const seen=[];const db={from(table){const t={table,filters:[]};seen.push(t);const q={select(cols,opts){t.cols=cols;assert.equal(opts.count,'exact');return q},order(){return q},range:async()=>t.table==='gc_cycle_checkins'?{error:{message:'denied'}}:{data:[],count:0,error:null}};
 for(const k of ['eq','gte','lte'])q[k]=(...args)=>{t.filters.push([k,...args]);return q};return q}};
 await assert.rejects(m.fetchFeedbackReport({db,coach:false,athlete:'a',kind:'weekly',now}),/área profissional/);assert.equal(seen.length,0);
 const r=await m.fetchFeedbackReport({db,coach:true,athlete:'a',name:'Ana',kind:'training',now});assert.equal(r.check,null);assert.deepEqual(r.stats,{sessions:0,days:0,validSets:0,volume:0});assert.equal(seen.length,3);
 for(const q of seen){assert(q.filters.some(f=>f[0]==='eq'&&f[1]==='athlete'&&f[2]==='a'));assert.doesNotMatch(q.cols,/phone|notes|pain_detail|difficulty|weight|answers,/);}
 assert.match(seen.find(q=>q.table==='gc_cycle_checkins').cols,/sleep:answers->>sleep/);
});
test('evidence renders accessible factual summary and flags partial data and reported pain',()=>{
 class Node{constructor(tag,text=''){this.tag=tag;this.textContent=text??'';this.children=[];this.attrs={}}append(x){this.children.push(x)}replaceChildren(){this.children=[]}setAttribute(k,v){this.attrs[k]=v}}
 const el=(t,v,p)=>{const n=new Node(t,v);p.append(n);return n};
 const root=new Node('div'),r=report({sessions:null,checks:[check('1','2026-12-26T12:00Z',{pain:'Sim'})]});
 m.renderFeedbackEvidence(root,{el,report:r});const rendered=JSON.stringify(root);assert.match(rendered,/Relatório individual/);assert.match(rendered,/Consulta parcial/);assert.match(rendered,/Dor ou incômodo autorrelatado/);assert.match(rendered,/Comparações de carga e check-in/);
});
test('integration preserves message send path and prohibits silent overwrite and cross-student draft',()=>{
 const html=read('training/index.html'),p=read('training/periodization-v110.js'),f=read('training/feedback-v157.js');
 assert.match(html,/Gym Club V157\.1 · Premium/);assert.match(html,/feedback-v157\.css\?v=15700/);assert.match(p,/feedback-v157\.js\?v=15700/);assert.match(p,/if\(!active\(\)\|\|!people.some/);assert.match(p,/if\(type.value!==requestedKind\|\|input.value!==original\)/);
 assert.match(p,/validateFeedbackReview\(\{generated,kind:type\?\.value,generatedKind,approved:review\?\.checked,message\}\)/);
 assert.match(p,/input.addEventListener\('input',\(\)=>\{if\(generated\)review.checked=false/);assert.match(p,/db.from\('gc_messages'\).insert\(\{athlete:id,body\}\)/);
 assert.doesNotMatch(f,/\.insert\(|\.update\(|\.upsert\(|\.delete\(|\.invoke\(/);
});
