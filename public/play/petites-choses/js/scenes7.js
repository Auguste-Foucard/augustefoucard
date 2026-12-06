// Troisième partie. Chapitre sept : les retrouvailles avec Camille (trinquer, frotter les vieilles photos pour les
// faire revenir, rire jusqu'à ne plus pouvoir s'arrêter). Chapitre huit : un jour gris, une graine quand même (on
// déchire le sachet, on enfonce la graine, on la couvre, on l'arrose, puis on pousse le soleil, jour après jour).
import { G, sleep, until, camTo, camSet, view, warmTo } from './engine.js';
import { stroke, fill, blob, handText, INK, ink } from './ink.js';
import { glow, burst, chestLight, Motes, shafts, reflect } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp } from './ui.js';
import { Hero, arm, tube, POSES } from './hero.js';
import { drawHand, cuff } from './hand.js';
import { obj, wash } from './draw.js';
import { GOM } from './sticker.js';
import { gather } from './scenes3.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, noise2, smooth } from './util.js';

const PI = Math.PI; const N = (v) => +v.toFixed(1);
const LINE = '#3b2b3f';
function ik(sx, sy, tx, ty, a, b, bend = 1) { const dx = tx - sx, dy = ty - sy; const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.5, a + b - 0.5); const th = Math.atan2(dy, dx); const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)); return [sx + Math.cos(th + bend * al) * a, sy + Math.sin(th + bend * al) * a]; }
function rrect(x0, y0, x1, y1, r) { const o = []; const c = (cx, cy, a0) => { for (let k = 0; k <= 4; k++) { const a = a0 + (k / 4) * PI / 2; o.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } }; c(x1 - r, y0 + r, -PI / 2); c(x1 - r, y1 - r, 0); c(x0 + r, y1 - r, PI / 2); c(x0 + r, y0 + r, PI); o.push(o[0], o[1]); return o; }
function closedSpline(P, n = 5) { const out = []; const m = P.length;
  for (let s = 0; s < m; s++) { const p0 = P[(s - 1 + m) % m], p1 = P[s], p2 = P[(s + 1) % m], p3 = P[(s + 2) % m]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } }
  out.push(out[0], out[1]); return out; }
function leafPoly(ox, oy, ang, len, w) { const tx = ox + Math.cos(ang) * len, ty = oy + Math.sin(ang) * len; const nx = -Math.sin(ang), ny = Math.cos(ang); const mx = (ox + tx) / 2, my = (oy + ty) / 2; const o = [];
  for (const sd of [1, -1]) for (let i = 0; i <= 8; i++) { const u = sd > 0 ? i / 8 : 1 - i / 8; const v = 1 - u; const cx = mx + nx * w * sd, cy = my + ny * w * sd; o.push(v * v * ox + 2 * v * u * cx + u * u * tx, v * v * oy + 2 * v * u * cy + u * u * ty); } return o; }
const PAPER = '#efe4cf';
/** Mélange de deux couleurs (#hex ou rgb(), pour pouvoir imbriquer). */
function rgbOf(c) { if (c[0] === '#') { const h = c.length === 4 ? c.slice(1).split('').map((x) => x + x).join('') : c.slice(1); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); } return c.slice(c.indexOf('(') + 1, -1).split(',').map(Number); }
function mixc(a, b, t) { const A = rgbOf(a), B = rgbOf(b); t = clamp(t, 0, 1); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }

// ---------- Les gommettes ----------
GOM.rire.icon = (c) => {
  const P = (fn) => { c.beginPath(); fn(); c.stroke(); };
  c.beginPath(); c.arc(0, 0.06, 0.44, 0, TAU); c.stroke();
  P(() => { c.moveTo(-0.27, -0.04); c.quadraticCurveTo(-0.17, -0.17, -0.07, -0.04); c.moveTo(0.07, -0.04); c.quadraticCurveTo(0.17, -0.17, 0.27, -0.04); });
  c.beginPath(); c.moveTo(-0.2, 0.1); c.quadraticCurveTo(0, 0.44, 0.2, 0.1); c.closePath(); c.fill();
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.42, 0.0); c.quadraticCurveTo(s * 0.52, 0.13, s * 0.44, 0.19); c.quadraticCurveTo(s * 0.35, 0.13, s * 0.42, 0.0); c.stroke(); }
  P(() => { c.moveTo(0.42, -0.42); c.quadraticCurveTo(0.52, -0.5, 0.5, -0.62); c.moveTo(0.56, -0.3); c.quadraticCurveTo(0.68, -0.34, 0.72, -0.46); c.moveTo(-0.42, -0.42); c.quadraticCurveTo(-0.52, -0.5, -0.5, -0.62); });
};
GOM.pousse.icon = (c) => {
  const P = (fn) => { c.beginPath(); fn(); c.stroke(); };
  P(() => { c.moveTo(-0.36, 0.1); c.lineTo(0.36, 0.1); c.lineTo(0.28, 0.6); c.lineTo(-0.28, 0.6); c.closePath(); c.moveTo(-0.4, 0.1); c.lineTo(0.4, 0.1); });
  c.beginPath(); c.arc(-0.1, 0.32, 0.035, 0, TAU); c.fill(); c.beginPath(); c.arc(0.1, 0.32, 0.035, 0, TAU); c.fill(); P(() => { c.moveTo(-0.06, 0.42); c.quadraticCurveTo(0, 0.47, 0.06, 0.42); });
  P(() => { c.moveTo(0, 0.1); c.quadraticCurveTo(-0.04, -0.2, 0, -0.42); });
  P(() => { c.moveTo(0, -0.12); c.quadraticCurveTo(-0.22, -0.32, -0.42, -0.2); c.quadraticCurveTo(-0.22, -0.06, 0, -0.12); c.moveTo(0, -0.2); c.quadraticCurveTo(0.22, -0.4, 0.42, -0.3); c.quadraticCurveTo(0.22, -0.14, 0, -0.2); });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - PI / 2; c.beginPath(); c.arc(Math.cos(a) * 0.11, -0.52 + Math.sin(a) * 0.11, 0.07, 0, TAU); c.stroke(); }
};

// ---------- Poses ajoutées ----------
POSES.laughSit = { ta: -PI / 2 - 0.1, na: -0.28, ht: -0.12, ha: [34, -40], hb: [44, -46], fa: [32, 44], fb: [40, 46], look: 0.4, legs: 1, arms: 1 };
POSES.leanIn = { ta: -PI / 2 + 0.2, na: 0.22, ht: 0.06, ha: [44, -44], hb: [50, -42], fa: [30, 44], fb: [38, 46], look: 0.5, legs: 1, arms: 1 };

// =====================================================================================================================
// Chapitre sept — Retrouvailles
// =====================================================================================================================
const FL = 700, TOP = 586; // le sol, le plateau de la table
const HC = 168, CC = 232; // les deux tasses

