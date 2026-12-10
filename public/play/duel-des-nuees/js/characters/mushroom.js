// Sire Bolet, le Chevalier Champignon : défense, contres et rebonds élastiques.
import * as THREE from '../three.js';
import { Rig, Face } from '../rig.js';
import * as G from '../geo.js';
import { facePainter } from '../faces.js';
import { canvasTexture, toon, outlineMat } from '../materials.js';
import { mix } from '../anim.js';
import { easeOut, easeIn, easeOutBack, easeOutElastic, clamp, lerp, rand, TAU } from '../util.js';
import { melee, fwd, lunge } from '../moves.js';
import { CHAR_SCALE } from '../config.js';

const SKINS = [
  {
    id: 'amanite', name: 'Amanite', unlock: 0,
    c: { cap: 0xe8483f, capDark: 0xb8303a, spot: 0xfff4e4, gill: 0xf6e1c6, skin: 0xffe6cf, tunic: 0x7cbf5a, leaf: 0x5aa548, pants: 0x8a5a3c, boot: 0x6b4430,
      wood: 0xc08452, rim: 0xf1c26a, outline: 0x3a2233, iris: ['#3a2a1a', '#8a5a2a'], spots: true, glow: 0 },
    vfx: { main: 0xa8e07a, light: 0xf4ffd6, dark: 0x4f9a52 },
  },
  {
    id: 'cepe', name: 'Cèpe des bois', unlock: 1,
    c: { cap: 0x9a5a34, capDark: 0x6e3c22, spot: 0xe8c89a, gill: 0xf0dca0, skin: 0xf6e2c8, tunic: 0xb5893e, leaf: 0xd08a3a, pants: 0x5a4a3a, boot: 0x3e2e22,
      wood: 0x8a5a3a, rim: 0xe0b060, outline: 0x2e1e16, iris: ['#2a1a0a', '#6a4a2a'], spots: false, glow: 0 },
    vfx: { main: 0xf0c070, light: 0xfff2c8, dark: 0xa86a2a },
  },
  {
    id: 'lumifongue', name: 'Lumifongue', unlock: 3,
    c: { cap: 0x3fc9c0, capDark: 0x2a7f9a, spot: 0xd8ffef, gill: 0xb8fff0, skin: 0xe8f0ff, tunic: 0x2e3a6a, leaf: 0x4a5aa0, pants: 0x232a4a, boot: 0x1a1f36,
      wood: 0x3a4478, rim: 0x9ff7ff, outline: 0x14183a, iris: ['#0a3a4a', '#5affe0'], spots: true, glow: 0.8 },
    vfx: { main: 0x7affe6, light: 0xe0fff8, dark: 0x2a9ab8 },
  },
];

function gillTexture(c) {
  return canvasTexture(256, 256, (g, w) => {
    g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(120,70,50,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 64; i++) { const x = (i / 64) * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, w); g.stroke(); }
  });
}
function shieldTexture(C) {
  return canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    const wood = '#' + C.wood.toString(16).padStart(6, '0');
    g.fillStyle = wood; g.fillRect(0, 0, w, w);
    g.strokeStyle = 'rgba(60,30,20,0.25)'; g.lineWidth = 3;
    for (let r = 20; r < c; r += 18) { g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke(); }
    // Emblème : un petit champignon
    const cap = '#' + C.cap.toString(16).padStart(6, '0');
    g.fillStyle = '#fff4e4'; g.beginPath(); g.roundRect(c - 18, c - 6, 36, 50, 12); g.fill();
    g.fillStyle = cap; g.beginPath(); g.ellipse(c, c - 6, 58, 40, 0, Math.PI, 0); g.closePath(); g.fill();
    g.fillStyle = '#fff4e4';
    for (const [x, y, r] of [[-28, -22, 8], [6, -32, 10], [30, -16, 7], [-6, -14, 5]]) { g.beginPath(); g.arc(c + x, c + y, r, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(40,20,20,0.6)'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(c, c - 6, 58, 40, 0, Math.PI, 0); g.closePath(); g.stroke();
  });
}

