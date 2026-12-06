// Le monde du dehors, peint à la main : rues aux façades toutes différentes (toits, cheminées, balcons, volets,
// jardinières, lierre, boutiques et terrasses), arbres, lampadaires, pétales et oiseaux, flaques qui reflètent le ciel,
// et trois décors prêts à l'emploi (le parc, la ville la nuit vue d'un toit, le couchant vu d'un balcon).
// Tout part du bleu nuit et du trait crème ; la couleur arrive avec la chaleur intérieure (G.warm) et les couleurs
// retrouvées (G.color) : au début des façades grises et des vitres ternes, puis des lavandes, des volets sauge, des
// stores rayés, des fenêtres dorées où l'on devine des silhouettes.
//
// Conventions : coordonnées « monde » de la scène (400 × 860, y vers le bas). Les rues sont périodiques : on leur passe
// un défilement S (unités monde) et elles se répètent. Les façades proches sont peintes une fois dans des toiles hors
// écran (le grain et le trait y sont figés), puis seul leur contour est retracé chaque image pour garder la vibration
// du dessin animé. Les couches lointaines sont entièrement en cache.
//
// API (résumé) :
//   lifeK()                                   0 (terne) → 1 (vivant), dérivé de G.warm
//   seeded(seed) → () => [0,1)                générateur déterministe
//   skyGrad(ctx, y0, y1, name, v?)             ciel en dégradé : 'morning' | 'noon' | 'sunset' | 'night' | 'grey'
//   new Clouds(list) .draw(ctx, t, name)       nuages peints (list : {x, y, w, h, v, seed})
//   new Petals(n, o) .update(dt, scroll) .draw(ctx, v)       pétales qui dérivent (o : {hues, wind, front})
//   new Birds(o) .update(dt, v) .draw(ctx)     vols d'oiseaux qui traversent le ciel de temps en temps
//   drawTree(ctx, x, y, s, seed, t, o)        arbre (o : {blossom 0..1}) ; y = pied du tronc
//   drawBlossomBranch(ctx, x, y, s, flip, t)  branche fleurie qui pend depuis (x, y)
//   drawBush(ctx, x, y, s, seed, t)           massif de feuillage d'avant-plan (y = base)
//   drawLamp(ctx, x, y, s) / lampLight(ctx, x, y, s, t)     réverbère (y = pied) et sa lumière (passe 'lighter')
//   drawPuddle(ctx, x, y, rx, ry, o)          flaque : reflet du ciel, des lumières, rides ; o : {seed, t, wob, shimmer,
//                                             sky:[haut, bas], lights:[{x, h, a}], mirror(ctx) (dessine le reflet), ripples:[u…]}
//   new Street(o)                             rue périodique (o : {seed, base, period, shops})
//     .drawBack(ctx, S, v)  lointain + plan moyen (parallaxe 0.2 / 0.5)
//     .drawNear(ctx, S, v)  façades, boutiques, terrasses (parallaxe 1)
//     .drawProps(ctx, S, v) arbres, réverbères, bornes au bord du trottoir (parallaxe 1)
//     .drawFront(ctx, S, v) massifs et branches au premier plan (parallaxe 1.35)
//     .light(ctx, S, v)     fenêtres, enseignes, guirlandes, réverbères (passe 'lighter')
//     .lights(S, v)         sources pour les reflets des flaques : [{x, h, a}]
//   drawPark(ctx, v, t, o) / parkLight(ctx, v, t, o)          le parc (sol y = 700 ; caméra x 200..760)
//   drawCityNight(ctx, v, t, o) / cityNightLight(ctx, v, t, o) la ville sous le toit (horizon ~600, le toit à 640)
//   drawSunsetCity(ctx, v, t, o) / sunsetCityLight(ctx, v, t, o) le couchant derrière le téléphone (balcon en bas)
import { G, view } from './engine.js';
import { stroke, fill, grain, blob, handText, INK, ink } from './ink.js';
import { glow } from './light.js';
import { TAU, clamp, lerp, noise2, smooth } from './util.js';

export const N = (v) => +v.toFixed(1);
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hx = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export function mixc(a, b, t) { const A = hx(a), B = hx(b); t = clamp(t, 0, 1); return `rgb(${Math.round(lerp(A[0], B[0], t))},${Math.round(lerp(A[1], B[1], t))},${Math.round(lerp(A[2], B[2], t))})`; }
/** Vivacité du monde : 0 terne → 1 vivant. */
export const lifeK = () => smooth(0.12, 0.95, G.warm);
const ck = (k) => clamp(G.color[k] || 0, 0, 1);
const mod = (a, m) => ((a % m) + m) % m;

// ---------- Formes à main levée ----------
function edge(out, ax, ay, bx, by, bow, n) { const nx = -(by - ay), ny = bx - ax; const l = Math.hypot(nx, ny) || 1; for (let i = 1; i <= n; i++) { const u = i / n; const b = Math.sin(u * Math.PI) * bow; out.push(ax + (bx - ax) * u + (nx / l) * b, ay + (by - ay) * u + (ny / l) * b); } }
/** Polygone irrégulier : coins légèrement décalés, côtés un peu bombés (jamais une règle). */
export function wob(pts, R, j = 1, bow = 0.8) {
  const p = pts.map(([x, y]) => [x + (R() - 0.5) * 2 * j, y + (R() - 0.5) * 2 * j]); const out = [p[0][0], p[0][1]];
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); edge(out, a[0], a[1], b[0], b[1], (R() - 0.5) * 2 * bow * Math.min(1, L / 60), Math.max(1, Math.ceil(L / 14))); }
  return out;
}
export const wobRect = (x, y, w, h, R, j = 1, bow = 0.8) => wob([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], R, j, bow);
function toPath(a) { const P = new Path2D(); P.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) P.lineTo(a[i], a[i + 1]); P.closePath(); return P; }
/** Aplat en dégradé vertical, grainé, sur un polygone. */
function gradFill(ctx, poly, y0, y1, stops, a = 1, g = 0.6) { const P = toPath(poly); const gr = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([u, c]) => gr.addColorStop(u, c)); ctx.globalAlpha = a; ctx.fillStyle = gr; ctx.fill(P); if (g > 0) grain(ctx, P, g * a, 0.4); ctx.globalAlpha = 1; return P; }
function arch(x, y, w, h, n = 10) { const out = [x, y + h, x, y + w / 2]; for (let i = 0; i <= n; i++) { const a = Math.PI + (i / n) * Math.PI; out.push(x + w / 2 + Math.cos(a) * w / 2, y + w / 2 + Math.sin(a) * w / 2); } out.push(x + w, y + h, x, y + h); return out; }
function ellipsePts(cx, cy, rx, ry, n = 16, R) { const out = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; const q = R ? 1 + (R() - 0.5) * 0.12 : 1; out.push(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q); } return out; }

// ---------- Toiles en cache ----------
const sprites = new Map();
function spriteScale() { return Math.min(2.4, Math.max(1, (G.dpr || 1) * (G.scale || 1) * 1.04)); }
/** Peint une fois (paint(g) en coordonnées monde) dans une toile hors écran, refaite si l'échelle ou la vivacité change. */
function sprite(key, x0, y0, w, h, ver, paint) {
  const sc = spriteScale(); let s = sprites.get(key);
  if (s && s.sc === sc && s.ver === ver) return s;
  if (s && s.sc === sc && G.t - (sprite.lastBuild || 0) < 0.25 && G.t > 0.5) return s; // une seule reconstruction à la fois (la vivacité change lentement)
  const cv = s?.cv || document.createElement('canvas'); cv.width = Math.ceil(w * sc); cv.height = Math.ceil(h * sc); const g = cv.getContext('2d');
  g.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc); const so = ink.scale, sl = ink.local; ink.scale = G.scale || 1; ink.local = 1;
  try { paint(g); } finally { ink.scale = so; ink.local = sl; }
  s = { cv, sc, ver, x0, y0, w, h }; sprites.set(key, s); sprite.lastBuild = G.t; if (sprites.size > 120) sprites.delete(sprites.keys().next().value); return s;
}
const blit = (ctx, s, dx = 0) => ctx.drawImage(s.cv, s.x0 + dx, s.y0, s.w, s.h);
const verOf = () => Math.round(lifeK() * 6) + 10 * Math.round((ck('or') + ck('peche') + ck('ciel') + ck('sauge') + ck('rose')) * 1.2);

// ---------- Ciels ----------
const SKIES = {
  morning: { dull: ['#161a48', '#28296a', '#4a3f7c', '#7a5e88', '#a07c8c'], live: ['#20246a', '#453c86', '#8f6299', '#e49b80', '#f7d59c'] },
  noon: { dull: ['#1a2254', '#2c3670', '#4a4e86', '#6e6690', '#8e7c94'], live: ['#26357c', '#4a5fa6', '#8f8fc0', '#d8a8ac', '#f3d3a6'] },
  sunset: { dull: ['#181a4a', '#2e2862', '#523e76', '#7c5a7e', '#a07a82'], live: ['#221c5a', '#5a3f88', '#b0638c', '#ee9a72', '#f9d08e'] },
  night: { dull: ['#04071c', '#0a0f2e', '#141a44', '#1c1f4c', '#25224f'], live: ['#050822', '#0c1238', '#1a1c52', '#2c255e', '#43306a'] },
  grey: { dull: ['#1a1d40', '#262a52', '#353a62', '#454a6e', '#525674'], live: ['#20254e', '#323a66', '#4a5078', '#666a88', '#7a7c94'] },
};
export function skyGrad(ctx, y0, y1, name = 'morning', v = view(), k = lifeK()) {
  const S = SKIES[name] || SKIES.morning; const g = ctx.createLinearGradient(0, y0, 0, y1); const st = [0, 0.32, 0.62, 0.86, 1];
  st.forEach((u, i) => g.addColorStop(u, mixc(S.dull[i], S.live[i], k))); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(v.x0 - 30, y0, v.x1 - v.x0 + 60, y1 - y0);
}
/** Quelques étoiles pâles qui restent au sommet du ciel (comme dans les illustrations). */
export function faintStars(ctx, v, y1, t, n = 28, seed = 5, a = 0.6) {
  const R = seeded(seed); ctx.fillStyle = INK; for (let i = 0; i < n; i++) { const x = mod(R() * 900 - v.x0 * 0.05, 900) + v.x0 - 250, y = v.y0 + R() * (y1 - v.y0); const tw = 0.5 + 0.5 * Math.sin(t * (0.8 + R()) + i); ctx.globalAlpha = a * tw * (1 - (y - v.y0) / (y1 - v.y0 + 1)); ctx.beginPath(); ctx.arc(x, y, 0.6 + R() * 0.9, 0, TAU); ctx.fill(); }
  ctx.globalAlpha = 1;
}

// ---------- Nuages ----------
/** Un cumulus : l'enveloppe de quelques disques (dos arrondi, ventre presque plat). */
function cloudShape(w, h, seed) {
  const R = seeded(seed); const n = 4 + Math.floor(R() * 3); const C = [];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const r = h * (0.45 + 0.75 * Math.sin(u * Math.PI) * (0.7 + R() * 0.5)); C.push([u * w, r * 0.15, r]); }
  const out = []; const step = Math.max(3, w / 40);
  for (let x = -h * 0.3; x <= w + h * 0.3; x += step) { let y = 0; for (const [cx, cy, r] of C) { const dx = x - cx; if (Math.abs(dx) < r) y = Math.min(y, cy - Math.sqrt(r * r - dx * dx)); } out.push(x, Math.min(y, 0) + (R() - 0.5) * 0.6); }
  out.push(w + h * 0.3, 3, w * 0.6, 5, w * 0.2, 4, -h * 0.3, 3); return out;
}
export class Clouds {
  constructor(list) { this.list = list.map((c) => ({ ...c, poly: cloudShape(c.w, c.h, c.seed || 1) })); }
  draw(ctx, t, name = 'morning', v = view()) {
    const k = lifeK(); const warmRim = name === 'sunset' || name === 'morning';
    for (const c of this.list) { const span = 1100; const x = mod(c.x + t * c.v - v.x0 * (c.par ?? 0.1), span) + v.x0 - 300; if (x > v.x1 + 20 || x + c.w < v.x0 - 20) continue;
      ctx.save(); ctx.translate(x, c.y);
      const top = warmRim ? mixc('#7a6c96', '#ffd0a8', k) : mixc('#5a6290', '#e6e2f2', k); const bot = warmRim ? mixc('#3a3a6c', '#9a6c9c', k) : mixc('#343c6c', '#8c90c0', k);
      gradFill(ctx, c.poly, -c.h * 1.4, 4, [[0, top], [1, bot]], (c.a ?? 0.5) * (0.6 + 0.4 * k), 0.3);
      stroke(ctx, [c.poly.slice(0, -8)], { w: 1, a: 0.3 + k * 0.25, double: false, halo: 0.6, seed: c.seed || 1, color: warmRim ? mixc('#d8c0b0', '#ffe2b8', k) : INK });
      ctx.restore(); }
  }
}

