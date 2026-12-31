/**
 * Foot & Cultures : les effets du Buteur, d'Onze d'or, de Fennec, de Zellige, de la Rose des sables, de Donut Pop et de la Perle des Comores.
 * Même règle que collection.ts : tout est tracé à partir du temps écoulé et d'une graine commune, donc identique chez les joueurs et les spectateurs. Rien ne touche à la physique.
 */
import { AURAS } from './balls.ts';
import { autour, flotte, sc, seme, tall, tw } from './collection.ts';
import { back, cl, ease, type F, FIN, fly, halo, hash, rays, ribbon as turn, ring, show, span, TAU } from './finish.ts';
import { type Ctx, curve, fleur, lum, type P, put, trace } from './formes.ts';
import { BOUNCE } from './rebonds.ts';
import { type Scene, SCENES, spot } from './scenes.ts';
import { type C, circ, each, fill, FX, haze, line, petal, pick, poly, ribbon, sparksOf, star } from './trails.ts';
const { sin, cos, PI, abs, floor, min, max } = Math;
const GOLD = '#ffd257', PALE = '#fff3c0', HERBE = '#5fd23c', ROUGE = '#e0263a', VERT = '#0f8a4a';

// ================================================================ dessins
/** Étoile à cinq branches. */
const etoile = (g: Ctx, c: string, c2 = '') => { g.beginPath(); for (let i = 0; i < 10; i++) { const w = i * 0.62832 - PI / 2, r = i & 1 ? 0.42 : 1; g.lineTo(cos(w) * r, sin(w) * r); } g.closePath(); fill(g, c); if (c2) line(g, c2, 0.16); };
/** Ballon : hexagones clairs, pentagones foncés. */
function ballon(g: Ctx, c: string, c2: string, seam: string, turn = 0) {
  circ(g); fill(g, c); g.save(); circ(g); g.clip(); g.rotate(turn); const pent = (x: number, y: number, r: number, a: number) => { g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(x + cos(a + i * 1.2566) * r, y + sin(a + i * 1.2566) * r); g.closePath(); fill(g, c2); line(g, seam, 0.06); };
  g.beginPath(); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - PI / 2; g.moveTo(cos(a) * 0.36, sin(a) * 0.36); g.lineTo(cos(a) * 0.68, sin(a) * 0.68); for (const s of [-0.4, 0.4]) { g.moveTo(cos(a) * 0.68, sin(a) * 0.68); g.lineTo(cos(a + s) * 0.86, sin(a + s) * 0.86); } } line(g, seam, 0.07);
  pent(0, 0, 0.36, -PI / 2); for (let i = 0; i < 5; i++) { const a = i * 1.2566 - PI / 2 + 0.6283; pent(cos(a) * 1.02, sin(a) * 1.02, 0.34, a + PI); } g.restore(); circ(g, 0.97); line(g, seam, 0.07);
}
/** Touffe d'herbe. */
const touffe = (g: Ctx, k = 1) => { for (const [w, l, c] of [[-0.75, 0.85, '#2f9a24'], [0.75, 0.85, '#2f9a24'], [-0.36, 1.15, '#4cc22e'], [0.36, 1.15, '#4cc22e'], [0, 1.35, '#8bea4a']] as const) { g.save(); g.rotate(w); g.beginPath(); g.moveTo(-0.2, 0.1); g.quadraticCurveTo(-0.12, -l * k * 0.6, 0, -l * k); g.quadraticCurveTo(0.2, -l * k * 0.5, 0.2, 0.1); fill(g, c); g.restore(); } };
const brin = (g: Ctx, c: string) => { g.beginPath(); g.moveTo(-1.1, 0.15); g.quadraticCurveTo(0, -0.75, 1.1, -0.1); g.quadraticCurveTo(0, 0.25, -1.1, 0.15); fill(g, c); };
/** Confetti : une petite bande qui se plie en tournant. */
const conf = (cols: string[]) => (g: Ctx, h: number) => { g.scale(1, 0.25 + 0.75 * abs(cos(h * 40 + g.globalAlpha * 9))); g.fillStyle = pick(cols, h); g.fillRect(-1, -0.45, 2, 0.9); };
/** But vu de face, derrière le trou : le filet se tend quand la balle entre ; `k` : il sort de terre, `z` : le filet recule. */
function but(g: Ctx, k: number, z: number) {
  const W = 2.9, H = 3.1 * k, D = 1.15, y0 = 0.35; g.lineCap = 'round';
  const N = (u: number, v: number): P => { const x = -W + 2 * W * u, b = z * (1 - (2 * u - 1) ** 2) * (1 - (2 * v - 0.9) ** 2); return [x * (1 - 0.12 * v), y0 - H * (1 - v * 0.72) - b * 0.65 - 0.1 * v]; };
  g.beginPath(); for (let i = 0; i <= 12; i++) for (let j = 0; j <= 10; j++) { const [x, y] = N(i / 12, j / 10); if (j) g.lineTo(x, y); else g.moveTo(x, y); } for (let j = 1; j <= 7; j++) for (let i = 0; i <= 12; i++) { const [x, y] = N(i / 12, j / 7); if (i) g.lineTo(x, y); else g.moveTo(x, y); } line(g, 'rgba(255,255,255,.8)', 0.065);
  for (const [c, w] of [['#8b98ab', 0.4], ['#ffffff', 0.27]] as const) { g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * W, y0 - H); g.lineTo(s * W * 1.13, y0 - H * 0.06 - D * 0.35); } line(g, c, w * 0.55); g.beginPath(); g.moveTo(-W, y0); g.lineTo(-W, y0 - H); g.lineTo(W, y0 - H); g.lineTo(W, y0); g.lineJoin = 'round'; line(g, c, w); }
}
/** Branche de laurier, tournée vers la droite ; `k` : elle pousse. */
const laurier = (g: Ctx, k: number, c = '#ffd257', c2 = '#b97812') => { const L = curve(10, (u) => { const w = 0.3 - u * 1.9; return [cos(w) * 1.6 - 0.9, sin(w) * 1.6 + 0.4]; }); trace(g, L, k, c2, 0.12); for (let i = 1; i < 10; i++) { if (i / 10 > k) break; for (const s of [-1, 1]) put(g, L[i][0], L[i][1], -PI * 0.5 + 0.35 - i * 0.19 + s * 0.75, 0.62, 1, () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.5, -0.4, 1, 0); g.quadraticCurveTo(0.5, 0.4, 0, 0); fill(g, c); line(g, c2, 0.07); }); } };
/** Ruban de vainqueur, à droite de l'origine. */
const galon = (g: Ctx, k: number, t: number) => { const f = (u: number): P => [u * 3 * k, 0.32 * sin(u * 4 + t * 3) - 0.35 * u]; g.beginPath(); for (let i = 0; i <= 14; i++) { const [x, y] = f(i / 14); g.lineTo(x, y - 0.36); } const [X, Y] = f(1); g.lineTo(X - 0.4 * k, Y + 0.02); for (let i = 14; i >= 0; i--) { const [x, y] = f(i / 14); g.lineTo(x, y + 0.36); } g.closePath(); fill(g, '#f7c23a'); line(g, '#b97812', 0.09); };
/** Fennec qui bondit vers la droite, long de quatre unités ; `t` : la course. */
function fennec(g: Ctx, t: number) {
  const B = '#f2b45a', D = '#c47a2c', L = '#fff0cf', a = sin(t); g.lineJoin = g.lineCap = 'round';
  const leg = (x: number, y: number, w: number, l: number) => { g.save(); g.translate(x, y); g.rotate(w); g.beginPath(); g.moveTo(-0.17, -0.1); g.quadraticCurveTo(-0.2, l * 0.6, -0.06, l); g.lineTo(0.2, l); g.quadraticCurveTo(0.16, l * 0.5, 0.2, -0.1); g.closePath(); fill(g, B); line(g, D, 0.06); g.restore(); };
  // la queue, épaisse, à pointe claire
  g.beginPath(); g.moveTo(-1.05, 0); g.bezierCurveTo(-1.9, -0.95 + 0.2 * a, -2.9, -0.75 + 0.3 * a, -3.4, 0.25 + 0.3 * a); g.bezierCurveTo(-2.7, 0.15, -2.1, 0.55, -1, 0.35); g.closePath(); fill(g, B); line(g, D, 0.07); g.beginPath(); g.moveTo(-3.4, 0.25 + 0.3 * a); g.quadraticCurveTo(-3.15, -0.28 + 0.3 * a, -2.72, -0.42 + 0.3 * a); g.quadraticCurveTo(-2.85, -0.05, -2.62, 0.17 + 0.1 * a); g.closePath(); fill(g, L);
  leg(-0.85, 0.25, 0.95 + 0.45 * a, 1); leg(0.75, 0.3, -1.0 - 0.45 * a, 1.05);
  g.beginPath(); g.moveTo(-1.25, 0.1); g.bezierCurveTo(-1, -0.6, 0.4, -0.7, 1, -0.55); g.bezierCurveTo(1.4, -0.2, 1.1, 0.5, 0.6, 0.5); g.bezierCurveTo(0, 0.35, -0.6, 0.65, -1.1, 0.5); g.closePath(); fill(g, B); line(g, D, 0.07); g.beginPath(); g.moveTo(1.05, -0.1); g.quadraticCurveTo(0.9, 0.42, 0.45, 0.42); g.quadraticCurveTo(0.7, 0.1, 0.8, -0.25); g.closePath(); fill(g, L);
  leg(-0.6, 0.3, 1.15 + 0.45 * a, 1.05); leg(0.95, 0.25, -1.25 - 0.45 * a, 1.1);
  // la tête et ses grandes oreilles
  g.save(); g.translate(1.45, -0.72); g.rotate(-0.08 + 0.06 * a); for (const [x, w] of [[-0.3, -0.5], [0.12, 0.12]] as const) { g.save(); g.translate(x, -0.25); g.rotate(w); g.beginPath(); g.moveTo(-0.28, 0.1); g.quadraticCurveTo(-0.42, -0.8, 0.04, -1.35); g.quadraticCurveTo(0.42, -0.75, 0.3, 0.1); g.closePath(); fill(g, B); line(g, D, 0.07); g.beginPath(); g.moveTo(-0.13, 0); g.quadraticCurveTo(-0.22, -0.65, 0.04, -1.05); g.quadraticCurveTo(0.24, -0.6, 0.16, 0); g.closePath(); fill(g, '#f6c6b0'); g.restore(); }
  g.beginPath(); g.moveTo(-0.52, -0.05); g.quadraticCurveTo(-0.3, -0.55, 0.25, -0.42); g.quadraticCurveTo(0.6, -0.2, 0.98, 0.08); g.quadraticCurveTo(0.7, 0.42, 0.1, 0.46); g.quadraticCurveTo(-0.45, 0.45, -0.52, -0.05); fill(g, B); line(g, D, 0.07); g.beginPath(); g.moveTo(0.98, 0.08); g.quadraticCurveTo(0.7, 0.42, 0.1, 0.46); g.quadraticCurveTo(-0.1, 0.3, 0.2, 0.14); g.quadraticCurveTo(0.6, 0.12, 0.98, 0.08); fill(g, L); circ(g, 0.1, 0.97, 0.06); fill(g, '#2a1a12'); g.beginPath(); g.arc(0.28, -0.05, 0.13, PI, 0); line(g, '#2a1a12', 0.075); g.restore();
}
const croissant = (g: Ctx, c: string) => { g.beginPath(); g.arc(0, 0, 1, 0.75, 5.53); g.arc(0.28, 0, 0.78, 5.4, 0.88, true); g.closePath(); fill(g, c); };
const CARREAU = [['#1f5fc8', '#5fa8ff'], ['#1fa8a0', '#7fe8dc'], ['#f6efdc', '#ffffff'], ['#1a3f9a', '#3f7fe0']] as const;
/** Carreau de zellige : un losange cerné d'or. */
const carreau = (g: Ctx, i: number, k = 0.72) => { const [a, b] = CARREAU[i & 3]; poly(g, [0, -1, k, 0, 0, 1, -k, 0]); fill(g, a); poly(g, [0, -1, k, 0, 0, 0]); fill(g, b); poly(g, [0, -1, k, 0, 0, 1, -k, 0]); line(g, '#e3ab35', 0.16); };
/** Rosace de zellige à huit branches : elle se déplie branche après branche, puis couronne après couronne. */
function rosace(g: Ctx, k: number, r = 0) {
  g.save(); g.rotate(r); for (const [a, L, l, w, c, c2] of [[0, 1, 0.42, 0.36, '#f3b63a', '#ffe08a'], [0.05, 0.92, 0.42, 0.3, '#1a3f9a', '#2f74d8'], [0.24, 0.74, 0.3, 0.25, '#1fa8a0', '#6fe0d6'], [0.42, 0.56, 0.18, 0.2, '#f6efdc', '#ffffff'], [0.58, 0.36, 0, 0.15, '#1f5fc8', '#6fb2ff']] as const)
    for (let i = 0; i < 8; i++) { const e = back(cl((k - a - i * 0.022) * 3.4)); if (e <= 0.01) continue; g.save(); g.rotate(i * 0.7854 - PI / 2); const m = (l + (L - l) * 0.35) * e; poly(g, [0, 0, m, -w * e, L * e, 0, m, w * e]); fill(g, c); poly(g, [0, 0, m, -w * e, L * e, 0]); fill(g, c2); poly(g, [0, 0, m, -w * e, L * e, 0, m, w * e]); line(g, '#e3ab35', 0.025); g.restore(); }
  const z = back(cl((k - 0.7) * 4)); if (z > 0) { g.save(); g.scale(0.17 * z, 0.17 * z); g.beginPath(); for (let i = 0; i < 16; i++) { const w = i * 0.3927, R = i & 1 ? 0.62 : 1; g.lineTo(cos(w) * R, sin(w) * R); } g.closePath(); fill(g, '#ffb52e'); g.restore(); } g.restore();
}
/** Lame de gypse, dressée. */
const lame = (g: Ctx, L: number, w: number, i: number) => { const c = [['#d98f54', '#f9cd9a', '#b06a34'], ['#e6a468', '#ffe0b8', '#bf7840'], ['#c97e46', '#f0b980', '#9c5a2a']][i % 3]; poly(g, [0, 0, -w, -L * 0.45, -w * 0.45, -L * 0.88, w * 0.12, -L, w * 0.85, -L * 0.72, w, -L * 0.35]); fill(g, c[0]); poly(g, [0, 0, -w, -L * 0.45, -w * 0.45, -L * 0.88, w * 0.12, -L]); fill(g, c[1]); poly(g, [0, 0, w * 0.12, -L, w * 0.85, -L * 0.72, w * 0.4, -L * 0.3]); fill(g, c[0]); poly(g, [0, 0, w * 0.4, -L * 0.3, w * 0.85, -L * 0.72, w, -L * 0.35]); fill(g, c[2]); poly(g, [0, 0, -w, -L * 0.45, -w * 0.45, -L * 0.88, w * 0.12, -L, w * 0.85, -L * 0.72, w, -L * 0.35]); line(g, 'rgba(120,62,24,.55)', 0.05); };
/** La rose entière : trois rangs de lames ; `k` : elle s'ouvre. */
const roseSable = (g: Ctx, k: number, size: number) => { for (const [n, L, W, a, o] of [[9, 1, 0.3, 0, 1.45], [7, 0.8, 0.28, 0.16, 1.15], [5, 0.58, 0.26, 0.32, 0.8]] as const) for (let j = 0; j < n; j++) { const i = j & 1 ? n - 1 - (j >> 1) : j >> 1, e = back(cl((k - a - 0.02 * j) * 2.4)); if (e <= 0.01) continue; g.save(); g.rotate(((i / (n - 1)) * 2 - 1) * o * min(1, e)); g.scale(size * e, size * e); lame(g, L, W, i + n); g.restore(); } };
const BONBON = ['#3fd0ff', '#ffe14a', '#ff5fa8', '#6fe07a', '#ffffff'];
const vermicelle = (g: Ctx, c: string) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.75, 0); g.lineTo(0.75, 0); line(g, 'rgba(40,16,60,.35)', 0.78); g.beginPath(); g.moveTo(-0.75, 0); g.lineTo(0.75, 0); line(g, c, 0.58); };
/** Donut glacé, rayon un. */
function donut(g: Ctx, seed = 0) {
  const an = (r: number, h: number, y = 0) => { g.beginPath(); g.ellipse(0, y, r, r * 0.9, 0, 0, 7); g.moveTo(h, y); g.ellipse(0, y, h, h * 0.8, 0, 0, 7, true); };
  an(1, 0.32, 0.1); fill(g, '#b86a24'); an(0.98, 0.32, 0.03); fill(g, '#f0a848'); g.beginPath(); for (let i = 0; i <= 40; i++) { const w = i * 0.15708, r = 0.9 + 0.045 * sin(w * 9) + 0.03 * sin(w * 5 + 1); g.lineTo(cos(w) * r, sin(w) * r * 0.88 - 0.05); } g.closePath(); g.moveTo(0.37, -0.03); g.ellipse(0, -0.03, 0.37, 0.3, 0, 0, 7, true); fill(g, '#ff62b0'); g.beginPath(); g.arc(-0.02, -0.08, 0.72, 3.5, 4.7); line(g, '#ffb3da', 0.1);
  for (let i = 0; i < 13; i++) { const w = i * 0.4833 + hash(seed + i) * 0.3, r = 0.5 + 0.28 * hash(i * 3 + seed); put(g, cos(w) * r, sin(w) * r * 0.86 - 0.05, hash(i + 7) * 6, 0.12, 1, () => vermicelle(g, BONBON[i % 5])); }
}
/** Éclat de bande dessinée. */
const boum = (g: Ctx, n: number, r: number, c: string) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const w = (i / (n * 2)) * TAU, q = i & 1 ? 0.6 : 1 - 0.18 * hash(i); g.lineTo(cos(w) * r * q, sin(w) * r * q); } g.closePath(); fill(g, c); };
/** Palmier, haut de deux unités ; `s` : balancement. */
function palmier(g: Ctx, s: number, k = 1) {
  g.lineCap = 'round'; const X = 0.3 + 0.08 * s, Y = -1.7 * k; for (const [c, w] of [['#5e3818', 0.27], ['#a86a34', 0.16]] as const) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.02, Y * 0.6, X, Y); line(g, c, w); }
  for (let i = 0; i < 7; i++) { const w = -PI * 0.5 + (i - 3) * 0.62 + 0.07 * s, L = 1.15 * k, x = X + cos(w) * L, y = Y + sin(w) * L * 0.7 + 0.32; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + cos(w) * L * 0.65, Y + sin(w) * L * 0.95 - 0.28, x, y); g.quadraticCurveTo(X + cos(w) * L * 0.4, Y + sin(w) * L * 0.4 + 0.02, X, Y); fill(g, i & 1 ? '#3f9a24' : '#63c52e'); } circ(g, 0.13, X, Y + 0.08); fill(g, '#5e3818');
}
const buisson = (g: Ctx, c: string, c2: string) => { for (const [x, y, r] of [[-0.55, 0.1, 0.42], [0.5, 0.12, 0.4], [0, -0.15, 0.55]]) { circ(g, r, x, y); fill(g, c); } circ(g, 0.24, -0.12, -0.32); fill(g, c2); };
const rocher = (g: Ctx) => { poly(g, [-1, 0.5, -0.85, -0.4, -0.2, -0.75, 0.5, -0.6, 1, 0.05, 0.9, 0.5]); fill(g, '#5c5568'); poly(g, [-0.85, -0.4, -0.2, -0.75, 0.5, -0.6, 0.1, -0.2, -0.5, -0.1]); fill(g, '#8d86a0'); poly(g, [0.5, -0.6, 1, 0.05, 0.9, 0.5, 0.2, 0.5, 0.1, -0.2]); fill(g, '#443e50'); };
const hibiscus = (g: Ctx, c: string, c2: string) => { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-0.55, -0.55, 0, -1); g.quadraticCurveTo(0.55, -0.55, 0, 0); fill(g, c); g.restore(); } circ(g, 0.2); fill(g, c2); };
/** Volcan : roche, coulées, cratère rougeoyant. */
const volcan = (g: Ctx, t: number) => { poly(g, [-1.9, 0, -0.95, -1.15, -0.42, -2, 0.42, -2, 0.9, -1.2, 1.9, 0]); fill(g, '#6a4a48'); poly(g, [0.42, -2, 0.9, -1.2, 1.9, 0, 0.5, 0, 0.15, -1.1]); fill(g, '#4a3238'); poly(g, [-1.9, 0, -0.95, -1.15, -0.7, -1.4, -0.6, -0.5, -0.9, 0]); fill(g, '#87625a'); g.lineCap = 'round'; for (const [x, X, y] of [[-0.25, -0.6, -1], [0.05, 0.1, -0.8], [0.28, 0.62, -1.15]]) { g.beginPath(); g.moveTo(x, -1.98); g.quadraticCurveTo(x * 1.2, y - 0.5, X, y); line(g, '#ff5a1c', 0.17); g.beginPath(); g.moveTo(x, -1.98); g.quadraticCurveTo(x * 1.2, y - 0.5, X, y); line(g, '#ffd24a', 0.06 + 0.02 * sin(t * 9)); } g.beginPath(); g.ellipse(0, -2, 0.43, 0.13, 0, 0, 7); fill(g, '#ff8a2c'); };
const fumee = (g: Ctx, t: number, k: number) => { for (let i = 0; i < 7; i++) { const u = (t * 0.55 + i / 7) % 1; put(g, 0.7 * u + 0.16 * sin(u * 7 + i), -1.7 * u, 0, (0.22 + 0.42 * u) * k, show(u, 0.15, 0.5) * 0.85, () => { for (const [x, y, r] of [[-0.6, 0.1, 0.7], [0.5, 0.05, 0.75], [0, -0.45, 0.8]]) { circ(g, r, x, y); fill(g, i & 1 ? '#dfe7ef' : '#f6fafc'); } }); } };
/** L'île : elle monte de l'eau, à l'échelle du trou. */
function ile(g: Ctx, k: number, t: number, grand: number) {
  const e = (a: number) => back(cl((k - a) * 3.2)), z = 1 + 0.18 * grand; g.save(); g.scale(z, z);
  put(g, 0, -0.75, 0, 1.12, 1, () => volcan(g, t), 1.12 * min(1, e(0))); const v = e(0); if (v < 0.99 || !v) void v;
  if (k > 0.35) { g.save(); g.translate(0, -3); fumee(g, t, cl((k - 0.35) * 3)); g.restore(); }
  // la cascade tombe du volcan jusqu'au trou
  const c = cl((k - 0.3) * 3); if (c > 0) { g.beginPath(); g.moveTo(-0.24, -1.55); g.lineTo(0.24, -1.55); g.lineTo(0.42, -1.55 + 0.75 * c); g.lineTo(-0.42, -1.55 + 0.75 * c); g.closePath(); fill(g, '#4fd8ee'); for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i * 0.25) % 1; g.beginPath(); g.moveTo(-0.24 + i * 0.16, -1.55 + 0.6 * u * c); g.lineTo(-0.25 + i * 0.17, -1.4 + 0.65 * u * c); line(g, '#ffffff', 0.07); } }
  for (const [x, y, s, a] of [[-1.5, -0.35, 0.78, 0.05], [1.5, -0.35, 0.78, 0.09], [-2.1, 0.15, 0.55, 0.12], [2.1, 0.15, 0.55, 0.15]]) put(g, x, y + 0.6 * (1 - min(1, e(a))), 0, s, cl((k - a) * 6), () => rocher(g));
  for (const [x, y, s, a] of [[-0.95, -1, 0.55, 0.2], [1, -1, 0.55, 0.24], [-2, -0.5, 0.42, 0.28], [2, -0.5, 0.42, 0.3]]) put(g, x, y, 0, s * e(a), 1, () => buisson(g, '#3f9a24', '#8fd644'));
  put(g, -1.6, -0.75, -0.12, 0.92 * e(0.22), 1, () => palmier(g, sin(t * 2.2))); put(g, 1.7, -0.7, 0.1, 0.72 * e(0.3), 1, () => { g.scale(-1, 1); palmier(g, sin(t * 2.2 + 1)); });
  for (const [x, y, s, a, c1] of [[-1.35, -0.1, 0.36, 0.42, '#ffffff'], [1.3, -0.12, 0.38, 0.46, '#ffe14a'], [-2.2, 0.05, 0.28, 0.5, '#ffe14a'], [2.05, -0.05, 0.3, 0.54, '#ffffff']] as const) put(g, x, y, 0.3 * sin(t * 1.5 + x), s * e(a), 1, () => hibiscus(g, c1, '#ffb01f')); g.restore();
}
/** Houle turquoise autour du trou, écume comprise. */
const lagon = (g: Ctx, t: number, R: number, a: number) => { if (a <= 0) return; const o = g.globalAlpha; for (const [r, c, w] of [[R, '#1fb8c8', 0.34], [R * 0.82, '#5ff0e0', 0.2], [R * 1.12, '#ffffff', 0.12]] as const) { g.globalAlpha = o * a; g.beginPath(); for (let i = 0; i <= 44; i++) { const w2 = (i / 44) * TAU, q = r * (1 + 0.05 * sin(w2 * 5 + t * 5) + 0.03 * sin(w2 * 9 - t * 4)); g.lineTo(cos(w2) * q, sin(w2) * q * 0.62 + 0.1); } g.closePath(); line(g, c, w); } g.globalAlpha = o; };

