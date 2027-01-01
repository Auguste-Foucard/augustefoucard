/**
 * Balles et médailles de saison : deux balles par saison, chacune avec son motif, son repos (AURAS), sa traînée (FX), son choc contre un mur (BOUNCE) et sa finition (FIN).
 * Même règle que les autres balles : tout se déduit du temps écoulé et d'une graine commune, donc identique sur chaque écran. Rien ne touche à la physique.
 */
import { AURAS } from './balls.ts';
import { flotte, seme, tall, tw } from './collection.ts';
import { back, dot, ease, type F, FIN, fly, halo, hash, rays, ring, show, span, st, suck, TAU } from './finish.ts';
import { type Ctx, lum, masque, put } from './formes.ts';
import { BOUNCE } from './rebonds.ts';
import { type C, circ, fill, flower, FX, haze, leaf, line, petal, pick, poly, ribbon, sparksOf, star } from './trails.ts';
import { tierOf } from '../shared/progress.ts';
import { saison } from '../shared/saisons.ts';
const { sin, cos, PI, abs, max, min } = Math;
const GOLD = '#ffd257', FEU = ['#ff6fae', '#ffd257', '#5fe0ff', '#9bff8a', '#c58bff'], FETE = ['#ff4f7b', '#ffc94a', '#35c9a8', '#4aa3ff', '#b46bff'], VENT = '#c9fbf6';

