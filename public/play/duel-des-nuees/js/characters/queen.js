// Ysolde, la Reine des Glaces : contrôle du terrain, glissades et éjections au marteau.
import * as THREE from '../three.js';
import { Rig, Face } from '../rig.js';
import * as G from '../geo.js';
import { facePainter } from '../faces.js';
import { fabric, furRing, arm, leg, drawSnowflake } from './common.js';
import { canvasTexture } from '../materials.js';
import { kf, mix } from '../anim.js';
import { easeOut, easeIn, easeOutBack, clamp, lerp } from '../util.js';
import { melee, fwd, lunge } from '../moves.js';

const SKINS = [
  {
    id: 'givre', name: 'Givre royal', unlock: 0,
    c: { hair: 0xf1efff, hairShade: 0xd9d6fb, skin: 0xffe3d4, dress: 0x86b9f2, dressDark: 0x4f78d8, petal: 0xb9e1ff,
      fur: 0xfdfcff, glove: 0x3a3c7a, gold: 0xf1c26a, ice: 0xbfe9ff, iceGlow: 0x5cc4ff, boot: 0xf2f2ff, outline: 0x2b2a5c,
      iris: ['#1c4aa6', '#86dcff'], gem: 0x7fd6ff },
    vfx: { main: 0x9fe4ff, light: 0xeafaff, dark: 0x3f86d6 },
  },
  {
    id: 'aurore', name: 'Aurore boréale', unlock: 1,
    c: { hair: 0xe9fff6, hairShade: 0xb7efe0, skin: 0xffe1d2, dress: 0x6fd6c4, dressDark: 0x7b5bd6, petal: 0xc9fff0,
      fur: 0xfff7fd, glove: 0x46307a, gold: 0xf6d38c, ice: 0xc8fff1, iceGlow: 0x6dffd0, boot: 0xf8f0ff, outline: 0x2c2552,
      iris: ['#5b2fb0', '#7dffd8'], gem: 0xff9ee8 },
    vfx: { main: 0x9effe0, light: 0xf0fff9, dark: 0x8a5cff },
  },
  {
    id: 'nuit', name: "Nuit d'hiver", unlock: 3,
    c: { hair: 0xcfd8ff, hairShade: 0x9aa7e8, skin: 0xf6d9cc, dress: 0x34407e, dressDark: 0x1c2152, petal: 0x6a7bd0,
      fur: 0xe8ecff, glove: 0x1b1d3d, gold: 0xd9e2ff, ice: 0xa9c4ff, iceGlow: 0x7f9dff, boot: 0x2a3168, outline: 0x15163a,
      iris: ['#2a2f8a', '#b4c8ff'], gem: 0xd6e3ff },
    vfx: { main: 0xb4c6ff, light: 0xf2f5ff, dark: 0x4b56c9 },
  },
];