// ================================================================ dans le trou
Object.assign(FIN, {
  // But ! Les filets tremblent
  buteur: tall(4.6, (f) => {
    const g = f.g, x = f.u, k = back(cl(x * 5)), z = x < 0.12 ? 0 : 0.95 * Math.exp(-(x - 0.12) * 4) * abs(cos((x - 0.12) * 15)); g.globalAlpha = show(x, 0.04, 0.22); but(g, max(0.02, k), z); g.globalAlpha = 1;
    halo(f, '#fff27a', 2.6, 0.7); put(g, 0, -0.55, 0, 1, show(span(f, 0.08, 0.62), 0.1, 0.4), () => boum(g, 12, 1.9 * back(cl((x - 0.08) * 7)) + 0.12 * sin(x * 50), '#ffe23a'));
    put(g, 0, -0.35 - 0.75 * abs(sin(cl((x - 0.1) * 2.1) * PI)) * (1 - x), 0, 0.82, show(x, 0.05, 0.22), () => ballon(g, '#ffffff', '#20242e', '#8f98a6', x * 7));
    for (const [X, s, d] of [[-2.9, 0.95, 0.08], [2.9, 0.95, 0.12], [-1.9, 0.6, 0.16], [2, 0.65, 0.2]]) put(g, X, 0.5, 0.06 * sin(x * 18 + X), s * back(cl((x - d) * 6)), show(x, 0.05, 0.25), () => touffe(g));
    fly(f, 22, 4.2, 0.27, conf(['#ffffff', HERBE, '#1fa84a', '#c9f5a8']), { a: 0.1, up: 1.4, spin: 3 });
  }),
  // Le trou devient la coupe : ballon d'or, lauriers, cocarde, ruban
  onze: tall(3.6, (f) => {
    const g = f.g, x = f.u, a = show(x, 0.05, 0.24), k = back(cl(x * 3.4)), t = x * 1.6; halo(f, '#ffb01f', 4.6, 0.9); rays(f, 16, 4, '#fff0a8', 0.11, 0.18, 0.95, true);
    for (const s of [-1, 1]) { put(g, s * 1.2 * k, 1.9, s * 0.1, 1, a, () => { g.scale(s, 1); galon(g, cl((x - 0.18) * 3.6), t); }); put(g, s * 1.55, 0.7, 0, 0.98, a, () => { g.scale(s, 1); laurier(g, cl((x - 0.22) * 3)); }); }
    put(g, 0, 1.95, 0, 1, a, () => { const e = back(cl((x - 0.1) * 4)); for (let i = 0; i < 18; i++) { const w = i * 0.349; g.save(); g.rotate(w); poly(g, [0, 0, 1.75 * e, -0.3, 1.95 * e, 0, 1.75 * e, 0.3]); fill(g, i & 1 ? '#0f8a3a' : '#28b552'); g.restore(); } }, 1.05);
    g.save(); g.globalAlpha = a; g.beginPath(); g.rect(-3, 0, 6, 5); g.clip(); put(g, 0, 0.85 * k, 0, 1.55 * k, 1, () => { ballon(g, '#f7bf36', '#e29a1c', '#8a5208', 0.3); g.beginPath(); g.arc(-0.1, 0.05, 0.75, 2.2, 3.6); line(g, '#fff3c0', 0.1); }); g.restore();
    g.globalAlpha = a; g.beginPath(); g.ellipse(0, 0, 1.2, 1.12, 0, 0, 7); line(g, '#a8660c', 0.34); g.beginPath(); g.ellipse(0, 0, 1.2, 1.12, 0, 0, 7); line(g, '#ffd95e', 0.2); const w = x * 9; g.beginPath(); g.arc(0, 0, 1.17, w, w + 0.8); line(g, '#ffffff', 0.14); g.globalAlpha = 1;
    for (let i = 0; i < 5; i++) { const q = span(f, 0.25 + i * 0.07, 0.95), v = -PI * (0.12 + i * 0.19); if (q > 0 && q < 1) put(g, cos(v) * (1.4 + 2 * ease(q)), sin(v) * (1.4 + 1.9 * ease(q)), q * 3, 0.42, show(q, 0.15, 0.4), () => etoile(g, '#ffe27a', '#c98a16')); }
    fly(f, 16, 3.8, 0.15, (q, h) => star(q, pick([GOLD, '#ffffff', PALE], h)), { a: 0.15, up: 1, spin: 1 });
  }),
  // Le fennec sort du trou et bondit par-dessus ; croissant et étoile restent un instant
  fennec: tall(5, (f) => {
    const g = f.g, x = f.u; halo(f, '#c9ff6a', 3, 0.7); rays(f, 9, 2.7, '#ecffb0', 0.13, 0, 0.5, true); ring(f, '#ffffff', 0.9, 2.6, 0.18, 0, 0.5);
    const q = span(f, 0.04, 0.82); if (q > 0 && q < 1) { const e = q, X = -4.4 + 8.8 * e, Y = 0.5 - 4.1 * 4 * e * (1 - e) * 0.92; for (let i = 3; i > 0; i--) { const e2 = max(0, e - i * 0.05); put(g, -4.4 + 8.8 * e2, 0.5 - 15.1 * e2 * (1 - e2), 0, 0.5 - 0.1 * i, 0.4 * show(q, 0.1, 0.2), () => { circ(g); fill(g, '#e8c07a'); }); } put(g, X, Y, -0.75 * (1 - 2 * e), 0.9, show(q, 0.08, 0.14), () => fennec(g, x * 13)); }
    const m = span(f, 0.24, 1); if (m > 0 && m < 1) { const k = back(cl(m * 4)); put(g, -0.25, -1.45 - 0.35 * m, -0.12, 0.78 * k, show(m, 0.1, 0.35), () => croissant(g, '#ffffff')); put(g, 0.5, -1.45 - 0.35 * m, m * 1.5, 0.42 * k, show(m, 0.1, 0.35), () => etoile(g, ROUGE)); }
    fly(f, 20, 4, 0.24, conf([ROUGE, '#ffffff', VERT, '#ffffff']), { a: 0.06, up: 1.3, spin: 3 }); fly(f, 7, 3.2, 0.34, (c) => croissant(c, '#ffffff'), { a: 0.12, up: 0.9, k: 9 });
  }),
  // Une étoile de zellige s'assemble derrière le trou, l'eau tremble autour
  zellige: tall(4.6, (f) => {
    const g = f.g, x = f.u; halo(f, '#3fd8e0', 4, 0.7); for (const a of [0, 0.14, 0.28, 0.42]) { const q = cl((x - a) / 0.6); if (q <= 0 || q >= 1) continue; g.globalAlpha = (1 - q) * 0.95; g.beginPath(); g.ellipse(0, 0.35, 1.2 + 3 * ease(q), 0.6 + 1.25 * ease(q), 0, 0, 7); line(g, a % 0.28 ? '#bff8f0' : '#36d0d0', 0.16); } g.globalAlpha = 1;
    put(g, 0, -1.35 - 0.25 * sin(x * PI), 0, 2.75 * (1 + 0.05 * sin(cl((x - 0.55) * 3) * PI)), show(x, 0.03, 0.22), () => { rosace(g, cl(x * 2.1), 0.5 * (1 - ease(x * 1.8))); const s = cl((x - 0.5) * 2.6); if (s > 0 && s < 1) { g.save(); circ(g, 0.95); g.clip(); g.globalAlpha *= 0.55; g.fillStyle = '#ffffff'; g.rotate(0.6); g.fillRect(-1.4 + 2.8 * s, -1.4, 0.24, 2.8); g.restore(); } });
    for (let i = 0; i < 10; i++) { const q = span(f, 0.1 + (i % 5) * 0.05, 1); if (q <= 0 || q >= 1) continue; const w = -PI * (0.02 + (0.96 * i) / 9), r = 1.4 + 2.5 * ease(q); put(g, cos(w) * r, sin(w) * r * 0.95 - 0.35 + 0.18 * sin(q * 9 + i), 0.5 * sin(q * 5 + i * 2), 0.4 + 0.14 * hash(f.s + i), show(q, 0.1, 0.35), () => carreau(g, i + floor(f.s)), 0.42 * max(0.25, abs(cos(q * 4 + i)))); }
    circ(g, 1.06); g.globalAlpha = show(x, 0.05, 0.3); line(g, '#e3ab35', 0.14); g.globalAlpha = 1;
  }),
  // La rose de gypse éclot, le sable tourne autour d'elle
  sables: tall(4.4, (f) => {
    const g = f.g, x = f.u; halo(f, '#ffb868', 4, 0.75); turn(f, 3.3, 0.5, 'rgba(236,178,104,.75)', { turns: 1.3, flat: 0.42, lift: 0.4 }); turn(f, 2.6, 0.32, 'rgba(255,226,168,.85)', { from: 2.6, turns: 1.6, flat: 0.45, lift: 1 });
    put(g, 0, 0.1, 0.03 * sin(x * 8), 1, show(x, 0.03, 0.22), () => roseSable(g, cl(x * 1.7), 3.3));
    turn(f, 3, 0.36, 'rgba(255,212,140,.9)', { from: 4.4, turns: 1.3, flat: 0.4, a: 0.08 }); fly(f, 34, 3.8, 0.1, (c, h) => { circ(c); fill(c, pick(['#ffe0a0', '#e0a050', '#fff3d0'], h)); }, { up: 0.7, turn: 1.7 });
    const q = span(f, 0.42, 0.95); if (q > 0 && q < 1) for (let i = 0; i < 4; i++) put(g, (hash(i + f.s) - 0.5) * 3.4, -0.8 - 1.9 * hash(i + 4 + f.s), 0, 0.5 * sin(cl(q * 1.5 - i * 0.12) * PI), 1, () => star(g, '#ffffff'));
    circ(g, 1.05); g.globalAlpha = show(x, 0.05, 0.3); line(g, '#c97e46', 0.14); g.globalAlpha = 1;
  }),
  // Pop ! Un donut géant saute du trou comme un bouchon
  donut: tall(5, (f) => {
    const g = f.g, x = f.u, e = cl(x * 1.45), Y = -3.9 * 4 * e * (1 - e) * 0.62 - 1.35 * ease(x * 2) * (1 - cl((x - 0.8) * 5) * 0.6), k = back(cl(x * 5)), sq = 1 + 0.18 * sin(x * 24) * (1 - x); ring(f, '#ffffff', 0.9, 2.8, 0.26, 0, 0.45);
    put(g, 1.75, -2.6, 0.2, 1, show(span(f, 0.1, 0.62), 0.12, 0.4), () => { boum(g, 9, 1.25 * back(cl((x - 0.1) * 6)), '#ffe23a'); boum(g, 9, 0.75 * back(cl((x - 0.14) * 6)), '#fff8c0'); });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = span(f, 0.03 + i * 0.05, 0.42 + i * 0.05); if (q > 0 && q < 1) { g.globalAlpha = show(q, 0.2, 0.5) * 0.9; g.beginPath(); g.moveTo(s * (0.75 + i * 0.35), -0.3); g.quadraticCurveTo(s * (0.9 + i * 0.42), -0.9, s * (0.8 + i * 0.4), -1.7 + i * 0.2); line(g, '#ffffff', 0.13); g.globalAlpha = 1; } }
    put(g, 0, Y + 0.6, 0.35 * sin(x * 9), 1.75 * k * sq, show(x, 0.03, 0.2), () => donut(g), (1.75 * k) / sq);
    fly(f, 26, 4.2, 0.26, (c, h) => vermicelle(c, pick(BONBON, h)), { a: 0.05, up: 1.5, spin: 3 });
  }),
  // Un lagon, puis l'île sort de l'eau, puis les quatre étoiles et l'arc de lumière
  comores: tall(7.4, (f) => {
    const g = f.g, x = f.u, t = x * 2, a = show(x, 0.04, 0.16), g3 = ease((x - 0.5) * 3); halo(f, '#2fe0d0', 5.2, 0.85); g.save(); g.globalAlpha = a; lagon(g, t * 1.6, 1.35 + 2 * ease(x * 2.6), 0.95);
    if (x > 0.14) ile(g, cl((x - 0.14) * 1.9), t, g3); g.beginPath(); g.ellipse(0, 0, 1.08, 1.02, 0, 0, 7); line(g, '#7ff5e4', 0.16); g.restore();
    const q = cl((x - 0.5) * 3.2); if (q > 0) { const L = curve(40, (u) => { const w = PI * (1.02 - 1.04 * u); return [cos(w) * 3.4, -2.2 - sin(w) * 3.5 + 0.5 * u]; }); g.globalAlpha = a; for (const [c, w] of [['rgba(110,240,60,.45)', 0.75], ['#9dff5a', 0.32], ['#f2ffd0', 0.12]] as const) trace(g, L, ease(q), c, w, max(0, x - 0.78) * 4.4); g.globalAlpha = 1;
      for (let i = 0; i < 4; i++) { const w = PI * (0.74 - 0.16 * i), k = back(cl((x - 0.56 - i * 0.05) * 7)); put(g, cos(w) * 3.4, -2.2 - sin(w) * 3.5 - 0.5, 0.15 * sin(t * 4 + i), 0.62 * k * (1 + 0.1 * sin(t * 9 + i)), a, () => { lum(g, '#c9ff9a', 0, 0, 1.9, 0.8); etoile(g, '#ffffff'); }); } }
    fly(f, 14, 4.4, 0.34, (c, h) => petal(c, h > 0.5 ? '#ffd21f' : '#fff6ea', h > 0.5 ? '#e09a12' : '#e8cfc0'), { a: 0.35, up: 1.2, turn: 0.9 }); fly(f, 10, 2.6, 0.16, (c) => { circ(c); fill(c, '#d6fff8'); }, { b: 0.5, up: 1 });
  }),
} satisfies Record<string, (f: F) => void>);

