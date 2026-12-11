// Troisième partie. Chapitre sept : les retrouvailles avec Nélya (un café encore éteint, une question sincère, une main
// tendue sur la table ; la couleur qui revient par le contact, puis un fou rire et un sachet de graines). Chapitre huit : un jour gris, une graine quand même (on
// déchire le sachet, on enfonce la graine, on la couvre ; l'arrosoir est vide, alors on ouvre la fenêtre et on pousse le pot sous la pluie).
import { G, sleep, until, camTo, camSet, view, warmTo } from './engine.js';
import { stroke, fill, blob, handText, INK, ink } from './ink.js';
import { glow, burst, chestLight, Motes, shafts, reflect } from './light.js';
import { audio } from './audio.js';
import { theme, motif, chime, hum } from './score.js';
import { reel, ENTRY } from './reel.js';
import { haptic } from './haptics.js';
import { say, card, stamp } from './ui.js';
import { Hero, arm, tube, limb, POSES } from './hero.js';
import { drawHand, cuff, mixPose, clipOut, innerLine } from './hand.js';
import { pal } from './mood.js';
import { obj, wash } from './draw.js';
import { GOM } from './sticker.js';
import { gather } from './scenes3.js';
import { Sip, holdCup } from './sip.js';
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


// =====================================================================================================================
// Chapitre sept — Malgré tout (Retrouvailles)
// =====================================================================================================================
// Mise en scène : un café encore éteint, une conversation à mi-voix, une question (« comment tu vas, vraiment ? »), une
// réponse que le joueur fait venir, une main tendue sur la table. Quand les deux mains se rejoignent (gros plan, c'est
// le joueur qui fait le geste), la couleur revient par le point de contact, comme une aquarelle qui boit le papier :
// dans les mains, le long de sa manche, jusqu'à ses feuilles, sur la table, dans tout le café, puis dans la rue derrière
// la vitrine. Elle ne règle rien ; elle est là. Ensuite, en couleur : un fou rire, et un sachet de graines.
const FL = 700, TOP = 626, SEAT = 646; // le sol, le plateau de la table, le bassin des deux personnages (sur l'assise)
const HX = 116, NX = 284;
const CUPY = TOP - 3; // le pied des tasses posées, au milieu de leur soucoupe // lui à gauche, Nélya à droite
const FOOT = (FL - SEAT) / 1.2 - 9.5; // cheville (repère local) : la semelle touche juste le sol

// ---------- Poses ajoutées ----------
// assis au café : le dos un peu rond, les deux pieds à plat. Les bras (arms : 0) sont dessinés par la scène, qui les
// pilote elle-même (anse de tasse, main tendue, sachet).
POSES.cafe = { ta: -PI / 2 + 0.07, na: 0.1, ht: 0.03, ha: [-8, 8], hb: [30, -8], fa: [19, FOOT], fb: [33, FOOT], look: 0.45, legs: 1, arms: 0 };

// ---------- Outils de mise en scène ----------
const rot2 = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const angLerp = (a, b, t) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + d * t; };
const easeOut2 = (t) => 1 - (1 - clamp(t, 0, 1)) ** 2;
/** Petites interpolations (sur n'importe quel objet) ; renvoient une attente de la durée du mouvement. */
class Tw {
  constructor() { this.L = []; }
  to(o, k, b, d = 1, e = easeInOut) { this.L = this.L.filter((q) => !(q.o === o && q.k === k)); if (d <= 0) { o[k] = b; return sleep(0); } this.L.push({ o, k, a: o[k], b, t0: G.t, d, e }); return sleep(d); }
  tick() { if (this.L.length) this.L = this.L.filter((q) => { const u = clamp((G.t - q.t0) / q.d, 0, 1); q.o[q.k] = lerp(q.a, q.b, q.e(u)); return u < 1; }); }
}
// Les bras assis (repère local d'un personnage) : segments, longueur de paume, et où passe l'anse dans une main qui pince.
const ARM = { ua: 22, fa: 21, S: 11.5 };
const GRIP = [1.02, -0.27]; // entre le pouce et l'index (repère main : poignet à l'origine, doigts vers +x)
const HANDLE = [13.5, -10]; // centre de l'anse, depuis le pied de la tasse (anse à droite)
/* Tenir sa tasse : le poing se referme autour de l'anse, tournée vers nous (de trois quarts), les doigts passés dedans.
   Repère « tourné vers l'avant » (l'anse du côté du personnage, en −x), unités du monde, depuis le pied de la tasse. */
const A0 = -0.7; // la main, par rapport à la tasse : le poing remonte en biais, dans le prolongement de l'avant-bras
const HGRIP = [1.0, 0.02]; // où passe l'anse dans le poing (repère de la main dessinée, en paumes)
const RIM = [-11, -20]; // le bord de la tasse côté lèvres
const gripMug = (turn) => [-lerp(17.3, 4.2, turn), -lerp(10, 11, turn)];
/** Une main pilotée : elle glisse de là où elle est vers une cible vivante (fonction → { x, y, a, pose } en repère
 *  local), en se soulevant un peu en chemin (on ne frotte pas la table). */
class Steer {
  constructor(fn) { this.fn = fn; this.from = null; this.cur = null; this.t0 = 0; this.d = 1; this.lift = 0; }
  go(fn, d = 1, lift = 0) { this.from = this.cur && { ...this.cur }; this.fn = fn; this.t0 = G.t; this.d = d; this.lift = lift; return sleep(d); }
  frame() {
    const B = this.fn(); if (!this.from) return (this.cur = B); const u = easeInOut(clamp((G.t - this.t0) / this.d, 0, 1)); if (u >= 1) { this.from = null; return (this.cur = B); }
    const A = this.from; return (this.cur = { x: lerp(A.x, B.x, u), y: lerp(A.y, B.y, u) - Math.sin(u * PI) * this.lift, a: angLerp(A.a, B.a, u), pose: mixPose(A.pose, B.pose, u) });
  }
}
/** Du cadre de la main au bras complet : poignet, coude (cinématique inverse), main recalée si le bras est trop court. */
function solveArm(sh, F, tr = [0, 0], bend = 1) {
  const S = ARM.S; let ox = F.x + tr[0], oy = F.y + tr[1]; let wx = ox + Math.cos(F.a) * S * 0.12, wy = oy + Math.sin(F.a) * S * 0.12;
  const dx = wx - sh[0], dy = wy - sh[1], d = Math.hypot(dx, dy), mx = ARM.ua + ARM.fa - 1;
  if (d > mx) { const k = mx / d; const nx = sh[0] + dx * k, ny = sh[1] + dy * k; ox += nx - wx; oy += ny - wy; wx = nx; wy = ny; }
  return { sh, el: ik(sh[0], sh[1], wx, wy, ARM.ua, ARM.fa, bend), wr: [wx, wy], o: [ox, oy], a: F.a, pose: F.pose };
}
/** Un bras (manche, main, poignet de pull), dans le repère local du personnage. Le poignet plie : la main garde son angle.
 *  own : les régions du personnage (buste, tête…) où le liseré doré ne passe pas — la manche sort du buste d'un seul trait.
 *  Renvoie les chemins de la manche (pour qu'un buste dessiné ensuite ne trace pas son liseré dessus). */
function drawArm(ctx, A, { sleeve, cuffC, skin, mood, seed = 0, flip = false, own = null }) {
  const ang = Math.atan2(A.wr[1] - A.el[1], A.wr[0] - A.el[0]);
  return limb(ctx, { pts: [A.sh, A.el, A.wr], w0: 16, w1: 13, seed, pose: A.pose, hand: ARM.S, flip, mood, skin, sleeve, cuffC, own,
    handAt: A.o, handAng: A.a, cuffAt: [A.wr[0] + Math.cos(ang) * 0.8, A.wr[1] + Math.sin(ang) * 0.8], cuffW: 14, cuffL: 7 }).paths;
}

// ---------- La vaisselle ----------
/** La soucoupe (x, y : son bord inférieur). */
function saucer(ctx, x, y) { const d = `M${N(x - 19)} ${N(y - 1)} Q${N(x)} ${N(y + 3)} ${N(x + 19)} ${N(y - 1)} Q${N(x + 20)} ${N(y - 5)} ${N(x + 14)} ${N(y - 5)} L${N(x - 14)} ${N(y - 5)} Q${N(x - 20)} ${N(y - 5)} ${N(x - 19)} ${N(y - 1)} Z`; fill(ctx, d, '#e7d7bf', 1, 3, 0.4); stroke(ctx, d, { w: 1.2, double: false }); }
/** La tasse seule (x, y : milieu de son pied ; rot : inclinaison ; side : côté de l'anse). */
function mug(ctx, x, y, rot = 0, side = 1, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(side, 1); ink.local = o.s || 1;
  const b = 'M-11 -20 L11 -20 Q10.5 -4 6 0 L-6 0 Q-10.5 -4 -11 -20 Z'; fill(ctx, b, '#f1e4cd', 1, 4, 0.35);
  ctx.save(); ctx.globalAlpha = 0.5; fill(ctx, 'M-10.6 -12 L10.6 -12 L10.2 -9 L-10.2 -9 Z', o.band || '#e98a72', 1, 5, 0); ctx.restore();
  stroke(ctx, b, { w: 1.3, double: false, halo: 0.8 });
  /* l'anse : de profil sur la table ; tournée vers nous (trois quarts) dans la main, les doigts passés dedans */
  const u = o.turn || 0, H = (a, b2) => N(lerp(a, b2, u)); stroke(ctx, `M${H(10.5, 0.5)} ${H(-16, -18)} Q${H(18, 8.6)} ${H(-16, -22.6)} ${H(17, 8.4)} ${H(-9, -11)} Q${H(16, 8.2)} ${H(-4, -0.6)} ${H(8, 0.5)} ${H(-4, -3.6)}`, { w: 1.4, double: false, halo: 0.6 });
  if (o.coffee !== false) { ctx.fillStyle = '#5a3a2e'; ctx.globalAlpha = 0.95; ctx.save(); ctx.translate(Math.abs(rot) * 5, -19 + Math.abs(rot) * 0.6); /* inclinée, le café glisse vers le bord des lèvres */ ctx.beginPath(); ctx.ellipse(0, 0, 10 - Math.abs(rot) * 6, 1.8 - Math.abs(rot) * 0.6, 0, 0, TAU); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1; }
  ctx.restore(); ink.local = 1;
}
/** Une tasse sur sa soucoupe (x, y : bas de la soucoupe). side : côté de l'anse (-1 à gauche, 1 à droite). */
function cup(ctx, x, y, side = 1, o = {}) { saucer(ctx, x, y); mug(ctx, x, y - 4, 0, side, o); }
function steam(ctx, x, y, k, t, seed = 0) { if (k < 0.02) return; const L = []; for (let i = 0; i < 2; i++) { const pts = []; const ph = t * 0.9 + i * 2.4 + seed; for (let j = 0; j <= 8; j++) { const u = j / 8; pts.push(x - 4 + i * 8 + Math.sin(ph + u * 5) * 3 * u, y - u * 26); } L.push(pts); } stroke(ctx, L, { w: 1, a: 0.4 * k, double: false, halo: 0.6 }); }

