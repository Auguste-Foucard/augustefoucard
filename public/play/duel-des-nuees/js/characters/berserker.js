// Korr, le Berserker de Feu : pression au corps à corps, enchaînements qui attisent sa puissance.
import { Rig, Face } from '../rig.js';
import * as G from '../geo.js';
import { facePainter } from '../faces.js';
import { furRing, arm, leg, lavaRock, fabric } from './common.js';
import { mix } from '../anim.js';
import { easeOut, easeIn, clamp, lerp, rand, TAU } from '../util.js';
import { melee, fwd, lunge } from '../moves.js';

const SKINS = [
  {
    id: 'braise', name: 'Braise', unlock: 0,
    c: { skin: 0xeaa57c, hair: 0xff6a2a, hairTip: 0xffd04a, pants: 0x82303a, vest: 0x6e4a3c, fur: 0xf4e3c8, gold: 0xf2c46b, boot: 0x4a2f2e,
      rock: '#3b2a2f', crack: '#ffd27a', glow: '#ff6a1f', emissive: 0xff7a2a, outline: 0x3a1f2a, iris: ['#8a2a0a', '#ffc04a'], sash: 0xd8453a },
    vfx: { main: 0xff8a3d, light: 0xffe08a, dark: 0xd63b1f },
  },
  {
    id: 'amethyste', name: "Flamme d'améthyste", unlock: 1,
    c: { skin: 0xd99a7a, hair: 0xa45cff, hairTip: 0xffb3f0, pants: 0x3a2d6a, vest: 0x4a3a5c, fur: 0xf0e6ff, gold: 0xe9d2ff, boot: 0x2a2440,
      rock: '#2c2440', crack: '#ffc8ff', glow: '#b45cff', emissive: 0xb86bff, outline: 0x23163a, iris: ['#5a1a9a', '#ffb3f0'], sash: 0x9a5cff },
    vfx: { main: 0xc07bff, light: 0xffd6ff, dark: 0x7a2fd6 },
  },
  {
    id: 'obsidienne', name: 'Obsidienne', unlock: 3,
    c: { skin: 0xb07a5e, hair: 0x2c2430, hairTip: 0xff9a3a, pants: 0x1f1c24, vest: 0x2c2630, fur: 0xd9c9b0, gold: 0xffcf5a, boot: 0x16131a,
      rock: '#141118', crack: '#ffe08a', glow: '#ff7a1a', emissive: 0xff8a2a, outline: 0x120c14, iris: ['#6a2a0a', '#ffd04a'], sash: 0xffb347 },
    vfx: { main: 0xffa23d, light: 0xfff0b0, dark: 0xb8401a },
  },
];