// ================================================================ au rebond
Object.assign(BOUNCE, {
  buteur: (f) => { put(f.g, 0, 0, f.s, 1, show(f.u, 0.05, 0.5), () => boum(f.g, 9, 1.9 * ease(f.u * 3), '#fff27a')); fly(f, 9, 2.8, 0.4, (g, h) => brin(g, pick(['#8bea4a', HERBE, '#2f9a24'], h)), { up: 1.3, spin: 2 }); ring(f, '#ffffff', 0.7, 2.2, 0.2); },
  onze: (f) => { halo(f, GOLD, 3, 0.85); rays(f, 9, 2.9, PALE, 0.14, 0, 0.8, true); fly(f, 7, 2.9, 0.36, (g) => etoile(g, '#ffd95e', '#c98a16'), { up: 0.8, spin: 2 }); },
  fennec: (f) => { const g = f.g, k = back(cl(f.u * 3)); fly(f, 8, 2.6, 0.24, conf([ROUGE, '#ffffff', VERT]), { up: 1.2 }); put(g, -0.25, -0.9 * k, -0.2, 0.95 * k, show(f.u, 0.05, 0.45), () => croissant(g, '#ffffff')); put(g, 0.75, -0.9 * k, f.u * 2, 0.5 * k, show(f.u, 0.05, 0.45), () => etoile(g, ROUGE)); ring(f, '#f2c98a', 0.7, 2.4, 0.24); },
  zellige: (f) => { const g = f.g; for (const a of [0, 0.18]) { const q = cl((f.u - a) / 0.7); if (q > 0 && q < 1) { g.globalAlpha = 1 - q; circ(g, 0.7 + 2.2 * ease(q)); line(g, a ? '#bff8f0' : '#36d0d0', 0.14); } } g.globalAlpha = 1; for (let i = 0; i < 8; i++) { const w = i * 0.7854, r = 1.9 * back(cl(f.u * 2.4)) * (1 - 0.2 * f.u); put(g, cos(w) * r, sin(w) * r, w + PI / 2, 0.72, show(f.u, 0.05, 0.45), () => carreau(g, i)); } },
  sables: (f) => { const g = f.g; halo(f, '#ffb868', 2.7, 0.6); put(g, 0, 0.6, 0, 1, show(f.u, 0.04, 0.45), () => roseSable(g, cl(f.u * 2.6), 1.9)); fly(f, 18, 2.9, 0.13, (c, h) => { circ(c); fill(c, pick(['#ffe0a0', '#e0a050', '#fff3d0'], h)); }, { up: 1.2, turn: 0.8 }); },
  donut: (f) => { const g = f.g; put(g, 0, 0, f.s, 1, show(f.u, 0.04, 0.5), () => { boum(g, 8, 1.9 * back(cl(f.u * 3)), '#ffe23a'); boum(g, 8, 1.1 * back(cl(f.u * 3)), '#fff8c0'); }); fly(f, 12, 3, 0.32, (c, h) => vermicelle(c, pick(BONBON, h)), { up: 1.1, spin: 3 }); },
  comores: (f) => { const g = f.g; for (const a of [0, 0.15, 0.3]) { const q = cl((f.u - a) / 0.65); if (q > 0 && q < 1) { g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(0, 0.3, 0.7 + 2.5 * ease(q), 0.4 + 1.5 * ease(q), 0, 0, 7); line(g, a ? '#5ff0e0' : '#ffffff', 0.16); } } g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const w = -PI * (0.2 + 0.2 * i), e = ease(f.u * 2); put(g, cos(w) * 2.1 * e, sin(w) * 2.1 * e, f.u, 0.5, show(f.u, 0.05, 0.4), () => etoile(g, '#ffffff')); } fly(f, 7, 2.8, 0.32, (c, h) => petal(c, h > 0.5 ? '#ffd21f' : '#fff6ea', '#e09a12'), { up: 1, k: 5 }); },
} satisfies Record<string, (f: F) => void>);

