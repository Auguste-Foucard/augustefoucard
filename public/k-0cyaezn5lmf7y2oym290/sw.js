/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx6mqggk-388f44d';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/adapters-Bhvl9Tsy.js","assets/ambient-BEdX3B9r.js","assets/app-gNsOJwI9.js","assets/arrangeCare-Bq4tW49g.js","assets/art-BM8YnseV.css","assets/art-Byuu5Fzl.js","assets/art-BzBqgeC9.js","assets/art-Ck-Qac06.js","assets/badge-hFv8-e-Z.js","assets/board-CN-zH7FA.js","assets/board-XtzwRxRo.css","assets/bouquet-eItBwToU.js","assets/braceletReveal-BSa7rPMI.js","assets/career-BKIGeyBP.css","assets/career-YB7fJ_XY.js","assets/careerGame-DRtsPpWs.js","assets/casino-D1HhOh5-.js","assets/castle-BMvovhX-.css","assets/castle-tKFcy6GH.js","assets/cat-DCXpCGv3.js","assets/cat-DaPNr-Ui.css","assets/cat-DxGIkeSH.js","assets/chess-core-DDhsYLKr.js","assets/chocolate-DKnkkYRJ.js","assets/chocolateBox-agVyC_eI.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-SJcNTtSu.js","assets/cinemaQuiz-BrKbMMe1.js","assets/common-DQ-__bnk.js","assets/creativeUi-BZ5XFH2o.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-C9YSORIZ.js","assets/data-mASjOHFX.js","assets/decor-DQ6Q5F3W.js","assets/decorTable-BEgT4Ue7.js","assets/demo-DHg3bKlN.js","assets/dressVerdict-C69Gto0i.js","assets/dressing-DIsOsghK.js","assets/dressing-DRvvLtmc.css","assets/faceStudio-CCSEQAat.js","assets/faceStudio-e8Y12Wa-.css","assets/family-DGdulD82.js","assets/family-gy-OT53v.css","assets/familyPick-DgrOYVnO.js","assets/fans-BXo_QXE3.css","assets/fans-Bfh0t2eh.js","assets/fashionThemes-BuBEEMHz.js","assets/finale-dqJaXu7d.js","assets/fireworksPhoto-u3TrPL0y.js","assets/frame-CYR8SRjd.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-CpmhNB39.js","assets/gallery-BfLUL-vn.js","assets/garden-BAw1Cp62.js","assets/garden-BK5TAvwK.js","assets/garden-Bam_GHsg.js","assets/garden-D7xPU6IK.js","assets/garden-DazHrlMv.css","assets/giftArt-CvIqfdkO.js","assets/guessMenu-DcWn-_he.js","assets/harness-Cep-n3uR.js","assets/host-BNwdcsbe.js","assets/hub-BNatJmfr.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BRWvVPWG.css","assets/index-BllgnI42.js","assets/index-CPys0K5m.js","assets/index-Cbb93JuE.js","assets/index-CmdPmYzh.css","assets/index-D7DjzfWJ.js","assets/index-D_Bfde9M.css","assets/index-DckuG71v.css","assets/index-DslVN6df.js","assets/index-Dx6oM2EB.css","assets/index-MWTZmAij.js","assets/index-fwzrwrpx.js","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-CbyAjKEs.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-GOZXFt5d.js","assets/memoryView-C116mlnF.js","assets/menuPick-y3dLAcJL.js","assets/music/hero-lingering-notes.mp3","assets/music/hero-quiet-resolution.mp3","assets/music/hero-theme-2.mp3","assets/music/hero-theme.mp3","assets/music/hero-warm-world.mp3","assets/necklace-BgN1v2QW.css","assets/notice-DfFvAH7Z.js","assets/order-P3Eymypm.js","assets/phaser-0YPJO2g1.js","assets/phone-CQk9xSNT.js","assets/photoBooth-Dh5Y7W4P.js","assets/photoShoot--5oFwW5n.js","assets/plumbing-_v2RyHqa.js","assets/push-K8zyogx7.js","assets/render-4ssb1Wk-.js","assets/render-EiPtobkF.js","assets/reveal-QIhlb-Ml.js","assets/rhythmDance-oIglQPSf.js","assets/rng-LLIeWRGS.js","assets/runtime-Zn9o9vEn.js","assets/scene-C28U2wSL.css","assets/scene-D6qc-nBz.js","assets/scene-DrmEwAcy.js","assets/scenes-BfNjFnOC.js","assets/session-BPm1Emek.js","assets/shopChest-ybXMb-l4.js","assets/shopTry-D1zTvxSN.js","assets/spaRelax-CjIdGruN.js","assets/store-aCpbO2Du.js","assets/store-hxi-O77n.js","assets/styles-DDT62FZD.js","assets/thoughts-lw9uL1wa.css","assets/thoughts-zFmiCH_Z.js","assets/tidy-BsrfYeKp.js","assets/touchDiag-C5SMyBhK.js","assets/ui-AS1iO9UL.js","assets/ui-B5Z-7ZK7.js","assets/ui-BHhKSdu6.js","assets/ui-BXfsvJ4i.css","assets/ui-BfttYRdz.js","assets/ui-BlGbq2Dr.js","assets/ui-BurU-WAR.css","assets/ui-CKTBHKeD.js","assets/ui-D4VpTYxt.js","assets/ui-DTIvkz96.js","assets/view-C5c_xCp7.css","assets/view-CBxj_tZq.js","assets/wardrobe-CouMhUrH.js","assets/wires-9_gZ1kY3.js","index.html","manifest.webmanifest"];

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