// ---------- Pétales et oiseaux ----------
export class Petals {
  constructor(n = 26, o = {}) { this.o = { hues: [345, 352, 330, 12], wind: 24, area: [-40, 40, 440, 860], ...o }; this.p = []; for (let i = 0; i < n; i++) this.p.push(this.spawn(true)); }
  spawn(any) { const [x0, y0, x1, y1] = this.o.area; return { x: x0 + Math.random() * (x1 - x0), y: any ? y0 + Math.random() * (y1 - y0) : y0 - 20, vy: 12 + Math.random() * 22, ph: Math.random() * TAU, sp: 1 + Math.random() * 2.2, r: 2.2 + Math.random() * 2.4, h: this.o.hues[(Math.random() * this.o.hues.length) | 0], z: 0.6 + Math.random() * 0.8 }; }
  update(dt, scroll = 0) { const [x0, y0, x1, y1] = this.o.area; const W = x1 - x0;
    for (let i = 0; i < this.p.length; i++) { const p = this.p[i]; p.ph += dt * p.sp; p.y += (p.vy + Math.sin(p.ph * 0.7) * 10) * dt * p.z; p.x += (this.o.wind + Math.sin(p.ph) * 18) * dt * p.z - scroll * p.z;
      if (p.y > y1) this.p[i] = this.spawn(false); p.x = mod(p.x - x0, W) + x0; } }
  draw(ctx, a = 1) {
    const k = 0.35 + 0.65 * lifeK();
    for (const p of this.p) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ph * 0.6); ctx.scale(Math.cos(p.ph) * 0.9 + 0.1 * Math.sign(Math.cos(p.ph) || 1), 1); const r = p.r * p.z;
      ctx.globalAlpha = a * (0.55 + 0.35 * p.z); ctx.fillStyle = `hsl(${p.h},${N(30 + 50 * k)}%,${N(70 + 12 * k)}%)`; ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 1.1, -r * 0.2, 0, r); ctx.quadraticCurveTo(-r * 1.1, -r * 0.2, 0, -r); ctx.fill();
      ctx.globalAlpha = a * 0.35; ctx.strokeStyle = '#fff4e4'; ctx.lineWidth = 0.5; ctx.stroke(); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
}
export class Birds {
  constructor(o = {}) { this.o = { y: [120, 330], every: [7, 16], ...o }; this.f = []; this.next = 1.5; }
  update(dt, v = view()) {
    this.next -= dt; if (this.next <= 0) { this.next = this.o.every[0] + Math.random() * (this.o.every[1] - this.o.every[0]); const n = 2 + ((Math.random() * 5) | 0); const dir = Math.random() < 0.75 ? 1 : -1; const y = this.o.y[0] + Math.random() * (this.o.y[1] - this.o.y[0]); const x = dir > 0 ? v.x0 - 60 : v.x1 + 60; const s = 0.6 + Math.random() * 0.5;
      this.f.push({ b: Array.from({ length: n }, (_, i) => ({ dx: -dir * (i * 16 + Math.random() * 8), dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 8 + Math.random() * 4, ph: Math.random() * TAU })), x, y, vx: dir * (36 + Math.random() * 24), s, dir }); }
    for (const fl of this.f) { fl.x += fl.vx * dt; fl.y += Math.sin(G.t * 0.7 + fl.s * 9) * 6 * dt; for (const b of fl.b) b.ph += dt * (7 + fl.s * 2); }
    this.f = this.f.filter((fl) => fl.x > v.x0 - 260 && fl.x < v.x1 + 260);
  }
  draw(ctx) { for (const fl of this.f) for (const b of fl.b) birdV(ctx, fl.x + b.dx, fl.y + b.dy, fl.s, b.ph); }
}
/** Un oiseau en « v » qui bat des ailes (tracé direct, léger). */
export function birdV(ctx, x, y, s, ph) { const f = Math.sin(ph) * 5 * s; ctx.globalAlpha = 0.75; ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 7 * s, y - f); ctx.quadraticCurveTo(x - 3 * s, y - 3 * s, x, y); ctx.quadraticCurveTo(x + 3 * s, y - 3 * s, x + 7 * s, y - f); ctx.stroke(); ctx.globalAlpha = 1; }

