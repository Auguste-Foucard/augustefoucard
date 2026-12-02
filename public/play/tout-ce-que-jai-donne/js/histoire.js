// TOUT CE QUE J’AI DONNÉ — l'histoire, chapitre par chapitre.
// Chaque chapitre a un « décor » (qui reconstruit le monde à l'identique, pour pouvoir reprendre)
// et un « jeu » (la mise en scène et les gestes). Très peu de mots : tout passe par la lumière.
import { clamp, lerp, ease, easeOut, hex, mixc, TAU, dist, pick } from './util.js';
import { Objet, groundY, FLEURS } from './monde.js';
import { glowOval } from './glow.js';
import { Creature } from './creature.js';
import { Donner, Approcher, Accorder, Relier, Rassembler, Nouer, Voyager, Cadrer, Lumieres, Lacher, Attendre, Souvenirs, Avancer, OR, CREME, ROSE, ARDOISE } from './scene.js';

const SAUGE = hex('#A8C79A'), PECHE = hex('#F2B49A');

// ---------------------------------------------------------------- son monde à lui
function foyer(S, etat = 'vivant') {
  const W = S.W, L = etat === 'vivant' ? 1 : etat === 'eteint' ? 0.22 : 0;
  const blobs = Array.from({ length: 9 }, (_, i) => ({ x: -26 + (i % 3) * 26 + (Math.random() - 0.5) * 8, y: -14 + Math.floor(i / 3) * 14, r: 9 + Math.random() * 7, c: pick([hex('#A0AEC4'), hex('#F3C078'), hex('#8F86AA'), hex('#7fb3a8')]), rot: Math.random() }));
  const o = {
    arbre: W.add(new Objet('arbre', -1000, { life: L })),
    maison: W.add(new Objet('maison', -790, { life: L })),
    horloge: W.add(new Objet('horloge', -640, { life: L, d: { spin: 0.08 } })),
    amis: W.add(new Objet('amis', -500, { life: L, d: { leave: etat === 'vide' ? 1 : 0, leaveT: etat === 'vide' ? 1 : 0 } })),
    plante: W.add(new Objet('plante', -340, { life: etat === 'vide' ? 0 : L })),
    tirelire: W.add(new Objet('tirelire', -235, { d: { coins: etat === 'vide' ? 0 : 1, coinsT: etat === 'vide' ? 0 : 1 } })),
    chevalet: W.add(new Objet('chevalet', -120, { life: L, d: { blobs } })),
  };
  if (etat === 'vide') { for (const k in o) { o[k].grey = o[k].greyT = 0.6; } o.amis.here = o.amis.hereT = 0; }
  S.memo.foyer = o;
  return o;
}
const lieu = (o) => o.center();

function persos(S, { lui = 0, elle = null } = {}) {
  S.lui = S.ajoute(new Creature('lui', lui));
  if (elle != null) S.elle = S.ajoute(new Creature('elle', elle));
  S.lui.gaze = S.elle || null;
  if (S.elle) S.elle.gaze = S.lui;
  return [S.lui, S.elle];
}
function sync(S) { S.lui.heart.period = S.elle.heart.period; S.lui.heart.locked = () => S.elle.heart.ph; }
function desync(S) { S.lui.heart.locked = null; }
const suivre = (S, marge = 260, o = {}) => () => { const xs = S.persos.filter((c) => c.alpha > 0.1).map((c) => c.x); S.core.frame(Math.min(...xs) - marge, Math.max(...xs) + marge, o); };

// ======================================================================== PROLOGUE — Avant toi
const prologue = {
  id: 'prologue', num: 'Prologue', titre: 'Avant toi', humeur: 'nuit',
  decor(S) {
    const W = S.W; W.pal.to('nuit', 0.01); W.moon.show = W.moon.showT = 1; W.greyT = W.grey = 0;
    foyer(S, 'eteint');
    persos(S, { lui: -20 });
    S.lui.set({ smile: 0.2 }); S.lui.coeur({ size: 0.85, bright: 0.85 });
    S.core.frame(-1060, 120, { now: true });
    S.feelT = S.feel = 1;
  },
  async jeu(S) {
    const W = S.W, F = S.memo.foyer, lui = S.lui;
    S.musique('rencontre', { set: { intensity: 0.25, warmth: 0, fragility: 0.2 } });
    S.amb({ wind: 0.25, city: 0.08 });
    lui.gaze = [lui.x - 300, 600];
    await S.wait(2.5);
    lui.gaze = [lui.x - 100, 300]; await S.wait(1.5); lui.gaze = null;
    await S.say('Lui. Il vit dans un petit monde, le sien.', { at: 'haut', dur: 3.2 });
    await S.say('Dans sa poitrine, une lumière. C’est avec elle qu’il fait vivre ce qu’il aime.', { at: 'haut', dur: 3.6 });
    // il rallume ce qu'il aime : sa maison, ses amis, sa plante, ses toiles, son ciel
    const cibles = ['maison', 'amis', 'plante', 'chevalet', 'arbre', 'horloge'];
    let allumes = 0, etoiles = 0;
    await S.run(new Donner({
      consigne: 'Pose ton doigt sur son cœur, puis glisse jusqu’à sa maison pour la rallumer.',
      cibles: () => cibles.filter((k) => F[k].lifeT < 0.9).map((k) => { const [x, y] = lieu(F[k]); return { x, y, r: 90, k }; }),
      libre: (tip) => tip[1] < 520,
      fini: () => allumes >= 4 && (etoiles >= 1 || allumes >= 6),
      don: (c) => {
        if (c.libre) { const e = W.etoile(c.x, c.y, { r: 3 + Math.random() * 2 }); e.light(); etoiles++; S.eclore(c.x, c.y, { c: CREME, big: 0.6 }); lui.gaze = [c.x, c.y]; return; }
        const o = F[c.k]; o.lifeT = 1; o.flash = 1; allumes++;
        if (allumes === 1) S.consigne('Rallume aussi ses amis, sa plante, ses toiles… ou dessine une étoile dans le ciel.');
        S.eclore(c.x, c.y, { c: OR, big: 0.8 });
        lui.gaze = [c.x, c.y]; lui.set({ smile: 0.4 + allumes * 0.08 });
        if (c.k === 'amis') setTimeout(() => lui.laugh(1), 400);
        S.musique(null, { set: { intensity: 0.25 + allumes * 0.06 } });
      },
    }));
    lui.gaze = null; lui.set({ smile: 0.6 });
    await S.wait(1.2);
    lui.set({ sit: 1 }); lui.gaze = [lui.x + 60, 180];
    await S.wait(2);
    W.filante(); S.tone(11, 0.05);
    await S.say('Une lumière discrète. Mais stable. Elle lui suffit.', { at: 'haut', dur: 3.4 });
    await S.wait(1.5);
  },
};

