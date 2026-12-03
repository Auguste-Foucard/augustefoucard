/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7gxgu5-53998ca';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-y7OBhnHu.js","assets/adapters-Bhvl9Tsy.js","assets/ambient-IAxbpcEc.js","assets/app-D28lOYXm.js","assets/arrangeCare-W7GrO7NN.js","assets/art-BM8YnseV.css","assets/art-DFZJJIFy.js","assets/art-DaJxg8A5.js","assets/art-UVDZi5O0.js","assets/badge-DS2Dk2-Y.js","assets/board-BrQVA_2k.js","assets/board-XtzwRxRo.css","assets/bouquet-i3TvLosv.js","assets/braceletReveal-E7w_rELj.js","assets/career-BKIGeyBP.css","assets/career-QrYE4d-p.js","assets/careerGame-De9VGHCB.js","assets/casino-D1FEv1ew.js","assets/castle-B4Zo2NZd.js","assets/castle-BMvovhX-.css","assets/cat-Bre9rzJH.js","assets/cat-DaPNr-Ui.css","assets/cat-Dw7p3s8N.js","assets/chocolate-CitQ4VI5.js","assets/chocolateBox-CQFTZ7vI.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-DzA5qUGI.js","assets/cinemaQuiz-BjrlfaAQ.js","assets/common-NltOyHpc.js","assets/creativeUi-dphW0Ky8.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-BotCDkog.js","assets/data-CVLolk5a.js","assets/decor-CyppAVe7.js","assets/decorTable-D0BJuTJv.js","assets/demo-BEnlw5E5.js","assets/dressVerdict-Bf9k0c93.js","assets/dressing-DRvvLtmc.css","assets/dressing-DSQswXWL.js","assets/faceStudio-a-ncqF6x.js","assets/faceStudio-e8Y12Wa-.css","assets/family-gy-OT53v.css","assets/family-tZQT021y.js","assets/familyPick-CfXME9k1.js","assets/fans-BCKAOKTe.js","assets/fans-BXo_QXE3.css","assets/fashionThemes-DpXW2NOU.js","assets/finale-CsUTzj29.js","assets/fireworksPhoto-D5ZwKror.js","assets/frame-BkhuCSaj.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-DsI7Tr70.js","assets/gallery-htADm6zr.js","assets/garden-BSpZI0vT.js","assets/garden-Cnw0eaw9.js","assets/garden-DSapWJK-.js","assets/garden-DazHrlMv.css","assets/garden-QmRcuAtu.js","assets/giftArt-CAO4BLq8.js","assets/guessMenu-63TQ_2xt.js","assets/harness-C_gJJBCn.js","assets/host-C6a9udhf.js","assets/hub-C03L7LnR.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-6oWmRyxd.js","assets/index-B20Vb_4Y.css","assets/index-BYYkUq14.js","assets/index-B_0z24mO.js","assets/index-CmdPmYzh.css","assets/index-CuZs53fq.js","assets/index-D66BnozZ.js","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-DxXctM-Y.js","assets/index-GqGStrMA.js","assets/index-uVJ_QS9b.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-DOzxEsJ8.css","assets/kit-HqY-Y8nA.js","assets/memoryChallenge-dh4y_SxP.js","assets/memoryView-zaQEu3JC.js","assets/menuPick-oZwG3khP.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-KHpcLFwA.js","assets/order-nJ9YcpHt.js","assets/phaser-0YPJO2g1.js","assets/phone-4P-oWLHT.js","assets/photoBooth-CG1Bzrhs.js","assets/photoShoot-CFZ5rcOi.js","assets/plumbing-LmO-CyWo.js","assets/push-BdaRVLzE.js","assets/render-BlqF4Dix.js","assets/render-DS2a0iyV.js","assets/reveal-B988dF3e.js","assets/rhythmDance-DE5EuLhX.js","assets/rng-LLIeWRGS.js","assets/runtime-Crh0cDhc.js","assets/scene-BAU_3oe4.js","assets/scene-C28U2wSL.css","assets/scene-CV_oiaNa.js","assets/scenes-B4lohdV6.js","assets/session-iWUVj_7A.js","assets/shopChest-C5Wamcbs.js","assets/shopTry-Debfa1b1.js","assets/spaRelax-gA-0voLW.js","assets/store-ByNM_zoZ.js","assets/store-DoDlWGi2.js","assets/styles-DDT62FZD.js","assets/thoughts-B04VEz2A.js","assets/thoughts-lw9uL1wa.css","assets/tidy-CN1W_b6b.js","assets/touchDiag-DbWPd1dX.js","assets/ui-BBuhHyzt.js","assets/ui-BMgLE5zl.js","assets/ui-BXfsvJ4i.css","assets/ui-BoQcxY_s.js","assets/ui-BurU-WAR.css","assets/ui-CW-qokyV.js","assets/ui-D-q0GtQn.js","assets/ui-DMNNivfd.js","assets/ui-DSE14Md_.js","assets/ui-DzWgJC2_.js","assets/view-C5c_xCp7.css","assets/view-uNrcr1o_.js","assets/wardrobe-M6qqkNtg.js","assets/wires-DCghiokM.js","index.html","manifest.webmanifest"];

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
