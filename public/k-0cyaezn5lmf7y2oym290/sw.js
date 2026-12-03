/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7rqh07-5864789';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-Dj6FuwPG.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-B8oBJ2cc.js","assets/ambient-t40OfdMb.js","assets/app-CanJXXiB.js","assets/arrangeCare-U2aSySAV.js","assets/art-CebReuj0.js","assets/art-DVaBaWy9.js","assets/art-wU8I7UQy.js","assets/board-CYb_wg0l.js","assets/board-XtzwRxRo.css","assets/bouquet-CBSZaB1x.js","assets/braceletReveal-CSao8HDi.js","assets/career-BKIGeyBP.css","assets/career-KK-8tAFM.js","assets/careerGame-BYx_ap9l.js","assets/casino-4KSjGzjv.js","assets/castle-BMvovhX-.css","assets/castle-DvNT1mK6.js","assets/cat-BB7ojlhR.js","assets/cat-C1nSQQvs.js","assets/cat-DaPNr-Ui.css","assets/chocolate-C8XWInXQ.js","assets/chocolateBox-BFgdeqof.js","assets/chocolaterie-C5jpDVt4.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-LhBnpwK4.js","assets/common-mvwe8bA8.js","assets/creativeUi-CatB0kDd.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-B4kRVwrX.js","assets/decor-D_BOZ1Qu.js","assets/decorTable-DNb6sbSw.js","assets/demo-B2hzvmbf.js","assets/dressVerdict-BSmmr-r-.js","assets/dressing-DAjCpQGG.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-BqCU4-Pa.js","assets/faceStudio-e8Y12Wa-.css","assets/family-B0IhH1Ue.js","assets/family-gy-OT53v.css","assets/familyPick-B1QgJxz7.js","assets/fans-BXo_QXE3.css","assets/fans-C0chVYRq.js","assets/fashionThemes-YHKxA7Rp.js","assets/finale-Ce5NJ9lg.js","assets/fireworksPhoto-B63UH1Im.js","assets/frame-BJvXNHOw.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-C9uHCKJx.js","assets/gallery-JYC8tjow.js","assets/garden-BL7EwgzY.js","assets/garden-CicMMZ8X.js","assets/garden-DMXZe4mM.js","assets/garden-DazHrlMv.css","assets/garden-ZL66kVqJ.js","assets/giftArt-BUexiXnv.js","assets/guessMenu-C_sVeXKk.js","assets/harness-B_hPXkj_.js","assets/host-CER7cqMw.js","assets/hub-CJd4H8ha.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BPNlFdBr.css","assets/index-C9NKcZI6.js","assets/index-DD64lD98.css","assets/index-DNrQdw71.js","assets/index-D_Bfde9M.css","assets/index-DfRg7mNI.js","assets/index-Dl4vgF89.js","assets/index-DveBcm67.js","assets/index-Dx6oM2EB.css","assets/index-EY6TWIHT.js","assets/index-iOvjT5Zb.js","assets/index-qIOUbFWo.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/splash-portrait.webp","assets/kit-BGqPaQgm.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-BcLBqRU1.js","assets/memoryView-DkiiNb2q.js","assets/menuPick-CuT4SXDQ.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-DpVA7gW7.js","assets/order-D7zI1o88.js","assets/phaser-0YPJO2g1.js","assets/phone-Bxhz2ydy.js","assets/photoBooth-CApVhZ4b.js","assets/photoShoot-Dk_HRFir.js","assets/plumbing-4ue0hDUr.js","assets/push-DdhKhrFw.js","assets/render-DMzTwNz7.js","assets/render-JIPKgaJd.js","assets/reveal-DTcRfYog.js","assets/rhythmDance-CxCa6c7r.js","assets/rng-LLIeWRGS.js","assets/scene-BpYA2ist.js","assets/scene-C28U2wSL.css","assets/scene-DNB41oR0.js","assets/scenes-3pWnL6Ec.js","assets/session-DNpdoqDv.js","assets/shopChest-_Gy2WiEh.js","assets/shopTry-CwKb0pvQ.js","assets/spaRelax-WH6vICmG.js","assets/store-CXjJy5Mw.js","assets/store-Cg-xNoYW.js","assets/styles-DDT62FZD.js","assets/thoughts-DHzRC_cE.js","assets/thoughts-lw9uL1wa.css","assets/tidy-DgFxkPfc.js","assets/touchDiag-DeBByhd2.js","assets/ui-BDXD7o1i.js","assets/ui-BLFkvjPt.js","assets/ui-BP5C7Bm9.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-C-9epYx-.js","assets/ui-DQHC62Cw.js","assets/ui-Dn4JZlX3.js","assets/ui-DrDeAra6.js","assets/ui-PZkbWYky.js","assets/view-C5c_xCp7.css","assets/view-DduVhPn3.js","assets/wardrobe-BX4-ZGaH.js","assets/wires-CHarFlxv.js","index.html","manifest.webmanifest","splash.js"];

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