// ======================================================================== 1 — Toi
const toi = {
  id: 'toi', num: 'Chapitre 1', titre: 'Toi', humeur: 'rencontre',
  decor(S) {
    const W = S.W; W.pal.to('nuit', 0.01); W.moon.show = W.moon.showT = 1;
    foyer(S, 'vivant');
    persos(S, { lui: 40, elle: 1000 });
    S.elle.alpha = S.elle.alphaT = 0; S.elle.gaze = [1300, 250]; S.lui.gaze = null;
    S.core.frame(-700, 340, { now: true });
  },
  async jeu(S) {
    const W = S.W, lui = S.lui, elle = S.elle;
    S.musique('rencontre', { set: { intensity: 0.3, warmth: 0 } });
    S.amb({ wind: 0.25 });
    await S.wait(1.2);
    // au loin, une autre lumière
    S.core.frame(-100, 1150);
    elle.alphaT = 1; await S.wait(1.4);
    S.say('Un soir, une autre lumière, au loin.', { at: 'haut', dur: 3, wait: false });
    lui.coeur({ flicker: 0.5 }); lui.gaze = elle; S.tone(9, 0.06); S.haptic(8);
    await S.wait(0.6); lui.coeur({ flicker: 0 }); lui.hop();
    await S.wait(1.4);
    S.suivi = suivre(S, 300);
    await S.run(new Approcher({ consigne: 'Glisse ton doigt vers la droite pour aller vers elle.', vers: elle, seuil: 250, onMove: (d) => { if (d < 520) { elle.gaze = lui; elle.set({ smile: 0.35 }); } } }));
    S.suivi = null; S.core.frame(lui.x - 260, elle.x + 260, { maxZ: 1.45 });
    lui.tx = lui.x;
    await S.wait(1);
    // leurs lumières ne battent pas au même rythme : on accorde
    await S.say('Leurs cœurs ne battent pas au même rythme.', { at: 'haut', dur: 2.6 });
    await S.run(new Accorder({ consigne: 'Quand sa lumière à elle arrive sur son cœur, touche son cœur.' }));
    sync(S);
    W.pal.to('rencontre', 5);
    S.musique(null, { flag: 'her', set: { warmth: 0.6, intensity: 0.45 } });
    elle.laugh(1.4); lui.set({ smile: 0.7 });
    // leurs échanges deviennent naturels : de petites lumières vont et viennent, le monde fleurit
    let n = 0;
    const iv = setInterval(() => {
      const a = n % 2 ? elle : lui, b = n % 2 ? lui : elle;
      S.envoie(() => a.heartPos(), () => b.heartPos(), { c: n % 2 ? ROSE : OR, arc: -60 - Math.random() * 80, dur: 1, onArrive: () => { b.pulseNow(0.8); S.tone(6 + (n % 5), 0.05); } });
      const fx = lerp(lui.x - 700, elle.x + 700, Math.random());
      W.fleur(fx, undefined, { delay: 0, c: pick(FLEURS.amour) });
      n++;
      if (n % 4 === 0) (n % 8 ? elle : lui).laugh(0.8);
    }, 480);
    S.say('Ils se parlent. Tout devient facile. Le monde fleurit.', { at: 'haut', dur: 3.6, delay: 0.8, wait: false });
    await S.wait(7);
    clearInterval(iv);
    elle.tx = lui.x + 150; elle.speed = 60;
    await S.wait(2.5);
  },
};

// ======================================================================== 2 — Je ne suis pas prête
const pasPrete = {
  id: 'pas-prete', num: 'Chapitre 2', titre: 'Je ne suis pas prête', humeur: 'rencontre',
  decor(S) {
    const W = S.W; W.pal.to('rencontre', 0.01); W.moon.show = W.moon.showT = 1;
    for (let i = 0; i < 22; i++) W.fleur(150 + Math.random() * 650, undefined, { instant: true });
    persos(S, { lui: 330, elle: 450 });
    S.lui.set({ sit: 1 }); S.elle.set({ sit: 1 }); S.lui.v.sit = 1; S.elle.v.sit = 1;
    sync(S);
    S.core.frame(180, 600, { now: true, maxZ: 1.6, dy: -30 });
  },
  async jeu(S) {
    const W = S.W, lui = S.lui, elle = S.elle;
    S.musique('rencontre', { set: { intensity: 0.3, warmth: 0.4 } });
    S.amb({ wind: 0.2 });
    elle.gaze = [elle.x + 100, 150]; lui.gaze = elle;
    await S.wait(3);
    elle.gaze = lui; await S.wait(1.2);
    await S.say('J’aime être avec toi.', { at: elle, who: 'elle', dur: 2.8 });
    await S.wait(0.6);
    elle.gaze = [elle.x + 60, groundY(elle.x) - 20]; elle.set({ smile: 0, sad: 0.25 });
    S.musique('attente', { set: { fragility: 0.35 } });
    await S.say('Mais je ne suis pas prête.', { at: elle, who: 'elle', dur: 3.4 });
    // un peu de distance entre leurs lumières
    desync(S);
    await S.anime(2.5, (k) => { elle.offset[0] = 46 * k; });
    elle.coeur({ bright: 0.75 }); lui.set({ slump: 0.3, smile: 0 });
    W.pal.blend('rencontre', 'attache', 0.4, 3);
    await S.wait(1.5);
    // il lui donne une toute petite lumière : une fleur entre eux
    const mx = (lui.x + elle.x + 46) / 2;
    await S.say('Il ne demande rien. Il lui offre juste un peu de lumière.', { at: 'haut', dur: 3 });
    await S.run(new Donner({ consigne: 'Glisse de son cœur jusqu’au sol, entre eux deux.', cibles: [{ x: mx, y: groundY(mx) - 10, r: 90 }], don: () => {} }));
    const f = W.fleur(mx, groundY(mx) + 4, { h: 46, size: 14, c: hex('#F3C078'), front: true });
    S.eclore(mx, groundY(mx) - 40, { c: OR, big: 0.8 });
    await S.wait(1.6);
    elle.gaze = [mx, groundY(mx) - 40]; await S.wait(1);
    elle.set({ sad: 0, smile: 0.6 }); elle.gaze = lui; elle.coeur({ bright: 1 });
    W.pulse = 1; W.pal.to('rencontre', 2); S.son && S.son.music && S.son.music.cue('motif', { vel: 0.24 });
    lui.set({ slump: 0, smile: 0.7 }); lui.coeur({ bright: 1.15 });
    await S.anime(2, (k) => { elle.offset[0] = 46 * (1 - k); });
    sync(S);
    S.musique('rencontre', { set: { warmth: 0.5 } });
    await S.wait(1.5);
    await S.say('Elle sourit. Alors il y croit.', { at: 'haut', dur: 3 });
  },
};

