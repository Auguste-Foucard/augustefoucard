// Coquille hors ligne : le jeu s'ouvre même sans réseau (jouer demande une connexion). Le réseau est toujours prioritaire pour la page.
const V = 'ppl-2c0f95115c', SHELL = ["./","./assets/balls-bf53791f38.webp","./assets/aura-8c886270cd.webp","./assets/roll-89a1311d20.webp","./assets/crest-e0ba107139.webp","./assets/chests-46d2c54e67.webp","./assets/fins-9c102f67d3.webp","./assets/rangs-4863f4520e.webp","./assets/kanit-05bf6519b5.woff2","./assets/nunito-392ceb65b7.woff2","./assets/app-f6a23c8672.js","./assets/app-82489c22d7.css"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('ppl-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.pathname.includes('/api/')) return;
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).catch(() => caches.match('./')));
  else e.respondWith(caches.match(e.request, { cacheName: V }).then((r) => r || fetch(e.request)));
});
// Notification push : elle s'affiche même jeu fermé. Une même étiquette remplace la précédente, donc jamais deux fois la même.
const APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent) && !/Chrome|Firefox/.test(navigator.userAgent);
const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
self.addEventListener('push', (e) => e.waitUntil((async () => {
  let m = {}; try { m = e.data.json(); } catch { /* message vide */ }
  if (typeof m.n === 'number' && self.navigator.setAppBadge) await (m.n ? self.navigator.setAppBadge(m.n) : self.navigator.clearAppBadge()).catch(() => {});
  const seen = !m.test && (await windows()).some((c) => c.visibilityState === 'visible'), late = m.exp && Date.now() > m.exp, old = m.tag ? await self.registration.getNotifications({ tag: m.tag }) : [];
  if (old.some((o) => o.data && o.data.id === m.id)) return;
  if ((seen || late) && !APPLE) return; // le jeu est à l'écran : il prévient lui-même
  await self.registration.showNotification(late ? 'Invitation expirée' : m.t || 'Pocket Putt League', { body: late ? '' : m.b || '', tag: m.tag || 'jeu', renotify: !seen && !late, silent: !!(seen || late), icon: './icons/icon-192.png?v=3', badge: './icons/badge-96.png', data: { go: m.go || '', id: m.id, exp: m.exp } });
  if (seen || late) for (const o of await self.registration.getNotifications({ tag: m.tag || 'jeu' })) o.close(); // l'iPhone exige un affichage : on le retire aussitôt
})()));
self.addEventListener('notificationclick', (e) => {
  const go = e.notification.data && e.notification.data.go; e.notification.close();
  e.waitUntil((async () => {
    if (go) await caches.open('putt-go').then((c) => c.put('./go', new Response(JSON.stringify({ go, ts: Date.now() })))).catch(() => {});
    const url = new URL(go ? './?go=' + encodeURIComponent(go) : './', self.registration.scope).href, l = (await windows()).filter((c) => c.url.startsWith(self.registration.scope)), c = l.find((x) => x.visibilityState === 'visible') || l[0];
    if (c) { try { await c.focus(); c.postMessage({ go }); return; } catch { /* fenêtre fermée entre-temps */ } }
    await self.clients.openWindow(url);
  })());
});