/** Une tasse sur sa soucoupe (x, y : bas de la soucoupe). side : côté de l'anse (-1 à gauche, 1 à droite). */
function cup(ctx, x, y, side = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); ctx.scale(side, 1); ink.local = o.s || 1;
  fill(ctx, 'M-19 -1 Q0 3 19 -1 Q20 -5 14 -5 L-14 -5 Q-20 -5 -19 -1 Z', '#e7d7bf', 1, 3, 0.4); stroke(ctx, 'M-19 -1 Q0 3 19 -1 Q20 -5 14 -5 L-14 -5 Q-20 -5 -19 -1 Z', { w: 1.2, double: false });
  const b = 'M-11 -25 L11 -25 Q10.5 -9 6 -5 L-6 -5 Q-10.5 -9 -11 -25 Z'; fill(ctx, b, '#f1e4cd', 1, 4, 0.35);
  ctx.save(); ctx.globalAlpha = 0.5; fill(ctx, 'M-10.6 -17 L10.6 -17 L10.2 -14 L-10.2 -14 Z', o.band || '#e98a72', 1, 5, 0); ctx.restore();
  stroke(ctx, b, { w: 1.3, double: false, halo: 0.8 }); stroke(ctx, 'M10.5 -21 Q18 -21 17 -14 Q16 -9 8 -9', { w: 1.4, double: false, halo: 0.6 });
  if (o.coffee !== false) { ctx.fillStyle = '#5a3a2e'; ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.ellipse(0, -24, 10, 1.8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.restore(); ink.local = 1;
}
function steam(ctx, x, y, k, t, seed = 0) { if (k < 0.02) return; const L = []; for (let i = 0; i < 2; i++) { const pts = []; const ph = t * 0.9 + i * 2.4 + seed; for (let j = 0; j <= 8; j++) { const u = j / 8; pts.push(x - 4 + i * 8 + Math.sin(ph + u * 5) * 3 * u, y - u * 26); } L.push(pts); } stroke(ctx, L, { w: 1, a: 0.4 * k, double: false, halo: 0.6 }); }

/** Camille : même famille que lui (tête ronde, joues roses), mais une vrille et une petite fleur sur la tête, une
 *  écharpe moutarde, un gilet bleu canard. Marionnette compacte, mêmes traits de craie, mêmes aplats grainés. */
const CAM = { sw: '#3f7f8c', swd: '#2e6470', pants: '#2b2a52', scarf: '#e3a84f', scarfD: '#c48a3a', shoe: '#8a5a6a', skin: '#f5c7a4', flower: '#f39ab2' };
class Friend {
  constructor(o) {
    Object.assign(this, { x: 420, y: FL - 62, s: 1.2, flip: -1, sitK: 0, look: 0.3, smile: 0.25, laugh: 0, closeT: 0, close: 0, blink: 0, nb: 2, ph: rand(TAU), mouth: 0, lean: 0, nod: 0, tilt: 0, walk: false, gp: 0 }, o);
    this.rw = { a: 0, b: 0 }; this.last = { a: null, b: null }; this.ta = null; this.tb = null; this.pose = { a: 'relax', b: 'hold' }; this.update(0);
  }
  L(wx, wy) { return [(wx - this.x) / (this.s * this.flip), (wy - this.y) / this.s]; }
  W(p) { return { x: this.x + p[0] * this.s * this.flip, y: this.y + p[1] * this.s }; }
  head() { return this.W(this.J.hd); }
  update(dt) {
    this.ph += (dt * TAU) / 4.2; this.nb -= dt; if (this.nb <= 0) { this.blink = 1; this.nb = rand(2, 5); } this.blink = Math.max(0, this.blink - dt * 7);
    this.close = lerp(this.close, this.closeT, 1 - Math.exp(-dt * 4)); if (this.walk) this.gp += dt * 8.5;
    const s = this.sitK, b = Math.sin(this.ph), Lg = this.laugh; const sh = Lg * Math.abs(Math.sin(G.t * 21)) * 2.4;
    const ta = -PI / 2 + lerp(0.03, 0.1, s) + this.lean - Lg * 0.16 * (0.6 + 0.4 * Math.sin(G.t * 5)); const ux = Math.cos(ta), uy = Math.sin(ta), nx = -uy, ny = ux;
    const ch = [ux * (46 + b * 1.1), uy * (46 + b * 1.1) - sh]; const na = 0.08 + this.nod - Lg * 0.25; const hd = [ch[0] + Math.cos(ta + na) * 33, ch[1] + Math.sin(ta + na) * 33 - sh * 0.4]; const rot = ta + na + PI / 2 + this.tilt;
    const shA = [ch[0] - ux * 9 - nx * 11, ch[1] - uy * 9 - ny * 11], shB = [ch[0] - ux * 9 + nx * 10, ch[1] - uy * 9 + ny * 10];
    const gp = this.gp, wk = this.walk ? 1 : 0;
    const fa = [lerp(-4, 30, s) + Math.sin(gp) * 12 * wk, lerp(52, 44, s) - Math.max(0, Math.cos(gp)) * 6 * wk], fb = [lerp(8, 38, s) - Math.sin(gp) * 12 * wk, lerp(52, 46, s) - Math.max(0, -Math.cos(gp)) * 6 * wk];
    const hipA = [-nx * 8 + ux * 4, -ny * 8 + uy * 4], hipB = [nx * 8 + ux * 4, ny * 8 + uy * 4];
    const kA = ik(hipA[0], hipA[1], fa[0], fa[1], 27, 25, -1), kB = ik(hipB[0], hipB[1], fb[0], fb[1], 27, 25, -1);
    const sw = Math.sin(gp) * 10 * wk;
    const hand = (k, sh0) => { let t = k === 'a' ? [lerp(-10, 40, s) - sw, lerp(-2, -46, s)] : [lerp(16, 48, s) + sw, lerp(0, -44, s)]; t = [t[0] + b * 0.5, t[1] - b * 0.6 - sh * 0.5];
      const T = this['t' + k]; this.rw[k] = lerp(this.rw[k], T ? 1 : 0, 1 - Math.exp(-(dt || 0) * 6)); if (T) this.last[k] = this.L(T.x, T.y);
      if (this.rw[k] > 0.01 && this.last[k]) t = [lerp(t[0], this.last[k][0], this.rw[k]), lerp(t[1], this.last[k][1], this.rw[k])]; return [t, ik(sh0[0], sh0[1], t[0], t[1], 22, 21, 1)]; };
    const [hA, eA] = hand('a', shA), [hB, eB] = hand('b', shB);
    this.J = { ch, hd, rot, ux, uy, nx, ny, shA, shB, hA, eA, hB, eB, fa, fb, hipA, hipB, kA, kB, b };
  }
  limb(ctx, sh, el, h, k, seed) {
    const t = tube(ctx, [sh, el, h], 16, 13, seed, { color: CAM.sw, bag: 0.12, folds: true, flat: true }); const ang = t.ang + (this.pose[k] === 'relax' ? 0.3 : 0);
    const wx = t.end[0] + Math.cos(t.ang) * 0.8, wy = t.end[1] + Math.sin(t.ang) * 0.8; drawHand(ctx, wx - Math.cos(ang) * 1.4, wy - Math.sin(ang) * 1.4, ang, 11, this.pose[k], { seed: seed + 3, mood: 1, skin: CAM.skin }); cuff(ctx, wx, wy, t.ang, 14, 7, CAM.swd);
  }
  leg(ctx, hip, kn, f, seed) {
    tube(ctx, [hip, kn, f], 20, 16, seed, { color: CAM.pants, flat: true }); const fx = f[0] + 2, fy = f[1] + 2;
    const ft = closedSpline([[fx - 7, fy - 6], [fx + 6, fy - 7], [fx + 14, fy - 2], [fx + 14, fy + 4], [fx + 8, fy + 7.5], [fx - 4, fy + 7.5], [fx - 8, fy + 2]], 4); stroke(ctx, [ft], { w: 3, seed, double: false, halo: 1 }); fill(ctx, [ft], CAM.shoe, 1, seed, 0.6);
  }
  draw(ctx, layer) {
    const J = this.J; ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.s * this.flip, this.s); ink.local = this.s;
    if (layer === 'front') { this.limb(ctx, J.shB, J.eB, J.hB, 'b', 33); ctx.restore(); ink.local = 1; return; }
    this.limb(ctx, J.shA, J.eA, J.hA, 'a', 31); this.leg(ctx, J.hipA, J.kA, J.fa, 41);
    const { ch, ux, uy, nx, ny } = J; const P = (bx, by, n, u) => [bx + nx * n + ux * u, by + ny * n + uy * u];
    const body = closedSpline([P(ch[0], ch[1], -10, 3), P(ch[0], ch[1], -21, -12), P(ch[0] * 0.45, ch[1] * 0.45, -25, 0), P(0, 0, -23, -5), P(0, 0, 0, -10), P(0, 0, 23, -5), P(ch[0] * 0.45, ch[1] * 0.45, 24, 0), P(ch[0], ch[1], 20, -12), P(ch[0], ch[1], 10, 3), P(ch[0], ch[1], 0, 6)], 5);
    stroke(ctx, [body], { w: 3.4, seed: 51, double: false, halo: 1.3 }); const bp = fill(ctx, [body], CAM.sw, 1, 51, 0.8);
    ctx.save(); ctx.clip(bp); const g = ctx.createLinearGradient(ch[0] * 0.5 + nx * 22, ch[1] * 0.5 + ny * 22, ch[0] * 0.5 - nx * 22, ch[1] * 0.5 - ny * 22); g.addColorStop(0, 'rgba(255,240,255,0.14)'); g.addColorStop(1, 'rgba(10,5,30,0.3)'); ctx.fillStyle = g; ctx.fillRect(-70, -120, 140, 160);
    const o0 = P(ch[0], ch[1], 7, -4), o1 = P(0, 0, 8, -8); stroke(ctx, [[o0[0], o0[1], o1[0], o1[1]]], { w: 1, a: 0.45, double: false, halo: 0 }); // le gilet ouvert, trois boutons
    for (let i = 1; i <= 3; i++) { const q = P(ch[0] * (1 - i * 0.24), ch[1] * (1 - i * 0.24), 10.5, 0); ctx.fillStyle = '#f1e2c4'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(q[0], q[1], 1.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    // l'écharpe : un boudin moelleux autour du cou, un pan qui tombe devant
    const hc = P(ch[0], ch[1], -1, 2); const ring = []; for (let k = 0; k <= 24; k++) { const a = (k / 24) * TAU; const c = Math.cos(a) * 18 * (1 + 0.05 * Math.sin(a * 4)), sn = Math.sin(a) * 8.5; ring.push(hc[0] + nx * c + ux * sn, hc[1] + ny * c + uy * sn); }
    const tail0 = P(ch[0], ch[1], 10, -2), tail1 = P(ch[0], ch[1], 14 + Math.sin(G.t * 1.3) * 1.2, -26); tube(ctx, [tail0, [lerp(tail0[0], tail1[0], 0.5) + 1, lerp(tail0[1], tail1[1], 0.5)], tail1], 10, 9, 57, { color: CAM.scarfD, flat: true });
    stroke(ctx, [ring], { w: 2.6, seed: 55, double: false, halo: 1 }); fill(ctx, [ring], CAM.scarf, 1, 55, 0.6);
    stroke(ctx, [[hc[0] + nx * -10 + ux * 5, hc[1] + ny * -10 + uy * 5, hc[0] + nx * -6 + ux * -5, hc[1] + ny * -6 + uy * -5], [hc[0] + nx * 4 + ux * 6, hc[1] + ny * 4 + uy * 6, hc[0] + nx * 8 + ux * -5, hc[1] + ny * 8 + uy * -5]], { w: 0.9, a: 0.4, color: '#6b4a2a', double: false, halo: 0 });
    this.leg(ctx, J.hipB, J.kB, J.fb, 43);
    camHead(ctx, J.hd[0], J.hd[1], J.rot, { look: this.look, open: (1 - this.blink) * (1 - this.close), smile: this.smile, mouth: this.mouth, laugh: this.laugh, breath: J.b });
    ctx.restore(); ink.local = 1;
  }
}
function camHead(ctx, x, y, rot, o) {
  const { look = 0, open = 1, smile = 0, mouth = 0, laugh = 0, breath = 0 } = o; const t = G.t; const R = 29, RY = 27; const fx = clamp(look, -1, 1) * 7;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  // sur le dessus : une petite tige, deux feuilles rondes, une fleur rose, et une vrille qui ressort comme une mèche
  const sw = Math.sin(t * 1.5) * 0.07 + laugh * Math.sin(t * 19) * 0.16; const by = -RY + 4; const ox = fx * 0.4 + 3;
  const top = [ox + Math.sin(sw) * 18, by - 17]; stroke(ctx, [[ox, by + 4, ox + 1 + sw * 8, by - 7, top[0], top[1]]], { w: 2.6, color: INK, double: false, halo: 0.8 }); stroke(ctx, [[ox, by + 4, ox + 1 + sw * 8, by - 7, top[0], top[1]]], { w: 1.3, color: '#7fbf7a', double: false, halo: 0 });
  for (const sd of [-1, 1]) { const lp = leafPoly(ox + sw * 5, by - 6, -PI / 2 + sd * 1.05 + sw, 11, 4.2); stroke(ctx, [lp], { w: 2.6, double: false, halo: 1 }); fill(ctx, [lp], '#86c27e', 1, 60 + sd, 0.4); }
  const cur = []; for (let i = 0; i <= 22; i++) { const u = i / 22; const a = PI * 0.95 + u * 4.6 + sw; const r = 10 * (1 - u * 0.75); cur.push(ox - 9 + Math.cos(a) * r - u * 4, by - 4 + Math.sin(a) * r * 0.9 - u * 3); } stroke(ctx, [cur], { w: 2.4, color: INK, double: false, halo: 0.8 }); stroke(ctx, [cur], { w: 1.1, color: '#7fbf7a', double: false, halo: 0 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t * 0.15; const px = top[0] + Math.cos(a) * 4.6, py = top[1] + Math.sin(a) * 4.6; const pp = blob(px, py, 3.6, 3.6, i, 0.05, 14); stroke(ctx, [pp], { w: 2, double: false, halo: 0.8 }); fill(ctx, [pp], CAM.flower, 1, i, 0.3); }
  ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(top[0], top[1], 2.4, 0, TAU); ctx.fill();
  const face = []; for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU; const cx = Math.cos(a), cy = Math.sin(a); const rr = 1 + 0.025 * Math.sin(a * 3 + 1) - (cy > 0 ? 0.05 * cy * cy : 0); face.push(cx * R * rr * (1 + breath * 0.01), cy * RY * rr); } face.push(face[0], face[1]);
  stroke(ctx, [face], { w: 3.6, seed: 61, double: false, halo: 1.4 }); const fp = fill(ctx, [face], CAM.skin, 1, 61, 0.45);
  ctx.save(); ctx.clip(fp); const g = ctx.createRadialGradient(-8 + fx * 0.5, -12, 2, 0, 2, R * 1.25); g.addColorStop(0, 'rgba(255,246,232,0.3)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,50,90,0.3)'); ctx.fillStyle = g; ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8); ctx.restore();
  for (const bx of [-13 + fx * 1.1, 13 + fx * 0.9]) { const gr = ctx.createRadialGradient(bx, 9, 0, bx, 9, 7); gr.addColorStop(0, `rgba(240,120,130,${0.5 + laugh * 0.3})`); gr.addColorStop(1, 'rgba(240,120,130,0)'); ctx.fillStyle = gr; ctx.fillRect(bx - 8, 3, 16, 12); }
  const ey = 2; const happy = laugh > 0.25 || smile > 0.7;
  for (const ex of [-9 + fx * 1.15, 9 + fx * 0.9]) {
    if (open < 0.25 || happy) stroke(ctx, `M${N(ex - 3.4)} ${ey + 1.4} Q${N(ex)} ${ey - 2.6} ${N(ex + 3.4)} ${ey + 1.4}`, { w: 1.6, color: '#2b1b2e', double: false, halo: 0 });
    else { const h = 4.2 * open; ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex + look * 0.6, ey, 2.8, h, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,248,236,0.95)'; ctx.beginPath(); ctx.arc(ex + look * 0.6 + 0.9, ey - h * 0.4, 0.95, 0, TAU); ctx.fill(); }
    const out = ex < fx ? -1 : 1; stroke(ctx, `M${N(ex + out * 2.6)} ${ey - 2.6} l${N(out * 2.4)} -2.2`, { w: 1, color: '#2b1b2e', a: 0.8, double: false, halo: 0 }); // un cil
  }
  const mx = fx * 1.05, my = 12.5; const mo = Math.max(mouth, laugh * (0.6 + 0.4 * Math.abs(Math.sin(t * 17))));
  if (mo > 0.12) { ctx.fillStyle = '#6a2a3a'; ctx.beginPath(); ctx.moveTo(mx - 3 - mo * 2, my - 1); ctx.quadraticCurveTo(mx, my + 2 + mo * 7, mx + 3 + mo * 2, my - 1); ctx.closePath(); ctx.fill(); }
  else { const w = 3.4 + smile * 2.4, c = smile * 2.4; stroke(ctx, `M${N(mx - w / 2)} ${N(my - c * 0.35)} Q${N(mx)} ${N(my + c * 1.5)} ${N(mx + w / 2)} ${N(my - c * 0.35)}`, { w: 1.3, color: '#5a2a3a', double: false, halo: 0 }); }
  ctx.restore();
}

// ---------- Les photos (dessins d'enfance, couleurs un peu passées) ----------
const PH_W = 150, PH_H = 178; const IMG = { x0: -65, y0: -79, x1: 65, y1: 51 };
const CAPTIONS = ['la cabane, CE2', 'premier vélo', 'spectacle de fin d’année'];
function kid(ctx, x, y, r, who, t, o = {}) { // une petite tête d'enfant, version photo
  const L = LINE;
  if (who === 'lui') { for (const sd of [-1, 1]) { const lp = leafPoly(x, y - r * 0.9, -PI / 2 + sd * (0.55 + Math.sin(t * 3 + sd) * 0.05), r * 0.95, r * 0.36); ctx.fillStyle = '#f39a68'; ctx.beginPath(); ctx.moveTo(lp[0], lp[1]); for (let i = 2; i < lp.length; i += 2) ctx.lineTo(lp[i], lp[i + 1]); ctx.fill(); ctx.strokeStyle = L; ctx.lineWidth = 0.9; ctx.stroke(); } }
  else { ctx.strokeStyle = L; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x, y - r * 0.9); ctx.lineTo(x + 1, y - r * 1.6); ctx.stroke(); ctx.fillStyle = CAM.flower; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.beginPath(); ctx.arc(x + 1 + Math.cos(a) * r * 0.25, y - r * 1.7 + Math.sin(a) * r * 0.25, r * 0.2, 0, TAU); ctx.fill(); } }
  ctx.fillStyle = '#f6cfae'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = L; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = L; const lk = o.look || 0; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.33 + lk, y + r * 0.05, r * 0.11, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(240,120,120,0.45)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.55, y + r * 0.35, r * 0.17, 0, TAU); ctx.fill(); }
  ctx.beginPath(); if (o.o) { ctx.fillStyle = '#6a2a3a'; ctx.arc(x + lk, y + r * 0.42, r * 0.16, 0, TAU); ctx.fill(); } else { ctx.strokeStyle = L; ctx.lineWidth = 0.9; ctx.arc(x + lk, y + r * 0.28, r * 0.24, 0.3, PI - 0.3); ctx.stroke(); }
}
const SL = (ctx, pts, w = 1.1, c = LINE) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); };
const SF = (ctx, pts, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); };
function photoScene(ctx, i, t) {
  const g = ctx.createLinearGradient(0, IMG.y0, 0, IMG.y1);
  if (i === 0) {
    g.addColorStop(0, '#a9c6de'); g.addColorStop(1, '#f2e1bf'); ctx.fillStyle = g; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
    SF(ctx, [-65, 30, -30, 24, 10, 28, 65, 22, 65, 51, -65, 51], '#9cbd84');
    SF(ctx, [-12, 51, -9, 10, -16, -4, -6, -2, 0, -20, 6, -2, 14, -6, 6, 10, 10, 51], '#8d6c55'); SL(ctx, [-12, 51, -9, 10, -16, -4], 1); SL(ctx, [6, 10, 10, 51], 1);
    const cb = blob(0, -48, 62, 34, 4, 0.12, 30); SF(ctx, cb, '#79a66e'); SL(ctx, cb, 1.1); for (const [x, y] of [[-30, -60], [24, -40], [-6, -70], [40, -62]]) { ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill(); }
    SF(ctx, [-30, 6, -30, -20, 22, -20, 22, 6], '#cf9f6c'); SL(ctx, [-30, 6, -30, -20, 22, -20, 22, 6, -30, 6], 1.1); for (let y = -14; y < 6; y += 6) SL(ctx, [-30, y, 22, y], 0.6);
    SF(ctx, [-36, -20, -4, -40, 28, -20], '#b9614f'); SL(ctx, [-36, -20, -4, -40, 28, -20], 1.1);
    SF(ctx, [-22, -16, 4, -16, 4, -2, -22, -2], '#2e3050'); const bob = Math.sin(t * 3) * 1.2; kid(ctx, -15, -6 + bob, 6, 'lui', t); kid(ctx, -2, -6 - bob, 6, 'elle', t); SL(ctx, [-22, -16, 4, -16, 4, -2, -22, -2, -22, -16], 1);
    for (let y = 8; y < 50; y += 7) SL(ctx, [12, y, 20, y], 0.9); SL(ctx, [12, 6, 12, 51], 0.9); SL(ctx, [20, 6, 20, 51], 0.9);
    SL(ctx, [-4, -40, -4, -56], 1); const fw = Math.sin(t * 5) * 2; SF(ctx, [-4, -56, 10, -53 + fw, -4, -48], '#f2c64d'); SL(ctx, [-4, -56, 10, -53 + fw, -4, -48], 0.8);
    ctx.save(); ctx.translate(9, -9); ctx.rotate(-0.08); ctx.font = '10px Caveat, cursive'; ctx.fillStyle = '#fff3d6'; ctx.fillText('VAISSEAU', -12, 0); ctx.restore();
  } else if (i === 1) {
    g.addColorStop(0, '#c4d6e4'); g.addColorStop(1, '#f4dcc0'); ctx.fillStyle = g; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
    SF(ctx, [-65, 8, -30, -6, 0, 4, 30, -10, 65, 2, 65, 51, -65, 51], '#a9c78f'); SF(ctx, [-65, 34, 65, 30, 65, 51, -65, 51], '#c9b9a2'); SL(ctx, [-65, 34, 65, 30], 0.8);
    const bx = 6 + Math.sin(t * 1.4) * 4, by = 28; const sp = t * 6;
    for (const wx of [bx - 22, bx + 18]) { ctx.strokeStyle = LINE; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(wx, by, 12, 0, TAU); ctx.stroke(); for (let k = 0; k < 4; k++) { const a = sp + (k * PI) / 4; SL(ctx, [wx - Math.cos(a) * 11, by - Math.sin(a) * 11, wx + Math.cos(a) * 11, by + Math.sin(a) * 11], 0.5); } }
    SL(ctx, [bx - 22, by, bx - 6, by - 16, bx + 10, by - 16, bx + 18, by, bx - 2, by, bx - 6, by - 16], 1.3, '#c4473f'); SL(ctx, [bx + 10, by - 16, bx + 12, by - 24, bx + 18, by - 26], 1.2);
    const kb = Math.abs(Math.sin(t * 6)) * 1.2; SF(ctx, [bx - 10, by - 18, bx - 4, by - 36 - kb, bx + 6, by - 34 - kb, bx + 6, by - 18], '#8a6aa6'); SL(ctx, [bx - 2, by - 30 - kb, bx + 14, by - 24], 1.2); kid(ctx, bx, by - 44 - kb, 7, 'lui', t, { o: true, look: 1 });
    SL(ctx, [bx - 32, by - 26, bx - 44, by - 20, bx - 50, by - 2], 1.2); SL(ctx, [bx - 44, by - 20, bx - 40, by - 2], 1.2); SF(ctx, [bx - 52, by - 22, bx - 46, by - 38, bx - 38, by - 36, bx - 38, by - 22], '#e1a85a');
    SL(ctx, [bx - 40, by - 32, bx - 30, by - 28, bx - 24, by - 22], 1.1); kid(ctx, bx - 44, by - 46, 6.5, 'elle', t, { look: 1 });
    for (let k = 0; k < 3; k++) SL(ctx, [bx - 62 - k * 3, by - 30 + k * 9, bx - 56 - k * 3, by - 30 + k * 9], 0.8);
  } else {
    g.addColorStop(0, '#3b2a46'); g.addColorStop(1, '#6a4a52'); ctx.fillStyle = g; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
    const sg = ctx.createRadialGradient(0, -10, 4, 0, 0, 70); sg.addColorStop(0, 'rgba(255,236,190,0.75)'); sg.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = sg; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
    SF(ctx, [-65, -79, -40, -79, -46, -20, -38, 51, -65, 51], '#9c3e4e'); SF(ctx, [65, -79, 40, -79, 46, -20, 38, 51, 65, 51], '#9c3e4e'); SL(ctx, [-40, -79, -46, -20, -38, 51], 1); SL(ctx, [40, -79, 46, -20, 38, 51], 1);
    SF(ctx, [-65, 38, 65, 38, 65, 51, -65, 51], '#8a6a52'); SL(ctx, [-65, 38, 65, 38], 0.9);
    const wb = Math.sin(t * 2.2) * 0.12; ctx.save(); ctx.translate(-8, 38); ctx.rotate(wb); ctx.translate(8, -38);
    for (const sd of [-1, 0, 1]) { const lp = leafPoly(-8 + sd * 5, -30, -PI / 2 + sd * 0.5, 22, 5); SF(ctx, lp, '#6fae5e'); SL(ctx, lp, 0.9); }
    SF(ctx, [-26, -30, 10, -30, -8, 38], '#ef8a3a'); SL(ctx, [-26, -30, 10, -30, -8, 38, -26, -30], 1.2); for (const y of [-14, 2, 18]) SL(ctx, [-20 + (y + 30) * 0.22, y, -12 + (y + 30) * 0.05, y + 2], 0.8);
    kid(ctx, -8, -14, 8.5, 'aucun', t, { o: true }); ctx.restore();
    const cy = 8 + Math.sin(t * 3 + 1) * 1.5; for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + t * 0.3; ctx.fillStyle = '#f4b3c4'; ctx.beginPath(); ctx.arc(32 + Math.cos(a) * 11, cy + Math.sin(a) * 11, 6, 0, TAU); ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 0.7; ctx.stroke(); }
    kid(ctx, 32, cy, 8, 'elle', t); SF(ctx, [28, cy + 10, 36, cy + 10, 37, 38, 27, 38], '#7cb46d');
  }
}