// ================================================================ en roulant
Object.assign(FX, {
  buteur: (c) => { for (const [o, w, a] of [[0, 0.5, 0.75], [0.5, 0.16, 0.95], [-0.5, 0.16, 0.95], [0.85, 0.08, 0.8], [-0.85, 0.08, 0.8]]) ribbon(c, '#ffffff', w, a, o); each(c, 3, { side: 1.7, size: 0.42, spin: 2, off: 1 }, (g, h) => brin(g, pick(['#9bef52', HERBE, '#2f9a24'], h))); },
  onze: (c) => { haze(c, '#ffb01f', 1.3, 0.5); for (const [o, k, w] of [[0.6, '#e09a1c', 0.4], [-0.55, '#ffcf4a', 0.4], [0.05, '#fff0a8', 0.3]] as const) ribbon(c, k, w, 0.95, o, 0.28, 0.2); seme(c, 7, 3, 1.3, 0.55, (g, u, k) => { g.rotate(u * 3 + k); etoile(g, '#ffd95e', '#c98a16'); }, { lift: 0.4 }); sparksOf(c, ['#ffffff', PALE], 4, 0.12, 1.6); },
  fennec: (c) => { ribbon(c, '#0b7a3e', 0.85, 0.9, -0.42, 0.3, 0.2); ribbon(c, '#ffffff', 0.85, 0.92, 0.42, 0.3, 0.2); ribbon(c, '#d8efe2', 0.1, 0.9, 0, 0.3, 0.2); seme(c, 7, 2, 0.9, 0.52, (g, u, k) => { g.rotate(u * 2 + k); etoile(g, ROUGE); }, {}); sparksOf(c, ['#ffe08a'], 5, 0.12, 1.6); },
  zellige: (c) => { ribbon(c, '#bff8f0', 0.16, 0.8, 0.8, 0.2, 0.2); ribbon(c, '#7fd8ff', 0.12, 0.8, -0.8, 0.2, 0.2); seme(c, 3, 1, 0.75, 0.58, (g, u, k, h) => { g.rotate(h * 1.2 - 0.6 + u * 1.4); g.scale(0.7 + 0.5 * h, 0.7 + 0.5 * h); carreau(g, k, 0.8); }, {}); },
  sables: (c) => { haze(c, '#ffb868', 1.3, 0.4); ribbon(c, '#c98544', 0.62, 0.55, 0.3, 0.6, 0.24); ribbon(c, '#f0bc72', 0.5, 0.8, -0.2, 0.7, 0.24); ribbon(c, '#fff0c8', 0.12, 0.95, 0.1, 0.75, 0.24); sparksOf(c, ['#ffe0a0', '#e0a050', '#fff3d0'], 1, 0.11, 1.9); },
  donut: (c) => { ribbon(c, '#7fe4ff', 0.55, 0.6, 0.12, 0.2, 0.25); ribbon(c, '#ffffff', 0.14, 0.9, -0.2, 0.2, 0.25); each(c, 1, { side: 1.45, size: 0.3, spin: 2, grow: 0 }, (g, h) => vermicelle(g, pick(BONBON, h))); },
  comores: (c) => { haze(c, '#2fe0d0', 1.6, 0.5); ribbon(c, '#1597a8', 1.35, 0.6, 0, 0.4, 0.22); ribbon(c, '#3fe6dc', 0.8, 0.8, 0.12, 0.42, 0.22); ribbon(c, '#ffffff', 0.16, 0.95, 0.66, 0.42, 0.22); ribbon(c, '#c9fff6', 0.1, 0.95, -0.5, 0.42, 0.22); const g = c.g, d = c.l[0]; if (d) { const u = min(1, c.l.length / 16); put(g, d.x, d.y, 0, c.r * 0.72 * u, 0.9, () => { g.scale(cos(d.a) < 0 ? -1 : 1, 1); g.beginPath(); g.moveTo(-1.3, 0.8); g.bezierCurveTo(-1.6, -0.5, -0.9, -1.5, 0.3, -1.35); g.bezierCurveTo(0.95, -1.2, 1, -0.6, 0.55, -0.45); g.bezierCurveTo(0.6, -0.85, 0.05, -0.95, -0.2, -0.45); g.bezierCurveTo(-0.45, 0.1, 0.2, 0.7, 1.4, 0.8); g.closePath(); fill(g, '#3fd8d8'); for (const [x, y, r] of [[-0.5, -1.15, 0.24], [0, -1.35, 0.27], [0.5, -1.2, 0.26], [0.8, -0.85, 0.2], [0.62, -0.5, 0.14]]) { circ(g, r, x, y); fill(g, '#ffffff'); } }); } seme(c, 6, 2, 0.12, 0.48, (g, u) => { g.rotate(u * 0.8); etoile(g, '#ffffff'); }, { lift: 0.5 }); each(c, 5, { side: 1.7, size: 0.4, spin: 1.5, off: 1 }, (g, h) => petal(g, h > 0.5 ? '#ffd21f' : '#fff6ea', '#e09a12')); },
} satisfies Record<string, (c: C) => void>);

