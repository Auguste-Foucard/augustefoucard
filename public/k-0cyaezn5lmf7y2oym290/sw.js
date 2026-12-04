/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx8bgem0-f5a6daf';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-Ql0wQ3zu.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-DK9v3n_h.js","assets/ambient-HjW9_qsy.js","assets/app-CMy3eRsK.js","assets/arrangeCare-fnGoMi2M.js","assets/art-ByMAQXBv.js","assets/art-CdfP1Ni7.js","assets/art-HiuJTB0n.js","assets/augusteOutfitSheet-DHm_g211.js","assets/board-B_tN7rQk.js","assets/board-XtzwRxRo.css","assets/bouquet-BSvTramv.js","assets/braceletReveal-zOAYN_Ov.js","assets/career-BKIGeyBP.css","assets/career-DwmjjmDE.js","assets/careerGame-BBTVdddn.js","assets/casino-CnFii_1N.js","assets/castle-BMvovhX-.css","assets/castle-Cvj5-YFf.js","assets/cat-BHXimQdz.js","assets/cat-DaPNr-Ui.css","assets/cat-NtVYO8an.js","assets/chocolate-BJXQl4aW.js","assets/chocolateBox-b1qeysEK.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-D09Egb6T.js","assets/cinemaQuiz-CmQNAyRS.js","assets/common-D_D_ZNuQ.js","assets/creativeUi-D6p1wJBw.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-biphOLv_.js","assets/decor-Bg2mJZlh.js","assets/decorTable-DJPOvjL5.js","assets/demo-DyjSgRM3.js","assets/dressVerdict-B2jjVwkV.js","assets/dressing-BCnk-MRL.css","assets/dressing-DEq35fwO.js","assets/faceStudio-Dpr6f-_x.js","assets/faceStudio-e8Y12Wa-.css","assets/family-DvEgTFZB.js","assets/family-gy-OT53v.css","assets/familyPick-BdJMyis_.js","assets/fans-BXo_QXE3.css","assets/fans-Dvgsd8zI.js","assets/fashionThemes-D-tI2BRJ.js","assets/finale-C-lMW7cD.js","assets/fireworksPhoto-Cgx3cJs8.js","assets/frame-D6jvLNfw.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-LWBloNl0.js","assets/gallery-68KXjVU5.js","assets/garden-BS04-SHo.js","assets/garden-C_iDV-w2.js","assets/garden-ClQOo7-c.js","assets/garden-DazHrlMv.css","assets/garden-yXb9BfqY.js","assets/giftArt-D_ICdqVy.js","assets/guessMenu-RWKcv2dL.js","assets/harness-nmxjfY7m.js","assets/host-C_Bdafde.js","assets/hub-B8HKQx1U.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-B9S-arft.js","assets/index-BPNlFdBr.css","assets/index-BTsfnEBx.js","assets/index-C38ZRCVE.js","assets/index-CLaFihCb.js","assets/index-CShRZxaF.js","assets/index-CbJMK3ei.js","assets/index-CpOe3zBm.css","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-lZ3relIy.js","assets/kiki/bust-auguste-veste.webp","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste-veste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/splash-portrait.webp","assets/kit-08Lldkcy.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-BLYOfYdN.js","assets/memoryView-DocqedK9.js","assets/menuPick-DlLPcvAc.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-Cj_svjwp.js","assets/order-Ddqh7CTB.js","assets/phaser-0YPJO2g1.js","assets/phone-sE_pODTC.js","assets/photoBooth-DRmcE5XM.js","assets/photoShoot-BtZgRAiT.js","assets/plumbing-BcTmTWli.js","assets/push-BrHCYDY3.js","assets/render-CYGuzKHE.js","assets/render-D14bLxFa.js","assets/reveal-D6sDqvo8.js","assets/rhythmDance-BJBKHMEM.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-CfzU5Bwd.js","assets/scene-JUTANv4e.js","assets/scenes--YfsoW1_.js","assets/session-BNrUDG9w.js","assets/shopChest-Bm34bgOv.js","assets/shopTry-BD6K57pM.js","assets/spaRelax-C3H7sBu1.js","assets/store-BiQJsTyz.js","assets/store-WwPr3T8Z.js","assets/styles-DDT62FZD.js","assets/thoughts-PHdzQthQ.js","assets/thoughts-lw9uL1wa.css","assets/tidy-HB394whu.js","assets/touchDiag-C6_oFrjj.js","assets/ui-58bIVHFP.js","assets/ui-BPUxN8HW.js","assets/ui-BpXe3ABB.js","assets/ui-BpwzILIA.css","assets/ui-Bt1csPyS.js","assets/ui-BurU-WAR.css","assets/ui-CBCVjSYE.js","assets/ui-MJjWlmbR.js","assets/ui-MaDB5FKZ.js","assets/ui-z593YImo.js","assets/view-BKKYgQ0m.js","assets/view-C5c_xCp7.css","assets/wardrobe-CKBGVbFq.js","assets/wires-B_i_z0x6.js","index.html","manifest.webmanifest","splash.js"];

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
