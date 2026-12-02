/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx6r2thm-4a1da05';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CGmfHxBA.js","assets/aboutQuiz-CYGRjD11.css","assets/adapters-Bhvl9Tsy.js","assets/ambient-CO14z57k.js","assets/app-D6zyyh3N.js","assets/arrangeCare-BnDJXhFr.js","assets/art-BM8YnseV.css","assets/art-BmGTiG84.js","assets/art-DJsGiZwp.js","assets/art-PvF1G0N_.js","assets/badge-SX-PU_65.js","assets/board-DGpNnSAf.js","assets/board-XtzwRxRo.css","assets/bouquet-WD1ny4qP.js","assets/braceletReveal-CezL5l1S.js","assets/career-2cpQ2uVh.js","assets/career-BKIGeyBP.css","assets/careerGame-DzEOEjRT.js","assets/casino-oZD6XcOq.js","assets/castle-BD1qiUHd.js","assets/castle-BMvovhX-.css","assets/cat-Be8O5QKE.js","assets/cat-CIjOhFjK.js","assets/cat-DaPNr-Ui.css","assets/chess-core-DDhsYLKr.js","assets/chocolate-CgueUcZx.js","assets/chocolateBox-DTQX5y88.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-yVt-F5D9.js","assets/cinemaQuiz-BesQpHt0.js","assets/common-BacatYT7.js","assets/creativeUi-BIXNg_En.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-DeBxGXew.js","assets/data-Dus-dxFZ.js","assets/decor-CrOvnYXC.js","assets/decorTable-BwDJoXl0.js","assets/demo-QeDQrr72.js","assets/dressVerdict-C9kECeQF.js","assets/dressing-BOX9-OCw.js","assets/dressing-DRvvLtmc.css","assets/faceStudio--I3BFV7t.js","assets/faceStudio-e8Y12Wa-.css","assets/family-Br-GnEB6.js","assets/family-gy-OT53v.css","assets/familyPick-BIBluDHA.js","assets/fans-B089MV6b.js","assets/fans-BXo_QXE3.css","assets/fashionThemes-BVVzyVKQ.js","assets/finale-c0jyoqu6.js","assets/fireworksPhoto-IX07Wahk.js","assets/frame-DQTyB7Nr.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-th0DTuel.js","assets/gallery-DOLNoYGX.js","assets/garden-BgaEsSjV.js","assets/garden-CNaGfNID.js","assets/garden-Cxyu6v_N.js","assets/garden-DazHrlMv.css","assets/garden-RWB2jBmb.js","assets/giftArt-O4G0mZnJ.js","assets/guessMenu-CjeGexRh.js","assets/harness-9Qc_mH3k.js","assets/host-BSFnE-lG.js","assets/hub-CKWBb-XI.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-8aNtp98A.js","assets/index-B0Aqh5xm.js","assets/index-B20Vb_4Y.css","assets/index-BRWvVPWG.css","assets/index-CPbEcQeB.js","assets/index-CZg_QQHI.js","assets/index-Ch5-sw90.css","assets/index-CmdPmYzh.css","assets/index-CqD_9QFw.js","assets/index-D_Bfde9M.css","assets/index-Dg-Hixlg.js","assets/index-DkOzyrJk.js","assets/index-Dx6oM2EB.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-CfuHYqlQ.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-exOJRJIo.js","assets/memoryView-DTe9xtJQ.js","assets/menuPick-BqxP8lnR.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-C4FfPlP_.js","assets/order-CCZ4KF1N.js","assets/phaser-0YPJO2g1.js","assets/phone-azQ6DJjD.js","assets/photoBooth-CP62egv1.js","assets/photoShoot-36EQYmmW.js","assets/plumbing-YXOReodP.js","assets/push-rAyEjKWy.js","assets/render-CyHF4DwT.js","assets/render-D9r6X8V8.js","assets/reveal-Dd-Pt9eD.js","assets/rhythmDance-Dn35W3R4.js","assets/rng-LLIeWRGS.js","assets/runtime-BRwx2QTb.js","assets/scene-0lD89JZB.js","assets/scene-B0cwYctY.js","assets/scene-C28U2wSL.css","assets/scenes-DMdxbhXb.js","assets/session-Dd3HdPFt.js","assets/shopChest-BfqNDCbp.js","assets/shopTry-DQyB92P0.js","assets/spaRelax-Dkb18M4B.js","assets/store-B56-ORcJ.js","assets/store-DUxqc0b4.js","assets/styles-DDT62FZD.js","assets/thoughts-C-Q8xlop.js","assets/thoughts-lw9uL1wa.css","assets/tidy-0Uqz9DfZ.js","assets/touchDiag-Cz_q2FUr.js","assets/ui-BVrOk-Pe.js","assets/ui-BXfsvJ4i.css","assets/ui-BjC91Klo.js","assets/ui-BurU-WAR.css","assets/ui-CeAl23H0.js","assets/ui-CyH3AFYD.js","assets/ui-DNn1KK1z.js","assets/ui-DbawwNwb.js","assets/ui-DvnjC7W9.js","assets/ui-eIBaPV0l.js","assets/view-C5c_xCp7.css","assets/view-D2YQE64B.js","assets/wardrobe-BbAx9yHw.js","assets/wires-yFZWzQzQ.js","index.html","manifest.webmanifest"];

