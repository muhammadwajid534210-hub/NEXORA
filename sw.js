// NEXORA service worker: pehle phone ki saved copy (instant open), naya version peeche download hota hai.
const CACHE = 'nexora-v6';
const SDK = ['app', 'auth', 'database', 'storage', 'messaging']
  .map(n => `https://www.gstatic.com/firebasejs/10.12.2/firebase-${n}.js`);
const SHELL = ['./', './index.html', './manifest.webmanifest', './nexora-192.png', './nexora-512.png', ...SDK];

self.addEventListener('install', e => {
  // 'reload' skips the browser cache, and one missing file no longer stops the update
  e.waitUntil(caches.open(CACHE)
    .then(c => Promise.allSettled(SHELL.map(u => c.add(new Request(u, {cache: 'reload'})))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('nexora-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET') return;
  const own = url.origin === location.origin && !url.pathname.startsWith('/__/') && (!url.search || req.mode === 'navigate');
  // Sirf Firebase ki library files aur fonts; chat ka data cache nahi hota
  const lib = (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) ||
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!own && !lib) return;
  const key = own ? url.origin + url.pathname : req;
  const fresh = fetch(req, own ? {cache: 'no-cache'} : undefined).then(async res => {
    if ((res.ok && res.status === 200 && !res.redirected) || res.type === 'opaque') {
      const copy = res.clone();
      await (await caches.open(CACHE)).put(key, copy);
    }
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith((async () => {
    const hit = await caches.match(key);
    if (hit && !hit.redirected) return hit;
    return fresh.catch(async () =>
      (req.mode === 'navigate' && await caches.match('./index.html')) || Response.error());
  })());
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true})
    .then(list => list.length ? list[0].focus() : self.clients.openWindow('./')));
});
