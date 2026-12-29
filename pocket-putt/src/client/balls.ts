/** Illustrations des balles et effets par rareté : lueur, éclats, aura et éclairs. Aucun flou calculé en direct : tout reste fluide sur téléphone. */
import { LEGEND, MYTHIC, type Ball } from '../shared/data.ts';
/** Adresses des trois planches, remplacées par la fabrication (scripts/build.mjs). */
declare const __IMG__: { balls: string; aura: string; roll: string; crest: string };
type Ctx = CanvasRenderingContext2D;
const N = 208, M = 264, TEX = 96, COLS = 7, S = 1.36, load = (src: string) => { const i = new Image(); i.decoding = 'async'; i.src = src; return i; };
const sheet = load(__IMG__.balls), aura = load(__IMG__.aura), roll = load(__IMG__.roll), ok = (i: HTMLImageElement) => i.complete && i.naturalWidth > 0;
/** Appelé quand les illustrations sont prêtes, pour redessiner ce qui l'a été avant. */
export const ready = Promise.allSettled([sheet, aura, roll].map((i) => i.decode()));
const cell = (b: Ball): [number, number] => [b.img! % COLS, Math.floor(b.img! / COLS)];
/** Balle illustrée, reflet compris, pour les menus. Renvoie faux tant que l'image n'est pas chargée. */
export function art(g: Ctx, b: Ball, r: number): boolean { if (b.img === undefined || !ok(sheet)) return false; const [i, j] = cell(b); g.drawImage(sheet, i * N, j * N, N, N, -r, -r, r * 2, r * 2); return true; }
/** Texture dépliée, à poser sur la sphère quand la balle roule. */
export function texture(g: Ctx, b: Ball, n: number): boolean { if (b.img === undefined || !ok(roll)) return false; const [i, j] = cell(b); g.drawImage(roll, i * TEX, j * TEX, TEX, TEX, 0, 0, n, n); return true; }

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
  if (b.skin || b.rar < 2) return; const o = g.globalCompositeOperation, al = g.globalAlpha; g.lineCap = 'round'; g.lineJoin = 'round';
  if (b.rar === MYTHIC) {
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
/** Traînée lumineuse d'une balle rare en mouvement, du plus ancien point au plus récent. */
export function wake(g: Ctx, b: Ball, l: [number, number][], r: number, t: number) {
  const n = l.length; if (n < 3 || b.skin || b.rar < 2) return; const o = g.globalCompositeOperation; g.lineCap = 'round';
  const line = (c: string, w: number, a: number, off = 0) => { g.strokeStyle = c; for (let k = 1; k < n; k++) { const u = k / n, dx = l[k][0] - l[k - 1][0], dy = l[k][1] - l[k - 1][1], q = Math.hypot(dx, dy) || 1, s = off * Math.sin(k * 0.9 + t * 14) * u; g.globalAlpha = a * u * u; g.lineWidth = w * (0.25 + 0.75 * u); g.beginPath(); g.moveTo(l[k - 1][0] - (dy / q) * s, l[k - 1][1] + (dx / q) * s); g.lineTo(l[k][0] - (dy / q) * s, l[k][1] + (dx / q) * s); g.stroke(); } };
  if (b.rar === MYTHIC) { line('#7a1fff', r * 1.9, 0.34); line('#c77bff', r * 0.95, 0.6); line('#ffd76a', r * 0.2, 0.9, r * 0.6); line('#ffffff', r * 0.24, 0.85); } else if (b.rar === LEGEND) { line('#ffb52e', r * 1.4, 0.34); line('#fff1b8', r * 0.4, 0.8); } else line(b.c2, r, 0.42);
  g.globalAlpha = 1; g.globalCompositeOperation = o;
}
/** Plus la balle est rare, plus sa traînée est longue ; les plus simples n'en ont pas. */
export const wakeLen = (b: Ball) => (b.skin ? 0 : [0, 0, 12, 18, 26][b.rar] ?? 0);