self.addEventListener('install', (e) => {
  e.waitUntil(
    // { cache: 'reload' } : on ignore le cache HTTP du navigateur, sinon une page d'accueil périmée (jusqu'à 10 min) pourrait être
    // rangée avec les fichiers de la nouvelle version.
    caches.open(CACHE).then((c) => c.addAll(['./', ...PRECACHE].map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('kiki-') && k !== 'kiki-thoughts-inbox' && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// La page peut demander l'activation immédiate d'une version en attente (bouton « Mettre à jour »).
self.addEventListener('message', (e) => { if (e.data === 'skip-waiting') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Informations de version : toujours le réseau, jamais de cache.
  if (url.pathname.endsWith('/version.json')) {
    e.respondWith(fetch(req, { cache: 'no-store' }).catch(() => new Response('{}', { status: 503, headers: { 'content-type': 'application/json' } })));
    return;
  }
  // La page : réseau d'abord SANS cache HTTP (pour recevoir les mises à jour tout de suite), cache si hors ligne.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(url.href, { cache: 'no-store', credentials: 'same-origin' })
        .then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match('./')))
    );
    return;
  }
  // Le reste (fichiers avec empreinte, musique) : cache d'abord.
  // Les requêtes partielles (Range) de l'audio passent directement au réseau
  // si le fichier n'est pas en cache.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit && !req.headers.has('range')) return hit;
      return fetch(req).then((res) => {
        if (res.ok && res.status === 200 && !req.headers.has('range')) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => hit || Response.error());
    })
  );
});

// ------------------------------------------------------------------ petites pensées quotidiennes (Web Push)
// Le message est affiché comme notification ; il est AUSSI rangé dans un cache à part (« kiki-thoughts-inbox », jamais effacé par la mise à jour des
// versions) pour que l'application l'ajoute à « Petites pensées ♡ » à sa prochaine ouverture, même si la notification n'a pas été touchée.
// Aperçu de la notification : les pensées personnelles sont longues ; sur l'écran verrouillé on montre le début (coupé à un mot, « … »),
// le texte INTÉGRAL est rangé dans « Petites pensées ♡ » (ouvert en touchant la notification).
//#preview-start
function previewOf(t) {
  const s = String(t || '').replace(/\s+/g, ' ').trim();
  if (s.length <= 130) return s;
  const cut = s.slice(0, 118), sp = cut.lastIndexOf(' ');
  return (sp > 60 ? cut.slice(0, sp) : cut).replace(/[\s,;:.!?-]+$/, '') + ' …';
}
//#preview-end
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  const full = String(d.body || 'Une petite pensée pour toi ♡').slice(0, 700);
  const body = previewOf(full);
  const at = Number(d.at) || Date.now();
  if (d.kind === 'news') {
    // annonce unique « nouveauté » : notification discrète, JAMAIS rangée dans « Petites pensées ♡ » ; le toucher ouvre l'invitation à partager la progression
    e.waitUntil(self.registration.showNotification(String(d.title || `KIKI ♡`).slice(0, 60), {
      body, icon: new URL('assets/icons/icon-192.png', self.registration.scope).href, badge: new URL('assets/icons/icon-192.png', self.registration.scope).href,
      tag: 'kiki-news', data: { url: d.url || './?partage=1', kind: 'news', at },
    }));
    return;
  }
  e.waitUntil(Promise.all([
    self.registration.showNotification(String(d.title || `KIKI ♡`).slice(0, 60), {
      body,
      icon: new URL('assets/icons/icon-192.png', self.registration.scope).href,
      badge: new URL('assets/icons/icon-192.png', self.registration.scope).href,
      tag: 'kiki-daily', // une seule notification quotidienne visible à la fois (pas d'empilement)
      data: { url: d.url || './?pensee=1', at },
    }),
    caches.open('kiki-thoughts-inbox').then((c) => c.put('/__thought/' + at, new Response(JSON.stringify({ at, text: full, idx: typeof d.idx === 'number' ? d.idx : -1, test: !!d.test }), { headers: { 'content-type': 'application/json' } }))).catch(() => undefined),
  ]));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || './?pensee=1', self.registration.scope).href;
  const news = !!(e.notification.data && e.notification.data.kind === 'news');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) { if ('focus' in c) { c.postMessage({ type: news ? 'hero-open-share' : 'hero-thought' }); return c.focus(); } }
    return self.clients.openWindow(target);
  }));
});

// L'abonnement peut être renouvelé par le système : on prévient l'application (elle se réabonne à sa prochaine ouverture).
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil(self.clients.matchAll({ includeUncontrolled: true }).then((list) => list.forEach((c) => c.postMessage({ type: 'hero-push-changed' }))));
});
