import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const SHELL='gym-club-offline-19200',PACK='gym-club-offline-1410',DIET='gym-club-diet-v25';
const origin='https://gym.example';
function harness({initial={},network=async()=>new Response('network'),brokenCache=null}={}){
 const handlers=new Map(),stores=new Map(Object.entries(initial).map(([name,entries])=>[name,new Map(Object.entries(entries))]));
 const deleted=[];let claimed=false,skipped=false,fetches=0;
 const caches={
  async open(name){if(!stores.has(name))stores.set(name,new Map());return {async addAll(paths){for(const path of paths)stores.get(name).set(path,'installed:'+path)}}},
  async keys(){return [...stores.keys()]},
  async delete(name){deleted.push(name);return stores.delete(name)},
  async match(path,{cacheName}={}){if(cacheName===brokenCache)throw Error('cache unavailable');return stores.get(cacheName)?.get(path)}
 };
 const self={location:{origin},clients:{claim:async()=>{claimed=true}},skipWaiting:()=>{skipped=true},addEventListener:(event,handler)=>handlers.set(event,handler)};
 vm.runInNewContext(source,{self,caches,URL,Response,fetch:async request=>{fetches++;return network(request)}});
 return {stores,deleted,claimed:()=>claimed,skipped:()=>skipped,fetches:()=>fetches,
  lifecycle(event){let response;handlers.get(event)({waitUntil:p=>{response=p}});return response},
  request(path,{method='GET',mode='cors'}={}){let response;handlers.get('fetch')({request:{url:new URL(path,origin).href,method,mode},respondWith:p=>{response=p}});return response}
 };
}
test('installs both offline flows and claims clients',async()=>{
 const h=harness();await h.lifecycle('install');assert.ok(h.skipped());
 assert.ok(h.stores.get(SHELL).has('/offline-workout.html'));
 assert.ok(h.stores.get(SHELL).has('/offline-diet.html'));
 await h.lifecycle('activate');assert.ok(h.claimed());
});
test('an update preserves manually prepared work and diet caches, removes only stale shell',async()=>{
 const h=harness({initial:{[SHELL]:{},[PACK]:{'/offline-workout.html':'workout'},[DIET]:{'/offline-diet.html':'diet'},'gym-club-offline-2500':{},'other-app-cache':{}}});
 await h.lifecycle('activate');assert.deepEqual(h.deleted,['gym-club-offline-2500']);assert.ok(h.stores.has(PACK));assert.ok(h.stores.has(DIET));assert.ok(h.stores.has('other-app-cache'));
});
test('serves exact known assets from current shell first, then prepared cache',async()=>{
 const path='/training/offline-screen-v14.js?v=19200';
 const h=harness({initial:{[SHELL]:{[path]:'current'},[PACK]:{[path]:'previous','/training/offline-pack-v14.js?v=19200':'prepared'},[DIET]:{'/training/nutrition-ui-v15.js?v=2500':'meal'}}});
 assert.equal(await h.request(path),'current');
 assert.equal(await h.request('/training/offline-pack-v14.js?v=19200'),'prepared');
 assert.equal(await h.request('/training/nutrition-ui-v15.js?v=2500'),'meal');
 assert.equal(h.fetches(),0);
 const empty=harness();assert.equal(await (await empty.request(path)).text(),'network');
});
test('cache read failure falls through to prepared assets without disabling offline flow',async()=>{
 const h=harness({brokenCache:SHELL,initial:{[PACK]:{'/offline-workout.html':'prepared'}}});
 assert.equal(await h.request('/offline-workout.html'),'prepared');
});
test('network-first navigation falls back to static prepared workout and diet on connection loss',async()=>{
 const h=harness({network:async()=>{throw Error('offline')},initial:{[PACK]:{'/offline-workout.html':'work'},[DIET]:{'/offline-diet.html':'meal'}}});
 assert.equal(await h.request('/training/',{mode:'navigate'}),'work');
 assert.equal(await h.request('/offline-diet.html?v=1',{mode:'navigate'}),'meal');
 const live=harness({initial:{[PACK]:{'/offline-workout.html':'work'}}});
 assert.equal(await (await live.request('/training/',{mode:'navigate'})).text(),'network');
});
test('does not intercept non-navigation API requests, unknown assets, writes or other origins',()=>{
 const h=harness();
 assert.equal(h.request('/api/private'),undefined);
 assert.equal(h.request('/training/offline-screen-v14.js?v=9999'),undefined);
 assert.equal(h.request('/offline-workout.html',{method:'POST'}),undefined);
 assert.equal(h.request('https://other.example/offline-workout.html'),undefined);
});

