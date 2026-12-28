// Optional. Lets Orrery open without a connection. Sits next to index.html.
const C='orrery';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.add('./')).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{ if(e.request.mode!=='navigate') return;
  const put=fetch(e.request).then(async r=>{ if(r.ok) (await caches.open(C)).put('./',r.clone()); return r; });
  e.respondWith(caches.match('./').then(had=>{ if(had){ put.catch(()=>{}); return had; } return put; })); });
