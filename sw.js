const CACHE = 'gym-rat-v5-offline-1';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache =>
      cache.put('/offline.html', new Response(
        'GYM RAT V5 - Conecte-se a internet para continuar.',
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
