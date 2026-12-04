/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx926aml-85635fd';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-Ck5dCmgt.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-BG4-0jmG.js","assets/ambient-ta2Qrkx3.js","assets/app-DBqPzHsT.js","assets/arrangeCare-wnibSX5g.js","assets/art-ARAcVeTc.js","assets/art-BliGvxq6.js","assets/art-Cx_QHbPc.js","assets/augusteOutfitSheet-62F79cnD.js","assets/beautyStudio-Cvo1ZkYl.js","assets/board-XtzwRxRo.css","assets/board-x-fV8Hqn.js","assets/bouquet-C7Yp4041.js","assets/braceletReveal-CxsWNwW1.js","assets/career-BKIGeyBP.css","assets/career-iwz5PUrI.js","assets/careerGame-O_-z26nm.js","assets/casino-Bv51zK-a.js","assets/castle-BlTfT8Jj.css","assets/castle-D9E6aZg3.js","assets/cat-BTqgQZOT.js","assets/cat-CK0Cdv0Z.js","assets/cat-DaPNr-Ui.css","assets/chocolate-Baqi_P5R.js","assets/chocolate-Cq7Iy6A6.js","assets/chocolateBox-D7T5wXep.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-njRjhXnO.js","assets/cinemaQuiz-DS7Amwg7.js","assets/common-zdkKdPwg.js","assets/creativeUi-BaYT8pSG.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-rL38q3Gc.js","assets/decor-Bk8lF8ez.js","assets/decorTable-DyggcdSx.js","assets/demo-DVXSHSbX.js","assets/dressVerdict-DmCIfdhF.js","assets/dressing-B2UhXf-L.css","assets/dressing-D9LABaeI.js","assets/family-CqTjM_Ab.js","assets/family-gy-OT53v.css","assets/familyPick-M_eeKVke.js","assets/fans-BXo_QXE3.css","assets/fans-CIMO8z4d.js","assets/fashionThemes-r2LOLlUC.js","assets/finale-3Xuc1A-R.js","assets/fireworksPhoto-DvdQuZYX.js","assets/frame-BUffUXFH.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-CFnTJshi.js","assets/gallery-Dj-tLy_j.js","assets/garden-BKg7NW7k.js","assets/garden-D83D746C.js","assets/garden-DKHegvsU.js","assets/garden-DazHrlMv.css","assets/garden-QHeVehId.js","assets/garden-qvTqCl-e.js","assets/giftArt-DAUzWtYH.js","assets/guessMenu-CJ9Y1l1x.js","assets/harness-6MhUduU-.js","assets/host-AQFUrM-i.js","assets/hub-BVElGECt.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-4WIKacSl.js","assets/index-B20Vb_4Y.css","assets/index-BOTcP4Z7.js","assets/index-BPNlFdBr.css","assets/index-Ca1aHJEU.js","assets/index-CmSyJ89b.js","assets/index-CpOe3zBm.css","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-s8WsnXYn.js","assets/index-v-gNCRz2.js","assets/index-y94My4Bc.js","assets/kiki/bt-hero-bordeaux.webp","assets/kiki/bt-hero-creme.webp","assets/kiki/bt-hero-fourre.webp","assets/kiki/bt-hero-marron.webp","assets/kiki/bt-hero-noir.webp","assets/kiki/bust-auguste-veste.webp","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste-veste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-pullbordeaux.webp","assets/kiki/char-hero-pullcreme.webp","assets/kiki/char-hero-pullgris.webp","assets/kiki/char-hero-pulllavande.webp","assets/kiki/char-hero-pullmarine.webp","assets/kiki/char-hero-pullnoel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/hd-hero-beret.webp","assets/kiki/hd-hero-beretnoir.webp","assets/kiki/hd-hero-bonnet.webp","assets/kiki/hd-hero-cacheoreilles.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-doudoune.webp","assets/kiki/jk-hero-fourrure.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-manteau-beige.webp","assets/kiki/jk-hero-manteau-bordeaux.webp","assets/kiki/jk-hero-manteau-creme.webp","assets/kiki/jk-hero-manteau-givre.webp","assets/kiki/jk-hero-manteau-gris.webp","assets/kiki/jk-hero-manteau-noir.webp","assets/kiki/jk-hero-manteau-royal.webp","assets/kiki/jk-hero-manteau-vert.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/jk-hero-perfecto.webp","assets/kiki/jk-hero-shearling.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/nk-hero-bordeaux.webp","assets/kiki/nk-hero-creme.webp","assets/kiki/nk-hero-lavande.webp","assets/kiki/splash-portrait.webp","assets/kit-C8GUwsd1.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-tLR0ZkZN.js","assets/memoryView-BnXo5Fw0.js","assets/menuPick-Bt06dHcv.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-2CBJ31U0.js","assets/order-CF1lUuLW.js","assets/phaser-0YPJO2g1.js","assets/phone-BqbvqgHu.js","assets/photoBooth-CrVsgxkz.js","assets/photoShoot-C6f0uofv.js","assets/plumbing-xQu35Sq2.js","assets/push-Dkiw24Oy.js","assets/render-DBAunOGU.js","assets/render-kByTHaC3.js","assets/reveal-CQU-qNIk.js","assets/rhythmDance-B4uuHPYX.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-CLu-vptZ.js","assets/scene-DTcX1tX2.js","assets/scenes-XEtfWgim.js","assets/session-CLktALyQ.js","assets/shopChest-F-rbrjuv.js","assets/shopTry-1vNaYQLV.js","assets/spaRelax-CrAWTLBW.js","assets/state-DIK8s0Dn.js","assets/store-GTLGMVxv.js","assets/store-tDbQxf_X.js","assets/styles-DDT62FZD.js","assets/thoughts-D5f6er0N.js","assets/thoughts-lw9uL1wa.css","assets/tidy-CC3fi7Ga.js","assets/touchDiag-UrUhs9Kk.js","assets/ui-B4dclI1W.js","assets/ui-BIGA58eG.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-CV5LC73Y.js","assets/ui-CqGHycD6.js","assets/ui-Cv0O3bTz.js","assets/ui-DY4tWPYe.js","assets/ui-oCCAeMM_.js","assets/ui-tEcpv3II.js","assets/view-C5c_xCp7.css","assets/view-ENfubpIP.js","assets/wardrobe-B4r1V3zD.js","assets/winterCollection-8GnUHnfq.css","assets/winterCollection-DYEwr9XY.js","assets/wires-D1q1mGbt.js","assets/world-beauty-1P1kLzSd.css","index.html","manifest.webmanifest","splash.js"];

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
