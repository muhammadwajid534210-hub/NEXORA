// NEXORA service worker: network first, saved copy only when offline.
// Sirf apni app ki files cache hoti hain; Firebase/Google requests ko nahi chheda jata.
const CACHE = 'nexora-v3';
const SHELL = ['./', './index.html', './manifest.webmanifest', './nexora-192.png', './nexora-512.png'];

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
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    // 'no-cache' asks the server whether the file changed, so updates show at once
    fetch(req, {cache: 'no-cache'}).then(res => {
      if (res.ok && res.status === 200 && !url.search) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)));
      }
      return res;
    }).catch(async () =>
      (await caches.match(req)) ||
      (req.mode === 'navigate' && await caches.match('./index.html')) ||
      Response.error())
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true})
    .then(list => list.length ? list[0].focus() : self.clients.openWindow('./')));
});
