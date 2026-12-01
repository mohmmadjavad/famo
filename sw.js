/* FAMO service worker — کش فایل‌های ثابت + صفحه آفلاین. صفحات پویا همیشه از شبکه گرفته می‌شوند. */
const VERSION = 'v5';
const STATIC = 'famo-static-' + VERSION, IMG = 'famo-img-' + VERSION;
const SCOPE = self.registration.scope;
const OFFLINE = new URL('offline.html', SCOPE).href;
const SKIP = ['admin/', 'api/', 'pay/', 'checkout', 'login', 'logout', 'account', 'order', 'install.php'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(STATIC).then(c => c.addAll([OFFLINE, new URL('assets/icons/icon-192.png', SCOPE).href])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('famo-') && k !== STATIC && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
async function trim(name, max) {
  const c = await caches.open(name), keys = await c.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map(k => c.delete(k)));
}
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  const rel = url.pathname.slice(new URL(SCOPE).pathname.length);
  if (SKIP.some(s => rel.startsWith(s))) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }
  const isImg = /\.(webp|png|jpe?g|gif|svg|ico)$/i.test(url.pathname);
  const isStatic = /\.(css|js|woff2?)$/i.test(url.pathname);
  if (!isImg && !isStatic) return;
  const cacheName = isImg ? IMG : STATIC;
  if (isStatic) {   // کد (CSS/JS): اول شبکه، تا به‌روزرسانی‌ها بلافاصله اعمال شوند
    e.respondWith(caches.open(cacheName).then(cache => fetch(req, { cache: 'no-cache' }).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => cache.match(req))));
    return;
  }
  e.respondWith(caches.open(cacheName).then(async cache => {
    const hit = await cache.match(req);
    const net = fetch(req).then(res => { if (res && res.ok) { cache.put(req, res.clone()); if (isImg) trim(IMG, 120); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