export class Retrouvailles {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.phase = 'wait';
    this.hero = new Hero({ x: 118, y: 642, s: 1.2, pose: 'table' }); this.hero.hunchK = 0.35; this.hero.setHand('b', 'hold'); this.hero.boots = '#e7bf4c';
    this.cam = new Friend({ x: 440, sitK: 0 }); this.cam.pose.b = 'relax';
    this.cupH = { x: HC, y: TOP }; this.cupC = { x: CC, y: TOP }; this.drag = null; this.clinked = false; this.sipK = 0; this.offer = 0;
    this.photo = null; this.gone = []; this.L = 0; this.held = false; this.ha = []; this.veil = 0; this.packet = null; this.fidget = 0; this.gig = 0;
    this.pass = [{ x: 30, v: 12, s: 0.42, ph: 0, c: '#5b6aa0' }, { x: 330, v: -9, s: 0.38, ph: 2, c: '#9a6a7a' }, { x: 180, v: 16, s: 0.34, ph: 4, c: '#6a8a7a', bike: true }];
    this.motes = new Motes([90, 300, 250, 300, 380, 700, 150, 700], 46, { hue: 44, a: 0.75 });
  }
  async enter() {
    const R = this.opts.replay; const h = this.hero; const C = this.cam;
    camSet(150, 560, 1.75); audio.loop('room', true, 0.55); if (!audio.musicOn) audio.startMusic();
    if (!R) await card('Chapitre sept', 'Retrouvailles', 2.2);
    stamp('le lendemain, 10 h'); camTo(152, 555, 1.65, 0.3);
    if (!R) { this.fidget = 1; h.lookX = 0.55; await sleep(1.6); await say('Elle ne viendra peut-être pas.', { hold: 1.8 }); await sleep(0.3); }
    // la clochette de la porte, quelqu'un entre
    audio.note(19, { kind: 'bell', vel: 0.16 }); audio.note(21, { kind: 'bell', vel: 0.12, delay: 0.14 }); this.fidget = 0; h.lookX = 0.8; h.perkT = 0.5; await sleep(0.3);
    this.phase = 'arrive'; camTo(200, 548, 1.45, 0.7); await until(() => C.x <= 304);
    this.wave = 1; await say('« Salut ! »', { pos: 'high', hold: 1.2 }); this.wave = 0;
    h.smileX = 0.25; await say('« Salut. »', { hold: 1.1 });
    this.phase = 'sit'; await until(() => C.sitK >= 0.99);
    if (!R) { // le silence, un peu gêné : chacun regarde sa tasse
      h.lookX = -0.1; h.lookDown = 1; C.look = -0.4; C.nod = 0.15; this.fiddle = 1; await sleep(2.4); this.fiddle = 0; h.lookDown = 0; C.nod = 0; C.look = 0.3;
      await say('« Bon. »', { pos: 'high', hold: 1 }); }
    this.offer = 1; await say('« On trinque ? »', { pos: 'high', hold: 1.3 });
    this.phase = 'tchin'; h.lookX = 0.5;
    this.hint = { kind: 'drag', x: HC, y: TOP - 14, x2: CC - 24, y2: TOP - 34, label: 'Approche ta tasse de la sienne' };
    await until(() => this.clinked); this.hint = null; await sleep(1.3);
    this.sipT = G.t; await sleep(2.2);
    if (!R) { C.smile = 0.5; await say('« Tu n’as pas changé. »', { pos: 'high', hold: 1.5 }); await say('« Toi non plus. »', { hold: 1.2 }); C.laugh = 0.3; this.giggleT = G.t + 0.8; await say('« Menteur. »', { pos: 'high', hold: 1.1 }); C.laugh = 0; h.smileX = 0.45; await sleep(0.3); }
    await say('« J’ai apporté des photos. »', { pos: 'high', hold: 1.3 });
    this.phase = 'photos';
    const TALK = [
      async () => { await say('« La cabane. Tu te souviens ? »', { pos: 'high', hold: 1.6 }); await say('« Notre vaisseau spatial. »', { hold: 1.4 }); if (!R) await say('« Tu voulais aller sur la Lune. »', { pos: 'high', hold: 1.6 }); },
      async () => { await say('« Ton premier vélo. »', { pos: 'high', hold: 1.3 }); await say('« Tu me tenais. »', { hold: 1.2 }); C.smile = 0.8; await say('« Non. J’avais lâché depuis longtemps. »', { pos: 'high', hold: 2 }); if (!R) { h.smileX = 0.6; await say('Elle avait lâché, et je roulais quand même.', { hold: 2.2 }); } },
    ];
    for (let i = 0; i < 3; i++) {
      this.newPhoto(i); await until(() => this.photo.k > 0.97);
      this.hint = { kind: 'stroke', x: 168, y: 420, x2: 232, y2: 440, label: 'Frotte la photo pour la révéler', key: 'dev' + i, pace: i ? 0.8 : 1 };
      await until(() => this.photo.dev >= 1); this.hint = null; this.revealed(i);
      if (i < 2) { await sleep(0.8); await TALK[i](); this.photo.swipe = true; this.hint = { kind: 'drag', x: 200, y: 430, x2: 330, y2: 470, label: 'Rends-lui la photo', key: 'sw' + i, pace: 0.8 }; await until(() => this.photo.gone); this.hint = null; await sleep(0.3); }
    }
    // la troisième : le spectacle de fin d'année. Il était déguisé en carotte.
    await sleep(0.9); h.worryX = 0.4; h.mouth = 0.3; await say('« Oh non. »', { hold: 1 }); h.mouth = 0;
    C.laugh = 0.35; this.giggleT = G.t; await say('« La carotte ! »', { pos: 'high', hold: 1.2 });
    this.phase = 'laugh'; h.worryX = 0; this.photo.out = true;
    this.hint = { kind: 'hold', x: 200, y: 520, label: 'Garde le doigt posé', pace: 0.7 };
    await until(() => this.L >= 1); this.hint = null; this.phase = 'after'; this.photo.out = true;
    const first = await gather(this, 'rire', { x: 200, y: 510 });
    if (!first) return;
    // on reprend son souffle ; elle s'essuie un œil
    this.phase = 'calm'; await sleep(0.6); C.tb = null; this.wipe = 1; await sleep(1.4); this.wipe = 0;
    await say('« Ça m’avait manqué. »', { pos: 'high', hold: 1.6 }); h.smileX = 0.7; await say('« Moi aussi. »', { hold: 1.3 });
    // le sachet de graines, de sa main à la sienne
    this.packet = { x: 268, y: 560, s: 0, held: 'elle' }; C.pose.b = 'pinch'; await sleep(0.6);
    await say('« Tiens. Pour ton balcon. »', { pos: 'high', hold: 1.4 }); this.packet.give = G.t; await sleep(1.3); this.packet.held = 'lui'; audio.paper(0.12); haptic('tick'); C.pose.b = 'relax'; await sleep(1);
    await say('« Des graines de quoi ? »', { hold: 1.3 }); C.smile = 0.9; await say('« Surprise. »', { pos: 'high', hold: 1.4 });
    await sleep(0.8); this.dir.next();
  }
  newPhoto(i) { this.photo = { i, k: 0, dev: 0, x: 380, y: 470, rot: 0.5, sc: 0.5, swipe: false, gone: false, rub: 0 }; audio.paper(0.16); this.cam.pose.b = 'flat'; }
  revealed(i) { const P = this.photo; audio.arp([9, 12, 14, 16].map((d) => audio.snap(d + i)), { kind: 'glass', vel: 0.22, gap: 0.1 }); haptic('soft');
    burst(G.P, P.x, P.y, { n: 26, speed: 90, hues: [44, 30, 335], life: 1.6, k: 4, s: 2.6, grav: -10 }); this.hero.smileX = Math.max(this.hero.smileX, 0.4 + i * 0.1); this.cam.smile = 0.6; }
  update(dt) {
    const h = this.hero, C = this.cam; const P = this.photo;
    // Camille : elle arrive, fait un signe, s'assoit
    if (this.phase === 'arrive' || (this.phase === 'wait' && false)) { C.walk = true; C.x = Math.max(300, C.x - dt * 68); if (C.x <= 300) C.walk = false; }
    if (this.phase === 'sit' || C.sitK > 0) { if (this.phase !== 'arrive') { C.walk = false; C.sitK = Math.min(1, C.sitK + (this.phase === 'sit' || C.sitK > 0 ? dt / 1.3 : 0)); C.x = lerp(300, 282, easeInOut(C.sitK)); C.y = lerp(FL - 62, 642, easeInOut(C.sitK)); } }
    C.flip = -1; C.look = this.phase === 'arrive' ? 0.3 : C.look;
    // ses mains
    const wave = this.wave ? { x: C.x - 30 + Math.sin(G.t * 9) * 7, y: C.y - 108 } : null;
    let tb = null, ta = wave;
    if (C.sitK > 0.6) tb = { x: this.cupC.x + 14, y: this.cupC.y - 13 };
    if (this.fiddle) ta = { x: C.x - 10 + Math.sin(G.t * 3) * 3, y: C.y - 70 };
    if (P && !P.gone && P.k < 1 && !P.swipe) tb = { x: P.x + 50, y: P.y + 70 };
    if (this.wipe) { const hd = C.head(); ta = { x: hd.x - 12, y: hd.y + 4 + Math.sin(G.t * 8) * 2 }; }
    if (this.packet && this.packet.held === 'elle') tb = { x: this.packet.x + 6, y: this.packet.y + 12 };
    C.ta = ta; C.tb = tb; C.pose.b = this.packet && this.packet.held === 'elle' ? 'pinch' : C.sitK > 0.6 && !(P && P.k < 1 && !P.swipe) ? 'hold' : 'flat';
    // la tasse qu'elle tend pour trinquer (et qui l'invite de plus en plus si on hésite)
    const offer = this.offer && !this.clinked ? 1 : 0; const nud = offer ? G.nudge || 0 : 0;
    this.cupC.y = lerp(this.cupC.y, TOP - offer * (16 + nud * 8) - (this.drag ? 8 : 0), 1 - Math.exp(-dt * 4)); this.cupC.x = lerp(this.cupC.x, CC - offer * (4 + nud * 6 + Math.sin(G.t * 4) * nud * 2), 1 - Math.exp(-dt * 4));
    if (!this.drag) { const sip = this.sipT ? clamp(Math.sin(clamp((G.t - this.sipT) / 2.2, 0, 1) * PI) * 1.4, 0, 1) : 0; this.sipK = sip; const hd = h.head(); const rx = HC, ry = TOP;
      this.cupH.x = lerp(this.cupH.x, lerp(rx, hd.x + 18, sip), 1 - Math.exp(-dt * 5)); this.cupH.y = lerp(this.cupH.y, lerp(ry, hd.y + 30, sip), 1 - Math.exp(-dt * 5)); }
    // lui
    const Lk = this.L; h.blend('table', this.sipK > 0.05 ? 'sip' : 'laughSit', this.sipK > 0.05 ? this.sipK : Lk * 0.8);
    if (this.packet && this.packet.held === 'lui') h.grab('b', this.packet.x - 6, this.packet.y + 12, 1); else h.grab('b', this.cupH.x - 15, this.cupH.y - 13, 1);
    h.setHand('b', this.packet && this.packet.held === 'lui' ? 'pinch' : 'hold');
    if (this.fidget) h.grab('a', HC - 30 + Math.abs(Math.sin(G.t * 7)) * 2, TOP - 4 - Math.abs(Math.sin(G.t * 7)) * 3, 1); else h.grab('a', null);
    h.closeT = Lk > 0.3 ? 1 : this.sipK > 0.6 ? 1 : 0; h.mouth = Lk > 0.15 ? 0.3 + 0.7 * Lk * Math.abs(Math.sin(G.t * 16)) : h.mouth; h.perkT = Math.max(Lk, this.phase === 'laugh' || this.phase === 'after' ? 0.8 : h.perkT);
    if (this.phase === 'laugh' || this.phase === 'after' || this.phase === 'calm') { h.smileX = Math.max(h.smileX, 0.5 + Lk * 0.5); h.blushX = Lk * 0.6; }
    h.y = 642 - Lk * Math.abs(Math.sin(G.t * 19)) * 2.2; h.lookX = this.phase === 'photos' && P ? 0.2 : h.lookDown ? -0.2 : 0.5;
    h.update(dt);
    // le rire : il monte tant que le doigt reste posé, et redescend doucement sinon
    if (this.phase === 'laugh') { if (this.held) { this.L = Math.min(1, this.L + dt / 4.4); G.idle = 0; } else this.L = Math.max(0, this.L - dt / 4); }
    else if (this.phase === 'after' || this.phase === 'calm') this.L = Math.max(0, this.L - dt / (this.phase === 'after' ? 6 : 2.5));
    if (this.phase === 'laugh' || this.phase === 'after' || this.phase === 'calm') C.laugh = Math.max(0.22 * (this.phase === 'laugh' ? 1 : 0), this.L);
    const lg = Math.max(C.laugh, this.L);
    if (lg > 0.15 && G.t > this.gig) { this.gig = G.t + rand(0.13, 0.26) / (0.5 + lg); const who = Math.random() < 0.5; const hd = who ? h.head() : C.head();
      audio.note(audio.snap((rand(12, 19) | 0) + (who ? 0 : 2)), { kind: 'keys', vel: 0.06 + lg * 0.12, pan: who ? -0.3 : 0.3 }); audio.hiss({ f: who ? 1100 : 1500, q: 4, a: 0.012 + lg * 0.03, dec: 0.07 });
      if (lg > 0.3) this.ha.push({ x: hd.x + (who ? -10 : 10) + rand(-6, 6), y: hd.y - 34, t: G.t, d: who ? -1 : 1, s: rand(0.8, 1.2) });
      if (lg > 0.55 && Math.random() < 0.4) { audio.thock(rand(500, 700), 0.03); } if (lg > 0.6) haptic('tick');
      if (Math.random() < lg) G.P.add(hd.x + rand(-20, 20), hd.y + rand(-10, 10), rand(-20, 20), rand(-30, -10), { h: rand(20, 50), life: rand(1.4, 2.4), k: 3, s: rand(2, 3.4), drag: 1, grav: -8, tur: 10 }); }
    if (this.giggleT && G.t > this.giggleT && C.laugh > 0 && this.phase !== 'laugh' && this.phase !== 'after') { /* petit rire déjà géré */ }
    this.ha = this.ha.filter((q) => G.t - q.t < 1.8);
    C.update(dt);
    // la photo
    if (P) { if (!P.gone) { if (!P.drag) { const out = P.out; const tx = out ? 330 : 200, ty = out ? 600 : 440; P.k = Math.min(1, P.k + dt / 0.9); const e = easeOut(P.k);
        if (!P.swipe || P.out) { P.x = lerp(P.x, out ? tx : lerp(380, tx, e), out ? 1 - Math.exp(-dt * 5) : 1); P.y = lerp(P.y, out ? ty : lerp(470, ty, e), out ? 1 - Math.exp(-dt * 5) : 1); P.rot = lerp(P.rot, out ? 0.6 : -0.05 + Math.sin(G.t * 0.7) * 0.01, 1 - Math.exp(-dt * 6)); P.sc = lerp(P.sc, out ? 0.2 : 1, 1 - Math.exp(-dt * 6)); if (out && P.sc < 0.24) P.gone = true; }
        else { P.x = lerp(P.x, 200, 1 - Math.exp(-dt * 9)); P.y = lerp(P.y, 440, 1 - Math.exp(-dt * 9)); P.rot = lerp(P.rot, -0.05, 1 - Math.exp(-dt * 9)); } } } }
    this.veil = lerp(this.veil, P && !P.gone && !P.out ? 1 : 0, 1 - Math.exp(-dt * 3));
    if (this.packet && this.packet.give) { const u = easeInOut(clamp((G.t - this.packet.give) / 1.2, 0, 1)); const hd = h.head(); this.packet.x = lerp(268, this.packet.held === 'lui' ? hd.x + 30 : 196, u); this.packet.y = lerp(560, this.packet.held === 'lui' ? hd.y + 34 : 556, u); this.packet.s = 1; }
    if (this.packet && this.packet.held === 'lui') { const hd = h.head(); this.packet.x = lerp(this.packet.x, hd.x + 32, 1 - Math.exp(-dt * 3)); this.packet.y = lerp(this.packet.y, hd.y + 36, 1 - Math.exp(-dt * 3)); }
    for (const q of this.pass) { q.x += q.v * dt; q.ph += dt * 7; if (q.x > 380) q.x = 20; if (q.x < 20) q.x = 380; }
    if (Math.random() < dt * 0.25) audio.hiss({ f: rand(2500, 4000), q: 8, a: 0.006, dec: 0.05, pan: rand(-0.6, 0.6) }); // les petits bruits du café
  }
  down(p) {
    G.idle = 0; const P = this.photo;
    if (this.phase === 'tchin' && !this.clinked && dist(p.x, p.y, this.cupH.x, this.cupH.y - 14) < 46) { this.drag = { ox: this.cupH.x - p.x, oy: this.cupH.y - p.y }; audio.thock(300, 0.06); haptic('tick'); return; }
    if (this.phase === 'photos' && P && !P.gone && P.k > 0.9) { const inside = Math.abs(p.x - P.x) < PH_W / 2 + 10 && Math.abs(p.y - P.y) < PH_H / 2 + 10;
      if (inside && P.swipe) { P.drag = { ox: P.x - p.x, oy: P.y - p.y, x0: p.x }; audio.paper(0.08); } else if (inside) { this.rub = { x: p.x, y: p.y }; } return; }
    if (this.phase === 'laugh') { this.held = true; haptic('soft'); }
  }
  move(p) {
    const P = this.photo;
    if (this.drag) { G.idle = 0; this.cupH.x = clamp(p.x + this.drag.ox, 150, this.cupC.x - 18); this.cupH.y = clamp(p.y + this.drag.oy, TOP - 50, TOP); if (dist(this.cupH.x, this.cupH.y, this.cupC.x, this.cupC.y) < 30) this.clink(); return; }
    if (P && P.drag) { G.idle = 0; P.x = p.x + P.drag.ox; P.y = p.y + P.drag.oy; P.rot = -0.05 + (P.x - 200) * 0.003; return; }
    if (this.rub && P && P.dev < 1) { const d = dist(p.x, p.y, this.rub.x, this.rub.y); this.rub = { x: p.x, y: p.y }; if (Math.abs(p.x - P.x) > PH_W / 2 + 14 || Math.abs(p.y - P.y) > PH_H / 2 + 14) return; G.idle = 0;
      P.dev = Math.min(1, P.dev + d / 620); P.rub = 1; audio.rustle(d * 0.6); if (Math.random() < d * 0.02) haptic('tick');
      if (Math.random() < d * 0.05) G.P.add(p.x, p.y, rand(-20, 20), rand(-20, 4), { h: rand(30, 50), life: rand(0.8, 1.4), k: 4, s: rand(1.6, 2.6), drag: 2, grav: -10, tur: 6 }); }
  }
  up() {
    const P = this.photo; this.held = false; this.rub = null;
    if (this.drag) { this.drag = null; }
    if (P && P.drag) { const dx = P.x - 200; P.drag = null; if (dx > 50) { P.out = true; audio.whoosh(0.06, false); haptic('tick'); this.cam.pose.b = 'flat'; } }
  }
  clink() {
    if (this.clinked) return; this.clinked = true; this.drag = null; this.offer = 0; audio.clink(14); audio.note(audio.snap(16), { kind: 'glass', vel: 0.2, delay: 0.06 }); haptic('strong');
    const x = (this.cupH.x + this.cupC.x) / 2, y = this.cupH.y - 20; burst(G.P, x, y, { n: 26, speed: 90, hues: [44, 30, 20], life: 1.4, k: 4, s: 2.6, grav: 20, ring: true });
    for (let i = 0; i < 6; i++) G.P.add(x + rand(-6, 6), y + 4, rand(-40, 40), rand(-90, -40), { h: 26, life: 0.9, k: 1, s: 2, drag: 1, grav: 260, tur: 0 });
    this.hero.smileX = 0.5; this.cam.smile = 0.7; this.cam.laugh = 0.2; setTimeout(() => { this.cam.laugh = 0; }, 900);
  }
  drawBack(ctx) {
    const v = view(); const t = G.t;
    fill(ctx, 'M-300 -100 L700 -100 L700 1000 L-300 1000 Z', '#1d1a40', 1, 701, 0.55);
    // la grande vitrine : la rue au soleil du matin, des passants
    const W = [52, 300, 348, 566]; const wd = `M${W[0]} ${W[1]} L${W[2]} ${W[1]} L${W[2]} ${W[3]} L${W[0]} ${W[3]} Z`;
    ctx.save(); ctx.beginPath(); ctx.rect(W[0], W[1], W[2] - W[0], W[3] - W[1]); ctx.clip();
    const sg = ctx.createLinearGradient(0, W[1], 0, W[3]); sg.addColorStop(0, '#8fb0d8'); sg.addColorStop(0.55, '#e9cfaa'); sg.addColorStop(1, '#f1c896'); ctx.fillStyle = sg; ctx.globalAlpha = 0.75 + 0.2 * G.color.or; ctx.fillRect(W[0], W[1], W[2] - W[0], W[3] - W[1]); ctx.globalAlpha = 1;
    obj(ctx, 'M40 566 L40 380 L66 362 L120 362 L120 340 L134 340 L134 362 L150 362 L150 566 Z', { fill: '#d9b08c', w: 1.1, seed: 711, a: 0.6, wash: 'peche', wa: 0.3 });
    obj(ctx, 'M150 566 L150 352 Q205 322 262 352 L262 566 Z', { fill: '#c99a86', w: 1.1, seed: 712, a: 0.6, wash: 'rose', wa: 0.25 });
    obj(ctx, 'M262 566 L262 372 L340 372 L352 390 L352 566 Z', { fill: '#d6ba90', w: 1.1, seed: 713, a: 0.6, wash: 'or', wa: 0.3 });
    for (const [x, y] of [[62, 400], [96, 400], [62, 450], [96, 450], [170, 380], [216, 380], [170, 430], [216, 430], [280, 400], [314, 400], [280, 450], [314, 450]]) { fill(ctx, `M${x} ${y} L${x + 22} ${y} L${x + 22} ${y + 30} L${x} ${y + 30} Z`, '#40456e', 0.55, x + y, 0.2); stroke(ctx, `M${x} ${y} L${x + 22} ${y} L${x + 22} ${y + 30} L${x} ${y + 30} Z M${x + 11} ${y} L${x + 11} ${y + 30}`, { w: 0.8, a: 0.35, double: false, halo: 0 }); }
    for (let i = 0; i < 7; i++) { const x0 = 164 + i * 13; fill(ctx, `M${x0} 486 L${x0 + 13} 486 L${x0 + 15} 504 L${x0 - 2} 504 Z`, i % 2 ? '#f1e2c4' : '#d96a5a', 0.7, 720 + i, 0.1); } stroke(ctx, 'M160 486 L256 486 M160 504 Q208 512 258 504', { w: 0.9, a: 0.5, double: false });
    // la terrasse d'en face, deux silhouettes attablées, et des passants
    for (const [x, c] of [[118, '#6a5a8a'], [292, '#7a6a6a']]) { ctx.globalAlpha = 0.55; fill(ctx, [blob(x, 520, 9, 8, x, 0.05, 14)], '#e2bfa6', 1, x, 0.2); fill(ctx, [blob(x, 541, 11, 13, x + 1, 0.06, 14)], c, 1, x + 1, 0.2); ctx.globalAlpha = 1; }
    stroke(ctx, 'M100 556 L136 556 M118 556 L118 566 M276 556 L310 556 M293 556 L293 566', { w: 0.9, a: 0.4, double: false });
    for (const q of this.pass) { const y = 562; const bob = Math.abs(Math.sin(q.ph)) * 2; ctx.globalAlpha = 0.5; fill(ctx, [blob(q.x, y - 62 * q.s * 2 - bob, 8 * q.s * 2, 7.5 * q.s * 2, q.ph, 0.04, 14)], '#e8c3a8', 1, 3, 0.2); fill(ctx, [blob(q.x, y - 36 * q.s * 2 - bob, 9 * q.s * 2, 15 * q.s * 2, 2, 0.05, 14)], q.c, 1, 4, 0.2);
      if (q.bike) { ctx.strokeStyle = '#2e2a4a'; ctx.lineWidth = 1; for (const d of [-9, 9]) { ctx.beginPath(); ctx.arc(q.x + d, y - 6, 6, 0, TAU); ctx.stroke(); } } ctx.globalAlpha = 1; }
    const sh = ctx.createLinearGradient(W[0], W[1], W[0] + 120, W[3]); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,248,230,0.1)'); sh.addColorStop(0.6, 'rgba(255,255,255,0)'); ctx.fillStyle = sh; ctx.fillRect(W[0], W[1], W[2] - W[0], W[3] - W[1]);
    ctx.restore();
    stroke(ctx, wd, { w: 1.8, seed: 714 }); stroke(ctx, 'M151 300 L151 566 M249 300 L249 566', { w: 1.4, seed: 715 }); handText(ctx, 'café', 168, 330, { size: 22, font: 'Caveat', color: '#f3d5a9', a: 0.35, seed: 3 });
    obj(ctx, 'M40 566 L360 566 L356 576 L44 576 Z', { w: 1.2, seed: 716, fill: '#2b2445' });
    // lambris, sol
    stroke(ctx, 'M-100 640 L500 640', { w: 1.2, a: 0.6, seed: 717 }); let ln = ''; for (let x = -40; x < 460; x += 36) ln += `M${x} 646 L${x} 694 `; stroke(ctx, ln, { w: 0.8, a: 0.25, double: false });
    fill(ctx, 'M-300 700 L700 700 L700 1000 L-300 1000 Z', '#171536', 1, 718, 0.5); stroke(ctx, 'M-300 700 L700 700', { w: 1.4, seed: 719 });
    let tl = ''; for (let x = -200; x < 600; x += 44) tl += `M${x} 700 L${x - 60} 900 `; stroke(ctx, tl + 'M-300 760 L700 760 M-300 840 L700 840', { w: 0.8, a: 0.2, double: false });
    // une guirlande d'ampoules
    let gl = 'M30 262'; for (let i = 1; i <= 16; i++) { const x = 30 + i * 22; const y = 262 + Math.sin((i / 16) * PI) * 26; gl += ` L${x} ${N(y)}`; } stroke(ctx, gl, { w: 1, a: 0.6, double: false });
    for (let i = 1; i < 16; i++) { const x = 30 + i * 22, y = 266 + Math.sin((i / 16) * PI) * 26; ctx.fillStyle = '#ffd98a'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(x, y + 3, 2.6, 3.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    // une plante qui retombe, une grande plante dans un pot
    stroke(ctx, 'M74 230 L66 256 M74 230 L82 256', { w: 0.9, a: 0.6, double: false }); obj(ctx, 'M58 256 L90 256 L86 276 L62 276 Z', { w: 1.2, seed: 721, wash: 'peche', wa: 0.3 });
    for (let i = 0; i < 4; i++) { const x0 = 62 + i * 8; let d = `M${x0} 270`; for (let k = 1; k <= 6; k++) d += ` L${N(x0 + Math.sin(t * 0.8 + i + k * 0.7) * 3 + (i - 1.5) * k)} ${270 + k * 11}`; stroke(ctx, d, { w: 1, a: 0.6, double: false }); for (let k = 1; k <= 5; k++) { const lp = leafPoly(x0 + (i - 1.5) * k + Math.sin(t * 0.8 + i + k * 0.7) * 3, 270 + k * 11, PI / 2 + (k % 2 ? 0.8 : -0.8), 7, 2.8); fill(ctx, [lp], '#5f9a6a', 0.85, i * 10 + k, 0.3); } }
    for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i - 2.5) * 0.36 + Math.sin(t * 0.9 + i) * 0.04; const lp = leafPoly(30, 650, a, 70 + (i % 3) * 14, 14); stroke(ctx, [lp], { w: 1.2, double: false, halo: 0.8 }); fill(ctx, [lp], '#2f5a4e', 1, 730 + i, 0.5); wash(ctx, [lp], 'sauge', 0.4); }
    obj(ctx, 'M10 650 L52 650 L48 700 L14 700 Z', { w: 1.3, seed: 736, wash: 'peche', wa: 0.35 });
  }
  drawTable(ctx) {
    obj(ctx, 'M134 586 L266 586 Q270 586 270 590 L268 595 L132 595 L130 590 Q130 586 134 586 Z', { w: 1.5, seed: 741, fill: '#3a2c4a', wash: 'peche', wa: 0.2 });
    obj(ctx, 'M196 595 L204 595 L203 690 L197 690 Z M172 700 Q200 684 228 700 Z', { w: 1.3, seed: 742 });
  }
  chair(ctx, x, dir) { const d = `M${x} 646 L${x + dir * 32} 646 L${x + dir * 32} 652 L${x} 652 Z M${x + dir * 4} 652 L${x + dir * 2} 700 M${x + dir * 28} 652 L${x + dir * 31} 700 M${x + dir * 2} 646 Q${x - dir * 6} 600 ${x + dir * 2} 566 Q${x + dir * 8} 560 ${x + dir * 6} 574 Q${x} 606 ${x + dir * 6} 646`; obj(ctx, d, { w: 1.3, seed: 750 + x, fill: '#2a2140' }); }
  draw(ctx) {
    const h = this.hero, C = this.cam; this.drawBack(ctx);
    this.chair(ctx, 86, 1); this.chair(ctx, 314, -1);
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; for (const x of [118, C.x]) { ctx.beginPath(); ctx.ellipse(x + 10, FL + 2, 30, 4, 0, 0, TAU); ctx.fill(); } ctx.beginPath(); ctx.ellipse(200, FL + 2, 34, 4, 0, 0, TAU); ctx.fill();
    const shake = this.L > 0.5 ? (this.L - 0.5) * 2 : 0; const jit = () => (shake ? (Math.random() - 0.5) * 1.6 * shake : 0);
    h.draw(ctx, () => {
      C.draw(ctx, 'back'); this.drawTable(ctx);
      cup(ctx, this.cupC.x + jit(), this.cupC.y, 1, { band: '#7fb2c4', rot: jit() * 0.04 }); steam(ctx, this.cupC.x, this.cupC.y - 30, this.clinked ? 0.4 : 0.8, G.t, 2);
      if (this.sipK < 0.3) cup(ctx, this.cupH.x + jit(), this.cupH.y, -1, { rot: jit() * 0.04 });
      C.draw(ctx, 'front');
    });
    if (this.sipK >= 0.3) cup(ctx, this.cupH.x, this.cupH.y, -1, { rot: 0.25 * this.sipK });
    steam(ctx, this.cupH.x, this.cupH.y - 30, this.sipK > 0.3 ? 0 : this.clinked ? 0.4 : 0.8, G.t, 5);
    for (const q of this.ha) { const u = (G.t - q.t) / 1.8; handText(ctx, 'ha', q.x + q.d * u * 20 + Math.sin(u * 7) * 3, q.y - u * 40, { size: 15 * q.s * (0.7 + u * 0.5), font: 'Caveat', color: INK, a: Math.sin(u * PI) * 0.8, seed: q.t * 10 }); }
    if (this.packet && this.packet.s > 0) this.drawPacket(ctx, this.packet.x, this.packet.y, this.packet.held === 'lui' ? -0.12 : 0.15);
    this.foreground(ctx);
    // les photos, au premier plan
    if (this.veil > 0.01) { ctx.globalAlpha = 0.38 * this.veil; ctx.fillStyle = '#05071c'; const v = view(); ctx.fillRect(v.x0 - 10, v.y0 - 10, v.x1 - v.x0 + 20, v.y1 - v.y0 + 20); ctx.globalAlpha = 1; }
    const P = this.photo; if (P && !P.gone) this.drawPhoto(ctx, P);
  }
  foreground(ctx) { // au premier plan, flous et sombres : le dossier d'une banquette, une grande feuille, un bout de table voisine
    const t = G.t; ctx.save(); ctx.globalAlpha = 0.92;
    for (let i = 0; i < 5; i++) { const a = -PI / 2 - 0.9 + i * 0.32 + Math.sin(t * 0.6 + i) * 0.03; const lp = leafPoly(-6, 860, a, 120 + (i % 2) * 30, 24); fill(ctx, [lp], '#0f1a2a', 1, 780 + i, 0.4); stroke(ctx, [lp], { w: 1.4, a: 0.5, double: false, halo: 0.6 }); }
    const tb = 'M300 806 L460 806 L460 820 L300 820 Z M318 820 L322 900'; obj(ctx, tb, { w: 1.4, seed: 790, fill: '#141030' });
    ctx.restore(); cup(ctx, 352, 806, 1, { band: '#c9a0d0', coffee: false });
    fill(ctx, 'M150 826 Q200 816 250 826 L250 900 L150 900 Z', '#120f2c', 0.9, 791, 0.3); stroke(ctx, 'M150 826 Q200 816 250 826', { w: 1.4, a: 0.6, seed: 792 });
  }
  drawPacket(ctx, x, y, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const d = 'M-11 -15 L11 -15 L11 15 L-11 15 Z'; fill(ctx, d, '#e9d8b4', 1, 761, 0.4); stroke(ctx, d + ' M-11 -11 L11 -11', { w: 1.1, double: false, halo: 0.6 });
    ctx.strokeStyle = '#4e7a48'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -2); ctx.stroke(); ctx.fillStyle = '#f39a68'; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 3, -4 + Math.sin(a) * 3, 2, 0, TAU); ctx.fill(); }
    ctx.font = '7px Caveat, cursive'; ctx.fillStyle = '#4a3a52'; ctx.textAlign = 'center'; ctx.fillText('graines', 0, 13.5); ctx.textAlign = 'left'; ctx.restore();
  }
  drawPhoto(ctx, P) {
    ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.rot); ctx.scale(P.sc, P.sc); const t = G.t;
    ctx.fillStyle = 'rgba(3,4,20,0.45)'; ctx.beginPath(); ctx.roundRect(-PH_W / 2 + 5, -PH_H / 2 + 7, PH_W, PH_H, 4); ctx.fill();
    const fr = rrect(-PH_W / 2, -PH_H / 2, PH_W / 2, PH_H / 2, 3); fill(ctx, [fr], PAPER, 1, 770 + P.i, 0.35);
    ctx.save(); ctx.beginPath(); ctx.rect(IMG.x0, IMG.y0, 130, 130); ctx.clip();
    ctx.fillStyle = '#20223f'; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
    const dv = smooth(0, 1, P.dev); ctx.globalAlpha = 0.25 + dv * 0.75; photoScene(ctx, P.i, P.dev >= 1 ? t : 0); ctx.globalAlpha = 1;
    // le voile laiteux d'une photo qui n'est pas encore revenue
    if (dv < 1) { ctx.globalAlpha = (1 - dv) * 0.92; ctx.fillStyle = '#cdc6c4'; ctx.fillRect(IMG.x0, IMG.y0, 130, 130); ctx.globalAlpha = (1 - dv) * 0.5; for (let k = 0; k < 6; k++) { const yy = IMG.y0 + 10 + k * 22; ctx.fillStyle = k % 2 ? '#e2ddd8' : '#bfb8bb'; ctx.fillRect(IMG.x0, yy, 130, 9); } ctx.globalAlpha = 1; }
    // un reflet qui glisse sur le papier glacé (il invite à frotter)
    const nud = G.nudge || 0; const sx = ((t * 0.25) % 1.6) * 220 - 160; const gg = ctx.createLinearGradient(sx, -80, sx + 60, 50); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, `rgba(255,252,240,${0.08 + nud * 0.14})`); gg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gg; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
    ctx.restore(); ctx.strokeStyle = 'rgba(60,40,60,0.5)'; ctx.lineWidth = 0.8; ctx.strokeRect(IMG.x0, IMG.y0, 130, 130);
    stroke(ctx, [fr], { w: 1.4, a: 0.9, double: false, halo: 0.8 });
    if (P.dev > 0.6) handText(ctx, CAPTIONS[P.i], -PH_W / 2 + 14, PH_H / 2 - 16, { size: 15, font: 'Caveat', color: '#4a3a52', a: smooth(0.6, 1, P.dev), seed: P.i });
    ctx.restore();
  }
  light(ctx) {
    const t = G.t; shafts(ctx, [70, 300, 250, 300], [150, 700, 400, 700], 44, 0.05 + 0.02 * G.color.or, t, 7, 71);
    glow(ctx, 200, 440, 260, 40, 0.12); for (let i = 1; i < 16; i++) { const x = 30 + i * 22, y = 269 + Math.sin((i / 16) * PI) * 26; glow(ctx, x, y, 16, 40, 0.3 + 0.08 * Math.sin(t * 2 + i * 1.7)); }
    glow(ctx, this.cupH.x, this.cupH.y - 26, 26, 38, 0.15); glow(ctx, this.cupC.x, this.cupC.y - 26, 26, 38, 0.15); reflect(ctx, 200, FL, 90, 70, 0.08, 40);
    const lg = Math.max(this.L, this.cam.laugh); if (lg > 0.05) { glow(ctx, 200, 520, 200, 30, 0.12 * lg); }
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.5 + this.L * 0.4, t, [335, 44], Math.sin(this.hero.ph));
    if (this.photo && !this.photo.gone && this.photo.dev >= 1) glow(ctx, this.photo.x, this.photo.y - 14, 120, 44, 0.12);
  }
}

