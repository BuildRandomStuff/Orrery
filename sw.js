// Lets Orrery open without a connection. Online, it always loads the newest version first.
const C='orrery-3';
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x.startsWith('orrery-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return; const key=e.request.mode==='navigate'?'./':e.request;
  e.respondWith((async()=>{ const c=await caches.open(C), had=await c.match(key,{ignoreSearch:true}), net=fetch(e.request,e.request.mode==='navigate'?{cache:'no-cache'}:{}).then(r=>{ if(r.ok) c.put(key,r.clone()); return r; });
    if(!had) return net; net.catch(()=>{}); return Promise.race([net.catch(()=>had),new Promise(ok=>setTimeout(()=>ok(had),6000))]); })()); });