function build(skinId = 'amanite') {
  const skin = SKINS.find((s) => s.id === skinId) || SKINS[0];
  const C = skin.c;
  const rig = new Rig({ outline: C.outline });
  const M = {
    cap: rig.mat(C.cap, { rim: 0.8, emissive: C.glow ? C.cap : 0x000000, emissiveIntensity: C.glow * 0.25 }),
    spot: rig.mat(C.spot, { rim: 0.5, emissive: C.glow ? C.spot : 0x000000, emissiveIntensity: C.glow }),
    gill: rig.mat(0xffffff, { map: gillTexture(C.gill), emissive: C.glow ? C.gill : 0x000000, emissiveIntensity: C.glow * 0.4 }),
    skin: rig.mat(C.skin), tunic: rig.mat(C.tunic), leaf: rig.mat(C.leaf, { rim: 0.5 }), pants: rig.mat(C.pants), boot: rig.mat(C.boot),
    wood: rig.mat(0xffffff, { map: shieldTexture(C) }), woodSide: rig.mat(C.wood), rim: rig.mat(C.rim, { rim: 1 }),
    blade: rig.mat(0xe9fff0, { emissive: skin.vfx.main, emissiveIntensity: 0.35, rim: 1.2 }),
  };
  rig.joint('hips', null, 0, 0.42, 0);
  rig.part('hips', G.sphere(18), M.pants, { p: [0, 0.0, 0], s: [0.2, 0.13, 0.17] });
  // Jambes courtes et grosses bottes
  for (const sd of ['L', 'R']) {
    const s = sd === 'L' ? 1 : -1;
    const lg = rig.joint('leg' + sd, 'hips', s * 0.1, -0.02, 0);
    rig.part(lg, G.capsule(0.07, 0.08, 10), M.pants, { p: [0, -0.08, 0] });
    const kn = rig.joint('knee' + sd, lg, 0, -0.17, 0);
    rig.part(kn, G.capsule(0.07, 0.06, 10), M.boot, { p: [0, -0.06, 0] });
    const ft = rig.joint('foot' + sd, kn, 0, -0.17, 0);
    rig.part(ft, G.sphere(16), M.boot, { p: [0, 0.0, 0.05], s: [0.1, 0.085, 0.15] });
    rig.part(kn, G.torus(0.085, 0.03, 14, 8), M.leaf, { p: [0, -0.01, 0], r: [Math.PI / 2, 0, 0] });
  }
  // Corps rond (comme un pied de champignon) et tunique de feuilles
  rig.joint('spine', 'hips', 0, 0.05, 0);
  rig.joint('chest', 'spine', 0, 0.12, 0);
  rig.part('chest', G.lathe([[0.18, -0.16], [0.23, -0.06], [0.24, 0.06], [0.2, 0.16], [0.13, 0.22], [0.05, 0.25]], 24, 4, 'mBody'), M.tunic);
  rig.part('chest', G.torus(0.215, 0.03, 26, 8), rig.mat(0x6a4430), { p: [0, -0.1, 0], r: [Math.PI / 2, 0, 0] });
  rig.part('chest', G.sphere(12), M.rim, { p: [0, -0.1, 0.22], s: [0.05, 0.05, 0.03] });
  const leaves = [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4, Math.PI];
  leaves.forEach((a, i) => {
    const j = rig.joint('leafs' + i, 'hips', Math.sin(a) * 0.17, 0.06, Math.cos(a) * 0.15);
    j.rotation.order = 'YXZ';
    rig.rest['leafs' + i] = [-0.35, a, 0];
    rig.part(j, G.petal(0.08, 0.2, 0.025, 0.15), M.leaf, { r: [Math.PI, 0, 0] });
    rig.chain(['leafs' + i], { gain: 0.03, stiff: 90, damping: 7, wind: 0.04, dir: a, maxAngle: 0.7 });
  });
  // Petite cape-feuille dans le dos
  const capeJ = rig.joint('cape', 'chest', 0, 0.18, -0.17, 0.25, 0, 0);
  rig.part(capeJ, G.petal(0.2, 0.42, 0.03, -0.25), M.leaf, { r: [Math.PI, 0, 0] });
  rig.chain(['cape'], { gain: 0.06, stiff: 60, damping: 6, wind: 0.06, maxAngle: 1.0 });
  // Bras courts : bouclier au bras gauche, épée-brindille à droite
  for (const sd of ['L', 'R']) {
    const s = sd === 'L' ? 1 : -1;
    const sh = rig.joint('sh' + sd, 'chest', s * 0.2, 0.12, 0, 0, 0, s * 0.25);
    rig.part(sh, G.sphere(14), M.tunic, { p: [0, -0.03, 0], s: [0.075, 0.08, 0.075] });
    rig.part(sh, G.capsule(0.05, 0.06, 10), M.tunic, { p: [0, -0.08, 0] });
    const el = rig.joint('el' + sd, sh, 0, -0.15, 0);
    rig.part(el, G.capsule(0.048, 0.05, 10), M.skin, { p: [0, -0.06, 0] });
    const ha = rig.joint('ha' + sd, el, 0, -0.13, 0);
    rig.part(ha, G.sphere(12), M.skin, { p: [0, -0.04, 0], s: [0.06, 0.065, 0.06] });
  }
  // Bouclier rond (face vers l'avant quand le bras pend)
  const sj = rig.joint('shield', 'haL', 0.04, -0.05, 0.05);
  rig.part(sj, G.cyl(0.36, 0.36, 0.07, 28), [M.woodSide, M.wood, M.woodSide], { r: [Math.PI / 2, 0, 0], p: [0, 0, 0.04] });
  rig.part(sj, G.torus(0.36, 0.035, 32, 8), M.rim, { p: [0, 0, 0.04] });
  rig.part(sj, G.sphere(10), M.rim, { p: [0, 0, 0.09], s: [0.06, 0.06, 0.03] });
  rig.marker('shieldFront', sj, 0, 0, 0.3);
  // Épée-brindille
  const wj = rig.joint('sword', 'haR', 0, -0.05, 0);
  rig.part(wj, G.cyl(0.022, 0.022, 0.14, 8), rig.mat(0x6a4430), { p: [0, 0.0, 0] });
  rig.part(wj, G.petal(0.05, 0.12, 0.03, 0.0), M.leaf, { p: [0, -0.06, 0], r: [Math.PI / 2, 0, 0], s: [1.6, 1, 1] });
  rig.part(wj, G.crystal(4, 0.5, 0.045, 0.12), M.blade, { p: [0, -0.33, 0], r: [Math.PI, 0, 0], s: [1, 1, 0.45] });
  rig.marker('tipA', wj, 0, -0.12, 0);
  rig.marker('tipB', wj, 0, -0.58, 0);
  // Tête et chapeau de champignon
  rig.joint('neck', 'chest', 0, 0.22, 0);
  rig.joint('head', 'neck', 0, 0.02, 0);
  const headMesh = rig.part('head', G.sphere(26), M.skin, { p: [0, 0.22, 0.02], s: [0.26, 0.24, 0.25] });
  const hat = rig.joint('hat', 'head', 0, 0.33, -0.06, -0.36, 0, 0);
  hat.scale.setScalar(0.8);
  const CAP = [[0.02, 0.38], [0.24, 0.35], [0.45, 0.24], [0.56, 0.08], [0.58, -0.02], [0.52, -0.06]];
  const capGeo = G.lathe(CAP, 32, 5, 'mCap');
  const capR = (y) => { for (let i = 1; i < CAP.length; i++) { const [r0, y0] = CAP[i - 1], [r1, y1] = CAP[i]; if (y <= y0 && y >= y1) return r0 + (r1 - r0) * (y0 - y) / (y0 - y1); } return 0.5; };
  rig.part(hat, capGeo, M.cap);
  rig.part(hat, G.lathe([[0.51, -0.055], [0.4, -0.02], [0.2, 0.02], [0.05, 0.04]], 32, 4, 'mGill'), M.gill, { outline: false });
  if (C.spots) {
    const spots = [[0, 0.1, 0.09], [0.9, 0.5, 0.075], [-0.9, 0.5, 0.075], [2.1, 0.55, 0.08], [-2.1, 0.55, 0.08], [3.14, 0.45, 0.09], [0.45, 1.0, 0.07], [-0.45, 1.0, 0.07], [1.6, 1.05, 0.06], [-1.6, 1.05, 0.06], [2.6, 1.05, 0.06], [-2.6, 1.05, 0.06]];
    spots.forEach(([phi, th, r]) => {
      // Position sur le dôme du chapeau
      const y = th < 0.2 ? 0.375 : 0.36 - th * 0.25;
      const rr = th < 0.2 ? 0 : capR(y) - 0.01;
      const m = rig.part(hat, G.sphere(12), M.spot, { p: [Math.sin(phi) * rr, y, Math.cos(phi) * rr], s: [r * 1.25, r * 0.35, r * 1.25], outline: false });
      // Orientée selon la normale approximative du dôme
      const nrm = new THREE.Vector3(Math.sin(phi) * rr, (0.4 - y) * 0.9 + 0.25, Math.cos(phi) * rr).normalize();
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
    });
  }
  rig.chain(['hat'], { gain: 0.025, stiff: 120, damping: 8, wind: 0.015, maxAngle: 0.35 });
  // Moustache de chevalier
  for (const s of [1, -1]) rig.part('head', G.petal(0.04, 0.12, 0.025, 0.2), rig.mat(0x8a5a3c), { p: [s * 0.03, 0.13, 0.245], r: [0, 0, s * 1.75], outline: false });

  const face = new Face(headMesh, 1, facePainter({
    iris: C.iris, line: '#2a1a1a', eyeW: 30, eyeH: 30, eyeY: 120, eyeX: 36, lashes: false, round: true, brow: '#8a5a3c', browW: 6, mouthY: 196,
    blush: 'rgba(255,120,120,0.55)', pupil: '#1a0f0a',
  }), { phiLen: 2.1, thetaStart: 0.85, thetaLen: 1.45 });
  rig.face = face;
  face.warm(['neutral', 'blink', 'focus', 'attack', 'hurt', 'happy', 'ko', 'smug', 'sad']);
  rig.trail = { a: rig.markers.tipA, b: rig.markers.tipB };
  rig.refs = { hat };
  rig.glowMats = C.glow ? [M.spot] : null;
  return rig;
}

