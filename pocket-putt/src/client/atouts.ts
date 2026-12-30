/** Effets des atouts autour des balles : champ de Répulsion, bulle d'Incoulable, ombre d'Assassin, voile de Fantôme, masse de Bélier. Tout est tracé, sans filtre : fluide sur iPhone. */
import { FIELD_R } from '../shared/physics.ts';
type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2, cl = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Onde de choc, ou contact avec le champ : à quel endroit du bord, et depuis quand (s). */
export interface Ripple { x: number; y: number; t: number; /** angle du contact ; absent : onde complète */ a?: number }

/** Champ magnétique : un dôme transparent, des lignes de force qui tournent, et une ondulation là où une balle vient de buter. */
export function drawField(g: G, x: number, y: number, t: number, k: number, hits: Ripple[]) {
  if (k <= 0) return; const R = FIELD_R * (0.75 + 0.25 * k); g.save(); g.translate(x, y); g.globalAlpha = k;
  const f = g.createRadialGradient(0, 0, R * 0.25, 0, 0, R); f.addColorStop(0, 'rgba(90,170,255,0)'); f.addColorStop(0.75, 'rgba(90,170,255,.1)'); f.addColorStop(1, 'rgba(120,205,255,.34)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  // Le bord se déforme près de chaque contact, comme une membrane.
  const edge = (r: number, w: number, c: string) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU; let q = r; for (const h of hits) if (h.a !== undefined) { const u = h.t / 0.7; if (u < 1) { let d = Math.abs(a - h.a) % TAU; if (d > Math.PI) d = TAU - d; q -= 9 * (1 - u) * Math.exp(-d * d * 5) * Math.cos(u * 17); } } const X = Math.cos(a) * q, Y = Math.sin(a) * q; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  edge(R, 3.4, 'rgba(70,150,255,.28)'); edge(R, 1.3, 'rgba(225,245,255,.95)');
  g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + t * 0.55, s = i % 2 ? 1 : -1, r0 = 15, r1 = R - 3; g.globalAlpha = k * (0.3 + 0.2 * Math.sin(t * 3 + i)); g.strokeStyle = '#bfe4ff'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.quadraticCurveTo(Math.cos(a + 0.6 * s) * r1 * 0.75, Math.sin(a + 0.6 * s) * r1 * 0.75, Math.cos(a + 0.25 * s) * r1, Math.sin(a + 0.25 * s) * r1); g.stroke(); }
  for (let i = 0; i < 2; i++) { const u = (t * 0.55 + i / 2) % 1; g.globalAlpha = k * 0.5 * (1 - u); g.strokeStyle = '#8fd0ff'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, 12 + (R - 12) * u, 0, TAU); g.stroke(); }
  for (const h of hits) if (h.a !== undefined && h.t < 0.7) { const u = h.t / 0.7; for (let i = 0; i < 3; i++) { const q = cl(u * 1.6 - i * 0.22); if (!q || q === 1) continue; g.globalAlpha = k * (1 - q) * 0.9; g.strokeStyle = '#fff'; g.lineWidth = 2.2 * (1 - q) + 0.4; g.beginPath(); g.arc(Math.cos(h.a) * R, Math.sin(h.a) * R, 4 + 24 * q, h.a + Math.PI - 1.25, h.a + Math.PI + 1.25); g.stroke(); } }
  g.restore();
}
/** L'onde qui part quand la balle s'arrête. `u` de 0 à 1. */
export function drawWave(g: G, x: number, y: number, u: number, R: number) {
  g.save(); g.translate(x, y); for (let i = 0; i < 3; i++) { const q = cl(u * 1.45 - i * 0.16); if (!q || q === 1) continue; const e = 1 - (1 - q) ** 3; g.globalAlpha = (1 - q) * 0.95; g.strokeStyle = i === 1 ? '#5fb4ff' : '#fff'; g.lineWidth = 7 * (1 - q) + 0.8; g.beginPath(); g.arc(0, 0, 8 + (R - 8) * e, 0, TAU); g.stroke(); }
  g.globalAlpha = 0.35 * (1 - u); g.fillStyle = '#bfe4ff'; g.beginPath(); g.arc(0, 0, R * (1 - (1 - cl(u * 1.4)) ** 3), 0, TAU); g.fill(); g.restore();
}
/** Ondes à la surface, sous une balle qui flotte. */
export function drawRipples(g: G, x: number, y: number, t: number, k: number) { g.save(); g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const u = (t * 0.55 + i / 3) % 1; g.globalAlpha = k * 0.85 * (1 - u) * cl(u * 6); g.strokeStyle = i % 2 ? '#bfefff' : '#fff'; g.beginPath(); g.ellipse(x, y + 4, 9 + 19 * u, 5.5 + 11.5 * u, 0, 0, TAU); g.stroke(); } g.restore(); }
/** Bulle protectrice, posée par-dessus la balle. */
export function drawBubble(g: G, x: number, y: number, r: number, t: number, k: number) {
  const a = 1 + 0.05 * Math.sin(t * 3.4), b = 1 - 0.05 * Math.sin(t * 3.4), R = r + 6.5; g.save(); g.translate(x, y); g.scale(a, b); g.globalAlpha = k; const f = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R); f.addColorStop(0, 'rgba(255,255,255,.05)'); f.addColorStop(0.7, 'rgba(120,225,255,.12)'); f.addColorStop(1, 'rgba(150,235,255,.6)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.1; g.stroke(); g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, R - 3, 3.5, 4.35); g.stroke(); g.beginPath(); g.arc(0, 0, R - 3, 0.5, 0.75); g.stroke(); g.restore();
}
/** Aura sombre : volutes violettes qui s'enroulent, sous la balle. */
export function drawShade(g: G, x: number, y: number, r: number, t: number, k: number) {
  g.save(); g.translate(x, y); g.globalAlpha = k; const f = g.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 2.9); f.addColorStop(0, 'rgba(24,6,48,.85)'); f.addColorStop(0.5, 'rgba(66,20,120,.5)'); f.addColorStop(1, 'rgba(90,30,160,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r * 2.9, 0, TAU); g.fill(); g.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - t * 1.9, u = 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7), R = r * (1.7 + 0.7 * u); g.globalAlpha = k * (0.55 + 0.35 * u); g.strokeStyle = i % 2 ? '#8b45e6' : '#1c0a33'; g.lineWidth = 3.2 - 1.6 * u; g.beginPath(); g.moveTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05); g.quadraticCurveTo(Math.cos(a + 0.7) * R * 1.05, Math.sin(a + 0.7) * R * 1.05, Math.cos(a + 1.25) * R, Math.sin(a + 1.25) * R); g.stroke(); } g.restore();
}
/** Élimination par Assassin : la fumée violette se referme, un spectre s'échappe. `u` de 0 à 1. */
export function drawWraith(g: G, x: number, y: number, u: number) {
  g.save(); g.translate(x, y);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = cl(u * 1.5 - i * 0.03), R = 6 + 30 * (1 - (1 - q) ** 2); g.globalAlpha = 0.5 * (1 - q); g.fillStyle = i % 3 ? '#5a22a8' : '#1c0a33'; g.beginPath(); g.arc(Math.cos(a + q) * R, Math.sin(a + q) * R * 0.8 - 10 * q, 11 * (1 - q * 0.4), 0, TAU); g.fill(); }
  const v = cl(u * 5) * cl((1 - u) * 2.4), s = 0.9 + 0.5 * u, w = Math.sin(u * 22) * 3 * u; g.globalAlpha = v; g.translate(w, -8 - 42 * u); g.scale(s, s); g.fillStyle = 'rgba(214,190,255,.92)'; g.strokeStyle = '#4a1c8c'; g.lineWidth = 1.8; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-10, 12); g.bezierCurveTo(-13, -6, -9, -16, 0, -16); g.bezierCurveTo(9, -16, 13, -6, 10, 12); for (const [X, Y] of [[6.5, 7], [3.4, 13], [0, 8], [-3.4, 13], [-6.5, 7], [-10, 12]]) g.lineTo(X, Y + Math.sin(u * 30 + X) * 1.4); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#2a0d55'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 4, -5, 2.1, 3.2, s * 0.25, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(0, 2.5, 2.4, 3.2, 0, 0, TAU); g.fill(); g.restore();
}
/** Fantôme : trois voiles pâles qui s'étirent autour de la balle. */
export function drawVeil(g: G, x: number, y: number, r: number, t: number, k: number) { g.save(); g.translate(x, y); for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; g.globalAlpha = k * 0.55 * Math.sin(u * Math.PI); g.strokeStyle = '#eef6ff'; g.lineWidth = 2.2; g.beginPath(); g.ellipse(Math.sin(t * 2 + i * 2) * 2.5, -u * 4, r + 2 + u * 9, r + 1 + u * 7, t * 0.4 + i, 0, TAU * 0.72); g.stroke(); } g.globalAlpha = k * 0.38; g.fillStyle = '#f4f9ff'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.restore(); }
/** Bélier : une couronne de bronze à pointes, qui pèse sur le gazon. */
export function drawRam(g: G, x: number, y: number, r: number, t: number, k: number) { g.save(); g.translate(x, y); g.rotate(t * 0.8); g.globalAlpha = k; g.fillStyle = '#c9803a'; g.strokeStyle = '#4a2410'; g.lineWidth = 1.1; g.lineJoin = 'round'; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(r + 1, -3.4); g.lineTo(r + 7.5 + Math.sin(t * 5 + i) * 0.6, 0); g.lineTo(r + 1, 3.4); g.closePath(); g.fill(); g.stroke(); } g.lineWidth = 3.6; g.strokeStyle = '#4a2410'; g.beginPath(); g.arc(0, 0, r + 1.6, 0, TAU); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#eaa65a'; g.stroke(); g.restore(); }
/** Invincible : une égide dorée, deux arcs qui tournent et des éclats d'étoile. */
export function drawAegis(g: G, x: number, y: number, r: number, t: number, k: number) {
  const R = r + 7 + 0.7 * Math.sin(t * 3); g.save(); g.translate(x, y); g.globalAlpha = k; const f = g.createRadialGradient(0, 0, r, 0, 0, R + 5); f.addColorStop(0, 'rgba(255,214,74,.5)'); f.addColorStop(0.6, 'rgba(255,190,40,.28)'); f.addColorStop(1, 'rgba(255,190,40,0)'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, R + 5, 0, TAU); g.arc(0, 0, r, 0, TAU, true); g.fill(); g.lineCap = 'round';
  for (let i = 0; i < 2; i++) { const a = t * 1.7 + i * Math.PI; g.strokeStyle = '#8a5200'; g.lineWidth = 3.4; g.beginPath(); g.arc(0, 0, R, a, a + 2.2); g.stroke(); g.strokeStyle = '#ffd54a'; g.lineWidth = 2; g.stroke(); }
  g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const a = -t * 1.1 + i * 1.571, z = 2.6 * (0.6 + 0.4 * Math.sin(t * 5 + i * 2)), X = Math.cos(a) * (R + 2), Y = Math.sin(a) * (R + 2); g.beginPath(); g.moveTo(X, Y - z); g.lineTo(X + z * 0.3, Y - z * 0.3); g.lineTo(X + z, Y); g.lineTo(X + z * 0.3, Y + z * 0.3); g.lineTo(X, Y + z); g.lineTo(X - z * 0.3, Y + z * 0.3); g.lineTo(X - z, Y); g.lineTo(X - z * 0.3, Y - z * 0.3); g.fill(); } g.restore();
}
/** Ancrage : un anneau d'acier vissé au sol par quatre crochets. Il ne bouge pas, comme la balle. */
export function drawMoor(g: G, x: number, y: number, r: number, t: number, k: number) {
  const R = r + 3.6; g.save(); g.translate(x, y); g.globalAlpha = k; g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [c, w] of [['#0d3a46', 4.4], ['#5fd6e6', 2.1]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, u = Math.cos(a), v = Math.sin(a), e = R + 6; g.beginPath(); g.moveTo(u * R, v * R); g.lineTo(u * e, v * e); g.moveTo(u * (e - 2.6) - v * 2.8, v * (e - 2.6) + u * 2.8); g.lineTo(u * e, v * e); g.lineTo(u * (e - 2.6) + v * 2.8, v * (e - 2.6) - u * 2.8); g.stroke(); } }
  g.globalAlpha = k * (0.35 + 0.25 * Math.sin(t * 2)); g.strokeStyle = '#d8fbff'; g.lineWidth = 0.9; g.beginPath(); g.arc(0, 0, R, -2.4, -1); g.stroke(); g.restore();
}
/** Confusion : une spirale violette qui vacille, et trois étoiles qui tournent au-dessus de la balle. */
export function drawDizzy(g: G, x: number, y: number, r: number, t: number, k: number) {
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = 0.75 * k; g.strokeStyle = '#a24dff'; g.lineWidth = 1.7; g.beginPath(); for (let i = 0; i <= 34; i++) { const a = i * 0.33 - t * 3.2, q = r + 1.5 + i * 0.24 + 0.8 * Math.sin(t * 6 + i); if (i) g.lineTo(Math.cos(a) * q, Math.sin(a) * q); else g.moveTo(Math.cos(a) * q, Math.sin(a) * q); } g.stroke();
  g.globalAlpha = k; for (let i = 0; i < 3; i++) { const a = t * 3.4 + (i * TAU) / 3, X = Math.cos(a) * (r + 4), Y = -r - 5 + Math.sin(a) * 3.2, z = 3 + 0.8 * Math.sin(a); g.beginPath(); for (let j = 0; j < 10; j++) { const b = -1.571 + (j * Math.PI) / 5, q = j % 2 ? z * 0.45 : z; g.lineTo(X + Math.cos(b) * q, Y + Math.sin(b) * q); } g.closePath(); g.fillStyle = '#ffe14f'; g.strokeStyle = '#4b1a86'; g.lineWidth = 1; g.fill(); g.stroke(); } g.restore();
}
