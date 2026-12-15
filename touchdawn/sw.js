/* TouchDAWn · el service worker
   Guarda la aplicación para que abra al instante desde el icono, también sin
   red hacia Netlify. La señalización (/api/) va siempre a la red. Al subir una
   versión nueva, se cambia VERSION y el iPad la recoge en la siguiente apertura. */
const VERSION = 'touchdawn-1.2.0';
const ARCHIVOS = ['./', 'index.html', 'instrucciones.html', 'manifest.webmanifest',
  'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png', 'iconos/favicon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.startsWith('/api/')) return;
  if (u.origin !== location.origin) {
    // la tipografía: de la caché si ya está, si no de la red y se guarda
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const copia = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); return res;
    }).catch(() => r)));
    return;
  }
  // lo propio: red primero (para recoger cambios), caché si no hay red
  e.respondWith(fetch(e.request).then(res => {
    const copia = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copia)); return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
