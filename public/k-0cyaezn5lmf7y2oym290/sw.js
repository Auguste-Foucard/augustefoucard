/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7plhnx-54bab0b';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-lvcwRL2L.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-Cxm8V_bq.js","assets/ambient-J7OmcsB4.js","assets/app-w-1NqTBo.js","assets/arrangeCare-C8TnYQZg.js","assets/art-1F2BONnR.js","assets/art-BBaoUAWf.js","assets/art-CfqawYQx.js","assets/board-BFs4sBk9.js","assets/board-XtzwRxRo.css","assets/bouquet-BPE1XdwU.js","assets/braceletReveal-IqGeRdFo.js","assets/career-BKIGeyBP.css","assets/career-BXohzYCI.js","assets/careerGame-onK_PANJ.js","assets/casino-BC6RUc6j.js","assets/castle-BMvovhX-.css","assets/castle-Bk9ageMp.js","assets/cat-C9CoIx3E.js","assets/cat-ClcgxWvd.js","assets/cat-DaPNr-Ui.css","assets/chocolate-DKb5vp1l.js","assets/chocolateBox-C4Ar3ifV.js","assets/chocolaterie-BG2I4sZe.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-DjSnQwSy.js","assets/common-DZiX6UEf.js","assets/creativeUi-Dcf-0sAQ.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-DAznRYCB.js","assets/decor-wereMcUG.js","assets/decorTable-Bm6Ec_Nk.js","assets/demo-B5bP2Zfd.js","assets/dressVerdict-BPssKQGY.js","assets/dressing-CHihQQfR.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-DxlbLm7m.js","assets/faceStudio-e8Y12Wa-.css","assets/family-DgNnUCsg.js","assets/family-gy-OT53v.css","assets/familyPick-CuJGYOlK.js","assets/fans-BXo_QXE3.css","assets/fans-r4kMDuMu.js","assets/fashionThemes-2t_QkdJ0.js","assets/finale-BL-jtcvS.js","assets/fireworksPhoto-xnM8OOd-.js","assets/frame-szojqGn_.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-CdaSfVeL.js","assets/gallery-uqWmaOeq.js","assets/garden-B9Wfq-Qw.js","assets/garden-BghIZ1zO.js","assets/garden-Bzzer2uI.js","assets/garden-Cw8e4o2x.js","assets/garden-DazHrlMv.css","assets/giftArt-HkxPYYwP.js","assets/guessMenu-CeeuFC_t.js","assets/harness-B6_bUibe.js","assets/host-gDsDoL63.js","assets/hub-D8ud-z8I.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BC2x-R7_.js","assets/index-BPNlFdBr.css","assets/index-BbE7Askc.js","assets/index-BhSCdi0O.js","assets/index-CaPWB8R9.css","assets/index-CmRjieCu.js","assets/index-CrKODfjY.js","assets/index-CyQOg4US.js","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-DznTaM5C.js","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-DOzxEsJ8.css","assets/kit-ZJO2cWp1.js","assets/memoryChallenge-BfzObbdb.js","assets/memoryView-C7KOZc5m.js","assets/menuPick-DEiyxQyW.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-CzaoZdPV.js","assets/order-B2uESz3t.js","assets/phaser-0YPJO2g1.js","assets/phone-DBsEx7O6.js","assets/photoBooth-DAWw5AoX.js","assets/photoShoot-DwvcDvT2.js","assets/plumbing-BEWSzkC5.js","assets/push-BlTbiEWM.js","assets/render-CHWiSTY6.js","assets/render-D22t1InL.js","assets/reveal-PPfznww1.js","assets/rhythmDance-Dlh03jNW.js","assets/rng-LLIeWRGS.js","assets/scene-B83OYIwe.js","assets/scene-Bu2tKgli.js","assets/scene-C28U2wSL.css","assets/scenes-BEhSKXZu.js","assets/session-CcgK_cwB.js","assets/shopChest-K2XNX7zi.js","assets/shopTry-pJEDEwo1.js","assets/spaRelax-BA11i5un.js","assets/store-6vMuzSDt.js","assets/store-DQ6hqVKF.js","assets/styles-DDT62FZD.js","assets/thoughts-ilZwVr_g.js","assets/thoughts-lw9uL1wa.css","assets/tidy-DTcV0y-x.js","assets/touchDiag-B4v-02k3.js","assets/ui-BEGMm37q.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-Cn3MNksR.js","assets/ui-DGmqH5xt.js","assets/ui-DNkVG4RZ.js","assets/ui-Dyt5ShjX.js","assets/ui-FhPZ82eF.js","assets/ui-OWKr9VFG.js","assets/ui-a-xfacJR.js","assets/view-BTDQssPj.js","assets/view-C5c_xCp7.css","assets/wardrobe-Df0Wv0G4.js","assets/wires-DMhFZEeG.js","index.html","manifest.webmanifest"];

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