// ---------- Le lavis : la couleur qui revient comme une aquarelle ----------
// Des gouttes aux bords irréguliers (six formes, calculées une seule fois) naissent le long de « coulées » (une main,
// une manche, la table, la vitrine) et s'étalent vite puis lentement, comme l'eau dans le papier. Leur union forme un
// masque en basse résolution : là où il est vide, la scène reste désaturée et assombrie ; là où il est plein, elle
// retrouve ses couleurs et sa lumière. Le bord encore humide de chaque goutte garde un peu plus de pigment.
// le masque est calculé à la moitié de la résolution « CSS » de l'écran (ses bords sont doux de toute façon)
let LVS = null;
function lavisSprites() {
  if (LVS) return LVS; LVS = []; const S = 112;
  for (let k = 0; k < 6; k++) {
    const m = document.createElement('canvas'); m.width = m.height = S; const gm = m.getContext('2d'); const im = gm.createImageData(S, S); const ph = k * 5.7 + 1.3;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = ((x + 0.5) / S) * 2 - 1, dy = ((y + 0.5) / S) * 2 - 1; const d = Math.hypot(dx, dy); const a = Math.atan2(dy, dx); const ca = Math.cos(a), sa = Math.sin(a);
      // un bord en chou-fleur : trois fréquences de bruit autour du cercle
      const R = 0.68 + 0.24 * noise2(ca * 1.1 + ph, sa * 1.1 + ph * 0.7) + 0.1 * noise2(ca * 2.6 + ph * 1.9, sa * 2.6 - ph) + 0.04 * noise2(ca * 6.5 - ph, sa * 6.5 + ph * 2.3);
      const i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = smooth(R + 0.02, R - 0.08, d) * 255;
    }
    gm.putImageData(im, 0, 0); LVS.push({ m, tint: new Map() });
  }
  return LVS;
}
/** La goutte teintée d'un pigment (mise en cache par teinte). */
function tinted(sp, h) { let c = sp.tint.get(h); if (c) return c; c = document.createElement('canvas'); c.width = c.height = sp.m.width; const g = c.getContext('2d'); g.drawImage(sp.m, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = `hsl(${h},72%,62%)`; g.fillRect(0, 0, c.width, c.height); sp.tint.set(h, c); return c; }
class Lavis {
  constructor(seed = 1) { this.d = []; this.t0 = null; this.end = 0; let s = seed; this.rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  get on() { return this.t0 !== null; }
  /** Le départ : on prépare une toile (dans le repère du monde) où les gouttes déjà sèches s'accumulent une fois pour
   *  toutes ; chaque image ne redessine alors que celles qui s'étalent encore. */
  start() {
    this.t0 = G.t; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of this.d) { const R = q.r * 2; x0 = Math.min(x0, q.x - R); y0 = Math.min(y0, q.y - R); x1 = Math.max(x1, q.x + R); y1 = Math.max(y1, q.y + R); }
    const BR = 0.75; const c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * BR); c.height = Math.ceil((y1 - y0) * BR); this.bake = { c, g: c.getContext('2d'), x0, y0, BR }; this.live = this.d.slice();
  }
  /** Une goutte (son masque) dans un contexte déjà réglé sur le repère du monde. */
  stamp(g, q, r) { const R = r / 0.7; g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.sx, 1 / q.sx); g.drawImage(lavisSprites()[q.k].m, -R, -R, R * 2, R * 2); g.restore(); }
  get age() { return this.t0 === null ? -1 : G.t - this.t0; }
  /** Une goutte : x, y (monde), r (rayon final), at (secondes après le contact), grow (durée d'étalement), h (pigment). */
  drop(x, y, r, at, grow = 1.6, h = 30) { const R = this.rnd; this.d.push({ x, y, r, at: Math.max(0, at), grow, h, k: (R() * 6) | 0, rot: R() * TAU, sx: 0.75 + R() * 0.6 }); this.end = Math.max(this.end, at + grow); return this; }
  /** Une coulée le long d'un chemin : des gouttes semées pas à pas (un peu à côté du trait), et quelques ramifications. */
  run(pts, { at = 0, dur = 2, r0 = 14, r1 = 20, grow = 1.4, h = [30], jit = 0.5, branch = 0.35 } = {}) {
    const R = this.rnd; const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
    if (L < 1) return this.drop(pts[0][0], pts[0][1], r1, at, grow, h[0]);
    for (let s = 0; s <= L;) {
      const u = s / L; let k = 0, acc = 0; while (k < seg.length - 1 && acc + seg[k] < s) { acc += seg[k]; k++; } const f = seg[k] ? (s - acc) / seg[k] : 0; const a = pts[k], b = pts[k + 1];
      const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f); const nx = -(b[1] - a[1]) / (seg[k] || 1), ny = (b[0] - a[0]) / (seg[k] || 1);
      const r = lerp(r0, r1, u) * (0.75 + R() * 0.5); const off = (R() - 0.5) * 2 * jit * r; const hh = h[(R() * h.length) | 0]; const t = at + u * dur + (R() - 0.5) * 0.18;
      this.drop(x + nx * off, y + ny * off, r, t, grow * (0.8 + R() * 0.4), hh);
      if (R() < branch) { const sd = R() < 0.5 ? -1 : 1; const bd = r * (0.8 + R() * 0.7); this.drop(x + nx * sd * bd, y + ny * sd * bd, r * (0.5 + R() * 0.35), t + 0.2 + R() * 0.5, grow * 1.2, hh); }
      s += r * (0.55 + R() * 0.3);
    }
    return this;
  }
  /** Inondation d'une zone : de grandes gouttes, de proche en proche à partir d'un point. */
  flood(x0, y0, x1, y1, { from = [(x0 + x1) / 2, (y0 + y1) / 2], at = 0, dur = 2, r = 60, h = [30, 44], grow = 1.8 } = {}) {
    const R = this.rnd; const st = r * 0.95; const far = Math.max(Math.hypot(x0 - from[0], y0 - from[1]), Math.hypot(x1 - from[0], y0 - from[1]), Math.hypot(x0 - from[0], y1 - from[1]), Math.hypot(x1 - from[0], y1 - from[1])) || 1;
    for (let y = y0; y <= y1 + st * 0.5; y += st) for (let x = x0; x <= x1 + st * 0.5; x += st) { const px = x + (R() - 0.5) * st * 0.7, py = y + (R() - 0.5) * st * 0.7; const dd = Math.hypot(px - from[0], py - from[1]) / far;
      this.drop(px, py, r * (0.75 + R() * 0.5), at + dd * dur + (R() - 0.5) * 0.3, grow * (0.8 + R() * 0.4), h[(R() * h.length) | 0]); }
    return this;
  }
  rad(q, t) { const u = (t - q.at) / q.grow; if (u <= 0) return 0; return q.r * (u >= 1 ? 1 : 1 - Math.pow(1 - u, 2.4)); }
  /** Couverture d'un point (0..1) : pour allumer les choses quand la couleur les atteint. */
  cov(x, y) { if (this.t0 === null) return 0; const t = G.t - this.t0; let c = 0; for (const q of this.d) { const r = this.rad(q, t); if (r <= 0) continue; const v = clamp((r * 0.8 - Math.hypot(x - q.x, y - q.y)) / (r * 0.35) + 0.5, 0, 1); if (v > c) { c = v; if (c >= 1) break; } } return c; }
  get done() { return this.t0 !== null && G.t - this.t0 > this.end + 0.2; }
  /** Le masque (dans le petit canevas, déjà réglé sur le repère du monde). */
  mask(g) {
    const t = G.t - this.t0; const B = this.bake;
    // les gouttes qui ont fini de s'étaler rejoignent la toile cuite (une seule fois)
    B.g.setTransform(B.BR, 0, 0, B.BR, -B.x0 * B.BR, -B.y0 * B.BR); this.live = this.live.filter((q) => { if (t - q.at < q.grow) return true; this.stamp(B.g, q, q.r); return false; });
    g.save(); g.translate(B.x0, B.y0); g.scale(1 / B.BR, 1 / B.BR); g.drawImage(B.c, 0, 0); g.restore();
    for (const q of this.live) { const r = this.rad(q, t); if (r >= 0.5) this.stamp(g, q, r); }
  }
  /** Le pigment encore humide : chaque goutte fraîche, teintée, d'autant plus forte qu'elle vient de tomber. */
  pigment(g) {
    const t = G.t - this.t0; const S = lavisSprites();
    for (const q of this.d) { const age = t - q.at; if (age <= 0 || age > 3.6) continue; const k = smooth(0, 0.25, age) * Math.pow(1 - age / 3.6, 1.3); if (k < 0.01) continue; const R = this.rad(q, t) / 0.7;
      g.globalAlpha = k; g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(q.sx, 1 / q.sx); g.drawImage(tinted(S[q.k], q.h), -R, -R, R * 2, R * 2); g.restore(); }
    g.globalAlpha = 1;
  }
}
/** Le voile du café éteint : désaturé et assombri partout où le lavis n'est pas encore passé. */
class Grade {
  constructor() { this.c = {}; }
  can(k, w, h) { let c = this.c[k]; if (!c || c.width !== w || c.height !== h) { c = this.c[k] = document.createElement('canvas'); c.width = w; c.height = h; } return c; }
  apply(ctx, lav, sat, dark, wet = 0) {
    if (sat < 0.004 && dark < 0.004 && wet < 0.01) return; const cv = ctx.canvas; const MS = Math.max(2, Math.round((G.dpr || 1) * 2)); const w = Math.ceil(cv.width / MS), h = Math.ceil(cv.height / MS); const T = ctx.getTransform();
    const M = this.can('m', w, h), g = M.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
    const on = lav && lav.on; const W = () => g.setTransform(T.a / MS, T.b / MS, T.c / MS, T.d / MS, T.e / MS, T.f / MS); if (on) { W(); lav.mask(g); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    for (const [k, col, mode, a] of [['g', '#808080', 'saturation', sat], ['d', '#4c5088', 'multiply', dark]]) {
      if (a < 0.004) continue; const C = this.can(k, w, h), c = C.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.fillStyle = col; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out'; c.drawImage(M, 0, 0);
      ctx.globalCompositeOperation = mode; ctx.globalAlpha = a; ctx.drawImage(C, 0, 0, w * MS, h * MS);
    }
    if (on && wet > 0.01) {
      // le bord humide : l'anneau intérieur de l'union des gouttes (le masque moins sa version floue), teinté par le
      // pigment encore frais. Le pigment s'accumule là où l'eau s'arrête, puis sèche.
      const bw = Math.max(2, w >> 2), bh = Math.max(2, h >> 2); const B = this.can('b', bw, bh), b = B.getContext('2d'); b.clearRect(0, 0, bw, bh); b.drawImage(M, 0, 0, bw, bh);
      const E = this.can('e', w, h), e = E.getContext('2d'); e.globalCompositeOperation = 'source-over'; e.clearRect(0, 0, w, h); e.drawImage(M, 0, 0); e.globalCompositeOperation = 'destination-out'; e.drawImage(B, 0, 0, w, h);
      const P = this.can('p', w, h), p = P.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, w, h); p.setTransform(T.a / MS, T.b / MS, T.c / MS, T.d / MS, T.e / MS, T.f / MS); lav.pigment(p);
      e.globalCompositeOperation = 'source-in'; e.drawImage(P, 0, 0);
      ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.55 * wet; ctx.drawImage(E, 0, 0, w * MS, h * MS);
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.26 * wet; ctx.drawImage(E, 0, 0, w * MS, h * MS);
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

// ---------- Nélya ----------
/** Nélya : même famille que lui (tête ronde, joues roses), mais une vrille et une petite fleur sur la tête, une
 *  écharpe moutarde, un gilet bleu canard. Marionnette assise : bassin sur l'assise, pieds à plat sur le sol. */
const NEL = { sw: '#3f7f8c', swd: '#2e6470', pants: '#2b2a52', scarf: '#e3a84f', scarfD: '#c48a3a', shoe: '#8a5a6a', skin: '#f5c7a4', flower: '#f39ab2' };
class Nelya {
  constructor(o = {}) {
    Object.assign(this, { x: NX, y: SEAT, s: 1.2, flip: -1, look: 0.45, lookX: 0, smile: 0.3, worry: 0, laugh: 0, mouth: 0, closeT: 0, close: 0, blink: 0, nb: 2, ph: rand(TAU), lean: 0, nod: 0, tilt: 0 }, o);
    this.mic = { look: 0, smile: 0, tilt: 0 }; this.micT = { ...this.mic }; this.nm = rand(1, 3); this.arm = null; this.update(0);
  }
  toLocal(wx, wy) { return [(wx - this.x) / (this.s * this.flip), (wy - this.y) / this.s]; }
  toWorld(p) { return { x: this.x + p[0] * this.s * this.flip, y: this.y + p[1] * this.s }; }
  head() { return this.toWorld(this.J.hd); }
  blinkNow() { this.blink = 1; this.nb = rand(2.5, 5); }
  get lookV() { return clamp(this.look + this.lookX + this.mic.look, -1, 1); }
  /** La bouche, dans le monde (pour boire). */
  mouthW() { const J = this.J; const m = rot2(J.rot, this.lookV * 7 * 1.05, 12.5); return this.toWorld([J.hd[0] + m[0], J.hd[1] + m[1]]); }
  update(dt) {
    this.ph += (dt * TAU) / 4.2; this.nb -= dt; if (this.nb <= 0) this.blinkNow(); this.blink = Math.max(0, this.blink - dt * 7);
    this.close = lerp(this.close, this.closeT, 1 - Math.exp(-dt * 4));
    // de petites variations, tout le temps : le regard qui bouge à peine, un sourire qui hésite, la tête qui penche
    this.nm -= dt; if (this.nm <= 0) { this.micT = { look: rand(-0.12, 0.12), smile: rand(-0.06, 0.08), tilt: rand(-0.05, 0.05) }; this.nm = rand(1.6, 3.6); }
    for (const k in this.mic) this.mic[k] = lerp(this.mic[k], this.micT[k], 1 - Math.exp(-dt * 2));
    const b = Math.sin(this.ph), Lg = this.laugh; const sh = Lg * Math.abs(Math.sin(G.t * 21)) * 2.4;
    const ta = -PI / 2 + 0.1 + this.lean + (this.sipLean || 0) + b * 0.01 - Lg * 0.14 * (0.6 + 0.4 * Math.sin(G.t * 5)); const ux = Math.cos(ta), uy = Math.sin(ta), nx = -uy, ny = ux;
    const ch = [ux * (46 + b * 1.1), uy * (46 + b * 1.1) - sh]; const na = 0.08 + this.nod + (this.sipNod || 0) - Lg * 0.22 + noise2(G.t * 0.2, 11) * 0.04;
    const hd = [ch[0] + Math.cos(ta + na) * 33, ch[1] + Math.sin(ta + na) * 33 + b * 0.4 - sh * 0.4]; const rot = ta + na + PI / 2 + this.tilt + this.mic.tilt;
    const shA = [ch[0] - ux * 9 - nx * 11, ch[1] - uy * 9 - ny * 11], shB = [ch[0] - ux * 9 + nx * 10, ch[1] - uy * 9 + ny * 10];
    const fy = (FL - this.y) / this.s - 9.5; const fa = [19, fy], fb = [33, fy];
    const hipA = [-nx * 8 + ux * 4, -ny * 8 + uy * 4], hipB = [nx * 8 + ux * 4, ny * 8 + uy * 4];
    const kA = ik(hipA[0], hipA[1], fa[0], fa[1], 27, 25, -1), kB = ik(hipB[0], hipB[1], fb[0], fb[1], 27, 25, -1);
    // le bras de derrière, posé le long du corps (on n'en voit presque rien)
    this.armA = solveArm(shA, { x: shA[0] - 2, y: shA[1] + 31, a: PI / 2 + 0.3, pose: 'relax' }, [0, 0], -1);
    this.J = { ch, hd, rot, ux, uy, nx, ny, shA, shB, fa, fb, hipA, hipB, kA, kB, b };
  }
  leg(ctx, hip, kn, f, seed) {
    tube(ctx, [hip, kn, f], 20, 16, seed, { color: NEL.pants, flat: true }); const fx = f[0] + 2, fy = f[1] + 2;
    const ft = closedSpline([[fx - 7, fy - 6], [fx + 6, fy - 7], [fx + 14, fy - 2], [fx + 14, fy + 4], [fx + 8, fy + 7.5], [fx - 4, fy + 7.5], [fx - 8, fy + 2]], 4); stroke(ctx, [ft], { w: 3, seed, double: false, halo: 1 }); fill(ctx, [ft], NEL.shoe, 1, seed, 0.6);
  }
  draw(ctx, layer) {
    const J = this.J; ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.s * this.flip, this.s); ink.local = this.s; const look = { sleeve: NEL.sw, cuffC: NEL.swd, skin: NEL.skin, mood: 1 };
    if (layer === 'front') { if (this.arm) drawArm(ctx, this.arm, { ...look, seed: 33, own: this.own }); ctx.restore(); ink.local = 1; return; }
    const backP = drawArm(ctx, this.armA, { ...look, seed: 31 }); this.leg(ctx, J.hipA, J.kA, J.fa, 41);
    const { ch, ux, uy, nx, ny } = J; const P = (bx, by, n, u) => [bx + nx * n + ux * u, by + ny * n + uy * u];
    const body = closedSpline([P(ch[0], ch[1], -10, 3), P(ch[0], ch[1], -21, -12), P(ch[0] * 0.45, ch[1] * 0.45, -25, 0), P(0, 0, -23, -5), P(0, 0, 0, -10), P(0, 0, 23, -5), P(ch[0] * 0.45, ch[1] * 0.45, 24, 0), P(ch[0], ch[1], 20, -12), P(ch[0], ch[1], 10, 3), P(ch[0], ch[1], 0, 6)], 5);
    /* le contour du buste : doré seulement hors du bras de derrière (là où ils se rejoignent, un trait fin et sombre) */
    stroke(ctx, [body], { w: 1.3, color: innerLine(1), a: 0.6, seed: 51, double: false, halo: 0 }); ctx.save(); clipOut(ctx, backP); stroke(ctx, [body], { w: 3.4, seed: 51, double: false, halo: 1.3 }); ctx.restore(); const bp = fill(ctx, [body], NEL.sw, 1, 51, 0.8);
    ctx.save(); ctx.clip(bp); const g = ctx.createLinearGradient(ch[0] * 0.5 + nx * 22, ch[1] * 0.5 + ny * 22, ch[0] * 0.5 - nx * 22, ch[1] * 0.5 - ny * 22); g.addColorStop(0, 'rgba(255,240,255,0.14)'); g.addColorStop(1, 'rgba(10,5,30,0.3)'); ctx.fillStyle = g; ctx.fillRect(-70, -120, 140, 160);
    const o0 = P(ch[0], ch[1], 7, -4), o1 = P(0, 0, 8, -8); stroke(ctx, [[o0[0], o0[1], o1[0], o1[1]]], { w: 1, a: 0.45, double: false, halo: 0 }); // le gilet ouvert, trois boutons
    for (let i = 1; i <= 3; i++) { const q = P(ch[0] * (1 - i * 0.24), ch[1] * (1 - i * 0.24), 10.5, 0); ctx.fillStyle = '#f1e2c4'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(q[0], q[1], 1.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
    // l'écharpe : un boudin moelleux autour du cou, un pan qui tombe devant
    const hc = P(ch[0], ch[1], -1, 2); const ring = []; for (let k = 0; k <= 24; k++) { const a = (k / 24) * TAU; const c = Math.cos(a) * 18 * (1 + 0.05 * Math.sin(a * 4)), sn = Math.sin(a) * 8.5; ring.push(hc[0] + nx * c + ux * sn, hc[1] + ny * c + uy * sn); }
    const tail0 = P(ch[0], ch[1], 10, -2), tail1 = P(ch[0], ch[1], 14 + Math.sin(G.t * 1.3) * 1.2, -26); tube(ctx, [tail0, [lerp(tail0[0], tail1[0], 0.5) + 1, lerp(tail0[1], tail1[1], 0.5)], tail1], 10, 9, 57, { color: NEL.scarfD, flat: true });
    stroke(ctx, [ring], { w: 2.6, seed: 55, double: false, halo: 1 }); const ringP = fill(ctx, [ring], NEL.scarf, 1, 55, 0.6);
    stroke(ctx, [[hc[0] + nx * -10 + ux * 5, hc[1] + ny * -10 + uy * 5, hc[0] + nx * -6 + ux * -5, hc[1] + ny * -6 + uy * -5], [hc[0] + nx * 4 + ux * 6, hc[1] + ny * 4 + uy * 6, hc[0] + nx * 8 + ux * -5, hc[1] + ny * 8 + uy * -5]], { w: 0.9, a: 0.4, color: '#6b4a2a', double: false, halo: 0 });
    this.leg(ctx, J.hipB, J.kB, J.fb, 43);
    { const hp = new Path2D(); hp.ellipse(J.hd[0], J.hd[1], 29, 27, J.rot, 0, TAU); this.own = [bp, ringP, hp]; }
    nelHead(ctx, J.hd[0], J.hd[1], J.rot, { look: this.lookV, open: (1 - this.blink) * (1 - this.close), smile: this.smile + this.mic.smile, worry: this.worry, mouth: Math.max(this.mouth, G.talk?.who === 'other' && G.t < G.talk.until ? 0.2 + 0.35 * Math.abs(Math.sin(G.t * 14.5)) : 0), laugh: this.laugh, breath: J.b });
    ctx.restore(); ink.local = 1;
  }
}
function nelHead(ctx, x, y, rot, o) {
  const { look = 0, open = 1, smile = 0, mouth = 0, laugh = 0, breath = 0, worry = 0 } = o; const t = G.t; const R = 29, RY = 27; const fx = clamp(look, -1, 1) * 7;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  // sur le dessus : une petite tige, deux feuilles rondes, une fleur rose, et une vrille qui ressort comme une mèche
  const sw = Math.sin(t * 1.5) * 0.07 + laugh * Math.sin(t * 19) * 0.16; const by = -RY + 4; const ox = fx * 0.4 + 3;
  const top = [ox + Math.sin(sw) * 18, by - 17]; stroke(ctx, [[ox, by + 4, ox + 1 + sw * 8, by - 7, top[0], top[1]]], { w: 2.6, color: INK, double: false, halo: 0.8 }); stroke(ctx, [[ox, by + 4, ox + 1 + sw * 8, by - 7, top[0], top[1]]], { w: 1.3, color: '#7fbf7a', double: false, halo: 0 });
  for (const sd of [-1, 1]) { const lp = leafPoly(ox + sw * 5, by - 6, -PI / 2 + sd * 1.05 + sw, 11, 4.2); stroke(ctx, [lp], { w: 2.6, double: false, halo: 1 }); fill(ctx, [lp], '#86c27e', 1, 60 + sd, 0.4); }
  const cur = []; for (let i = 0; i <= 22; i++) { const u = i / 22; const a = PI * 0.95 + u * 4.6 + sw; const r = 10 * (1 - u * 0.75); cur.push(ox - 9 + Math.cos(a) * r - u * 4, by - 4 + Math.sin(a) * r * 0.9 - u * 3); } stroke(ctx, [cur], { w: 2.4, color: INK, double: false, halo: 0.8 }); stroke(ctx, [cur], { w: 1.1, color: '#7fbf7a', double: false, halo: 0 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t * 0.15; const px = top[0] + Math.cos(a) * 4.6, py = top[1] + Math.sin(a) * 4.6; const pp = blob(px, py, 3.6, 3.6, i, 0.05, 14); stroke(ctx, [pp], { w: 2, double: false, halo: 0.8 }); fill(ctx, [pp], NEL.flower, 1, i, 0.3); }
  ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(top[0], top[1], 2.4, 0, TAU); ctx.fill();
  const face = []; for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU; const cx = Math.cos(a), cy = Math.sin(a); const rr = 1 + 0.025 * Math.sin(a * 3 + 1) - (cy > 0 ? 0.05 * cy * cy : 0); face.push(cx * R * rr * (1 + breath * 0.01), cy * RY * rr); } face.push(face[0], face[1]);
  stroke(ctx, [face], { w: 3.6, seed: 61, double: false, halo: 1.4 }); const fp = fill(ctx, [face], NEL.skin, 1, 61, 0.45);
  ctx.save(); ctx.clip(fp); const g = ctx.createRadialGradient(-8 + fx * 0.5, -12, 2, 0, 2, R * 1.25); g.addColorStop(0, 'rgba(255,246,232,0.3)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,50,90,0.3)'); ctx.fillStyle = g; ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8); ctx.restore();
  for (const bx of [-13 + fx * 1.1, 13 + fx * 0.9]) { const gr = ctx.createRadialGradient(bx, 9, 0, bx, 9, 7); gr.addColorStop(0, `rgba(240,120,130,${0.5 + laugh * 0.3})`); gr.addColorStop(1, 'rgba(240,120,130,0)'); ctx.fillStyle = gr; ctx.fillRect(bx - 8, 3, 16, 12); }
  const ey = 2; const happy = laugh > 0.25 || smile > 0.7;
  for (const ex of [-9 + fx * 1.15, 9 + fx * 0.9]) {
    if (open < 0.25 || happy) stroke(ctx, `M${N(ex - 3.4)} ${ey + 1.4} Q${N(ex)} ${ey - 2.6} ${N(ex + 3.4)} ${ey + 1.4}`, { w: 1.6, color: '#2b1b2e', double: false, halo: 0 });
    else { const h = 4.2 * open; ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex + look * 0.6, ey, 2.8, h, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,248,236,0.95)'; ctx.beginPath(); ctx.arc(ex + look * 0.6 + 0.9, ey - h * 0.4, 0.95, 0, TAU); ctx.fill(); }
    const out = ex < fx ? -1 : 1; stroke(ctx, `M${N(ex + out * 2.6)} ${ey - 2.6} l${N(out * 2.4)} -2.2`, { w: 1, color: '#2b1b2e', a: 0.8, double: false, halo: 0 }); // un cil
    // les sourcils qui se froncent un peu, quand elle s'inquiète pour lui
    if (worry > 0.05) { const inner = ex < fx ? 1 : -1; stroke(ctx, `M${N(ex - 3 * inner)} ${N(ey - 7.2)} Q${N(ex)} ${N(ey - 8.2 - worry)} ${N(ex + 2.8 * inner)} ${N(ey - 9 - worry * 2.4)}`, { w: 1.1, color: '#3b2a3e', a: 0.6 * Math.min(1, worry * 1.5), double: false, halo: 0 }); }
  }
  const mx = fx * 1.05, my = 12.5; const mo = Math.max(mouth, laugh * (0.6 + 0.4 * Math.abs(Math.sin(t * 17))));
  if (mo > 0.12) { ctx.fillStyle = '#6a2a3a'; ctx.beginPath(); ctx.moveTo(mx - 3 - mo * 2, my - 1); ctx.quadraticCurveTo(mx, my + 2 + mo * 7, mx + 3 + mo * 2, my - 1); ctx.closePath(); ctx.fill(); }
  else { const w = 3.4 + smile * 2.4, c = smile * 2.4; stroke(ctx, `M${N(mx - w / 2)} ${N(my - c * 0.35)} Q${N(mx)} ${N(my + c * 1.5)} ${N(mx + w / 2)} ${N(my - c * 0.35)}`, { w: 1.3, color: '#5a2a3a', double: false, halo: 0 }); }
  ctx.restore();
}

// ---------- La photo (un dessin d'enfance, couleurs un peu passées) ----------
const PH_W = 150, PH_H = 178; const IMG = { x0: -65, y0: -79, x1: 65, y1: 51 };
function kid(ctx, x, y, r, who, t, o = {}) { // une petite tête d'enfant, version photo
  const L = LINE;
  if (who === 'elle') { ctx.strokeStyle = L; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x, y - r * 0.9); ctx.lineTo(x + 1, y - r * 1.6); ctx.stroke(); ctx.fillStyle = NEL.flower; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.beginPath(); ctx.arc(x + 1 + Math.cos(a) * r * 0.25, y - r * 1.7 + Math.sin(a) * r * 0.25, r * 0.2, 0, TAU); ctx.fill(); } }
  ctx.fillStyle = '#f6cfae'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = L; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = L; const lk = o.look || 0; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.33 + lk, y + r * 0.05, r * 0.11, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(240,120,120,0.45)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * 0.55, y + r * 0.35, r * 0.17, 0, TAU); ctx.fill(); }
  ctx.beginPath(); if (o.o) { ctx.fillStyle = '#6a2a3a'; ctx.arc(x + lk, y + r * 0.42, r * 0.16, 0, TAU); ctx.fill(); } else { ctx.strokeStyle = L; ctx.lineWidth = 0.9; ctx.arc(x + lk, y + r * 0.28, r * 0.24, 0.3, PI - 0.3); ctx.stroke(); }
}
const SL = (ctx, pts, w = 1.1, c = LINE) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.stroke(); };
const SF = (ctx, pts, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); };
/** Le spectacle de fin d'année : il était déguisé en carotte, elle en fleur. */
function photoScene(ctx, t) {
  const g = ctx.createLinearGradient(0, IMG.y0, 0, IMG.y1); g.addColorStop(0, '#3b2a46'); g.addColorStop(1, '#6a4a52'); ctx.fillStyle = g; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
  const sg = ctx.createRadialGradient(0, -10, 4, 0, 0, 70); sg.addColorStop(0, 'rgba(255,236,190,0.75)'); sg.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = sg; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
  SF(ctx, [-65, -79, -40, -79, -46, -20, -38, 51, -65, 51], '#9c3e4e'); SF(ctx, [65, -79, 40, -79, 46, -20, 38, 51, 65, 51], '#9c3e4e'); SL(ctx, [-40, -79, -46, -20, -38, 51], 1); SL(ctx, [40, -79, 46, -20, 38, 51], 1);
  SF(ctx, [-65, 38, 65, 38, 65, 51, -65, 51], '#8a6a52'); SL(ctx, [-65, 38, 65, 38], 0.9);
  const wb = Math.sin(t * 2.2) * 0.12; ctx.save(); ctx.translate(-8, 38); ctx.rotate(wb); ctx.translate(8, -38);
  for (const sd of [-1, 0, 1]) { const lp = leafPoly(-8 + sd * 5, -30, -PI / 2 + sd * 0.5, 22, 5); SF(ctx, lp, '#6fae5e'); SL(ctx, lp, 0.9); }
  SF(ctx, [-26, -30, 10, -30, -8, 38], '#ef8a3a'); SL(ctx, [-26, -30, 10, -30, -8, 38, -26, -30], 1.2); for (const y of [-14, 2, 18]) SL(ctx, [-20 + (y + 30) * 0.22, y, -12 + (y + 30) * 0.05, y + 2], 0.8);
  kid(ctx, -8, -14, 8.5, 'lui', t, { o: true }); ctx.restore();
  const cy = 8 + Math.sin(t * 3 + 1) * 1.5; for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + t * 0.3; ctx.fillStyle = '#f4b3c4'; ctx.beginPath(); ctx.arc(32 + Math.cos(a) * 11, cy + Math.sin(a) * 11, 6, 0, TAU); ctx.fill(); ctx.strokeStyle = LINE; ctx.lineWidth = 0.7; ctx.stroke(); }
  kid(ctx, 32, cy, 8, 'elle', t); SF(ctx, [28, cy + 10, 36, cy + 10, 37, 38, 27, 38], '#7cb46d');
}

// ---------- Le gros plan des mains (repère propre, caméra vers 204, 520, zoom 1.75) ----------
// Les deux mains sont sur une même diagonale (sa main à lui monte du coin bas gauche, celle de Nélya descend du haut à
// droite) : c'est plus intime, et ça remplit le cadre vertical du téléphone. C : centre ; d : direction (vers elle) ;
// L0 → L1 : distance de son poignet au centre, au départ et à l'arrivée ; her : distance du poignet de Nélya au centre.
const INS = { cx: 204, cy: 580, dx: 0.877, dy: -0.479, L0: 112, L1: 2, touch: 0.8, S: 36, her: 80 };
/** Son poignet à lui (u : 0 au départ, 1 posé dans sa main), et celui de Nélya. */
const insW = (u) => { const l = lerp(INS.L0, INS.L1, u); return [INS.cx - INS.dx * l, INS.cy - INS.dy * l]; };
const insH = (k = 0) => [INS.cx + INS.dx * (INS.her - k), INS.cy + INS.dy * (INS.her - k)];
const insA = Math.atan2(INS.dy, INS.dx); // l'angle de sa main (et celui de Nélya, retourné)
const SAY = 'Ça peut aller…';

// ---------- Les passants, derrière la vitrine ----------
// De petits habitants du même monde que lui : une tête ronde de mochi, des feuilles ou une fleur sur le dessus, un
// manteau pastel, une écharpe, un sac… Ils marchent (le pas, le balancement des bras, le corps qui monte un peu), seuls
// ou à deux en bavardant, s'arrêtent devant une vitrine, ou prennent un café en terrasse. Loin, ils restent discrets.
const FOLKS = [
  // à deux, qui bavardent en marchant
  { x: 300, v: -10.5, s: 0.62, z: 1, coat: '#9cc9b4', coat2: '#7fae99', pants: '#4a4a78', skin: '#f2cfae', top: 'leaf', leaf: '#8cc07e', scarf: '#ec9aa8', h: 1.05, talk: 'b' },
  { x: 326, v: -10.5, s: 0.56, z: 1, coat: '#c3b0e0', coat2: '#a592c8', pants: '#3f3b6a', skin: '#f5d2b4', top: 'flower', flower: '#f6a7bd', bag: '#e9c48a', h: 0.95, talk: 'a', pair: 0 },
  // seul, au loin, sac en bandoulière ; il s'arrête un moment devant la boutique à l'auvent
  { x: 60, v: 13, s: 0.46, z: 0, coat: '#f1b9a0', coat2: '#d89a82', pants: '#4b3f63', skin: '#efc9a8', top: 'beret', hat: '#7d6aa6', bag: '#c98f74', h: 1.1, stopAt: 196 },
  // un petit, en ciré jaune, une grande feuille sur la tête : il trottine
  { x: 150, v: 17, s: 0.46, z: 1, coat: '#f3d784', coat2: '#d9bb62', pants: '#5a5a8a', skin: '#f6d3b5', top: 'sprout', leaf: '#9ccf86', h: 0.82, hop: 1 },
  // loin, avec un bouquet
  { x: 210, v: -8, s: 0.42, z: 0, coat: '#a9c7e6', coat2: '#8aaacb', pants: '#3e4670', skin: '#f0caa9', top: 'leaf', leaf: '#86b87a', scarf: '#f0c26a', bouquet: 1, h: 1 },
];
/** Un passant (x, y : ses pieds ; f.dir : sens de marche). Repère local tourné vers +x, unité ≈ pixel à l'échelle 1. */
function drawPasser(ctx, f, t) {
  const s = f.s, w = f.walk ?? 1, ph = f.ph; const bob = -Math.abs(Math.sin(ph)) * 1.6 * w - (f.hop ? Math.abs(Math.sin(ph)) * 1.4 * w : 0); const sway = Math.sin(ph) * 0.035 * w;
  ctx.save(); ctx.translate(f.x, f.y); ctx.scale(s * f.dir, s); const il = ink.local; ink.local = il * s; ctx.globalAlpha = f.a ?? 1;
  const H = f.h || 1; const hip = -13 * H, shY = hip - 21 * H; const lw = { w: 2.4, double: false, halo: 0.9 };
  ctx.translate(0, bob); ctx.rotate(sway);
  const leg = (o, seed) => { const fx = Math.sin(ph + o) * 6.5 * w, lift = Math.max(0, Math.cos(ph + o)) * 3.4 * w; const hx = o ? 2.5 : -1.5;
    tube(ctx, [[hx, hip + 1], [(hx + fx) / 2 + 0.8, hip / 2 - lift * 0.4], [fx, -2.6 - lift]], 7, 6.2, seed, { color: f.pants, flat: true });
    const sb = blob(fx + 1.8, -2.2 - lift, 4.4, 2.9, seed, 0.05, 12); stroke(ctx, [sb], { ...lw, w: 2, seed }); fill(ctx, [sb], f.shoe || '#6a4a5a', 1, seed, 0.4); };
  // les bras sortent du manteau d'un seul trait : pas de liseré doré là où la manche rejoint le buste (own)
  const arm = (o, seed, c, own) => { const sw = -Math.sin(ph + o) * 5.5 * w; const sh = [o ? 5 : -3, shY + 4]; const hd = f.gest && !o ? [9, shY + 6 + Math.sin(t * 5) * 1.5] : [sh[0] + sw, shY + 17 * H];
    const e = [(sh[0] + hd[0]) / 2 - 1.2, (sh[1] + hd[1]) / 2 + 0.5]; const T = tube(ctx, [sh, e, hd], 6, 5, seed, { color: c, flat: true, own, root: 0.4 });
    const hb = blob(hd[0] + 0.5, hd[1] + 1, 2.8, 2.8, seed + 1, 0.05, 10); stroke(ctx, [hb], { ...lw, w: 1.6, seed }); fill(ctx, [hb], f.skin, 1, seed, 0.3); return { hd, p: T.path }; };
  const backArm = arm(PI, 3, f.coat2); leg(PI, 5);
  // le manteau : rond comme un haricot, plus large en bas
  const coat = `M${-6 * H} ${shY} Q${-13} ${(shY + hip) / 2} ${-12.5} ${hip + 3} Q0 ${hip + 6.5} 12.5 ${hip + 3} Q13 ${(shY + hip) / 2} ${6 * H} ${shY} Q0 ${shY - 3} ${-6 * H} ${shY} Z`;
  leg(0, 7); stroke(ctx, coat, { w: 1.1, color: innerLine(1), a: 0.6, seed: 9, double: false, halo: 0 }); ctx.save(); clipOut(ctx, [backArm.p]); stroke(ctx, coat, { ...lw, w: 2.6, seed: 9 }); ctx.restore(); const coatP = fill(ctx, coat, f.coat, 1, 9, 0.6);
  stroke(ctx, `M1 ${shY + 2} L1.5 ${hip + 4}`, { w: 0.8, a: 0.4, double: false, halo: 0 }); // la fermeture du manteau
  if (f.bag) { stroke(ctx, `M-5 ${shY + 1} L7 ${hip - 3}`, { w: 1.1, a: 0.8, double: false, halo: 0.3 }); const bg = blob(-6.5, hip - 1, 4.6, 4, 11, 0.05, 12); stroke(ctx, [bg], { ...lw, w: 1.8, seed: 11 }); fill(ctx, [bg], f.bag, 1, 11, 0.4); }
  const { hd } = arm(0, 13, f.coat, [coatP]);
  if (f.bouquet) { for (let i = 0; i < 3; i++) { const bx = hd[0] + 2 + i * 2.2, by = hd[1] - 8 - (i % 2) * 2.5; stroke(ctx, `M${N(hd[0] + 1)} ${N(hd[1])} L${N(bx)} ${N(by)}`, { w: 0.9, color: '#5f9a5a', double: false, halo: 0 }); ctx.fillStyle = ['#f6a7bd', '#f3d784', '#c3b0e0'][i]; ctx.beginPath(); ctx.arc(bx, by, 2.2, 0, TAU); ctx.fill(); } }
  // l'écharpe autour du cou, un pan qui flotte un peu
  if (f.scarf) { const sc = blob(0.5, shY + 0.5, 8.5, 3.2, 15, 0.05, 14); stroke(ctx, [sc], { ...lw, w: 1.9, seed: 15 }); fill(ctx, [sc], f.scarf, 1, 15, 0.4); tube(ctx, [[-3, shY + 2], [-5 - w * 1.5, shY + 8 + Math.sin(ph * 2) * 0.8 * w]], 4, 3.6, 16, { color: f.scarf, flat: true }); }
  // la tête : un mochi, deux petits yeux, des joues roses ; elle regarde où elle va (ou son voisin, en bavardant)
  const r = 13.5 * (0.92 + H * 0.08), hx = 1, hy = shY - r * 0.86 + 1.5; const lk = clamp(f.look ?? 0.55, -1, 1); const nod = f.nod || 0;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(nod * 0.12 + sway * 0.5);
  const face = blob(0, 0, r, r * 0.92, 21 + (f.seed || 0), 0.025, 26); stroke(ctx, [face], { ...lw, w: 2.8, seed: 21, halo: 1.2 }); fill(ctx, [face], f.skin, 1, 21, 0.4);
  for (const sd of [-1, 1]) { const ex = sd * r * 0.33 + lk * r * 0.3, ey = r * 0.06; const bl = ctx.createRadialGradient(ex + sd * 1.2, ey + r * 0.32, 0, ex + sd * 1.2, ey + r * 0.32, r * 0.3); bl.addColorStop(0, 'rgba(240,130,140,0.5)'); bl.addColorStop(1, 'rgba(240,130,140,0)'); ctx.fillStyle = bl; ctx.fillRect(ex - r * 0.35, ey, r * 0.75, r * 0.6);
    if ((f.blink || 0) > 0.5 || f.happy) stroke(ctx, `M${N(ex - 2)} ${N(ey + 0.6)} Q${N(ex)} ${N(ey - 1.6)} ${N(ex + 2)} ${N(ey + 0.6)}`, { w: 1.2, color: '#2b1b2e', double: false, halo: 0 });
    else { ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex, ey, 1.5, 2.1, 0, 0, TAU); ctx.fill(); } }
  const mx = lk * r * 0.32, my = r * 0.46; if ((f.mouth || 0) > 0.15) { ctx.fillStyle = '#6a2a3a'; ctx.beginPath(); ctx.ellipse(mx, my + 0.6, 1.4, 0.8 + f.mouth * 1.6, 0, 0, TAU); ctx.fill(); } else stroke(ctx, `M${N(mx - 2)} ${N(my - 0.4)} Q${N(mx)} ${N(my + 1.5)} ${N(mx + 2)} ${N(my - 0.4)}`, { w: 1, color: '#5a2a3a', double: false, halo: 0 });
  // sur le dessus : deux feuilles, une pousse, une fleur ou un béret
  const top = -r * 0.9, sw2 = Math.sin(t * 1.6 + (f.seed || 0)) * 0.08 - f.dir * 0.05 * w;
  if (f.top === 'leaf' || f.top === 'sprout') { const L = f.top === 'sprout' ? 15 : 10; for (const sd of [-1, 1]) { const lp = leafPoly(0, top, -PI / 2 + sd * (f.top === 'sprout' ? 0.55 : 0.8) + sw2, L * (sd > 0 ? 1 : 0.85), L * 0.42); stroke(ctx, [lp], { ...lw, w: 2, seed: 23 + sd }); fill(ctx, [lp], f.leaf, 1, 23 + sd, 0.4); } }
  else if (f.top === 'flower') { stroke(ctx, `M0 ${N(top + 2)} Q1 ${N(top - 4)} ${N(sw2 * 20)} ${N(top - 8)}`, { w: 1.3, color: '#5f9a5a', double: false, halo: 0.4 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; const pp = blob(sw2 * 20 + Math.cos(a) * 3, top - 8 + Math.sin(a) * 3, 2.4, 2.4, i, 0.05, 10); fill(ctx, [pp], f.flower, 1, i, 0.3); } ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(sw2 * 20, top - 8, 1.6, 0, TAU); ctx.fill(); }
  else if (f.top === 'beret') { const bt = blob(-1, top + 2.5, r * 0.82, r * 0.32, 27, 0.04, 16); stroke(ctx, [bt], { ...lw, w: 2, seed: 27 }); fill(ctx, [bt], f.hat, 1, 27, 0.4); stroke(ctx, `M0 ${N(top - 1)} l0.6 -2.4`, { w: 1.2, double: false, halo: 0 }); }
  ctx.restore();
  ctx.restore(); ink.local = il; ctx.globalAlpha = 1;
}
/** Deux habitués attablés en terrasse, en face : ils bavardent ; l'un boit son café, de temps en temps. */
function drawSitter(ctx, x, y, dir, f, t) {
  const s = 0.44; ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); const il = ink.local; ink.local = il * s; const lw = { w: 2.4, double: false, halo: 0.9 };
  tube(ctx, [[0, -16], [12, -16], [13, 0]], 7, 6, 31, { color: f.pants, flat: true }); const sb = blob(15, -2, 4.4, 2.9, 31, 0.05, 12); stroke(ctx, [sb], { ...lw, w: 2 }); fill(ctx, [sb], '#6a4a5a', 1, 31, 0.4);
  const shY = -38, coat = `M-6 ${shY} Q-12 -26 -11 -13 Q2 -10 11 -14 Q12 -26 6 ${shY} Q0 ${shY - 3} -6 ${shY} Z`; stroke(ctx, coat, { ...lw, w: 2.6, seed: 33 }); fill(ctx, coat, f.coat, 1, 33, 0.6);
  if (f.scarf) { const sc = blob(0.5, shY + 0.5, 8, 3, 35, 0.05, 14); stroke(ctx, [sc], { ...lw, w: 1.9 }); fill(ctx, [sc], f.scarf, 1, 35, 0.4); }
  const sip = f.sips ? Math.max(0, Math.sin(t * 0.45 + f.seed)) ** 6 : 0; const hd = [lerp(12, 7, sip), lerp(-22, shY - 2, sip)]; tube(ctx, [[4, shY + 4], [8, -24], hd], 6, 5, 37, { color: f.coat2, flat: true });
  if (f.sips) { ctx.save(); ctx.translate(hd[0] + 3, hd[1] + 1); ctx.rotate(-sip * 0.5); const cp = 'M-3 -6 L3 -6 L2.4 0 L-2.4 0 Z'; fill(ctx, cp, '#f1e4cd', 1, 39, 0.3); stroke(ctx, cp, { ...lw, w: 1.6 }); ctx.restore(); }
  const hb = blob(hd[0], hd[1] + 1, 2.8, 2.8, 41, 0.05, 10); stroke(ctx, [hb], { ...lw, w: 1.6 }); fill(ctx, [hb], f.skin, 1, 41, 0.3);
  const r = 13.5, talk = f.talk ? Math.max(0, Math.sin(t * 7 + f.seed)) * (Math.sin(t * 0.7 + f.seed) > 0 ? 1 : 0) : 0;
  ctx.save(); ctx.translate(1, shY - r * 0.86 + 1.5 + sip * 1.5); ctx.rotate(Math.sin(t * 0.9 + f.seed) * 0.04 + sip * 0.12);
  const face = blob(0, 0, r, r * 0.92, 43 + f.seed, 0.025, 26); stroke(ctx, [face], { ...lw, w: 2.8, halo: 1.2 }); fill(ctx, [face], f.skin, 1, 43, 0.4);
  for (const sd of [-1, 1]) { const ex = sd * r * 0.33 + r * 0.2, ey = r * 0.06; if (sip > 0.3 || (t + f.seed) % 4.3 < 0.12) stroke(ctx, `M${N(ex - 2)} ${N(ey + 0.6)} Q${N(ex)} ${N(ey - 1.6)} ${N(ex + 2)} ${N(ey + 0.6)}`, { w: 1.2, color: '#2b1b2e', double: false, halo: 0 }); else { ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex, ey, 1.5, 2.1, 0, 0, TAU); ctx.fill(); }
    const bl = ctx.createRadialGradient(ex, ey + r * 0.32, 0, ex, ey + r * 0.32, r * 0.3); bl.addColorStop(0, 'rgba(240,130,140,0.5)'); bl.addColorStop(1, 'rgba(240,130,140,0)'); ctx.fillStyle = bl; ctx.fillRect(ex - r * 0.35, ey, r * 0.75, r * 0.6); }
  if (talk > 0.3) { ctx.fillStyle = '#6a2a3a'; ctx.beginPath(); ctx.ellipse(r * 0.22, r * 0.47, 1.3, 0.8 + talk * 1.4, 0, 0, TAU); ctx.fill(); } else stroke(ctx, `M${N(r * 0.22 - 2)} ${N(r * 0.44)} Q${N(r * 0.22)} ${N(r * 0.44 + 1.6)} ${N(r * 0.22 + 2)} ${N(r * 0.44)}`, { w: 1, color: '#5a2a3a', double: false, halo: 0 });
  const top = -r * 0.9; if (f.top === 'flower') { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; fill(ctx, [blob(Math.cos(a) * 3, top - 5 + Math.sin(a) * 3, 2.4, 2.4, i, 0.05, 10)], f.flower, 1, i, 0.3); } ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(0, top - 5, 1.6, 0, TAU); ctx.fill(); }
  else for (const sd of [-1, 1]) { const lp = leafPoly(0, top, -PI / 2 + sd * 0.8 + Math.sin(t * 1.3 + f.seed) * 0.06, 10, 4.2); stroke(ctx, [lp], { ...lw, w: 2 }); fill(ctx, [lp], f.leaf || '#8cc07e', 1, 47 + sd, 0.4); }
  ctx.restore(); ctx.restore(); ink.local = il;
}

