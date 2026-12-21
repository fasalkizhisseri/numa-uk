/* Web/PWA offline cache (the Android app has these files built in and does not use this). */
const CACHE = 'numa-web-v4';
const FILES = ['./', 'index.html', 'config.js', 'grader.js', 'numa-cloud.js', 'numa-games.js', 'numa-plus.css', 'numa-plus.js', 'numa-buddy.js', 'numa-art.js', 'buddy-data-1.js', 'buddy-data-2.js', 'manifest.webmanifest', 'icons/icon-192.png', 'content/lessons-1.js', 'content/lessons-2.js', 'content/lessons-3.js', 'content/practice.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // never cache API data
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(m => m || caches.match('index.html'))));
});
