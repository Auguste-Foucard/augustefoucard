// L'ancien jeu est remplacé par /play/petites-choses/. Ce service worker vide ses caches,
// se désinscrit et renvoie les pages ouvertes vers le nouveau jeu.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mimo') || k.startsWith('lm-hardcore-')).map((k) => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((cs) => cs.forEach((c) => c.navigate('/play/petites-choses/').catch(() => {}))));
});
