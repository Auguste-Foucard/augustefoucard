/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mxagbelg-da379d6';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-OuZOohzZ.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-DJshM9vm.js","assets/ambient-Ckqkp2Z6.js","assets/app-CwUjYIVb.js","assets/arrangeCare-CwUzomHC.js","assets/art-B8OVSoQt.js","assets/art-DRDs6yBQ.js","assets/art-Dd4rGSFk.js","assets/beautyStudio-DFasBK_5.js","assets/board-Dv76S59v.js","assets/board-XtzwRxRo.css","assets/bouquet-Wxxspr3L.js","assets/braceletReveal-DBGAGsEi.js","assets/career-BKIGeyBP.css","assets/career-DRkGnfL1.js","assets/careerGame-DhC9RPpV.js","assets/casino-AZNiPvhP.js","assets/castle-BlTfT8Jj.css","assets/castle-DCF-3UUx.js","assets/cat-CY7VEb9l.js","assets/cat-DV7DfF9I.js","assets/cat-DaPNr-Ui.css","assets/chocolate-BKRLz045.js","assets/chocolate-efjFL_qo.js","assets/chocolateBox-BuSUXw00.js","assets/chocolaterie-B31bDe3q.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-o3nFX5mI.js","assets/common-CvTo69SV.js","assets/creativeUi-BIt7lMLN.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-A3k30WFD.js","assets/decor-D3Ke_GX8.js","assets/decorTable-DugdnIkw.js","assets/demo-DrmVkj5d.js","assets/dressVerdict-Cp1JK_NY.js","assets/dressing-BUGOf_dd.js","assets/dressing-Dnfxry9S.css","assets/family-CdfVzwEB.js","assets/family-gy-OT53v.css","assets/familyPick-6kf66lz-.js","assets/fans-BDQhu0M-.js","assets/fans-BXo_QXE3.css","assets/fashionThemes-DeRcxjE0.js","assets/finale-BQAMwhgB.js","assets/fireworksPhoto-BIVJg4cU.js","assets/frame-GEUevKpp.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-5yI4z8Pt.js","assets/gallery-DR5HzMsc.js","assets/garden-CAU8SyBR.js","assets/garden-DTk18OBd.js","assets/garden-DazHrlMv.css","assets/garden-DgjR0gSN.js","assets/garden-IYeTGH9-.js","assets/garden-k8x51PAP.js","assets/giftArt-BQSleVyd.js","assets/guessMenu-BhM85L0A.js","assets/harness-BOJWh16t.js","assets/host-CcCA4cL0.js","assets/hub-DlYdDyqK.css","assets/hub-X8oR23Z7.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BPNlFdBr.css","assets/index-BVK5JBOZ.js","assets/index-BkQuV0em.js","assets/index-CtPLpK8s.js","assets/index-DD64lD98.css","assets/index-DO3EhxCW.js","assets/index-D_Bfde9M.css","assets/index-DrItSmyw.js","assets/index-Dx6oM2EB.css","assets/index-Wt7oj9nx.css","assets/index-jtxM8Kx6.js","assets/index-x9xsVJgz.js","assets/kiki/bs-hero-crayon.webp","assets/kiki/bs-hero-cuir.webp","assets/kiki/bs-hero-ecossaise.webp","assets/kiki/bs-hero-jean-clair.webp","assets/kiki/bs-hero-jean.webp","assets/kiki/bs-hero-plissee-bordeaux.webp","assets/kiki/bs-hero-plissee-creme.webp","assets/kiki/bt-hero-bordeaux.webp","assets/kiki/bt-hero-creme.webp","assets/kiki/bt-hero-fourre.webp","assets/kiki/bt-hero-marron.webp","assets/kiki/bt-hero-noir.webp","assets/kiki/bust-auguste-pull.webp","assets/kiki/bust-auguste.webp","assets/kiki/bx-hero-brides.webp","assets/kiki/bx-hero-jupe.webp","assets/kiki/bx-hero-pointe.webp","assets/kiki/char-auguste-pull.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-pullbordeaux.webp","assets/kiki/char-hero-pullcreme.webp","assets/kiki/char-hero-pullgris.webp","assets/kiki/char-hero-pulllavande.webp","assets/kiki/char-hero-pullmarine.webp","assets/kiki/char-hero-pullnoel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/hd-hero-beret.webp","assets/kiki/hd-hero-beretnoir.webp","assets/kiki/hd-hero-bonnet.webp","assets/kiki/hd-hero-cacheoreilles.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/hx-hero-sanstiare.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-doudoune.webp","assets/kiki/jk-hero-fourrure.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-manteau-beige.webp","assets/kiki/jk-hero-manteau-bordeaux.webp","assets/kiki/jk-hero-manteau-creme.webp","assets/kiki/jk-hero-manteau-givre.webp","assets/kiki/jk-hero-manteau-gris.webp","assets/kiki/jk-hero-manteau-noir.webp","assets/kiki/jk-hero-manteau-royal.webp","assets/kiki/jk-hero-manteau-vert.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/jk-hero-perfecto.webp","assets/kiki/jk-hero-shearling.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/lg-hero-bordeaux.webp","assets/kiki/lg-hero-chair.webp","assets/kiki/lg-hero-creme.webp","assets/kiki/lg-hero-gris.webp","assets/kiki/lg-hero-noir.webp","assets/kiki/lg-hero-plumetis.webp","assets/kiki/lg-hero-voile.webp","assets/kiki/lgs-hero-bordeaux.webp","assets/kiki/lgs-hero-chair.webp","assets/kiki/lgs-hero-creme.webp","assets/kiki/lgs-hero-gris.webp","assets/kiki/lgs-hero-noir.webp","assets/kiki/lgs-hero-plumetis.webp","assets/kiki/lgs-hero-voile.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/nk-hero-bordeaux.webp","assets/kiki/nk-hero-creme.webp","assets/kiki/nk-hero-lavande.webp","assets/kiki/sh-hero-bottines-camel.webp","assets/kiki/sh-hero-bottines-noires.webp","assets/kiki/sh-hero-bride-dores.webp","assets/kiki/sh-hero-bride-noirs.webp","assets/kiki/sh-hero-escarpins-noirs.webp","assets/kiki/sh-hero-escarpins-nude.webp","assets/kiki/sh-hero-escarpins-paillettes.webp","assets/kiki/sh-hero-escarpins-poudre.webp","assets/kiki/sh-hero-escarpins-rouges.webp","assets/kiki/sh-hero-escarpins-velours.webp","assets/kiki/sh-hero-sandales-argent.webp","assets/kiki/sh-hero-sandales-dorees.webp","assets/kiki/sh-hero-sandales-nude.webp","assets/kiki/sh-hero-sandales-rouges.webp","assets/kiki/splash-portrait.webp","assets/kiki/sx-hero-brides.webp","assets/kit-D47cFf8q.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-CePmGcc_.js","assets/memoryView-xfPvoTE1.js","assets/menuPick-C5UwN8yz.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-zPeAsvvH.js","assets/order-DKMkmBnL.js","assets/phaser-0YPJO2g1.js","assets/phone-BdQTSdyi.js","assets/photoBooth-eu7wDjze.js","assets/photoShoot-DRvd0ACe.js","assets/plumbing-CIQkFSc2.js","assets/push-Cew71BEg.js","assets/render-BrHGG23M.js","assets/render-Ca8QRiNw.js","assets/reveal-djalPhVH.js","assets/rhythmDance-CiFv9Yu3.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-DELiqb77.js","assets/scene-PYatWZAw.js","assets/scenes-DKzcZBw6.js","assets/session-DS-0XXl3.js","assets/shopChest-BULRGouo.js","assets/shopTry-DXFEa_TU.js","assets/spaRelax-CCEo1jSl.js","assets/state-D4QxuhQm.js","assets/store-D7JblrgR.js","assets/store-uPgQNPQW.js","assets/styles-DDT62FZD.js","assets/thoughts-DIkubxfU.js","assets/thoughts-lw9uL1wa.css","assets/tidy-oTyeBbYb.js","assets/touchDiag-S_PxZUIc.js","assets/ui-3u2UIIGG.js","assets/ui-BO76OtAW.js","assets/ui-BgFvSQW3.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-C1_HesPa.js","assets/ui-CBqm7k4Y.js","assets/ui-ComJUB0o.js","assets/ui-D3hyZXYQ.js","assets/ui-DnzJbFRb.js","assets/view-C5c_xCp7.css","assets/view-YFVlHtlm.js","assets/wardrobe-BV4_yjoW.js","assets/winterCollection-8GnUHnfq.css","assets/winterCollection-B7ye_zMC.js","assets/wires-BYUYlhx0.js","assets/world-beauty-1P1kLzSd.css","index.html","manifest.webmanifest","splash.js"];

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
