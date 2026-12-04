/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx8e3j4o-3e08111';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-C3tQSA5E.js","assets/aboutQuiz-CYGRjD11.css","assets/adapters-Bhvl9Tsy.js","assets/adventView-D0jMSB2G.js","assets/ambient-Diz3dI5Z.js","assets/app-g9q3sqOa.js","assets/arrangeCare-DhAYORPs.js","assets/art-BHd3Vxt0.js","assets/art-BXbr17UL.js","assets/art-q80vYfYj.js","assets/augusteOutfitSheet-CM-9Q8Zb.js","assets/beautyStudio-XSOX9_R3.js","assets/board-XtzwRxRo.css","assets/board-ZVy_ph1e.js","assets/bouquet-COiUNUtK.js","assets/braceletReveal-BE0oyXAq.js","assets/career-BKIGeyBP.css","assets/career-CI7fWcDE.js","assets/careerGame-D0JEPAYw.js","assets/casino-CV8-kx-4.js","assets/castle-BMvovhX-.css","assets/castle-BV94MXcs.js","assets/cat-BbGCxGcL.js","assets/cat-DaPNr-Ui.css","assets/cat-OLRdadd7.js","assets/chocolate-BPJG_B5Q.js","assets/chocolateBox-CvQt0TPP.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-CwysV8Fr.js","assets/cinemaQuiz-BuNfH2fA.js","assets/common-BJfFMy0K.js","assets/creativeUi-rE5GetZE.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-CE-m0vdY.js","assets/decor-BoV9q_xV.js","assets/decorTable-BvZ-_FRr.js","assets/demo-D_rvYQh6.js","assets/dressVerdict-BcQwxZza.js","assets/dressing-B2UhXf-L.css","assets/dressing-P4hxzAaa.js","assets/family-DJaRs5KS.js","assets/family-gy-OT53v.css","assets/familyPick-Bivaapt4.js","assets/fans-23eDABhI.js","assets/fans-BXo_QXE3.css","assets/fashionThemes-M-ovy8Eg.js","assets/finale-BebkUmEi.js","assets/fireworksPhoto-DsIRpVhS.js","assets/frame-BMDp8qxr.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-c3XyFeKZ.js","assets/gallery-BA3erX8k.js","assets/garden-DF3nWpoh.js","assets/garden-DazHrlMv.css","assets/garden-DjwxK1uY.js","assets/garden-NKMCNW_c.js","assets/garden-nq9WhonE.js","assets/giftArt-CUyOE-DN.js","assets/guessMenu-D3kjnaZT.js","assets/harness-C5fXdi4A.js","assets/host-DGwqS1qM.js","assets/hub-DSz9l_Aw.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BPNlFdBr.css","assets/index-CXilDrMI.js","assets/index-CpOe3zBm.css","assets/index-DD64lD98.css","assets/index-DGGwta-1.js","assets/index-D_Bfde9M.css","assets/index-DoewdHRy.js","assets/index-Dx6oM2EB.css","assets/index-MzXOhLJZ.js","assets/index-cYOmOhf8.js","assets/index-lbLjLd7v.js","assets/index-vRJulXTp.js","assets/kiki/bt-hero-bordeaux.webp","assets/kiki/bt-hero-creme.webp","assets/kiki/bt-hero-fourre.webp","assets/kiki/bt-hero-marron.webp","assets/kiki/bt-hero-noir.webp","assets/kiki/bust-auguste-veste.webp","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste-veste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-pullbordeaux.webp","assets/kiki/char-hero-pullcreme.webp","assets/kiki/char-hero-pullgris.webp","assets/kiki/char-hero-pulllavande.webp","assets/kiki/char-hero-pullmarine.webp","assets/kiki/char-hero-pullnoel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/hd-hero-beret.webp","assets/kiki/hd-hero-beretnoir.webp","assets/kiki/hd-hero-bonnet.webp","assets/kiki/hd-hero-cacheoreilles.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-doudoune.webp","assets/kiki/jk-hero-fourrure.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-manteau-beige.webp","assets/kiki/jk-hero-manteau-bordeaux.webp","assets/kiki/jk-hero-manteau-creme.webp","assets/kiki/jk-hero-manteau-gris.webp","assets/kiki/jk-hero-manteau-noir.webp","assets/kiki/jk-hero-manteau-vert.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/jk-hero-perfecto.webp","assets/kiki/jk-hero-shearling.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/nk-hero-bordeaux.webp","assets/kiki/nk-hero-creme.webp","assets/kiki/nk-hero-lavande.webp","assets/kiki/splash-portrait.webp","assets/kit-DKsOqLmh.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-CdPf3a2a.js","assets/memoryView-BkxwFBeh.js","assets/menuPick-WSenyqN0.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-BbcdWKwQ.js","assets/order-B7Co75x0.js","assets/phaser-0YPJO2g1.js","assets/phone-DZ8wLsA8.js","assets/photoBooth-LLlKHhrJ.js","assets/photoShoot-Bl9n0djL.js","assets/plumbing-Db9B9_Xa.js","assets/push-D5E_y0aL.js","assets/render-B6lg6yTf.js","assets/render-DChU4tw3.js","assets/reveal-CLMNsRYv.js","assets/rhythmDance-B6TDlqcm.js","assets/rng-LLIeWRGS.js","assets/scene-BuXI89Lb.js","assets/scene-C28U2wSL.css","assets/scene-C34SKYBI.js","assets/scenes-DjnwQneG.js","assets/session-BYLPEdh-.js","assets/shopChest-Cz78USYM.js","assets/shopTry-BGMBAi0y.js","assets/spaRelax-CLT9fk9-.js","assets/store-DzpNaeV0.js","assets/store-P8sx_Hbu.js","assets/styles-DDT62FZD.js","assets/thoughts-BdEiGq4F.js","assets/thoughts-lw9uL1wa.css","assets/tidy-Fme6MsYu.js","assets/touchDiag-9rlTOZjZ.js","assets/ui-00_y4esV.js","assets/ui-B1DiHCaT.js","assets/ui-BDCv_a0W.js","assets/ui-BEfTwPDI.js","assets/ui-BLJx649r.js","assets/ui-BgB_OFaZ.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-Cg_1_z2U.js","assets/ui-DvO0BiMw.js","assets/view-C5c_xCp7.css","assets/view-DFHej2N0.js","assets/wardrobe-7Pe3uBn3.js","assets/winterCollection-8GnUHnfq.css","assets/winterCollection-KHRfZ4Tc.js","assets/wires-BswJSAy5.js","assets/world-beauty-1P1kLzSd.css","index.html","manifest.webmanifest","splash.js"];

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