/* ---------------- Poses ---------------- */
const GUARD = { shL: [-0.85, 0, 0.1], elL: [-0.9, 0, 0], haL: [0.95, -0.3, 0], shR: [-0.2, 0, -0.35], elR: [-0.6, 0, 0], haR: [1.1, 0, 0] };
const IDLE = { ...GUARD, spine: [-0.05, 0, 0], head: [-0.05, 0, 0], legL: [-0.1, 0, 0.12], legR: [0.1, 0, -0.12] };
const P = {
  bashWind: { hips: [0, 0.5, 0], chest: [0, 0.5, 0], shL: [-0.5, 0, 0.6], elL: [-1.6, 0, 0], haL: [1.2, -0.5, 0], legL: [0.3, 0, 0], legR: [-0.3, 0, 0], kneeR: [0.4, 0, 0], hy: -0.05 },
  bashHit: { hips: [0.2, -0.4, 0], spine: [0.2, 0, 0], chest: [0.1, -0.4, 0], shL: [-1.5, 0, 0.0], elL: [-0.2, 0, 0], haL: [1.55, 0, 0], shR: [0.3, 0, -0.5], legL: [-0.6, 0, 0], kneeL: [0.6, 0, 0], legR: [0.5, 0, 0], hy: -0.06 },
  plant: { spine: [0.4, 0, 0], chest: [0.2, 0, 0], shR: [-1.2, 0, -0.1], elR: [-0.6, 0, 0], haR: [0.4, 0, 0], shL: [-0.4, 0, 0.4], legL: [-0.6, 0, 0], kneeL: [1.0, 0, 0], legR: [0.4, 0, 0], kneeR: [0.6, 0, 0], hy: -0.12 },
  parry: { hips: [0.1, 0, 0], spine: [0.15, 0, 0], shL: [-1.35, 0.3, -0.2], elL: [-0.6, 0, 0], haL: [1.5, -0.2, 0], shR: [0.2, 0, -0.5], elR: [-1.2, 0, 0], legL: [-0.5, 0, 0.15], kneeL: [0.8, 0, 0], legR: [0.4, 0, -0.15], kneeR: [0.5, 0, 0], hy: -0.1 },
  slashWind: { hips: [0, 0.6, 0], chest: [0, 0.6, 0], shR: [-1.6, -0.9, -0.6], elR: [-0.3, 0, 0], haR: [0.6, 0, 0], shL: [-0.3, 0, 0.6], legL: [-0.3, 0, 0], hy: -0.05 },
  slashHit: { hips: [0.15, -0.6, 0], chest: [0.15, -0.6, 0], shR: [-1.5, 1.0, -0.1], elR: [0, 0, 0], haR: [1.0, 0, 0], shL: [-0.6, 0, 0.5], legL: [-0.6, 0, 0], kneeL: [0.7, 0, 0], legR: [0.5, 0, 0], hy: -0.08 },
  chargeCrouch: { hips: [0.4, 0, 0], spine: [0.4, 0, 0], shL: [-1.4, 0, -0.1], elL: [-0.5, 0, 0], haL: [1.5, 0, 0], shR: [0.4, 0, -0.4], legL: [-0.7, 0, 0], kneeL: [1.2, 0, 0], legR: [0.2, 0, 0], kneeR: [0.9, 0, 0], hy: -0.12 },
  grow: { spine: [-0.3, 0, 0], head: [-0.35, 0, 0], shL: [-0.4, 0, 1.6], elL: [-0.6, 0, 0], shR: [-0.4, 0, -1.6], elR: [-0.6, 0, 0], legL: [0, 0, 0.3], legR: [0, 0, -0.3], hy: 0.05 },
  tuck: { spine: [0.6, 0, 0], chest: [0.4, 0, 0], head: [0.3, 0, 0], shL: [-1.2, 0, -0.3], elL: [-1.2, 0, 0], shR: [-1.2, 0, 0.3], elR: [-1.2, 0, 0], legL: [-1.6, 0, 0], kneeL: [2.0, 0, 0], legR: [-1.6, 0, 0], kneeR: [2.0, 0, 0] },
};

