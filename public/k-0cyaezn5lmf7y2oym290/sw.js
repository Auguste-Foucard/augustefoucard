/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx6nsb6y-155cfcc';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/adapters-Bhvl9Tsy.js","assets/ambient-Bis4z2DP.js","assets/app-CR5xnEGg.js","assets/arrangeCare-Tq0QVw5K.js","assets/art-7cvi28kH.js","assets/art-BM8YnseV.css","assets/art-C8CB9q5F.js","assets/art-md6PEGlw.js","assets/badge-B071afr1.js","assets/board-B5OprZpm.js","assets/board-XtzwRxRo.css","assets/bouquet-DWUMwlAV.js","assets/braceletReveal-D9t_gZOS.js","assets/career-BKIGeyBP.css","assets/career-DhdDOS7O.js","assets/careerGame-D6397KnV.js","assets/casino-BC04x9Za.js","assets/castle-BMvovhX-.css","assets/castle-DwkHApUj.js","assets/cat-37zzCuVV.js","assets/cat-CW_pGgd5.js","assets/cat-DaPNr-Ui.css","assets/chess-core-DDhsYLKr.js","assets/chocolate-1LMVLsLb.js","assets/chocolateBox-CxQU5XVf.js","assets/chocolaterie-BVa1asx7.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-D_tiCDAt.js","assets/common-DSM2g0bG.js","assets/creativeUi-CVyq7Tcz.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-BajO79R3.js","assets/data-CAmwmGYe.js","assets/decor-BbQwYxOP.js","assets/decorTable-B6cv_8m0.js","assets/demo-D3Iy08nn.js","assets/dressVerdict-2eRop0i-.js","assets/dressing-DNhEBrna.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-deRCRGls.js","assets/faceStudio-e8Y12Wa-.css","assets/family-DWnxEZrn.js","assets/family-gy-OT53v.css","assets/familyPick-Pyclndh8.js","assets/fans-BXo_QXE3.css","assets/fans-BxrUx9Xr.js","assets/fashionThemes-pzL98hLU.js","assets/finale-CFzk4Wr7.js","assets/fireworksPhoto-Dt0Iht7g.js","assets/frame-BGwSvunj.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-DABErM-i.js","assets/gallery-CjNzaIbT.js","assets/garden-D548B96K.js","assets/garden-DRMoVzrY.js","assets/garden-DSjdhSQc.js","assets/garden-DazHrlMv.css","assets/garden-zscrxdF0.js","assets/giftArt-Dxluz3a0.js","assets/guessMenu-Bvhqeoc0.js","assets/harness-DGWnAiwU.js","assets/host-Ddjf5HgR.js","assets/hub-CvSR3vuI.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-B62AkLFF.js","assets/index-BRWvVPWG.css","assets/index-CQTe2ANA.js","assets/index-CcuF-oLf.js","assets/index-CmdPmYzh.css","assets/index-CrIWtJ-F.js","assets/index-DPgSSQxn.js","assets/index-D_Bfde9M.css","assets/index-DckuG71v.css","assets/index-DkiohvME.js","assets/index-Dx6oM2EB.css","assets/index-gB5qSXNp.js","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-DOzxEsJ8.css","assets/kit-DwJVqwrN.js","assets/memoryChallenge-CQfwDykK.js","assets/memoryView-CLekrMBT.js","assets/menuPick-BEibNfZQ.js","assets/music/kiki-theme.mp3","assets/necklace-BgN1v2QW.css","assets/notice-DXat_roc.js","assets/order-DHL-rgDp.js","assets/phaser-0YPJO2g1.js","assets/phone-61bAGZ6K.js","assets/photoBooth-DJvhR0eo.js","assets/photoShoot-DZtbIOmy.js","assets/plumbing-ZtqdWOVW.js","assets/push-Cmp7ADhu.js","assets/render-7YOh_Or-.js","assets/render-BiM7Ejog.js","assets/reveal-DWa1A54h.js","assets/rhythmDance-j8c5guRM.js","assets/rng-LLIeWRGS.js","assets/runtime-IMgC0TRZ.js","assets/scene--sX4jboC.js","assets/scene-C28U2wSL.css","assets/scene-CsLx1tYS.js","assets/scenes-fFo_v3u5.js","assets/session-uB2VCTf4.js","assets/shopChest-C8Eheiis.js","assets/shopTry-C6r1BeAo.js","assets/spaRelax-Dxdyyqva.js","assets/store-5QtM3bA4.js","assets/store-D3rgysfF.js","assets/styles-DDT62FZD.js","assets/thoughts-Dl9kcjym.js","assets/thoughts-lw9uL1wa.css","assets/tidy-Bho6yGNl.js","assets/touchDiag-lntRBw_9.js","assets/ui-BKu4EH7E.js","assets/ui-BXfsvJ4i.css","assets/ui-BXxUmmHz.js","assets/ui-BurU-WAR.css","assets/ui-CEZBo2Qc.js","assets/ui-CnT5rqMx.js","assets/ui-DPncGkwH.js","assets/ui-N0gNgNWJ.js","assets/ui-XBWSOQPn.js","assets/ui-o-voeBFm.js","assets/view-C5c_xCp7.css","assets/view-DkBERnBN.js","assets/wardrobe-C2xRc3rs.js","assets/wires-CVf55ezG.js","index.html","manifest.webmanifest"];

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
