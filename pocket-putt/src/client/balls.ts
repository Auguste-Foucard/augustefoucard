/** Illustrations des balles et effets par rareté : lueur, éclats, aura et éclairs. Aucun flou calculé en direct : tout reste fluide sur téléphone. */
import { bare, ANCIENT, ELEMENT, LEGEND, MYTHIC, type Ball } from '../shared/data.ts';
/** Adresses des trois planches, remplacées par la fabrication (scripts/build.mjs). */
/** Chaque balle en haute définition (1024 points), chargée seulement quand on la voit en grand. */
declare const __HD__: Record<number, string>;
declare const __IMG__: { balls: string; aura: string; roll: string; crest: string; fins: string; reine: string };
type Ctx = CanvasRenderingContext2D;
const N = 208, M = 264, TEX = 96, COLS = 7, S = 1.36, load = (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
const sheet = load(__IMG__.balls), aura = load(__IMG__.aura), roll = load(__IMG__.roll), figs = load(__IMG__.fins), ok = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0;
/** Appelé quand les illustrations sont prêtes, pour redessiner ce qui l'a été avant. */
export const ready = Promise.allSettled([sheet, aura, roll, figs].map((i) => i.decode()));
/** Planche de la balle Unique, chargée la première fois qu'on la voit : la balle, sa texture dépliée, sa Reine et ses pièces. `onRoyal` : à faire quand elle arrive. */
let queen: HTMLImageElement | null = null; export const onRoyal: (() => void)[] = [];
export const royal = (): HTMLImageElement | null => { if (!queen) { queen = load(__IMG__.reine); queen.onload = () => { for (const f of onRoyal) f(); }; } return ok(queen) ? queen : null; };
const cell = (b: Ball): [number, number] => [b.img! % COLS, Math.floor(b.img! / COLS)];
/** Balle illustrée, reflet compris, pour les menus. Renvoie faux tant que l'image n'est pas chargée. */
export function art(g: Ctx, b: Ball, r: number): boolean { if (b.solo) { const q = royal(); if (q) g.drawImage(q, 0, 0, 416, 416, -r, -r, r * 2, r * 2); return !!q; } if (b.img === undefined || !ok(sheet)) return false; const [i, j] = cell(b); g.drawImage(sheet, i * N, j * N, N, N, -r, -r, r * 2, r * 2); return true; }
/** Dessin en haute définition, réduit une seule fois à 640 points. `onHd` : à faire quand il arrive. Seules les dernières balles vues restent en mémoire. */
const larges = new Map<number, HTMLCanvasElement | null>(), KEEP = 10; export const onHd: (() => void)[] = [];
export function large(b: Ball): HTMLCanvasElement | null {
  const src = b.solo || b.img === undefined ? '' : __HD__[b.img]; if (!src) return null; const k = b.img!, q = larges.get(k); if (q !== undefined) { if (q) { larges.delete(k); larges.set(k, q); } return q; }
  larges.set(k, null); const i = load(src); i.decode().then(() => { const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, 640, 640); larges.set(k, c); for (const o of larges.keys()) { if (larges.size <= KEEP) break; if (o !== k && larges.get(o)) larges.delete(o); } for (const f of onHd) f(); }, () => setTimeout(() => larges.delete(k), 8000)); return null;
}
/** Texture dépliée, à poser sur la sphère quand la balle roule. */
export function texture(g: Ctx, b: Ball, n: number): boolean { if (b.solo) { const q = royal(); if (q) g.drawImage(q, 0, 424, 384, 384, 0, 0, n, n); return !!q; } if (b.img === undefined || !ok(roll)) return false; const [i, j] = cell(b); g.drawImage(roll, i * TEX, j * TEX, TEX, TEX, 0, 0, n, n); return true; }