function build(skinId = 'braise') {
  const skin = SKINS.find((s) => s.id === skinId) || SKINS[0];
  const C = skin.c;
  const rig = new Rig({ outline: C.outline });
  const lava = lavaRock({ base: C.rock, crack: C.crack, glow: C.glow });
  const M = {
    skin: rig.mat(C.skin), hair: rig.mat(C.hair, { emissive: C.emissive, emissiveIntensity: 0.25, rim: 1 }), tip: rig.mat(C.hairTip, { emissive: C.hairTip, emissiveIntensity: 0.45, rim: 1 }),
    pants: rig.mat(C.pants), vest: rig.mat(C.vest), fur: rig.mat(C.fur, { rim: 0.35 }), gold: rig.mat(C.gold, { rim: 1 }), boot: rig.mat(C.boot),
    lava: rig.mat(0xffffff, { map: lava.map, emissive: 0xffffff, emissiveMap: lava.emissive, emissiveIntensity: 0.9, rim: 0.5 }),
    sash: rig.mat(0xffffff, { map: fabric({ base: '#' + C.sash.toString(16).padStart(6, '0'), dark: '#' + C.pants.toString(16).padStart(6, '0'), motif: 'flame', motifColor: 'rgba(255,220,140,0.75)', count: 2 }) }),
  };

  rig.joint('hips', null, 0, 0.56, 0);
  rig.part('hips', G.sphere(18), M.pants, { p: [0, 0.0, 0], s: [0.23, 0.15, 0.18] });
  // Jambes : pantalon bouffant
  for (const sd of ['L', 'R']) {
    const s = sd === 'L' ? 1 : -1;
    const lg = rig.joint('leg' + sd, 'hips', s * 0.12, -0.02, 0);
    rig.part(lg, G.sphere(16), M.pants, { p: [0, -0.13, 0], s: [0.12, 0.17, 0.12] });
    const kn = rig.joint('knee' + sd, lg, 0, -0.26, 0);
    rig.part(kn, G.capsule(0.075, 0.1, 10), M.boot, { p: [0, -0.1, 0] });
    rig.part(kn, G.torus(0.09, 0.045, 14, 8), M.fur, { p: [0, -0.03, 0], r: [Math.PI / 2, 0, 0] });
    const ft = rig.joint('foot' + sd, kn, 0, -0.24, 0);
    rig.part(ft, G.sphere(14), M.boot, { p: [0, -0.02, 0.06], s: [0.1, 0.07, 0.16] });
  }
  // Ceinture et écharpe
  rig.joint('spine', 'hips', 0, 0.07, 0);
  rig.joint('chest', 'spine', 0, 0.15, 0);
  rig.part('hips', G.torus(0.2, 0.035, 26, 8), rig.mat(0x5a3a2a), { p: [0, 0.07, 0], r: [Math.PI / 2, 0, 0] });
  rig.part('hips', G.starPrism(5, 0.07, 0.04, 0.03, 0.01), M.gold, { p: [0, 0.07, 0.205], outline: false });
  const sashJ = rig.joint('sash', 'hips', -0.12, 0.05, 0.15);
  rig.part(sashJ, G.petal(0.07, 0.3, 0.03, 0.2), M.sash, { r: [Math.PI, 0, 0.1] });
  rig.chain(['sash'], { gain: 0.06, stiff: 70, damping: 6, wind: 0.08, maxAngle: 1.0 });
  // Torse massif et gilet
  rig.part('chest', G.lathe([[0.16, -0.18], [0.2, -0.06], [0.25, 0.06], [0.27, 0.15], [0.21, 0.24], [0.07, 0.29]], 24, 4, 'bTorso'), M.skin);
  for (const s of [1, -1]) {
    rig.part('chest', G.sphere(16), M.vest, { p: [s * 0.15, 0.02, -0.03], s: [0.13, 0.22, 0.2], r: [0, 0, s * 0.15] });
    rig.part('chest', G.sphere(12), rig.mat(shadeSkin(C.skin)), { p: [s * 0.09, 0.09, 0.2], s: [0.085, 0.06, 0.04], outline: false });
  }
  furRing(rig, 'chest', M.fur, { r: 0.2, y: 0.22, count: 12, size: 0.095, back: 1.4, front: 0.8 });
  // Bras et gantelets de lave
  for (const sd of ['L', 'R']) {
    const s = sd === 'L' ? 1 : -1;
    const sh = rig.joint('sh' + sd, 'chest', s * 0.27, 0.15, 0, 0, 0, s * 0.2);
    rig.part(sh, G.sphere(16), M.skin, { p: [0, -0.04, 0], s: [0.11, 0.11, 0.11] });
    rig.part(sh, G.capsule(0.07, 0.1, 10), M.skin, { p: [0, -0.12, 0] });
    const el = rig.joint('el' + sd, sh, 0, -0.22, 0);
    rig.part(el, G.capsule(0.068, 0.08, 10), M.skin, { p: [0, -0.07, 0] });
    rig.part(el, G.torus(0.08, 0.03, 14, 8), M.gold, { p: [0, -0.14, 0], r: [Math.PI / 2, 0, 0] });
    const ha = rig.joint('ha' + sd, el, 0, -0.18, 0);
    rig.part(ha, G.sphere(20), M.lava, { p: [0, -0.1, 0.01], s: [0.17, 0.16, 0.16] });
    for (let k = 0; k < 4; k++) rig.part(ha, G.sphere(10), M.lava, { p: [s * (-0.09 + k * 0.06) * -1, -0.2, 0.08], s: 0.055, outline: false });
    rig.part(ha, G.cyl(0.11, 0.13, 0.07, 14), M.gold, { p: [0, 0.0, 0] });
    rig.marker('fist' + sd, ha, 0, -0.14, 0.08);
  }
  // Cou et tête
  rig.joint('neck', 'chest', 0, 0.26, 0);
  rig.part('neck', G.cyl(0.08, 0.09, 0.1, 10), M.skin, { p: [0, 0.02, 0] });
  rig.joint('head', 'neck', 0, 0.06, 0);
  const headMesh = rig.part('head', G.sphere(28), M.skin, { p: [0, 0.27, 0.02], s: [0.3, 0.29, 0.29] });
  for (const s of [1, -1]) rig.part('head', G.cone(0.05, 0.14, 8), M.skin, { p: [s * 0.29, 0.27, -0.02], r: [0.2, 0, -s * 1.3], s: [1, 1, 0.6] });
  // Chevelure de flammes : mèches coniques qui se dressent
  rig.part('head', G.sphere(22), M.hair, { p: [0, 0.36, -0.06], s: [0.31, 0.24, 0.3] });
  const hairJ = rig.joint('hairJ', 'head', 0, 0.42, -0.05);
  const spikes = [[0, 0.95, 0.3, 0.42], [0.42, 0.72, 0.4, 0.34], [-0.42, 0.72, 0.4, 0.34], [0.8, 0.45, 0.6, 0.28], [-0.8, 0.45, 0.6, 0.28], [0.2, 0.6, -0.6, 0.36], [-0.2, 0.6, -0.6, 0.36], [0, 0.3, -1.0, 0.3], [1.1, 0.2, -0.3, 0.22], [-1.1, 0.2, -0.3, 0.22]];
  spikes.forEach(([a, up, back, len], i) => {
    const L = len * 1.75;
    const m = rig.part(hairJ, G.cone(0.115, L, 12), i % 3 === 0 ? M.tip : M.hair, { p: [Math.sin(a) * 0.15, 0.02, Math.cos(a) * 0.05 + back * 0.08] });
    m.rotation.set(-back * 0.75 + (1 - up) * 0.15, 0, -a * 0.85);
    m.position.y += L * 0.32;
    // Pointe lumineuse au bout de chaque mèche
    if (i % 3 !== 0) rig.part(m, G.cone(0.06, L * 0.4, 8), M.tip, { p: [0, L * 0.32, 0], outline: false });
  });
  rig.chain(['hairJ'], { gain: 0.02, stiff: 140, damping: 8, wind: 0.02, maxAngle: 0.4 });
  // Mèches de front
  for (const s of [1, -1]) rig.part('head', G.cone(0.08, 0.22, 8), M.hair, { p: [s * 0.12, 0.47, 0.2], r: [1.3, 0, s * 0.6] });
  rig.marker('hairTop', 'head', 0, 0.95, -0.08);

  const face = new Face(headMesh, 1, facePainter({
    iris: C.iris, line: '#2a1418', eyeW: 34, eyeH: 34, eyeY: 140, eyeX: 44, lashes: false, brow: '#7a2a12', browW: 9, fierce: 1, mouthY: 198,
    blush: 'rgba(255,110,90,0.35)', teeth: true,
    extra: (g, w, h, expr, cx) => {
      // Cicatrice et peinture de guerre
      g.strokeStyle = 'rgba(200,60,40,0.75)'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(cx + 64, 120); g.lineTo(cx + 78, 158); g.stroke();
      g.beginPath(); g.moveTo(cx - 64, 120); g.lineTo(cx - 78, 158); g.stroke();
    },
  }), { phiLen: 2.0, thetaStart: 0.95, thetaLen: 1.35 });
  rig.face = face;
  face.warm(['neutral', 'blink', 'focus', 'attack', 'hurt', 'happy', 'ko', 'smug', 'sad']);
  rig.glowMats = [M.lava];
  rig.glowBase = 0.9;
  rig.trail = { a: rig.markers.fistR, b: rig.markers.fistR };
  rig.refs = { hair: M.hair, tip: M.tip };
  return rig;
}

