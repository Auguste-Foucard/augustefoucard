/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx9832ig-7c8ea94';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-Dv8MJ-R2.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-EnIDXXYJ.js","assets/ambient-Bgi51ECC.js","assets/app-DabUsqlE.js","assets/arrangeCare-D58jYo1K.js","assets/art-BL3kct_9.js","assets/art-C3yycVVb.js","assets/art-KSwv1Xwc.js","assets/beautyStudio-BJ6Kwzxa.js","assets/board-XtzwRxRo.css","assets/board-se36Mg7X.js","assets/bouquet-BLPuJDu_.js","assets/braceletReveal-CNIxdFLX.js","assets/career-BKIGeyBP.css","assets/career-jAYFYX4P.js","assets/careerGame-HaQBJU7X.js","assets/casino-CjlRSHeG.js","assets/castle-BgrBqdlb.js","assets/castle-BlTfT8Jj.css","assets/cat-CXS7-Y28.js","assets/cat-D3TD8DfR.js","assets/cat-DaPNr-Ui.css","assets/chocolate-CyIksfqm.js","assets/chocolate-DuBRELwi.js","assets/chocolateBox--ZRQ9XFo.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-isZVxDXw.js","assets/cinemaQuiz-DMDmkISf.js","assets/common-D57lCpVo.js","assets/creativeUi-BrJItxJx.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-B7veOXQw.js","assets/decor-CQVB2puE.js","assets/decorTable-DYvllFmH.js","assets/demo-De-7Hw3t.js","assets/dressVerdict-DjY-Spzz.js","assets/dressing-Cf0yRbuO.js","assets/dressing-Dnfxry9S.css","assets/family-Cl1sPkfc.js","assets/family-gy-OT53v.css","assets/familyPick-7qx8ARXC.js","assets/fans-BXo_QXE3.css","assets/fans-CndW2jox.js","assets/fashionThemes-RMHH-Bor.js","assets/finale-DXkBrLhv.js","assets/fireworksPhoto-CjSVsrar.js","assets/frame-BLl5SqCV.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-BovdEeEo.js","assets/gallery-mldat5Ey.js","assets/garden-BxfU7g_N.js","assets/garden-CVaTpptC.js","assets/garden-CX2wUr7h.js","assets/garden-D9zqwfHX.js","assets/garden-DHL2Wrt8.js","assets/garden-DazHrlMv.css","assets/giftArt-CMyLI7-S.js","assets/guessMenu-D9BJNBRU.js","assets/harness-C7vY4vKv.js","assets/host-_EehCbDG.js","assets/hub-DlYdDyqK.css","assets/hub-oEwev-KW.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-B3hwsBKF.js","assets/index-B6j9H9Dx.js","assets/index-BPNlFdBr.css","assets/index-BY-KeUoe.js","assets/index-BsT5f_8i.js","assets/index-CmU_2iR9.js","assets/index-CpOe3zBm.css","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-DnnogtAl.js","assets/index-Dx6oM2EB.css","assets/index-S-GIH2II.js","assets/kiki/bs-hero-crayon.webp","assets/kiki/bs-hero-cuir.webp","assets/kiki/bs-hero-ecossaise.webp","assets/kiki/bs-hero-jean-clair.webp","assets/kiki/bs-hero-jean.webp","assets/kiki/bs-hero-plissee-bordeaux.webp","assets/kiki/bs-hero-plissee-creme.webp","assets/kiki/bt-hero-bordeaux.webp","assets/kiki/bt-hero-creme.webp","assets/kiki/bt-hero-fourre.webp","assets/kiki/bt-hero-marron.webp","assets/kiki/bt-hero-noir.webp","assets/kiki/bust-auguste-pull.webp","assets/kiki/bust-auguste.webp","assets/kiki/bx-hero-brides.webp","assets/kiki/bx-hero-jupe.webp","assets/kiki/bx-hero-pointe.webp","assets/kiki/char-auguste-pull.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-pullbordeaux.webp","assets/kiki/char-hero-pullcreme.webp","assets/kiki/char-hero-pullgris.webp","assets/kiki/char-hero-pulllavande.webp","assets/kiki/char-hero-pullmarine.webp","assets/kiki/char-hero-pullnoel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/hd-hero-beret.webp","assets/kiki/hd-hero-beretnoir.webp","assets/kiki/hd-hero-bonnet.webp","assets/kiki/hd-hero-cacheoreilles.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/hx-hero-sanstiare.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-doudoune.webp","assets/kiki/jk-hero-fourrure.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-manteau-beige.webp","assets/kiki/jk-hero-manteau-bordeaux.webp","assets/kiki/jk-hero-manteau-creme.webp","assets/kiki/jk-hero-manteau-givre.webp","assets/kiki/jk-hero-manteau-gris.webp","assets/kiki/jk-hero-manteau-noir.webp","assets/kiki/jk-hero-manteau-royal.webp","assets/kiki/jk-hero-manteau-vert.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/jk-hero-perfecto.webp","assets/kiki/jk-hero-shearling.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/lg-hero-bordeaux.webp","assets/kiki/lg-hero-chair.webp","assets/kiki/lg-hero-creme.webp","assets/kiki/lg-hero-gris.webp","assets/kiki/lg-hero-noir.webp","assets/kiki/lg-hero-plumetis.webp","assets/kiki/lg-hero-voile.webp","assets/kiki/lgs-hero-bordeaux.webp","assets/kiki/lgs-hero-chair.webp","assets/kiki/lgs-hero-creme.webp","assets/kiki/lgs-hero-gris.webp","assets/kiki/lgs-hero-noir.webp","assets/kiki/lgs-hero-plumetis.webp","assets/kiki/lgs-hero-voile.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/nk-hero-bordeaux.webp","assets/kiki/nk-hero-creme.webp","assets/kiki/nk-hero-lavande.webp","assets/kiki/sh-hero-bottines-camel.webp","assets/kiki/sh-hero-bottines-noires.webp","assets/kiki/sh-hero-bride-dores.webp","assets/kiki/sh-hero-bride-noirs.webp","assets/kiki/sh-hero-escarpins-noirs.webp","assets/kiki/sh-hero-escarpins-nude.webp","assets/kiki/sh-hero-escarpins-paillettes.webp","assets/kiki/sh-hero-escarpins-poudre.webp","assets/kiki/sh-hero-escarpins-rouges.webp","assets/kiki/sh-hero-escarpins-velours.webp","assets/kiki/sh-hero-sandales-argent.webp","assets/kiki/sh-hero-sandales-dorees.webp","assets/kiki/sh-hero-sandales-nude.webp","assets/kiki/sh-hero-sandales-rouges.webp","assets/kiki/splash-portrait.webp","assets/kiki/sx-hero-brides.webp","assets/kit-CGSBdggK.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-BZgvDVV-.js","assets/memoryView-CKREYoHT.js","assets/menuPick-DW6yt3Ng.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-CnqGkjjr.js","assets/order-BumV3Vtk.js","assets/phaser-0YPJO2g1.js","assets/phone-DdSiUfJN.js","assets/photoBooth-CnwVh-zh.js","assets/photoShoot-PenoqGV7.js","assets/plumbing-5XZIVI-U.js","assets/push-Ff0qLLGP.js","assets/render-1t23qPKE.js","assets/render-bacU7CGt.js","assets/reveal-B9N_OvOm.js","assets/rhythmDance-7Zosj1LM.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-CdHxoA0c.js","assets/scene-LzEeF7_b.js","assets/scenes-ltvQp_K3.js","assets/session-COjGBSox.js","assets/shopChest-Gby9oSiX.js","assets/shopTry-eJDwI1fy.js","assets/spaRelax-Wmg5swsA.js","assets/state-CbCLXudm.js","assets/store-BaUyMAbQ.js","assets/store-MqXigIW7.js","assets/styles-DDT62FZD.js","assets/thoughts-BJg6FYEh.js","assets/thoughts-lw9uL1wa.css","assets/tidy-oTN5NJ5M.js","assets/touchDiag-B4sCymG0.js","assets/ui-5qaIk7Wv.js","assets/ui-BI3A4ctz.js","assets/ui-BPCB3Y8a.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-C9aW50Hz.js","assets/ui-CKgvLNqo.js","assets/ui-CPJlP2l2.js","assets/ui-CUw5BqP7.js","assets/ui-L_SJuXG9.js","assets/view-C5c_xCp7.css","assets/view-Cl_62L70.js","assets/wardrobe-BY_AaxgN.js","assets/winterCollection-8GnUHnfq.css","assets/winterCollection-cZ7HAJ9E.js","assets/wires-CGWrEQls.js","assets/world-beauty-1P1kLzSd.css","index.html","manifest.webmanifest","splash.js"];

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
