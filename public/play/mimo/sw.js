// MIMO hors connexion : tout le jeu (Three.js compris) est mis en cache à l'installation.
// La version est inscrite au build (scripts/aura-version.mjs).
const CACHE = 'mimo-__LMHC_VERSION__';
const FILES = ['./', './index.html', './hc.css', './manifest.webmanifest', './icons/favicon-64.png', './icons/icon-192.png', './icons/apple-touch-icon.png',
  './js/main.js', './js/vendor/three.module.min.js', './js/engine.js', './js/world.js', './js/creature.js', './js/physics.js', './js/props.js', './js/rooms.js', './js/days.js', './js/sandbox.js', './js/minigames.js', './js/gear.js', './js/previews.js', './js/game.js', './js/ui.js', './js/icons.js',
  './js/audio.js', './js/haptics.js', './js/state.js', './js/util.js', './js/data.js', './js/story.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith('mimo-') || k.startsWith('lm-hardcore-')) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/version.json')) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((m) => m || caches.match('./index.html'))));
});