function shadeSkin(c) { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; return (Math.round(r * 0.88) << 16) | (Math.round(g * 0.8) << 8) | Math.round(b * 0.8); }

/* ---------------- Poses ---------------- */
const GUARD = { shL: [-0.9, 0, 0.35], elL: [-1.5, 0, 0], shR: [-0.7, 0, -0.45], elR: [-1.7, 0, 0], spine: [0.1, 0, 0], head: [0.05, 0, 0] };
const IDLE = { ...GUARD, legL: [-0.15, 0, 0.18], legR: [0.15, 0, -0.18], kneeL: [0.25, 0, 0], kneeR: [0.25, 0, 0], hy: -0.04, hips: [0, 0.25, 0], chest: [0, -0.2, 0] };
const P = {
  jabL: { hips: [0, -0.35, 0], chest: [0.1, -0.45, 0], shL: [-1.55, 0, 0.1], elL: [-0.05, 0, 0], shR: [-0.6, 0, -0.5], elR: [-1.8, 0, 0], legL: [-0.4, 0, 0.1], kneeL: [0.35, 0, 0], legR: [0.35, 0, 0], hy: -0.05 },
  jabR: { hips: [0, 0.35, 0], chest: [0.1, 0.45, 0], shR: [-1.55, 0, -0.1], elR: [-0.05, 0, 0], shL: [-0.6, 0, 0.5], elL: [-1.8, 0, 0], legR: [-0.4, 0, -0.1], kneeR: [0.35, 0, 0], legL: [0.35, 0, 0], hy: -0.05 },
  finWind: { hips: [0, -0.6, 0], chest: [0, -0.7, 0], shR: [-0.4, 0, -0.9], elR: [-1.9, 0, 0], shL: [-1.2, 0, 0.3], elL: [-1.0, 0, 0], legR: [0.3, 0, 0], legL: [-0.2, 0, 0], kneeL: [0.3, 0, 0], hy: -0.1 },
  finHit: { hips: [0.2, 0.6, 0], chest: [0.25, 0.7, 0], shR: [-1.6, 0.2, -0.05], elR: [0, 0, 0], shL: [-0.3, 0, 0.7], elL: [-1.4, 0, 0], legL: [-0.7, 0, 0], kneeL: [0.8, 0, 0], legR: [0.6, 0, 0], hy: -0.14 },
  upWind: { hips: [0.4, -0.3, 0], spine: [0.4, 0, 0], chest: [0.2, -0.4, 0], shR: [0.4, 0, -0.5], elR: [-1.9, 0, 0], shL: [-1.0, 0, 0.4], elL: [-1.4, 0, 0], legL: [-0.8, 0, 0], kneeL: [1.3, 0, 0], legR: [-0.3, 0, 0], kneeR: [1.0, 0, 0], hy: -0.22 },
  upHit: { hips: [-0.2, 0.3, 0], spine: [-0.35, 0, 0], chest: [-0.3, 0.4, 0], head: [-0.4, 0, 0], shR: [-3.0, 0, 0.1], elR: [-0.1, 0, 0], shL: [0.3, 0, 0.6], elL: [-1.2, 0, 0], legL: [-0.2, 0, 0], legR: [0.5, 0, 0], kneeR: [0.6, 0, 0], hy: 0.12 },
  throwWind: { hips: [0, -0.5, 0], chest: [0, -0.6, 0], shR: [0.6, 0, -0.6], elR: [-1.2, 0, 0], shL: [-1.4, 0, 0.3], elL: [-0.4, 0, 0], legL: [-0.4, 0, 0], kneeL: [0.4, 0, 0], legR: [0.3, 0, 0], hy: -0.08 },
  throwHit: { hips: [0.1, 0.5, 0], chest: [0.2, 0.6, 0], shR: [-1.6, 0, 0.1], elR: [0, 0, 0], shL: [0.3, 0, 0.6], elL: [-0.6, 0, 0], legL: [-0.6, 0, 0], kneeL: [0.6, 0, 0], legR: [0.5, 0, 0], hy: -0.1 },
  leapUp: { hips: [-0.2, 0, 0], spine: [-0.3, 0, 0], shL: [-2.9, 0, -0.3], elL: [-0.4, 0, 0], shR: [-2.9, 0, 0.3], elR: [-0.4, 0, 0], legL: [-0.9, 0, 0], kneeL: [1.6, 0, 0], legR: [-0.5, 0, 0], kneeR: [1.4, 0, 0] },
  slam: { hips: [0.5, 0, 0], spine: [0.6, 0, 0], chest: [0.3, 0, 0], head: [-0.3, 0, 0], shL: [-1.3, 0, -0.2], elL: [-0.2, 0, 0], shR: [-1.3, 0, 0.2], elR: [-0.2, 0, 0], legL: [-1.0, 0, 0.3], kneeL: [1.4, 0, 0], legR: [0.4, 0, -0.3], kneeR: [1.0, 0, 0], hy: -0.24 },
  ultRoar: { spine: [-0.35, 0, 0], chest: [-0.3, 0, 0], head: [-0.5, 0, 0], shL: [-0.6, 0, 1.4], elL: [-1.6, 0, 0], shR: [-0.6, 0, -1.4], elR: [-1.6, 0, 0], legL: [0, 0, 0.3], legR: [0, 0, -0.3], kneeL: [0.3, 0, 0], kneeR: [0.3, 0, 0], hy: -0.06 },
};

