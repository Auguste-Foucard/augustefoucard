/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7p3ip7-de12160';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-CmJiz34i.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-D8_1T8p9.js","assets/ambient-CXcM7dm1.js","assets/app-DnVlUXGk.js","assets/arrangeCare-Cnnh2wZo.js","assets/art-B_2LioJk.js","assets/art-Ch8db4z5.js","assets/art-DmIpTi6O.js","assets/board-SWS7SETh.js","assets/board-XtzwRxRo.css","assets/bouquet-Cuzha43Q.js","assets/braceletReveal-DWPs6VJI.js","assets/career-BKIGeyBP.css","assets/career-BvjzkbnC.js","assets/careerGame-CUUDTrc_.js","assets/casino-BbFLtxy7.js","assets/castle-BMvovhX-.css","assets/castle-D-FRL-LQ.js","assets/cat-B0uxHGwO.js","assets/cat-DaPNr-Ui.css","assets/cat-s2R7nK3g.js","assets/chocolate-CypUzeyQ.js","assets/chocolateBox-CyQiNUsy.js","assets/chocolaterie-BPmTtwgi.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-CS_AlRW3.js","assets/common-BunHEnNC.js","assets/creativeUi-DNMWjK5e.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-BCD-CW82.js","assets/decor-CYpDEECW.js","assets/decorTable-jh2df_Bh.js","assets/demo-de-bQ-YB.js","assets/dressVerdict-DS_bHWW3.js","assets/dressing-CD1Ta9E0.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-e8Y12Wa-.css","assets/faceStudio-r0zWeT5Z.js","assets/family-BK3BNc4F.js","assets/family-gy-OT53v.css","assets/familyPick-DjpNN7fe.js","assets/fans-BXo_QXE3.css","assets/fans-CzCn-QXP.js","assets/fashionThemes-Bj1Lb-hq.js","assets/finale-MiRPsKRM.js","assets/fireworksPhoto-CUE-a9Eq.js","assets/frame-DCX0DW_N.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-RVplQt9J.js","assets/gallery-DVTyDyub.js","assets/garden-7jOsZhbA.js","assets/garden-BF-1RMvx.js","assets/garden-BvPGo_1J.js","assets/garden-DazHrlMv.css","assets/garden-dMyRMGrm.js","assets/giftArt-BN1iu57n.js","assets/guessMenu-BokvLUDK.js","assets/harness-3sVr9m4j.js","assets/host-U0u73P4C.js","assets/hub-D5ZOlyl0.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BPNlFdBr.css","assets/index-BzP4sNqw.css","assets/index-C1E_bQXj.js","assets/index-CCPqci0V.js","assets/index-CK3eiIti.js","assets/index-ChkMbEQx.js","assets/index-DD64lD98.css","assets/index-DDW70L_X.js","assets/index-D_Bfde9M.css","assets/index-DhWmYxlo.js","assets/index-Dx6oM2EB.css","assets/index-Khq3Iqrv.js","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-Clyx8cA9.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-CpqHIWbf.js","assets/memoryView-CWoqYmyd.js","assets/menuPick-dPNlJ8Wf.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-BygxCNAj.js","assets/order-D7PX5DGB.js","assets/phaser-0YPJO2g1.js","assets/phone-D54Vgdl2.js","assets/photoBooth-DymJQKto.js","assets/photoShoot-HzssK2UN.js","assets/plumbing-BlxUUgdL.js","assets/push-BRxK4xuM.js","assets/render-CXsIC9TD.js","assets/render-hfMRLSsZ.js","assets/reveal-DkUs9i3R.js","assets/rhythmDance-CUqC_0rj.js","assets/rng-LLIeWRGS.js","assets/scene-BPfwBWwb.js","assets/scene-Bw_H2zHG.js","assets/scene-C28U2wSL.css","assets/scenes-Z93bXjaP.js","assets/session-clMmXWbN.js","assets/shopChest-BtnJE-H2.js","assets/shopTry-BTH-2j_R.js","assets/spaRelax-kp7hwU-G.js","assets/store-BpXYHKfn.js","assets/store-Tm-y2p1H.js","assets/styles-DDT62FZD.js","assets/thoughts-OPm11v2V.js","assets/thoughts-lw9uL1wa.css","assets/tidy-D61Nzthn.js","assets/touchDiag-D5UUioj2.js","assets/ui-BJWQNmVk.js","assets/ui-BRvgwT2f.js","assets/ui-BjnXM615.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-ByxtNdE-.js","assets/ui-DhpSDW76.js","assets/ui-Di48ud23.js","assets/ui-mnbvbOKg.js","assets/ui-w0S7-QKh.js","assets/view-C5c_xCp7.css","assets/view-D9umIXFq.js","assets/wardrobe-DbFgRGJk.js","assets/wires-DsEeDob3.js","index.html","manifest.webmanifest"];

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
