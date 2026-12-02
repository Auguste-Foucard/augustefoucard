/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx6oz8za-3817537';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/adapters-Bhvl9Tsy.js","assets/ambient-fUdBzx5f.js","assets/app-B3D0rIvM.js","assets/arrangeCare-Dwcj9lfM.js","assets/art-BM8YnseV.css","assets/art-BV8714GW.js","assets/art-EyJ_gpz6.js","assets/art-dOL8EI62.js","assets/badge-CiVgj2el.js","assets/board-GhNfGaGo.js","assets/board-XtzwRxRo.css","assets/bouquet-BDIcOLts.js","assets/braceletReveal-DbhVR7a9.js","assets/career-BKIGeyBP.css","assets/career-RJdNl7so.js","assets/careerGame-kg0RCF84.js","assets/casino-DKjpsP13.js","assets/castle-BMvovhX-.css","assets/castle-CL76hFSp.js","assets/cat-BoBp0Yff.js","assets/cat-DaPNr-Ui.css","assets/cat-DbsMCT19.js","assets/chess-core-DDhsYLKr.js","assets/chocolate-BEODcIZ8.js","assets/chocolateBox-Dhbxu8gf.js","assets/chocolaterie-23Qf3P7n.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-D4fseWGc.js","assets/common-BuSY24MH.js","assets/creativeUi-g5ZIPkCO.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-Bh4u9Mko.js","assets/data-CXKpf0Oh.js","assets/decor-D0GT0JiX.js","assets/decorTable-CcE-F43q.js","assets/demo-Dbzl5fGA.js","assets/dressVerdict-BFLyIHR6.js","assets/dressing-CECVQ1FE.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-C_Ls4l18.js","assets/faceStudio-e8Y12Wa-.css","assets/family-ChSzmBfo.js","assets/family-gy-OT53v.css","assets/familyPick-F-Ux-M2o.js","assets/fans-BXo_QXE3.css","assets/fans-C_PoR4j4.js","assets/fashionThemes-DfqosL-X.js","assets/finale-CQLZGubw.js","assets/fireworksPhoto-CPSZqtQZ.js","assets/frame-CiqcFRSY.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-8ZrO7htf.js","assets/gallery-CWsMgFr2.js","assets/garden-BSp9g_uJ.js","assets/garden-CEEGn4in.js","assets/garden-DazHrlMv.css","assets/garden-DtepL0HA.js","assets/garden-mSn8NE_-.js","assets/giftArt-QDu1xdj9.js","assets/guessMenu-D53JQ4eq.js","assets/harness-DiLW4bru.js","assets/host-DNDpRYS3.js","assets/hub-DlYdDyqK.css","assets/hub-Dyi4ps52.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BQZp2Nym.js","assets/index-BRWvVPWG.css","assets/index-BRjDXf4n.js","assets/index-CaKmWI12.js","assets/index-CdaGMAc4.js","assets/index-CmdPmYzh.css","assets/index-D5Fm54k-.js","assets/index-DUcU72lP.js","assets/index-D_Bfde9M.css","assets/index-DckuG71v.css","assets/index-Dx6oM2EB.css","assets/index-lUDPjC8d.js","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-DOzxEsJ8.css","assets/kit-DXq7P_pv.js","assets/memoryChallenge-iAg_9zfN.js","assets/memoryView-CDqrIy2d.js","assets/menuPick-DBQD2jUb.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-CvkjyMjW.js","assets/order-DCkRo-6w.js","assets/phaser-0YPJO2g1.js","assets/phone-C2tICFNS.js","assets/photoBooth-jVhzYUkf.js","assets/photoShoot-DqE_wbxH.js","assets/plumbing-TUeh4luB.js","assets/push-DAsVXZoX.js","assets/render-CZFgVbZA.js","assets/render-km5WfoNt.js","assets/reveal-y1x7ApZe.js","assets/rhythmDance-CZXRlihE.js","assets/rng-LLIeWRGS.js","assets/runtime-i6txFB0F.js","assets/scene-BxlDLByQ.js","assets/scene-C28U2wSL.css","assets/scene-CH3ecdno.js","assets/scenes-B6o62ZYI.js","assets/session-CAJE1evh.js","assets/shopChest-N5YyxvCc.js","assets/shopTry-Cr4zTrM2.js","assets/spaRelax-mv8YZKoh.js","assets/store-C9MUUQjD.js","assets/store-DfPKfRDc.js","assets/styles-DDT62FZD.js","assets/thoughts-DbJJF7mB.js","assets/thoughts-lw9uL1wa.css","assets/tidy-C_BE7I_e.js","assets/touchDiag-CQ-lL37J.js","assets/ui-BXfsvJ4i.css","assets/ui-BjuPxV16.js","assets/ui-BoHDO7Ob.js","assets/ui-BurU-WAR.css","assets/ui-D76sksXu.js","assets/ui-DEcCNrk-.js","assets/ui-DIaa3M44.js","assets/ui-Dk5y7VMa.js","assets/ui-YOLrREhe.js","assets/ui-ZnIeCm3w.js","assets/view-C5c_xCp7.css","assets/view-DUW4N3RF.js","assets/wardrobe-DEbkD5zH.js","assets/wires-3IwsbMWY.js","index.html","manifest.webmanifest"];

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