// ================================================================ motifs, dans un disque de rayon 1
/** Gerbe de feu d'artifice : `n` traits qui s'ouvrent. */
const gerbe = (g: Ctx, x: number, y: number, r: number, n: number, c: string, w = 0.05) => { g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.moveTo(x + cos(a) * r * 0.3, y + sin(a) * r * 0.3); g.lineTo(x + cos(a) * r, y + sin(a) * r); } line(g, c, w); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; circ(g, w * 1.1, x + cos(a) * r, y + sin(a) * r); fill(g, '#ffffff'); } };
const kite = (g: Ctx, c = '#ff6a3c', c2 = '#ffd257', tail = 0) => {
  if (tail >= 0) { g.beginPath(); g.moveTo(0, 1.1); for (let i = 1; i <= 10; i++) g.lineTo(0.2 * sin(i * 0.9 + tail * 8), 1.1 + i * 0.14); line(g, '#ffffff', 0.07); for (const i of [3, 6, 9]) { const x = 0.2 * sin(i * 0.9 + tail * 8), y = 1.1 + i * 0.14; poly(g, [x, y, x - 0.22, y - 0.12, x - 0.22, y + 0.12]); fill(g, c); poly(g, [x, y, x + 0.22, y - 0.12, x + 0.22, y + 0.12]); fill(g, c2); } }
  poly(g, [0, -1.1, 0.78, -0.15, 0, 1.1]); fill(g, c); poly(g, [0, -1.1, -0.78, -0.15, 0, 1.1]); fill(g, c2); poly(g, [0, -1.1, 0.78, -0.15, 0, -0.15]); fill(g, '#ff9a4a'); poly(g, [0, -1.1, -0.78, -0.15, 0, -0.15]); fill(g, '#fff0b0'); g.beginPath(); g.moveTo(0, -1.1); g.lineTo(0, 1.1); g.moveTo(-0.78, -0.15); g.lineTo(0.78, -0.15); line(g, 'rgba(60,20,10,.45)', 0.06);
};
/** Fleur de nuit à trois étages ; `k` : ouverture. */
const minuit = (g: Ctx, k = 1) => { for (const [n, r, w, c] of [[8, 1.15, 0.3, '#6a3fd0'], [8, 0.9, 0.27, '#9a6bff'], [6, 0.6, 0.22, '#d9bfff']] as const) for (let i = 0; i < n; i++) { g.save(); g.rotate((i / n) * TAU + (n === 8 && r < 1 ? PI / 8 : 0)); g.beginPath(); g.ellipse(0, -r * 0.56 * k, w * (0.45 + 0.55 * k), r * 0.5 * k + 0.05, 0, 0, 7); fill(g, c); line(g, 'rgba(255,255,255,.35)', 0.035); g.restore(); } circ(g, 0.2); fill(g, '#fff3b0'); circ(g, 0.1); fill(g, GOLD); };
const spirale = (g: Ctx, c: string, w: number, r = 1, a = 0, turns = 1.6) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, q = r * (0.16 + 0.84 * u), z = a + u * turns * TAU; g.lineTo(cos(z) * q, sin(z) * q); } line(g, c, w); };
export const SAISON_ART: Record<string, (g: Ctx) => void> = {
  s1a: (g) => { for (let i = 0; i < 22; i++) { const q = Math.sqrt(hash(i)) * 0.95, a = hash(i + 40) * TAU; circ(g, 0.018 + 0.03 * hash(i + 9), cos(a) * q, sin(a) * q); fill(g, i % 3 ? '#8fa2ff' : '#fff6cf'); } lum(g, GOLD, 0, 0, 0.95, 0.75); g.save(); g.scale(0.78, 0.78); star(g, GOLD); g.rotate(PI / 4); g.scale(0.55, 0.55); star(g, '#fff3c0'); g.restore(); circ(g, 0.12); fill(g, '#ffffff'); },
  s1b: (g) => { for (const [x, y, r, n, c] of [[-0.05, -0.12, 0.58, 14, FEU[0]], [0.52, 0.42, 0.4, 11, FEU[1]], [-0.52, 0.5, 0.36, 10, FEU[2]], [0.58, -0.52, 0.3, 9, FEU[4]], [-0.6, -0.58, 0.28, 9, FEU[3]]] as const) { lum(g, c, x, y, r * 1.25, 0.6); gerbe(g, x, y, r, n, c, 0.045); } },
  s2a: (g) => { for (let i = 0; i < 46; i++) { const q = Math.sqrt((i + 0.5) / 46) * 0.97, a = i * 2.39996; g.save(); g.translate(cos(a) * q, sin(a) * q); g.rotate(hash(i) * TAU); g.fillStyle = FETE[i % 5]; if (i % 3) g.fillRect(-0.09, -0.045, 0.18, 0.09); else { circ(g, 0.06); g.fill(); } g.restore(); } },
  s2b: (g) => { for (let i = 0; i < 12; i++) { g.save(); g.rotate((i / 12) * TAU); poly(g, [0, 0, -0.27, -1.05, 0.27, -1.05]); fill(g, i % 2 ? '#6b1a58' : '#3a0d36'); g.restore(); } circ(g, 0.94); line(g, GOLD, 0.07); g.save(); g.scale(0.68, 0.68); masque(g); g.restore(); },
  s3a: (g) => { for (const [x, y, k] of [[-0.55, 0.5, 0.3], [0.55, -0.55, 0.26], [0.6, 0.62, 0.2]] as const) { for (const s of [-0.8, 0, 0.8]) { circ(g, k * (s ? 0.6 : 0.85), x + s * k, y + (s ? 0.05 : 0)); fill(g, '#eafaff'); } } g.save(); g.rotate(0.4); g.scale(0.56, 0.56); g.translate(0, -0.35); kite(g); g.restore(); },
  s3b: (g) => { for (let i = 0; i < 4; i++) spirale(g, ['#1f7f93', '#4fc9d3', '#8ff0ee', '#2f9fb0'][i], 0.13 - i * 0.012, 0.97, (i / 4) * TAU, 0.8); circ(g, 0.2); fill(g, '#eaffff'); circ(g, 0.11); fill(g, '#0f3a4c'); },
  s4a: (g) => { for (let i = 0; i < 9; i++) { const a = i * 2.39996, q = 0.35 + 0.06 * i; g.save(); g.translate(cos(a) * q, sin(a) * q); g.rotate(a); g.scale(0.16, 0.16); leaf(g, '#4f9f38'); g.restore(); } for (const [x, y, k] of [[0, -0.05, 0.46], [0.56, 0.45, 0.25], [-0.58, 0.4, 0.27], [0.45, -0.6, 0.22], [-0.48, -0.56, 0.2]] as const) { g.save(); g.translate(x, y); g.rotate(x * 3); g.scale(k, k); flower(g, '#ff9fcb', '#ffd84a'); g.restore(); } },
  s4b: (g) => { for (let i = 0; i < 16; i++) { const a = i * 2.39996, q = 0.3 + 0.042 * i; circ(g, 0.022, cos(a) * q, sin(a) * q); fill(g, '#cbd4ff'); } lum(g, '#9a6bff', 0, 0, 1.1, 0.7); g.save(); g.scale(0.72, 0.72); minuit(g); g.restore(); },
};

