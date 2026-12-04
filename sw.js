// Hors ligne : l'appli s'ouvre même sans réseau (fichiers en cache). Les données sont dans le téléphone.
const V = 'masse-v8';
const FILES = ['./', './index.html', './css/app.css', './js/app.js', './js/store.js', './js/nutri.js', './js/data.js', './js/program.js', './js/exercises.js', './js/oldmenu.js', './js/config.js', './manifest.webmanifest', './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.pathname.includes('/rest/v1/')) return; // jamais de cache pour la base
  // Réseau d'abord (mises à jour), cache en secours hors ligne
  e.respondWith(fetch(e.request, u.origin === location.origin ? { cache: 'no-cache' } : {}).then(r => { if (r.ok && (u.origin === location.origin || u.host.includes('fonts.g'))) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
});