function build(skinId = 'givre') {
  const skin = SKINS.find((s) => s.id === skinId) || SKINS[0];
  const C = skin.c;
  const rig = new Rig({ outline: C.outline });
  const M = {
    skin: rig.mat(C.skin), hair: rig.mat(C.hair, { rim: 0.9 }), hairShade: rig.mat(C.hairShade, { rim: 0.8 }),
    dress: rig.mat(0xffffff, { map: fabric({ base: '#' + C.dress.toString(16).padStart(6, '0'), dark: '#' + C.dressDark.toString(16).padStart(6, '0'), hem: '#ffffff', hemSize: 0.16, motif: 'snow' }) }),
    bodice: rig.mat(C.dressDark), petal: rig.mat(0xffffff, { map: fabric({ base: '#' + C.petal.toString(16).padStart(6, '0'), dark: '#' + C.dress.toString(16).padStart(6, '0'), hem: '#ffffff', hemSize: 0.12, motif: 'snow', count: 2 }) }),
    fur: rig.mat(C.fur, { rim: 0.35 }), glove: rig.mat(C.glove), gold: rig.mat(C.gold, { rim: 1 }), boot: rig.mat(C.boot),
    ice: rig.mat(C.ice, { emissive: C.iceGlow, emissiveIntensity: 0.35, rim: 1.2 }),
    crystal: rig.mat(C.gem, { emissive: C.iceGlow, emissiveIntensity: 0.6, rim: 1.4, flat: true }),
  };

  rig.joint('hips', null, 0, 0.64, 0);
  rig.part('hips', G.sphere(18), M.bodice, { p: [0, 0.02, 0], s: [0.17, 0.13, 0.14] });
  // Jupon et pétales de robe (chaque pétale ondule avec un ressort)
  rig.part('hips', G.lathe([[0.12, 0.06], [0.16, 0.0], [0.22, -0.12], [0.28, -0.24], [0.3, -0.27]], 26, 4, 'qskirt'), M.dress, { p: [0, 0, 0] });
  const petals = [];
  const pa = [-2.2, -1.5, -0.85, 0.85, 1.5, 2.2, Math.PI];
  pa.forEach((a, i) => {
    const j = rig.joint('petal' + i, 'hips', Math.sin(a) * 0.13, 0.02, Math.cos(a) * 0.12);
    j.rotation.order = 'YXZ';
    rig.rest['petal' + i] = [-0.32, a, 0];
    const len = Math.abs(a) > 2 ? 0.52 : 0.38;
    rig.part(j, G.petal(0.15, len, 0.05, 0.1), M.petal, { r: [Math.PI, 0, 0], p: [0, 0.03, 0] });
    petals.push('petal' + i);
    rig.chain(['petal' + i], { gain: 0.035, stiff: 70, damping: 7, wind: 0.04, dir: a, maxAngle: 0.8 });
  });
  leg(rig, 'L', { x: 0.085, thighLen: 0.3, shinLen: 0.3, r: 0.062, thigh: M.boot, shin: M.boot, foot: M.boot, cuff: M.fur, footSize: [0.075, 0.06, 0.13] });
  leg(rig, 'R', { x: 0.085, thighLen: 0.3, shinLen: 0.3, r: 0.062, thigh: M.boot, shin: M.boot, foot: M.boot, cuff: M.fur, footSize: [0.075, 0.06, 0.13] });
  for (const s of ['L', 'R']) rig.part('foot' + s, G.crystal(4, 0.08, 0.03, 0.03), M.crystal, { p: [0, 0.07, 0.07], r: [0.5, 0, 0], outline: false });

  // Buste
  rig.joint('spine', 'hips', 0, 0.07, 0);
  rig.joint('chest', 'spine', 0, 0.14, 0);
  rig.part('chest', G.lathe([[0.1, -0.16], [0.105, -0.08], [0.135, 0.02], [0.145, 0.1], [0.12, 0.17], [0.05, 0.21]], 22, 4, 'qbod'), M.bodice);
  rig.part('chest', G.torus(0.108, 0.022, 24, 8), M.gold, { p: [0, -0.13, 0], r: [Math.PI / 2, 0, 0] });
  rig.part('chest', G.starPrism(6, 0.075, 0.032, 0.03, 0.012), M.crystal, { p: [0, -0.13, 0.115], outline: false });
  furRing(rig, 'chest', M.fur, { r: 0.15, y: 0.15, count: 11, size: 0.075, back: 1.35 });
  rig.part('chest', G.crystal(5, 0.07, 0.025, 0.03), M.crystal, { p: [0, 0.05, 0.14], r: [0.2, 0, Math.PI], outline: false });

  // Bras
  arm(rig, 'L', 'chest', { x: 0.17, y: 0.12, upper: M.skin, fore: M.glove, hand: M.glove, sleeve: M.fur, cuff: M.fur, upperLen: 0.2, foreLen: 0.19, r: 0.043, handSize: 0.058, restZ: 0.14 });
  arm(rig, 'R', 'chest', { x: 0.17, y: 0.12, upper: M.skin, fore: M.glove, hand: M.glove, sleeve: M.fur, cuff: M.fur, upperLen: 0.2, foreLen: 0.19, r: 0.043, handSize: 0.058, restZ: 0.14 });

  // Marteau de givre (tenu main droite, manche dans l'axe -Y de la main)
  const wpn = rig.joint('weapon', 'haR', 0, -0.05, 0);
  rig.part(wpn, G.cyl(0.028, 0.032, 0.95, 12), rig.mat(0x5d6fb8), { p: [0, -0.38, 0] });
  for (const yy of [0.04, -0.32, -0.78]) rig.part(wpn, G.cyl(0.042, 0.042, 0.05, 14), M.gold, { p: [0, yy, 0] });
  rig.part(wpn, G.crystal(6, 0.14, 0.045, 0.05), M.crystal, { p: [0, 0.12, 0], outline: false });
  const head = rig.joint('hammer', wpn, 0, -0.9, 0);
  // Tête en tonnelet de glace bleu profond, faces de frappe en cristal clair, cerclages dorés
  const hh = rig.part(head, G.cyl(0.19, 0.19, 0.44, 20), rig.mat(C.dressDark, { rim: 0.9, emissive: C.iceGlow, emissiveIntensity: 0.12 }), { r: [Math.PI / 2, 0, 0] });
  for (const sz of [1, -1]) {
    rig.part(head, G.cyl(0.16, 0.215, 0.13, 8), M.ice, { p: [0, 0, sz * 0.28], r: [sz * Math.PI / 2, 0, 0] });
    rig.part(head, G.torus(0.2, 0.032, 22, 8), M.gold, { p: [0, 0, sz * 0.2], outline: false });
  }
  for (const sx of [1, -1]) rig.part(head, G.starPrism(6, 0.1, 0.04, 0.03, 0.012), rig.mat(0xffffff, { emissive: C.iceGlow, emissiveIntensity: 0.6 }), { p: [sx * 0.19, 0, 0], r: [0, Math.PI / 2, 0], outline: false });
  rig.part(head, G.sphere(14), M.fur, { p: [0, 0.175, 0.0], s: [0.12, 0.045, 0.2] }); // neige sur le dessus
  rig.part(head, G.crystal(5, 0.16, 0.05, 0.06), M.crystal, { p: [0.05, 0.2, -0.12], r: [0.3, 0, 0.2], outline: false });
  rig.marker('trailA', wpn, 0, -0.62, 0);
  rig.marker('trailB', wpn, 0, -1.3, 0);
  rig.marker('impact', head, 0, 0, 0.3);

  // Cou et tête
  rig.joint('neck', 'chest', 0, 0.2, 0);
  rig.part('neck', G.cyl(0.045, 0.05, 0.1, 10), M.skin, { p: [0, 0.03, 0] });
  rig.joint('head', 'neck', 0, 0.07, 0);
  const headR = 0.33;
  const headMesh = rig.part('head', G.sphere(28), M.skin, { p: [0, 0.29, 0.01], s: [1, 0.95, 0.96] });
  headMesh.scale.multiplyScalar(headR);
  // Oreilles elfiques
  for (const s of [1, -1]) {
    rig.part('head', G.cone(0.06, 0.2, 10), M.skin, { p: [s * 0.32, 0.27, -0.02], r: [0.3, 0, -s * 1.15], s: [1, 1, 0.5] });
  }
  // Cheveux : calotte, frange, mèches, bun, longue chevelure
  rig.part('head', G.sphere(24), M.hair, { p: [0, 0.33, -0.05], s: [0.355, 0.35, 0.34] });
  // Frange : calotte avant + mèches en pétales qui encadrent le front
  rig.part('head', G.sphere(24), M.hair, { p: [0, 0.44, 0.03], s: [0.345, 0.17, 0.33] });
  const bangs = [[-0.75, 0.2], [-0.38, 0.24], [0.0, 0.2], [0.36, 0.25], [0.72, 0.2]];
  bangs.forEach(([phi, len], i) => {
    const R = 0.36, th = 0.78;
    const x = Math.sin(phi) * Math.sin(th) * R, z = Math.cos(phi) * Math.sin(th) * R, y = 0.29 + Math.cos(th) * R;
    const m = rig.part('head', G.petal(0.085, len, 0.04, 0.35), i % 2 ? M.hairShade : M.hair, { p: [x, y + 0.04, z] });
    m.rotation.order = 'YXZ';
    m.rotation.set(Math.PI - 0.75, phi, (i - 2) * 0.12);
  });
  for (const s of [1, -1]) {
    rig.part('head', G.taperTube([[s * 0.26, 0.42, 0.08], [s * 0.33, 0.18, 0.1], [s * 0.3, -0.04, 0.06], [s * 0.34, -0.2, 0.0]], 0.06, 0.025, 20, 8, 'qlock' + s), M.hair);
  }
  rig.part('head', G.sphere(16), M.hair, { p: [0, 0.63, -0.08], s: [0.13, 0.11, 0.12] });
  rig.part('head', G.torus(0.09, 0.025, 16, 8), M.hairShade, { p: [0, 0.6, -0.08], r: [Math.PI / 2 - 0.3, 0, 0] });
  // Masse de cheveux sur la nuque
  rig.part('head', G.sphere(22), M.hair, { p: [0, 0.2, -0.13], s: [0.33, 0.36, 0.25] });
  // Longue chevelure ondulante : rubans aplatis enchaînés (ressorts)
  const hairNames = ['hairA', 'hairB', 'hairC', 'hairD'];
  const hw_ = [0.27, 0.25, 0.21, 0.15];
  let parent = 'head';
  hairNames.forEach((n, i) => {
    const j = rig.joint(n, parent, 0, i === 0 ? 0.12 : -0.27, i === 0 ? -0.22 : -0.01, i === 0 ? 0.28 : 0.1);
    const w_ = hw_[i];
    rig.part(j, G.petal(w_, 0.36, 0.06, -0.1), i % 2 ? M.hairShade : M.hair, { r: [Math.PI, 0, 0], p: [0, 0.04, 0] });
    rig.part(j, G.petal(w_ * 0.55, 0.32, 0.08, 0.15), i % 2 ? M.hair : M.hairShade, { r: [Math.PI, 0, 0.32], p: [w_ * 0.6, 0.02, 0.02] });
    rig.part(j, G.petal(w_ * 0.55, 0.32, 0.08, 0.15), i % 2 ? M.hair : M.hairShade, { r: [Math.PI, 0, -0.32], p: [-w_ * 0.6, 0.02, 0.02] });
    parent = n;
  });
  rig.chain(hairNames, { gain: 0.045, stiff: 55, damping: 6, wind: 0.05, maxAngle: 0.9 });

  // Couronne de glace
  const crown = rig.joint('crown', 'head', 0, 0.6, 0.0, -0.3, 0, 0);
  rig.part(crown, G.torus(0.2, 0.024, 28, 8), M.gold, { r: [Math.PI / 2, 0, 0] });
  const spikes = [[0, 0.34, 0.05], [0.55, 0.2, 0.04], [-0.55, 0.2, 0.04], [1.05, 0.13, 0.035], [-1.05, 0.13, 0.035]];
  spikes.forEach(([a, h, r]) => {
    rig.part(crown, G.crystal(6, h, r, h * 0.35), M.crystal, { p: [Math.sin(a) * 0.2, h * 0.45, Math.cos(a) * 0.2], r: [Math.cos(a) * 0.2, 0, -Math.sin(a) * 0.25] });
  });
  rig.part(crown, G.octa(), M.crystal, { p: [0, 0.03, 0.215], s: [0.04, 0.05, 0.03], outline: false });
  // Boucles d'oreilles
  for (const s of ['L', 'R']) {
    const sx = s === 'L' ? 1 : -1;
    const ej = rig.joint('ear' + s, 'head', sx * 0.3, 0.16, 0.0);
    rig.part(ej, G.crystal(4, 0.09, 0.03, 0.03), M.crystal, { p: [0, -0.06, 0], outline: false });
    rig.chain(['ear' + s], { gain: 0.08, stiff: 120, damping: 6, wind: 0.02 });
  }

  // Visage
  const face = new Face(headMesh, 1, facePainter({
    iris: C.iris, line: '#2a2350', eyeW: 40, eyeH: 50, eyeY: 142, eyeX: 45, lashes: true, brow: '#9a94c8', browW: 4.5, mouthY: 198,
    extra: (g, w, h, expr, cx) => {
      // Petit tatouage de givre sur le front
      g.strokeStyle = 'rgba(120,180,255,0.7)'; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(cx, 62); g.lineTo(cx, 84); g.moveTo(cx - 7, 72); g.lineTo(cx + 7, 72); g.stroke();
    },
  }), { phiLen: 2.0, thetaStart: 0.95, thetaLen: 1.4 });
  rig.face = face;
  face.warm(['neutral', 'blink', 'focus', 'attack', 'hurt', 'happy', 'ko', 'smug', 'sad']);

  rig.trail = { a: rig.markers.trailA, b: rig.markers.trailB };
  rig.glowMats = [M.ice, M.crystal];
  rig.refs = { hammerHead: hh, weapon: wpn };
  return rig;
}

