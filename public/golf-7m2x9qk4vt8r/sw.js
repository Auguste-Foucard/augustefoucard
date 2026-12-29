// Coquille hors ligne : le jeu s'ouvre même sans réseau (jouer demande une connexion). Le réseau est toujours prioritaire pour la page.
const V = 'ppl-4a926111fe', SHELL = ["./","./assets/balls-116b6422e3.webp","./assets/aura-8c886270cd.webp","./assets/roll-9d5b82bcea.webp","./assets/crest-e0ba107139.webp","./assets/kanit-05bf6519b5.woff2","./assets/nunito-392ceb65b7.woff2","./assets/app-80320af961.js","./assets/app-1a2d9bbe34.css"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('ppl-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.pathname.includes('/api/')) return;
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('./')));
  else e.respondWith(caches.match(e.request, { cacheName: V }).then((r) => r || fetch(e.request)));
});
