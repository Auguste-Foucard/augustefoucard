/**
 * Traînée native de chaque balle : une seule par balle, jamais réglable ni vendue. Purement visuelle.
 * Rien n'est simulé : la balle sème des repères sur sa route et chaque motif se calcule à partir de leur âge. Tout s'efface seul, le terrain n'est jamais modifié.
 * Vitesse : lente = légère, rapide = intense. Arrêt : plus rien n'est semé, le reste s'éteint.
 */
import { bare, ANCIENT, type Ball } from '../shared/data.ts';
import { glow } from './balls.ts';
type Ctx = CanvasRenderingContext2D;
/** Repère : position, direction de la balle, instant, intensité (0 à 1), numéro. */
export interface Drop { x: number; y: number; a: number; t: number; p: number; k: number }
export interface Path { l: Drop[]; x: number; y: number; d: number; k: number; on: boolean }
export const newPath = (): Path => ({ l: [], x: 0, y: 0, d: 0, k: 0, on: false });
const MAX = 96, hash = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** À chaque image. `dim` (0 à 1) éteint la traînée près du trou, pour ne jamais le cacher. */
export function feed(p: Path, x: number, y: number, v: number, t: number, dim = 1) {
  const dx = x - p.x, dy = y - p.y, n = Math.hypot(dx, dy); if (!p.on || n > 160) { p.on = true; p.x = x; p.y = y; p.d = 0; return; }
  if (v < 14 || n < 0.02) { p.x = x; p.y = y; return; } const step = Math.max(5, v * 0.0135), a = Math.atan2(dy, dx), f = Math.min(1, 0.2 + v / 600) * dim; let at = step - p.d;
  while (at <= n) { p.l.push({ x: p.x + (dx * at) / n, y: p.y + (dy * at) / n, a, t, p: f, k: p.k++ }); at += step; } p.d = n - (at - step); p.x = x; p.y = y; if (p.l.length > MAX) p.l.splice(0, p.l.length - MAX);
}
export interface C { g: Ctx; l: Drop[]; r: number; t: number; L: number; b: Ball }
export const U = (c: C, d: Drop) => Math.min(1, Math.max(0, (c.t - d.t) / c.L)), A = (c: C, d: Drop) => (1 - U(c, d)) ** 1.15 * (0.42 + 0.58 * d.p) * Math.min(1, d.p * 6);
/** Un motif tous les `n` repères, décalé de côté, qui dérive et tourne en vieillissant. Origine placée, à l'échelle d'un rayon. */
export function each(c: C, n: number, o: { off?: number; side?: number; spin?: number; size?: number; grow?: number; along?: boolean; a?: number }, f: (g: Ctx, h: number, u: number, d: Drop) => void) {
  const g = c.g; for (const d of c.l) { if (d.k % n !== (o.off ?? 0)) continue; const u = U(c, d); if (u >= 1) continue; const h = hash(d.k), h2 = hash(d.k + 50), s = (h - 0.5) * 2 * (o.side ?? 0.9) * c.r * (0.55 + 0.9 * u) * (0.5 + d.p), z = c.r * (o.size ?? 0.4) * (0.65 + 0.6 * h2) * (0.55 + 0.45 * d.p) * (1 + (o.grow ?? -0.35) * u) * Math.min(1, u * 9 + 0.25);
    g.save(); g.globalAlpha = Math.min(1, A(c, d) * (o.a ?? 1)); g.translate(d.x - Math.sin(d.a) * s, d.y + Math.cos(d.a) * s); g.rotate((o.along ? d.a : h * 6.283) + (o.spin ?? 0) * (h2 - 0.5) * u * 5); g.scale(z, z); f(g, h2, u, d); g.restore(); }
}
/** Ruban continu, qui s'affine et s'éteint vers l'arrière. */
export function ribbon(c: C, col: string | ((d: Drop, u: number) => string), w: number, a = 0.6, off = 0, wave = 0, freq = 0.35) {
  // des facettes jointives plutôt que des traits : aucune jonction ne se voit
  const g = c.g; let q: Drop | null = null, x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  for (const d of c.l) { const u = U(c, d), nx = -Math.sin(d.a), ny = Math.cos(d.a), s = c.r * (off + wave * Math.sin(d.k * freq - c.t * 3)) * (0.4 + u), z = Math.max(0.2, c.r * w * 0.5 * (1 - u * 0.75) * (0.5 + 0.5 * d.p)), X0 = d.x + nx * (s - z), Y0 = d.y + ny * (s - z), X1 = d.x + nx * (s + z), Y1 = d.y + ny * (s + z);
    if (q && u < 1 && d.k - q.k === 1) { const ex = Math.cos(d.a) * 0.07, ey = Math.sin(d.a) * 0.07; g.globalAlpha = A(c, d) * a; g.fillStyle = typeof col === 'string' ? col : col(d, u); g.beginPath(); g.moveTo(x0, y0); g.lineTo(X0 + ex, Y0 + ey); g.lineTo(X1 + ex, Y1 + ey); g.lineTo(x1, y1); g.fill(); } q = d; x0 = X0; y0 = Y0; x1 = X1; y1 = Y1; }
}
/** Ligne brisée : fissure, éclair, constellation. `live` : la forme change dix fois par seconde. */
export function jag(c: C, col: string, w: number, amp: number, a = 1, n = 3, live = false, branch = 0) {
  const g = c.g; g.strokeStyle = col; g.lineJoin = 'round'; g.lineCap = 'round'; let q: Drop | null = null, X = 0, Y = 0; const z = live ? Math.floor(c.t * 10) : 0;
  for (const d of c.l) { if (d.k % n) continue; const u = U(c, d), s = (hash(d.k + z * 7) - 0.5) * 2 * amp * c.r, x = d.x - Math.sin(d.a) * s, y = d.y + Math.cos(d.a) * s; if (q && u < 1 && d.k - q.k === n) { g.globalAlpha = Math.min(1, A(c, d) * a); g.lineWidth = Math.max(0.35, c.r * w * (1 - 0.6 * u) * (0.45 + 0.55 * d.p)); g.beginPath(); g.moveTo(X, Y); g.lineTo(x, y); if (branch && hash(d.k + 3) < branch) { const o = d.a + (hash(d.k + z) < 0.5 ? 1 : -1) * (1.9 + hash(d.k + 5)), m = c.r * (0.7 + 1.1 * hash(d.k + 8)) * (0.4 + d.p); g.lineTo(x + Math.cos(o) * m, y + Math.sin(o) * m); } g.stroke(); } q = d; X = x; Y = y; }
}
/** Halo diffus sous le motif. */
export const haze = (c: C, col: string, w: number, a: number) => { const im = glow(col); for (const d of c.l) { if (d.k % 3) continue; const u = U(c, d); if (u >= 1) continue; const z = c.r * w * (0.7 + 0.6 * u); c.g.globalAlpha = A(c, d) * a; c.g.drawImage(im, d.x - z, d.y - z, z * 2, z * 2); } };

