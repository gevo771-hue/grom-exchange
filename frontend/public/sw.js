/*
 * GROM service worker — makes grom.exchange installable as an app and shows a
 * small "no connection" page when the network is down.
 *
 * It deliberately caches NOTHING live: no HTML, no /api, /auth, /ws, quotes,
 * prices, balances or wallet traffic, no version.json. Every request except a
 * failed page load goes straight to the network as before.
 *
 * The build stamps VER with the release hash, so each deploy ships a new
 * worker that replaces the old one at once and deletes its cache.
 * Kill switch: replace this file with one whose activate handler calls
 * self.registration.unregister() and deletes all grom-* caches.
 */
const VER = '__GROM_SW_VER__';
const CACHE = 'grom-offline-' + VER;
const OFFLINE_URL = '/offline.html';
const PRECACHE = [OFFLINE_URL, '/icon-192.png?v=20261223a'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(PRECACHE.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith('grom-') && key !== CACHE).map((key) => caches.delete(key)));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.enable(); } catch (_) {}
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // The offline page's own icon, from the precache.
  if (url.pathname === '/icon-192.png' && url.search === '?v=20261223a') {
    event.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
    return;
  }

  // Page loads: always the network; the offline page only when it fails.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const preloaded = await event.preloadResponse;
        if (preloaded) return preloaded;
        return await fetch(req);
      } catch (_) {
        const cached = await caches.match(OFFLINE_URL);
        return cached || Response.error();
      }
    })());
  }
  // Everything else: untouched, the browser fetches it as usual.
});
