/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7r42se-a935255';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CNtnoEt0.js","assets/aboutQuiz-CYGRjD11.css","assets/adapters-Bhvl9Tsy.js","assets/adventView-BtQ4IhvV.js","assets/ambient-CcQ7pIrx.js","assets/app-CHeiG8Q5.js","assets/arrangeCare-Bf_-l4GI.js","assets/art-BAhU3st3.js","assets/art-BGvxYAM-.js","assets/art-a4ipP1OI.js","assets/board-C2DpHnk-.js","assets/board-XtzwRxRo.css","assets/bouquet-58cdKTVr.js","assets/braceletReveal-BEY-JZdw.js","assets/career-BKIGeyBP.css","assets/career-CwImc39V.js","assets/careerGame-DFyYjOQ-.js","assets/casino-DSMIqMQ7.js","assets/castle-BMvovhX-.css","assets/castle-C67LyIgS.js","assets/cat-B66I1GxW.js","assets/cat-BlontBSt.js","assets/cat-DaPNr-Ui.css","assets/chocolate-BaSMNiag.js","assets/chocolateBox-BbMIdb7P.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-D-vHeB7S.js","assets/cinemaQuiz-5nlFNTYC.js","assets/common-M4XZ6im3.js","assets/creativeUi-CN648Zuc.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-Dj14RdpR.js","assets/decor-BfUbX0De.js","assets/decorTable-CLospaxA.js","assets/demo-D998EWjS.js","assets/dressVerdict-Bi7uhvJT.js","assets/dressing-9GUvxJ1H.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-CLY9T3ra.js","assets/faceStudio-e8Y12Wa-.css","assets/family-B8dYgbLr.js","assets/family-gy-OT53v.css","assets/familyPick-DaFKHLuw.js","assets/fans-BXo_QXE3.css","assets/fans-fSzJU-Ta.js","assets/fashionThemes-CC0gTg6N.js","assets/finale-oIeuyHC5.js","assets/fireworksPhoto-BQBI4Wxa.js","assets/frame-Chyg7yCP.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-BGaIqpvV.js","assets/gallery-BPV7P8v7.js","assets/garden-Bm5TU_Wv.js","assets/garden-BySZFcCD.js","assets/garden-D6Weph14.js","assets/garden-DazHrlMv.css","assets/garden-DexIOWnL.js","assets/giftArt-Cyn2WxaH.js","assets/guessMenu-CuJYzyOu.js","assets/harness-DVa9gzrz.js","assets/host-1PEn3DzS.js","assets/hub-D89TCO7K.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BLIvv4Pt.js","assets/index-BPNlFdBr.css","assets/index-BefYmDNe.js","assets/index-BxkB1is2.js","assets/index-CaAO6GI5.js","assets/index-DD64lD98.css","assets/index-DTAP3Bet.css","assets/index-D_Bfde9M.css","assets/index-DgsED5WF.js","assets/index-Dx6oM2EB.css","assets/index-P94nl76L.js","assets/index-ns6b9wP9.js","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/splash-portrait.webp","assets/kit-CAlgDnth.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-CJTCXrjG.js","assets/memoryView-CyRFcXPK.js","assets/menuPick-BsHsmEwd.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-9eW4iwfk.js","assets/order-_Nhxh8mx.js","assets/phaser-0YPJO2g1.js","assets/phone-CL5I8yG0.js","assets/photoBooth-C4bngsqO.js","assets/photoShoot-a4WM0yCN.js","assets/plumbing-BK-Fo7-H.js","assets/push-BnbDAfdn.js","assets/render-CPojm6DZ.js","assets/render-DRc_NJBC.js","assets/reveal-I5lbNmm_.js","assets/rhythmDance-Clwkj24r.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-DQeEipVF.js","assets/scene-s-4bqMle.js","assets/scenes-gVJWyq-K.js","assets/session-5KBXl2Lu.js","assets/shopChest-C4T97XeL.js","assets/shopTry-Cq55Jz4C.js","assets/spaRelax-CQOIGPfx.js","assets/store-Cfx3nz3D.js","assets/store-Dm_IcboY.js","assets/styles-DDT62FZD.js","assets/thoughts-Dr59pugz.js","assets/thoughts-lw9uL1wa.css","assets/tidy-Cj4eWoqe.js","assets/touchDiag-C8b4s_2_.js","assets/ui-BLxCRrCh.js","assets/ui-BZEkUjuO.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-C-X6-tVB.js","assets/ui-DzWvKJrD.js","assets/ui-a3_HLF82.js","assets/ui-is5k3SIP.js","assets/ui-nDUzwkF3.js","assets/ui-xsTU__1O.js","assets/view-C5c_xCp7.css","assets/view-EpMhpWEa.js","assets/wardrobe-CGHAffR1.js","assets/wires-Dvi2cpR7.js","index.html","manifest.webmanifest","splash.js"];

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