// ================================================================ au repos
Object.assign(AURAS, {
  buteur: (g, t, b) => { if (b) { lum(g, '#dffcc8', 0, 0, 1.5, 0.45); for (const s of [-1, 1]) put(g, s * 0.95, 0.95, 0.08 * sin(t * 2 + s), 0.42, 1, () => touffe(g)); return; } const [u, w] = tw(t, 0, 0.5); g.save(); circ(g, 0.98); g.clip(); g.globalAlpha *= 0.5 * sin(u * PI); g.rotate(0.6); g.fillStyle = '#ffffff'; g.fillRect(-1.5 + 3 * u, -1.5, 0.3, 3); g.restore(); void w; for (let i = 0; i < 3; i++) put(g, 0, 0, -0.95 + i * 0.32, 1, max(0, sin(t * 3 - i * 0.4)) ** 3, () => { g.beginPath(); g.moveTo(0, -1.18); g.lineTo(0, -1.48); line(g, '#ffe23a', 0.1); }); },
  onze: (g, t, b) => { if (b) { lum(g, '#ffb01f', 0, 0, 1.75 + 0.08 * sin(t * 2), 0.75); for (let i = 0; i < 10; i++) put(g, 0, 0, i * 0.628 + t * 0.3, 1, 0.35 + 0.2 * sin(t * 2 + i), () => { poly(g, [1, -0.06, 1.75, -0.15, 1.75, 0.15, 1, 0.06]); fill(g, '#ffe27a'); }); return; } for (const s of [-1, 1]) put(g, s * 0.92, 0.42, s * 0.1, 0.42, 0.95, () => { g.scale(s, 1); laurier(g, 1); }); flotte(g, t, 3, 0.18, () => star(g, '#ffffff')); },
  fennec: (g, t, b) => { if (b) { lum(g, '#ffe0a0', 0, 0, 1.55, 0.5); return; } const w = t * 0.9; put(g, cos(w) * 1.3, sin(w) * 0.42 - 0.75, 0.2 * sin(t * 2), 0.28, sin(w) > -0.7 ? 1 : 0.35, () => croissant(g, '#ffffff')); put(g, cos(w + 0.42) * 1.3, sin(w + 0.42) * 0.42 - 0.75, t, 0.17, sin(w) > -0.7 ? 1 : 0.35, () => etoile(g, ROUGE)); flotte(g, t, 4, 0.08, () => { circ(g); fill(g, '#ffe0a0'); }); },
  zellige: (g, t, b) => { if (b) { lum(g, '#36d0d0', 0, 0, 1.65, 0.55); for (let i = 0; i < 12; i++) put(g, 0, 0, i * 0.5236 + t * 0.3, 1, 1, () => put(g, 1.24 + 0.06 * sin(t * 2 + i * 2), 0, PI / 2, 0.2, 1, () => carreau(g, i))); return; } flotte(g, t, 3, 0.16, (i) => carreau(g, i)); },
  sables: (g, t, b) => { if (b) { lum(g, '#ffb868', 0, 0, 1.65, 0.6); for (let i = 0; i < 2; i++) { g.beginPath(); g.ellipse(0, 0.25, 1.4, 0.55, 0.12, t * 1.2 + i * PI, t * 1.2 + i * PI + 2); line(g, 'rgba(240,188,114,.8)', 0.11); } return; } for (let i = 0; i < 12; i++) { const w = t * 1.2 + i * 0.52, s = sin(w); if (s < 0) continue; circ(g, 0.045 + 0.03 * hash(i), cos(w) * (1.3 + 0.15 * hash(i + 3)), s * 0.5 + 0.3); fill(g, i & 1 ? '#fff0c8' : '#e8ae62'); } flotte(g, t, 2, 0.16, () => star(g, '#ffffff'), 0.35); },
  donut: (g, t, b) => { if (b) { lum(g, '#ffd21f', 0, 0, 1.5, 0.45); return; } for (let i = 0; i < 6; i++) { const w = i * 1.047 + t * 0.7, r = 1.22 + 0.12 * abs(sin(t * 3 + i * 1.3)); put(g, cos(w) * r, sin(w) * r, w + t + i, 0.13, 1, () => vermicelle(g, BONBON[i % 5])); } },
  comores: (g, t, b) => { if (b) { lum(g, '#2fe0d0', 0, 0, 1.85, 0.75); g.save(); g.translate(0, 0.55); lagon(g, t * 0.6, 1.4, 0.9); g.restore(); return; } for (let i = 0; i < 4; i++) { const w = -PI * (0.26 + 0.16 * i); put(g, cos(w) * 1.36, sin(w) * 1.36 + 0.03 * sin(t * 2 + i), 0.12 * sin(t * 1.5 + i), 0.17 * (1 + 0.18 * sin(t * 3 - i * 0.8)), 1, () => etoile(g, '#ffffff')); } g.save(); g.beginPath(); g.rect(-2, 0.72, 4, 2); g.clip(); g.translate(0, 0.55); lagon(g, t * 0.6, 1.4, 0.85); g.restore(); put(g, 1.02, 0.86, 0.2 * sin(t), 0.26, 1, () => hibiscus(g, '#ffd21f', '#ff8a1c')); put(g, -1.05, 0.88, 0.2 * sin(t + 2), 0.2, 1, () => fleur(g)); flotte(g, t, 2, 0.15, () => petal(g, '#fff6ea', '#e8cfc0'), 0.35); },
} satisfies Record<string, (g: Ctx, t: number, b: boolean) => void>);

