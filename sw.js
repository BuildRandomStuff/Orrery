// Lets Orrery open without a connection. Online, it always loads the newest version first.
// Add new files to one of the two lists below (tests/files.test.mjs checks that none is missing).
const C = 'orrery-4';
const APP = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'css/orrery.css',
  'js/vendor/astronomy.min.js', 'js/catalogue.js', 'js/patterns.js', 'js/minor.js', 'js/orbits.js', 'js/models.js', 'js/calibrate.js', 'js/almanac.js', 'js/backdrop.js', 'js/deep.js', 'js/app.js', 'js/setup.js', 'js/guide.js','js/review.js','js/pages.js',
  'fonts/doto-latin-700-normal.woff2', 'fonts/doto-latin-900-normal.woff2', 'fonts/vt323-latin-400-normal.woff2', 'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-300-normal.woff2'];
const PICTURES = ['img/milkyway.jpg', 'data/deep.js', 'data/stars9.js', 'data/photos.js', 'data/photos1.jpg', 'data/photos2.jpg', 'data/photos3.jpg', 'data/photos4.jpg', 'data/milkyway.jpg', 'data/voyager.html',
  ...['callisto', 'ceres', 'dione', 'earth', 'enceladus', 'europa', 'ganymede', 'iapetus', 'io', 'jupiter', 'mars', 'mercury', 'mimas', 'moon', 'neptune', 'rhea', 'saturn', 'tethys', 'titan', 'venus', 'vesta'].map(n => `img/maps/${n}.jpg`)];
const fresh = u => new Request(u, { cache: 'no-cache' }), WAIT = 5000;
let offline = 0; // when the page itself had to come from the cache, its scripts do too, so versions never mix

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C); await c.addAll(APP.map(fresh));
  await Promise.all(PICTURES.map(u => c.add(fresh(u)).catch(() => {}))); // the app still works if one of these is missed, and it is kept when first used
  await self.skipWaiting();
})()));
// other projects on the same github.io address keep their caches
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('orrery-') && k !== C) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const path = u.href.slice(self.registration.scope.length).split(/[?#]/)[0], shell = path === '' || path === 'index.html', key = shell ? './' : path;
  e.respondWith((async () => {
    const c = await caches.open(C), had = await c.match(key), net = () => fetch(fresh(e.request.url)).then(r => { if (r.ok) c.put(key, r.clone()).catch(() => {}); return r; });
    if (!had) return net();
    if (/\.(jpg|png|woff2)$/.test(key)) { e.waitUntil(net().catch(() => {})); return had; } // big and rarely changed: show it now, refresh it for next time
    if (shell) { const r = await Promise.race([net().catch(() => null), new Promise(f => setTimeout(f, WAIT, null))]); offline = r ? 0 : Date.now(); return r || had; }
    return Date.now() - offline < 3e4 ? had : net().catch(() => had);
  })());
});