const ADT = (f) => {
  // Combustion : bonus par cumul
  const st = f.status.ardor;
  return st ? st.amt : 0;
};

const kit = {
  passive: {
    name: 'Combustion', icon: 'b_passive',
    desc: 'Chaque coup réussi attise sa flamme : jusqu\'à 5 cumuls, +6 % de dégâts et +4 % d\'éjection chacun. Les cumuls retombent après 2,5 s sans toucher.',
    params: { maxStacks: 5, window: 2.5, dmgPerStack: 0.06, kbPerStack: 0.04 },
  },
  basic: {
    name: 'Poings ardents', icon: 'b_basic', tags: ['melee'],
    desc: 'Enchaînement de trois coups de poing rapides ; le troisième projette.',
    params: { damage: 3, kbBase: 1.8, kbGrowth: 1.4, finDamage: 5.5, finKbBase: 4, finKbGrowth: 6.5, angle: 12, range: 1.2, arc: 110, startup: 4, active: 3, recovery: 9, finStartup: 8, finRecovery: 15, cooldown: 0, hitstop: 3 },
    start(f, m) {
      const now = f.w.frame;
      const prev = f.memo.jab || { n: -1, t: -99 };
      m.data.n = now - prev.t < 40 ? (prev.n + 1) % 3 : 0;
      f.memo.jab = { n: m.data.n, t: now };
      f.audio('whoosh', { pitch: m.data.n === 2 ? 0.8 : 1.3 });
      f.rig.trail = { a: f.rig.markers[m.data.n === 0 ? 'fistL' : 'fistR'], b: f.rig.markers[m.data.n === 0 ? 'fistL' : 'fistR'] };
    },
    timing(m) {
      const p = m.p;
      return m.data.n === 2 ? { startup: p.finStartup, active: p.active + 1, recovery: p.finRecovery } : { startup: p.startup, active: p.active, recovery: p.recovery };
    },
    update(f, m, w) {
      const fin = m.data.n === 2;
      if (m.frame === m.tm.startup) lunge(f, fin ? 3.5 : 2.2);
      if (m.phase === 's') {
        melee(w, f, m, fin
          ? { damage: m.p.finDamage, kbBase: m.p.finKbBase, kbGrowth: m.p.finKbGrowth, element: 'fire', sfx: 'hitFire', hitstop: 6 }
          : { element: 'fire', sfx: 'punch', stunMul: 1.25 });
      }
      if (m.frame === m.tm.startup && fin) w.vfx.fistBurst(f, 'R');
    },
    pose(f, m) {
      const n = m.data.n;
      if (n === 2) {
        if (m.phase === 'a') return { pose: mix(GUARD, P.finWind, easeOut(m.t)), sharp: 24 };
        if (m.phase === 's') return { pose: P.finHit, sharp: 60 };
        return { pose: mix(P.finHit, GUARD, easeIn(m.t)), sharp: 14 };
      }
      const H = n === 0 ? P.jabL : P.jabR;
      if (m.phase === 'a') return { pose: mix(GUARD, { ...GUARD, chest: [0, n === 0 ? 0.2 : -0.2, 0] }, m.t), sharp: 30 };
      if (m.phase === 's') return { pose: H, sharp: 70 };
      return { pose: mix(H, GUARD, easeIn(m.t)), sharp: 18 };
    },
  },
  s1: {
    name: 'Uppercut explosif', icon: 'b_upper', tags: ['melee', 'strong'],
    desc: "Un crochet ascendant qui explose et propulse l'adversaire vers le ciel. Idéal pour lancer une suite.",
    params: { damage: 9, kbBase: 6.2, kbGrowth: 5.5, angle: 76, range: 1.15, arc: 100, startup: 9, active: 4, recovery: 20, cooldown: 4.5, hitstop: 7 },
    start(f) { f.audio('flame', { pitch: 0.9 }); f.rig.trail = { a: f.rig.markers.fistR, b: f.rig.markers.fistR }; },
    update(f, m, w) {
      if (m.frame === m.p.startup) { lunge(f, 2.5); f.vel.y = 3.5; f.airborne = true; w.vfx.fistBurst(f, 'R', 1.2); f.audio('explosion', { gain: 0.5, pitch: 1.3 }); }
      if (m.phase === 's') melee(w, f, m, { element: 'fire', sfx: 'hitFire', height: 1.8, strong: true });
    },
    pose(f, m) {
      if (m.phase === 'a') return { pose: mix(GUARD, P.upWind, easeOut(m.t)), sharp: 26 };
      if (m.phase === 's') return { pose: P.upHit, sharp: 60 };
      return { pose: mix(P.upHit, GUARD, easeIn(m.t)), sharp: 12 };
    },
  },
  s2: {
    name: 'Boule de feu', icon: 'b_fireball', tags: ['projectile'],
    desc: 'Lance une boule de feu qui brûle la cible et laisse un brasier au sol.',
    params: { damage: 7, kbBase: 3.4, kbGrowth: 5.5, angle: 18, speed: 10.5, range: 8, burn: 0.8, burnDuration: 1.4, groundDuration: 1.4, groundRadius: 0.9, startup: 12, active: 2, recovery: 15, cooldown: 3.5, hitstop: 5 },
    start(f) { f.audio('flame'); },
    update(f, m, w) {
      if (m.frame === m.p.startup) {
        const d = fwd(f);
        const p = m.p;
        w.spawnProjectile({
          owner: f, kind: 'fireball', x: f.pos.x + d.x * 0.8, y: 0.85, z: f.pos.z + d.z * 0.8, vx: d.x * p.speed, vz: d.z * p.speed, radius: 0.4, range: p.range,
          hit: { damage: p.damage, kbBase: p.kbBase, kbGrowth: p.kbGrowth, angle: p.angle, hitstop: p.hitstop, element: 'fire', sfx: 'explosion', status: { burn: p.burn, dur: p.burnDuration } },
          onEnd: (pr, ww) => {
            if (ww.insideArena(pr.x, pr.z, 0.1)) ww.spawnZone({ kind: 'fire', owner: f, x: pr.x, z: pr.z, radius: p.groundRadius, duration: p.groundDuration, update: fireGround });
          },
        });
        f.audio('fireball');
      }
    },
    pose(f, m) {
      if (m.phase === 'a') return { pose: mix(GUARD, P.throwWind, easeOut(m.t)), sharp: 20 };
      if (m.phase === 's') return { pose: P.throwHit, sharp: 60 };
      return { pose: mix(P.throwHit, GUARD, easeIn(m.t)), sharp: 12 };
    },
  },
  s3: {
    name: 'Écrasement', icon: 'b_slam', tags: ['melee', 'strong'],
    desc: "Bondit et s'écrase au sol dans une onde de choc. Esquive : quitter le cercle d'impact pendant le saut.",
    params: { damage: 12, kbBase: 5.2, kbGrowth: 10, angle: 38, distance: 3.2, radius: 2.0, startup: 8, air: 26, active: 3, recovery: 22, cooldown: 7, hitstop: 9 },
    start(f, m) {
      f.audio('roar', { gain: 0.6 });
      const d = fwd(f);
      // Point d'impact : vers l'adversaire s'il est à portée, sinon tout droit
      let dist = m.p.distance;
      if (f.opp) { const ox = f.opp.pos.x - f.pos.x, oz = f.opp.pos.z - f.pos.z; const od = Math.hypot(ox, oz); if (od < m.p.distance + 1 && (ox * d.x + oz * d.z) / (od || 1) > 0.6) dist = Math.max(0.5, od - 0.3); }
      m.data.tx = f.pos.x + d.x * dist; m.data.tz = f.pos.z + d.z * dist;
      m.data.sx = f.pos.x; m.data.sz = f.pos.z;
      if (!f.w.insideArena(m.data.tx, m.data.tz, 0.3)) {
        // On ne saute pas volontairement dans le vide
        const k = 0.95; let tx = m.data.tx, tz = m.data.tz;
        for (let i = 0; i < 20 && !f.w.insideArena(tx, tz, 0.3); i++) { tx = lerp(f.pos.x, tx, k); tz = lerp(f.pos.z, tz, k); }
        m.data.tx = tx; m.data.tz = tz;
      }
    },
    total(m) { return m.p.startup + m.p.air + m.p.active + m.p.recovery; },
    telegraph(f, m) { return { at: () => ({ x: m.data.tx, z: m.data.tz }), r: m.p.radius, dur: (m.p.startup + m.p.air) / 60 }; },
    keepMomentum: true, noEdgeGuard: true,
    update(f, m, w) {
      const p = m.p;
      const t0 = p.startup, t1 = p.startup + p.air;
      if (m.frame >= t0 && m.frame < t1) {
        const k = (m.frame - t0) / p.air;
        f.pos.x = lerp(m.data.sx, m.data.tx, easeOut(k)); f.pos.z = lerp(m.data.sz, m.data.tz, easeOut(k));
        f.pos.y = Math.sin(k * Math.PI) * 1.9;
        f.vel.set(0, 0, 0); f.airborne = true;
        if (m.frame === t0) { f.audio('whooshBig'); w.vfx.dust(f.pos.x, f.pos.z, 0.8); }
      }
      if (m.frame === t1) {
        f.pos.y = 0; f.airborne = false; f.vel.set(0, 0, 0);
        w.vfx.groundSmash(f.pos.x, f.pos.z, 'fire', 1.1);
        f.audio('explosion'); f.audio('hammerGround', { pitch: 0.8 });
        w.shake(0.35, 0.3);
        f.rig.squash.kick(-5);
      }
      if (m.frame >= t1 && m.frame < t1 + p.active) {
        const t = f.opp;
        if (t && !m.hitIds.has(t.id) && t.hittable()) {
          const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d < p.radius + t.radius && t.pos.y < 1.2) {
            m.hitIds.add(t.id);
            w.hit(f, t, { damage: p.damage, kbBase: p.kbBase, kbGrowth: p.kbGrowth, angle: p.angle, dirX: dx / (d || 1), dirZ: dz / (d || 1), hitstop: p.hitstop, element: 'fire', sfx: 'hitHeavy', strong: true, moveId: 's3' });
          }
        }
      }
    },
    pose(f, m) {
      const p = m.p, t0 = p.startup, t1 = p.startup + p.air;
      if (m.frame < t0) return { pose: mix(GUARD, { ...P.upWind, shR: [0.4, 0, -0.6], shL: [0.4, 0, 0.6] }, easeOut(m.frame / t0)), sharp: 24 };
      if (m.frame < t1) { const k = (m.frame - t0) / p.air; return { pose: k < 0.65 ? P.leapUp : P.slam, sharp: k < 0.65 ? 20 : 40 }; }
      return { pose: mix(P.slam, GUARD, easeIn(clamp((m.frame - t1) / (p.active + p.recovery), 0, 1))), sharp: 10 };
    },
  },
  dash: {
    name: 'Propulsion enflammée', icon: 'b_dash', tags: ['dash'],
    desc: 'Se propulse dans une gerbe de flammes ; brûle légèrement l\'adversaire traversé.',
    params: { distance: 4.8, frames: 14, iframes: 6, cooldown: 1.5, contactDamage: 2.5, contactKb: 2.2 },
    onDash(f, m, w) {
      if (m.frame % 2 === 0) w.vfx.burst(f.pos.x, f.pos.y + 0.5, f.pos.z, { n: 3, speed: 1.5, life: 0.45, size: 0.45, size1: 0.05, color: [0xffd27a, 0xff8a3d], color1: 0xd63b1f, frame: 3, drag: 2, grav: -3 });
      const t = f.opp;
      if (t && !m.hitIds.has(t.id) && t.hittable() && Math.hypot(t.pos.x - f.pos.x, t.pos.z - f.pos.z) < f.radius + t.radius + 0.1 && Math.abs(t.pos.y - f.pos.y) < 1) {
        m.hitIds.add(t.id);
        w.hit(f, t, { damage: m.p.contactDamage, kbBase: m.p.contactKb, kbGrowth: 0.5, angle: 25, dirX: m.data.dx, dirZ: m.data.dz, hitstop: 3, element: 'fire', sfx: 'punch', moveId: 'dash' });
      }
    },
  },
  ult: {
    name: 'Éruption volcanique', icon: 'b_ult', tags: ['ult', 'strong'],
    desc: 'Frappe le sol : trois geysers de lave jaillissent sous l\'adversaire, puis une éruption éclate autour de Korr. Esquive : lire les fissures et s\'en écarter.',
    params: { geyserDamage: 8, geyserKbBase: 5.5, geyserKbGrowth: 6.5, geyserAngle: 80, geyserRadius: 1.25, warn: 34, spacing: 26, finalDamage: 12, finalKbBase: 7, finalKbGrowth: 9.5, finalAngle: 42, finalRadius: 2.7, startup: 36, recovery: 34, hitstop: 8 },
    start(f, m, w) { f.audio('roar'); w.cinematic(f, 0.5); w.vfx.ultSigil(f, 'fire', m.p.startup / 60); m.data.g = []; },
    total(m) { return m.p.startup + m.p.spacing * 3 + m.p.warn + m.p.recovery; },
    update(f, m, w) {
      const p = m.p;
      if (m.frame === p.startup) { w.shake(0.3, 0.3); f.audio('hammerGround', { pitch: 0.7 }); w.vfx.groundSmash(f.pos.x, f.pos.z, 'fire', 0.8); }
      // Pose des repères de geysers sous la cible
      for (let i = 0; i < 3; i++) {
        const tMark = p.startup + i * p.spacing;
        if (m.frame === tMark && f.opp) {
          const t = f.opp;
          const lead = i === 0 ? 0 : 0.25;
          const gx = t.pos.x + t.vel.x * lead, gz = t.pos.z + t.vel.z * lead;
          const g = { x: gx, z: gz, at: tMark + p.warn, hit: false };
          m.data.g.push(g);
          w.vfx.geyserWarn(gx, gz, p.geyserRadius, p.warn / 60, f);
          f.audio('flame', { pitch: 0.6, gain: 0.6 });
        }
      }
      for (const g of m.data.g) {
        if (m.frame === g.at) {
          w.vfx.geyser(g.x, g.z, p.geyserRadius, f);
          f.audio('explosion', { pitch: 0.9 });
          w.shake(0.25, 0.2);
          const t = f.opp;
          if (t && t.hittable() && Math.hypot(t.pos.x - g.x, t.pos.z - g.z) < p.geyserRadius + t.radius * 0.6 && t.pos.y < 2) {
            w.hit(f, t, { damage: p.geyserDamage, kbBase: p.geyserKbBase, kbGrowth: p.geyserKbGrowth, angle: p.geyserAngle, dirX: t.pos.x - g.x || 0.01, dirZ: t.pos.z - g.z, hitstop: p.hitstop, element: 'fire', sfx: 'hitHeavy', ult: true, moveId: 'ultG' + m.data.g.indexOf(g), noStale: true });
          }
        }
      }
      const tf = p.startup + p.spacing * 3 + p.warn - 8;
      if (m.frame === tf - 30) w.vfx.geyserWarn(f.pos.x, f.pos.z, p.finalRadius, 0.5, f);
      if (m.frame === tf) {
        w.vfx.shockwave(f.pos.x, f.pos.z, 'fire', p.finalRadius * 1.3, 0.35);
        w.vfx.geyser(f.pos.x, f.pos.z, p.finalRadius * 0.8, f, true);
        f.audio('ultBlast', { pitch: 0.9 });
        w.shake(0.55, 0.45);
        w.flashScreen('#ffd9a0', 0.3);
        const t = f.opp;
        if (t && t.hittable()) {
          const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d < p.finalRadius + t.radius && t.pos.y < 2.5) w.hit(f, t, { damage: p.finalDamage, kbBase: p.finalKbBase, kbGrowth: p.finalKbGrowth, angle: p.finalAngle, dirX: dx / (d || 1), dirZ: dz / (d || 1), hitstop: 12, element: 'fire', sfx: 'hitHeavy', ult: true, strong: true, moveId: 'ult' });
        }
      }
    },
    pose(f, m) {
      const p = m.p;
      if (m.frame < p.startup - 8) return { pose: P.ultRoar, sharp: 10 };
      if (m.frame < p.startup + p.spacing * 3 + p.warn - 10) return { pose: { ...P.slam, shL: [-1.1, 0, -0.3], shR: [-1.1, 0, 0.3], hy: -0.3 + Math.sin(m.frame * 0.8) * 0.01 }, sharp: 30 };
      return { pose: P.ultRoar, sharp: 18 };
    },
  },
};