// ================================================================ dessins des effets
const conf = (g: Ctx, h: number) => { g.scale(1, 0.25 + 0.75 * abs(cos(h * 40 + g.globalAlpha * 9))); g.fillStyle = pick(FETE, h); g.fillRect(-1, -0.45, 2, 0.9); };
const souffle = (g: Ctx, c = VENT) => { g.beginPath(); g.moveTo(-1.3, 0.2); g.quadraticCurveTo(0, -0.35, 0.8, 0); g.bezierCurveTo(1.5, 0.35, 1.2, -0.8, 0.65, -0.45); line(g, c, 0.17); };
/** Un tir de feu d'artifice : la fusée monte, puis s'ouvre à (x, y). */
const fusee = (f: F, x: number, y: number, r: number, a: number, c: string, seed: number) => {
  const g = f.g, u = span(f, a, a + 0.62); if (u <= 0 || u >= 1) return; const e = ease(u / 0.32);
  if (u < 0.34) { g.globalAlpha = 1; g.beginPath(); g.moveTo(x * max(0, e - 0.35), y * max(0, e - 0.35)); g.lineTo(x * e, y * e); line(g, c, 0.13); lum(g, '#ffffff', x * e, y * e, 0.5, 1); return; }
  const k = (u - 0.34) / 0.66, q = ease(k * 1.5) * r; g.save(); g.translate(x, y + k * k * 0.9); g.globalAlpha = show(k, 0.02, 0.6); lum(g, c, 0, 0, r * 1.5 * (1 - k * 0.5), 0.8 * (1 - k)); for (let i = 0; i < 16; i++) { const w = (i / 16) * TAU + seed, z = q * (0.72 + 0.28 * hash(seed + i)); g.beginPath(); g.moveTo(cos(w) * z * 0.55, sin(w) * z * 0.55); g.lineTo(cos(w) * z, sin(w) * z); line(g, c, 0.11 * (1 - k * 0.5)); circ(g, 0.12 * (1 - k * 0.6), cos(w) * z, sin(w) * z); fill(g, '#fffbe6'); } g.restore(); g.globalAlpha = 1;
};
/** Ce qui apparaît au centre, grossit et s'efface. */
const surgit = (f: F, k: number, d: (g: Ctx, x: number) => void, o: { a?: number; b?: number; y?: number; x?: number } = {}) => { const x = span(f, o.a ?? 0, o.b ?? 1); if (x <= 0 || x >= 1) return; put(f.g, o.x ?? 0, o.y ?? 0, 0, k * back(x / 0.35), show(x, 0.08, 0.35), () => d(f.g, x)); };