const kit = {
  passive: {
    name: 'Rebond naturel', icon: 'm_passive',
    desc: 'Après une parade réussie, sa chair élastique encaisse : 40 % de résistance à l\'éjection pendant 3 s.',
    params: { resist: 0.3, duration: 2.5 },
  },
  basic: {
    name: 'Coup de bouclier', icon: 'm_basic', tags: ['melee'],
    desc: 'Frappe sèche au bouclier qui repousse l\'adversaire.',
    params: { damage: 5.5, kbBase: 4.2, kbGrowth: 5.5, angle: 20, range: 1.25, arc: 110, startup: 7, active: 4, recovery: 13, cooldown: 0, hitstop: 5 },
    start(f) { f.audio('whoosh', { pitch: 0.9 }); },
    update(f, m, w) {
      if (m.frame === m.p.startup) lunge(f, 3);
      if (m.phase === 's') melee(w, f, m, { element: 'nature', sfx: 'shieldBash' });
    },
    pose(f, m) {
      if (m.phase === 'a') return { pose: mix(GUARD, P.bashWind, easeOut(m.t)), sharp: 24 };
      if (m.phase === 's') return { pose: P.bashHit, sharp: 60 };
      return { pose: mix(P.bashHit, GUARD, easeIn(m.t)), sharp: 14 };
    },
  },
  s1: {
    name: 'Champignon rebondissant', icon: 'm_shroom', tags: ['zone'],
    desc: "Plante un champignon élastique. L'adversaire qui le touche est projeté ; Sire Bolet, lui, s'en sert comme tremplin.",
    params: { damage: 4, kbBase: 6.5, kbGrowth: 3, angle: 52, distance: 1.7, radius: 0.7, duration: 8, maxCount: 2, selfBoost: 8.5, startup: 12, active: 2, recovery: 12, cooldown: 5, hitstop: 4 },
    start(f) { f.audio('spore'); },
    update(f, m, w) {
      if (m.frame === m.p.startup) {
        const d = fwd(f), p = m.p;
        let x = f.pos.x + d.x * p.distance, z = f.pos.z + d.z * p.distance;
        if (!w.insideArena(x, z, 0.3)) { x = f.pos.x + d.x * 0.6; z = f.pos.z + d.z * 0.6; }
        const mine = w.zones.filter((q) => q.kind === 'custom' && q.sub === 'bouncer' && q.owner === f);
        if (mine.length >= p.maxCount) w.killZone(mine[0]);
        w.spawnZone({ kind: 'custom', sub: 'bouncer', owner: f, x, z, radius: p.radius, duration: p.duration, p, update: bouncerUpdate, makeFx: bouncerFx });
        f.audio('boing', { pitch: 0.8 });
        w.vfx.dust(x, z, 0.6);
      }
    },
    pose(f, m) {
      if (m.phase === 'a') return { pose: mix(GUARD, P.plant, easeOut(m.t)), sharp: 18 };
      return { pose: mix(P.plant, GUARD, m.phase === 's' ? 0 : easeIn(m.t)), sharp: 14 };
    },
  },
  s2: {
    name: 'Contre-attaque', icon: 'm_counter', tags: ['counter'],
    desc: "Lève le bouclier : si un coup (hors ultime) le touche pendant la garde, il l'annule et riposte. Renvoie les projectiles.",
    params: { startup: 3, window: 18, recovery: 26, cooldown: 6, minDamage: 8, mult: 1.1, kbBase: 5.8, kbGrowth: 8.5, angle: 30, counterFrames: 16, hitstop: 10 },
    start(f) { f.audio('whoosh', { pitch: 1.4, gain: 0.5 }); },
    total(m) { return m.data.countered ? m.data.cStart + m.p.counterFrames + 14 : m.p.startup + m.p.window + m.p.recovery; },
    update(f, m, w) {
      const p = m.p;
      m.data.parryActive = !m.data.countered && m.frame >= p.startup && m.frame < p.startup + p.window;
      if (m.data.countered) {
        const k = m.frame - m.data.cStart;
        if (k === 5) { f.audio('counter'); f.trail(true); lunge(f, 4); }
        if (k >= 5 && k < 9) {
          const t = f.opp;
          if (t && !m.hitIds.has(t.id) && t.hittable()) {
            const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, d = Math.hypot(dx, dz);
            if (d < 1.7 + t.radius) {
              m.hitIds.add(t.id);
              w.hit(f, t, { damage: Math.max(p.minDamage, m.data.incoming * p.mult), kbBase: p.kbBase, kbGrowth: p.kbGrowth, angle: p.angle, dirX: dx / (d || 1), dirZ: dz / (d || 1), hitstop: p.hitstop, element: 'nature', sfx: 'hitHeavy', strong: true, moveId: 's2' });
            }
          }
        }
        if (k === 10) f.trail(false);
      }
    },
    parry(f, a, h, w) {
      if (h.ult) return false;
      const m = f.move;
      m.data.countered = true; m.data.cStart = m.frame; m.data.incoming = h.damage; m.data.parryActive = false;
      f.invuln = Math.max(f.invuln, m.p.counterFrames + 6);
      const pp = kit.passive.params;
      f.addStatus('souplesse', { amt: pp.resist, t: pp.duration });
      w.vfx.parryFlash(f);
      f.audio('parry');
      a.hitstop = 14; f.hitstop = 8;
      w.shake(0.2, 0.15);
      w.emit('parry', f, a);
      if (h.projectile) {
        // Renvoi du projectile vers son lanceur
        const pr = w.projectiles.find((q) => !q.dead && q.owner === a && Math.hypot(q.x - f.pos.x, q.z - f.pos.z) < 1.6);
        if (pr) w.reflect(pr, f);
      } else {
        // L'attaquant est déséquilibré
        a.interrupt(); a.setState('hitstun'); a.stun = 18; a.vel.set(0, 0, 0);
      }
      f.yaw = Math.atan2(a.pos.x - f.pos.x, a.pos.z - f.pos.z);
      return true;
    },
    pose(f, m) {
      if (m.data.countered) {
        const k = m.frame - m.data.cStart;
        if (k < 5) return { pose: P.slashWind, sharp: 40 };
        if (k < 12) return { pose: P.slashHit, sharp: 60 };
        return { pose: mix(P.slashHit, GUARD, 0.5), sharp: 12 };
      }
      if (m.frame < m.p.startup + m.p.window) return { pose: P.parry, sharp: 40 };
      return { pose: mix(P.parry, GUARD, easeIn((m.frame - m.p.startup - m.p.window) / m.p.recovery)), sharp: 12 };
    },
  },
  s3: {
    name: 'Charge au bouclier', icon: 'm_charge', tags: ['melee', 'strong'],
    desc: 'Fonce bouclier en avant ; insensible aux coups de face pendant la course. Esquive : s\'écarter sur le côté ou frapper de dos.',
    params: { damage: 9, kbBase: 5.4, kbGrowth: 8.5, angle: 18, distance: 5, startup: 10, active: 20, recovery: 20, cooldown: 7, hitstop: 8 },
    start(f) { f.audio('roll', { pitch: 0.7 }); },
    keepMomentum: true,
    update(f, m, w) {
      const p = m.p;
      if (m.phase === 'a') f.friction(30);
      if (m.phase === 's') {
        const d = fwd(f);
        const v = p.distance / (p.active / 60);
        f.vel.x = d.x * v; f.vel.z = d.z * v;
        f.frontArmor = true;
        if (m.frame % 3 === 0) w.vfx.dust(f.pos.x, f.pos.z, 0.4);
        const hit = melee(w, f, m, { range: 0.9, arc: 140, element: 'nature', sfx: 'hitHeavy', strong: true });
        if (hit === 'hit') { m.frame = m.p.startup + m.p.active; f.vel.multiplyScalar(0.2); }
      } else f.frontArmor = false;
      if (m.phase === 'r') f.friction(30);
    },
    end(f) { f.frontArmor = false; },
    pose(f, m) {
      if (m.phase === 'a') return { pose: mix(GUARD, P.chargeCrouch, easeOut(m.t)), sharp: 20 };
      if (m.phase === 's') {
        const ph = m.frame * 0.9;
        return { pose: { ...P.chargeCrouch, legL: [-0.7 - Math.sin(ph) * 0.8, 0, 0], legR: [-0.2 + Math.sin(ph) * 0.8, 0, 0], kneeL: [0.6 + Math.max(0, Math.cos(ph)) * 0.9, 0, 0], kneeR: [0.6 + Math.max(0, -Math.cos(ph)) * 0.9, 0, 0], hy: -0.1 + Math.abs(Math.sin(ph)) * 0.04 }, sharp: 40 };
      }
      return { pose: mix(P.chargeCrouch, GUARD, easeIn(m.t)), sharp: 12 };
    },
  },
  dash: {
    name: 'Roulade élastique', icon: 'm_dash', tags: ['dash'],
    desc: 'Roule en boule et rebondit ; invulnérable pendant presque toute la roulade.',
    params: { distance: 3.9, frames: 16, iframes: 12, cooldown: 1.2 },
    start(f) { f.audio('roll'); },
    end(f) { f.rig.spinX = 0; },
  },
  ult: {
    name: 'Champignon géant', icon: 'm_ult', tags: ['ult', 'strong'],
    desc: "Grandit démesurément, bondit et retombe dans une onde de choc. Esquive : sortir de l'ombre avant l'impact ou rouler au bon moment.",
    params: { scale: 1.9, growFrames: 30, hopFrames: 30, damage: 15, kbBase: 7, kbGrowth: 10, angle: 36, radius: 4.2, recovery: 36, hitstop: 12 },
    start(f, m, w) { f.audio('grow'); w.cinematic(f, 0.5); m.data.base = CHAR_SCALE; },
    total(m) { return m.p.growFrames + m.p.hopFrames + 6 + m.p.recovery; },
    telegraph(f, m) { return { at: () => f.pos, r: m.p.radius, dur: (m.p.growFrames + m.p.hopFrames) / 60 }; },
    update(f, m, w) {
      const p = m.p;
      f.armor = Math.max(f.armor, 2);
      const g = p.growFrames, h = p.hopFrames;
      const base = m.data.base;
      let sc = 1;
      if (m.frame < g) sc = 1 + (p.scale - 1) * easeOutElastic(m.frame / g);
      else if (m.frame < g + h + 6) sc = p.scale;
      else sc = p.scale - (p.scale - 1) * easeOut(clamp((m.frame - g - h - 6) / p.recovery, 0, 1));
      f.rig.root.scale.setScalar(base * sc);
      if (m.frame >= g && m.frame < g + h) {
        const k = (m.frame - g) / h;
        f.pos.y = Math.sin(k * Math.PI) * 2.2;
        if (m.frame === g) { f.audio('boing', { pitch: 0.5 }); w.vfx.dust(f.pos.x, f.pos.z, 1); }
      }
      if (m.frame === g + h) {
        f.pos.y = 0;
        w.vfx.shockwave(f.pos.x, f.pos.z, 'nature', p.radius, 0.4);
        w.vfx.groundSmash(f.pos.x, f.pos.z, 'nature', 1.4);
        f.audio('stomp'); f.audio('ultBlast', { pitch: 1.2, gain: 0.7 });
        w.shake(0.6, 0.45);
        w.flashScreen('#e8ffd8', 0.3);
        f.rig.squash.kick(-6);
        const t = f.opp;
        if (t && t.hittable()) {
          const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z, d = Math.hypot(dx, dz);
          if (d < p.radius + t.radius && t.pos.y < 1.0) {
            const fall = clamp(d / p.radius, 0, 1);
            w.hit(f, t, { damage: lerp(p.damage, p.damage * 0.65, fall), kbBase: p.kbBase, kbGrowth: p.kbGrowth, angle: p.angle, dirX: dx / (d || 1), dirZ: dz / (d || 1), hitstop: p.hitstop, element: 'nature', sfx: 'hitHeavy', ult: true, strong: true, moveId: 'ult' });
          }
        }
      }
    },
    end(f, m) { f.rig.root.scale.setScalar(CHAR_SCALE); },
    pose(f, m) {
      const p = m.p, g = p.growFrames, h = p.hopFrames;
      if (m.frame < g) return { pose: P.grow, sharp: 14 };
      if (m.frame < g + h) return { pose: (m.frame - g) / h < 0.6 ? P.tuck : P.grow, sharp: 20 };
      return { pose: mix(P.plant, GUARD, clamp((m.frame - g - h) / p.recovery, 0, 1)), sharp: 12 };
    },
  },
};