/** Personnages et objets des balles les plus rares, découpés dans leurs illustrations : x, y, largeur, hauteur dans la planche. */
const FIGS = { levia: [0, 0, 234, 221], archi: [238, 0, 222, 206], sphinx: [464, 0, 230, 205], arbre: [698, 0, 256, 204], songe: [0, 225, 232, 186], recif: [236, 225, 183, 165], roi: [423, 225, 70, 162], rose: [497, 225, 159, 161], myce: [660, 225, 213, 148], rideau: [0, 415, 211, 148], monarque: [215, 415, 206, 145], ruche: [425, 415, 196, 137], pantin: [625, 415, 132, 135], marteau: [761, 415, 154, 135], glace2: [919, 415, 67, 130], glace1: [0, 567, 73, 120], cloche: [77, 567, 91, 103], koi: [172, 567, 177, 101], glace3: [353, 567, 84, 92], carte: [441, 567, 79, 80], cavalier: [524, 567, 58, 75], tour: [586, 567, 52, 72], champi: [642, 567, 52, 71], corail: [698, 567, 70, 63], cellule: [772, 567, 63, 62], papillon: [839, 567, 60, 59], enclume: [0, 691, 158, 57], note1: [162, 691, 40, 56], note2: [206, 691, 38, 54], abeille: [248, 691, 53, 52], ankh: [305, 691, 30, 52], oeil: [339, 691, 60, 43], vis: [403, 691, 42, 42], masque: [449, 691, 45, 41], ecrou: [498, 691, 39, 35], cube: [541, 691, 34, 33], pin: [579, 691, 21, 32], pyra: [604, 691, 36, 32], fort: [644, 691, 49, 31], poisson: [697, 691, 55, 27], etoile: [756, 691, 34, 26], petale: [794, 691, 33, 24], feuille: [831, 691, 12, 20], bulle: [847, 691, 17, 16] } as const;
/** Les pièces de La Reine : ivoire et or, puis en lumière. */
const ROYAL = { reine: [420, 0, 222, 455], holo: [650, 0, 146, 300], hcav: [420, 464, 49, 64], htour: [420, 536, 54, 65], hpion: [420, 610, 42, 60], esprit: [490, 464, 132, 372] } as const;
export type Fig = keyof typeof FIGS | keyof typeof ROYAL;
/** Dessine une figure de hauteur `h`, centrée sur l'origine, ou posée dessus si `foot`. */
/** Les hiéroglyphes, trop fins pour l'illustration, sont tracés : hauteur 1, or cerné de brun. */
const GLYPH: Partial<Record<Fig, (g: Ctx) => void>> = {
  ankh: (g) => { g.beginPath(); g.moveTo(0, 0.02); g.bezierCurveTo(-0.34, -0.2, -0.2, -0.46, 0, -0.46); g.bezierCurveTo(0.2, -0.46, 0.34, -0.2, 0, 0.02); g.moveTo(0, 0); g.lineTo(0, 0.46); g.moveTo(-0.27, 0.04); g.lineTo(0.27, 0.04); },
  pyra: (g) => { g.beginPath(); g.moveTo(0, -0.42); g.lineTo(0.52, 0.42); g.lineTo(-0.52, 0.42); g.closePath(); g.moveTo(0, -0.04); g.lineTo(0.2, 0.26); g.lineTo(-0.2, 0.26); g.closePath(); },
  oeil: (g) => { g.beginPath(); g.moveTo(-0.62, -0.36); g.quadraticCurveTo(0, -0.6, 0.62, -0.24); g.moveTo(-0.6, -0.02); g.quadraticCurveTo(-0.05, -0.42, 0.62, -0.02); g.quadraticCurveTo(0, 0.2, -0.6, -0.02); g.moveTo(0.18, 0.1); g.lineTo(0.2, 0.44); g.moveTo(-0.02, 0.12); g.quadraticCurveTo(-0.2, 0.46, -0.52, 0.4); g.moveTo(0.1, -0.07); g.arc(0, -0.07, 0.1, 0, 6.3); },
};
export function fig(g: Ctx, n: Fig, h: number, foot = false) { const v = GLYPH[n]; if (v) { g.save(); if (foot) g.translate(0, -h / 2); g.scale(h, h); g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['#7a4a0c', 0.21], ['#ffd257', 0.12], ['#fff3b8', 0.04]] as const) { v(g); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.restore(); return; } const im = n in ROYAL ? royal() : figs; if (!im || !ok(im)) return; const [x, y, w, H] = n in ROYAL ? ROYAL[n as keyof typeof ROYAL] : FIGS[n as keyof typeof FIGS], W = (h * w) / H; g.drawImage(im, x, y, w, H, -W / 2, foot ? -h : -h / 2, W, h); }
/** Auras dessinées une par une (nouvelles.ts). Origine au centre de la balle, un rayon par unité ; `back` : derrière elle. */
export const AURAS: Record<string, (g: Ctx, t: number, back: boolean) => void> = {};