// ======================================================================== 3 — Je te donnerai le monde
const monde = {
  id: 'monde', num: 'Chapitre 3', titre: 'Je te donnerai le monde', humeur: 'amour',
  decor(S) {
    const W = S.W; W.pal.to('amour', 0.01); W.moon.show = W.moon.showT = 1;
    persos(S, { lui: 380, elle: 560 });
    sync(S);
    S.core.frame(-60, 1000, { now: true });
    S.feelT = S.feel = 1;
  },
  async jeu(S) {
    const W = S.W, lui = S.lui, elle = S.elle, C = S.core;
    S.musique('amour', { set: { intensity: 0.45, warmth: 0.9 } });
    S.amb({ wind: 0.15 });
    // --- les fleurs : des cercles du doigt, un jardin autour d'elle
    elle.set({ smile: 0.5 });
    await S.say('Il veut lui donner le monde.', { at: 'haut', dur: 2.6 });
    let longueur = 0, nf = 0, last = null;
    await S.run(new Donner({
      consigne: 'Depuis son cœur, glisse et promène la lumière sur le sol autour d’elle : des fleurs poussent.',
      peindre: (tip) => {
        if (last) longueur += dist(tip[0], tip[1], last[0], last[1]);
        last = tip.slice();
        if (longueur > 75 && tip[1] > 420 && Math.abs(tip[0] - elle.x) < 620) {
          longueur = 0; nf++;
          const fx = tip[0] + (Math.random() - 0.5) * 60;
          W.fleur(fx, undefined, { c: pick(FLEURS.amour), front: Math.random() < 0.3 });
          S.tone(5 + (nf % 8), 0.07); S.haptic(5);
          elle.gaze = [fx, groundY(fx) - 40];
          if (nf === 6) elle.laugh(1.2);
          if (nf === 11) { elle.set({ pose: 'joie' }); setTimeout(() => elle.set({ pose: 'repos' }), 1300); }
        }
      },
      partout: false,
      fini: () => nf >= 16,
    }));
    elle.gaze = lui; elle.laugh(1.6); S.musique(null, { set: { intensity: 0.7 } });
    await S.wait(1.4);
    // elle vient vers lui et lui offre une fleur
    await elle.walkTo(lui.x + 120, 90);
    elle.set({ pose: 'offrir' });
    await S.wait(0.6);
    S.envoie(() => elle.P(-0.3, -0.42), () => lui.heartPos(), { c: hex('#E8A6B8'), arc: -40, dur: 0.9, onArrive: () => { lui.pulseNow(1); lui.set({ blush: 0.7, smile: 0.9 }); S.eclore(...lui.heartPos(), { c: hex('#E8A6B8'), big: 0.6 }); } });
    await S.wait(1.6);
    elle.set({ pose: 'repos' }); lui.laugh(1);
    await S.wait(1.5);

    // --- les étoiles : relier leur constellation
    lui.set({ sit: 1 }); elle.set({ sit: 1 });
    C.frame(lui.x - 300, elle.x + 300, { dy: -160, maxZ: 1.2 });
    const cx = (lui.x + elle.x) / 2;
    const forme = [[-170, 330], [-90, 250], [0, 300], [80, 220], [170, 280], [110, 370], [-20, 390]];
    const etoiles = forme.map(([dx, y]) => W.etoile(cx + dx, y, { r: 3.5 }));
    lui.gaze = etoiles[0]; elle.gaze = [cx, 280];
    await S.wait(1.2);
    lui.gaze = elle;
    await S.run(new Relier({ consigne: 'Depuis son cœur, relie les étoiles une à une, sans lever le doigt.', etoiles }));
    S.arpege(6, 5, 0.1, 0.12);
    for (const e of etoiles) { e.c = [255, 228, 180]; e.pop = 1; }
    for (let i = 0; i < 8; i++) setTimeout(() => W.filante(), i * 450);
    elle.gaze = [cx, 300];
    await S.wait(1);
    await S.anime(1.6, (k) => { elle.offset[0] = -50 * k; elle.v.lean = -0.5 * k; elle.v.tilt = -0.4 * k; });
    elle.set({ closed: 1, smile: 0.6 }); lui.set({ smile: 0.8 }); lui.gaze = elle;
    await S.wait(3.5);
    elle.set({ closed: 0, lean: 0, tilt: 0 }); elle.offset[0] = 0;
    lui.set({ sit: 0 }); elle.set({ sit: 0 });
    await S.wait(1);

    // --- le dîner : allumer les bougies
    const table = W.add(new Objet('table', (lui.x + elle.x) / 2, { here: 0 })); table.hereT = 1;
    lui.tx = table.x - 110; elle.tx = table.x + 110;
    C.frame(table.x - 400, table.x + 400, { maxZ: 1.4 });
    await S.wait(1.4);
    for (let i = 0; i < 3; i++) {
      const [tx, ty] = table.center();
      const cand = [tx - 28 * table.s, tx, tx + 28 * table.s][i];
      await S.run(new Donner({ consigne: ['Un dîner. Glisse de son cœur jusqu’à une bougie pour l’allumer.', 'Allume la deuxième bougie.', 'Et la dernière.'][i], cibles: [{ x: cand, y: ty - 18, r: 40 }] }));
      table.d.lit[i] = 1; S.eclore(cand, ty - 22, { c: hex('#ffb35a'), big: 0.5 });
      elle.set({ smile: 0.5 + i * 0.15 });
    }
    elle.laugh(1.4); W.pal.blend('amour', 'amour', 0, 1); W.pulse = 0.8;
    await S.wait(1);
    lui.set({ pose: 'tendre' }); elle.set({ pose: 'tendre' });
    await S.wait(2.6);
    lui.set({ pose: 'repos' }); elle.set({ pose: 'repos' });
    table.hereT = 0;
    await S.wait(1);

    // --- le cadeau : cueillir des éclats, les poser, nouer le ruban
    elle.tx = lui.x + 200;
    await S.wait(1);
    const gx = (lui.x + elle.x) / 2 + 20;
    await S.run(new Rassembler({ consigne: 'Un cadeau. Depuis son cœur, attrape tous les éclats, puis relâche entre eux deux.', centre: [gx, groundY(gx) - 30], n: 7 }));
    const cadeau = W.add(new Objet('cadeau', gx, { d: { formT: 1 }, front: true }));
    S.eclore(gx, groundY(gx) - 30, { c: OR, big: 0.7 });
    elle.gaze = [gx, groundY(gx) - 20]; elle.set({ smile: 0.6 });
    await S.wait(1);
    await S.run(new Nouer({ consigne: 'Fais le tour du cadeau avec ton doigt pour nouer le ruban.', centre: [gx, groundY(gx) - 30], onP: (p) => (cadeau.d.ribbonT = p) }));
    cadeau.d.ribbonT = 1; S.arpege(7, 3, 0.1);
    await S.wait(0.8);
    elle.set({ pose: 'offrir' }); await S.wait(0.6);
    cadeau.d.openT = 1; S.eclore(gx, groundY(gx) - 60, { c: CREME, big: 1.2 });
    S.son && S.son.music && S.son.music.cue('motif', { octave: 24, vel: 0.2 });
    for (let i = 0; i < 14; i++) S.parts.add(gx, groundY(gx) - 50, { vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 80, grav: -5, life: 3, r: 5, c: pick([OR, CREME, ROSE]), drag: 0.4 });
    elle.laugh(1.6);
    await S.wait(1.4);
    // elle le serre dans ses bras
    await elle.walkTo(lui.x + 58, 90);
    lui.set({ pose: 'calin', closed: 1, smile: 0.8 }); elle.set({ pose: 'calin', closed: 1, smile: 0.8, lean: -0.3 });
    lui.coeur({ bright: 1.25 });
    await S.wait(3.2);
    lui.set({ pose: 'repos', closed: 0 }); elle.set({ pose: 'repos', closed: 0, lean: 0 }); lui.coeur({ bright: 1 });
    cadeau.hereT = 0;
    await S.wait(0.8);

    // --- le voyage : glisser le long de l'horizon, découvrir des paysages ensemble
    lui.set({ pose: 'main' }); elle.set({ pose: 'main' });
    const x0 = C.cam.x;
    const pays = [W.paysage('ville', x0 + 500), W.paysage('lac', x0 + 900), W.paysage('montagnes', x0 + 1250), W.paysage('lanternes', x0 + 1650)];
    S.suivi = () => { const cx = C.camT.x; lui.tx = cx - 80; elle.tx = cx + 70; lui.speed = elle.speed = 520; };
    C.frame(x0 - 500, x0 + 500, { maxZ: 1.1 });
    await S.run(new Voyager({ consigne: 'Un voyage. Glisse vers la gauche pour avancer ensemble.', longueur: 1900, onMove: (d) => { for (const l of pays) l.reveal = clamp((C.cam.x - (l.ax - 650)) / 500); } }));
    for (const l of pays) l.reveal = Math.max(l.reveal, 0.0);
    S.suivi = null; lui.gaze = elle; elle.gaze = [elle.x + 400, 400];
    await S.wait(1.5);

    // --- la photographie : cadrer leur silhouette
    lui.set({ pose: 'repos' }); elle.set({ pose: 'main' });
    elle.gaze = lui;
    const r = await S.run(new Cadrer({ consigne: 'Une photo. Trace un cadre autour d’eux deux, en diagonale.', sujets: [lui, elle] }));
    C.grade.flash = 0.9; S.son && S.son.sfx && S.son.sfx.shutter(); S.haptic(20);
    // le souvenir devient un petit objet lumineux
    const shot = document.createElement('canvas'); shot.width = 220; shot.height = 176;
    const [sx0, sy0] = C.toScreen(r.x0, r.y0), [sx1, sy1] = C.toScreen(r.x1, r.y1);
    try { shot.getContext('2d').drawImage(C.cv, sx0 * C.dpr, sy0 * C.dpr, (sx1 - sx0) * C.dpr, (sy1 - sy0) * C.dpr, 0, 0, 220, 176); S.memo.photo = shot; } catch (e) {}
    const ph = W.add(new Objet('photo', (lui.x + elle.x) / 2, { d: { img: S.memo.photo }, s: 1.2 }));
    const fl = setInterval(() => (C.grade.flash = Math.max(0, C.grade.flash - 0.08)), 30); setTimeout(() => clearInterval(fl), 700);
    elle.laugh(1.2);
    await S.wait(2.4);
    ph.hereT = 0;

    // --- la tendresse : rapprocher leurs lumières, une couverture de lumière les enveloppe
    lui.set({ sit: 1 }); elle.set({ sit: 1 });
    elle.tx = lui.x + 120;
    C.frame(lui.x - 160, elle.x + 160, { maxZ: 1.6, dy: 20 });
    await S.wait(1.6);
    const [ax, ay] = lui.heartPos(), [bx, by] = elle.heartPos();
    lui.coeur({ bright: 0.15 }); elle.coeur({ bright: 0.15 });
    await S.run(new Lumieres({ consigne: 'Glisse une de leurs lumières vers l’autre.', mode: 'unir', a: [ax - 40, ay - 80], b: [bx + 40, by - 80], onP: (k) => { S.musique(null, { set: { intensity: 0.5 + 0.4 * k } }); } }));
    S.eclore((ax + bx) / 2, ay - 80, { c: CREME, big: 1.3 });
    lui.coeur({ bright: 1.2 }); elle.coeur({ bright: 1.2 }); sync(S);
    await S.anime(1.6, (k) => { elle.offset[0] = -40 * k; elle.v.lean = -0.4 * k; lui.v.lean = 0.25 * k; });
    lui.set({ closed: 1, smile: 0.8 }); elle.set({ closed: 1, smile: 0.8 });
    const cx2 = (lui.x + elle.x) / 2;
    // une couverture de lumière les enveloppe
    S.effet(9, (g, k) => { const a = Math.min(1, k * 4) * (1 - ease((k - 0.8) / 0.2)), y = groundY(cx2) - 70; g.globalCompositeOperation = 'lighter'; glowOval(g, cx2, y, 260, 130, OR, 0.22 * a); glowOval(g, cx2, y + 10, 180, 90, ROSE, 0.3 * a); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; });
    for (let i = 0; i < 60; i++) setTimeout(() => S.parts.add(cx2 + (Math.random() - 0.5) * 260, groundY(cx2) - 40 - Math.random() * 120, { vx: (Math.random() - 0.5) * 14, vy: -6, grav: -3, life: 4, r: 9, c: pick([OR, ROSE, CREME, hex('#B7A6E0')]), a: 0.45, drag: 0.6 }), i * 60);
    W.pulse = 0.8;
    await S.wait(5.5);
  },
};

