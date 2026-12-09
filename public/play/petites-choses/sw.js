// Hors connexion : tout le jeu est mis en cache à l'installation. Version inscrite au build (scripts/aura-version.mjs).
const CACHE = 'pc-__PC_VERSION__';
const FILES = ['./', './index.html', './style.css', './manifest.webmanifest', './icons/favicon-64.png', './icons/icon-192.png', './icons/apple-touch-icon.png',
  './js/air.js','./js/audio.js','./js/carnet.js','./js/cat.js','./js/draw.js','./js/engine.js','./js/haptics.js','./js/hero.js','./js/ink.js','./js/light.js','./js/main.js','./js/menu.js','./js/score.js','./js/sip.js','./js/swing.js','./js/track.js','./js/turn.js','./js/danse.js', './js/jeu.js','./js/reel.js','./js/song.js','./js/scenes1.js','./js/scenes2.js','./js/scenes3.js','./js/scenes4.js','./js/scenes5.js','./js/scenes6.js','./js/scenes7.js','./js/scenes8.js','./js/scenes9.js','./js/scenes10.js','./js/world.js','./js/room.js','./js/dog.js','./js/mood.js','./js/hand.js','./js/sticker.js','./js/story.js','./js/ui.js','./js/util.js',
  './fonts/caveat-latin-400-normal.woff2','./fonts/cormorant-garamond-latin-400-italic.woff2','./fonts/cormorant-garamond-latin-400-normal.woff2','./fonts/cormorant-garamond-latin-500-italic.woff2','./fonts/jost-latin-400-normal.woff2','./fonts/jost-latin-500-normal.woff2','./fonts/schoolbell-latin-400-normal.woff2'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pc-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
// Réseau d'abord (mises à jour), cache en secours (hors ligne).
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((m) => m || caches.match('./index.html'))));
});