/* ---------- Champignon rebondissant ---------- */
function bouncerUpdate(z, w) {
  z.data.cool = z.data.cool || new Map();
  z.data.squash = (z.data.squash || 0) * 0.85;
  for (const f of w.fighters) {
    if (!f.visible || f.state === 'ko' || f.state === 'respawn') continue;
    const last = z.data.cool.get(f) || -999;
    if (w.frame - last < 60) continue;
    const dx = f.pos.x - z.x, dz = f.pos.z - z.z, d = Math.hypot(dx, dz);
    if (d > z.radius + f.radius * 0.7 || f.pos.y > 1.2) continue;
    const p = z.p;
    if (f === z.owner) {
      // Tremplin : propulse Sire Bolet dans sa direction de course
      if (f.state === 'action') continue;
      z.data.cool.set(f, w.frame);
      const sp = Math.hypot(f.vel.x, f.vel.z);
      const dirX = sp > 0.5 ? f.vel.x / sp : Math.sin(f.yaw), dirZ = sp > 0.5 ? f.vel.z / sp : Math.cos(f.yaw);
      f.interrupt();
      f.vel.x = dirX * p.selfBoost * 0.75; f.vel.z = dirZ * p.selfBoost * 0.75; f.vel.y = p.selfBoost;
      f.airborne = true; f.airDashUsed = false; f.setState('tumble'); f.stun = 0; f.launchK = 0;
      f.rig.squash.kick(4);
      w.audio.play('boing', { pitch: 1.2 });
    } else if (f.hittable()) {
      z.data.cool.set(f, w.frame);
      w.hit(z.owner, f, { damage: p.damage, kbBase: p.kbBase, kbGrowth: p.kbGrowth, angle: p.angle, dirX: dx / (d || 1), dirZ: dz / (d || 1), hitstop: p.hitstop, element: 'nature', sfx: 'boing', moveId: 'bouncer', projectile: true });
    } else continue;
    z.data.squash = 1;
    w.vfx.burst(z.x, 0.6, z.z, { n: 10, speed: 3, life: 0.5, size: 0.2, color: [0xf4ffd6, 0xa8e07a], frame: 6, drag: 3, grav: 3 });
  }
}

