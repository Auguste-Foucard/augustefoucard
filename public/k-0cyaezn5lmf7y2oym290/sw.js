/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx6ohbky-a30b12b';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/adapters-Bhvl9Tsy.js","assets/ambient-DUXohs5x.js","assets/app-CIKGOX5u.js","assets/arrangeCare-aVscypRB.js","assets/art-BM8YnseV.css","assets/art-BkZ5RA4D.js","assets/art-CM2GBUQ0.js","assets/art-le3pb6qy.js","assets/badge-CRfQkUvD.js","assets/board-CZdSGFWh.js","assets/board-XtzwRxRo.css","assets/bouquet-BPkN0gPq.js","assets/braceletReveal-lezk0Pn5.js","assets/career-B5ttrZ8P.js","assets/career-BKIGeyBP.css","assets/careerGame-C9mhb1wy.js","assets/casino-lju2XC39.js","assets/castle-BMvovhX-.css","assets/castle-Byg3G7WT.js","assets/cat-DaPNr-Ui.css","assets/cat-H-DWRUnD.js","assets/cat-Yx7dwDvQ.js","assets/chess-core-DDhsYLKr.js","assets/chocolate-DQapO_LQ.js","assets/chocolateBox-Dzb16NL3.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-Tz8-ivmJ.js","assets/cinemaQuiz-BqMwdW5a.js","assets/common-BoWm3J6k.js","assets/creativeUi-D3VSIunT.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-Ci7ceXa_.js","assets/data-DpnmdeEs.js","assets/decor-CN64kJEz.js","assets/decorTable-Y8sMUlv5.js","assets/demo-CPBJa_3H.js","assets/dressVerdict-CPc1spG_.js","assets/dressing-CQG6eCoW.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-CMmzCJ74.js","assets/faceStudio-e8Y12Wa-.css","assets/family-Bu20S1M3.js","assets/family-gy-OT53v.css","assets/familyPick-rCGAUMX4.js","assets/fans-BXo_QXE3.css","assets/fans-D-GRqXIl.js","assets/fashionThemes-Be8Q6GEt.js","assets/finale-CMSqbV2_.js","assets/fireworksPhoto-BU6_vCP4.js","assets/frame-BF95Ebco.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-BA4LvE48.js","assets/gallery-laFsLnSq.js","assets/garden-C9q3kDln.js","assets/garden-CjXVF00H.js","assets/garden-CrCCFPJd.js","assets/garden-DazHrlMv.css","assets/garden-c_KD6ZLH.js","assets/giftArt-yVNGhNn3.js","assets/guessMenu-CjBJaIpg.js","assets/harness-Df7jxQIv.js","assets/host-B-4wjxDK.js","assets/hub-BPdUZjOu.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BOwKAZaV.js","assets/index-BRWvVPWG.css","assets/index-BWddtGud.js","assets/index-BxSD8uzN.js","assets/index-CmdPmYzh.css","assets/index-Cn3_4SEO.js","assets/index-D546sY8K.js","assets/index-D_Bfde9M.css","assets/index-DckuG71v.css","assets/index-Dx6oM2EB.css","assets/index-PPHWKHV1.js","assets/index-rHTLVBFq.js","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-B3W7rq7N.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-Cm2RppNz.js","assets/memoryView-sLy9hPYY.js","assets/menuPick-D74xuW6-.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-B7lJsjG0.js","assets/order-BydVjRxn.js","assets/phaser-0YPJO2g1.js","assets/phone-DnG4fzQv.js","assets/photoBooth-BmIkzIv3.js","assets/photoShoot-CBvBiBr8.js","assets/plumbing-CTVMKrbc.js","assets/push-CxSxQ-En.js","assets/render-DQ8MgjnN.js","assets/render-viSiM5CV.js","assets/reveal-BbUWunLy.js","assets/rhythmDance-BLQcRheC.js","assets/rng-LLIeWRGS.js","assets/runtime-BJvdx-DK.js","assets/scene-BNB63FkQ.js","assets/scene-C28U2wSL.css","assets/scene-CcT9SRGB.js","assets/scenes-DMs1WIlS.js","assets/session-BSoXqb5P.js","assets/shopChest-C6l7fELC.js","assets/shopTry-CVXtTTa-.js","assets/spaRelax-BjtLItxZ.js","assets/store-B58dO6qu.js","assets/store-CTJD41fm.js","assets/styles-DDT62FZD.js","assets/thoughts-B4rXBeKF.js","assets/thoughts-lw9uL1wa.css","assets/tidy-DkzGse3-.js","assets/touchDiag-3170P7lY.js","assets/ui-1ZPbGVK5.js","assets/ui-9J9rhZ-v.js","assets/ui-BXfsvJ4i.css","assets/ui-BiQ6OWyy.js","assets/ui-BurU-WAR.css","assets/ui-C0ZfDSoT.js","assets/ui-CiXsqYkm.js","assets/ui-DWy3TxX2.js","assets/ui-bRxVLVXA.js","assets/ui-rDs5cb5D.js","assets/view-BJzLP5jD.js","assets/view-C5c_xCp7.css","assets/wardrobe-BLU1_h7-.js","assets/wires-4EoGcksV.js","index.html","manifest.webmanifest"];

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
