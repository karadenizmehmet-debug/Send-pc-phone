const SURUM = '1.14.0';
const CACHE = 'send-pc-phone-v' + SURUM;
const DOSYALAR = ['./', './index.html', './manifest.json', './lib/peerjs.min.js', './lib/qrcode.js', './lib/fflate.js', './lib/jsqr.js', './lib/inter.woff2', './lib/inter-tr.woff2', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DOSYALAR)));
});

// Aktarım sırasında sayfa kendiliğinden yenilenmesin diye yeni sürüm,
// kullanıcı "Yenile"ye basınca devreye girer.
self.addEventListener('message', e => { if (e.data === 'atla') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(a => a.startsWith('send-pc-phone-') && a !== CACHE).map(a => caches.delete(a))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(r => {
      const k = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', k)); return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
