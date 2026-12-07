// Guarda la app en el teléfono para que abra sin internet.
const V = 'gimoff-v10';
const FILES = ['./', './index.html', './manifest.json', './icon-180.png', './icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;
  // Primero la red (para recibir versiones nuevas); sin señal, lo guardado.
  const guardado = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'));
  // Sin la caché del navegador (GitHub guarda 10 min): así se ve siempre la última versión.
  const red = fetch(u.href, { cache: 'no-cache' }).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; });
  // Con señal débil no espera más de 3 s.
  e.respondWith(Promise.race([red, new Promise((_, no) => setTimeout(() => no(new Error('lento')), 3000))])
    .catch(() => guardado().then(r => r || red)));
});