// Les notes des éclats : en rapprochant sa main (un arpège qui monte et redescend, comme une boîte à musique), et
// les ampoules de la guirlande, de gauche à droite (la gamme pentatonique de ré, du grave à l'aigu).
const REACH = [71, 74, 78, 74, 81, 78, 83, 86, 85];
const GLOW = [66, 68, 70, 73, 75, 78, 75, 80, 78]; /* la même courbe, dans la gamme pentatonique de fa dièse du morceau « Les mains » */
const BULB = [0, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93, 95];
export class Retrouvailles {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.INS = INS; this.phase = 'intro'; this.shot = 'cafe'; this.tw = new Tw();
    // le café est encore éteint : on baisse les couleurs affichées du monde, sans toucher à leurs cibles (ce sont elles
    // qu'on sauvegarde) ; au contact, on lâche prise et le monde remonte de lui-même vers ses vraies couleurs
    this.keep = { warm: G.warmT }; this.lit = false; this.dull = true; this.dullW();
    const h = (this.hero = new Hero({ x: HX, y: SEAT, s: 1.2, pose: 'cafe' })); h.hunchK = 0.9; h.boots = '#e7bf4c'; h.sighMouth = 0.28; /* après la gorgée : un petit « ah », pas un « oh » */
    this.hv = { lean: 0, bow: 0, tilt: 0, look: 0.35, tr: 0 }; // sa posture (pilotée), et le tremblement de sa main
    const n = (this.nel = new Nelya({})); n.lookX = 0.1;
    // les tasses : la sienne (anse vers lui), celle de Nélya (anse vers elle) ; p : 0 posée, 1 tenue devant soi, 2 aux lèvres
    this.cups = { hero: { who: 'hero', sx: 178, x: 178, y: CUPY, rot: 0, p: 0, held: true, turn: 1, band: '#e98a72' }, nel: { who: 'nel', sx: 222, x: 222, y: CUPY, rot: 0, p: 1, held: true, turn: 1, band: '#7fb2c4' } };
    this.sips = { hero: new Sip(), nel: new Sip() }; this.sipBase = { hero: {}, nel: {} }; // une gorgée chacun, jamais en même temps
    this.steer = { hero: new Steer(() => this.cupSpot('hero')), nel: new Steer(() => this.cupSpot('nel')) };
    this.v = { sat: 0.86, dark: 0.68, lit: 0.22, veil: 0, dim: 0, glow: 0 }; // voile du café éteint, lumière, fondus de coupe
    this.grade = new Grade(); this.lav = new Lavis(7); this.lavI = new Lavis(13); lavisSprites();
    this.ans = { p: 0, n: 0, a: 1, on: false }; this.holding = false; this.ins = { u: 0, ut: 0, drag: null, push: 0, touch: false, tr: 0, her: 0 };
    this.photo = null; this.L = 0; this.held = false; this.ha = []; this.packet = null; this.gig = 0; this.bulbs = new Array(16).fill(0); this.sparks = []; this.pend = [];
    this.pass = FOLKS.map((f, i) => ({ ...f, dir: Math.sign(f.v), ph: rand(TAU), seed: i * 1.7, blink: 0, nb: rand(1, 4), stop: 0, look: 0.55 }));
    this.grain = Array.from({ length: 14 }, (_, i) => ({ y: 330 + i * 38 + rand(-10, 10), a: rand(-0.03, 0.03), w: rand(0.2, 0.5) }));
    this.motes = new Motes([90, 300, 250, 300, 380, 700, 150, 700], 46, { hue: 44, a: 0.75 }); Object.defineProperty(this, 'motesK', { get: () => (this.shot === 'cafe' ? this.v.lit : 0) });
    this.update(0);
  }
  dullW() { for (const k in G.color) G.color[k] = 0.1; G.warm = 0.36; }
  // ---------- les personnages ----------
  ch(who) { return who === 'hero' ? this.hero : this.nel; }
  mouth(who) { if (who === 'nel') return this.nel.mouthW(); const h = this.hero, J = h.J; const m = rot2(J.rot, h.look * 8 * 1.05, 12.5); return h.toWorld([J.hd[0] + m[0], J.hd[1] + m[1]]); }
  /** Le bord d'une tasse côté lèvres (monde), pour une tasse droite dont le pied est en (x, y). */
  rimAt(who, x, y) { const f = this.ch(who).flip; return { x: x + f * RIM[0], y: y + RIM[1] }; }
  /** Où doit être le bord de la tasse côté lèvres (monde), et son inclinaison : posée, tenue devant soi, ou en
   *  train de boire (elle monte en arc doux depuis là où elle était, vient contre la lèvre, s'incline). */
  cupWant(who) {
    const C = this.cups[who], P = this.ch(who), f = P.flip; const hw = P.toWorld([40, -27]);
    const rest = this.rimAt(who, C.sx, CUPY), hold = this.rimAt(who, hw.x, hw.y);
    const pAt = (p) => { const u = clamp(p, 0, 1); return { x: lerp(rest.x, hold.x, smooth(0.15, 1, u)), y: lerp(rest.y, hold.y, smooth(0, 0.85, u)) }; };
    const S = this.sips[who];
    if (S.on || S.ab) { const v = S.v; const m = this.mouth(who); const lip = { x: m.x - f * 2.2, y: m.y + 5.2 }; /* le bord de la tasse contre la lèvre du bas */ const a = C.sip0 || pAt(C.p);
      /* l'arc : la tasse passe un peu devant, puis vient vers la bouche (elle ne monte pas en ligne droite) */
      const c = { x: lip.x + f * 13, y: lerp(a.y, lip.y, 0.62) }; const u = clamp(v.up, -0.05, 1), w = 1 - u;
      return { x: w * w * a.x + 2 * w * u * c.x + u * u * lip.x, y: w * w * a.y + 2 * w * u * c.y + u * u * lip.y, rot: -f * (0.46 * v.tip + 0.07 * Math.sin(clamp(u, 0, 1) * PI)) };
    }
    return { ...pAt(C.p), rot: 0 };
  }
  /** Le cadre de la main (repère local) qui tient cette tasse : le poing autour de l'anse, dans le prolongement de
   *  l'avant-bras (le poignet plie peu) ; c'est la tasse qui suit la main, jamais l'inverse. */
  cupSpot(who) {
    const W = this.cupWant(who), C = this.cups[who], P = this.ch(who), s = P.s; const gm = gripMug(C.turn ?? 1); const pin = P.toLocal(W.x, W.y); const S = ARM.S;
    const R = holdCup({ sh: P.J.shB, ua: ARM.ua, fa: ARM.fa, bend: 1, pin, pinCup: [RIM[0] / s, RIM[1] / s], grip: [gm[0] / s, gm[1] / s], hand: [(HGRIP[0] - 0.12) * S, HGRIP[1] * S], rot: P.flip * W.rot, a0: A0, flex: 0.62 });
    return { x: R.wr[0] - Math.cos(R.a) * S * 0.12, y: R.wr[1] - Math.sin(R.a) * S * 0.12, a: R.a, pose: 'grip' };
  }
  /** La tasse tenue suit la main, rigidement : son anse est dans le poing, là où la main est vraiment. */
  cupFromHand(who, A) {
    const C = this.cups[who], P = this.ch(who), s = P.s; const gm = gripMug(C.turn ?? 1); const g = rot2(A.a, HGRIP[0] * ARM.S, HGRIP[1] * ARM.S); const gl = [A.o[0] + g[0], A.o[1] + g[1]];
    const r = A.a - A0; const b = rot2(r, -gm[0] / s, -gm[1] / s); const w = P.toWorld([gl[0] + b[0], gl[1] + b[1]]); C.x = w.x; C.y = w.y; C.rot = P.flip * r;
  }
  /** Une main posée sur la table (monde), à plat ou détendue. */
  spot(who, wx, wy, a = 0, pose = 'relax') { const P = this.ch(who); const l = P.toLocal(wx, wy); return () => ({ x: l[0], y: l[1], a, pose }); }
  restSpot(who) { return who === 'hero' ? this.spot('hero', 150, TOP + 4, 0.06, 'relax') : this.spot('nel', 250, TOP + 4, 0.06, 'relax'); }
  /** Le sachet de graines tenu entre le pouce et l'index (il dépasse un peu de la main). */
  packetFromHand(who, A) { const P = this.ch(who); const g = rot2(A.a, (GRIP[0] + 0.62) * ARM.S, (GRIP[1] + 0.3) * ARM.S); const w = P.toWorld([A.o[0] + g[0], A.o[1] + g[1]]); this.packet.x = w.x; this.packet.y = w.y; this.packet.rot = P.flip * A.a * 0.6 - P.flip * 0.12; }
  packetSpot(who, wx, wy) { const P = this.ch(who); return () => { const l = P.toLocal(wx, wy); const g = rot2(0, (GRIP[0] + 0.62) * ARM.S, (GRIP[1] + 0.3) * ARM.S); return { x: l[0] - g[0], y: l[1] - g[1], a: 0, pose: 'pinch' }; }; }

  async enter() {
    const R = this.opts.replay; const h = this.hero, n = this.nel, T = this.tw, hv = this.hv, v = this.v;
    camSet(200, 574, 1.34); camTo(200, 588, 1.52, 0.1);
    audio.loop('room', true, 0.5); audio.hush(false, 0.5); if (!audio.musicOn) audio.startMusic(); audio.setWarm(0.12);
    reel.load().then(() => reel.decode()).catch(() => {}); // « Les mains » : le morceau du contact, chargé pendant la scène
    if (!R) await card('Chapitre sept', 'Malgré tout', 2.2);
    stamp('le lendemain, 10 h');
    // ---- 1. le café encore éteint : ils parlent à mi-voix ----
    await sleep(0.8);
    T.to(n, 'smile', 0.5, 0.8); await say('« Tu n’as pas changé. »', { pos: 'high', hold: 1.6 });
    T.to(h, 'smileX', 0.15, 0.8); await say('« Toi non plus. »', { hold: 1.3 });
    if (!R) { n.laugh = 0.22; this.giggle = 1; await say('« Menteur. »', { pos: 'high', hold: 1.2 }); n.laugh = 0; this.giggle = 0; T.to(n, 'smile', 0.35, 1); }
    // une gorgée, pour se donner une contenance : il soulève sa tasse par l'anse, la tête vient à sa rencontre ; elle,
    // un peu après lui (jamais en même temps), en boit une aussi
    await sleep(0.5); T.to(hv, 'look', 0.85, 1.2); const mine = this.drink('hero');
    await until(() => this.sips.hero.t > 4.6 || !this.sips.hero.on); const hers = this.drink('nel'); await mine; T.to(hv, 'look', 0.3, 1.2);
    await sleep(0.3); this.cups.hero.held = false; await this.steer.hero.go(this.restSpot('hero'), 0.9, 2);
    await hers; await sleep(0.9); // un silence ; la vapeur des tasses
    // ---- 2. la question (gros plan sur elle, elle le regarde, un temps) ----
    this.cutTo('nel', 4.1, 0.18); T.to(n, 'lookX', 0.35, 0.6); T.to(n, 'smile', 0.22, 1.2); audio.hush(true, 3); await sleep(1.2);
    T.to(n, 'tilt', 0.06, 1); await say('« Et toi… comment tu vas, vraiment ? »', { pos: 'high', hold: 2.7 });
    // ---- 3. lui : il cligne des yeux, les baisse un peu ; un silence ----
    this.cutTo('hero', 4.3, 0); h.blink = 1; await sleep(0.6); T.to(hv, 'bow', 0.16, 1.4); T.to(h, 'closeT', 0.42, 1.4); T.to(hv, 'look', 0.05, 1.4); T.to(h, 'smileX', -0.05, 1.4); await sleep(1.6);
    // ---- 4. sa réponse : c'est le joueur qui la fait venir (garder le doigt posé près de lui) ----
    const hp = h.head(); camTo(hp.x + 38, hp.y + 30, 2.8, 0.6); await sleep(0.6);
    this.ans.x = hp.x + 44; this.ans.y = hp.y + 10; this.phase = 'answer'; this.ans.on = true; this.hint = { kind: 'hold', x: hp.x + 56, y: hp.y + 4, label: 'Reste près de lui', key: 'cafe-answer', pace: 0.8, any: true };
    await until(() => this.ans.p >= 1); this.hint = null; this.phase = 'said'; this.holding = false; haptic('soft'); audio.note(audio.snap(4), { kind: 'piano', vel: 0.12 });
    await sleep(1.6); T.to(this.ans, 'a', 0, 1); await sleep(0.9); this.ans.on = false;
    // ---- 5. elle a compris : elle cligne des yeux, son sourire s'efface, elle penche la tête ----
    this.cutTo('nel', 4.4, 0); n.blinkNow(); T.to(n, 'smile', 0.02, 0.9); T.to(n, 'worry', 0.7, 0.9); T.to(n, 'tilt', 0.12, 1.2); T.to(n, 'lookX', 0.4, 0.6); await sleep(1.5);
    // elle pose sa tasse, délicatement, sur la soucoupe (la main tient l'anse jusqu'au bout), puis tend la main vers la sienne
    this.cut(214, 596, 2.15); camTo(206, 600, 2.25, 0.2); await sleep(0.4);
    await T.to(this.cups.nel, 'p', 0, 1.7, (u) => 1 - (1 - u) ** 2.6); this.clinkDown('nel'); await sleep(0.35); this.cups.nel.held = false;
    await this.steer.nel.go(this.spot('nel', 248, TOP + 4, 0.1, 'relax'), 0.5, 1); T.to(n, 'lean', 0.16, 1.8); T.to(n, 'worry', 0.4, 1.8);
    await this.steer.nel.go(this.spot('nel', 214, TOP + 4, 0.04, 'flat'), 1.8, 2); await this.steer.nel.go(this.spot('nel', 214, TOP + 3, 0.04, 'cup'), 0.7);
    this.cutTo('nel', 4.0, 0); T.to(n, 'worry', 0.25, 1.5); T.to(n, 'smile', 0.3, 1.5);
    await say('« Tu sais… je suis là, si tu veux. »', { pos: 'high', hold: 2.9 });
    reel.decode().catch(() => {}); // (si le son n'a pas encore pu être décodé : le contexte audio n'existait pas au début de la scène)
    // lui : il regarde la main tendue
    this.cutTo('hero', 4.2, 0); T.to(hv, 'look', 0.75, 0.5); T.to(h, 'closeT', 0.3, 0.6); await sleep(0.5); h.blink = 1; await sleep(1.1);
    // ---- 6. le gros plan : les deux mains sur la table ; c'est le joueur qui rapproche la sienne ----
    this.song = reel.ready && reel.intro(); if (this.song) audio.duckPad(0, 3); else hum.start(4); this.onT = 0; // l'intro du morceau (sinon la nappe rêveuse)
    this.shot = 'insert'; G.P.n = 0; h.noAura = true; camSet(204, 566, 1.72); camTo(204, 570, 1.8, 0.1); this.phase = 'reach';
    const h0 = this.insHand(0), h1 = this.insHand(INS.touch); this.hint = { kind: 'drag', x: h0[0], y: h0[1], x2: h1[0], y2: h1[1], label: 'Va vers sa main', key: 'cafe-reach' };
    await until(() => this.ins.touch); this.hint = null; this.phase = 'touch';
    // ---- 7. le contact : la couleur revient par là ----
    this.contact(); await sleep(3.1);
    this.cutTo('hero', 3.8, 0.12); h.noAura = false; T.to(h, 'closeT', 1, 0.9); T.to(hv, 'bow', 0.08, 2); T.to(hv, 'look', 0.4, 1); T.to(h, 'smileX', 0, 1); await sleep(1.0); h.sigh(); T.to(h, 'hunchK', 0.1, 2.5); h.rate = 0.8;
    await sleep(1.2); h.perkT = 1; await sleep(1.1); T.to(h, 'closeT', 0, 0.9); await sleep(0.5); T.to(h, 'smileX', 0.6, 1.3); T.to(h, 'blushX', 0.3, 1.3); await sleep(1.3);
    // le plan large : la couleur gagne le café, puis la rue derrière la vitrine
    this.cut(200, 584, 1.66, 0.25); camTo(200, 568, 1.48, 0.16); T.to(n, 'smile', 0.55, 2); T.to(n, 'worry', 0, 2);
    await until(() => this.lav.done); await sleep(0.3);
    // ---- 8. contemplation : ni texte, ni interface ; la musique monte, et l'on attend qu'elle revienne au motif ----
    const t8 = G.t; let p8 = null; await until(() => G.t - t8 > 4.2 && (this.song ? reel.time() >= (p8 ??= reel.nextBar(4)) - 0.4 : theme.at() >= theme.barT(9) - 0.4) || G.t - t8 > 6); h.rate = 1; camTo(200, 592, 2.0, 0.3);
    // ---- 9. après : en couleur ----
    await say('« Merci. »', { hold: 1.4 }); T.to(n, 'smile', 0.85, 0.8); await sleep(0.4);
    await say('« Ça m’a manqué, nous deux. »', { pos: 'high', hold: 1.8 });
    const t9 = G.t; const p9 = this.song ? reel.nextBar(2) : 0; await until(() => (this.song ? reel.time() >= p9 - 0.3 : theme.at() >= theme.barT(11) - 0.3) || G.t - t9 > 3.5); await say('« Moi aussi. »', { hold: 1.3 }); // sur la résolution
    if (this.song) reel.level(0.7, 4); else theme.level(0.7, 4); // la coda, sous les paroles
    // ils se lâchent doucement les mains
    this.steer.hero.go(this.restSpot('hero'), 1.3, 2); T.to(hv, 'lean', 0, 1.3); this.steer.nel.go(this.restSpot('nel'), 1.4, 2); T.to(n, 'lean', 0, 1.4); await sleep(1.6);
    // la photo du spectacle de fin d'année : le fou rire
    await say('« Oh ! J’ai retrouvé ça. »', { pos: 'high', hold: 1.3 });
    this.newPhoto(); await until(() => this.photo.k > 0.97); await sleep(0.8);
    T.to(h, 'worryX', 0.4, 0.3); h.mouth = 0.3; await say('« Oh non. »', { hold: 1 }); h.mouth = 0;
    n.laugh = 0.35; await say('« La carotte ! »', { hold: 1.2 }); /* en bas : en haut, la photo couvrirait la phrase */
    this.phase = 'laugh'; T.to(h, 'worryX', 0, 0.5); this.photo.out = true;
    this.hint = { kind: 'hold', x: 200, y: 540, label: 'Garde le doigt posé', key: 'cafe-laugh', pace: 0.7, any: true };
    await until(() => this.L >= 1); this.hint = null; this.phase = 'after';
    const first = await gather(this, 'rire', { x: 200, y: 530 });
    if (!first) return;
    // on reprend son souffle ; elle s'essuie un œil
    this.phase = 'calm'; await sleep(0.6);
    // elle s'essuie le coin de l'œil du bout de l'index, deux petits allers-retours, les yeux encore plissés
    const eye = (k) => () => { const J = n.J; const e = rot2(J.rot, 13 + k * 2, 5 + k * 2); const g = rot2(-1.75, 1.45 * ARM.S, 0); return { x: J.hd[0] + e[0] - g[0], y: J.hd[1] + e[1] - g[1], a: -1.75, pose: 'point' }; };
    await this.steer.nel.go(eye(0), 0.7, 2); await this.steer.nel.go(eye(1), 0.25); await this.steer.nel.go(eye(0), 0.25); await this.steer.nel.go(eye(1), 0.25);
    await this.steer.nel.go(this.restSpot('nel'), 0.8, 2);
    // le sachet de graines, de sa main à la sienne
    this.packet = { x: 0, y: 0, rot: 0, held: 'nel' }; await this.steer.nel.go(this.packetSpot('nel', 236, TOP - 18), 0.8, 2);
    await say('« Tiens. Pour ton balcon. »', { pos: 'high', hold: 1.2 }); T.to(n, 'lean', 0.12, 1.1); await this.steer.nel.go(this.packetSpot('nel', 204, TOP - 26), 1.1, 3);
    await this.steer.hero.go(this.packetSpot('hero', 192, TOP - 26), 1.1, 3); this.packet.held = 'hero'; audio.paper(0.12); haptic('tick');
    this.steer.nel.go(this.restSpot('nel'), 1.1, 2); T.to(n, 'lean', 0, 1.1); await this.steer.hero.go(this.packetSpot('hero', 170, TOP - 40), 1.1, 2); T.to(hv, 'look', 0.25, 0.6);
    await say('« Des graines de quoi ? »', { hold: 1.3 }); T.to(n, 'smile', 0.95, 0.5); await say('« Surprise. »', { pos: 'high', hold: 1.4 });
    await sleep(0.8); this.dir.next();
  }
  /** Une gorgée (voir sip.js) : la tasse part d'où elle est, vient aux lèvres, puis revient à sa place. */
  async drink(who) {
    const C = this.cups[who], P = this.ch(who), S = this.sips[who]; const b = this.sipBase[who];
    b.p = C.p; b.smile = who === 'hero' ? P.smileX : P.smile; C.sip0 = this.cupWant(who); S.start(); await until(() => !S.on);
    C.sip0 = null; if (who === 'hero') this.tw.to(P, 'smileX', b.smile + 0.12, 1.4); else this.tw.to(P, 'smile', b.smile + 0.1, 1.4);
  }
  /** Coupe franche (veil : un fondu au noir très bref, comme un raccord). */
  cut(x, y, z, veil = 0) { camSet(x, y, z); if (veil) this.v.veil = veil; }
  /** Gros plan sur un visage, avec une très lente avancée de la caméra. */
  cutTo(who, z = 4, veil = 0, dy = 16) { this.shot = 'cafe'; const p = this.ch(who).head(); const dx = who === 'hero' ? 12 : -12; this.cut(p.x + dx, p.y + dy, z, veil); camTo(p.x + dx * 0.9, p.y + dy - 2, z * 1.05, 0.12); }
  /** Un éclat de lumière et sa note, au même instant (c'est le même appel : ils ne peuvent pas se décaler). */
  /** Un éclat de lumière et sa note (m = 0 : la lumière seule, quand c'est le morceau enregistré qui joue la note). */
  chime(x, y, m, { vel = 0.3, size = 1, h = 44, shot = this.shot, soft = false } = {}) { this.sparks.push({ x, y, t0: G.t, size, h, shot, soft }); if (m) chime(m, { vel, pan: clamp((x - 200) / 220, -0.8, 0.8) }); }
  /** Ce point du monde est-il à l'écran ? */
  seen(x, y) { const V = view(); return x > V.x0 + 6 && x < V.x1 - 6 && y > V.y0 + 6 && y < V.y1 - 6; }
  /** Les éclats : un halo qui s'ouvre d'un coup et une petite étoile à quatre branches, puis tout s'éteint doucement. */
  drawSparks(ctx) {
    if (!this.sparks.length) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const e of this.sparks) { if (e.shot !== this.shot) continue; const a = G.t - e.t0; const up = e.soft ? 0.5 : 0.06; const k = a < up ? Math.sin((a / up) * PI / 2) : Math.pow(Math.max(0, 1 - (a - up) / (e.soft ? 1.8 : 1.2)), 2); if (k <= 0.005) continue;
      const S = e.size; glow(ctx, e.x, e.y, 18 * S * (0.7 + 0.5 * Math.min(1, a * 4)), e.h, 0.32 * k); glow(ctx, e.x, e.y, 5 * S, 48, 0.7 * k);
      const L = (9 + 7 * Math.min(1, a * 5)) * S * (0.6 + 0.4 * k); ctx.strokeStyle = `hsla(${e.h},90%,85%,${0.85 * k})`; ctx.lineWidth = 1.1 * Math.max(0.6, S * 0.6); ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(e.x - L, e.y); ctx.lineTo(e.x + L, e.y); ctx.moveTo(e.x, e.y - L * 1.15); ctx.lineTo(e.x, e.y + L * 1.15); const d = L * 0.38; ctx.moveTo(e.x - d, e.y - d); ctx.lineTo(e.x + d, e.y + d); ctx.moveTo(e.x - d, e.y + d); ctx.lineTo(e.x + d, e.y - d); ctx.stroke(); }
    ctx.restore();
  }
  /** La tasse touche la soucoupe : un petit tintement de porcelaine. */
  clinkDown(who) { const C = this.cups[who]; audio.thock(560, 0.05); audio.note(audio.snap(17), { kind: 'glass', vel: 0.07, pan: who === 'hero' ? -0.3 : 0.3 }); haptic('tick'); C.x = C.sx; C.y = CUPY; C.rot = 0; }
  /** Avec le morceau enregistré : la grande étoile sur l'entrée du groupe, puis un éclat sur chaque attaque marquée du morceau,
   * là où une coulée de couleur fleurit à ce moment-là (le long de leurs bras, puis dans le café). */
  songSparks(c0) {
    this.chime(c0[0], c0[1], 0, { size: 1.3, h: 44, soft: true }); const d0 = ENTRY - 0.03; // instant du fichier au contact
    let n = 0; for (const [t] of reel.onsets(d0 + 0.3, d0 + 3.2, 0.3)) { if (n >= 7) break; const T = t - d0; let best = null; for (const q of this.lavI.d) if (q.r > 8 && (!best || Math.abs(q.at - T) < Math.abs(best.at - T))) best = q;
      if (best) { this.pend.push({ st: t, x: best.x, y: best.y, m: 0, h: best.h, size: 1.2 - n * 0.03, shot: 'insert' }); n++; } }
    let last = -9; for (const [t, f] of reel.onsets(d0 + 3.4, d0 + 24, 0.35)) { if (t - last < 0.5) continue; const T = t - d0; let best = null; for (const q of this.lav.d) if (!q.used && q.r > 6 && Math.abs(q.at - T) < 1.3 && (!best || Math.abs(q.at - T) - q.r * 0.02 < Math.abs(best.at - T) - best.r * 0.02)) best = q;
      if (best) { best.used = true; this.pend.push({ st: t, x: best.x, y: best.y, m: 0, h: best.h, size: 0.95 + f * 0.25, shot: 'cafe', vis: true }); last = t; } }
  }
  /** Les mains se touchent : un peu de lumière au point de contact, et la couleur qui revient. */
  contact() {
    const T = this.tw, v = this.v, h = this.hero, n = this.nel; haptic('soft');
    // la musique : le thème de Nélya (voir score.js) prend la place de la nappe ; sa première note est ce contact
    audio.duckPad(0, 1.5); audio.hush(false, 4); audio.setWarm(1); audio.tune('room', { f: 520, level: 0.75 }); if (this.song) reel.jump(); else theme.start(); // le morceau : l'entrée du groupe tombe sur le contact
    // dans le plan large, les mains sont maintenant ensemble
    this.steer.hero.go(this.spot('hero', 186, TOP + 4, -0.04, 'flat'), 0); this.steer.nel.go(this.spot('nel', 216, TOP + 3, 0.04, 'cup'), 0); T.to(this.hv, 'lean', 0.12, 0); T.to(n, 'lean', 0.16, 0);
    // la couleur, dans les deux plans : le gros plan (repère du gros plan) et le café
    this.buildInsertWash(); this.buildCafeWash(); this.lav.start(); this.lavI.start(); this.touchT = G.t;
    // l'éclat du contact : trois notes de cristal ensemble, la grande étoile ; puis un éclat (et sa note) là où chaque
    // coulée de couleur fleurit, le long de leurs bras ; la nappe rêveuse s'efface sous le piano
    hum.stop(4); const c0 = this.touchPt();
    if (this.song) { this.songSparks(c0); } else {
    this.chime(c0[0], c0[1], 74, { vel: 0.26, size: 1.3, h: 44, soft: true }); chime(78, { vel: 0.19, pan: 0.05, delay: 0.11 }); chime(81, { vel: 0.16, pan: -0.05, delay: 0.22 }); // un accord roulé, tout doux
    const NOTES = [78, 81, 83, 86, 88, 90, 93]; [0.45, 0.8, 1.15, 1.5, 1.85, 2.25, 2.7].forEach((T, i) => { let best = null; for (const q of this.lavI.d) if (q.r > 8 && (!best || Math.abs(q.at - T) < Math.abs(best.at - T))) best = q;
      if (best) this.pend.push({ t: G.t + best.at + 0.05, x: best.x, y: best.y, m: NOTES[i], vel: 0.26 - i * 0.015, h: best.h, size: 1.2, shot: 'insert' }); });
    // dans le café ensuite : là où une grande goutte de couleur fleurit à l'écran, un éclat et sa note (seulement si on la voit)
    const ARP = [74, 78, 81, 86, 83, 78, 81, 88, 86, 90, 85, 81, 83, 86, 90, 93, 88, 86, 81, 78, 83, 86, 90, 95]; let j = 0;
    for (let T = 3.6; T < 15; T += 0.8) { let best = null; for (const q of this.lav.d) if (q.r > 14 && Math.abs(q.at - T) < 0.25 && (!best || q.r > best.r)) best = q;
      if (best) this.pend.push({ t: G.t + best.at + 0.12, x: best.x, y: best.y, m: ARP[j++ % ARP.length], vel: 0.2, h: best.h, size: 1.15, shot: 'cafe', vis: true }); }
    }
    this.dull = false; for (const k in G.colorT) G.colorT[k] = 1; warmTo(Math.max(0.95, this.keep.warm)); this.lit = true;
    T.to(v, 'lit', 1, 10, (u) => u); T.to(v, 'glow', 1, 2.2); // la lumière vient doucement, pas d'un coup
  }
  buildInsertWash() {
    const L = this.lavI, c = this.touchPt(); const hw = insW(this.ins.u), H = insH(); const d = [INS.dx, INS.dy], n = [-INS.dy, INS.dx];
    const along = (p, k, m) => [p[0] + d[0] * k + n[0] * m, p[1] + d[1] * k + n[1] * m];
    L.drop(c[0], c[1], 14, 0, 1.1, 30).drop(c[0] + 10, c[1] - 4, 12, 0.15, 1.2, 348).drop(c[0] - 12, c[1] + 3, 13, 0.2, 1.2, 22);
    L.run([c, hw, along(hw, -60, 8), along(hw, -130, 26), along(hw, -220, 40)], { at: 0.25, dur: 2.2, r0: 10, r1: 24, h: [22, 348, 30], grow: 1.3 }); // sa main, sa manche
    L.run([c, H, along(H, 60, -8), along(H, 130, -26), along(H, 220, -40)], { at: 0.3, dur: 2.5, r0: 10, r1: 24, h: [190, 348, 150], grow: 1.3 }); // la sienne
    L.flood(60, 270, 340, 800, { from: c, at: 1.2, dur: 2.6, r: 40, h: [22, 30, 44, 348] }); // la table, les tasses
    L.flood(30, 230, 370, 830, { from: c, at: 3.2, dur: 1.8, r: 60, h: [44, 30] });
  }
  buildCafeWash() {
    const L = this.lav, h = this.hero, n = this.nel; const c = [201, TOP + 4]; const W = (P, p) => { const w = P.toWorld(p); return [w.x, w.y]; };
    const up = (P) => { const J = P.J; const A = P.arm; return [c, W(P, A.wr), W(P, A.el), W(P, A.sh), W(P, J.ch), W(P, J.hd), W(P, [J.hd[0] + J.ux * 34, J.hd[1] + J.uy * 34])]; };
    L.drop(c[0], c[1], 12, 0, 1, 30).drop(c[0] - 8, c[1] + 2, 10, 0.2, 1, 348).drop(c[0] + 9, c[1] - 1, 10, 0.25, 1, 22);
    L.run(up(h), { at: 0.3, dur: 3.6, r0: 8, r1: 24, h: [22, 348, 30], grow: 1.3 }); // sa main, sa manche, jusqu'à ses feuilles
    L.run(up(n), { at: 0.45, dur: 4.2, r0: 8, r1: 24, h: [190, 348, 44], grow: 1.3 });
    L.run([c, [160, TOP + 2], [140, TOP + 6]], { at: 0.8, dur: 1.4, r0: 10, r1: 16, h: [30, 22] }).run([c, [240, TOP + 2], [262, TOP + 6]], { at: 0.9, dur: 1.4, r0: 10, r1: 16, h: [30, 190] });
    L.run([[178, TOP - 16], [178, TOP - 40]], { at: 1.4, dur: 0.6, r0: 14, r1: 18, h: [22] }).run([[222, TOP - 16], [222, TOP - 40]], { at: 1.6, dur: 0.6, r0: 14, r1: 18, h: [190] }); // les tasses
    L.run([W(h, h.J.ch), [HX, SEAT], W(h, h.J.kB), [HX + 36, FL], [HX - 30, FL + 10]], { at: 2.6, dur: 2.6, r0: 22, r1: 34, h: [22, 30, 260] });
    L.run([W(n, n.J.ch), [NX, SEAT], W(n, n.J.kB), [NX - 36, FL], [NX + 30, FL + 10]], { at: 2.8, dur: 2.6, r0: 22, r1: 34, h: [190, 150, 44] });
    L.run([c, [200, 660], [200, FL], [200, 800]], { at: 2, dur: 3, r0: 26, r1: 50, h: [30, 44] });
    L.flood(20, 580, 380, 900, { from: c, at: 4.2, dur: 3.2, r: 46, h: [22, 30, 44, 260, 150] }); // le café, de proche en proche
    L.run([[200, 566], [196, 470], [204, 380], [200, 300]], { at: 9.4, dur: 1.6, r0: 40, r1: 60, h: [44, 204] }); // la vitrine, puis la rue
    L.flood(40, 290, 360, 576, { from: [200, 566], at: 9.8, dur: 3, r: 44, h: [204, 44, 22, 348, 150] });
    L.flood(-60, 180, 460, 960, { from: c, at: 12.2, dur: 2, r: 80, h: [44, 30] }); // et tout le reste
  }
  /** Le point où les mains se touchent, dans le gros plan. */
  touchPt() { const w = insW(INS.touch); return [w[0] + INS.dx * 1.36 * INS.S, w[1] + INS.dy * 1.36 * INS.S]; }
  /** Le milieu de sa main, dans le gros plan (là où le doigt la saisit). */
  insHand(u) { const w = insW(u); return [w[0] + INS.dx * 0.75 * INS.S, w[1] + INS.dy * 0.75 * INS.S]; }

  update(dt) {
    if (G.touching && G.ptr) { if (this.phase === 'answer') this.holding = true; else if (this.phase === 'laugh') this.held = true; } /* un doigt resté posé d'un moment à l'autre compte */
    else if (!G.touching) { this.held = false; this.holding = false; this.ins.drag = null; } /* plus aucun doigt : rien ne reste « tenu » (un relâcher avalé ne bloque rien) */
    if (this.dull) this.dullW();
    if (theme.on) { const pr = (L) => (L.t0 === null ? 0 : clamp((G.t - L.t0) / Math.max(1, L.end), 0, 1)); theme.light = Math.max(pr(this.lav), pr(this.lavI)); } // les cloches suivent la couleur
    this.tw.tick(); const h = this.hero, n = this.nel, v = this.v, hv = this.hv; const P0 = POSES.cafe; const Lk = this.L;
    v.veil = Math.max(0, v.veil - dt * 2.6);
    // lui : posture assise (penché, tête baissée, fou rire qui secoue les épaules — jamais le bassin ni les pieds)
    const shake = Lk > 0.1 ? Lk * Math.sin(G.t * 19) * 0.05 : 0;
    // les gorgées : la tasse, les yeux, la tête qui va à sa rencontre, les épaules qui respirent (voir sip.js)
    for (const who of ['hero', 'nel']) { const S = this.sips[who], C = this.cups[who], P = this.ch(who); const busy = S.on || S.ab; const ev = S.update(dt); if (!busy && !S.on) continue; const v = S.v;
      for (const e of ev) { if (e === 'lip') audio.thock(900, 0.012); if (e === 'gulp') { audio.note(-9, { kind: 'drop', vel: 0.07, dur: 0.3, pan: who === 'hero' ? -0.3 : 0.3 }); haptic('tick'); } if (e === 'down' && this.sipBase[who].p < 0.5) this.clinkDown(who); if (e === 'sigh' && who === 'hero') h.sigh(); }
      if (who === 'hero') { P.closeT = v.eyes; P.close = Math.max(P.close * 0.9, v.eyes * 0.97); P.smileX = this.sipBase.hero.smile + v.savor * 0.22; }
      else { P.closeT = v.eyes; P.sipNod = v.head * 0.16 + v.gulp * 0.025; P.sipLean = v.head * 0.045; P.smile = this.sipBase.nel.smile + v.savor * 0.2; } }
    const sv = this.sips.hero.v;
    const c = h.cur; c.ta = P0.ta + hv.lean + shake - Lk * 0.12 + sv.head * 0.045; c.na = P0.na + hv.bow + sv.head * 0.17 + sv.gulp * 0.025 - Lk * 0.22; c.ht = P0.ht + hv.tilt - sv.head * 0.05; c.look = P0.look;
    h.lookX = hv.look - P0.look + noise2(G.t * 0.23, 5) * 0.08;
    if (this.phase === 'laugh' || this.phase === 'after' || this.phase === 'calm') { h.closeT = Lk > 0.3 ? 1 : 0; h.mouth = Lk > 0.15 ? 0.3 + 0.7 * Lk * Math.abs(Math.sin(G.t * 16)) : 0; h.smileX = Math.max(h.smileX, 0.5 + Lk * 0.5); h.blushX = Math.max(h.blushX, Lk * 0.6); h.perkT = Math.max(h.perkT || 0, Lk); }
    // il parle (le joueur fait venir les mots) : les lèvres bougent un peu
    if (this.phase === 'answer') { const A = this.ans; if (this.holding) { A.p = Math.min(1, A.p + dt / 2.8); G.idle = 0; } const k = Math.floor(A.p * SAY.length); if (k > A.n) { A.n = k; if (SAY[k - 1] !== ' ') audio.hiss({ f: rand(900, 1400), q: 2, a: 0.012, dec: 0.08 }); }
      h.mouth = this.holding && A.p < 1 ? 0.14 + 0.1 * Math.abs(Math.sin(G.t * 9)) : (G.nudge || 0) * 0.13; }
    else if (this.phase === 'said') h.mouth = 0;
    h.update(dt);
    // Nélya : elle rit avec lui, s'essuie un œil
    if (this.phase === 'laugh' || this.phase === 'after' || this.phase === 'calm') n.laugh = Math.max(0.22 * (this.phase === 'laugh' ? 1 : 0), Lk);
    else if (this.giggle) n.laugh = 0.2 + 0.1 * Math.sin(G.t * 9);
    n.update(dt);
    /* on inspire avant de boire (les épaules montent à peine), on expire après (elles retombent) */
    for (const [P, v] of [[h, this.sips.hero.v], [n, this.sips.nel.v]]) { const r = v.sh * 1.6, J = P.J; J.shB[1] -= r; J.shA[1] -= r * 0.8; J.ch[1] -= r * 0.55; J.hd[1] -= r * 0.5; }
    // les mains : la sienne (devant) et celle de Nélya ; les tasses et le sachet suivent les mains qui les tiennent
    const nud = this.phase === 'reach' ? G.nudge || 0 : 0; hv.tr = this.phase === 'reach' || this.phase === 'answer' || this.phase === 'said' ? 1 : Math.max(0, hv.tr - dt);
    const tr = [noise2(G.t * 7, 1) * 0.35 * hv.tr, noise2(3, G.t * 7) * 0.3 * hv.tr];
    h.arm = solveArm(h.J.shB, this.steer.hero.frame(), this.cups.hero.held ? [0, 0] : tr, 1); h.armA = solveArm(h.J.shA, { x: h.J.shA[0] + 2, y: h.J.shA[1] + 31, a: PI / 2 + 0.2, pose: 'relax' }, [0, 0], -1);
    n.arm = solveArm(n.J.shB, this.steer.nel.frame(), [0, 0], 1);
    for (const who of ['hero', 'nel']) if (this.cups[who].held) this.cupFromHand(who, this.ch(who).arm);
    if (this.packet) this.packetFromHand(this.packet.held, this.ch(this.packet.held).arm);
    // le gros plan des mains : sa main avance avec le doigt du joueur, résiste, hésite, puis se détend
    this.updateInsert(dt, nud);
    // la couleur qui arrive allume la guirlande, ampoule par ampoule
    if (this.lav.on) for (let i = 1; i < 16; i++) { const x = 30 + i * 22, y = 266 + Math.sin((i / 16) * PI) * 26; const was = this.bulbs[i]; this.bulbs[i] = Math.max(was, this.lav.cov(x, y)); if (was < 0.5 && this.bulbs[i] >= 0.5 && i % 2 && this.seen(x, y)) this.chime(x, y + 3, this.song ? 0 : BULB[i], { vel: 0.14, size: 0.9, h: 44, shot: 'cafe' }); }
    const st = this.song ? reel.time() : -1; for (const e of this.pend) if (!e.done && (e.st !== undefined ? st >= e.st : G.t >= e.t)) { e.done = true; if (!e.vis || (this.shot === e.shot && this.seen(e.x, e.y))) this.chime(e.x, e.y, e.m, e); } this.pend = this.pend.filter((e) => !e.done);
    this.sparks = this.sparks.filter((e) => G.t - e.t0 < 1.4);
    if (this.lav.done && v.sat > 0 && !this.fading) { this.fading = true; this.tw.to(v, 'sat', 0, 2); this.tw.to(v, 'dark', 0, 2); }
    // le fou rire : il monte tant que le doigt reste posé, et redescend doucement sinon
    if (this.phase === 'laugh') { if (this.held) { this.L = Math.min(1, this.L + dt / 3); G.idle = 0; } else this.L = Math.max(0, this.L - dt / 8); }
    else if (this.phase === 'after' || this.phase === 'calm') this.L = Math.max(0, this.L - dt / (this.phase === 'after' ? 6 : 2.5));
    const lg = Math.max(n.laugh, this.L);
    if (lg > 0.15 && G.t > this.gig) { this.gig = G.t + rand(0.13, 0.26) / (0.5 + lg); const who = Math.random() < 0.5; const hd = who ? h.head() : n.head();
      audio.note(audio.snap((rand(12, 19) | 0) + (who ? 0 : 2)), { kind: 'keys', vel: 0.06 + lg * 0.12, pan: who ? -0.3 : 0.3 }); audio.hiss({ f: who ? 1100 : 1500, q: 4, a: 0.012 + lg * 0.03, dec: 0.07 });
      if (lg > 0.3) this.ha.push({ x: hd.x + (who ? -10 : 10) + rand(-6, 6), y: hd.y - 34, t: G.t, d: who ? -1 : 1, s: rand(0.8, 1.2) });
      if (lg > 0.55 && Math.random() < 0.4) audio.thock(rand(500, 700), 0.03); if (lg > 0.6) haptic('tick');
      if (Math.random() < lg) G.P.add(hd.x + rand(-20, 20), hd.y + rand(-10, 10), rand(-20, 20), rand(-30, -10), { h: rand(20, 50), life: rand(1.4, 2.4), k: 3, s: rand(2, 3.4), drag: 1, grav: -8, tur: 10 }); }
    this.ha = this.ha.filter((q) => G.t - q.t < 1.8);
    // la photo
    const P = this.photo; if (P && !P.gone) { const out = P.out; P.k = Math.min(1, P.k + dt / 0.9); const e = easeOut(P.k);
      P.x = out ? lerp(P.x, 330, 1 - Math.exp(-dt * 5)) : lerp(380, 200, e); P.y = out ? lerp(P.y, 600, 1 - Math.exp(-dt * 5)) : lerp(470, 470, e); P.rot = lerp(P.rot, out ? 0.6 : -0.05 + Math.sin(G.t * 0.7) * 0.01, 1 - Math.exp(-dt * 6)); P.sc = lerp(P.sc, out ? 0.2 : 1, 1 - Math.exp(-dt * 6)); if (out && P.sc < 0.24) P.gone = true; }
    v.dim = lerp(v.dim, P && !P.gone && !P.out ? 1 : 0, 1 - Math.exp(-dt * 3));
    // les passants : le pas suit la vitesse (les pieds ne glissent pas) ; à deux, ils se regardent et bavardent
    for (const q of this.pass) { const pace = q.stopAt != null && Math.abs(q.x - q.stopAt) < 2 && !q.stopped ? ((q.stopped = true), (q.stopT = G.t + 3.2), 0) : 1; const stop = q.stopT && G.t < q.stopT;
      q.walk = lerp(q.walk ?? 1, stop ? 0 : 1, 1 - Math.exp(-dt * 4)); q.x += q.v * dt * q.walk; q.ph += dt * Math.abs(q.v) * q.walk / (q.s * 6.5) + (stop ? 0 : 0) * pace;
      q.look = lerp(q.look, stop ? -0.5 : q.talk ? (q.pair === 0 ? 0.6 : -0.45) : 0.55, 1 - Math.exp(-dt * 3)); /* à deux, celui de devant se retourne vers son ami ; devant la vitrine, on la regarde */ /* devant la vitrine, il se tourne vers elle */
      if (q.x > 400 || q.x < 0) { q.x = q.v > 0 ? 4 : 396; q.stopped = false; q.stopT = 0; }
      q.nb -= dt; if (q.nb <= 0) { q.blink = 1; q.nb = rand(2, 5); } q.blink = Math.max(0, q.blink - dt * 7);
      if (q.talk) { const speaking = (Math.floor(G.t / 2.4) % 2 === 0) === (q.talk === 'a'); q.mouth = speaking ? Math.abs(Math.sin(G.t * 8 + q.seed)) * 0.7 : 0; q.gest = speaking && Math.sin(G.t * 0.8) > 0; q.nod = speaking ? 0 : Math.sin(G.t * 3) * 0.6; q.happy = !speaking && Math.sin(G.t * 0.5 + q.seed) > 0.6; } }
    { const a = this.pass[0], b = this.pass[1]; b.x = a.x + 24; b.ph = a.ph + 1.3; } /* les deux amis marchent côte à côte, pas tout à fait du même pas */
    // les petits bruits du café (plus vivants, une fois la couleur revenue : une tasse qu'on pose quelque part, des voix)
    const life = this.lit ? 1 : 0.3; if (Math.random() < dt * 0.25 * life * 2) audio.hiss({ f: rand(2500, 4000), q: 8, a: 0.006, dec: 0.05, pan: rand(-0.6, 0.6) });
    if (this.lit && Math.random() < dt * 0.08) audio.note(audio.snap((rand(12, 16) | 0)), { kind: 'piano', vel: 0.03, pan: rand(-0.8, 0.8) });
  }
  updateInsert(dt, nud) {
    const I = this.ins; if (this.phase !== 'reach' && this.phase !== 'touch') return;
    I.her = lerp(I.her, nud, 1 - Math.exp(-dt * 2)); // elle avance un tout petit peu les doigts, si on tarde
    if (this.phase === 'reach') {
      if (!I.drag && G.touching && G.ptr) this.down(G.ptr); /* un doigt déjà posé avant le plan compte aussi */
      // la résistance : au milieu du chemin, la main hésite (elle ne passe qu'en insistant un peu) ; lâchée, elle recule un peu
      if (I.drag) I.ut = Math.min(1, I.ut + dt * 0.1); /* le doigt simplement posé, la main avance quand même, tout doucement */
      const zone = I.u > 0.38 && I.u < 0.62; if (I.drag && zone && I.ut > I.u + 0.04) I.push += dt; const cap = I.push > 0.75 || (I.tries || 0) > 3 ? 1 : 0.52;
      const tgt = I.drag ? Math.min(I.ut, cap) : Math.max(0, I.u - 0.06); const rate = I.drag ? (zone ? 1.6 : 4.5) : 0.6; I.u = lerp(I.u, tgt, 1 - Math.exp(-dt * rate));
      I.tr = lerp(I.tr, 1 + (zone ? 1.4 : 0) - I.u * 0.6, 1 - Math.exp(-dt * 3));
      if (I.drag && !this.song) audio.cloth(Math.abs(I.u - (I.pu ?? I.u)) * 12); I.pu = I.u; /* plus de froissement : un souffle d'étoffe à peine, et avec le morceau, rien que de la musique */
      if (this.song) { reel.open(I.u / INS.touch); this.introSparks(I); }
      else hum.open(I.u / INS.touch); const N = REACH.length, step = INS.touch / (N + 1); I.ch = I.ch || 0;
      if (!this.song && I.ch < N && I.u >= (I.ch + 1) * step) { const p = this.insHand(I.u); const tip = [p[0] + INS.dx * INS.S * 0.85, p[1] + INS.dy * INS.S * 0.85 + rand(-4, 4)]; this.chime(tip[0], tip[1], REACH[I.ch], { vel: 0.18 + I.ch * 0.02, size: 1.05 + I.ch * 0.07, h: 44 }); I.ch++; }
      else if (this.song && I.ch < N && I.u >= (I.ch + 1) * step) { reel.glow(GLOW[I.ch], 0.06 + I.ch * 0.004, clamp((this.insHand(I.u)[0] - 200) / 220, -0.5, 0.5)); I.ch++; } /* avec le morceau : une note douce, dans son ton, à chaque pas */
      else if (I.ch > 0 && I.u < I.ch * step - 0.06) I.ch--; // elle recule : la note se réarme
      if (I.u >= INS.touch) { I.touch = true; I.drag = null; I.t0 = G.t; I.u0 = I.u; }
    } else { const k = easeInOut(clamp((G.t - I.t0) / 1.1, 0, 1)); I.u = lerp(I.u0, 1, k); I.tr = lerp(I.tr, 0, 1 - Math.exp(-dt * 3)); }
  }
  /** Pendant l'approche, chaque note de l'intro du morceau s'allume au bout des doigts : tour à tour les siens et ceux de
   * Nélya, de plus en plus vifs à mesure que les mains se rapprochent. */
  introSparks(I) {
    const t = reel.time(); if (t < 0) return; const t0 = this.onT; this.onT = t; if (t < t0 || t - t0 > 0.5) return; // une reprise de la boucle : on repart de là
    const k = clamp(I.u / INS.touch, 0, 1);
    for (const [, f] of reel.onsets(t0, t, 0.45)) {
      if (G.t - (this.lastIS || 0) < 0.3) continue; this.lastIS = G.t;
      this.sFlip = !this.sFlip; let x, y;
      if (this.sFlip || k < 0.04) { const p = this.insHand(I.u); x = p[0] + INS.dx * INS.S * 0.85; y = p[1] + INS.dy * INS.S * 0.85 + rand(-4, 4); }
      else { const c = this.touchPt(); x = c[0] + rand(-6, 10); y = c[1] + rand(-6, 6); }
      this.chime(x, y, 0, { size: (0.55 + 0.6 * k) * (0.7 + 0.4 * f), h: 44, soft: k < 0.5 });
    }
  }
  // ---------- gestes ----------
  down(p) {
    G.idle = 0;
    if (this.phase === 'answer') { this.holding = true; haptic('soft'); return; }
    if (this.phase === 'reach') { const I = this.ins; const c = this.insHand(I.u); /* où que l'on pose le doigt, c'est sa main que l'on guide : le geste ne peut pas être manqué */
      I.drag = { ox: c[0] - p.x, oy: c[1] - p.y }; I.ut = I.u; I.tries = (I.tries || 0) + 1; haptic('tick'); return; }
    if (this.phase === 'laugh') { this.held = true; haptic('soft'); }
  }
  move(p) {
    const I = this.ins; if (this.phase === 'reach' && I.drag) { G.idle = 0; // on projette le doigt sur la diagonale des mains
      const q = [p.x + I.drag.ox - INS.dx * 0.75 * INS.S - INS.cx, p.y + I.drag.oy - INS.dy * 0.75 * INS.S - INS.cy]; const l = -(q[0] * INS.dx + q[1] * INS.dy); I.ut = clamp((INS.L0 - l) / (INS.L0 - INS.L1), 0, 1); }
  }
  up() { this.held = false; this.holding = false; this.ins.drag = null; }
  newPhoto() { this.photo = { k: 0, x: 380, y: 470, rot: 0.5, sc: 0.5, gone: false, out: false }; audio.paper(0.16); }

  // ---------- dessin ----------
  inHero(ctx, fn) { const h = this.hero; ctx.save(); ctx.translate(h.x, h.y); ctx.scale(h.s * h.flip, h.s); ink.local = h.s; fn(); ctx.restore(); ink.local = 1; }
  heroLook() { const m = this.hero.moodK(); const C = pal(m); return { sleeve: C.hood, cuffC: C.hoodDk, mood: m }; }
  drawCup(ctx, who) { const C = this.cups[who]; const side = who === 'hero' ? -1 : 1; mug(ctx, C.x, C.y, C.rot, side, { band: C.band, turn: C.turn }); const lifted = C.p > 0.05 && C.held; steam(ctx, C.x + Math.sin(C.rot) * 20, C.y - 22, lifted ? 0.25 : 0.7, G.t, who === 'hero' ? 5 : 2); }
  draw(ctx) {
    if (this.shot === 'insert') return this.drawInsert(ctx);
    const h = this.hero, n = this.nel; this.drawBack(ctx);
    this.chair(ctx, HX, 1); this.chair(ctx, NX, -1);
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; for (const x of [HX + 14, NX - 14, 200]) { ctx.beginPath(); ctx.ellipse(x, FL + 2, 32, 4, 0, 0, TAU); ctx.fill(); }
    n.draw(ctx, 'back');
    this.inHero(ctx, () => { h.backPaths = drawArm(ctx, h.armA, { ...this.heroLook(), seed: 11 }); }); // son bras de derrière, presque caché
    h.draw(ctx, () => {
      this.drawTable(ctx); saucer(ctx, this.cups.hero.sx, TOP + 1); saucer(ctx, this.cups.nel.sx, TOP + 1);
      this.drawCup(ctx, 'nel'); if (!this.cups.hero.held) this.drawCup(ctx, 'hero');
      if (this.packet && this.packet.held === 'nel') this.drawPacket(ctx);
      n.draw(ctx, 'front');
    });
    if (this.cups.hero.held) this.drawCup(ctx, 'hero'); if (this.packet && this.packet.held === 'hero') this.drawPacket(ctx);
    h.backPaths = null; this.inHero(ctx, () => drawArm(ctx, h.arm, { ...this.heroLook(), seed: 13, own: h.own }));
    for (const q of this.ha) { const u = (G.t - q.t) / 1.8; handText(ctx, 'ha', q.x + q.d * u * 20 + Math.sin(u * 7) * 3, q.y - u * 40, { size: 15 * q.s * (0.7 + u * 0.5), font: 'Caveat', color: INK, a: Math.sin(u * PI) * 0.8, seed: q.t * 10 }); }
    this.foreground(ctx);
    if (this.v.dim > 0.01) { ctx.globalAlpha = 0.38 * this.v.dim; ctx.fillStyle = '#05071c'; const vw = view(); ctx.fillRect(vw.x0 - 10, vw.y0 - 10, vw.x1 - vw.x0 + 20, vw.y1 - vw.y0 + 20); ctx.globalAlpha = 1; }
    const P = this.photo; if (P && !P.gone) this.drawPhoto(ctx, P);
  }
  /** Sa réponse : les mots se forment à côté de lui, lettre après lettre, tant qu'on reste près de lui. */
  drawAnswer(ctx) {
    const A = this.ans; const x = A.x, y = A.y; const size = 9.5; const o = { size, font: 'Caveat', color: INK, a: A.a, seed: 7, jitter: 0.8 };
    const nf = A.p * SAY.length; const k = Math.floor(nf), fr = nf - k; const nud = this.phase === 'answer' ? G.nudge || 0 : 0;
    if (k > 0) handText(ctx, SAY.slice(0, k), x, y, o);
    const w0 = k > 0 ? handText(ctx, SAY.slice(0, k), x, y, { ...o, measure: true }) : 0;
    const ghost = k === 0 ? Math.max(fr, nud * 0.25) : fr; // tout au début, une première lettre à peine esquissée invite à rester
    if (k < SAY.length && ghost > 0.01) { ctx.save(); ctx.beginPath(); ctx.rect(x + w0 - 0.5, y - 20, 40, 30); ctx.clip(); handText(ctx, SAY.slice(0, k + 1), x, y, { ...o, a: A.a * ghost }); ctx.restore(); }
  }
  drawPacket(ctx) {
    const { x, y, rot } = this.packet; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); const d = 'M-11 -15 L11 -15 L11 15 L-11 15 Z'; fill(ctx, d, '#e9d8b4', 1, 761, 0.4); stroke(ctx, d + ' M-11 -11 L11 -11', { w: 1.1, double: false, halo: 0.6 });
    ctx.strokeStyle = '#4e7a48'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -2); ctx.stroke(); ctx.fillStyle = '#f39a68'; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 3, -4 + Math.sin(a) * 3, 2, 0, TAU); ctx.fill(); }
    ctx.font = '7px Caveat, cursive'; ctx.fillStyle = '#4a3a52'; ctx.textAlign = 'center'; ctx.fillText('graines', 0, 13.5); ctx.textAlign = 'left'; ctx.restore();
  }
  drawPhoto(ctx, P) {
    ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.rot); ctx.scale(P.sc, P.sc); const t = G.t;
    ctx.fillStyle = 'rgba(3,4,20,0.45)'; ctx.beginPath(); ctx.roundRect(-PH_W / 2 + 5, -PH_H / 2 + 7, PH_W, PH_H, 4); ctx.fill();
    /* c'est Nélya qui la tend, par le coin : sa manche et sa paume passent derrière la photo, son pouce par-dessus */
    const il = ink.local; ink.local = P.sc; tube(ctx, [[200, 128], [146, 76], [100, 44]], 30, 24, 781, { color: NEL.sw, flat: true }); cuff(ctx, 100, 44, Math.atan2(-32, -46), 27, 12, NEL.swd);
    const palm = blob(82, 36, 16, 15, 783, 0.05, 18); stroke(ctx, [palm], { w: 2, seed: 783, double: false, halo: 0.8 }); fill(ctx, [palm], NEL.skin, 1, 783, 0.4);
    const fr = rrect(-PH_W / 2, -PH_H / 2, PH_W / 2, PH_H / 2, 3); fill(ctx, [fr], PAPER, 1, 772, 0.35);
    ctx.save(); ctx.beginPath(); ctx.rect(IMG.x0, IMG.y0, 130, 130); ctx.clip(); photoScene(ctx, t);
    const sx = ((t * 0.25) % 1.6) * 220 - 160; const gg = ctx.createLinearGradient(sx, -80, sx + 60, 50); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, 'rgba(255,252,240,0.08)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gg; ctx.fillRect(IMG.x0, IMG.y0, 130, 130);
    ctx.restore(); ctx.strokeStyle = 'rgba(60,40,60,0.5)'; ctx.lineWidth = 0.8; ctx.strokeRect(IMG.x0, IMG.y0, 130, 130);
    stroke(ctx, [fr], { w: 1.4, a: 0.9, double: false, halo: 0.8 }); handText(ctx, 'spectacle de fin d’année', -PH_W / 2 + 14, PH_H / 2 - 16, { size: 15, font: 'Caveat', color: '#4a3a52', seed: 2 });
    ctx.save(); ctx.translate(67, 30); ctx.rotate(-2.75); const th = blob(0, 0, 12, 6.2, 785, 0.04, 16); stroke(ctx, [th], { w: 1.8, seed: 785, double: false, halo: 0.6 }); fill(ctx, [th], NEL.skin, 1, 785, 0.4); ctx.restore(); ink.local = il;
    ctx.restore();
  }
  drawBack(ctx) {
    const t = G.t; fill(ctx, 'M-300 -100 L700 -100 L700 1000 L-300 1000 Z', '#1d1a40', 1, 701, 0.55);
    // la grande vitrine : la rue au soleil du matin, des passants
    const W = [52, 300, 348, 566]; const wd = `M${W[0]} ${W[1]} L${W[2]} ${W[1]} L${W[2]} ${W[3]} L${W[0]} ${W[3]} Z`;
    ctx.save(); ctx.beginPath(); ctx.rect(W[0], W[1], W[2] - W[0], W[3] - W[1]); ctx.clip();
    const sg = ctx.createLinearGradient(0, W[1], 0, W[3]); sg.addColorStop(0, '#8fb0d8'); sg.addColorStop(0.55, '#e9cfaa'); sg.addColorStop(1, '#f1c896'); ctx.fillStyle = sg; ctx.globalAlpha = 0.55 + 0.4 * G.color.or; ctx.fillRect(W[0], W[1], W[2] - W[0], W[3] - W[1]); ctx.globalAlpha = 1;
    obj(ctx, 'M40 566 L40 380 L66 362 L120 362 L120 340 L134 340 L134 362 L150 362 L150 566 Z', { fill: '#d9b08c', w: 1.1, seed: 711, a: 0.6, wash: 'peche', wa: 0.3 });
    obj(ctx, 'M150 566 L150 352 Q205 322 262 352 L262 566 Z', { fill: '#c99a86', w: 1.1, seed: 712, a: 0.6, wash: 'rose', wa: 0.25 });
    obj(ctx, 'M262 566 L262 372 L340 372 L352 390 L352 566 Z', { fill: '#d6ba90', w: 1.1, seed: 713, a: 0.6, wash: 'or', wa: 0.3 });
    for (const [x, y] of [[62, 400], [96, 400], [62, 450], [96, 450], [170, 380], [216, 380], [170, 430], [216, 430], [280, 400], [314, 400], [280, 450], [314, 450]]) { fill(ctx, `M${x} ${y} L${x + 22} ${y} L${x + 22} ${y + 30} L${x} ${y + 30} Z`, '#40456e', 0.55, x + y, 0.2); stroke(ctx, `M${x} ${y} L${x + 22} ${y} L${x + 22} ${y + 30} L${x} ${y + 30} Z M${x + 11} ${y} L${x + 11} ${y + 30}`, { w: 0.8, a: 0.35, double: false, halo: 0 }); }
    for (let i = 0; i < 7; i++) { const x0 = 164 + i * 13; fill(ctx, `M${x0} 466 L${x0 + 13} 466 L${x0 + 15} 484 L${x0 - 2} 484 Z`, i % 2 ? '#f1e2c4' : '#d96a5a', 0.7, 720 + i, 0.1); } stroke(ctx, 'M160 466 L256 466 M160 484 Q208 492 258 484', { w: 0.9, a: 0.5, double: false });
    fill(ctx, 'M178 527 L178 494 L238 494 L238 527 Z', '#40456e', 0.45, 729, 0.2); stroke(ctx, 'M178 527 L178 494 L238 494 L238 527 M208 494 L208 527', { w: 0.8, a: 0.35, double: false, halo: 0 }); /* la vitrine de la boutique */
    // le trottoir d'en face, la rue, le trottoir de devant
    fill(ctx, 'M40 527 L360 527 L360 566 L40 566 Z', '#cdb79e', 0.7, 728, 0.35); stroke(ctx, 'M40 527 L360 527', { w: 0.9, a: 0.45, double: false }); stroke(ctx, 'M40 536 L360 536 M40 551 L360 551', { w: 0.7, a: 0.22, double: false, halo: 0 });
    // la terrasse d'en face, deux silhouettes attablées, et des passants
    // le trottoir d'en face (loin), la terrasse et ses deux habitués, puis le trottoir de devant
    for (const q of this.pass) if (q.z === 0) drawPasser(ctx, { ...q, y: 531, a: 0.8 }, t);
    ctx.fillStyle = 'rgba(233,207,170,0.14)'; ctx.fillRect(W[0], 470, W[2] - W[0], 66); /* un peu de brume : ils sont loin */
    drawSitter(ctx, 102, 538, 1, { coat: '#e6a3b0', coat2: '#c98794', pants: '#4a4470', skin: '#f2cfae', top: 'leaf', leaf: '#8cc07e', scarf: '#f3d784', talk: 1, sips: 1, seed: 0 }, t);
    drawSitter(ctx, 128, 538, -1, { coat: '#9fb8de', coat2: '#8099c2', pants: '#3e3b68', skin: '#f5d2b4', top: 'flower', flower: '#f6a7bd', talk: 1, seed: 2.2 }, t);
    obj(ctx, 'M106 522 L124 522 L123 525 L107 525 Z M115 525 L115 538 M110 538 L120 538', { w: 1, seed: 726, fill: '#5a4a6a', a: 0.8 }); /* le guéridon de la terrasse */
    drawSitter(ctx, 290, 538, 1, { coat: '#b9d8a8', coat2: '#9cbd8c', pants: '#45406a', skin: '#efc9a8', top: 'flower', flower: '#f3d784', talk: 0, sips: 1, seed: 4.1 }, t);
    obj(ctx, 'M300 522 L318 522 L317 525 L301 525 Z M309 525 L309 538 M304 538 L314 538', { w: 1, seed: 727, fill: '#5a4a6a', a: 0.8 });
    for (const q of this.pass) if (q.z === 1) drawPasser(ctx, { ...q, y: 549, a: 0.92 }, t);
    const sh = ctx.createLinearGradient(W[0], W[1], W[0] + 120, W[3]); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,248,230,0.1)'); sh.addColorStop(0.6, 'rgba(255,255,255,0)'); ctx.fillStyle = sh; ctx.fillRect(W[0], W[1], W[2] - W[0], W[3] - W[1]);
    ctx.restore();
    stroke(ctx, wd, { w: 1.8, seed: 714 }); stroke(ctx, 'M151 300 L151 566 M249 300 L249 566', { w: 1.4, seed: 715 }); handText(ctx, 'café', 168, 330, { size: 22, font: 'Caveat', color: '#f3d5a9', a: 0.35, seed: 3 });
    obj(ctx, 'M40 566 L360 566 L356 576 L44 576 Z', { w: 1.2, seed: 716, fill: '#2b2445' });
    // lambris, sol
    stroke(ctx, 'M-100 640 L500 640', { w: 1.2, a: 0.6, seed: 717 }); let ln = ''; for (let x = -40; x < 460; x += 36) ln += `M${x} 646 L${x} 694 `; stroke(ctx, ln, { w: 0.8, a: 0.25, double: false });
    fill(ctx, 'M-300 700 L700 700 L700 1000 L-300 1000 Z', '#171536', 1, 718, 0.5); stroke(ctx, 'M-300 700 L700 700', { w: 1.4, seed: 719 });
    let tl = ''; for (let x = -200; x < 600; x += 44) tl += `M${x} 700 L${x - 60} 900 `; stroke(ctx, tl + 'M-300 760 L700 760 M-300 840 L700 840', { w: 0.8, a: 0.2, double: false });
    // une guirlande d'ampoules (elles s'allument quand la couleur les atteint)
    let gl = 'M30 262'; for (let i = 1; i <= 16; i++) { const x = 30 + i * 22; const y = 262 + Math.sin((i / 16) * PI) * 26; gl += ` L${x} ${N(y)}`; } stroke(ctx, gl, { w: 1, a: 0.6, double: false });
    for (let i = 1; i < 16; i++) { const x = 30 + i * 22, y = 266 + Math.sin((i / 16) * PI) * 26; ctx.fillStyle = '#ffd98a'; ctx.globalAlpha = 0.35 + 0.5 * this.bulbs[i]; ctx.beginPath(); ctx.ellipse(x, y + 3, 2.6, 3.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    // une plante qui retombe, une grande plante dans un pot
    stroke(ctx, 'M74 230 L66 256 M74 230 L82 256', { w: 0.9, a: 0.6, double: false }); obj(ctx, 'M58 256 L90 256 L86 276 L62 276 Z', { w: 1.2, seed: 721, wash: 'peche', wa: 0.3 });
    for (let i = 0; i < 4; i++) { const x0 = 62 + i * 8; let d = `M${x0} 270`; for (let k = 1; k <= 6; k++) d += ` L${N(x0 + Math.sin(t * 0.8 + i + k * 0.7) * 3 + (i - 1.5) * k)} ${270 + k * 11}`; stroke(ctx, d, { w: 1, a: 0.6, double: false }); for (let k = 1; k <= 5; k++) { const lp = leafPoly(x0 + (i - 1.5) * k + Math.sin(t * 0.8 + i + k * 0.7) * 3, 270 + k * 11, PI / 2 + (k % 2 ? 0.8 : -0.8), 7, 2.8); fill(ctx, [lp], '#5f9a6a', 0.85, i * 10 + k, 0.3); } }
    for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i - 2.5) * 0.36 + Math.sin(t * 0.9 + i) * 0.04; const lp = leafPoly(30, 650, a, 70 + (i % 3) * 14, 14); stroke(ctx, [lp], { w: 1.2, double: false, halo: 0.8 }); fill(ctx, [lp], '#2f5a4e', 1, 730 + i, 0.5); wash(ctx, [lp], 'sauge', 0.4); }
    obj(ctx, 'M10 650 L52 650 L48 700 L14 700 Z', { w: 1.3, seed: 736, wash: 'peche', wa: 0.35 });
  }
  /** Le guéridon : un plateau rond vu un peu d'au-dessus (les tasses au fond, les mains devant), un pied, un socle. */
  drawTable(ctx) {
    const y = TOP + 2, rx = 64, ry = 8;
    obj(ctx, `M196 ${y + 9} L204 ${y + 9} L203 ${FL - 7} L197 ${FL - 7} Z M172 ${FL} Q200 ${FL - 15} 228 ${FL} Z`, { w: 1.3, seed: 742 });
    obj(ctx, `M${200 - rx} ${y} L${200 - rx + 1.5} ${y + 6} Q200 ${y + ry * 2 + 2} ${200 + rx - 1.5} ${y + 6} L${200 + rx} ${y} Z`, { w: 1.4, seed: 741, fill: '#2a2140' });
    obj(ctx, [blob(200, y, rx, ry, 2, 0.01, 44)], { w: 1.5, seed: 743, fill: '#3a2c4a', wash: 'peche', wa: 0.22 });
  }
  /** Une chaise de bistrot : l'assise sous le bassin, le dossier dans le dos (x : bassin ; dir : 1 = dossier à gauche). */
  chair(ctx, x, dir) {
    const y = SEAT + 8, s0 = x - dir * 26, s1 = x + dir * 16, bx = x - dir * 25;
    const d = `M${s0} ${y} L${s1} ${y} L${s1} ${y + 5} L${s0} ${y + 5} Z M${s0 + dir * 3} ${y + 5} L${s0 + dir * 1} ${FL} M${s1 - dir * 3} ${y + 5} L${s1 - dir * 1} ${FL} M${bx} ${y} Q${bx - dir * 7} ${y - 40} ${bx - dir * 3} ${y - 80} Q${bx + dir * 3} ${y - 87} ${bx + dir * 5} ${y - 78} Q${bx} ${y - 40} ${bx + dir * 6} ${y}`;
    obj(ctx, d, { w: 1.3, seed: 750 + x, fill: '#2a2140' });
  }
  foreground(ctx) { // au premier plan, flous et sombres : une grande feuille, un bout de table voisine, le dossier d'une banquette
    const t = G.t; ctx.save(); ctx.globalAlpha = 0.92;
    for (let i = 0; i < 5; i++) { const a = -PI / 2 - 0.9 + i * 0.32 + Math.sin(t * 0.6 + i) * 0.03; const lp = leafPoly(-6, 860, a, 120 + (i % 2) * 30, 24); fill(ctx, [lp], '#0f1a2a', 1, 780 + i, 0.4); stroke(ctx, [lp], { w: 1.4, a: 0.5, double: false, halo: 0.6 }); }
    obj(ctx, 'M300 806 L460 806 L460 820 L300 820 Z M318 820 L322 900', { w: 1.4, seed: 790, fill: '#141030' });
    ctx.restore(); cup(ctx, 352, 806, 1, { band: '#c9a0d0', coffee: false });
    fill(ctx, 'M150 826 Q200 816 250 826 L250 900 L150 900 Z', '#120f2c', 0.9, 791, 0.3); stroke(ctx, 'M150 826 Q200 816 250 826', { w: 1.4, a: 0.6, seed: 792 });
  }
  /** Le gros plan des mains : le plateau tout près, les deux tasses au bord du cadre, les manches qui entrent par les côtés. */
  drawInsert(ctx) {
    const vw = view(); const I = this.ins; const S = INS.S; const X0 = N(vw.x0 - 30), X1 = N(vw.x1 + 30), EDGE = 430;
    fill(ctx, `M${X0} ${N(vw.y0 - 20)} L${X1} ${N(vw.y0 - 20)} L${X1} ${N(vw.y1 + 20)} L${X0} ${N(vw.y1 + 20)} Z`, '#1b1838', 1, 801, 0.5);
    // au loin, flous : la vitrine (un pan de lumière)
    ctx.save(); ctx.globalAlpha = 0.16 + 0.24 * G.color.or; const g = ctx.createLinearGradient(0, vw.y0, 0, EDGE); g.addColorStop(0, '#8fb0d8'); g.addColorStop(1, '#e9cfaa'); ctx.fillStyle = g; ctx.fillRect(vw.x0 - 20, vw.y0 - 20, vw.x1 - vw.x0 + 40, EDGE - vw.y0 + 10); ctx.restore();
    // le plateau, tout près : son bord du fond, le fil du bois
    const top = `M${X0} ${EDGE} Q200 ${EDGE - 22} ${X1} ${EDGE} L${X1} ${N(vw.y1 + 30)} L${X0} ${N(vw.y1 + 30)} Z`; fill(ctx, top, '#4e3446', 1, 802, 0.9); wash(ctx, top, 'peche', 0.34);
    let gr = ''; for (const q of this.grain) { const y = EDGE + 20 + (q.y - 330) * 0.72; gr += `M${X0} ${N(y)} Q200 ${N(y - 22 + q.a * 300)} ${X1} ${N(y + q.a * 200)} `; } stroke(ctx, gr, { w: 0.8, a: 0.16, double: false, halo: 0, seed: 803 });
    stroke(ctx, `M${X0} ${EDGE} Q200 ${EDGE - 22} ${X1} ${EDGE}`, { w: 1.8, seed: 804 });
    // le bord de devant du plateau, et l'ombre de leurs genoux dessous
    const FR = 676; const fr = `M${X0} ${FR} Q200 ${FR + 18} ${X1} ${FR} L${X1} ${N(vw.y1 + 30)} L${X0} ${N(vw.y1 + 30)} Z`; fill(ctx, fr, '#141030', 1, 805, 0.6); stroke(ctx, `M${X0} ${FR} Q200 ${FR + 18} ${X1} ${FR}`, { w: 1.6, seed: 806 });
    // les deux tasses, au fond, coupées par le cadre
    for (const [x, y, sd, band] of [[110, 474, -1, '#e98a72'], [298, 468, 1, '#7fb2c4']]) { ctx.save(); ctx.translate(x, y); ctx.scale(1.9, 1.9); ink.local = 1.9; cup(ctx, 0, 0, sd, { band }); ctx.restore(); ink.local = 1; steam(ctx, x, y - 46, 0.6, G.t, x); }
    // sa main à elle : paume ouverte, tendue ; elle attend (et avance un peu les doigts, si on tarde)
    const her = I.her; const H = insH(her * 5); const touched = this.phase === 'touch' || this.lit; const nx = -INS.dy, ny = INS.dx;
    const hp = touched ? mixPose('cup', 'bowl', 0.35 * smooth(0, 1.2, G.t - (I.t0 || G.t))) : mixPose('cup', 'open', clamp(her * 0.6 * (0.5 + 0.5 * Math.sin(G.t * 2.4)), 0, 1));
    tube(ctx, [[H[0] + INS.dx * 190 - nx * 34, H[1] + INS.dy * 190 - ny * 34], [H[0] + INS.dx * 100 - nx * 10, H[1] + INS.dy * 100 - ny * 10], H], 52, 38, 811, { color: NEL.sw, bag: 0.1, folds: true, flat: true });
    const ah = insA + PI + 0.04; drawHand(ctx, H[0] - Math.cos(ah) * S * 0.12, H[1] - Math.sin(ah) * S * 0.12, ah, S, hp, { seed: 814, mood: 1, skin: NEL.skin, flip: true }); cuff(ctx, H[0] + INS.dx * 3, H[1] + INS.dy * 3, ah + 0.2, 40, 17, NEL.swd);
    // la sienne : elle avance quand le joueur la pousse, tremble un peu, hésite, puis se pose dans la sienne
    const u = I.u; const tr = I.tr; const w0 = insW(u); const W = [w0[0] + noise2(G.t * 6, 2) * 1.1 * tr + nx * smooth(0.7, 1, u) * -3, w0[1] + noise2(4, G.t * 6) * 0.9 * tr + ny * smooth(0.7, 1, u) * -3];
    const zone = u > 0.38 && u < 0.62 && this.phase === 'reach' && I.push < 0.75 ? 1 : 0; const pose = mixPose(mixPose('relax', 'flat', smooth(0.55, 1, u)), 'hold', zone * 0.35);
    const look = this.heroLook(); tube(ctx, [[W[0] - INS.dx * 190 + nx * 36, W[1] - INS.dy * 190 + ny * 36], [W[0] - INS.dx * 100 + nx * 10, W[1] - INS.dy * 100 + ny * 10], W], 52, 38, 821, { color: look.sleeve, bag: 0.1, folds: true, flat: true });
    const am = insA - 0.04 + (1 - u) * 0.06; drawHand(ctx, W[0] - Math.cos(am) * S * 0.12, W[1] - Math.sin(am) * S * 0.12, am, S, pose, { seed: 824, mood: look.mood }); cuff(ctx, W[0] - INS.dx * 3, W[1] - INS.dy * 3, am - 0.2, 40, 17, look.cuffC);
  }
  light(ctx) {
    const t = G.t, L = this.v.lit;
    if (this.shot === 'insert') {
      for (let i = 0; i < 7; i++) glow(ctx, 96 + i * 35 + Math.sin(i * 3.1) * 8, 322 + Math.sin(i * 1.7) * 22, 13, 40, (0.1 + 0.22 * L) * (0.8 + 0.2 * Math.sin(t * 1.3 + i))); // le flou des lumières du café
      glow(ctx, 214, 550, 200, 36, 0.05 + 0.22 * L * L); glow(ctx, 110, 452, 60, 30, 0.12 * L); glow(ctx, 298, 446, 60, 30, 0.12 * L);
      if (this.v.glow > 0) { const c = this.touchPt(); const k = this.v.glow; glow(ctx, c[0], c[1], 24 + 18 * k, 38, 0.3 * k * (0.85 + 0.15 * Math.sin(t * 2))); glow(ctx, c[0], c[1], 7, 44, 0.45 * k); }
      return;
    }
    shafts(ctx, [70, 300, 250, 300], [150, 700, 400, 700], 44, (0.05 + 0.02 * G.color.or) * L, t, 7, 71);
    glow(ctx, 200, 440, 260, 40, 0.12 * L); for (let i = 1; i < 16; i++) { const x = 30 + i * 22, y = 269 + Math.sin((i / 16) * PI) * 26; glow(ctx, x, y, 16, 40, (0.08 + 0.26 * this.bulbs[i]) + 0.06 * Math.sin(t * 2 + i * 1.7) * this.bulbs[i]); }
    for (const who of ['hero', 'nel']) { const C = this.cups[who]; glow(ctx, C.x, C.y - 22, 24, 38, 0.06 + 0.08 * L); }
    reflect(ctx, 200, FL, 90, 70, 0.08 * L, 40);
    if (this.v.glow > 0.01 && this.lit) { const k = this.v.glow * (1 - smooth(6, 14, G.t - (this.touchT || G.t)) * 0.6); glow(ctx, 201, TOP + 3, 22, 38, 0.3 * k * (0.85 + 0.15 * Math.sin(t * 2))); }
    const lg = Math.max(this.L, this.nel.laugh); if (lg > 0.05) glow(ctx, 200, 520, 200, 30, 0.12 * lg);
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, (0.25 + 0.25 * L) + this.L * 0.4, t, [335, 44], Math.sin(this.hero.ph));
    if (this.ans.on && this.phase === 'answer' && this.ans.p > 0 && this.ans.p < 1) { glow(ctx, this.ans.x + this.ans.p * 52, this.ans.y - 4, 8, 42, 0.4); }
    if (this.photo && !this.photo.gone) glow(ctx, this.photo.x, this.photo.y - 14, 120, 44, 0.12);
  }
  /** Par-dessus tout : le voile du café éteint (que le lavis découvre), le bord humide des gouttes, les raccords. */
  front(ctx) {
    const v = this.v; const lav = this.shot === 'insert' ? this.lavI : this.lav;
    this.grade.apply(ctx, lav, v.sat, v.dark, lav.on && G.t - lav.t0 < lav.end + 3.8 ? 1 : 0);
    if (this.ans.on && this.shot === 'cafe') this.drawAnswer(ctx); // ses mots restent dorés, par-dessus le café éteint
    this.drawSparks(ctx); // les éclats : par-dessus le voile du café éteint (ils sont la lumière qui revient)
    if (v.veil > 0.01) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = v.veil; ctx.fillStyle = '#050a1f'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); ctx.globalAlpha = 1; }
  }
  leave() {
    // si l'on quitte la scène avant la fin, on rend au monde ses couleurs, et la musique
    if (this.dull) { this.dull = false; for (const k in G.color) G.color[k] = G.colorT[k]; G.warm = G.warmT; }
    audio.hush(false, 1); this.hero.noAura = false; theme.stop(3); reel.stop(3); hum.stop(1.5); audio.duckPad(1, 5);
  }
}

