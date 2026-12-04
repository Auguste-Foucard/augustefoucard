/* Service worker de KIKI — généré à la build (voir vite.config.ts). */
const VERSION = 'mx8qspey-dcde4a5';
const CACHE = 'kiki-' + VERSION;
const PRECACHE = ["assets/aboutQuiz-CYGRjD11.css","assets/aboutQuiz-zAZxnyPT.js","assets/adapters-Bhvl9Tsy.js","assets/adventView-CICgzTBU.js","assets/ambient-DDTeB3M-.js","assets/app-FkZYSy8f.js","assets/arrangeCare-DBlt-Jyy.js","assets/art-A9lO7t_B.js","assets/art-B6u4pOlx.js","assets/art-DV9KjbYL.js","assets/augusteOutfitSheet-BjHCtd8p.js","assets/beautyStudio-C7Df37uH.js","assets/board-DH5S5zH4.js","assets/board-XtzwRxRo.css","assets/bouquet-BaP1GVBk.js","assets/braceletReveal-CJuigdYa.js","assets/career-BKIGeyBP.css","assets/career-BvtLs6Ue.js","assets/careerGame-B4aEMrC8.js","assets/casino-CAmJlI0R.js","assets/castle-BMvovhX-.css","assets/castle-CicsZHP4.js","assets/cat-BGfKA4hC.js","assets/cat-DaPNr-Ui.css","assets/cat-h_PZbIJ2.js","assets/chocolate-Ci3avdHz.js","assets/chocolateBox-B3YvWsyO.js","assets/chocolaterie-BUNWPIvq.js","assets/chocolaterie-CuqfjcNM.css","assets/cinemaQuiz-CcYT1Vzl.js","assets/common-DvaHy27M.js","assets/creativeUi-C5LvNFI1.js","assets/dancing-script-latin-700-normal-CX8AaSVl.woff2","assets/data-CXIOVygU.js","assets/decor-BnTSrUsn.js","assets/decorTable-C7bx_6ed.js","assets/demo-BG96iYit.js","assets/dressVerdict-CTYueEyg.js","assets/dressing-B2UhXf-L.css","assets/dressing-DljNf8Zg.js","assets/family-Bssi4PUa.js","assets/family-gy-OT53v.css","assets/familyPick-D9F2ZReA.js","assets/fans-B5zgMiun.js","assets/fans-BXo_QXE3.css","assets/fashionThemes-DgjjczTa.js","assets/finale-B0RfabBZ.js","assets/fireworksPhoto-K5yWh36j.js","assets/frame-D1N84nmV.js","assets/fredoka-latin-400-normal-Bxuk_fn1.woff2","assets/fredoka-latin-500-normal-DjswcPAG.woff2","assets/fredoka-latin-600-normal-5ja5qWal.woff2","assets/fredoka-latin-700-normal-C3QZl44p.woff2","assets/fx-uVMgrDxj.js","assets/gallery-B3Da1u3_.js","assets/garden-Bn4_Euw6.js","assets/garden-D16j-X6n.js","assets/garden-DazHrlMv.css","assets/garden-DvND-dqH.js","assets/garden-hJnPwGt-.js","assets/giftArt-DkoyQUPv.js","assets/guessMenu-Eef02lle.js","assets/harness-DknZ_4FN.js","assets/host-DSNQzS4J.js","assets/hub-DlYdDyqK.css","assets/hub-pBtn3BfA.js","assets/icon-06WJK2X5.css","assets/icon-C_gFcWPp.js","assets/icons/apple-touch-icon.png","assets/icons/favicon-64.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","assets/incidents-J7BMtWdS.css","assets/index-B20Vb_4Y.css","assets/index-B5VXKsYK.js","assets/index-BMXbgufn.js","assets/index-BPNlFdBr.css","assets/index-CIj3de5_.js","assets/index-COo8Q5NS.js","assets/index-CdPuVAOv.js","assets/index-CpOe3zBm.css","assets/index-DD64lD98.css","assets/index-D_Bfde9M.css","assets/index-Dx6oM2EB.css","assets/index-Oeq-vP-Q.js","assets/index-rNSJV4I7.js","assets/kiki/bt-hero-bordeaux.webp","assets/kiki/bt-hero-creme.webp","assets/kiki/bt-hero-fourre.webp","assets/kiki/bt-hero-marron.webp","assets/kiki/bt-hero-noir.webp","assets/kiki/bust-auguste-veste.webp","assets/kiki/bust-auguste.webp","assets/kiki/char-auguste-veste.webp","assets/kiki/char-auguste.webp","assets/kiki/char-hero-argentee.webp","assets/kiki/char-hero-blanc.webp","assets/kiki/char-hero-bordeaux.webp","assets/kiki/char-hero-champagne.webp","assets/kiki/char-hero-ciel.webp","assets/kiki/char-hero-corail.webp","assets/kiki/char-hero-doree.webp","assets/kiki/char-hero-emeraude.webp","assets/kiki/char-hero-fleurie.webp","assets/kiki/char-hero-fuchsia.webp","assets/kiki/char-hero-lavande.webp","assets/kiki/char-hero-marine.webp","assets/kiki/char-hero-menthe.webp","assets/kiki/char-hero-minuit.webp","assets/kiki/char-hero-neige.webp","assets/kiki/char-hero-noel.webp","assets/kiki/char-hero-peche.webp","assets/kiki/char-hero-pois.webp","assets/kiki/char-hero-poudre.webp","assets/kiki/char-hero-pullbordeaux.webp","assets/kiki/char-hero-pullcreme.webp","assets/kiki/char-hero-pullgris.webp","assets/kiki/char-hero-pulllavande.webp","assets/kiki/char-hero-pullmarine.webp","assets/kiki/char-hero-pullnoel.webp","assets/kiki/char-hero-rose.webp","assets/kiki/char-hero-rouge.webp","assets/kiki/char-hero-sable.webp","assets/kiki/char-hero-sapin.webp","assets/kiki/char-hero-sauge.webp","assets/kiki/char-hero-soleil.webp","assets/kiki/char-hero-vichy.webp","assets/kiki/char-hero-violet.webp","assets/kiki/char-hero.webp","assets/kiki/facep-hero.webp","assets/kiki/hd-hero-beret.webp","assets/kiki/hd-hero-beretnoir.webp","assets/kiki/hd-hero-bonnet.webp","assets/kiki/hd-hero-cacheoreilles.webp","assets/kiki/head-auguste.webp","assets/kiki/headp-hero.webp","assets/kiki/jk-hero-bordeaux.webp","assets/kiki/jk-hero-camel.webp","assets/kiki/jk-hero-doudoune.webp","assets/kiki/jk-hero-fourrure.webp","assets/kiki/jk-hero-ivoire.webp","assets/kiki/jk-hero-manteau-beige.webp","assets/kiki/jk-hero-manteau-bordeaux.webp","assets/kiki/jk-hero-manteau-creme.webp","assets/kiki/jk-hero-manteau-givre.webp","assets/kiki/jk-hero-manteau-gris.webp","assets/kiki/jk-hero-manteau-noir.webp","assets/kiki/jk-hero-manteau-royal.webp","assets/kiki/jk-hero-manteau-vert.webp","assets/kiki/jk-hero-noir.webp","assets/kiki/jk-hero-perfecto.webp","assets/kiki/jk-hero-shearling.webp","assets/kiki/kiki-et-auguste.webp","assets/kiki/kiki-solo.webp","assets/kiki/mk/mask-lids.png","assets/kiki/mk/mask-skin.png","assets/kiki/nk-hero-bordeaux.webp","assets/kiki/nk-hero-creme.webp","assets/kiki/nk-hero-lavande.webp","assets/kiki/splash-portrait.webp","assets/kit-DOzxEsJ8.css","assets/kit-gQQZCkyC.js","assets/memoryChallenge-DRdioI5p.js","assets/memoryView-BcOQntSE.js","assets/menuPick-B0sgteGp.js","assets/music/claves-de-la-calma.mp3","assets/music/dulcine.mp3","assets/music/quiet-moment.mp3","assets/necklace-BgN1v2QW.css","assets/notice-DRcGuo33.js","assets/order-o4TrQCeo.js","assets/phaser-0YPJO2g1.js","assets/phone-DxsHCQ98.js","assets/photoBooth-C8elH6ou.js","assets/photoShoot-Zmjh0aSB.js","assets/plumbing-CvHh1b4a.js","assets/push-BzrVxvZe.js","assets/render-B9XtJWOA.js","assets/render-D2PrgR8f.js","assets/reveal-BibHkeJ1.js","assets/rhythmDance-Dbvgykn8.js","assets/rng-LLIeWRGS.js","assets/scene-C28U2wSL.css","assets/scene-D1MxvFWH.js","assets/scene-SibmHRW_.js","assets/scenes-BsI4TFtJ.js","assets/session-DcD0YRxh.js","assets/shopChest-C9584_yF.js","assets/shopTry-CAD_o8qy.js","assets/spaRelax-CMA53sYu.js","assets/store-CKkXJJyX.js","assets/store-K20BF6QN.js","assets/styles-DDT62FZD.js","assets/thoughts-Ck5rjyxU.js","assets/thoughts-lw9uL1wa.css","assets/tidy-zgSoeUZo.js","assets/touchDiag-DmwLUL9t.js","assets/ui--K-twBuB.js","assets/ui-BpwzILIA.css","assets/ui-BurU-WAR.css","assets/ui-Ca54YfDA.js","assets/ui-CmSi9gJP.js","assets/ui-CrE4Z_II.js","assets/ui-CvLgret2.js","assets/ui-DkrcI5Wx.js","assets/ui-aoaYyAKC.js","assets/ui-z4MpHelb.js","assets/view-BRvvX6Nm.js","assets/view-C5c_xCp7.css","assets/wardrobe-Bzx8i-FD.js","assets/winterCollection-8GnUHnfq.css","assets/winterCollection-CWUClTGG.js","assets/wires-eX4OFK5f.js","assets/world-beauty-1P1kLzSd.css","index.html","manifest.webmanifest","splash.js"];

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
