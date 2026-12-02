// Hors connexion : le code (html, js, css) est toujours pris en ligne d'abord, pour que chaque mise à jour arrive tout de suite ;
// les sons, polices et icônes, lourds et stables, viennent du cache. Le cache sert de secours sans réseau.
const CACHE = 'tcjad-v2';
const LOURD = /\.(mp3|m4a|ogg|woff2|png|json)$/;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('tcjad-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const url = new URL(e.request.url);
  e.respondWith(caches.open(CACHE).then(async (c) => {
    const hit = await c.match(e.request);
    const net = () => fetch(e.request).then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (LOURD.test(url.pathname) && !url.pathname.endsWith('manifest.json')) return hit || net();
    return net().catch(() => hit || Response.error());
  }));
});
