/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7itqdl-c2a5949';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-D0ihLlo-.js","assets/adapters-Bhvl9Tsy.js","assets/ambient-DXKSk3T7.js","assets/app-CQqLJtgd.js","assets/arrangeCare-BDU-GXCQ.js","assets/art-0EJgOYai.js","assets/art-DC-BHMCO.js","assets/badge-BSwl9Lkm.js","assets/board-CsNR-XaD.js","assets/board-XtzwRxRo.css","assets/bouquet-B0LVzSdo.js","assets/braceletReveal-BaHn8tYl.js","assets/career-B10njhpv.js","assets/career-BKIGeyBP.css","assets/careerGame-LdUnpNeF.js","assets/casino-DcQV2ayr.js","assets/castle-BMHyxbHw.js","assets/castle-BMvovhX-.css","assets/cat-B8RN8POr.js","assets/cat-BHLrW3cS.js","assets/cat-DaPNr-Ui.css","assets/chocolate-B0iLpr9N.js","assets/chocolateBox-tcoTTP-M.js","assets/chocolaterie-Cf7A_rfV.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-GKCWyHTd.js","assets/common-CEZGGVLR.js","assets/creativeUi-D_d1ZkZP.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-BR6QUhCD.js","assets/data-Cz3Wjo0m.js","assets/decor-BhFC99UW.js","assets/decorTable-BXOdEEpy.js","assets/demo-veYuzrhE.js","assets/dressVerdict-DJZzxRH2.js","assets/dressing-DRvvLtmc.css","assets/dressing-cmE80H2q.js","assets/faceStudio-CF-5GtIS.js","assets/faceStudio-e8Y12Wa-.css","assets/family-31FQtG3W.js","assets/family-gy-OT53v.css","assets/familyPick-OadWEkLF.js","assets/fans-BXo_QXE3.css","assets/fans-Dxrf9scy.js","assets/fashionThemes-DXl4qdXD.js","assets/finale-ySMpUOgG.js","assets/fireworksPhoto-D5dvnGP-.js","assets/frame-D6tHq4Hd.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-B97s5qCP.js","assets/gallery-CO8lTomX.js","assets/garden-D6Nlh7Ri.js","assets/garden-DIrD4fTR.js","assets/garden-DazHrlMv.css","assets/garden-J12Ig9Z4.js","assets/garden-WfFCNE8x.js","assets/giftArt-C0f_cKKK.js","assets/guessMenu-C4U0GhNN.js","assets/harness-C353hwcU.js","assets/host-F25YI90A.js","assets/hub-B86SOSr9.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-60WNd1SV.js","assets/index-97c68wFF.js","assets/index-B20Vb_4Y.css","assets/index-BExT0sLv.js","assets/index-BgPkYerT.js","assets/index-CmdPmYzh.css","assets/index-D0fS1bBE.js","assets/index-DD64lD98.css","assets/index-DNP0XLSH.js","assets/index-D_Bfde9M.css","assets/index-DdeL9uEP.js","assets/index-Dx6oM2EB.css","assets/index-uVJ_QS9b.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-BGcdPiAb.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-YqGS8atr.js","assets/memoryView-BdyLJvcU.js","assets/menuPick-G4D6mz3-.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-BmLCpv8Z.js","assets/order-vsvy2Kgv.js","assets/phaser-0YPJO2g1.js","assets/phone-BJnJFZOX.js","assets/photoBooth-JM3ChL_K.js","assets/photoShoot-DPA16SpH.js","assets/plumbing-DW_b8H40.js","assets/push-vZ8a8NOg.js","assets/render-BgADatxl.js","assets/render-CdMRuEF7.js","assets/reveal-CGAeiNxS.js","assets/rhythmDance-SiLTQDNe.js","assets/rng-LLIeWRGS.js","assets/runtime-T9Vg7VQP.js","assets/scene-C28U2wSL.css","assets/scene-C9Xc9M1q.js","assets/scene-CqYT1LPN.js","assets/scenes-QCIUu6br.js","assets/session-BCrfhvgI.js","assets/shopChest-BeZ-k2GY.js","assets/shopTry-CrZicXiJ.js","assets/spaRelax-DCa0wH0_.js","assets/store-BGyrtcMK.js","assets/store-DTriuGNV.js","assets/styles-DDT62FZD.js","assets/thoughts-BUe9dtne.js","assets/thoughts-lw9uL1wa.css","assets/tidy-Cqdn-5mu.js","assets/touchDiag-DIZbCTmi.js","assets/ui-4v_tmic_.js","assets/ui-BFcAEl9n.js","assets/ui-BOpmSplP.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-ImmR80Sq.js","assets/ui-N9jUQxuN.js","assets/ui-ZWaVt3gF.js","assets/ui-ZWfHI3-C.js","assets/ui-rFn4bLn3.js","assets/view-BAiNP0oT.js","assets/view-C5c_xCp7.css","assets/wardrobe-BFXbMKSa.js","assets/wires-C_Ico-5m.js","index.html","manifest.webmanifest"];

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
