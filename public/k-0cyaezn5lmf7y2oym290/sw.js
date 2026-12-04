/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx96x99b-8eb8ea2';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-DF-cYt3U.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-BeQfysxC.js","assets/ambient-C4Jgqkic.js","assets/app-DBCEQsH7.js","assets/arrangeCare-D31u_YG5.js","assets/art-BD9_dOM2.js","assets/art-BEHvAUkl.js","assets/art-BjyLzGJg.js","assets/beautyStudio-DGqBOvG9.js","assets/board-D61Ne8Q7.js","assets/board-XtzwRxRo.css","assets/bouquet-CKqTMvml.js","assets/braceletReveal-CdGQkH6T.js","assets/career-BKIGeyBP.css","assets/career-FUc10b5N.js","assets/careerGame-4Spebm7M.js","assets/casino-B8gi7gdH.js","assets/castle-BGrO-K79.js","assets/castle-BlTfT8Jj.css","assets/cat-ClWScinT.js","assets/cat-DDwvrKZb.js","assets/cat-DaPNr-Ui.css","assets/chocolate-BszXUGhp.js","assets/chocolate-CTyHknVa.js","assets/chocolateBox-uIjNydyQ.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-uAv49k8g.js","assets/cinemaQuiz-CpUALvfG.js","assets/common-B29s8IEH.js","assets/creativeUi-ITAYEbNl.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-87DS3dZB.js","assets/decor-CYqBYLDl.js","assets/decorTable-DO8F50Sc.js","assets/demo-DoPsyJ2p.js","assets/dressVerdict-B9itPTjC.js","assets/dressing-Dnfxry9S.css","assets/dressing-Dt4wurQa.js","assets/family-CFm9ubZX.js","assets/family-gy-OT53v.css","assets/familyPick-CR2DWOA2.js","assets/fans-BXo_QXE3.css","assets/fans-CFxnLgFI.js","assets/fashionThemes-D9aHkWQN.js","assets/finale-C-NoGNxP.js","assets/fireworksPhoto-CCUuHW59.js","assets/frame-DFNKkXzO.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-DMi_f_D4.js","assets/gallery-DLCV-ZVF.js","assets/garden-8CaaqgbP.js","assets/garden-BXGCGO81.js","assets/garden-C4C_CVXr.js","assets/garden-DazHrlMv.css","assets/garden-f1eVvS1h.js","assets/garden-qtlCyJpX.js","assets/giftArt-DqiD7cPu.js","assets/guessMenu-DpvykkK2.js","assets/harness-BrQf-e1U.js","assets/host-BK1Y2b2S.js","assets/hub-CbU5cmDU.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-5Lh6vAFL.js","assets/index-B20Vb_4Y.css","assets/index-B52zSpSO.js","assets/index-BPNlFdBr.css","assets/index-BymeSp8k.js","assets/index-CANIxUjl.js","assets/index-CpOe3zBm.css","assets/index-DCVpG1vr.js","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-DicA0_xc.js","assets/index-Dx6oM2EB.css","assets/index-YtMx4E3N.js","assets/kiki/bt-hero-bordeaux.webp","assets/kiki/bt-hero-creme.webp","assets/kiki/bt-hero-fourre.webp","assets/kiki/bt-hero-marron.webp","assets/kiki/bt-hero-noir.webp","assets/kiki/bust-auguste-pull.webp","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste-pull.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-pullbordeaux.webp","assets/kiki/char-hero-pullcreme.webp","assets/kiki/char-hero-pullgris.webp","assets/kiki/char-hero-pulllavande.webp","assets/kiki/char-hero-pullmarine.webp","assets/kiki/char-hero-pullnoel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/hd-hero-beret.webp","assets/kiki/hd-hero-beretnoir.webp","assets/kiki/hd-hero-bonnet.webp","assets/kiki/hd-hero-cacheoreilles.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/hx-hero-sanstiare.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-doudoune.webp","assets/kiki/jk-hero-fourrure.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-manteau-beige.webp","assets/kiki/jk-hero-manteau-bordeaux.webp","assets/kiki/jk-hero-manteau-creme.webp","assets/kiki/jk-hero-manteau-givre.webp","assets/kiki/jk-hero-manteau-gris.webp","assets/kiki/jk-hero-manteau-noir.webp","assets/kiki/jk-hero-manteau-royal.webp","assets/kiki/jk-hero-manteau-vert.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/jk-hero-perfecto.webp","assets/kiki/jk-hero-shearling.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/lg-hero-bordeaux.webp","assets/kiki/lg-hero-chair.webp","assets/kiki/lg-hero-creme.webp","assets/kiki/lg-hero-gris.webp","assets/kiki/lg-hero-noir.webp","assets/kiki/lg-hero-plumetis.webp","assets/kiki/lg-hero-voile.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/nk-hero-bordeaux.webp","assets/kiki/nk-hero-creme.webp","assets/kiki/nk-hero-lavande.webp","assets/kiki/splash-portrait.webp","assets/kit-DOzxEsJ8.css","assets/kit-DaF25TTb.js","assets/memoryChallenge-DdPOXfuc.js","assets/memoryView-BmpYESCt.js","assets/menuPick-D8mCqw50.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-GpVh7WX3.js","assets/order-BcEfz9BW.js","assets/phaser-0YPJO2g1.js","assets/phone-rVkvHz36.js","assets/photoBooth-k1WY8Dg_.js","assets/photoShoot-DbpjI-xC.js","assets/plumbing-Cec9-8Jy.js","assets/push-CKzEQWA_.js","assets/render-BLnMnmBi.js","assets/render-C9fdyLJd.js","assets/reveal-CjdQQGw_.js","assets/rhythmDance-CMBAX0oa.js","assets/rng-LLIeWRGS.js","assets/scene-Blmpqcue.js","assets/scene-C28U2wSL.css","assets/scene-rWE7bPll.js","assets/scenes-CNjKKQAt.js","assets/session-CjK0u14U.js","assets/shopChest-C7RfjCds.js","assets/shopTry-DA5XrgA9.js","assets/spaRelax-CAT4I81S.js","assets/state-wOpGQFNx.js","assets/store-BuKAJG7_.js","assets/store-CkynNz9u.js","assets/styles-DDT62FZD.js","assets/thoughts-CI-egyt-.js","assets/thoughts-lw9uL1wa.css","assets/tidy-C9tpthlQ.js","assets/touchDiag-Dh7YOyE5.js","assets/ui-BSrP6NFD.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-C73OUwlj.js","assets/ui-CJ6oHRhU.js","assets/ui-DArfzbvx.js","assets/ui-DG2T5vbM.js","assets/ui-DJWoty2M.js","assets/ui-DPoGHZXa.js","assets/ui-DdzN6a0b.js","assets/view-C5c_xCp7.css","assets/view-vhG3kpLJ.js","assets/wardrobe-CPTPxVga.js","assets/winterCollection-1hnvGuyh.js","assets/winterCollection-8GnUHnfq.css","assets/wires-cuBaTob4.js","assets/world-beauty-1P1kLzSd.css","index.html","manifest.webmanifest","splash.js"];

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
