// Keeps the app shell (page, icon, logo) on the device so it opens instantly.
// Job data always comes live from the Google app; nothing private is cached here.
const CACHE = 'lmjobs-v9';
const SHELL = ['./', 'index.html', 'manifest.webmanifest?v=2', 'icons/icon-192-v2.png', 'icons/icon-512-v2.png', 'icons/apple-touch-icon-v2.png', 'icons/logo-wide.png'];

// 'no-cache' = always ask GitHub for the newest copy (the browser's own 10-minute copy could be old)
const fresh = url => fetch(new Request(url, { cache: 'no-cache' }));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => fresh(u).then(r => { if (r.ok) return c.put(u, r); }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k.startsWith(CACHE.split('-v')[0] + '-v')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// show the saved copy at once, and fetch a fresh copy in the background for next time
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const nav = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(c => c.match(nav ? './' : e.request, { ignoreSearch: nav }).then(hit => {
    const next = fresh(nav ? './' : e.request.url).then(r => { if (r.ok) c.put(nav ? './' : e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(next.catch(() => {})); return hit; }
    return next.catch(() => c.match('./'));
  })));
});
