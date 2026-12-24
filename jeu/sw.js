// Garde le jeu dans le téléphone pour pouvoir jouer sans wifi.
// Avec internet, la page du jeu vient toujours d'internet : tout le monde a la dernière version.
// Change VERSION à chaque nouvelle version du jeu.
const VERSION = 'fusee-karman-2026-12-24d';
const FILES = ['./', './index.html', './three.min.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  // cache: 'reload' : on va chercher les fichiers tout neufs, pas une vieille copie gardée en route
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const keep = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; };
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const page = req.mode === 'navigate' || /\/(index\.html)?(\?.*)?$/.test(new URL(req.url).pathname);
  if (page) {
    // La page du jeu : d'abord internet (au plus 4 secondes), sinon la copie gardée
    e.respondWith(new Promise(ok => {
      let done = false; const fallback = () => caches.match('./index.html').then(r => { if (!done) { done = true; ok(r || Response.error()); } });
      const t = setTimeout(fallback, 4000);
      fetch(req, { cache: 'no-store' }).then(res => { clearTimeout(t); if (done) return keep(new Request('./index.html'), res); if (res.ok) { done = true; const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); ok(res); } else fallback(); }).catch(() => { clearTimeout(t); fallback(); });
    }));
    return;
  }
  // Le reste (three.js, icônes, polices) : la copie gardée d'abord, sinon internet
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => keep(req, res))).catch(() => caches.match(req)));
});