/* ---------------- Poses ---------------- */
// Marteau tenu bas, tête traînant derrière (déplacements) ; appuyée dessus à l'arrêt
const HOLD = { shR: [0.15, 0, -0.12], elR: [-0.2, 0, 0], haR: [0.85, 0, 0], shL: [0.05, 0, 0.05], elL: [-0.25, 0, 0] };
const LEAN = { shR: [-0.75, 0, 0.42], elR: [-0.55, 0, 0], haR: [1.25, 0, 0], shL: [-0.75, 0, -0.38], elL: [-0.65, 0, 0], haL: [0.4, 0, 0], spine: [0.08, 0, 0], head: [0.05, 0, 0] };

const P = {
  swingA_wind: { hips: [0, -0.4, 0], spine: [0, -0.5, 0], chest: [0.05, -0.5, 0], head: [0, 0.6, 0], shR: [-1.5, -0.9, -0.4], elR: [-0.4, 0, 0], haR: [0.3, 0, 0], shL: [-0.6, 0, 0.6], legL: [-0.35, 0, 0], kneeL: [0.4, 0, 0], legR: [0.3, 0, 0], hy: -0.06 },
  swingA_hit: { hips: [0.1, 0.45, 0], spine: [0.1, 0.55, 0], chest: [0.1, 0.4, 0], head: [0, -0.5, 0], shR: [-1.5, 1.1, -0.2], elR: [-0.1, 0, 0], haR: [0.2, 0, 0], shL: [0.4, 0, 0.5], legL: [-0.5, 0, 0], kneeL: [0.5, 0, 0], legR: [0.35, 0, 0], hy: -0.08 },
  swingB_wind: { hips: [0, 0.4, 0], spine: [0, 0.5, 0], chest: [0.05, 0.5, 0], head: [0, -0.5, 0], shR: [-1.6, 1.2, -0.3], elR: [-0.6, 0, 0], haR: [0.4, 0, 0], shL: [0.2, 0, 0.5], legR: [-0.35, 0, 0], kneeR: [0.4, 0, 0], legL: [0.3, 0, 0], hy: -0.06 },
  swingB_hit: { hips: [0.1, -0.45, 0], spine: [0.1, -0.55, 0], chest: [0.1, -0.4, 0], head: [0, 0.4, 0], shR: [-1.45, -0.8, -0.4], elR: [-0.1, 0, 0], haR: [0.15, 0, 0], shL: [-0.5, 0, 0.6], legR: [-0.5, 0, 0], kneeR: [0.5, 0, 0], legL: [0.35, 0, 0], hy: -0.08 },
  overhead: { hips: [-0.15, 0, 0], spine: [-0.3, 0, 0], chest: [-0.25, 0, 0], neck: [0.1, 0, 0], head: [0.15, 0, 0], shR: [-3.0, 0, 0.15], elR: [-0.5, 0, 0], haR: [-0.4, 0, 0], shL: [-2.6, 0, -0.25], elL: [-0.6, 0, 0], legL: [-0.3, 0, 0.1], legR: [0.3, 0, -0.1], kneeL: [0.25, 0, 0], hy: 0.02 },
  smash: { hips: [0.45, 0, 0], spine: [0.45, 0, 0], chest: [0.3, 0, 0], neck: [-0.3, 0, 0], head: [-0.3, 0, 0], shR: [-1.1, 0, 0.15], elR: [-0.05, 0, 0], haR: [0.2, 0, 0], shL: [-1.05, 0, -0.2], elL: [-0.2, 0, 0], legL: [-0.7, 0, 0.1], kneeL: [0.9, 0, 0], legR: [0.55, 0, -0.1], kneeR: [0.3, 0, 0], hy: -0.17 },
  tap_wind: { spine: [-0.15, 0, 0], chest: [-0.1, 0, 0], shR: [-2.2, 0, 0.3], elR: [-0.4, 0, 0], haR: [0.6, 0, 0], shL: [-0.4, 0, 0.6], hy: 0.04 },
  tap_hit: { spine: [0.3, 0, 0], chest: [0.15, 0, 0], shR: [-0.9, 0, 0.2], elR: [-0.2, 0, 0], haR: [0.9, 0, 0], shL: [0.3, 0, 0.8], legL: [-0.3, 0, 0], kneeL: [0.4, 0, 0], hy: -0.08 },
  bat_wind: { hips: [0, -0.7, 0], spine: [0.1, -0.6, 0], chest: [0.1, -0.4, 0], head: [0, 0.9, 0], shR: [-1.0, -1.2, -0.5], elR: [-0.3, 0, 0], haR: [0.5, 0, 0], shL: [-1.0, -0.9, 0.3], elL: [-0.4, 0, 0], legR: [0.4, 0, 0], legL: [-0.3, 0, 0], kneeL: [0.4, 0, 0], hy: -0.08 },
  bat_hit: { hips: [0.1, 0.6, 0], spine: [0.15, 0.6, 0], chest: [0.1, 0.4, 0], head: [0, -0.4, 0], shR: [-1.2, 0.8, -0.2], elR: [-0.05, 0, 0], haR: [0.9, 0, 0], shL: [-1.2, 0.6, 0.3], elL: [-0.3, 0, 0], legL: [-0.55, 0, 0], kneeL: [0.6, 0, 0], legR: [0.3, 0, 0], hy: -0.1 },
  ultRaise: { spine: [-0.35, 0, 0], chest: [-0.25, 0, 0], head: [-0.35, 0, 0], neck: [-0.1, 0, 0], shR: [-3.05, 0, 0.05], elR: [-0.1, 0, 0], haR: [0, 0, 0], shL: [-0.3, 0, 1.4], elL: [-0.2, 0, 0], legL: [0, 0, 0.12], legR: [0, 0, -0.12], hy: 0.06 },
  ultSlam: { hips: [0.5, 0, 0], spine: [0.5, 0, 0], chest: [0.3, 0, 0], head: [-0.4, 0, 0], shR: [-1.0, 0, 0.1], elR: [0, 0, 0], haR: [0.5, 0, 0], shL: [-0.8, 0, 0.9], legL: [-0.8, 0, 0.2], kneeL: [1.1, 0, 0], legR: [0.6, 0, -0.2], kneeR: [0.4, 0, 0], hy: -0.22 },
};

