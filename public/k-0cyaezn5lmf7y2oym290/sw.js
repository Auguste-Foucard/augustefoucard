/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7kwikj-c56a3b8';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-HJx8LsYt.js","assets/adapters-Bhvl9Tsy.js","assets/ambient-B-0MxeU6.js","assets/app-EOJIyegW.js","assets/arrangeCare-DOGDDJ3e.js","assets/art-Bwk_t-j-.js","assets/art-D7DbFWLt.js","assets/board-DVCc1A6E.js","assets/board-XtzwRxRo.css","assets/bouquet-DOkh1NNy.js","assets/braceletReveal-Deq4mRNj.js","assets/career-BKIGeyBP.css","assets/career-rj4tMbsf.js","assets/careerGame-C1PbjGDk.js","assets/casino-LoNgMTMv.js","assets/castle-BMvovhX-.css","assets/castle-DaHfy1jC.js","assets/cat-BF-7gCU2.js","assets/cat-DaPNr-Ui.css","assets/cat-DqL92XD9.js","assets/chocolate-B34uxmLC.js","assets/chocolateBox-w7zB34kz.js","assets/chocolaterie-BP0WSe1L.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-Cz1DRnZq.js","assets/common-y-mG0bki.js","assets/creativeUi-BL93xeCE.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-BLh8eaOf.js","assets/decor-DDIK46E2.js","assets/decorTable-bCSvya21.js","assets/demo-Bbs3BtGW.js","assets/dressVerdict-BC1L_t6T.js","assets/dressing-B1ggg_bN.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-BZDlHsNt.js","assets/faceStudio-e8Y12Wa-.css","assets/family-Cyzin5vf.js","assets/family-gy-OT53v.css","assets/familyPick-DUr9vENC.js","assets/fans-BXo_QXE3.css","assets/fans-Dfby9uOx.js","assets/fashionThemes-DXhZuhUc.js","assets/finale-b8b74ZEG.js","assets/fireworksPhoto-CzdJLOHN.js","assets/frame-ypLzThzS.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-CmALz4Aw.js","assets/gallery-DNNN7Mrz.js","assets/garden-BU3xP7I0.js","assets/garden-C6GoXYrl.js","assets/garden-CA5cteX_.js","assets/garden-DazHrlMv.css","assets/garden-c_TGsVQ8.js","assets/giftArt-D9rxbZgg.js","assets/guessMenu-iLJ3imCu.js","assets/harness-EbIg0eTH.js","assets/host-DnJSdF2F.js","assets/hub-DlYdDyqK.css","assets/hub-nhKUXYoy.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-CPC-TFtn.js","assets/index-CRtMGUQ6.js","assets/index-Ck4fe6Ih.js","assets/index-CmdPmYzh.css","assets/index-D-CgnK1p.js","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-LIulRLo4.js","assets/index-SUKzEl3V.js","assets/index-Xt7dTGg3.js","assets/index-uVJ_QS9b.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-DLVN72J5.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-BazVWAyA.js","assets/memoryView-CTOQ0fjk.js","assets/menuPick-BEAj2tH6.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-D-LXTUY5.js","assets/order-Dzv-iNGk.js","assets/phaser-0YPJO2g1.js","assets/phone-QIaz0smN.js","assets/photoBooth-csfEQt-f.js","assets/photoShoot-BPSliKj_.js","assets/plumbing-CKneelUx.js","assets/push-DP7MBHb7.js","assets/render-COk3VATA.js","assets/render-fFB_Iw6-.js","assets/reveal-C5dPAWQs.js","assets/rhythmDance-CMhHUJNa.js","assets/rng-LLIeWRGS.js","assets/scene-BzK7TnN_.js","assets/scene-C28U2wSL.css","assets/scene-C8FmI8IS.js","assets/scenes-DWUfANGO.js","assets/session-wFy5OGI5.js","assets/shopChest-CnDgd-2q.js","assets/shopTry-BYhaomgc.js","assets/spaRelax-B_ShO-xY.js","assets/store-BImdgF2J.js","assets/store-CgPBW514.js","assets/styles-DDT62FZD.js","assets/thoughts-B00o9IiL.js","assets/thoughts-lw9uL1wa.css","assets/tidy-C2Igiy5q.js","assets/touchDiag-Ct2lAH9d.js","assets/ui-BUIIscN_.js","assets/ui-BiVlqHPK.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-CGwH2HDt.js","assets/ui-CXGJtgVF.js","assets/ui-Cf5qfwiK.js","assets/ui-CybsaPBT.js","assets/ui-DUR_A7F0.js","assets/ui-DXYufve0.js","assets/view-C5c_xCp7.css","assets/view-Cynxzkz1.js","assets/wardrobe-CRwQcvx4.js","assets/wires-DTCR9keW.js","index.html","manifest.webmanifest"];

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
