// Le personnage : une marionnette dessinée au trait, entièrement procédurale. Squelette minimal (bassin, buste, tête,
// mains et pieds en cinématique inverse), poses mélangées par angles, et une vie propre : respiration, clignements,
// petits changements de posture, mèche qui suit les mouvements de la tête. Sa « chaleur » intérieure (jamais affichée)
// ouvre peu à peu sa posture, son regard et son sourire.
import { stroke, fill, blob, grain, NIGHT, INK, BODY, ink } from './ink.js';
import { drawHand, cuff, mixPose, HAND_POSES, SKIN, fingerTrail } from './hand.js';
import { TAU, clamp, lerp, rand, noise2, easeInOut } from './util.js';
import { G } from './engine.js';

const L = { torso: 62, neck: 37, ua: 31, fa: 30, th: 42, sh: 40, r: 25 };
const PI = Math.PI;
export const POSES = {
  lie: { ta: PI + 0.04, na: 0, ht: 0, ha: [-30, 4], hb: [-20, 8], fa: [70, 2], fb: [74, 6], look: 0, legs: 0, arms: 0 },
  sitBed: { ta: -PI / 2 + 0.1, na: 0.06, ht: 0.04, ha: [28, -4], hb: [40, 0], fa: [70, 2], fb: [74, 6], look: 0.3, legs: 0, arms: 1 },
  hug: { ta: -PI / 2 + 0.3, na: 0.28, ht: 0.12, ha: [40, -28], hb: [46, -24], fa: [46, 8], fb: [55, 10], look: 0.45, legs: 1, arms: 1 },
  hold: { ta: -PI / 2 + 0.2, na: 0.42, ht: 0.18, ha: [42, -30], hb: [52, -27], fa: [46, 8], fb: [55, 10], look: 0.55, legs: 1, arms: 1 },
  table: { ta: -PI / 2 + 0.08, na: 0.1, ht: 0.04, ha: [50, -54], hb: [60, -52], fa: [40, 64], fb: [50, 66], look: 0.5, legs: 1, arms: 1 },
  sip: { ta: -PI / 2 + 0.02, na: 0.2, ht: 0.12, ha: [30, -82], hb: [40, -80], fa: [40, 64], fb: [50, 66], look: 0.55, legs: 1, arms: 1 },
};
const KEYS = ['ta', 'na', 'ht', 'look', 'legs', 'arms']; const PTS = ['ha', 'hb', 'fa', 'fb'];
const clone = (p) => ({ ...p, ha: [...p.ha], hb: [...p.hb], fa: [...p.fa], fb: [...p.fb] });

