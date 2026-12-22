'use strict';
// Network first so updates arrive when online; cached copy when offline or slow.
const CACHE = 'strataria-v1';
const FILES = ['./', './manifest.webmanifest', './icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    // Songs are large and never change under the same name, so the kept copy is used as it is.
    if (cached && req.url.includes('/music/')) return cached;
    const fresh = fetch(req.url, { cache: 'no-cache' }).then(async res => {
      if (res.ok) await cache.put(req, res.clone());
      return res;
    });
    if (!cached) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    const slow = new Promise(resolve => setTimeout(resolve, 3000, cached));
    return Promise.race([fresh.then(r => r.ok ? r : cached), slow]).catch(() => cached);
  })());
});
