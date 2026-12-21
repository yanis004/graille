/* Graille : service worker.
   Garde le site disponible hors connexion. Les fichiers du site sont pris sur le réseau
   quand il y en a (donc toujours à jour), et dans le cache sinon. Les polices Google
   sont gardées une fois chargées. Le reste (GIF, carte, base de données Supabase) passe sans cache. */
const V = 'graille-v8', FONTS = 'graille-fonts';
const SHELL = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/cloud.js', 'js/social.js', 'js/admin.js', 'js/glass.js', 'js/vendor/supabase.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(K => Promise.all(K.filter(k => k.startsWith('graille-') && k !== V && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const keep = (name, req, res) => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(name).then(c => c.put(req, copy)); } return res; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => keep(V, 'index.html', res))
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html'))));
    return;
  }
  if (u.origin === location.origin) {
    e.respondWith(fetch(req).then(res => keep(V, req, res)).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  if (u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => keep(FONTS, req, res))));
  }
});