/** Articulation à deux segments : renvoie le coude (ou le genou). */
function ik(rx, ry, tx, ty, a, b, bend) {
  const dx = tx - rx, dy = ty - ry; const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.5, a + b - 0.5); const th = Math.atan2(dy, dx);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)); return [rx + Math.cos(th + bend * al) * a, ry + Math.sin(th + bend * al) * a];
}
/** Spline passant par les articulations, échantillonnée. */
function spline(P, n = 8) {
  const out = []; const m = P.length;
  for (let s = 0; s < m - 1; s++) { const p0 = P[Math.max(0, s - 1)], p1 = P[s], p2 = P[s + 1], p3 = P[Math.min(m - 1, s + 2)];
    for (let k = s ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
  return out;
}
// Couleurs du personnage (pull indigo prune, pantalon nuit, chaussettes gris chaud, cheveux brun prune).
export const LOOK = { sweater: '#2a2450', sweaterDark: '#221d43', pants: '#1c1a3c', sock: '#7a6a6c', hair: '#2e2033', hairHi: '#7d5c62', line: '#a8604f', eye: '#2b1b24', lip: '#b85d5d' };

/** Membre en tube (manche, jambe de pantalon, queue) : aplat grainé et contour de craie. */
export function tube(ctx, joints, w0, w1, seed = 0, o = {}) {
  const S = spline(joints); const n = S.length; const Lft = [], Rgt = [];
  for (let i = 0; i < n; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const u = i / (n - 1); const w = (lerp(w0, w1, u) * (1 + (o.bag || 0) * Math.sin(u * PI))) / 2;
    Lft.push(S[i][0] + nx * w, S[i][1] + ny * w); Rgt.push(S[i][0] - nx * w, S[i][1] - ny * w); }
  const e = S[n - 1], p = S[n - 2]; const ang = Math.atan2(e[1] - p[1], e[0] - p[0]); const cap = []; const capK = o.flat ? 0.25 : 1; for (let k = 0; k <= 6; k++) { const a = ang + PI / 2 - (k / 6) * PI; cap.push(e[0] + Math.cos(ang) * Math.cos(a - ang) * w1 / 2 * capK + Math.cos(a) * 0, e[1] + Math.sin(ang) * Math.cos(a - ang) * w1 / 2 * capK); cap[cap.length - 2] += -Math.sin(ang) * Math.sin(a - ang) * w1 / 2; cap[cap.length - 1] += Math.cos(ang) * Math.sin(a - ang) * w1 / 2; }
  const rev = []; for (let i = Rgt.length - 2; i >= 0; i -= 2) rev.push(Rgt[i], Rgt[i + 1]);
  const outline = [...Lft, ...cap, ...rev]; fill(ctx, [outline], o.color || BODY, 1, seed); stroke(ctx, [outline], { w: o.w ?? 1.8, seed, double: false, a: o.a ?? 1 });
  if (o.folds) { const d = []; for (const u of [0.3, 0.55, 0.78]) { const i = Math.round(u * (n - 1)); const c = S[i], q = S[Math.min(n - 1, i + 2)]; const ta = Math.atan2(q[1] - c[1], q[0] - c[0]); const w = lerp(w0, w1, u) * 0.32; d.push([c[0] - Math.sin(ta) * w, c[1] + Math.cos(ta) * w, c[0] + Math.cos(ta) * w * 0.8, c[1] + Math.sin(ta) * w * 0.8]); } stroke(ctx, d, { w: 0.9, a: 0.35, double: false, halo: 0, seed: seed + 5 }); }
  return { end: e, ang };
}
/**
 * Bras complet : manche de pull (épaule → coude → poignet), poignet côtelé et main. Utilisé par le personnage et
 * par les gros plans (verser, recueillir la pluie, caresser). Renvoie la position et l'angle du poignet.
 */
export function arm(ctx, joints, { w0 = 14, w1 = 12, pose = 'relax', hand = 10, bend = 0, flip = false, seed = 0, light = 0, hue, cuffK = 1, trail, sq = 1 } = {}) {
  const t = tube(ctx, joints, w0, w1, seed, { color: LOOK.sweater, bag: 0.12, folds: true, flat: true });
  const ang = t.ang + bend; const wx = t.end[0] + Math.cos(t.ang) * w1 * 0.06, wy = t.end[1] + Math.sin(t.ang) * w1 * 0.06;
  drawHand(ctx, wx - Math.cos(ang) * hand * 0.12, wy - Math.sin(ang) * hand * 0.12, ang, hand, pose, { flip, seed: seed + 3, light, hue, sq });
  cuff(ctx, wx, wy, t.ang, w1 * 1.08, w1 * 0.55 * cuffK, LOOK.sweater);
  if (trail) fingerTrail(trail.key, wx - Math.cos(ang) * hand * 0.12, wy - Math.sin(ang) * hand * 0.12, ang, hand, pose, flip, trail);
  return { x: wx, y: wy, ang };
}

const HAIR_CURLS = [[-2.75, 1.0], [-2.45, 1.15], [-2.15, 1.2], [-1.85, 1.25], [-1.55, 1.2], [-1.25, 1.15], [-0.95, 1.1], [-0.65, 1.0]];
/** Tête seule (aussi utilisée dans les vignettes du pilote automatique). o : look, open, smile, worry, blush, tuft, mouth */
export function drawHead(ctx, x, y, rot, o = {}) {
  const { look = 0, open = 1, smile = 0, worry = 0, blush = 0, tuft = [0, 0], mouth = 0, seed = 3, skin = SKIN.base, wind = 0 } = o; const r = L.r; const t = G.t;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const lk = clamp(look, -1, 1); const fx = lk * 9; // décalage du visage vers le regard (trois quarts)
  // visage : crâne rond, joue pleine du côté du regard, petit menton
  const face = []; for (let k = 0; k < 36; k++) { const a = (k / 36) * TAU; const cx = Math.cos(a), cy = Math.sin(a);
    let rr = r * (1 + 0.04 * Math.sin(a * 2 + 1)); if (cy > 0) rr *= 1 - 0.12 * cy * cy; // mâchoire plus étroite
    const cheek = Math.max(0, cx * Math.sign(lk || 1)) * Math.max(0, cy + 0.2) * 0.12 * Math.abs(lk); rr *= 1 + cheek;
    face.push(cx * rr + lk * 2, cy * rr * 1.02 + 1); }
  face.push(face[0], face[1]);
  // oreille (côté nuque)
  const ex = -17 + lk * 6; const ear = blob(ex - 4, 4, 5.5, 7.5, seed + 2, 0.06, 16);
  stroke(ctx, [ear], { w: 3.6, seed: seed + 2, double: false, halo: 1.4 }); fill(ctx, [ear], skin, 1, seed + 2, 0.4); stroke(ctx, [ear], { w: 1, color: LOOK.line, a: 0.6, double: false, halo: 0 });
  // contour lumineux, puis la peau
  stroke(ctx, [face], { w: 3.6, seed, double: false, halo: 1.4 });
  const fp = fill(ctx, [face], skin, 1, seed, 0.45);
  ctx.save(); ctx.clip(fp); const g = ctx.createRadialGradient(6 + fx, -10, 2, 0, 0, r * 1.3); g.addColorStop(0, 'rgba(255,240,222,0.25)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(120,50,70,0.3)'); ctx.fillStyle = g; ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3); ctx.restore();
  stroke(ctx, `M${ex - 4} 0 Q${ex - 7} 4 ${ex - 4} 8`, { w: 0.9, color: LOOK.line, a: 0.6, double: false, halo: 0 });
  // joues roses
  const bl = 0.35 + blush * 0.65; for (const [bx, by, br] of [[-8 + fx * 1.25, 10, 6.5], [11 + fx * 1.05, 10, 6]]) { const gr = ctx.createRadialGradient(bx, by, 0, bx, by, br); gr.addColorStop(0, `rgba(238,128,128,${0.42 * bl})`); gr.addColorStop(1, 'rgba(238,128,128,0)'); ctx.fillStyle = gr; ctx.fillRect(bx - br, by - br, br * 2, br * 2); }
  // yeux
  const e0 = -7.5 + fx * 1.3, e1 = 9 + fx * 1.05, ey = 2.5;
  for (const [i, ex2] of [[0, e0], [1, e1]]) {
    const sc = i === 0 && lk > 0.3 ? 0.85 : 1;
    if (open < 0.3) { const happy = smile > 0.3; stroke(ctx, happy ? `M${ex2 - 3.6 * sc} ${ey + 1.2} Q${ex2} ${ey - 2.6} ${ex2 + 3.6 * sc} ${ey + 1.2}` : `M${ex2 - 3.8 * sc} ${ey} Q${ex2} ${ey + 3} ${ex2 + 3.8 * sc} ${ey}`, { w: 1.5, color: LOOK.eye, double: false, halo: 0 });
      if (!happy) stroke(ctx, `M${ex2 + 2.8 * sc} ${ey + 1.4} l1.6 1.2 M${ex2 + 0.6} ${ey + 2.2} l0.6 1.5`, { w: 0.9, color: LOOK.eye, a: 0.7, double: false, halo: 0 }); }
    else { const h = 3.3 * open; ctx.fillStyle = LOOK.eye; ctx.beginPath(); ctx.ellipse(ex2 + lk * 0.6, ey + 0.3, 2.5 * sc, h, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,244,230,0.95)'; ctx.beginPath(); ctx.arc(ex2 + lk * 0.6 + 0.9, ey - h * 0.35, 0.85, 0, TAU); ctx.fill();
      if (open < 0.85) stroke(ctx, `M${ex2 - 3 * sc} ${ey - h + 0.2} Q${ex2} ${ey - h - 0.8} ${ex2 + 3 * sc} ${ey - h + 0.2}`, { w: 1, color: LOOK.eye, a: 0.7, double: false, halo: 0 }); }
    const inner = ex2 < fx ? 1 : -1; const wy = worry * 2.4; // sourcils : l'intérieur se relève quand il est soucieux
    stroke(ctx, `M${ex2 - 2.8 * inner} ${-5 + wy * 0.2} Q${ex2 + 0.3 * inner} ${-6.4 - wy * 0.2} ${ex2 + 2.8 * inner} ${-5.6 - wy}`, { w: 1.1, color: '#5a3a3e', a: 0.6, double: false, halo: 0 });
  }
  // nez (petit trait sur le côté) et bouche
  if (lk > 0.15) stroke(ctx, `M${15 + fx * 1.2} 5 Q${17.5 + fx * 1.2} 8 ${15 + fx * 1.2} 9.5`, { w: 1.1, color: LOOK.line, a: 0.75, double: false, halo: 0 });
  const mx = 2 + fx * 1.2, my = 14.5;
  if (mouth > 0.15) { ctx.fillStyle = '#7a3a44'; ctx.beginPath(); ctx.ellipse(mx, my, 1.6 + mouth, 1.1 + mouth * 1.5, 0, 0, TAU); ctx.fill(); }
  else { const w = 5 + Math.max(0, smile) * 2.4, c = smile * 2.6; stroke(ctx, `M${mx - w / 2} ${my - c * 0.4} Q${mx} ${my + c * 1.6} ${mx + w / 2} ${my - c * 0.4}`, { w: 1.3, color: LOOK.lip, double: false, halo: 0 }); }
  // cheveux : une touffe de boucles rondes (chaque boucle est un petit nuage), une frange qui retombe sur le front
  // du côté du regard, des reflets en « c » et quelques boucles libres qui bougent avec la tête.
  const sw = (k, a = 0.5) => Math.sin(t * 1.2 + k * 1.9) * a + wind * Math.sin(t * 7 + k * 2.3) * 1.4;
  const F = lk * 0.9; // la frange suit le regard
  const puffs = [[-23, 10, 6.5, 8], [-27, -1, 8, 9], [-25, -14, 8.5, 8.5], [-17, -23, 9.5, 9], [-6, -28, 10, 9.5], [5, -27, 9.5, 9], [14, -22, 8.5, 8.5], [21, -14, 7, 7.5],
    [-30, -12, 4.5, 4.5], [-7, -36, 4.5, 4], [25, -21, 4.5, 4.5], [-20, -5, 6, 7], [-12, -16, 8, 8], [-1, -17, 8.5, 8], [9, -16, 8, 8],
    [18 + F * 4, -6, 5, 7.5], [11 + F * 5, -7, 5.5, 8], [4 + F * 5, -7.5, 5.5, 7.5], [-3 + F * 4, -8.5, 5.2, 7], [-10 + F * 3, -7, 5, 6.5]];
  const P2 = puffs.map(([px, py, rx, ry], i) => blob(px + lk * 2 + sw(i, 0.35), py + sw(i + 5, 0.3), rx * (1 + 0.04 * Math.sin(t * 0.9 + i)), ry * (1 + 0.04 * Math.cos(t * 0.8 + i)), seed + i, 0.1, 16, 0.1));
  for (const q of P2) stroke(ctx, [q], { w: 3.4, seed: seed + 5, double: false, halo: 1.2 });
  for (const q of P2) fill(ctx, [q], LOOK.hair, 1, seed + 5, 0.55);
  let d = ''; puffs.forEach(([px, py, pr], i) => { if (i % 3 === 2 || pr < 5) return; const cx = px + lk * 2 + sw(i, 0.35), cy = py + sw(i + 5, 0.3); const rr = pr * 0.55; const a0 = 3.4 + (i % 2) * 0.4;
    d += `M${N(cx + Math.cos(a0) * rr)} ${N(cy + Math.sin(a0) * rr)} Q${N(cx + Math.cos(a0 + 0.9) * rr * 1.25)} ${N(cy + Math.sin(a0 + 0.9) * rr * 1.25)} ${N(cx + Math.cos(a0 + 1.8) * rr)} ${N(cy + Math.sin(a0 + 1.8) * rr)} `; });
  stroke(ctx, d, { w: 1.1, color: LOOK.hairHi, a: 0.85, double: false, halo: 0 });
  // boucles libres sur le dessus (elles traînent derrière les mouvements de tête)
  const lx = tuft[0], ly = tuft[1];
  stroke(ctx, `M${N(-1 + lk * 3)} -35 q${N(3 + lx * 0.5)} ${N(-5 + ly * 0.5)} ${N(7 + lx)} ${N(-3 + ly)} q3 2 0 5 M${N(-12 + lk * 3)} -33 q${N(-3 + lx * 0.4)} ${N(-5 + ly * 0.4)} ${N(-7 + lx * 0.8)} ${N(-1 + ly * 0.8)} q-1 3 2 3 M${N(22 + lk * 3)} -4 q${N(4 + lx * 0.3)} 2 ${N(3 + lx * 0.5)} 7`, { w: 1.6, seed: seed + 7, double: false, halo: 1, color: '#e9c59a' });
  ctx.restore();
}
function closedSpline(flat, n = 4) { const P = []; for (let i = 0; i < flat.length; i += 2) P.push([flat[i], flat[i + 1]]); const out = []; const m = P.length;
  for (let s = 0; s < m; s++) { const p0 = P[(s - 1 + m) % m], p1 = P[s], p2 = P[(s + 1) % m], p3 = P[(s + 2) % m]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } }
  out.push(out[0], out[1]); return out; }
