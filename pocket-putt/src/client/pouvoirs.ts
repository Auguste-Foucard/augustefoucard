/** Cartes de pouvoir pendant la partie : zones posées sur le terrain, effets sur les balles, aperçu d'une pose et petites pastilles des effets actifs. Tout est tracé, sans filtre : fluide sur iPhone. */
import { POWERS, type PowerId } from '../shared/data.ts';
import { TUNE, type Area } from '../shared/physics.ts';
import { icon } from './icons.ts';
type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2, cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), CALM = matchMedia('(prefers-reduced-motion: reduce)');
/** Bord irrégulier, toujours le même pour une même zone. */
const blob = (g: G, r: number, seed: number, k = 0.09, n = 26) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, q = r * (1 - k + k * Math.sin(a * 3 + seed) * 0.6 + k * Math.sin(a * 5 - seed * 2) * 0.4); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };

/** Zone posée par une carte. `k` : apparition ou disparition, de 0 à 1. Le cercle dessiné est la zone réelle. */
export function drawArea(g: G, z: Pick<Area, 'k' | 'x' | 'y' | 'r'>, t: number, k: number) {
  if (k <= 0) return; if (CALM.matches) t = 0; const r = z.r * (0.6 + 0.4 * (1 - (1 - k) ** 3)), s = (z.x * 7 + z.y * 13) % 6.28; g.save(); g.translate(z.x, z.y); g.globalAlpha = k;
  if (z.k === 'verglas') {
    const f = g.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r); f.addColorStop(0, '#f4fdff'); f.addColorStop(0.55, '#bfe9f8'); f.addColorStop(1, '#8fd0ec'); g.globalAlpha = k * 0.9; blob(g, r, s, 0.05); g.fillStyle = f; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.stroke();
    g.strokeStyle = 'rgba(70,140,180,.55)'; g.lineWidth = 0.9; for (let i = 0; i < 3; i++) { const a = s + i * 2.1; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); g.lineTo(Math.cos(a + 0.5) * r * 0.4, Math.sin(a + 0.5) * r * 0.4); g.lineTo(Math.cos(a + 0.2) * r * 0.1, Math.sin(a + 0.2) * r * 0.1); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.lineCap = 'round'; for (const o of [-0.25, 0.05]) { g.beginPath(); g.moveTo(r * (o - 0.3), r * (0.1 - o)); g.lineTo(r * (o + 0.05), r * (-0.35 - o)); g.stroke(); }
  } else if (z.k === 'piege') {
    g.fillStyle = 'rgba(20,50,10,.28)'; blob(g, r, s, 0.1); g.save(); g.translate(1.5, 2.5); g.fill(); g.restore(); const f = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); f.addColorStop(0, '#e9ff8a'); f.addColorStop(0.6, '#a4d62a'); f.addColorStop(1, '#6b9a10'); blob(g, r, s, 0.1); g.fillStyle = f; g.fill(); g.strokeStyle = '#4d7008'; g.lineWidth = 1.5; g.stroke();
    for (let i = 0; i < 4; i++) { const a = s + i * 1.7, d = r * (0.25 + 0.14 * i), u = 0.6 + 0.4 * Math.sin(t * 1.6 + i * 2); g.globalAlpha = k * 0.85; g.fillStyle = '#d3f261'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 1.4 + 1.5 * u, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.cos(a) * d - 0.8, Math.sin(a) * d - 0.9, 0.7, 0, TAU); g.fill(); }
  } else if (z.k === 'eclipse') {
    const f = g.createRadialGradient(0, 0, r * 0.1, 0, 0, r); f.addColorStop(0, 'rgba(18,10,48,.42)'); f.addColorStop(0.8, 'rgba(24,12,60,.34)'); f.addColorStop(1, 'rgba(24,12,60,.12)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.strokeStyle = '#ffd98a'; g.lineWidth = 1.6; g.globalAlpha = k * 0.9; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.globalAlpha = k * 0.3; g.lineWidth = 5; g.stroke();
    const a = t * 0.35; g.globalAlpha = k; g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 2.6, 0, TAU); g.fill(); g.globalAlpha = k * 0.8; for (let i = 0; i < 7; i++) { const q = s + i * 2.4, d = r * (0.2 + 0.1 * i); g.fillStyle = '#fff'; g.beginPath(); g.arc(Math.cos(q) * d, Math.sin(q) * d, 0.8 + 0.4 * Math.sin(t * 2 + i), 0, TAU); g.fill(); }
  } else {
    const f = g.createRadialGradient(0, 0, 4, 0, 0, r); f.addColorStop(0, 'rgba(20,4,48,.9)'); f.addColorStop(0.16, 'rgba(70,24,140,.6)'); f.addColorStop(0.5, 'rgba(110,50,200,.2)'); f.addColorStop(1, 'rgba(140,80,230,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.setLineDash([3, 6]); g.globalAlpha = k * 0.55; g.strokeStyle = '#c9a6ff'; g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, r, t * 0.15, TAU + t * 0.15); g.stroke(); g.setLineDash([]);
    // Légère distorsion : des arcs qui se resserrent ; quelques grains violets tombent vers le centre.
    for (let i = 0; i < 3; i++) { const u = (t * 0.28 + i / 3) % 1, q = r * (1 - u) * 0.9 + 9; g.globalAlpha = k * 0.4 * Math.sin(u * Math.PI); g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, q, t + i * 2, t + i * 2 + 2.2); g.stroke(); }
    for (let i = 0; i < 9; i++) { const u = (t * 0.33 + i * 0.37) % 1, a = s + i * 2.4 + u * 3.4, d = 9 + (r - 12) * (1 - u) ** 1.4; g.globalAlpha = k * Math.sin(u * Math.PI) * 0.95; g.fillStyle = i % 3 ? '#c48bff' : '#f1e2ff'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 1.7 * (1 - u * 0.5), 0, TAU); g.fill(); }
    g.globalAlpha = k; g.save(); g.rotate(-0.35); g.strokeStyle = '#d8a8ff'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(0, 0, 13, 4.4, 0, 0, TAU); g.stroke(); g.restore(); g.fillStyle = '#07010f'; g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); g.fill(); g.strokeStyle = '#f0dcff'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 7.8, 0, TAU); g.stroke(); g.save(); g.rotate(-0.35); g.strokeStyle = '#e9ccff'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 13, 4.4, 0, 0.15, Math.PI - 0.15); g.stroke(); g.restore();
  }
  g.restore();
}
/** Aperçu avant de poser une carte : vert si l'endroit convient, rouge sinon. */
export function drawSpot(g: G, x: number, y: number, r: number, ok: boolean, t: number) {
  g.save(); g.translate(x, y); const c = ok ? '52,214,110' : '255,74,66'; g.fillStyle = `rgba(${c},.28)`; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.lineWidth = 3.6; g.strokeStyle = 'rgba(255,255,255,.9)'; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = `rgb(${c})`; g.setLineDash([6, 4]); g.lineDashOffset = CALM.matches ? 0 : -t * 12; g.stroke(); g.setLineDash([]); g.lineCap = 'round'; g.lineWidth = 2.6;
  g.beginPath(); if (ok) { g.moveTo(0, -5); g.lineTo(0, 5); g.moveTo(-5, 0); g.lineTo(5, 0); } else { g.moveTo(-4.5, -4.5); g.lineTo(4.5, 4.5); g.moveTo(4.5, -4.5); g.lineTo(-4.5, 4.5); } g.strokeStyle = '#fff'; g.stroke(); g.restore();
}
/** Distance permise autour de la balle. */
export function drawReach(g: G, x: number, y: number, r: number) { g.save(); g.setLineDash([2, 6]); g.lineCap = 'round'; g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.restore(); }
/** Miroir : trois facettes argentées qui tournent autour de la balle. */
export function drawMirror(g: G, x: number, y: number, r: number, t: number) { g.save(); g.translate(x, y); g.rotate(CALM.matches ? 0 : t * 0.9); for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.fillStyle = 'rgba(232,246,255,.95)'; g.strokeStyle = '#5b7f9c'; g.lineWidth = 1; g.beginPath(); g.moveTo(r + 2.5, -5); g.lineTo(r + 5.5, -3.5); g.lineTo(r + 5.5, 3.5); g.lineTo(r + 2.5, 5); g.closePath(); g.fill(); g.stroke(); } g.restore(); }
/** Contre-sort : un anneau de runes dorées. */
export function drawWard(g: G, x: number, y: number, r: number, t: number) { const R = r + 5; g.save(); g.translate(x, y); g.strokeStyle = 'rgba(60,30,110,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); g.strokeStyle = '#ffdf85'; g.lineWidth = 1.3; g.stroke(); g.rotate(CALM.matches ? 0 : -t * 0.5); g.fillStyle = '#ffe9ad'; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(R, -2.4); g.lineTo(R + 1.9, 0); g.lineTo(R, 2.4); g.lineTo(R - 1.9, 0); g.fill(); } g.restore(); }
/** Colosse : deux bandes de bronze, posées sur une balle réellement plus grosse. */
export function drawGiant(g: G, x: number, y: number, r: number) { g.save(); g.translate(x, y); for (const [c, w] of [['#3c2110', 3.6], ['#d79a5a', 1.8]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r + 1.6, 0.35, 1.25); g.stroke(); g.beginPath(); g.arc(0, 0, r + 1.6, Math.PI + 0.35, Math.PI + 1.25); g.stroke(); } g.restore(); }

// ------------------------------------------------------------ pastilles
const pics = new Map<PowerId, HTMLImageElement>();
/** Pictogramme d'une carte, prêt à être dessiné. */
export function picture(id: PowerId): HTMLImageElement {
  let p = pics.get(id); if (p) return p; p = new Image(); p.src = 'data:image/svg+xml,' + encodeURIComponent(icon(id).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"').replaceAll('currentColor', POWERS[id].color)); pics.set(id, p); return p;
}
/** Hexagone d'un effet actif, à côté de la balle. */
export function drawBadge(g: G, id: PowerId, x: number, y: number, r: number) {
  const hx = (q: number) => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 0.93, y + Math.sin(a) * q); } g.closePath(); }; hx(r); g.fillStyle = POWERS[id].color; g.fill(); hx(r * 0.86); g.fillStyle = '#fff'; g.fill(); const p = picture(id), w = r * 1.2; if (p.complete && p.naturalWidth) g.drawImage(p, x - w / 2, y - w / 2, w, w);
}
/** Rayon montré avant la pose. */
export const spotR = (id: PowerId) => (id === 'verglas' ? TUNE.frost : id === 'piege' ? TUNE.glue.r : id === 'singularite' ? TUNE.sing.r : id === 'eclipse' ? TUNE.calm : 10);
export { cl as clamp01 };
