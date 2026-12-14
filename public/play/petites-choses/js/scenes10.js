// Troisième partie, fin provisoire. « Pieds nus » : à la campagne, on enlève ses bottes, on marche dans l'herbe (des
// fleurs naissent sous chaque pas), on s'allonge, et les nuages redeviennent une baleine, un dragon, une fusée.
// « Le soir » : un ciel tout gris qu'on peint du bout du doigt, une photo instantanée, et un coup de fil à sa mère.
import { G, SAVE, sleep, until, camTo, camSet, view, warmTo, toScreen } from './engine.js';
import { stroke, fill, blob, handText, INK, ink, path, grain } from './ink.js';
import { glow, burst, chestLight, hsl, shafts } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp } from './ui.js';
import { Hero, POSES } from './hero.js';
import { pal } from './mood.js';
import { GOM } from './sticker.js';
import { gather } from './scenes3.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, smooth, noise2 } from './util.js';

const PI = Math.PI; const N = (v) => +v.toFixed(1);
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const MORPH = 2.6; /* l'animal apparaît dans le nuage : durée de la métamorphose (s) */
const backOut = (u) => { u = clamp(u, 0, 1); const c = 1.7; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
function skyGrad(ctx, y0, y1, stops) { const v = view(); const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([u, c]) => g.addColorStop(u, c)); ctx.fillStyle = g; ctx.fillRect(v.x0 - 30, y0, v.x1 - v.x0 + 60, y1 - y0); }
const rgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join(',')})`;
async function tween(fn, dur) { const t0 = G.t; await until(() => { const u = clamp((G.t - t0) / dur, 0, 1); fn(easeInOut(u)); return u >= 1; }); }

// ---------- Poses propres à ces scènes ----------
Object.assign(POSES, {
  sitGrass: { ta: -PI / 2 - 0.12, na: 0.14, ht: 0.05, ha: [-26, 4], hb: [-15, 7], fa: [40, 4], fb: [50, 6], look: 0.4, legs: 1, arms: 1 },
  sitReach: { ta: -PI / 2 + 0.42, na: 0.32, ht: 0.08, ha: [34, -4], hb: [44, -2], fa: [40, 4], fb: [50, 6], look: 0.5, legs: 1, arms: 1 },
  run: { ta: -PI / 2 + 0.2, na: -0.08, ht: -0.04, ha: [-6, -16], hb: [16, -20], fa: [-4, 52], fb: [8, 52], look: 0.5, legs: 1, arms: 1 },
  propElbow: { ta: PI + 0.62, na: -0.5, ht: 0.5, ha: [-34, 10], hb: [-22, 12], fa: [38, 6], fb: [48, 4], look: 0.4, legs: 1, arms: 1 },
  grassLie: { ta: PI + 0.06, na: 0.02, ht: 0.55, ha: [-78, -12], hb: [-14, -6], fa: [36, 6], fb: [46, 3], look: 0.7, legs: 1, arms: 1 },
  bench: { ta: -PI / 2 + 0.12, na: 0.1, ht: 0.04, eb: -1, ha: [13, 2], hb: [26, 6], fa: [16, 44], fb: [26, 45], look: 0.5, legs: 1, arms: 1 },
});

// ---------- Gommettes ----------
GOM.nuages.icon = (c) => {
  c.beginPath(); c.moveTo(-0.56, 0.3); c.quadraticCurveTo(-0.74, 0.02, -0.42, -0.04); c.quadraticCurveTo(-0.36, -0.42, -0.02, -0.34); c.quadraticCurveTo(0.24, -0.52, 0.42, -0.18); c.quadraticCurveTo(0.74, -0.12, 0.6, 0.18); c.quadraticCurveTo(0.6, 0.32, 0.42, 0.32); c.closePath(); c.stroke();
  for (const x of [-0.14, 0.14]) { c.beginPath(); c.arc(x, 0.0, 0.05, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(0, 0.06, 0.1, 0.3, PI - 0.3); c.stroke();
  c.beginPath(); c.moveTo(-0.5, 0.56); c.quadraticCurveTo(-0.3, 0.44, -0.1, 0.56); c.moveTo(0.12, 0.6); c.quadraticCurveTo(0.3, 0.48, 0.5, 0.6); c.stroke();
  c.beginPath(); c.moveTo(0.52, -0.56); c.lineTo(0.52, -0.4); c.moveTo(0.44, -0.48); c.lineTo(0.6, -0.48); c.stroke();
};
GOM.couchant.icon = (c) => {
  c.beginPath(); c.arc(0, 0.2, 0.34, PI, TAU); c.stroke();
  for (let i = 0; i < 5; i++) { const a = PI + (i + 0.5) / 5 * PI; c.beginPath(); c.moveTo(Math.cos(a) * 0.46, 0.2 + Math.sin(a) * 0.46); c.lineTo(Math.cos(a) * 0.6, 0.2 + Math.sin(a) * 0.6); c.stroke(); }
  for (const x of [-0.13, 0.13]) { c.beginPath(); c.arc(x, 0.06, 0.06, PI + 0.3, -0.3); c.stroke(); }
  c.beginPath(); c.moveTo(-0.66, 0.24); c.quadraticCurveTo(-0.3, 0.16, 0, 0.22); c.quadraticCurveTo(0.34, 0.16, 0.66, 0.24); c.stroke();
  c.globalAlpha = 0.6; c.beginPath(); c.moveTo(-0.3, 0.4); c.lineTo(0.3, 0.4); c.moveTo(-0.16, 0.54); c.lineTo(0.16, 0.54); c.stroke(); c.globalAlpha = 1;
};

// ---------- Petits éléments vivants partagés ----------
function tuftPoly(out, x, y, s, sw) { out.push([x - 4 * s, y, x - 4 * s + sw * 0.6, y - 7 * s, x - 6 * s + sw, y - 12 * s], [x, y, x + sw * 0.6, y - 9 * s, x + 2 * s + sw, y - 16 * s], [x + 4 * s, y, x + 4 * s + sw * 0.6, y - 6 * s, x + 6 * s + sw, y - 10 * s]); }
/** Fleur des champs : tige, pétales colorés (marguerite, coquelicot, bleuet, bouton d'or…), cœur. g : croissance 0..1. */
function flower(ctx, f, g, t) {
  if (g <= 0.02) return; const s = f.s * g; const sw = Math.sin(t * 1.6 + f.x * 0.05) * 1.6 * g; const tx = f.x + sw, ty = f.y - 10 * s;
  ctx.globalAlpha = 0.75; ctx.strokeStyle = '#8fbf8a'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.quadraticCurveTo(f.x + sw * 0.3, f.y - 5 * s, tx, ty); ctx.stroke();
  const n = f.n; const r = 3.6 * s; ctx.fillStyle = hsl(f.h, f.l, 0.92, f.sat);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + f.rot + t * 0.1; ctx.beginPath(); ctx.ellipse(tx + Math.cos(a) * r * 0.9, ty + Math.sin(a) * r * 0.9 * 0.8, r * 0.75, r * 0.45, a, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.5 * g; ctx.strokeStyle = INK; ctx.lineWidth = 0.6; ctx.stroke(); ctx.globalAlpha = 0.75; }
  ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(tx, ty, r * 0.42, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
}
const KINDS = [{ h: 40, l: 96, sat: 30, n: 8, c: '#f2c14e' }, { h: 4, l: 62, sat: 82, n: 5, c: '#2b1b2e' }, { h: 218, l: 70, sat: 70, n: 6, c: '#f3e6b8' }, { h: 50, l: 68, sat: 90, n: 5, c: '#f8e7a0' }, { h: 300, l: 76, sat: 50, n: 5, c: '#ffe3a0' }, { h: 340, l: 80, sat: 70, n: 6, c: '#f7d9a0' }];
function mkFlower(R, x, y, s = 1) { const k = KINDS[Math.floor(R() * KINDS.length)]; return { x, y, s: s * (0.8 + R() * 0.5), rot: R() * TAU, ...k }; }
function butterfly(ctx, b, t) {
  const f = 0.25 + 0.75 * Math.abs(Math.sin(t * 13 + b.ph)); const x = b.x, y = b.y, s = b.s || 1; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 2 + b.ph) * 0.15);
  ctx.lineWidth = 0.7; ctx.strokeStyle = 'rgba(243,213,169,0.85)';
  for (const sd of [-1, 1]) { ctx.save(); ctx.scale(sd * f, 1); ctx.fillStyle = hsl(b.h, 80, 0.92); ctx.beginPath(); ctx.moveTo(0, -1); ctx.bezierCurveTo(3, -9, 9, -8, 7, -2); ctx.bezierCurveTo(6, 0, 2, 0, 0, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hsl(b.h + 24, 72, 0.88); ctx.beginPath(); ctx.moveTo(0, 0.5); ctx.bezierCurveTo(4, 1, 6, 5, 3, 6); ctx.bezierCurveTo(1, 6, 0, 3, 0, 1); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,250,235,0.8)'; ctx.beginPath(); ctx.arc(4.6, -4, 0.9, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#2b1b2e'; ctx.beginPath(); ctx.ellipse(0, 1, 0.8, 3.4, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(43,27,46,0.8)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(-1, -5, -2.4, -6); ctx.moveTo(0, -2); ctx.quadraticCurveTo(1, -5, 2.4, -6); ctx.stroke(); ctx.restore();
}
function birdV(ctx, x, y, s, ph) { const f = Math.sin(ph) * 4 * s; ctx.beginPath(); ctx.moveTo(x - 7 * s, y - f); ctx.quadraticCurveTo(x - 3 * s, y - 2 * s, x, y); ctx.quadraticCurveTo(x + 3 * s, y - 2 * s, x + 7 * s, y - f); ctx.stroke(); }

// =====================================================================================================================
// ---------- Pieds nus ----------
// =====================================================================================================================
const GY = (x) => 700 - 16 * Math.sin(x * 0.0034 + 0.6) - 8 * Math.sin(x * 0.011 + 1.3);
const START = 150, WALK = 880;
// ---------- Les nuages : du coton dessiné à la main ----------
// Un nuage, c'est un seul contour continu : l'union douce (métaboules) de lobes ronds, extraite par « marching squares »,
// puis lissée. Il est rempli d'un dégradé (le haut doré par le couchant, le ventre lavande rosé), modelé de l'intérieur
// (lumière chaude au sommet de chaque bosse, ombre douce dessous), grainé comme le papier, cerné d'un liseré doré.
// Les nuages immobiles sont peints une seule fois hors écran. Celui qu'on vient de relier se métamorphose : son contour,
// rééchantillonné point à point, glisse vers la silhouette (baleine, dragon, fusée).
// Silhouettes (repère local, ~180 de large) : un seul contour fermé, les points à relier posés dessus, les détails.
const SHAPES = {
  baleine: { d: 'M-76 6 Q-78 -30 -36 -38 Q8 -46 46 -26 Q60 -18 72 -20 Q78 -36 98 -44 Q92 -26 106 -10 Q86 -8 74 -2 Q64 18 38 22 Q-10 30 -50 22 Q-74 18 -76 6 Z',
    dots: [[-76, 6], [-30, -40], [46, -26], [98, -44], [38, 22]], eye: [-52, -10], blush: [-42, -1],
    det: ['M-68 11 Q-36 21 6 16', 'M-60 2 Q-55 6 -50 3', 'M-6 14 Q2 30 18 27 Q8 21 6 12'], pivot: [72, -14] },
  dragon: { d: 'M-90 14 Q-82 -6 -60 -4 L-54 -17 L-46 -4 Q-32 -2 -24 -14 L-18 -27 L-10 -14 Q2 -26 16 -24 L22 -37 L28 -22 Q42 -26 52 -20 L60 -40 L66 -18 Q88 -20 94 -4 Q96 8 82 10 Q70 12 62 6 Q44 22 20 16 Q0 30 -24 20 Q-48 32 -66 22 Q-82 24 -90 14 Z',
    dots: [[-90, 14], [-24, -14], [16, -24], [60, -40], [94, -4]], eye: [76, -8], blush: [82, 2],
    wing: 'M0 -18 Q4 -62 46 -62 Q38 -52 42 -42 Q30 -44 28 -34 Q18 -36 18 -22 Z', det: ['M80 3 Q85 6 90 2', 'M-58 12 Q-44 18 -30 12 M-6 14 Q8 20 22 12 M30 10 Q42 14 50 8'], pivot: [10, -20] },
  fusee: { d: 'M0 -78 Q24 -54 22 -12 L22 14 L40 32 L40 42 L20 32 Q0 38 -20 32 L-40 42 L-40 32 L-22 14 L-22 -12 Q-24 -54 0 -78 Z',
    dots: [[0, -78], [22, -12], [40, 42], [-40, 42], [-22, -12]], win: [0, -28, 9], det: ['M-21 4 Q0 8 21 4', 'M-12 -54 Q0 -62 12 -54'] },
};
const NP = 200; // points d'un contour
const flatPoly = (d) => { const p = path(d)[0].slice(); const n = p.length; if (Math.hypot(p[0] - p[n - 2], p[1] - p[n - 1]) < 0.5) p.length = n - 2; return p; };
function resample(p, n) {
  const m = p.length / 2; const L = [0]; let tot = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m; tot += Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); L.push(tot); }
  const out = new Float32Array(n * 2); let k = 0; for (let q = 0; q < n; q++) { const s = (q / n) * tot; while (k < m - 1 && L[k + 1] < s) k++; const j = (k + 1) % m; const u = (s - L[k]) / (L[k + 1] - L[k] || 1); out[q * 2] = lerp(p[k * 2], p[j * 2], u); out[q * 2 + 1] = lerp(p[k * 2 + 1], p[j * 2 + 1], u); }
  return out;
}
function area(p) { let a = 0; const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; a += p[i * 2] * p[j * 2 + 1] - p[j * 2] * p[i * 2 + 1]; } return a / 2; }
function orient(p) { if (area(p) >= 0) return p; const n = p.length / 2; const o = new Float32Array(p.length); for (let i = 0; i < n; i++) { o[i * 2] = p[(n - 1 - i) * 2]; o[i * 2 + 1] = p[(n - 1 - i) * 2 + 1]; } return o; }
/** Fait correspondre le départ de b à celui de a (décalage circulaire qui minimise les distances). */
function align(a, b) { const n = a.length / 2; let best = 0, bd = Infinity; for (let o = 0; o < n; o++) { let d = 0; for (let i = 0; i < n; i += 4) { const j = (i + o) % n; d += (a[i * 2] - b[j * 2]) ** 2 + (a[i * 2 + 1] - b[j * 2 + 1]) ** 2; } if (d < bd) { bd = d; best = o; } }
  const o = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const j = (i + best) % n; o[i * 2] = b[j * 2]; o[i * 2 + 1] = b[j * 2 + 1]; } return o; }
function inside(p, x, y) { let c = false; const n = p.length / 2; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = p[i * 2], yi = p[i * 2 + 1], xj = p[j * 2], yj = p[j * 2 + 1]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
const KR = 1.13; // portée du noyau / rayon du lobe : plus c'est proche de 1, plus les bosses restent marquées
/** Union douce de lobes (noyau à support compact) → contour le plus long, lissé. */
function metaContour(lobes, cell = 2.5) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const l of lobes) { const R = l.r * KR + cell * 2; x0 = Math.min(x0, l.x - R); y0 = Math.min(y0, l.y - R); x1 = Math.max(x1, l.x + R); y1 = Math.max(y1, l.y + R); }
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1; const F = new Float32Array(nx * ny); const thr = (1 - 1 / (KR * KR)) ** 2;
  for (const l of lobes) { const R = l.r * KR, R2 = R * R; const i0 = Math.max(0, Math.floor((l.x - R - x0) / cell)), i1 = Math.min(nx - 1, Math.ceil((l.x + R - x0) / cell)), j0 = Math.max(0, Math.floor((l.y - R - y0) / cell)), j1 = Math.min(ny - 1, Math.ceil((l.y + R - y0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const dx = x0 + i * cell - l.x, dy = y0 + j * cell - l.y; const q = 1 - (dx * dx + dy * dy) / R2; if (q > 0) F[j * nx + i] += q * q; } }
  const adj = new Map(), pt = new Map();
  const P = (key) => { if (pt.has(key)) return; const idx = key >> 1, i = idx % nx, j = (idx / nx) | 0; const a = F[idx]; const v = key & 1; const b = v ? F[idx + nx] : F[idx + 1]; const u = (thr - a) / (b - a); const x = x0 + i * cell, y = y0 + j * cell; pt.set(key, v ? [x, y + u * cell] : [x + u * cell, y]); };
  const link = (a, b) => { P(a); P(b); if (!adj.has(a)) adj.set(a, []); if (!adj.has(b)) adj.set(b, []); adj.get(a).push(b); adj.get(b).push(a); };
  const H = (i, j) => (j * nx + i) * 2, V = (i, j) => (j * nx + i) * 2 + 1;
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = F[j * nx + i] > thr, b = F[j * nx + i + 1] > thr, c = F[(j + 1) * nx + i + 1] > thr, d = F[(j + 1) * nx + i] > thr; const k = a | (b << 1) | (c << 2) | (d << 3); if (k === 0 || k === 15) continue;
    const T = H(i, j), R = V(i + 1, j), B = H(i, j + 1), L = V(i, j); const e = []; if (a !== b) e.push(T); if (b !== c) e.push(R); if (d !== c) e.push(B); if (a !== d) e.push(L);
    if (e.length === 2) link(e[0], e[1]);
    else { const mid = (F[j * nx + i] + F[j * nx + i + 1] + F[(j + 1) * nx + i + 1] + F[(j + 1) * nx + i]) / 4 > thr; if (k === 5) { if (mid) { link(T, R); link(B, L); } else { link(T, L); link(R, B); } } else { if (mid) { link(T, L); link(R, B); } else { link(T, R); link(L, B); } } }
  }
  const seen = new Set(); let best = [];
  for (const s of adj.keys()) { if (seen.has(s)) continue; const loop = []; let prev = -1, cur = s; for (let g = 0; g < 100000; g++) { seen.add(cur); loop.push(cur); const nb = adj.get(cur); const nxt = nb[0] !== prev ? nb[0] : nb[1]; if (nxt === undefined || nxt === s) break; prev = cur; cur = nxt; if (seen.has(cur)) break; } if (loop.length > best.length) best = loop; }
  let p = []; for (const k of best) p.push(...pt.get(k));
  for (let it = 0; it < 2; it++) { const q = []; const n = p.length / 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; q.push(p[i * 2] * 0.75 + p[j * 2] * 0.25, p[i * 2 + 1] * 0.75 + p[j * 2 + 1] * 0.25, p[i * 2] * 0.25 + p[j * 2] * 0.75, p[i * 2 + 1] * 0.25 + p[j * 2 + 1] * 0.75); } p = q; }
  return p;
}
/** Lobes d'un nuage qui « ressemble » à une silhouette : des bosses le long de son contour, et de quoi le remplir. */
function shapeLobes(name, R) {
  const S = SHAPES[name]; const sil = resample(flatPoly(S.d), 64); let cy = 0; for (let i = 1; i < sil.length; i += 2) cy += sil[i]; cy /= sil.length / 2; const L = [];
  for (let i = 0; i < 64; i += 2) { const x = sil[i * 2], y = sil[i * 2 + 1]; const top = y < cy; const r = (top ? 14 : 10) + R() * (top ? 11 : 5); const px = sil[((i + 63) % 64) * 2], py = sil[((i + 63) % 64) * 2 + 1], qx = sil[((i + 1) % 64) * 2], qy = sil[((i + 1) % 64) * 2 + 1]; let nx = -(qy - py), ny = qx - px; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; if (!inside(sil, x + nx * 4, y + ny * 4)) { nx = -nx; ny = -ny; } L.push({ x: x + nx * r * 0.3, y: y + ny * r * 0.3 + (top ? 0 : -2), r }); }
  for (let y = -90; y < 60; y += 15) for (let x = -110; x < 120; x += 15) if (inside(sil, x, y)) L.push({ x, y, r: 12 });
  for (let k = 0; k < 5; k++) { const i = Math.floor(R() * 64); const x = sil[i * 2], y = sil[i * 2 + 1]; if (y < cy - 4) L.push({ x: x * 0.92, y: y * 0.92 + 4, r: 17 + R() * 9 }); }
  const sx = name === 'fusee' ? 1.5 : 1.04; if (name === 'fusee') L.push({ x: -34, y: 20, r: 22 }, { x: 34, y: 20, r: 22 }, { x: 0, y: 28, r: 24 }, { x: -26, y: -20, r: 18 }, { x: 26, y: -24, r: 18 }); for (const l of L) l.x *= sx; /* un nuage reste plus large que sa silhouette */
  return { lobes: L, sil };
}
/** Lobes d'un cumulus : une base plate, des dômes au-dessus, plus hauts au milieu. */
function ambLobes(R, w) {
  const L = []; const n = Math.round(4 + w * 3); const half = w * 62;
  for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * 2 * half; L.push({ x, y: 0, r: 10 + R() * 4 }); }
  for (let i = 0; i < n - 1; i++) { const x = ((i + 0.5) / (n - 1) - 0.5) * 2 * half * 0.86 + (R() - 0.5) * 8; const mid = 1 - Math.abs(x) / (half * 1.1); L.push({ x, y: -6 - mid * 16 - R() * 6, r: 12 + mid * 12 + R() * 5 }); }
  if (w > 0.9) L.push({ x: (R() - 0.5) * half * 0.6, y: -26 - R() * 8, r: 14 + R() * 6 });
  return L;
}
/** Un léger duvet sur le bord d'une silhouette : de toutes petites bosses vers l'extérieur (le nuage reste un nuage). */
function cottonize(p) { const n = p.length / 2; let per = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; per += Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]); } const bumps = Math.round(per / 15); const o = new Float32Array(p.length);
  for (let i = 0; i < n; i++) { const a = (i + n - 1) % n, b = (i + 1) % n; let nx = p[b * 2 + 1] - p[a * 2 + 1], ny = -(p[b * 2] - p[a * 2]); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if (inside(p, p[i * 2] + nx * 3, p[i * 2 + 1] + ny * 3)) { nx = -nx; ny = -ny; } const k = 2.2 * Math.abs(Math.sin((i / n) * bumps * PI)); o[i * 2] = p[i * 2] + nx * k; o[i * 2 + 1] = p[i * 2 + 1] + ny * k; }
  return o; }
const flatBelly = (p, fy) => { for (let i = 1; i < p.length; i += 2) if (p[i] > fy) p[i] = fy + (p[i] - fy) * 0.25; return p; };
function smoothPath(p) { const P = new Path2D(); const n = p.length / 2; const mx = (i) => (p[(i % n) * 2] + p[((i + 1) % n) * 2]) / 2, my = (i) => (p[(i % n) * 2 + 1] + p[((i + 1) % n) * 2 + 1]) / 2; P.moveTo(mx(0), my(0)); for (let i = 1; i <= n; i++) P.quadraticCurveTo(p[(i % n) * 2], p[(i % n) * 2 + 1], mx(i), my(i)); P.closePath(); return P; }
function bbox(p) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); } return { x0, y0, x1, y1 }; }
/**
 * Peint un nuage (coordonnées locales). lobes : pour le modelé (une lumière par bosse) ; hl : leur intensité.
 * warm : 0..1 (le couchant dore le haut et rosit le côté du soleil, à droite).
 */
function paintCloud(g, p, lobes, { a = 1, hl = 1, warm = 1, line = 0.8, seed = 0 } = {}) {
  const P = smoothPath(p); const B = bbox(p); const h = B.y1 - B.y0, w = B.x1 - B.x0;
  const gr = g.createLinearGradient(0, B.y0, 0, B.y1); gr.addColorStop(0, rgb([238, 236, 250], [255, 241, 222], warm)); gr.addColorStop(0.38, rgb([226, 224, 244], [246, 226, 232], warm)); gr.addColorStop(0.75, rgb([196, 190, 226], [214, 192, 222], warm)); gr.addColorStop(1, rgb([160, 154, 204], [176, 150, 196], warm));
  g.globalAlpha = a * 0.95; g.fillStyle = gr; g.fill(P);
  g.save(); g.clip(P);
  // le modelé : une lumière chaude au sommet de chaque bosse
  if (hl > 0.01) for (const l of lobes) { if (l.r < 9) continue; const cx = l.x - l.r * 0.22, cy = l.y - l.r * 0.5; const rg = g.createRadialGradient(cx, cy, 0, cx, cy, l.r * 1.05); rg.addColorStop(0, 'rgba(255,250,240,0.5)'); rg.addColorStop(0.6, 'rgba(255,248,236,0.16)'); rg.addColorStop(1, 'rgba(255,248,236,0)'); g.globalAlpha = a * hl; g.fillStyle = rg; g.fillRect(cx - l.r * 1.1, cy - l.r * 1.1, l.r * 2.2, l.r * 2.2); }
  // une lumière douce sur le dessus de la forme
  const tg = g.createRadialGradient(B.x0 + w * 0.45, B.y0 + h * 0.18, 0, B.x0 + w * 0.45, B.y0 + h * 0.18, Math.max(w, h) * 0.62); tg.addColorStop(0, `rgba(255,250,238,${0.42 - hl * 0.22})`); tg.addColorStop(1, 'rgba(255,250,238,0)'); g.globalAlpha = a; g.fillStyle = tg; g.fillRect(B.x0, B.y0, w, h);
  // le ventre, plus sombre ; le côté du soleil, rosé
  const sh = g.createLinearGradient(0, B.y0 + h * 0.4, 0, B.y1); sh.addColorStop(0, 'rgba(110,92,168,0)'); sh.addColorStop(1, 'rgba(110,92,168,0.42)'); g.globalAlpha = a; g.fillStyle = sh; g.fillRect(B.x0, B.y0, w, h);
  const rs = g.createLinearGradient(B.x0 + w * 0.45, 0, B.x1, 0); rs.addColorStop(0, 'rgba(255,176,150,0)'); rs.addColorStop(1, `rgba(255,176,150,${0.3 * warm})`); g.fillStyle = rs; g.fillRect(B.x0, B.y0, w, h);
  // quelques arrondis tracés à l'intérieur, comme au crayon
  if (hl > 0.01) { g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 1.1; for (const l of lobes) { if (l.r < 14 || l.y > B.y0 + h * 0.62) continue; g.globalAlpha = a * hl * 0.42; g.beginPath(); g.arc(l.x, l.y + l.r * 0.15, l.r * 0.78, PI * 1.12, PI * 1.62); g.stroke(); } }
  g.restore();
  g.globalAlpha = a; grain(g, P, 0.32 * a, 0.7);
  const pts = Array.from(p); pts.push(p[0], p[1], p[2], p[3]); stroke(g, [pts], { w: 2, a: Math.min(1, a * (line + 0.3)), double: true, halo: 0.9, seed });
  g.globalAlpha = 1; return P;
}
/** Peint une fois, hors écran, à la résolution de l'écran. */
function sprite(p, lobes, opts) {
  const B = bbox(p); const pad = 8; const sc = Math.min(2.6, Math.max(1, (G.dpr || 1) * (G.scale || 1) * 1.05)); const w = B.x1 - B.x0 + pad * 2, h = B.y1 - B.y0 + pad * 2;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * sc); cv.height = Math.ceil(h * sc); const g = cv.getContext('2d'); g.setTransform(sc, 0, 0, sc, (pad - B.x0) * sc, (pad - B.y0) * sc);
  const so = ink.scale, sl = ink.local; ink.scale = G.scale || 1; ink.local = 1; try { paintCloud(g, p, lobes, opts); } finally { ink.scale = so; ink.local = sl; }
  return { cv, x0: B.x0 - pad, y0: B.y0 - pad, w, h };
}
const blitS = (ctx, S, x, y, s = 1, a = 1) => { if (a < 0.004) return; ctx.globalAlpha = a; ctx.drawImage(S.cv, x + S.x0 * s, y + S.y0 * s, S.w * s, S.h * s); ctx.globalAlpha = 1; };
/** Petite étoile à quatre branches (les points à relier). */
function star4(ctx, x, y, r, rot = 0) { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = rot + (i / 8) * TAU - PI / 2; const q = i % 2 ? r * 0.3 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }

export class Herbe {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.phase = 'shoes'; this.speed = 0; this.target = 0; this.lastMove = -9; this.flowers = []; this.stepN = 0; this.prevC = 0; this.said = {};
    const h = this.hero = new Hero({ x: START, y: GY(START) - 4 * 1.05, s: 1.05, pose: 'sitGrass' }); h.hunchK = 0.1; h.lookX = 0.1; h.boots = null; delete h.pose; // le nom de pose passé au constructeur masque la méthode
    this.boots = [{ leg: 'b', on: true, pull: 0, wig: -9 }, { leg: 'a', on: true, pull: 0, wig: -9 }]; this.loose = [];
    const R = seeded(1303); this.R = R;
    this.tufts = []; for (let i = 0; i < 300; i++) { const x = R() * 1900 - 300; const d = R(); this.tufts.push({ x, y: GY(x) - 2 + d * d * 150, s: 0.7 + d * 0.9 }); } this.tufts.sort((a, b) => a.y - b.y);
    this.wild = []; for (let i = 0; i < 90; i++) { const x = R() * 1900 - 300; const d = R(); this.wild.push(mkFlower(R, x, GY(x) + 4 + d * d * 140, 0.8 + d * 0.6)); } this.wild.sort((a, b) => a.y - b.y);
    this.farTrees = Array.from({ length: 16 }, () => ({ x: R() * 1600 - 300, y: 0, s: 0.5 + R() * 0.6 }));
    // cumulus d'ambiance : proches (grands, nets) et lointains (petits, plus pâles, plus lents)
    this.amb = [{ x: 60, y: 250, v: 4, w: 1 }, { x: 430, y: 196, v: 6, w: 0.8 }, { x: 700, y: 320, v: 3, w: 1.15 }, { x: 1520, y: 240, v: 4, w: 0.95 }, { x: 250, y: 96, v: 2, w: 0.6, far: 1 }, { x: 900, y: 70, v: 1.6, w: 0.7, far: 1 }, { x: 1250, y: 130, v: 2.2, w: 0.55, far: 1 }];
    for (const c of this.amb) { c.lobes = ambLobes(R, c.w); c.pts = flatBelly(metaContour(c.lobes), 7); }
    this.flies = Array.from({ length: 5 }, (_, i) => ({ x: START + 60 + i * 110, y: 600, ph: R() * TAU, h: [48, 200, 20, 300, 160][i], s: 0.8 + R() * 0.45, bx: START + 60 + i * 110, by: 600 }));
    this.flock = null; this.nextFlock = 4; this.clouds = []; this.cur = -1;
  }
  /** Pas d'avance rapide quand on marche en caressant l'herbe (l'aide ne revient que si l'on s'arrête), ni devant un nuage à relier (dès qu'il s'offre, jusqu'à ce qu'on le reconnaisse). */
  get noFF() { return this.phase === 'walk' || (this.cur >= 0 && !this.clouds[this.cur]?.done); }
  async enter() {
    const h = this.hero; camSet(START + 50, 560, 1.12); audio.loop('wind', true, 0.38); audio.open(1); if (!audio.musicOn) audio.startMusic(); audio.setWarm?.(0.95);
    if (!this.opts.replay) await card('Chapitre treize', 'Une parenthèse', 2.2);
    stamp('à la campagne'); await sleep(0.8);
    h.lookX = 0.5; await sleep(0.5); say('Personne ne regarde.', { hold: 1.6 }); await sleep(1.2);
    h.lookX = 0.7; h.setHand('a', 'relax');
    // 1. les bottes, l'une après l'autre
    for (const b of this.boots) {
      const p = this.bootPos(b); this.hint = { kind: 'drag', x: p.x, y: p.y, x2: p.x + p.ux * 64, y2: p.y + p.uy * 64, label: 'Tire sur la botte', key: 'boot' + b.leg, pace: 0.9 };
      await until(() => !b.on); this.hint = null; await sleep(0.9);
    }
    h.smileX = 0.35; await say('Oh. C’est frais.', { hold: 1.6 }); await sleep(0.2);
    // il se relève
    this.phase = 'rise'; h.grab('a', null); h.grab('b', null); const y0 = h.y; h.pose('sitReach', 0.7); await sleep(0.6); h.pose('crouch', 0.8); await tween((u) => { h.y = lerp(y0, GY(h.x) - 40 * h.s, u); }, 0.8);
    h.pose('stand', 0.9); await tween((u) => { h.y = lerp(GY(h.x) - 40 * h.s, GY(h.x) - 52 * h.s, u); }, 0.9); this.phase = 'walk'; h.lookX = 0.4;
    // 2. marcher : on caresse l'herbe du bout du doigt, il avance
    while (h.x < START + WALK - 20) {
      await until(() => h.x >= START + WALK - 20 || (this.speed < 8 && !G.touching && G.t - this.lastMove > 1.2));
      if (h.x >= START + WALK - 20) break;
      const gy = GY(h.x); this.hint = { kind: 'stroke', x: h.x + 30, y: gy + 50, x2: h.x + 170, y2: gy + 46, label: 'Caresse l’herbe pour avancer', key: 'walk', any: true, pace: h.x > START + 40 ? 0.8 : 1 };
      await until(() => this.speed > 30 || h.x >= START + WALK - 20); this.hint = null;
    }
    this.hint = null; this.phase = 'stop'; await until(() => this.speed < 3); h.gait = 0;
    await sleep(0.3); h.lookX = 0.8; h.sigh(); await sleep(0.5);
    // 3. il s'allonge, doucement : accroupi, assis, sur un coude, puis sur le dos
    this.phase = 'lie'; const gy = GY(h.x);
    h.pose('crouch', 0.8); await tween((u) => { h.y = lerp(gy - 52 * h.s, gy - 40 * h.s, u); }, 0.8);
    h.pose('sitGrass', 1.0); await tween((u) => { h.y = lerp(gy - 40 * h.s, gy - 4 * h.s, u); }, 1.0); audio.hiss({ f: 900, q: 0.6, a: 0.04, atk: 0.1, dec: 0.4 });
    camTo(h.x - 10, 360, 1, 0.55);
    h.pose('propElbow', 0.9); await sleep(0.9); h.pose('grassLie', 1.2); await tween((u) => { h.y = lerp(gy - 4 * h.s, gy - 10 * h.s, u); }, 1.2); audio.rustle(0.5); h.lookX = 0.2;
    await sleep(0.4); h.closeT = 0; h.lookX = 0.35; this.phase = 'clouds';
    // 4. les nuages
    const cx = h.x - 10; const R = seeded(77);
    const L = [['baleine', cx + 70, 150, 1.05], ['dragon', cx - 70, 280, 1.0], ['fusee', cx + 66, 420, 0.95]];
    this.clouds = L.map(([name, x, y, sc]) => { const { lobes, sil } = shapeLobes(name, R); return { name, x, y, sc, lobes, sil, pts: metaContour(lobes), links: 0, done: 0, life: 0, t0: 0, off: [0, 0], a: 0 }; });
    for (const c of this.clouds) c.a = 0; await tween((u) => { for (const c of this.clouds) c.a = u; }, 1.6);
    await say('Celui-là…', { hold: 1.2 });
    for (let i = 0; i < this.clouds.length; i++) {
      const c = this.clouds[i]; this.cur = i; c.active = G.t; await sleep(0.6);
      const set = () => { const d = this.dotW(c, c.links), e = this.dotW(c, c.links + 1); this.hint = e ? { kind: 'drag', x: d.x, y: d.y, x2: e.x, y2: e.y, label: 'Relie les points du nuage', key: 'cloud', pace: i ? 0.8 : 1 } : null; };
      set(); await until(() => { if (this.hint && this.hint.x !== this.dotW(c, c.links).x) set(); return c.links >= SHAPES[c.name].dots.length - 1; }); this.hint = null; this.drag = null;
      await this.alive(c);
      if (c.name === 'baleine') await say('Celui-là, c’est une baleine.', { hold: 1.8 });
      else if (c.name === 'dragon') await say('Et lui, un dragon. Évidemment.', { hold: 1.8 });
      else { await say('Plus tard, je serai astronaute !', { kind: 'child', hold: 2.4 }); h.smileX = 0.5; await say('J’avais oublié que je savais faire ça.', { hold: 2.2 }); }
    }
    this.cur = -1; await sleep(0.6);
    const first = await gather(this, 'nuages', h.chest());
    if (!first) return;
    warmTo(0.98); h.closeT = 0; h.smileX = 0.4; await sleep(0.6); await say('Je reste encore un peu.', { hold: 1.8 });
    h.closeT = 1; await sleep(1.4); this.dir.next();
  }
  /** Le nuage reconnu s'anime un instant : la baleine nage, le dragon souffle, la fusée décolle. */
  async alive(c) {
    // le contour du nuage glisse, point à point, vers la silhouette (avec un léger duvet de coton sur le bord)
    c.A = orient(resample(c.pts, NP)); c.B = align(c.A, cottonize(orient(resample(flatPoly(SHAPES[c.name].d), NP))));
    c.done = G.t; audio.arp([7, 9, 11, 14, 16].map((d) => audio.snap(d)), { kind: 'glass', vel: 0.2, gap: 0.14 }); audio.swell?.(0.5, 2); haptic('soft');
    burst(G.P, c.x, c.y, { n: 22, speed: 70, hues: [44, 330, 40], life: 1.8, k: 3, s: 2.6, grav: -4 });
    await sleep(1); burst(G.P, c.x, c.y, { n: 16, speed: 38, hues: [44, 330, 200], life: 2.2, k: 3, s: 2.2, grav: -10, tur: 8 }); audio.note(audio.snap(16), { kind: 'glass', vel: 0.1 }); /* l'animal se dessine */
    await sleep(MORPH - 1); audio.note(audio.snap(14), { kind: 'bell', vel: 0.2 }); audio.note(audio.snap(18), { kind: 'glass', vel: 0.12, delay: 0.06 }); audio.note(audio.snap(21), { kind: 'glass', vel: 0.09, delay: 0.14 }); haptic('tick');
    burst(G.P, c.x, c.y - 10 * c.sc, { n: 22, speed: 110, hues: [44, 40, 330], life: 1.4, k: 3, s: 2.6, grav: -2, ring: true });
    await sleep(0.35); c.live = G.t; const t0 = G.t;
    if (c.name === 'baleine') { audio.hiss({ f: 300, f2: 120, q: 2, a: 0.05, atk: 0.3, dec: 1.4, dur: 1.6 }); }
    if (c.name === 'fusee') { audio.hiss({ f: 160, q: 0.7, a: 0.08, atk: 0.4, dec: 2.4, dur: 2.6, type: 'lowpass' }); audio.whoosh?.(0.12, true); }
    await until(() => { const t = G.t - t0;
      if (c.name === 'baleine') { c.off = [t * 26, Math.sin(t * 1.6) * 6]; if (Math.random() < 0.25 && (t % 1.6) < 0.5) { const sx = c.x + c.off[0] - 34 * c.sc, sy = c.y + c.off[1] - 42 * c.sc; G.P.add(sx, sy, rand(-14, 14), rand(-90, -60), { h: 200, life: 1.1, k: 1, s: 2.4, drag: 1.2, grav: 90, tur: 0 }); } }
      else if (c.name === 'dragon') { c.off = [Math.sin(t * 2) * 6, Math.sin(t * 3.2) * 5]; if (t > 0.8 && t < 1.8 && Math.random() < 0.7) { const mx = c.x + 94 * c.sc + c.off[0], my = c.y + 2 * c.sc + c.off[1]; G.P.add(mx, my, rand(70, 130), rand(-24, 14), { h: rand(18, 46), life: 1.3, k: 0, s: rand(5, 9), drag: 1.6, grav: -10, tur: 18 }); if (!c.puffed) { c.puffed = 1; audio.whoosh?.(0.1, false); audio.hiss({ f: 500, q: 0.8, a: 0.06, atk: 0.05, dec: 0.8 }); } } }
      else { const lift = Math.max(0, t - 0.7); c.off = [Math.sin(t * 40) * (t < 0.7 ? 1.4 : 0.4), -lift * lift * 160]; const ex = c.x + c.off[0], ey = c.y + c.off[1] + 40 * c.sc; if (t > 0.3) for (let k = 0; k < 2; k++) G.P.add(ex + rand(-6, 6), ey, rand(-20, 20), rand(40, 120), { h: rand(24, 48), life: rand(0.6, 1.4), k: k ? 1 : 0, s: rand(3, 7), drag: 1.4, grav: -20, tur: 20 }); }
      return t > (c.name === 'fusee' ? 3 : 2.4); });
    c.rest = G.t;
  }
  dotW(c, i) { const d = SHAPES[c.name].dots[i]; if (!d) return null; return { x: c.x + d[0] * c.sc, y: c.y + d[1] * c.sc }; }
  bootPos(b) { const h = this.hero; const J = h.J; const f = b.leg === 'a' ? J.fa : J.fb, k = b.leg === 'a' ? J.kA : J.kB; const a = Math.atan2(f[1] - k[1], f[0] - k[0]); const w = h.toWorld([f[0] + Math.cos(a) * 4, f[1] + Math.sin(a) * 4]); return { x: w.x, y: w.y, ux: Math.cos(a) * h.flip, uy: Math.sin(a) }; }
  update(dt) {
    const h = this.hero; const C = pal(h.moodK()); h.boots = C.skin;
    if (this.phase === 'shoes') {
      const b = this.drag?.boot; const k = b ? clamp(b.pull / 40, 0, 1) : 0;
      if (b) { const p = this.bootPos(b); h.grab(b.leg, p.x + p.ux * b.pull, p.y + p.uy * b.pull - 3, 1); h.setHand(b.leg, 'grip'); h.blend('sitGrass', 'sitReach', 0.55 + k * 0.45); h.worryX = -0.2; }
      else { h.grab('a', null); h.grab('b', null); h.setHand('a', 'relax'); h.setHand('b', 'relax'); const n = G.nudge || 0; h.blend('sitGrass', 'sitReach', n * 0.25); }
      for (const bt of this.boots) if (bt.on && this.drag?.boot !== bt) bt.pull = Math.max(0, bt.pull - dt * 90);
    }
    if (this.phase === 'walk' || this.phase === 'stop') {
      if (this.phase === 'walk' && G.touching && G.t - this.lastMove < 0.14) this.target = this.lastV; else this.target *= Math.exp(-dt * 2.2);
      const left = START + WALK - h.x; let tgt = this.phase === 'stop' ? 0 : this.target; if (left < 140) tgt = Math.min(tgt, Math.max(0, left * 1.2)); if (this.phase === 'walk' && left < 30) tgt = Math.max(tgt, 20);
      this.speed = lerp(this.speed, tgt, 1 - Math.exp(-dt * 3.4)); if (this.speed < 0.5 && this.phase === 'stop') this.speed = 0;
      const v = this.speed; h.x += v * dt; const run = smooth(130, 220, v); h.blend('stand', 'run', run);
      h.gait = clamp(v / 80, 0, 1.25); if (h.gait > 0.03) h.gph = (h.gph || 0) + dt * (v / (60 * h.gait * h.s)) * TAU;
      h.y = GY(h.x) - 52 * h.s; h.perkT = run * 0.8; h.smileX = 0.2 + run * 0.4; h.mouth = run > 0.6 ? 0.3 + Math.abs(Math.sin(G.t * 9)) * 0.25 : 0; h.lookX = 0.4 + run * 0.2;
      if (run > 0.7 && !this.said.run) { this.said.run = 1; audio.arp([9, 12, 14, 16], { kind: 'keys', vel: 0.18, gap: 0.08 }); }
      if (h.x > START + 280 && !this.said.a) { this.said.a = 1; say('Ça chatouille.', { hold: 1.4 }); }
      if (h.x > START + 620 && !this.said.b) { this.said.b = 1; say('Avant, je courais tout le temps.', { hold: 2 }); }
      G.camT = { x: h.x + 70, y: 540, z: 1.08 }; G.camK = 2.2;
    }
    h.update(dt);
    // un pas posé : une fleur naît sous le pied nu
    if ((this.phase === 'walk' || this.phase === 'stop') && h.gait > 0.05) {
      const c = Math.cos(h.gph || 0); const sg = c < 0 ? -1 : 1; if (sg !== this.prevC && this.prevC !== 0) { const f = h.toWorld(sg < 0 ? h.J.fa : h.J.fb); this.step(f.x + 6, GY(f.x + 6) + rand(2, 10), this.speed); } this.prevC = sg;
    }
    for (const b of this.loose) { if (b.rest) continue; b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt; const g = GY(b.x) + 2; if (b.y > g) { b.y = g; if (b.vy > 120) { b.vy *= -0.35; b.vx *= 0.6; b.vr *= 0.5; audio.thock(120, 0.1); } else { b.rest = 1; b.vy = 0; } } }
    // papillons, oiseaux
    for (const f of this.flies) { f.ph += dt; const ax = this.phase === 'clouds' ? h.x : f.bx; f.x = lerp(f.x, (this.phase === 'walk' ? h.x + 60 + Math.sin(f.ph * 0.7) * 120 : ax + Math.sin(f.ph * 0.5 + f.h) * 110) + Math.sin(f.ph * 2.1) * 20, 1 - Math.exp(-dt * 0.8)); f.y = GY(f.x) - 70 - Math.sin(f.ph * 1.3 + f.h) * 40 + Math.sin(f.ph * 7) * 4; }
    this.nextFlock -= dt; if (this.nextFlock < 0) { this.nextFlock = rand(9, 15); this.flock = { x: G.cam.x - 300, y: rand(120, 260), t: G.t, n: 5 }; audio.bird(rand(-0.4, 0.4), rand(1, 1.2)); }
    if (this.flock && G.t - this.flock.t > 12) this.flock = null;
    for (const c of this.amb) c.x += c.v * dt;
    if (Math.random() < dt * 3) G.P.add(G.cam.x + rand(-220, 220), rand(380, 760), rand(-6, 10), rand(-6, 2), { h: rand(40, 60), life: rand(3, 5), k: 3, s: rand(1, 2), drag: 0.6, grav: -2, tur: 6, a: 0.7 });
    if (Math.random() < dt * 0.6) G.P.add(G.cam.x - 240, rand(200, 620), rand(30, 60), rand(-6, 6), { h: [340, 20, 300][(Math.random() * 3) | 0], life: rand(6, 9), k: 2, s: rand(2, 3.4), drag: 0.2, grav: 3, tur: 12, a: 0.8 });
    if (Math.random() < dt * 0.25) audio.bird(rand(-0.6, 0.6), rand(0.95, 1.25));
  }
  step(x, y, v) {
    const R = this.R; const f = mkFlower(R, x + rand(-4, 4), y, 1.25 + v / 400); f.born = G.t; this.flowers.push(f); if (this.flowers.length > 160) this.flowers.shift();
    if (v > 120 && Math.random() < 0.6) { const g = mkFlower(R, x + rand(-14, 14), y + rand(2, 12), 0.8); g.born = G.t + 0.08; this.flowers.push(g); }
    const SEQ = [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12]; const d = SEQ[this.stepN++ % SEQ.length] + (v > 150 ? 5 : 0);
    audio.note(audio.snap(7 + d), { kind: v > 150 ? 'bell' : 'kalimba', vel: 0.1 + Math.min(0.08, v / 2000), pan: clamp((x - G.cam.x) / 300, -0.6, 0.6) }); audio.hiss({ f: 2600, q: 0.8, a: 0.018, dec: 0.06 });
    for (let i = 0; i < 4; i++) G.P.add(x, y - 6, rand(-30, 30), rand(-50, -20), { h: f.h, life: rand(0.8, 1.4), k: 2, s: rand(1.6, 2.6), drag: 1.8, grav: 30, tur: 6 });
    if (this.stepN % 3 === 0) haptic('tick');
  }
  down(p) {
    if (this.phase === 'shoes') { for (const b of this.boots) { if (!b.on) continue; const q = this.bootPos(b); if (dist(p.x, p.y, q.x, q.y) < 46) { this.drag = { boot: b, x0: p.x, y0: p.y, p0: b.pull }; haptic('tick'); audio.hiss({ f: 1200, q: 0.8, a: 0.03, dec: 0.05 }); return; } } return; }
    if (this.phase === 'walk') { this.lastMove = G.t; this.lastV = 0; return; }
    if (this.phase === 'clouds' && this.cur >= 0) { const c = this.clouds[this.cur]; const d = this.dotW(c, c.links); if (d && dist(p.x, p.y, d.x, d.y) < 84) { this.drag = { cloud: c, x: p.x, y: p.y, px: p.x, py: p.y }; this.trail = [{ x: p.x, y: p.y, t: G.t }]; audio.note(audio.snap(7 + c.links * 2), { kind: 'glass', vel: 0.14 }); haptic('tick'); } }
  }
  move(p) {
    if (this.phase === 'shoes' && this.drag?.boot) { const b = this.drag.boot; const q = this.bootPos(b); const pr = (p.x - this.drag.x0) * q.ux + (p.y - this.drag.y0) * q.uy; const np = clamp(this.drag.p0 + pr * 0.8, 0, 60); if (Math.floor(np / 6) !== Math.floor(b.pull / 6)) { audio.rustle(0.3); haptic('tick'); } b.pull = np; G.idle = 0; if (b.pull > 42) this.off(b); return; }
    if (this.phase === 'walk') { const sp = Math.hypot(p.vx || 0, (p.vy || 0) * 0.6); this.lastV = clamp(sp * 0.55, 0, 260); this.lastMove = G.t; G.idle = 0; if (Math.random() < 0.3) audio.rustle(sp / 400); return; }
    if (this.drag?.cloud) {
      const c = this.drag.cloud; const D = this.drag; D.x = p.x; D.y = p.y; G.idle = 0; this.trail = this.trail || []; this.trail.push({ x: p.x, y: p.y, t: G.t }); if (this.trail.length > 40) this.trail.shift();
      if (Math.random() < 0.3) G.P.add(p.x, p.y, rand(-12, 12), rand(-16, 4), { h: rand(38, 50), life: rand(0.5, 0.9), k: 3, s: rand(1.4, 2.4), drag: 2, grav: -6, tur: 4 });
      /* l'étoile suivante est attrapée si le doigt passe près d'elle (le segment parcouru compte, pas seulement le point d'arrivée) */
      const near = (e) => { const ax = D.px ?? p.x, ay = D.py ?? p.y, bx = p.x, by = p.y; const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; const u = L > 0 ? clamp(((e.x - ax) * dx + (e.y - ay) * dy) / L, 0, 1) : 0; return dist(e.x, e.y, ax + dx * u, ay + dy * u); };
      let e = this.dotW(c, c.links + 1);
      while (e && near(e) < 56) {
        c.links++; const k = c.links; c.hit = G.t;
        audio.note(audio.snap(11 + k * 2), { kind: 'glass', vel: 0.2 }); audio.note(audio.snap(16 + k * 2), { kind: 'bell', vel: 0.1, delay: 0.07 }); audio.note(audio.snap(21 + k * 2), { kind: 'glass', vel: 0.07, delay: 0.15 }); audio.hiss({ f: 6200, q: 6, a: 0.02, atk: 0.003, dec: 0.18 }); /* un tintement de cristal */
        haptic('soft'); burst(G.P, e.x, e.y, { n: 10, speed: 46, hues: [44, 38, 280], life: 1.1, k: 3, s: 2.2, grav: -4 });
        if (c.links >= SHAPES[c.name].dots.length - 1) { this.drag = null; return; } e = this.dotW(c, c.links + 1);
      }
      D.px = p.x; D.py = p.y;
    }
  }
  up() { if (this.drag?.cloud) this.drag = null; if (this.drag?.boot) { const b = this.drag.boot; if (b.on && b.pull > 10 && b.pull < 42) audio.thock(80, 0.08); } this.drag = null; }
  off(b) {
    const h = this.hero; b.on = false; this.drag = null; const q = this.bootPos(b); audio.thock(210, 0.16); audio.hiss({ f: 1800, q: 1, a: 0.05, dec: 0.08 }); haptic('soft');
    this.loose.push({ x: q.x + q.ux * 40, y: q.y + q.uy * 40 - 4, vx: 120 + rand(0, 60), vy: -260, rot: 0, vr: rand(6, 9), a: Math.atan2(q.uy, q.ux) });
    b.wig = G.t; h.smileX = 0.25 + (this.boots.every((x) => !x.on) ? 0.2 : 0); h.blushX = 0.3; audio.arp([12, 14, 16], { kind: 'kalimba', vel: 0.16, gap: 0.07, delay: 0.3 });
    burst(G.P, q.x + q.ux * 10, q.y, { n: 12, speed: 40, hues: [48, 90], life: 1.2, k: 3, s: 2.6, grav: 10 });
  }
  // ---------- dessin ----------
  drawBoot(ctx, b) {
    const h = this.hero; const J = h.J; const f = b.leg === 'a' ? J.fa : J.fb, kn = b.leg === 'a' ? J.kA : J.kB; const a = Math.atan2(f[1] - kn[1], f[0] - kn[0]); const ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const dir = Math.cos(a) > -0.2 ? 1 : -1; const fx = f[0] + ux * 2 + ux * b.pull, fy = f[1] + uy * 2 + uy * b.pull + Math.max(0, b.pull - 20) * 0.2;
    const tx = fx - ux * 17, ty = fy - uy * 17;
    const pts = [tx + nx * 9.5, ty + ny * 9.5, fx + nx * 9 - 2, fy - 7, fx + 6 * dir, fy - 8, fx + 14 * dir, fy - 3, fx + 16 * dir, fy + 3, fx + 11 * dir, fy + 8.5, fx - 4, fy + 8.5, fx - 9, fy + 3, tx - nx * 9.5, ty - ny * 9.5, tx + nx * 9.5, ty + ny * 9.5];
    ctx.save(); ctx.translate(h.x, h.y + (h.bob || 0) * h.s); ctx.scale(h.s * h.flip, h.s); ink.local = h.s; const wob = b.pull > 0 ? Math.sin(G.t * 30) * 0.5 : 0; ctx.translate(wob, 0);
    stroke(ctx, [pts], { w: 3, double: false, halo: 1.1 }); fill(ctx, [pts], '#e7bf4c', 1, 41, 0.6); stroke(ctx, `M${N(tx + nx * 9)} ${N(ty + ny * 9 + 3)} L${N(tx - nx * 9)} ${N(ty - ny * 9 + 3)}`, { w: 0.9, a: 0.5, double: false, halo: 0 });
    ctx.restore(); ink.local = 1;
  }
  drawToes(ctx, b) {
    const h = this.hero; const J = h.J; const f = b.leg === 'a' ? J.fa : J.fb, kn = b.leg === 'a' ? J.kA : J.kB; const a = Math.atan2(f[1] - kn[1], f[0] - kn[0]); const dir = Math.cos(a) > -0.2 ? 1 : -1; const fx = f[0] + Math.cos(a) * 2, fy = f[1] + Math.sin(a) * 2;
    const w = clamp(1 - (G.t - b.wig) / 1.6, 0, 1); const C = pal(h.moodK());
    ctx.save(); ctx.translate(h.x, h.y + (h.bob || 0) * h.s); ctx.scale(h.s * h.flip, h.s); ink.local = h.s;
    for (let i = 0; i < 3; i++) { const x = fx + (12.5 - i * 0.6) * dir + (i === 0 ? 1 : 0) * dir, y = fy - 3.4 + i * 3.1 + Math.sin(G.t * 16 + i * 1.6) * 1.4 * w; const bl = blob(x, y, 2.3 - i * 0.2, 2.1, i, 0.03, 10); fill(ctx, [bl], C.skin, 1, 50 + i, 0.2); stroke(ctx, [bl], { w: 1, double: false, halo: 0.3, a: 0.8 }); }
    ctx.restore(); ink.local = 1;
  }
  draw(ctx) {
    const v = view(); const t = G.t; const h = this.hero; const W = clamp(G.warm, 0, 1);
    // le couchant : bleu nuit en haut, violet, rose, pêche, et l'or à l'horizon
    skyGrad(ctx, v.y0 - 10, 600, [[0, '#141b4f'], [0.3, rgb([40, 46, 120], [52, 52, 132], W)], [0.55, rgb([98, 80, 150], [138, 96, 160], W)], [0.74, rgb([170, 120, 150], [222, 140, 152], W)], [0.88, rgb([200, 150, 140], [248, 176, 136], W)], [1, rgb([214, 180, 150], [252, 214, 152], W)]]);
    // le soleil bas, à demi caché derrière les collines
    const S0 = this.sun(); const sg = ctx.createRadialGradient(S0.x, S0.y, 4, S0.x, S0.y, 30); sg.addColorStop(0, '#fff7dc'); sg.addColorStop(0.7, '#ffdc9a'); sg.addColorStop(1, 'rgba(255,190,120,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(S0.x, S0.y, 30, 0, TAU); ctx.fill();
    for (const c of this.amb) this.drawAmb(ctx, c, t);
    for (const c of this.clouds) this.drawCloud(ctx, c, t);
    if (this.flock) { const u = t - this.flock.t; ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.globalAlpha = 0.6; for (let i = 0; i < this.flock.n; i++) birdV(ctx, this.flock.x + u * 60 + i * 18 - (i % 2) * 6, this.flock.y - Math.sin(u * 0.4) * 20 + i * 5 * (i % 2 ? 1 : -1), 0.9, t * 9 + i); ctx.globalAlpha = 1; }
    // la crête la plus lointaine, noyée dans la brume rose
    ctx.save(); ctx.translate((G.cam.x - 200) * 0.86, 0);
    const ridge = 'M-500 590 Q-420 548 -330 560 Q-250 530 -160 552 Q-60 520 40 548 Q130 516 230 540 Q320 526 410 548 Q520 514 620 544 Q720 528 820 550 Q930 520 1040 548 L1040 620 L-500 620 Z';
    fill(ctx, ridge, rgb([84, 70, 130], [178, 120, 158], W), 0.85, 1300, 0.3); stroke(ctx, ridge, { w: 1.5, a: 0.7, double: true, halo: 0.6 });
    ctx.restore();
    const hz = ctx.createLinearGradient(0, 520, 0, 600); hz.addColorStop(0, 'rgba(255,200,160,0)'); hz.addColorStop(1, `rgba(255,196,160,${0.16 + W * 0.1})`); ctx.fillStyle = hz; ctx.fillRect(v.x0 - 30, 520, v.x1 - v.x0 + 60, 80);
    // collines lointaines, champs en patchwork (parallaxe lente)
    ctx.save(); ctx.translate((G.cam.x - 200) * 0.72, 0);
    const far = 'M-500 600 Q-380 540 -240 566 Q-120 520 20 556 Q160 506 300 548 Q440 512 580 554 Q720 520 860 560 Q980 530 1100 566 L1100 660 L-500 660 Z';
    fill(ctx, far, rgb([40, 48, 96], [86, 84, 130], W), 1, 1301, 0.4); stroke(ctx, far, { w: 1.7, a: 0.9, double: true, halo: 0.8 });
    ctx.save(); ctx.clip(new Path2D('M-500 600 Q-380 540 -240 566 Q-120 520 20 556 Q160 506 300 548 Q440 512 580 554 Q720 520 860 560 Q980 530 1100 566 L1100 660 L-500 660 Z'));
    const FH = [[90, 30, 60], [48, 70, 70], [130, 25, 55], [36, 60, 66], [100, 30, 58]]; for (let i = 0; i < 12; i++) { const x0 = -480 + i * 132; const [hh, ss, ll] = FH[i % 5]; ctx.globalAlpha = 0.18 + W * 0.22; ctx.fillStyle = `hsl(${hh},${ss}%,${ll}%)`; ctx.beginPath(); ctx.moveTo(x0, 660); ctx.lineTo(x0 + 40, 560); ctx.lineTo(x0 + 170, 556); ctx.lineTo(x0 + 140, 660); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.5 + W * 0.2; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.stroke(); } /* chaque champ a son trait */
    ctx.globalAlpha = 0.5; ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.beginPath(); for (let i = 0; i < 40; i++) { const x = -480 + i * 40; ctx.moveTo(x, 660); ctx.lineTo(x + 28, 570); } ctx.stroke(); ctx.globalAlpha = 1; ctx.restore();
    for (const tr of this.farTrees) { const x = tr.x, y = 560 + Math.sin(tr.x * 0.01) * 10; ctx.fillStyle = rgb([30, 40, 80], [58, 80, 90], W); ctx.beginPath(); ctx.ellipse(x, y - 10 * tr.s, 9 * tr.s, 12 * tr.s, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.7; ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.stroke(); ctx.globalAlpha = 1; }
    obj3(ctx, 'M520 556 L520 536 L534 524 L548 536 L548 556 Z', W); ctx.fillStyle = '#f2c27a'; ctx.globalAlpha = 0.8; ctx.fillRect(530, 541, 5, 6); ctx.globalAlpha = 1;
    ctx.restore();
    // haie et peupliers (parallaxe moyenne)
    ctx.save(); ctx.translate((G.cam.x - 200) * 0.42, 0);
    const mid = 'M-500 640 Q-300 600 -100 628 Q100 596 300 624 Q500 598 700 626 Q900 600 1100 630 Q1300 604 1500 632 L1500 700 L-500 700 Z';
    fill(ctx, mid, rgb([30, 44, 84], [52, 74, 104], W), 1, 1302, 0.5); stroke(ctx, mid, { w: 1.7, a: 0.9, double: true });
    for (let i = 0; i < 9; i++) { const x = -360 + i * 210 + (i % 2) * 40, y = 620 + Math.sin(i) * 6; const sw = Math.sin(t * 0.9 + i) * 2; const d = `M${x} ${y} Q${x - 9 + sw} ${y - 40} ${x + sw * 1.5} ${y - 78} Q${x + 9 + sw} ${y - 40} ${x} ${y} Z`; fill(ctx, d, rgb([28, 42, 78], [44, 78, 80], W), 1, 1310 + i, 0.4); stroke(ctx, d, { w: 1.5, a: 0.9, double: false, halo: 0.6 }); }
    ctx.restore();
    // la prairie
    const gr = ctx.createLinearGradient(0, 600, 0, v.y1); gr.addColorStop(0, rgb([34, 58, 92], [52, 96, 92], W)); gr.addColorStop(0.35, rgb([26, 44, 78], [36, 72, 80], W)); gr.addColorStop(1, '#141d40');
    const gpts = []; for (let x = Math.floor(v.x0 / 20) * 20 - 40; x <= v.x1 + 40; x += 20) gpts.push(x, GY(x)); const gp = [...gpts, v.x1 + 40, v.y1 + 10, v.x0 - 40, v.y1 + 10, gpts[0], gpts[1]];
    ctx.fillStyle = gr; const P2 = new Path2D(); P2.moveTo(gp[0], gp[1]); for (let i = 2; i < gp.length; i += 2) P2.lineTo(gp[i], gp[i + 1]); ctx.fill(P2); stroke(ctx, [gpts], { w: 1.9, a: 1, double: true, halo: 1 });
    // le grand arbre (au départ) et un autre plus loin
    this.tree(ctx, 30, GY(30), 1.15, 1321, true); this.tree(ctx, 1340, GY(1340), 0.95, 1341, false);
    const footY = h.y + 52 * h.s; this.ground(ctx, v, -1e9, footY); h.draw(ctx);
    for (const b of this.boots) if (b.on) this.drawBoot(ctx, b); else this.drawToes(ctx, b);
    for (const b of this.loose) { ctx.save(); ctx.translate(b.x, b.y - 8); ctx.rotate(b.rot); const d = 'M-6 -12 L6 -12 L6 2 Q16 2 16 8 L-8 8 Q-8 2 -6 -12 Z'; fill(ctx, d, '#e7bf4c', 1, 44, 0.5); stroke(ctx, d, { w: 1.4, double: false }); ctx.restore(); }
    this.ground(ctx, v, footY, 1e9);
    for (const f of this.flies) butterfly(ctx, f, t);
  }
  ground(ctx, v, ya, yb) {
    const t = G.t; const h = this.hero; const fx = [h.toWorld(h.J.fa).x, h.toWorld(h.J.fb).x];
    const polys = []; for (const q of this.tufts) { if (q.y < ya || q.y >= yb || q.x < v.x0 - 20 || q.x > v.x1 + 20) continue; let sw = Math.sin(t * 1.5 + q.x * 0.02) * 2.2 * q.s + noise2(q.x * 0.01, t * 0.3) * 2; if (this.phase !== 'clouds') for (const x of fx) { const d = q.x - x; if (Math.abs(d) < 26 && Math.abs(q.y - GY(x)) < 30) sw += Math.sign(d || 1) * 6 * (1 - Math.abs(d) / 26); } tuftPoly(polys, q.x, q.y, q.s, sw); }
    stroke(ctx, polys, { w: 1.3, a: 0.9, double: false, halo: 0.6 });
    for (const f of this.wild) if (f.y >= ya && f.y < yb && f.x > v.x0 - 20 && f.x < v.x1 + 20) flower(ctx, f, 1, t);
    for (const f of this.flowers) if (f.y >= ya && f.y < yb && f.x > v.x0 - 20 && f.x < v.x1 + 20) flower(ctx, f, backOut((t - f.born) / 0.5), t);
  }
  tree(ctx, x, y, s, seed, blossom) {
    const t = G.t; const W = G.warm; const d = `M${x - 12 * s} ${y + 4} Q${x - 6 * s} ${y - 70 * s} ${x - 10 * s} ${y - 150 * s} L${x + 12 * s} ${y - 150 * s} Q${x + 8 * s} ${y - 70 * s} ${x + 18 * s} ${y + 4} Z M${x} ${y - 110 * s} Q${x + 30 * s} ${y - 130 * s} ${x + 56 * s} ${y - 170 * s} M${x - 4 * s} ${y - 120 * s} Q${x - 30 * s} ${y - 150 * s} ${x - 50 * s} ${y - 180 * s}`;
    fill(ctx, d, '#2a2140', 1, seed, 0.6); stroke(ctx, d, { w: 1.5, seed });
    const C = [[0, -210, 72], [-52, -178, 52], [54, -184, 56], [-20, -250, 50], [36, -240, 46], [80, -150, 36], [-80, -150, 34]];
    for (let i = 0; i < C.length; i++) { const [cx, cy, r] = C[i]; const sw = Math.sin(t * 0.8 + i * 1.3) * 3 * s; const b = blob(x + cx * s + sw, y + cy * s, r * s, r * 0.82 * s, seed + i, 0.13, 30); fill(ctx, [b], rgb([30, 46, 82], [44, 82, 84], W), 1, seed + i, 0.6); stroke(ctx, [b], { w: 1.3, seed: seed + i, a: 0.85 }); }
    if (blossom) { const R = seeded(seed); for (let i = 0; i < 46; i++) { const a = R() * TAU, rr = R(); const [cx, cy, r] = C[Math.floor(R() * C.length)]; const px = x + (cx + Math.cos(a) * r * rr * 0.9) * s + Math.sin(t * 0.8) * 2, py = y + (cy + Math.sin(a) * r * rr * 0.75) * s; ctx.globalAlpha = 0.85; ctx.fillStyle = hsl(340 + R() * 20, 84, 0.9); ctx.beginPath(); ctx.arc(px, py, 2.2 * s, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
      if (Math.random() < 0.06) G.P.add(x + rand(-60, 80) * s, y - rand(150, 240) * s, rand(10, 30), rand(-4, 6), { h: rand(336, 356), life: rand(5, 8), k: 2, s: rand(2, 3), drag: 0.3, grav: 6, tur: 12, a: 0.85 }); }
  }
  sun() { return { x: (G.cam.x - 200) * 0.9 + 318, y: 550 }; }
  /** Un cumulus d'ambiance, peint une fois ; il s'efface s'il passe derrière un nuage qu'on relie. */
  drawAmb(ctx, c, t) {
    if (!c.spr) c.spr = sprite(c.pts, c.lobes, { seed: 1460 + (c.x | 0) % 7, line: c.far ? 0.55 : 0.75 }); const v = view(); const s = c.far ? 0.8 : 1;
    if (c.x + c.spr.x0 * s > v.x1 + 20 || c.x + (c.spr.x0 + c.spr.w) * s < v.x0 - 20) return;
    let a = c.far ? 0.7 : 0.92; for (const k of this.clouds) { if (k.name === 'fusee' && k.live) continue; const d = Math.hypot(k.x + k.off[0] - c.x, (k.y + k.off[1] - c.y) * 1.4); a *= 0.15 + 0.85 * smooth(150, 270, d); }
    blitS(ctx, c.spr, c.x, c.y + Math.sin(t * 0.3 + c.x * 0.02) * 1.2, s, a);
  }
  drawCloud(ctx, c, t) {
    const S = SHAPES[c.name]; const bob = c.done ? 0 : Math.sin(t * 0.45 + c.x * 0.01) * 1.4;
    const u = c.done ? clamp((t - c.done) / MORPH, 0, 1) : 0; const mu = easeInOut(u); const k = smooth(0.5, 1, u); const pop = 1 + 0.05 * Math.sin(Math.PI * smooth(0.4, 1, u)); /* le nuage reprend son souffle en devenant l'animal */
    const gone = c.name === 'fusee' && c.live ? clamp((t - c.live - 2.2) / 1, 0, 1) : 0; const fade = c.rest ? clamp((t - c.rest) / 3, 0, 1) : 0; const A = (1 - gone) * (1 - fade * 0.12);
    const ox = c.x + c.off[0], oy = c.y + c.off[1] + bob;
    if (!c.done) { if (!c.spr) c.spr = sprite(c.pts, c.lobes, { seed: 1400 }); blitS(ctx, c.spr, ox, oy, c.sc, c.a); }
    else if (A > 0.01) {
      ctx.save(); ctx.translate(ox, oy); ctx.scale(c.sc * pop, c.sc * pop); ink.local = c.sc;
      const live = c.live ? t - c.live : 0;
      // l'aile du dragon pousse derrière le corps, puis bat
      if (S.wing && k > 0.01) { const [px, py] = S.pivot; ctx.save(); ctx.translate(px, py); ctx.rotate(live ? Math.sin(live * 6) * 0.16 : 0); ctx.scale(k, k * (live ? 1 - Math.abs(Math.sin(live * 6)) * 0.12 : 1)); ctx.translate(-px, -py); if (!c.wingP) c.wingP = flatPoly(S.wing); paintCloud(ctx, c.wingP, [], { a: A, hl: 0, line: 0.95, seed: 1420 }); ctx.restore(); }
      if (c.rest && t - c.rest > 0.3) { if (!c.spr2) c.spr2 = sprite(c.B, [], { hl: 0, line: 1, seed: 1410 }); ctx.restore(); ink.local = 1; blitS(ctx, c.spr2, ox, oy, c.sc, A); ctx.save(); ctx.translate(ox, oy); ctx.scale(c.sc, c.sc); ink.local = c.sc; }
      else {
        const n = NP; const P = c.cur || (c.cur = new Float32Array(n * 2)); const wag = c.name === 'baleine' && live ? Math.sin(live * 4) * 0.32 : 0;
        for (let i = 0; i < n; i++) { const ph = 0.5 + 0.5 * Math.sin((i / n) * TAU * 2 + 0.7); const ui = easeInOut(clamp(u * 1.35 - ph * 0.35, 0, 1)); let x = lerp(c.A[i * 2], c.B[i * 2], ui), y = lerp(c.A[i * 2 + 1], c.B[i * 2 + 1], ui);
          if (wag && x > 58) { const w = smooth(58, 80, x) * wag; const [px, py] = S.pivot; const dx = x - px, dy = y - py; x = px + dx * Math.cos(w) - dy * Math.sin(w); y = py + dx * Math.sin(w) + dy * Math.cos(w); } P[i * 2] = x; P[i * 2 + 1] = y; }
        paintCloud(ctx, P, c.lobes, { a: A, hl: 1 - mu, line: 0.8 + mu * 0.2, seed: 1400 });
      }
      // les détails se dessinent quand la forme est là : œil, joue, sourire, ventre, hublot, flamme
      const da = k * A; if (da > 0.01) {
        for (const d of S.det) stroke(ctx, d, { w: 1.3, a: da * 0.85, double: false, halo: 0.4, seed: 1430 });
        if (S.eye) { const bl = (t % 4.2) < 0.13 ? 0.15 : 1; ctx.globalAlpha = da; ctx.fillStyle = '#35284a'; ctx.beginPath(); ctx.ellipse(S.eye[0], S.eye[1], 2.8, 2.8 * bl, 0, 0, TAU); ctx.fill(); if (bl > 0.5) { ctx.fillStyle = '#fff6e6'; ctx.beginPath(); ctx.arc(S.eye[0] + 0.9, S.eye[1] - 1, 0.9, 0, TAU); ctx.fill(); } }
        if (S.blush) { ctx.globalAlpha = da * 0.4; ctx.fillStyle = '#f59bb0'; ctx.beginPath(); ctx.ellipse(S.blush[0], S.blush[1], 5, 3, 0, 0, TAU); ctx.fill(); }
        if (S.win) { const [wx, wy, wr] = S.win; ctx.globalAlpha = da; const wg = ctx.createRadialGradient(wx - 3, wy - 3, 1, wx, wy, wr); wg.addColorStop(0, '#e8f6ff'); wg.addColorStop(1, '#8fb8e0'); ctx.fillStyle = wg; ctx.beginPath(); ctx.arc(wx, wy, wr, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; stroke(ctx, [blob(wx, wy, wr, wr, 3, 0.03, 20)], { w: 1.4, a: da, double: false, halo: 0.5 }); }
        if (c.name === 'fusee' && live) { const fl = 0.75 + 0.25 * Math.sin(t * 38) + 0.1 * Math.sin(t * 61); const fg = ctx.createLinearGradient(0, 34, 0, 34 + 40 * fl); fg.addColorStop(0, 'rgba(255,240,190,0.95)'); fg.addColorStop(0.5, 'rgba(255,170,90,0.8)'); fg.addColorStop(1, 'rgba(255,110,90,0)'); ctx.globalAlpha = A; ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(-13, 34); ctx.quadraticCurveTo(-8, 34 + 26 * fl, 0, 34 + 42 * fl); ctx.quadraticCurveTo(8, 34 + 26 * fl, 13, 34); ctx.closePath(); ctx.fill(); }
        ctx.globalAlpha = 1;
      }
      ctx.restore(); ink.local = 1;
    }
    // les points à relier : de petites étoiles accrochées au nuage ; celle par où commencer (ou la suivante) pulse si on hésite
    if (c.active && !c.done) {
      const D = S.dots; const dragging = this.drag?.cloud === c; const hes = dragging ? 1 : Math.max(G.nudge || 0, smooth(2.2, 4.5, G.idle || 0));
      const P = D.map((_, i) => this.dotW(c, i)); const app = (i) => clamp((t - c.active) / 0.8 - i * 0.15, 0, 1);
      // les liens déjà tracés : un trait d'or
      if (c.links > 0) { const pts = []; for (let i = 0; i <= c.links; i++) pts.push(P[i].x, P[i].y); stroke(ctx, [pts], { w: 1.9, color: '#ffd98e', a: 0.92, double: true, halo: 1.4, seed: 1450 }); }
      if (dragging) { const q = P[c.links]; ctx.globalAlpha = 0.55; ctx.strokeStyle = '#ffd98e'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(this.drag.x, this.drag.y); ctx.stroke(); ctx.globalAlpha = 1; }
      const focus = dragging ? c.links + 1 : c.links; const beat = 0.5 + 0.5 * Math.sin(t * 2.8); /* la prochaine étoile pulse doucement en permanence (un peu plus si on hésite) */
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < D.length; i++) { const p = P[i]; const on = i <= c.links; const tw = 0.7 + 0.3 * Math.sin(t * 3.1 + i * 1.7); const f = i === focus ? Math.max(hes, 0.6) : 0; const pu = f * beat; const hit = on && c.hit && i === c.links ? Math.max(0, 1 - (t - c.hit) / 0.7) : 0; glow(ctx, p.x, p.y, (on ? 24 : 18) * tw + pu * 18 + hit * 26, 44, app(i) * (on ? 0.5 : 0.28 + pu * 0.4) + hit * 0.4); }
      ctx.globalCompositeOperation = 'source-over';
      for (let i = 0; i < D.length; i++) { const p = P[i]; const on = i <= c.links; const a = app(i); if (a <= 0) continue; const f = i === focus ? Math.max(hes, 0.6) : 0; const tw = 0.9 + 0.1 * Math.sin(t * 3.1 + i * 1.7); const r = (on ? 10.5 : 9.2) * tw * (1 + f * 0.16 * beat) * backOut(a);
        /* une étoile violet foncé, cernée d'un trait d'or lumineux : elle ressort sur le nuage clair */
        const dg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.2); dg.addColorStop(0, 'rgba(34,20,84,0.5)'); dg.addColorStop(1, 'rgba(34,20,84,0)'); ctx.globalAlpha = a; ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(p.x, p.y, r * 2.2, 0, TAU); ctx.fill();
        const rot = Math.sin(t * 0.7 + i) * 0.2; ctx.save(); ctx.shadowColor = 'rgba(255,205,110,0.95)'; ctx.shadowBlur = on ? 11 : 8 + f * 6 * beat; ctx.fillStyle = on ? '#5a38a8' : '#35206f'; star4(ctx, p.x, p.y, r, rot); ctx.fill(); ctx.strokeStyle = on ? '#ffe2a0' : '#ffd27a'; ctx.lineWidth = on ? 2 : 1.7; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
        ctx.globalAlpha = a * 0.7; ctx.fillStyle = on ? '#9a78e6' : '#6a4cb8'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.2, 0, TAU); ctx.fill(); /* un petit cœur plus clair */
        if (f > 0.02) { const T = (t * 0.55 + i * 0.3) % 1; ctx.globalAlpha = a * f * (1 - T) * 0.8; ctx.strokeStyle = '#ffe3a3'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(p.x, p.y, 9 + T * 22, 0, TAU); ctx.stroke(); } }
      ctx.globalAlpha = 1;
    }
    else if (c.done && c.links > 0 && u < 1) { const pts = []; for (let i = 0; i <= c.links; i++) { const p = this.dotW(c, i); pts.push(p.x, p.y); } stroke(ctx, [pts], { w: 1.9, color: '#ffd98e', a: 0.92 * (1 - mu), double: false, halo: 1.4, seed: 1450 }); }
  }
  /** Une petite traînée dorée derrière le doigt : elle s'effile et s'éteint en un instant. */
  drawTrail(ctx) {
    const tr = this.trail; if (!tr || !tr.length) return; const now = G.t; while (tr.length && now - tr[0].t > 0.65) tr.shift(); if (tr.length < 2) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 1; i < tr.length; i++) { const a = 1 - (now - tr[i].t) / 0.65; if (a <= 0) continue; const q = tr[i - 1], r = tr[i]; ctx.strokeStyle = `rgba(255,214,130,${(0.55 * a * a).toFixed(3)})`; ctx.lineWidth = 1 + 5 * a; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(r.x, r.y); ctx.stroke(); ctx.strokeStyle = `rgba(255,246,214,${(0.5 * a * a).toFixed(3)})`; ctx.lineWidth = 0.6 + 1.8 * a; ctx.stroke(); }
    ctx.restore(); const hd = tr[tr.length - 1]; if (now - hd.t < 0.2) glow(ctx, hd.x, hd.y, 22, 44, 0.45);
  }
  light(ctx) {
    const S0 = this.sun(), sx = S0.x, sy = S0.y; glow(ctx, sx, sy, 320, 24, 0.13 + G.warm * 0.05); glow(ctx, sx, sy, 110, 32, 0.24); glow(ctx, sx, sy, 38, 42, 0.38);
    shafts(ctx, [sx - 20, sy, sx + 20, sy], [sx - 520, -60, sx + 160, -60], 36, 0.022, G.t, 7, 13);
    this.drawTrail(ctx);
    for (const f of this.flowers) { const a = clamp(1 - (G.t - f.born) / 1.2, 0, 1); if (a > 0) glow(ctx, f.x, f.y - 10 * f.s, 16, f.h, 0.4 * a); }
    for (const c of this.clouds) if (c.done && !c.rest) glow(ctx, c.x + c.off[0], c.y + c.off[1], 120, 212, 0.12 * clamp((G.t - c.done) / 0.8, 0, 1));
    const h = this.hero; const ch = h.chest(); chestLight(ctx, ch.x, ch.y, 0.55 + smooth(130, 220, this.speed) * 0.3, G.t, [118, 44, 212], Math.sin(h.ph));
  }
}
function obj3(ctx, d, W) { fill(ctx, d, rgb([36, 40, 80], [80, 70, 100], W), 1, 1305, 0.4); stroke(ctx, d, { w: 1.5, a: 0.95, double: true }); }

// =====================================================================================================================
// ---------- Le soir ----------
// =====================================================================================================================
const HZ = 560; const GND = 724; const SUN_X = 288;
const PX = -100, PY = -40, PS = 0.5; // calque de peinture : monde [-100,500]×[-40,560] à demi-résolution
const SKY_CELLS = [12, 16];
function paintHue(y) { const u = clamp(y / HZ, 0, 1); const stops = [[0, 232], [0.3, 262], [0.55, 335], [0.75, 16], [1, 40]]; /* bleu nuit en haut → lavande → rose pâle → pêche → or */ for (let i = 1; i < stops.length; i++) if (u <= stops[i][0]) { const [a, ha] = stops[i - 1], [b, hb] = stops[i]; let d = hb - ha; if (d > 180) d -= 360; if (d < -180) d += 360; return (ha + d * (u - a) / (b - a) + 360) % 360; } return 42; }
function voice(n, pitch = 1) { for (let i = 0; i < n; i++) audio.hiss({ f: rand(420, 760) * pitch, q: 5, a: 0.028, atk: 0.02, dec: rand(0.07, 0.15), delay: i * 0.13 + rand(0, 0.04), type: 'bandpass' }); }

export class Couchant {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.phase = 'intro'; this.blots = []; this.cov = 0; this.covK = 0; this.night = 0; this.flashK = 0; this.callK = 0; this.lastPaint = 0; this.noteT = 0;
    this.cells = new Uint8Array(SKY_CELLS[0] * SKY_CELLS[1]);
    this.paint = document.createElement('canvas'); this.paint.width = 600 * PS; this.paint.height = 600 * PS; this.pg = this.paint.getContext('2d');
    const h = this.hero = new Hero({ x: 112, y: 676, s: 1.05, pose: 'bench' }); h.flip = 1; h.lookX = 0.6; h.hunchK = 0.15; h.boots = '#e7bf4c'; delete h.pose; h.armAFront = true; /* l'autre main, posée sur la cuisse, reste visible */
    const R = seeded(1414); this.R = R;
    this.tufts = []; for (let i = 0; i < 120; i++) { const x = R() * 900 - 250; const d = R(); this.tufts.push({ x, y: GND - 6 + d * d * 140, s: 0.7 + d * 0.8 }); } this.tufts.sort((a, b) => a.y - b.y);
    this.wild = []; for (let i = 0; i < 40; i++) { const x = R() * 900 - 250; const d = R(); this.wild.push(mkFlower(R, x, GND + d * d * 130, 0.8 + d * 0.5)); } this.wild.sort((a, b) => a.y - b.y);
    this.town = Array.from({ length: 34 }, () => ({ x: R() * 700 - 150, y: 600 + R() * 26, p: R() * TAU, h: 30 + R() * 20 }));
    this.stars = Array.from({ length: 160 }, () => ({ x: R() * 900 - 250, y: R() * 520 - 40, r: 0.4 + R() * 1.2, p: R() * TAU }));
    this.flies = Array.from({ length: 16 }, () => ({ x: R() * 500 - 50, y: 680 + R() * 120, p: R() * TAU }));
    this.lineAbove = true; /* les phrases flottent au-dessus du personnage, pas parmi les fleurs */
    this.frame = { x: 238, y: 380, w: 220, h: 156 }; this.snap = null; this.pol = null;
  }
  get sunY() { return lerp(392, 532, easeInOut(this.covK)) + this.night * 60; }
  /** Peindre le ciel : l'aide disparaît dès les premiers traits, le doigt peint toujours (pas d'avance rapide). */
  get noFF() { return this.phase === 'paint'; }
  async enter() {
    const h = this.hero; camSet(200, 440, 1); audio.loop('wind', true, 0.28); audio.open(0.8); if (!audio.musicOn) audio.startMusic();
    if (!this.opts.replay) await card('Chapitre quatorze', 'Ce qui demeure', 2.2);
    stamp('le même jour, plus tard'); await sleep(0.6);
    await say('Le ciel est tout gris.', { hold: 1.6 }); h.lookX = 0.7; await sleep(0.3); await say('Il manque quelque chose.', { hold: 1.6 });
    // 1. peindre le coucher de soleil
    this.phase = 'paint'; this.hint = { kind: 'stroke', x: 120, y: 250, x2: 320, y2: 300, label: 'Peins le ciel du bout du doigt', key: 'paint', any: true };
    /* l'indice reste tant que le ciel n'est pas assez peint, et revient si le doigt s'arrête */
    const pH = this.hint; await until(() => { this.hint = this.cov < 0.3 && (this.cov < 0.08 || G.idle > 2.5) ? pH : null; if (this.cov > 0.22 && !this.saidA) { this.saidA = 1; say('Un peu de rose, là.', { hold: 1.4 }); } return this.cov >= 0.42 || (this.cov > 0.26 && G.idle > 2.5) || (this.inked || 0) > 1800; }); /* ou assez de gestes, même au même endroit : les couleurs s'étendent seules */
    this.hint = null; this.phase = 'bleed'; this.drag = null; await this.bleed(); h.smileX = 0.4; await say('Voilà.', { hold: 1.2 }); await sleep(0.4);
    // 2. la photo : le vieil appareil instantané
    await say('Il faut garder ça.', { hold: 1.4 }); this.camK = 0; this.phase = 'raise'; await tween((u) => { this.camK = u; }, 1.1);
    this.phase = 'frame'; this.hint = { kind: 'tap', x: this.frame.x, y: this.frame.y, label: 'Touche pour prendre la photo', key: 'shoot', pace: 0.8 };
    await until(() => this.shot); this.hint = null; await sleep(0.2);
    this.phase = 'photo'; await tween((u) => { this.camK = 1 - u; }, 0.9); await until(() => this.pol && this.pol.done);
    // 3. un coup de fil
    this.phase = 'think'; await say('J’ai envie d’appeler quelqu’un.', { hold: 1.8 }); this.phoneK = 0; await tween((u) => { this.phoneK = u; }, 0.8);
    this.phase = 'call'; const ph = this.phonePos(); this.hint = { kind: 'hold', x: ph.x, y: ph.y, label: 'Garde le doigt sur le téléphone', key: 'call', pace: 0.8 };
    await until(() => this.callK >= 1); this.hint = null; this.phase = 'talk'; haptic('soft');
    for (let i = 0; i < 2; i++) { audio.note(16, { kind: 'glass', vel: 0.12 }); audio.note(14, { kind: 'glass', vel: 0.1, delay: 0.18 }); await sleep(1.2); }
    audio.thock(300, 0.06); await sleep(0.4); h.smileX = 0.3; /* un petit sourire attendri, dès qu'elle décroche */
    await say('Maman ?', { hold: 1.2 }); voice(7); await say('« Mon grand ! Tout va bien ? »', { kind: 'quiet', hold: 1.8, pos: 'high' });
    await say('Oui. Oui, ça va.', { hold: 1.4 }); voice(6, 0.95); await say('« Il s’est passé quelque chose ? »', { kind: 'quiet', hold: 1.8, pos: 'high' });
    h.closeT = 0.4; await say('Non. Rien.', { hold: 1.2 }); h.closeT = 0; await say('Je voulais juste t’entendre.', { hold: 2 });
    await sleep(0.8); voice(5, 0.9); await say('« … Ça me fait plaisir, tu sais. »', { kind: 'quiet', hold: 2.2, pos: 'high' }); h.blushX = 0.5; h.smileX = 0.6;
    await say('Je regarde le coucher de soleil.', { hold: 1.8 }); voice(4, 1.05); await say('« Moi aussi, d’ici. »', { kind: 'quiet', hold: 2.4, pos: 'high' });
    await sleep(0.6);
    const first = await gather(this, 'couchant', { x: h.chest().x + 30, y: h.chest().y - 10 });
    if (!first) return;
    // il raccroche ; les premières étoiles
    this.phase = 'night'; audio.thock(260, 0.05); await tween((u) => { this.callK = 1 - u; this.phoneK = 1 - u; }, 1.0);
    /* la nuit tombe d'un seul mouvement, y compris pendant qu'il parle (sinon elle s'arrêtait à 0,6 et la scène ne passait jamais la main) */
    warmTo(0.99); const t0 = G.t; until(() => { this.night = clamp((G.t - t0) / 6, 0, 1); return this.night >= 1; }); await until(() => this.night >= 0.6);
    h.lookX = 0.2; await say('Les premières étoiles.', { hold: 1.8 }); await until(() => this.night >= 1); await sleep(1); this.dir.next();
  }
  /** Quand assez de ciel est peint, les couleurs encore humides se rejoignent toutes seules et finissent le ciel. */
  async bleed() {
    audio.swell?.(1, 4); audio.arp([2, 4, 7, 9, 11, 14], { kind: 'bell', vel: 0.16, gap: 0.14 });
    const order = []; for (let j = 0; j < SKY_CELLS[1]; j++) for (let i = 0; i < SKY_CELLS[0]; i++) if (!this.cells[j * SKY_CELLS[0] + i]) order.push([i, j]);
    order.sort((a, b) => a[1] - b[1] + (Math.random() - 0.5) * 3);
    const t0 = G.t; let k = 0; await until(() => { const u = clamp((G.t - t0) / 2.6, 0, 1); const n = Math.floor(u * order.length); while (k < n) { const [i, j] = order[k++]; const x = (i + 0.5) / SKY_CELLS[0] * 400 + rand(-10, 10), y = (j + 0.5) / SKY_CELLS[1] * HZ + rand(-10, 10); this.blot(x, y, rand(26, 40), 0.16); } return u >= 1; });
    this.cov = 1;
  }
  blot(x, y, r, a = 0.22) {
    const hh = paintHue(y) + rand(-10, 10) + (Math.abs(x - SUN_X) < 90 && y > 380 ? -12 : 0); this.blots.push({ x, y, r, h: hh, a, t: G.t });
    const [cw, ch] = SKY_CELLS; const i0 = Math.floor((x - r) / 400 * cw), i1 = Math.floor((x + r) / 400 * cw), j0 = Math.floor((y - r) / HZ * ch), j1 = Math.floor((y + r) / HZ * ch);
    for (let j = Math.max(0, j0); j <= Math.min(ch - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(cw - 1, i1); i++) { const cx = (i + 0.5) / cw * 400, cy = (j + 0.5) / ch * HZ; if (dist(cx, cy, x, y) < r * 0.9) this.cells[j * cw + i] = 1; }
    let s = 0; for (const c of this.cells) s += c; this.cov = Math.max(this.cov, s / this.cells.length);
  }
  bake(b, R) { const g = this.pg; const x = (b.x - PX) * PS, y = (b.y - PY) * PS, r = R * PS; const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `hsla(${b.h},58%,70%,${b.a * 0.75})`); gr.addColorStop(0.7, `hsla(${b.h},52%,64%,${b.a * 0.6})`); gr.addColorStop(0.9, `hsla(${b.h - 6},50%,56%,${b.a * 0.85})`); gr.addColorStop(1, `hsla(${b.h},50%,58%,0)`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  /** Le téléphone : posé dans la main sur la cuisse, puis monté contre l'oreille (à gauche du visage, vu de trois quarts : jamais devant l'œil). */
  phonePos() { const h = this.hero; const hd = h.head(); const rest = { x: h.x + 34 * h.s, y: h.y - 10 * h.s }; const ear = { x: hd.x - 13 * h.s, y: hd.y + 9 * h.s }; const k = easeInOut(this.callK || 0); return { x: lerp(rest.x, ear.x, k), y: lerp(rest.y, ear.y, k) }; }
  /** Inclinaison du téléphone : à plat dans la main, puis vertical, dans le prolongement de la tête qui s'incline vers lui. */
  phoneAng() { const lk = easeInOut(this.callK || 0); return lerp(-0.5, (this.hero.tiltS || 0) - 0.03, lk); }
  drawPhone(ctx) {
    const pk = easeInOut(this.phoneK || 0); if (pk < 0.01) return; const p = this.phonePos(); const lk = easeInOut(this.callK || 0); const sc = this.hero.s;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(this.phoneAng()); ctx.scale(sc, sc); ctx.globalAlpha = Math.min(1, pk * 1.4);
    const w = lerp(8, 5.6, lk), hh = lerp(10, 14, lk); const d = `M${-w + 2} ${-hh} L${w - 2} ${-hh} Q${w} ${-hh} ${w} ${-hh + 2} L${w} ${hh - 2} Q${w} ${hh} ${w - 2} ${hh} L${-w + 2} ${hh} Q${-w} ${hh} ${-w} ${hh - 2} L${-w} ${-hh + 2} Q${-w} ${-hh} ${-w + 2} ${-hh} Z`;
    fill(ctx, d, '#1a1838', 1, 1460, 0); stroke(ctx, d, { w: 1.1, double: false });
    /* à plat : l'écran s'allume (il sonne) ; contre l'oreille, on ne voit plus que la tranche, et un filet de lumière côté joue */
    const ring = this.phase === 'call' ? 0.6 + 0.4 * Math.sin(G.t * 5) : 0.5; ctx.fillStyle = `rgba(158,196,255,${0.5 * ring * (1 - lk)})`; ctx.fillRect(-w + 2, -hh + 2, 2 * w - 4, 2 * hh - 4);
    if (lk > 0.05) { ctx.strokeStyle = `rgba(176,206,255,${0.7 * lk})`; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w - 0.6, -hh + 3); ctx.lineTo(w - 0.6, hh - 3); ctx.stroke(); ctx.fillStyle = `rgba(20,16,50,${0.9 * lk})`; ctx.beginPath(); ctx.arc(0, -hh + 3.4, 0.9, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  update(dt) {
    const h = this.hero; this.covK = lerp(this.covK, this.cov, 1 - Math.exp(-dt * 1.2));
    // la peinture sèche : on la fixe dans le calque
    const keep = []; for (const b of this.blots) { const u = (G.t - b.t) / 1.5; if (u >= 1) this.bake(b, b.r * 1.55); else keep.push(b); } this.blots = keep;
    // les gestes du personnage
    const ck = easeInOut(this.camK || 0), pk = easeInOut(this.phoneK || 0), lk = easeInOut(this.callK || 0); const hd = h.head();
    if (ck > 0.01) { const cx = hd.x + 26 * h.s, cy = hd.y + 8 * h.s; h.grab('a', cx - 6, cy + 6, ck); h.grab('b', cx + 6, cy + 8, ck); h.setHand('a', 'grip'); h.setHand('b', 'grip'); h.closeT = ck > 0.8 ? 0.5 : 0; }
    else if (pk > 0.01) { const p = this.phonePos(); const a = this.phoneAng(), co = Math.cos(a), si = Math.sin(a); const ox = lerp(-2, -1 * co - 10.5 * si, lk) * h.s, oy = lerp(4, -1 * si + 10.5 * co, lk) * h.s; h.grab('b', p.x + ox, p.y + oy, pk); h.setHand('b', 'hold'); h.grab('a', null); h.closeT = lk > 0.9 && this.phase === 'talk' ? h.closeT : 0; }
    else { h.grab('a', null); h.grab('b', null); h.setHand('a', 'relax'); h.setHand('b', 'relax');
      if (this.phase === 'paint' && (G.nudge || 0) > 0.2) { h.grab('b', h.x + 70, h.y - 110, (G.nudge || 0) * 0.8); h.setHand('b', 'point'); } }
    h.tilt = -0.15 * lk; /* la tête s'incline doucement vers le téléphone */
    if (this.phase === 'call') { if (this.holding) this.callK = Math.min(1, this.callK + dt / 1.2); else this.callK = Math.max(0, this.callK - dt * 1.5); }
    h.update(dt);
    if (this.pol) { const P = this.pol; P.t += dt; if (P.t > 4.8 && !P.done) P.done = true; }
    this.flashK = Math.max(0, this.flashK - dt * 2.2);
    if (Math.random() < dt * 0.3) audio.bird(rand(-0.6, 0.6), rand(0.9, 1.15));
    if (this.night > 0.3 && Math.random() < dt * 0.5) audio.note(audio.snap(14 + ((Math.random() * 4) | 0)), { kind: 'glass', vel: 0.05 });
  }
  down(p) {
    if (this.phase === 'paint') { this.drag = { x: p.x, y: p.y }; this.paintAt(p.x, p.y, 0); return; }
    if (this.phase === 'frame') { const F = this.frame; this.drag = { x0: p.x, y0: p.y, fx: F.x, fy: F.y, moved: 0 }; return; }
    if (this.phase === 'photo' && this.pol && this.pol.t > 1.5) { this.pol.t = Math.max(this.pol.t, 4.2); return; }
    if (this.phase === 'call') { const ph = this.phonePos(); if (dist(p.x, p.y, ph.x, ph.y) < 60 || p.y > 560) { this.holding = true; haptic('tick'); audio.thock(240, 0.05); } }
  }
  move(p) {
    if (this.phase === 'paint' && this.drag) { const d = dist(this.drag.x, this.drag.y, p.x, p.y); const n = Math.ceil(d / 9); for (let i = 1; i <= n; i++) this.paintAt(lerp(this.drag.x, p.x, i / n), lerp(this.drag.y, p.y, i / n), d); this.drag = { x: p.x, y: p.y }; this.inked = (this.inked || 0) + d; G.idle = 0; return; }
    if (this.phase === 'frame' && this.drag && this.drag.fx != null) { const F = this.frame; F.x = clamp(this.drag.fx + p.x - this.drag.x0, 110, 290); F.y = clamp(this.drag.fy + p.y - this.drag.y0, 120, 500); if (this.hint?.key === 'shoot') { this.hint.x = F.x; this.hint.y = F.y; } this.drag.moved = Math.max(this.drag.moved, dist(p.x, p.y, this.drag.x0, this.drag.y0)); G.idle = 0; }
  }
  up() {
    if (this.phase === 'frame' && this.drag && this.drag.fx != null && this.drag.moved < 14 && !this.shot) this.shoot();
    this.drag = null; this.holding = false;
  }
  paintAt(x, y, sp) {
    if (y > HZ + 10 || y < -40) return; this.blot(x + rand(-4, 4), y + rand(-4, 4), rand(18, 28) + Math.min(14, sp * 0.3));
    if (G.t - this.noteT > 0.16) { this.noteT = G.t; audio.note(audio.snap(Math.round(lerp(16, 4, clamp(y / HZ, 0, 1)))), { kind: 'glass', vel: 0.07, pan: clamp((x - 200) / 260, -0.7, 0.7) }); audio.hiss({ f: 1600, q: 0.6, a: 0.018, dec: 0.12 }); }
  }
  shoot() {
    this.shot = true; this.snapReq = true; this.flashK = 1; audio.thock(420, 0.14); audio.hiss({ f: 5200, q: 1.2, a: 0.08, dec: 0.03 }); audio.hiss({ f: 3000, q: 1, a: 0.05, dec: 0.05, delay: 0.09 }); haptic('strong');
    setTimeout(() => { audio.hiss({ f: 900, f2: 1400, q: 1.5, a: 0.04, atk: 0.05, dec: 0.5, dur: 0.8 }); }, 350);
    this.pol = { t: 0, done: false };
  }
  // ---------- dessin ----------
  draw(ctx) {
    const v = view(); const t = G.t; const h = this.hero; const k = this.covK; const nt = this.night;
    const top = rgb(rgb3([40, 42, 64], [22, 26, 70], k), [8, 10, 34], nt), mid = rgb(rgb3([78, 80, 100], [66, 60, 120], k), [20, 22, 60], nt), low = rgb(rgb3([118, 118, 126], [150, 100, 110], k), [44, 34, 74], nt);
    skyGrad(ctx, v.y0 - 10, HZ + 40, [[0, top], [0.6, mid], [1, low]]);
    // étoiles du soir
    if (nt > 0.05) { ctx.fillStyle = INK; for (const s of this.stars) { if (s.x < v.x0 || s.x > v.x1 || s.y > HZ) continue; ctx.globalAlpha = clamp(nt * 1.4 - (s.y + 40) / 900, 0, 1) * (0.5 + 0.4 * Math.sin(t * 1.4 + s.p)); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    // le soleil, sous la peinture
    const sy = this.sunY; ctx.fillStyle = rgb([210, 200, 190], [255, 214, 140], k); ctx.globalAlpha = 0.9 * (1 - nt * 0.9); ctx.beginPath(); ctx.arc(SUN_X, sy, 30, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    // la peinture : sèche (calque) puis humide (vivante)
    ctx.globalAlpha = 1 - nt * 0.55; ctx.drawImage(this.paint, PX, PY, 600, 600); ctx.globalAlpha = 1;
    for (const b of this.blots) { const u = clamp((t - b.t) / 1.5, 0, 1); const R = b.r * lerp(0.5, 1.55, easeOut(u)); const gr = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, R); gr.addColorStop(0, `hsla(${b.h},58%,70%,${b.a * 0.75})`); gr.addColorStop(0.7, `hsla(${b.h},52%,64%,${b.a * 0.6})`); gr.addColorStop(0.9, `hsla(${b.h - 6},50%,56%,${b.a * 0.85})`); gr.addColorStop(1, `hsla(${b.h},50%,58%,0)`); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, TAU); ctx.fill(); }
    // l'indice dans le décor : une traînée dorée qui attend le pinceau
    if (this.phase === 'paint' && (G.nudge || 0) > 0.01 && this.cov < 0.1) { const n = G.nudge; ctx.globalAlpha = n * (0.18 + 0.1 * Math.sin(t * 2)); ctx.strokeStyle = 'hsl(40,80%,70%)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(140, 300); ctx.quadraticCurveTo(220, 260, 300, 310); ctx.stroke(); ctx.globalAlpha = 1; }
    // nuages fins
    const cl = rgb([150, 150, 160], [250, 190, 170], k); ctx.strokeStyle = cl; for (const [x0, y0, w] of [[40, 180, 160], [210, 120, 120], [180, 330, 190], [-40, 420, 140]]) { const x = x0 + Math.sin(t * 0.05 + y0) * 12; ctx.globalAlpha = 0.35 * (1 - nt); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y0); ctx.quadraticCurveTo(x + w * 0.5, y0 - 6, x + w, y0 + 2); ctx.stroke(); stroke(ctx, `M${N(x + 10)} ${y0 + 4} Q${N(x + w * 0.5)} ${y0 - 2} ${N(x + w - 8)} ${y0 + 5}`, { w: 0.8, a: 0.4 * (1 - nt), double: false, halo: 0 }); } ctx.globalAlpha = 1;
    // les collines au loin, en couches de brume
    const LAY = [['M-300 568 Q-180 520 -60 548 Q60 506 180 544 Q300 512 420 546 Q540 518 700 556 L700 620 L-300 620 Z', [70, 70, 104], [150, 96, 130], 0.55], ['M-300 590 Q-140 556 20 580 Q160 548 300 578 Q440 556 700 584 L700 640 L-300 640 Z', [52, 54, 90], [110, 70, 110], 0.4]];
    LAY.forEach(([d, a, b, hz], i) => { fill(ctx, d, rgb(rgb3(a, b, k), [24, 24, 60], nt), 1, 1401 + i, 0.4); stroke(ctx, d, { w: 1, a: 0.4, double: false, halo: 0.3 }); });
    // le lac, qui reflète le ciel peint
    const lake = 'M-300 612 Q-100 600 120 606 Q320 598 700 608 L700 640 Q300 652 -300 646 Z'; fill(ctx, lake, rgb([60, 62, 96], [40, 40, 90], nt), 1, 1410, 0.2);
    ctx.save(); ctx.clip(new Path2D(lake)); ctx.globalAlpha = 0.6 * (1 - nt * 0.5); ctx.translate(0, 2 * 608); ctx.scale(1, -1); ctx.drawImage(this.paint, PX, 380, 600, 180, PX, 590, 600, 30); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.5 * (1 - nt); ctx.strokeStyle = 'hsl(40,90%,80%)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < 6; i++) { const yy = 612 + i * 4.5, w = 30 - i * 3 + Math.sin(t * 2 + i) * 4; ctx.moveTo(SUN_X - w, yy); ctx.lineTo(SUN_X + w, yy); } ctx.stroke(); ctx.restore();
    stroke(ctx, lake, { w: 0.9, a: 0.4, double: false });
    // le village : quelques lumières qui s'allument
    for (const l of this.town) { const a = (0.3 + nt * 0.6) * (0.6 + 0.4 * Math.sin(t * 0.7 + l.p)); ctx.fillStyle = hsl(l.h, 82, a); ctx.fillRect(l.x, l.y, 2.4, 2.4); }
    // la colline au premier plan, le banc, un arbre
    const hill = `M${N(v.x0 - 40)} ${GND - 30} Q20 ${GND - 50} 160 ${GND - 34} Q300 ${GND - 20} ${N(v.x1 + 40)} ${GND - 10} L${N(v.x1 + 40)} ${N(v.y1 + 10)} L${N(v.x0 - 40)} ${N(v.y1 + 10)} Z`;
    fill(ctx, hill, rgb(rgb3([30, 36, 70], [44, 40, 80], k), [16, 18, 46], nt), 1, 1420, 0.6); stroke(ctx, hill, { w: 1.3, a: 0.6, double: false });
    this.tree(ctx, 352, GND - 14, t, nt);
    const bench = 'M50 676 L190 676 L190 684 L50 684 Z M60 684 L56 722 M180 684 L184 722 M48 642 L192 642 L192 650 L48 650 Z M60 650 L60 676 M180 650 L180 676';
    fill(ctx, 'M50 676 L190 676 L190 684 L50 684 Z M48 642 L192 642 L192 650 L48 650 Z', '#2a2140', 1, 1430, 0.5); stroke(ctx, bench, { w: 1.4, seed: 1430 });
    this.grass(ctx, v, -1e9, 726);
    h.draw(ctx, (c) => this.drawPhone(c)); this.props(ctx);
    this.grass(ctx, v, 726, 1e9);
    if (nt > 0.1) { ctx.globalCompositeOperation = 'lighter'; for (const f of this.flies) { const x = f.x + Math.sin(t * 0.6 + f.p) * 20, y = f.y + Math.sin(t * 0.9 + f.p * 2) * 12; glow(ctx, x, y, 10, 60, nt * 0.5 * (0.5 + 0.5 * Math.sin(t * 3 + f.p))); } ctx.globalCompositeOperation = 'source-over'; }
  }
  tree(ctx, x, y, t, nt) {
    const sw = Math.sin(t * 0.8) * 2; const d = `M${x - 6} ${y} Q${x - 2} ${y - 50} ${x + 10} ${y - 96} M${x + 2} ${y - 50} Q${x + 24} ${y - 70} ${x + 40} ${y - 80} M${x + 4} ${y} Q${x + 8} ${y - 50} ${x + 14} ${y - 96}`;
    stroke(ctx, d, { w: 2, seed: 1440 }); for (let i = 0; i < 4; i++) { const [cx, cy, r] = [[x + 14, y - 112, 30], [x - 12, y - 92, 24], [x + 40, y - 92, 24], [x + 22, y - 136, 22]][i]; const b = blob(cx + sw * (1 + i * 0.3), cy, r, r * 0.8, 1441 + i, 0.14, 26); fill(ctx, [b], rgb([30, 38, 70], [16, 18, 46], nt), 1, 1441 + i, 0.6); stroke(ctx, [b], { w: 1.2, a: 0.8, seed: 1441 + i }); }
  }
  grass(ctx, v, ya, yb) { const t = G.t; const polys = []; for (const q of this.tufts) { if (q.y < ya || q.y >= yb || q.x < v.x0 - 20 || q.x > v.x1 + 20) continue; tuftPoly(polys, q.x, q.y, q.s, Math.sin(t * 1.3 + q.x * 0.02) * 2 * q.s); } stroke(ctx, polys, { w: 1, a: 0.55, double: false, halo: 0.3 }); for (const f of this.wild) if (f.y >= ya && f.y < yb) flower(ctx, f, 1, t); }
  props(ctx) {
    const h = this.hero; const ck = easeInOut(this.camK || 0); const pk = easeInOut(this.phoneK || 0);
    if (ck > 0.01) { // l'appareil instantané, à hauteur du visage
      const a = h.hand('a'), b = h.hand('b'); const x = (a.x + b.x) / 2 + 4, y = (a.y + b.y) / 2 - 8; ctx.save(); ctx.translate(x, y); ctx.globalAlpha = Math.min(1, ck * 1.5);
      const d = 'M-14 -12 L16 -12 Q20 -12 20 -8 L20 12 Q20 16 16 16 L-14 16 Q-18 16 -18 12 L-18 -8 Q-18 -12 -14 -12 Z'; fill(ctx, d, '#e9e1cf', 1, 1450, 0.4); stroke(ctx, d, { w: 1.4, double: false });
      fill(ctx, [blob(8, 3, 8, 8, 1451, 0.02, 16)], '#2b2846', 1, 1451, 0.2); stroke(ctx, [blob(8, 3, 8, 8, 1451, 0.02, 16)], { w: 1.2, double: false }); ctx.fillStyle = '#9ec4ff'; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.arc(10, 1, 2.4, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = '#e25b4b'; ctx.fillRect(-14, -8, 5, 4); ctx.restore(); }
  }
  light(ctx) {
    const k = this.covK; const nt = this.night; const sy = this.sunY;
    glow(ctx, SUN_X, sy, 260 * (0.5 + k * 0.7), 30, (0.08 + k * 0.22) * (1 - nt)); glow(ctx, SUN_X, sy, 60, 40, (0.2 + k * 0.4) * (1 - nt)); glow(ctx, SUN_X, 616, 70, 30, (0.1 + k * 0.2) * (1 - nt));
    if (k > 0.2) shafts(ctx, [SUN_X - 40, sy, SUN_X + 40, sy], [-120, 860, 300, 860], 26, 0.03 * k * (1 - nt), G.t, 6, 14);
    for (const b of this.blots) glow(ctx, b.x, b.y, b.r * 0.9, b.h, 0.1 * (1 - (G.t - b.t) / 1.5));
    const h = this.hero; const c = h.chest(); chestLight(ctx, c.x, c.y, 0.45 + k * 0.3, G.t, [312, 30, 44], Math.sin(h.ph));
    if (this.phoneK > 0.3) { const p = this.phonePos(); glow(ctx, p.x, p.y, 26, 214, 0.18 * this.phoneK); }
    // capture de la photo : ce que voit le viseur, tel quel
    if (this.snapReq) { this.snapReq = false; const F = this.frame; const a = toScreen(F.x - F.w / 2, F.y - F.h / 2), b = toScreen(F.x + F.w / 2, F.y + F.h / 2); const c2 = document.createElement('canvas'); c2.width = 240; c2.height = 170; const g = c2.getContext('2d');
      try { g.drawImage(ctx.canvas, a.x * G.dpr, a.y * G.dpr, (b.x - a.x) * G.dpr, (b.y - a.y) * G.dpr, 0, 0, 240, 170); } catch { /* rien */ } this.snap = c2; }
  }
  front(ctx) {
    const t = G.t;
    if (this.phase === 'frame' || (this.phase === 'raise' && this.camK > 0.5)) { // le viseur : quatre coins, rien d'autre
      const F = this.frame; const a = this.phase === 'frame' ? 1 : (this.camK - 0.5) * 2; const sunIn = Math.abs(SUN_X - F.x) < F.w / 2 - 10 && Math.abs(this.sunY - F.y) < F.h / 2 - 6; const L = 22; const x0 = F.x - F.w / 2, x1 = F.x + F.w / 2, y0 = F.y - F.h / 2, y1 = F.y + F.h / 2;
      ctx.globalAlpha = 0.25 * a; ctx.fillStyle = '#050a1f'; ctx.fillRect(view().x0 - 20, view().y0 - 20, 2000, y0 - view().y0 + 20); ctx.fillRect(view().x0 - 20, y1, 2000, 2000); ctx.fillRect(view().x0 - 20, y0, x0 - view().x0 + 20, F.h); ctx.fillRect(x1, y0, 2000, F.h);
      const c = sunIn ? 'hsl(42,90%,72%)' : INK; const d = `M${x0} ${y0 + L} L${x0} ${y0} L${x0 + L} ${y0} M${x1 - L} ${y0} L${x1} ${y0} L${x1} ${y0 + L} M${x1} ${y1 - L} L${x1} ${y1} L${x1 - L} ${y1} M${x0 + L} ${y1} L${x0} ${y1} L${x0} ${y1 - L}`;
      stroke(ctx, d, { w: 2, color: c, a: a * (sunIn ? 0.8 + 0.2 * Math.sin(t * 5) : 0.75), double: false });
      if (this.phase === 'frame') { ctx.globalAlpha = 0.5 * (0.6 + 0.4 * Math.sin(t * 3)); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(F.x, F.y, 6, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    }
    if (this.pol && this.snap) this.drawPolaroid(ctx);
    if (this.flashK > 0.01) { const v = view(); ctx.globalAlpha = this.flashK * 0.85; ctx.fillStyle = '#fff8ec'; ctx.fillRect(v.x0 - 20, v.y0 - 20, v.x1 - v.x0 + 40, v.y1 - v.y0 + 40); ctx.globalAlpha = 1; }
  }
  drawPolaroid(ctx) {
    const P = this.pol; const t = P.t; const out = easeOut(clamp(t / 0.9, 0, 1)); const fly = easeInOut(clamp((t - 0.9) / 0.9, 0, 1)); const leave = easeInOut(clamp((t - 5.4) / 0.8, 0, 1)); if (leave >= 1) return;
    const h = this.hero; const hd = h.head(); const sx = hd.x + 30, sy0 = hd.y + 20; const x = lerp(sx, 200, fly) + leave * 260, y = lerp(sy0 + out * 26, 440, fly) + leave * 120; const sc = lerp(0.25, 1, fly) * (1 - leave * 0.4); const rot = lerp(0.1, -0.05, fly) + leave * 0.5;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ink.local = sc;
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#01030c'; ctx.fillRect(-96, -100, 200, 226); ctx.globalAlpha = 1;
    const card = 'M-100 -108 L100 -108 L100 118 L-100 118 Z'; fill(ctx, card, '#efe6d2', 1, 1470, 0.3); stroke(ctx, card, { w: 1.4, double: false, color: '#c9b99a' });
    ctx.drawImage(this.snap, -88, -96, 176, 124);
    const dev = clamp((t - 1.0) / 3.6, 0, 1); ctx.globalAlpha = 1 - easeInOut(dev); ctx.fillStyle = '#3a3a48'; ctx.fillRect(-88, -96, 176, 124); ctx.globalAlpha = (1 - dev) * 0.4; ctx.fillStyle = '#d9b48a'; ctx.fillRect(-88, -96, 176, 124); ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(40,30,40,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(-88, -96, 176, 124);
    if (dev > 0.5) handText(ctx, 'le soir où j’ai peint le ciel', -78, 70, { size: 17, font: 'Caveat', color: '#3b2a3a', a: clamp((dev - 0.5) * 3, 0, 1), seed: 5, jitter: 0.6 });
    ctx.restore(); ink.local = 1;
  }
}
const rgb3 = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t)));