function fireGround(z, w) {
  if (z.t % 20 !== 0) return;
  const t = z.owner.opp;
  if (t && t.hittable() && !t.airborne && Math.hypot(t.pos.x - z.x, t.pos.z - z.z) < z.radius + t.radius * 0.5) {
    t.percent = Math.min(999, t.percent + 1);
    t.flash = Math.max(t.flash, 0.4);
    w.vfx.burnPuff(t);
    z.owner.addUlt(0.6);
  }
}

function victoryPose(t) {
  const b = Math.sin(t * 6);
  return { ...IDLE, shL: [-0.3, 0, 2.6 + b * 0.1], elL: [-0.6, 0, 0], shR: [-0.3, 0, -2.6 - b * 0.1], elR: [-0.6, 0, 0], head: [-0.35, 0, 0], spine: [-0.15, 0, 0], hy: Math.abs(b) * 0.03 };
}
function defeatPose(t) {
  return { hips: [0.1, 0, 0], spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [0.4, 0, 0], shL: [0.2, 0, 0.3], elL: [-0.5, 0, 0], shR: [0.2, 0, -0.3], elR: [-0.5, 0, 0], legL: [-1.5, 0, 0.4], kneeL: [2.0, 0, 0], legR: [-1.5, 0, -0.4], kneeR: [2.0, 0, 0], hy: -0.3 };
}