// ---- formes, dans un cercle de rayon 1
export const fill = (g: Ctx, c: string) => { g.fillStyle = c; g.fill(); }, line = (g: Ctx, c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
export const circ = (g: Ctx, r = 1, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, 7); }, poly = (g: Ctx, l: number[]) => { g.beginPath(); for (let i = 0; i < l.length; i += 2) g.lineTo(l[i], l[i + 1]); g.closePath(); };
export const star = (g: Ctx, c: string) => { g.beginPath(); g.moveTo(0, -1); g.quadraticCurveTo(0, 0, 1, 0); g.quadraticCurveTo(0, 0, 0, 1); g.quadraticCurveTo(0, 0, -1, 0); g.quadraticCurveTo(0, 0, 0, -1); fill(g, c); };
export const petal = (g: Ctx, c: string, c2: string) => { g.beginPath(); g.moveTo(0, -1); g.quadraticCurveTo(0.95, -0.2, 0, 1); g.quadraticCurveTo(-0.95, -0.2, 0, -1); fill(g, c); g.beginPath(); g.moveTo(0, 0.9); g.lineTo(0, -0.1); line(g, c2, 0.12); };
export const flower = (g: Ctx, c: string, c2: string) => { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566); g.beginPath(); g.ellipse(0, -0.58, 0.34, 0.46, 0, 0, 7); fill(g, c); g.restore(); } circ(g, 0.22); fill(g, c2); };
export const flake = (g: Ctx, c: string) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * 1.0472, x = Math.cos(a), y = Math.sin(a); g.moveTo(0, 0); g.lineTo(x, y); for (const s of [-0.5, 0.5]) { g.moveTo(x * 0.55, y * 0.55); g.lineTo(x * 0.55 + Math.cos(a + s) * 0.38, y * 0.55 + Math.sin(a + s) * 0.38); } } line(g, c, 0.2); };
export const moon = (g: Ctx, c: string) => { g.beginPath(); g.arc(0, 0, 1, 0.7, 5.6); g.quadraticCurveTo(-0.35, 0, 0.76, 0.64); fill(g, c); };
export const skull = (g: Ctx, c: string, eye: string) => { circ(g, 0.82, 0, -0.16); fill(g, c); g.fillRect(-0.45, 0.35, 0.9, 0.5); g.fillStyle = eye; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 0.33, -0.08, 0.24, 0, 7); g.fill(); } poly(g, [0, 0.14, 0.12, 0.38, -0.12, 0.38]); g.fill(); g.fillRect(-0.18, 0.56, 0.08, 0.29); g.fillRect(0.1, 0.56, 0.08, 0.29); };
export const crown = (g: Ctx, c: string) => { poly(g, [-0.9, 0.6, -1, -0.45, -0.42, 0.05, 0, -0.8, 0.42, 0.05, 1, -0.45, 0.9, 0.6]); fill(g, c); };
/** Couronne royale : calotte de velours, cinq pointes perlées, bandeau serti. Largeur : deux unités. `x` de 0 à 1 : le reflet qui la traverse. */
export const royale = (g: Ctx, x = -1) => {
  g.beginPath(); g.moveTo(-0.8, 0.36); g.quadraticCurveTo(-0.92, -0.36, 0, -0.42); g.quadraticCurveTo(0.92, -0.36, 0.8, 0.36); const v = g.createLinearGradient(0, -0.4, 0, 0.4); v.addColorStop(0, '#d8203c'); v.addColorStop(1, '#5c0514'); g.fillStyle = v; g.fill();
  const P: [number, number][] = [[-1, -0.36], [-0.54, -0.68], [0, -0.9], [0.54, -0.68], [1, -0.36]], body = new Path2D(); body.moveTo(-0.8, 0.4); body.lineTo(P[0][0], P[0][1]); for (let i = 1; i < 5; i++) { const [a] = P[i - 1], [c, d] = P[i]; body.quadraticCurveTo((a + c) / 2 + (i < 3 ? 0.05 : -0.05), 0.42, c, d); } body.lineTo(0.8, 0.4); body.quadraticCurveTo(0, 0.6, -0.8, 0.4); body.closePath();
  const q = g.createLinearGradient(-1, 0, 1, 0); for (const [s, c] of [[0, '#b9770f'], [0.2, '#ffd75e'], [0.4, '#fff4c4'], [0.58, '#ffcf4a'], [0.82, '#e09a1e'], [1, '#9a5d08']] as const) q.addColorStop(s, c); g.lineJoin = 'round'; g.fillStyle = q; g.fill(body); g.strokeStyle = '#6f3f05'; g.lineWidth = 0.05; g.stroke(body);
  g.beginPath(); g.moveTo(-0.84, 0.3); g.quadraticCurveTo(0, 0.52, 0.84, 0.3); g.lineTo(0.8, 0.62); g.quadraticCurveTo(0, 0.86, -0.8, 0.62); g.closePath(); g.fillStyle = q; g.fill(); g.stroke(); g.beginPath(); g.moveTo(-0.8, 0.35); g.quadraticCurveTo(0, 0.57, 0.8, 0.35); g.strokeStyle = 'rgba(255,250,220,.85)'; g.lineWidth = 0.035; g.stroke();
  for (const [X, Y, r, c, d] of [[0, 0.59, 0.13, '#ff4560', '#8c0620'], [-0.42, 0.55, 0.085, '#fffdf2', '#c9b98a'], [0.42, 0.55, 0.085, '#fffdf2', '#c9b98a'], [-0.69, 0.475, 0.06, '#ff4560', '#8c0620'], [0.69, 0.475, 0.06, '#ff4560', '#8c0620']] as const) { circ(g, r, X, Y); fill(g, d); circ(g, r * 0.76, X, Y); fill(g, c); circ(g, r * 0.25, X - r * 0.28, Y - r * 0.3); fill(g, '#ffffff'); }
  P.forEach(([X, Y], i) => { const r = i === 2 ? 0.14 : 0.1; circ(g, r, X, Y); fill(g, '#8a560a'); circ(g, r * 0.8, X, Y); fill(g, i === 2 ? '#ff4560' : '#ffe08a'); circ(g, r * 0.28, X - r * 0.28, Y - r * 0.3); fill(g, '#ffffff'); });
  if (x > 0 && x < 1) { g.save(); g.clip(body); const X = -1.5 + 3 * x, w = g.createLinearGradient(X - 0.3, 0, X + 0.3, 0.12); w.addColorStop(0, 'rgba(255,255,255,0)'); w.addColorStop(0.5, 'rgba(255,255,255,.9)'); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.fillRect(X - 0.4, -1, 0.8, 2); g.restore(); }
};
export const feather = (g: Ctx, c: string, c2: string) => { g.beginPath(); g.moveTo(-1, 0.1); g.quadraticCurveTo(0, -0.75, 1, -0.1); g.quadraticCurveTo(0.1, 0.55, -1, 0.1); fill(g, c); g.beginPath(); g.moveTo(-1.15, 0.15); g.lineTo(0.75, -0.08); line(g, c2, 0.1); };
export const leaf = (g: Ctx, c: string) => { g.beginPath(); g.moveTo(0, 1); g.lineTo(0, -1); for (const y of [-0.55, -0.1, 0.35]) { g.moveTo(-0.6, y - 0.3); g.lineTo(0, y + 0.1); g.lineTo(0.6, y - 0.3); } line(g, c, 0.22); };
export const flame = (g: Ctx, c: string, c2: string) => { g.beginPath(); g.moveTo(-1.3, 0); g.quadraticCurveTo(-0.2, -0.15, 0.1, -0.6); g.quadraticCurveTo(1, -0.4, 0.9, 0.1); g.quadraticCurveTo(0.7, 0.7, 0, 0.6); g.quadraticCurveTo(-0.5, 0.4, -1.3, 0); fill(g, c); g.beginPath(); g.ellipse(0.3, 0.08, 0.42, 0.28, 0, 0, 7); fill(g, c2); };
export const shard = (g: Ctx, c: string, c2: string) => { poly(g, [0, -1.15, 0.45, -0.2, 0.2, 1, -0.4, 0.3]); fill(g, c); poly(g, [0, -1.15, 0.45, -0.2, 0, 0.1]); fill(g, c2); };
export const clock = (g: Ctx, c: string) => { circ(g, 1); g.fillStyle = 'rgba(20,80,70,.55)'; g.fill(); line(g, c, 0.16); g.beginPath(); g.moveTo(0, -0.55); g.lineTo(0, 0); g.lineTo(0.42, 0.18); line(g, c, 0.13); };
export const bubble = (g: Ctx, c: string) => { circ(g, 0.9); g.fillStyle = 'rgba(160,240,255,.22)'; g.fill(); line(g, c, 0.17); circ(g, 0.17, -0.34, -0.36); fill(g, '#ffffff'); };
const wave = (g: Ctx, c: string) => { g.beginPath(); g.arc(0, 0, 1, -1.05, 1.05); line(g, c, 0.24); };
export const RAIN = ['#ff5a7a', '#ff9d3c', '#ffe14a', '#5fe07a', '#4cc8ff', '#a86bff'], pick = <T,>(l: T[], h: number) => l[Math.floor(h * l.length) % l.length];
export const cracks = (c: C, w: number) => { jag(c, '#1d0f0c', 0.62 * w, 0.5, 0.75, 3, false, 0.55); jag(c, '#ff5a14', 0.34 * w, 0.5, 1, 3); jag(c, '#ffe27a', 0.13 * w, 0.5, 1, 3); };
export const sparksOf = (c: C, cols: string[], n = 2, size = 0.13, side = 1.3) => each(c, n, { size, side, off: 1 }, (g, h) => { circ(g); fill(g, pick(cols, h)); });