Object.assign(FIN, {
  s1a: (f) => { halo(f, GOLD, 3, 0.9); rays(f, 12, 3, GOLD, 0.1, 0, 0.5); surgit(f, 1.5, (g, x) => { g.rotate(x * 1.5); star(g, '#fff3c0'); }, { b: 0.6 }); fly(f, 16, 3.2, 0.24, st([GOLD, '#fff3c0', '#ff9d3c']), { k: 3, up: 0.6 }); fly(f, 10, 2.2, 0.1, dot(['#ffffff', GOLD]), { k: 5, up: 0.4, a: 0.1 }); },
  s1b: tall(6, (f) => { fusee(f, 0, -3.4, 2.1, 0, FEU[0], 1); fusee(f, -2, -2.3, 1.5, 0.1, FEU[2], 3); fusee(f, 2.1, -2.5, 1.6, 0.18, FEU[1], 5); fusee(f, -1.1, -4.4, 1.5, 0.28, FEU[4], 7); fusee(f, 1.3, -4.5, 1.6, 0.36, FEU[3], 9); halo(f, '#ff6fae', 2.6, 0.5); }),
  s2a: (f) => { halo(f, '#ff4f7b', 2.4, 0.5); fly(f, 26, 3.3, 0.24, conf, { up: 1.6, turn: 1.2 }); fly(f, 14, 2.3, 0.2, conf, { up: 0.9, a: 0.12, turn: 1.4 }); ring(f, '#ffc94a', 0.8, 2.4, 0.16); },
  s2b: tall(4, (f) => { halo(f, '#b0307f', 3.4, 0.85); rays(f, 10, 3, GOLD, 0.1, 0.1, 0.8); surgit(f, 1.55, (g, x) => { g.translate(0, -1.4 * ease(x * 1.4)); g.rotate(0.12 * sin(x * 12)); for (const [w, c] of [[-0.75, '#b0307f'], [0.75, '#b0307f'], [-0.4, '#e0489f'], [0.4, '#e0489f'], [0, GOLD]] as const) { g.save(); g.rotate(w); g.beginPath(); g.ellipse(0, -1.15, 0.22, 0.75, 0, 0, 7); fill(g, c); g.restore(); } masque(g); }); fly(f, 18, 3.2, 0.22, conf, { up: 0.9, a: 0.1, turn: 1.2 }); }),
  s3a: tall(5, (f) => { halo(f, '#8fe0ff', 2.8, 0.6); const x = f.u, e = ease(x * 1.2); f.g.globalAlpha = show(x, 0.05, 0.3) * 0.8; f.g.beginPath(); f.g.moveTo(0, 0); f.g.quadraticCurveTo(-0.9 * e, -1.6 * e, 0.9 * sin(x * 7) * e, -3.4 * e + 1.2); line(f.g, '#ffffff', 0.07); put(f.g, 0.9 * sin(x * 7) * e, -3.4 * e, 0.25 * cos(x * 7), 1.05 * back(x * 3), show(x, 0.05, 0.3), () => kite(f.g, '#ff6a3c', GOLD, x)); f.g.globalAlpha = 1; for (let i = 0; i < 4; i++) { const u = span(f, i * 0.12, i * 0.12 + 0.6); put(f.g, -2.4 + 4.6 * u, -0.6 - i * 0.8, 0, 0.7, show(u, 0.25, 0.4), () => souffle(f.g)); } }),
  s3b: tall(4.5, (f) => { halo(f, '#4fc9d3', 3.2, 0.8); suck(f, 14, 3, 0.16, dot(['#eaffff', '#8ff0ee']), 3.4, 0, 0.6); for (let i = 0; i < 6; i++) { const u = span(f, i * 0.05, 1), y = -i * 0.55; put(f.g, 0.18 * sin(f.u * 9 + i), y, 0, (0.55 + i * 0.24) * back(u * 2.2), show(u, 0.12, 0.35), () => { f.g.save(); f.g.scale(1, 0.34); spirale(f.g, ['#8ff0ee', '#eaffff', '#4fc9d3'][i % 3], 0.17, 1, f.u * 14 + i, 1.3); f.g.restore(); }); } ring(f, '#c9fbf6', 0.9, 2.8, 0.18, 0.05, 0.6); }),
  s4a: (f) => { halo(f, '#ff9fcb', 2.8, 0.6); for (let i = 0; i < 6; i++) { const w = (i / 6) * TAU + 0.3, u = span(f, 0.06 * i, 1), q = 1.55 * ease(u * 2); put(f.g, cos(w) * q, sin(w) * q, w + u, 0.62 * back(u * 2.4), show(u, 0.1, 0.35), () => flower(f.g, i % 2 ? '#ff8fc0' : '#ffd3e6', GOLD)); } surgit(f, 1, (g, x) => { g.rotate(x); flower(g, '#ff8fc0', GOLD); }); fly(f, 10, 2.8, 0.26, (g, h) => (h < 0.5 ? leaf(g, '#6fc04a') : petal(g, '#ffd3e6', '#ff8fc0')), { up: 0.5, turn: 1 }); },
  s4b: (f) => { halo(f, '#7a45ff', 3.8, 0.9); rays(f, 12, 3.2, '#d9bfff', 0.08, 0.2, 0.9); surgit(f, 1.75, (g, x) => { g.rotate(0.5 * x); minuit(g, 0.25 + 0.75 * ease(x * 1.8)); }); fly(f, 16, 3, 0.12, dot(['#fff3b0', '#d9bfff']), { up: 1, a: 0.2, k: 4 }); ring(f, '#d9bfff', 1.1, 3, 0.12, 0.25, 0.9); },
} satisfies Record<string, (f: F) => void>);