// ======================================================================== 4 — Encore un peu
const encore = {
  id: 'encore', num: 'Chapitre 4', titre: 'Encore un peu', humeur: 'attache',
  decor(S) {
    const W = S.W; W.pal.to('amour', 0.01); W.moon.show = W.moon.showT = 1;
    foyer(S, 'vivant');
    for (let i = 0; i < 14; i++) W.fleur(380 + Math.random() * 520, undefined, { instant: true });
    persos(S, { lui: 200, elle: 560 });
    sync(S);
    S.core.frame(-1000, 760, { now: true, minZ: 0.4 });
    S.feelT = S.feel = 0.95;
  },
  async jeu(S) {
    const W = S.W, F = S.memo.foyer, lui = S.lui, elle = S.elle;
    S.musique('sacrifices', { set: { strip: 0, pain: 0.15, intensity: 0.5 } });
    S.amb({ wind: 0.2 });
    W.pal.to('attache', 30);
    const pertes = [
      { k: 'amis', fn: (o) => { o.d.leaveT = 1; o.lifeT = 0.2; }, mot: null },
      { k: 'plante', fn: (o) => { o.lifeT = 0; } },
      { k: 'chevalet', fn: (o) => { o.lifeT = 0; } },
      { k: 'maison', fn: (o) => { o.lifeT = 0; } },
      { k: 'horloge', fn: (o) => { o.d.spin = 9; } },
      { k: 'tirelire', fn: (o) => { o.d.coinsT = 0; } },
    ];
    const cadeaux = ['fleur', 'etoile', 'lanterne', 'fleur', 'etoile', 'lanterne'];
    const dits = ['Ses amis s’éloignent.', 'Sa plante fane.', 'Il ne peint plus.', 'Sa maison s’éteint.', 'Il ne dort plus.', 'Il n’a plus rien de côté.'];
    await S.say('Il continue de donner. Toujours plus.', { at: 'haut', dur: 2.8 });
    for (let i = 0; i < pertes.length; i++) {
      const k = i / (pertes.length - 1);
      await S.run(new Donner({ consigne: i === 0 ? 'Glisse de son cœur à lui jusqu’au cœur d’elle.' : i === 1 ? 'Donne encore. Regarde ce que ça lui coûte.' : 'Donne encore.', cibles: () => [{ x: elle.heartPos()[0], y: elle.heartPos()[1], r: 90 }], resist: 0.1 + 0.55 * k, don: () => {} }));
      // ce qu'il lui offre
      const ex = elle.x + (Math.random() - 0.5) * 240;
      const type = cadeaux[i];
      if (type === 'fleur') { for (let j = 0; j < 4; j++) W.fleur(ex + (j - 1.5) * 30, undefined, { c: pick(FLEURS.amour) }); S.eclore(ex, groundY(ex) - 40, { c: OR, big: 0.7 * S.feel + 0.2 }); }
      if (type === 'etoile') { const e = W.etoile(ex, 240 + Math.random() * 120, { r: 4 }); e.light(); S.eclore(e.x, e.y, { c: CREME, big: 0.6 * S.feel + 0.2 }); }
      if (type === 'lanterne') S.eclore(ex, 520, { c: hex('#ffb86a'), big: 0.8 * S.feel + 0.2 });
      // son bonheur à elle : chaque fois un peu plus bref
      elle.set({ smile: 0.8 }); elle.gaze = [ex, 520]; if (i < 3) elle.laugh(1.2 - i * 0.3);
      setTimeout(() => { elle.set({ smile: 0.3 }); elle.gaze = [elle.x + 300, 400]; }, (2.6 - k * 1.8) * 1000);
      // ce qui disparaît de son monde à lui
      const p = pertes[i], o = F[p.k];
      S.envoie(() => o.center(), () => lui.heartPos(), { c: ARDOISE, arc: -140, dur: 1.4, onArrive: () => lui.pulseNow(0.4) });
      p.fn(o); o.greyT = 0.75;
      S.say(dits[i], { at: [o.x, o.y - 230], dur: 2.2, wait: false, delay: 0.6 });
      if (p.k === 'horloge') { W.moon.showT = 0.4; }
      lui.coeur({ size: 1 - (i + 1) * 0.12, bright: 1 - (i + 1) * 0.1 });
      lui.set({ slump: k * 0.5 });
      S.feelT = 0.95 - 0.55 * k;
      S.musique(null, { set: { strip: (i + 1) / pertes.length, pain: 0.2 + k * 0.75 } });
      await S.wait(1.8);
      if (i === 2) { lui.gaze = [F.chevalet.x, F.chevalet.y - 100]; await S.wait(1.6); lui.gaze = elle; }
    }
    await S.wait(1.2);
    lui.gaze = elle; elle.gaze = [elle.x + 400, 300];
    await S.say('Sa lumière à lui a presque disparu.', { at: 'haut', dur: 3 });
    await S.say('Encore un peu.', { at: lui, who: 'lui', dur: 3 });
    await S.wait(1.5);
  },
};

