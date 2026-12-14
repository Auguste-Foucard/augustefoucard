// Troisième partie — Les bulles (un samedi au parc : une petite fille, un flacon, et des bulles juste pour les
// regarder) puis Les oranges (en rentrant : Mme Rose trébuche, son panier se renverse, on rattrape, on rend, on épluche, on
// partage). Décors peints à la main ici même : pétales dans le vent, fontaine, façades vivantes, lumière du soir.
import { G, sleep, until, camTo, camSet, view, warmTo } from './engine.js';
import { stroke, fill, blob, handText, INK, ink } from './ink.js';
import { glow, burst, chestLight, hsl, Motes, shafts } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp } from './ui.js';
import { Hero, arm, tube, POSES } from './hero.js';
import { drawHand, clipOut, innerLine } from './hand.js';
import { obj, wash } from './draw.js';
import { smoothFacing } from './turn.js';
import { GOM } from './sticker.js';
import { gather } from './scenes3.js';
import { Cat } from './cat.js';
import { seeded, bird, clouds } from './scenes5.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, smooth, noise2, wrapAngle } from './util.js';

const N = (v) => +v.toFixed(1);
const PI = Math.PI;

// ---------- Icônes des gommettes ----------
if (GOM.bulles) GOM.bulles.icon = (c) => {
  const ring = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); c.beginPath(); c.arc(x, y, r * 0.7, -2.5, -1.7); c.stroke(); };
  c.beginPath(); c.arc(-0.08, 0.08, 0.42, 0, TAU); c.stroke(); c.beginPath(); c.arc(-0.08, 0.08, 0.3, -2.5, -1.6); c.stroke();
  ring(0.4, -0.38, 0.2); ring(-0.48, -0.42, 0.12); ring(0.5, 0.34, 0.1);
  c.beginPath(); c.arc(-0.2, 0.12, 0.04, 0, TAU); c.fill(); c.beginPath(); c.arc(0.04, 0.12, 0.04, 0, TAU); c.fill();
  c.beginPath(); c.arc(-0.08, 0.2, 0.07, 0.3, PI - 0.3); c.stroke();
};
if (GOM.oranges) GOM.oranges.icon = (c) => {
  c.beginPath(); c.arc(0, 0.1, 0.44, 0, TAU); c.stroke();
  c.beginPath(); c.moveTo(0, -0.34); c.quadraticCurveTo(0.04, -0.46, 0.02, -0.56); c.stroke();
  c.beginPath(); c.moveTo(0.02, -0.5); c.quadraticCurveTo(0.3, -0.66, 0.46, -0.48); c.quadraticCurveTo(0.24, -0.36, 0.02, -0.5); c.stroke();
  c.beginPath(); c.arc(-0.14, 0.08, 0.045, 0, TAU); c.fill(); c.beginPath(); c.arc(0.14, 0.08, 0.045, 0, TAU); c.fill();
  c.beginPath(); c.arc(0, 0.16, 0.08, 0.3, PI - 0.3); c.stroke();
  c.globalAlpha = 0.55; for (const [x, y] of [[-0.26, -0.08], [0.28, -0.04], [-0.22, 0.34], [0.24, 0.32]]) { c.beginPath(); c.arc(x, y, 0.025, 0, TAU); c.fill(); } c.globalAlpha = 1;
  c.beginPath(); c.moveTo(-0.62, 0.5); c.quadraticCurveTo(-0.5, 0.68, -0.3, 0.6); c.stroke();
};

// ---------- Décor partagé ----------
function skyFill(ctx, y0, y1, stops) { const v = view(); const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([u, c]) => g.addColorStop(u, c)); ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, y0, v.x1 - v.x0 + 40, y1 - y0); }
/** Pétales de cerisier emportés par le vent (ils tournent, se retournent, flottent). */
class Petals {
  constructor(n, box, hue = 346) { this.box = box; this.hue = hue; this.p = Array.from({ length: n }, () => this.spawn(true)); }
  spawn(any) { const [x0, y0, x1, y1] = this.box; return { x: any ? rand(x0, x1) : x0 - rand(10, 60), y: any ? rand(y0, y1) : rand(y0, lerp(y0, y1, 0.6)), vx: rand(12, 30), vy: rand(8, 18), r: rand(TAU), vr: rand(-2, 2), s: rand(2.2, 3.8), ph: rand(TAU), l: rand(78, 90) }; }
  update(dt, wind = 1) { const [, , x1, y1] = this.box; for (const q of this.p) { q.ph += dt * 2; q.x += (q.vx * wind + Math.sin(q.ph) * 14) * dt; q.y += (q.vy + Math.cos(q.ph * 0.7) * 9) * dt; q.r += q.vr * dt + Math.sin(q.ph) * dt; if (q.x > x1 + 30 || q.y > y1) Object.assign(q, this.spawn(false)); } }
  draw(ctx, a = 1) {
    for (const q of this.p) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.scale(1, 0.3 + 0.7 * Math.abs(Math.sin(q.ph * 0.8))); ctx.globalAlpha = a * 0.85; ctx.fillStyle = hsl(this.hue, q.l, 1, 72);
      ctx.beginPath(); ctx.moveTo(-q.s, 0); ctx.quadraticCurveTo(0, -q.s * 0.95, q.s, 0); ctx.quadraticCurveTo(0, q.s * 0.95, -q.s, 0); ctx.fill(); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
}
const treeDots = new Map();
/** Cerisier en fleurs : tronc noueux, houppiers en nuages, fleurs roses qui s'allument avec la couleur du monde. */
function blossomTree(ctx, x, gy, s, seed, t) {
  const sw = Math.sin(t * 0.7 + seed) * 2 * s;
  obj(ctx, `M${N(x - 9 * s)} ${gy} Q${N(x - 3 * s)} ${N(gy - 60 * s)} ${N(x - 11 * s)} ${N(gy - 112 * s)} L${N(x + 7 * s)} ${N(gy - 114 * s)} Q${N(x + 4 * s)} ${N(gy - 58 * s)} ${N(x + 13 * s)} ${gy} Z`, { w: 1.4, seed, fill: '#2a2140' });
  stroke(ctx, `M${N(x - 6 * s)} ${N(gy - 100 * s)} Q${N(x - 30 * s)} ${N(gy - 128 * s)} ${N(x - 52 * s)} ${N(gy - 146 * s)} M${N(x + 3 * s)} ${N(gy - 104 * s)} Q${N(x + 26 * s)} ${N(gy - 138 * s)} ${N(x + 48 * s)} ${N(gy - 150 * s)} M${N(x - 2 * s)} ${N(gy - 108 * s)} Q${N(x)} ${N(gy - 150 * s)} ${N(x + 4 * s)} ${N(gy - 182 * s)}`, { w: 1.5, seed: seed + 1 });
  const C = [[-48, -158, 42], [42, -160, 44], [0, -196, 48], [-12, -138, 38], [60, -128, 30], [-62, -124, 28], [24, -224, 30]];
  ctx.save(); ctx.translate(sw, 0);
  C.forEach(([cx, cy, r], i) => obj(ctx, [blob(x + cx * s, gy + cy * s, r * s, r * 0.8 * s, seed + i, 0.14, 26)], { w: 1.3, seed: seed + i, fill: '#2c2a5c', wash: 'rose', wa: 0.42 }));
  let D = treeDots.get(seed); if (!D) { const R = seeded(seed * 7 + 1); D = []; for (let i = 0; i < 150; i++) { const c = C[Math.floor(R() * C.length)]; const a = R() * TAU, rr = Math.sqrt(R()) * c[2] * 0.95; D.push({ x: c[0] + Math.cos(a) * rr, y: c[1] + Math.sin(a) * rr * 0.8, r: 1.2 + R() * 2.2, l: 74 + R() * 18, h: 336 + R() * 20 }); } treeDots.set(seed, D); }
  const ka = 0.3 + 0.7 * (G.color.rose ?? 1); for (const d of D) { ctx.globalAlpha = ka * 0.9; ctx.fillStyle = hsl(d.h, d.l, 1, 72); ctx.beginPath(); ctx.arc(x + d.x * s, gy + d.y * s + Math.sin(t * 1.1 + d.x) * 0.6, d.r * s, 0, TAU); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
}
function lampPost(ctx, x, gy, h = 150, seed = 900) {
  stroke(ctx, `M${x} ${gy} L${x} ${gy - h} M${x - 6} ${gy} L${x + 6} ${gy} M${x} ${gy - h} Q${x} ${gy - h - 14} ${x + 12} ${gy - h - 14}`, { w: 1.6, seed });
  obj(ctx, `M${x + 4} ${gy - h - 12} L${x + 20} ${gy - h - 12} L${x + 17} ${gy - h + 6} L${x + 7} ${gy - h + 6} Z`, { w: 1.2, seed: seed + 1, fill: '#f0c07a', wash: 'or', wa: 0.3 });
}
// Les passants : une tête ronde de mochi (sans feuilles), un corps tout simple. Coordonnées locales : pieds en (0,0).
const FOLK = {
  girl: { skin: '#f4c7a2', hair: '#4a2a3a', top: '#d0566c', top2: '#a8405a', legs: '#2c2850', shoe: '#e7bf4c', r: 15, hip: 22, body: 24 },
  rose: { skin: '#f0cdb6', hair: '#d3cfdc', top: '#a5668a', top2: '#83506e', legs: '#3a3460', shoe: '#6b5a6c', r: 17, hip: 26, body: 30 },
};
// ---------- Mme Rose : ses bras, son petit sac, son panier ----------
const ROSE = { sleeve: '#a5668a', sleeveBk: '#93597c', cuff: '#83506e', wick: '#d2a466', wickDk: '#8a5d34', wickLt: '#e6be80', cloth: '#f6cdd6', purse: '#a9cbb9' };
/** Un bras de Mme Rose (repère local, elle regarde vers +x). La manche du gilet part de l'intérieur de l'épaule : pas
 *  de trait à la jonction, seul le contour extérieur est dessiné ; coude plié vers l'arrière, poignet côtelé, main. */
function roseArm(ctx, S, H, seed, { back = false, grip = false } = {}) {
  const UA = 14, FA = 13; const dx = H[0] - S[0], dy = H[1] - S[1]; const d = clamp(Math.hypot(dx, dy), 4, UA + FA - 0.4); const th = Math.atan2(dy, dx);
  const al = Math.acos(clamp((UA * UA + d * d - FA * FA) / (2 * UA * d), -1, 1));
  const c1 = [S[0] + Math.cos(th + al) * UA, S[1] + Math.sin(th + al) * UA], c2 = [S[0] + Math.cos(th - al) * UA, S[1] + Math.sin(th - al) * UA];
  const E = c1[1] - c1[0] * 0.6 > c2[1] - c2[0] * 0.6 ? c1 : c2; // le coude retombe vers le bas et l'arrière
  const C = [2 * E[0] - (S[0] + H[0]) / 2, 2 * E[1] - (S[1] + H[1]) / 2]; const n = 14; const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; pts.push([u * u * S[0] + 2 * u * t * C[0] + t * t * H[0], u * u * S[1] + 2 * u * t * C[1] + t * t * H[1]]); }
  const Lf = [], Rt = [];
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const t = i / n; const w = (lerp(7.6, 5.4, t) * (1 + 0.1 * Math.sin(t * PI))) / 2; Lf.push([p[0] + nx * w, p[1] + ny * w]); Rt.push([p[0] - nx * w, p[1] - ny * w]); });
  const ea = Math.atan2(pts[n][1] - pts[n - 1][1], pts[n][0] - pts[n - 1][0]); const cap = []; for (let k = 1; k < 6; k++) { const a = ea + PI / 2 - (k / 6) * PI; cap.push([H[0] + Math.cos(a) * 2.7, H[1] + Math.sin(a) * 2.7]); }
  const out = [...Lf, ...cap, ...Rt.slice().reverse()];
  fill(ctx, [out.flat()], back ? ROSE.sleeveBk : ROSE.sleeve, 1, seed, 0.7);
  // le contour : seulement le dehors de la manche, il naît un peu sous l'épaule (là où le bras sort du gilet)
  stroke(ctx, [[...Lf.slice(4), ...cap, ...Rt.slice(4).reverse()].flat()], { w: 1.7, seed, double: false, halo: 0.8 });
  // un pli doux au creux du coude, la côte du poignet
  const ie = pts[Math.round(n / 2)]; const ne = [Math.cos(th + PI / 2), Math.sin(th + PI / 2)];
  stroke(ctx, [[ie[0] - ne[0] * 1.2, ie[1] - ne[1] * 1.2, ie[0] + ne[0] * 1.6 + Math.cos(th) * 1.4, ie[1] + ne[1] * 1.6 + Math.sin(th) * 1.4]], { w: 0.8, a: 0.4, double: false, halo: 0 });
  const i0 = n - 3, i1 = n - 1; const cuff = [...Lf[i0], ...Lf[i1], ...Rt[i1], ...Rt[i0]]; fill(ctx, [cuff], ROSE.cuff, 1, seed + 2, 0.5);
  stroke(ctx, [[...Lf[i0], ...Rt[i0]]], { w: 0.8, a: 0.5, double: false, halo: 0 });
  // la main : ronde, les doigts refermés quand elle tient quelque chose
  const hx = H[0] + Math.cos(ea) * 1.6, hy = H[1] + Math.sin(ea) * 1.6; const hb = blob(hx, hy, grip ? 3.5 : 3.3, grip ? 3.1 : 3.6, seed + 4, 0.05, 14);
  fill(ctx, [hb], FOLK.rose.skin, 1, seed + 4, 0.3); stroke(ctx, [hb], { w: 1.4, double: false, halo: 0.6, seed: seed + 4 });
  if (grip) stroke(ctx, [[hx - 1.6, hy - 0.4, hx + 0.2, hy + 0.6, hx + 1.9, hy - 0.2], [hx - 1.2, hy + 1.3, hx + 0.4, hy + 2.1, hx + 1.7, hy + 1.4]], { w: 0.6, a: 0.5, double: false, halo: 0, color: '#9a6a5a' });
  return { E, H: [hx, hy] };
}
/** Son petit sac à main : un sac à fermoir arrondi (deux perles dorées), vert d'eau, une fleur brodée ; il pend à sa
 *  bandoulière et se balance (ang). Repère local de Mme Rose ; (ax, ay) : l'anneau de la bandoulière. */
