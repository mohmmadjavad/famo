/* سرویس‌ورکر پنل مدیریت: فقط برای قابلیت نصب و صفحه آفلاین؛ هیچ صفحه‌ای کش نمی‌شود. */
const OFFLINE = new URL('offline.html', self.registration.scope).href, NAME = 'famo-admin-v1';
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.add(OFFLINE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('famo-admin') && x !== NAME).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match(OFFLINE)));
});