// =====================================================================================================================
// Chapitre huit — Doucement (un jour gris)
// =====================================================================================================================
// Un jour où tout pèse. Il plante quand même la graine de Nélya (déchirer le sachet, verser une graine, l'enfoncer, la
// recouvrir) ; l'arrosoir est vide, et il pleut. Rien n'est dit au joueur : c'est lui qui ouvre la fenêtre, puis pousse
// le pot dehors, sous la pluie. Chaque goutte qui tombe sur la terre ou sur une feuille la nourrit (un petit son rond,
// une éclaboussure, la feuille qui ploie et se relève) ; la pousse sort, déplie ses feuilles, forme un bouton, et
// fleurit. La pluie ne s'arrête jamais et le ciel reste gris ; c'est la chambre qui se réchauffe et reprend ses
// couleurs, et lui avec. À la fin, quelques mots écrits à la main : « Même sous la pluie, on continue de grandir. »
const PF = 790, SILL = 668; const WIN = { x0: 64, x1: 330, y0: 250, y1: 656 }; const POT = { x: 278, base: 668 }; const SOIL = POT.base - 49;
const MID = 452, LIFT = 190; // la traverse du milieu ; la course du châssis du bas quand on le remonte
const LEDGE = 646; // le pied du pot, posé sur le rebord de pierre, dehors, de l'autre côté de la fenêtre
const PK0 = 236;
/* l'arrosoir (centre du corps) : posé sur le rebord à gauche du sachet, puis soulevé, avancé et penché au-dessus du pot */
const CAN = { x0: 176, y0: SILL - 16, x1: 244, y1: SILL - 92, S: 0.9, tilt: 0.95, gx: -30, gy: 2 };
const canAt = (u) => ({ x: lerp(CAN.x0, CAN.x1, smooth(0.25, 1, u)), y: lerp(CAN.y0, CAN.y1, smooth(0, 0.55, u)), tilt: CAN.tilt * smooth(0.6, 1, u) });
/** La poignée arrière (là où la main tient l'arrosoir) et le bout de la pomme d'arrosage, pour un arrosoir en (x, y) penché de t. */
const canPt = (x, y, t, lx, ly) => { const c = Math.cos(t), sn = Math.sin(t); return { x: x + (lx * c - ly * sn) * CAN.S, y: y + (lx * sn + ly * c) * CAN.S }; };
const PHRASE = [['Même', 'sous', 'la', 'pluie,'], ['on', 'continue', 'de', 'grandir.']];
const GROW_MEL = [0, 2, 4, 7, 9, 7, 9, 12, 11, 9, 12, 14, 12, 14, 16, 19];

