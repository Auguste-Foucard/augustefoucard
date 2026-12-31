/** Dessins de la nouvelle collection : papillon, carpe, bulle, vague, masque, lanterne, carte… Tous tracés, donc vraiment animés. Un rayon de un, sauf mention contraire. */
import { glow } from './balls.ts';
import { cl, ease, hash, TAU } from './finish.ts';
import { circ, fill, line, poly } from './trails.ts';
export type Ctx = CanvasRenderingContext2D;
const { sin, cos, PI, max, min, hypot, atan2, floor } = Math;
/** Place un dessin en gardant la transparence en cours. */
export const put = (g: Ctx, x: number, y: number, r: number, k: number, a: number, d: () => void, kx = k) => { if (a < 0.02 || Math.abs(k) < 0.01) return; g.save(); g.globalAlpha *= min(1, a); g.translate(x, y); if (r) g.rotate(r); g.scale(kx, k); d(); g.restore(); };
export const lum = (g: Ctx, c: string, x: number, y: number, r: number, a: number) => { if (a <= 0) return; const o = g.globalAlpha; g.globalAlpha = o * min(1, a); g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = o; };
export type P = [number, number];
/** Courbe échantillonnée. */
export const curve = (n: number, f: (u: number) => P): P[] => Array.from({ length: n + 1 }, (_, i) => f(i / n));
/** Trace la part `k` (0 à 1) d'une ligne, et rend sa pointe. */
export function trace(g: Ctx, l: P[], k: number, c: string, w: number, from = 0): P {
  let L = 0; const d = l.map((p, i) => (i ? (L += hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1])) : 0)), A = L * cl(from), B = L * cl(k), at = (s: number): P => { let i = 1; while (i < l.length - 1 && d[i] < s) i++; const q = cl((s - d[i - 1]) / (d[i] - d[i - 1] || 1)); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * q, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * q]; }, end = at(B); if (B <= A) return end;
  g.beginPath(); g.moveTo(...at(A)); for (let i = 0; i < l.length; i++) if (d[i] > A && d[i] < B) g.lineTo(...l[i]); g.lineTo(...end); line(g, c, w); return end;
}
/** Papillon monarque, large de trois unités ; `w` : ouverture des ailes. */
export function papillon(g: Ctx, w: number, c = '#ff9a1c', c2 = '#ffd04a', dark = '#1d0f26') {
  for (const s of [-1, 1]) {
    g.save(); g.scale(s * max(0.12, w), 1); const up = () => { g.beginPath(); g.moveTo(0.05, 0.05); g.bezierCurveTo(0.2, -0.8, 0.95, -1.45, 1.5, -1.2); g.bezierCurveTo(1.75, -0.75, 1.15, 0.05, 0.08, 0.15); g.closePath(); }, lo = () => { g.beginPath(); g.moveTo(0.05, 0.1); g.bezierCurveTo(0.75, 0, 1.2, 0.35, 1, 0.9); g.bezierCurveTo(0.7, 1.3, 0.2, 0.9, 0.05, 0.2); g.closePath(); };
    lo(); fill(g, dark); g.save(); g.translate(0.09, 0.06); g.scale(0.78, 0.76); lo(); fill(g, c); g.restore(); up(); fill(g, dark); g.save(); g.translate(0.09, -0.02); g.scale(0.8, 0.78); up(); fill(g, c); g.restore();
    g.save(); g.translate(0.12, -0.02); g.scale(0.45, 0.45); up(); fill(g, c2); lo(); fill(g, c2); g.restore(); g.beginPath(); for (const [x, y] of [[1.3, -1], [1.35, -0.6], [0.8, -1], [0.95, 0.5], [0.6, 0.95]]) { g.moveTo(0.05, 0.08); g.quadraticCurveTo(x * 0.5, y * 0.35, x, y); } line(g, dark, 0.07);
    g.fillStyle = '#ffffff'; for (const [x, y] of [[1.42, -1.08], [1.5, -0.86], [1.38, -0.6], [1.15, -1.18], [1.02, 0.62], [0.82, 0.92]]) { g.beginPath(); g.arc(x, y, 0.065, 0, 7); g.fill(); } g.restore();
  }
  g.beginPath(); g.ellipse(0, 0.12, 0.11, 0.55, 0, 0, 7); fill(g, dark); g.beginPath(); g.moveTo(0, -0.35); g.quadraticCurveTo(-0.1, -0.8, -0.35, -0.95); g.moveTo(0, -0.35); g.quadraticCurveTo(0.1, -0.8, 0.35, -0.95); line(g, dark, 0.05);
}
/** Aile seule, en forme de cœur : ce que la balle Monarque sème derrière elle. */
export const aile = (g: Ctx) => { for (const [c, k] of [['#1d0f26', 1], ['#ff9a1c', 0.76], ['#ffd04a', 0.4]] as const) { g.save(); g.translate(0, 0.12 * (1 - k)); g.scale(k, k); g.beginPath(); g.moveTo(0, 1); g.bezierCurveTo(-1.6, -0.1, -0.8, -1.3, 0, -0.5); g.bezierCurveTo(0.8, -1.3, 1.6, -0.1, 0, 1); fill(g, c); g.restore(); } g.beginPath(); g.moveTo(0, 0.85); g.lineTo(0, -0.4); g.moveTo(0, 0.7); g.lineTo(-0.6, -0.4); g.moveTo(0, 0.7); g.lineTo(0.6, -0.4); line(g, '#1d0f26', 0.09); };
const KOI = [0.3, 0.62, 0.86, 0.98, 1, 0.95, 0.85, 0.73, 0.6, 0.47, 0.35, 0.25, 0.18];
/** Carpe qui nage vraiment : son corps suit le cercle de rayon `R` autour de l'origine, tête à l'angle `a`. `L` : longueur, `w` : largeur, `d` : sens. */
export function carpe(g: Ctx, R: number, a: number, L: number, w: number, d: 1 | -1, t: number, c: string, deep: string, body = '#fff4ee') {
  const n = KOI.length, S = curve(n + 4, (u) => { const s = u * 1.32, q = a - (d * L * s) / R, z = R + 0.16 * L * 0.3 * s * s * sin(t * 9 - s * 5); return [cos(q) * z, sin(q) * z]; }), N = (i: number): P => { const [x, y] = S[max(0, i - 1)], [X, Y] = S[min(S.length - 1, i + 1)], l = hypot(X - x, Y - y) || 1; return [-(Y - y) / l, (X - x) / l]; };
  const o = (i: number, k: number): P => { const [x, y] = N(i); return [S[i][0] + x * k * w, S[i][1] + y * k * w]; };
  // nageoires et queue, translucides
  g.fillStyle = c; const al = g.globalAlpha; g.globalAlpha = al * 0.72; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(...o(3, s * 0.7)); const f = 1.9 + 0.25 * sin(t * 7 + s); g.quadraticCurveTo(...o(4, s * f), ...o(6, s * f * 1.02)); g.quadraticCurveTo(...o(5, s * 1.1), ...o(5, s * 0.7)); g.fill(); const z = n - 1; g.beginPath(); g.moveTo(...o(z - 1, 0)); g.quadraticCurveTo(...o(z + 1, s * 0.5), ...o(z + 4, s * (1.35 + 0.3 * sin(t * 9 - 4)))); g.quadraticCurveTo(...o(z + 2, s * 0.35), ...o(z + 2, 0)); g.closePath(); g.fill(); } g.globalAlpha = al;
  g.beginPath(); for (let i = 0; i < n; i++) g.lineTo(...o(i, KOI[i])); for (let i = n - 1; i >= 0; i--) g.lineTo(...o(i, -KOI[i])); g.closePath(); fill(g, body); line(g, deep, 0.05);
  // taches le long du dos
  for (const [i, j, k] of [[0, 3, 0.8], [4, 7, 0.86], [8, 11, 0.8]]) { g.beginPath(); for (let q = i; q <= j; q++) g.lineTo(...o(q, KOI[q] * k * (q === i || q === j ? 0.35 : 1))); for (let q = j; q >= i; q--) g.lineTo(...o(q, -KOI[q] * k * (q === i || q === j ? 0.35 : 0.8))); g.closePath(); fill(g, c); }
  g.fillStyle = deep; for (const s of [-1, 1]) { const [x, y] = o(1, s * 0.42); g.beginPath(); g.arc(x, y, w * 0.13, 0, 7); g.fill(); }
}
let soap: HTMLCanvasElement | null = null;
/** Bulle de savon irisée : ses couleurs tournent, son contour ondule. */
export function bulle(g: Ctx, t: number, wob = 0) {
  if (!soap) { soap = document.createElement('canvas'); soap.width = soap.height = 128; const q = soap.getContext('2d')!, z = q.createLinearGradient(0, 0, 128, 128); for (const [s, c] of [[0, '#ff9df0'], [0.25, '#b58cff'], [0.45, '#6fd8ff'], [0.6, '#8effd2'], [0.75, '#ffe9a0'], [1, '#ff9dc8']] as const) z.addColorStop(s, c); q.fillStyle = z; q.beginPath(); q.arc(64, 64, 62, 0, 7); q.fill(); const h = q.createRadialGradient(64, 64, 20, 64, 64, 62); h.addColorStop(0, 'rgba(0,0,0,.9)'); h.addColorStop(0.6, 'rgba(0,0,0,.62)'); h.addColorStop(1, 'rgba(0,0,0,0)'); q.globalCompositeOperation = 'destination-out'; q.fillStyle = h; q.fillRect(0, 0, 128, 128); }
  g.save(); g.scale(1 + 0.09 * wob * sin(t * 7), 1 - 0.09 * wob * sin(t * 7)); g.save(); g.rotate(t * 0.9); g.drawImage(soap, -1, -1, 2, 2); g.restore(); circ(g, 0.97); line(g, 'rgba(255,255,255,.75)', 0.05); g.beginPath(); g.ellipse(-0.42, -0.48, 0.26, 0.13, -0.75, 0, 7); fill(g, 'rgba(255,255,255,.92)'); g.beginPath(); g.arc(0, 0, 0.78, 0.35, 1.1); line(g, 'rgba(255,255,255,.6)', 0.07); g.restore();
}
/** Bulle qui éclate, `k` de 0 à 1. */
export const eclate = (g: Ctx, k: number) => { for (let i = 0; i < 10; i++) { const w = i * 0.628 + 0.2, r = 0.9 + 0.75 * ease(k); g.save(); g.rotate(w); g.globalAlpha *= 1 - k; g.beginPath(); g.moveTo(r, 0); g.lineTo(r + 0.3 * (1 - k), 0); line(g, ['#ff9df0', '#8fe6ff', '#ffffff'][i % 3], 0.1); g.restore(); } };
/** Vague qui se recourbe, haute de deux unités, tournée vers la gauche ; `k` : elle se dresse. */
export function vague(g: Ctx, k: number, t: number) {
  const b = 0.05 * sin(t * 5), e = ease(k); g.save(); g.translate(0, 0); g.scale(0.55 + 0.45 * e, e); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(1.5, 0); g.bezierCurveTo(1.6, -1.2, 1.05, -2.15 + b, 0.05, -2.1); g.bezierCurveTo(-0.55, -2.05, -0.95, -1.6, -0.8, -1.15 + b); g.bezierCurveTo(-0.6, -1.5, -0.2, -1.5, 0, -1.25); g.bezierCurveTo(0.35, -0.8, 0, -0.25, -0.75, 0); g.closePath(); fill(g, '#1c3f8f');
  g.beginPath(); g.moveTo(1.2, 0); g.bezierCurveTo(1.3, -1, 0.95, -1.8, 0.1, -1.85); g.bezierCurveTo(0.7, -1.35, 0.65, -0.5, -0.3, 0); g.closePath(); fill(g, '#2f6fd0'); g.beginPath(); for (const [x, y] of [[0.95, 0], [0.6, 0], [0.2, 0]]) { g.moveTo(x, y); g.bezierCurveTo(x + 0.25, -0.8, x * 0.8 + 0.25, -1.5, 0.15 + x * 0.12, -1.72); } line(g, 'rgba(170,215,255,.75)', 0.07);
  // l'écume, en festons
  g.fillStyle = '#ffffff'; for (const [x, y, r] of [[0.65, -1.98, 0.2], [0.25, -2.14, 0.25], [-0.2, -2.08, 0.27], [-0.58, -1.86, 0.25], [-0.82, -1.52, 0.22], [-0.84, -1.18, 0.17], [-0.68, -0.98 + b, 0.1]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillStyle = '#d7ecff'; for (const [x, y, r] of [[0.2, -2.02, 0.13], [-0.25, -1.94, 0.13], [-0.6, -1.7, 0.12]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.restore();
}
/** Masque de théâtre. */
export function masque(g: Ctx, c = '#ffd257', c2 = '#fff0b0', hole = '#2a0f2c') {
  g.beginPath(); g.moveTo(-0.95, -0.6); g.quadraticCurveTo(0, -0.85, 0.95, -0.6); g.quadraticCurveTo(1, 0.45, 0.05, 1.05); g.quadraticCurveTo(-1, 0.45, -0.95, -0.6); fill(g, c); line(g, '#7a4a0c', 0.07); g.beginPath(); g.moveTo(-0.85, -0.52); g.quadraticCurveTo(-0.4, -0.7, 0, -0.7); g.quadraticCurveTo(-0.35, 0.1, -0.1, 0.85); g.quadraticCurveTo(-0.85, 0.35, -0.85, -0.52); fill(g, c2);
  g.fillStyle = hole; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 0.18, -0.1); g.quadraticCurveTo(s * 0.5, -0.48, s * 0.78, -0.22); g.quadraticCurveTo(s * 0.5, 0.05, s * 0.18, -0.1); g.fill(); } g.beginPath(); g.moveTo(-0.42, 0.32); g.quadraticCurveTo(0, 0.72, 0.42, 0.32); g.quadraticCurveTo(0, 0.52, -0.42, 0.32); g.fill();
}
/** Lanterne céleste, sa flamme vacille. */
export function lanterne(g: Ctx, t: number, k = 1) {
  lum(g, '#ffb13a', 0, 0.1, 2.1, (0.6 + 0.12 * sin(t * 11)) * k); g.beginPath(); g.moveTo(-0.5, 1); g.lineTo(-0.88, -0.5); g.quadraticCurveTo(-0.85, -1.05, 0, -1.1); g.quadraticCurveTo(0.85, -1.05, 0.88, -0.5); g.lineTo(0.5, 1); g.closePath(); fill(g, '#e8571c'); g.beginPath(); g.moveTo(-0.44, 1); g.lineTo(-0.7, -0.15); g.quadraticCurveTo(0, -0.6, 0.7, -0.15); g.lineTo(0.44, 1); g.closePath(); fill(g, '#ff9a2e');
  g.beginPath(); g.ellipse(0, 0.62, 0.36, 0.52 + 0.06 * sin(t * 13), 0, 0, 7); fill(g, '#ffe27a'); g.beginPath(); g.ellipse(0, 0.74, 0.18, 0.28, 0, 0, 7); fill(g, '#fffbe0'); g.beginPath(); g.moveTo(-0.22, 1); g.quadraticCurveTo(-0.45, -0.3, -0.2, -1.06); g.moveTo(0.22, 1); g.quadraticCurveTo(0.45, -0.3, 0.2, -1.06); line(g, 'rgba(140,40,20,.45)', 0.05); g.beginPath(); g.ellipse(0, 1, 0.5, 0.13, 0, 0, 7); fill(g, '#fff3c0'); line(g, '#a8401a', 0.07);
}
/** Grue de papier vue de côté ; `f` : battement, `k` : dépliage. */
export function grue(g: Ctx, f: number, k = 1, c = '#fffaf0', c2 = '#d8ccb2', c3 = '#efe4cd') {
  const y = -1.25 * f * k; poly(g, [0.15, 0.1, 0.75, y * 0.95 - 0.1, 0.05, -0.2]); fill(g, c2); poly(g, [-0.35, 0.05, -1.35 * k, -0.75 * k, -0.05, 0.28]); fill(g, c3); poly(g, [-0.5, 0.1, 0.1, -0.22, 0.6, 0.1, 0.05, 0.42]); fill(g, c); poly(g, [0.05, 0.42, 0.6, 0.1, 0.1, 0.05]); fill(g, c2);
  poly(g, [0.35, 0.2, 0.95 * k, -0.75 * k, 1.05 * k, -0.6 * k, 0.6, 0.18]); fill(g, c3); poly(g, [0.92 * k, -0.78 * k, 1.42 * k, -0.52 * k, 1.03 * k, -0.58 * k]); fill(g, c2); poly(g, [-0.3, 0.05, -0.5, y, 0.35, 0.02]); fill(g, c); poly(g, [-0.5, y, 0.35, 0.02, 0.05, 0.05]); fill(g, c3);
}
/** Morceau de carte ancienne : un secteur, du rayon `r` à `R`, large de `w`. */
export function parchemin(g: Ctx, r: number, R: number, w: number, i: number) {
  const M = (r + R) / 2; g.beginPath(); g.arc(0, 0, R, -w, w); g.lineTo(cos(w) * r, sin(w) * r); g.arc(0, 0, r, w, -w, true); g.closePath(); fill(g, '#e8c98c'); line(g, '#8a5a24', 0.09); g.beginPath(); g.arc(0, 0, R - 0.2, -w * 0.88, w * 0.88); line(g, 'rgba(138,90,36,.5)', 0.05); if (w < 0.25) return;
  g.save(); g.translate(M, 0); g.rotate(PI / 2); for (const [x, y, k] of [[-0.5, 0.1, 0.45], [0, -0.1, 0.6], [0.45, 0.15, 0.4]]) { poly(g, [x - k, y + k * 0.7, x, y - k * 0.7, x + k, y + k * 0.7]); fill(g, '#c79a56'); poly(g, [x, y - k * 0.7, x + k, y + k * 0.7, x + k * 0.1, y + k * 0.7]); fill(g, '#9a6a30'); } g.setLineDash([0.16, 0.12]); g.beginPath(); g.moveTo(-0.9, 0.8); g.quadraticCurveTo(-0.2, 0.35 + 0.2 * (i & 1), 0.3, 0.75); g.quadraticCurveTo(0.6, 1, 0.95, 0.5); line(g, '#a83a1c', 0.08); g.setLineDash([]); g.restore();
}
/** Rose des vents en or. */
export const vents = (g: Ctx, k = 1) => { for (const [r, l, w, a, b] of [[0.785, 0.62, 0.17, '#b8791a', '#e8b84a'], [0, 1, 0.2, '#d99a22', '#fff0a8']] as const) for (let i = 0; i < 4; i++) { g.save(); g.rotate(r + i * 1.571); poly(g, [0, -l * k, w, -w, 0, 0]); fill(g, a); poly(g, [0, -l * k, -w, -w, 0, 0]); fill(g, b); g.restore(); } circ(g, 0.1); fill(g, '#fffbe0'); };
/** Pétale de vitrail ou de porcelaine : une ogive, de la distance `r` à `R` ; `w` : demi-largeur. */
export const ogive = (g: Ctx, r: number, R: number, w: number) => { const m = r + (R - r) * 0.55; g.beginPath(); g.moveTo(r, 0); g.quadraticCurveTo(m - (R - r) * 0.2, -w * 1.25, R, 0); g.quadraticCurveTo(m - (R - r) * 0.2, w * 1.25, r, 0); g.closePath(); };
const veils = new Map<string, HTMLCanvasElement>();
/** Voile de lumière vertical : vif à sa base, il se perd vers le haut. */
export function voile(c: string): HTMLCanvasElement { let k = veils.get(c); if (k) return k; k = document.createElement('canvas'); k.width = 4; k.height = 96; const g = k.getContext('2d')!, q = g.createLinearGradient(0, 0, 0, 96), v = (a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).join()},${a})`; for (const [s, a] of [[0, 0], [0.35, 0.22], [0.7, 0.6], [0.93, 0.95], [1, 0]]) q.addColorStop(s, v(a)); g.fillStyle = q; g.fillRect(0, 0, 4, 96); veils.set(c, k); return k; }
/** Rideau d'aurore : `f` donne le bas du voile pour u de 0 à 1. */
export const rideau = (g: Ctx, f: (u: number) => P, n: number, H: number, cols: string[], t: number, k: number) => { const o = g.globalAlpha; for (let i = 0; i < n; i++) { const u = i / (n - 1), [x, y] = f(u), [X] = f(min(1, u + 1 / (n - 1))), w = max(0.06, Math.abs(X - x)) * 1.35, h = H * (0.62 + 0.25 * sin(i * 0.9 + t * 3) + 0.13 * sin(i * 2.3 - t * 5)) * min(1, u * 5, (1 - u) * 5 + 0.1), a = cl(k * 1.6 - u * 0.6); if (a <= 0) continue; g.globalAlpha = o * a * (0.72 + 0.28 * sin(i * 1.7 + t * 4)); g.drawImage(voile(cols[floor(u * cols.length * 0.999)]), x - w / 2, y - h * a, w, h * a); } g.globalAlpha = o; };
/** Nœud à quatre boucles. */
export const noeud = curve(72, (u) => { const w = u * TAU + 0.785, r = Math.abs(cos(2 * w)) * 0.95 + 0.12; return [cos(w) * r, sin(w) * r]; });
/** Fleur à cinq pétales, blanche et rose ; `k` : elle s'ouvre. */
export const fleur = (g: Ctx, k = 1) => { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-0.62 * k, -0.4, -0.5 * k, -1.05, 0, -0.9); g.bezierCurveTo(0.5 * k, -1.05, 0.62 * k, -0.4, 0, 0); fill(g, '#fff3f6'); line(g, '#f0a8bd', 0.06); g.beginPath(); g.moveTo(0, -0.15); g.lineTo(0, -0.5); line(g, '#ff9cb8', 0.1); g.restore(); } circ(g, 0.24); fill(g, '#ffc93c'); };
export const feuille = (g: Ctx, c = '#7cc93a', c2 = '#d6f59a') => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.75, -0.55, 0, -1.5); g.quadraticCurveTo(-0.75, -0.55, 0, 0); fill(g, c); line(g, '#2f7a1c', 0.07); g.beginPath(); g.moveTo(0, -0.1); g.lineTo(0, -1.15); line(g, c2, 0.09); };
/** Engrenage doré évidé. */
export const roue = (g: Ctx, n = 10) => { g.beginPath(); for (let i = 0; i < n * 4; i++) { const a = (i / (n * 4)) * TAU, r = i % 4 < 2 ? 1 : 0.78; g.lineTo(cos(a) * r, sin(a) * r); } g.closePath(); g.moveTo(0.56, 0); g.arc(0, 0, 0.56, 0, 7, true); fill(g, '#e0a02c'); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 0.785; g.moveTo(cos(a) * 0.6, sin(a) * 0.6); g.lineTo(-cos(a) * 0.6, -sin(a) * 0.6); } line(g, '#ffd257', 0.11); circ(g, 0.17); fill(g, '#fff0b0'); };
export const rnd = hash; export { atan2 };
/** Labyrinthe rond : anneaux troués et cloisons, chaque trait avec son moment d'apparition. */
export const DEDALE: { l: P[]; a: number }[] = (() => { const o: { l: P[]; a: number }[] = [], arc = (r: number, a: number, b: number, at: number) => o.push({ l: curve(26, (u) => [cos(a + (b - a) * u) * r, sin(a + (b - a) * u) * r]), a: at }), bar = (w: number, r: number, R: number, at: number) => o.push({ l: [[cos(w) * r, sin(w) * r], [cos(w) * R, sin(w) * R]], a: at }); arc(3, 1.75, 1.75 + 5.95, 0); arc(2.35, 0.2, 2.5, 0.12); arc(2.35, 2.9, 5.7, 0.16); arc(1.7, 1.2, 3.9, 0.24); arc(1.7, 4.3, 6.9, 0.28); arc(1.05, -0.4, 2.2, 0.36); arc(1.05, 2.8, 5.2, 0.4); for (const [w, r, R, a] of [[0.2, 2.35, 3, 0.2], [2.5, 1.7, 2.35, 0.26], [5.7, 1.7, 2.35, 0.3], [3.9, 1.05, 1.7, 0.36], [1.2, 1.05, 1.7, 0.38], [5.2, 0.45, 1.05, 0.44], [2.2, 0.45, 1.05, 0.46], [4.3, 2.35, 3, 0.22]]) bar(w, r, R, a); return o; })();