// ================================================================ à l'obtention
Object.assign(SCENES, {
  // Les projecteurs du stade s'allument un à un, une pluie d'or tombe des tribunes
  onze: sc((q, s) => {
    const { g, w, h, cx, cy, k, t } = q; for (let i = 0; i < 6; i++) { const on = cl(k * 7 - i), x = w * (0.08 + 0.168 * i), a = Math.atan2(cy - 10, cx - x) + 0.12 * sin(t * 1.4 + i); if (on <= 0) continue; g.globalAlpha = q.v * 0.3 * on; g.fillStyle = '#ffeaa0'; g.beginPath(); g.moveTo(x, 6); g.lineTo(x + cos(a - 0.12) * h, 6 + sin(a - 0.12) * h); g.lineTo(x + cos(a + 0.12) * h, 6 + sin(a + 0.12) * h); g.fill(); spot(g, '#fff6d0', x, 6, 46, q.v * on); }
    for (let i = 0; i < 44; i++) { const u = (hash(i) + t * (0.25 + 0.3 * hash(i + 3))) % 1; put(g, w * hash(i + 7) + 14 * sin(t * 2 + i), h * 1.05 * u, t * 4 + i, 5 + 3 * hash(i + 2), q.v * cl(k * 2.4) * (1 - u * 0.4), () => conf(['#ffd257', '#fff3c0', '#e09a1c', '#28b552'])(g, hash(i + 11))); }
    autour(q, () => { for (const z of [-1, 1]) put(g, z * 1.35, 0.7, 0, 1.25, 1, () => { g.scale(z, 1); laurier(g, ease(k * 1.4)); }); });
  }),
  // Des carreaux arrivent de tout l'écran et composent un mur entier autour d'elle
  zellige: sc((q, s) => {
    const { g, w, h, cx, cy, k, t } = q, D = Math.hypot(w, h); spot(g, '#36d0d0', cx, cy, s * (2 + 2 * k), q.v * 0.6);
    for (let r = 1; r <= 5; r++) for (let i = 0; i < 8 * r; i++) { const a = (i / (8 * r)) * TAU + (r & 1) * 0.12 + 0.05 * sin(t * 0.7), u = ease(k * 1.9 - r * 0.13 - 0.25 * hash(i + r * 40)); if (u <= 0) continue; const R = (1 - u) * D * 0.7 + s * (1.25 + r * 0.62); put(g, cx + cos(a) * R, cy + sin(a) * R, a + PI / 2 + (1 - u) * 5, s * 0.36, q.v * u * (1 - 0.13 * r), () => carreau(g, i + r)); }
  }),
  // Tempête de sable, puis les lames poussent autour de la silhouette
  sables: sc((q, s) => {
    const { g, w, h, k, t, cx, cy } = q; for (let i = 0; i < 90; i++) { const u = (hash(i) + t * (0.5 + 0.9 * hash(i + 4))) % 1.1, y = h * hash(i + 8) + 24 * sin(u * 8 + i); g.globalAlpha = q.v * (0.3 + 0.6 * hash(i + 2)) * (1 - 0.45 * k); g.beginPath(); g.moveTo(u * w * 1.1 - 20, y); g.lineTo(u * w * 1.1 - 20 - 22 * (0.4 + hash(i)), y + 4); line(g, pick(['#ffe0a0', '#e0a050', '#c98544'], hash(i + 5)), 1 + 2.2 * hash(i + 6)); }
    spot(g, '#ffb868', cx, cy, s * (2 + 1.6 * k), q.v * 0.7); autour(q, () => { for (let i = 0; i < 16; i++) { const e = back(cl(k * 2.2 - 0.06 * i - 0.2)); if (e > 0) put(g, 0, 0, i * 0.3927 + (i & 1) * 0.05, 1, 1, () => { g.translate(0, -0.75); g.scale(e, e); lame(g, i & 1 ? 1.5 : 1.95, 0.42, i); }); } });
  }),
  // Le lagon monte, quatre îles sortent de l'eau, quatre étoiles s'allument au-dessus
  comores: sc((q, s) => {
    const { g, w, h, cx, cy, k, t } = q, top = h - (h - cy - s * 0.9) * ease(k * 1.5); spot(g, '#2fe0d0', cx, cy, s * 4 * k, q.v * 0.6);
    for (const [i, c] of ['#0c5f86', '#14919f', '#2fc9c6'].entries()) { g.globalAlpha = q.v * 0.92; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 14; x += 14) g.lineTo(x, top + i * 20 + 8 * sin(x * 0.02 + t * 1.7 + i * 2) + 4 * sin(x * 0.05 - t * 2 + i)); g.lineTo(w, h); g.closePath(); fill(g, c); if (i) line(g, '#eafffb', 2); }
    for (let i = 0; i < 4; i++) { const u = cl(k * 3 - 0.9 - i * 0.35); if (u > 0) put(g, w * (0.13 + 0.247 * i), top + 34 + (i & 1) * 26, 0, s * (0.42 + 0.08 * (i & 1)), q.v, () => ile(g, u, t + i, 0)); const v = back(cl(k * 4 - 2.3 - i * 0.35)), a = -PI * (0.2 + 0.2 * i); if (v > 0) put(g, cx + cos(a) * s * 2.15, cy + sin(a) * s * 1.95, 0.1 * sin(t * 2 + i), s * 0.3 * v, q.v, () => { lum(g, '#c9ff9a', 0, 0, 2.2, 0.8); etoile(g, '#ffffff'); }); }
  }),
} satisfies Record<string, (q: Scene) => void>);
