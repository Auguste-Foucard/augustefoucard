/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx7nq2j0-bb8fdb2';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-D5iCdRGN.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-qDHN9OGa.js","assets/ambient-kiC-WjRk.js","assets/app-BNjJtRAc.js","assets/arrangeCare-DnPqS6Lu.js","assets/art-Bp3RSil5.js","assets/art-CY-liw3Y.js","assets/art-NjOsvAf7.js","assets/board-CvSza1-d.js","assets/board-XtzwRxRo.css","assets/bouquet-BI6nerri.js","assets/braceletReveal-BtXuU_hb.js","assets/career-BB6cCZUt.js","assets/career-BKIGeyBP.css","assets/careerGame-DCNlEA4O.js","assets/casino-DhAc-mwK.js","assets/castle-BMvovhX-.css","assets/castle-BgQRnhBq.js","assets/cat-CO2fEBRg.js","assets/cat-DaPNr-Ui.css","assets/cat-ZzM3R8kt.js","assets/chocolate-DRfeu5Yu.js","assets/chocolateBox-CXaZ-I9u.js","assets/chocolaterie-C8Hulg6K.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-D8gM87T2.js","assets/common-Djt3oyXV.js","assets/creativeUi-DSNWmu8Q.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-4dGK3GzL.js","assets/decor-B15P0fq-.js","assets/decorTable-CkMhiRit.js","assets/demo-D0apTe9p.js","assets/dressVerdict-CQ45lW_3.js","assets/dressing-DRvvLtmc.css","assets/dressing-Dt1_A4-s.js","assets/faceStudio-DubqI6Os.js","assets/faceStudio-e8Y12Wa-.css","assets/family-gy-OT53v.css","assets/family-nteEZt7_.js","assets/familyPick-D9YCtVmu.js","assets/fans-BXo_QXE3.css","assets/fans-CTFZnYpx.js","assets/fashionThemes-Cilagq9e.js","assets/finale-CVwXcnOs.js","assets/fireworksPhoto-D1WyLyaJ.js","assets/frame-CASKs8DK.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-C1NDwxUo.js","assets/gallery-4C17PKC9.js","assets/garden-BFk0qEaY.js","assets/garden-Bd7hlGi2.js","assets/garden-DazHrlMv.css","assets/garden-DwR-FAEH.js","assets/garden-caqVH0VR.js","assets/giftArt-4WIU4DhE.js","assets/guessMenu-BqaJx6TP.js","assets/harness-DOThAKOA.js","assets/host-Ck5DBlwB.js","assets/hub-DlYdDyqK.css","assets/hub-JdXoe_k0.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-8JXRgW0J.js","assets/index-B20Vb_4Y.css","assets/index-BPNlFdBr.css","assets/index-BZ2u5v1N.js","assets/index-BmWSGYVd.css","assets/index-Btzoerf4.js","assets/index-C5X-Ioji.js","assets/index-CeEl09wm.js","assets/index-Cv4tRhGH.js","assets/index-D3sKREfT.js","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kit-DFwMrM8r.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-C5qlXhHz.js","assets/memoryView-CBJamiJG.js","assets/menuPick-w_DKJcHm.js","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-DmBLgMq6.js","assets/order-BdtERjaT.js","assets/phaser-0YPJO2g1.js","assets/phone-DnguWr2H.js","assets/photoBooth-B3rgAdhl.js","assets/photoShoot-B9oDn6xY.js","assets/plumbing-CZLE4XLU.js","assets/push-C1qHhCts.js","assets/render-Bu320wgo.js","assets/render-CuF37Kj3.js","assets/reveal-DI5ESnki.js","assets/rhythmDance-Cg7-rWl7.js","assets/rng-LLIeWRGS.js","assets/scene-B04pgIF7.js","assets/scene-BlDnH3K1.js","assets/scene-C28U2wSL.css","assets/scenes-DUOSI9Rf.js","assets/session-CQ3xdrKh.js","assets/shopChest-CevGToSj.js","assets/shopTry-Dv7_u6ss.js","assets/spaRelax-CW9cj2Ik.js","assets/store-CE2p6dwR.js","assets/store-UdKMqKPt.js","assets/styles-DDT62FZD.js","assets/thoughts-DZsD6T-O.js","assets/thoughts-lw9uL1wa.css","assets/tidy-T-ysE2Gu.js","assets/touchDiag-vhPhRuKl.js","assets/ui-B0pbWFyw.js","assets/ui-BRgy6CCQ.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-C4yJAlVK.js","assets/ui-CaXHQy8d.js","assets/ui-DEDjfZef.js","assets/ui-VHpttlQv.js","assets/ui-mlOOoeyo.js","assets/ui-yA9VoMIq.js","assets/view-BSO789Ja.js","assets/view-C5c_xCp7.css","assets/wardrobe-DiEKdkg7.js","assets/wires-B8ZwT9TI.js","index.html","manifest.webmanifest"];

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
