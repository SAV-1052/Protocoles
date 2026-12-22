/* Service worker : met l'application en cache pour un fonctionnement hors ligne.
   Changer VERSION après chaque modification pour que les appareils récupèrent la mise à jour. */
const VERSION = 'cta-protocoles-14';
const FILES = ['./', 'index.html', 'app.js', 'config/regles.js', 'config/refrigerants.js', 'config/questionnaire.js', 'config/fiches.js', 'schemas.js', 'docx.js', 'manifest.webmanifest', 'icon.svg', 'assets/logo.jpg', 'assets/oibt-fond.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Réseau d'abord (pour les mises à jour), cache si hors ligne
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