Object.assign(BOUNCE, {
  s1a: (f) => { rays(f, 8, 2.2, GOLD, 0.12, 0, 0.6, true); fly(f, 8, 2.4, 0.22, st([GOLD, '#fff3c0']), { up: 0.4 }); },
  s1b: (f) => { for (const [x, y, c, a] of [[0, -0.4, FEU[0], 0], [-1.3, -0.9, FEU[2], 0.15], [1.3, -0.9, FEU[1], 0.25]] as const) { const u = span(f, a, a + 0.75); put(f.g, x, y, 0, 1.15 * ease(u * 1.6), show(u, 0.05, 0.5), () => gerbe(f.g, 0, 0, 1, 12, c, 0.1)); } },
  s2a: (f) => { fly(f, 16, 2.7, 0.24, conf, { up: 1, turn: 1.2 }); },
  s2b: (f) => { halo(f, '#b0307f', 2.2, 0.7); surgit(f, 0.95, (g) => masque(g), { y: -0.7 }); fly(f, 7, 2.4, 0.2, conf, { up: 0.6 }); },
  s3a: (f) => { surgit(f, 0.6, (g, x) => { g.rotate(0.4 * sin(x * 10)); kite(g, '#ff6a3c', GOLD, x); }, { y: -1 }); for (const s of [-1, 1]) put(f.g, s * (0.6 + 1.5 * ease(f.u)), 0, 0, 0.6, show(f.u, 0.1, 0.5), () => souffle(f.g), s * 0.6); },
  s3b: (f) => { put(f.g, 0, 0, f.u * 9, 0.6 + 1.5 * ease(f.u * 1.4), show(f.u, 0.08, 0.5), () => { spirale(f.g, '#8ff0ee', 0.15); spirale(f.g, '#eaffff', 0.1, 1, PI); }); fly(f, 6, 2.4, 0.14, dot(['#eaffff']), { spin: 0 }); },
  s4a: (f) => { surgit(f, 0.95, (g, x) => { g.rotate(x * 1.4); flower(g, '#ff8fc0', GOLD); }, { y: -0.4 }); fly(f, 7, 2.3, 0.26, (g, h) => (h < 0.45 ? leaf(g, '#6fc04a') : petal(g, '#ffd3e6', '#ff8fc0')), { up: 0.3, turn: 1.2 }); },
  s4b: (f) => { halo(f, '#7a45ff', 2.4, 0.8); surgit(f, 1.15, (g, x) => minuit(g, 0.3 + 0.7 * ease(x * 2.2))); fly(f, 7, 2.2, 0.11, dot(['#fff3b0', '#d9bfff']), { up: 0.8 }); },
} satisfies Record<string, (f: F) => void>);

