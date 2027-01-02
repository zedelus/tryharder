// Erst Netz, sonst Cache: Updates kommen von selbst an, offline startet die App trotzdem.
const C = 'tryharder-v1';
const FILES = ['./', 'index.html', 'app.js', 'foods.js', 'plants.js', 'label.js', 'lib/zxing.js', 'manifest.webmanifest', 'icons/192.png',
  'fonts/s400.woff2', 'fonts/s600.woff2', 'fonts/s700.woff2', 'fonts/c800.woff2',
  'lib/tesseract/tesseract.min.js', 'lib/tesseract/worker.min.js', 'lib/tesseract/tesseract-core-simd-lstm.wasm.js', 'lib/tesseract/deu.traineddata.gz'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('tryharder-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(C), old = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) e.waitUntil(c.put(e.request, r.clone())); return r; });
    if (!old) return net;
    return Promise.race([net.catch(() => old), new Promise(r => setTimeout(() => r(old), 2500))]);
  })());
});