/** Hauteur de la tige selon la croissance g (0 à 5). */
const stemH = (g) => (g < 1 ? 16 * easeOut(g) : g < 2 ? 16 + 10 * (g - 1) : g < 3 ? 26 + 34 * easeInOut(g - 2) : g < 4 ? 60 + 34 * easeInOut(g - 3) : 94 + 10 * easeInOut(g - 4));
/** La pousse : g de 0 à 5 (crosse qui sort, cotylédons, vraies feuilles, bouton, fleur). k : couleur (0 gris, 1 vive).
 *  o.open : la fleur qui s'ouvre ; o.bounce : une goutte vient de la frapper (la tige ploie, les feuilles tressaillent). */
function sprout(ctx, x, y, g, t, k, o = {}) {
  const open = o.open || 0, bn = o.bounce || 0; if (g <= 0.02) return;
  const sway = Math.sin(t * 1.2) * 1.6 * Math.min(1, g / 2) + Math.sin(t * 2.7) * 0.5 + bn * Math.sin(t * 13) * 2.6;
  const dip = bn * 2.2; const H = Math.max(2, stemH(g) - dip);
  const hook = clamp(1.4 - g, 0, 1); const green = mixc('#8a8f88', '#6fb35e', k); const greenHi = mixc('#a5aaa3', '#a8dc8a', k);
  const tipX = x + sway + hook * 6, tipY = y - H + hook * 7; const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(x + sway * u * u + Math.sin(u * 3) * 1.2 + hook * 7 * Math.sin(u * PI * 0.9) * u, y - H * u + hook * 8 * u * u * u); }
  stroke(ctx, [pts], { w: 3.6, color: INK, double: false, halo: 1 }); stroke(ctx, [pts], { w: 2, color: green, double: false, halo: 0 });
  const at = (u) => [x + sway * u * u + Math.sin(u * 3) * 1.2, y - H * u];
  const flick = (sd) => bn * 0.3 * Math.sin(t * 15 + sd);
  const leaf = (ox, oy, a, len, w, sd, col) => { const lp = leafPoly(ox, oy, a, len, w); stroke(ctx, [lp], { w: 2.6, double: false, halo: 1, seed: sd }); fill(ctx, [lp], col, 1, sd, 0.4); stroke(ctx, [[ox, oy, ox + Math.cos(a) * len * 0.8, oy + Math.sin(a) * len * 0.8]], { w: 0.8, color: greenHi, a: 0.8, double: false, halo: 0 }); };
  // vraies feuilles (deux paires) qui se déroulent
  if (g > 2) { const u = easeOut(clamp(g - 2, 0, 1)); const [lx, ly] = at(0.5); for (const sd of [-1, 1]) leaf(lx, ly, -PI / 2 + sd * (1.15 - 0.2 * u) + Math.sin(t * 1.4 + sd) * 0.05 + flick(sd), 4 + 20 * u, 2 + 6 * u, 800 + sd, green); }
  if (g > 3) { const u = easeOut(clamp(g - 3, 0, 1)); const [lx, ly] = at(0.78); for (const sd of [-1, 1]) leaf(lx, ly, -PI / 2 + sd * (0.95 - 0.15 * u) + Math.sin(t * 1.5 + sd * 2) * 0.05 + flick(sd * 2), 3 + 16 * u, 2 + 5 * u, 810 + sd, green); }
  // cotylédons : deux feuilles rondes, d'abord serrées dans la crosse, puis qui s'ouvrent
  if (g > 0.6) { const u = easeOut(clamp((g - 0.9) / 1.1, 0, 1)); const sz = lerp(5, 10, u) * (g > 3 ? 0.85 : 1); const [cx, cy] = g < 1.4 ? [tipX, tipY] : at(g > 3 ? 0.98 : 1);
    for (const sd of [-1, 1]) { const a = -PI / 2 + sd * lerp(0.12, 1.25, u) + hook * 1.9 + flick(sd + 4) * 0.6; const lp = blob(cx + Math.cos(a) * sz * 0.9, cy + Math.sin(a) * sz * 0.9, sz, sz * 0.62, sd + 3, 0.04, 16); stroke(ctx, [lp], { w: 2.4, double: false, halo: 1, seed: 820 + sd }); fill(ctx, [lp], greenHi, 1, 820 + sd, 0.4); } }
  // le bouton, puis la fleur : rose, ses pétales se déplient un à un
  if (g > 3.4) { const [bx, by] = at(1); const b = easeOut(clamp((g - 3.4) / 0.6, 0, 1));
    if (open < 0.98) { const sw = 1 - open * 0.5; const bud = [bx, by, bx - 5 * b * sw, by - 6 * b, bx, by - 14 * b, bx + 5 * b * sw, by - 6 * b, bx, by]; stroke(ctx, [bud], { w: 2.4, double: false, halo: 1 }); fill(ctx, [bud], mixc('#9a9096', '#f19ab2', k), 1 - smooth(0.3, 0.9, open), 830, 0.4); }
    if (open > 0.02) { for (let i = 0; i < 6; i++) { const oi = easeOut(clamp(open * 1.5 - i * 0.09, 0, 1)); if (oi <= 0.01) continue; const a = -PI / 2 + (i / 6) * TAU + oi * 0.3 + Math.sin(t + i) * 0.03; const lp = leafPoly(bx, by - 6, a, 4 + 13 * oi, 2 + 6 * oi); stroke(ctx, [lp], { w: 2.2, double: false, halo: 1.2, seed: 840 + i }); fill(ctx, [lp], i % 2 ? '#f39ab2' : '#f7bccb', 1, 840 + i, 0.35); }
      ctx.fillStyle = '#ffd66e'; ctx.beginPath(); ctx.arc(bx, by - 6, 3.6 * easeOut(open), 0, TAU); ctx.fill(); }
  }
}

