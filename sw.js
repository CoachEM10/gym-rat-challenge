const CACHE = 'gym-club-offline-1041';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.put('/offline.html', new Response(
        'Gym Club - Conecte-se à internet para continuar.',
        {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8'
          }
        }
      ))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;

  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match('/offline.html')
    )
  );
});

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
