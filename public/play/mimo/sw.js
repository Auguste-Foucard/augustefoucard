// L'ancienne version de MIMO est remplacée par /play/mimo-v1/. Ce service worker vide ses caches,
// se désinscrit et renvoie les pages ouvertes vers la nouvelle version.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mimo-') || k.startsWith('lm-hardcore-')).map((k) => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((cs) => cs.forEach((c) => c.navigate('/play/mimo-v1/').catch(() => {}))));
});