/* ---------------- Kit ---------------- */
const kit = {
  passive: {
    name: 'Patineuse', icon: 'q_passive',
    desc: 'Garde le contrôle sur la glace : elle y accélère et y freine normalement, et y gagne 15 % de vitesse.',
    params: { iceSpeedBonus: 0.15, iceGrip: 1 },
  },
  basic: {
    name: 'Marteau de givre', icon: 'q_basic', tags: ['melee'],
    desc: 'Frappe directionnelle en arc, alternant les côtés. Léger recul.',
    params: { damage: 6.5, kbBase: 3.6, kbGrowth: 5.5, angle: 16, range: 1.45, arc: 150, startup: 7, active: 4, recovery: 13, cooldown: 0, selfPush: 2.2, hitstop: 5 },
    start(f, m) { m.data.alt = (f.memo.swingAlt = !f.memo.swingAlt); f.audio('whoosh', { pitch: 1.1 }); },
    update(f, m, w) {
      if (m.phase === 's') melee(w, f, m, { range: m.p.range, arc: m.p.arc, element: 'ice', sfx: 'hitIce', dirMode: 'fwd' });
      if (m.frame === m.p.startup) { lunge(f, 2.6); f.trail(true); }
      if (m.frame === m.p.startup + m.p.active) { f.trail(false); lunge(f, -m.p.selfPush); }
    },
    pose(f, m) {
      const a = m.data.alt;
      const W = a ? P.swingA_wind : P.swingB_wind, H = a ? P.swingA_hit : P.swingB_hit;
      if (m.phase === 'a') return { pose: mix(HOLD, W, easeOut(m.t)), sharp: 22 };
      if (m.phase === 's') return { pose: H, sharp: 55 };
      return { pose: mix(H, HOLD, easeIn(m.t) * 0.7), sharp: 12 };
    },
  },
  s1: {
    name: 'Bloc de glace', icon: 'q_block', tags: ['projectile'],
    desc: "Façonne un bloc de glace et l'envoie d'un coup de marteau. Il se brise au contact et ralentit la cible.",
    params: { damage: 8, kbBase: 4.2, kbGrowth: 7, angle: 14, speed: 13, range: 9, startup: 15, active: 2, recovery: 14, cooldown: 3.5, slow: 0.35, slowDuration: 1.2, hitstop: 6 },
    start(f, m, w) {
      f.audio('iceForm');
      const d = fwd(f);
      m.data.block = w.vfx.iceBlockPreview(f, d);
    },
    update(f, m, w) {
      if (m.frame === m.p.startup) {
        f.trail(true);
        if (m.data.block) m.data.block.remove();
        const d = fwd(f);
        w.spawnProjectile({
          owner: f, kind: 'iceBlock', x: f.pos.x + d.x * 0.9, y: 0.45, z: f.pos.z + d.z * 0.9,
          vx: d.x * m.p.speed, vz: d.z * m.p.speed, radius: 0.42, range: m.p.range, move: m,
          hit: { damage: m.p.damage, kbBase: m.p.kbBase, kbGrowth: m.p.kbGrowth, angle: m.p.angle, hitstop: m.p.hitstop, element: 'ice', sfx: 'shatter', status: { slow: m.p.slow, dur: m.p.slowDuration } },
        });
        f.audio('hammerHit', { pitch: 1.3, gain: 0.7 });
        w.shake(0.12, 0.12);
      }
      if (m.frame === m.p.startup + 4) f.trail(false);
    },
    pose(f, m) {
      if (m.phase === 'a') return { pose: mix(HOLD, P.bat_wind, easeOut(Math.min(1, m.t * 1.4))), sharp: 20 };
      if (m.phase === 's') return { pose: P.bat_hit, sharp: 60 };
      return { pose: mix(P.bat_hit, HOLD, easeIn(m.t) * 0.8), sharp: 12 };
    },
  },
  s2: {
    name: 'Patinoire', icon: 'q_rink', tags: ['zone'],
    desc: "Fait geler le sol devant elle : l'adversaire y perd son adhérence et glisse plus loin après chaque impact.",
    params: { radius: 2.3, distance: 2.4, duration: 5.5, startup: 14, active: 2, recovery: 14, cooldown: 10, enemyAccel: 0.35 },
    start(f) { f.audio('chime', { pitch: 0.9 }); },
    update(f, m, w) {
      if (m.frame === m.p.startup) {
        const d = fwd(f);
        const x = f.pos.x + d.x * m.p.distance, z = f.pos.z + d.z * m.p.distance;
        w.spawnZone({ kind: 'ice', owner: f, x, z, radius: m.p.radius, duration: m.p.duration, enemyAccel: m.p.enemyAccel });
        f.audio('freeze');
        w.shake(0.1, 0.15);
      }
    },
    pose(f, m) {
      if (m.phase === 'a') return { pose: mix(HOLD, P.tap_wind, easeOut(m.t)), sharp: 18 };
      if (m.phase === 's') return { pose: P.tap_hit, sharp: 50 };
      return { pose: mix(P.tap_hit, HOLD, easeIn(m.t)), sharp: 10 };
    },
  },
  s3: {
    name: 'Frappe royale', icon: 'q_royal', tags: ['melee', 'charge', 'strong'],
    desc: "Maintenir pour charger, relâcher pour abattre le marteau. Spécialisée dans l'éjection. Esquive : s'éloigner ou glisser pendant la charge.",
    params: { damage: 12, chargeDamage: 7, kbBase: 5.6, kbGrowth: 12, chargeKb: 3.5, angle: 34, range: 1.65, radius: 1.05, maxCharge: 55, startup: 16, active: 4, recovery: 28, cooldown: 6, hitstop: 10, moveWhileCharging: 0.2 },
    start(f, m) { m.data.charge = 0; m.data.charging = true; f.audio('chargeStart'); },
    hold(f, m, held) {
      // Phase de charge : la frappe démarre quand on relâche (ou au maximum)
      if (m.data.charging) {
        if (held && m.data.charge < m.p.maxCharge) {
          m.data.charge++;
          m.freeze = true;
          return;
        }
        m.data.charging = false;
        m.freeze = false;
      }
    },
    update(f, m, w) {
      const c = clamp(m.data.charge / m.p.maxCharge, 0, 1);
      if (m.data.charging) {
        f.chargeGlow = c;
        if (m.data.charge % 6 === 0) w.vfx.chargeSpark(f, 'ice', c);
        return;
      }
      if (m.frame === m.p.startup - 3) f.audio('whooshBig');
      if (m.frame === m.p.startup) f.trail(true);
      if (m.phase === 's') {
        const d = fwd(f);
        const hit = melee(w, f, m, {
          range: m.p.range, arc: 110, element: 'ice', sfx: 'hitHeavy',
          damage: m.p.damage + m.p.chargeDamage * c, kbBase: m.p.kbBase + m.p.chargeKb * c * 0.6, kbGrowth: m.p.kbGrowth + m.p.chargeKb * c,
          hitstop: m.p.hitstop + c * 4, shake: 0.35 + c * 0.25, strong: true,
        });
        if (m.frame === m.p.startup) {
          const ix = f.pos.x + d.x * 1.5, iz = f.pos.z + d.z * 1.5;
          w.vfx.groundSmash(ix, iz, 'ice', 1 + c * 0.6);
          w.shake(hit ? 0 : 0.18 + c * 0.15, 0.2);
          f.audio('hammerGround', { gain: 0.8 + c * 0.3 });
        }
      }
      if (m.frame === m.p.startup + m.p.active) { f.trail(false); f.chargeGlow = 0; }
    },
    end(f) { f.chargeGlow = 0; },
    pose(f, m) {
      if (m.data.charging) {
        const c = clamp(m.data.charge / m.p.maxCharge, 0, 1);
        const shake = Math.sin(m.frame * 1.7) * 0.03 * c;
        const p = mix(P.overhead, { ...P.overhead, spine: [-0.42, 0, shake], chest: [-0.32, 0, 0], hy: -0.04 }, c);
        return { pose: p, sharp: 14 };
      }
      if (m.phase === 'a') return { pose: P.overhead, sharp: 16 };
      if (m.phase === 's') return { pose: P.smash, sharp: 70 };
      return { pose: mix(P.smash, HOLD, easeIn(m.t) * 0.85), sharp: 9 };
    },
  },
  dash: {
    name: 'Glissade royale', icon: 'q_dash', tags: ['dash'],
    desc: "Glisse rapidement en laissant une traînée de glace. Invulnérable au début de la glissade.",
    params: { distance: 4.3, frames: 14, iframes: 9, cooldown: 1.3, trailDuration: 2.4, trailRadius: 0.62 },
    onDash(f, m, w) {
      if (m.frame % 3 === 0 && !f.airborne) w.spawnZone({ kind: 'ice', owner: f, x: f.pos.x, z: f.pos.z, radius: m.p.trailRadius, duration: m.p.trailDuration, small: true, enemyAccel: 0.5 });
    },
  },
  ult: {
    name: 'Zéro absolu', icon: 'q_ult', tags: ['ult', 'strong'],
    desc: "Gèle une grande partie de l'arène puis libère une onde de choc glaciale. Esquive : la glissade traverse l'onde.",
    params: { damage: 15, edgeDamage: 9, kbBase: 6.5, kbGrowth: 9.5, angle: 28, radius: 6.2, iceRadius: 5.6, iceDuration: 6.5, startup: 52, waveFrames: 26, recovery: 30, hitstop: 12 },
    start(f, m, w) {
      f.audio('ultCharge');
      w.vfx.ultSigil(f, 'ice', m.p.startup / 60);
      w.cinematic(f, 0.55);
    },
    update(f, m, w) {
      if (m.frame === 12) {
        w.spawnZone({ kind: 'ice', owner: f, x: f.pos.x, z: f.pos.z, radius: m.p.iceRadius, duration: m.p.iceDuration, big: true, enemyAccel: 0.35 });
        f.audio('freeze', { gain: 1.2 });
      }
      if (m.frame === m.p.startup) {
        m.data.wave = w.vfx.shockwave(f.pos.x, f.pos.z, 'ice', m.p.radius, m.p.waveFrames / 60);
        f.audio('ultBlast');
        w.shake(0.55, 0.45);
        w.flashScreen('#d8f4ff', 0.35);
      }
      if (m.frame >= m.p.startup && m.frame < m.p.startup + m.p.waveFrames) {
        const k = (m.frame - m.p.startup + 1) / m.p.waveFrames;
        const R = m.p.radius * easeOut(k);
        const t = f.opp;
        if (t && !m.hitIds.has(t.id)) {
          const dx = t.pos.x - f.pos.x, dz = t.pos.z - f.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist <= R + t.radius && dist >= R - 1.2 && t.pos.y < 1.2) {
            m.hitIds.add(t.id);
            const fall = clamp(dist / m.p.radius, 0, 1);
            w.hit(f, t, {
              damage: lerp(m.p.damage, m.p.edgeDamage, fall), kbBase: m.p.kbBase, kbGrowth: m.p.kbGrowth, angle: m.p.angle,
              dirX: dx / (dist || 1), dirZ: dz / (dist || 1), hitstop: m.p.hitstop, element: 'ice', sfx: 'hitHeavy', shake: 0.5, strong: true, ult: true, moveId: 'ult',
            });
          }
        }
      }
    },
    total(m) { return m.p.startup + m.p.waveFrames + m.p.recovery; },
    pose(f, m) {
      if (m.frame < m.p.startup) {
        const t = m.frame / m.p.startup;
        return { pose: mix(P.ultRaise, { ...P.ultRaise, spine: [-0.45, 0, 0], hy: 0.12 }, t), sharp: 10 };
      }
      if (m.frame < m.p.startup + 10) return { pose: P.ultSlam, sharp: 60 };
      return { pose: mix(P.ultSlam, HOLD, easeIn(clamp((m.frame - m.p.startup - 10) / (m.p.waveFrames + m.p.recovery - 10), 0, 1))), sharp: 8 };
    },
  },
};