/** Un dessin par balle. Les plus rares cumulent davantage de couches. */
export const FX: Record<string, (c: C) => void> = {
  // Communes : discrètes
  atlas: (c) => { ribbon(c, '#ffffff', 0.5, 0.32); sparksOf(c, ['#ffffff'], 3, 0.12); },
  marine: (c) => each(c, 3, { along: true, side: 0.1, size: 0.75, grow: 0.5, a: 0.75 }, (g) => wave(g, '#e6f1ff')),
  cerise: (c) => each(c, 3, { size: 0.3, spin: 2 }, (g) => { circ(g); fill(g, '#ffffff'); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1, i * 2.094, i * 2.094 + 1.05); g.closePath(); fill(g, '#d5152f'); } }),
  citron: (c) => each(c, 3, { size: 0.32, spin: 1 }, (g, h) => { if (h < 0.5) { g.beginPath(); g.arc(0, 0, 1, 0, Math.PI); g.closePath(); fill(g, '#fff27a'); line(g, '#4c9a12', 0.24); } else { circ(g, 0.5); fill(g, '#f5e21a'); } }),
  coquille: (c) => { ribbon(c, '#ffc2df', 0.55, 0.45, 0.3, 0.5); each(c, 2, { size: 0.36, spin: 2, side: 1.4 }, (g, h) => petal(g, pick(['#ffd3e6', '#ff9cc7', '#fff0f6'], h), '#e8729f')); each(c, 9, { size: 0.6, spin: 1, off: 4 }, (g) => flower(g, '#fff0f6', '#ffc93c')); },
  noisette: (c) => { ribbon(c, (_, u) => (u < 0.35 ? '#ffd04a' : u < 0.65 ? '#ff7a3c' : '#a03ad0'), 0.95, 0.5); sparksOf(c, ['#ffd04a', '#ff9d5c'], 3); },
  // Rares
  boussole: (c) => { each(c, 2, { along: true, side: 0, size: 0.42, a: 0.8 }, (g) => { g.fillStyle = '#e9dcc0'; g.fillRect(-0.7, -0.16, 1.4, 0.32); }); each(c, 9, { size: 0.55, spin: 1, off: 4 }, (g) => star(g, '#fff7e0')); },
  sillage: (c) => { haze(c, '#22d8ff', 1.1, 0.4); jag(c, '#2fe0ff', 0.42, 0.7, 0.75, 3, true, 0.35); jag(c, '#ffffff', 0.18, 0.7, 1, 3, true); },
  brume: (c) => { haze(c, '#27408f', 1.1, 0.35); each(c, 6, { size: 0.45, spin: 0.6, side: 0.8 }, (g) => moon(g, '#ffe08a')); each(c, 2, { size: 0.24, off: 1, side: 1.4 }, (g) => star(g, '#fff6d0')); },
  quartz: (c) => each(c, 2, { size: 0.4, spin: 2, side: 1.1 }, (g, h) => { poly(g, [0, -1, 0.9, 0.6, -0.9, 0.6]); fill(g, pick(['#0a52d6', '#4fd2ff', '#bff1ff', '#1f7bff'], h)); }),
  comete: (c) => { for (const o of [-0.75, 0, 0.75]) { ribbon(c, '#1d1712', 0.34, 0.75, o); ribbon(c, '#ff8a1c', 0.17, 1, o); } },
  flocon: (c) => { haze(c, '#cfeaff', 0.9, 0.35); each(c, 3, { size: 0.42, spin: 1, side: 1.1 }, (g) => flake(g, '#ffffff')); },
  vinyle: (c) => each(c, 1, { along: true, side: 0, size: 0.9, grow: -0.2 }, (g, h, _, d) => { const v = 0.25 + 0.75 * Math.abs(Math.sin(d.k * 0.9 + h)); g.fillStyle = '#ff4a4a'; g.fillRect(-0.13, -v, 0.26, 2 * v); }),
  origami: (c) => each(c, 2, { size: 0.42, spin: 2, side: 1.1 }, (g, h) => { poly(g, [-1, 0.6, 0.9, 0.3, 0, -0.9]); fill(g, h < 0.3 ? '#234fa8' : '#f7efdf'); poly(g, [-1, 0.6, 0.9, 0.3, 0, 0]); fill(g, h < 0.3 ? '#173a80' : '#d8cbb2'); }),
  fougere: (c) => { haze(c, '#ffab1f', 0.9, 0.4); sparksOf(c, ['#ffd257', '#ff9d1c', '#fff0b0'], 2, 0.16); each(c, 8, { size: 0.5, spin: 1, off: 3 }, (g) => leaf(g, '#8a4a0c')); },
  pixel: (c) => { each(c, 1, { along: true, size: 0.36, side: 0.8, grow: -0.5 }, (g, h, u) => { g.fillStyle = pick(['#ff3fd2', '#22e6ff', '#ff9df0', '#c21fa0'], h); const k = u > 0.5 && h > 0.6; if (k) { g.strokeStyle = g.fillStyle; g.lineWidth = 0.3; g.strokeRect(-0.8, -0.8, 1.6, 1.6); } else g.fillRect(-0.9, -0.9, 1.8, 1.8); }); each(c, 5, { along: true, size: 0.9, side: 0.9, off: 2, a: 0.7 }, (g, h) => { g.fillStyle = h < 0.5 ? '#ff3fd2' : '#22e6ff'; g.fillRect(-1.2, -0.12, 2.4, 0.24); }); },
  // Épiques
  lagon: (c) => { ribbon(c, '#0b5a33', 0.72, 0.8, 0, 0.75, 0.55); ribbon(c, '#f0c95a', 0.24, 1, 0, 0.75, 0.55); sparksOf(c, ['#9be86a', '#f0c95a'], 3); },
  braise: (c) => { haze(c, '#ff5a14', 1, 0.4); cracks(c, 1); each(c, 5, { size: 0.28, spin: 2, side: 1.7, off: 2 }, (g) => { poly(g, [-0.9, 0.3, -0.3, -0.9, 0.8, -0.5, 0.7, 0.7]); fill(g, '#3a2824'); }); sparksOf(c, ['#ffb02e', '#ff6a1c'], 3, 0.1, 1.6); },
  givre: (c) => { ribbon(c, '#a7f4ff', 0.6, 0.45, 0, 0.3); each(c, 3, { size: 0.6, spin: 0.9, side: 1.2 }, (g, h) => feather(g, pick(['#ffffff', '#c9f6ff', '#b9b2ff'], h), '#6a8cf0')); },
  orage: (c) => { ribbon(c, '#8a4be8', 0.4, 0.5); each(c, 4, { along: true, size: 0.95, side: 0, grow: 0.5 }, (g) => { g.beginPath(); g.ellipse(0, 0, 0.42, 1, 0, 0, 7); line(g, '#c89bff', 0.14); }); each(c, 4, { size: 0.24, off: 2, side: 1.4 }, (g, h) => { circ(g); fill(g, pick(['#ffd76a', '#ff9df5', '#9fd8ff'], h)); }); },
  rouage: (c) => { haze(c, '#7a2be0', 1.5, 0.45); ribbon(c, '#b06bff', 0.6, 0.55, 0, 0.6); each(c, 7, { side: 0.8, size: 0.62, spin: 0.25, grow: 0.25 }, (g) => { skull(g, '#ecd8ff', '#4a1590'); }); sparksOf(c, ['#c58bff'], 4); },
  kintsugi: (c) => { jag(c, '#c98a16', 0.3, 0.4, 0.9, 3, false, 0.4); jag(c, '#ffe79a', 0.12, 0.4, 1, 3); each(c, 1, { size: 0.13, side: 1.5, off: 0 }, (g, h) => { circ(g); fill(g, pick(['#ffd257', '#fff3c0', '#e8a51c'], h)); }); },
  circuit: (c) => { each(c, 2, { along: true, size: 0.42, side: 0.95, grow: -0.4 }, (g, h) => { g.fillStyle = pick(['#8dff2a', '#4ee01c', '#c8ff7a'], h); g.fillRect(-1.1, -0.55, 2.2, 1.1); }); ribbon(c, '#22f0e0', 0.15, 0.9, 0.7); each(c, 8, { size: 0.24, side: 0.7, off: 3 }, (g) => { circ(g); line(g, '#22f0e0', 0.45); }); },
  meduse: (c) => { ribbon(c, '#ff8df0', 0.36, 0.6, 0.35, 0.7, 0.3); ribbon(c, '#3fd0ff', 0.36, 0.6, -0.35, 0.7, 0.3); each(c, 3, { size: 0.32, side: 1.4, grow: 0.5 }, (g) => bubble(g, '#bff4ff')); },
  lotus: (c) => { ribbon(c, '#1f8a5a', 0.24, 0.7, 0, 0.7); each(c, 2, { size: 0.5, spin: 1.6, side: 1.3 }, (g, h) => petal(g, pick(['#ff9cc7', '#ffc4dd', '#ff7fb4'], h), '#e8b64a')); },
  illusion: (c) => { each(c, 2, { along: true, side: 0, size: 1.15, grow: 0.7 }, (g, _, __, d) => wave(g, d.k % 4 ? '#17171c' : '#ffffff')); },
  encre: (c) => { ribbon(c, '#101014', 1.15, 0.75, 0, 0.45, 0.28); ribbon(c, '#101014', 0.3, 0.7, 0.8, 0.4, 0.3); ribbon(c, '#f4f2ec', 0.14, 0.7, -0.3, 0.45, 0.28); each(c, 4, { size: 0.26, side: 1.9 }, (g, h) => { g.beginPath(); g.ellipse(0, 0, 1, 0.45 + h * 0.5, 0, 0, 7); fill(g, '#101014'); }); },
  // Légendaires
  couronne: (c) => { haze(c, '#ffb52e', 1.2, 0.45); ribbon(c, '#c81428', 0.8, 0.6); ribbon(c, '#ffd257', 0.14, 1, 0.55); ribbon(c, '#ffd257', 0.14, 1, -0.55); each(c, 7, { size: 0.6, spin: 0.2, side: 0.6 }, (g) => { crown(g, '#ffd257'); }); sparksOf(c, ['#ffe9a0', '#ffd257'], 2, 0.13, 1.6); },
  aurore: (c) => { haze(c, '#7a35e0', 1.4, 0.5); each(c, 6, { along: true, size: 0.85, side: 0.3, grow: 0.1 }, (g, _, u) => { const o = 0.15 + 0.5 * Math.abs(Math.sin(u * 7)); g.beginPath(); g.ellipse(0, 0, 1, o, 0, 0, 7); fill(g, '#fff3cf'); circ(g, Math.min(o, 0.34)); fill(g, '#7a1fd0'); }); each(c, 2, { size: 0.26, off: 1, side: 1.6 }, (g) => star(g, '#ffd76a')); },
  titan: (c) => { each(c, 3, { along: true, side: 0, size: 1.05, grow: 0.2 }, (g) => { g.beginPath(); g.moveTo(-0.7, -0.95); g.lineTo(0.2, 0); g.lineTo(-0.7, 0.95); line(g, '#15130f', 0.5); line(g, '#f2b632', 0.24); }); sparksOf(c, ['#ffe08a', '#f2b632'], 2, 0.14, 1.6); },
  eclipse: (c) => { haze(c, '#2440b8', 1.6, 0.45); jag(c, '#ffe9b0', 0.11, 0.95, 1, 7); const g = c.g; for (const d of c.l) { if (d.k % 7) continue; const u = U(c, d), s = (hash(d.k) - 0.5) * 1.9 * c.r; if (u >= 1) continue; g.save(); g.globalAlpha = A(c, d); g.translate(d.x - Math.sin(d.a) * s, d.y + Math.cos(d.a) * s); g.scale(c.r * 0.6, c.r * 0.6); star(g, '#ffd76a'); g.restore(); } each(c, 1, { size: 0.09, side: 2, off: 0 }, (g) => { circ(g); fill(g, '#cfe0ff'); }); },
  horloge: (c) => { ribbon(c, '#ffe08a', 1.5, 0.2); each(c, 10, { side: 0, size: 1.05, spin: 0.4, grow: -0.1, a: 0.9 }, (g) => clock(g, '#ffd257')); each(c, 1, { along: true, side: 1.9, size: 0.3 }, (g) => { g.fillStyle = '#ffc93c'; g.fillRect(-0.2, -0.75, 0.4, 1.5); }); },
  vitrail: (c) => { RAIN.forEach((q, i) => ribbon(c, q, 0.24, 0.45, (i - 2.5) * 0.24)); each(c, 1, { size: 0.42, spin: 2.2, side: 1.5 }, (g, h) => { poly(g, [0, -1, 0.7, 0.1, 0.1, 0.9, -0.6, 0.2]); fill(g, pick(RAIN, h)); line(g, '#14141c', 0.14); }); },
  opale: (c) => { RAIN.forEach((q, i) => ribbon(c, q, 0.3, 0.6, (i - 2.5) * 0.25, 0.45, 0.22)); ribbon(c, '#ffffff', 0.13, 0.8, 1, 0.5, 0.22); each(c, 4, { size: 0.5, side: 1.7, spin: 0.4 }, (g) => star(g, '#ffffff')); },
  boreale: (c) => { ribbon(c, '#3a4bff', 1.7, 0.3, 0, 0.5, 0.2); ribbon(c, '#2affa0', 0.8, 0.55, 0.3, 0.7, 0.2); ribbon(c, '#a8ffcf', 0.28, 0.8, 0.45, 0.7, 0.2); each(c, 2, { along: true, size: 0.9, side: 0.7, a: 0.45 }, (g) => { g.fillStyle = '#7dffc4'; g.fillRect(-0.09, -1, 0.18, 1.4); }); each(c, 3, { size: 0.28, side: 1.8, off: 1 }, (g) => star(g, '#ffffff')); },
  // Mythiques
  trounoir: (c) => { haze(c, '#5a12c8', 1.8, 0.6); ribbon(c, '#08030f', 0.85, 0.85); each(c, 4, { along: true, side: 0, size: 1.35, grow: -0.75 }, (g) => { g.beginPath(); g.ellipse(0, 0, 0.5, 1, 0, 0, 7); line(g, '#c77bff', 0.15); }); each(c, 1, { size: 0.12, side: 2 }, (g, h) => { circ(g); fill(g, pick(['#d9a6ff', '#ff9df5', '#ffffff'], h)); }); },
  foudre: (c) => { haze(c, '#8a2bff', 1.7, 0.55); jag(c, '#a63dff', 0.5, 0.95, 0.75, 3, true, 0.6); jag(c, '#ffffff', 0.2, 0.95, 1, 3, true); jag(c, '#ffd76a', 0.13, 1.5, 0.9, 4, true, 0.3); each(c, 9, { size: 0.6, spin: 0.2, side: 0.5, off: 4 }, (g) => crown(g, '#ffd257')); },
  totale: (c) => { haze(c, '#6a1fe0', 1.7, 0.5); each(c, 4, { size: 1, side: 0.25, spin: 1.4, grow: 0.1 }, (g) => { circ(g, 0.86); g.fillStyle = 'rgba(8,3,15,.8)'; g.fill(); g.beginPath(); g.arc(0, 0, 0.95, 0.4, 4.4); line(g, '#e3b8ff', 0.17); }); each(c, 2, { size: 0.3, off: 1, side: 1.9 }, (g) => star(g, '#ffd76a')); },
  dragon: (c) => { haze(c, '#7a35ff', 1.5, 0.5); ribbon(c, '#5a1fc0', 1.25, 0.5, 0, 0.6, 0.4); each(c, 1, { along: true, size: 0.62, side: 0.9, grow: 0.3 }, (g, h) => flame(g, pick(['#7a35ff', '#a874ff', '#4b1ab0'], h), '#efe2ff')); each(c, 5, { along: true, size: 0.5, side: 1.6, off: 2 }, (g) => { poly(g, [-0.8, 0, 0.3, -0.6, 0.8, 0, 0.3, 0.6]); fill(g, '#d5c2ff'); }); },
  polaire: (c) => { haze(c, '#5a1fd0', 1.6, 0.5); ribbon(c, '#ffd76a', 0.2, 0.95); ribbon(c, '#fff4cc', 0.09, 0.9, 0.8); ribbon(c, '#fff4cc', 0.09, 0.9, -0.8); each(c, 5, { along: true, size: 1, side: 0.5, spin: 0.2 }, (g) => { star(g, '#ffc83a'); g.scale(0.5, 0.5); g.rotate(0.785); star(g, '#ffffff'); }); each(c, 2, { size: 0.24, off: 1, side: 2 }, (g) => star(g, '#e9d2ff')); },
  infini: (c) => { haze(c, '#7a1fe0', 1.5, 0.5); ribbon(c, '#ffbf3a', 0.4, 0.95, 0, 1.15, 0.42); ribbon(c, '#b45cff', 0.4, 0.95, 0, -1.15, 0.42); ribbon(c, '#fff3cf', 0.12, 1, 0, 1.15, 0.42); each(c, 3, { size: 0.3, side: 1.9 }, (g) => star(g, '#ffe9a0')); },
  // Ancestrales : ténèbres, glace, feu
  neant: (c) => { haze(c, '#12041f', 2.1, 0.75); haze(c, '#8a2bff', 1.4, 0.45); jag(c, '#8a2bff', 0.55, 1, 0.8, 3, true, 0.7); jag(c, '#f3dcff', 0.2, 1, 1, 3, true); each(c, 3, { size: 0.55, side: 1.7, spin: 1.8 }, (g) => shard(g, '#0b0813', '#6a4bb0')); each(c, 2, { size: 0.14, side: 2.2, off: 1 }, (g) => { circ(g); fill(g, '#d59bff'); }); },
  funeste: (c) => { haze(c, '#0a0313', 2.4, 0.8); ribbon(c, '#1a0733', 1.7, 0.6, 0, 0.9, 0.3); ribbon(c, '#7a1fe0', 0.6, 0.7, 0.3, 1, 0.3); ribbon(c, '#d9a6ff', 0.15, 0.9, -0.4, 1, 0.3); each(c, 4, { size: 0.95, side: 0.5, spin: 3 }, (g) => { g.beginPath(); g.arc(0, 0, 0.95, 0, 3.6); line(g, '#a24dff', 0.15); g.beginPath(); g.arc(0, 0, 0.55, 2, 6); line(g, '#ecd4ff', 0.13); }); jag(c, '#ffffff', 0.12, 1.5, 0.9, 4, true, 0.4); },
  glacier: (c) => { haze(c, '#8fe6ff', 1.8, 0.5); ribbon(c, '#d9f7ff', 1.1, 0.45); each(c, 2, { along: true, size: 0.95, side: 1.4, grow: 0.15 }, (g, h) => { g.rotate(1.2 + h * 0.8); shard(g, pick(['#59b8f5', '#2f86e0', '#a7e8ff'], h), '#f4fdff'); }); each(c, 4, { size: 0.45, side: 2, spin: 1, off: 1 }, (g) => flake(g, '#ffffff')); sparksOf(c, ['#ffffff', '#4fd2ff'], 2, 0.13, 2); },
  blizzard: (c) => { haze(c, '#e8f8ff', 2.2, 0.5); ribbon(c, '#ffffff', 0.5, 0.55, 0.6, 0.9, 0.33); ribbon(c, '#7fe0ff', 0.5, 0.55, -0.6, 0.9, 0.33); each(c, 2, { size: 0.6, side: 1.8, spin: 2 }, (g) => flake(g, '#ffffff')); each(c, 1, { size: 0.13, side: 2.4 }, (g, h) => { circ(g); fill(g, h < 0.5 ? '#ffffff' : '#7fd8ff'); }); },
  lave: (c) => { haze(c, '#ff4a0a', 1.9, 0.55); cracks(c, 1.45); each(c, 2, { along: true, size: 0.6, side: 1.1, grow: 0.1 }, (g, h) => flame(g, pick(['#ff5a14', '#ff8a1c', '#d82a08'], h), '#ffe27a')); each(c, 4, { size: 0.36, side: 2, spin: 2, off: 1 }, (g) => { poly(g, [-0.9, 0.3, -0.3, -0.9, 0.8, -0.5, 0.7, 0.7]); fill(g, '#2c1815'); line(g, '#ff7a1c', 0.2); }); sparksOf(c, ['#ffe27a', '#ffb02e'], 2, 0.13, 2.1); },
  phenix: (c) => { haze(c, '#ff8a14', 2, 0.6); ribbon(c, '#ff5a0a', 1.5, 0.55, 0, 0.4); ribbon(c, '#ffd13a', 0.7, 0.75, 0, 0.4); ribbon(c, '#fffbd8', 0.2, 0.95, 0, 0.4); each(c, 3, { along: true, size: 1, side: 1.5, spin: 0.5 }, (g, h) => feather(g, pick(['#ff7a12', '#ffc23a', '#e8330a'], h), '#fff3b0')); each(c, 1, { size: 0.15, side: 2.2 }, (g, h) => { circ(g); fill(g, pick(['#ffe88a', '#ffb52e', '#ffffff'], h)); }); },
};
/** Traînées des apparences de Noël. */
Object.assign(FX, {
  xneige: (c) => { haze(c, '#ffffff', 1.4, 0.5); each(c, 2, { size: 0.42, side: 1.2, spin: 1 }, (g) => flake(g, '#ffffff')); },
  xnoel: (c) => { ribbon(c, '#2f8f4e', 0.6, 0.6); each(c, 3, { size: 0.3, side: 0.9 }, (g, h) => { circ(g); fill(g, pick(['#d8343c', '#ffd257'], h)); }); },
  xepices: (c) => { ribbon(c, '#8a4d22', 0.8, 0.4); ribbon(c, '#fff4e2', 0.16, 0.9, 0.6, 0.8, 0.3); ribbon(c, '#fff4e2', 0.16, 0.9, -0.6, 0.8, 0.3); each(c, 2, { size: 0.2, side: 1.3 }, (g) => { circ(g); fill(g, '#d9935a'); }); },
  xrenne: (c) => { haze(c, '#ff3b3b', 1.1, 0.5); ribbon(c, '#ffb0a8', 0.3, 0.6); each(c, 4, { size: 0.32, side: 0.9 }, (g) => star(g, '#ffd257')); },
  xpere: (c) => { ribbon(c, '#d8343c', 0.95, 0.65); ribbon(c, '#ffffff', 0.26, 0.9, 0.65); ribbon(c, '#ffffff', 0.26, 0.9, -0.65); each(c, 4, { size: 0.34, side: 1.4, spin: 1 }, (g) => flake(g, '#ffffff')); },
  xetoile: (c) => { haze(c, '#ffd257', 1.4, 0.5); ribbon(c, '#fff3bf', 0.4, 0.8); each(c, 2, { size: 0.5, side: 1.1, spin: 0.6 }, (g) => star(g, '#ffd257')); },
  xcadeau: (c) => { ribbon(c, '#7a35e0', 0.8, 0.6); ribbon(c, '#ffd257', 0.24, 0.9); each(c, 1, { size: 0.24, side: 1.6, spin: 3 }, (g, h) => { g.fillStyle = pick(['#ffd257', '#ff6b5e', '#7fe08a', '#7cc8ff'], h); g.fillRect(-0.8, -0.5, 1.6, 1); }); },
} satisfies Record<string, (c: C) => void>);
const SKIN = (c: C) => { ribbon(c, '#ffffff', 0.4, 0.4); each(c, 3, { size: 0.36, side: 1.2, spin: 1 }, (g) => flake(g, '#ffffff')); sparksOf(c, [c.b.c1, c.b.c2], 3, 0.14); };
export const hasFx = (id: string) => id in FX;
/** Durée de vie d'un repère, en secondes : la traînée s'allonge avec la rareté. */
const LIFE = [0.34, 0.46, 0.6, 0.72, 0.85, 1, 0.85];
export function drawTrail(g: Ctx, b: Ball, p: Path, r: number, t: number) {
  const L = bare(b) ? 0.5 : LIFE[b.rar]; while (p.l.length && t - p.l[0].t > L) p.l.shift(); if (p.l.length < 2) return; const c = { g, l: p.l, r, t, L, b }; g.save(); if (b.rar < 2 && !b.skin) { ribbon(c, '#ffffff', 0.95, 0.2); ribbon(c, b.c2, 0.7, 0.42); } // sous le motif des plus simples, un sillage à leur couleur
  (FX[b.id] ?? (b.skin ? SKIN : FX.atlas))(c); g.restore();
}
/** Couleurs des éclats au rebond, propres à chaque balle. */
export const sparks = (b: Ball) => (b.rar >= ANCIENT ? [b.c2, '#ffffff', b.c1] : [b.c2, '#ffffff']);
/** Démonstration pour la fiche d'une balle : elle attend, roule, tape le mur de droite, revient et tombe dans le trou. `c` : temps écoulé depuis le départ. Rend sa position, sa vitesse, le temps depuis la chute (négatif avant) et le contact avec le mur. */
export const DEMO = { idle: 1.1, roll: 1.7, rest: 0.9, /** épaisseur du mur */ wall: 9 };
export function demo(p: Path, w: number, h: number, c: number, r: number): { x: number; y: number; v: number; fall: number; hole: [number, number]; hit: { x: number; y: number; t: number } } {
  const A = [w * 0.09, h * 0.36], B = [w - DEMO.wall - r, h * 0.55], H: [number, number] = [w * 0.5, h * 0.76], l1 = Math.hypot(B[0] - A[0], B[1] - A[1]), L = l1 + Math.hypot(H[0] - B[0], H[1] - B[1]);
  const at = (q: number): [number, number] => { const e = Math.max(0, Math.min(1, (q - DEMO.idle) / DEMO.roll)), s = L * (1 - (1 - e) ** 1.7); if (s <= l1) { const k = s / l1; return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]; } const k = (s - l1) / (L - l1); return [B[0] + (H[0] - B[0]) * k, B[1] + (H[1] - B[1]) * k]; };
  const [x, y] = at(c), [X, Y] = at(c - 0.016), v = Math.hypot(x - X, y - Y) / 0.016, fall = c - DEMO.idle - DEMO.roll; if (c < DEMO.idle) { p.on = false; p.l.length = 0; }
  if (fall < 0) feed(p, x, y, v * 1.4, c); return { x, y, v, fall, hole: H, hit: { x: B[0] + r, y: B[1], t: c - DEMO.idle - DEMO.roll * (1 - (1 - l1 / L) ** (1 / 1.7)) } };
}
