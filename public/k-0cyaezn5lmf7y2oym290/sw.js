/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx6w2fhg-19b4d36';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-DJ_fXw9M.js","assets/adapters-Bhvl9Tsy.js","assets/ambient-CArlcG2k.js","assets/app-CNtdkOq7.js","assets/arrangeCare-D9tVXbJi.js","assets/art-BM8YnseV.css","assets/art-BunNTA4H.js","assets/art-DGU-nnFd.js","assets/art-DiQBxdTB.js","assets/badge-DWNJ456C.js","assets/board-Cpz9HLJ_.js","assets/board-XtzwRxRo.css","assets/bouquet-v3ZXRbI2.js","assets/braceletReveal-CJfUYs0y.js","assets/career-BKIGeyBP.css","assets/career-CQzMbcTo.js","assets/careerGame-6XkeQlcg.js","assets/casino-FyhlB3KA.js","assets/castle-BMvovhX-.css","assets/castle-DoMUl9OD.js","assets/cat-7xQR02oX.js","assets/cat-DaPNr-Ui.css","assets/cat-Q2fgRZYV.js","assets/chess-core-DDhsYLKr.js","assets/chocolate-elLl3NI5.js","assets/chocolateBox-CN-5Yq-n.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-DEkxQo_X.js","assets/cinemaQuiz-5OBjlplI.js","assets/common-BRRSLD0j.js","assets/creativeUi-DaH0M8ed.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-BLtpzyCT.js","assets/data-BsnGSPIk.js","assets/decor-DgO9H-u0.js","assets/decorTable-lVSZgpY3.js","assets/demo-D4vHYlGF.js","assets/dressVerdict-DFNvVHvu.js","assets/dressing-BVx8dycu.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-DBhLgGuU.js","assets/faceStudio-e8Y12Wa-.css","assets/family-BpYea-Aa.js","assets/family-gy-OT53v.css","assets/familyPick-DzVcTXTk.js","assets/fans-BXo_QXE3.css","assets/fans-BbNA0ryO.js","assets/fashionThemes-3PD4wjsQ.js","assets/finale-C450KXeB.js","assets/fireworksPhoto-Do0hI-X5.js","assets/frame-CKATBVfd.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-FMxEUf-z.js","assets/gallery-BIfm5MnX.js","assets/garden-0fm-megG.js","assets/garden-BbQxeWdq.js","assets/garden-CiPQKqtr.js","assets/garden-D0FIGuHM.js","assets/garden-DazHrlMv.css","assets/giftArt-DcdhCU0L.js","assets/guessMenu-DliWMNLi.js","assets/harness-CUk3OP5E.js","assets/host-Dt7eiNld.js","assets/hub-CSvUr33p.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BRWvVPWG.css","assets/index-Bdfvod0K.js","assets/index-C0MsbAMZ.js","assets/index-CmdPmYzh.css","assets/index-CnaGa_As.js","assets/index-D_Bfde9M.css","assets/index-DuwFDzxu.js","assets/index-Dx6oM2EB.css","assets/index-UO5RYMa9.js","assets/index-lv44t1nn.js","assets/index-mbg4eWno.js","assets/index-uVJ_QS9b.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-DOzxEsJ8.css","assets/kit-Dqp7YZYJ.js","assets/memoryChallenge-B_246onE.js","assets/memoryView-DNpAdlX0.js","assets/menuPick-Bf0-wo6-.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-C_g-zsqK.js","assets/order-BvnTYQ1_.js","assets/phaser-0YPJO2g1.js","assets/phone-DFuj-w6-.js","assets/photoBooth-C3CXKlUG.js","assets/photoShoot-C3X2S4zS.js","assets/plumbing-BfPdFyl4.js","assets/push-C9wkslYU.js","assets/render-Cg4U2B3Y.js","assets/render-NPXPwoMA.js","assets/reveal-CTaQaU0d.js","assets/rhythmDance-CAV7A7Ag.js","assets/rng-LLIeWRGS.js","assets/runtime-B0_HwISc.js","assets/scene-B1ser4_x.js","assets/scene-C28U2wSL.css","assets/scene-D7pD2jV5.js","assets/scenes-BYZRa48m.js","assets/session-Bmkqaox1.js","assets/shopChest-Bb_2jhZQ.js","assets/shopTry-D8bWlupk.js","assets/spaRelax-Cr0xfmSh.js","assets/store-2gpC0RbH.js","assets/store-BF3FinhY.js","assets/styles-DDT62FZD.js","assets/thoughts-DA7tkzZc.js","assets/thoughts-lw9uL1wa.css","assets/tidy-Cp_4Vxc3.js","assets/touchDiag-DH-3fKV7.js","assets/ui-BDUEPYck.js","assets/ui-BXfsvJ4i.css","assets/ui-Bj3y_ae4.js","assets/ui-BurU-WAR.css","assets/ui-CQwEacRH.js","assets/ui-CjZL40PN.js","assets/ui-DBxBLUu-.js","assets/ui-DQuC-ou9.js","assets/ui-Dl2nhcbe.js","assets/ui-Sk8MW3aR.js","assets/view-C5c_xCp7.css","assets/view-C_cezFJT.js","assets/wardrobe-DcCs_mce.js","assets/wires-CgSXmxvY.js","index.html","manifest.webmanifest"];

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