// ======================================================================== 5 — Choisis-moi
const choisis = {
  id: 'choisis', num: 'Chapitre 5', titre: 'Choisis-moi', humeur: 'attache',
  decor(S) {
    const W = S.W; W.pal.to('attache', 0.01); W.moon.show = W.moon.showT = 0.5;
    foyer(S, 'vide');
    for (let i = 0; i < 10; i++) { const f = W.fleur(380 + Math.random() * 520, undefined, { instant: true }); f.witherT = 0.3; }
    persos(S, { lui: 120, elle: 560 });
    S.lui.coeur({ size: 0.3, bright: 0.35 }); S.lui.heart.size = 0.3; S.lui.set({ slump: 0.45 });
    S.core.frame(-100, 900, { now: true });
    S.feelT = S.feel = 0.35;
  },
  async jeu(S) {
    const W = S.W, lui = S.lui, elle = S.elle;
    S.musique('attente', { set: { fragility: 0.35 } });
    S.amb({ wind: 0.35 });
    elle.gaze = [elle.x + 300, 350];
    await S.wait(1);
    await S.say('Il voudrait qu’elle le choisisse.', { at: 'haut', dur: 2.8 });
    // plus il insiste, plus elle s'éloigne doucement
    S.suivi = suivre(S, 300);
    await S.run(new Approcher({ consigne: 'Glisse vers la droite pour aller vers elle.', vers: elle, fuite: 0.85, max: 2400, fini: (a) => (a.tries >= 3 && a.moved > 500) || a.moved > 1000 }));
    S.suivi = null; lui.tx = lui.x;
    lui.set({ slump: 0.6, pose: 'tendre' }); await S.wait(1.4); lui.set({ pose: 'repos' });
    elle.gaze = lui; await S.wait(0.8); elle.gaze = [elle.x + 300, 350];
    S.core.frame(lui.x - 300, elle.x + 300);
    await S.say('Plus il s’approche, plus elle s’éloigne.', { at: 'haut', dur: 3 });
    // sa vie à elle : des lumières autour d'elle ; plus il veut les contrôler, plus tout s'emballe
    await S.run(new Lacher({ consigne: 'Autour d’elle, les lumières de sa vie à elle. Essaie de les retenir.', onP: (chaos, calm) => { S.core.grade.cold = 0.1 + chaos * 0.4; S.musique(null, { set: { fragility: 0.35 + chaos * 0.6 } }); lui.set({ slump: 0.45 + chaos * 0.3 }); } }));
    S.core.grade.cold = 0.1;
    elle.set({ smile: 0.4 }); lui.set({ slump: 0.5 });
    await S.say('Sa vie à elle ne lui appartient pas.', { at: 'haut', dur: 3 });
    // l'attente
    elle.tx = elle.x + 380; elle.speed = 60; elle.gaze = [elle.x + 900, 300]; elle.coeur({ bright: 0.6 });
    S.core.frame(lui.x - 250, elle.x + 500);
    await S.wait(3);
    await S.say('Alors il attend une réponse.', { at: 'haut', dur: 2.6 });
    await S.run(new Attendre({ consigne: 'Tu peux toucher son cœur pour l’appeler… ou simplement attendre.', onTap: (n) => { S.musique(null, { set: { fragility: Math.min(1, 0.4 + n * 0.05) } }); lui.coeur({ size: Math.max(0.22, 0.3 - n * 0.005) }); } }));
    await S.wait(1.5);
    // une lumière part d'elle… minuscule, et tard
    S.envoie(() => elle.heartPos(), () => lui.heartPos(), { c: ROSE, dur: 3.2, size: 0.45, arc: -60, onArrive: () => { lui.pulseNow(0.5); S.tone(3, 0.04); } });
    await S.wait(1.6);
    await S.say('Une réponse. Minuscule. Et tard.', { at: 'haut', dur: 3 });
  },
};

