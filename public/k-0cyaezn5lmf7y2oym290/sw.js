/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7lbi00-5ff2b8d';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-BXvZxINJ.js","assets/aboutQuiz-CYGRjD11.css","assets/adapters-Bhvl9Tsy.js","assets/ambient-BZQZwf_b.js","assets/app-DUBVGGnw.js","assets/arrangeCare-Bj0EmlIE.js","assets/art-BWfF7anN.js","assets/art-Cs7WTmPR.js","assets/board-IQqelIsD.js","assets/board-XtzwRxRo.css","assets/bouquet-OTAXu-w9.js","assets/braceletReveal-DgbOh4vH.js","assets/career-BKIGeyBP.css","assets/career-fD15uPDd.js","assets/careerGame-CwJF9IX_.js","assets/casino-BQSJJRmL.js","assets/castle-BMvovhX-.css","assets/castle-SAaiZbYn.js","assets/cat-CXk5Tb_6.js","assets/cat-CYnuQrX-.js","assets/cat-DaPNr-Ui.css","assets/chocolate-BYgEMZQI.js","assets/chocolateBox-DIVLSDgY.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-VEjIdzn7.js","assets/cinemaQuiz-Ck9Glgku.js","assets/common-Cpd4mNlB.js","assets/creativeUi-ChMUanWL.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-Ctfg6e0p.js","assets/decor-CM60r-f1.js","assets/decorTable-KcWDcgGO.js","assets/demo-DMJvsgPI.js","assets/dressVerdict-_R9Kbb6q.js","assets/dressing-DRvvLtmc.css","assets/dressing-w1htvfF3.js","assets/faceStudio-95HfNBWM.js","assets/faceStudio-e8Y12Wa-.css","assets/family-0d5DzXeb.js","assets/family-gy-OT53v.css","assets/familyPick-bidres4b.js","assets/fans-BXo_QXE3.css","assets/fans-ChGc0kF2.js","assets/fashionThemes-CB2QGwFq.js","assets/finale-DP2XY8gR.js","assets/fireworksPhoto-BsTd1E_u.js","assets/frame-DodYduC7.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-CVaPoo6K.js","assets/gallery-s3ylFyEY.js","assets/garden-B4rnTolK.js","assets/garden-BZgIb-WN.js","assets/garden-BkhD2b3A.js","assets/garden-DazHrlMv.css","assets/garden-wniNWHf1.js","assets/giftArt-Ba4zxMbx.js","assets/guessMenu-B0g3jjBD.js","assets/harness-Bi8Ppe2U.js","assets/host-A1YvJLvq.js","assets/hub-DQFpbRlV.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-B4IQ5uPf.js","assets/index-BPNlFdBr.css","assets/index-BXiAHmJW.js","assets/index-BYM_23pe.js","assets/index-Bvqya1TD.js","assets/index-CBYrNlNz.js","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-itq6A3Xe.js","assets/index-tFaq-irr.js","assets/index-uVJ_QS9b.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-BwmTPcCt.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-X_3-_25S.js","assets/memoryView-BkaxS_L3.js","assets/menuPick-nl3_Ck3W.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-Cle9OO5F.js","assets/order-C3uN0xCg.js","assets/phaser-0YPJO2g1.js","assets/phone-CHe1wjmV.js","assets/photoBooth-Deb0Wvgq.js","assets/photoShoot-DPjW0eKZ.js","assets/plumbing-Db30aOgk.js","assets/push-4LvPbB-Y.js","assets/render-BxaC0gcE.js","assets/render-TeEYOp_B.js","assets/reveal-CjBVEBmb.js","assets/rhythmDance-dIIn4iiO.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-D9I7hXpw.js","assets/scene-DrP3TtBj.js","assets/scenes-DAwxhbzk.js","assets/session-DBh5iTW8.js","assets/shopChest-DPNU6YSg.js","assets/shopTry-BDDWsiaY.js","assets/spaRelax-BHq8LIr2.js","assets/store-DhsgVa7a.js","assets/store-OgXySMb0.js","assets/styles-DDT62FZD.js","assets/thoughts-6cVI8iHp.js","assets/thoughts-lw9uL1wa.css","assets/tidy-2-oNESYX.js","assets/touchDiag-Bz4szHjP.js","assets/ui-BLRIA6v0.js","assets/ui-BpwzILIA.css","assets/ui-BtbCVvql.js","assets/ui-BurU-WAR.css","assets/ui-C1qN78Iz.js","assets/ui-CKtmZbAk.js","assets/ui-CflFEzGS.js","assets/ui-DQ_8x_CT.js","assets/ui-DR-CpifX.js","assets/ui-crnvMuqX.js","assets/view-B3M_ivBf.js","assets/view-C5c_xCp7.css","assets/wardrobe-N-OvbI_n.js","assets/wires-CtfgRRrq.js","index.html","manifest.webmanifest"];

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