export class Plante {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; G.warm = G.warmT = Math.min(G.warmT, 0.45);
    this.hero = new Hero({ x: 112, y: PF - 52 * 1.3, s: 1.3, pose: 'stand' }); this.hero.hunchK = 1; this.hero.flip = 1; this.hero.lookX = 0.4;
    this.step = 'intro'; this.close = 0; this.tear = 0; this.pk = { x: PK0, y: SILL, rot: 0, carry: null, lying: 0 }; this.seeds = []; this.seed = null; this.depth = 0; this.cover = 0; this.wet = 0;
    this.can = { x: CAN.x0, y: CAN.y0, tilt: 0, u: 0, ut: 0, carry: null, tt: 0, done: false }; this.drops = []; this.strip = null; this.crumbs = [];
    this.g = 0; this.gT = 0; this.open = 0; this.openT = 0; this.grey = 1; this.drag = null; this.inK = 0; this.bounce = 0;
    this.sash = 0; this.sashT = 0; this.pot = { x: POT.x, k: 0, carry: null }; this.hits = 0; this.big = []; this.splash = []; this.rings = []; this.beads = []; this.nextDrop = 0; this.phrase = null;
    this.rain = []; for (let i = 0; i < 110; i++) this.rain.push({ x: rand(WIN.x0 - 40, WIN.x1), y: rand(WIN.y0, WIN.y1), z: rand(0.4, 1) });
    this.streaks = Array.from({ length: 10 }, (_, i) => ({ x: rand(WIN.x0 + 6, WIN.x1 - 6), y: rand(0, 190), v: rand(4, 14), l: rand(10, 30), top: i < 5 }));
    this.motes = new Motes([WIN.x0, SILL, WIN.x1, SILL, 360, PF, -40, PF], 30, { hue: 40, a: 0.7 }); Object.defineProperty(this, 'motesK', { get: () => this.inK * 0.8 });
  }
  /** Le pot : sa base et son échelle (dehors, sur le rebord de pierre, il est un peu plus loin). */
  potBase() { return lerp(SILL, LEDGE, this.pot.k); }
  potS() { return lerp(1, 0.84, this.pot.k); }
  soilAt() { return this.potBase() - 49 * this.potS(); }
  plantTop() { const s = this.potS(); return { x: this.pot.x - 3 * s, y: this.soilAt() - stemH(this.g) * s }; }
  get openTop() { return WIN.y1 - this.sash * LIFT; } // le bas du châssis remonté : en dessous, plus de vitre

  async enter() {
    const R = this.opts.replay; const h = this.hero;
    camSet(200, 530, 1.1); audio.loop('rain', true, 1); audio.loop('room', true, 0.5); audio.hush(true, 2);
    if (!R) await card('Chapitre huit', 'Doucement', 2.2);
    stamp('quelques jours plus tard');
    if (!R) { await sleep(1); h.sigh(); await sleep(0.8); await say('Aujourd’hui, c’est plus difficile.', { hold: 2.2 }); await sleep(0.8); h.lookX = 0.7; this.glint = 1; await sleep(1.2); await say('Le sachet de Nélya.', { hold: 1.6 }); await say('Pas grave.', { hold: 1.2 }); await say('Je peux au moins faire ça.', { hold: 1.8 }); }
    // plan serré sur le rebord de la fenêtre : sa main entre dans le champ
    this.close = 1; camTo(244, 604, 2.35, 1.1); await sleep(1.2);
    this.step = 'tear'; this.hint = { kind: 'drag', x: PK0 - 14, y: SILL - 41, x2: PK0 + 14, y2: SILL - 41, label: 'Déchire le haut du sachet', key: 'plante-tear' };
    await until(() => this.tear >= 1); this.hint = null; await sleep(0.4);
    this.step = 'pour'; this.hint = { kind: 'drag', x: PK0, y: SILL - 20, x2: POT.x - 30, y2: SILL - 114, label: 'Verse une graine dans le pot', key: 'plante-pour' };
    await until(() => this.seed && this.seed.landed); this.hint = null; await sleep(0.8);
    this.step = 'press'; this.hint = { kind: 'hold', x: this.seed.x, y: this.seed.y, label: 'Enfonce la graine', key: 'plante-press' };
    await until(() => this.depth >= 1); this.hint = null; await sleep(0.5);
    this.step = 'cover'; this.hint = { kind: 'stroke', x: POT.x - 22, y: SOIL - 4, x2: POT.x + 22, y2: SOIL - 4, label: 'Recouvre-la de terre', key: 'plante-cover' };
    await until(() => this.cover >= 1); this.hint = null; await sleep(0.6);
    // l'arrosoir : il le soulève, le penche… deux gouttes, c'est tout
    camTo(236, 588, 2.15, 1); if (!R) await say('Il lui faudrait de l’eau.', { hold: 1.4 });
    // l'arrosoir : c'est le joueur qui le prend, l'avance au-dessus du pot et le penche… et rien ne vient : il est vide
    const h0 = canPt(CAN.x0, CAN.y0, 0, CAN.gx, CAN.gy), h1 = canPt(CAN.x1, CAN.y1, CAN.tilt, CAN.gx, CAN.gy);
    this.step = 'can'; this.hint = { kind: 'drag', x: h0.x, y: h0.y, x2: h1.x, y2: h1.y, label: 'Prends l’arrosoir et arrose', key: 'plante-can', pace: 0.8 };
    await until(() => this.can.done); this.hint = null; this.step = 'rest'; this.can.carry = null; this.drag = null;
    if (!R) await say('Vide.', { hold: 1.2 });
    await until(() => this.can.u < 0.05); await sleep(0.3);
    // plan large : la pluie contre la vitre ; il soupire. Rien d'autre n'est dit.
    this.close = 0; camTo(200, 530, 1.1, 0.9); await sleep(1.4); h.lookX = 0.62; h.sigh();
    if (!R) { await say('Et il pleut, en plus.', { hold: 1.8 }); await sleep(0.4); }
    // ---- la fenêtre : c'est le joueur qui pense à l'ouvrir (aucune consigne ; des indices seulement s'il reste bloqué) ----
    this.step = 'sash'; this.hint = { kind: 'drag', x: 197, y: WIN.y1 - 18, x2: 197, y2: WIN.y1 - 150, label: 'Ouvre la fenêtre', pace: 1, key: 'plante-sash', r: 120 };
    await until(() => this.sash >= 0.72); this.hint = null; this.sashT = 1; this.step = 'opened'; this.drag = null;
    audio.whoosh(0.06, false); audio.tune('rain', { level: 1.5 }); haptic('soft'); audio.thock(120, 0.12);
    await sleep(0.9); h.lookX = 0.45; await sleep(0.6);
    // ---- le pot : on le pousse dehors, sur le rebord, sous la pluie ----
    this.close = 1; camTo(236, 610, 2.2, 1.1); await sleep(1.1);
    this.step = 'slide'; this.hint = { kind: 'drag', x: POT.x, y: SILL - 30, x2: POT.x - 16, y2: LEDGE - 46, label: 'Pousse le pot dehors', pace: 1, key: 'plante-pot', r: 110 };
    await until(() => this.pot.k >= 0.999 && !this.pot.carry); this.hint = null; this.step = 'out'; haptic('tick'); audio.thock(240, 0.08);
    await sleep(0.7);
    // ---- la pluie le nourrit : on regarde (et un doigt posé dans la pluie fait tomber la goutte suivante plus tôt) ----
    this.close = 0; camTo(205, 584, 1.62, 0.9); h.lookX = 0.55; await sleep(1.2);
    this.step = 'grow'; this.nextDrop = G.t + 0.6; this.hint = { kind: 'tap', x: this.pot.x - 4, y: 450, label: 'Touche la pluie', key: 'plante-rain', any: true, explore: true, noCue: true };
    await until(() => this.gT >= 5 && this.g > 4.96 && this.openT >= 1 && this.open > 0.985); this.hint = null; this.gT = 5; this.openT = 1; /* même si l'attente a été écourtée : jamais de fleur à moitié ouverte */
    this.step = 'bloom'; audio.swell(1, 4); haptic('strong'); audio.arp([7, 9, 11, 14, 16, 19].map((x) => audio.snap(x)), { kind: 'kalimba', vel: 0.26, gap: 0.12 });
    h.perkT = 1; h.smileX = 0.6; h.closeT = 1; warmTo(0.96); await sleep(1.6);
    // les mots, écrits à la main dans le gris du ciel, un à un ; il les « entend », les yeux fermés, en souriant
    this.phrase = { t0: G.t, out: 0 }; motif({ vel: 0.2, home: true }); motif({ kind: 'bell', vel: 0.1, oct: 1, home: true, delay: 0.05 }); // le motif de Nélya, tout bas
    await sleep((PHRASE.flat().length - 1) * 0.42 + 1.2); this.skipP = false; const tp = G.t; await until(() => this.skipP || G.t - tp > 2.4); h.closeT = 0; await sleep(0.8);
    this.tw8 = G.t; const top = this.plantTop(); const first = await gather(this, 'pousse', { x: top.x, y: top.y - 6 }, { to: { x: 205, y: 420 } });
    if (!first) return;
    await sleep(0.8); this.dir.next();
  }
  // ---------- la main, en gros plan ----------
  handTarget() {
    const s = this.step; const d = this.drag;
    if (s === 'tear') return { x: this.pk.x - 13 + this.tear * 30, y: SILL - 43, pose: 'pinch', b: -0.75, fa: [-86, 136] };
    if (s === 'pour' || (this.pk.carry && s !== 'press')) { const P = this.pk, c = Math.cos(P.rot), sn = Math.sin(P.rot); return { x: P.x - 4 * c + 16 * sn, y: P.y - 4 * sn - 16 * c, pose: 'grip', b: 0.2, fa: [-62, 146] }; }
    if (s === 'press' && d) return { x: this.seed.x - 9, y: this.seed.y - 12 + this.depth * 5, pose: 'point', b: 1.55, fa: [-92, 128] };
    if (s === 'cover' && d) return { x: d.x - 6, y: Math.min(d.y, SOIL - 4) - 8, pose: 'flat', b: 1.25, fa: [-90, 132] };
    if (s === 'can' || (s === 'rest' && this.can.u > 0.03)) { const C = this.can, g = canPt(C.x, C.y, C.tilt, CAN.gx, CAN.gy); return { x: g.x, y: g.y, pose: 'grip', b: 0.25, fa: [-40, 150] }; }
    /* la main pousse le pot par son flanc gauche, paume à plat ; le bras suit (il ne s'allonge pas) */
    if (s === 'slide' && (this.pot.carry || this.pot.k > 0.02) && this.pot.k < 0.999) { const S = this.potS(), b = this.potBase(); return { x: this.pot.x - 30 * S - 6, y: b - 26 * S, pose: 'flat', b: -0.35, fa: [-70, 140] }; }
    return null;
  }
  update(dt) {
    const h = this.hero; const t = G.t;
    if (!G.touching && (this.drag || this.sashDrag || this.pk.carry || this.can.carry || this.pot.carry)) this.up(); /* plus aucun doigt : on lâche tout (un relâcher avalé ne bloque rien) */
    // la pluie, qui ne s'arrête pas
    for (const p of this.rain) { p.y += 520 * dt * p.z; p.x += 70 * dt * p.z; if (p.y > LEDGE + 6 * p.z) { if (p.z > 0.7 && p.x > WIN.x0 && p.x < WIN.x1 && Math.random() < 0.35) this.splash.push({ x: p.x, y: LEDGE + rand(-1, 3), vx: rand(-14, 14), vy: rand(-40, -16), t: 0, small: true }); p.y = WIN.y0 - rand(0, 40); p.x = rand(WIN.x0 - 60, WIN.x1); } }
    for (const s of this.streaks) { s.y += s.v * dt; if (s.y > (s.top ? MID - WIN.y0 : WIN.y1 - MID) - 6) { s.y = rand(0, 40); s.x = rand(WIN.x0 + 6, WIN.x1 - 6); } }
    // le sachet : la bande déchirée tombe, on le porte, on le penche
    const P = this.pk; if (this.strip) { const S = this.strip; S.vy += 300 * dt; S.x += S.vx * dt; S.y += S.vy * dt; S.r += S.vr * dt; if (S.y > SILL - 3) { S.y = SILL - 3; S.vy = 0; S.vx *= 0.8; S.vr = 0; S.r = lerp(S.r, Math.round(S.r / PI) * PI, 1 - Math.exp(-dt * 10)); } }
    if (P.carry && this.seed && this.seed.landed) P.carry = null; /* la graine est tombée : il lâche le sachet (sa main va l'enfoncer) */
    if (P.carry) { const near = smooth(PK0, PK0 + 14, P.x) * smooth(SILL - 24, SILL - 48, P.y); P.rot = lerp(P.rot, near * 2.2, 1 - Math.exp(-dt * 8)); // il ne se penche que soulevé, au-dessus du pot
      const tip = this.packetMouth(); /* les graines sortent du bec déchiré, et seulement s'il est au-dessus de la terre */
      if (P.rot > 1.6 && !this.seed && tip.y < SOIL - 6 && Math.abs(tip.x - POT.x) < 24) { this.seed = { x: tip.x, y: tip.y, vx: 14, vy: 0, landed: false }; for (let i = 0; i < 2; i++) this.seeds.push({ x: tip.x + rand(-2, 2), y: tip.y, vx: rand(4, 26), vy: rand(-20, 0) }); audio.hiss({ f: 5000, q: 3, a: 0.03, dec: 0.08 }); } }
    else if (this.step !== 'tear') { P.x = lerp(P.x, this.seed ? PK0 - 6 : P.x, 1 - Math.exp(-dt * 4)); P.y = lerp(P.y, SILL, 1 - Math.exp(-dt * 4)); P.rot = lerp(P.rot, this.seed ? -0.12 : 0, 1 - Math.exp(-dt * 5)); }
    for (const s of [this.seed, ...this.seeds]) { if (!s || s.landed) continue; s.vy += 400 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= Math.exp(-dt * 2); if (s === this.seed) s.x = Math.min(s.x, POT.x + 20); if (s.y >= SOIL - 1 && Math.abs(s.x - POT.x) < 26) { s.y = SOIL - 1; s.landed = true; if (s === this.seed) { audio.thock(700, 0.05); audio.note(audio.snap(12), { kind: 'glass', vel: 0.12 }); haptic('tick'); } } if (s.y > SILL) { s.landed = true; if (s === this.seed) s.y = SOIL - 1; } }
    if (this.seed && this.seed.landed) this.seed.x = lerp(this.seed.x, POT.x - 4, 1 - Math.exp(-dt * 2));
    if (this.step === 'press' && !this.drag && G.touching && G.ptr) this.down(G.ptr); /* un doigt déjà posé compte */
    // enfoncer la graine
    if (this.step === 'press' && this.drag && dist(this.drag.x, this.drag.y, this.seed.x, this.seed.y) < 40) { this.depth = Math.min(1, this.depth + dt / 1.4); G.idle = 0; if (Math.random() < dt * 7) { audio.hiss({ f: rand(600, 1100), q: 0.8, a: 0.03, dec: 0.06 }); this.crumb(this.seed.x, this.seed.y, 1); } if (this.depth >= 1 && !this.pressed) { this.pressed = true; audio.thock(160, 0.12); haptic('soft'); } }
    // l'arrosoir : il suit le doigt le long de son chemin (il se soulève d'abord, puis avance, puis se penche au-dessus du pot) ;
    // il est vide : une seule goutte se détache, il cogne creux, c'est tout. Lâché, il redescend se poser sur le rebord.
    const C = this.can;
    if (this.step === 'can' && !C.carry && !C.done && G.touching && G.ptr) this.down(G.ptr); /* un doigt déjà posé compte */
    const ut = C.carry ? C.ut : 0; C.u = lerp(C.u, ut, 1 - Math.exp(-dt * (C.carry ? 7 : 3.2))); if (Math.abs(C.u - ut) < 0.002) C.u = ut;
    { const q = canAt(C.u); C.x = q.x; C.y = q.y; C.tilt = q.tilt; }
    if (this.step === 'can' && C.carry) {
      if (C.u > 0.92) { C.tt += dt; G.idle = 0;
        if (C.tt > 0.4 && !C.d1) { C.d1 = true; const sp = this.spout(); this.drops.push({ x: sp.x, y: sp.y, vx: 10, vy: 12 }); audio.thock(520, 0.03); } // une seule goutte, minuscule
        if (C.tt > 1.0 && !C.rattled) { C.rattled = true; audio.thock(520, 0.05); audio.thock(470, 0.04, 0.13); audio.thock(430, 0.03, 0.26); haptic('tick'); }
        if (C.tt > 1.9) { C.done = true; C.carry = null; } } }
    // en secouant : il cogne un peu (le fond vide)
    const shake = this.step === 'can' && C.rattled && C.tt > 1.0 && C.tt < 1.7 ? Math.sin((C.tt - 1.0) * 30) * 0.07 : 0; C.tilt += shake;
    this.drops = this.drops.filter((d) => { d.vy += 520 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > SOIL && Math.abs(d.x - POT.x) < 28) { audio.drop(0.2); audio.note(audio.snap(2), { kind: 'drop', vel: 0.06 }); this.rings.push({ x: d.x, y: SOIL, t: 0, s: 0.6 }); return false; } return d.y < SILL + 4; });
    this.crumbs = this.crumbs.filter((c) => { c.vy += 400 * dt; c.x += c.vx * dt; c.y += c.vy * dt; return c.y < SOIL + 2 && G.t - c.t < 1.2; });
    // la fenêtre : le châssis du bas glisse vers le haut (il retombe un peu si on le lâche trop tôt)
    if (this.step === 'sash' && !this.drag && G.touching && G.ptr) this.down(G.ptr);
    if (!this.sashDrag) { const tgt = this.sashT || (this.sash > 0.5 ? 1 : this.sash * 0.9); this.sash = lerp(this.sash, tgt, 1 - Math.exp(-dt * 4)); }
    if (this.step === 'sash' && this.sash > 0.55 && !this.sashDrag) this.sash = Math.max(this.sash, 0.72);
    // le pot, poussé dehors
    const Pt = this.pot; if (this.step === 'slide' && !Pt.carry && G.touching && G.ptr) this.down(G.ptr);
    if (!Pt.carry) { const tgt = this.step === 'slide' || this.step === 'out' || this.step === 'grow' || this.step === 'bloom' ? (Pt.k > 0.45 ? 1 : 0) : Pt.k; Pt.k = lerp(Pt.k, tgt, 1 - Math.exp(-dt * 5)); if (Math.abs(Pt.k - tgt) < 0.002) Pt.k = tgt; if (Pt.k > 0.5) Pt.x = lerp(Pt.x, clamp(Pt.x, 128, 268), 1 - Math.exp(-dt * 5)); }
    // la croissance : chaque goutte sur la terre ou sur une feuille la nourrit
    if (this.step === 'grow' || this.step === 'out' || this.step === 'bloom') this.updateRain(dt);
    this.g = lerp(this.g, this.gT, 1 - Math.exp(-dt * 1.6)); this.open = lerp(this.open, this.openT, 1 - Math.exp(-dt * 1.3)); this.bounce = Math.max(0, this.bounce - dt * 1.8);
    const prog = clamp(this.g / 5 * 0.75 + this.open * 0.25, 0, 1); this.inK = lerp(this.inK, prog, 1 - Math.exp(-dt * 1.2)); this.grey = 1 - this.inK;
    for (const s of this.splash) { s.t += dt; s.vy += 260 * dt; s.x += s.vx * dt; s.y += s.vy * dt; } this.splash = this.splash.filter((s) => s.t < (s.small ? 0.25 : 0.5));
    for (const r of this.rings) r.t += dt; this.rings = this.rings.filter((r) => r.t < 0.9);
    for (const b of this.beads) b.t += dt; this.beads = this.beads.filter((b) => b.t < 3.2);
    // lui : il regarde la fenêtre, puis la pousse ; il se redresse et reprend ses couleurs à mesure qu'elle grandit
    h.grab('a', null); h.grab('b', null); h.hunchK = lerp(1, 0.15, this.inK);
    if (this.step === 'intro') h.lookX = this.glint ? 0.8 : 0.55;
    else if (this.step === 'sash' || this.step === 'opened') h.lookX = 0.62 + (this.sashDrag ? -0.1 : 0);
    else if (this.step === 'grow' || this.step === 'bloom') { h.lookX = 0.5 + Math.sin(t * 0.4) * 0.05; h.smileX = Math.max(h.smileX, this.inK * 0.45); h.blushX = this.inK * 0.3; h.perkT = Math.max(h.perkT || 0, this.inK * 0.8); }
    h.update(dt);
  }
  /** Les grosses gouttes qui tombent sur la pousse (de plus en plus souvent : elle les attend) ; chaque impact la fait grandir. */
  updateRain(dt) {
    const S = this.potS(); const soil = this.soilAt();
    if (this.step === 'grow' && G.t >= this.nextDrop && this.gT + this.openT < 6) { this.spawnDrop(); this.nextDrop = G.t + rand(0.6, 0.95) * (this.hits < 3 ? 1.2 : 1); }
    if (this.step === 'out' && G.t >= this.nextDrop) { this.spawnDrop(); this.nextDrop = G.t + 1.6; }
    this.big = this.big.filter((d) => { d.vy += 900 * dt; d.y += d.vy * dt; d.x += d.vx * dt;
      const top = this.plantTop(); const onPlant = this.g > 0.6 && Math.abs(d.x - top.x) < 12 * S + this.g * 2.4 && d.y >= top.y + 4 && d.y < soil - 6;
      if (onPlant || d.y >= soil - 1) { this.hit(d, onPlant ? d.y : soil - 1, onPlant); return false; } return true; });
  }
  spawnDrop() { const S = this.potS(); const x = this.pot.x - 3 * S + rand(-14, 14) * S; this.big.push({ x: x - 60 * 0.12, y: WIN.y0 - 10, vx: 12, vy: 260 }); }
  hit(d, y, leaf) {
    const pan = clamp((d.x - 200) / 200, -0.8, 0.8); const stage = Math.floor(this.gT);
    for (let i = 0; i < (leaf ? 5 : 6); i++) this.splash.push({ x: d.x, y, vx: rand(-46, 46), vy: rand(-90, -30), t: 0 });
    this.rings.push({ x: d.x, y: leaf ? y : this.soilAt(), t: 0, s: leaf ? 0.6 : 1 });
    if (leaf) { this.bounce = 1; this.beads.push({ dx: d.x - this.plantTop().x, dy: y - this.plantTop().y, t: 0 }); }
    if (this.step === 'grow') { this.hits++;
      if (this.gT < 5) this.gT = Math.min(5, this.gT + (this.gT < 1 ? 0.34 : 0.28)); else this.openT = Math.min(1, this.openT + 0.2);
      warmTo(0.45 + 0.5 * clamp(this.gT / 5 * 0.8 + this.openT * 0.2, 0, 1));
      if (this.gT >= 1.5) G.colorT.sauge = 1; if (this.gT >= 3) G.colorT.peche = 1; if (this.gT >= 4) G.colorT.or = 1; if (this.openT > 0) G.colorT.rose = 1;
      if (this.gT >= 2.5 && !this.hushOff) { this.hushOff = true; audio.hush(false, 5); }
      if (Math.floor(this.gT) > stage) { audio.note(audio.snap(GROW_MEL[Math.min(GROW_MEL.length - 1, stage * 3 + 2)] + 7), { kind: 'glass', vel: 0.14, pan }); haptic('soft'); const top = this.plantTop(); G.P.add(top.x, top.y, rand(-10, 10), rand(-20, -8), { h: rand(90, 130), life: 1.6, k: 4, s: 2, drag: 1, grav: -8, tur: 6 }); }
    }
    audio.note(audio.snap(GROW_MEL[this.hits % GROW_MEL.length]), { kind: 'drop', vel: 0.11 + (leaf ? 0.05 : 0), pan, dur: 0.6 }); audio.drop(pan); haptic('tick');
  }
  /** Le bec du sachet (le haut déchiré), là d'où sortent les graines. */
  packetMouth() { const P = this.pk; const a = P.rot; return { x: P.x + Math.sin(a) * 36, y: P.y - Math.cos(a) * 36 }; }
  /** Le bout de la pomme d'arrosage (là d'où l'eau tomberait). */
  spout() { const C = this.can; return canPt(C.x, C.y, C.tilt, 47, -16); }
  crumb(x, y, n) { for (let i = 0; i < n; i++) this.crumbs.push({ x: x + rand(-4, 4), y, vx: rand(-30, 30), vy: rand(-60, -20), t: G.t }); }
  down(p) {
    G.idle = 0; this.drag = { x: p.x, y: p.y, x0: p.x, y0: p.y };
    if (this.step === 'tear' && p.y < SILL - 16 && Math.abs(p.x - this.pk.x) < 40) { audio.paper(0.06); haptic('tick'); }
    else if (this.step === 'pour' && dist(p.x, p.y, this.pk.x, this.pk.y - 20) < 46) { this.pk.carry = { ox: this.pk.x - p.x, oy: this.pk.y - p.y }; audio.paper(0.08); }
    else if (this.step === 'press' && dist(p.x, p.y, this.seed.x, this.seed.y) < 40) haptic('tick');
    /* l'arrosoir : on le prend par le corps ou la poignée, où qu'il soit sur son chemin */
    else if (this.step === 'can' && !this.can.done && (dist(p.x, p.y, this.can.x, this.can.y) < 62 || dist(p.x, p.y, canPt(this.can.x, this.can.y, this.can.tilt, CAN.gx, CAN.gy).x, canPt(this.can.x, this.can.y, this.can.tilt, CAN.gx, CAN.gy).y) < 50)) { this.can.carry = {}; this.can.ut = Math.max(this.can.u, this.canU(p)); audio.thock(380, 0.04); haptic('tick'); }
    /* la fenêtre : on la saisit n'importe où dans sa moitié basse (ou un peu autour) */
    else if (this.step === 'sash' && p.x > WIN.x0 - 40 && p.x < WIN.x1 + 40 && p.y > MID - 60 && p.y < SILL + 60) { this.sashDrag = { y0: p.y, s0: this.sash }; audio.thock(300, 0.05); haptic('tick'); }
    /* le pot : partout dans le plan serré, c'est lui qu'on pousse */
    else if (this.step === 'slide' && this.pot.k < 0.999) { this.pot.carry = { x0: p.x, y0: p.y, k0: this.pot.k, px: this.pot.x }; audio.hiss({ f: 700, q: 0.8, a: 0.03, dec: 0.08 }); haptic('tick'); }
    /* pendant la pluie : un doigt posé dans la pluie fait tomber la goutte suivante un peu plus tôt */
    else if (this.step === 'grow') this.nextDrop = Math.min(this.nextDrop, G.t + 0.12);
    else if (this.step === 'bloom') this.skipP = true; /* la phrase écrite : un toucher abrège la fin */
  }
  /** Où en est-on sur le chemin de l'arrosoir (0 : sur le rebord, 1 : penché au-dessus du pot), d'après la position du doigt. */
  canU(p) { const a = canPt(CAN.x0, CAN.y0, 0, CAN.gx, CAN.gy), b = canPt(CAN.x1, CAN.y1, CAN.tilt, CAN.gx, CAN.gy); const dx = b.x - a.x, dy = b.y - a.y; return clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0, 1); }
  move(p) {
    const d = this.drag; if (!d) return; const dx = p.x - d.x, dy = p.y - d.y; d.x = p.x; d.y = p.y;
    if (this.can.carry) { G.idle = 0; this.can.ut = this.canU(p); }
    if (this.step === 'tear' && Math.abs(p.y - (SILL - 41)) < 44) { const k = clamp((p.x - (this.pk.x - 17)) / 30, 0, 1); if (k > this.tear) { if ((k - this.tear) * 30 > 0.6) { audio.hiss({ f: rand(3200, 5200), q: 2.4, a: 0.05, dec: 0.025 }); if (Math.random() < 0.3) haptic('tick'); } this.tear = k; G.idle = 0;
        if (k >= 1 && !this.strip) { this.strip = { x: PK0 + 6, y: SILL - 41, vx: -9, vy: -60, r: 0, vr: -3 }; audio.hiss({ f: 4200, q: 1.5, a: 0.07, dec: 0.08 }); haptic('soft'); } } }
    if (this.pk.carry) { G.idle = 0; this.pk.x = clamp(p.x + this.pk.carry.ox, PK0 - 20, POT.x - 14); this.pk.y = clamp(p.y + this.pk.carry.oy, 560, SILL); }
    if (this.step === 'cover' && Math.abs(p.x - POT.x) < 40 && p.y > SOIL - 40 && p.y < SOIL + 26) { this.cover = Math.min(1, this.cover + Math.abs(dx) / 230); G.idle = 0; if (Math.abs(dx) > 1) { audio.hiss({ f: rand(500, 900), q: 0.6, a: 0.025, dec: 0.05 }); if (Math.random() < 0.3) this.crumb(p.x, SOIL - 2, 1); } if (this.cover >= 1 && !this.covered) { this.covered = true; audio.thock(140, 0.1); haptic('soft'); } }
    const sd = this.sashDrag; if (sd) { G.idle = 0; const s = clamp(sd.s0 + (sd.y0 - p.y) / LIFT, 0, 1); if (Math.abs(s - this.sash) > 0.004) audio.rustle(Math.abs(s - this.sash) * 12); const n0 = Math.floor(this.sash * 6); this.sash = s; if (Math.floor(s * 6) > n0) { audio.thock(260 + s * 120, 0.04); haptic('tick'); } }
    const pc = this.pot.carry; if (pc) { G.idle = 0; const k = clamp(pc.k0 + (pc.y0 - p.y) / 34, 0, 1); if (Math.abs(k - this.pot.k) > 0.01) audio.rustle(Math.abs(k - this.pot.k) * 6); this.pot.k = k; this.pot.x = clamp(pc.px + (p.x - pc.x0) * 0.6, 150, 290);
      if (k > 0.97 && !this.potOut) { this.potOut = true; this.pot.carry = null; this.pot.k = 1; } }
  }
  up() { this.drag = null; if (this.sashDrag) { this.sashDrag = null; audio.thock(200, 0.04); } if (this.pk.carry) { this.pk.carry = null; } if (this.can.carry) { const C = this.can; C.carry = null; if (this.step === 'can' && C.d1 && !C.done) { C.done = true; if (!C.rattled) { C.rattled = true; audio.thock(520, 0.05); audio.thock(470, 0.04, 0.13); haptic('tick'); } } /* lâché après la goutte : on a compris qu'il est vide */ else if (!C.done) { C.d1 = false; C.rattled = false; } } if (this.pot.carry) { this.pot.carry = null; if (this.pot.k > 0.45) { this.potOut = true; audio.hiss({ f: 600, q: 0.8, a: 0.03, dec: 0.12 }); } } }
  // ---------- dessin ----------
  /** Dehors : un ciel gris qui le restera, les toits d'en face, la pluie, le rebord de pierre. */
  sky(ctx) {
    const W = WIN; const t = G.t;
    const g = ctx.createLinearGradient(0, W.y0, 0, W.y1); g.addColorStop(0, '#4c5164'); g.addColorStop(0.6, '#6f7484'); g.addColorStop(1, '#868a96'); ctx.fillStyle = g; ctx.fillRect(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0);
    for (let i = 0; i < 6; i++) { const x = W.x0 + ((i * 83 + t * (3 + i * 0.7)) % 380) - 50, y = W.y0 + 22 + i * 30; ctx.globalAlpha = 0.55; fill(ctx, [blob(x, y, 76 - i * 6, 16, i, 0.12, 24)], i % 2 ? '#7b7f8c' : '#666b7a', 1, 900 + i, 0.3); ctx.globalAlpha = 1; }
    const roof = 'M40 560 L40 520 L84 520 L84 500 L92 500 L92 520 L120 520 L146 492 L172 520 L172 540 L214 540 L214 506 L262 506 L262 486 L272 486 L272 506 L300 506 L320 486 L340 506 L360 506 L360 660 L40 660 Z';
    fill(ctx, roof, '#3a3c52', 1, 910, 0.5); stroke(ctx, roof, { w: 1, a: 0.4, double: false });
    for (const [x, y] of [[54, 540], [70, 590], [130, 560], [150, 610], [186, 570], [230, 530], [246, 580], [290, 530], [316, 590], [96, 620]]) { const lit = (x + y) % 3 !== 0; fill(ctx, `M${x} ${y} L${x + 12} ${y} L${x + 12} ${y + 16} L${x} ${y + 16} Z`, lit ? '#e8b878' : '#4a4a62', lit ? 0.6 : 0.55, x, 0.1); }
    // un voile de pluie sur le lointain
    ctx.globalAlpha = 0.22; ctx.fillStyle = '#9aa0ae'; ctx.fillRect(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0); ctx.globalAlpha = 1;
    // le rebord de pierre, juste derrière la fenêtre (mouillé, il brille un peu)
    obj(ctx, `M${W.x0 - 10} ${LEDGE - 8} L${W.x1 + 10} ${LEDGE - 8} L${W.x1 + 10} ${LEDGE + 3} L${W.x0 - 10} ${LEDGE + 3} Z`, { w: 1.2, seed: 915, fill: '#7a7e90' }); // le dessus, mouillé
    obj(ctx, `M${W.x0 - 10} ${LEDGE + 3} L${W.x1 + 10} ${LEDGE + 3} L${W.x1 + 10} ${W.y1 + 2} L${W.x0 - 10} ${W.y1 + 2} Z`, { w: 1.2, seed: 916, fill: '#474a5e' }); // la tranche
    ctx.fillStyle = 'rgba(214,226,246,0.28)'; for (let i = 0; i < 7; i++) { const x = W.x0 + 18 + i * 38 + Math.sin(i * 2.3) * 8; ctx.beginPath(); ctx.ellipse(x, LEDGE - 2.5, 8 + (i % 3) * 3, 1.1, 0, 0, TAU); ctx.fill(); } // des flaques sur la pierre
    // la pluie
    ctx.strokeStyle = '#c8d4e6'; ctx.lineCap = 'round'; for (const p of this.rain) { ctx.globalAlpha = 0.38 * p.z; ctx.lineWidth = 0.5 + p.z * 0.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 2.4 * p.z, p.y - 14 * p.z); ctx.stroke(); } ctx.globalAlpha = 1;
  }
  /** Une vitre : un reflet pâle, et les gouttes qui coulent dessus. */
  glass(ctx, x0, y0, x1, y1, top) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(190,205,230,0.16)'); g.addColorStop(0.45, 'rgba(230,236,250,0.08)'); g.addColorStop(0.55, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    ctx.strokeStyle = '#d4deee'; ctx.lineCap = 'round'; for (const s of this.streaks) { if (s.top !== top) continue; const y = y0 + s.y; if (y > y1 - 4) continue; ctx.globalAlpha = 0.42; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(s.x, Math.max(y0, y - s.l)); ctx.quadraticCurveTo(s.x + 1.5, y - s.l / 2, s.x, y); ctx.stroke(); ctx.fillStyle = '#e6eef8'; ctx.beginPath(); ctx.arc(s.x, y, 1.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  }
  drawRoom(ctx) {
    const W = WIN; const k = this.inK;
    fill(ctx, 'M-300 -100 L700 -100 L700 1000 L-300 1000 Z', '#17163a', 1, 901, 0.55);
    // la chambre se réchauffe : un lavis doré sur les murs, de plus en plus
    if (k > 0.01) { const g = ctx.createRadialGradient(110, 640, 20, 110, 640, 420); g.addColorStop(0, `rgba(240,170,110,${0.3 * k})`); g.addColorStop(0.6, `rgba(200,120,120,${0.12 * k})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-300, -100, 1000, 1100); }
    const sy = WIN.y1 - this.sash * LIFT - MID + W.y0; // le châssis du bas, remonté (son haut)
    const nud = this.step === 'sash' && !this.sashDrag ? G.nudge || 0 : 0; const jig = nud > 0 ? -Math.max(0, Math.sin(G.t * 9)) * 1.6 * nud * (Math.sin(G.t * 1.3) > 0.4 ? 1 : 0) : 0;
    const lowTop = MID - this.sash * LIFT + jig, lowBot = W.y1 - this.sash * LIFT + jig;
    ctx.save(); ctx.beginPath(); ctx.rect(W.x0, W.y0, W.x1 - W.x0, W.y1 - W.y0); ctx.clip(); this.sky(ctx);
    // le pot dehors et sa pousse sont dessinés plus loin (devant le cadre) ; ici, les éclaboussures du rebord
    ctx.strokeStyle = 'rgba(214,226,244,0.7)'; ctx.lineWidth = 0.8; for (const s of this.splash) if (s.small) { ctx.globalAlpha = 1 - s.t / 0.25; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03); ctx.stroke(); } ctx.globalAlpha = 1;
    // par l'ouverture, sans vitre : la pluie toute proche, plus grosse et plus nette
    if (this.sash > 0.05) { const y0 = lowBot; ctx.save(); ctx.beginPath(); ctx.rect(W.x0, y0, W.x1 - W.x0, W.y1 - y0); ctx.clip(); ctx.strokeStyle = 'rgba(226,236,252,0.55)'; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      for (let i = 0; i < 18; i++) { const x = W.x0 + ((i * 53.7 + G.t * 40) % (W.x1 - W.x0 + 40)) - 20, y = W.y0 + ((i * 97.3 + G.t * 620) % (W.y1 - W.y0 + 60)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y - 20); ctx.stroke(); } ctx.restore(); }
    // les vitres : celle du haut (fixe), celle du bas (qui remonte devant elle)
    this.glass(ctx, W.x0, W.y0, W.x1, MID, true); this.glass(ctx, W.x0, lowTop, W.x1, lowBot, false);
    ctx.restore(); void sy;
    // la fenêtre : le dormant, le châssis du haut, puis celui du bas (avec sa poignée)
    stroke(ctx, `M${W.x0} ${W.y0} L${W.x1} ${W.y0} L${W.x1} ${W.y1} L${W.x0} ${W.y1} Z`, { w: 2, seed: 921 }); stroke(ctx, `M${(W.x0 + W.x1) / 2} ${W.y0} L${(W.x0 + W.x1) / 2} ${MID} M${W.x0} ${MID} L${W.x1} ${MID}`, { w: 1.5, seed: 922 });
    obj(ctx, `M${W.x0 + 1} ${N(lowBot - 9)} L${W.x1 - 1} ${N(lowBot - 9)} L${W.x1 - 1} ${N(lowBot)} L${W.x0 + 1} ${N(lowBot)} Z`, { w: 1.3, seed: 923, fill: '#2c2850' });
    stroke(ctx, `M${W.x0 + 1} ${N(lowTop)} L${W.x1 - 1} ${N(lowTop)} M${(W.x0 + W.x1) / 2} ${N(lowTop)} L${(W.x0 + W.x1) / 2} ${N(lowBot - 9)} M${W.x0 + 1} ${N(lowTop)} L${W.x0 + 1} ${N(lowBot)} M${W.x1 - 1} ${N(lowTop)} L${W.x1 - 1} ${N(lowBot)}`, { w: 1.4, seed: 924 });
    const hx = (W.x0 + W.x1) / 2; stroke(ctx, `M${hx - 9} ${N(lowBot - 4)} Q${hx} ${N(lowBot + 5)} ${hx + 9} ${N(lowBot - 4)}`, { w: 1.6, seed: 925 }); // la poignée
    if (nud > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, hx, lowBot, 12, 44, 0.35 * nud * (0.6 + 0.4 * Math.sin(G.t * 3))); ctx.restore(); }
    // les rideaux (ils se gonflent un peu quand la fenêtre est ouverte)
    const air = this.sash; const sw = Math.sin(G.t * 0.7) * 2 + air * (4 + Math.sin(G.t * 1.9) * 3);
    for (const [x0, x1, s, side] of [[W.x0 - 26, W.x0 + 18, 926, -1], [W.x1 - 18, W.x1 + 26, 927, 1]]) { const b = side * sw * 0.5; const d = `M${x0} ${W.y0 - 16} L${x1} ${W.y0 - 16} Q${N(x1 - 6 + sw - b)} 450 ${N(x1 + 2 - b * 1.4)} ${W.y1 + 6} L${N(x0 - 2 - b * 1.4)} ${W.y1 + 6} Q${N(x0 + 4 + sw - b)} 450 ${x0} ${W.y0 - 16} Z`; obj(ctx, d, { w: 1.3, seed: s, fill: '#262148', wash: 'rose', wa: 0.4 * k }); stroke(ctx, `M${x0 + 10} ${W.y0 - 10} Q${N(x0 + 14 + sw - b)} 450 ${N(x0 + 10 - b)} ${W.y1}`, { w: 0.8, a: 0.3, double: false }); }
    stroke(ctx, `M${W.x0 - 40} ${W.y0 - 18} L${W.x1 + 40} ${W.y0 - 18}`, { w: 1.6, seed: 928 });
    // le rebord, le radiateur, le mur
    obj(ctx, `M${W.x0 - 24} ${SILL} L${W.x1 + 24} ${SILL} L${W.x1 + 20} ${SILL + 12} L${W.x0 - 20} ${SILL + 12} Z`, { w: 1.4, seed: 929, fill: '#2c2648', wash: 'peche', wa: 0.2 * k });
    let rad = `M${W.x0 + 20} ${SILL + 34} L${W.x1 - 20} ${SILL + 34} L${W.x1 - 20} ${SILL + 92} L${W.x0 + 20} ${SILL + 92} Z`; for (let x = W.x0 + 36; x < W.x1 - 20; x += 16) rad += ` M${x} ${SILL + 38} L${x} ${SILL + 88}`; stroke(ctx, rad, { w: 1, a: 0.5, seed: 930 });
    fill(ctx, `M-300 ${PF} L700 ${PF} L700 1000 L-300 1000 Z`, '#141333', 1, 931, 0.5); stroke(ctx, `M-300 ${PF} L700 ${PF}`, { w: 1.4, seed: 932 });
    // une étagère avec des livres, le calendrier
    stroke(ctx, 'M-10 380 L44 380', { w: 1.4, seed: 933 }); for (const [x, hh, c] of [[0, 34, 'peche'], [10, 28, 'ciel'], [20, 38, 'sauge'], [31, 30, 'rose']]) obj(ctx, `M${x} 380 L${x} ${380 - hh} L${x + 9} ${380 - hh} L${x + 9} 380`, { w: 1, seed: 934 + x, wash: c, wa: 0.5 * k });
    ctx.save(); ctx.translate(340, 296); ctx.rotate(0.05); fill(ctx, 'M0 0 L36 0 L36 44 L0 44 Z', '#efe2c6', 0.9, 970, 0.3); stroke(ctx, 'M0 0 L36 0 L36 44 L0 44 Z', { w: 1, double: false }); ctx.fillStyle = '#c4473f'; ctx.globalAlpha = 0.85; ctx.fillRect(0, 0, 36, 9); ctx.globalAlpha = 1;
    ctx.font = '24px Caveat, cursive'; ctx.fillStyle = '#3b2a3a'; ctx.textAlign = 'center'; ctx.fillText('16', 18, 36); ctx.textAlign = 'left'; ctx.restore();
  }
  drawPot(ctx) {
    const S = this.potS(), b = this.potBase(), x = this.pot.x; const k = 1 - this.grey * 0.7; const out = this.pot.k;
    ctx.save(); ctx.translate(x, b); ctx.scale(S, S); ink.local = S; const X = 0, B = 0, SO = -49;
    // dehors, sous la pluie : la terre et la terre cuite foncent, mouillées
    const wetP = smooth(0.6, 1, out) * 0.5 + Math.min(0.5, this.hits * 0.05);
    const body = `M${X - 27} ${B - 44} L${X + 27} ${B - 44} L${X + 21} ${B} L${X - 21} ${B} Z`; obj(ctx, body, { w: 1.5, seed: 951, fill: mixc(mixc('#5a4a52', '#b86a4a', k), '#6a3a30', wetP * 0.5) });
    const rim = `M${X - 31} ${B - 54} L${X + 31} ${B - 54} L${X + 31} ${B - 44} L${X - 31} ${B - 44} Z`; obj(ctx, rim, { w: 1.5, seed: 952, fill: mixc(mixc('#62525a', '#c87a56', k), '#7a4636', wetP * 0.5) });
    // la terre : sèche et pâle au début, sombre et brillante quand la pluie l'a nourrie
    const wet = Math.max(this.wet, wetP); ctx.fillStyle = mixc(mixc('#7a6a5e', '#9a7a62', k), '#3e2820', wet); ctx.beginPath(); ctx.ellipse(X, SO, 27, 4.5, 0, 0, TAU); ctx.fill();
    if (wet < 0.4 && this.cover >= 1) { ctx.strokeStyle = 'rgba(40,26,20,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(X - 18, SO - 1); ctx.lineTo(X - 10, SO + 1); ctx.lineTo(X - 4, SO); ctx.moveTo(X + 6, SO + 1); ctx.lineTo(X + 14, SO - 0.5); ctx.stroke(); } // des craquelures, sèches
    if (this.depth > 0.05 && this.cover < 1) { ctx.fillStyle = '#20140f'; ctx.globalAlpha = this.depth * (1 - this.cover); ctx.beginPath(); ctx.ellipse(X - 4, SO + 0.5, 5, 2, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (this.cover > 0.05) { ctx.fillStyle = mixc('#7a5640', '#4a3026', wet); ctx.globalAlpha = this.cover; ctx.beginPath(); ctx.ellipse(X - 3, SO - 1, 9, 2.6 * this.cover, 0, PI, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (wet > 0.3) { ctx.fillStyle = 'rgba(200,225,255,0.5)'; for (const [dx, dy] of [[-12, -1], [9, 1], [16, -2]]) { ctx.globalAlpha = wet * 0.6; ctx.beginPath(); ctx.ellipse(X + dx, SO + dy, 3, 0.8, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    stroke(ctx, `M${X - 27} ${SO} Q${X} ${SO + 5} ${X + 27} ${SO}`, { w: 1, a: 0.5, double: false, halo: 0 });
    // son petit visage : il somnole, puis sourit quand la pousse a grandi
    ctx.translate(X, B - 22); ctx.fillStyle = '#2b1b24'; ctx.globalAlpha = 0.7; const happy = this.g >= 4;
    if (happy) { stroke(ctx, 'M-9 1 Q-7 -1.5 -5 1 M5 1 Q7 -1.5 9 1', { w: 1, color: '#2b1b24', double: false, halo: 0 }); } else for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 7, 0, 1.6, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1; stroke(ctx, happy ? 'M-3 4 Q0 7 3 4' : 'M-3 5 Q0 4 3 5', { w: 1, color: '#2b1b24', double: false, halo: 0 });
    ctx.restore(); ink.local = 1;
  }
  drawPlant(ctx) {
    const S = this.potS(); const sx = this.pot.x - 3 * S, sy = this.soilAt();
    ctx.save(); ctx.translate(sx, sy); ctx.scale(S, S); ink.local = S; sprout(ctx, 0, 0, this.g, G.t, 1 - this.grey * 0.85, { open: this.open, bounce: this.bounce }); ctx.restore(); ink.local = 1;
    // des perles d'eau restées sur les feuilles
    const top = this.plantTop(); for (const b of this.beads) { const a = Math.min(1, b.t * 4) * (1 - smooth(2.2, 3.2, b.t)); const x = top.x + b.dx * 0.9, y = top.y + b.dy + b.t * 3; ctx.fillStyle = `rgba(214,232,255,${0.8 * a})`; ctx.beginPath(); ctx.ellipse(x, y, 1.6, 1.9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = `rgba(255,255,255,${0.9 * a})`; ctx.beginPath(); ctx.arc(x - 0.5, y - 0.6, 0.55, 0, TAU); ctx.fill(); }
  }
  drawPacket(ctx) {
    const P = this.pk; ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.rot); const tk = this.tear; const k = 1 - this.grey * 0.5;
    const d = 'M-15 0 L15 0 L15 -38 L-15 -38 Z'; fill(ctx, d, mixc('#b8ad9c', '#ecdcb6', k), 1, 961, 0.4); stroke(ctx, d, { w: 1.2, double: false, halo: 0.6 });
    ctx.strokeStyle = '#4e7a48'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -22); ctx.stroke(); ctx.fillStyle = mixc('#a8968e', '#f39ab2', k); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.beginPath(); ctx.arc(Math.cos(a) * 4, -25 + Math.sin(a) * 4, 2.6, 0, TAU); ctx.fill(); }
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
    const C = this.can; ctx.save(); ctx.translate(C.x, C.y); ctx.rotate(C.tilt); ctx.scale(CAN.S, CAN.S); ink.local = CAN.S; const k = 1 - this.grey * 0.6;
    const col = mixc('#4a5a5e', '#5e9a8a', k), dark = mixc('#3a4448', '#477a6c', k), lite = mixc('#5c6a6e', '#7fb8a6', k);
    // l'anse du dessus, puis la poignée arrière (on la tient là), derrière le corps
    stroke(ctx, 'M-14 -17 Q-4 -42 13 -17', { w: 2.2, seed: 975 });
    stroke(ctx, 'M-20 -12 Q-40 -12 -37 2 Q-35 14 -20 12', { w: 2.8, seed: 974 });
    // le bec : un tube qui monte vers l'avant, et la pomme d'arrosage évasée au bout (percée de petits trous)
    obj(ctx, 'M18 3 L22 14 L49 -9 L44 -17 Z', { w: 1.3, seed: 972, fill: col });
    obj(ctx, 'M41 -21 L54 -11 L46 -3 L39 -12 Z', { w: 1.2, seed: 973, fill: dark }); ctx.fillStyle = lite; for (const [x, y] of [[43, -13], [46, -9], [49, -12]]) { ctx.beginPath(); ctx.arc(x, y, 0.9, 0, TAU); ctx.fill(); }
    // le corps : un seau évasé, avec sa bouche (on voit un peu l'intérieur, sombre) et son liseré
    obj(ctx, 'M-22 17 L22 17 L19 -16 L-19 -16 Z', { w: 1.5, seed: 971, fill: col });
    ctx.fillStyle = '#1e2430'; ctx.beginPath(); ctx.ellipse(0, -16, 19, 4.2, 0, 0, TAU); ctx.fill(); stroke(ctx, 'M-19 -16 Q0 -10.5 19 -16 Q0 -21.5 -19 -16', { w: 1.2, double: false, halo: 0.5 });
    stroke(ctx, 'M-21 9 Q0 13 21 9', { w: 1, a: 0.55, double: false, halo: 0 }); stroke(ctx, 'M-12 -8 L-12 9', { w: 0.9, a: 0.25, double: false, halo: 0 });
    // une petite fleur peinte sur le flanc (elle reprend ses couleurs avec la chambre)
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; ctx.fillStyle = mixc('#8a8090', '#f39ab2', k); ctx.beginPath(); ctx.arc(1 + Math.cos(a) * 3.6, 0 + Math.sin(a) * 3.6, 2.3, 0, TAU); ctx.fill(); } ctx.fillStyle = mixc('#a8a090', '#ffd66e', k); ctx.beginPath(); ctx.arc(1, 0, 1.7, 0, TAU); ctx.fill();
    ctx.restore(); ink.local = 1;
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
  /** Les grosses gouttes, leurs éclaboussures et leurs ronds. */
  drawWater(ctx) {
    for (const d of this.big) { ctx.strokeStyle = 'rgba(214,230,255,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d.x, d.y - 4); ctx.lineTo(d.x - d.vx * 0.02, d.y - 4 - Math.min(26, d.vy * 0.04)); ctx.stroke();
      ctx.fillStyle = 'rgba(206,226,255,0.92)'; ctx.beginPath(); ctx.moveTo(d.x, d.y - 5.5); ctx.quadraticCurveTo(d.x + 2.6, d.y, d.x, d.y + 2.2); ctx.quadraticCurveTo(d.x - 2.6, d.y, d.x, d.y - 5.5); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.beginPath(); ctx.arc(d.x - 0.7, d.y - 0.4, 0.7, 0, TAU); ctx.fill(); }
    ctx.lineCap = 'round'; for (const s of this.splash) { if (s.small) continue; const u = s.t / 0.5; ctx.strokeStyle = `rgba(214,232,255,${0.85 * (1 - u)})`; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.025, s.y - s.vy * 0.025); ctx.stroke(); }
    for (const r of this.rings) { const u = r.t / 0.9; ctx.strokeStyle = `rgba(220,236,255,${0.6 * (1 - u)})`; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(r.x, r.y, (3 + u * 16) * r.s, (1 + u * 3.5) * r.s, 0, 0, TAU); ctx.stroke(); }
  }
  /** Les mots, écrits à la main, un à un, dans le gris du ciel. */
  drawPhrase(ctx) {
    const P = this.phrase; if (!P) return; const u = G.t - P.t0; const size = 22; let i = 0; const fo = this.tw8 ? 1 - smooth(0, 1.6, G.t - this.tw8) : 1; if (fo <= 0) return; ctx.save(); ctx.globalAlpha = 1;
    { const bk = smooth(0, 1.2, u) * fo; ctx.save(); ctx.translate(205, 412); ctx.scale(1, 0.34); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 120); g.addColorStop(0, `rgba(18,20,48,${0.55 * bk})`); g.addColorStop(0.6, `rgba(18,20,48,${0.3 * bk})`); g.addColorStop(1, 'rgba(18,20,48,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 120, 0, TAU); ctx.fill(); ctx.restore(); } /* un peu de nuit derrière les mots, pour qu'ils se lisent sur la vitre */
    PHRASE.forEach((line, li) => { const text = line.join(' '); const W = handText(ctx, text, 0, 0, { size, font: 'Caveat', measure: true }); let x = 205 - W / 2; const y = 404 + li * 28;
      for (const w of line) { const a = easeOut(clamp((u - i * 0.42) / 0.9, 0, 1)) * fo; const ww = handText(ctx, w + ' ', 0, 0, { size, font: 'Caveat', measure: true });
        if (a > 0.01) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, x + ww / 2, y - 7, ww * 0.7, 40, 0.1 * a); ctx.restore(); handText(ctx, w, x, y - (1 - a) * 4, { size, font: 'Caveat', color: INK, a, seed: i * 3 + 1, jitter: 0.8 }); }
        x += ww; i++; } });
    // une petite boucle dorée, comme un trait de plume, sous les mots
    const k = smooth(PHRASE.flat().length * 0.42 + 0.3, PHRASE.flat().length * 0.42 + 1.6, u); if (k > 0.01) { const pts = []; for (let j = 0; j <= 40 * k; j++) { const v = j / 40; pts.push(163 + v * 86, 446 + Math.sin(v * PI * 2) * 2.4 - (v > 0.82 ? Math.sin((v - 0.82) * 30) * 4 : 0)); } if (pts.length > 3) stroke(ctx, [pts], { w: 1.3, double: false, halo: 0.8, a: 0.9 * fo }); }
    ctx.restore();
  }
  draw(ctx) {
    this.drawRoom(ctx);
    // le rebord : la tasse froide, l'arrosoir, le pot, le sachet
    obj(ctx, 'M112 668 L112 646 Q122 640 132 646 L132 668 Z', { w: 1.2, seed: 990, fill: mixc('#6a6070', '#d8c4a6', 1 - this.grey) }); stroke(ctx, 'M132 650 Q140 652 138 660 Q136 664 132 663', { w: 1.1, double: false });
    const canFront = this.can.carry || this.can.u > 0.02; if (!canFront) this.drawCan(ctx);
    this.drawPot(ctx); this.drawPlant(ctx); this.drawWater(ctx);
    for (const s of [this.seed, ...this.seeds]) { if (!s || (s === this.seed && this.depth >= 1)) continue; if (s !== this.seed && s.landed) continue; ctx.fillStyle = '#c9a46a'; ctx.beginPath(); ctx.ellipse(s.x, s.y + (s === this.seed ? this.depth * 3 : 0), 2.6, 1.7, 0.4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3b2b2a'; ctx.lineWidth = 0.5; ctx.stroke(); }
    if (this.seed && this.seed.landed && this.step === 'press') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.seed.x, this.seed.y, 10 + (G.nudge || 0) * 8, 44, 0.25 + 0.25 * Math.sin(G.t * 3) + (G.nudge || 0) * 0.3); ctx.restore(); }
    ctx.fillStyle = '#5a4030'; for (const c of this.crumbs) { ctx.beginPath(); ctx.arc(c.x, c.y, 1.3, 0, TAU); ctx.fill(); }
    this.drawPacket(ctx); if (canFront) this.drawCan(ctx);
    ctx.fillStyle = 'rgba(205,228,255,0.85)'; for (const d of this.drops) { ctx.beginPath(); ctx.ellipse(d.x, d.y, 1.1, 2.4, 0, 0, TAU); ctx.fill(); }
    // indice, s'il reste bloqué devant le pot : une goutte vient briller sur le rebord, juste derrière
    if (this.step === 'slide' && !this.pot.carry && (G.nudge || 0) > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.pot.x - 10, LEDGE + 1, 22, 205, 0.3 * G.nudge * (0.6 + 0.4 * Math.sin(G.t * 2.4))); ctx.restore(); }
    // lui, debout près de la fenêtre (hors champ en gros plan)
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; ctx.beginPath(); ctx.ellipse(this.hero.x + 4, PF + 2, 34, 5, 0, 0, TAU); ctx.fill(); this.hero.draw(ctx);
    if (this.close || this.hk > 0.02) this.drawHand(ctx);
    // la chambre reste un peu terne tant que rien n'a poussé (le ciel, lui, reste gris)
    if (this.grey > 0.02) { const v = view(); ctx.globalAlpha = this.grey * 0.12; ctx.fillStyle = '#5a6070'; ctx.globalCompositeOperation = 'saturation'; ctx.fillRect(v.x0 - 10, v.y0 - 10, v.x1 - v.x0 + 20, v.y1 - v.y0 + 20); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; }
    this.drawPhrase(ctx);
  }
  light(ctx) {
    const t = G.t; const W = WIN; const k = this.inK;
    // la lumière grise du dehors, qui ne change pas ; la chaleur du dedans, qui monte
    glow(ctx, 200, 450, 240, 215, 0.07); shafts(ctx, [W.x0 + 4, W.y1 - 120, W.x1 - 4, W.y1 - 120], [W.x0 - 40, PF, W.x1 + 40, PF], 215, 0.025 + 0.015 * this.sash, t, 7, 91);
    reflect(ctx, 200, PF, 150, 100, 0.04 + 0.06 * k, k > 0.4 ? 38 : 215);
    if (k > 0.01) { glow(ctx, 60, 650, 260, 34, 0.18 * k); glow(ctx, 150, 600, 150, 28, 0.1 * k); }
    const top = this.plantTop(); if (this.g > 0.5) glow(ctx, top.x, top.y + 10, 34 + this.g * 8, 110, 0.06 + this.open * 0.1);
    if (this.open > 0.05) { glow(ctx, top.x, top.y - 6, 50, 340, 0.13 * this.open); glow(ctx, top.x, top.y - 6, 12, 44, 0.12 * this.open); }
    for (const r of this.rings) if (r.t < 0.3) glow(ctx, r.x, r.y - 3, 14 * r.s, 200, 0.25 * (1 - r.t / 0.3));
    if (!this.close) { const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.2 + this.inK * 0.45, t, [118, 30], Math.sin(this.hero.ph)); }
    if (this.phrase && !this.tw8) glow(ctx, 205, 418, 130, 40, 0.08 * clamp((G.t - this.phrase.t0) / 3, 0, 1));
  }
}