// ======================================================================== 6 — Je ne peux pas
const rupture = {
  id: 'rupture', num: 'Chapitre 6', titre: 'Je ne peux pas', humeur: 'rupture',
  decor(S) {
    const W = S.W; W.pal.to('attache', 0.01); W.moon.show = W.moon.showT = 0.3;
    persos(S, { lui: 360, elle: 540 });
    S.lui.coeur({ size: 0.35, bright: 0.5 }); S.lui.heart.size = 0.35; S.lui.set({ slump: 0.4 });
    S.core.frame(160, 740, { now: true, maxZ: 1.5 });
    S.feelT = S.feel = 0.3;
  },
  async jeu(S) {
    const W = S.W, lui = S.lui, elle = S.elle, C = S.core;
    S.musique('rupture', { set: { dissolve: 0, intensity: 0.5, strip: 0 } });
    S.amb({ wind: 0.45 });
    W.pal.to('rupture', 6);
    elle.gaze = lui; elle.set({ sad: 0.5, smile: 0 });
    await S.wait(2.5);
    await S.say('Je ne peux pas.', { at: elle, who: 'elle', dur: 3.4 });
    lui.set({ sad: 0.5 });
    await S.wait(1.4);
    // les deux lumières de la première rencontre réapparaissent
    const [ax, ay] = lui.heartPos(), [bx, by] = elle.heartPos();
    lui.coeur({ bright: 0.05 }); elle.coeur({ bright: 0.05 });
    lui.alphaT = 0.35; elle.alphaT = 0.35;
    C.frame(ax - 600, bx + 600, { dy: -60 });
    S.feelT = 0.25;
    S.say('Leurs deux lumières, comme au premier jour.', { at: 'haut', dur: 3, wait: false });
    await S.run(new Lumieres({ consigne: 'Rapproche leurs lumières, comme avant.', mode: 'rompre', a: [ax - 30, ay - 140], b: [bx + 30, by - 140], ca: hex('#F3C078'), cb: hex('#FFD3A6'), distance: Math.min(900, C.view().w * 0.55), onP: (sep) => {
      const m = S.son && S.son.music; if (m) m.p.dissolve = Math.min(1, sep * 1.1);
      C.grade.desat = 0.2 + sep * 0.6; S.feelT = 0.25 * (1 - sep) + 0.05;
      S.son && S.son.sfx && S.son.sfx.setDistance(sep * 0.7, 0.5);
    } }));
    S.son && S.son.music && S.son.music.flag('lastNotes');
    S.haptic(25);
    // elle s'en va
    elle.alphaT = 0.7; elle.gaze = [elle.x + 900, 400]; elle.coeur({ bright: 0.6 });
    await S.wait(1.5);
    elle.tx = elle.x + 1400; elle.speed = 70;
    S.say('Elle s’en va.', { at: 'haut', dur: 3, delay: 1.5, wait: false });
    lui.alphaT = 1; lui.coeur({ size: 0.25, bright: 0.4 }); lui.gaze = elle; lui.set({ pose: 'tendre' });
    await S.wait(2.2); lui.set({ pose: 'repos', slump: 0.7 });
    await S.wait(3); elle.alphaT = 0;
    S.son && S.son.sfx && S.son.sfx.silence(5);
    await S.wait(2.5);
    lui.gaze = [lui.x + 30, groundY(lui.x)];
    // le silence
    await S.wait(6);
  },
};

