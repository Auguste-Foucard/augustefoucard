/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7oqfa8-7a4635b';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-Dq3v7OBU.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-Dt2XVUqk.js","assets/ambient-B8BbG0uW.js","assets/app-KCGSOU1R.js","assets/arrangeCare-DrTpjDq_.js","assets/art-BKQnasuF.js","assets/art-ChFCuNdS.js","assets/art-DYC1X8fJ.js","assets/board-XtzwRxRo.css","assets/board-n44ypDt_.js","assets/bouquet-DhdNsWb0.js","assets/braceletReveal-B8_JX9T7.js","assets/career-BKIGeyBP.css","assets/career-Di6mqqyO.js","assets/careerGame-Czhn841Q.js","assets/casino-BcUhpWVR.js","assets/castle-BMvovhX-.css","assets/castle-Bv-pdwRw.js","assets/cat-3L8FZul-.js","assets/cat-C_cGO25V.js","assets/cat-DaPNr-Ui.css","assets/chocolate-HNZU1uFL.js","assets/chocolateBox-ClSQ2i_R.js","assets/chocolaterie-CAUklxq8.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-O1fSf0_H.js","assets/common-CBQTHF3z.js","assets/creativeUi-YDniTH0K.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-BvFnJgMT.js","assets/decor-BqPiHbaj.js","assets/decorTable-C90PShJV.js","assets/demo-DvOin0Da.js","assets/dressVerdict-Sj4MM6X3.js","assets/dressing-DRvvLtmc.css","assets/dressing-i_VBbyQ6.js","assets/faceStudio-B11-TOWu.js","assets/faceStudio-e8Y12Wa-.css","assets/family-Dd_A4bSH.js","assets/family-gy-OT53v.css","assets/familyPick-8Xp_1fLQ.js","assets/fans-BXo_QXE3.css","assets/fans-BbBbsy1M.js","assets/fashionThemes-CCGWy_Rv.js","assets/finale-B_VRsUyG.js","assets/fireworksPhoto-BNn-6eAJ.js","assets/frame-DJBBQw2i.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-CqqccPUr.js","assets/gallery-DdxdIWHM.js","assets/garden-27WtsZ_O.js","assets/garden-CQv_iHVe.js","assets/garden-Cn7fX_s7.js","assets/garden-DZu16HMZ.js","assets/garden-DazHrlMv.css","assets/giftArt-CJk7_VIw.js","assets/guessMenu-BAf0WQvH.js","assets/harness-BXv6Rbkj.js","assets/host-DqNbgmfl.js","assets/hub-DVd_-jy5.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index--x0YeXhy.js","assets/index-B20Vb_4Y.css","assets/index-BNAo9H-p.js","assets/index-BPNlFdBr.css","assets/index-C05LNvnR.js","assets/index-CBm0vn4i.js","assets/index-CcE2sV7J.js","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dbz6B9UY.js","assets/index-DgcjKi_b.css","assets/index-DlO3wkUS.js","assets/index-Dx6oM2EB.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-DOzxEsJ8.css","assets/kit-D_C6DFAn.js","assets/memoryChallenge-D99UsznH.js","assets/memoryView-ClyDXXb5.js","assets/menuPick-YssPvewS.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-8pVlSCo8.js","assets/order-CGqxweyy.js","assets/phaser-0YPJO2g1.js","assets/phone-mjJhpNMp.js","assets/photoBooth-BdYR5QRp.js","assets/photoShoot-7HBciLPY.js","assets/plumbing-L2qDC9a7.js","assets/push-Dm-5tRM_.js","assets/render-CnFBaPoR.js","assets/render-pndVbNk8.js","assets/reveal-DfdtXtCE.js","assets/rhythmDance-BLmCOwqy.js","assets/rng-LLIeWRGS.js","assets/scene-BdxJ5tgM.js","assets/scene-C28U2wSL.css","assets/scene-Dr1w083n.js","assets/scenes-CZ0JVX3r.js","assets/session-CNefZygZ.js","assets/shopChest-BjRNGbv_.js","assets/shopTry-Bfu4K6n8.js","assets/spaRelax-VPXyqbMa.js","assets/store-B-Y9wXVF.js","assets/store-Bd0gUjPi.js","assets/styles-DDT62FZD.js","assets/thoughts-Cwkde3M-.js","assets/thoughts-lw9uL1wa.css","assets/tidy-B0fGpS-Y.js","assets/touchDiag-BwhXG7uG.js","assets/ui-BfzJ3YWh.js","assets/ui-BllXN_IP.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-Bzj5qTYo.js","assets/ui-Cu4aw7Fz.js","assets/ui-D579HiqN.js","assets/ui-DOVl_Pqk.js","assets/ui-PytAnmXZ.js","assets/ui-WHPXjCbB.js","assets/view-C5c_xCp7.css","assets/view-Cee-WQwj.js","assets/wardrobe-C3vWRhk6.js","assets/wires-BTDrkLeI.js","index.html","manifest.webmanifest"];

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