export default {
  id: 'berserker',
  name: 'Korr',
  title: 'Le Berserker de Feu',
  element: 'fire',
  accent: '#ff9a52',
  tagline: "Colle à l'adversaire, enchaîne les coups et attise sa propre flamme jusqu'à l'éruption.",
  role: 'Pression',
  difficulty: 1,
  combo: 'Poings ardents ×2, Uppercut explosif, puis Boule de feu sur la cible en l\'air.',
  stats: { speed: 4.9, accel: 42, weight: 1.12, radius: 0.52, height: 1.7, stride: 1.15, turn: 15 },
  style: { stride: 1.15, legSwing: 0.7, knee: 0.9, armSwing: 0.25, bob: 0.06, lean: 0.2, twist: 0.2, breath: 0.4, armOut: 0.15, elbow: 0.4 },
  holdPose: GUARD,
  idlePose: IDLE,
  skins: SKINS,
  build,
  kit,
  victoryPose,
  defeatPose,
  victoryExpr: 'attack',
  modHit(a, h) {
    const st = a.status.ardor;
    if (!st) return;
    const p = kit.passive.params;
    h.damage *= 1 + st.n * p.dmgPerStack;
    h.kbBase *= 1 + st.n * p.kbPerStack;
    h.kbGrowth *= 1 + st.n * p.kbPerStack;
  },
  onLanded(a) {
    const p = kit.passive.params;
    const st = a.status.ardor || { n: 0 };
    const n = Math.min(p.maxStacks, st.n + 1);
    a.status.ardor = { n, amt: n, t: p.window };
  },
  onFrame(f, dt, vfx) {
    const st = f.status.ardor;
    const n = st ? st.n : 0;
    const rate = 6 + n * 7;
    if (Math.random() < dt * rate && f.rig.markers.hairTop) {
      f.rig.markers.hairTop.getWorldPosition(vfx.v);
      const c = f.vfxColor();
      vfx.add.spawn({ x: vfx.v.x + rand(-0.15, 0.15), y: vfx.v.y - 0.1, z: vfx.v.z + rand(-0.15, 0.15), vy: rand(0.8, 1.8) + n * 0.2, vx: rand(-0.2, 0.2), life: 0.5 + n * 0.05, size: 0.2 + n * 0.05, size1: 0.02, color: c.light, color1: c.dark, frame: 3, drag: 1 });
    }
    if (f.rig.glowMats) for (const m of f.rig.glowMats) m.emissiveIntensity = 0.8 + n * 0.12 + Math.sin(f.animT * 6) * 0.08 + f.chargeGlow;
  },
};
