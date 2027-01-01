import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
test('student opens current exercise execution directly and can return to consultation',()=>{
 const html=read('training/index.html'),p=read('training/performance.js');
 assert.match(html,/filter!=='Ficha'&&preferred&&letter\)return perf\(user.id,preferred,letter/);
 assert.match(p,/open:\(\)=>coach\?show\('Aluno','Treinos',id\):show\('Treinar','Ficha'\)/);
 assert.match(html,/gc189-session-tabs/);
});
test('explicit done control uses actual inputs, preserves valid-series distinction, starts rest and takes snapshot',()=>{
 const html=read('training/index.html');
 assert.match(html,/Marcar série como feita/);assert.match(html,/done.checked&&!valid\(r\)/);assert.match(html,/rest\(resolveSeriesRest\(prescribed.rest,x.rest\)\)/);
 assert.match(html,/r.prescribed.seriesType==='valid'/);assert.match(html,/pausedRest/);assert.match(read('training/session-drafts.js'),/pausedRest:v.pausedRest/);
});
test('coach can explicitly register current prescription independent of modality',()=>{
 assert.match(read('training/workspace-v10.js'),/coach:true,hasVideo,showVideo,onStart:/);
 assert.match(read('training/performance.js'),/coach\?!people.some\(p=>p.id===id\):id!==user.id/);
});