// ---------- Végétation ----------
/** Contour extérieur d'un amas de masses (les morceaux de chaque masse qui ne sont recouverts par aucune autre). */
function silhouette(blobs, onlyTop = false) {
  const segs = []; for (const b of blobs) { let cur = []; for (let i = 0; i < b.poly.length; i += 2) { const x = b.poly[i], y = b.poly[i + 1]; let inside = onlyTop && y > b.y + b.r * 0.15; if (!inside) for (const o of blobs) { if (o === b) continue; const dx = (x - o.x) / (o.r * 0.97), dy = (y - o.y) / (o.r * 0.8); if (dx * dx + dy * dy < 1) { inside = true; break; } }
    if (inside) { if (cur.length > 4) segs.push(cur); cur = []; } else cur.push(x, y); } if (cur.length > 4) segs.push(cur); } return segs;
}
const treeCache = new Map();
function treeModel(seed, blossomy) {
  const k = seed + (blossomy ? 0.5 : 0); if (treeCache.has(k)) return treeCache.get(k); const R = seeded(seed);
  const h = 150 + R() * 50; const trunk = [[-7, 0], [-5, -h * 0.45], [-9, -h * 0.62], [-3, -h * 0.6], [0, -h * 0.75], [4, -h * 0.6], [10, -h * 0.64], [5, -h * 0.45], [7, 0]].map(([x, y]) => [x + (R() - 0.5) * 2, y]);
  const blobs = []; const n = 7 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.4; const d = R() * 40; blobs.push({ x: Math.cos(a) * d * 1.2, y: -h * 0.78 + Math.sin(a) * d * 0.7 - R() * 20, r: 26 + R() * 20, s: Math.floor(R() * 1000) }); }
  blobs.sort((a, b) => b.y - a.y); const fl = []; for (let i = 0; i < 46; i++) { const b = blobs[(R() * blobs.length) | 0]; const a = R() * TAU, d = R() * b.r * 0.85; fl.push([b.x + Math.cos(a) * d, b.y + Math.sin(a) * d * 0.8, R()]); }
  const m = { h, trunk: trunk.flat(), blobs: blobs.map((b) => ({ ...b, poly: blob(b.x, b.y, b.r, b.r * 0.82, b.s % 7, 0.24, 34) })), fl, leaves: Array.from({ length: 70 }, () => { const b = blobs[(R() * blobs.length) | 0]; const a = R() * TAU, d = Math.sqrt(R()) * b.r * 0.9; return [b.x + Math.cos(a) * d, b.y + Math.sin(a) * d * 0.8, R() * TAU, R()]; }) }; treeCache.set(k, m); return m;
}
/** Arbre : tronc, houppier en masses de feuillage (sauge qui s'allume avec la couleur), fleurs éventuelles. */
export function drawTree(ctx, x, y, s, seed, t, o = {}) {
  // peint une fois dans une toile (feuillage grainé), puis balancé doucement ; le tronc garde son trait vivant
  const m = treeModel(seed, !!o.blossom); const sp = sprite(`tree${seed}_${o.blossom ? 1 : 0}_${s}`, -130 * s, -(m.h + 70) * s, 260 * s, (m.h + 78) * s, verOf(), (g) => paintTree(g, 0, 0, s, seed, 0, o, true));
  const sway = Math.sin(t * 0.8 + seed) * 0.012; ctx.save(); ctx.translate(x, y); ctx.rotate(sway); blit(ctx, sp); ctx.restore();
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink.local = s * (ink.local || 1); stroke(ctx, [m.trunk.slice(0, 4), m.trunk.slice(-4)], { w: 1.5, seed, double: false }); ctx.restore(); ink.local = (ink.local || 1) / s;
}
function paintTree(ctx, x, y, s, seed, t, o = {}) {
  const m = treeModel(seed, !!o.blossom); const k = lifeK(); const sg = ck('sauge'); const sway = 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink.local = s * (ink.local || 1);
  fill(ctx, [m.trunk], mixc('#1c1a3a', '#3b2a44', k), 1, seed, 0.7); stroke(ctx, [m.trunk], { w: 1.5, seed, double: false });
  ctx.rotate(sway);
  const dark = mixc('#1c2446', '#264a52', k * (0.4 + 0.6 * sg)), mid = mixc('#232c52', '#3c6a62', k * (0.4 + 0.6 * sg)), hi = mixc('#2a3460', '#6c9a7a', k * (0.4 + 0.6 * sg));
  m.blobs.forEach((b, i) => { const gr = ctx.createLinearGradient(0, b.y - b.r, 0, b.y + b.r * 0.8); gr.addColorStop(0, b.y < -m.h * 0.8 ? hi : mid); gr.addColorStop(0.55, i % 2 ? mid : dark); gr.addColorStop(1, dark); fill(ctx, [b.poly], gr, 1, b.s, 0.55); });
  // des touches de feuilles (claires dessus, sombres dessous) plutôt que des contours partout
  for (const [lx, ly, la, q] of m.leaves) { ctx.globalAlpha = 0.85; ctx.fillStyle = ly < -m.h * 0.82 ? hi : q < 0.5 ? dark : mid; ctx.beginPath(); ctx.ellipse(lx, ly, 5.5, 2.6, la, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  if (!m.sil) m.sil = silhouette(m.blobs); stroke(ctx, m.sil, { w: 1.2, a: 0.55, seed, double: false, halo: 0.7 });
  // reflets de lumière sur le haut du feuillage
  const bl = (o.blossom ?? 0) * (0.3 + 0.7 * k); if (bl > 0.02) { for (const [fx, fy, r] of m.fl) { ctx.globalAlpha = bl * (0.7 + 0.3 * r); ctx.fillStyle = r < 0.5 ? '#f6b6c4' : '#fde2e6'; ctx.beginPath(); ctx.arc(fx, fy, 2.2 + r * 1.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore(); ink.local = (ink.local || 1) / s;
}
const branchCache = new Map();
function branchModel(seed) { if (branchCache.has(seed)) return branchCache.get(seed); const R = seeded(seed); const main = []; const n = 9; let x = 0, y = 0, a = 0.5;
  for (let i = 0; i <= n; i++) { main.push(x, y); a += (R() - 0.5) * 0.5; x += Math.cos(a) * 16; y += Math.sin(a) * 12 + 4; }
  const twigs = []; for (let i = 2; i < n; i += 2) { const bx = main[i * 2], by = main[i * 2 + 1]; const ta = 0.8 + R() * 1.2; twigs.push([bx, by, bx + Math.cos(ta) * 20, by + Math.sin(ta) * 22, bx + Math.cos(ta) * 34 + 4, by + Math.sin(ta) * 30]); }
  const fl = []; const pts = [...twigs.map((t) => [t[4], t[5]]), ...twigs.map((t) => [t[2], t[3]])]; for (let i = 2; i <= n; i++) pts.push([main[i * 2], main[i * 2 + 1]]);
  for (const [px, py] of pts) for (let j = 0; j < 3; j++) fl.push([px + (R() - 0.5) * 18, py + (R() - 0.5) * 14, 3.2 + R() * 2.4, R()]);
  const m = { main, twigs, fl }; branchCache.set(seed, m); return m; }
/** Branche de cerisier en fleurs qui pend depuis (x, y) — un cadre au premier plan. */
export function drawBlossomBranch(ctx, x, y, s = 1, flip = 1, t = G.t, seed = 3) {
  const m = branchModel(seed); const k = lifeK(); const rs = ck('rose') * 0.6 + 0.4;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s); ctx.rotate(Math.sin(t * 0.6 + seed) * 0.02); ink.local = s * (ink.local || 1);
  stroke(ctx, [m.main], { w: 5, color: '#1a1530', a: 1, double: false, halo: 0, seed }); stroke(ctx, [m.main], { w: 1.4, a: 0.75, seed, double: false });
  for (const tw of m.twigs) { const d = bezPts(tw); stroke(ctx, [d], { w: 2.2, color: '#1a1530', double: false, halo: 0, seed }); stroke(ctx, [d], { w: 0.9, a: 0.6, seed, double: false }); }
  for (const [fx, fy, r, q] of m.fl) { const sw = Math.sin(t * 1.4 + fx * 0.1) * 0.8; const pc = `hsl(${q < 0.5 ? 345 : 352},${N(30 + 55 * k * rs)}%,${N(72 + 10 * k)}%)`;
    for (let p = 0; p < 5; p++) { const a = (p / 5) * TAU + q * 3; ctx.fillStyle = pc; ctx.globalAlpha = 0.95; ctx.beginPath(); ctx.ellipse(fx + sw + Math.cos(a) * r * 0.62, fy + Math.sin(a) * r * 0.62, r * 0.55, r * 0.4, a, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 0.6; ctx.strokeStyle = '#fff1e2'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(fx + sw, fy, r * 0.95, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillStyle = '#f7d27a'; ctx.beginPath(); ctx.arc(fx + sw, fy, r * 0.22, 0, TAU); ctx.fill(); }
  ctx.restore(); ink.local = (ink.local || 1) / s;
}
function bezPts(t) { const out = []; for (let i = 0; i <= 8; i++) { const u = i / 8, v = 1 - u; out.push(v * v * t[0] + 2 * v * u * t[2] + u * u * t[4], v * v * t[1] + 2 * v * u * t[3] + u * u * t[5]); } return out; }
const bushCache = new Map();
/** Massif de feuillage du premier plan, sombre, bordé de lumière ; quelques fleurs. */
export function drawBush(ctx, x, y, s = 1, seed = 1, t = G.t, o = {}) {
  const sp = sprite(`bush${seed}_${s}_${o.flowers === false ? 0 : 1}`, -110 * s, -120 * s, 220 * s, 132 * s, verOf(), (g) => paintBush(g, 0, 0, s, seed, 0, o));
  const sw = Math.sin(t * 0.9 + seed) * 0.03; ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, sw, 1, 0, 0); blit(ctx, sp); ctx.restore();
}
function paintBush(ctx, x, y, s = 1, seed = 1, t = G.t, o = {}) {
  let m = bushCache.get(seed); if (!m) { const R = seeded(seed); m = []; for (let i = 0; i < 7; i++) { const bx = (R() - 0.5) * 120, by = -R() * 50 - 10, r = 24 + R() * 22; m.push({ x: bx, y: by, r, poly: blob(bx, by, r, r * 0.8, i + seed, 0.26, 30), leaves: Array.from({ length: 5 }, () => [bx + (R() - 0.5) * r * 1.6, by - R() * r * 0.8, R() * TAU]) }); } m.sort((a, b) => a.y - b.y); bushCache.set(seed, m); }
  const k = lifeK(); const sg = ck('sauge'); const sway = Math.sin(t * 0.9 + seed) * 2;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink.local = s * (ink.local || 1);
  for (const b of m) { ctx.save(); ctx.translate(sway * (-b.y / 60), 0); fill(ctx, [b.poly], mixc('#0c1030', '#1a3440', k * (0.4 + 0.6 * sg)), 1, seed, 0.6);
    ctx.fillStyle = mixc('#20284e', '#4c7a5e', k * (0.4 + 0.6 * sg)); for (const [lx, ly, la] of b.leaves) { ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(lx, ly, 6, 2.6, la, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; ctx.restore(); }
  if (!m.sil) m.sil = silhouette(m, true); stroke(ctx, m.sil, { w: 1.2, a: 0.45 + 0.2 * k, double: false, halo: 0.8, seed });
  if (o.flowers !== false) { const R = seeded(seed + 9); for (let i = 0; i < 9; i++) { const b = m[(R() * m.length) | 0]; const fx = b.x + (R() - 0.5) * b.r + sway * 0.5, fy = b.y - R() * b.r * 0.6; ctx.globalAlpha = 0.4 + 0.6 * k; ctx.fillStyle = ['#f3a8b8', '#f7d27a', '#fff0e0', '#c9a6f0'][i % 4]; ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore(); ink.local = (ink.local || 1) / s;
}

// ---------- Réverbère ----------
export function drawLamp(ctx, x, y, s = 1, seed = 7) {
  const d = `M${N(x - 7 * s)} ${N(y)} L${N(x - 4 * s)} ${N(y - 14 * s)} L${N(x - 2 * s)} ${N(y - 150 * s)} L${N(x + 2 * s)} ${N(y - 150 * s)} L${N(x + 4 * s)} ${N(y - 14 * s)} L${N(x + 7 * s)} ${N(y)} Z`;
  fill(ctx, d, '#1a1838', 1, seed, 0.4); stroke(ctx, d, { w: 1.3, seed, double: false });
  const ly = y - 150 * s; const lan = `M${N(x - 10 * s)} ${N(ly - 4 * s)} L${N(x + 10 * s)} ${N(ly - 4 * s)} L${N(x + 7 * s)} ${N(ly - 28 * s)} L${N(x - 7 * s)} ${N(ly - 28 * s)} Z`;
  fill(ctx, lan, mixc('#6a5a50', '#ffd99a', lifeK()), 0.95, seed + 1, 0.2); stroke(ctx, lan + ` M${N(x)} ${N(ly - 4 * s)} L${N(x)} ${N(ly - 28 * s)} M${N(x - 12 * s)} ${N(ly - 28 * s)} L${N(x + 12 * s)} ${N(ly - 28 * s)} L${N(x)} ${N(ly - 38 * s)} Z M${N(x - 6 * s)} ${N(ly - 60 * s)} Q${N(x - 16 * s)} ${N(ly - 44 * s)} ${N(x - 3 * s)} ${N(ly - 46 * s)}`, { w: 1.2, seed: seed + 2, double: false });
}
export function lampLight(ctx, x, y, s = 1, t = G.t, a = 1) { const ly = y - 166 * s; const k = 0.5 + 0.5 * lifeK(); const fl = 0.94 + 0.06 * Math.sin(t * 7 + x); glow(ctx, x, ly, 120 * s, 38, 0.16 * k * a * fl); glow(ctx, x, ly, 30 * s, 44, 0.55 * k * a * fl); }

// ---------- Flaques ----------
/** Une flaque organique : le ciel renversé, les lumières qui s'y étirent en ondulant, des rides quand on saute dedans. */
export function drawPuddle(ctx, x, y, rx, ry, o = {}) {
  const t = o.t ?? G.t; const wob = o.wob || 0; const seed = o.seed || 1; const k = lifeK();
  const poly = blob(x, y, rx + Math.sin(t * 30) * wob * 1.5, ry - Math.sin(t * 30) * wob * 0.4, seed, 0.09, 30, 0); const P = toPath(poly);
  ctx.save(); ctx.clip(P);
  const sky = o.sky || [mixc('#3a3a74', '#f4c896', k), mixc('#1e2252', '#6a4f8e', k)]; const g = ctx.createLinearGradient(0, y - ry, 0, y + ry); g.addColorStop(0, sky[1]); g.addColorStop(1, sky[0]); ctx.globalAlpha = 0.9; ctx.fillStyle = g; ctx.fillRect(x - rx - 4, y - ry - 4, rx * 2 + 8, ry * 2 + 8);
  if (o.mirror) { ctx.save(); ctx.globalAlpha = 0.4; ctx.translate(Math.sin(t * 3) * wob * 2, 0); o.mirror(ctx); ctx.restore(); }
  // les lumières (fenêtres, réverbères, soleil) qui s'étirent dans l'eau en ondulant
  ctx.globalCompositeOperation = 'lighter';
  for (const L of o.lights || []) { if (Math.abs(L.x - x) > rx + 8) continue; const col = `hsla(${L.h ?? 40},90%,70%,`; for (let i = 0; i < 6; i++) { const yy = y - ry + (i + 0.5) * (ry * 2) / 6; const sx = Math.sin(t * 2.4 + i * 1.3 + L.x) * (1.5 + wob * 6); ctx.fillStyle = col + (0.22 * (L.a ?? 1) * (1 - i / 7)) + ')'; ctx.fillRect(L.x - 3 + sx, yy - 1.2, 6 + Math.sin(i + t) * 2, 2.4); } }
  ctx.globalCompositeOperation = 'source-over';
  // rides et éclats
  ctx.strokeStyle = '#fff3dc'; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = mod(t * 0.15 + i / 3, 1); const yy = y - ry * 0.4 + i * ry * 0.4; ctx.globalAlpha = 0.25 * Math.sin(u * Math.PI); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - rx * 0.6 + u * rx * 0.4, yy); ctx.lineTo(x - rx * 0.2 + u * rx * 0.5, yy); ctx.stroke(); }
  for (const u of o.ripples || []) { ctx.globalAlpha = (1 - u) * 0.7; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(o.rx0 ?? x, y, 6 + u * rx * 0.9, 2 + u * ry * 0.9, 0, 0, TAU); ctx.stroke(); }
  const sh = clamp(o.shimmer || 0, 0, 1); if (sh > 0.01) { for (let i = 0; i < 5; i++) { const px = x + Math.sin(i * 2.3 + seed) * rx * 0.7, py = y + Math.cos(i * 1.7 + seed) * ry * 0.5; const tw = Math.max(0, Math.sin(t * 3 + i * 1.9)); const r = (2 + 3 * tw) * sh; ctx.globalAlpha = 0.85 * tw * sh; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(px - r, py); ctx.lineTo(px + r, py); ctx.moveTo(px, py - r * 0.7); ctx.lineTo(px, py + r * 0.7); ctx.stroke(); } }
  ctx.restore(); ctx.globalAlpha = 1;
  const near = []; for (let i = 0; i < poly.length; i += 2) if (poly[i + 1] >= y) near.push(poly[i], poly[i + 1]);
  stroke(ctx, [poly], { w: 1, a: 0.45, double: false, halo: 0.5, seed }); if (near.length > 4) stroke(ctx, [near], { w: 1.3, a: 0.5, double: false, halo: 0.8, color: '#fff2d6', seed: seed + 1 });
}

// =====================================================================================================================
// ---------- La rue ----------
const FACADES = { dull: ['#2a2a56', '#2c2852', '#2e2b50', '#272f58', '#302c52'], live: ['#6a4e80', '#7e4e68', '#86625c', '#46528c', '#56687a'] };
const SHUTTERS = { dull: '#252a50', live: ['#5d8070', '#4f6c9a', '#8c5a70', '#a8967e', '#6e8a9a'] };
const SHOPS = {
  café: { c: '#7c3446', awn: ['#8a3a4c', '#f2e2c8'], sign: 'café', terrace: true, lights: true, wash: 'rose' },
  boulangerie: { c: '#a8784a', awn: ['#b0804e', '#f4e6cc'], sign: 'boulangerie', wash: 'peche' },
  fleurs: { c: '#4f7a62', awn: ['#5a8a6a', '#eef0dc'], sign: 'fleurs', buckets: true, wash: 'sauge' },
  livres: { c: '#3e5888', awn: ['#45619a', '#e8e4d8'], sign: 'livres', wash: 'ciel' },
  épicerie: { c: '#8a6a34', awn: ['#9a7638', '#f2e8cc'], sign: 'épicerie', crates: true, wash: 'or' },
};
const SIL = '#2a1830';
export class Street {
  constructor(o = {}) {
    Object.assign(this, { seed: 7, base: 640, period: 1640, shops: ['café', 'boulangerie', 'fleurs', 'livres', 'épicerie'], gh: 112, fh: 66 }, o);
    const R = seeded(this.seed); this.near = []; let x = 0; let i = 0; let si = 0;
    while (x < this.period - 90) {
      const kind = R() < 0.45 ? 'haussmann' : R() < 0.6 ? 'maison' : 'etroit'; const w = kind === 'haussmann' ? 150 + R() * 50 : kind === 'maison' ? 120 + R() * 40 : 84 + R() * 24;
      const floors = kind === 'haussmann' ? 3 + (R() < 0.4 ? 1 : 0) : kind === 'maison' ? 2 + (R() < 0.5 ? 1 : 0) : 3;
      const shop = (i % 2 === 0 || kind === 'haussmann') && si < this.shops.length && R() < 0.85 ? this.shops[si++ % this.shops.length] : null;
      const b = { x, w: Math.min(w, this.period - 40 - x), kind, floors, shop, hue: (R() * 5) | 0, sh: (R() * 5) | 0, seed: 100 + i * 17, roof: kind === 'haussmann' ? 'mansard' : kind === 'maison' ? (R() < 0.5 ? 'gable' : 'pitched') : R() < 0.5 ? 'pitched' : 'flat', ivy: R() < 0.4 ? (R() < 0.5 ? -1 : 1) : 0, shutters: kind !== 'haussmann' || R() < 0.3, boxes: R() < 0.75 };
      b.top = this.base - this.gh - b.floors * this.fh - 10; this.near.push(b); x += b.w + (R() < 0.3 ? 30 + R() * 40 : 2); i++;
    }
    this.props = []; const step = this.period / 5; for (let j = 0; j < 5; j++) { const px = j * step + 60 + R() * 40; this.props.push({ x: px, kind: j % 2 ? 'tree' : 'lamp', seed: 40 + j * 7, blossom: R() < 0.6 ? 1 : 0 }); this.props.push({ x: px + 70 + R() * 50, kind: R() < 0.5 ? 'pot' : 'bollard', seed: 70 + j }); }
    this.front = []; for (let j = 0; j < 7; j++) this.front.push({ x: j * (this.period * 1.35 / 7) + R() * 60, kind: j % 3 === 1 ? 'branch' : 'bush', seed: 11 + j * 5 });
    this.mid = []; x = 0; const RM = seeded(this.seed + 91); while (x < 1400) { const w = 60 + RM() * 70; this.mid.push({ x, w, top: 330 + RM() * 120, roof: RM() < 0.5 ? 'pitched' : 'flat', ch: RM() < 0.6, seed: 600 + this.mid.length }); x += w + (RM() < 0.2 ? 10 : 0); }
    this.far = []; x = 0; const RF = seeded(this.seed + 191); while (x < 1200) { const w = 30 + RF() * 60; this.far.push({ x, w, top: 400 + RF() * 90, kind: RF() < 0.08 ? 'dome' : RF() < 0.12 ? 'tower' : RF() < 0.25 ? 'trees' : 'roof' }); x += w; }
    for (const b of this.near) this.layout(b);
  }
  /** Positions fixes (fenêtres allumées, lampes, guirlandes) pour la passe de lumière et les reflets. */
  layout(b) {
    const R = seeded(b.seed); const { base, gh, fh } = this; b.wins = []; b.lamps = []; b.bulbs = []; b.chim = [];
    const cols = Math.max(2, Math.floor((b.w - 16) / 44)); const gap = (b.w - 16) / cols; const lit = 0.25 + 0.35 * 1;
    for (let f = 0; f < b.floors; f++) { const y = base - gh - (f + 1) * fh + 14; for (let c = 0; c < cols; c++) { const wx = b.x + 8 + gap * c + gap / 2 - 11; b.wins.push({ x: wx, y, w: 22, h: fh - 26, lit: R() < lit, sil: (R() * 6) | 0, arch: b.kind === 'haussmann' && f === 0 ? true : R() < 0.15, bal: b.kind === 'haussmann' && (f === 1 || f === b.floors - 1) ? 'full' : R() < 0.15 ? 'single' : null, box: b.boxes && R() < 0.6, f }); } }
    if (b.shop) { const S = SHOPS[b.shop]; if (S.lights) { for (let i = 0; i <= 12; i++) { const u = i / 12; b.bulbs.push([b.x + 6 + u * (b.w - 12), base - gh - 6 + Math.sin(mod(u * 2, 1) * Math.PI) * 12]); } } }
    else b.lamps.push([b.x + b.w / 2 + 30, base - 74]);
    const nch = b.roof === 'flat' ? 1 : 1 + (R() < 0.5 ? 1 : 0); for (let i = 0; i < nch; i++) b.chim.push(b.x + 18 + R() * (b.w - 46));
  }
  // ----- peinture d'un immeuble (une fois, dans sa toile) -----
  paint(g, b) {
    const R = seeded(b.seed); const k = lifeK(); const { base, gh, fh } = this; const x = b.x, w = b.w, top = b.top;
    const fc = mixc(FACADES.dull[b.hue], FACADES.live[b.hue], k); const fcHi = mixc(FACADES.dull[b.hue], '#a27e9a', k * 0.55); const roofC = mixc('#1d1f44', b.roof === 'mansard' ? '#363a6c' : '#5c3a52', k);
    // toit
    const rh = b.roof === 'mansard' ? 46 : b.roof === 'flat' ? 10 : 40 + R() * 16;
    for (const cx of b.chim) { const ch = (b.roof === 'flat' ? 30 : rh + 22) + R() * 14; const cw = 16 + R() * 6; const cp = wobRect(cx, top - ch, cw, ch, R, 0.6, 0.4); fill(g, [cp], mixc('#24223e', '#7a4e5a', k), 1, b.seed + 3, 0.7); stroke(g, [cp], { w: 1.2, double: false, seed: b.seed + 3 });
      const cap = wobRect(cx - 3, top - ch - 5, cw + 6, 6, R, 0.4, 0.2); fill(g, [cap], mixc('#2a2846', '#4a3a52', k), 1, 1, 0.4); stroke(g, [cap], { w: 1, double: false });
      for (let j = 0; j < 2; j++) { const px = cx + 3 + j * (cw - 8); const pot = wobRect(px, top - ch - 13, 5, 8, R, 0.3, 0.2); fill(g, [pot], mixc('#2a2846', '#a8644e', k), 1, 2, 0.3); stroke(g, [pot], { w: 0.9, double: false }); } }
    let roof;
    if (b.roof === 'mansard') roof = wob([[x - 6, top], [x + 8, top - rh], [x + w - 8, top - rh], [x + w + 6, top]], R, 0.8, 0.6);
    else if (b.roof === 'gable') roof = wob([[x - 8, top], [x + w / 2, top - rh - 18], [x + w + 8, top]], R, 0.8, 0.6);
    else if (b.roof === 'pitched') roof = wob([[x - 8, top], [x + 14, top - rh], [x + w - 14, top - rh], [x + w + 8, top]], R, 0.8, 0.6);
    else roof = wobRect(x - 4, top - rh, w + 8, rh, R, 0.6, 0.4);
    gradFill(g, roof, top - rh - 20, top, [[0, mixc('#24264e', '#4c4a80', k)], [1, roofC]], 1, 0.8);
    // ardoises / tuiles
    const rp = toPath(roof); g.save(); g.clip(rp);
    if (b.roof === 'mansard') { let d = []; for (let lx = x - 6; lx < x + w + 6; lx += 7) d.push([lx, top, lx + (lx - (x + w / 2)) * -0.08, top - rh]); stroke(g, d.map((q) => q), { w: 0.7, a: 0.3, double: false, halo: 0 }); }
    else if (b.roof !== 'flat') { for (let ry = top - 6; ry > top - rh - 20; ry -= 7) { const row = []; for (let lx = x - 10; lx < x + w + 10; lx += 9) { for (let q = 0; q <= 4; q++) { const u = q / 4; row.push(lx + u * 9, ry + Math.sin(u * Math.PI) * 3.2); } } stroke(g, [row], { w: 0.7, a: 0.35, double: false, halo: 0 }); } }
    g.restore(); stroke(g, [roof], { w: 1.4, seed: b.seed + 4, double: false });
    if (b.roof === 'mansard') { const nd = Math.max(1, Math.floor(w / 52)); for (let i = 0; i < nd; i++) { const dx = x + (w / nd) * (i + 0.5) - 9; const dw = arch(dx, top - rh + 8, 18, 30); fill(g, [dw], fc, 1, 3, 0.5); stroke(g, [dw], { w: 1.1, double: false }); const gl = arch(dx + 4, top - rh + 13, 10, 22); const lit = R() < 0.5; fill(g, [gl], lit ? mixc('#6a5a54', '#ffcf86', k) : '#141a44', 1, 4, 0.3); stroke(g, [gl], { w: 0.8, a: 0.7, double: false }); if (lit) b.wins.push({ x: dx + 4, y: top - rh + 13, w: 10, h: 22, lit: true, dormer: true }); }
      stroke(g, [[x + 6, top - rh - 2, x + w - 6, top - rh - 2]], { w: 1.6, double: false }); }
    // façade
    const fp = wobRect(x, top, w, base - top, R, 1, 0.9);
    gradFill(g, fp, top, base, [[0, fcHi], [0.35, fc], [1, mixc('#1c1c44', FACADES.live[b.hue], k * 0.55)]], 1, 0.9);
    // pierre : quelques assises discrètes, refends au rez-de-chaussée
    { const d = []; for (let yy = base - gh + 10; yy < base - 4; yy += 11) d.push([x + 2, yy, x + w - 2, yy + (R() - 0.5)]); if (b.kind === 'haussmann') stroke(g, d, { w: 0.7, a: 0.22, double: false, halo: 0 });
      const st = []; for (let n = 0; n < w * (base - top) / 900; n++) { const sx = x + R() * w, sy = top + R() * (base - top); st.push([sx, sy, sx + 4 + R() * 6, sy]); } stroke(g, st, { w: 0.6, a: 0.12, double: false, halo: 0 }); }
    // corniches
    { const d = [[x - 5, top + 1, x + w + 5, top + 1], [x - 3, top + 6, x + w + 3, top + 6]]; for (let f = 1; f <= b.floors; f++) d.push([x, base - gh - (f - 1) * fh - 2, x + w, base - gh - (f - 1) * fh - 2]); stroke(g, d, { w: 1, a: 0.6, double: false }); }
    // lierre ou glycine (avant les fenêtres : il les encadre)
    if (b.ivy) this.ivy(g, b, R, k);
    // fenêtres
    for (const W of b.wins) if (!W.dormer) this.window(g, b, W, R, k);
    // rez-de-chaussée
    if (b.shop) this.shopfront(g, b, R, k); else this.entrance(g, b, R, k);
    stroke(g, [fp], { w: 1.6, seed: b.seed, double: false });
  }
  window(g, b, W, R, k) {
    const { x, y, w, h } = W; const glass = W.arch ? arch(x, y, w, h) : wobRect(x, y, w, h, R, 0.5, 0.4);
    // volets ouverts de part et d'autre
    if (b.shutters && !W.bal) { const sc = mixc(SHUTTERS.dull, SHUTTERS.live[b.sh], k * (0.5 + 0.5 * ck('sauge'))); for (const sd of [-1, 1]) { const sx = sd < 0 ? x - 12 : x + w + 1; const sp = wobRect(sx, y - 1, 11, h + 2, R, 0.4, 0.3); fill(g, [sp], sc, 1, 5, 0.6); const sl = []; for (let yy = y + 4; yy < y + h; yy += 4) sl.push([sx + 2, yy, sx + 9, yy]); stroke(g, sl, { w: 0.6, a: 0.45, double: false, halo: 0 }); stroke(g, [sp], { w: 0.9, a: 0.8, double: false }); } }
    if (W.lit) { const P = toPath(glass); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, mixc('#5a5060', '#ffe3a8', k)); gr.addColorStop(1, mixc('#3e3448', '#e8955a', k)); g.fillStyle = gr; g.fill(P); grain(g, P, 0.4, 0.2);
      g.save(); g.clip(P); this.silhouette(g, W, k); g.restore(); }
    else { const P = toPath(glass); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, mixc('#2a3060', '#5a5c96', k)); gr.addColorStop(1, '#141a44'); g.fillStyle = gr; g.fill(P); grain(g, P, 0.5, 0.2); stroke(g, [[x + 3, y + h * 0.7, x + w * 0.6, y + 3]], { w: 0.8, a: 0.25, double: false, halo: 0 }); }
    stroke(g, [glass], { w: 1.1, double: false }); stroke(g, [[x + w / 2, y + (W.arch ? w / 2 : 0), x + w / 2, y + h], [x, y + h * 0.45, x + w, y + h * 0.45]], { w: 0.7, a: 0.65, double: false, halo: 0 });
    stroke(g, [[x - 3, y + h + 2, x + w + 3, y + h + 2]], { w: 1.2, double: false });
    if (W.bal === 'full' || W.bal === 'single') { const bx0 = W.bal === 'full' ? x - 10 : x - 4, bx1 = W.bal === 'full' ? x + w + 10 : x + w + 4; const by = y + h - 14; const d = [[bx0, by, bx1, by], [bx0 - 2, y + h + 3, bx1 + 2, y + h + 3]]; for (let bx = bx0 + 2; bx < bx1; bx += 3.4) d.push([bx, by, bx, y + h + 3]); stroke(g, d, { w: 0.7, a: 0.75, double: false, halo: 0.3 });
      stroke(g, [[bx0 + 3, by + 9, bx0 + 6, by + 5, bx0 + 9, by + 9, bx0 + 6, by + 12]], { w: 0.6, a: 0.6, double: false, halo: 0 }); }
    if (W.box && !W.bal) this.box(g, x - 3, y + h + 3, w + 6, R, k);
  }
  silhouette(g, W, k) {
    const { x, y, w, h } = W; const s = W.sil; g.fillStyle = SIL; g.globalAlpha = 0.55 + 0.2 * k;
    if (s === 0) { g.beginPath(); g.arc(x + w * 0.62, y + h * 0.55, 4.2, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + w * 0.62, y + h + 2, 8, 10, 0, Math.PI, TAU); g.fill(); } // quelqu'un
    else if (s === 1) { g.beginPath(); g.ellipse(x + w * 0.35, y + h - 6, 5, 6, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(x + w * 0.35, y + h - 14, 3.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x + w * 0.35 - 3, y + h - 16); g.lineTo(x + w * 0.35 - 2, y + h - 20); g.lineTo(x + w * 0.35, y + h - 17); g.lineTo(x + w * 0.35 + 2, y + h - 20); g.lineTo(x + w * 0.35 + 3, y + h - 16); g.fill(); } // un chat sur le rebord
    else if (s === 2) { g.fillRect(x + w * 0.25, y + h - 6, 7, 6); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + w * 0.25 + 3.5 + (i - 1.5) * 2.5, y + h - 10 - i % 2 * 2, 2, 5, (i - 1.5) * 0.4, 0, TAU); g.fill(); } } // une plante
    else if (s === 3) { g.beginPath(); g.moveTo(x + w * 0.62 - 5, y + h * 0.4); g.lineTo(x + w * 0.62 + 5, y + h * 0.4); g.lineTo(x + w * 0.62 + 3, y + h * 0.25); g.lineTo(x + w * 0.62 - 3, y + h * 0.25); g.fill(); g.fillRect(x + w * 0.62 - 0.6, y + h * 0.4, 1.2, h * 0.6); } // une lampe
    g.globalAlpha = 0.5; g.fillStyle = mixc('#4a3a5a', '#f6c49a', k); for (const sd of [0, 1]) { g.beginPath(); const cx = sd ? x + w : x; g.moveTo(cx, y); g.quadraticCurveTo(cx + (sd ? -6 : 6), y + h * 0.5, cx + (sd ? -2 : 2), y + h); g.lineTo(cx, y + h); g.fill(); } // rideaux
    g.globalAlpha = 1;
  }
  box(g, x, y, w, R, k) {
    const bp = wobRect(x, y, w, 7, R, 0.4, 0.3); fill(g, [bp], mixc('#2c2848', '#a0604a', k), 1, 6, 0.5); stroke(g, [bp], { w: 0.9, double: false });
    const cols = ['#f08aa0', '#f7d27a', '#fff2e2', '#e05a6a', '#b89af0']; for (let i = 0; i < 7; i++) { const fx = x + 2 + R() * (w - 4), fy = y - 2 - R() * 7; g.globalAlpha = 0.9; g.fillStyle = mixc('#2a3a4a', '#5a8a5a', k); g.beginPath(); g.ellipse(fx, fy + 3, 3.6, 2, R() * 3, 0, TAU); g.fill(); g.fillStyle = mixc('#4a4060', cols[(R() * cols.length) | 0], k * (0.4 + 0.6 * ck('rose'))); g.beginPath(); g.arc(fx, fy, 1.9, 0, TAU); g.fill(); }
    g.strokeStyle = mixc('#2a3a4a', '#6a9a6a', k); g.lineWidth = 0.8; for (let i = 0; i < 3; i++) { const fx = x + 3 + R() * (w - 6); g.beginPath(); g.moveTo(fx, y + 6); g.quadraticCurveTo(fx + 3, y + 12, fx - 1, y + 16 + R() * 8); g.stroke(); } g.globalAlpha = 1;
  }
  ivy(g, b, R, k) {
    const side = b.ivy; const x0 = side < 0 ? b.x + 6 : b.x + b.w - 6; const leaves = mixc('#1e3040', '#3f6e52', k * (0.4 + 0.6 * ck('sauge'))); const leaves2 = mixc('#24384a', '#5e8e62', k * (0.4 + 0.6 * ck('sauge')));
    const top = b.top + 20 + R() * 60; const vine = []; for (let i = 0; i <= 24; i++) { const u = i / 24; vine.push(x0 + Math.sin(u * 9 + b.seed) * 8 * side * -1 + side * -u * 14, this.base - u * (this.base - top)); }
    stroke(g, [vine], { w: 1.4, color: mixc('#2a2a3a', '#5a4a3a', k), a: 0.9, double: false, halo: 0 });
    const wis = R() < 0.5; for (let i = 0; i < 70; i++) { const j = (R() * 24) | 0; const vx = vine[j * 2] + (R() - 0.5) * 26, vy = vine[j * 2 + 1] + (R() - 0.5) * 18; g.fillStyle = R() < 0.5 ? leaves : leaves2; g.globalAlpha = 0.92; g.beginPath(); g.ellipse(vx, vy, 4.4, 2.6, R() * 3, 0, TAU); g.fill(); }
    // fleurs (glycine mauve ou roses grimpantes) quand le monde se colore
    const fk = k * (0.3 + 0.7 * ck('rose')); if (fk > 0.05) for (let i = 0; i < 16; i++) { const j = (R() * 22) | 0; const vx = vine[j * 2] + (R() - 0.5) * 22, vy = vine[j * 2 + 1] + (R() - 0.5) * 14; g.globalAlpha = fk; if (wis) { g.fillStyle = '#b79ae8'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(vx + (R() - 0.5) * 2, vy + q * 2.4, 1.8 - q * 0.3, 0, TAU); g.fill(); } } else { g.fillStyle = '#f08aa0'; g.beginPath(); g.arc(vx, vy, 2.2, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
  }
  entrance(g, b, R, k) {
    const { base } = this; const dx = b.x + b.w / 2 - 18; const dc = mixc('#24264c', ['#3e6070', '#6c3448', '#3c4c86', '#5a6a3e', '#7a4a3a'][b.sh], k * 0.9);
    const door = arch(dx, base - 78, 36, 78); fill(g, [door], dc, 1, 8, 0.7); stroke(g, [door], { w: 1.3, double: false });
    const tr = arch(dx + 4, base - 74, 28, 14); fill(g, [tr], mixc('#2a2a4a', '#f2c27a', k), 0.9, 9, 0.3); const fan = []; for (let i = 1; i < 5; i++) { const a = Math.PI + (i / 5) * Math.PI; fan.push([dx + 18, base - 60 + 0, dx + 18 + Math.cos(a) * 14, base - 60 + Math.sin(a) * 14]); } stroke(g, fan, { w: 0.6, a: 0.6, double: false, halo: 0 });
    stroke(g, [[dx + 18, base - 58, dx + 18, base - 2], [dx + 6, base - 50, dx + 14, base - 50, dx + 14, base - 14, dx + 6, base - 14, dx + 6, base - 50], [dx + 22, base - 50, dx + 30, base - 50, dx + 30, base - 14, dx + 22, base - 14, dx + 22, base - 50]], { w: 0.7, a: 0.55, double: false, halo: 0 });
    g.fillStyle = '#f3d5a9'; g.beginPath(); g.arc(dx + 14, base - 34, 1.4, 0, TAU); g.arc(dx + 22, base - 34, 1.4, 0, TAU); g.fill();
    // applique murale
    const [lx, ly] = b.lamps[0]; stroke(g, [[lx - 6, ly + 4, lx, ly + 4, lx, ly + 10], [lx - 4, ly - 10, lx + 4, ly - 10, lx + 3, ly + 2, lx - 3, ly + 2, lx - 4, ly - 10]], { w: 1, double: false }); g.fillStyle = mixc('#6a5a50', '#ffd99a', k); g.globalAlpha = 0.9; g.fillRect(lx - 2.5, ly - 8, 5, 9); g.globalAlpha = 1;
    // plaque de rue bleue et numéro
    g.fillStyle = mixc('#2a3060', '#2f5aa8', k); g.fillRect(dx - 22, base - 70, 12, 9); stroke(g, [wobRect(dx - 22, base - 70, 12, 9, R, 0.2, 0.1)], { w: 0.7, double: false, halo: 0 }); g.fillStyle = '#f3e6cf'; g.font = '6px Jost, sans-serif'; g.fillText(String(2 + (b.seed % 40)), dx - 19, base - 63);
    // une fenêtre basse à barreaux ou une plante en pot
    const px = b.x + 12 < dx - 40 ? b.x + 14 : dx + 44; if (px + 22 < b.x + b.w) { const W = { x: px, y: base - 82, w: 22, h: 38, lit: R() < 0.5, sil: 2, box: true, f: -1 }; this.window(g, b, W, R, k); if (W.lit) b.wins.push(W); }
    this.pot(g, dx + 46 < b.x + b.w - 10 ? dx + 46 : dx - 14, base, R, k);
  }
  pot(g, x, y, R, k) { const pp = wob([[x - 8, y - 14], [x + 8, y - 14], [x + 6, y], [x - 6, y]], R, 0.4, 0.3); fill(g, [pp], mixc('#2c2848', '#a8644e', k), 1, 10, 0.5); stroke(g, [pp], { w: 1, double: false }); for (let i = 0; i < 4; i++) { const bp = blob(x + (i - 1.5) * 5, y - 20 - (i % 2) * 6, 7, 6, i, 0.15, 14); fill(g, [bp], mixc('#1e2c44', '#3f6e52', k), 1, 11, 0.5); stroke(g, [bp], { w: 0.8, a: 0.6, double: false }); } }
  shopfront(g, b, R, k) {
    const S = SHOPS[b.shop]; const { base, gh } = this; const x = b.x + 6, w = b.w - 12; const sc = mixc('#24264c', S.c, k * (0.5 + 0.5 * ck(S.wash)));
    // le bandeau de l'enseigne et la devanture en bois peint
    const front = wobRect(x, base - gh + 4, w, gh - 4, R, 0.6, 0.4); fill(g, [front], sc, 1, 12, 0.7); stroke(g, [front], { w: 1.3, double: false });
    const board = wobRect(x + 6, base - gh + 8, w - 12, 18, R, 0.4, 0.3); fill(g, [board], mixc('#1a1a3a', '#2a2240', k), 1, 13, 0.5); stroke(g, [board], { w: 1, double: false });
    g.save(); g.font = '15px Caveat, cursive'; const tw = g.measureText(S.sign).width; g.restore(); handText(g, S.sign, x + w / 2 - tw / 2, base - gh + 22, { size: 15, font: 'Caveat', color: mixc('#bfae94', '#ffe0a8', k), seed: b.seed, jitter: 0.6 });
    // la vitrine allumée et la porte vitrée
    const dw = 26, vx = x + 8, vw = w - dw - 22; const win = wobRect(vx, base - gh + 48, vw, gh - 62, R, 0.5, 0.4); const P = toPath(win); const gr = g.createLinearGradient(0, base - gh + 48, 0, base - 14); gr.addColorStop(0, mixc('#4a4058', '#ffd690', k)); gr.addColorStop(1, mixc('#3a3048', '#e88a52', k)); g.fillStyle = gr; g.fill(P); grain(g, P, 0.35, 0.2);
    g.save(); g.clip(P); this.interior(g, b.shop, vx, base - gh + 48, vw, gh - 62, R, k); g.restore(); stroke(g, [win], { w: 1.1, double: false }); stroke(g, [[vx + vw / 2, base - gh + 48, vx + vw / 2, base - 14]], { w: 0.7, a: 0.5, double: false, halo: 0 });
    const door = wobRect(x + w - dw - 8, base - gh + 40, dw, gh - 40, R, 0.5, 0.3); const DP = toPath(door); g.fillStyle = mixc('#3a3250', '#f0b070', k); g.globalAlpha = 0.9; g.fill(DP); g.globalAlpha = 1; grain(g, DP, 0.4, 0.2); stroke(g, [door], { w: 1.1, double: false }); stroke(g, [[x + w - dw + 3, base - 50, x + w - dw + 3, base - 40]], { w: 1.4, double: false });
    // le store rayé, festonné, qui avance sur le trottoir
    const ay = base - gh + 30, ah = 26; const aw = wob([[x - 2, ay], [x + w + 2, ay], [x + w + 8, ay + ah], [x - 8, ay + ah]], R, 0.4, 0.3); const AP = toPath(aw);
    const c1 = mixc('#2a2a4c', S.awn[0], k * (0.5 + 0.5 * ck(S.wash))), c2 = mixc('#4a4666', S.awn[1], k); g.fillStyle = c2; g.fill(AP); g.save(); g.clip(AP); g.fillStyle = c1; const nS = Math.max(5, Math.round(w / 14)); for (let i = 0; i < nS; i += 2) { const u0 = i / nS, u1 = (i + 1) / nS; g.beginPath(); g.moveTo(x - 2 + u0 * (w + 4), ay); g.lineTo(x - 2 + u1 * (w + 4), ay); g.lineTo(x - 8 + u1 * (w + 16), ay + ah); g.lineTo(x - 8 + u0 * (w + 16), ay + ah); g.fill(); } g.restore(); grain(g, AP, 0.6, 0.3);
    const sc2 = [x - 8, ay + ah]; for (let i = 0; i < nS; i++) { const u0 = i / nS, u1 = (i + 1) / nS; const a0 = x - 8 + u0 * (w + 16), a1 = x - 8 + u1 * (w + 16); for (let q = 1; q <= 5; q++) { const u = q / 5; sc2.push(lerp(a0, a1, u), ay + ah + Math.sin(u * Math.PI) * 5); } }
    g.fillStyle = i2(c1, c2); const SP = new Path2D(); SP.moveTo(sc2[0], sc2[1]); for (let i = 2; i < sc2.length; i += 2) SP.lineTo(sc2[i], sc2[i + 1]); SP.closePath(); g.fill(SP); stroke(g, [aw], { w: 1.2, double: false }); stroke(g, [sc2], { w: 1, double: false });
    if (S.lights) { // fil de la guirlande (les ampoules s'allument dans la passe de lumière)
      stroke(g, [b.bulbs.flat()], { w: 0.7, a: 0.7, double: false, halo: 0 }); g.fillStyle = mixc('#8a7a66', '#fff0c8', k); for (const [bx, by] of b.bulbs) { g.beginPath(); g.arc(bx, by + 2.5, 1.8, 0, TAU); g.fill(); } }
    if (S.terrace) for (const tx of [x + 18, x + w * 0.58]) this.table(g, tx, base, R, k);
    if (S.buckets) for (let i = 0; i < 3; i++) this.bucket(g, x + 10 + i * 20, base + 6, R, k);
    if (S.crates) for (let i = 0; i < 2; i++) this.crate(g, x + 12 + i * 30, base + 6, R, k);
    if (b.shop === 'boulangerie' || b.shop === 'livres') { const bx = x + w * 0.3; const ch = wob([[bx - 10, base - 30], [bx + 10, base - 30], [bx + 14, base + 6], [bx - 14, base + 6]], R, 0.4, 0.3); fill(g, [ch], mixc('#1a1a3a', '#24203a', k), 1, 14, 0.4); stroke(g, [ch], { w: 1, double: false }); handText(g, b.shop === 'boulangerie' ? 'pain chaud' : 'poésie', bx - 9, base - 18, { size: 8, font: 'Caveat', color: '#f3e6cf', seed: 2, jitter: 0.4 }); }
  }
  interior(g, shop, x, y, w, h, R, k) {
    g.fillStyle = SIL; g.globalAlpha = 0.5;
    if (shop === 'café') { for (let i = 0; i < 3; i++) { const px = x + 10 + i * (w - 20) / 2.2 + R() * 6; g.beginPath(); g.arc(px, y + h - 22, 5, 0, TAU); g.fill(); g.beginPath(); g.ellipse(px, y + h - 4, 9, 12, 0, Math.PI, TAU); g.fill(); } g.globalAlpha = 0.6; for (let i = 0; i < 3; i++) { const lx = x + 12 + i * (w - 24) / 2; g.fillRect(lx - 0.5, y, 1, 10); g.beginPath(); g.moveTo(lx - 6, y + 16); g.lineTo(lx + 6, y + 16); g.lineTo(lx + 3, y + 10); g.lineTo(lx - 3, y + 10); g.fill(); } }
    else if (shop === 'boulangerie') { g.globalAlpha = 0.45; g.fillRect(x, y + h * 0.45, w, 2); g.fillRect(x, y + h * 0.8, w, 2); g.globalAlpha = 0.9; for (let i = 0; i < 7; i++) { g.fillStyle = mixc('#5a4a4a', '#c8803e', k); g.beginPath(); g.ellipse(x + 8 + i * (w - 16) / 6, y + h * 0.45 - 4, 5, 3.4, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(x + 8 + i * (w - 16) / 6, y + h * 0.8 - 4, 6, 3.6, 0, 0, TAU); g.fill(); } g.save(); g.translate(x + w * 0.8, y + 6); g.rotate(0.4); g.fillRect(-2, 0, 4, 26); g.restore(); }
    else if (shop === 'fleurs') { g.globalAlpha = 0.85; for (let i = 0; i < 22; i++) { g.fillStyle = R() < 0.4 ? mixc('#2a3a4a', '#4a7a52', k) : mixc('#5a4a60', ['#f08aa0', '#f7d27a', '#fff2e2', '#c9a6f0'][(R() * 4) | 0], k); g.beginPath(); g.arc(x + R() * w, y + h * 0.4 + R() * h * 0.6, 3 + R() * 2, 0, TAU); g.fill(); } }
    else if (shop === 'livres') { g.globalAlpha = 0.8; for (const yy of [y + h * 0.42, y + h * 0.85]) { let bx = x + 3; while (bx < x + w - 4) { const bw = 2.5 + R() * 3, bh = 10 + R() * 8; g.fillStyle = mixc('#3a3048', ['#8a3a4c', '#3e5888', '#c8a050', '#4f7a62', '#6a4a8a'][(R() * 5) | 0], k); g.fillRect(bx, yy - bh, bw, bh); bx += bw + 0.6; } } }
    else { g.globalAlpha = 0.8; for (let i = 0; i < 16; i++) { g.fillStyle = mixc('#5a4a4a', ['#f0903a', '#e05a4a', '#9ac04a', '#f7d27a'][(R() * 4) | 0], k); g.beginPath(); g.arc(x + 6 + R() * (w - 12), y + h * 0.55 + R() * h * 0.4, 3.2, 0, TAU); g.fill(); } }
    g.globalAlpha = 1;
  }
  table(g, x, y, R, k) {
    const tc = mixc('#8a7a6a', '#f2e2c8', k); g.strokeStyle = tc; g.lineWidth = 1; g.globalAlpha = 0.9;
    for (const sd of [-1, 1]) { const cx = x + sd * 12; g.beginPath(); g.moveTo(cx + sd * 4, y - 26); g.quadraticCurveTo(cx + sd * 6, y - 16, cx + sd * 3, y - 12); g.lineTo(cx - sd * 4, y - 12); g.moveTo(cx + sd * 3, y - 12); g.lineTo(cx + sd * 4, y + 6); g.moveTo(cx - sd * 4, y - 12); g.lineTo(cx - sd * 5, y + 6); g.stroke(); }
    stroke(g, [ellipsePts(x, y - 18, 9, 2.4, 14), [x, y - 16, x, y + 4], [x - 6, y + 6, x, y + 3, x + 6, y + 6]], { w: 1, double: false, halo: 0.3 });
    g.fillStyle = mixc('#8a7a6a', '#fff4e4', k); g.fillRect(x - 3, y - 24, 4, 5); g.globalAlpha = 1;
  }
  bucket(g, x, y, R, k) { const bp = wob([[x - 7, y - 14], [x + 7, y - 14], [x + 5, y], [x - 5, y]], R, 0.3, 0.2); fill(g, [bp], mixc('#2c2848', '#7a8aa0', k), 1, 15, 0.4); stroke(g, [bp], { w: 0.9, double: false }); for (let i = 0; i < 7; i++) { const fx = x + (R() - 0.5) * 14, fy = y - 18 - R() * 12; g.strokeStyle = mixc('#2a3a4a', '#5a8a5a', k); g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + (fx - x) * 0.3, y - 13); g.lineTo(fx, fy); g.stroke(); g.fillStyle = mixc('#5a4a60', ['#f08aa0', '#f7d27a', '#fff2e2', '#e05a6a', '#c9a6f0'][(R() * 5) | 0], k); g.beginPath(); g.arc(fx, fy, 2.6, 0, TAU); g.fill(); } }
  crate(g, x, y, R, k) { const cp = wobRect(x - 12, y - 12, 24, 12, R, 0.3, 0.2); fill(g, [cp], mixc('#2c2848', '#8a6a44', k), 1, 16, 0.5); stroke(g, [cp], { w: 0.9, double: false }); const c = mixc('#5a4a4a', R() < 0.5 ? '#f0903a' : '#9ac04a', k); g.fillStyle = c; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x - 9 + (i % 3) * 9 + (i > 2 ? 4 : 0), y - 13 - (i > 2 ? 4 : 0), 3.4, 0, TAU); g.fill(); } }
  // ----- couches lointaines (entièrement en cache) -----
  paintMid(g) {
    const k = lifeK(); const fc = mixc('#232650', '#3f3a72', k), rc = mixc('#1c1e44', '#2f2c5c', k); const R = seeded(this.seed + 5);
    for (const b of this.mid) { const rh = b.roof === 'pitched' ? 22 : 4; if (b.ch) { const cx = b.x + 8 + R() * (b.w - 20); const cp = wobRect(cx, b.top - rh - 16, 9, 18, R, 0.4, 0.2); fill(g, [cp], rc, 1, 3, 0.4); stroke(g, [cp], { w: 0.8, a: 0.4, double: false, halo: 0 }); }
      const roof = b.roof === 'pitched' ? wob([[b.x - 4, b.top], [b.x + 10, b.top - rh], [b.x + b.w - 10, b.top - rh], [b.x + b.w + 4, b.top]], R, 0.6, 0.4) : wobRect(b.x - 2, b.top - rh, b.w + 4, rh, R, 0.4, 0.2); fill(g, [roof], rc, 1, 2, 0.5); stroke(g, [roof], { w: 0.9, a: 0.45, double: false, halo: 0 });
      const f = wobRect(b.x, b.top, b.w, this.base - b.top, R, 0.6, 0.5); gradFill(g, f, b.top, this.base, [[0, mixc('#2c2c58', '#5c4a80', k)], [1, fc]], 1, 0.6); stroke(g, [f], { w: 0.9, a: 0.45, double: false, halo: 0 });
      for (let yy = b.top + 14; yy < this.base - 40; yy += 34) for (let xx = b.x + 8; xx < b.x + b.w - 14; xx += 22) { const lit = R() < 0.3; g.fillStyle = lit ? mixc('#5a5060', '#ffcf86', k) : mixc('#1a1e48', '#2c2e60', k); g.globalAlpha = lit ? 0.85 : 0.8; g.fillRect(xx, yy, 9, 15); } g.globalAlpha = 1; }
    // brume de lointain
    const hz = g.createLinearGradient(0, 330, 0, this.base); hz.addColorStop(0, 'rgba(120,100,160,0)'); hz.addColorStop(1, `rgba(${Math.round(lerp(40, 150, k))},${Math.round(lerp(40, 110, k))},${Math.round(lerp(80, 150, k))},0.25)`); g.fillStyle = hz; g.fillRect(-10, 300, 1420, this.base - 300);
  }
  paintFar(g) {
    const k = lifeK(); const c = mixc('#262a58', '#5c4c88', k); const R = seeded(this.seed + 7); let d = [-10, this.base];
    for (const b of this.far) { if (b.kind === 'dome') { d.push(b.x, b.top + 30, b.x + 4, b.top + 30); for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; d.push(b.x + b.w / 2 + Math.cos(a) * b.w * 0.42, b.top + 30 + Math.sin(a) * b.w * 0.5); } d.push(b.x + b.w / 2, b.top - b.w * 0.24 - 14, b.x + b.w / 2, b.top - b.w * 0.24, b.x + b.w - 4, b.top + 30, b.x + b.w, b.top + 30); }
      else if (b.kind === 'tower') d.push(b.x, b.top, b.x + b.w * 0.35, b.top, b.x + b.w * 0.42, b.top - 80, b.x + b.w * 0.5, b.top - 104, b.x + b.w * 0.58, b.top - 80, b.x + b.w * 0.65, b.top, b.x + b.w, b.top);
      else if (b.kind === 'trees') { for (let i = 0; i <= 6; i++) { const u = i / 6; d.push(b.x + u * b.w, b.top + 20 - Math.sin(u * Math.PI) * 26 - R() * 8); } }
      else { const p = R() < 0.5; d.push(b.x, b.top + 8, b.x + (p ? b.w * 0.5 : 4), b.top - (p ? 16 : 0), b.x + b.w - (p ? b.w * 0.5 : 4), b.top - (p ? 16 : 0), b.x + b.w, b.top + 8); if (R() < 0.5) { const cx = b.x + R() * b.w; d.push(b.x + b.w, b.top + 8); } } }
    d.push(1210, this.base, -10, this.base); gradFill(g, d, 300, this.base, [[0, mixc('#2a2e5e', '#8a6a9c', k)], [1, c]], 0.9, 0.4); stroke(g, [d.slice(2, -4)], { w: 0.8, a: 0.3, double: false, halo: 0 });
    g.fillStyle = mixc('#6a5a6a', '#ffd08a', k); for (const b of this.far) for (let i = 0; i < 2; i++) { if (R() < 0.5) continue; g.globalAlpha = 0.5; g.fillRect(b.x + R() * b.w, b.top + 14 + R() * 60, 2.4, 3.4); } g.globalAlpha = 1;
  }
  // ----- dessin -----
  drawBack(ctx, S, v = view(), o = {}) {
    const ver = verOf(); const far = sprite(`far${this.seed}`, -10, 260, 1220, this.base + 6 - 260, ver, (g) => this.paintFar(g)); const mid = sprite(`mid${this.seed}`, -10, 290, 1430, this.base + 6 - 290, ver, (g) => this.paintMid(g));
    for (const [s, k, P] of o.mid === false ? [[far, 0.2, 1200]] : [[far, 0.2, 1200], [mid, 0.5, 1400]]) { const off = mod(S * k - v.x0, P); for (let o = v.x0 - off; o < v.x1 + 20; o += P) blit(ctx, s, o); }
  }
  each(list, S, v, k, P, fn, pad = 120) { const off = mod(S * k, P); for (const base of [-P, 0, P]) { const o = base - off; for (const it of list) { const x = it.x + o; if (x > v.x1 + pad || x + (it.w || 0) < v.x0 - pad) continue; fn(it, o); } } }
  nearSprite(b, ver = verOf()) { const pad = 30; return sprite(`b${this.seed}_${b.seed}`, b.x - pad, b.top - 140, b.w + pad * 2, this.base - b.top + 160, ver, (g) => this.paint(g, b)); }
  /** À appeler à chaque image pendant un fondu : peint au plus une toile manquante (évite l'à-coup à l'apparition). */
  prewarm(S = 0, v = { x0: -200, x1: 600 }) {
    if (!sprites.has(`far${this.seed}`) || !sprites.has(`mid${this.seed}`)) { this.drawBack(document.createElement('canvas').getContext('2d'), S, view()); return false; }
    let todo = null; this.each(this.near, S, v, 1, this.period, (b) => { if (!todo && !sprites.has(`b${this.seed}_${b.seed}`)) todo = b; }, 40);
    if (todo) { sprite.lastBuild = -1; this.nearSprite(todo); return false; } return true;
  }
  drawNear(ctx, S, v = view()) {
    const ver = verOf();
    this.each(this.near, S, v, 1, this.period, (b, o) => { const s = this.nearSprite(b, ver); blit(ctx, s, o);
      // le contour vibre encore (le reste est figé dans la toile)
      ctx.save(); ctx.translate(o, 0); stroke(ctx, [[b.x, this.base, b.x, b.top, b.x + b.w, b.top, b.x + b.w, this.base]], { w: 1.5, seed: b.seed, double: false, a: 0.8 }); ctx.restore();
      // un filet de fumée, à peine, au-dessus d'une cheminée sur deux
      if (b.seed % 2) { const cx = b.chim[0] + o + 10; const top = b.top - (b.roof === 'flat' ? 44 : 70); const sm = []; for (let i = 0; i <= 10; i++) { const u = i / 10; sm.push(cx + Math.sin(u * 5 - G.t * 0.8 + b.seed) * 5 * u + u * 16, top - u * 46); } stroke(ctx, [sm], { w: 2.2, a: 0.14, color: mixc('#8a8aa8', '#f4e2e6', lifeK()), double: false, halo: 1.4, seed: b.seed }); }
    }, 40);
  }
  /** Le reflet des façades sur la chaussée mouillée (y0..y1), écrasé et ondulant, en bandes. */
  drawReflection(ctx, S, v = view(), y0 = 732, y1 = v.y1, a = 0.2) {
    const ver = verOf(); const bands = 7; const hB = (y1 - y0) / bands; const t = G.t;
    for (let i = 0; i < bands; i++) { const by = y0 + i * hB; const dx = Math.sin(t * 1.3 + i * 1.7) * (1 + i * 0.6);
      ctx.save(); ctx.beginPath(); ctx.rect(v.x0 - 10, by, v.x1 - v.x0 + 20, hB + 0.5); ctx.clip(); ctx.globalAlpha = a * (1 - i / bands * 0.7); ctx.translate(dx, y0 + 4); ctx.scale(1, -0.42); ctx.translate(0, -this.base);
      this.each(this.near, S, v, 1, this.period, (b, o) => { const sp = sprites.get(`b${this.seed}_${b.seed}`); if (sp) blit(ctx, sp, o); }, 40); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  drawProps(ctx, S, v = view(), y = this.base + 12) {
    this.each(this.props, S, v, 1, this.period, (p, o) => { const x = p.x + o;
      if (p.kind === 'tree') { const tp = wobRect(x - 16, y - 6, 32, 6, seeded(p.seed), 0.3, 0.2); fill(ctx, [tp], '#1a1838', 1, p.seed, 0.4); stroke(ctx, [tp], { w: 1, double: false, seed: p.seed }); drawTree(ctx, x, y - 6, 1.05, p.seed, G.t, { blossom: p.blossom }); }
      else if (p.kind === 'lamp') drawLamp(ctx, x, y, 1, p.seed);
      else if (p.kind === 'pot') { const R = seeded(p.seed); this.pot(ctx, x, y, R, lifeK()); }
      else { const bp = `M${N(x - 4)} ${y} L${N(x - 4)} ${y - 26} Q${N(x)} ${y - 32} ${N(x + 4)} ${y - 26} L${N(x + 4)} ${y} Z`; fill(ctx, bp, '#1a1838', 1, p.seed, 0.4); stroke(ctx, bp, { w: 1.1, double: false, seed: p.seed }); }
    }, 160);
  }
  drawFront(ctx, S, v = view(), o = {}) {
    const P = this.period * 1.35; this.each(this.front, S, v, 1.35, P, (f, off) => { const x = f.x + off; if (f.kind === 'bush') drawBush(ctx, x, v.y1 + 18, 1.1, f.seed, G.t); else if (o.branches !== false) drawBlossomBranch(ctx, x - 40, v.y0 - 6, 1.25, 1, G.t, f.seed); }, 160);
  }
  lights(S, v = view()) { const out = []; this.each(this.near, S, v, 1, this.period, (b, o) => { for (const W of b.wins) if (W.lit) out.push({ x: W.x + W.w / 2 + o, h: 38, a: 0.7 }); if (b.shop) out.push({ x: b.x + b.w * 0.4 + o, h: 34, a: 1.2 }); for (const [lx] of b.lamps) out.push({ x: lx + o, h: 40, a: 0.8 }); }); this.each(this.props, S, v, 1, this.period, (p, o) => { if (p.kind === 'lamp') out.push({ x: p.x + o, h: 42, a: 1 }); }); return out; }
  light(ctx, S, v = view(), a = 1) {
    const k = lifeK(); const t = G.t;
    this.each(this.near, S, v, 1, this.period, (b, o) => {
      for (const W of b.wins) if (W.lit) glow(ctx, W.x + W.w / 2 + o, W.y + W.h / 2, 26, 36, (0.08 + 0.1 * k) * a * (0.9 + 0.1 * Math.sin(t * 0.7 + W.x)));
      for (const [lx, ly] of b.lamps) { glow(ctx, lx + o, ly - 4, 40, 40, 0.22 * a * (0.5 + 0.5 * k)); glow(ctx, lx + o, ly - 4, 8, 46, 0.6 * a); }
      if (b.shop) { const x = b.x + 6 + o, w = b.w - 12; glow(ctx, x + w * 0.4, this.base - 40, 70, 34, (0.12 + 0.12 * k) * a); const g = ctx.createLinearGradient(0, this.base, 0, this.base + 70); g.addColorStop(0, `hsla(36,90%,66%,${0.12 * a * (0.4 + 0.6 * k)})`); g.addColorStop(1, 'hsla(36,90%,60%,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x, this.base, w, 70); }
      for (let i = 0; i < b.bulbs.length; i++) { const [bx, by] = b.bulbs[i]; const tw = 0.75 + 0.25 * Math.sin(t * 2.2 + i * 1.7); glow(ctx, bx + o, by + 2.5, 9, [44, 36, 30, 20][i % 4], 0.55 * tw * a * (0.4 + 0.6 * k)); glow(ctx, bx + o, by + 2.5, 22, 40, 0.07 * tw * a); }
    });
    this.each(this.props, S, v, 1, this.period, (p, o) => { if (p.kind === 'lamp') lampLight(ctx, p.x + o, this.base + 12, 1, t, a); }, 200);
  }
}
function i2(a, b) { return a; }

// =====================================================================================================================
// ---------- Le parc ----------
const PARK = { trees: [{ x: 40, s: 1.25, seed: 201, blossom: 1 }, { x: 330, s: 0.9, seed: 202, blossom: 0 }, { x: 1010, s: 1.2, seed: 203, blossom: 1 }, { x: 1300, s: 1, seed: 204, blossom: 0 }], bushes: [{ x: 250, seed: 211, s: 0.6 }, { x: 880, seed: 212, s: 0.7 }, { x: 1180, seed: 213, s: 0.55 }] };
let parkState = null;
function park() { if (parkState) return parkState; const R = seeded(77); parkState = {
  tufts: Array.from({ length: 90 }, () => ({ x: R() * 1700 - 250, y: 0.02 + R() * 0.98, s: 0.6 + R() * 0.8 })), flowers: Array.from({ length: 46 }, () => ({ x: R() * 1700 - 250, y: R(), h: [348, 44, 204, 290, 22, 0][Math.floor(R() * 6)], s: 0.7 + R() * 0.6 })),
  clouds: new Clouds([{ x: 40, y: 150, w: 220, h: 34, v: 4, seed: 3, a: 0.55 }, { x: 420, y: 250, w: 160, h: 24, v: 6, seed: 5, a: 0.5 }, { x: 760, y: 110, w: 260, h: 40, v: 3, seed: 8, a: 0.5 }]),
  far: new Street({ seed: 33, base: 560, period: 1600, shops: [] }), petals: new Petals(22, { area: [-200, 60, 1500, 900], wind: 18 }), birds: new Birds({ y: [90, 300] }),
  flies: Array.from({ length: 3 }, (_, i) => ({ x: 200 + i * 300, y: 640, ph: R() * TAU, h: [44, 330, 200][i] })) }; return parkState; }
/** Le parc, l'après-midi. v : vue ; o.ground (y du sol où marchent personnages et chien, 700 par défaut). */
export function drawPark(ctx, v = view(), t = G.t, o = {}) {
  const P = park(); const k = lifeK(); const PG = o.ground ?? 700; const HZ = 556; const cx = G.cam.x;
  skyGrad(ctx, v.y0 - 10, HZ + 4, 'noon', v); faintStars(ctx, v, 200, t, 12, 9, 0.35); P.clouds.draw(ctx, t, 'morning', v); P.birds.update(G.dt || 0.016, v); P.birds.draw(ctx);
  // la ville au loin, derrière les arbres (parallaxe)
  ctx.save(); ctx.translate(cx * 0.55 - 90, 556); ctx.scale(0.8, 0.8); ctx.translate(0, -560); P.far.drawBack(ctx, cx * 0.4, { x0: (v.x0 - cx * 0.55 + 90) / 0.8, x1: (v.x1 - cx * 0.55 + 90) / 0.8, y0: v.y0, y1: v.y1 }, { mid: false }); ctx.restore();
  // une rangée d'arbres ronds au loin
  ctx.save(); ctx.translate(cx * 0.35 - 60, 0); const R = seeded(5); const fc = mixc('#1c2850', '#2e4c5c', k * (0.5 + 0.5 * ck('sauge'))); for (let x = -400; x < 1500; x += 46) { const r = 30 + seeded(x + 999)() * 22; const bp = blob(x, HZ - r * 0.5, r, r * 0.7, (x / 46) | 0, 0.12, 20); fill(ctx, [bp], fc, 1, 3, 0.4); stroke(ctx, [bp], { w: 0.9, a: 0.35, double: false, halo: 0 }); } ctx.restore();
  // la pelouse, ses bandes de tonte, l'allée
  const g = ctx.createLinearGradient(0, HZ, 0, v.y1); g.addColorStop(0, mixc('#22305a', '#3a6266', k)); g.addColorStop(0.35, mixc('#1c2a52', '#2c4e5a', k)); g.addColorStop(1, mixc('#121a40', '#1a2c48', k)); ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, HZ, v.x1 - v.x0 + 40, v.y1 - HZ);
  ctx.globalAlpha = 0.03 + 0.02 * k; ctx.fillStyle = '#e8f0d8'; for (let x = -400; x < 1700; x += 120) { ctx.beginPath(); ctx.moveTo(x, HZ); ctx.lineTo(x + 50, HZ); ctx.lineTo(x + 50 + 240, v.y1); ctx.lineTo(x + 240, v.y1); ctx.fill(); } ctx.globalAlpha = 1;
  stroke(ctx, `M${N(v.x0 - 20)} ${HZ} L${N(v.x1 + 20)} ${HZ}`, { w: 1.1, a: 0.45, double: false });
  const al = 'M-400 790 Q200 700 1700 740 L1700 790 Q200 760 -400 850 Z'; fill(ctx, al, mixc('#2e2a5a', '#8a7a8a', k), 0.55, 502, 0.5); stroke(ctx, 'M-400 790 Q200 700 1700 740 M-400 850 Q200 760 1700 790', { w: 1, a: 0.45, double: false });
  // le kiosque à musique, au fond
  { const x = 640, y = 600; ctx.save(); ctx.translate(-cx * 0.12, 0); const roof = `M${x - 56} ${y - 70} Q${x} ${y - 112} ${x + 56} ${y - 70} Z`; fill(ctx, roof, mixc('#24264c', '#4a5a8a', k), 1, 520, 0.5); stroke(ctx, roof, { w: 1.2, a: 0.7, double: false });
    stroke(ctx, `M${x} ${y - 106} L${x} ${y - 118} M${x - 46} ${y - 70} L${x - 46} ${y - 12} M${x - 16} ${y - 70} L${x - 16} ${y - 12} M${x + 16} ${y - 70} L${x + 16} ${y - 12} M${x + 46} ${y - 70} L${x + 46} ${y - 12}`, { w: 1, a: 0.6, double: false });
    const base = `M${x - 56} ${y - 12} L${x + 56} ${y - 12} L${x + 52} ${y} L${x - 52} ${y} Z`; fill(ctx, base, mixc('#24264c', '#5a4a6a', k), 1, 521, 0.5); stroke(ctx, base, { w: 1.1, a: 0.6, double: false });
    const gar = []; for (let i = 0; i <= 20; i++) { const u = i / 20; gar.push(x - 52 + u * 104, y - 68 + Math.sin(mod(u * 3, 1) * Math.PI) * 7); } stroke(ctx, [gar], { w: 0.6, a: 0.5, double: false, halo: 0 }); ctx.restore(); }
  // grands arbres, massifs, banc, réverbère
  for (const tr of PARK.trees) if (tr.x > v.x0 - 200 && tr.x < v.x1 + 200) drawTree(ctx, tr.x, PG, tr.s, tr.seed, t, { blossom: tr.blossom });
  for (const b of PARK.bushes) if (b.x > v.x0 - 120 && b.x < v.x1 + 120) drawBush(ctx, b.x, PG - 40, b.s, b.seed, t);
  { const bx = 520; const bench = `M${bx} 640 L${bx + 120} 640 L${bx + 120} 650 L${bx} 650 Z M${bx + 8} 650 L${bx + 8} 690 M${bx + 112} 650 L${bx + 112} 690 M${bx} 606 L${bx + 120} 606 L${bx + 120} 614 L${bx} 614 Z M${bx} 620 L${bx + 120} 620 L${bx + 120} 628 L${bx} 628 Z M${bx + 10} 614 L${bx + 10} 640 M${bx + 110} 614 L${bx + 110} 640`; fill(ctx, bench, mixc('#24204a', '#7a5a4a', k), 1, 508, 0.5); stroke(ctx, bench, { w: 1.3, seed: 508, double: false }); }
  drawLamp(ctx, 770, PG, 1.1, 509);
  // massif de fleurs ovale
  { const fx = 420, fy = 760; const bp = blob(fx, fy, 70, 16, 4, 0.06, 26); fill(ctx, [bp], mixc('#1a2244', '#3a3a52', k), 1, 530, 0.6); stroke(ctx, [bp], { w: 1, a: 0.5, double: false }); const Rf = seeded(31); for (let i = 0; i < 30; i++) { const a = Rf() * TAU, d = Math.sqrt(Rf()); ctx.globalAlpha = 0.5 + 0.5 * k; ctx.fillStyle = mixc('#4a4060', ['#f08aa0', '#f7d27a', '#fff2e2', '#e05a6a', '#c9a6f0'][(Rf() * 5) | 0], k); ctx.beginPath(); ctx.arc(fx + Math.cos(a) * d * 62, fy - 4 + Math.sin(a) * d * 10, 2.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  // herbes et fleurs qui ondulent
  let tf = ''; for (const tu of P.tufts) { if (tu.x < v.x0 - 20 || tu.x > v.x1 + 20) continue; const ty = lerp(PG - 50, v.y1 - 10, tu.y); const sw = Math.sin(t * 1.4 + tu.x * 0.02) * 2; tf += `M${N(tu.x - 4 * tu.s)} ${N(ty)} q${N(sw)} ${N(-8 * tu.s)} ${N(-2 * tu.s + sw)} ${N(-12 * tu.s)} M${N(tu.x)} ${N(ty)} q${N(sw)} ${N(-10 * tu.s)} ${N(2 * tu.s + sw)} ${N(-16 * tu.s)} M${N(tu.x + 4 * tu.s)} ${N(ty)} q${N(sw)} ${N(-7 * tu.s)} ${N(5 * tu.s + sw)} ${N(-10 * tu.s)} `; }
  ctx.save(); stroke(ctx, tf, { w: 1, a: 0.5, double: false, halo: 0.4 }); ctx.restore();
  for (const f of P.flowers) { if (f.x < v.x0 - 20 || f.x > v.x1 + 20) continue; const fy = lerp(PG - 40, v.y1 - 10, f.y); const sw = Math.sin(t * 1.3 + f.x * 0.03) * 1.5; ctx.fillStyle = `hsl(${f.h},${N(30 + 50 * k)}%,${N(66 + 10 * k)}%)`; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t * 0.2; ctx.beginPath(); ctx.arc(f.x + sw + Math.cos(a) * 3.4 * f.s, fy - 8 * f.s + Math.sin(a) * 3.4 * f.s, 2.4 * f.s, 0, TAU); ctx.fill(); } ctx.fillStyle = '#f6e2a6'; ctx.beginPath(); ctx.arc(f.x + sw, fy - 8 * f.s, 1.6 * f.s, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.globalAlpha = 0.4; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(f.x, fy); ctx.lineTo(f.x + sw, fy - 6 * f.s); ctx.stroke(); ctx.globalAlpha = 1; }
  // papillons
  for (const b of P.flies) { b.ph += (G.dt || 0.016) * 9; b.x += Math.sin(t * 0.4 + b.h) * 0.5; const x = b.x + Math.sin(t * 0.7 + b.h) * 40, y = b.y + Math.sin(t * 1.1 + b.h) * 30 - 40; const f = Math.abs(Math.sin(b.ph)); ctx.fillStyle = `hsl(${b.h},70%,${N(70 + 10 * k)}%)`; ctx.globalAlpha = 0.85; for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sd * 3.5 * f, y, 3.6 * f + 0.6, 4.4, sd * 0.4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  P.petals.update(G.dt || 0.016, 0); P.petals.draw(ctx, 0.9);
}
/** Les lumières du parc (passe 'lighter'). */
export function parkLight(ctx, v = view(), t = G.t, o = {}) {
  const k = lifeK(); const PG = o.ground ?? 700; glow(ctx, 300, 150, 280, 44, 0.16 + 0.06 * k); glow(ctx, 300, 150, 60, 48, 0.45);
  const g = ctx.createLinearGradient(0, 420, 0, 600); g.addColorStop(0, 'hsla(34,90%,70%,0)'); g.addColorStop(1, `hsla(34,90%,70%,${0.06 + 0.06 * k})`); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, 420, v.x1 - v.x0 + 40, 180);
  lampLight(ctx, 770, PG, 1.1, t, 0.6); for (let i = 0; i <= 10; i++) { const x = 640 - G.cam.x * 0.12 - 52 + i * 10.4; glow(ctx, x, 600 - 66, 6, 44, 0.4 * (0.7 + 0.3 * Math.sin(t * 2 + i))); }
}

// ---------- La ville la nuit, vue du toit ----------
let cityState = null;
function city() {
  if (cityState) return cityState; const R = seeded(23);
  const row = (yb, h0, h1, wmin, wmax, x0 = -320, x1 = 1320) => { const out = []; let x = x0; while (x < x1) { const w = wmin + R() * (wmax - wmin); const h = h0 + R() * (h1 - h0); const roof = R() < 0.45 ? 'pitched' : R() < 0.6 ? 'mansard' : 'flat'; out.push({ x, w, h, top: yb - h, roof, ch: R() < 0.7 ? 1 + (R() < 0.4 ? 1 : 0) : 0, seed: (R() * 1000) | 0, yb }); x += w + (R() < 0.15 ? 6 : -2); } return out; };
  cityState = { far: row(604, 26, 96, 22, 46), mid: row(624, 36, 92, 40, 78), tower: { x: 520, h: 210 }, dome: { x: -120, r: 46 }, wins: [], R };
  for (const [list, cw, rh] of [[cityState.far, 11, 15], [cityState.mid, 15, 19]]) for (const b of list) { const cols = Math.max(1, Math.floor((b.w - 6) / cw)), rows = Math.max(1, Math.floor((b.h - 10) / rh)); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const q = R(); cityState.wins.push({ x: b.x + 5 + c * cw + (R() - 0.5), y: b.top + 7 + r * rh, w: cw * 0.36, h: rh * 0.42, q, far: list === cityState.far, ph: R() * TAU }); } }
  return cityState;
}
function paintCity(g) {
  const C = city(); const k = lifeK(); const R = seeded(29);
  // la tour au loin, un dôme
  { const x = C.tower.x, y = 606; const d = wob([[x - 18, y], [x - 6, y - C.tower.h * 0.6], [x - 2, y - C.tower.h], [x + 2, y - C.tower.h], [x + 6, y - C.tower.h * 0.6], [x + 18, y]], R, 0.4, 0.4); fill(g, [d], '#0e1036', 1, 31, 0.4); stroke(g, [d], { w: 0.8, a: 0.3, double: false, halo: 0 }); stroke(g, [[x - 14, y - 40, x + 14, y - 40], [x - 9, y - 90, x + 9, y - 90]], { w: 0.6, a: 0.25, double: false, halo: 0 }); }
  { const x = C.dome.x, y = 592; const d = [x - 50, 612, x - 46, y]; for (let i = 0; i <= 14; i++) { const a = Math.PI + (i / 14) * Math.PI; d.push(x + Math.cos(a) * 46, y + Math.sin(a) * 52); } d.push(x + 50, 612); fill(g, [d], '#10123c', 1, 32, 0.4); stroke(g, [d, [x, y - 52, x, y - 70]], { w: 0.8, a: 0.3, double: false, halo: 0 }); }
  for (const [row, col, la] of [[C.far, mixc('#0c0e32', '#14143c', k), 0.45], [C.mid, mixc('#11133a', '#1c1a4a', k), 0.7]]) for (const b of row) {
    const rh = b.roof === 'flat' ? 3 : b.roof === 'mansard' ? 14 : 12; const yb = b.yb + 26;
    for (let i = 0; i < b.ch; i++) { const cx = b.x + 6 + R() * (b.w - 16); const cp = wobRect(cx, b.top - rh - 12, 7, 14, R, 0.3, 0.2); fill(g, [cp], col, 1, 3, 0.3); stroke(g, [cp, [cx + 1.5, b.top - rh - 12, cx + 1.5, b.top - rh - 16], [cx + 5, b.top - rh - 12, cx + 5, b.top - rh - 15]], { w: 0.7, a: la * 0.7, double: false, halo: 0 }); }
    const poly = b.roof === 'flat' ? wob([[b.x, yb], [b.x, b.top - rh], [b.x + b.w, b.top - rh], [b.x + b.w, yb]], R, 0.5, 0.4) : wob([[b.x, yb], [b.x, b.top], [b.x + (b.roof === 'mansard' ? 5 : b.w * 0.3), b.top - rh], [b.x + b.w - (b.roof === 'mansard' ? 5 : b.w * 0.3), b.top - rh], [b.x + b.w, b.top], [b.x + b.w, yb]], R, 0.5, 0.4);
    fill(g, [poly], col, 1, b.seed, 0.45); stroke(g, [poly.slice(2, -2)], { w: 0.9, a: la * 0.6, double: false, halo: 0.4, seed: b.seed });
    if (b.roof === 'mansard' && b.w > 30) for (let dx = b.x + 8; dx < b.x + b.w - 10; dx += 14) { g.fillStyle = R() < 0.3 ? mixc('#7a6a5a', '#ffcf86', k) : '#0a0c2c'; g.globalAlpha = la; g.fillRect(dx, b.top - rh + 4, 4, 6); } g.globalAlpha = 1;
  }
  // les fenêtres éteintes (bleu nuit) et celles qui restent allumées
  for (const w of C.wins) { if (w.q > 0.42) { g.globalAlpha = w.far ? 0.35 : 0.5; g.fillStyle = '#080a26'; g.fillRect(w.x, w.y, w.w, w.h); } else if (w.q > 0.12) { g.globalAlpha = (w.far ? 0.5 : 0.8) * (0.7 + 0.3 * k); g.fillStyle = w.q < 0.16 ? '#a8c8ff' : w.q < 0.3 ? mixc('#b89a6a', '#ffcf86', k) : mixc('#a08a6a', '#f5b070', k); g.fillRect(w.x, w.y, w.w, w.h); } } g.globalAlpha = 1;
  // un jardin sur un toit voisin
  { const x = 420, y = 612; for (let i = 0; i < 5; i++) { const bp = blob(x + 8 + i * 18, y - 6, 9, 8, i, 0.22, 16); fill(g, [bp], mixc('#121838', '#1c3644', k), 1, 4, 0.4); } stroke(g, [[x - 4, y, x + 96, y]], { w: 1, a: 0.5, double: false }); }
}
/** Les toits de la ville sous le toit où l'on est allongé : horizon vers y 600, notre toit commence à 640. Peint une fois. */
export function drawCityNight(ctx, v = view(), t = G.t, o = {}) {
  const C = city(); const k = lifeK(); const sp = sprite('cityNight', -330, 380, 1660, 280, verOf(), paintCity); ctx.drawImage(sp.cv, sp.x0, sp.y0, sp.w, sp.h);
  // quelques fenêtres qui s'allument ou s'éteignent doucement
  for (let i = 0; i < C.wins.length; i += 7) { const w = C.wins[i]; if (w.x < v.x0 - 10 || w.x > v.x1 + 10) continue; const on = Math.sin(t * 0.25 + w.ph) ; if (on < 0.6) continue; ctx.globalAlpha = (on - 0.6) * 2 * (w.far ? 0.5 : 0.85); ctx.fillStyle = mixc('#c0a070', '#ffd28a', k); ctx.fillRect(w.x, w.y, w.w, w.h); } ctx.globalAlpha = 1;
  // brume dorée de la ville
  const yb = o.edge ?? 640; const hz = ctx.createLinearGradient(0, 520, 0, yb); hz.addColorStop(0, 'rgba(255,190,120,0)'); hz.addColorStop(1, `rgba(255,190,130,${N(0.06 + 0.06 * k)})`); ctx.fillStyle = hz; ctx.fillRect(v.x0 - 20, 520, v.x1 - v.x0 + 40, yb - 520);
}
export function cityNightLight(ctx, v = view(), t = G.t, o = {}) {
  const C = city(); const k = lifeK(); for (let x = Math.floor((v.x0 - 60) / 90) * 90; x < v.x1 + 60; x += 90) glow(ctx, x + 45, 614, 80, 34, 0.05 + 0.03 * k);
  for (let i = 0; i < C.wins.length; i += 5) { const w = C.wins[i]; if (w.q > 0.3 || w.q < 0.16 || w.x < v.x0 || w.x > v.x1) continue; glow(ctx, w.x + w.w / 2, w.y + w.h / 2, 7, 38, 0.18); }
  const bl = Math.sin(t * 2.2) > 0.3 ? 1 : 0.3; glow(ctx, C.tower.x, 606 - C.tower.h - 2, 10, 0, 0.6 * bl); glow(ctx, C.tower.x, 606 - C.tower.h - 2, 3, 6, 0.9 * bl);
  for (let i = 0; i <= 8; i++) { const x = 424 + i * 10; glow(ctx, x, 603 + Math.sin(i) * 2, 6, [44, 330, 200, 30][i % 4], 0.45 * (0.7 + 0.3 * Math.sin(t * 2 + i))); }
}

let sunsetState = null;
function sunset() { if (sunsetState) return sunsetState; const R = seeded(41); const row = []; let x = -260; while (x < 700) { const w = 30 + R() * 60; row.push({ x, w, h: 30 + R() * 80, p: R() < 0.5, ch: R() < 0.6, lit: R() }); x += w; }
  sunsetState = { row, clouds: new Clouds([{ x: 30, y: 200, w: 240, h: 30, v: 3, seed: 12, a: 0.6 }, { x: 380, y: 320, w: 180, h: 22, v: 5, seed: 13, a: 0.55 }, { x: 700, y: 120, w: 260, h: 34, v: 2.5, seed: 14, a: 0.5 }, { x: 980, y: 420, w: 140, h: 16, v: 4, seed: 15, a: 0.6 }]), birds: new Birds({ y: [180, 420], every: [5, 11] }), petals: new Petals(10, { area: [-100, 300, 520, 900], wind: 14 }) }; return sunsetState; }
/** Le couchant : ciel, nuages roses, soleil bas (330, 600), les toits en ombre chinoise, et un balcon fleuri en bas (y > 690). */
export function drawSunsetCity(ctx, v = view(), t = G.t, o = {}) {
  const S = sunset(); const k = lifeK(); const HZ = o.horizon ?? 640;
  skyGrad(ctx, v.y0 - 10, HZ, 'sunset', v); faintStars(ctx, v, 260, t, 22, 4, 0.5);
  // le disque du soleil, à moitié couché
  const sg = ctx.createRadialGradient(330, 600, 4, 330, 600, 46); sg.addColorStop(0, '#fff2c8'); sg.addColorStop(0.5, mixc('#c89a8a', '#ffd08a', k)); sg.addColorStop(1, 'rgba(255,200,140,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(330, 600, 46, 0, TAU); ctx.fill();
  S.clouds.draw(ctx, t, 'sunset', v); S.birds.update(G.dt || 0.016, v); S.birds.draw(ctx);
  // les toits en contre-jour (mansardes, pignons, cheminées), des fenêtres qui s'allument
  if (!S.poly || S.hz !== HZ) { const R = seeded(43); const pts = [[-300, HZ + 10]]; for (const b of S.row) { const top = HZ - 40 - b.h * 0.6; pts.push([b.x, top + 6]); if (b.p) pts.push([b.x + b.w * 0.5, top - 14]); else { pts.push([b.x + 3, top - 4]); pts.push([b.x + b.w - 3, top - 4]); } pts.push([b.x + b.w, top + 6]); } pts.push([720, HZ + 10]); S.poly = wob(pts, R, 0.6, 0.5); S.poly.splice(-((S.poly.length - 2) % 2), 0); S.hz = HZ;
    S.ch = S.row.filter((b) => b.ch).map((b) => { const top = HZ - 40 - b.h * 0.6 - (b.p ? 0 : 4); const cx = b.x + b.w * 0.3; return wobRect(cx, top - 14, 7, 16, R, 0.3, 0.2); }); }
  fill(ctx, [S.poly], mixc('#1c1c46', '#2c2456', k), 1, 610, 0.5); for (const c of S.ch) fill(ctx, [c], mixc('#1c1c46', '#2c2456', k), 1, 611, 0.3);
  stroke(ctx, [S.poly.slice(2, -4), ...S.ch], { w: 1, a: 0.42, double: false, seed: 610, color: mixc('#d8b8a0', '#ffd8a8', k) });
  for (const b of S.row) { const top = HZ - 40 - b.h * 0.6; if (b.lit < 0.5) { ctx.globalAlpha = 0.6 * (0.5 + 0.5 * k); ctx.fillStyle = '#ffcf86'; ctx.fillRect(b.x + b.w * 0.5, top + 14, 4, 6); if (b.lit < 0.25) ctx.fillRect(b.x + b.w * 0.2, top + 26, 4, 6); ctx.globalAlpha = 1; } }
  const gr = ctx.createLinearGradient(0, HZ, 0, v.y1); gr.addColorStop(0, mixc('#1a1c44', '#2a2250', k)); gr.addColorStop(1, '#0e1232'); ctx.fillStyle = gr; ctx.fillRect(v.x0 - 30, HZ, v.x1 - v.x0 + 60, v.y1 - HZ);
  // le balcon : garde-corps en fer forgé, jardinières, un pot de géraniums, une guirlande
  const by = o.balcony ?? 720; stroke(ctx, `M${N(v.x0 - 30)} ${by} L${N(v.x1 + 30)} ${by} M${N(v.x0 - 30)} ${by + 60} L${N(v.x1 + 30)} ${by + 60}`, { w: 1.6, seed: 620 });
  let rail = ''; for (let x = Math.floor(v.x0 / 14) * 14; x < v.x1 + 14; x += 14) rail += `M${x} ${by} L${x} ${by + 60} `; stroke(ctx, rail, { w: 0.9, a: 0.55, double: false, halo: 0.3 });
  let curls = ''; for (let x = Math.floor(v.x0 / 56) * 56; x < v.x1 + 56; x += 56) curls += `M${x + 14} ${by + 30} q7 -10 14 0 q-7 10 -14 0 M${x + 28} ${by + 30} q7 -10 14 0 q-7 10 -14 0 `; stroke(ctx, curls, { w: 0.9, a: 0.5, double: false, halo: 0 });
  for (const [px, s, sd] of [[30, 1, 701], [372, 0.9, 702]]) drawBush(ctx, px, by + 4, 0.5 * s, sd, t);
  S.petals.update(G.dt || 0.016, 0); S.petals.draw(ctx, 0.7);
}
export function sunsetCityLight(ctx, v = view(), t = G.t, o = {}) {
  const k = lifeK(); glow(ctx, 330, 600, 300, 28, 0.22 + 0.06 * k); glow(ctx, 330, 600, 80, 36, 0.5); glow(ctx, 200, 640, 400, 20, 0.08);
  const S = sunset(); const HZ = o.horizon ?? 640; for (const b of S.row) if (b.lit < 0.5) glow(ctx, b.x + b.w * 0.5 + 2, HZ - 40 - b.h * 0.6 + 17, 10, 40, 0.3 * (0.5 + 0.5 * k));
}
