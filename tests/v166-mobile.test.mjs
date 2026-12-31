import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('training/index.html'),app=read('app.js'),root=read('index.html'),css=read('training/mobile-v166.css');
test('V166 root and embedded training build are cache-busted together',()=>{
 assert.match(root,/name="gc-shell-version" content="18700"/);
 assert.match(root,/app\.js\?v=club-18700/);
 assert.match(app,/frame.src='\/training\/\?v=18700&desktop=14000&mode='/);
 assert.match(html,/name="gc-media-version" content="18700"/);
 assert.match(html,/mobile-v166\.css\?v=16600/);
 assert.match(html,/Gym Club V187 · Premium/);
});
test('mobile shortcuts use the real routes, retain desktop navigation and keep Play and challenge',()=>{
 const start=html.indexOf('function mobileShortcut('),end=html.indexOf('\nif(coach){for(const [key,label]',start);
 const src=html.slice(start,end);
 const clicks=[],clones=[],nodes=[];
 const nav={querySelector:()=>({cloneNode:()=>{clones.push(true);return {svg:true}}})};
 const show=(...args)=>clicks.push(args);
 const btn=(parent,label,fn)=>{const b={label,fn,dataset:{},prepend(x){this.icon=x},setAttribute(k,v){this[k]=v}};nodes.push(b);return b};
 let closed=0;const closeMore=()=>closed++;
 const make=Function('btn','nav','show','closeMore','coach',src+';return mobileShortcut')(btn,nav,show,closeMore,true);
 for(const [key,label] of [['Alunos','Alunos'],['Treino','Treino'],['Desafio','Desafio']]){const button=make(key,label,{});assert.equal(button.dataset.mobileTab,key);assert.equal(button['aria-label'],label);assert.equal(button.icon.svg,true);button.fn()}
 assert.equal(closed,3);assert.equal(clones.length,3);
 assert.deepEqual(clicks.map(x=>x[0]),['Alunos','Treino','Desafio']);assert.ok(clicks.every(x=>x[4]===true));
 assert.match(html,/mobileShortcut\('Treinar','Treino'/);assert.match(html,/coachMainAreas=\['Alunos','Treino','Play'/);
 assert.match(css,/\[data-gc-role=student\] #nav>button\[data-tab=Play\]/);
 assert.match(css,/\.gc166-mobile-shortcut,\.gc166-mobile-menu-shortcut\{display:none!important\}/);
});
test('directory retains scoped search, bulk actions, avatar, modality and access to each individual workflow',()=>{
 assert.match(html,/tab==='Alunos'&&coach/);assert.match(html,/gc166-student-directory/);
 assert.match(html,/aria-label','Filtrar alunos'/);
 assert.match(html,/assignmentTools\(s,list,update\)/);
 assert.match(html,/work\(\)\.getFavorites\(\)/);
 assert.match(html,/show\('Aluno','Todos',p.id\)/);
 assert.match(html,/\['Nutrição','Nutrição','diet:planner'\]/);
 assert.match(html,/btn\(quick,label,\(\)=>show\(target,routeFilter,p.id\)\)/);
 assert.match(html,/await assign\(\[p.id\],pick.value\)/);
 assert.match(html,/await enrollment\(admin\)/);
 assert.match(html,/Limpar filtros/);
 assert.match(css,/\.gc166-student-list:not\(\.assigning\) \.assign-label/);
});
test('one full-height mobile scrolling surface and restore scroll without mutating offline or challenge mode',()=>{
 assert.match(app,/body\.club-central-mode>#app>iframe/);
 assert.match(css,/body>main.*overflow-y:auto!important/);
 assert.match(css,/grid-template-columns:repeat\(5,minmax\(0,1fr\)\)/);
 assert.match(css,/@media screen and \(max-width:360px\)/);
 assert.match(html,/navigation.visit\(route,viewScroll\(\)\)/);
 assert.match(html,/restoreScroll\(route.scroll\)/);
 assert.match(app,/gc_challenge_access/);
});