// =====================================================================================================================
// Chapitre huit — Un jour gris
// =====================================================================================================================
const PF = 790, SILL = 668; const WIN = { x0: 64, x1: 330, y0: 250, y1: 656 }; const POT = { x: 278, base: 668 }; const SOIL = POT.base - 49;
const RAIN = [1, 0.75, 0.4, 0.12, 0, 0]; const CLOUD = [1, 0.85, 0.55, 0.3, 0.12, 0.05];
const SUN = (u) => { const a = PI * (1 - u); return { x: 197 + Math.cos(a) * 112, y: 578 - Math.sin(a) * 250 }; };
const PK0 = 236, CAN0 = 164;

/** La pousse : g de 0 à 5 (crosse qui sort, cotylédons, vraies feuilles, bouton, fleur). k : couleur (0 gris, 1 vive). */
function sprout(ctx, x, y, g, t, k, open = 0) {
  if (g <= 0.02) return; const sway = Math.sin(t * 1.2) * 1.6 * Math.min(1, g / 2) + Math.sin(t * 2.7) * 0.5;
  const H = g < 1 ? 16 * easeOut(g) : g < 2 ? 16 + 10 * (g - 1) : g < 3 ? 26 + 34 * easeInOut(g - 2) : g < 4 ? 60 + 34 * easeInOut(g - 3) : 94 + 10 * easeInOut(g - 4);
  const hook = clamp(1.4 - g, 0, 1); const green = mixc('#8a8f88', '#6fb35e', k); const greenHi = mixc('#a5aaa3', '#a8dc8a', k);
  const tipX = x + sway + hook * 6, tipY = y - H + hook * 7; const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(x + sway * u * u + Math.sin(u * 3) * 1.2 + hook * 7 * Math.sin(u * PI * 0.9) * u, y - H * u + hook * 8 * u * u * u); }
  stroke(ctx, [pts], { w: 3.6, color: INK, double: false, halo: 1 }); stroke(ctx, [pts], { w: 2, color: green, double: false, halo: 0 });
  const at = (u) => [x + sway * u * u + Math.sin(u * 3) * 1.2, y - H * u];
  const leaf = (ox, oy, a, len, w, sd, col) => { const lp = leafPoly(ox, oy, a, len, w); stroke(ctx, [lp], { w: 2.6, double: false, halo: 1, seed: sd }); fill(ctx, [lp], col, 1, sd, 0.4); stroke(ctx, [[ox, oy, ox + Math.cos(a) * len * 0.8, oy + Math.sin(a) * len * 0.8]], { w: 0.8, color: greenHi, a: 0.8, double: false, halo: 0 }); };
  // vraies feuilles (deux paires) qui se déroulent
  if (g > 2) { const u = easeOut(clamp(g - 2, 0, 1)); const [lx, ly] = at(0.5); for (const sd of [-1, 1]) leaf(lx, ly, -PI / 2 + sd * (1.15 - 0.2 * u) + Math.sin(t * 1.4 + sd) * 0.05, 4 + 20 * u, 2 + 6 * u, 800 + sd, green); }
  if (g > 3) { const u = easeOut(clamp(g - 3, 0, 1)); const [lx, ly] = at(0.78); for (const sd of [-1, 1]) leaf(lx, ly, -PI / 2 + sd * (0.95 - 0.15 * u) + Math.sin(t * 1.5 + sd * 2) * 0.05, 3 + 16 * u, 2 + 5 * u, 810 + sd, green); }
  // cotylédons : deux feuilles rondes, d'abord serrées dans la crosse, puis qui s'ouvrent
  if (g > 0.6) { const u = easeOut(clamp((g - 0.9) / 1.1, 0, 1)); const sz = lerp(5, 10, u) * (g > 3 ? 0.85 : 1); const [cx, cy] = g < 1.4 ? [tipX, tipY] : at(g > 3 ? 0.98 : 1);
    for (const sd of [-1, 1]) { const a = -PI / 2 + sd * lerp(0.12, 1.25, u) + hook * 1.9; const lp = blob(cx + Math.cos(a) * sz * 0.9, cy + Math.sin(a) * sz * 0.9, sz, sz * 0.62, sd + 3, 0.04, 16); stroke(ctx, [lp], { w: 2.4, double: false, halo: 1, seed: 820 + sd }); fill(ctx, [lp], greenHi, 1, 820 + sd, 0.4); } }
  // le bouton, puis la fleur (corail, comme ses feuilles à lui)
  if (g > 3.4) { const [bx, by] = at(1); const b = easeOut(clamp((g - 3.4) / 0.6, 0, 1)); const o = easeOut(open);
    if (o < 0.98) { const bud = [bx, by, bx - 5 * b, by - 6 * b, bx, by - 14 * b, bx + 5 * b, by - 6 * b, bx, by]; stroke(ctx, [bud], { w: 2.4, double: false, halo: 1 }); fill(ctx, [bud], mixc('#9a9096', '#f4a07a', k), 1 - o, 830, 0.4); }
    if (o > 0.02) { for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i / 6) * TAU + o * 0.3 + Math.sin(t + i) * 0.03; const lp = leafPoly(bx, by - 6, a, 4 + 13 * o, 2 + 5 * o); stroke(ctx, [lp], { w: 2.2, double: false, halo: 1.2, seed: 840 + i }); fill(ctx, [lp], i % 2 ? '#f39a68' : '#f7b88a', 1, 840 + i, 0.35); }
      ctx.fillStyle = '#ffd66e'; ctx.beginPath(); ctx.arc(bx, by - 6, 3.4 * o, 0, TAU); ctx.fill(); }
  }
}

