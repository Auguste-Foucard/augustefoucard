/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7vejf0-077f1db';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-YqWSzccF.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-3yp-hAJJ.js","assets/ambient-D7fZtnlB.js","assets/app-Cs0IA8OD.js","assets/arrangeCare-C2NO9qBc.js","assets/art-CdSul3yN.js","assets/art-Cz2QmF2l.js","assets/art-D582jy_J.js","assets/board-XtzwRxRo.css","assets/board-pythwiDs.js","assets/bouquet-CM52wFNa.js","assets/braceletReveal--PoGNJ7B.js","assets/career-BB3CmWkx.js","assets/career-BKIGeyBP.css","assets/careerGame-D2vIUq7U.js","assets/casino-CaI5USuH.js","assets/castle-5DthG5gs.js","assets/castle-BMvovhX-.css","assets/cat-DaPNr-Ui.css","assets/cat-IbUdhQdI.js","assets/cat-Jsm8v8Op.js","assets/chocolate-CXZzGciU.js","assets/chocolateBox-C65WobHS.js","assets/chocolaterie-BWMGFh23.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-ATN9lSfc.js","assets/common-BE4EMIFz.js","assets/creativeUi-CBkX8FzR.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-eja7tDRl.js","assets/decor-Dj11EVMe.js","assets/decorTable-DovgEXLv.js","assets/demo-mfyutTlM.js","assets/dressVerdict-DiMgTHMq.js","assets/dressing-CMad_Jj_.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-CRDbGOYq.js","assets/faceStudio-e8Y12Wa-.css","assets/family-7mdjg0eO.js","assets/family-gy-OT53v.css","assets/familyPick-DQTWBqQm.js","assets/fans-BXo_QXE3.css","assets/fans-DykqPo98.js","assets/fashionThemes-BHjHPtTk.js","assets/finale-vMFwZ6Xh.js","assets/fireworksPhoto-B1LsIQmI.js","assets/frame-CU6QJCaZ.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-D3ZrrdHS.js","assets/gallery-CoTRylyW.js","assets/garden-BNSxa0DR.js","assets/garden-CWjpf5ht.js","assets/garden-DazHrlMv.css","assets/garden-DtCTcrZn.js","assets/garden-b3_MwZ-X.js","assets/giftArt-MBHkpp90.js","assets/guessMenu-DwIkTu_k.js","assets/harness-BjCZkoof.js","assets/host-CKfOiCeW.js","assets/hub-DlYdDyqK.css","assets/hub-aboglUHJ.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BPNlFdBr.css","assets/index-C-Bw6T5A.css","assets/index-COPf954J.js","assets/index-CXF9OeHI.js","assets/index-D1WasTLC.js","assets/index-D9-0YpuF.js","assets/index-DD64lD98.css","assets/index-DM30yhkV.js","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-Dyq6dRMN.js","assets/index-p8VLq-sa.js","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/splash-portrait.webp","assets/kit-D80Rhh6l.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-BcZxGuXj.js","assets/memoryView-BEpVdCMl.js","assets/menuPick-Da5s_ELM.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-ClkWQH_h.js","assets/order-D-4o5w3_.js","assets/phaser-0YPJO2g1.js","assets/phone-D16r9nCy.js","assets/photoBooth-CTO112Fl.js","assets/photoShoot-DQJXWmqu.js","assets/plumbing-NSP8qiRJ.js","assets/push-CgrwTpzV.js","assets/render-Bx2hqwWk.js","assets/render-ZT1D-j5g.js","assets/reveal-Cxea33Pi.js","assets/rhythmDance-CJshiZcQ.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-DEUxtNjh.js","assets/scene-DQKl8oY7.js","assets/scenes-CdLXxbs2.js","assets/session-BdZN9Pn-.js","assets/shopChest-C4Zyqqt3.js","assets/shopTry-jv1UC3yN.js","assets/spaRelax-DU4q1JXf.js","assets/store-BOTHKG_B.js","assets/store-CT1Dy2mE.js","assets/styles-DDT62FZD.js","assets/thoughts-DXqDirjn.js","assets/thoughts-lw9uL1wa.css","assets/tidy-BFZzhii7.js","assets/touchDiag-1X0eex2u.js","assets/ui-3y9IcNWz.js","assets/ui-9X6W_VuX.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-D2r_Gcex.js","assets/ui-Dcpr1wVX.js","assets/ui-Dq-_oYVt.js","assets/ui-E9F4v82F.js","assets/ui-hJIdhxCq.js","assets/ui-w50R5FEO.js","assets/view-C5c_xCp7.css","assets/view-oReQA2Nw.js","assets/wardrobe-BRBdq2T3.js","assets/wires-CTUa1PId.js","index.html","manifest.webmanifest","splash.js"];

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