const glows = new Map<string, HTMLCanvasElement>();
export function glow(c: string): HTMLCanvasElement {
  let k = glows.get(c); if (k) return k; k = document.createElement('canvas'); k.width = k.height = 96; const g = k.getContext('2d')!, q = g.createRadialGradient(48, 48, 0, 48, 48, 48), [R, G, B] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  for (const [s, a] of [[0, 1], [0.35, 0.62], [0.6, 0.3], [0.82, 0.08], [1, 0]]) q.addColorStop(s, `rgba(${R},${G},${B},${a})`); g.fillStyle = q; g.fillRect(0, 0, 96, 96); glows.set(c, k); return k;
}
const spot = (g: Ctx, c: string, x: number, y: number, r: number, a: number) => { g.globalAlpha = a; g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); };
/** Reflet en étoile à quatre branches. */
export function glint(g: Ctx, x: number, y: number, r: number, c: string, a: number) { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
/** Éclair qui court le long de l'orbe. Sa forme change huit fois par seconde. */
export function bolt(g: Ctx, r: number, a0: number, len: number, seed: number, w: number) { const n = 7; g.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (len * i) / n, q = r * (1.04 + 0.26 * hash(seed + i * 3.7) * Math.sin((i / n) * Math.PI)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.lineWidth = w * 2.6; g.strokeStyle = 'rgba(166,60,255,.55)'; g.stroke(); g.lineWidth = w; g.strokeStyle = '#f3e2ff'; g.stroke(); }
/**
 * Effets autour d'une balle centrée sur l'origine. `k` règle leur force (0 à 1) : en match ils restent plus près de la balle, pour ne rien cacher du terrain.
 * `back` : derrière la balle ; sinon, devant.
 */
export function effect(g: Ctx, b: Ball, r: number, t: number, k: number, back: boolean) {
  if (bare(b) || b.rar < 2) return; const own = AURAS[b.id]; if (own) { g.save(); g.scale(r, r); g.globalAlpha *= Math.min(1, k); g.lineCap = g.lineJoin = 'round'; own(g, t, back); g.restore(); return; } const o = g.globalCompositeOperation, al = g.globalAlpha; g.lineCap = 'round'; g.lineJoin = 'round';
  if (b.rar === ANCIENT) ancient(g, b, r, t, k * al, back);
  else if (b.rar === MYTHIC) {
    if (back) {
      const p = 0.5 + 0.5 * Math.sin(t * 2.6); spot(g, '#8a2bff', 0, 0, r * (1.75 + 0.12 * p), (0.5 + 0.25 * p) * k * al);
      if (ok(aura)) { const i = b.img! - 20, sx = (i % 3) * M, sy = Math.floor(i / 3) * M, R = r * S; for (const [w, z, a] of [[t * 0.35, 1, 1], [-t * 0.55 + 2, 1.05 + 0.03 * p, 0.55]]) { g.save(); g.rotate(w); g.globalAlpha = a * Math.min(1, k + 0.15) * al; g.drawImage(aura, sx, sy, M, M, -R * z, -R * z, R * z * 2, R * z * 2); g.restore(); } }
    } else {
      g.globalCompositeOperation = 'lighter'; const f = Math.floor(t * 8); // particules d'énergie aspirées vers l'orbe, éclairs, éclats dorés
      for (let i = 0; i < 6; i++) { const u = (t * 0.7 + i / 6) % 1, a = i * 1.047 + t * 0.8 + u * 1.6, q = r * (1.62 - 0.55 * u); spot(g, i % 3 ? '#b45cff' : '#ff9df5', Math.cos(a) * q, Math.sin(a) * q, r * 0.13 * (1.2 - u * 0.5), Math.sin(u * Math.PI) * k * al); }
      g.globalAlpha = k * al; if (hash(f) > 0.45) bolt(g, r, hash(f + 9) * 6.283, 0.9 + hash(f + 4) * 0.8, f, Math.max(0.35, r * 0.03)); if (hash(f + 31) > 0.62) bolt(g, r, hash(f + 77) * 6.283, 0.7, f + 50, Math.max(0.3, r * 0.022));
      g.globalCompositeOperation = o; for (let i = 0; i < 3; i++) { const u = (t * 0.55 + i * 0.37) % 1, a = i * 2.2 + Math.floor(t * 0.55 + i * 0.37) * 1.9; glint(g, Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98, r * 0.24 * Math.sin(u * Math.PI), '#ffd76a', Math.sin(u * Math.PI) * al); }
    }
  } else if (b.rar === LEGEND) {
    if (back) { const p = 0.5 + 0.5 * Math.sin(t * 2.2); spot(g, '#ffb52e', 0, 0, r * (1.62 + 0.1 * p), (0.5 + 0.22 * p) * k * al); g.globalAlpha = 0.34 * k * al; g.fillStyle = '#ffd76a'; for (let i = 0; i < 8; i++) { const a = i * 0.785 + t * 0.4, w = 0.13, q = r * (1.28 + 0.1 * Math.sin(t * 3 + i * 2)); g.beginPath(); g.moveTo(Math.cos(a - w) * r * 0.9, Math.sin(a - w) * r * 0.9); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a + w) * r * 0.9, Math.sin(a + w) * r * 0.9); g.fill(); } }
    else for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1, a = i * 2.4 + Math.floor(t * 0.6 + i / 3) * 2.1; glint(g, Math.cos(a) * r * 0.94, Math.sin(a) * r * 0.94, r * 0.26 * Math.sin(u * Math.PI), '#fff1b8', Math.sin(u * Math.PI) * al); }
  } else if (back) { const p = 0.5 + 0.5 * Math.sin(t * 2.4); spot(g, b.c2, 0, 0, r * (1.42 + 0.08 * p), (0.42 + 0.2 * p) * k * al); }
  else for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * 2.094; spot(g, b.c2, Math.cos(a) * r * 1.14, Math.sin(a) * r * 1.14, r * 0.13, 0.9 * k * al); }
  g.globalCompositeOperation = o; g.globalAlpha = al;
}
/** Aura des ancestrales. Ténèbres : fumée noire et éclairs violets. Glace : brume, cristaux et flocons en orbite. Feu : flammes et braises qui montent. */
function ancient(g: Ctx, b: Ball, r: number, t: number, k: number, back: boolean) {
  const e = ELEMENT[b.id] ?? 'nuit', p = 0.5 + 0.5 * Math.sin(t * 2.4), add = () => { g.globalCompositeOperation = 'lighter'; };
  if (e === 'nuit') {
    if (back) { for (let i = 0; i < 7; i++) { const a = i * 0.898 + t * 0.5, q = r * (0.62 + 0.14 * Math.sin(t * 1.7 + i * 2)); spot(g, '#0a0313', Math.cos(a) * q, Math.sin(a) * q, r * 0.95, 0.6 * k); } spot(g, '#8a2bff', 0, 0, r * (1.62 + 0.12 * p), (0.42 + 0.25 * p) * k); }
    else { add(); const f = Math.floor(t * 9); g.globalAlpha = k; for (let i = 0; i < 3; i++) if (hash(f + i * 13) > 0.35) bolt(g, r, hash(f + 9 + i * 5) * 6.283, 0.8 + hash(f + 4 + i), f + i * 40, Math.max(0.35, r * 0.032)); for (let i = 0; i < 6; i++) { const u = (t * 0.6 + i / 6) % 1, a = i * 1.047 - t * 0.7; spot(g, '#c77bff', Math.cos(a) * r * (1.5 - 0.5 * u), Math.sin(a) * r * (1.5 - 0.5 * u), r * 0.12, Math.sin(u * Math.PI) * k); } }
  } else if (e === 'glace') {
    if (back) { spot(g, '#8fe6ff', 0, 0, r * (1.72 + 0.1 * p), (0.55 + 0.2 * p) * k); g.globalAlpha = 0.85 * k; for (let i = 0; i < 9; i++) { const a = i * 0.698 + t * 0.18, z = r * (0.24 + 0.1 * hash(i)), q = r * 1.06, x = Math.cos(a), y = Math.sin(a); g.fillStyle = i % 2 ? '#d9f7ff' : '#6fc4f7'; g.beginPath(); g.moveTo(x * (q + z), y * (q + z)); g.lineTo(x * q - y * z * 0.42, y * q + x * z * 0.42); g.lineTo(x * (q - z * 0.7), y * (q - z * 0.7)); g.lineTo(x * q + y * z * 0.42, y * q - x * z * 0.42); g.fill(); } }
    else for (let i = 0; i < 6; i++) { const u = (t * 0.4 + i / 6) % 1, a = i * 2.1 + t * 0.9, x = Math.cos(a) * r * (0.95 + 0.4 * u), y = Math.sin(a) * r * (0.95 + 0.4 * u), z = r * 0.13 * Math.sin(u * Math.PI); if (i % 2) glint(g, x, y, z * 1.7, '#ffffff', k * Math.sin(u * Math.PI)); else { g.globalAlpha = k * Math.sin(u * Math.PI); g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(0.35, z * 0.24); g.beginPath(); for (let j = 0; j < 3; j++) { const c = Math.cos(j * 1.047 + t) * z, s = Math.sin(j * 1.047 + t) * z; g.moveTo(x - c, y - s); g.lineTo(x + c, y + s); } g.stroke(); } }
  } else if (back) {
    spot(g, '#ff5a0a', 0, 0, r * (1.72 + 0.14 * Math.sin(t * 9) * Math.sin(t * 5.3)), 0.75 * k); g.globalAlpha = 0.9 * k;
    for (const [c, h, w] of [['#e8330a', 0.5, 0.2], ['#ff8a1c', 0.36, 0.16], ['#ffe27a', 0.2, 0.1]] as const) { g.fillStyle = c; for (let i = 0; i < 11; i++) { const a = i * 0.571, l = r * (1 + h * (0.55 + 0.45 * Math.sin(t * 8 + i * 2.3)) * (0.75 - 0.35 * Math.sin(a))), s = 0.12 * Math.sin(t * 6 + i); g.beginPath(); g.moveTo(Math.cos(a - w) * r * 0.94, Math.sin(a - w) * r * 0.94); g.quadraticCurveTo(Math.cos(a - w * 0.5) * l * 0.92, Math.sin(a - w * 0.5) * l * 0.92, Math.cos(a + s) * l, Math.sin(a + s) * l); g.quadraticCurveTo(Math.cos(a + w * 0.7) * l * 0.92, Math.sin(a + w * 0.7) * l * 0.92, Math.cos(a + w) * r * 0.94, Math.sin(a + w) * r * 0.94); g.fill(); } }
  } else { add(); for (let i = 0; i < 8; i++) { const u = (t * 0.7 + hash(i)) % 1, x = (hash(i + 20) - 0.5) * 2.2 * r + Math.sin(t * 3 + i) * r * 0.1, y = r * (0.7 - 2.1 * u); spot(g, i % 3 ? '#ff9d1c' : '#ffe27a', x, y, r * 0.1 * (1.3 - u), Math.sin(u * Math.PI) * k); } }
}
