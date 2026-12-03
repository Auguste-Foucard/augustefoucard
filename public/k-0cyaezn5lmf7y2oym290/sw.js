/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx6v9c2n-f6f7a96';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-BccJhnZ2.js","assets/aboutQuiz-CYGRjD11.css","assets/adapters-Bhvl9Tsy.js","assets/ambient-NI5HxCkl.js","assets/app-BkxUf2sO.js","assets/arrangeCare-CwkDTnMq.js","assets/art-BM8YnseV.css","assets/art-BeCnJI0f.js","assets/art-DoxzIByN.js","assets/art-Duel0h9-.js","assets/badge-apOUKFQm.js","assets/board-C4L2ZG1Q.js","assets/board-XtzwRxRo.css","assets/bouquet-BsPWa0PT.js","assets/braceletReveal-BcCz30uV.js","assets/career-BKIGeyBP.css","assets/career-BUsuUKE6.js","assets/careerGame-C0FWNrSs.js","assets/casino-CQ66sE7M.js","assets/castle-BMvovhX-.css","assets/castle-C8gg8Ul_.js","assets/cat-DDwqGiel.js","assets/cat-DYdo5Nh1.js","assets/cat-DaPNr-Ui.css","assets/chess-core-DDhsYLKr.js","assets/chocolate-Bx09MU7d.js","assets/chocolateBox-DfB-C3Wt.js","assets/chocolaterie-Bv_OAR9s.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-B1AB8gOP.js","assets/common-UHld0f6s.js","assets/creativeUi-LnXB7hM6.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-CEeEuZ9u.js","assets/data-D7OCxWCa.js","assets/decor-CfFpBrXv.js","assets/decorTable-DbqylGRu.js","assets/demo-TRUM_Son.js","assets/dressVerdict-CLwUjxM1.js","assets/dressing-B5d3ytjD.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-CW8gVWYH.js","assets/faceStudio-e8Y12Wa-.css","assets/family-3K6G7AbQ.js","assets/family-gy-OT53v.css","assets/familyPick-DgHrXO9z.js","assets/fans-B3-aSEfg.js","assets/fans-BXo_QXE3.css","assets/fashionThemes-BTZJ8PoB.js","assets/finale-ChK4GSSD.js","assets/fireworksPhoto-D37aDt77.js","assets/frame-BpsoCAmr.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-BBzP2x1N.js","assets/gallery-qxkHvwDe.js","assets/garden-C-MldNyR.js","assets/garden-DazHrlMv.css","assets/garden-DjmgnQ1t.js","assets/garden-cWe7X0fn.js","assets/garden-qR56Qiu-.js","assets/giftArt-BTzdV11e.js","assets/guessMenu-BvoSXgPg.js","assets/harness-Bzdk0Bm4.js","assets/host-sES5Yecc.js","assets/hub-C15zg2ew.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BBsbGVPC.js","assets/index-BCuYaCmn.js","assets/index-BGHMY8gU.js","assets/index-BRWvVPWG.css","assets/index-BwtobACM.js","assets/index-By3Ml7OF.js","assets/index-CM9IxQ1o.js","assets/index-CmdPmYzh.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-GOrVZQIM.js","assets/index-uVJ_QS9b.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-CyQjGFkk.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-C-YfoKXX.js","assets/memoryView-B7_VPkcc.js","assets/menuPick-8ZJUuFt0.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-tMYxPHHV.js","assets/order-CufMuCGq.js","assets/phaser-0YPJO2g1.js","assets/phone-BETIM1ez.js","assets/photoBooth-BWQZ9FqX.js","assets/photoShoot-GGYU3E_0.js","assets/plumbing-D18LAYRP.js","assets/push-B3IGVuFH.js","assets/render-CHq1iiAY.js","assets/render-DFqbwonA.js","assets/reveal-FYRH6kF_.js","assets/rhythmDance-C5zI-Oyz.js","assets/rng-LLIeWRGS.js","assets/runtime-6l694Osn.js","assets/scene-BZreUV0o.js","assets/scene-C28U2wSL.css","assets/scene-wGoCqFz_.js","assets/scenes-DJ2vFh3R.js","assets/session-BN-EJX23.js","assets/shopChest-Dmqfjz1z.js","assets/shopTry-Bd9CFfQN.js","assets/spaRelax-CSmvGWx5.js","assets/store-BXZMtu6a.js","assets/store-CU43hN0a.js","assets/styles-DDT62FZD.js","assets/thoughts-BII-H-9N.js","assets/thoughts-lw9uL1wa.css","assets/tidy-BtrtRkye.js","assets/touchDiag-BI7qITR3.js","assets/ui-61iiOUan.js","assets/ui-B8uFiGkX.js","assets/ui-BUTkDc8t.js","assets/ui-BXfsvJ4i.css","assets/ui-BurU-WAR.css","assets/ui-C2GLUTkT.js","assets/ui-DIyV-5L8.js","assets/ui-DNvML6og.js","assets/ui-DZ8MfOfc.js","assets/ui-WHCnbULj.js","assets/view-C5c_xCp7.css","assets/view-er1RtvWa.js","assets/wardrobe-DIY5e20K.js","assets/wires-Dp1Fycbz.js","index.html","manifest.webmanifest"];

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
