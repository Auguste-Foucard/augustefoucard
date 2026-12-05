/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mxailsd9-86edd5b';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-SyVHE_4a.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-CUSkZfg7.js","assets/ambient-Umi9Hzbe.js","assets/app-C6hazTFl.js","assets/arrangeCare-CbpMK_g-.js","assets/art-BQCuAp59.js","assets/art-DM_wUWp-.js","assets/art-DrnopWCl.js","assets/beautyStudio-DqnR-coo.js","assets/board-D5jZnDmM.js","assets/board-XtzwRxRo.css","assets/bouquet-B8WM0ciT.js","assets/braceletReveal-nnjXt3pK.js","assets/career-BCkH7Q1U.js","assets/career-BKIGeyBP.css","assets/careerGame-BDKll3iz.js","assets/casino-CHVg9da_.js","assets/castle-BlTfT8Jj.css","assets/castle-mlG06FLk.js","assets/cat-DaPNr-Ui.css","assets/cat-RpGpDVIW.js","assets/cat-t6TC0POG.js","assets/chocolate-Cw0beCrB.js","assets/chocolate-DgH_O_w5.js","assets/chocolateBox-lsAYOQg1.js","assets/chocolaterie-CuqfjcNM.css","assets/chocolaterie-_HgAs8F9.js","assets/cinemaQuiz-vUm6yGFw.js","assets/common-J8Zd4cAL.js","assets/creativeUi-Cb05B_QM.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-cD_j1tU2.js","assets/decor-BuigVV4h.js","assets/decorTable-B6RVrTpE.js","assets/demo-BvJ-gkWH.js","assets/dressVerdict-CXS0ZDiL.js","assets/dressing-CxHcXKPR.js","assets/dressing-Dnfxry9S.css","assets/family-BeoZRqVf.js","assets/family-gy-OT53v.css","assets/familyPick-Bsh4L5nU.js","assets/fans-8afm5QuP.js","assets/fans-BXo_QXE3.css","assets/fashionThemes-B8uSxdlx.js","assets/finale-BijRs-mV.js","assets/fireworksPhoto-BqmwJ3Ld.js","assets/frame-lEAVoKBU.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-DZKAGfhF.js","assets/gallery-Cgw7pRjq.js","assets/garden-B6IAqbaN.js","assets/garden-BM108FpF.js","assets/garden-Bv1tsXbQ.js","assets/garden-DP15rVNS.js","assets/garden-DazHrlMv.css","assets/garden-dbarw94a.js","assets/giftArt-CDap1-2P.js","assets/guessMenu-drbZ6h6d.js","assets/harness-gaJuTmMw.js","assets/host-DGOBeMrT.js","assets/hub-DGz6_iA1.js","assets/hub-DlYdDyqK.css","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-BPNlFdBr.css","assets/index-BT_xLbDT.js","assets/index-BWPhphq2.js","assets/index-BZJBXaAs.js","assets/index-BdgJP8M4.js","assets/index-BmjDKGaU.js","assets/index-DD64lD98.css","assets/index-DIQurZ-i.js","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-Wt7oj9nx.css","assets/index-WzDYrtn5.js","assets/kiki/bs-hero-crayon.webp","assets/kiki/bs-hero-cuir.webp","assets/kiki/bs-hero-ecossaise.webp","assets/kiki/bs-hero-jean-clair.webp","assets/kiki/bs-hero-jean.webp","assets/kiki/bs-hero-plissee-bordeaux.webp","assets/kiki/bs-hero-plissee-creme.webp","assets/kiki/bt-hero-bordeaux.webp","assets/kiki/bt-hero-creme.webp","assets/kiki/bt-hero-fourre.webp","assets/kiki/bt-hero-marron.webp","assets/kiki/bt-hero-noir.webp","assets/kiki/bust-auguste-pull.webp","assets/kiki/bust-auguste.webp","assets/kiki/bx-hero-brides.webp","assets/kiki/bx-hero-jupe.webp","assets/kiki/bx-hero-pointe.webp","assets/kiki/char-auguste-pull.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-pullbordeaux.webp","assets/kiki/char-hero-pullcreme.webp","assets/kiki/char-hero-pullgris.webp","assets/kiki/char-hero-pulllavande.webp","assets/kiki/char-hero-pullmarine.webp","assets/kiki/char-hero-pullnoel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/hd-hero-beret.webp","assets/kiki/hd-hero-beretnoir.webp","assets/kiki/hd-hero-bonnet.webp","assets/kiki/hd-hero-cacheoreilles.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/hx-hero-sanstiare.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-doudoune.webp","assets/kiki/jk-hero-fourrure.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-manteau-beige.webp","assets/kiki/jk-hero-manteau-bordeaux.webp","assets/kiki/jk-hero-manteau-creme.webp","assets/kiki/jk-hero-manteau-givre.webp","assets/kiki/jk-hero-manteau-gris.webp","assets/kiki/jk-hero-manteau-noir.webp","assets/kiki/jk-hero-manteau-royal.webp","assets/kiki/jk-hero-manteau-vert.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/jk-hero-perfecto.webp","assets/kiki/jk-hero-shearling.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/lg-hero-bordeaux.webp","assets/kiki/lg-hero-chair.webp","assets/kiki/lg-hero-creme.webp","assets/kiki/lg-hero-gris.webp","assets/kiki/lg-hero-noir.webp","assets/kiki/lg-hero-plumetis.webp","assets/kiki/lg-hero-voile.webp","assets/kiki/lgs-hero-bordeaux.webp","assets/kiki/lgs-hero-chair.webp","assets/kiki/lgs-hero-creme.webp","assets/kiki/lgs-hero-gris.webp","assets/kiki/lgs-hero-noir.webp","assets/kiki/lgs-hero-plumetis.webp","assets/kiki/lgs-hero-voile.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/nk-hero-bordeaux.webp","assets/kiki/nk-hero-creme.webp","assets/kiki/nk-hero-lavande.webp","assets/kiki/sh-hero-bottines-camel.webp","assets/kiki/sh-hero-bottines-noires.webp","assets/kiki/sh-hero-bride-dores.webp","assets/kiki/sh-hero-bride-noirs.webp","assets/kiki/sh-hero-escarpins-noirs.webp","assets/kiki/sh-hero-escarpins-nude.webp","assets/kiki/sh-hero-escarpins-paillettes.webp","assets/kiki/sh-hero-escarpins-poudre.webp","assets/kiki/sh-hero-escarpins-rouges.webp","assets/kiki/sh-hero-escarpins-velours.webp","assets/kiki/sh-hero-sandales-argent.webp","assets/kiki/sh-hero-sandales-dorees.webp","assets/kiki/sh-hero-sandales-nude.webp","assets/kiki/sh-hero-sandales-rouges.webp","assets/kiki/splash-portrait.webp","assets/kiki/sx-hero-brides.webp","assets/kit-CnvVpmO-.js","assets/kit-DOzxEsJ8.css","assets/memoryChallenge-C1KL-in6.js","assets/memoryView-DO_mKPcx.js","assets/menuPick-CCRbpxeA.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-BI6D2Cpv.js","assets/order-CkdC0nsC.js","assets/phaser-0YPJO2g1.js","assets/phone-CefNKXTw.js","assets/photoBooth-CUB-mAD8.js","assets/photoShoot-DNnL60GG.js","assets/plumbing-CbuH-JXj.js","assets/push-DWUvk5xi.js","assets/render-D0fruEiR.js","assets/render-DNqcN8Js.js","assets/reveal-BcXwE9PM.js","assets/rhythmDance-BvCxW2wU.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-D3ooGl9N.js","assets/scene-NbsSIz0P.js","assets/scenes-DcU5njZ4.js","assets/session-CXr9Ci4K.js","assets/shopChest-DXTFp1ZJ.js","assets/shopTry-Dy87Ebpx.js","assets/spaRelax-CTyil5vS.js","assets/state-Bn0p-iXo.js","assets/store-CMYbZCDC.js","assets/store-CeXeb4SD.js","assets/styles-DDT62FZD.js","assets/thoughts-CBWLLStN.js","assets/thoughts-lw9uL1wa.css","assets/tidy-DHi2OojR.js","assets/touchDiag-BuCi4Zuo.js","assets/ui-5lbJgqHn.js","assets/ui-ALPPhKyB.js","assets/ui-BRzoPGXD.js","assets/ui-BeM45ifK.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-CS3bkS3U.js","assets/ui-DHlcCfYv.js","assets/ui-Dy6iBFpK.js","assets/ui-Pytom_jJ.js","assets/view-C5c_xCp7.css","assets/view-SHAsLSfV.js","assets/wardrobe-BtXvdCve.js","assets/winterCollection-8GnUHnfq.css","assets/winterCollection-DdXnwkMm.js","assets/wires-DKq0eP4j.js","assets/world-beauty-1P1kLzSd.css","index.html","manifest.webmanifest","splash.js"];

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