export class Plante {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; G.warm = G.warmT = Math.min(G.warmT, 0.45);
    this.hero = new Hero({ x: 90, y: PF - 52 * 1.3, s: 1.3, pose: 'stand' }); this.hero.hunchK = 1; this.hero.flip = 1; this.hero.lookX = 0.4;
    this.step = 'intro'; this.close = 0; this.tear = 0; this.pk = { x: PK0, y: SILL, rot: 0, carry: null, lying: 0 }; this.seeds = []; this.seed = null; this.depth = 0; this.cover = 0; this.wet = 0;
    this.can = { x: CAN0, y: SILL - 2, tilt: 0, carry: null }; this.drops = []; this.strip = null; this.crumbs = [];
    this.day = 0; this.u = 0.0; this.g = 0; this.gT = 0; this.open = 0; this.night = 0; this.rainK = 1; this.cloudK = 1; this.grey = 1; this.drag = null; this.hand = null; this.cal = 1; this.calFlip = -9;
    this.rain = []; for (let i = 0; i < 90; i++) this.rain.push({ x: rand(WIN.x0 - 40, WIN.x1), y: rand(WIN.y0, WIN.y1), z: rand(0.4, 1) });
    this.streaks = Array.from({ length: 9 }, () => ({ x: rand(WIN.x0 + 6, WIN.x1 - 6), y: rand(WIN.y0, WIN.y1 - 60), v: rand(4, 14), l: rand(10, 30) }));
    this.motes = new Motes([WIN.x0, WIN.y1, WIN.x1, WIN.y1, 360, PF, -40, PF], 30, { hue: 44, a: 0.6 }); Object.defineProperty(this, 'motesK', { get: () => this.dayLight() * (1 - this.cloudK * 0.8) });
  }
  dayLight() { return (1 - this.night) * (0.25 + 0.75 * Math.sin(clamp(this.u, 0, 1) * PI)); }
  async enter() {
    const R = this.opts.replay; const h = this.hero;
    camSet(200, 530, 1.1); audio.loop('rain', true, 1); audio.loop('room', true, 0.5); audio.hush(true, 2);
    if (!R) await card('Chapitre huit', 'Un jour gris', 2.2);
    stamp('quelques jours plus tard');
    if (!R) { await sleep(1); h.sigh(); await sleep(0.8); await say('Aujourd’hui, c’est plus difficile.', { hold: 2.2 }); await sleep(0.8); h.lookX = 0.7; this.glint = 1; await sleep(1.2); await say('Le sachet de Camille.', { hold: 1.6 }); await say('Pas grave.', { hold: 1.2 }); await say('Je peux au moins faire ça.', { hold: 1.8 }); }
    // plan serré sur le rebord de la fenêtre : sa main entre dans le champ
    this.close = 1; camTo(244, 604, 2.35, 1.1); await sleep(1.2);
    this.step = 'tear'; this.hint = { kind: 'drag', x: PK0 - 14, y: SILL - 41, x2: PK0 + 14, y2: SILL - 41, label: 'Déchire le haut du sachet' };
    await until(() => this.tear >= 1); this.hint = null; await sleep(0.4);
    this.step = 'pour'; this.hint = { kind: 'drag', x: PK0, y: SILL - 20, x2: POT.x - 22, y2: SILL - 70, label: 'Verse une graine dans le pot' };
    await until(() => this.seed && this.seed.landed); this.hint = null; await sleep(0.8);
    this.step = 'press'; this.hint = { kind: 'hold', x: this.seed.x, y: this.seed.y, label: 'Enfonce la graine' };
    await until(() => this.depth >= 1); this.hint = null; await sleep(0.5);
    this.step = 'cover'; this.hint = { kind: 'stroke', x: POT.x - 22, y: SOIL - 4, x2: POT.x + 22, y2: SOIL - 4, label: 'Recouvre-la de terre' };
    await until(() => this.cover >= 1); this.hint = null; await sleep(0.5);
    this.step = 'water'; camTo(236, 604, 2.3, 1); this.hint = { kind: 'drag', x: CAN0 + 2, y: SILL - 24, x2: POT.x - 74, y2: SILL - 60, label: 'Arrose doucement' };
    await until(() => this.wet >= 1); this.hint = null; this.step = 'rest'; audio.loop('pour', false); await sleep(1.2);
    if (!R) await say('Voilà.', { hold: 1.2 });
    // les jours : on pousse le soleil d'un bout à l'autre du ciel
    this.close = 0; camTo(200, 530, 1.1, 0.9); await sleep(1.6);
    if (!R) await say('Maintenant, il faut attendre.', { hold: 1.8 });
    const LINES = ['Oh. Quelque chose.', '', 'Elle pousse vers la lumière.', 'Demain, peut-être.'];
    for (let d = 1; d <= 5; d++) {
      this.step = 'sun'; this.u = 0; const s0 = SUN(0.02); this.hint = { kind: 'drag', x: s0.x, y: s0.y, x2: 197, y2: 340, label: 'Fais glisser le soleil', pace: d > 1 ? 0.6 : 1, key: 'sun' + d };
      if (d < 5) { await until(() => this.u >= 0.97); this.hint = null; this.step = 'night'; await this.nightfall(d); if (LINES[d - 1] && !R) say(LINES[d - 1], { hold: 1.8 }); await sleep(1.2); }
      else { await until(() => this.u >= 0.5); this.hint = null; this.step = 'bloom'; }
    }
    // le dernier jour, à midi : la fleur s'ouvre
    camTo(POT.x - 40, 560, 1.6, 0.8); audio.swell(1, 4); warmTo(0.95); const t0 = G.t;
    await until(() => { this.open = clamp((G.t - t0) / 2.6, 0, 1); if (Math.random() < 0.3) G.P.add(POT.x + rand(-14, 14), SOIL - 108 + rand(-10, 10), rand(-20, 20), rand(-30, -5), { h: rand(16, 44), life: 2, k: 4, s: 2.4, drag: 1, grav: -10, tur: 8 }); return this.open >= 1; });
    audio.arp([7, 9, 11, 14, 16, 19].map((x) => audio.snap(x)), { kind: 'kalimba', vel: 0.28, gap: 0.12 }); haptic('strong'); this.hero.perkT = 1; this.hero.smileX = 0.5;
    const first = await gather(this, 'pousse', { x: POT.x, y: SOIL - 110 }, { to: { x: 200, y: 330 } });
    if (!first) return;
    await say('Elle a pris son temps.', { hold: 1.8 }); await say('Moi aussi.', { hold: 1.8 }); await sleep(0.8); this.dir.next();
  }
  async nightfall(d) {
    audio.whoosh(0.05, false); const t0 = G.t; await until(() => { this.night = clamp((G.t - t0) / 1.1, 0, 1); return this.night >= 1; });
    this.hero.closeT = 1; audio.note(audio.snap(14), { kind: 'glass', vel: 0.12 }); await sleep(1.2);
    // la nuit, ça pousse
    this.day = d; this.gT = d; this.rainK = RAIN[d]; this.cloudK = CLOUD[d]; audio.tune('rain', { level: RAIN[d] }); if (!RAIN[d]) audio.loop('rain', false);
    this.u = 0; const t1 = G.t; this.calFlip = G.t; audio.paper(0.12);
    await until(() => { this.night = 1 - clamp((G.t - t1) / 1.2, 0, 1); return this.night <= 0; });
    this.hero.closeT = 0; warmTo(0.45 + d * 0.1); this.grey = 1 - d / 5; if (d === 2) audio.hush(false, 3);
    const g0 = this.g; const t2 = G.t; audio.arp([4, 7, 9, 12].slice(0, 2 + Math.min(2, d)).map((x) => audio.snap(x + d)), { kind: 'kalimba', vel: 0.22, gap: 0.16 }); haptic('soft');
    await until(() => { const k = clamp((G.t - t2) / 2.2, 0, 1); this.g = lerp(g0, d, easeOut(k)); if (Math.random() < 0.25) G.P.add(POT.x + rand(-10, 10), SOIL - this.g * 18, rand(-14, 14), rand(-24, -6), { h: rand(80, 130), life: 1.6, k: 4, s: 2, drag: 1, grav: -8, tur: 6 }); return k >= 1; });
    this.hero.perkT = d / 5; this.hero.smileX = d * 0.08;
  }
  // ---------- la main, en gros plan ----------
  handTarget() {
    const s = this.step; const d = this.drag;
    if (s === 'tear') return { x: this.pk.x - 13 + this.tear * 30, y: SILL - 43, pose: 'pinch', b: -0.75, fa: [-86, 136] };
    if (s === 'pour' || (this.pk.carry && s !== 'press')) { const P = this.pk, c = Math.cos(P.rot), sn = Math.sin(P.rot); return { x: P.x - 4 * c + 16 * sn, y: P.y - 4 * sn - 16 * c, pose: 'grip', b: 0.2, fa: [-62, 146] }; }
    if (s === 'press' && d) return { x: this.seed.x - 9, y: this.seed.y - 12 + this.depth * 5, pose: 'point', b: 1.55, fa: [-92, 128] };
    if (s === 'cover' && d) return { x: d.x - 6, y: Math.min(d.y, SOIL - 4) - 8, pose: 'flat', b: 1.25, fa: [-90, 132] };
    if (s === 'water' && this.can.carry) { const C = this.can, c = Math.cos(C.tilt), sn = Math.sin(C.tilt); return { x: C.x + 25 - 27 * c + 4 * sn, y: C.y - 20 - 27 * sn - 4 * c, pose: 'grip', b: 0.25, fa: [-40, 150] }; }
    return null;
  }
  update(dt) {
    const h = this.hero; const t = G.t;
    // la pluie
    for (const p of this.rain) { p.y += 520 * dt * p.z; p.x += 70 * dt * p.z; if (p.y > WIN.y1) { p.y = WIN.y0 - rand(0, 40); p.x = rand(WIN.x0 - 60, WIN.x1); } }
    for (const s of this.streaks) { s.y += s.v * dt * this.rainK; if (s.y > WIN.y1 - 10) { s.y = WIN.y0 + rand(0, 60); s.x = rand(WIN.x0 + 6, WIN.x1 - 6); } }
    // le sachet : la bande déchirée tombe, on le porte, on le penche
    const P = this.pk; if (this.strip) { const S = this.strip; S.vy += 300 * dt; S.x += S.vx * dt; S.y += S.vy * dt; S.r += S.vr * dt; if (S.y > SILL - 3) { S.y = SILL - 3; S.vy = 0; S.vx *= 0.8; S.vr = 0; S.r = lerp(S.r, Math.round(S.r / PI) * PI, 1 - Math.exp(-dt * 10)); } }
    if (P.carry) { const near = smooth(PK0 + 4, POT.x - 34, P.x); P.rot = lerp(P.rot, near * 2.2, 1 - Math.exp(-dt * 8));
      if (P.rot > 1.5 && !this.seed && Math.abs(P.x - (POT.x - 30)) < 40) { const tip = this.packetMouth(); this.seed = { x: tip.x, y: tip.y, vx: 30, vy: 0, landed: false }; for (let i = 0; i < 2; i++) this.seeds.push({ x: tip.x + rand(-2, 2), y: tip.y, vx: rand(10, 50), vy: rand(-20, 0) }); audio.hiss({ f: 5000, q: 3, a: 0.03, dec: 0.08 }); } }
    else if (this.step !== 'tear') { P.x = lerp(P.x, this.seed ? PK0 - 6 : P.x, 1 - Math.exp(-dt * 4)); P.y = lerp(P.y, SILL, 1 - Math.exp(-dt * 4)); P.rot = lerp(P.rot, this.seed ? -0.12 : 0, 1 - Math.exp(-dt * 5)); }
    for (const s of [this.seed, ...this.seeds]) { if (!s || s.landed) continue; s.vy += 400 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= Math.exp(-dt * 2); if (s.y >= SOIL - 1 && Math.abs(s.x - POT.x) < 26) { s.y = SOIL - 1; s.landed = true; if (s === this.seed) { audio.thock(700, 0.05); audio.note(audio.snap(12), { kind: 'glass', vel: 0.12 }); haptic('tick'); } } if (s.y > SILL) s.landed = true; }
    if (this.seed && this.seed.landed) this.seed.x = lerp(this.seed.x, POT.x - 4, 1 - Math.exp(-dt * 2));
    // enfoncer la graine
    if (this.step === 'press' && this.drag && dist(this.drag.x, this.drag.y, this.seed.x, this.seed.y) < 40) { this.depth = Math.min(1, this.depth + dt / 1.4); G.idle = 0; if (Math.random() < dt * 7) { audio.hiss({ f: rand(600, 1100), q: 0.8, a: 0.03, dec: 0.06 }); this.crumb(this.seed.x, this.seed.y, 1); } if (this.depth >= 1 && !this.pressed) { this.pressed = true; audio.thock(160, 0.12); haptic('soft'); } }
    // l'arrosoir
    const C = this.can; if (!C.carry) { C.x = lerp(C.x, CAN0, 1 - Math.exp(-dt * 4)); C.y = lerp(C.y, SILL - 2, 1 - Math.exp(-dt * 4)); C.tilt = lerp(C.tilt, 0, 1 - Math.exp(-dt * 5)); }
    else { const over = smooth(CAN0 + 6, POT.x - 84, C.x); const lift = clamp((SILL - 2 - C.y) / 46, 0, 1); C.tilt = lerp(C.tilt, over * (0.1 + 0.68 * lift), 1 - Math.exp(-dt * 7)); }
    const flow = this.step === 'water' ? clamp((C.tilt - 0.36) / 0.36, 0, 1) : 0; audio.tune('pour', { level: flow * 1.2, f: 700 + this.wet * 500 }); if (flow > 0 && !this.pouring) { this.pouring = true; audio.loop('pour', true, 0.01); }
    if (flow > 0.02) { const s = this.spout(); for (let i = 0; i < 3; i++) if (Math.random() < flow) this.drops.push({ x: s.x + rand(-2, 2), y: s.y, vx: Math.cos(C.tilt * 0.9) * 40 + rand(-12, 12), vy: rand(10, 40) }); G.idle = 0; }
    this.drops = this.drops.filter((d) => { d.vy += 520 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > SOIL && Math.abs(d.x - POT.x) < 28) { this.wet = Math.min(1, this.wet + 0.0016); if (Math.random() < 0.08) audio.drop(0.2); return false; } return d.y < SILL + 4; });
    if (this.wet >= 1 && !this.watered) { this.watered = true; audio.arp([7, 9, 12].map((x) => audio.snap(x)), { kind: 'glass', vel: 0.18, gap: 0.12 }); haptic('soft'); }
    this.crumbs = this.crumbs.filter((c) => { c.vy += 400 * dt; c.x += c.vx * dt; c.y += c.vy * dt; return c.y < SOIL + 2 && G.t - c.t < 1.2; });
    // lui, au loin (plan large)
    h.grab('a', null); h.grab('b', this.day === 0 && !this.close ? null : null); h.lookX = this.close ? 0.5 : this.step === 'sun' && this.drag ? 0.2 : 0.55; h.hunchK = lerp(1, 0.2, this.day / 5);
    if (this.step === 'intro' && this.glint) h.lookX = 0.8;
    h.update(dt);
  }
  packetMouth() { const P = this.pk; const a = P.rot; return { x: P.x + Math.sin(a) * 22, y: P.y - Math.cos(a) * 22 - 18 * Math.cos(a) * 0 }; }
  spout() { const C = this.can; const lx = 46, ly = -12; const c = Math.cos(C.tilt), s = Math.sin(C.tilt); return { x: C.x + 25 + lx * c - ly * s, y: C.y - 20 + lx * s + ly * c }; }
  crumb(x, y, n) { for (let i = 0; i < n; i++) this.crumbs.push({ x: x + rand(-4, 4), y, vx: rand(-30, 30), vy: rand(-60, -20), t: G.t }); }
  down(p) {
    G.idle = 0; this.drag = { x: p.x, y: p.y, x0: p.x, y0: p.y };
    if (this.step === 'tear' && p.y < SILL - 16 && Math.abs(p.x - this.pk.x) < 40) { audio.paper(0.06); haptic('tick'); }
    else if (this.step === 'pour' && dist(p.x, p.y, this.pk.x, this.pk.y - 20) < 46) { this.pk.carry = { ox: this.pk.x - p.x, oy: this.pk.y - p.y }; audio.paper(0.08); }
    else if (this.step === 'water' && dist(p.x, p.y, this.can.x + 26, this.can.y - 8) < 50) { this.can.carry = { ox: this.can.x - p.x, oy: this.can.y - p.y }; audio.thock(380, 0.06); haptic('tick'); }
    else if (this.step === 'sun') { const s = SUN(this.u); if (dist(p.x, p.y, s.x, s.y) < 60) this.sunDrag = true; }
    else if (this.step === 'press' && dist(p.x, p.y, this.seed.x, this.seed.y) < 40) haptic('tick');
  }
  move(p) {
    const d = this.drag; if (!d) return; const dx = p.x - d.x, dy = p.y - d.y; d.x = p.x; d.y = p.y;
    if (this.step === 'tear' && Math.abs(p.y - (SILL - 41)) < 44) { const k = clamp((p.x - (this.pk.x - 17)) / 30, 0, 1); if (k > this.tear) { if ((k - this.tear) * 30 > 0.6) { audio.hiss({ f: rand(3200, 5200), q: 2.4, a: 0.05, dec: 0.025 }); if (Math.random() < 0.3) haptic('tick'); } this.tear = k; G.idle = 0;
        if (k >= 1 && !this.strip) { this.strip = { x: PK0, y: SILL - 41, vx: -46, vy: -70, r: 0, vr: -4 }; audio.hiss({ f: 4200, q: 1.5, a: 0.07, dec: 0.08 }); haptic('soft'); } } }
    if (this.pk.carry) { G.idle = 0; this.pk.x = clamp(p.x + this.pk.carry.ox, PK0 - 20, POT.x - 14); this.pk.y = clamp(p.y + this.pk.carry.oy, 560, SILL); }
    if (this.step === 'cover' && Math.abs(p.x - POT.x) < 40 && p.y > SOIL - 40 && p.y < SOIL + 26) { this.cover = Math.min(1, this.cover + Math.abs(dx) / 230); G.idle = 0; if (Math.abs(dx) > 1) { audio.hiss({ f: rand(500, 900), q: 0.6, a: 0.025, dec: 0.05 }); if (Math.random() < 0.3) this.crumb(p.x, SOIL - 2, 1); } if (this.cover >= 1 && !this.covered) { this.covered = true; audio.thock(140, 0.1); haptic('soft'); } }
    if (this.can.carry) { G.idle = 0; this.can.x = clamp(p.x + this.can.carry.ox, CAN0 - 10, POT.x - 64); this.can.y = clamp(p.y + this.can.carry.oy, 540, SILL - 2); }
    if (this.sunDrag) { G.idle = 0; const a = Math.atan2((578 - p.y) / 250, (p.x - 197) / 112); const u = clamp(1 - (a < -PI / 2 ? a + TAU : a) / PI, 0, 1); if (u > this.u && u - this.u < 0.3) { const before = Math.floor(this.u * 8); this.u = u; if (Math.floor(u * 8) !== before) audio.note(audio.snap(7 + Math.floor(u * 8)), { kind: 'glass', vel: 0.07 }); } }
  }
  up() { this.drag = null; this.sunDrag = false; if (this.pk.carry) { this.pk.carry = null; } if (this.can.carry) { this.can.carry = null; audio.thock(300, 0.05); } }
  // ---------- dessin ----------
  sky(ctx) {
    const u = this.u, n = this.night, cl = this.cloudK; const W = WIN; const d = Math.sin(u * PI);
    const top = mixc(mixc('#3a4a7a', '#4f86c6', d), '#5d6274', cl * 0.85), bot = mixc(mixc('#e79a6e', '#cfe2f0', d), '#8f939e', cl * 0.85);
    const g = ctx.createLinearGradient(0, W.y0, 0, W.y1); g.addColorStop(0, top); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0);
    if (n > 0.01) { ctx.globalAlpha = n; ctx.fillStyle = '#0b0f2c'; ctx.fillRect(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0); ctx.globalAlpha = 1; for (let i = 0; i < 30; i++) { const x = W.x0 + ((i * 97) % (W.x1 - W.x0)), y = W.y0 + ((i * 53) % 220); ctx.globalAlpha = n * (0.4 + 0.4 * Math.sin(G.t * 2 + i)); ctx.fillStyle = '#fff4d6'; ctx.fillRect(x, y, 1.4, 1.4); } ctx.globalAlpha = 1; }
    // le soleil, derrière les nuages les jours gris
    const s = SUN(u); if (n < 0.9 && this.step !== 'intro') { ctx.globalAlpha = (1 - n) * (1 - cl * 0.6); ctx.fillStyle = mixc('#ffd48a', '#fff3c8', d); ctx.beginPath(); ctx.arc(s.x, s.y, 15, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; stroke(ctx, [blob(s.x, s.y, 16, 16, 2, 0.03, 20)], { w: 1.4, a: (1 - n) * 0.8, double: false, halo: 1.2 }); }
    if (n > 0.05) { const m = { x: lerp(W.x1 - 40, W.x0 + 60, n), y: W.y0 + 70 }; ctx.globalAlpha = n; ctx.fillStyle = '#f6edd0'; ctx.beginPath(); ctx.arc(m.x, m.y, 11, 0, TAU); ctx.fill(); ctx.fillStyle = '#0b0f2c'; ctx.beginPath(); ctx.arc(m.x + 5, m.y - 3, 10, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    // nuages
    if (cl > 0.02) for (let i = 0; i < 5; i++) { const x = W.x0 + ((i * 83 + G.t * (4 + i)) % 360) - 40, y = W.y0 + 30 + i * 34; ctx.globalAlpha = cl * 0.75 * (1 - n * 0.6); fill(ctx, [blob(x, y, 70 - i * 6, 16, i, 0.12, 24)], mixc(mixc('#7c808c', '#e6e8ef', 1 - cl), '#1c2142', n), 1, 900 + i, 0.3); ctx.globalAlpha = 1; }
    // les toits d'en face
    const roof = 'M40 560 L40 520 L84 520 L84 500 L92 500 L92 520 L120 520 L146 492 L172 520 L172 540 L214 540 L214 506 L262 506 L262 486 L272 486 L272 506 L300 506 L320 486 L340 506 L360 506 L360 660 L40 660 Z';
    fill(ctx, roof, mixc('#2a2c48', '#3a3560', 1 - this.grey), 1, 910, 0.5); stroke(ctx, roof, { w: 1, a: 0.45, double: false });
    for (const [x, y] of [[54, 540], [70, 590], [130, 560], [150, 610], [186, 570], [230, 530], [246, 580], [290, 530], [316, 590], [96, 620]]) { const lit = (this.night > 0.3 || this.cloudK > 0.5) && (x + y) % 3 !== 0; fill(ctx, `M${x} ${y} L${x + 12} ${y} L${x + 12} ${y + 16} L${x} ${y + 16} Z`, lit ? '#f2c27a' : '#4a4a6a', lit ? 0.75 : 0.6, x, 0.1); }
  }
  drawRoom(ctx) {
    const v = view(); const W = WIN;
    fill(ctx, 'M-300 -100 L700 -100 L700 1000 L-300 1000 Z', '#17163a', 1, 901, 0.55);
    ctx.save(); ctx.beginPath(); ctx.rect(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0); ctx.clip(); this.sky(ctx);
    // la pluie, et les gouttes qui coulent sur la vitre
    if (this.rainK > 0.01) { ctx.strokeStyle = '#c8d4e6'; ctx.lineCap = 'round'; for (const p of this.rain) { ctx.globalAlpha = 0.35 * p.z * this.rainK; ctx.lineWidth = 0.5 + p.z * 0.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 2.4 * p.z, p.y - 14 * p.z); ctx.stroke(); }
      for (const s of this.streaks) { ctx.globalAlpha = 0.45 * this.rainK; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(s.x, s.y - s.l); ctx.quadraticCurveTo(s.x + 1.5, s.y - s.l / 2, s.x, s.y); ctx.stroke(); ctx.fillStyle = '#e6eef8'; ctx.beginPath(); ctx.arc(s.x, s.y, 1.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.restore();
    // la fenêtre, les rideaux
    stroke(ctx, `M${W.x0} ${W.y0} L${W.x1} ${W.y0} L${W.x1} ${W.y1} L${W.x0} ${W.y1} Z`, { w: 2, seed: 921 }); stroke(ctx, `M${(W.x0 + W.x1) / 2} ${W.y0} L${(W.x0 + W.x1) / 2} ${W.y1} M${W.x0} 452 L${W.x1} 452`, { w: 1.5, seed: 922 });
    const sw = Math.sin(G.t * 0.7) * 2; for (const [x0, x1, s] of [[W.x0 - 26, W.x0 + 18, 923], [W.x1 - 18, W.x1 + 26, 924]]) { const d = `M${x0} ${W.y0 - 16} L${x1} ${W.y0 - 16} Q${x1 - 6 + sw} 450 ${x1 + 2} ${W.y1 + 6} L${x0 - 2} ${W.y1 + 6} Q${x0 + 4 + sw} 450 ${x0} ${W.y0 - 16} Z`; obj(ctx, d, { w: 1.3, seed: s, fill: '#262148', wash: 'rose', wa: 0.28 * (1 - this.grey) }); stroke(ctx, `M${x0 + 10} ${W.y0 - 10} Q${x0 + 14 + sw} 450 ${x0 + 10} ${W.y1}`, { w: 0.8, a: 0.3, double: false }); }
    stroke(ctx, `M${W.x0 - 40} ${W.y0 - 18} L${W.x1 + 40} ${W.y0 - 18}`, { w: 1.6, seed: 925 });
    // le rebord, le radiateur, le mur
    obj(ctx, `M${W.x0 - 24} ${SILL} L${W.x1 + 24} ${SILL} L${W.x1 + 20} ${SILL + 12} L${W.x0 - 20} ${SILL + 12} Z`, { w: 1.4, seed: 926, fill: '#2c2648' });
    let rad = `M${W.x0 + 20} ${SILL + 34} L${W.x1 - 20} ${SILL + 34} L${W.x1 - 20} ${SILL + 92} L${W.x0 + 20} ${SILL + 92} Z`; for (let x = W.x0 + 36; x < W.x1 - 20; x += 16) rad += ` M${x} ${SILL + 38} L${x} ${SILL + 88}`; stroke(ctx, rad, { w: 1, a: 0.5, seed: 927 });
    fill(ctx, `M-300 ${PF} L700 ${PF} L700 1000 L-300 1000 Z`, '#141333', 1, 928, 0.5); stroke(ctx, `M-300 ${PF} L700 ${PF}`, { w: 1.4, seed: 929 });
    // une étagère avec des livres, le dessin d'enfant punaisé, le calendrier
    stroke(ctx, 'M-10 380 L44 380', { w: 1.4, seed: 930 }); for (const [x, hh, c] of [[0, 34, 'peche'], [10, 28, 'ciel'], [20, 38, 'sauge'], [31, 30, 'rose']]) obj(ctx, `M${x} 380 L${x} ${380 - hh} L${x + 9} ${380 - hh} L${x + 9} 380`, { w: 1, seed: 931 + x, wash: c, wa: 0.4 * (1 - this.grey) });
    ctx.save(); ctx.translate(340, 296); ctx.rotate(0.05); fill(ctx, 'M0 0 L36 0 L36 44 L0 44 Z', '#efe2c6', 0.9, 935, 0.3); stroke(ctx, 'M0 0 L36 0 L36 44 L0 44 Z', { w: 1, double: false }); ctx.fillStyle = '#c4473f'; ctx.globalAlpha = 0.85; ctx.fillRect(0, 0, 36, 9); ctx.globalAlpha = 1;
    ctx.font = '24px Caveat, cursive'; ctx.fillStyle = '#3b2a3a'; ctx.textAlign = 'center'; ctx.fillText(String(12 + this.day), 18, 36); ctx.textAlign = 'left';
    const fk = clamp((G.t - this.calFlip) / 0.7, 0, 1); if (fk < 1) { ctx.globalAlpha = 1 - fk; ctx.fillStyle = '#efe2c6'; ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(36, 9); ctx.lineTo(36 + fk * 20, 9 + 35 * (1 - fk)); ctx.lineTo(fk * 30, 44 - fk * 30); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; } ctx.restore();
  }
  drawPot(ctx) {
    const x = POT.x, b = POT.base; const k = 1 - this.grey * 0.7;
    const body = `M${x - 27} ${b - 44} L${x + 27} ${b - 44} L${x + 21} ${b} L${x - 21} ${b} Z`; obj(ctx, body, { w: 1.5, seed: 951, fill: mixc('#5a4a52', '#b86a4a', k) });
    const rim = `M${x - 31} ${b - 54} L${x + 31} ${b - 54} L${x + 31} ${b - 44} L${x - 31} ${b - 44} Z`; obj(ctx, rim, { w: 1.5, seed: 952, fill: mixc('#62525a', '#c87a56', k) });
    // la terre (plus sombre quand elle est mouillée), le trou, le petit monticule
    const wet = this.wet; ctx.fillStyle = mixc(mixc('#6a564c', '#8a5e44', k), '#4a3026', wet); ctx.beginPath(); ctx.ellipse(x, SOIL, 27, 4.5, 0, 0, TAU); ctx.fill();
    if (this.depth > 0.05 && this.cover < 1) { ctx.fillStyle = '#20140f'; ctx.globalAlpha = this.depth * (1 - this.cover); ctx.beginPath(); ctx.ellipse(x - 4, SOIL + 0.5, 5, 2, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (this.cover > 0.05) { ctx.fillStyle = mixc('#7a5640', '#4a3026', wet); ctx.globalAlpha = this.cover; ctx.beginPath(); ctx.ellipse(x - 3, SOIL - 1, 9, 2.6 * this.cover, 0, PI, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (wet > 0.2) { ctx.fillStyle = 'rgba(200,225,255,0.4)'; for (const [dx, dy] of [[-12, -1], [9, 1], [16, -2]]) { ctx.globalAlpha = wet * 0.6; ctx.beginPath(); ctx.ellipse(x + dx, SOIL + dy, 3, 0.8, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    stroke(ctx, `M${x - 27} ${SOIL} Q${x} ${SOIL + 5} ${x + 27} ${SOIL}`, { w: 1, a: 0.5, double: false, halo: 0 });
    ctx.save(); ctx.translate(x, b - 22); ctx.fillStyle = '#2b1b24'; ctx.globalAlpha = 0.7; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 7, 0, 1.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; stroke(ctx, this.g >= 4 ? 'M-3 4 Q0 7 3 4' : 'M-3 5 Q0 4 3 5', { w: 1, color: '#2b1b24', double: false, halo: 0 }); ctx.restore();
  }
  drawPacket(ctx) {
    const P = this.pk; ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.rot); const tk = this.tear; const k = 1 - this.grey * 0.5;
    const d = 'M-15 0 L15 0 L15 -38 L-15 -38 Z'; fill(ctx, d, mixc('#b8ad9c', '#ecdcb6', k), 1, 961, 0.4); stroke(ctx, d, { w: 1.2, double: false, halo: 0.6 });
    ctx.strokeStyle = '#4e7a48'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -22); ctx.stroke(); ctx.fillStyle = mixc('#a8968e', '#f39a68', k); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 4, -25 + Math.sin(a) * 4, 2.6, 0, TAU); ctx.fill(); }
    ctx.font = '9px Caveat, cursive'; ctx.fillStyle = '#4a3a52'; ctx.textAlign = 'center'; ctx.fillText('surprise', 0, -2); ctx.textAlign = 'left';
    // la bande du haut, déchirée petit à petit
    if (!this.strip) { const sx = -15 + tk * 30; ctx.fillStyle = mixc('#b8ad9c', '#ecdcb6', k); ctx.fillRect(sx, -44, 15 - sx, 6); ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.strokeRect(sx, -44, 15 - sx, 6);
      if (tk > 0.02) { ctx.beginPath(); ctx.moveTo(-15, -38); for (let x = -15; x <= sx; x += 3) ctx.lineTo(x, -38 - (x % 2 ? 1.2 : 0)); ctx.stroke(); ctx.save(); ctx.translate(sx, -41); ctx.rotate(-tk * 1.2); ctx.fillStyle = mixc('#b8ad9c', '#ecdcb6', k); ctx.fillRect(-tk * 30, -3, tk * 30, 6); ctx.strokeRect(-tk * 30, -3, tk * 30, 6); ctx.restore(); } }
    else { ctx.beginPath(); ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.moveTo(-15, -38); for (let x = -15; x <= 15; x += 3) ctx.lineTo(x, -38 - (x % 2 ? 1.4 : 0)); ctx.stroke(); }
    if (this.glint && this.step === 'intro') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 8, -30, 14, 44, 0.5 * (0.5 + 0.5 * Math.sin(G.t * 3))); ctx.restore(); }
    ctx.restore();
    if (this.strip) { const S = this.strip; ctx.save(); ctx.translate(S.x, S.y); ctx.rotate(S.r); ctx.fillStyle = '#ecdcb6'; ctx.fillRect(-15, -2.5, 30, 5); ctx.strokeStyle = INK; ctx.lineWidth = 0.7; ctx.strokeRect(-15, -2.5, 30, 5); ctx.restore(); }
  }
  drawCan(ctx) {
    const C = this.can; ctx.save(); ctx.translate(C.x + 25, C.y - 20); ctx.rotate(C.tilt); ctx.translate(-25, 20); const k = 1 - this.grey * 0.6; const nud = this.step === 'water' && !C.carry ? (G.nudge || 0) : 0; if (nud) ctx.rotate(Math.sin(G.t * 9) * 0.04 * nud);
    const body = 'M4 -2 L46 -2 L44 -36 Q25 -42 6 -36 Z'; obj(ctx, body, { w: 1.5, seed: 971, fill: mixc('#4a5a5e', '#5e9a8a', k) });
    stroke(ctx, 'M44 -12 L64 -30 M46 -6 L66 -26', { w: 1.4, seed: 972 }); obj(ctx, 'M62 -34 L72 -26 L68 -22 L58 -30 Z', { w: 1.2, seed: 973, fill: mixc('#4a5a5e', '#5e9a8a', k) });
    stroke(ctx, 'M8 -36 Q-10 -40 -6 -20 Q-4 -6 6 -8', { w: 2, seed: 974 }); stroke(ctx, 'M14 -22 Q25 -26 36 -22', { w: 0.8, a: 0.4, double: false });
    ctx.restore();
  }
  drawHand(ctx) {
    const T = this.handTarget(); this.hk = lerp(this.hk || 0, T ? 1 : 0, 1 - Math.exp(-(G.dt || 0.016) * 6)); if (T) this.lastT = T; const L = this.lastT; if (!L || this.hk < 0.02) return;
    // avant-bras en raccourci : il entre par le coin bas, coude hors champ, et suit la main (il se penche, le bras ne s'allonge pas)
    const off = (1 - this.hk) * 150; const FA = L.fa || [-74, 150]; let tx = L.x - off * 0.35, ty = L.y + off;
    const a = Math.atan2(-FA[1], -FA[0]) + L.b; tx -= Math.cos(a) * 19; ty -= Math.sin(a) * 19;
    const el = [tx + FA[0], ty + FA[1]], base = [el[0] - 112, el[1] + 96];
    const sag = 14; const mx = (el[0] + tx) / 2 - FA[1] / 150 * sag, my = (el[1] + ty) / 2 + FA[0] / 150 * sag; // le léger arrondi du muscle
    arm(ctx, [base, el, [mx, my], [tx, ty]], { w0: 58, w1: 25, pose: L.pose, hand: 21, seed: 980, bend: L.b, flip: false });
    const dx = tx - el[0], dy = ty - el[1], dl = Math.hypot(dx, dy), ux = dx / dl, uy = dy / dl; const F = []; // quelques plis de manche, côté coude
    for (const [u, w, k] of [[0.08, 22, 0.5], [0.22, 18, -0.4], [0.38, 14, 0.45]]) { const cx = lerp(el[0], mx, u * 2), cy = lerp(el[1], my, u * 2); F.push([cx - uy * w * 0.2 - ux * 3, cy + ux * w * 0.2 - uy * 3, cx + uy * w * 0.35 + ux * k * 8, cy - ux * w * 0.35 + uy * k * 8, cx + uy * w * 0.85, cy - ux * w * 0.85]); }
    stroke(ctx, F, { w: 1, a: 0.4, double: false, halo: 0 });
  }
  draw(ctx) {
    this.drawRoom(ctx);
    // le rebord : le pot, le sachet, l'arrosoir, la tasse froide
    obj(ctx, 'M112 668 L112 646 Q122 640 132 646 L132 668 Z', { w: 1.2, seed: 990, fill: mixc('#6a6070', '#d8c4a6', 1 - this.grey) }); stroke(ctx, 'M132 650 Q140 652 138 660 Q136 664 132 663', { w: 1.1, double: false });
    const canFront = this.can.carry || this.can.tilt > 0.05; if (!canFront) this.drawCan(ctx); this.drawPot(ctx);
    sprout(ctx, POT.x - 3, SOIL, this.g, G.t, 1 - this.grey, this.open);
    for (const s of [this.seed, ...this.seeds]) { if (!s || (s === this.seed && this.depth >= 1)) continue; if (s !== this.seed && s.landed) continue; ctx.fillStyle = '#c9a46a'; ctx.beginPath(); ctx.ellipse(s.x, s.y + (s === this.seed ? this.depth * 3 : 0), 2.6, 1.7, 0.4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3b2b2a'; ctx.lineWidth = 0.5; ctx.stroke(); }
    if (this.seed && this.seed.landed && this.step === 'press') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.seed.x, this.seed.y, 10 + (G.nudge || 0) * 8, 44, 0.25 + 0.25 * Math.sin(G.t * 3) + (G.nudge || 0) * 0.3); ctx.restore(); }
    ctx.fillStyle = '#5a4030'; for (const c of this.crumbs) { ctx.beginPath(); ctx.arc(c.x, c.y, 1.3, 0, TAU); ctx.fill(); }
    this.drawPacket(ctx); if (canFront) this.drawCan(ctx);
    ctx.fillStyle = 'rgba(205,228,255,0.85)'; for (const d of this.drops) { ctx.beginPath(); ctx.ellipse(d.x, d.y, 1.1, 2.4, 0, 0, TAU); ctx.fill(); }
    // lui, debout près de la fenêtre (hors champ en gros plan)
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; ctx.beginPath(); ctx.ellipse(this.hero.x + 4, PF + 2, 34, 5, 0, 0, TAU); ctx.fill(); this.hero.draw(ctx);
    if (this.close || this.hk > 0.02) this.drawHand(ctx);
    // la nuit voile toute la pièce
    if (this.night > 0.01) { const v = view(); ctx.globalAlpha = this.night * 0.55; ctx.fillStyle = '#04061a'; ctx.fillRect(v.x0 - 10, v.y0 - 10, v.x1 - v.x0 + 20, v.y1 - v.y0 + 20); ctx.globalAlpha = 1; }
    if (this.grey > 0.02) { const v = view(); ctx.globalAlpha = this.grey * 0.12; ctx.fillStyle = '#5a6070'; ctx.globalCompositeOperation = 'saturation'; ctx.fillRect(v.x0 - 10, v.y0 - 10, v.x1 - v.x0 + 20, v.y1 - v.y0 + 20); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    if (this.step === 'sun' && !this.sunDrag) { const s = SUN(this.u); const nud = G.nudge || 0; if (nud > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, s.x + Math.sin(G.t * 2) * 3 * nud, s.y - Math.abs(Math.sin(G.t * 2)) * 4 * nud, 34, 44, 0.2 * nud); ctx.restore(); } }
  }
  light(ctx) {
    const t = G.t; const L = this.dayLight() * (1 - this.cloudK * 0.55); const s = SUN(this.u); const W = WIN;
    glow(ctx, s.x, s.y, 90, 44, 0.25 * L * (1 - this.cloudK * 0.5)); glow(ctx, 200, 450, 240, this.cloudK > 0.5 ? 215 : 40, 0.05 + 0.1 * L);
    const sh = (197 - s.x) * 0.9; shafts(ctx, [W.x0 + 4, W.y1 - 120, W.x1 - 4, W.y1 - 120], [W.x0 + sh - 40, PF, W.x1 + sh + 40, PF], this.cloudK > 0.6 ? 215 : 42, 0.02 + 0.06 * L, t, 7, 91);
    reflect(ctx, 200, PF, 150, 100, 0.04 + 0.08 * L, this.cloudK > 0.6 ? 215 : 40);
    if (this.g > 0.5) glow(ctx, POT.x, SOIL - this.g * 18, 40 + this.g * 10, 110, 0.06 + this.open * 0.15);
    if (this.open > 0.05) glow(ctx, POT.x - 3, SOIL - 110, 60, 24, 0.35 * this.open);
    if (!this.close) { const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.2 + this.g * 0.12, t, [118, 30], Math.sin(this.hero.ph)); }
  }
}
