/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx95xon3-5baaba6';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-DhvGAY6B.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-CI2VP-4Y.js","assets/ambient-DseLHI8T.js","assets/app-DQUabIoP.js","assets/arrangeCare-BxdgB2hV.js","assets/art-Bkm_7SuE.js","assets/art-Dl-U4tXw.js","assets/art-tZnZz6x8.js","assets/beautyStudio-CGtzaCR_.js","assets/board-SK3W5WiD.js","assets/board-XtzwRxRo.css","assets/bouquet-QcSIfMEg.js","assets/braceletReveal-YA1mOjYQ.js","assets/career-BKIGeyBP.css","assets/career-mHzmSwCj.js","assets/careerGame-C6lwG5fu.js","assets/casino-qPSNJZd-.js","assets/castle-BlTfT8Jj.css","assets/castle-BvWwwpcK.js","assets/cat-A9o4ZUB0.js","assets/cat-CXMoIdAa.js","assets/cat-DaPNr-Ui.css","assets/chocolate-2wWOtdSl.js","assets/chocolate-Dg2YDfcK.js","assets/chocolateBox-DDcRTWiR.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-bBGLP2K2.js","assets/cinemaQuiz-mlOLHsEO.js","assets/common-3a5cChLc.js","assets/creativeUi-CX80APDG.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-DHE22I9K.js","assets/decor-DGBeOvRB.js","assets/decorTable-Dk1MwZm0.js","assets/demo-DFpTH5-V.js","assets/dressVerdict-BqJw4XSA.js","assets/dressing-BVz3Y8wC.js","assets/dressing-Dnfxry9S.css","assets/family-DnM7rdf2.js","assets/family-gy-OT53v.css","assets/familyPick-Doyid5qM.js","assets/fans-BSkni4v9.js","assets/fans-BXo_QXE3.css","assets/fashionThemes-DZmeQd_K.js","assets/finale-7YRVLtRc.js","assets/fireworksPhoto-BZILbz7x.js","assets/frame-HRZZ-vCK.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-B2szErKB.js","assets/gallery-uDMhQNln.js","assets/garden-BfCmKPKJ.js","assets/garden-CBrnj_di.js","assets/garden-CrJQAnf0.js","assets/garden-DazHrlMv.css","assets/garden-DpeTYbnX.js","assets/garden-z2nN_ysD.js","assets/giftArt-BhCqRvl8.js","assets/guessMenu-Bs-7Pcxg.js","assets/harness-BFRrafUW.js","assets/host-DQ-UgpJ7.js","assets/hub-DlYdDyqK.css","assets/hub-lf-j9Euh.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-AbiKvQzQ.js","assets/index-B20Vb_4Y.css","assets/index-BPNlFdBr.css","assets/index-BgY-VMFw.js","assets/index-CSEFnfSg.js","assets/index-Ck3hrOqe.js","assets/index-CpOe3zBm.css","assets/index-DD64lD98.css","assets/index-DUn6FNS9.js","assets/index-D_Bfde9M.css","assets/index-Dmk2AgR-.js","assets/index-Dx6oM2EB.css","assets/index-P2vTENdo.js","assets/kiki/bt-hero-bordeaux.webp","assets/kiki/bt-hero-creme.webp","assets/kiki/bt-hero-fourre.webp","assets/kiki/bt-hero-marron.webp","assets/kiki/bt-hero-noir.webp","assets/kiki/bust-auguste-pull.webp","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste-pull.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-pullbordeaux.webp","assets/kiki/char-hero-pullcreme.webp","assets/kiki/char-hero-pullgris.webp","assets/kiki/char-hero-pulllavande.webp","assets/kiki/char-hero-pullmarine.webp","assets/kiki/char-hero-pullnoel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/hd-hero-beret.webp","assets/kiki/hd-hero-beretnoir.webp","assets/kiki/hd-hero-bonnet.webp","assets/kiki/hd-hero-cacheoreilles.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/hx-hero-sanstiare.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-doudoune.webp","assets/kiki/jk-hero-fourrure.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-manteau-beige.webp","assets/kiki/jk-hero-manteau-bordeaux.webp","assets/kiki/jk-hero-manteau-creme.webp","assets/kiki/jk-hero-manteau-givre.webp","assets/kiki/jk-hero-manteau-gris.webp","assets/kiki/jk-hero-manteau-noir.webp","assets/kiki/jk-hero-manteau-royal.webp","assets/kiki/jk-hero-manteau-vert.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/jk-hero-perfecto.webp","assets/kiki/jk-hero-shearling.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/nk-hero-bordeaux.webp","assets/kiki/nk-hero-creme.webp","assets/kiki/nk-hero-lavande.webp","assets/kiki/splash-portrait.webp","assets/kit-CEkH4ig6.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-Bm3uKn2P.js","assets/memoryView-C0FogsJc.js","assets/menuPick-q_1mg26X.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-Ox-HdSA8.js","assets/order-CZkWKWF0.js","assets/phaser-0YPJO2g1.js","assets/phone-Dnk_Oe1V.js","assets/photoBooth-dTLgIatW.js","assets/photoShoot-DrdgkffK.js","assets/plumbing-BmXUxztS.js","assets/push-ptblTnGY.js","assets/render-B6BySqeA.js","assets/render-C22Z_f92.js","assets/reveal-BngXlo6b.js","assets/rhythmDance-DaYUOZZ1.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-D7nMuYdw.js","assets/scene-xW7ZIV6s.js","assets/scenes-D9MXE5Ke.js","assets/session-CEq0XL36.js","assets/shopChest-BB5Qw2g8.js","assets/shopTry-C8qiUxnU.js","assets/spaRelax-4EnpNFmi.js","assets/state-hwieAQnL.js","assets/store-DILrNhZQ.js","assets/store-lUd_2hDQ.js","assets/styles-DDT62FZD.js","assets/thoughts-Y3O8Srxs.js","assets/thoughts-lw9uL1wa.css","assets/tidy-BuQO-Ijq.js","assets/touchDiag-k55QwfUb.js","assets/ui-7LgYf11T.js","assets/ui-Bhi4Xk5N.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-CEMtvhnr.js","assets/ui-CFbLScA4.js","assets/ui-Cis5u97L.js","assets/ui-DHD1bcFj.js","assets/ui-DeGumN7c.js","assets/ui-RUF9_6zd.js","assets/view-C5c_xCp7.css","assets/view-fKqHNxha.js","assets/wardrobe-Ca6Bs6gm.js","assets/winterCollection-8GnUHnfq.css","assets/winterCollection-BmM3xXIN.js","assets/wires-BRoKNsTh.js","assets/world-beauty-1P1kLzSd.css","index.html","manifest.webmanifest","splash.js"];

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