// ======================================================================== 7 — Tout ce qu'il reste
const reste = {
  id: 'reste', num: 'Chapitre 7', titre: 'Tout ce qu’il reste', humeur: 'vide',
  decor(S) {
    const W = S.W; W.pal.to('vide', 0.01); W.moon.show = W.moon.showT = 0.4; W.grey = W.greyT = 0.75;
    S.core.grade.desat = 0.25;
    foyer(S, 'vide');
    // leurs lieux, délavés
    const fl = []; for (let i = 0; i < 12; i++) { const f = W.fleur(380 + Math.random() * 230, undefined, { instant: true }); f.wither = f.witherT = 0.85; fl.push(f); }
    const cx = 650, forme = [[-120, 330], [-60, 260], [10, 300], [70, 240], [130, 290], [80, 360], [-20, 380]];
    const et = forme.map(([dx, y]) => W.etoile(cx + dx, y, { r: 3, on: 0.2 }));
    for (let i = 1; i < et.length; i++) W.liens.push({ a: et[i - 1], b: et[i], t: 1, alpha: 0.25 });
    const table = W.add(new Objet('table', 840));
    const cadeau = W.add(new Objet('cadeau', 990, { d: { form: 1, formT: 1, ribbon: 1, ribbonT: 1, open: 1, openT: 1 } }));
    const photo = W.add(new Objet('photo', 1140, { d: { img: S.memo.photo }, s: 1.1 }));
    const banc = W.add(new Objet('banc', 1310));
    S.memo.lieux7 = { fl, et, table, cadeau, photo, banc };
    persos(S, { lui: 220 });
    S.lui.coeur({ size: 0.25, bright: 0.4 }); S.lui.heart.size = 0.25; S.lui.set({ slump: 0.6, pose: 'replie' });
    S.core.frame(100, 1450, { now: true });
    S.feelT = S.feel = 0.3;
  },
  async jeu(S) {
    const W = S.W, lui = S.lui, M = S.memo.lieux7, C = S.core;
    S.musique('solitude', { set: { fragility: 0.2, dissolve: 0 } });
    S.amb({ wind: 0.3 }, 0.5);
    await S.wait(1.5);
    await S.say('Tout est devenu gris. Il croit avoir tout perdu.', { at: 'haut', dur: 3.2 });
    await S.say('Mais leurs souvenirs sont encore là.', { at: 'haut', dur: 2.8 });
    lui.set({ pose: 'repos' });
    // un souvenir qui revient : les couleurs, le motif, et les silhouettes d'eux deux, un instant
    const rejoue = (x, fn) => async (S) => {
      S.son && S.son.music && S.son.music.cue('echo');
      W.greyT = 0.1; C.grade.desat = 0.05; S.feelT = 0.8;
      const a = S.ajoute(new Creature('lui', x - 60)), b = S.ajoute(new Creature('elle', x + 60));
      for (const c of [a, b]) { c.alpha = 0; c.alphaT = 0.55; c.z = -1; }
      a.gaze = b; b.gaze = a; b.set({ smile: 0.6 }); a.set({ smile: 0.6 });
      await fn(a, b);
      await S.wait(2.6);
      a.alphaT = 0; b.alphaT = 0; W.greyT = 0.75; C.grade.desat = 0.25; S.feelT = 0.3;
      await S.wait(1.4); S.retire(a); S.retire(b);
    };
    const lieux = [
      { x: 500, y: groundY(500) - 40, mot: 'la tendresse', c: hex('#E8A6B8'), rejoue: rejoue(500, async (a, b) => { M.fl.forEach((f) => (f.witherT = 0)); b.laugh(1.6); await S.wait(1); M.fl.forEach((f) => (f.witherT = 0.85)); }) },
      { x: 660, y: 330, r: 160, mot: 'l’amour', c: hex('#FFE6B0'), rejoue: rejoue(660, async (a, b) => { a.set({ sit: 1 }); b.set({ sit: 1, lean: -0.4, tilt: -0.3, closed: 1 }); M.et.forEach((e) => (e.onT = 1)); await S.wait(1.4); M.et.forEach((e) => (e.onT = 0.2)); }) },
      { x: 840, y: groundY(840) - 60, mot: 'la capacité à ressentir', c: hex('#ffc27a'), rejoue: rejoue(840, async (a, b) => { M.table.d.lit = [1, 1, 1]; a.set({ pose: 'tendre' }); b.set({ pose: 'tendre' }); b.laugh(1); await S.wait(1.4); M.table.d.lit = [0, 0, 0]; }) },
      { x: 990, y: groundY(990) - 40, mot: 'l’envie de construire', c: hex('#F3C078'), rejoue: rejoue(990, async (a, b) => { a.set({ pose: 'calin', closed: 1 }); b.set({ pose: 'calin', closed: 1 }); S.eclore(990, groundY(990) - 50, { c: CREME, big: 0.6, son: false }); await S.wait(1); }) },
      { x: 1140, y: groundY(1140) - 190, r: 120, mot: 'la créativité', c: hex('#C6D4EA'), rejoue: rejoue(1140, async (a, b) => { C.grade.flash = 0.5; setTimeout(() => (C.grade.flash = 0), 300); b.laugh(1); await S.wait(1); }) },
      { x: 1310, y: groundY(1310) - 40, mot: 'le courage', c: hex('#B7A6E0'), rejoue: rejoue(1310, async (a, b) => { a.set({ pose: 'main' }); b.set({ pose: 'main' }); a.tx = a.x + 260; b.tx = b.x + 260; await S.wait(1.6); }) },
    ];
    await S.run(new Souvenirs({ consigne: 'Touche un endroit qui brille faiblement pour revoir un souvenir.', lieux, besoin: 5, pris: () => { lui.set({ slump: Math.max(0.15, lui.t_.slump - 0.1) }); } }));
    await S.wait(1);
    lui.set({ slump: 0.15 });
    lui.gaze = [lui.x, 200];
    await S.say('Tout ça venait aussi de lui.', { at: 'haut', dur: 3.4 });
  },
};