Object.assign(FX, {
  s1a: (c) => { haze(c, GOLD, 1.3, 0.35); ribbon(c, '#fff3c0', 0.35, 0.5); seme(c, 3, 0, 0.8, 0.3, (g, u, _k, h) => { g.rotate(u * 3 + h * 6); star(g, h < 0.5 ? GOLD : '#ffffff'); }); },
  s1b: (c) => { haze(c, '#ff6fae', 1.4, 0.3); ribbon(c, (d) => FEU[d.k % 5], 0.42, 0.55); seme(c, 5, 1, 1, 0.62, (g, u, _k, h) => { g.globalAlpha *= 1 - u; gerbe(g, 0, 0, 0.35 + 0.75 * ease(u * 2), 9, pick(FEU, h), 0.12); }); sparksOf(c, FEU, 3, 0.1); },
  s2a: (c) => { ribbon(c, '#ffffff', 0.4, 0.3); seme(c, 2, 0, 1.1, 0.24, (g, u, _k, h) => { g.rotate(h * 6 + u * 4); conf(g, h); }); },
  s2b: (c) => { ribbon(c, '#b0307f', 0.75, 0.5); ribbon(c, GOLD, 0.16, 0.9, 0.55); ribbon(c, GOLD, 0.16, 0.9, -0.55); seme(c, 7, 2, 0.7, 0.5, (g, u) => { g.globalAlpha *= 1 - u; masque(g); }); seme(c, 4, 1, 1.1, 0.2, (g, u, _k, h) => { g.rotate(h * 6 + u * 3); conf(g, h); }); },
  s3a: (c) => { ribbon(c, '#ffffff', 0.12, 0.9, 0, 0.35); seme(c, 5, 0, 0.35, 0.34, (g, u, _k, h) => { g.rotate(sin(u * 5 + h * 6) * 0.5); poly(g, [0, 0, -1, -0.6, -1, 0.6]); fill(g, '#ff6a3c'); poly(g, [0, 0, 1, -0.6, 1, 0.6]); fill(g, GOLD); }, { along: true }); seme(c, 6, 3, 1.2, 0.5, (g) => souffle(g), { along: true }); },
  s3b: (c) => { haze(c, '#4fc9d3', 1.5, 0.35); for (const [k, a] of [['#8ff0ee', 0.75], ['#eaffff', -0.75]] as const) ribbon(c, k, 0.2, 0.8, 0, a); seme(c, 4, 2, 1.1, 0.42, (g, u) => { g.rotate(-u * 9); g.globalAlpha *= 1 - u; spirale(g, '#c9fbf6', 0.2); }); },
  s4a: (c) => { ribbon(c, '#8fd86a', 0.3, 0.55); seme(c, 4, 0, 0.7, 0.36, (g, u, _k, h) => { const k = back(u * 4); g.scale(k, k); g.rotate(h * 6); flower(g, h < 0.5 ? '#ff8fc0' : '#ffd3e6', GOLD); }); seme(c, 4, 2, 0.9, 0.3, (g, u, _k, h) => { g.rotate(h * 6 + u); leaf(g, '#6fc04a'); }); },
  s4b: (c) => { haze(c, '#7a45ff', 1.6, 0.45); ribbon(c, '#d9bfff', 0.22, 0.6); seme(c, 6, 1, 0.75, 0.55, (g, u, _k, h) => { g.rotate(h * 6); minuit(g, 0.2 + 0.8 * ease(u * 2.5)); }); sparksOf(c, ['#fff3b0', '#d9bfff'], 2, 0.1); },
} satisfies Record<string, (c: C) => void>);