function rosePurse(ctx, ax, ay, ang, seed) {
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
  const body = 'M-6.8 2.2 Q-8 9.4 -4.2 11 Q0 12.2 4.2 11 Q8 9.4 6.8 2.2 Q0 0.2 -6.8 2.2 Z';
  obj(ctx, body, { w: 1.3, seed, fill: ROSE.purse, wash: 'sauge', wa: 0.22 });
  stroke(ctx, 'M-5.4 3.6 Q-6.2 8.6 -3.4 9.7 Q0 10.6 3.4 9.7 Q6.2 8.6 5.4 3.6', { w: 0.6, a: 0.45, double: false, halo: 0, color: '#5d8576' }); // la couture
  stroke(ctx, 'M-6.6 2.3 Q0 -1.4 6.6 2.3', { w: 1.2, seed: seed + 1, double: false, halo: 0.6 }); // le fermoir
  for (const sx of [-1.1, 1.1]) { ctx.fillStyle = '#f0d27a'; ctx.beginPath(); ctx.arc(sx, -0.3, 0.95, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#6fae7a'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(2.1, 6.9, 1.5, 0.7, -0.5, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  flower5(ctx, 0.2, 6.2, 1.15, 348, 0.95, 0.3, 80);
  stroke(ctx, 'M0 -1.2 Q-0.9 -2.6 0 -3.4 Q0.9 -2.6 0 -1.2', { w: 0.7, a: 0.8, double: false, halo: 0.3 }); // l'anneau
  ctx.restore();
}
// Le panier (repère du panier : origine dans la main, là où l'anse est tenue ; y vers le bas)
const BK = { HH: 21, RW: 17, RY: 4.4, D: 12, BW: 12.5, R: 6.6 };
const BSLOT = [[-7.5, 1.5], [1, 2.4], [9.5, 1.2], [-3.4, -5], [5.6, -5.2], [-11.4, -3.2], [1.4, -10.4]];
const rimY = (x, sgn = 1) => BK.HH + sgn * BK.RY * Math.sqrt(Math.max(0, 1 - (x / BK.RW) ** 2));
/** Le fond : l'intérieur, le tissu qui dépasse derrière, le bord arrière tressé et l'anse. */
function basketBack(ctx, seed = 940) {
  const { HH, RW, RY } = BK;
  ctx.fillStyle = '#5e3f2e'; ctx.beginPath(); ctx.ellipse(0, HH, RW - 0.6, RY - 0.3, 0, 0, TAU); ctx.fill();
  // le tissu replié sur le bord arrière (festonné)
  const cl = []; for (let i = 0; i <= 16; i++) { const x = -RW + 3 + (i / 16) * (RW * 2 - 6); cl.push(x, rimY(x, -1) - 2.6 - Math.abs(Math.sin(i * 1.7)) * 0.9); }
  for (let i = 16; i >= 0; i--) { const x = -RW + 3 + (i / 16) * (RW * 2 - 6); cl.push(x, rimY(x, -1) + 0.6); }
  fill(ctx, [cl], ROSE.cloth, 1, seed, 0.4); wash(ctx, [cl], 'rose', 0.12);
  for (const [x, h] of [[-9, 200], [-1, 44], [7, 348], [13, 200]]) { ctx.globalAlpha = 0.9; ctx.fillStyle = hsl(h, 80, 1, 84); ctx.beginPath(); ctx.arc(x, rimY(x, -1) - 1.2, 0.7, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  // le bord arrière, tressé
  const br = []; for (let i = 0; i <= 18; i++) { const a = PI + (i / 18) * PI; br.push(Math.cos(a) * RW, HH + Math.sin(a) * RY); }
  stroke(ctx, [br], { w: 2.6, color: ROSE.wick, double: false, halo: 0 }); stroke(ctx, [br], { w: 0.9, seed, double: false, halo: 0.5 });
  // l'anse : une branche d'osier torsadée, de bord à bord, qui passe dans la main
  const hp = []; for (let i = 0; i <= 20; i++) { const t = i / 20, u = 1 - t; hp.push([u * u * (-RW + 1.5) + t * t * (RW - 1.5), u * u * HH + 2 * u * t * (-HH) + t * t * HH]); }
  const hl = [], hr = []; hp.forEach((p, i) => { const a = hp[Math.max(0, i - 1)], b = hp[Math.min(20, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; hl.push(p[0] + nx * 1.5, p[1] + ny * 1.5); hr.unshift(p[0] - nx * 1.5, p[1] - ny * 1.5); });
  const band = [...hl, ...hr]; fill(ctx, [band], ROSE.wick, 1, seed + 1, 0.5); wash(ctx, [band], 'peche', 0.2); stroke(ctx, [band], { w: 1, seed: seed + 1, double: false, halo: 0.6 });
  const tw = []; for (let i = 1; i < 20; i += 2) { const p = hp[i]; tw.push([p[0] - 1, p[1] - 1.2, p[0] + 1, p[1] + 1.2]); } stroke(ctx, tw, { w: 0.6, a: 0.45, double: false, halo: 0, color: ROSE.wickDk });
}
/** Le devant : la paroi tressée, le bord avant et le petit tissu fleuri qui retombe par-dessus. */
function basketFront(ctx, seed = 950) {
  const { HH, RW, RY, D, BW } = BK;
  const lo = []; for (let i = 0; i <= 18; i++) { const a = PI - (i / 18) * PI; lo.push(Math.cos(a) * RW, HH + Math.sin(a) * RY); }
  const wall = [...lo]; for (let i = 0; i <= 12; i++) { const x = BW - (i / 12) * BW * 2; wall.push(x, HH + D + 3.4 * (1 - (x / BW) ** 2)); }
  fill(ctx, [wall], ROSE.wick, 1, seed, 0.8); wash(ctx, [wall], 'peche', 0.22);
  // le tressage : des rangs qui ondulent, et les montants
  const rows = []; for (let j = 1; j <= 4; j++) { const f = j / 5; const r = []; for (let i = 0; i <= 26; i++) { const q = -1 + (i / 26) * 2; const x = q * lerp(RW, BW, f); const yt = HH + RY * Math.sqrt(Math.max(0, 1 - q * q)), yb = HH + D + 3.4 * (1 - q * q); r.push(x, lerp(yt, yb, f) + (i % 2 ? 0.7 : -0.5)); } rows.push(r); }
  stroke(ctx, rows, { w: 0.8, a: 0.5, double: false, halo: 0, color: ROSE.wickDk });
  const stk = []; for (const q of [-0.7, -0.35, 0, 0.35, 0.7]) stk.push([q * RW, HH + RY * Math.sqrt(1 - q * q) + 1, q * BW, HH + D + 3.4 * (1 - q * q) - 0.5]); stroke(ctx, stk, { w: 0.6, a: 0.3, double: false, halo: 0, color: ROSE.wickDk });
  const hi = []; for (let i = 0; i <= 10; i++) { const q = -0.8 + i * 0.16; hi.push(q * lerp(RW, BW, 0.3), lerp(HH + RY * Math.sqrt(1 - q * q), HH + D, 0.3) - 0.8); } stroke(ctx, [hi], { w: 1.2, a: 0.18, double: false, halo: 0, color: '#fff1d0' }); // un reflet de lumière
  stroke(ctx, [wall], { w: 1.5, seed, double: false, halo: 0.8 });
  // le bord avant, une tresse plus claire
  stroke(ctx, [lo], { w: 3, color: ROSE.wickLt, double: false, halo: 0 }); const ticks = []; for (let i = 1; i < 18; i += 1.5) { const a = PI - (i / 18) * PI; const x = Math.cos(a) * RW, y = HH + Math.sin(a) * RY; ticks.push([x - 1, y - 1.1, x + 0.6, y + 1.1]); } stroke(ctx, ticks, { w: 0.6, a: 0.5, double: false, halo: 0, color: ROSE.wickDk });
  stroke(ctx, [lo], { w: 1, seed: seed + 2, double: false, halo: 0.5 });
  // le tissu fleuri qui retombe sur le devant
  const xa = -12.5, xb = 3.5; const fl = []; for (let i = 0; i <= 8; i++) { const x = lerp(xa, xb, i / 8); fl.push(x, rimY(x) - 1.6); }
  for (let i = 0; i <= 12; i++) { const t = i / 12; const x = lerp(xb + 0.8, xa - 0.8, t); fl.push(x, HH + 9.5 - Math.sin(t * PI) * 1.2 + (i % 2 ? 1.3 : 0)); }
  fill(ctx, [fl], ROSE.cloth, 1, seed + 3, 0.45); wash(ctx, [fl], 'rose', 0.14); stroke(ctx, [fl], { w: 1.1, seed: seed + 3, double: false, halo: 0.5 });
  stroke(ctx, [[xa + 1, HH + 2.2, (xa + xb) / 2, HH + 3.4, xb - 1, HH + 2.6]], { w: 0.6, a: 0.35, double: false, halo: 0, color: '#c98a9a' }); // le pli du tissu sur le bord
  flower5(ctx, -8.4, HH + 6.2, 1.2, 200, 0.9, 0.2, 82); flower5(ctx, -2.6, HH + 7.4, 1.05, 44, 0.9, 1.1, 80); flower5(ctx, 1.2, HH + 4.6, 0.9, 348, 0.9, 0.5, 78);
  ctx.fillStyle = '#7fbf8a'; ctx.globalAlpha = 0.85; for (const [x, y, a] of [[-6.6, HH + 7.6, 0.6], [-4.4, HH + 5.2, -0.4], [0.1, HH + 8.6, 0.3]]) { ctx.beginPath(); ctx.ellipse(x, y, 1.2, 0.55, a, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
}
/** Dessine un passant ; renvoie la position monde de ses deux mains. f : x, y (pieds), s, dir, kind, ph, run, jump,
 *  ha/hb (mains, local), smile, blink, mouth, look, lookY, tilt, cane. Mme Rose : caneA (canne dans la main arrière),
 *  gripB (la main avant tient quelque chose), purse (angle de son sac à main), under (dessin en coordonnées monde, juste
 *  avant son bras avant : son panier, dont l'anse passe dans sa main). */
function drawFolk(ctx, f) {
  const P = FOLK[f.kind]; const s = f.s; const M0 = ctx.getTransform(); const isR = f.kind === 'rose'; const run = f.run || 0, ph = f.ph || 0; const bob = -Math.abs(Math.sin(ph)) * 2 * run + (f.breath || 0);
  const W = (lx, ly) => ({ x: f.x + lx * s * f.dir, y: f.y - (f.jump || 0) + (ly + bob) * s });
  ctx.save(); ctx.translate(f.x, f.y - (f.jump || 0)); ctx.scale(s * f.dir, s); const pl = ink.local; ink.local = pl * s; ctx.translate(0, bob);
  const hipY = -P.hip, sh = hipY - P.body, mid = (sh + hipY) / 2;
  const leg = (side, seed) => { const o = side > 0 ? 0 : PI; const sx = side * 4; const fx = sx + Math.sin(ph + o) * 9 * run + (f.jump ? side * 3 : 0); const lift = Math.max(0, Math.cos(ph + o)) * 5 * run + (f.jump ? 4 : 0);
    tube(ctx, [[sx, hipY + 2], [(sx + fx) / 2 + 1.5, hipY / 2 - lift * 0.3], [fx, -3 - lift]], 7.5, 6.5, seed, { color: P.legs, flat: true });
    const sb = blob(fx + 2.5, -2.5 - lift, 5.6, 3.6, seed, 0.05, 14); stroke(ctx, [sb], { w: 2, double: false, halo: 0.8, seed }); fill(ctx, [sb], P.shoe, 1, seed, 0.4); };
  const shA = isR ? [-9, sh + 5] : [-7, sh + 4], shB = isR ? [9, sh + 5] : [7, sh + 4];
  const ha = f.ha || [-9, hipY + 2], hb = f.hb || [9, hipY + 2];
  const seam = f.kind !== 'rose'; // la manche sort du haut d'un seul trait (pas de liseré à l'épaule)
  const limb = (S, H, seed, own) => { const mx = (S[0] + H[0]) / 2, my = (S[1] + H[1]) / 2; const dx = H[0] - S[0], dy = H[1] - S[1]; const l = Math.hypot(dx, dy) || 1; const E = [mx - (dy / l) * 3, my + (dx / l) * 3];
    const T = tube(ctx, [S, E, H], 6.5, 5.5, seed, { color: P.top2, flat: true, own: seam ? own : undefined, root: 0.4 }); const hb2 = blob(H[0], H[1] + 1, 3.6, 3.6, seed + 2, 0.05, 12); stroke(ctx, [hb2], { w: 1.6, double: false, halo: 0.6, seed }); fill(ctx, [hb2], P.skin, 1, seed, 0.3); return T.path; };
  leg(-1, 811); let backP = null;
  if (isR) { if (f.caneA) stroke(ctx, `M${N(ha[0] + 0.6)} ${N(ha[1] - 0.6)} L${N(ha[0] - 3.6)} -1 M${N(ha[0] + 0.6)} ${N(ha[1] - 0.6)} Q${N(ha[0] + 1.6)} ${N(ha[1] - 6.2)} ${N(ha[0] + 5)} ${N(ha[1] - 4.6)}`, { w: 1.6, seed: 821 }); roseArm(ctx, shA, ha, 813, { back: true, grip: !!f.caneA }); }
  else backP = limb(shA, ha, 813);
  if (f.kind === 'rose') { const sk = `M-15 ${hipY - 2} L-17 ${hipY + 15} Q0 ${hipY + 19} 17 ${hipY + 15} L15 ${hipY - 2} Z`; leg(1, 812); obj(ctx, sk, { w: 1.6, seed: 815, fill: P.legs }); }
  else leg(1, 812);
  const body = f.kind === 'rose' ? `M-11 ${sh} Q-21 ${mid} -19 ${hipY + 2} Q0 ${hipY + 7} 19 ${hipY + 2} Q21 ${mid} 11 ${sh} Q0 ${sh - 4} -11 ${sh} Z` : `M-7 ${sh} Q-15 ${mid} -16 ${hipY + 4} Q0 ${hipY + 8} 16 ${hipY + 4} Q15 ${mid} 7 ${sh} Q0 ${sh - 3} -7 ${sh} Z`;
  if (seam) { stroke(ctx, body, { w: 1.1, color: innerLine(1), a: 0.6, seed: 816, double: false, halo: 0 }); ctx.save(); clipOut(ctx, [backP]); stroke(ctx, body, { w: 2.8, seed: 816, double: false, halo: 1.1 }); ctx.restore(); }
  else stroke(ctx, body, { w: 2.8, seed: 816, double: false, halo: 1.1 });
  const bodyP = fill(ctx, body, P.top, 1, 816, 0.7);
  if (f.kind === 'rose') { stroke(ctx, `M0 ${sh} L0 ${hipY + 5}`, { w: 0.9, a: 0.5, double: false, halo: 0 }); for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f3e2c8'; ctx.beginPath(); ctx.arc(2.5, sh + 6 + i * 7, 1.1, 0, TAU); ctx.fill(); }
    // son petit sac à main, en bandoulière : la lanière passe en travers du gilet, le sac pend sur sa hanche
    if (f.purse !== undefined) { const ax = -13.5, ay = hipY - 7; stroke(ctx, `M${N(shB[0] - 1)} ${N(sh + 1.5)} Q${N(-1)} ${N(mid + 3)} ${N(ax)} ${N(ay - 3)}`, { w: 1.5, color: '#e9d39a', double: false, halo: 0.25, seed: 822 }); rosePurse(ctx, ax, ay - 1.5, f.purse, 823); } }
  else stroke(ctx, `M-10 ${hipY} Q0 ${hipY + 3} 10 ${hipY}`, { w: 0.8, a: 0.4, double: false, halo: 0 });
  // tête (lookY : regard vers le haut/bas ; tilt : la tête s'incline autour du cou)
  ctx.save(); ctx.translate(0, sh); ctx.rotate(f.tilt || 0); ctx.translate(0, -sh);
  const r = P.r, hx = (f.look || 0) * 1.5, hy = sh - r + 3 + (f.lookY || 0) * 1.2; const lk = (f.look || 0) * r * 0.16;
  if (f.kind === 'rose') { const bun = blob(hx - 4, hy - r * 0.98, r * 0.42, r * 0.36, 3, 0.06, 16); stroke(ctx, [bun], { w: 2.2, double: false, halo: 1, seed: 817 }); fill(ctx, [bun], P.hair, 1, 817, 0.4); }
  else for (const sd of [-1, 1]) { const pg = blob(hx + sd * r * 1.02, hy - r * 0.15, r * 0.36, r * 0.4, 5 + sd, 0.06, 14); stroke(ctx, [pg], { w: 2, double: false, halo: 1, seed: 818 + sd }); fill(ctx, [pg], P.hair, 1, 818, 0.4); }
  const face = blob(hx, hy, r, r * 0.93, 2, 0.025, 28); stroke(ctx, [face], { w: 2.8, double: false, halo: 1.3, seed: 819 }); const faceP0 = fill(ctx, [face], P.skin, 1, 819, 0.4);
  const faceP = new Path2D(); if (faceP0) faceP.addPath(faceP0, new DOMMatrix().translate(0, sh).rotate(((f.tilt || 0) * 180) / PI).translate(0, -sh)); // dans le repère du corps
  const hair = `M${N(hx - r * 0.94)} ${N(hy - r * 0.18)} Q${N(hx - r * 0.7)} ${N(hy - r * 1.08)} ${N(hx)} ${N(hy - r * 0.98)} Q${N(hx + r * 0.76)} ${N(hy - r * 1.02)} ${N(hx + r * 0.95)} ${N(hy - r * 0.14)} Q${N(hx + r * 0.5)} ${N(hy - r * 0.5)} ${N(hx + r * 0.05)} ${N(hy - r * 0.42)} Q${N(hx - r * 0.5)} ${N(hy - r * 0.6)} ${N(hx - r * 0.94)} ${N(hy - r * 0.18)} Z`;
  fill(ctx, hair, P.hair, 1, 820, 0.5); stroke(ctx, hair, { w: 1, a: 0.7, double: false, halo: 0.3 });
  const ey = hy + r * 0.08 + (f.lookY || 0) * r * 0.1; const open = 1 - (f.blink || 0);
  for (const sd of [-1, 1]) { const ex = hx + sd * r * 0.34 + lk; if (open > 0.3 && !(f.smile > 0.8)) { ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex, ey, r * 0.075, r * 0.12 * open, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.6, ey - 1, 0.7, 0, TAU); ctx.fill(); }
    else stroke(ctx, `M${N(ex - 2.6)} ${N(ey + 0.8)} Q${N(ex)} ${N(ey - 2)} ${N(ex + 2.6)} ${N(ey + 0.8)}`, { w: 1.3, color: '#2b1b2e', double: false, halo: 0 });
    const g = ctx.createRadialGradient(ex + sd * 2, ey + r * 0.34, 0, ex + sd * 2, ey + r * 0.34, r * 0.32); g.addColorStop(0, 'rgba(240,130,130,0.5)'); g.addColorStop(1, 'rgba(240,130,130,0)'); ctx.fillStyle = g; ctx.fillRect(ex + sd * 2 - r * 0.4, ey + r * 0.1, r * 0.8, r * 0.5);
    if (f.kind === 'rose') { ctx.strokeStyle = '#5a4050'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(ex, ey, r * 0.24, 0, TAU); ctx.stroke(); } }
  if (f.kind === 'rose') { ctx.beginPath(); ctx.moveTo(hx - r * 0.1 + lk, ey); ctx.lineTo(hx + r * 0.1 + lk, ey); ctx.stroke(); }
  const my = hy + r * 0.48; if ((f.mouth || 0) > 0.15) { ctx.fillStyle = '#5a2a3a'; ctx.beginPath(); ctx.ellipse(hx + lk, my + 1, 1.6 + f.mouth * 1.6, 1.2 + f.mouth * 2.8, 0, 0, TAU); ctx.fill(); }
  else { const sm = f.smile ?? 0.5; stroke(ctx, `M${N(hx + lk - 3)} ${N(my - sm)} Q${N(hx + lk)} ${N(my + sm * 2.4)} ${N(hx + lk + 3)} ${N(my - sm)}`, { w: 1.2, color: '#5a2a3a', double: false, halo: 0 }); }
  ctx.restore();
  if (f.under) { ctx.save(); ctx.setTransform(M0); ink.local = pl; f.under(); ctx.restore(); ink.local = pl * s; }
  if (isR) roseArm(ctx, shB, hb, 814, { grip: !!f.gripB }); else limb(shB, hb, 814, [bodyP, faceP]);
  if (f.cane) stroke(ctx, `M${hb[0] + 1} ${hb[1] - 2} L${hb[0] + 5} ${-1} M${hb[0] + 1} ${hb[1] - 2} Q${hb[0] - 3} ${hb[1] - 6} ${hb[0] - 5} ${hb[1] - 1}`, { w: 1.6, seed: 821 });
  ctx.restore(); ink.local = pl;
  return { a: W(ha[0], ha[1]), b: W(hb[0], hb[1]), head: W(hx, hy) };
}

// =====================================================================================================
// ---------- Les bulles ----------
const PG = 712; const HS = 1.12; const RR = 10; const WL = 34;
POSES.blowB = { ta: -PI / 2 + 0.05, na: 0.02, ht: -0.03, ha: [20, -18], hb: [30, -40], fa: [-4, 52], fb: [9, 52], look: 0.45, legs: 1, arms: 1 };

// Le décor fixe du parc est peint une fois dans des toiles hors écran (l'iPhone n'a plus qu'à les recopier).
const PCACHE = new Map();
function pLayer(key, x0, y0, w, h, paint) {
  const sc = Math.min(2.6, Math.max(1, (G.dpr || 1) * (G.scale || 1) * 1.1)); let s = PCACHE.get(key); if (s && s.sc === sc) return s;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * sc); cv.height = Math.ceil(h * sc); const g = cv.getContext('2d'); g.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc);
  const so = ink.scale, sl = ink.local; ink.scale = G.scale || 1; ink.local = 1; try { paint(g); } finally { ink.scale = so; ink.local = sl; }
  s = { cv, sc, x0, y0, w, h }; PCACHE.set(key, s); return s;
}
const pBlit = (ctx, s, dx = 0, dy = 0) => ctx.drawImage(s.cv, s.x0 + dx, s.y0 + dy, s.w, s.h);
const FX = 312, FY = 650; // la fontaine
const LAMP = { x: 236, gy: 606, h: 150 };
/** Une petite fleur à cinq pétales (vue de face). */
function flower5(ctx, x, y, r, h, a = 1, rot = 0, l = 76) { ctx.globalAlpha = a; ctx.fillStyle = hsl(h, l, 1, 70); for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU + rot; ctx.beginPath(); ctx.ellipse(x + Math.cos(an) * r, y + Math.sin(an) * r, r * 0.8, r * 0.55, an, 0, TAU); ctx.fill(); } ctx.fillStyle = '#f8e2a0'; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
/** Une tulipe (tige, feuille, corolle en trois pétales). */
function tulip(ctx, x, y, s, h, sw = 0) {
  const tx = x + sw, ty = y - 22 * s; stroke(ctx, `M${N(x)} ${N(y)} Q${N(x + sw * 0.4)} ${N(y - 12 * s)} ${N(tx)} ${N(ty)}`, { w: 1, a: 0.75, double: false, halo: 0.3, color: '#9fd0a8' });
  ctx.fillStyle = '#4f8a6a'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(x + 3 * s, y - 7 * s, 2 * s, 6 * s, 0.5, 0, TAU); ctx.fill();
  ctx.fillStyle = hsl(h, 72, 1, 72); ctx.beginPath(); ctx.moveTo(tx - 4 * s, ty); ctx.quadraticCurveTo(tx - 5 * s, ty - 7 * s, tx - 2 * s, ty - 9 * s); ctx.lineTo(tx, ty - 5 * s); ctx.lineTo(tx + 2 * s, ty - 9 * s); ctx.quadraticCurveTo(tx + 5 * s, ty - 7 * s, tx + 4 * s, ty); ctx.quadraticCurveTo(tx, ty + 2.5 * s, tx - 4 * s, ty); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,240,0.35)'; ctx.beginPath(); ctx.ellipse(tx - 1.5 * s, ty - 4 * s, 1 * s, 3 * s, 0.2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
}
// ---- peintures (une seule fois) ----
const SKYLINE = 'M-300 560 L-300 480 L-250 480 L-250 455 L-210 440 L-170 455 L-170 470 L-110 470 L-110 430 L-90 430 L-90 412 L-70 412 L-70 430 L-40 430 L-40 500 L20 500 L20 460 L80 440 L140 460 L140 490 L200 490 L200 446 L232 446 L232 470 L266 470 L266 452 Q283 428 300 452 L300 470 L330 448 L360 470 L420 470 L420 440 L470 440 L470 480 L540 480 L540 454 L600 454 L600 500 L700 500 L700 560 Z';
function paintCity(g) {
  fill(g, SKYLINE, '#2a2f64', 1, 831, 0.45);
  const gr = g.createLinearGradient(0, 410, 0, 540); gr.addColorStop(0, 'rgba(250,190,170,0.16)'); gr.addColorStop(1, 'rgba(10,12,40,0.25)'); g.save(); g.clip(new Path2D(SKYLINE)); g.fillStyle = gr; g.fillRect(-300, 400, 1000, 160); g.restore();
  stroke(g, SKYLINE.replace(/^M-300 560 L/, 'M').replace(/ L700 560 Z$/, ''), { w: 1, a: 0.35, double: false, seed: 831 });
  stroke(g, 'M283 428 L283 418 M280 422 L286 422 M-80 412 L-80 404 M100 444 L100 436 L106 436 L106 446 M440 440 L440 432 L446 432 L446 440', { w: 0.9, a: 0.4, double: false, halo: 0 });
}
const FARP = 'M-300 572 Q-260 520 -210 548 Q-170 506 -120 540 Q-80 500 -30 536 Q10 510 50 540 Q100 500 150 538 Q200 512 250 542 Q300 498 350 536 Q400 508 450 540 Q500 506 560 542 Q620 512 700 548 L700 600 L-300 600 Z';
function paintFar(g) {
  const R = seeded(4410);
  // une rangée d'arbres ronds au fond, un peu plus sombres, quelques peupliers
  for (let i = 0; i < 14; i++) { const x = -150 + i * 52 + R() * 20, r = 16 + R() * 10, y = 540 - R() * 14; const b = blob(x, y - r, r, r * 0.92, 40 + i, 0.12, 20); fill(g, [b], '#202a54', 1, 40 + i, 0.4); wash(g, [b], i % 3 ? 'sauge' : 'rose', 0.16); stroke(g, [b], { w: 0.9, a: 0.3, double: false, halo: 0, seed: 40 + i }); }
  for (const x of [-60, 128, 372, 470]) { const d = `M${x - 6} 548 Q${x - 9} 500 ${x} 470 Q${x + 9} 500 ${x + 6} 548 Z`; fill(g, d, '#1e2a4e', 1, x, 0.4); stroke(g, d, { w: 0.9, a: 0.35, double: false, halo: 0 }); }
  fill(g, FARP, '#24305a', 1, 832, 0.4); wash(g, FARP, 'sauge', 0.22);
  stroke(g, FARP.replace(/ L700 600 L-300 600 Z$/, ''), { w: 1, a: 0.4, double: false, seed: 832 });
  for (let i = 0; i < 90; i++) { const x = -260 + R() * 920, y = 520 + R() * 40; g.globalAlpha = 0.35; g.fillStyle = hsl(340 + R() * 20, 78, 1, 66); g.beginPath(); g.arc(x, y, 1 + R() * 1.4, 0, TAU); g.fill(); } g.globalAlpha = 1;
}
function paintHedge(g) {
  const R = seeded(5120); const bl = [];
  for (let x = -150; x < 560; x += 17 + R() * 9) { const r = 12 + R() * 9; bl.push({ x, y: 566 - R() * 6, r, k: bl.length }); }
  for (const b of bl) { const p = blob(b.x, b.y - b.r * 0.6, b.r, b.r * 0.85, 60 + b.k, 0.12, 18); fill(g, [p], b.k % 2 ? '#22405e' : '#1f3a58', 1, 60 + b.k, 0.5); wash(g, [p], 'sauge', 0.34); stroke(g, [p], { w: 1, a: 0.45, double: false, halo: 0.3, seed: 60 + b.k }); }
  for (const b of bl) for (let i = 0; i < 5; i++) { const a = R() * TAU, rr = R() * b.r * 0.8; const h = [346, 340, 44, 290, 12, 204][Math.floor(R() * 6)]; flower5(g, b.x + Math.cos(a) * rr, b.y - b.r * 0.6 + Math.sin(a) * rr * 0.7, 1.4 + R(), h, 0.8, R() * TAU); }
  // une bordure de pierre basse devant la haie
  const curb = 'M-150 574 L560 574 L560 584 L-150 584 Z'; fill(g, curb, '#3a4276', 1, 70, 0.5); wash(g, curb, 'peche', 0.12); stroke(g, 'M-150 574 L560 574 M-150 584 L560 584', { w: 1, a: 0.5, double: false, seed: 71 });
  let j = ''; for (let x = -140; x < 560; x += 26 + R() * 8) j += `M${N(x)} 575 L${N(x + R() * 2)} 583 `; stroke(g, j, { w: 0.7, a: 0.3, double: false, halo: 0 });
}
function paintGround(g) {
  const gr = g.createLinearGradient(0, 584, 0, 900); gr.addColorStop(0, '#343c76'); gr.addColorStop(0.3, '#272e62'); gr.addColorStop(1, '#141a40'); g.fillStyle = gr; g.fillRect(-150, 584, 720, 320);
  wash(g, 'M-150 584 L570 584 L570 904 L-150 904 Z', 'peche', 0.1);
  // pavés : des rangées de pierres arrondies, plus grandes vers le bas (perspective)
  const R = seeded(808); let d = ''; let y = 592;
  while (y < 900) { const k = 0.5 + (y - 584) / 190; const ph = R() * 20; for (let x = -150 + ph; x < 570; x += (20 + R() * 8) * k) { const w = (14 + R() * 7) * k, h = (5 + R() * 2) * k; d += `M${N(x)} ${N(y)} q${N(w * 0.5)} ${N(-1.2 * k)} ${N(w)} 0 q${N(1.5 * k)} ${N(h * 0.5)} 0 ${N(h)} q${N(-w * 0.5)} ${N(1.2 * k)} ${N(-w)} 0 q${N(-1.5 * k)} ${N(-h * 0.5)} 0 ${N(-h)} `; } y += 9 * k; }
  stroke(g, d, { w: 0.7, a: 0.18, double: false, halo: 0, seed: 834 });
  // pétales tombés sur les pavés, en traînées
  for (let i = 0; i < 70; i++) { const x = -100 + R() * 620, yy = 600 + R() * 270; g.save(); g.translate(x, yy); g.rotate(R() * TAU); g.scale(1, 0.5); g.globalAlpha = 0.4 + R() * 0.4; g.fillStyle = hsl(342 + R() * 14, 80 + R() * 8, 1, 70); g.beginPath(); g.arc(0, 0, 1.6 + R() * 2.2, 0, TAU); g.fill(); g.restore(); } g.globalAlpha = 1;
}
const TREE_C = [[-48, -158, 42], [42, -160, 44], [0, -196, 48], [-12, -138, 38], [60, -128, 30], [-62, -124, 28], [24, -224, 30]];
function paintTrunk(g, x, gy, s, seed) {
  // racines, tronc noueux, écorce, branches qui montent vers les houppiers
  const T = `M${N(x - 13 * s)} ${gy} Q${N(x - 8 * s)} ${N(gy - 6 * s)} ${N(x - 9 * s)} ${N(gy - 14 * s)} Q${N(x - 3 * s)} ${N(gy - 60 * s)} ${N(x - 11 * s)} ${N(gy - 112 * s)} L${N(x + 7 * s)} ${N(gy - 114 * s)} Q${N(x + 4 * s)} ${N(gy - 58 * s)} ${N(x + 12 * s)} ${N(gy - 14 * s)} Q${N(x + 12 * s)} ${N(gy - 5 * s)} ${N(x + 18 * s)} ${gy} Z`;
  obj(g, T, { w: 1.4, seed, fill: '#2a2140' });
  g.save(); g.clip(new Path2D(T)); const gr = g.createLinearGradient(x - 12 * s, 0, x + 12 * s, 0); gr.addColorStop(0, 'rgba(255,200,170,0.14)'); gr.addColorStop(1, 'rgba(0,0,20,0.3)'); g.fillStyle = gr; g.fillRect(x - 20 * s, gy - 120 * s, 40 * s, 124 * s); g.restore();
  stroke(g, `M${N(x - 2 * s)} ${N(gy - 20 * s)} q${N(-2 * s)} ${N(-20 * s)} ${N(1 * s)} ${N(-36 * s)} M${N(x + 4 * s)} ${N(gy - 50 * s)} q${N(-2 * s)} ${N(-14 * s)} 0 ${N(-26 * s)} M${N(x - 5 * s)} ${N(gy - 70 * s)} q${N(1 * s)} ${N(-10 * s)} ${N(-1 * s)} ${N(-18 * s)}`, { w: 0.8, a: 0.4, double: false, halo: 0 });
  stroke(g, `M${N(x - 6 * s)} ${N(gy - 100 * s)} Q${N(x - 30 * s)} ${N(gy - 128 * s)} ${N(x - 52 * s)} ${N(gy - 146 * s)} M${N(x + 3 * s)} ${N(gy - 104 * s)} Q${N(x + 26 * s)} ${N(gy - 138 * s)} ${N(x + 48 * s)} ${N(gy - 150 * s)} M${N(x - 2 * s)} ${N(gy - 108 * s)} Q${N(x)} ${N(gy - 150 * s)} ${N(x + 4 * s)} ${N(gy - 182 * s)}`, { w: 1.5, seed: seed + 1 });
}
function paintCanopy(g, x, gy, s, seed, ka) {
  const R = seeded(seed * 7 + 1);
  // ombre du dessous, masses principales, puis des touffes plus claires en haut à gauche (la lumière du couchant)
  TREE_C.forEach(([cx, cy, r], i) => { const b = blob(x + cx * s + 3, gy + cy * s + 8 * s, r * s, r * 0.8 * s, seed + i + 20, 0.14, 24); fill(g, [b], '#1e1a40', 1, seed + i, 0.3); });
  TREE_C.forEach(([cx, cy, r], i) => obj(g, [blob(x + cx * s, gy + cy * s, r * s, r * 0.8 * s, seed + i, 0.14, 26)], { w: 1.3, seed: seed + i, fill: '#2c2a5c', wash: 'rose', wa: 0.42 }));
  TREE_C.forEach(([cx, cy, r], i) => { const b = blob(x + (cx - r * 0.25) * s, gy + (cy - r * 0.28) * s, r * 0.55 * s, r * 0.4 * s, seed + i + 40, 0.18, 20); g.globalAlpha = 0.55; fill(g, [b], '#4a3a78', 1, seed + i + 40, 0.3); wash(g, [b], 'rose', 0.5); g.globalAlpha = 1; });
  // petites feuilles (traits) dans les masses
  let lv = ''; for (let i = 0; i < 60; i++) { const c = TREE_C[Math.floor(R() * TREE_C.length)]; const a = R() * TAU, rr = Math.sqrt(R()) * c[2] * 0.85; const px = x + (c[0] + Math.cos(a) * rr) * s, py = gy + (c[1] + Math.sin(a) * rr * 0.8) * s; const an = R() * TAU; lv += `M${N(px)} ${N(py)} q${N(Math.cos(an) * 3)} ${N(Math.sin(an) * 3 - 2)} ${N(Math.cos(an) * 6)} ${N(Math.sin(an) * 6)} `; }
  stroke(g, lv, { w: 0.7, a: 0.3, double: false, halo: 0 });
  // les fleurs : des points roses, et quelques vraies petites fleurs à cinq pétales
  for (let i = 0; i < 170; i++) { const c = TREE_C[Math.floor(R() * TREE_C.length)]; const a = R() * TAU, rr = Math.sqrt(R()) * c[2] * 0.95; const px = x + (c[0] + Math.cos(a) * rr) * s, py = gy + (c[1] + Math.sin(a) * rr * 0.8) * s; const up = c[1] + Math.sin(a) * rr < c[1] ? 1 : 0.75;
    if (i % 9 === 0) flower5(g, px, py, 2.2 * s, 340 + R() * 18, ka * 0.95, R() * TAU, 84); else { g.globalAlpha = ka * 0.9 * up; g.fillStyle = hsl(336 + R() * 20, 74 + R() * 18, 1, 72); g.beginPath(); g.arc(px, py, (1.2 + R() * 2.2) * s, 0, TAU); g.fill(); } }
  g.globalAlpha = 1;
}
function paintProps(g) {
  // banc en bois : lattes, accoudoirs, pieds en fer forgé
  obj(g, 'M150 590 L230 590 L230 597 L150 597 Z', { w: 1.3, seed: 861, fill: '#3a2c48', wash: 'peche', wa: 0.36 });
  obj(g, 'M150 568 L230 568 L230 573 L150 573 Z M150 577 L230 577 L230 582 L150 582 Z', { w: 1.2, seed: 862, fill: '#3a2c48', wash: 'peche', wa: 0.36 });
  stroke(g, 'M158 573 L158 590 M222 573 L222 590 M156 597 Q154 606 158 616 M224 597 Q226 606 222 616 M156 616 q-4 0 -5 -3 M224 616 q4 0 5 -3 M150 590 q-6 -6 -2 -14 M230 590 q6 -6 2 -14', { w: 1.3, seed: 863 });
  stroke(g, 'M160 593 L226 593 M160 570 L226 570 M160 579 L226 579', { w: 0.6, a: 0.35, double: false, halo: 0 });
  // lampadaire : socle, fût à bagues, crosse en volute, lanterne à quatre vitres
  const { x, gy, h } = LAMP; const top = gy - h;
  obj(g, `M${x - 9} ${gy} L${x + 9} ${gy} L${x + 6} ${gy - 12} L${x - 6} ${gy - 12} Z`, { w: 1.2, seed: 900, fill: '#2a2c56' });
  stroke(g, `M${x} ${gy - 12} L${x} ${top} M${x - 3.5} ${gy - 40} L${x + 3.5} ${gy - 40} M${x - 3} ${gy - 90} L${x + 3} ${gy - 90}`, { w: 1.7, seed: 901 });
  stroke(g, `M${x} ${top} Q${x} ${top - 16} ${x + 12} ${top - 16} M${x} ${top + 8} q8 -2 10 -10 q1 -6 -4 -6`, { w: 1.4, seed: 902 });
  const lt = top - 12; obj(g, `M${x + 6} ${lt} L${x + 18} ${lt} L${x + 21} ${lt + 18} L${x + 3} ${lt + 18} Z`, { w: 1.2, seed: 903, fill: '#f3c97e', wash: 'or', wa: 0.35 });
  stroke(g, `M${x + 12} ${lt} L${x + 12} ${lt + 18} M${x + 4.5} ${lt + 9} L${x + 19.5} ${lt + 9}`, { w: 0.8, a: 0.55, double: false, halo: 0, color: '#8a5a3a' });
  obj(g, `M${x + 3} ${lt} L${x + 21} ${lt} L${x + 12} ${lt - 7} Z`, { w: 1.2, seed: 904, fill: '#2a2c56' }); stroke(g, `M${x + 12} ${lt - 7} L${x + 12} ${lt - 10}`, { w: 1, a: 0.7, double: false });
  stroke(g, `M${x + 12} ${lt - 16} L${x + 12} ${lt}`, { w: 1, a: 0.6, double: false });
  // un pot de fleurs au pied du lampadaire
  obj(g, `M${x - 22} ${gy - 1} L${x - 10} ${gy - 1} L${x - 11} ${gy - 12} L${x - 21} ${gy - 12} Z`, { w: 1, seed: 905, fill: '#8a4a42', wash: 'peche', wa: 0.3 });
  for (let i = 0; i < 4; i++) flower5(g, x - 20 + i * 3.2, gy - 15 - (i % 2) * 4, 1.9, [346, 44, 290, 12][i], 0.9, i);
}
function paintFountainBase(g) {
  const x = FX, y = FY;
  // le bassin : mur de pierre (moellons), margelle large et claire
  const wall = `M${x - 74} ${y - 20} L${x - 74} ${y} Q${x} ${y + 15} ${x + 74} ${y} L${x + 74} ${y - 20} Q${x} ${y - 6} ${x - 74} ${y - 20} Z`;
  obj(g, wall, { w: 1.5, seed: 862, fill: '#2e3668', wash: 'ciel', wa: 0.22 });
  g.save(); g.clip(new Path2D(wall)); const gr = g.createLinearGradient(x - 74, 0, x + 74, 0); gr.addColorStop(0, 'rgba(255,210,170,0.12)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,30,0.25)'); g.fillStyle = gr; g.fillRect(x - 80, y - 30, 160, 50); g.restore();
  let st = ''; for (let i = -3; i <= 3; i++) { const sx = x + i * 21; const yy = y - 8 + Math.abs(i) * 0.2 + (1 - (i / 3.6) ** 2) * 6; st += `M${N(sx)} ${N(yy - 8)} L${N(sx)} ${N(yy + 4)} `; } st += `M${x - 72} ${y - 9} Q${x} ${y + 5} ${x + 72} ${y - 9}`; stroke(g, st, { w: 0.8, a: 0.32, double: false, halo: 0 });
  const rimO = blob(x, y - 21, 76, 12, 3, 0.01, 40), rimI = blob(x, y - 21, 64, 8.5, 4, 0.01, 40);
  g.save(); const P = new Path2D(); const add = (pts, rev) => { const n = pts.length / 2; for (let k = 0; k < n; k++) { const i = rev ? n - 1 - k : k; if (k === 0) P.moveTo(pts[i * 2], pts[i * 2 + 1]); else P.lineTo(pts[i * 2], pts[i * 2 + 1]); } P.closePath(); }; add(rimO); add(rimI, true);
  g.fillStyle = '#4a5490'; g.fill(P, 'evenodd'); g.clip(P, 'evenodd'); g.globalAlpha = 0.35; g.fillStyle = '#ffd8b0'; g.fillRect(x - 80, y - 36, 80, 14); g.globalAlpha = 1; g.restore();
  stroke(g, [rimO], { w: 1.4, seed: 864 }); stroke(g, [rimI], { w: 1, a: 0.7, double: false, seed: 865 });
  // des touffes de fleurs au pied du bassin
  const R = seeded(911); for (let i = 0; i < 9; i++) { const fx = x - 68 + i * 17 + R() * 9, fy = y + 6 + Math.sin((i / 8) * PI) * 7; stroke(g, `M${N(fx)} ${N(fy + 6)} l${N(R() * 2 - 1)} -7`, { w: 0.8, a: 0.6, double: false, halo: 0, color: '#9fd0a8' }); flower5(g, fx, fy - 2, 1.6 + R() * 0.8, [346, 204, 44, 290, 340][i % 5], 0.85, R() * TAU); }
}
function paintFountainCol(g) {
  const x = FX, y = FY;
  // fût à bagues, vasque en coupe, petit pinacle
  const col = `M${x - 7} ${y - 20} Q${x - 4} ${y - 40} ${x - 4} ${y - 52} L${x + 4} ${y - 52} Q${x + 4} ${y - 40} ${x + 7} ${y - 20} Z`; obj(g, col, { w: 1.3, seed: 863, fill: '#2c3466', wash: 'ciel', wa: 0.25 });
  stroke(g, `M${x - 6} ${y - 30} L${x + 6} ${y - 30} M${x - 4.5} ${y - 46} L${x + 4.5} ${y - 46}`, { w: 0.8, a: 0.5, double: false, halo: 0 });
  const bowl = `M${x - 28} ${y - 62} Q${x - 22} ${y - 50} ${x - 4} ${y - 52} L${x + 4} ${y - 52} Q${x + 22} ${y - 50} ${x + 28} ${y - 62} Z`; obj(g, bowl, { w: 1.3, seed: 866, fill: '#323c72', wash: 'ciel', wa: 0.3 });
  const lip = blob(x, y - 62, 28, 4.6, 5, 0.01, 30); fill(g, [lip], '#5a64a0', 1, 867, 0.3); stroke(g, [lip], { w: 1.2, seed: 867 });
  obj(g, `M${x - 3} ${y - 63} L${x - 2} ${y - 72} Q${x} ${y - 76} ${x + 2} ${y - 72} L${x + 3} ${y - 63} Z`, { w: 1, seed: 868, fill: '#3a4478' });
}
function paintBed(g, x0, x1, y) {
  const bed = `M${N(x0)} ${N(y + 10)} L${N(x0)} ${N(y - 62)} Q${N(x0 + 60)} ${N(y - 92)} ${N(x0 + 130)} ${N(y - 74)} Q${N(x0 + 220)} ${N(y - 100)} ${N(x0 + 300)} ${N(y - 70)} Q${N(x0 + 360)} ${N(y - 86)} ${N(x1)} ${N(y - 66)} L${N(x1)} ${N(y + 10)} Z`;
  fill(g, bed, '#1a2348', 1, 878, 0.5); wash(g, bed, 'sauge', 0.3); stroke(g, bed, { w: 1.4, seed: 878 });
  const R = seeded(979); for (let i = 0; i < 26; i++) { const b = blob(x0 + R() * (x1 - x0), y - 30 - R() * 26, 10 + R() * 8, 7 + R() * 5, 980 + i, 0.15, 16); g.globalAlpha = 0.5; fill(g, [b], '#22305a', 1, 980 + i, 0.4); g.globalAlpha = 1; }
}

function bubblePts(b, t, n) { const out = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; let r = b.R * (1 + b.wob * (0.045 * Math.cos(2 * a + t * 3.1 + b.ph) + 0.03 * Math.cos(3 * a - t * 2.3 + b.ph * 2)));
  if (b.st) { const c = Math.cos(a - b.sa); r *= 1 + b.st * (0.16 * c * c - 0.05); } out.push(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); } return out; }
/** Une bulle de savon : presque rien, une pellicule irisée qui tourne (couleurs d'interférence), le reflet d'une
 *  fenêtre de ciel, celui du lampadaire, le sol sombre en bas. */
function drawBubble(ctx, b, t, inside) {
  const R = b.R; if (R < 1.5) return; const fine = R > 16; const pts = bubblePts(b, t, fine ? 34 : 18); const A = b.a ?? 1;
  const P = new Path2D(); P.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath();
  ctx.save(); ctx.clip(P);
  inside?.();
  const g = ctx.createRadialGradient(b.x - R * 0.2, b.y - R * 0.25, R * 0.1, b.x, b.y, R * 1.02); g.addColorStop(0, `rgba(255,255,255,${inside ? 0.25 : 0.03})`); g.addColorStop(0.68, `rgba(190,210,255,${inside ? 0.3 : 0.06})`); g.addColorStop(1, 'rgba(235,242,255,0.28)');
  ctx.globalAlpha = A; ctx.fillStyle = g; ctx.fillRect(b.x - R * 1.3, b.y - R * 1.3, R * 2.6, R * 2.6);
  ctx.globalAlpha = 0.16 * A; ctx.fillStyle = '#141836'; ctx.beginPath(); ctx.ellipse(b.x, b.y + R * 0.78, R * 0.95, R * 0.42, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 0.12 * A; ctx.fillStyle = '#ffe9d0'; ctx.beginPath(); ctx.ellipse(b.x, b.y - R * 0.6, R * 0.78, R * 0.36, 0, 0, TAU); ctx.fill();
  // des tourbillons de couleur qui glissent dans la pellicule
  if (fine) for (let k = 0; k < 2; k++) { const ph = t * 0.45 + b.ph + k * 2.2; ctx.globalAlpha = 0.15 * A; ctx.strokeStyle = hsl(b.h0 + k * 100 + Math.sin(ph) * 40, 70, 1, 85); ctx.lineWidth = R * 0.2;
    ctx.beginPath(); ctx.moveTo(b.x - R, b.y + Math.sin(ph) * R * 0.4); ctx.bezierCurveTo(b.x - R * 0.3, b.y - R * 0.6 + Math.cos(ph * 1.3) * R * 0.3, b.x + R * 0.3, b.y + R * 0.5 - Math.sin(ph) * R * 0.2, b.x + R, b.y + Math.cos(ph) * R * 0.4); ctx.stroke(); }
  ctx.restore();
  // bord irisé : magenta, or, vert d'eau, bleu… qui tournent lentement autour de la bulle (plus épais en bas, où le savon s'accumule)
  ctx.lineCap = 'butt';
  if (ctx.createConicGradient) {
    const cg = ctx.createConicGradient(t * 0.7 + b.ph, b.x, b.y); const hs = [b.h0, b.h0 + 70, b.h0 + 150, b.h0 + 220, b.h0 + 290, b.h0 + 360];
    hs.forEach((h, i) => cg.addColorStop(i / (hs.length - 1), hsl(h, 74, 0.9, 86)));
    ctx.strokeStyle = cg; ctx.globalAlpha = 0.3 * A; ctx.lineWidth = Math.max(1.2, R * 0.14); ctx.beginPath(); ctx.arc(b.x, b.y, R * 0.92, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 0.18 * A; ctx.lineWidth = Math.max(1, R * 0.2); ctx.beginPath(); ctx.arc(b.x, b.y, R * 0.86, 0.35, PI - 0.35); ctx.stroke();
  } else {
    const S = fine ? 20 : 10; ctx.lineWidth = Math.max(1.1, R * 0.12);
    for (let i = 0; i < S; i++) { const a0 = (i / S) * TAU, a1 = ((i + 1.06) / S) * TAU, am = (a0 + a1) / 2; const h = b.h0 + 130 * Math.sin(am * 2 + t * 0.8 + b.ph) + 50 * Math.sin(am * 3 - t * 0.5);
      ctx.globalAlpha = A * 0.26 * (0.55 + 0.45 * Math.sin(am - 0.8)); ctx.strokeStyle = hsl(h, 72, 1, 82); ctx.beginPath(); ctx.arc(b.x, b.y, R * 0.93, a0, a1); ctx.stroke(); }
  }
  ctx.lineCap = 'round';
  if (fine) stroke(ctx, [pts], { w: 1, a: 0.5 * A, double: false, halo: 0.5, seed: b.seed || 0 }); else { ctx.globalAlpha = 0.5 * A; ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.stroke(P); }
  // reflets : une fenêtre de ciel (en haut à gauche), le lampadaire (petit point chaud à droite)
  ctx.globalAlpha = 0.85 * A; ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = Math.max(1, R * 0.07); ctx.beginPath(); ctx.arc(b.x, b.y, R * 0.72, -2.55, -1.75); ctx.stroke();
  if (fine) { ctx.globalAlpha = 0.5 * A; ctx.lineWidth = Math.max(0.8, R * 0.045); ctx.beginPath(); ctx.arc(b.x, b.y, R * 0.6, -2.45, -2.0); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.9 * A; ctx.beginPath(); ctx.arc(b.x - R * 0.28, b.y - R * 0.52, Math.max(0.8, R * 0.06), 0, TAU); ctx.fill();
  if (fine) { ctx.globalAlpha = 0.55 * A; ctx.fillStyle = '#ffd9a0'; ctx.beginPath(); ctx.ellipse(b.x + R * 0.5, b.y - R * 0.3, R * 0.06, R * 0.1, -0.5, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 0.35 * A; ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = Math.max(0.8, R * 0.04); ctx.beginPath(); ctx.arc(b.x, b.y, R * 0.8, 0.5, 1.0); ctx.stroke(); ctx.globalAlpha = 1;
}
/** Une petite étoile à quatre branches (scintillement). */
function twinkle(ctx, x, y, r, a, rot = 0) { if (a <= 0.01) return; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a; ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0); ctx.quadraticCurveTo(r * 0.12, r * 0.12, 0, r); ctx.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0); ctx.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1; }

export class Bulles {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.ts = 1;
    this.hero = new Hero({ x: 118, y: PG - 52 * HS, s: HS, pose: 'stand' }); this.hero.boots = '#e7bf4c'; this.hero.hunchK = 0.15;
    this.bub = []; this.pops = []; this.popped = 0; this.blown = 0; this.swept = 0; this.film = 0; this.hasBottle = false; this.free = false;
    // la baguette : sa position (anneau), son angle (de la main vers l'anneau) ; wk : levée vers la bouche ; dipK : trempée dans le flacon
    this.wand = { x: 0, y: 0, a: -PI / 2, held: false, tx: 0, ty: 0, vx: 0, vy: 0, acc: 0 }; this.wk = 0; this.dipK = 1; this.dip = null; this.blow = null; this.press = null; this.lastBlow = -9; this.inhale = 0;
    this.kid = { x: 480, y: 0, vy: 0, dir: -1, ph: 0, run: 0, mode: 'off', cd: 2, smile: 0.6, blink: 0, hasB: true, emit: 0, mouth: 0, ha: null, hb: null, look: 0, lookY: 0, tilt: 0, clap: 0, leap: null, talk: 0 }; smoothFacing(this.kid);
    this.petals = new Petals(30, [-140, 120, 540, 780]);
    this.cloudL = [{ x: 40, y: 150, w: 200, h: 20, v: 5, s: 7 }, { x: 460, y: 240, w: 150, h: 14, v: 7, s: 8 }, { x: 760, y: 110, w: 230, h: 18, v: 4, s: 9 }];
    this.flock = null; this.nextFlock = 6;
    this.motes = new Motes([200, 60, 460, 60, 440, 720, 20, 720], 54, { hue: 46, a: 0.9 });
    const R = seeded(808);
    this.tufts = Array.from({ length: 30 }, () => ({ x: -140 + R() * 680, y: 586 + R() * 8, s: 0.6 + R() * 0.6 }));
    this.tul = [[250, 0.7], [262, 0.85], [356, 0.75], [370, 0.6], [381, 0.8]].map(([x, s], i) => ({ x: x + R() * 4, y: FY + 10 + Math.sin(((x - 240) / 150) * PI) * 8, s, h: [346, 12, 290, 44, 340][i % 5] }));
    this.drops = []; this.ripples = []; this.spray = []; this.pigeons = [{ x: 262, y: 0, ph: rand(TAU), fly: 0, vx: 0, vy: 0, dir: 1 }, { x: 352, y: 0, ph: rand(TAU), fly: 0, vx: 0, vy: 0, dir: -1 }];
    this.moths = [0, 1].map((i) => ({ ph: rand(TAU), r: 10 + i * 6, sp: 2.2 + i * 0.8 }));
    this.hero.update(0); this.place();
  }
  /** Du flacon reçu à la grande bulle : un doigt posé souffle, un toucher éclate, même entre deux aides (pas d'avance rapide). */
  get noFF() { return this.hasBottle && !this.finalB; }
  get B() { const h = this.hero; return { x: h.x + 22 * HS, y: h.y - 20 * HS }; }
  /** L'anneau au repos (main à hauteur de poitrine) et devant la bouche (prêt à souffler). */
  get R0() { const hd = this.hero.head(); return { x: hd.x + 40, y: hd.y + 44 }; }
  get M0() { const hd = this.hero.head(); return { x: hd.x + 36, y: hd.y + 16 }; }
  mouth() { const hd = this.hero.head(); return { x: hd.x + 8, y: hd.y + 13 }; }
  place() { const B = this.B; Object.assign(this.wand, { x: B.x, y: B.y + 6, tx: B.x, ty: B.y + 6, a: -PI / 2 }); }
  /** Le flacon : bouchon dévissé, la baguette plonge, tourne un peu dans le savon, ressort couverte d'une pellicule. */
  startDip(up = false) { if (this.dip) return; this.dip = { t0: G.t - (up ? 0.62 : 0), up, plop: up, glint: false }; }
  get gripP() { const W = this.wand; return { x: W.x - Math.cos(W.a) * WL, y: W.y - Math.sin(W.a) * WL }; }
  async enter() {
    camSet(196, 486, 1.1); audio.loop('wind', true, 0.35); audio.loop('room', false); audio.open(1); if (!audio.musicOn) audio.startMusic(); audio.setWarm(Math.max(0.85, G.warm));
    audio.loop('pour', true, 0.32); audio.tune('pour', { f: 2100 });
    if (!this.opts.replay) await card('Chapitre neuf', 'Un souffle', 2.2);
    stamp('samedi, au parc'); await sleep(0.6);
    // une petite fille arrive en courant, une traînée de bulles derrière elle
    const k = this.kid; k.mode = 'arrive'; await until(() => k.mode === 'stop'); this.hero.lookX = 0.5;
    // une bulle vient éclater sur son nez
    await sleep(0.2); const nb = this.spawn(k.wx ?? k.x - 20, k.wy ?? PG - 70, 9, -70, -26); nb.nose = true; nb.life = 99;
    await until(() => !this.bub.includes(nb)); const h = this.hero; h.closeT = 1; h.worryX = 0.3; audio.hiss({ f: 5000, q: 2, a: 0.05, dec: 0.02 }); await sleep(0.35); h.closeT = 0; h.blink = 1; h.worryX = 0;
    await sleep(0.2); h.smileX = 0.4; h.blushX = 0.3; this.giggle(); k.smile = 1; await sleep(0.5);
    // elle lui tend un flacon
    k.mode = 'give'; await until(() => k.mode === 'offer'); await say('« Tiens ! J’en ai deux. »', { kind: 'quiet', pos: 'high', hold: 1.8 });
    this.take = 0; const t0 = G.t; await until(() => { this.take = clamp((G.t - t0) / 0.9, 0, 1); return this.take >= 1; }); this.hasBottle = true; k.hasB = false; audio.thock(300, 0.08); haptic('tick');
    k.mode = 'play'; await sleep(0.3);
    // il sort la baguette lui-même : la pellicule irisée accroche la lumière (c'est elle qui invite à souffler)
    this.startDip(true); await until(() => !this.dip); h.lookX = 0.25; say('Ça fait combien de temps que je n’ai pas fait ça ?', { hold: 2.4 }); /* la pensée passe pendant qu'on peut déjà souffler */
    // 1. souffler : garder le doigt posé, relâcher pour libérer la bulle (un petit coup ne fait que trois bulles : l'aide insiste alors sur « garder »)
    const W = this.wand; this.puffs = 0; this.hint = { kind: 'hold', x: W.x + 4, y: W.y - 6, label: 'Garde le doigt posé pour souffler', ly: 800, pace: 1, any: true, key: 'blow1' };
    await until(() => this.blown >= 1); this.hint = null; await sleep(1);
    // 2. jouer : on souffle, on agite la baguette, on fait éclater (une fois qu'il sait souffler, l'aide montre une bulle à éclater)
    this.free = true; const tp = G.t; const hB = { kind: 'hold', x: W.x + 4, y: W.y - 6, label: 'Souffle encore', any: true, pace: 1, key: 'free' }; const hP = { kind: 'tap', x: W.x, y: W.y, label: 'Fais éclater les bulles', r: 60, explore: true, key: 'pop' }; /* explore : souffler ailleurs n'est pas une erreur */ this.hint = hB;
    await until(() => {
      const v = view(); const ok = (b) => b && this.bub.includes(b) && !b.final && !b.nose && b.R >= 4 && b.x > v.x0 + 20 && b.x < v.x1 - 20 && b.y > v.y0 + 60 && b.y < v.ys - 40;
      if (!ok(this.popT)) { this.popT = null; let bd = 1e9; for (const b of this.bub) if (ok(b)) { const d = dist(b.x, b.y, W.x, W.y - 60); if (d < bd) { bd = d; this.popT = b; } } } /* la cible reste la même tant qu'elle vit : l'aide ne saute pas d'une bulle à l'autre */
      if (this.popped < 6 && (this.blown >= 2 || this.swept >= 6) && this.popT) { hP.x = this.popT.x; hP.y = this.popT.y; this.hint = hP; } else this.hint = hB;
      return (this.popped >= 6 && (this.blown >= 3 || this.swept >= 10)) || G.t - tp > 40 || (G.t - tp > 25 && this.popped >= 3); });
    this.free = false; this.hint = null; await until(() => !this.blow && !this.press); await sleep(0.8);
    // 3. la dernière, la plus grande
    k.mode = 'watch'; h.lookX = 0.4; if (this.film < 0.9) this.startDip(); await say('Une dernière. La plus grande.', { hold: 2 }); this.finale = true;
    await until(() => { if (this.finalB) return true; if (!this.blow && !this.dip && this.film < 0.4) this.startDip(); this.hint = { kind: 'hold', x: this.wand.x + 4, y: this.wand.y - 6, label: 'Garde le doigt posé, longtemps', ly: 800, pace: 0.8, any: true, key: 'final' }; return false; }); /* l'aide reste (elle s'efface d'elle-même sous le doigt) */
    this.hint = null; const fb = this.finalB; camTo(196, 452, 1.08, 0.7); audio.swell(1, 5);
    const tS = G.t; await until(() => fb.settled || G.t - tS > 2.5); k.mouth = 0.6; await sleep(0.6); k.mouth = 0;
    h.closeT = 0.4; await sleep(0.6);
    const first = await gather(this, 'bulles', { x: fb.x, y: fb.y + fb.R * 0.3 }, { to: { x: fb.x, y: fb.y - fb.R - 40 } });
    if (!first) return;
    warmTo(0.96); fb.life = 0; await sleep(0.4); this.popB(fb, 'end'); await sleep(1.2);
    k.mode = 'play'; await say('« Encore ! »', { kind: 'quiet', pos: 'high', hold: 1.4 }); h.smileX = 0.7; this.giggle(); await sleep(0.6);
    await say('Des bulles. Juste pour les regarder.', { hold: 2.6 }); await sleep(0.8); this.dir.next();
  }
  leave() { audio.loop('pour', false); }
  giggle() { audio.arp([16, 18, 21].map((d) => audio.snap(d)), { kind: 'keys', vel: 0.1, gap: 0.07 }); audio.hiss({ f: 2400, q: 3, a: 0.02, dec: 0.08 }); }
  spawn(x, y, R, vx, vy, o = {}) { const b = { x, y, R, vx, vy, age: 0, life: rand(9, 15), ph: rand(TAU), wob: 1, h0: rand(160, 320), seed: (Math.random() * 99) | 0, ...o }; this.bub.push(b); return b; }
  popB(b, by) {
    const i = this.bub.indexOf(b); if (i >= 0) this.bub.splice(i, 1); const big = b.R > 40;
    const deg = Math.round(lerp(3, 17, clamp(1 - (b.y - 120) / 600, 0, 1)));
    if (by !== 'quiet') { audio.note(audio.snap(deg), { kind: big ? 'bell' : 'kalimba', vel: big ? 0.3 : 0.18, pan: clamp((b.x - 200) / 200, -0.8, 0.8) }); audio.note(audio.snap(deg + 7), { kind: 'glass', vel: big ? 0.12 : 0.06, delay: 0.03 }); audio.hiss({ f: 5200, q: 2, a: big ? 0.08 : 0.035, dec: 0.02 }); if (big) audio.arp([deg + 2, deg + 4, deg + 7].map((d) => audio.snap(d)), { kind: 'glass', vel: 0.2, gap: 0.08 }); }
    burst(G.P, b.x, b.y, { n: Math.min(60, 8 + b.R * 0.8), speed: 30 + b.R * 2.2, hues: [190, 300, 48, 160], life: big ? 1.4 : 0.7, k: 1, s: big ? 2.4 : 1.6, drag: 3, grav: 60, tur: 6, ring: true });
    if (b.R > 10 && by !== 'quiet') burst(G.P, b.x, b.y, { n: 5, speed: 18, hues: [b.h0, b.h0 + 120], life: 0.9, k: 4, s: 2, drag: 2, grav: -8 });
    if (big) burst(G.P, b.x, b.y, { n: 40, speed: 60, hues: GOM.bulles?.hues || [170], life: 2.4, k: 4, s: 3, drag: 1.2, grav: -6 });
    this.pops.push({ x: b.x, y: b.y, R: b.R, t: G.t, h0: b.h0 }); if (by === 'player') { this.popped++; haptic('tick'); } if (by === 'kid') { this.giggle(); this.kid.smile = 1; if (G.t - (this.lastKidTick || 0) > 0.3) { this.lastKidTick = G.t; haptic('tick'); } }
  }
  startBlow() { if (this.dip || this.dipK > 0.1) return; this.blow = { R: RR * 0.85, steady: 0.4, t: G.t, last: 0 }; audio.note(audio.snap(16), { kind: 'glass', vel: 0.06 }); }
  releaseBlow() {
    const b = this.blow; this.blow = null; if (!b) return; const h = this.hero; h.mouth = 0; this.lastBlow = G.t;
    if (this.finale && b.R < 66) { this.limp = b; return; } // trop petite : elle reste accrochée, on peut continuer
    if (b.R < 5 || this.film <= 0.01) { audio.hiss({ f: 3000, q: 3, a: 0.02, dec: 0.03 }); return; }
    const m = this.mouth(); const W = this.wand; const dx = W.x - m.x, dy = W.y - m.y; const l = Math.hypot(dx, dy) || 1;
    const nb = this.spawn(W.x + (dx / l) * b.R * 0.85, W.y + (dy / l) * b.R * 0.85, b.R, (dx / l) * 34 + 10, (dy / l) * 34 - 6, { wob: 1.4 });
    audio.note(audio.snap(12 + Math.round(b.R / 8)), { kind: 'glass', vel: 0.12 }); audio.hiss({ f: 3000, q: 4, a: 0.025, dec: 0.03 }); haptic('soft');
    this.film = Math.max(0, this.film - (this.finale ? 1 : 0.25 + b.R / 90)); if (b.R > 14) this.blown++;
    if (this.finale) { this.finalB = nb; nb.final = true; nb.life = 999; this.finale = false; this.film = 0; }
  }
  update(dt0) {
    const dt = dt0 * this.ts; const h = this.hero; const k = this.kid; const W = this.wand; const B = this.B;
    this.petals.update(dt0); this.drops = this.drops.filter((d) => G.t - d.t < 0.9); this.ripples = this.ripples.filter((r) => G.t - r.t < 1.6);
    // la fontaine : gouttes qui retombent dans le bassin et y laissent des ronds
    if (Math.random() < dt0 * 3) this.ripples.push({ x: FX + rand(-52, 52), y: FY - 21 + rand(-3, 3), t: G.t, s: rand(0.5, 1) });
    for (const sd of [-1, 1]) if (Math.random() < dt0 * 8) this.spray.push({ x: FX + sd * rand(40, 48), y: FY - 22, vx: sd * rand(-10, 18), vy: -rand(20, 46), t: G.t });
    for (const s of this.spray) { s.vy += 160 * dt0; s.x += s.vx * dt0; s.y += s.vy * dt0; } this.spray = this.spray.filter((s) => s.y < FY - 18 && G.t - s.t < 1);
    // ---- le flacon et la baguette ----
    const P = this.press;
    if (P && P.mode === 'pending' && G.t - P.t > 0.18) P.mode = 'blow';
    const blowing = P && P.mode === 'blow';
    if (this.dip) { const u = (G.t - this.dip.t0) / 1.05; const D = this.dip;
      this.dipK = u < 0.33 ? easeInOut(u / 0.33) : u < 0.62 ? 1 : easeInOut(Math.max(0, (1 - u) / 0.38));
      if (!D.plop && u > 0.3) { D.plop = true; audio.hiss({ f: 380, f2: 900, q: 2, a: 0.07, atk: 0.02, dec: 0.25 }); audio.thock(110, 0.06); audio.note(audio.snap(5), { kind: 'drop', vel: 0.12 }); }
      if (!D.glint && u > 0.66) { D.glint = true; this.film = 1; audio.hiss({ f: 900, f2: 2400, q: 2, a: 0.04, atk: 0.02, dec: 0.18 }); audio.note(audio.snap(14), { kind: 'glass', vel: 0.1 }); haptic('tick'); this.glint = 1; }
      if (u >= 1) { this.dip = null; this.dipK = 0; } }
    else if (!this.blow && !this.limp && this.film <= 0.04 && this.hasBottle && !W.held && G.t - this.lastBlow > 0.35) this.startDip(); // plus de savon : il retrempe la baguette tout seul
    this.glint = Math.max(0, (this.glint || 0) - dt0 * 1.2);
    const want = W.held ? 0.7 : blowing || this.blow || this.limp ? 1 : G.t - this.lastBlow < 1.6 ? 0.6 : 0.15;
    this.wk = lerp(this.wk, want, 1 - Math.exp(-dt0 * (want > this.wk ? 7 : 2.6)));
    // il inspire avant de souffler : la baguette arrive devant la bouche, puis le souffle commence
    if (blowing && !this.blow && !this.dip && this.film > 0.04 && this.wk > 0.82) { this.inhale += dt0; if (this.inhale > 0.12) this.startBlow(); } else if (!blowing) this.inhale = 0;
    { const hd = h.head(); const e = easeInOut(clamp(this.wk, 0, 1)); const R0 = { x: hd.x + 40, y: hd.y + 44 }, M0 = { x: hd.x + 23, y: hd.y + 14 };
      let tx = lerp(R0.x, M0.x, e), ty = lerp(R0.y, M0.y, e), a = lerp(-PI / 2 + 0.06, -PI / 2 - 0.3, e);
      if (W.held) { const sh = h.toWorld(h.J.shB); let fx = W.tx, fy = W.ty; const dx = fx - sh.x, dy = fy - sh.y, l = Math.hypot(dx, dy); const lim = 96; if (l > lim) { fx = sh.x + (dx / l) * lim; fy = sh.y + (dy / l) * lim; } tx = fx; ty = fy; a = -PI / 2 + 0.3 + clamp(W.vx / 2000, -0.3, 0.3); }
      if (this.dipK > 0) { const sw = this.dipK > 0.98 ? G.t * 9 : 0; const bx = B.x + Math.sin(sw) * 2, by = B.y + 6 + Math.cos(sw) * 1.5; const u = this.dipK; tx = lerp(tx, bx, u); ty = lerp(ty, by, u) - Math.sin(u * PI) * 10; a = lerp(a, -PI / 2, u); }
      const px = W.x, py = W.y; const kk = 1 - Math.exp(-dt0 * (W.held ? 22 : 16)); W.x = lerp(W.x, tx, kk); W.y = lerp(W.y, ty, kk); W.a = lerp(W.a, a, kk); W.vx = (W.x - px) / Math.max(dt0, 1e-3); W.vy = (W.y - py) / Math.max(dt0, 1e-3); }
    if (W.held) {
      // agiter la baguette : une traînée de petites bulles ; la ramener au flacon : il la retrempe
      const sp = Math.hypot(W.vx, W.vy); if (this.film > 0.03 && sp > 200 && !this.blow) { W.acc += sp * dt0; while (W.acc > 15) { W.acc -= 15; const r = clamp(4 + sp / 95, 4, 12); this.spawn(W.x + rand(-4, 4), W.y + rand(-4, 4), r, W.vx * 0.16 + rand(-10, 10), W.vy * 0.16 + rand(-12, 4)); this.film -= 0.035; this.swept++; if (Math.random() < 0.4) audio.note(audio.snap(rand(12, 19) | 0), { kind: 'glass', vel: 0.05 }); } }
      if (dist(W.x, W.y, B.x, B.y - 14) < 16 && this.film < 0.9) { W.held = false; this.press = null; this.startDip(); }
    }
    // souffler : la pellicule se tend, la bulle grandit
    const bl = this.blow || this.limp;
    if (this.blow) { const b = this.blow; const Rmax = this.finale ? 92 : 26 + 22 * b.steady; const rate = this.finale ? 16 : 30; b.R = Math.min(Rmax, b.R + dt0 * rate * Math.max(0.15, 1 - (b.R / Rmax) ** 2)); b.steady = Math.min(1, b.steady + dt0 * 0.5);
      this.film = Math.max(0, this.film - dt0 * (this.finale ? 0 : 0.06)); if (G.t - b.last > 0.13) { b.last = G.t; audio.hiss({ f: 700, q: 0.7, a: 0.02, atk: 0.04, dec: 0.14, type: 'lowpass' }); }
      if (!this.finale && b.R >= Rmax * 0.985) { this.releaseBlow(); if (this.film > 0.15 && this.press) this.startBlow(); } }
    else if (this.limp) { this.limp.R = Math.max(RR, this.limp.R - dt0 * 4); }
    if (bl) { const m = this.mouth(); const dx = W.x - m.x, dy = W.y - m.y, l = Math.hypot(dx, dy) || 1; bl.x = W.x + (dx / l) * bl.R * 0.8; bl.y = W.y + (dy / l) * bl.R * 0.8; bl.sa = Math.atan2(dy, dx); bl.st = 0.5; bl.wob = 0.6; bl.ph = bl.ph ?? 0; bl.h0 = bl.h0 ?? 220; bl.vx = 0; }
    // les bulles libres : le vent, une lente dérive, parfois deux qui se rejoignent
    const v = view();
    for (const b of [...this.bub]) {
      b.age += dt;
      if (b.final) { b.vx += (200 - b.x) * dt * 0.25 - b.vx * dt * 0.9; b.vy += (412 - b.y) * dt * 0.25 - b.vy * dt * 0.9; b.x += b.vx * dt; b.y += b.vy * dt; b.wob = Math.max(0.25, b.wob - dt * 0.4); if (Math.hypot(b.vx, b.vy) < 10 && Math.abs(b.y - 412) < 22) b.settled = true; continue; }
      if (b.nose) { const hd = h.head(); const tx = hd.x + 14, ty = hd.y + 6; b.vx += (tx - b.x) * dt * 1.2; b.vy += (ty - b.y) * dt * 1.2; b.vx *= Math.exp(-dt * 0.8); b.vy *= Math.exp(-dt * 0.8); }
      else { const n = noise2(b.x * 0.004 + G.t * 0.1, b.y * 0.004); const wx = 16 + n * 26, wy = -6 + Math.sin(G.t * 0.5 + b.ph) * 7 + (b.R > 30 ? -5 : b.R < 15 ? 11 : 3); /* les petites redescendent doucement : à portée de ses mains */ b.vx += (wx - b.vx) * dt * 0.7; b.vy += (wy - b.vy) * dt * 0.7; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.wob = Math.max(0.18, b.wob - dt * 0.6);
      if (b.nose) { const hd = h.head(); if (dist(b.x, b.y, hd.x + 14, hd.y + 6) < 16) { this.popB(b, 'nose'); continue; } }
      if (b.age > b.life || b.y < v.y0 - 60 || b.x > v.x1 + 80 || b.y + b.R > PG + 50) this.popB(b, b.age > b.life ? 'self' : 'quiet');
    }
    for (let i = 0; i < this.bub.length; i++) for (let j = i + 1; j < this.bub.length; j++) { const a = this.bub[i], c = this.bub[j]; if (a.final || c.final || a.nose || c.nose) continue; if (dist(a.x, a.y, c.x, c.y) < (a.R + c.R) * 0.62) { const R = Math.sqrt(a.R * a.R + c.R * c.R); const w = a.R > c.R ? a : c; w.R = R; w.wob = 1.4; this.bub.splice(this.bub.indexOf(w === a ? c : a), 1); audio.note(audio.snap(10), { kind: 'drop', vel: 0.06 }); break; } }
    this.pops = this.pops.filter((p) => G.t - p.t < 0.45);
    this.updKid(dt);
    // pigeons : ils picorent, s'envolent quand la petite arrive en courant
    for (const p of this.pigeons) { p.ph += dt * 3; if (!p.fly && Math.abs(k.x - p.x) < 40 && k.run > 0.4) { p.fly = 1; p.vx = p.dir * rand(60, 90); p.vy = -rand(80, 120); audio.hiss({ f: 1500, q: 0.6, a: 0.05, dec: 0.25 }); }
      if (p.fly) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 10 * dt; p.fly += dt; if (p.fly > 7) { p.fly = 0; p.x = rand(240, 380); p.y = 0; } } }
    // une volée d'oiseaux de temps en temps
    this.nextFlock -= dt; if (this.nextFlock < 0 && !this.flock) { this.flock = Array.from({ length: 6 }, (_, i) => ({ x: v.x0 - 30 - i * 24, y: 160 + (i % 2) * 14 + i * 6, ph: rand(TAU) })); this.nextFlock = rand(12, 20); }
    if (this.flock) { for (const f of this.flock) { f.x += 46 * dt; f.ph += dt * 9; } if (this.flock.every((f) => f.x > v.x1 + 30)) this.flock = null; }
    for (const m of this.moths) m.ph += dt * m.sp;
    // ---- lui : une main tient le flacon, l'autre la baguette (le poing fermé autour du manche, jamais tordu) ----
    if (this.hasBottle) { h.grab('a', B.x - 3, B.y + 4, 1); h.setHand('a', 'grip'); }
    else if (this.take > 0) { const kb = k.hbW || { x: B.x, y: B.y }; h.grab('a', lerp(kb.x, B.x, easeInOut(this.take)) - 3, lerp(kb.y, B.y, easeInOut(this.take)) + 4, Math.min(1, this.take * 3)); h.setHand('a', 'grip'); }
    if (this.hasBottle) { const g = this.gripP; const aim = W.a + PI / 2; const hs = 11.5 * HS; h.grab('b', g.x - Math.cos(aim) * hs * 0.42, g.y - Math.sin(aim) * hs * 0.42, 1); h.setHand('b', 'grip'); h.handAim = { b: aim }; }
    else { h.grab('b', null); h.setHand('b', 'relax'); h.handAim = null; }
    h.blend('stand', 'blowB', this.hasBottle ? 1 : 0.3);
    if (this.blow) { h.mouth = 0.2 + 0.03 * Math.sin(G.t * 20); h.closeT = 0.35; h.blushX = Math.max(h.blushX || 0, 0.35); }
    else if (this.inhale > 0) { h.mouth = 0; h.closeT = 0.1; }
    else if (this.hasBottle) { h.closeT = 0; if (h.mouth > 0.12 && h.mouth < 0.3) h.mouth = 0; }
    let look = null; if (this.blow || this.limp || this.wk > 0.7) look = W; else if (this.dip) look = B; else { let best = null, by = 1e9; for (const b of this.bub) { const d = Math.abs(b.y - 360); if (b.R > 8 && d < by) { by = d; best = b; } } look = this.finalB || best || (this.hasBottle ? W : null); }
    if (look) { const hd = h.head(); h.lookX = lerp(h.lookX, clamp((look.x - hd.x) / 80, -0.6, 1), 1 - Math.exp(-dt * 3)); }
    h.update(dt);
  }
  /** La petite fille : elle suit les bulles des yeux, sautille, tend les bras, saute pour les attraper (et rit quand elle en éclate une). */
  updKid(dt) {
    const k = this.kid; const W = this.wand;
    k.blink = Math.max(0, k.blink - dt * 7); if (Math.random() < dt * 0.3) k.blink = 1; k.smile = lerp(k.smile, 0.55, 1 - Math.exp(-dt * 0.6)); k.cd -= dt; k.clap = Math.max(0, k.clap - dt); k.miss = Math.max(0, (k.miss || 0) - dt);
    const runTo = (tx, sp = 140) => { const d = tx - k.x; const s = clamp(d * 3, -sp, sp); k.x += s * dt; k.run = lerp(k.run, clamp(Math.abs(s) / 100, 0, 1), 1 - Math.exp(-dt * 8)); if (Math.abs(s) > 10) k.dir = Math.sign(s); k.ph += dt * 12 * k.run; return Math.abs(d) < 4; };
    let gaze = null; k.arms = null;
    if (k.mode === 'arrive') { k.emit -= dt; if (k.emit <= 0 && k.wx) { k.emit = 0.11; this.spawn(k.wx + rand(-3, 3), k.wy + rand(-3, 3), rand(4, 10), rand(20, 50), rand(-30, -6)); } if (runTo(296, 120)) { k.mode = 'stop'; k.dir = -1; } }
    else if (k.mode === 'give') { if (runTo(178, 90)) { k.mode = 'offer'; k.dir = -1; } gaze = this.hero.head(); }
    else if (k.mode === 'play') {
      let tgt = null, bd = 1e9; for (const b of this.bub) { if (b.final || b.nose || b.R < 5 || b.x < 160 || b.x > 372 || b.y < PG - 320) continue; const d = Math.abs(b.x - k.x) + Math.max(0, PG - 160 - b.y) * 0.5; if (d < bd) { bd = d; tgt = b; } }
      if (k.clap > 0) { runTo(k.x, 1); k.arms = 'clap'; }
      else if (tgt && k.cd <= 0) { const lead = clamp(tgt.vx * 0.4, -30, 30); const tx = clamp(tgt.x + lead, 172, 352); /* elle reste dans le cadre */ runTo(tx, 150); gaze = tgt;
        const need = PG - 64 - tgt.y; // hauteur à gagner pour que ses mains (bras levés) touchent la bulle
        if (k.y === 0 && k.vy === 0 && Math.abs(tx - k.x) < 24) {
          if (need < 54) { k.vy = Math.sqrt(2 * 900 * clamp(need + 4, 14, 54)); k.leap = tgt; k.apex = false; audio.hiss({ f: 900, q: 1, a: 0.02, dec: 0.05 }); }
          else if (G.t > (k.hopT || 0)) { k.vy = 165; k.hopT = G.t + rand(0.45, 0.7); } } // trop haute : elle sautille sur place, les bras tendus
        k.arms = 'reach'; }
      else { runTo(k.home ?? 300, 70); if (Math.random() < dt * 0.1) k.home = rand(250, 340); gaze = this.blow || this.limp || (this.wk > 0.6 ? W : null) || tgt;
        // il souffle : elle attend, les mains serrées, et trépigne un peu
        if (this.blow && k.y === 0 && k.vy === 0 && G.t > (k.hopT || 0)) { k.vy = 110; k.hopT = G.t + rand(0.5, 0.9); } k.arms = this.blow ? 'clasp' : null; }
      // au sommet du saut : attrapée ? (ses deux mains se referment sur la bulle)
      if (k.leap && k.y > 0 && k.vy <= 0 && !k.apex) { k.apex = true; const b = k.leap; const hx = k.haW && k.hbW ? (k.haW.x + k.hbW.x) / 2 : k.x, hy = k.haW && k.hbW ? (k.haW.y + k.hbW.y) / 2 : PG - 70;
        if (this.bub.includes(b) && dist(b.x, b.y, hx, hy) < b.R + 24 && Math.random() < 0.75) { this.popB(b, 'kid'); k.clap = 0.9; k.cd = rand(2.2, 3.6); }
        else { if (this.bub.includes(b)) { b.vy -= 40; b.vx += rand(-16, 16); b.wob = 1.2; } k.miss = 0.8; k.cd = rand(0.5, 1.1); } }
      if (k.y === 0 && k.vy === 0) k.leap = null;
    } else if (k.mode === 'watch') { runTo(300, 60); k.dir = -1; gaze = this.finalB || this.blow || this.limp || W; k.arms = 'clasp'; }
    else { k.run = lerp(k.run, 0, 1 - Math.exp(-dt * 8)); if (k.mode === 'stop' || k.mode === 'offer') gaze = this.hero.head(); }
    if (k.y > 0 || k.vy > 0) { k.y += k.vy * dt; k.vy -= 900 * dt; if (k.y <= 0) { k.y = 0; k.vy = 0; audio.thock(130, 0.04); } }
    // le regard : la tête suit la bulle, se lève, s'incline
    const hx0 = k.x, hy0 = PG - k.y - 58; const gx = gaze ? gaze.x : hx0 + k.dir * 60, gy = gaze ? gaze.y : hy0;
    if (gaze && k.run < 0.3 && k.y === 0 && (gx - k.x) * k.dir < -24) k.dir = -k.dir; // elle se retourne pour la suivre
    const lx = clamp(((gx - hx0) * k.dir) / 50, -1, 1), ly = clamp((gy - hy0) / 70, -1, 1);
    k.look = lerp(k.look, lx, 1 - Math.exp(-dt * 6)); k.lookY = lerp(k.lookY, ly, 1 - Math.exp(-dt * 6));
    // elle parle : la bouche bouge, la tête hoche
    const talk = G.talk?.who === 'other' && k.mode !== 'off'; k.talk = lerp(k.talk, talk ? 1 : 0, 1 - Math.exp(-dt * 10));
    k.tilt = lerp(k.tilt, k.lookY * 0.16 + (k.miss > 0 ? -0.1 : 0), 1 - Math.exp(-dt * 5)) + k.talk * Math.sin(G.t * 7) * 0.04;
  }
  down(p) {
    // éclater une bulle
    /* la dernière : près de la baguette (ou sur la bulle accrochée), le doigt souffle toujours, il n'éclate pas les petites qui passent */
    const keep = this.finale && (dist(p.x, p.y, this.wand.x, this.wand.y) < 60 || (this.limp && dist(p.x, p.y, this.limp.x, this.limp.y) < this.limp.R + 12));
    let hit = null, hd = 1e9; if (!keep) for (const b of this.bub) { if (b.final && !this.free) continue; if (b.nose) continue; const d = dist(p.x, p.y, b.x, b.y); if (d < Math.max(26, b.R + 14) && d - b.R < hd) { hd = d - b.R; hit = b; } }
    if (hit) { this.popB(hit, 'player'); this.press = { mode: 'popped' }; return; }
    if (!this.hasBottle) return; const W = this.wand;
    if (this.dip) { audio.hiss({ f: 1800, q: 2, a: 0.025, dec: 0.06 }); haptic('tick'); } /* il retrempe la baguette : un petit pétillement, le geste est entendu (et le souffle partira dès qu'elle ressort) */
    // sur la baguette : on peut l'agiter (ou la ramener au flacon) ; ailleurs : on souffle
    if (!this.dip && !this.blow && !this.limp && (dist(p.x, p.y, W.x, W.y) < 30 || dist(p.x, p.y, this.gripP.x, this.gripP.y) < 22)) { this.press = { mode: 'pending', x0: p.x, y0: p.y, t: G.t, ox: W.x - p.x, oy: W.y - p.y }; return; }
    if (this.limp) { this.blow = this.limp; this.limp = null; this.press = { mode: 'blow' }; return; }
    this.press = { mode: 'blow' };
  }
  move(p) {
    const P = this.press; if (!P) return; const W = this.wand;
    if (P.mode === 'pending' && dist(p.x, p.y, P.x0, P.y0) > 7) { P.mode = 'drag'; W.held = true; }
    if (P.mode === 'drag') { G.idle = 0; W.tx = p.x + P.ox * 0.6; W.ty = p.y + P.oy * 0.6; }
    if (P.mode === 'blow' && this.blow) { if (P.mx != null) { const d = Math.hypot(p.x - P.mx, p.y - P.my); this.blow.steady = Math.max(0, this.blow.steady - d * 0.01); } P.mx = p.x; P.my = p.y; }
  }
  up() {
    const P = this.press; this.press = null; const W = this.wand; if (!P) return;
    if (this.blow) this.releaseBlow();
    else if (P.mode === 'blow' || P.mode === 'pending') { this.hero.mouth = 0; if (this.film > 0.04 && !this.dip) { for (let i = 0; i < 3; i++) this.spawn(W.x + rand(4, 14), W.y + rand(-8, 8), rand(4, 8), rand(20, 50), rand(-20, 10)); this.film -= 0.1; this.swept += 3; audio.hiss({ f: 700, q: 0.7, a: 0.03, dec: 0.15, type: 'lowpass' }); this.lastBlow = G.t;
        /* un petit coup (même sur la baguette) : trois bulles tout de suite ; s'il ne fait que tapoter, l'aide montre aussitôt qu'il faut garder le doigt posé, et quatre petits coups valent une bulle */
        this.puffs = (this.puffs || 0) + 1; if (this.hint?.kind === 'hold' && this.puffs % 2 === 0 && G.HS) { G.HS.fumble++; G.HS.fumbleAt = G.t; } if (this.puffs % 4 === 0) this.blown++; } }
    W.held = false;
  }
  drawBottle(ctx, front) {
    const B = this.B; const x = B.x, y = B.y; const d = `M${N(x - 7)} ${N(y - 12)} L${N(x - 7)} ${N(y - 16)} L${N(x + 7)} ${N(y - 16)} L${N(x + 7)} ${N(y - 12)} Q${N(x + 10)} ${N(y - 9)} ${N(x + 10)} ${N(y - 4)} L${N(x + 10)} ${N(y + 12)} Q${N(x + 10)} ${N(y + 15)} ${N(x + 7)} ${N(y + 15)} L${N(x - 7)} ${N(y + 15)} Q${N(x - 10)} ${N(y + 15)} ${N(x - 10)} ${N(y + 12)} L${N(x - 10)} ${N(y - 4)} Q${N(x - 10)} ${N(y - 9)} ${N(x - 7)} ${N(y - 12)} Z`;
    if (front) { fill(ctx, d, '#9fd0f0', 0.28, 830, 0); stroke(ctx, d, { w: 1.2, a: 0.75, double: false, seed: 830 }); return; }
    fill(ctx, d, '#2a4a7a', 1, 830, 0.3); const lv = y - 2 + (this.dipK > 0.9 ? Math.sin(G.t * 9) * 0.8 : 0); ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#8fd0ee'; ctx.fillRect(x - 9, lv, 18, y + 14 - lv); ctx.restore(); wash(ctx, d, 'ciel', 0.4);
    stroke(ctx, d, { w: 1.4, seed: 830 }); stroke(ctx, `M${x - 6} ${N(lv + 1)} Q${x} ${N(lv + 3)} ${x + 6} ${N(lv + 1)}`, { w: 0.8, a: 0.5, double: false, halo: 0 });
    ctx.globalAlpha = 0.7; ctx.fillStyle = '#fff'; ctx.fillRect(x - 7, y - 6, 1.6, 14); ctx.globalAlpha = 1; { ctx.save(); ctx.globalAlpha = 0.8; ctx.fillStyle = '#ffe1ec'; for (let k = 0; k < 5; k++) { const an = (k / 5) * 6.2832 + 0.4; ctx.beginPath(); ctx.arc(x + Math.cos(an) * 1.9, y + 6 + Math.sin(an) * 1.9, 1.35, 0, 6.2832); ctx.fill(); } ctx.fillStyle = '#f3c26a'; ctx.beginPath(); ctx.arc(x, y + 6, 0.9, 0, 6.2832); ctx.fill(); ctx.restore(); } // une petite fleur dessinée (pas un glyphe du système)
  }
  /** La baguette : le manche (sous le poing), puis l'anneau et sa pellicule de savon, par-dessus le visage. */
  drawStick(ctx) {
    const W = this.wand; const ca = Math.cos(W.a), sa = Math.sin(W.a); const g = this.gripP;
    stroke(ctx, `M${N(g.x - ca * 8)} ${N(g.y - sa * 8)} L${N(W.x - ca * RR)} ${N(W.y - sa * RR)}`, { w: 2.4, color: '#f2a6c0', double: false, halo: 0.6 });
    stroke(ctx, `M${N(g.x - ca * 9)} ${N(g.y - sa * 9)} L${N(g.x - ca * 3)} ${N(g.y - sa * 3)}`, { w: 3.6, color: '#e0607e', double: false, halo: 0.5 });
  }
  drawRing(ctx) {
    const W = this.wand; const ca = Math.cos(W.a), sa = Math.sin(W.a); const g = this.gripP; const t = G.t;
    stroke(ctx, `M${N(g.x + ca * 8)} ${N(g.y + sa * 8)} L${N(W.x - ca * RR)} ${N(W.y - sa * RR)}`, { w: 2.4, color: '#f2a6c0', double: false, halo: 0.6 });
    const rg = blob(W.x, W.y, RR, RR, 3, 0.02, 20);
    if (this.film > 0.02 && this.dipK < 0.5 && !this.blow) { const fa = this.film * (1 - this.dipK * 2);
      if (ctx.createConicGradient) { const cg = ctx.createConicGradient(t * 1.3, W.x, W.y); [200, 280, 330, 50, 160, 200].forEach((h, i) => cg.addColorStop(i / 5, hsl(h, 82, 1, 82))); ctx.globalAlpha = 0.26 * fa; ctx.fillStyle = cg; } else { ctx.globalAlpha = 0.22 * fa; ctx.fillStyle = hsl(200 + Math.sin(t * 1.5) * 80, 80, 1, 80); }
      ctx.beginPath(); ctx.arc(W.x, W.y, RR - 1, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.65 * fa; ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(W.x, W.y, RR - 3, -2.4 + Math.sin(t * 2) * 0.3, -1.3); ctx.stroke(); ctx.globalAlpha = 1; }
    stroke(ctx, [rg], { w: 2.2, color: '#f2a6c0', double: false, halo: 0.8 });
    // la baguette scintille doucement quand le joueur hésite (bien avant toute indication écrite), et quand elle sort du savon
    const hes = this.hint && !this.press && !this.blow ? smooth(1.4, 3.2, G.hintT || 0) : 0; const sp = Math.max(hes * (0.55 + 0.45 * Math.sin(t * 3.1)), this.glint || 0);
    if (sp > 0.02 && this.dipK < 0.5) for (let i = 0; i < 3; i++) { const a = t * 0.9 + i * 2.09; const q = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7); twinkle(ctx, W.x + Math.cos(a) * (RR + 3), W.y + Math.sin(a) * (RR + 3), 2.2 + q * 2.4, sp * q * 0.95, t * 0.6 + i); }
  }
  draw(ctx) {
    const v = view(); const t = G.t; const h = this.hero; const k = this.kid; const wk = G.warm;
    skyFill(ctx, v.y0 - 10, 600, [[0, '#2a3878'], [0.45, '#5a68ac'], [0.8, '#dca6a8'], [1, '#f6d8a2']]); clouds(ctx, this.cloudL, t);
    if (this.flock) for (const f of this.flock) bird(ctx, f.x, f.y, 0.8, f.ph);
    // au loin : toits de la ville, une rangée d'arbres (parallaxe douce), une haie fleurie
    const cx = G.cam.x * 0.4 - 80; pBlit(ctx, pLayer('city', -150, 400, 720, 162, paintCity), cx);
    ctx.save(); ctx.translate(cx, 0); for (const [x, y] of [[-100, 450], [60, 470], [100, 478], [210, 462], [440, 456], [570, 470], [-60, 446], [276, 458], [150, 470]]) { ctx.globalAlpha = (0.35 + 0.4 * wk) * (0.85 + 0.15 * Math.sin(t * 0.7 + x)); ctx.fillStyle = '#f2c27a'; ctx.fillRect(x, y, 4, 6); } ctx.globalAlpha = 1; ctx.restore();
    pBlit(ctx, pLayer('far', -150, 456, 720, 146, paintFar), G.cam.x * 0.2 - 40);
    pBlit(ctx, pLayer('hedge', -150, 526, 720, 62, paintHedge));
    pBlit(ctx, pLayer('ground', -150, 584, 720, 320, paintGround));
    let tf = ''; for (const q of this.tufts) { const sw = Math.sin(t * 1.4 + q.x * 0.02) * 1.6; tf += `M${N(q.x)} ${N(q.y)} q${N(sw)} ${N(-6 * q.s)} ${N(-2 * q.s + sw)} ${N(-10 * q.s)} M${N(q.x + 3 * q.s)} ${N(q.y)} q${N(sw)} ${N(-7 * q.s)} ${N(3 * q.s + sw)} ${N(-12 * q.s)} `; } stroke(ctx, tf, { w: 0.9, a: 0.5, double: false, halo: 0.3 });
    // arbres en fleurs (les houppiers bougent dans le vent), banc, lampadaire
    const ka = Math.round((0.3 + 0.7 * (G.color.rose ?? 1)) * 10) / 10;
    for (const [x, gy, s, seed] of [[30, 600, 1.05, 840], [420, 592, 0.95, 850]]) { pBlit(ctx, pLayer('trunk' + seed, x - 70 * s, gy - 200 * s, 140 * s, 204 * s, (g) => paintTrunk(g, x, gy, s, seed)));
      const sw = Math.sin(t * 0.7 + seed) * 2 * s + Math.sin(t * 1.9 + seed) * 0.6; pBlit(ctx, pLayer('canopy' + seed + ka, x - 100 * s, gy - 270 * s, 200 * s, 172 * s, (g) => paintCanopy(g, x, gy, s, seed, ka)), sw, Math.sin(t * 0.9 + seed) * 0.6); }
    pBlit(ctx, pLayer('props', 140, 420, 130, 200, paintProps));
    this.drawFountain(ctx, t);
    // pigeons
    for (const p of this.pigeons) { if (p.fly) { bird(ctx, p.x, PG - 26 + p.y, 0.8, p.ph * 3); continue; } const px = p.x, py = PG - 22, pk = Math.max(0, Math.sin(p.ph)) * 3;
      obj(ctx, `M${N(px - 8 * p.dir)} ${py} Q${N(px - 9 * p.dir)} ${py - 9} ${N(px)} ${py - 9} Q${N(px + 5 * p.dir)} ${N(py - 14 + pk)} ${N(px + 8 * p.dir)} ${N(py - 10 + pk)} L${N(px + 11 * p.dir)} ${N(py - 9 + pk)} L${N(px + 7 * p.dir)} ${N(py - 7 + pk)} Q${N(px + 6 * p.dir)} ${py} ${N(px - 8 * p.dir)} ${py} Z`, { w: 1.1, seed: 870, fill: '#4a4c7a' });
      stroke(ctx, `M${N(px - 1)} ${py} l0 4 M${N(px + 3)} ${py} l0 4`, { w: 0.9, color: '#f0a48a', double: false, halo: 0 }); }
    // ombres
    ctx.fillStyle = 'rgba(5,8,30,0.32)'; ctx.beginPath(); ctx.ellipse(h.x + 6, PG + 2, 34, 5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(k.x, PG + 1, 18 * (1 - k.y / 200), 3.5, 0, 0, TAU); ctx.fill();
    for (const b of this.bub) if (b.R > 6) { ctx.globalAlpha = 0.08 * clamp(1 - (PG - b.y) / 500, 0, 1); ctx.beginPath(); ctx.ellipse(b.x, PG + 1, b.R * 0.8, b.R * 0.12, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    this.drawKid(ctx);
    // lui (la baguette passe sous son poing ; l'anneau se dessine ensuite, devant son visage)
    h.draw(ctx, () => { if (this.hasBottle) { this.drawBottle(ctx); this.drawStick(ctx); } });
    if (this.hasBottle) { this.drawRing(ctx); if (this.dipK > 0.55) this.drawBottle(ctx, true); }
    // les bulles
    const bl = this.blow || this.limp; if (bl) drawBubble(ctx, bl, t);
    for (const b of this.bub) if (!b.final) drawBubble(ctx, b, t);
    if (this.finalB && this.bub.includes(this.finalB)) { const fb = this.finalB; drawBubble(ctx, fb, t, () => this.reflection(ctx, fb)); }
    // éclatement : un anneau de fines gouttelettes irisées qui s'écarte et retombe
    for (const p of this.pops) { const u = (t - p.t) / 0.45; const n = Math.max(8, Math.min(24, p.R | 0)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; const rr = p.R * (1 + u * 0.55); ctx.globalAlpha = 0.75 * (1 - u); ctx.fillStyle = i % 3 ? '#f4f8ff' : hsl((p.h0 || 200) + i * 30, 80, 1, 84); ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr + u * u * 12, 1.2 * (1 - u * 0.5), 0, TAU); ctx.fill(); } }
    ctx.globalAlpha = 1;
    this.petals.draw(ctx, 0.4 + 0.6 * (G.color.rose ?? 1)); this.fore(ctx, t);
  }
  drawKid(ctx) {
    const k = this.kid; if (k.mode === 'off') return;
    // les bras : tendus vers la bulle (saut), levés (sautillements), serrés contre elle (elle attend), qui applaudissent
    let ha = null, hb = null; const sh = -42;
    const toward = (sx, tgt, len = 24) => { const lx = (tgt.x - k.x) * k.dir, ly = tgt.y - (PG - k.y); const dx = lx - sx, dy = ly - sh, l = Math.hypot(dx, dy) || 1; const L = Math.min(len, l); return [sx + (dx / l) * L, sh + (dy / l) * L]; };
    if (k.mode === 'offer' || (this.take > 0 && this.take < 1)) hb = [20, -40];
    else if (k.mode === 'arrive') hb = [12, -62];
    else if (k.arms === 'clap') { const c = Math.abs(Math.sin(G.t * 14)) * 3; ha = [4 - c, -38]; hb = [10 + c, -39]; }
    else if (k.arms === 'clasp') { ha = [6, -33]; hb = [9, -34]; }
    else if (k.arms === 'reach' && k.leap && this.bub.includes(k.leap)) { ha = toward(-7, k.leap); hb = toward(7, k.leap); }
    else if (k.arms === 'reach' && k.y > 0) { ha = [-8, -64]; hb = [9, -66]; }
    else if (k.y > 0) { ha = [-6, -64]; hb = [8, -66]; }
    const talkM = k.talk * (0.22 + 0.18 * Math.sin(G.t * 17));
    const f = drawFolk(ctx, { x: k.x, y: PG, s: 1, dir: k.dir, kind: 'girl', ph: k.ph, run: k.run, jump: k.y, ha, hb, smile: k.miss > 0 ? 0.2 : k.smile, blink: k.blink, mouth: Math.max(k.mouth, talkM, k.clap > 0 ? 0.35 : 0), look: k.look, lookY: k.lookY, tilt: k.tilt });
    k.haW = f.a; k.hbW = f.b;
    if (k.mode === 'arrive' || k.mode === 'stop') { k.wx = f.b.x + k.dir * 4; k.wy = f.b.y - 16; stroke(ctx, `M${N(f.b.x)} ${N(f.b.y)} L${N(k.wx)} ${N(k.wy + 6)}`, { w: 1.6, color: '#9fd8c8', double: false, halo: 0.4 }); stroke(ctx, [blob(k.wx, k.wy, 6, 6, 1, 0.02, 14)], { w: 1.5, color: '#9fd8c8', double: false, halo: 0.6 }); }
    if (k.hasB && (k.mode === 'offer' || k.mode === 'give' || this.take > 0)) { const bx = f.b.x, by = f.b.y; obj(ctx, `M${N(bx - 6)} ${N(by - 14)} L${N(bx + 6)} ${N(by - 14)} L${N(bx + 8)} ${N(by + 8)} L${N(bx - 8)} ${N(by + 8)} Z`, { w: 1.2, seed: 871, fill: '#2a4a7a', wash: 'ciel', wa: 0.4 }); }
  }
  /** La fontaine : l'eau du bassin miroite (reflet du lampadaire), la vasque déborde en voile, le jet central monte et
   *  retombe en quatre arcs, des gouttes rebondissent, des ronds s'élargissent. */
  drawFountain(ctx, t) {
    const x = FX, y = FY; pBlit(ctx, pLayer('fbase', x - 80, y - 36, 160, 62, paintFountainBase));
    // l'eau du bassin
    const wE = new Path2D(); wE.ellipse(x, y - 21, 63, 8, 0, 0, TAU);
    ctx.save(); ctx.clip(wE); const wg = ctx.createLinearGradient(0, y - 29, 0, y - 13); wg.addColorStop(0, '#3a5ea0'); wg.addColorStop(1, '#5c8cc8'); ctx.fillStyle = wg; ctx.fillRect(x - 64, y - 30, 128, 18);
    ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffd59a'; for (let i = 0; i < 4; i++) { const wy = y - 24 + i * 2.2; const ww = 10 - i * 2 + Math.sin(t * 3 + i) * 2; ctx.fillRect(x - 46 + Math.sin(t * 2.2 + i * 1.3) * 2 - ww / 2, wy, ww, 1); }
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#d8ecff'; ctx.lineWidth = 0.7; for (let i = 0; i < 5; i++) { const wx = x - 40 + i * 20 + Math.sin(t * 0.8 + i) * 4; ctx.beginPath(); ctx.moveTo(wx, y - 22 + (i % 2) * 3); ctx.quadraticCurveTo(wx + 4, y - 23 + (i % 2) * 3, wx + 8, y - 22 + (i % 2) * 3); ctx.stroke(); }
    for (const r of this.ripples) { const u = (t - r.t) / 1.6; ctx.globalAlpha = 0.5 * (1 - u) * r.s; ctx.strokeStyle = '#e4f2ff'; ctx.beginPath(); ctx.ellipse(r.x, r.y, 3 + u * 16 * r.s, 0.8 + u * 2.4 * r.s, 0, 0, TAU); ctx.stroke(); }
    for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { const u = ((t * 0.9 + i * 0.5) % 1); ctx.globalAlpha = 0.5 * (1 - u); ctx.strokeStyle = '#e4f2ff'; ctx.beginPath(); ctx.ellipse(x + sd * 44, y - 21, 3 + u * 12, 0.8 + u * 2.2, 0, 0, TAU); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = 1;
    pBlit(ctx, pLayer('fcol', x - 32, y - 80, 64, 64, paintFountainCol));
    // le voile qui déborde de la vasque
    ctx.lineCap = 'round'; ctx.setLineDash([5, 4]);
    for (let i = 0; i < 7; i++) { const u = (i - 3) / 3; const sx = x + u * 25, ex = x + u * 30; ctx.globalAlpha = 0.28 + 0.18 * (1 - Math.abs(u)); ctx.strokeStyle = i % 2 ? '#e4f2ff' : '#9ccbf0'; ctx.lineWidth = 1; ctx.lineDashOffset = -t * 34 - i * 3; ctx.beginPath(); ctx.moveTo(sx, y - 61); ctx.quadraticCurveTo(sx + u * 6, y - 50, ex, y - 22); ctx.stroke(); }
    // le jet central et ses quatre arcs
    const jh = 22 + Math.sin(t * 5) * 1.5 + Math.sin(t * 13) * 0.8;
    for (let j = 0; j < 2; j++) { ctx.globalAlpha = j ? 0.8 : 0.45; ctx.strokeStyle = j ? '#f0f8ff' : '#9ccbf0'; ctx.lineWidth = j ? 1.1 : 2.6; ctx.lineDashOffset = t * 40; ctx.beginPath(); ctx.moveTo(x, y - 72); ctx.lineTo(x + Math.sin(t * 3) * 0.6, y - 72 - jh); ctx.stroke(); }
    for (const sd of [-1, 1]) for (const [reach, hgt, w] of [[44, 34, 1], [30, 26, 0.75]]) for (let j = 0; j < 2; j++) {
      ctx.globalAlpha = (j ? 0.75 : 0.42) * w; ctx.strokeStyle = j ? '#eef7ff' : '#9ccbf0'; ctx.lineWidth = (j ? 1 : 2.2) * w; ctx.lineDashOffset = -t * 40 - reach;
      ctx.beginPath(); ctx.moveTo(x, y - 72 - jh * 0.8); ctx.quadraticCurveTo(x + sd * reach * 0.55, y - 72 - jh - hgt * 0.4 + Math.sin(t * 4 + reach) * 1.2, x + sd * reach, y - 23); ctx.stroke(); }
    ctx.setLineDash([]);
    // éclaboussures
    ctx.fillStyle = '#e8f4ff'; for (const s of this.spray) { ctx.globalAlpha = 0.65 * (1 - (t - s.t)); ctx.beginPath(); ctx.arc(s.x, s.y, 0.9, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 6; i++) { const u = ((t * 1.3 + i / 6) % 1); const a = (i / 6) * TAU; ctx.globalAlpha = 0.6 * (1 - u); ctx.beginPath(); ctx.arc(x + Math.cos(a) * u * 8, y - 72 - jh - Math.sin(u * PI) * 5 + u * u * 10, 0.8, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    // tulipes devant le bassin (elles bougent un peu)
    for (const q of this.tul) tulip(ctx, q.x, q.y, q.s, q.h, Math.sin(t * 1.5 + q.x * 0.05) * 1.6);
  }
  /** Premier plan : un massif fleuri au bas de l'image, herbes hautes qui ondulent, fleurs qui se balancent. */
  fore(ctx, t) {
    const v = view(); const y = v.ys; const x0 = v.x0 - 20, x1 = v.x1 + 20;
    if (!this.fg || Math.abs(this.fg.y - y) > 2) { const R = seeded(77); this.fg = { y, x0, x1, grass: Array.from({ length: 48 }, () => ({ x: x0 + R() * (x1 - x0), h: 40 + R() * 70, b: R() * 2 - 1 })), fl: Array.from({ length: 24 }, () => ({ x: x0 + R() * (x1 - x0), y: y - 30 - R() * 56, s: 0.9 + R() * 0.9, h: [346, 340, 44, 290, 12, 204][Math.floor(R() * 6)], ph: R() * TAU })) }; }
    const F = this.fg; if (v.y1 > y + 4) { ctx.fillStyle = '#1a2348'; ctx.fillRect(x0, y + 4, x1 - x0, v.y1 - y + 6); } /* sous la zone lisible, la terre continue */ pBlit(ctx, pLayer('bed' + Math.round(F.y), F.x0, F.y - 106, F.x1 - F.x0, 118, (g) => paintBed(g, F.x0, F.x1, F.y)));
    let gs = ''; for (const g of F.grass) { const sw = Math.sin(t * 1.3 + g.x * 0.03) * 5 + g.b * 4 + Math.sin(t * 3.1 + g.x) * 0.8; gs += `M${N(g.x)} ${N(y + 4)} Q${N(g.x + sw * 0.4)} ${N(y - g.h * 0.6)} ${N(g.x + sw)} ${N(y - g.h)} `; } stroke(ctx, gs, { w: 1.1, a: 0.8, double: false, halo: 0.4, seed: 879 });
    for (const f of F.fl) { const sw = Math.sin(t * 1.3 + f.x * 0.03) * 3; const fx = f.x + sw, fy = f.y; stroke(ctx, `M${N(f.x)} ${N(y)} Q${N(f.x + sw * 0.5)} ${N((fy + y) / 2)} ${N(fx)} ${N(fy)}`, { w: 1, a: 0.7, double: false, halo: 0.3 });
      ctx.globalAlpha = 0.5 + 0.5 * (G.color.rose ?? 1); ctx.fillStyle = hsl(f.h, 78, 1, 74); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + f.ph + sw * 0.05; ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * 3.6 * f.s, fy + Math.sin(a) * 3.6 * f.s, 2.8 * f.s, 1.9 * f.s, a, 0, TAU); ctx.fill(); } ctx.fillStyle = '#f8e2a0'; ctx.beginPath(); ctx.arc(fx, fy, 1.6 * f.s, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  }
  /** Dans la grande bulle : lui, à l'envers, tout petit, et le ciel. */
  reflection(ctx, b) {
    const h = this.hero; const k = b.R / 120; ctx.save(); ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(80,90,160,0.35)'; ctx.fillRect(b.x - b.R, b.y - b.R, b.R * 2, b.R * 2);
    ctx.translate(b.x + b.R * 0.05, b.y + b.R * 0.18); ctx.scale(-k * 1.1, k); ctx.translate(-h.x, -(h.y - 6)); const sl = ink.local; h.draw(ctx); ink.local = sl; ctx.restore();
    ctx.globalAlpha = 0.45; ctx.fillStyle = '#5d6aae'; ctx.fillRect(b.x - b.R, b.y - b.R, b.R * 2, b.R * 2); ctx.globalAlpha = 1;
  }
  light(ctx) {
    const t = G.t; glow(ctx, 330, 150, 280, 44, 0.2); glow(ctx, 330, 150, 60, 48, 0.55); shafts(ctx, [240, 80, 440, 80], [-60, 760, 520, 760], 44, 0.04, t, 8, 41);
    // le lampadaire : halo chaud qui palpite à peine, flaque de lumière sur les pavés, deux papillons de nuit
    const lx = LAMP.x + 12, ly = LAMP.gy - LAMP.h - 3; const fl = 0.92 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 2.1);
    glow(ctx, lx, ly, 90, 38, (0.14 + 0.1 * G.warm) * fl); glow(ctx, lx, ly, 26, 44, 0.45 * fl);
    ctx.save(); ctx.translate(lx - 4, LAMP.gy + 6); ctx.scale(1, 0.26); glow(ctx, 0, 0, 110, 36, 0.2 * fl); ctx.restore();
    for (const m of this.moths) glow(ctx, lx + Math.cos(m.ph) * m.r, ly + 4 + Math.sin(m.ph * 1.7) * m.r * 0.6, 3, 46, 0.7);
    // l'eau de la fontaine qui accroche la lumière
    glow(ctx, FX, FY - 40, 64, 200, 0.07); for (let i = 0; i < 5; i++) { const a = Math.sin(t * 2.3 + i * 1.9); if (a > 0.6) glow(ctx, FX - 50 + i * 24 + Math.sin(i * 7) * 6, FY - 21 + (i % 2) * 3, 3.5, 50, (a - 0.6) * 2); }
    const fb = this.finalB; for (const b of [...this.bub, ...(this.blow ? [this.blow] : [])]) { if (b.R < 8) continue; glow(ctx, b.x - b.R * 0.3, b.y - b.R * 0.5, b.R * 0.35, 50, 0.25); if (b === fb) glow(ctx, b.x, b.y, b.R * 2.2, b.h0 + Math.sin(t) * 60, 0.12); }
    if (this.hasBottle && this.film > 0.3 && this.dipK < 0.5 && !this.blow) { const W = this.wand; glow(ctx, W.x, W.y, 18, 200 + Math.sin(t * 1.3) * 90, 0.12 * this.film); }
    if ((G.nudge > 0.05 || this.glint > 0) && this.hasBottle) { const W = this.wand; glow(ctx, W.x, W.y, 30, 200 + Math.sin(t * 2) * 80, Math.max(0.18 * G.nudge * (0.6 + 0.4 * Math.sin(t * 3)), 0.3 * (this.glint || 0))); }
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.6, t, [44, 170], Math.sin(this.hero.ph));
  }
}

// =====================================================================================================
// ---------- Les oranges ----------
// La rue descend de gauche à droite (marches au milieu) ; Mme Rose sort du primeur en haut, trébuche sur la marche,
// et son panier d'osier se renverse.
const ST = [[-500, 520], [96, 574], [128, 576], [128, 590], [158, 590], [158, 604], [188, 604], [188, 618], [218, 618], [560, 676], [1400, 686]];
function gy(x) { for (let i = 0; i < ST.length - 1; i++) { const a = ST[i], b = ST[i + 1]; if (b[0] === a[0]) continue; if (x >= a[0] && x < b[0]) return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return x < ST[0][0] ? ST[0][1] : ST[ST.length - 1][1]; }
function slopeAt(x) { for (let i = 0; i < ST.length - 1; i++) { const a = ST[i], b = ST[i + 1]; if (b[0] === a[0]) continue; if (x >= a[0] && x < b[0]) return (b[1] - a[1]) / (b[0] - a[0]); } return 0; }
const FS = 1.06; const WALL = 514; /* le mur invisible du bout de la rue : les oranges qui s'y arrêtent restent bien dans le cadre */ const BENCH = { x0: 396, x1: 456 }; const PUD = 426;
POSES.catchF = { ta: -PI / 2 + 0.14, na: 0.1, ht: 0.04, ha: [30, -24], hb: [40, -18], fa: [-8, 52], fb: [10, 52], look: 0.55, legs: 1, arms: 1 };
POSES.carry = { ta: -PI / 2 + 0.06, na: 0.18, ht: 0.06, ha: [28, -30], hb: [34, -26], fa: [-4, 52], fb: [8, 52], look: 0.5, legs: 1, arms: 1 };
POSES.eat = { ta: -PI / 2 + 0.02, na: 0.06, ht: 0.02, ha: [-10, -2], hb: [18, -62], fa: [-4, 52], fb: [8, 52], look: 0.4, legs: 1, arms: 1 };
// les oranges du panier, dans l'ordre où elles en tombent : [instant, vitesse, pomme ?, celle qui file sous le banc]
const SPILL = [[0.0, 60, false], [0.7, 90, true], [1.4, 40, false], [2.3, 110, false], [3.0, 70, true], [3.9, 50, false], [5.2, 150, false, true]];
const SLOT = [[30, -26], [43, -27], [18, -27], [37, -36], [24, -37], [31, -46], [49, -36], [12, -36]];

function drawOrange(ctx, x, y, r, o) {
  const apple = o.apple; const base = apple ? '#d9474e' : '#f08a32';
  const b = blob(x, y, r, r * (apple ? 0.94 : 0.98), o.seed || 1, 0.03, 18); stroke(ctx, [b], { w: 1.8, double: false, halo: 0.9, seed: o.seed || 1 }); const P = fill(ctx, [b], base, 1, o.seed || 1, 0.35);
  ctx.save(); ctx.clip(P); const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1); g.addColorStop(0, apple ? 'rgba(255,190,170,0.6)' : 'rgba(255,220,150,0.65)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(90,20,40,0.35)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  const sp = o.spin || 0; ctx.fillStyle = 'rgba(120,50,20,0.35)'; for (let i = 0; i < 3; i++) { const a = sp + i * 2.1; const c = Math.cos(a); if (c < -0.2) continue; ctx.beginPath(); ctx.arc(x + Math.sin(a) * r * 0.6, y + Math.cos(a * 1.3) * r * 0.3, 0.7, 0, TAU); ctx.fill(); }
  ctx.restore();
  const sx = x + Math.sin(sp) * r * 0.7, sy = y - Math.cos(sp) * r * 0.7; if (Math.cos(sp) > -0.3) { stroke(ctx, `M${N(sx)} ${N(sy)} l${N(Math.sin(sp) * 3)} ${N(-Math.cos(sp) * 3)}`, { w: 1.2, color: '#5a3a2a', double: false, halo: 0 }); if (!apple) { ctx.fillStyle = '#6fae5a'; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(sx + Math.sin(sp + 0.8) * 3, sy - Math.cos(sp + 0.8) * 3, 3.2, 1.6, sp + 0.8, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } }
}

/** Avant-bras en raccourci (gros plans) : il entre par un bord, coude hors champ, s'affine vers le poignet, léger
 *  arrondi du muscle et quelques plis de manche côté coude. FA : du poignet vers le coude. */
function foreArm(ctx, tx, ty, FA, o) {
  const el = [tx + FA[0], ty + FA[1]]; const base = [el[0] + FA[0] * 0.6 + (o.out || 0), el[1] + FA[1] * 0.6 + 40];
  const L = Math.hypot(FA[0], FA[1]); const sag = (o.sag ?? 14) * (o.flip ? -1 : 1); const mx = (el[0] + tx) / 2 - (FA[1] / L) * sag, my = (el[1] + ty) / 2 + (FA[0] / L) * sag;
  let end;
  if (o.rose) { const T = tube(ctx, [base, el, [mx, my], [tx, ty]], o.w0, o.w1, o.seed, { color: '#a5668a', bag: 0.1, folds: true, flat: true });
    const a = T.ang; drawHand(ctx, tx + Math.cos(a) * o.hand * 0.1, ty + Math.sin(a) * o.hand * 0.1, a + (o.bend || 0), o.hand, o.pose, { seed: o.seed + 3, skin: '#f0cdb6', flip: o.flip });
    const cx = -Math.sin(a), cy = Math.cos(a); const cw = o.w1 * 0.56; const c0 = [tx - Math.cos(a) * 9, ty - Math.sin(a) * 9];
    const cf = `M${N(c0[0] + cx * cw)} ${N(c0[1] + cy * cw)} L${N(tx + cx * cw * 0.95)} ${N(ty + cy * cw * 0.95)} L${N(tx - cx * cw * 0.95)} ${N(ty - cy * cw * 0.95)} L${N(c0[0] - cx * cw)} ${N(c0[1] - cy * cw)} Z`; obj(ctx, cf, { w: 1.6, seed: o.seed + 5, fill: '#83506e' });
    stroke(ctx, `M${N(c0[0] + cx * cw * 0.5 + Math.cos(a) * 3)} ${N(c0[1] + cy * cw * 0.5 + Math.sin(a) * 3)} l${N(Math.cos(a) * 4)} ${N(Math.sin(a) * 4)} M${N(c0[0] - cx * cw * 0.1 + Math.cos(a) * 3)} ${N(c0[1] - cy * cw * 0.1 + Math.sin(a) * 3)} l${N(Math.cos(a) * 4)} ${N(Math.sin(a) * 4)}`, { w: 0.8, a: 0.5, double: false, halo: 0 });
    end = { x: tx, y: ty, ang: a }; }
  else end = arm(ctx, [base, el, [mx, my], [tx, ty]], { w0: o.w0, w1: o.w1, pose: o.pose, hand: o.hand, seed: o.seed, bend: o.bend || 0, flip: o.flip });
  const dx = tx - el[0], dy = ty - el[1], dl = Math.hypot(dx, dy), ux = dx / dl, uy = dy / dl; const F = [];
  for (const [u, w, k] of [[0.1, o.w0 * 0.4, 0.5], [0.26, o.w0 * 0.34, -0.4], [0.42, o.w0 * 0.27, 0.45]]) { const cx = lerp(el[0], mx, u * 2), cy = lerp(el[1], my, u * 2); const sd = o.flip ? -1 : 1;
    F.push([cx - sd * uy * w * 0.2 - ux * 3, cy + sd * ux * w * 0.2 - uy * 3, cx + sd * uy * w * 0.35 + ux * k * 8, cy - sd * ux * w * 0.35 + uy * k * 8, cx + sd * uy * w * 0.85, cy - sd * ux * w * 0.85]); }
  stroke(ctx, F, { w: 1, a: 0.4, double: false, halo: 0 });
  return end;
}

// ---------- L'orange, en gros plan ----------
// Une vraie sphère vue un peu de dessus : la peau (pores, modelé, reflet) tourne avec le fruit quand le doigt le fait
// tourner ; l'écorce part en spirale depuis le pôle et découvre l'albédo, les membranes et les vrais quartiers.
const OT = 0.34, OC = Math.cos(OT), OS = Math.sin(OT); /* inclinaison : on voit un peu le dessus du fruit */
const TURNS = 6; /* tours de la spirale d'écorce */
const PSI_C = 1.0; /* longitude (à l'écran) où le pouce soulève l'écorce : à droite, un peu de face */
/** Point de la sphère (lat : −π/2 en haut ; ψ : longitude à l'écran, 0 face à nous) → écran ; z > 0 : visible. */
function oProj(O, lat, psi) { const cl = Math.cos(lat), cx = cl * Math.sin(psi), cy = Math.sin(lat), cz = cl * Math.cos(psi); return { x: O.x + O.R * cx, y: O.y + O.R * (cy * OC + cz * OS), z: -cy * OS + cz * OC }; }
/** Latitude du bord de l'écorce à la longitude écran ψ, pour une rotation Th du fruit (k : avancement 0..1). */
function oEdge(Th, k, psi) { const d = (((PSI_C - psi) % TAU) + TAU) % TAU; const s = clamp(((Th - d + TAU) / ((TURNS + 1) * TAU)) * clamp(Th / (TAU * 0.7), 0, 1) + smooth(0.86, 1, k) * 0.2, 0, 1); return -PI / 2 + PI * s; }
/** Latitude la plus basse encore visible sur le méridien ψ (au-delà, la sphère passe derrière). */
function oVis(psi) { return Math.atan2(Math.cos(psi) * OC, OS); }
/** Ajoute un polygone au chemin courant, toujours dans le même sens (pour que l'union se fasse sans trou). */
function addPoly(ctx, P) { let A = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) A += (P[j].x - P[i].x) * (P[j].y + P[i].y); if (A < 0) P.reverse(); polyPath(ctx, P); }
/** Détails du fruit, fixés dans son repère (ils tournent avec lui). */
function orangeData() {
  const R = seeded(7123); const sph = () => ({ lat: Math.asin(R() * 2 - 1), phi: R() * TAU });
  return { pores: Array.from({ length: 240 }, () => ({ ...sph(), r: 0.8 + R() * 1.1, hi: R() < 0.28 })),
    ves: Array.from({ length: 150 }, () => ({ ...sph(), r: 1 + R() * 1.4 })),
    wisps: Array.from({ length: 40 }, () => ({ ...sph(), dl: (R() - 0.5) * 0.5, dp: (R() - 0.5) * 0.5, w: 0.8 + R() * 1.6 })),
    pith: Array.from({ length: 34 }, () => ({ ...sph(), r: 3 + R() * 7, e: 0.25 + R() * 0.4, rot: R() * PI })), Th: 0, k: 0 };
}
function polyPath(ctx, P) { ctx.moveTo(P[0].x, P[0].y); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i].x, P[i].y); ctx.closePath(); }
/** Dessine l'orange : peau, puis la chair découverte par la spirale (clip), le bord de l'entaille et le contour doré. */
function drawBigOrange(ctx, O, st) {
  const { Th, k } = st; const b = blob(O.x, O.y, O.R, O.R * 0.99, 9, 0.01, 48);
  stroke(ctx, [b], { w: 3, double: false, halo: 1.4, seed: 9 }); const P = fill(ctx, [b], '#f59a3a', 1, 9, 0.45);
  ctx.save(); ctx.clip(P);
  // modelé : lumière chaude en haut à gauche, ombre en bas à droite, rebond de lumière sur le bord gauche
  const g = ctx.createRadialGradient(O.x - O.R * 0.36, O.y - O.R * 0.44, O.R * 0.06, O.x + O.R * 0.05, O.y + O.R * 0.08, O.R * 1.12);
  g.addColorStop(0, 'rgba(255,222,150,0.75)'); g.addColorStop(0.3, 'rgba(255,170,70,0.25)'); g.addColorStop(0.68, 'rgba(232,110,40,0.05)'); g.addColorStop(1, 'rgba(120,32,40,0.55)');
  ctx.fillStyle = g; ctx.fillRect(O.x - O.R, O.y - O.R, O.R * 2, O.R * 2);
  // les pores (glandes à essence) : de petits creux, et des points brillants ; ils tournent avec le fruit
  for (const q of st.pores) { const p = oProj(O, q.lat, q.phi - Th + PSI_C); if (p.z < 0.06) continue; const a = Math.atan2(p.y - O.y, p.x - O.x); const r = q.r * (0.55 + 0.45 * p.z);
    ctx.fillStyle = q.hi ? `rgba(255,232,180,${(0.55 * p.z).toFixed(3)})` : `rgba(150,52,16,${(0.34 * p.z).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, r * (0.35 + 0.65 * p.z), r, a, 0, TAU); ctx.fill(); }
  // reflet : la peau est un peu cireuse
  const sg = ctx.createRadialGradient(O.x - O.R * 0.42, O.y - O.R * 0.5, 1, O.x - O.R * 0.42, O.y - O.R * 0.5, O.R * 0.34); sg.addColorStop(0, 'rgba(255,250,236,0.55)'); sg.addColorStop(1, 'rgba(255,250,236,0)'); ctx.fillStyle = sg; ctx.fillRect(O.x - O.R, O.y - O.R, O.R, O.R);
  // le pédoncule et sa feuille, tant que l'écorce du haut est là
  if (k < 0.03) { const tp = oProj(O, -PI / 2, 0); ctx.restore(); ctx.save(); const al = 1 - k / 0.03; ctx.globalAlpha = al;
    fill(ctx, [blob(tp.x, tp.y, 7, 4, 5, 0.3, 10)], '#5c7a3a', 1, 5, 0.3); stroke(ctx, `M${N(tp.x)} ${N(tp.y)} q2 -6 1 -10`, { w: 3, color: '#4c5a2a', double: false, halo: 0 });
    const lf = `M${N(tp.x + 1)} ${N(tp.y - 8)} Q${N(tp.x + 18)} ${N(tp.y - 26)} ${N(tp.x + 36)} ${N(tp.y - 16)} Q${N(tp.x + 18)} ${N(tp.y - 4)} ${N(tp.x + 1)} ${N(tp.y - 8)} Z`; fill(ctx, lf, '#6f9a4a', 1, 6, 0.4); stroke(ctx, lf, { w: 1.4, double: false, halo: 0.6, seed: 6 }); stroke(ctx, `M${N(tp.x + 3)} ${N(tp.y - 9)} Q${N(tp.x + 18)} ${N(tp.y - 16)} ${N(tp.x + 32)} ${N(tp.y - 16)}`, { w: 0.8, a: 0.5, double: false, halo: 0 });
    ctx.globalAlpha = 1; ctx.restore(); ctx.save(); ctx.clip(P); }
  // la chair découverte
  if (Th > 0.02) {
    /* la partie pelée visible : une bande par méridien, du pôle jusqu'au bord de l'écorce (ou jusqu'au bord visible) */
    const M = 96; ctx.save(); ctx.beginPath(); const E = [];
    for (let i = 0; i < M; i++) { const d0 = (i / M) * TAU, d1 = Math.min(TAU - 1e-4, ((i + 1) / M) * TAU); const q0 = PSI_C - d0 + 0.004, q1 = PSI_C - d1 - 0.004;
      const b0 = oEdge(Th, k, PSI_C - d0 - 1e-5), b1 = oEdge(Th, k, PSI_C - d1 + 1e-5); E.push({ b: b0, v: oVis(PSI_C - d0), psi: PSI_C - d0 });
      const e0 = Math.min(b0, oVis(q0)), e1 = Math.min(b1, oVis(q1)); if (e0 < -PI / 2 + 0.002 && e1 < -PI / 2 + 0.002) continue;
      const P = []; for (let j = 0; j <= 5; j++) P.push(oProj(O, lerp(-PI / 2, e0, j / 5), q0)); for (let j = 5; j >= 0; j--) P.push(oProj(O, lerp(-PI / 2, e1, j / 5), q1)); addPoly(ctx, P); }
    E.push({ b: oEdge(Th, k, PSI_C + 1e-5), v: oVis(PSI_C), psi: PSI_C });
    ctx.clip(); drawFlesh(ctx, O, st); ctx.restore();
    // le bord de l'entaille : l'épaisseur blanche de l'écorce, puis la peau
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [col, w, dy] of [['rgba(176,70,24,0.55)', 1.2, 2.6], ['rgba(255,246,230,0.95)', 2.6, 0.9]]) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); let on = false;
      for (const q of E) { if (q.b > q.v - 0.01 || q.b < -PI / 2 + 0.01) { on = false; continue; } const p = oProj(O, q.b, q.psi); if (!on) { ctx.moveTo(p.x, p.y + dy); on = true; } else ctx.lineTo(p.x, p.y + dy); } ctx.stroke(); }
  }
  // ombre propre de la sphère (par-dessus peau et chair) et lumière de la rue qui rebondit sur le bord gauche
  const sh = ctx.createRadialGradient(O.x - O.R * 0.3, O.y - O.R * 0.35, O.R * 0.5, O.x - O.R * 0.1, O.y - O.R * 0.1, O.R * 1.25); sh.addColorStop(0, 'rgba(60,20,50,0)'); sh.addColorStop(1, 'rgba(60,20,60,0.42)'); ctx.fillStyle = sh; ctx.fillRect(O.x - O.R, O.y - O.R, O.R * 2, O.R * 2);
  const rim = ctx.createLinearGradient(O.x - O.R, 0, O.x - O.R * 0.7, 0); rim.addColorStop(0, 'rgba(255,190,150,0.35)'); rim.addColorStop(1, 'rgba(255,190,150,0)'); ctx.fillStyle = rim; ctx.fillRect(O.x - O.R, O.y - O.R, O.R * 0.4, O.R * 2);
  ctx.restore();
}
/** La chair sous l'écorce : albédo nacré, quartiers translucides séparés par des membranes, vésicules, fils blancs. */
function drawFlesh(ctx, O, st) {
  const { Th } = st; ctx.fillStyle = '#f6d2a2'; ctx.fillRect(O.x - O.R - 2, O.y - O.R - 2, O.R * 2 + 4, O.R * 2 + 4);
  const n = 11; const segs = [];
  for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU - Th + PSI_C, a1 = ((i + 1) / n) * TAU - Th + PSI_C; const zc = Math.cos(wrapAngle((a0 + a1) / 2)); segs.push({ i, a0, a1, zc }); }
  segs.sort((u, v) => u.zc - v.zc);
  for (const s of segs) { ctx.beginPath(); const P = []; const q0 = s.a0 + 0.012, q1 = s.a1 - 0.012; const v0 = oVis(q0), v1 = oVis(q1); for (let j = 0; j <= 10; j++) P.push(oProj(O, lerp(-PI / 2, v0, j / 10), q0)); for (let j = 1; j < 6; j++) { const q = lerp(q0, q1, j / 6); P.push(oProj(O, oVis(q), q)); } for (let j = 10; j >= 0; j--) P.push(oProj(O, lerp(-PI / 2, v1, j / 10), q1)); polyPath(ctx, P);
    const f = Math.max(0, s.zc); ctx.fillStyle = `hsla(${33 + (s.i % 3) * 2},96%,${(58 + 12 * f).toFixed(1)}%,0.88)`; ctx.fill(); }
  // vésicules : de petites gouttes de jus, plus claires
  for (const q of st.ves) { const p = oProj(O, q.lat, q.phi - Th + PSI_C); if (p.z < 0.1) continue; ctx.fillStyle = `rgba(255,214,150,${(0.5 * p.z).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, q.r * 0.6 * (0.4 + 0.6 * p.z), q.r * 1.5, Math.atan2(p.y - O.y, p.x - O.x) + PI / 2, 0, TAU); ctx.fill(); }
  // membranes entre les quartiers
  ctx.lineCap = 'round'; for (let i = 0; i < n; i++) { const a = (i / n) * TAU - Th + PSI_C; ctx.beginPath(); let on = false;
    for (let j = 0; j <= 18; j++) { const p = oProj(O, -PI / 2 + (j / 18) * PI, a); if (p.z < 0) { on = false; continue; } if (!on) { ctx.moveTo(p.x, p.y); on = true; } else ctx.lineTo(p.x, p.y); }
    ctx.strokeStyle = 'rgba(255,240,222,0.7)'; ctx.lineWidth = 1.5; ctx.stroke(); ctx.strokeStyle = 'rgba(200,110,60,0.3)'; ctx.lineWidth = 0.6; ctx.stroke(); }
  // l'albédo qui reste par plaques, laiteux
  for (const q of st.pith) { const p = oProj(O, q.lat, q.phi - Th + PSI_C); if (p.z < 0.1) continue; const a = Math.atan2(p.y - O.y, p.x - O.x); ctx.fillStyle = `rgba(255,244,228,${(0.22 * p.z).toFixed(3)})`; ctx.beginPath(); ctx.ellipse(p.x, p.y, q.r * (0.3 + 0.7 * p.z), q.r * q.e, a + q.rot, 0, TAU); ctx.fill(); }
  // fils blancs d'albédo restés accrochés
  for (const q of st.wisps) { const p0 = oProj(O, q.lat, q.phi - Th + PSI_C), p1 = oProj(O, q.lat + q.dl, q.phi + q.dp - Th + PSI_C); if (p0.z < 0.15 || p1.z < 0.15) continue;
    ctx.strokeStyle = `rgba(255,250,240,${(0.6 * Math.min(p0.z, p1.z)).toFixed(3)})`; ctx.lineWidth = q.w; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.quadraticCurveTo((p0.x + p1.x) / 2 + 3, (p0.y + p1.y) / 2 - 2, p1.x, p1.y); ctx.stroke(); }
  // le pôle, où les quartiers se rejoignent
  const tp = oProj(O, -PI / 2, 0); fill(ctx, [blob(tp.x, tp.y, 5, 3.5, 11, 0.3, 10)], '#fff4e2', 0.95, 11, 0.2);
  // reflet humide
  const sg = ctx.createRadialGradient(O.x - O.R * 0.35, O.y - O.R * 0.45, 1, O.x - O.R * 0.35, O.y - O.R * 0.45, O.R * 0.5); sg.addColorStop(0, 'rgba(255,252,240,0.42)'); sg.addColorStop(1, 'rgba(255,252,240,0)'); ctx.fillStyle = sg; ctx.fillRect(O.x - O.R, O.y - O.R, O.R * 1.2, O.R * 1.2);
}
/** Un quartier vu de dessus (repère : le cœur à l'origine, le dos arrondi vers −y) : translucide, vésicules, membrane. */
function drawSeg(ctx, L, W, seed) {
  const d = `M0 ${N(-L * 0.06)} C${N(-W * 0.55)} ${N(-L * 0.3)} ${N(-W * 1.02)} ${N(-L * 0.72)} ${N(-W * 0.55)} ${N(-L * 0.94)} Q0 ${N(-L * 1.06)} ${N(W * 0.55)} ${N(-L * 0.94)} C${N(W * 1.02)} ${N(-L * 0.72)} ${N(W * 0.55)} ${N(-L * 0.3)} 0 ${N(-L * 0.06)} Z`;
  stroke(ctx, d, { w: 2, double: false, halo: 1, seed }); const P = fill(ctx, d, '#f7a446', 1, seed, 0.3);
  ctx.save(); ctx.clip(P); const g = ctx.createLinearGradient(0, 0, 0, -L); g.addColorStop(0, 'rgba(255,214,140,0.6)'); g.addColorStop(0.55, 'rgba(250,150,50,0)'); g.addColorStop(1, 'rgba(214,96,30,0.45)'); ctx.fillStyle = g; ctx.fillRect(-W * 1.1, -L * 1.1, W * 2.2, L * 1.1);
  const R = seeded(seed); ctx.fillStyle = 'rgba(255,222,165,0.55)'; for (let i = 0; i < 16; i++) { const u = 0.2 + R() * 0.72, x = (R() - 0.5) * W * 1.3 * Math.sin(u * PI * 0.9); ctx.beginPath(); ctx.ellipse(x, -L * u, 1.3, 3.6, x * 0.02, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,248,236,0.8)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(-W * 0.55, -L * 0.94); ctx.quadraticCurveTo(0, -L * 1.06, W * 0.55, -L * 0.94); ctx.stroke();
  ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(255,246,230,0.6)'; ctx.beginPath(); ctx.moveTo(0, -L * 0.1); ctx.quadraticCurveTo(-W * 0.12, -L * 0.5, 0, -L * 0.92); ctx.stroke();
  const sg = ctx.createRadialGradient(-W * 0.3, -L * 0.62, 1, -W * 0.3, -L * 0.62, W * 0.7); sg.addColorStop(0, 'rgba(255,252,240,0.5)'); sg.addColorStop(1, 'rgba(255,252,240,0)'); ctx.fillStyle = sg; ctx.fillRect(-W, -L, W * 1.4, L);
  ctx.restore();
}

export class Fruits {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.ts = 1; this.tsT = 1;
    this.hero = new Hero({ x: 520, y: gy(520) - 52 * FS, s: FS, pose: 'stand' }); this.hero.flip = -1; this.hero.boots = '#e7bf4c'; this.hero.hunchK = 0.15;
    this.rose = { x: 34, ph: 0, run: 0, dir: 1, smile: 0.4, blink: 0, mouth: 0, look: 0.2, ha: null, hb: null, bag: 'basket', content: SPILL.length, hop: 0, lean: 0, down: false, downK: 0, bk: null, pth: 0, pw: 0 }; smoothFacing(this.rose); this.bagSlot = 0;
    this.fr = []; this.caught = 0; this.goal = null; this.hx = 520; this.step = 'walk'; this.drag = null; this.inBag = 0; this.reachT = -9;
    this.close = false; this.peelK = 0; this.chain = []; this.peelDone = false; this.split = 0; this.share = 0; this.lastA = null;
    this.petals = new Petals(14, [-200, 200, 700, 760], 352);
    this.cloudL = [{ x: 0, y: 170, w: 220, h: 18, v: 4, s: 3 }, { x: 420, y: 250, w: 160, h: 14, v: 6, s: 4 }];
    this.motes = new Motes([-120, 80, 560, 80, 600, 720, -160, 720], 50, { hue: 30, a: 0.8 }); Object.defineProperty(this, 'motesK', { get: () => (this.close ? 0 : 1) });
    this.flock = null; this.nextFlock = 4; this.ripples = [];
    this.buildings();
    const R = seeded(99); this.dimples = Array.from({ length: 70 }, () => { const a = R() * TAU, r = Math.sqrt(R()); return [Math.cos(a) * r, Math.sin(a) * r]; });
  }
  /** Le gros plan sur l'orange, tant qu'elle n'est pas ouverte : on l'épluche, puis on peut l'ouvrir avant même que l'aide revienne (pas d'avance rapide). */
  get noFF() { return this.close && !this.split; }
  buildings() {
    const R = seeded(4242); this.bld = []; let x = 96;
    const cols = ['#2c2b5c', '#33305f', '#2a3460', '#3a2f5e'];
    while (x < 900) { const w = 74 + R() * 50; const x1 = x + w; const base = Math.min(gy(x), gy(x1)) - 2; const top = base - 170 - R() * 90; const roof = R() < 0.5 ? 'gable' : 'mansard';
      const wob = (v) => N(v + (R() - 0.5) * 3);
      let d = `M${wob(x)} ${N(gy(x) + 30)} L${wob(x)} ${N(top)} L${wob(x1)} ${N(top)} L${wob(x1)} ${N(gy(x1) + 30)} Z`;
      const rp = roof === 'gable' ? `M${N(x - 6)} ${N(top)} L${N((x + x1) / 2)} ${N(top - 34 - R() * 16)} L${N(x1 + 6)} ${N(top)} Z` : `M${N(x - 4)} ${N(top)} L${N(x + 10)} ${N(top - 26)} L${N(x1 - 10)} ${N(top - 26)} L${N(x1 + 4)} ${N(top)} Z`;
      const ch = R() < 0.7 ? `M${N(x + w * 0.7)} ${N(top - 20)} L${N(x + w * 0.7)} ${N(top - 48)} L${N(x + w * 0.7 + 12)} ${N(top - 48)} L${N(x + w * 0.7 + 12)} ${N(top - 14)}` : '';
      const wins = []; const nc = Math.max(2, Math.floor(w / 34)); const rows = Math.max(2, Math.floor((base - top - 70) / 52));
      for (let r = 0; r < rows; r++) for (let c = 0; c < nc; c++) { const wx = x + (w / nc) * (c + 0.5) - 8, wy = top + 22 + r * 52; if (wy + 30 > gy(wx) - 40) continue; wins.push({ x: wx, y: wy, w: 16, h: 26, lit: R() < 0.45, sil: R() < 0.3, box: R() < 0.4, sh: R() < 0.5, bal: r > 0 && R() < 0.15, hue: [348, 44, 290, 22][Math.floor(R() * 4)], ph: R() * TAU }); }
      this.bld.push({ x, x1, top, d, rp, ch, wins, col: cols[Math.floor(R() * cols.length)], ivy: R() < 0.3, seed: 900 + this.bld.length * 7, door: R() < 0.6 ? x + w * (0.2 + R() * 0.5) : null });
      x = x1 + 6 + R() * 10; }
  }
  heroY(x) { return gy(x) - 52 * FS; }
  async enter() {
    const h = this.hero; camSet(372, 478, 1.2); audio.loop('wind', true, 0.25); audio.open(0.9); if (!audio.musicOn) audio.startMusic();
    if (!this.opts.replay) await card('Chapitre dix', 'De bon cœur', 2.2);
    stamp('en rentrant'); this.hx = 292; await until(() => Math.abs(h.x - 292) < 3); await sleep(0.4);
    // elle trébuche sur la marche : le panier bascule, elle se rattrape, mais les oranges roulent
    const r = this.rose; r.look = 0.4; await sleep(0.5); this.rip = G.t; audio.thock(110, 0.16); audio.hiss({ f: 700, q: 0.7, a: 0.08, dec: 0.14, type: 'lowpass' }); audio.creak(0.9); haptic('soft'); r.smile = -0.4; r.mouth = 0.7;
    this.step = 'catch'; this.spill(); h.lookX = 0.6; h.worryX = 0.3;
    /* l'aide d'abord : les oranges roulent déjà, le premier toucher attrape (et congédie la réplique) au lieu d'être avalé par elle */
    this.hint = { kind: 'tap', x: this.bag().x + 20, y: this.bag().y, label: 'Touche les oranges pour les attraper', key: 'catch', pace: 0.6, any: true };
    await say('« Oh là là ! Mes oranges ! »', { kind: 'quiet', pos: 'high', hold: 1.6 }); r.mouth = 0;
    await until(() => this.caught >= 1); h.worryX = 0;
    await until(() => this.fr.filter((o) => !o.slip).every((o) => o.state === 'held') && this.fr.length >= 7 && this.fr.find((o) => o.slip)?.state === 'trap'); this.hint = null;
    // la dernière s'est glissée sous le banc
    this.goal = null; this.tsT = 1; await sleep(0.5); h.lookX = -0.5; await say('Et la dernière…', { hold: 1.4 });
    this.hx = 372; await until(() => Math.abs(h.x - 372) < 3); h.flip = 1; this.step = 'fish';
    const sl = this.fr.find((o) => o.slip); this.hint = { kind: 'drag', x: sl.x, y: sl.y, x2: 380, y2: sl.y, label: 'Fais-la rouler vers toi', ly: 760, key: 'fish' }; await sleep(0.4);
    await until(() => { if (this.hint) { this.hint.x = sl.x; this.hint.y = sl.y; this.hint.y2 = sl.y; } /* l'aide suit l'orange (on peut l'avoir lâchée à mi-chemin) */ return sl.state === 'fly' || sl.state === 'held'; }); this.hint = null; this.step = 'carry'; await sleep(0.5);
    // on remonte jusqu'à elle
    h.flip = -1; this.hx = 108; await until(() => Math.abs(h.x - 108) < 3); await sleep(0.3);
    r.smile = 0.8; await say('« Oh, merci… merci beaucoup. »', { kind: 'quiet', pos: 'high', hold: 1.8 });
    this.step = 'give'; this.hint = { kind: 'drag', x: this.stackTop().x, y: this.stackTop().y, x2: this.bag().x, y2: this.bag().y, label: 'Rends-lui ses oranges', ly: 760, key: 'give' };
    await until(() => { if (this.inBag < 7 && this.hint) { const t = this.stackTop(); this.hint.x = t.x; this.hint.y = t.y; } return this.inBag >= 7; }); this.hint = null; await sleep(0.6); /* l'indice reste disponible tant qu'il reste des oranges à rendre */
    // elle pose son panier à ses pieds, en prend une, et la lui tend
    r.down = true; await sleep(0.55); audio.thock(140, 0.07); audio.hiss({ f: 1300, q: 0.8, a: 0.02, dec: 0.06 }); await sleep(0.4);
    const top = this.fr.filter((o) => o.state === 'bag').sort((a, b) => b.bslot - a.bslot)[0]; if (top) top.state = 'given'; r.offer = true; await say('« Pour toi, mon grand. »', { kind: 'quiet', pos: 'high', hold: 1.8 });
    h.grab('b', this.offerPos().x, this.offerPos().y, 1); await sleep(0.7); r.offer = false; r.hb = null; this.mine = true; audio.thock(240, 0.08); h.smileX = 0.5; await say('« Merci. »', { hold: 1.2 });
    // éplucher : gros plan
    G.fadeT = 1; await until(() => G.fade > 0.97); this.close = true; this.step = 'peel'; camSet(this.CAM.x, this.CAM.y, this.CAM.z); G.camT = { ...this.CAM }; G.fadeT = 0;
    this.hint = { kind: 'drag', x: 200, y: 344, x2: 306, y2: 442, label: 'Tourne autour pour l’éplucher', ly: 780, key: 'peel' }; /* dès le gros plan : on peut déjà tourner */
    await until(() => this.peelDone); this.hint = null;
    await sleep(0.4); say('En un seul morceau.', { hold: 1.6 }); if (!this.split) await sleep(0.8); /* la pensée reste un instant seule, puis l'invitation (on peut ouvrir dès maintenant) */
    this.hint = { kind: 'tap', x: 200, y: 452, label: 'Ouvre-la', ly: 780, key: 'open' }; await until(() => this.split > 0); this.hint = null;
    await until(() => this.split >= 1); await sleep(0.3); const t1 = G.t; await until(() => { this.share = clamp((G.t - t1) / 1.6, 0, 1); return this.share >= 1; }); await sleep(0.8);
    // retour : on mange chacun son quartier
    G.fadeT = 1; await until(() => G.fade > 0.97); this.close = false; this.step = 'eat'; camSet(110, 520, 1.3); G.fadeT = 0; this.eatT = G.t; r.smile = 0.9; await sleep(1.6);
    const first = await gather(this, 'oranges', this.hero.chest());
    if (!first) return;
    warmTo(0.97); await sleep(0.4); await say('« Les oranges, c’est meilleur à deux. »', { kind: 'quiet', pos: 'high', hold: 2.2 });
    h.smileX = 0.7; await say('C’est vrai.', { hold: 1.6 }); r.wave = G.t; await sleep(1.3); r.wave = 0; r.down = false; await sleep(0.6); this.roseGo = true; await sleep(2); this.dir.next();
  }
  offerPos() { const hw = this.roseHandW(); return { x: hw.x + 1.5 * this.rose.dir, y: hw.y - 7.5 }; } // posée dans la paume
  /** Sa main avant (monde), là où passe l'anse du panier (mêmes calculs que drawFolk). */
  roseHandW() { const r = this.rose, s = 1.08; const hb = r.hb || [15, -37]; const bob = -Math.abs(Math.sin(r.ph)) * 2 * r.run + Math.sin(G.t * 1.5) * 0.5; return { x: r.x + hb[0] * s * r.dir, y: gy(r.x) - r.hop * 3 + (hb[1] + 1.6 + bob) * s }; }
  /** Le repère du panier : pendu à sa main (il se balance, s'enfonce un peu quand une orange y tombe), ou posé par terre. */
  bkFrame() {
    const r = this.rose, K = r.bk; const hw = this.roseHandW(); const F = { x: hw.x, y: hw.y + (K ? K.dip : 0), th: K ? K.th : 0 };
    if (r.downK > 0) { const gx = r.x + 30 * r.dir, g0 = gy(gx); const u = easeInOut(r.downK); F.x = lerp(F.x, gx, u); F.y = lerp(F.y, g0 - (BK.HH + BK.D + 3), u) - Math.sin(u * PI) * 4; F.th = lerp(F.th, Math.atan(slopeAt(gx)), u); }
    return F;
  }
  bkPt(lx, ly, F = this.bkFrame()) { const c = Math.cos(F.th), sn = Math.sin(F.th); return { x: F.x + lx * c - ly * sn, y: F.y + lx * sn + ly * c }; }
  bag() { return this.bkPt(0, BK.HH - 6); }
  /** Le panier, entre son corps et sa main : le fond et l'anse, les oranges (dans l'ordre du tas), puis le devant. */
  drawBasket(ctx) {
    const r = this.rose, F = this.bkFrame(); const c = Math.cos(F.th), sn = Math.sin(F.th); const loc = (x, y) => [(x - F.x) * c + (y - F.y) * sn, -(x - F.x) * sn + (y - F.y) * c];
    ctx.save(); ctx.translate(F.x, F.y); ctx.rotate(F.th); basketBack(ctx);
    const q = [];
    for (let j = 0; j < r.content; j++) { const i = SPILL.length - 1 - j; q.push({ x: BSLOT[j][0], y: BK.HH + BSLOT[j][1], seed: 30 + i, apple: SPILL[i][2], spin: 0.3 + i, r: BK.R }); }
    for (const o of this.fr) {
      if (o.state === 'bag') { const sl = BSLOT[o.bslot % BSLOT.length]; const lt = G.t - o.land; q.push({ x: sl[0], y: BK.HH + sl[1] - Math.abs(Math.sin(lt * 12)) * 5 * Math.exp(-lt * 5.5), seed: o.seed, apple: o.apple, spin: o.spin, r: BK.R, k: o.bslot }); }
      else if (o.state === 'toBag' && o.inB) { const [x, y] = loc(o.x, o.y); q.push({ x, y, seed: o.seed, apple: o.apple, spin: o.spin, r: o.r }); }
    }
    q.sort((a, b) => b.y - a.y); for (const o of q) drawOrange(ctx, o.x, o.y, o.r, o);
    basketFront(ctx); ctx.restore();
  }
  stackTop() { const h = this.hero; const held = this.fr.filter((o) => o.state === 'held'); const o = held[held.length - 1]; return o ? this.slotW(held.length - 1) : h.chest(); }
  slotW(i) { return this.hero.toWorld(SLOT[i % SLOT.length]); }
  spill() {
    // elles passent par-dessus le bord du panier qui penche, une à une, du haut du tas
    SPILL.forEach(([d, vx, apple, slip], i) => sleep(d).then(() => { /* sur l'horloge du jeu : rien ne tombe pendant qu'il est en arrière-plan */ if (!this.fr) return; const r = this.rose; r.content = Math.min(r.content, SPILL.length - 1 - i); const b = this.bkPt(BK.RW * 0.72, BK.HH - 7); this.fr.push({ x: b.x, y: b.y, vx, vy: -40, r: apple ? 8.6 : 8.2, apple, slip: !!slip, spin: rand(TAU), state: 'roll', seed: 30 + i, slowed: false, i }); audio.thock(200, 0.06); audio.hiss({ f: 1500, q: 0.8, a: 0.02, dec: 0.05 }); }));
  }
  catch(o) {
    if (o.slip && o.state === 'roll') { // elle file entre ses doigts
      this.reachT = G.t; this.reachTo = { x: o.x, y: o.y }; o.vy = -160; o.vx = Math.max(o.vx, 160); audio.thock(320, 0.08); audio.note(audio.snap(4), { kind: 'drop', vel: 0.2 }); this.hero.worryX = 0.5; this.hero.mouth = 0.4; sleep(0.7).then(() => { this.hero.mouth = 0; this.hero.worryX = 0; }); return; }
    const n = this.fr.filter((q) => q.state === 'held' || q.state === 'fly').length; o.state = 'fly'; o.t0 = G.t; o.fx = o.x; o.fy = o.y; o.slot = n; this.reachT = G.t; this.reachTo = { x: o.x, y: o.y };
    audio.thock(240, 0.1); audio.note(audio.snap(7 + n * 2), { kind: 'kalimba', vel: 0.28 }); haptic('soft'); burst(G.P, o.x, o.y, { n: 14, speed: 60, hues: [30, 44], life: 0.9, k: 4, s: 2.6, grav: 20 });
    if (this.goal === o) this.goal = null;
  }
  update(dt0) {
    this.ts = lerp(this.ts, this.tsT, 1 - Math.exp(-dt0 * 6)); const dt = dt0 * this.ts; const h = this.hero; const r = this.rose;
    this.petals.update(dt0, 0.8);
    /* elle parle : sa bouche bouge, elle s'anime un peu (voir say() : G.talk) */
    this.talkM = lerp(this.talkM || 0, G.talk?.who === 'other' ? 1 : 0, 1 - Math.exp(-dt0 * 8));
    if (this.close) { this.updatePeel(dt0); return; }
    // les oranges qui roulent
    for (const o of this.fr) {
      if (o.state === 'roll') {
        o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; const g = gy(o.x);
        if (o.y + o.r > g) { const s = slopeAt(o.x); const L = Math.hypot(1, s); const nx = s / L, ny = -1 / L; o.y = g - o.r; const vn = o.vx * nx + o.vy * ny; if (vn < 0) { const e = 0.38; o.vx -= (1 + e) * vn * nx; o.vy -= (1 + e) * vn * ny; if (-vn > 90) { audio.thock(150 + o.i * 12, clamp(-vn / 1400, 0.03, 0.12)); } } o.vx *= Math.exp(-dt * 0.5); o.ground = true; }
        if (o.x + o.r > WALL) { o.x = WALL - o.r; o.vx = -Math.abs(o.vx) * 0.3; audio.thock(120, 0.05); }
        if (o.slip && o.x > PUD - 18) { o.vx *= Math.exp(-dt * 7); if (Math.abs(o.vx) < 10 && o.y + o.r >= gy(o.x) - 1) { o.state = 'trap'; o.x = clamp(o.x, PUD - 14, PUD + 10); audio.splash?.(0.3, 0.4); this.ripples.push({ x: o.x, t: G.t }); } }
        if (!o.slip && o.ground && Math.abs(o.vx) < 5 && o.x > WALL - 30) o.state = 'rest';
        o.spin += (o.vx * dt) / o.r;
        // presque raté : le temps ralentit une seconde
        if (!o.slowed && this.step === 'catch' && o.x > h.x + 6 && o.x < h.x + 70 && Math.abs(o.vx) > 80) { o.slowed = true; if (o.slip || this.caught < 4) { this.tsT = 0.32; audio.whoosh(0.06, false); sleep(0.75).then(() => { this.tsT = 1; }); } }
      } else if (o.state === 'fly') { const u = clamp((G.t - o.t0) / 0.32, 0, 1); const s = this.slotW(o.slot); o.x = lerp(o.fx, s.x, easeOut(u)); o.y = lerp(o.fy, s.y, easeOut(u)) - Math.sin(u * PI) * 26; o.spin += dt * 8; if (u >= 1) { o.state = 'held'; this.caught++; audio.thock(180, 0.06); } }
      else if (o.state === 'held') { const held = this.fr.filter((q) => q.state === 'held'); const i = held.indexOf(o); const s = this.slotW(i); o.x = s.x; o.y = s.y; }
      else if (o.state === 'drag') { o.x = lerp(o.x, o.tx, 1 - Math.exp(-dt0 * 20)); o.y = lerp(o.y, o.ty, 1 - Math.exp(-dt0 * 20)); }
      else if (o.state === 'toBag') { // elle tombe dans le panier : une vraie trajectoire (la pesanteur), jusqu'à sa place dans le tas
        const sl = BSLOT[o.bslot % BSLOT.length]; const T = this.bkPt(sl[0], BK.HH + sl[1]); const u = clamp((G.t - o.t0) / o.T, 0, 1);
        o.x = lerp(o.fx, T.x, u); o.y = lerp(o.fy, T.y, u) - 4 * o.H * u * (1 - u); o.r = lerp(o.r0, BK.R, u); o.spin += dt * 5; o.inB = u > 0.7;
        if (u >= 1) { o.state = 'bag'; o.land = G.t; this.inBag++; const n = this.inBag; const K = r.bk; if (K) { K.dv += 75; K.w += clamp((T.x - o.fx) / 220, -1, 1) * 0.35; } r.pw += 0.35; r.hop = 0.35;
          audio.thock(150 + n * 8, 0.09); audio.thock(175 + n * 8, 0.03, 0.2); audio.hiss({ f: 1400, q: 0.8, a: 0.025, dec: 0.05 }); audio.note(audio.snap(4 + n * 2), { kind: 'kalimba', vel: 0.17 }); haptic(n >= 7 ? 'soft' : 'tick');
          burst(G.P, T.x, T.y - 5, { n: 6, speed: 26, hues: [30, 44], life: 0.6, k: 4, s: 2, grav: 10 }); r.smile = 1; if (n === 3) say('« Tu es bien gentil. »', { kind: 'quiet', pos: 'high', hold: 1.4 }); } }
      else if (o.state === 'back') { const u = clamp((G.t - o.t0) / 0.4, 0, 1); const T = this.slotW(this.fr.filter((q) => q.state === 'held').length); o.x = lerp(o.fx, T.x, easeOut(u)); o.y = lerp(o.fy, T.y, easeOut(u)) - Math.sin(u * PI) * 30; if (u >= 1) o.state = 'held'; }
      else if (o.state === 'fish') { o.spin = (o.x - PUD) / o.r; o.y = gy(o.x) - o.r; if (o.x < BENCH.x0 - 8) { o.state = 'fly'; o.t0 = G.t; o.fx = o.x; o.fy = o.y; o.slot = this.fr.filter((q) => q.state === 'held').length; audio.splash?.(0.4, 0.4); audio.note(audio.snap(14), { kind: 'kalimba', vel: 0.3 }); haptic('soft'); for (let i = 0; i < 10; i++) G.P.add(o.x, o.y, rand(-40, 40), rand(-90, -20), { h: 200, life: 0.8, k: 1, s: 2, drag: 1, grav: 300, tur: 0 }); this.drag = null; } }
    }
    this.ripples = this.ripples.filter((p) => G.t - p.t < 2);
    // aller chercher une orange qu'on a désignée
    if (this.goal && this.step === 'catch') { const o = this.goal; if (o.state !== 'roll' && o.state !== 'rest') this.goal = null; else { this.hx = clamp(o.x + (o.x > h.x ? -30 : 30), 230, WALL - 20); if (Math.abs(o.x - h.x) < 44) this.catch(o); } }
    // marcher
    const dx = this.hx - h.x; const sp = this.step === 'walk' ? 100 : this.step === 'catch' ? 220 : 115; const mv = clamp(dx * 4, -sp, sp); h.x += mv * dt;
    const walking = Math.abs(mv) > 6; h.gait = lerp(h.gait || 0, walking ? clamp(Math.abs(mv) / 70, 0.6, 1.3) : 0, 1 - Math.exp(-dt * 8)); if (walking) { h.gph = (h.gph || 0) + dt * (5 + Math.abs(mv) / 30); if (this.step !== 'fish') h.flip = mv > 0 && this.step === 'catch' ? 1 : -1; }
    h.y = lerp(h.y, this.heroY(h.x), 1 - Math.exp(-dt * 14));
    // la pose
    const held = this.fr.filter((o) => o.state === 'held').length;
    const reach = clamp(1 - (G.t - this.reachT) / 0.35, 0, 1);
    if (this.step === 'fish') { h.blend('stand', 'crouch', 1); const sl = this.fr.find((o) => o.slip); if (this.drag && sl) { h.grab('b', sl.x, sl.y - 2, 1); h.setHand('b', 'grip'); } else { h.grab('b', null); h.setHand('b', 'relax'); } }
    else if (this.step === 'eat' || this.step === 'done') { h.blend('stand', 'eat', Math.max(0, Math.sin((G.t - (this.eatT || 0)) * 1.4)) * 0.9); h.mouth = Math.max(0, Math.sin((G.t - (this.eatT || 0)) * 9)) * 0.25 * (G.t - (this.eatT || 0) < 4 ? 1 : 0); h.grab('b', null); }
    else if (held > 0 || this.step === 'give' || this.step === 'carry') { h.blend('stand', 'carry', 1); h.setHand('a', 'hold'); h.setHand('b', 'hold'); h.grab('b', reach > 0 ? this.reachTo.x : null, reach > 0 ? this.reachTo.y : 0, reach); }
    else if (this.step === 'catch') { h.blend('stand', 'catchF', 1); h.setHand('a', 'open'); h.setHand('b', 'open'); h.grab('b', reach > 0 ? this.reachTo.x : null, reach > 0 ? this.reachTo.y : 0, reach); }
    else { h.blend('stand', 'stand', 0); }
    if (this.mine && this.step !== 'peel') { h.grab('b', null); }
    if (this.step === 'catch') { let near = null, nd = 1e9; for (const o of this.fr) if (o.state === 'roll' || o.state === 'rest') { const d = Math.abs(o.x - h.x); if (d < nd) { nd = d; near = o; } } if (near && this.hint?.key === 'catch') { this.hint.x = near.x; this.hint.y = near.y; } if (near) h.lookX = lerp(h.lookX, clamp((h.x - near.x) / 90, -0.8, 1), 1 - Math.exp(-dt * 5)); }
    h.update(dt);
    // Mme Rose
    r.blink = Math.max(0, r.blink - dt * 7); if (Math.random() < dt * 0.25) r.blink = 1; r.hop = Math.max(0, r.hop - dt * 4); r.ph += dt * 1.2;
    if (this.roseGo) { r.dir = -1; r.x -= dt * 22; r.run = 0.5; r.ph += dt * 4; } else r.run = 0;
    // ses mains : la canne dans la main arrière ; dans l'autre, l'anse du panier (sauf quand il est posé à ses pieds)
    const tr = this.rip ? G.t - this.rip : 99; r.lean = tr < 6 ? 0.15 * Math.exp(-tr * 1.5) * (1 + 0.35 * Math.sin(tr * 8)) * smooth(0, 0.12, tr) : 0;
    if (r.wave) { const u = G.t - r.wave; r.hb = [16, -64 + Math.sin(u * 10) * 4]; }
    else if (r.offer) r.hb = [25, -45]; // paume ouverte, bras tendu
    else if (r.down) r.hb = [10, -25];
    else if (tr < 6) { const e = Math.exp(-tr * 0.8); r.hb = [17 + 5 * e + Math.sin(tr * 13) * 2.2 * e, -37 - 3 * e - Math.sin(tr * 7) * 2 * e]; } // elle se rattrape, tente de redresser le panier
    else if (this.step === 'give') r.hb = [20, -41]; // elle le tend vers lui
    else r.hb = [15, -37];
    // le panier se balance au bout de son bras (pendule amorti, poussé par les mouvements de la main) ; il penche quand elle trébuche
    const hw = this.roseHandW(); const K = r.bk || (r.bk = { th: 0, w: 0, x: hw.x, vx: 0, dip: 0, dv: 0 });
    if (dt > 1e-4) { const vx = (hw.x - K.x) / dt; const ax = clamp((vx - K.vx) / dt, -3000, 3000); K.vx = vx; K.x = hw.x;
      const tilt = tr < 6 ? 0.95 * (1 - smooth(4.6, 5.9, tr)) * (0.82 + 0.18 * Math.sin(tr * 6)) * smooth(0, 0.3, tr) : 0;
      const acc = -30 * Math.sin(K.th) - 3.4 * K.w - (ax / 36) * Math.cos(K.th) + (tilt > 0.01 ? 55 * (tilt - K.th) : 0) + Math.sin(r.ph * 2) * 7 * r.run;
      K.w += acc * dt; K.th = clamp(K.th + K.w * dt, -1.1, 1.2); K.dv += (-150 * K.dip - 13 * K.dv) * dt; K.dip = clamp(K.dip + K.dv * dt, -4, 5);
      // son petit sac à main, lui, suit ses pas et ses sursauts
      r.pw += (-38 * r.pth - 3 * r.pw + Math.cos(r.ph * 2) * 9 * r.run + (r.lean - (r.leanL ?? 0)) / dt * 2.5) * dt; r.pth = clamp(r.pth + r.pw * dt, -0.8, 0.8); r.leanL = r.lean; }
    r.downK = clamp(r.downK + (r.down ? dt : -dt) / 0.5, 0, 1);
    if (Math.random() < dt0 * 0.4) audio.bird(rand(-0.6, 0.6), rand(0.95, 1.2));
    // caméra : elle suit ce qui roule, puis se pose sur eux deux
    let cx = h.x; if (this.step === 'walk') cx = h.x - 120; else if (this.step === 'catch') { const roll = this.fr.filter((o) => o.state === 'roll'); const xs = [h.x, ...roll.map((o) => o.x), ...(this.rip && G.t - this.rip < 3 ? [r.x + 10] : [])]; cx = clamp((Math.min(...xs) + Math.max(...xs)) / 2, 200, 372); } else if (this.step === 'fish') cx = 340; else cx = (h.x + r.x) / 2 + 40;
    const cz = this.step === 'give' ? 1.3 : 1.2; G.camT = { x: clamp(cx, 160, 372), y: this.step === 'give' ? 500 : 478, z: cz }; G.camK = 1.4;
    const v = view(); this.nextFlock -= dt; if (this.nextFlock < 0 && !this.flock) { this.flock = Array.from({ length: 5 }, (_, i) => ({ x: v.x1 + 30 + i * 22, y: 170 + (i % 2) * 12 + i * 5, ph: rand(TAU) })); this.nextFlock = rand(14, 22); }
    if (this.flock) { for (const f of this.flock) { f.x -= 40 * dt; f.ph += dt * 9; } if (this.flock.every((f) => f.x < v.x0 - 40)) this.flock = null; }
  }
  // ---------- gros plan : éplucher ----------
  get O() { return { x: 200, y: 448, R: 84 }; }
  get CAM() { return { x: 200, y: 452, z: 1.38 }; }
  /** Rotation du fruit (radians) : le doigt fait tourner l'orange, le pouce reste au même endroit et soulève l'écorce. */
  get Th() { return this.peelK * TURNS * TAU; }
  /** Là où l'écorce quitte le fruit : les deux bords de la bande, son milieu, et le point pincé par le pouce. */
  peelRoot() {
    const O = this.O; const Th = this.Th + (this.rock || 0); const k = this.peelK;
    const lo = oEdge(Th, k, PSI_C), hi = oEdge(Th, k, PSI_C + 0.0001); const L = oProj(O, lo, PSI_C), H = oProj(O, Math.min(hi, lo - 0.02), PSI_C);
    const mx = (L.x + H.x) / 2, my = (L.y + H.y) / 2; const nx = mx - O.x, ny = my - O.y, nl = Math.hypot(nx, ny) || 1;
    /* le pouce tire la bande vers l'extérieur et un peu vers le bas */
    const tug = this.tug || 0; const lc = (lo + Math.min(hi, lo - 0.02)) / 2; const pin = { x: Math.max(mx + (nx / nl) * (20 + tug * 6) + 8, O.x + O.R * (lc < 0 ? 0.94 : 0.94 * Math.cos(lc)) + tug * 5), y: Math.max(my + (ny / nl) * (14 + tug * 4) + 12, O.y - O.R * 0.5) };
    return { lo: L, hi: H, m: { x: mx, y: my }, pin, n: { x: nx / nl, y: ny / nl } };
  }
  updatePeel(dt) {
    const O = this.O; const t = G.t;
    this.tug = Math.max(0, (this.tug || 0) - dt * 3);
    /* invitation : le fruit oscille à peine dans la main, comme s'il demandait qu'on le tourne */
    const nud = this.peelK < 0.02 && !this.peelDone ? Math.max(G.nudge || 0, clamp((G.idle - 1.2) / 2, 0, 1) * 0.5) : 0; this.nudK = lerp(this.nudK || 0, nud, 1 - Math.exp(-dt * 3));
    this.rock = Math.sin(t * 2.2) * 0.07 * this.nudK;
    const R0 = this.peelRoot(); const A = R0.pin; const FLOOR = O.y + O.R + 420; /* sous le cadre : elle tombe hors champ */
    // la spirale d'écorce : une chaîne souple pincée entre le pouce et l'index
    const want = this.peelDone ? this.chain.length : 2 + Math.floor(this.peelK * 44);
    while (this.chain.length < want) { const last = this.chain[this.chain.length - 1]; this.chain.push({ x: last ? last.x : A.x, y: last ? last.y : A.y, px: last ? last.x : A.x, py: last ? last.y : A.y }); }
    const C = this.chain; if (!C.length) return;
    if (!this.peelDone) { const e = C[C.length - 1]; e.x = A.x; e.y = A.y; e.px = A.x; e.py = A.y; }
    const free = this.peelDone ? C.length : C.length - 1; const g = 900 * dt * dt;
    for (let i = 0; i < free; i++) { const p = C[i]; const damp = this.peelDone ? 0.992 : 0.975; const vx = (p.x - p.px) * damp, vy = (p.y - p.py) * damp; p.px = p.x; p.py = p.y; p.x += vx + Math.sin(t * 1.3 + i * 0.3) * 0.03; p.y += vy + g; }
    for (let it = 0; it < 6; it++) {
      for (let i = 0; i < C.length - 1; i++) { const a = C[i], b = C[i + 1]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.hypot(dx, dy) || 1; const df = (d - 6) / d; const fixB = !this.peelDone && i + 1 === C.length - 1;
        if (fixB) { a.x += dx * df; a.y += dy * df; } else { a.x += dx * df * 0.5; a.y += dy * df * 0.5; b.x -= dx * df * 0.5; b.y -= dy * df * 0.5; } }
      for (const p of C) { if (this.split <= 0) { const d = dist(p.x, p.y, O.x, O.y); if (d < O.R + 4) { p.x = O.x + ((p.x - O.x) / d) * (O.R + 4); p.y = O.y + ((p.y - O.y) / d) * (O.R + 4); } }
        /* tombée : elle se pose en petit tas au creux des genoux, avec un léger rebond */
        if (p.y > FLOOR) { const vy = p.y - p.py; p.y = FLOOR; p.py = FLOOR + vy * 0.35; p.px = p.x - (p.x - p.px) * 0.6; } } }
    if (this.peelDone) { this.spin = (this.spin || 0) + dt * 2.4 * clamp(1 - (G.t - this.doneT) / 1.6, 0, 1);
      const low = C.reduce((m, p) => Math.max(m, p.y), 0); if (!this.landed && low >= view().y1 + 10) { this.landed = true; audio.thock(110, 0.08); audio.hiss({ f: 900, q: 0.8, a: 0.04, dec: 0.12 }); haptic('tick'); } }
    if (this.split > 0 && this.split < 1) this.split = Math.min(1, this.split + dt * 1.2);
    this.handK = lerp(this.handK || 0, this.peelDone ? 1 : 0, 1 - Math.exp(-dt * 3.2));
  }
  drawClose(ctx) {
    const v = view(); const t = G.t; const O = this.O;
    const g = ctx.createLinearGradient(0, v.y0, 0, v.y1); g.addColorStop(0, '#262862'); g.addColorStop(0.5, '#5a4a88'); g.addColorStop(0.75, '#8a5a7e'); g.addColorStop(1, '#2a2048'); ctx.fillStyle = g; ctx.fillRect(v.x0 - 10, v.y0 - 10, v.x1 - v.x0 + 20, v.y1 - v.y0 + 20);
    this.bokeh(ctx, t);
    const st = this.ost || (this.ost = orangeData()); st.Th = this.Th + (this.rock || 0); st.k = this.peelK; st.done = this.peelDone;
    const R0 = this.peelRoot(); const hk = easeInOut(this.handK || 0); const sp = this.split > 0 ? easeOut(this.split) : 0;
    // l'avant-bras qui épluche passe derrière ; la main gauche porte le fruit dans sa paume
    const lw = { x: O.x - O.R * (0.98 + 0.08 * (this.handK || 0)) - sp * 6, y: O.y + O.R * 0.86 + sp * 4 };
    const pinchW = this.pinchWrist(R0.pin); const bowlW = { x: O.x + O.R * 1.06 + sp * 6, y: O.y + O.R * 0.86 + sp * 4 };
    const rw = { x: lerp(pinchW.x, bowlW.x, hk), y: lerp(pinchW.y, bowlW.y, hk) };
    /* ruban d'écorce : la partie qui pend derrière la main droite */
    if (this.split <= 0 || this.chain.length) this.drawStrip(ctx, R0, true);
    if (this.split <= 0) {
      drawBigOrange(ctx, O, st);
      if (!this.peelDone) this.drawRootBand(ctx, R0);
    } else this.drawSegments(ctx, sp);
    // main gauche : paume vers le haut, le fruit posé dedans, les doigts remontent devant
    /* les doigts repliés contre l'écorce tiennent le fruit par en dessous ; une fois ouvert, la paume se tend en coupe */
    foreArm(ctx, lw.x - 4 * (1 - hk), lw.y + 6 * (1 - hk), [-96, 150], { w0: 66, w1: 44, pose: hk > 0.5 ? 'bowl' : 'hold', hand: lerp(60, 52, hk), seed: 882, bend: lerp(0.5, 0.42, hk) - sp * 0.1, out: -36 });
    // main droite : pince l'écorce entre pouce et index, puis vient en coupe sous le fruit ouvert
    const ang = lerp(-0.15, -0.42 + sp * 0.1, hk); const pose = hk > 0.5 ? 'bowl' : 'pinch';
    foreArm(ctx, rw.x, rw.y, [lerp(70, 96, hk), 150], { w0: 66, w1: 44, pose, hand: 52, seed: 883, bend: ang, flip: true, out: 36 });
    if (this.split <= 0 && !this.peelDone) this.drawStrip(ctx, R0, false);
    if (this.peelDone && this.split <= 0) this.drawStrip(ctx, R0, false);
    // invitation : un petit éclat qui fait le tour du fruit dans le sens du geste
    if (this.nudK > 0.02) { for (let i = 0; i < 3; i++) { const a = -t * 2.4 - i * 0.22; const x = O.x + Math.cos(a) * (O.R + 16), y = O.y + Math.sin(a) * (O.R + 16) * 0.92; ctx.globalAlpha = this.nudK * (1 - i * 0.3) * 0.9; ctx.fillStyle = '#fff1d0'; ctx.beginPath(); ctx.arc(x, y, 2.6 - i * 0.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    // la main de Mme Rose entre par la gauche, prend le quartier du haut et repart avec
    if (this.share > 0 && this.seg0) { const v2 = view(); const S0 = this.seg0; const u = this.share < 0.5 ? easeInOut(this.share * 2) : 1 - easeInOut((this.share - 0.5) * 2);
      const mxs = S0.x, mys = S0.y; const ox = v2.x0 - 40, oy = mys + 90; const hx = lerp(ox, mxs - 18, u), hy2 = lerp(oy, mys + 12, u);
      if (this.share > 0.5) { ctx.save(); ctx.translate(hx + 18, hy2 - 10); ctx.rotate(S0.a + PI / 2 - (1 - u) * 0.8); drawSeg(ctx, O.R * 0.8, O.R * 0.34, 40); ctx.restore(); }
      foreArm(ctx, hx, hy2, [-118, 86], { rose: true, w0: 58, w1: 34, pose: 'pinch', hand: 34, seed: 880, bend: -0.1, sag: 10 }); }
  }
  /** Poignet de la main droite pour que la pince (pouce et index) tombe sur le point d'épluchage. */
  pinchWrist(pin) { const a = -2.2; const s = 52; return { x: pin.x - Math.cos(a) * s * 1.18 + Math.sin(a) * s * 0.18, y: pin.y - Math.sin(a) * s * 1.18 - Math.cos(a) * s * 0.18 }; }
  /** La bande qui se décolle : des deux bords de l'entaille jusqu'au pouce (face blanche dessous, peau dessus). */
  drawRootBand(ctx, R0) {
    if (this.peelK < 0.004) return; const C = this.chain; const n = C.length; if (n < 2) return;
    const P = R0.pin; const q = C[n - 2]; const tx = P.x - q.x, ty = P.y - q.y, tl = Math.hypot(tx, ty) || 1; const w = 11; const ex = (-ty / tl) * w, ey = (tx / tl) * w;
    const a = R0.hi, b = R0.lo; const c1 = { x: P.x + ex, y: P.y + ey }, c2 = { x: P.x - ex, y: P.y - ey };
    const top = c1.y < c2.y ? c1 : c2, bot = c1.y < c2.y ? c2 : c1;
    const d = `M${N(a.x)} ${N(a.y)} Q${N((a.x + top.x) / 2 + 6)} ${N((a.y + top.y) / 2 - 4)} ${N(top.x)} ${N(top.y)} L${N(bot.x)} ${N(bot.y)} Q${N((b.x + bot.x) / 2 + 2)} ${N((b.y + bot.y) / 2 + 6)} ${N(b.x)} ${N(b.y)} Z`;
    fill(ctx, d, '#fde9cf', 1, 61, 0.3); const pa = new Path2D(d); ctx.save(); ctx.clip(pa); const gg = ctx.createLinearGradient(a.x, a.y, P.x, P.y); gg.addColorStop(0, 'rgba(244,140,52,0.0)'); gg.addColorStop(0.55, 'rgba(244,140,52,0.55)'); gg.addColorStop(1, 'rgba(240,128,44,0.95)'); ctx.fillStyle = gg; ctx.fillRect(Math.min(a.x, b.x, P.x) - 20, Math.min(a.y, b.y, P.y) - 20, 80, 80); ctx.restore();
    stroke(ctx, d, { w: 1.6, double: false, halo: 0.8, seed: 61 });
  }
  /** Le ruban d'écorce en spirale : un ressort plat qui s'enroule (peau orange devant, face blanche derrière). */
  drawStrip(ctx, R0, back) {
    const C0 = this.chain; const n = C0.length; if (n < 2) return;
    const spin = (this.spin || 0) + G.t * 0.35; const W = 14; const rc = 12;
    const S = []; const sub = 4;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sub; j++) { const u = j / sub; const a = C0[i], b = C0[i + 1]; S.push({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), i: i + u }); }
    S.push({ x: C0[n - 1].x, y: C0[n - 1].y, i: n - 1 });
    const m = S.length; const Q = [];
    for (let k = 0; k < m; k++) { const p = S[k]; const o = S[Math.max(0, k - 1)], q = S[Math.min(m - 1, k + 1)]; let tx = q.x - o.x, ty = q.y - o.y; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const root = this.peelDone ? 1 : smooth(0, 4, n - 1 - p.i); const tip = smooth(0, 2.5, p.i); const ph = p.i * 1.85 + spin; const off = Math.sin(ph) * rc * root * (0.75 + 0.25 * tip);
      const cx = p.x - ty * off, cy = p.y + tx * off; const face = Math.cos(ph) * root + (1 - root); const w = W * (0.55 + 0.45 * tip) * (0.82 + 0.18 * Math.abs(face));
      Q.push({ ax: cx + tx * w * 0.5 * root - ty * w * (1 - root) * 0.5, ay: cy + ty * w * 0.5 * root + tx * w * (1 - root) * 0.5, bx: cx - tx * w * 0.5 * root + ty * w * (1 - root) * 0.5, by: cy - ty * w * 0.5 * root - tx * w * (1 - root) * 0.5, face }); }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (let k = 0; k < m - 1; k++) { const A = Q[k], B = Q[k + 1]; const f = (A.face + B.face) / 2; if ((f < 0) !== back) continue;
      ctx.beginPath(); ctx.moveTo(A.ax, A.ay); ctx.lineTo(B.ax, B.ay); ctx.lineTo(B.bx, B.by); ctx.lineTo(A.bx, A.by); ctx.closePath();
      if (f >= 0) { const l = 52 + 12 * f; ctx.fillStyle = `hsl(27,92%,${l}%)`; } else ctx.fillStyle = `hsl(36,70%,${84 + f * 8}%)`;
      ctx.fill(); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.strokeStyle = f >= 0 ? 'rgba(255,236,200,0.75)' : 'rgba(205,150,100,0.55)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(A.ax, A.ay); ctx.lineTo(B.ax, B.ay); ctx.moveTo(A.bx, A.by); ctx.lineTo(B.bx, B.by); ctx.stroke();
      if (f > 0.25 && k % 3 === 0) { ctx.fillStyle = 'rgba(150,60,20,0.35)'; ctx.beginPath(); ctx.arc((A.ax + B.bx) / 2, (A.ay + B.by) / 2, 0.9, 0, TAU); ctx.fill(); } }
    if (!back) { const e = Q[0]; ctx.strokeStyle = 'rgba(255,238,205,0.8)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(e.ax, e.ay); ctx.lineTo(e.bx, e.by); ctx.stroke(); }
  }
  /** L'orange ouverte : les quartiers s'écartent en fleur au creux des deux mains. */
  drawSegments(ctx, s) {
    const O = this.O; const n = 10; const cy = O.y + 6;
    // le cœur (la colonne blanche) au centre
    ctx.globalAlpha = 0.55 * (1 - s * 0.5); fill(ctx, [blob(O.x, cy, 7, 6, 3, 0.25, 12)], '#f6dcc0', 1, 3, 0.3); ctx.globalAlpha = 1;
    for (let i = 0; i < n; i++) { if (i === 0 && this.share > 0.5) continue; const a = (i / n) * TAU - PI / 2; const off = 6 + s * 22; const x = O.x + Math.cos(a) * off, y = cy + Math.sin(a) * off * 0.9;
      if (i === 0) this.seg0 = { x: x + Math.cos(a) * O.R * 0.4, y: y + Math.sin(a) * O.R * 0.4, a };
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + PI / 2 + Math.sin(G.t * 1.2 + i) * 0.02 * s); drawSeg(ctx, O.R * (0.74 + 0.04 * Math.sin(i * 2.3)), O.R * 0.33, 40 + i); ctx.restore(); }
  }
  /** La rue, floue derrière : fenêtres et lampadaires en taches de lumière, la silhouette de Mme Rose. */
  bokeh(ctx, t) {
    if (!this.bk) { const R = seeded(31); this.bk = Array.from({ length: 22 }, () => ({ x: -20 + R() * 440, y: 60 + R() * 520, r: 14 + R() * 34, h: [38, 30, 44, 340, 20][Math.floor(R() * 5)], a: 0.08 + R() * 0.14, ph: R() * TAU })); }
    for (const b of this.bk) { const g = ctx.createRadialGradient(b.x, b.y, b.r * 0.6, b.x, b.y, b.r); const a = b.a * (0.8 + 0.2 * Math.sin(t * 0.6 + b.ph)) * (0.6 + 0.4 * G.warm); g.addColorStop(0, hsl(b.h, 72, a, 80)); g.addColorStop(0.85, hsl(b.h, 72, a * 1.3, 80)); g.addColorStop(1, hsl(b.h, 72, 0, 80)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill(); }
    // elle, floue, à gauche
    const g2 = ctx.createRadialGradient(10, 520, 10, 10, 560, 150); g2.addColorStop(0, 'rgba(165,102,138,0.55)'); g2.addColorStop(1, 'rgba(165,102,138,0)'); ctx.fillStyle = g2; ctx.fillRect(-140, 380, 300, 340);
    const g3 = ctx.createRadialGradient(18, 360, 4, 18, 360, 70); g3.addColorStop(0, 'rgba(240,205,182,0.5)'); g3.addColorStop(1, 'rgba(240,205,182,0)'); ctx.fillStyle = g3; ctx.fillRect(-60, 280, 160, 160);
  }
  draw(ctx) {
    if (this.close) { this.drawClose(ctx); return; }
    const v = view(); const t = G.t; const h = this.hero; const r = this.rose;
    skyFill(ctx, v.y0 - 10, 640, [[0, '#28286a'], [0.4, '#5c4f92'], [0.75, '#d98d88'], [1, '#f6c98e']]); clouds(ctx, this.cloudL, t);
    if (this.flock) for (const f of this.flock) bird(ctx, f.x, f.y, 0.75, f.ph);
    // la ville au loin, plus lente
    ctx.save(); ctx.translate(G.cam.x * 0.45 - 120, 0); const far = 'M-300 600 L-300 420 L-250 420 L-250 396 L-210 380 L-170 396 L-170 410 L-110 410 L-110 376 L-80 360 L-50 376 L-50 430 L20 430 L20 392 L80 372 L140 392 L140 420 L200 420 L200 380 L232 380 L232 400 L300 400 L330 376 L360 400 L420 400 L420 370 L470 370 L470 410 L540 410 L540 384 L600 384 L600 430 L760 430 L760 600 Z';
    fill(ctx, far, '#3a3270', 1, 890, 0.4); stroke(ctx, far, { w: 1, a: 0.3, double: false, seed: 890 }); ctx.restore();
    // façades le long de la pente
    for (const b of this.bld) { if (b.x1 < v.x0 - 30 || b.x > v.x1 + 30) continue; this.drawBuilding(ctx, b, t); }
    this.drawShop(ctx, t);
    // la rue : chaussée en pente, marches, rampe
    let d = `M${N(v.x0 - 20)} ${N(gy(v.x0 - 20))}`; for (const [x, y] of ST) if (x > v.x0 - 20 && x < v.x1 + 20) d += ` L${x} ${y}`; d += ` L${N(v.x1 + 20)} ${N(gy(v.x1 + 20))}`;
    const sd = d + ` L${N(v.x1 + 20)} ${N(v.y1 + 10)} L${N(v.x0 - 20)} ${N(v.y1 + 10)} Z`; const gr = ctx.createLinearGradient(0, 560, 0, v.y1); gr.addColorStop(0, '#2e2c62'); gr.addColorStop(1, '#141338'); ctx.fillStyle = gr; fill(ctx, sd, '#24235a', 1, 891, 0.5); wash(ctx, sd, 'peche', 0.12);
    stroke(ctx, d, { w: 1.6, seed: 891 }); stroke(ctx, 'M128 576 L128 590 M158 590 L158 604 M188 604 L188 618 M96 586 L218 630', { w: 1, a: 0.4, double: false, seed: 892 });
    stroke(ctx, 'M120 540 L120 574 M143 551 L143 576 M166 562 L166 590 M189 573 L189 604 M210 584 L210 618 M118 542 L212 586 M120 556 L210 600', { w: 1.2, seed: 893 });
    let cb = ''; for (let i = 0; i < 26; i++) { const x = -100 + i * 26 + (i % 3) * 5; const y = gy(x) + 14 + (i % 4) * 9; cb += `M${x} ${N(y)} q8 -2 16 0 `; } stroke(ctx, cb, { w: 0.8, a: 0.2, double: false, halo: 0 });
    if (!this.cob) { let c = ''; let k2 = ''; for (let r = 0; r < 9; r++) for (let x = -200 + (r % 2) * 11; x < 820; x += 22) { const y = gy(x) + 30 + r * 20 + r * r * 1.2; const w = 16 + r * 1.5; c += `M${N(x)} ${N(y)} q${N(w / 2)} ${N(-4 - r * 0.3)} ${N(w)} 0 `; } for (let x = -200; x < 820; x += 40) k2 += `M${x} ${N(gy(x) + 22)} L${x + 40} ${N(gy(x + 40) + 22)} `; this.cob = c; this.curb = k2; }
    stroke(ctx, this.cob, { w: 0.8, a: 0.26, double: false, halo: 0, seed: 899 }); stroke(ctx, this.curb, { w: 1.2, a: 0.55, double: false, seed: 898 });
    this.drawCat(ctx, t);
    // pavés mouillés : flaques de lumière sous les lampadaires, reflets des fenêtres
    for (const x of [262, 512]) { const g0 = gy(x); const g = ctx.createRadialGradient(x, g0 + 8, 2, x, g0 + 8, 90); g.addColorStop(0, `rgba(246,200,130,${0.22 + 0.16 * G.warm})`); g.addColorStop(1, 'rgba(246,200,130,0)'); ctx.fillStyle = g; ctx.save(); ctx.translate(x, g0 + 8); ctx.scale(1, 0.32); ctx.translate(-x, -(g0 + 8)); ctx.fillRect(x - 90, g0 - 82, 180, 180); ctx.restore(); }
    for (const b of this.bld) for (const w of b.wins) { if (!w.lit || w.y < b.top + 60) continue; const g0 = gy(w.x + 8); if (w.y + 120 < g0 - 200) continue; ctx.globalAlpha = 0.08 + 0.08 * G.warm; ctx.fillStyle = '#f3c27c'; for (let i = 0; i < 4; i++) { const yy = g0 + 10 + i * 9; ctx.fillRect(w.x + 3 + Math.sin(t * 2 + i + w.ph) * 1.5, yy, 10 - i * 2, 3); } } ctx.globalAlpha = 1;
    // lampadaires allumés
    lampPost(ctx, 250, gy(250), 140, 894); lampPost(ctx, 500, gy(500), 150, 895);
    // le banc et la flaque dessous
    const by = gy((BENCH.x0 + BENCH.x1) / 2); ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#4a5a9a'; ctx.beginPath(); ctx.ellipse(PUD, gy(PUD) + 1, 34, 5, Math.atan(slopeAt(PUD)), 0, TAU); ctx.fill(); ctx.restore();
    for (const p of this.ripples) { const u = (t - p.t) / 2; ctx.globalAlpha = 0.5 * (1 - u); ctx.strokeStyle = '#cfe0ff'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(p.x, gy(p.x) + 1, 4 + u * 28, 1 + u * 4, Math.atan(slopeAt(p.x)), 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    obj(ctx, `M${BENCH.x0} ${N(gy(BENCH.x0) - 26)} L${BENCH.x1} ${N(gy(BENCH.x1) - 26)} L${BENCH.x1} ${N(gy(BENCH.x1) - 20)} L${BENCH.x0} ${N(gy(BENCH.x0) - 20)} Z M${BENCH.x0 + 6} ${N(gy(BENCH.x0 + 6) - 20)} L${BENCH.x0 + 6} ${N(gy(BENCH.x0 + 6))} M${BENCH.x1 - 6} ${N(gy(BENCH.x1 - 6) - 20)} L${BENCH.x1 - 6} ${N(gy(BENCH.x1 - 6))} M${BENCH.x0} ${N(gy(BENCH.x0) - 48)} L${BENCH.x1} ${N(gy(BENCH.x1) - 48)} L${BENCH.x1} ${N(gy(BENCH.x1) - 42)} L${BENCH.x0} ${N(gy(BENCH.x0) - 42)} Z M${BENCH.x0 + 8} ${N(gy(BENCH.x0) - 42)} L${BENCH.x0 + 8} ${N(gy(BENCH.x0) - 26)} M${BENCH.x1 - 8} ${N(gy(BENCH.x1) - 42)} L${BENCH.x1 - 8} ${N(gy(BENCH.x1) - 26)}`, { w: 1.3, seed: 896, wash: 'peche', wa: 0.3 });
    void by;
    // un pot de fleurs au pied du mur
    for (const [x, s] of [[520, 1], [296, 0.8]]) { const g0 = gy(x); obj(ctx, `M${x - 10 * s} ${N(g0)} L${x - 12 * s} ${N(g0 - 18 * s)} L${x + 12 * s} ${N(g0 - 18 * s)} L${x + 10 * s} ${N(g0)} Z`, { w: 1.2, seed: 897, fill: '#5a3a4a', wash: 'peche', wa: 0.4 }); for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i - 2.5) * 0.35 + Math.sin(t * 1.2 + i) * 0.05; const fx = x + Math.cos(a) * 20 * s, fy = g0 - 18 * s + Math.sin(a) * 20 * s; stroke(ctx, `M${x} ${N(g0 - 18 * s)} Q${N(x + Math.cos(a) * 10 * s)} ${N(g0 - 26 * s)} ${N(fx)} ${N(fy)}`, { w: 0.9, a: 0.7, double: false, halo: 0 }); ctx.globalAlpha = 0.4 + 0.5 * (G.color.rose ?? 1); ctx.fillStyle = hsl([348, 44, 290][i % 3], 78, 1, 72); ctx.beginPath(); ctx.arc(fx, fy, 3 * s, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } }
    // ombres
    ctx.fillStyle = 'rgba(5,8,30,0.32)'; for (const [x, w] of [[h.x, 30], [r.x, 24]]) { ctx.beginPath(); ctx.ellipse(x, gy(x) + 2, w, 4.5, Math.atan(slopeAt(x)), 0, TAU); ctx.fill(); }
    // Mme Rose, sa canne, son petit sac à main, et son panier d'osier (dessiné entre son corps et sa main, qui tient l'anse)
    const rl = (r.lean || 0) * r.dir; if (rl) { const g0 = gy(r.x); ctx.save(); ctx.translate(r.x, g0); ctx.rotate(rl); ctx.translate(-r.x, -g0); }
    drawFolk(ctx, { x: r.x, y: gy(r.x) - r.hop * 3, s: 1.08, dir: r.dir, kind: 'rose', ph: r.ph, run: r.run, smile: r.smile + (this.talkM || 0) * 0.25, blink: r.blink, mouth: Math.max(r.mouth, (this.talkM || 0) * (0.22 + 0.22 * Math.sin(G.t * 13) + 0.1 * Math.sin(G.t * 7.3))), look: r.look, ha: [-17, -25], hb: r.hb || [15, -37], caneA: true, gripB: !r.down && !r.offer && !r.wave, purse: r.pth, under: () => this.drawBasket(ctx), breath: Math.sin(t * 1.5) * 0.5 });
    if (rl) ctx.restore();
    if (r.offer) { const p = this.offerPos(); drawOrange(ctx, p.x, p.y, 8.2, { seed: 70 }); }
    // lui, les oranges dans les bras
    const held = this.fr.filter((o) => o.state === 'held');
    h.draw(ctx, () => { for (const o of held) drawOrange(ctx, o.x, o.y, o.r, o); if (this.mine && this.step !== 'eat') { const p = h.hand('b'); drawOrange(ctx, p.x, p.y - 4, 8.2, { seed: 70 }); } });
    // les oranges libres
    for (const o of this.fr) if (o.state !== 'held' && o.state !== 'bag' && o.state !== 'given' && !(o.state === 'toBag' && o.inB)) { if (o.state === 'trap' || o.state === 'fish') { ctx.save(); drawOrange(ctx, o.x, o.y, o.r, o); ctx.restore(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#4a5a9a'; ctx.fillRect(o.x - o.r - 2, o.y + o.r * 0.4, o.r * 2 + 4, o.r); ctx.globalAlpha = 1; } else drawOrange(ctx, o.x, o.y, o.r, o); }
    if (this.step === 'eat') { const p = h.hand('b'); const u = G.t - (this.eatT || 0); if (u < 3.6) { ctx.fillStyle = '#f6a64c'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 3, 3.6, 6, 0.4, 0, TAU); ctx.fill(); } }
    this.petals.draw(ctx, 0.35 + 0.5 * (G.color.rose ?? 1)); this.fore(ctx, t);
  }
  /** Premier plan : une rambarde de fer, des pots de géraniums, une glycine qui pend d'en haut. */
  fore(ctx, t) {
    const v = view(); const y = v.ys - 26; const x0 = v.x0 - 20, x1 = v.x1 + 20;
    const wall = `M${N(x0)} ${N(v.y1 + 10)} L${N(x0)} ${N(y)} L${N(x1)} ${N(y - 8)} L${N(x1)} ${N(v.y1 + 10)} Z`; fill(ctx, wall, '#1a1840', 1, 960, 0.6); wash(ctx, wall, 'peche', 0.1); stroke(ctx, `M${N(x0)} ${N(y)} L${N(x1)} ${N(y - 8)}`, { w: 1.5, seed: 960 });
    let rail = `M${N(x0)} ${N(y - 54)} L${N(x1)} ${N(y - 62)} `; for (let x = Math.floor(x0 / 22) * 22; x < x1; x += 22) { const yt = y - 54 - ((x - x0) / (x1 - x0)) * 8, yb = y - ((x - x0) / (x1 - x0)) * 8; rail += `M${N(x)} ${N(yt)} L${N(x)} ${N(yb)} M${N(x + 11)} ${N(yt + 14)} q4 -6 0 -10 q-4 4 0 10 `; } stroke(ctx, rail, { w: 1.3, a: 0.9, seed: 961 });
    for (const [px, ps] of [[x0 + 50, 1.1], [x1 - 70, 1.3]]) { const py = y - ((px - x0) / (x1 - x0)) * 8; obj(ctx, `M${N(px - 18 * ps)} ${N(py)} L${N(px - 22 * ps)} ${N(py - 26 * ps)} L${N(px + 22 * ps)} ${N(py - 26 * ps)} L${N(px + 18 * ps)} ${N(py)} Z`, { w: 1.3, seed: 962, fill: '#7a3e3a', wash: 'peche', wa: 0.4 });
      for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * 0.32 + Math.sin(t * 1.1 + i) * 0.05; const L = (22 + (i % 3) * 8) * ps; const fx = px + Math.cos(a) * L, fy = py - 26 * ps + Math.sin(a) * L; stroke(ctx, `M${N(px)} ${N(py - 26 * ps)} Q${N(px + Math.cos(a) * L * 0.5)} ${N(py - 26 * ps - L * 0.6)} ${N(fx)} ${N(fy)}`, { w: 1, a: 0.8, double: false, halo: 0.3 });
        ctx.fillStyle = hsl(122, 42, 0.8, 40); ctx.beginPath(); ctx.ellipse((px + fx) / 2, (py - 26 * ps + fy) / 2, 5 * ps, 3 * ps, a, 0, TAU); ctx.fill();
        if (i % 2 === 0) { ctx.globalAlpha = 0.5 + 0.5 * (G.color.rose ?? 1); ctx.fillStyle = hsl(352, 74, 1, 62); for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(fx + Math.cos(k * 1.3) * 3.2 * ps, fy + Math.sin(k * 1.3) * 3.2 * ps, 2.4 * ps, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } } }
    // glycine qui pend du haut, à droite
    let st = ''; const gx = v.x1 - 40, gy0 = v.y0 - 10; for (let i = 0; i < 4; i++) { const sx = gx + i * 18 - 20; const L = 60 + i * 24; const sw = Math.sin(t * 0.9 + i) * 4; st += `M${N(sx)} ${N(gy0)} Q${N(sx + sw)} ${N(gy0 + L * 0.6)} ${N(sx + sw * 1.5)} ${N(gy0 + L)} `; } stroke(ctx, st, { w: 1.1, a: 0.8, double: false, halo: 0.3, seed: 963 });
    for (let i = 0; i < 4; i++) { const sx = gx + i * 18 - 20; const L = 60 + i * 24; const sw = Math.sin(t * 0.9 + i) * 4; for (let k = 0; k < 9; k++) { const u = 0.4 + k / 14; ctx.globalAlpha = (0.4 + 0.5 * (G.color.rose ?? 1)) * (1 - k / 12); ctx.fillStyle = hsl(278 + k * 3, 74, 1, 74); ctx.beginPath(); ctx.arc(sx + sw * 1.5 * u + Math.sin(k * 2) * 3, gy0 + L * u + 6, 3.2 - k * 0.2, 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1;
  }
  /** Un chat roulé en boule sur la marche du haut : la queue bat doucement, une oreille frémit. */
  drawCat(ctx, t) {
    const x = 146, y = 591; const c = this.napCat || (this.napCat = new Cat('sleep', { dir: -1, eyes: 0, happy: 1, purr: 0.3 })); if (c.life === false) { c.life = true; c.sleepy = 1; } c.update(Math.min(0.05, G.dt || 0.016));
    c.draw(ctx, x, y + 1, 0.15, { local: 1 });
    if (Math.sin(t * 0.5) > 0.6) handText(ctx, 'z', x - 22, y - 24 - (t % 2) * 4, { size: 9, font: 'Caveat', color: INK, a: 0.5 * Math.sin((t % 2) * PI / 2) });
  }
  drawBuilding(ctx, b, t) {
    obj(ctx, b.d, { w: 1.4, seed: b.seed, fill: b.col, wash: 'rose', wa: 0.12 }); obj(ctx, b.rp, { w: 1.4, seed: b.seed + 1, fill: '#3a2a4e', wash: 'peche', wa: 0.2 }); if (b.ch) stroke(ctx, b.ch, { w: 1.2, seed: b.seed + 2 });
    for (const w of b.wins) {
      const d = `M${N(w.x)} ${N(w.y)} L${N(w.x + w.w)} ${N(w.y)} L${N(w.x + w.w)} ${N(w.y + w.h)} L${N(w.x)} ${N(w.y + w.h)} Z`;
      if (w.lit) { const fl = 0.85 + 0.15 * Math.sin(t * 0.7 + w.ph); fill(ctx, d, '#f3c27c', (0.55 + 0.4 * G.warm) * fl, 0, 0); if (w.sil) { ctx.fillStyle = 'rgba(70,40,60,0.55)'; ctx.beginPath(); const sx = w.x + w.w / 2 + Math.sin(t * 0.3 + w.ph) * 3; ctx.arc(sx, w.y + 12, 3.4, 0, TAU); ctx.fill(); ctx.fillRect(sx - 4, w.y + 15, 8, 12); } }
      else fill(ctx, d, '#1c1d48', 1, 0, 0.3);
      stroke(ctx, d + ` M${N(w.x + w.w / 2)} ${N(w.y)} L${N(w.x + w.w / 2)} ${N(w.y + w.h)}`, { w: 1, a: 0.75, double: false, seed: b.seed + 3 });
      if (w.sh) stroke(ctx, `M${N(w.x - 7)} ${N(w.y)} L${N(w.x - 1)} ${N(w.y)} L${N(w.x - 1)} ${N(w.y + w.h)} L${N(w.x - 7)} ${N(w.y + w.h)} Z M${N(w.x + w.w + 1)} ${N(w.y)} L${N(w.x + w.w + 7)} ${N(w.y)} L${N(w.x + w.w + 7)} ${N(w.y + w.h)} L${N(w.x + w.w + 1)} ${N(w.y + w.h)} Z`, { w: 0.9, a: 0.55, double: false, seed: b.seed + 4 });
      if (w.box) { stroke(ctx, `M${N(w.x - 3)} ${N(w.y + w.h + 1)} L${N(w.x + w.w + 3)} ${N(w.y + w.h + 1)} L${N(w.x + w.w + 1)} ${N(w.y + w.h + 6)} L${N(w.x - 1)} ${N(w.y + w.h + 6)} Z`, { w: 1, double: false, seed: b.seed + 5 }); ctx.globalAlpha = 0.45 + 0.5 * (G.color.rose ?? 1); for (let i = 0; i < 5; i++) { ctx.fillStyle = hsl(i % 2 ? w.hue : 120, i % 2 ? 76 : 52, 1, 70); ctx.beginPath(); ctx.arc(w.x + 1 + i * (w.w / 4), w.y + w.h - 1 + Math.sin(t * 1.4 + i) * 0.5, i % 2 ? 2.4 : 2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      if (w.bal) stroke(ctx, `M${N(w.x - 6)} ${N(w.y + w.h)} L${N(w.x + w.w + 6)} ${N(w.y + w.h)} M${N(w.x - 6)} ${N(w.y + w.h - 10)} L${N(w.x + w.w + 6)} ${N(w.y + w.h - 10)} M${N(w.x - 2)} ${N(w.y + w.h - 10)} l0 10 M${N(w.x + 4)} ${N(w.y + w.h - 10)} l0 10 M${N(w.x + 10)} ${N(w.y + w.h - 10)} l0 10 M${N(w.x + 16)} ${N(w.y + w.h - 10)} l0 10`, { w: 0.9, a: 0.7, double: false, seed: b.seed + 6 });
    }
    if (b.door) { const x = b.door, g0 = gy(x); obj(ctx, `M${N(x)} ${N(g0)} L${N(x)} ${N(g0 - 40)} Q${N(x + 10)} ${N(g0 - 50)} ${N(x + 20)} ${N(g0 - 40)} L${N(x + 20)} ${N(g0)}`, { w: 1.2, seed: b.seed + 8, fill: '#2a2148' }); }
    if (b.ivy) { let iv = ''; const x0 = b.x + 6; for (let i = 0; i < 3; i++) { const sx = x0 + i * 7; iv += `M${N(sx)} ${N(gy(sx))} C${N(sx + 8)} ${N(gy(sx) - 50)} ${N(sx - 6)} ${N(gy(sx) - 90)} ${N(sx + 4)} ${N(b.top + 40 + i * 12)} `; } stroke(ctx, iv, { w: 1, a: 0.6, double: false, seed: b.seed + 9 }); ctx.fillStyle = hsl(118, 50, 0.7, 50); for (let i = 0; i < 26; i++) { const sx = x0 + (i % 3) * 7 + Math.sin(i * 2.3) * 5; const sy = b.top + 50 + ((i * 37) % Math.max(40, gy(sx) - b.top - 60)); ctx.globalAlpha = 0.5 + 0.4 * (G.color.sauge ?? 1); ctx.beginPath(); ctx.ellipse(sx, sy + Math.sin(t * 1.3 + i) * 0.6, 3, 1.8, i, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  }
  drawShop(ctx, t) {
    // le primeur : vitrine chaude, store rayé, cagettes de fruits, ardoise
    const x0 = -150, x1 = 92, top = 330; const g0 = gy(x1);
    obj(ctx, `M${x0} ${gy(x0) + 20} L${x0} ${top} L${x1} ${top} L${x1} ${N(g0 + 20)} Z`, { w: 1.5, seed: 920, fill: '#33305f', wash: 'rose', wa: 0.12 });
    obj(ctx, `M${x0 - 6} ${top} L${N((x0 + x1) / 2)} ${top - 46} L${x1 + 6} ${top} Z`, { w: 1.4, seed: 921, fill: '#3a2a4e', wash: 'peche', wa: 0.2 }); stroke(ctx, `M40 ${top - 20} L40 ${top - 60} L54 ${top - 60} L54 ${top - 14}`, { w: 1.2, seed: 922 });
    for (const wx of [-120, -70, 10, 50]) { const d = `M${wx} ${top + 30} L${wx + 18} ${top + 30} L${wx + 18} ${top + 58} L${wx} ${top + 58} Z`; fill(ctx, d, '#f3c27c', 0.6 + 0.35 * G.warm, 0, 0); stroke(ctx, d, { w: 1, a: 0.7, double: false, seed: 923 }); }
    const sy = 470; const vit = `M-120 ${sy} L60 ${sy} L60 ${N(gy(60) - 4)} L-120 ${N(gy(-120) - 4)} Z`; fill(ctx, vit, '#f2b870', 0.5 + 0.4 * G.warm, 0, 0); stroke(ctx, vit, { w: 1.3, seed: 924 });
    ctx.fillStyle = 'rgba(80,40,60,0.45)'; ctx.beginPath(); ctx.arc(-40 + Math.sin(t * 0.4) * 6, sy + 30, 6, 0, TAU); ctx.fill(); ctx.fillRect(-47 + Math.sin(t * 0.4) * 6, sy + 36, 14, 26);
    // store rayé qui ondule un peu
    let aw = ''; const ay = sy - 6; for (let i = 0; i < 9; i++) { const xa = -130 + i * 22; const fl = Math.sin(t * 1.8 + i) * 1.2; const d = `M${xa} ${ay - 30} L${xa + 22} ${ay - 30} L${xa + 22} ${N(ay + fl)} Q${xa + 11} ${N(ay + 8 + fl)} ${xa} ${N(ay + fl)} Z`; fill(ctx, d, i % 2 ? '#f3e6d0' : '#c8505e', 0.85, 930 + i, 0.3); aw += d + ' '; } stroke(ctx, aw, { w: 1.1, seed: 931 });
    handText(ctx, 'primeur', -70, ay - 40, { size: 20, font: 'Caveat', color: INK, a: 0.85, seed: 5 });
    // cagettes
    for (const [cx, cols] of [[-108, ['#f08a32', '#f5a040']], [-60, ['#d9474e', '#e05a50']], [-12, ['#9ac65a', '#b8d66a']], [36, ['#f3d24a', '#f0c040']]]) { const cy = gy(cx) - 4; obj(ctx, `M${cx - 20} ${N(cy)} L${cx - 20} ${N(cy - 16)} L${cx + 20} ${N(cy - 16)} L${cx + 20} ${N(cy)} Z M${cx - 20} ${N(cy - 8)} L${cx + 20} ${N(cy - 8)}`, { w: 1.1, seed: 940 + cx, fill: '#5a4038' }); for (let i = 0; i < 6; i++) { ctx.fillStyle = cols[i % 2]; ctx.beginPath(); ctx.arc(cx - 15 + i * 6, cy - 18 - (i % 2) * 3, 4, 0, TAU); ctx.fill(); } }
    // ardoise
    const ax = 76, ag = gy(76); obj(ctx, `M${ax} ${N(ag)} L${ax + 8} ${N(ag - 40)} L${ax + 30} ${N(ag - 40)} L${ax + 38} ${N(ag)} M${ax + 6} ${N(ag - 30)} L${ax + 32} ${N(ag - 30)}`, { w: 1.1, seed: 950, fill: '#1e2a36' }); handText(ctx, 'oranges', ax + 7, ag - 18, { size: 10, font: 'Caveat', color: '#f3e6d0', a: 0.8, seed: 2 });
  }
  light(ctx) {
    const t = G.t;
    if (this.close) { for (const [x, y, r, h] of [[60, 180, 70, 36], [340, 240, 90, 44], [120, 700, 60, 30], [330, 640, 80, 300], [260, 120, 50, 20]]) glow(ctx, x, y, r, h, 0.16); glow(ctx, this.O.x, this.O.y, 170, 34, 0.06 + this.peelK * 0.05); glow(ctx, this.O.x - 30, this.O.y - 40, 60, 40, 0.08); if (this.split > 0) glow(ctx, this.O.x, this.O.y, 140, 34, 0.05 * easeOut(this.split)); return; }
    glow(ctx, 360, 520, 260, 30, 0.22); glow(ctx, 360, 540, 80, 40, 0.4);
    for (const x of [250, 500]) { const g0 = gy(x); glow(ctx, x + 12, g0 - 146, 60, 38, 0.3 + 0.2 * G.warm); glow(ctx, x + 12, g0 - 146, 14, 44, 0.7); }
    glow(ctx, -30, 500, 120, 34, 0.25); glow(ctx, PUD, gy(PUD), 30, 38, 0.18);
    for (const o of this.fr) if (o.state === 'roll' || o.state === 'rest' || o.state === 'trap') glow(ctx, o.x, o.y, 16, 32, 0.18 + (G.nudge || 0) * 0.25 * (0.6 + 0.4 * Math.sin(t * 4 + o.i)));
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.6, t, [30, 44], Math.sin(this.hero.ph));
  }
  down(p) {
    if (this.close) {
      const O = this.O; if (this.peelDone) { if (this.split === 0 && dist(p.x, p.y, O.x, O.y) < O.R * 1.4) { this.split = 0.001; audio.hiss({ f: 1200, q: 1, a: 0.08, dec: 0.12 }); audio.arp([7, 9, 12, 14].map((d) => audio.snap(d)), { kind: 'kalimba', vel: 0.25, gap: 0.06 }); haptic('soft'); for (let i = 0; i < 16; i++) G.P.add(O.x, O.y, rand(-120, 120), rand(-140, -20), { h: 36, life: 0.9, k: 1, s: 2.4, drag: 1, grav: 400, tur: 0 }); } return; }
      if (dist(p.x, p.y, O.x, O.y) < O.R * 2.6) this.lastA = Math.atan2(p.y - O.y, p.x - O.x); return;
    }
    if (this.step === 'catch') { let best = null, bd = 52; for (const o of this.fr) { if (o.state !== 'roll' && o.state !== 'rest') continue; const d = dist(p.x, p.y, o.x, o.y); if (d < bd) { bd = d; best = o; } }
      if (best) { const c = this.hero.chest(); if (Math.abs(best.x - c.x) < 105 || best.slip) this.catch(best); else { this.goal = best; audio.hiss({ f: 1200, q: 1, a: 0.02, dec: 0.08 }); } } return; }
    if (this.step === 'fish') { const sl = this.fr.find((o) => o.slip); if (sl && dist(p.x, p.y, sl.x, sl.y) < 46) { this.drag = { ox: sl.x - p.x }; sl.state = 'fish'; audio.hiss({ f: 600, q: 1, a: 0.04, dec: 0.1 }); } return; }
    if (this.step === 'give') { const held = this.fr.filter((o) => o.state === 'held'); for (let i = held.length - 1; i >= 0; i--) { const o = held[i]; if (dist(p.x, p.y, o.x, o.y) < 30) { o.state = 'drag'; o.tx = p.x; o.ty = p.y; this.drag = { o, vx: 0, vy: 0, lx: p.x, ly: p.y }; haptic('tick'); audio.hiss({ f: 1600, q: 1, a: 0.03, dec: 0.05 }); return; } }
      const top = held[held.length - 1]; if (top && dist(p.x, p.y, top.x, top.y) < 60) { top.state = 'drag'; top.tx = p.x; top.ty = p.y; this.drag = { o: top, vx: 0, vy: 0, lx: p.x, ly: p.y }; } }
  }
  move(p) {
    if (this.close) { const O = this.O; if (this.lastA == null && !this.peelDone && dist(p.x, p.y, O.x, O.y) < O.R * 2.6) this.lastA = Math.atan2(p.y - O.y, p.x - O.x); /* doigt déjà posé pendant le fondu : on prend le geste en route */ if (this.lastA == null || this.peelDone) return; const a = Math.atan2(p.y - O.y, p.x - O.x); const da = wrapAngle(a - this.lastA); this.lastA = a; if (dist(p.x, p.y, O.x, O.y) < O.R * 0.35) return; G.idle = 0;
      const prev = this.peelK; this.peelK = Math.min(1, this.peelK + Math.abs(da) / (TAU * 2.2)); this.tug = Math.min(1, (this.tug || 0) + Math.abs(da) * 0.8); audio.peel(clamp(Math.abs(da) * 6, 0, 1.2)); audio.rustle(Math.abs(da) * 3);
      if (Math.floor(prev * 24) !== Math.floor(this.peelK * 24)) { haptic('tick'); const A = this.peelRoot().m; for (let i = 0; i < 3; i++) G.P.add(A.x, A.y, rand(-50, 50), rand(-90, -20), { h: 36, life: 0.9, k: 1, s: 2.2, drag: 1, grav: 320, tur: 0 }); G.P.add(A.x, A.y, rand(-10, 10), -30, { h: 34, life: 2.4, k: 3, s: 12, drag: 1, grav: -12, tur: 14, a: 0.5 }); if (Math.random() < 0.5) audio.note(audio.snap(Math.round(2 + this.peelK * 14)), { kind: 'kalimba', vel: 0.12 }); }
      if (this.peelK >= 1 && !this.peelDone) { this.peelDone = true; this.doneT = G.t; audio.arp([4, 7, 9, 12, 14].map((d) => audio.snap(d)), { kind: 'harp', vel: 0.28, gap: 0.08 }); haptic('strong'); burst(G.P, this.O.x, this.O.y, { n: 40, speed: 120, hues: [30, 44, 20], life: 1.6, k: 4, s: 3 }); for (const q of this.chain) { q.px = q.x - rand(-1, 1); q.py = q.y - 1; } } return; }
    if (this.step === 'fish' && this.drag) { G.idle = 0; const sl = this.fr.find((o) => o.slip); sl.x = clamp(p.x + this.drag.ox, BENCH.x0 - 14, PUD + 10); if (Math.random() < 0.2) audio.splash?.(0.08, 0.4); if (Math.random() < 0.3) this.ripples.push({ x: sl.x, t: G.t }); return; }
    if (this.step === 'give' && this.drag?.o) { const D = this.drag; D.vx = p.vx ?? (p.x - D.lx) * 30; D.vy = p.vy ?? (p.y - D.ly) * 30; /* vitesse réelle du doigt (unités/s), indépendante de la cadence des événements */ D.lx = p.x; D.ly = p.y; D.o.tx = p.x; D.o.ty = p.y; G.idle = 0; }
  }
  up() {
    if (this.close) { this.lastA = null; return; }
    if (this.step === 'fish') { if (this.drag) { const sl = this.fr.find((o) => o.slip); if (sl.state === 'fish') { if (sl.x < BENCH.x0 + 8) sl.x = BENCH.x0 - 9; /* presque sortie : elle finit de rouler toute seule */ else sl.state = 'trap'; } } this.drag = null; return; }
    if (this.step === 'give' && this.drag?.o) { const o = this.drag.o; const B = this.bag(); const toward = this.drag.vx < -150; o.fx = o.x; o.fy = o.y; o.t0 = G.t;
      if (dist(o.x, o.y, B.x, B.y) < 70 || toward) { o.state = 'toBag'; o.bslot = this.bagSlot++; o.r0 = o.r; o.inB = false; const sl = BSLOT[o.bslot % BSLOT.length]; const T = this.bkPt(sl[0], BK.HH + sl[1]); o.T = 0.4 + dist(o.x, o.y, T.x, T.y) * 0.0011; o.H = clamp(14 + (o.y - T.y) * 0.25, 5, 32); }
      else { o.state = 'back'; audio.thock(140, 0.05); } this.drag = null; }
  }
}
