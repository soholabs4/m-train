// Network-first service worker. Every file is re-checked with the server on
// each load (a cheap "has it changed?" request), so a home-screen app always
// picks up new code. The saved copies are only used when offline.
const CACHE = 'mtrain-files';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req, { cache: 'no-cache' });
      if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
      return res;
    } catch (err) {
      const saved = await caches.match(req);
      if (saved) return saved;
      throw err;
    }
  })());
});