/** `back` : derrière la balle ; sinon, devant. */
Object.assign(AURAS, {
  s1a: (g, t, b) => { if (b) return lum(g, GOLD, 0, 0, 1.75 + 0.1 * sin(t * 2.4), 0.45); for (let i = 0; i < 4; i++) { const [u, w] = tw(t, i, 0.55), a = w * 2.1; put(g, cos(a) * 1.25, sin(a) * 1.25, u * 2, 0.3, sin(u * PI), () => star(g, i % 2 ? '#ffffff' : GOLD)); } },
  s1b: (g, t, b) => { if (b) return lum(g, '#ff6fae', 0, 0, 1.8, 0.4); for (let i = 0; i < 3; i++) { const [u, w] = tw(t, i, 0.5), a = w * 2.4; put(g, cos(a) * 1.3, sin(a) * 1.3, 0, 0.42 * ease(u * 1.8), show(u, 0.06, 0.5), () => gerbe(g, 0, 0, 1, 10, pick(FEU, hash(w)), 0.12)); } },
  s2a: (g, t, b) => { if (!b) flotte(g, t, 6, 0.13, (i, h) => { g.rotate(h * 6 + t * 2); conf(g, h); }, 0.45); },
  s2b: (g, t, b) => { if (b) return lum(g, '#b0307f', 0, 0, 1.8, 0.5); const w = sin(t * 0.9) * 0.9 - PI / 2; put(g, cos(w) * 1.38, sin(w) * 1.38, w + PI / 2, 0.36, 0.95, () => masque(g)); flotte(g, t, 3, 0.11, (_i, h) => { g.rotate(h * 6 + t * 2); conf(g, h); }, 0.4); },
  s3a: (g, t, b) => { if (b) return; const w = -0.9 + 0.35 * sin(t * 1.3); g.beginPath(); g.moveTo(cos(w) * 0.9, sin(w) * 0.9); g.lineTo(cos(w) * 1.45, sin(w) * 1.45); line(g, '#ffffff', 0.04); put(g, cos(w) * 1.6, sin(w) * 1.6, 0.35 + 0.3 * sin(t * 2.1), 0.32, 1, () => kite(g, '#ff6a3c', GOLD, t * 0.3)); },
  s3b: (g, t, b) => { if (b) lum(g, '#4fc9d3', 0, 0, 1.7, 0.4); g.save(); g.rotate(-0.3); g.scale(1, 0.36); g.lineWidth = 0.13; for (const s of [0, 1]) { g.strokeStyle = s ? '#eaffff' : '#8ff0ee'; g.beginPath(); const a = t * 3 + s * PI; for (let i = 0; i <= 14; i++) { const w = a + i * 0.13; if (sin(w) < 0 !== b) { g.stroke(); g.beginPath(); continue; } g.lineTo(cos(w) * 1.42, sin(w) * 1.42); } g.stroke(); } g.restore(); },
  s4a: (g, t, b) => { for (let i = 0; i < 4; i++) { const w = t * 0.6 + (i / 4) * TAU, z = sin(w); if (z < 0 !== b) continue; put(g, cos(w) * 1.35, z * 0.55, w * 2, 0.24 * (1 + 0.2 * z), 0.95, () => (i % 2 ? leaf(g, '#6fc04a') : flower(g, '#ff8fc0', GOLD))); } },
  s4b: (g, t, b) => { if (b) { lum(g, '#7a45ff', 0, 0, 1.95 + 0.12 * sin(t * 1.6), 0.6); put(g, 0, 0, t * 0.25, 1.32, 0.55, () => minuit(g, 0.85 + 0.15 * sin(t * 1.6))); return; } flotte(g, t, 5, 0.07, (i) => { circ(g); fill(g, i % 2 ? '#fff3b0' : '#d9bfff'); }, 0.4); },
} satisfies Record<string, (g: Ctx, t: number, b: boolean) => void>);