const N = (v) => +v.toFixed(1);

export class Hero {
  constructor(o = {}) {
    Object.assign(this, { x: 200, y: 600, s: 1.3, flip: 1 }, o);
    this.cur = clone(POSES[o.pose || 'hug']); this.from = null; this.to = null; this.t0 = 0; this.dur = 1;
    this.ph = rand(TAU); this.rate = 1; this.amp = 1; this.blink = 0; this.nextBlink = rand(1.5, 3.5); this.close = 0; this.closeT = 0;
    this.smileX = 0; this.worryX = 0; this.blushX = 0; this.mouth = 0; this.hunchK = 1; this.reach = { a: null, b: null }; this.rw = { a: 0, b: 0 };
    this.hpT = { a: 'relax', b: 'relax' }; this.hp = { a: HAND_POSES.relax, b: HAND_POSES.relax }; this.shift = 0; this.shiftT = 0; this.nextShift = rand(4, 8); this.tuft = [0, 0]; this.tv = [0, 0]; this.prevHd = null; this.sighT = -9; this.J = null; this.lookX = 0;
    this.update(0);
  }
  pose(name, dur = 1.2) { this.from = clone(this.cur); this.to = clone(POSES[name]); this.t0 = G.t; this.dur = dur; this.poseName = name; }
  sigh() { this.sighT = G.t; }
  /** Pose intermédiaire pilotée directement (le joueur tire le personnage d'une pose à l'autre). */
  blend(a, b, m) { const A = POSES[a], B = POSES[b]; this.to = null; for (const k of KEYS) this.cur[k] = lerp(A[k], B[k], m); for (const k of PTS) for (let i = 0; i < 2; i++) this.cur[k][i] = lerp(A[k][i], B[k][i], m); }
  /** Une main va saisir un point du monde (w : 0 = pose normale, 1 = la main y est). */
  grab(hand, x, y, w = 1) { this.reach[hand] = x === null ? null : { x, y, w }; }
  toLocal(wx, wy) { return [(wx - this.x) / (this.s * this.flip), (wy - this.y) / this.s]; }
  toWorld(p) { return { x: this.x + p[0] * this.s * this.flip, y: this.y + p[1] * this.s }; }
  update(dt) {
    if (this.to) { const m = easeInOut((G.t - this.t0) / this.dur); for (const k of KEYS) this.cur[k] = lerp(this.from[k], this.to[k], m); for (const k of PTS) for (let i = 0; i < 2; i++) this.cur[k][i] = lerp(this.from[k][i], this.to[k][i], m); if (m >= 1) this.to = null; }
    const p = this.cur; const w = G.warm;
    this.ph += (dt * TAU) / (4.2 / this.rate); const b = Math.sin(this.ph) * this.amp;
    // clignements
    this.nextBlink -= dt; if (this.nextBlink <= 0) { this.blink = 1; this.nextBlink = rand(2.2, 5.5) * (Math.random() < 0.15 ? 0.15 : 1); }
    this.blink = Math.max(0, this.blink - dt * 7);
    this.close = lerp(this.close, this.closeT, 1 - Math.exp(-dt * 3));
    // petits changements de posture
    this.nextShift -= dt; if (this.nextShift <= 0) { this.shiftT = rand(-1, 1); this.nextShift = rand(5, 9); }
    this.shift = lerp(this.shift, this.shiftT, 1 - Math.exp(-dt * 1.2));
    const sg = clamp((G.t - this.sighT) / 2.2, 0, 1); const sighK = sg > 0 && sg < 1 ? Math.sin(sg * PI) : 0;
    const hunch = (1 - w) * this.hunchK;
    const ta = p.ta + hunch * 0.1 + b * 0.012 + this.shift * 0.025 + sighK * 0.06; const na = p.na + hunch * 0.16 + this.shift * 0.04 + sighK * 0.12 + noise2(G.t * 0.21, 3) * 0.05;
    const ux = Math.cos(ta), uy = Math.sin(ta), nx = -uy, ny = ux;
    const pel = [0, 0]; const ch = [ux * (L.torso + b * 1.2 - sighK * 2), uy * (L.torso + b * 1.2 - sighK * 2)];
    const hd = [ch[0] + Math.cos(ta + na) * L.neck, ch[1] + Math.sin(ta + na) * L.neck + b * 0.4];
    const rot = ta + na + PI / 2 + p.ht + hunch * 0.06 + noise2(G.t * 0.17, 7) * 0.04;
    const shA = [ch[0] - ux * 7 - nx * 9, ch[1] - uy * 7 - ny * 9], shB = [ch[0] - ux * 7 + nx * 8, ch[1] - uy * 7 + ny * 8];
    const hand = (k, sh) => { let t = [p[k][0] + b * 0.6, p[k][1] - b * 0.8]; const R = this.reach[k === 'ha' ? 'a' : 'b']; const key = k === 'ha' ? 'a' : 'b';
      this.rw[key] = lerp(this.rw[key], R ? R.w : 0, 1 - Math.exp(-dt * 6)); if (R || this.rw[key] > 0.01) { const tl = R ? this.toLocal(R.x, R.y) : t; this._last = tl; t = [lerp(t[0], tl[0], this.rw[key]), lerp(t[1], tl[1], this.rw[key])]; }
      return [t, ik(sh[0], sh[1], t[0], t[1], L.ua, L.fa, 1)]; };
    const [hA, eA] = hand('ha', shA), [hB, eB] = hand('hb', shB);
    const hipA = [-nx * 5, -ny * 5], hipB = [nx * 5, ny * 5];
    const kA = ik(hipA[0], hipA[1], p.fa[0], p.fa[1], L.th, L.sh, -1), kB = ik(hipB[0], hipB[1], p.fb[0], p.fb[1], L.th, L.sh, -1);
    // mèche : un petit ressort qui traîne derrière les mouvements de la tête
    const hw = this.toWorld(hd); if (this.prevHd && dt > 0) { const vx = (hw.x - this.prevHd.x) / dt, vy = (hw.y - this.prevHd.y) / dt;
      for (let i = 0; i < 2; i++) { const target = -(i ? vy : vx) * 0.05; this.tv[i] += ((target - this.tuft[i]) * 90 - this.tv[i] * 7) * dt; this.tuft[i] = clamp(this.tuft[i] + this.tv[i] * dt, -7, 7); } }
    this.prevHd = hw;
    this.J = { pel, ch, hd, rot, ux, uy, nx, ny, shA, shB, hA, eA, hB, eB, hipA, hipB, kA, kB, b, sighK };
  }
  get look() { return clamp(this.cur.look + this.shift * 0.06 + this.lookX, -1, 1); }
  face() {
    const w = G.warm; const J = this.J;
    return { look: this.look, open: clamp(lerp(0.6, 1, Math.min(1, w * 1.6)) * (1 - this.blink) * (1 - this.close), 0, 1), smile: clamp(lerp(-0.25, 0.5, w) + this.smileX, -1, 1),
      worry: clamp(lerp(0.9, 0, Math.min(1, w * 1.5)) + this.worryX, 0, 1), blush: clamp((w - 0.45) * 2 + this.blushX, 0, 1), tuft: this.tuft, mouth: Math.max(this.mouth, J.sighK * 0.7) };
  }
  chest() { const J = this.J; return this.toWorld([J.ch[0] * 0.66 + J.nx * 4, J.ch[1] * 0.66 + J.ny * 4]); }
  head() { return this.toWorld(this.J.hd); }
  hand(k = 'b') { return this.toWorld(k === 'a' ? this.J.hA : this.J.hB); }
  /** Pose des mains (relax, hold, grip, pinch, flat, cup, open, reach, point). */
  setHand(k, name) { this.hpT[k] = name; }
  draw(ctx, between) {
    const J = this.J; const p = this.cur; const enter = () => { ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.s * this.flip, this.s); ink.local = this.s; }; const leave = () => { ctx.restore(); ink.local = 1; };
    const dt = Math.min(0.05, G.dt || 0.016); for (const k of ['a', 'b']) { const T = HAND_POSES[this.hpT[k]] || HAND_POSES.relax; this.hp[k] = mixPose(this.hp[k], T, 1 - Math.exp(-dt * 7)); }
    const W = this.vivid ? 1 : clamp(0.62 + G.warm * 0.6, 0, 1); const skin = mixHex('#cdb3aa', SKIN.base, W);
    const limb = (sh, el, h, k, seed) => { const fa = Math.atan2(h[1] - el[1], h[0] - el[0]); const relax = this.hpT[k] === 'relax' ? 0.35 : 0;
      arm(ctx, [sh, el, h], { w0: 15, w1: 12.5, pose: this.hp[k], hand: 10.5, bend: relax * Math.sign(Math.cos(fa) || 1), seed, flip: false }); };
    const leg = (hip, kn, f, seed) => { tube(ctx, [hip, kn, f], 17, 13, seed, { color: LOOK.pants, folds: true, flat: true });
      const a = Math.atan2(f[1] - kn[1], f[0] - kn[0]); const fx = f[0] + Math.cos(a) * 2, fy = f[1] + Math.sin(a) * 2; const dir = Math.cos(a) > -0.2 ? 1 : -1; // pied vers l'avant
      const sock = [fx - 6, fy - 6, fx + 4 * dir, fy - 7, fx + 12 * dir, fy - 3, fx + 15 * dir, fy + 2, fx + 12 * dir, fy + 6, fx - 2, fy + 7, fx - 7, fy + 3, fx - 6, fy - 6];
      const sp = closedSpline(sock, 4); stroke(ctx, [sp], { w: 3.2, seed, double: false, halo: 1.2 }); fill(ctx, [sp], LOOK.sock, 1, seed, 0.7); stroke(ctx, `M${N(fx - 4)} ${N(fy - 5)} L${N(fx - 4)} ${N(fy + 5)}`, { w: 0.8, a: 0.35, double: false, halo: 0 }); };
    enter();
    if (p.arms > 0.5) limb(J.shA, J.eA, J.hA, 'a', 11);
    if (p.legs > 0.5) leg(J.hipA, J.kA, p.fa, 21);
    // buste : un pull ample, côtes au col et en bas
    const { ch, ux, uy, nx, ny } = J; const P = (bx, by, n, u) => [+(bx + nx * n + ux * u).toFixed(1), +(by + ny * n + uy * u).toFixed(1)];
    const TB = P(ch[0], ch[1], -21, 2), TF = P(ch[0], ch[1], 18, 2), BB = P(0, 0, -20, -6), BF = P(0, 0, 18, -6); const hunch = (1 - G.warm) * this.hunchK;
    // épaules tombantes et arrondies : le haut du pull part du col et descend en pente douce vers l'épaule
    const NB = P(ch[0], ch[1], -10, 5), NF = P(ch[0], ch[1], 9, 5), SB = P(ch[0], ch[1], -22 - hunch * 2, -9), SF = P(ch[0], ch[1], 19, -9);
    const s1 = P(ch[0], ch[1], -17, 5), s2 = P(ch[0], ch[1], -23 - hunch * 3, -1), s3 = P(ch[0], ch[1], 20, -1), s4 = P(ch[0], ch[1], 15, 5);
    const c3 = P(SF[0], SF[1], 5, -18), c4 = P(BF[0], BF[1], 5, 22), c5 = P(BB[0], BB[1], -6, 22), c6 = P(SB[0], SB[1], -4 - hunch * 4, -14);
    const d = `M${NB} C${s1} ${s2} ${SB} C${c6} ${c5} ${BB} Q${P(0, 0, 0, -9)} ${BF} C${c4} ${c3} ${SF} C${s3} ${s4} ${NF} Q${P(ch[0], ch[1], 0, 8)} ${NB}`.replace(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g, '$1 $2');
    stroke(ctx, d, { w: 3.4, seed: 5, double: false, halo: 1.3 }); const tp = fill(ctx, d, LOOK.sweater, 1, 5, 0.9);
    ctx.save(); ctx.clip(tp); const gx = ch[0] * 0.5, gy = ch[1] * 0.5; const g = ctx.createLinearGradient(gx + nx * 22, gy + ny * 22, gx - nx * 22, gy - ny * 22); g.addColorStop(0, 'rgba(120,110,190,0.14)'); g.addColorStop(1, 'rgba(5,3,20,0.25)'); ctx.fillStyle = g; ctx.fillRect(-60, -110, 120, 140);
    // côtes du bas et plis
    let rib = ''; for (let i = -3; i <= 3; i++) { const a0 = P(0, 0, i * 5.4, -6), a1 = P(0, 0, i * 5.4, 0); rib += `M${a0[0]} ${a0[1]} L${a1[0]} ${a1[1]} `; } stroke(ctx, rib, { w: 0.8, a: 0.3, double: false, halo: 0 });
    const f1 = P(ch[0] * 0.55, ch[1] * 0.55, 6, 0), f2 = P(ch[0] * 0.3, ch[1] * 0.3, 10, 0), f3 = P(ch[0] * 0.7, ch[1] * 0.7, -10, 0), f4 = P(ch[0] * 0.45, ch[1] * 0.45, -12, 0);
    stroke(ctx, `M${f1[0]} ${f1[1]} Q${f2[0] + 2} ${f2[1]} ${f2[0]} ${f2[1] + 4} M${f3[0]} ${f3[1]} Q${f4[0]} ${f4[1] - 2} ${f4[0] + 1} ${f4[1] + 3}`, { w: 0.9, a: 0.35, double: false, halo: 0 }); ctx.restore();
    // cou et col côtelé
    const nk0 = P(ch[0], ch[1], -4, -2), nk1 = P(ch[0], ch[1], 5, -2), hd = J.hd; const neck = [nk0[0], nk0[1], lerp(nk0[0], hd[0], 0.6) - nx * 4, lerp(nk0[1], hd[1], 0.6) - ny * 4, lerp(nk1[0], hd[0], 0.6) + nx * 4, lerp(nk1[1], hd[1], 0.6) + ny * 4, nk1[0], nk1[1]];
    fill(ctx, [neck], skin, 1, 6, 0.4);
    const col = P(ch[0], ch[1], -9, 1), cor = P(ch[0], ch[1], 10, 1), coc = P(ch[0], ch[1], 1, -3), cob = P(ch[0], ch[1], 1, 4);
    const collar = `M${col[0]} ${col[1]} Q${coc[0]} ${coc[1]} ${cor[0]} ${cor[1]} Q${cob[0] + nx * 2} ${cob[1] + ny * 2} ${col[0]} ${col[1]} Z`;
    fill(ctx, collar, LOOK.sweaterDark, 1, 7); stroke(ctx, collar, { w: 1.4, seed: 7, double: false, halo: 0.6 });
    if (p.legs > 0.5) leg(J.hipB, J.kB, p.fb, 23);
    drawHead(ctx, J.hd[0], J.hd[1], J.rot, { ...this.face(), skin });
    leave();
    if (between) between(ctx);
    if (p.arms > 0.5) { enter(); limb(J.shB, J.eB, J.hB, 'b', 13); leave(); }
  }
}
function mixHex(a, b, t) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = (s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t)); return `rgb(${c(16)},${c(8)},${c(0)})`; }
