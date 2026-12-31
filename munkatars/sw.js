// Csak a felület fájljait tartja meg internet nélkülre. Rendelést és vendégadatot soha nem ment el.
const TAR = 'laszlo-admin-5';
const HEJ = ['./', 'index.html', 'admin.css', 'admin.js', 'belepes.js', 'kapcsolat.js', 'ertesites.js', 'data/termekek.json', 'rendeles-adat.js', 'alkalmazas.webmanifest', 'fonts/gabarito.woff2', 'fonts/onest.woff2', 'ikon/ikon-192.png', 'logo/fekvo-sotet.svg', 'malom.js', 'img/hatter.webp'];
const CIMEK = HEJ.map(f => new URL(f, self.registration.scope).href);
self.addEventListener('install', e => e.waitUntil(caches.open(TAR).then(c => c.addAll(HEJ)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('laszlo-admin-') && n !== TAR).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !CIMEK.includes(e.request.url)) return;
  e.respondWith(fetch(e.request).then(v => { if (v.ok) { const m = v.clone(); e.waitUntil(caches.open(TAR).then(c => c.put(e.request, m))); } return v; }).catch(() => caches.match(e.request)));
});
// Értesítés új rendelésről: csak az alkalmazás neve, a logó és az „Új rendelés” szöveg
self.addEventListener('push', e => {
  let u = {}; try { u = e.data.json(); } catch {}
  e.waitUntil(Promise.all([
    self.registration.showNotification('László Pékség', { body: u.szoveg || 'Új rendelés', tag: u.cimke || 'rendeles', icon: 'ikon/ikon-192.png', badge: 'ikon/ikon-192.png', lang: 'hu' }),
    self.clients.matchAll({ type: 'window' }).then(l => l.forEach(c => c.postMessage('frissit'))),
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow(self.registration.scope); }));
});
