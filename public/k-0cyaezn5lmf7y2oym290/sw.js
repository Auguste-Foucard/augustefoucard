/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx6vuv1e-878e35e';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-CfSU9kgd.js","assets/adapters-Bhvl9Tsy.js","assets/ambient-HI-JiW-6.js","assets/app-DCDWGn_S.js","assets/arrangeCare-Be51xa4G.js","assets/art-BM8YnseV.css","assets/art-CXLREIPh.js","assets/art-CsijHkm-.js","assets/art-oEubbHuA.js","assets/badge-D05HrVgI.js","assets/board-XtzwRxRo.css","assets/board-omOn2wB9.js","assets/bouquet-BgPfB61r.js","assets/braceletReveal-2bdPbgM8.js","assets/career-BKIGeyBP.css","assets/career-Ciga7G_r.js","assets/careerGame-DlRav1m0.js","assets/casino-SlZkPqPt.js","assets/castle-BMvovhX-.css","assets/castle-C9_prbI9.js","assets/cat-BEDo9ltw.js","assets/cat-D4hnstER.js","assets/cat-DaPNr-Ui.css","assets/chess-core-DDhsYLKr.js","assets/chocolate-Bj7Pn4R_.js","assets/chocolateBox-BUO46dSO.js","assets/chocolaterie-B8B0-bcw.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-DXPq-Gss.js","assets/common-wECWCN1a.js","assets/creativeUi-CsGJtwPP.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-DMZDZYiK.js","assets/data-DTATJ8TN.js","assets/decor-BL2aMCnU.js","assets/decorTable-B6_jWYFR.js","assets/demo-B1V-L44Q.js","assets/dressVerdict-BgXtsxfg.js","assets/dressing-DKFOXyX0.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-YKoH6PfA.js","assets/faceStudio-e8Y12Wa-.css","assets/family-B7rzV5V8.js","assets/family-gy-OT53v.css","assets/familyPick-K7d32zsm.js","assets/fans-BXo_QXE3.css","assets/fans-f52zgACW.js","assets/fashionThemes-xittGFmc.js","assets/finale-B4E4Vx-W.js","assets/fireworksPhoto-CRosPyE-.js","assets/frame-275PjcZM.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-B11O4PE0.js","assets/gallery-D1-1zjNc.js","assets/garden-B0-O90PL.js","assets/garden-BeKkxSXT.js","assets/garden-BtTUL0a2.js","assets/garden-C5gW2Rmd.js","assets/garden-DazHrlMv.css","assets/giftArt-Ddz2cMD9.js","assets/guessMenu-CtE73Z8i.js","assets/harness-C6bMOnS0.js","assets/host-D2-0wGaC.js","assets/hub-DlYdDyqK.css","assets/hub-_PA2Sy_R.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BRWvVPWG.css","assets/index-BdMXJda0.js","assets/index-BgPiKd7H.js","assets/index-Bv42fPup.js","assets/index-C1FkS8Ku.js","assets/index-CmdPmYzh.css","assets/index-DX-TKWmp.js","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-LztN8OOc.js","assets/index-lyCxFens.js","assets/index-uVJ_QS9b.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-CECd7e83.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-CkG76ZJD.js","assets/memoryView-DRkRPxwi.js","assets/menuPick-Apb8dPKe.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-Csam-9y0.js","assets/order-B9uzIV6Y.js","assets/phaser-0YPJO2g1.js","assets/phone-DOpRCWiq.js","assets/photoBooth-DE0Yo4PW.js","assets/photoShoot-DJXxImK5.js","assets/plumbing-BaFPL_Rt.js","assets/push-DNJt6brc.js","assets/render-BZDGq88C.js","assets/render-DI6bV4Kv.js","assets/reveal-CVtZGJo8.js","assets/rhythmDance-9_LxUxok.js","assets/rng-LLIeWRGS.js","assets/runtime-BX8qXSlZ.js","assets/scene-BubZSbqC.js","assets/scene-C28U2wSL.css","assets/scene-R66Ax2RR.js","assets/scenes-CowdrtdG.js","assets/session-CuUG8dLU.js","assets/shopChest-B3Pdl6iX.js","assets/shopTry-BgCOwsjn.js","assets/spaRelax-DZQhfFyc.js","assets/store-BLlpdSa3.js","assets/store-bqpCQnGJ.js","assets/styles-DDT62FZD.js","assets/thoughts-DF4kRCPf.js","assets/thoughts-lw9uL1wa.css","assets/tidy-C-ryBCTm.js","assets/touchDiag-BjyC9XCP.js","assets/ui-8OSxLreW.js","assets/ui-B0Msj5l3.js","assets/ui-BXfsvJ4i.css","assets/ui-BurU-WAR.css","assets/ui-By_md9T6.js","assets/ui-CDrBg27V.js","assets/ui-CVwOX-Qk.js","assets/ui-Cx4tY4kY.js","assets/ui-DMKomf1v.js","assets/ui-Dx4J3IQQ.js","assets/view-BBd3EVPR.js","assets/view-C5c_xCp7.css","assets/wardrobe-DiWEXK_E.js","assets/wires-BRKM39EE.js","index.html","manifest.webmanifest"];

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