function bouncerFx(z, vfx) {
  const C = (SKINS.find((s) => s.id === z.owner.skin) || SKINS[0]).c;
  const g = new THREE.Group();
  const capM = toon(C.cap, { rim: 0.8, emissive: C.glow ? C.cap : 0x000000, emissiveIntensity: C.glow * 0.3 });
  const stemM = toon(0xfff1dc), spotM = toon(C.spot, { emissive: C.glow ? C.spot : 0x000000, emissiveIntensity: C.glow });
  const om = outlineMat(C.outline, 2);
  const stem = new THREE.Mesh(G.lathe([[0.16, 0], [0.2, 0.15], [0.17, 0.35], [0.14, 0.45]], 18, 3, 'bStem'), stemM);
  stem.add(new THREE.Mesh(stem.geometry, om));
  const cap = new THREE.Mesh(G.lathe([[0.02, 0.32], [0.3, 0.28], [0.55, 0.12], [0.62, -0.02], [0.5, -0.06]], 26, 4, 'bCap'), capM);
  cap.position.y = 0.42; cap.add(new THREE.Mesh(cap.geometry, om));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, s = new THREE.Mesh(G.sphere(8), spotM);
    s.position.set(Math.sin(a) * 0.36, 0.62, Math.cos(a) * 0.36); s.scale.set(0.07, 0.03, 0.07); g.add(s);
  }
  const top = new THREE.Mesh(G.sphere(8), spotM); top.position.y = 0.75; top.scale.set(0.09, 0.03, 0.09); g.add(top);
  g.add(stem, cap);
  g.position.set(z.x, 0, z.z);
  stem.castShadow = cap.castShadow = true;
  const a = vfx.anim(g, 0, (k, t) => {
    const left = (z.life - z.t) / 60;
    const pop = easeOutBack(Math.min(1, t / 0.3));
    const sq = z.data.squash || 0;
    const wob = Math.sin(t * 30) * sq * 0.25;
    const s = Math.max(0.01, pop * Math.min(1, left / 0.3)) * (z.radius / 0.62) * 1.1;
    g.scale.set(s * (1 + sq * 0.3 + wob), s * (1 - sq * 0.45 - wob), s * (1 + sq * 0.3 + wob));
  }, () => { capM.dispose(); stemM.dispose(); spotM.dispose(); });
  return { end() { vfx.burst(z.x, 0.5, z.z, { n: 12, speed: 2.5, life: 0.6, size: 0.25, color: [0xf4ffd6, C.spot], frame: [6, 7], drag: 2 }); a.kill = true; }, dispose() { a.kill = true; } };
}

