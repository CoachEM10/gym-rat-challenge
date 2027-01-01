const CACHE='gym-club-offline-19600';
// Prepared packs are managed by the student's explicit offline download flow.
// They must survive service worker updates; only superseded shell caches are pruned.
const PACK_CACHE='gym-club-offline-1410';
const DIET_CACHE='gym-club-diet-v25';
async function readOfflineAsset(path){
 for(const cacheName of [CACHE,PACK_CACHE,DIET_CACHE]){
  try{const response=await caches.match(path,{cacheName});if(response)return response}catch{}
 }
 return undefined;
}
const FILES=['/offline-workout.html','/training/compact-session-v192.css?v=19600','/training/workout-flow-v191.js?v=19600','/training/workout-flow-v191.css?v=19100','/training/offline-screen-v14.js?v=19600','/training/offline-pack-v14.js?v=19600','/training/offline-cardio-v169.js?v=16900','/training/cardio-protocols-v168.js?v=16800','/training/offline-v12.js?v=1200','/training/series-v12.js?v=19300','/training/student-tabs-v190.js?v=19400','/offline-diet.html','/training/nutrition-offline-v15.js?v=2500','/training/nutrition-ui-v15.js?v=2500'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await self.clients.claim();for(const k of await caches.keys())if(k.startsWith('gym-club-offline-')&&k!==CACHE&&k!==PACK_CACHE)await caches.delete(k)})()));
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==self.location.origin)return;const p=u.pathname+u.search;if(FILES.includes(p)){event.respondWith(readOfflineAsset(p).then(hit=>hit||fetch(event.request)));return}if(event.request.mode==='navigate')event.respondWith(fetch(event.request).catch(async()=>await readOfflineAsset(u.pathname==='/offline-diet.html'?'/offline-diet.html':'/offline-workout.html')||new Response('Conecte-se para preparar o treino offline.',{headers:{'Content-Type':'text/plain; charset=utf-8'}})));});
self.addEventListener('push',event=>{
 let payload={};try{payload=event.data?.json()||{}}catch{}
 const title=String(payload.title||'Gym Club').slice(0,100);
 const options={body:String(payload.body||'Confira seus lembretes.').slice(0,200),icon:'/gc-icon-192.png',badge:'/gc-icon-192.png',tag:String(payload.tag||'gym-club').slice(0,180),data:{url:'/'},renotify:false};
 event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const target=windows.find(c=>new URL(c.url).origin===self.location.origin);
  if(target){await target.navigate('/');await target.focus();return;}
  await self.clients.openWindow('/');
 })());
});