// ======================================================================== 8 — Moi aussi
const moiAussi = {
  id: 'moi-aussi', num: 'Chapitre 8', titre: 'Moi aussi', humeur: 'renouveau',
  decor(S) {
    const W = S.W; W.pal.to('vide', 0.01); W.moon.show = W.moon.showT = 0.5; W.grey = W.greyT = 0.6;
    S.core.grade.desat = 0.1;
    foyer(S, 'vide');
    persos(S, { lui: -60 });
    S.lui.coeur({ size: 0.55, bright: 0.7 }); S.lui.heart.size = 0.55; S.lui.set({ slump: 0.2 });
    S.core.frame(-1080, 200, { now: true });
    S.feelT = S.feel = 0.5;
  },
  async jeu(S) {
    const W = S.W, F = S.memo.foyer, lui = S.lui, C = S.core;
    S.musique('reconstruction', { set: { color: 0, fragility: 0.15, intensity: 0.35 } });
    S.amb({ wind: 0.2 }, 0.2);
    lui.gaze = [lui.x, lui.y - 70]; // il regarde sa propre lumière
    await S.wait(1.2);
    await S.say('Cette lumière qu’il donnait… elle est toujours là.', { at: 'haut', dur: 3 });
    await S.say('Et s’il la gardait un peu pour lui ?', { at: 'haut', dur: 2.8 });
    lui.gaze = null;
    let n = 0;
    const restaure = new Set();
    const avance = () => {
      const k = clamp((n + restaure.size * 2) / 20);
      W.greyT = 0.6 * (1 - k); C.grade.desat = 0.1 * (1 - k); S.feelT = 0.5 + 0.5 * k;
      if (k > 0.25 && W.pal.name !== 'renouveau') W.pal.to('renouveau', 12);
      S.musique(null, { set: { color: k, intensity: 0.35 + 0.35 * k } });
      lui.coeur({ size: 0.55 + 0.5 * k, bright: 0.7 + 0.35 * k }); lui.set({ slump: 0.2 * (1 - k), smile: 0.3 + 0.5 * k });
      // ses amis reviennent d'eux-mêmes
      if (n >= 4 && F.amis.hereT < 1) { F.amis.hereT = 1; F.amis.d.leave = 1; F.amis.d.leaveT = 0; F.amis.greyT = 0; F.amis.lifeT = 1; setTimeout(() => lui.laugh(1.2), 2500); }
    };
    let last = null, trait = null;
    await S.run(new Donner({
      consigne: 'Glisse de son cœur vers sa maison, sa plante, ses toiles… pour rallumer son monde. Tu peux aussi dessiner.',
      cibles: () => ['maison', 'plante', 'chevalet', 'horloge', 'tirelire', 'arbre'].filter((k) => !restaure.has(k)).map((k) => { const [x, y] = F[k].center(); return { x, y, r: 80, k }; }),
      libre: true, partout: false,
      peindre: (tip, fil) => {
        if (!trait || !fil || trait.fil !== fil) { trait = { pts: [], c: pick(FLEURS.renouveau), w: 9 + Math.random() * 8, fil }; W.traits.push(trait); if (W.traits.length > 40) W.traits.shift(); }
        const lp = trait.pts[trait.pts.length - 1];
        if (!lp || dist(lp[0], lp[1], tip[0], tip[1]) > 14) trait.pts.push([tip[0], tip[1]]);
        if (last && dist(last[0], last[1], tip[0], tip[1]) > 90) { S.tone(6 + Math.floor(Math.random() * 6), 0.05); last = tip.slice(); } else if (!last) last = tip.slice();
      },
      fini: () => restaure.size >= 6 && n >= 8,
      don: (c) => {
        trait = null;
        if (!c.libre) {
          const o = F[c.k]; restaure.add(c.k); o.greyT = 0; o.lifeT = 1;
          if (c.k === 'horloge') o.d.spin = 0.08;
          if (c.k === 'tirelire') o.d.coinsT = 1;
          if (c.k === 'chevalet') o.d.blobs = o.d.blobs.map((b) => ({ ...b, c: pick(FLEURS.renouveau) }));
          S.eclore(c.x, c.y, { c: pick(FLEURS.renouveau), big: 0.9 });
          lui.gaze = [c.x, c.y];
        } else if (c.y < 480) { const e = W.etoile(c.x, c.y, { r: 3 + Math.random() * 2, c: pick(FLEURS.renouveau) }); e.light(); S.eclore(c.x, c.y, { c: CREME, big: 0.5 }); n++; }
        else { for (let j = 0; j < 3; j++) W.fleur(c.x + (j - 1) * 26, undefined, { c: pick(FLEURS.renouveau) }); S.eclore(c.x, groundY(c.x) - 40, { c: pick(FLEURS.renouveau), big: 0.7 }); n++; }
        avance();
      },
    }));
    lui.gaze = null; lui.laugh(1.4);
    await S.wait(2);
    lui.gaze = [lui.x + 600, 500];
    await S.say('Il ne l’a pas oubliée. Il apprend à continuer.', { at: 'haut', dur: 4 });
    await S.wait(1);
  },
};

// ======================================================================== L'horizon
const horizon = {
  id: 'horizon', num: '', titre: '', humeur: 'aube',
  decor(S) {
    const W = S.W; W.pal.to('aube', 0.01); W.moon.show = W.moon.showT = 0; W.grey = W.greyT = 0; S.core.grade.desat = 0;
    W.starsOn = W.starsT = 0.5;
    persos(S, { lui: 3000, elle: 3750 });
    S.elle.alpha = S.elle.alphaT = 0; S.elle.scale = 0.8; S.elle.gaze = [4400, 400]; S.lui.gaze = S.elle;
    S.lui.coeur({ size: 1.05, bright: 1.05 });
    S.core.frame(2800, 3950, { now: true });
    S.feelT = S.feel = 1;
  },
  async jeu(S) {
    const W = S.W, lui = S.lui, elle = S.elle, C = S.core;
    S.musique('reconstruction', { set: { color: 0.8, intensity: 0.4 } });
    S.amb({ wind: 0.3 });
    await S.wait(1.5);
    // au loin, comme un souvenir
    elle.alphaT = 0.4; await S.wait(3.5);
    lui.set({ pose: 'tendre' }); await S.wait(1.2); lui.set({ pose: 'repos' });
    elle.alphaT = 0; await S.wait(3);
    lui.set({ slump: 0.2 }); await S.wait(1.2); lui.set({ slump: 0 });
    // il avance dans sa propre direction — et, pour la première fois, il regarde devant lui
    lui.gaze = null;
    S.suivi = () => C.frame(lui.x - 450, lui.x + 650);
    await S.say('Elle restera un beau souvenir. Il ne la suit pas.', { at: 'haut', dur: 3 });
    await S.run(new Avancer({ consigne: 'Glisse vers la droite pour qu’il avance, sur son propre chemin.', longueur: 700, onP: (d) => { lui.gaze = [lui.x + 600, 420 - d * 0.1]; } }));
    S.suivi = null; lui.tx = lui.x;
    lui.gaze = [lui.x + 300, 250];
    await S.wait(1);
    // le dernier geste : sa lumière s'étend et remplit le ciel
    await S.run(new Donner({ consigne: 'Une dernière fois : glisse de son cœur vers le ciel.', cibles: [], libre: (tip) => tip[1] < lui.y - 200 }));
    lui.set({ pose: 'ciel' }); S.eclore(lui.x + 200, 200, { c: CREME, big: 2.4 });
    W.starsT = 1;
    const v = C.view();
    for (let i = 0; i < 120; i++) setTimeout(() => { const e = W.etoile(v.x0 + Math.random() * v.w, v.y0 + 40 + Math.random() * 460, { r: 1.5 + Math.random() * 3, c: pick([[255, 240, 210], ...FLEURS.renouveau, ...FLEURS.amour]) }); e.light(); if (i % 9 === 0) S.tone(5 + (i % 10), 0.05); }, i * 45);
    for (let i = 0; i < 10; i++) setTimeout(() => W.filante(), 1500 + i * 500);
    S.son && S.son.music && S.son.music.flag('ending');
    await S.wait(5);
    lui.set({ pose: 'repos' });
    await S.say('Je pensais avoir tout perdu en te perdant.', { at: 'haut', dur: 4.4 });
    await S.wait(0.6);
    await S.say('Puis j’ai compris que tout ce que j’avais ressenti venait aussi de moi.', { at: 'haut', dur: 5.2 });
    await S.wait(1);
  },
};

export const CHAPITRES = [prologue, toi, pasPrete, monde, encore, choisis, rupture, reste, moiAussi, horizon];