function victoryPose(t) {
  const b = Math.sin(t * 4);
  return { ...IDLE, shR: [-2.9, 0, -0.2], elR: [-0.2, 0, 0], haR: [0.3, 0, 0], shL: [-0.9, 0, 0.1], spine: [-0.1, 0, 0], head: [-0.2, 0.2, 0.1], hy: Math.max(0, b) * 0.08 };
}
function defeatPose(t) {
  return { hips: [0.1, 0, 0], spine: [0.4, 0, 0], head: [0.45, 0, 0.15], shL: [0.3, 0, 0.3], elL: [-0.3, 0, 0], shR: [0.3, 0, -0.3], legL: [-1.5, 0, 0.3], kneeL: [0.4, 0, 0], legR: [-1.5, 0, -0.3], kneeR: [0.4, 0, 0], hy: -0.24 };
}

export default {
  id: 'mushroom',
  name: 'Sire Bolet',
  title: 'Le Chevalier Champignon',
  element: 'nature',
  accent: '#a8e07a',
  tagline: 'Pare, contre et rebondit : un petit chevalier têtu qui punit chaque erreur.',
  role: 'Défense',
  difficulty: 3,
  combo: 'Champignon rebondissant, Coup de bouclier pour y pousser la cible, puis Charge au bouclier à son atterrissage.',
  stats: { speed: 5.4, accel: 54, weight: 0.94, radius: 0.48, height: 1.5, stride: 0.85, turn: 18 },
  style: { stride: 0.85, legSwing: 0.8, knee: 1.0, armSwing: 0.3, bob: 0.06, lean: 0.14, twist: 0.1, breath: 0.45, armOut: 0.1, elbow: 0.5 },
  holdPose: GUARD,
  idlePose: IDLE,
  skins: SKINS,
  build,
  kit,
  victoryPose,
  defeatPose,
  victoryExpr: 'happy',
  dashSpin: true,
  dashPose(p, m) {
    // Roulade : corps groupé
    return { ...P.tuck, hy: 0.05 + Math.sin((m ? m.t : 0) * Math.PI) * 0.15 };
  },
  onFrame(f, dt) {
    if (f.status.souplesse && Math.random() < dt * 10) {
      const p = f.pos;
      f.w.vfx.add.spawn({ x: p.x + rand(-0.4, 0.4), y: p.y + rand(0.2, 1.2), z: p.z + rand(-0.4, 0.4), vy: 0.6, life: 0.8, size: 0.16, color: f.vfxColor().light, frame: 0, drag: 1 });
    }
    if (f.rig.glowMats) for (const m of f.rig.glowMats) m.emissiveIntensity = 0.7 + Math.sin(f.animT * 2.5) * 0.25;
  },
};