function victoryPose(t) {
  const b = Math.sin(t * 3);
  return { ...HOLD, shL: [-0.2, 0, 1.0 + b * 0.1], elL: [-1.6, 0, 0], haL: [-0.3, 0, 0], spine: [-0.1, 0.25, 0], head: [-0.1, -0.3, 0.12], hips: [0, 0.2, 0], legL: [-0.1, 0, 0.1], legR: [0.1, 0, -0.08], hy: b * 0.01 };
}
function defeatPose(t) {
  return { hips: [0.2, 0, 0], spine: [0.45, 0, 0], chest: [0.2, 0, 0], neck: [0.3, 0, 0], head: [0.35, 0, 0.1], shR: [0.1, 0, -0.1], elR: [-0.4, 0, 0], haR: [0.2, 0, 0], shL: [0.2, 0, 0.1], legL: [-1.4, 0, 0.2], kneeL: [2.2, 0, 0], legR: [-1.3, 0, -0.2], kneeR: [2.2, 0, 0], hy: -0.32 + Math.sin(t * 2) * 0.005 };
}

export default {
  id: 'queen',
  name: 'Ysolde',
  title: 'La Reine des Glaces',
  element: 'ice',
  accent: '#8fd8ff',
  tagline: 'Contrôle le terrain, fait glisser ses ennemis et les repousse avec la puissance du givre.',
  role: 'Contrôle',
  difficulty: 2,
  combo: 'Patinoire, puis Bloc de glace sur la cible qui glisse, puis Frappe royale chargée.',
  stats: { speed: 5.1, accel: 46, weight: 1.0, radius: 0.42, height: 1.75, stride: 1.25, turn: 16 },
  style: { stride: 1.25, legSwing: 0.62, knee: 0.85, armSwing: 0.35, bob: 0.045, lean: 0.12, twist: 0.12, breath: 0.32, armOut: 0.08, elbow: 0.6 },
  holdPose: HOLD,
  idlePose: LEAN,
  skins: SKINS,
  build,
  kit,
  victoryPose,
  defeatPose,
  victoryExpr: 'happy',
};
