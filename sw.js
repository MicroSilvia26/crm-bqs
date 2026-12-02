const CACHE = 'crm-bqs-v2';
const ARCHIVOS = ['./', './index.html', './manifest.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const mismo = new URL(req.url).origin === self.location.origin;
  if (mismo) {
    // Archivos propios: red primero; si no hay conexión, se usa la copia guardada.
    e.respondWith(fetch(req).then(res => {
      const copia = res.clone();
      caches.open(CACHE).then(c => c.put(req, copia));
      return res;
    }).catch(() => caches.match(req).then(h => h || caches.match('./index.html'))));
  } else {
    // Bibliotecas externas (Excel): caché primero, para usarlas sin conexión.
    e.respondWith(caches.match(req).then(h => h || fetch(req).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
      return res;
    })));
  }
});
