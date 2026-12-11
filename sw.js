// Offline cache: app shell first from cache, refreshed in the background.
const CACHE = 'trening-v10';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Notifications from the push server (push/): rest over, the weekly report, the test.
// Shown also when the app is in the background or the phone is locked.
// iOS requires every push to show a notification; the same tag replaces an older one instead of piling up.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Odmor gotov', {
    body: d.body || '',
    tag: d.tag || 'odmor',
    renotify: true,
    icon: 'icon-192.png',
    timestamp: d.at || Date.now(),
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      for (const c of list) if ('focus' in c) return c.focus();
      return self.clients.openWindow(self.registration.scope);
    })
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const shell = new URL('index.html', self.registration.scope).href;
  const isPage = req.mode === 'navigate';
  const key = isPage ? shell : req;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const hit = await cache.match(key);
      const fresh = fetch(req).then(res => {
        if (res && (res.ok || res.type === 'opaque')) cache.put(key, res.clone());
        return res;
      }).catch(() => hit);
      return hit || fresh;
    })
  );
});
