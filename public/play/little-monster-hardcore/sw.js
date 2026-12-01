// L'ancien jeu a déménagé sur /play/mimo-v1/. Ce service worker remplace l'ancien : il vide ses caches,
// se désinscrit et renvoie les pages ouvertes vers la nouvelle adresse.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('lm-hardcore-')).map((k) => caches.delete(k))))
    .then(() => self.registration.unregister())
    .then(() => self.clients.matchAll({ type: 'window' }))
    .then((cs) => cs.forEach((c) => c.navigate('/play/mimo-v1/').catch(() => {}))));
});
