// Sin internet: usa la última copia. Con internet: siempre la versión nueva.
const C = 'fsj', A = ['./', 'estilo.css', 'alphatab.min.js', 'icono.svg', 'manifest.json', ...['app', 'leer', 'midi', 'digitar', 'analizar', 'sonido', 'dibujo', 'guardar', 'demos', 'version', 'escuchar', 'obrero'].map(x => `js/${x}.js`), ...[40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73, 76, 79, 82].map(x => `sonidos/${x}.mp3`)];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(A))); });
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => { if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope)) return; e.respondWith(fetch(e.request).then(r => { if (r.ok && !e.request.url.includes('/motor/')) { const k = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, k))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