// ================================================================ médaille de saison
const METAL: [string, string][] = [['#a8a196', '#6e685f'], ['#dfe6f2', '#8590a8'], ['#5ff0c4', '#0c9a74'], ['#d69bff', '#7c2bc9'], ['#ff8a80', '#c3122f'], ['#b06bff', '#2b1250'], ['#ffe08a', '#c98a22'], ['#fff0b8', '#7426c9'], ['#dcefff', '#2f6fd0'], ['#ffd65a', '#e0431a'], ['#a8ffc4', '#0f8450'], ['#ffb8f2', '#4a35d0'], ['#fff6c8', '#f0a020'], ['#ffffff', '#a8c8ff'], ['#fffbe0', '#ffc23a'], ['#ffffff', '#e8b64a'], ['#cfe0ff', '#4a6fd0'], ['#ffc457', '#1d1626'], ['#4fd8ff', '#1c2748'], ['#c06bff', '#2b1250'], ['#ff4a5a', '#221826'], ['#d65cff', '#16101f']];
/** Le sujet de chaque saison, au centre de la médaille. */
const SUJET = ['<path d="M60 26l7 25 25 7-25 7-7 25-7-25-25-7 25-7z" fill="#fff3c0"/><path d="M88 30l2 8 8 2-8 2-2 8-2-8-8-2 8-2z" fill="#fff"/>', '<path d="M27 48c14-7 25-4 33 3 8-7 19-10 33-3 2 24-12 31-22 28-5-2-8-7-11-7s-6 5-11 7c-10 3-24-4-22-28z" fill="#fff3c0"/><path d="M36 56c7-3 13-1 16 4-5 5-13 5-16-4zM84 56c-7-3-13-1-16 4 5 5 13 5 16-4z" fill="#3a0d36"/>', '<path d="M60 24l25 27-25 36-25-36z" fill="#fff3c0"/><path d="M60 24l25 27H60zM35 51h25v36z" fill="#ff8a4a"/><path d="M60 87c8 4-6 8 2 13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>', '<g fill="#fff0f6"><circle cx="60" cy="40" r="12"/><circle cx="78" cy="53" r="12"/><circle cx="71" cy="74" r="12"/><circle cx="49" cy="74" r="12"/><circle cx="42" cy="53" r="12"/></g><circle cx="60" cy="59" r="10" fill="#ffd257"/>'];
/** Médaille d'une saison : son sujet au centre, le métal du meilleur rang atteint autour. */
export function medaille(n: number, peak: number, c = ''): string {
  const [a, b] = METAL[min(METAL.length - 1, tierOf(peak))], d = saison(n), [c1, c2] = d?.c ?? ['#8fb4ff', '#1c3f9a'], p = Array.from({ length: 24 }, (_, i) => { const w = (i / 24) * TAU, r = i % 2 ? 50 : 56; return `${(60 + cos(w) * r).toFixed(1)} ${(58 + sin(w) * r).toFixed(1)}`; }).join('L');
  return `<svg class="med ${c}" viewBox="0 0 120 128" role="img" aria-label="Médaille de la saison ${n}"><path d="M32 88L22 126l17-7 10 9 9-36zM88 88l10 38-17-7-10 9-9-36z" fill="${c1}" stroke="#071233" stroke-width="3" stroke-linejoin="round"/><path d="M${p}z" fill="${b}" stroke="#071233" stroke-width="3.500" stroke-linejoin="round"/><circle cx="60" cy="58" r="46" fill="${a}"/><circle cx="60" cy="58" r="38" fill="${c2}"/>${SUJET[n - 1] ?? `<text x="60" y="73" text-anchor="middle" font-size="42" font-weight="900" fill="#fff">${n}</text>`}<path d="M24 46a40 40 0 0 1 30-29" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>`;
}

