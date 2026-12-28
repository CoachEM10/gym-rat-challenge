import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const m=await import('data:text/javascript;base64,'+Buffer.from(read('training/followup-v156.js')).toString('base64'));
const now=new Date('2026-12-26T23:30:00.000Z');
const people=[{id:'a',name:'Ágata'},{id:'b',name:'Bruna'},{id:'c',name:'Cecília'}];
const plan=(athlete,starts='2026-12-01',ends='2027-01-10',id=athlete)=>({id,athlete,starts,ends});
const session=(id,athlete,performed_at)=>({id,athlete,performed_at});
const check=(id,athlete,opens_at,submitted_at=null,reviewed_at=null)=>({id,athlete,opens_at,period_end:'2026-12-20',submitted_at,reviewed_at});
const feedback=(athlete,created_at,kind='weekly')=>({athlete,created_at,kind});
const all=(v={})=>({plans:[],sessions:[],checks:[],feedback:[],...v});
const row=(rows,id='a')=>rows.find(r=>r.id===id);
test('São Paulo day boundary and seven-day comparison, dedupe days and exclude future records',()=>{
 assert.equal(m.clubDay(new Date('2026-12-26T01:00Z')),'2026-12-25');
 const rows=m.buildFollowup(people,all({plans:[plan('a')],sessions:[
  session('1','a','2026-12-21T01:00Z'), // 20 Dec local
  session('2','a','2026-12-20T22:00Z'), // same local day
  session('3','a','2026-12-26T20:00Z'),session('4','a','2026-12-19T22:00Z'),
  session('5','a','2026-12-27T02:00Z'),session('6','b','2026-12-26T21:00Z')
 ]}),now);
 assert.deepEqual(row(rows).recent,{sessions:3,days:2});assert.deepEqual(row(rows).previous,{sessions:1,days:1});
 assert.equal(row(rows,'b').recent.days,1);assert.equal(row(rows,'c').recent.days,0);
});
test('only opened check-ins generate signals, review and overdue prioritized; reviewed check-ins ignored',()=>{
 const rows=m.buildFollowup(people,all({plans:[plan('a'),plan('b'),plan('c')],checks:[
  check('1','a','2026-12-20T23:00Z','2026-12-21T02:00Z'),
  check('2','a','2026-12-23T23:00Z'),
  check('3','b','2026-12-25T20:00Z'),
  check('4','b','2026-12-27T01:00Z'),
  check('5','c','2026-12-20T23:00Z','2026-12-21T02:00Z','2026-12-22T02:00Z')
 ]}),now);
 assert.equal(rows[0].id,'a');assert.equal(row(rows).review,1);assert.equal(row(rows).overdue,1);
 assert.equal(row(rows,'b').pending,1);assert.equal(row(rows,'b').overdue,0);
 assert.equal(row(rows,'c').review,0);assert.equal(row(rows,'c').pending,0);
});
test('48-hour boundary is exact, not a calendar-day approximation',()=>{
 const rows=m.buildFollowup(people,all({checks:[check('1','a','2026-12-24T23:30:00Z'),check('2','b','2026-12-24T23:30:01Z')]}),now);
 assert.equal(row(rows).overdue,1);assert.equal(row(rows,'b').overdue,0);
});
test('weekly vs fortnightly uses recorded periodic feedback and not training-change messages',()=>{
 const data=all({plans:people.map(p=>plan(p.id)),feedback:[feedback('a','2026-12-16T20:00Z'),feedback('b','2026-12-24T12:00Z','fortnightly'),feedback('c','2026-12-25T12:00Z','training')]});
 let rows=m.buildFollowup(people,data,now,7);assert(row(rows).flags.includes('feedback'));assert(!row(rows,'b').flags.includes('feedback'));assert(row(rows,'c').flags.includes('feedback'));
 rows=m.buildFollowup(people,data,now,15);assert(!row(rows).flags.includes('feedback'));
});
test('recently started exercises do not produce false absence and due feedback, no active plan does not imply inactivity',()=>{
 const rows=m.buildFollowup(people,all({plans:[plan('a','2026-12-25'),plan('b','2026-12-01','2026-12-25')]}),now);
 assert(!row(rows).flags.includes('frequency'));assert(!row(rows).flags.includes('feedback'));
 assert.deepEqual(row(rows,'b').flags,['noPlan']);
});
test('scheduled successor suppresses renewal warning only if continuity is guaranteed',()=>{
 const rows=m.buildFollowup(people,all({plans:[plan('a','2026-12-01','2026-12-29','a1'),plan('a','2026-12-30','2027-01-30','a2'),plan('b','2026-12-01','2026-12-29','b1'),plan('b','2027-01-01','2027-01-30','b2')]}),now);
 assert(!row(rows).flags.includes('expiring'));assert.equal(row(rows,'b').ending,'2026-12-29');assert(row(rows,'b').flags.includes('expiring'));
});
test('partial sources never yield false zero/clear/alerts, search normalizes accents',()=>{
 const rows=m.buildFollowup(people,{plans:null,sessions:null,checks:null,feedback:null},now);
 assert.deepEqual(row(rows).flags,[]);assert.equal(row(rows).recent,null);assert.equal(row(rows).review,null);assert(row(rows).partial);
 assert.deepEqual(m.filterFollowup(rows,'agata','partial').map(x=>x.id),['a']);
 assert.equal(m.filterFollowup(rows,'','clear').length,0);assert.equal(m.filterFollowup(rows,'','attention').length,0);
});
test('independent check-in warning survives a partial data query',()=>{
 const rows=m.buildFollowup(people,{plans:null,sessions:[],checks:[check('1','a','2026-12-20T23:00Z','2026-12-21T02:00Z')],feedback:null},now);
 assert.deepEqual(row(rows).flags,['review']);assert(row(rows).partial);
});
const build=(records,count=records.length)=>()=>({order(key,options){assert.equal(key,'id');assert.equal(options.ascending,true);return this},async range(start,end){return {data:records.slice(start,end+1),count,error:null}}});
test('pagination returns exact count and unique records across pages',async()=>{
 const rs=Array.from({length:8},(_,i)=>({id:String(i)}));assert.deepEqual(await m.readPages(build(rs),{pageSize:3}),rs);
 assert.deepEqual(await m.readPages(build([]),{pageSize:3}),[]);
});
test('pagination fails closed for truncation, duplicates, limit and count changes',async()=>{
 const rs=Array.from({length:7},(_,i)=>({id:String(i)}));
 await assert.rejects(m.readPages(build(rs,8),{pageSize:3}),/Página incompleta/);
 await assert.rejects(m.readPages(build([{id:'a'},{id:'a'}]),{pageSize:1}),/inconsistentes/);
 await assert.rejects(m.readPages(build(rs),{pageSize:2,max:6}),/Consulta incompleta/);
 let n=0;await assert.rejects(m.readPages(()=>({order(){return this},async range(){return {data:[{id:String(++n)}],count:n===1?3:4}}}),{pageSize:1}),/Consulta incompleta/);
});
test('query reads only scoped metadata and correctly treats a failed feedback source as unavailable',async()=>{
 const seen=[];const db={from(table){const trace={table,filters:[]};seen.push(trace);const q={select(cols,opts){trace.cols=cols;assert.equal(opts.count,'exact');return q},order(){return q},range:async()=>{if(trace.table==='gc_messages'&&trace.filters.some(x=>x[0]==='like'&&x[2].includes('quinzenal')))return {error:{message:'denied'}};return {data:[],count:0,error:null}}};for(const f of ['in','eq','like','gte','lte'])q[f]=(...args)=>{trace.filters.push([f,...args]);return q};return q}};
 const result=await m.fetchFollowup(db,people,'coach-test',now);
 assert.equal(result.feedback,null);assert.deepEqual(result.plans,[]);assert.deepEqual(result.sessions,[]);assert.deepEqual(result.checks,[]);
 assert.equal(seen.length,5);
 for(const q of seen){assert(q.filters.some(x=>x[0]==='in'&&x[1]==='athlete'&&x[2].length===3));assert(!/body|answers|sets|phone/.test(q.cols));if(q.table==='gc_messages'){assert(q.filters.some(x=>x[0]==='eq'&&x[1]==='sender'&&x[2]==='coach-test'));assert(q.filters.some(x=>x[0]==='like'&&x[1]==='body'&&x[2].endsWith('\n\n%')))}}
});
test('new centre is coach-only, prepares but never sends, reuses existing navigation and finances',()=>{
 const html=read('training/index.html'),p=read('training/periodization-v110.js'),f=read('training/followup-v156.js');
 assert.match(html,/Gym Club V158\.1 · Premium/);assert.match(html,/followup-v156\.js\?v=15600/);assert.match(html,/followup-v156\.css\?v=15600/);
 assert.match(html,/\(tab==='Financeiro'\|\|tab==='Prioridades'\)&&coach/);assert.match(html,/financeOnly:true/);
 assert.match(f,/if\(!coach\|\|!user\?\.id\)/);assert.match(f,/show\('Feedbacks','Todos',r.id,null,false,\{feedback:/);
 assert.match(p,/type.value=initialFeedback/);assert.match(p,/Prepare|Preparar feedback com meus registros/);
 assert.doesNotMatch(f,/\.insert\(|\.update\(|\.upsert\(|\.delete\(|\.invoke\(/);
});
