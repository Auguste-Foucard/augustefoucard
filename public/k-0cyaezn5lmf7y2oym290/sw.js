/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx8cl7uc-81615c2';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-UjHirWT5.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-DbyuTftU.js","assets/ambient-DjQ_Zl-w.js","assets/app-DwPCTdZA.js","assets/arrangeCare-a4NgRpii.js","assets/art-CPpIVQmm.js","assets/art-CUTdux16.js","assets/art-DveBV45x.js","assets/augusteOutfitSheet-LPBBzjcs.js","assets/beautyStudio-1P1kLzSd.css","assets/beautyStudio-DRPzOAot.js","assets/board-DDGnWQDl.js","assets/board-XtzwRxRo.css","assets/bouquet-CywSTT1F.js","assets/braceletReveal-B3bj4HzI.js","assets/career-BKIGeyBP.css","assets/career-aBUhcfw1.js","assets/careerGame-CsIPz1FP.js","assets/casino-C-VJe1cI.js","assets/castle-BMvovhX-.css","assets/castle-BqoYgsCi.js","assets/cat-DXoDKmek.js","assets/cat-DaPNr-Ui.css","assets/cat-JNFnNIcG.js","assets/chocolate-DhYLYdBW.js","assets/chocolateBox-DNxkwjcw.js","assets/chocolaterie-C-bjWDeJ.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-JcnsBO-m.js","assets/common-B1QBro5r.js","assets/creativeUi-D4c1r48d.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-CyCksnXx.js","assets/decor-ClYt89BV.js","assets/decorTable-DvzFsy2V.js","assets/demo-DRUiJ0-x.js","assets/dressVerdict-DFuJ5uia.js","assets/dressing-58hBKmHX.css","assets/dressing-BP74kL4_.js","assets/family-BV2BS5pH.js","assets/family-gy-OT53v.css","assets/familyPick-BONboQFh.js","assets/fans-BXo_QXE3.css","assets/fans-DOj9s2iV.js","assets/fashionThemes-DeBVo6ts.js","assets/finale-CUVlg3dw.js","assets/fireworksPhoto-CsK-Mz7D.js","assets/frame-DzBMnhDT.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-Qh-B6zir.js","assets/gallery-Cn5Wey6X.js","assets/garden-B_uHHa1W.js","assets/garden-Bewd9fOs.js","assets/garden-CXfCe3yr.js","assets/garden-D4Bb5Zjc.js","assets/garden-DazHrlMv.css","assets/giftArt-Dj8bv6hB.js","assets/guessMenu-BRBl_Utw.js","assets/harness-BNhBLstC.js","assets/host-BN1DBppX.js","assets/hub-DlYdDyqK.css","assets/hub-Do9e-isO.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-1sfwprwc.js","assets/index-3FidgBrZ.js","assets/index-B20Vb_4Y.css","assets/index-BI72ipXE.js","assets/index-BP4kZSLl.js","assets/index-BPNlFdBr.css","assets/index-CoNwL9kT.js","assets/index-CpOe3zBm.css","assets/index-DD64lD98.css","assets/index-DVvEyqd-.js","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-Of3nOcqW.js","assets/kiki/bust-auguste-veste.webp","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste-veste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/splash-portrait.webp","assets/kit-BeGAmlR6.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-B2d1VCYi.js","assets/memoryView-D4uVHvrW.js","assets/menuPick-DnbGyRgY.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-CUv6_fUX.js","assets/order-zrx1TNpn.js","assets/phaser-0YPJO2g1.js","assets/phone-DYirGG5l.js","assets/photoBooth-CI-iN3i3.js","assets/photoShoot-DIQgIEKL.js","assets/plumbing-DusQPXTE.js","assets/push-BfQxaE7w.js","assets/render-DMTdc7Y4.js","assets/render-FO4SFJT-.js","assets/reveal-Df9U1-zo.js","assets/rhythmDance-FYYoNbUG.js","assets/rng-LLIeWRGS.js","assets/scene-BmpFzbJh.js","assets/scene-C28U2wSL.css","assets/scene-fFwl6_sZ.js","assets/scenes-CIhZQ1BG.js","assets/session-DuDYUdhs.js","assets/shopChest-r6HSzCuV.js","assets/shopTry-DLQ2_S2e.js","assets/spaRelax-Jum38SbT.js","assets/store-BRSMwSYi.js","assets/store-DS9J7AC2.js","assets/styles-DDT62FZD.js","assets/thoughts-IlrZg9Nw.js","assets/thoughts-lw9uL1wa.css","assets/tidy-BQJxb__b.js","assets/touchDiag-CT6hK-RX.js","assets/ui-6FPTEY8b.js","assets/ui-Ba5HFqwO.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-C0d2JKse.js","assets/ui-CXuNoD4L.js","assets/ui-CY6ABxpI.js","assets/ui-CwBNPTRk.js","assets/ui-Ds1NIXr7.js","assets/ui-eVvqi_91.js","assets/view-C5c_xCp7.css","assets/view-CwKS3MBL.js","assets/wardrobe-BaLs4kOh.js","assets/wires-xnosWf3X.js","index.html","manifest.webmanifest","splash.js"];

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
