/**
 * Les Dunes d'Arabie : ce qui entoure le terrain. Dunes, palmiers, petites oasis, lanternes, zelliges et un peu d'architecture en grès.
 * Visuel seulement : tout reste hors des murs, et chaque élément de jeu garde la forme et la couleur qu'on lui connaît.
 */
import type { Course } from '../shared/course.ts';
import { dot, ombre, palmier, rocher, sable, type Lieu, type Rnd } from './alentours.ts';
type Ctx = CanvasRenderingContext2D;

const TUILE = ['#1f8a8c', '#f6ead0', '#c8553d', '#2d5f9a'], GRES = ['#9a6333', '#d9a764', '#f0c88a', '#fbe3b4'];
/** Étoile à huit branches, le motif des zelliges. */
function etoile8(g: Ctx, x: number, y: number, r: number, c: string) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, q = i % 2 ? r * 0.765 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
const boite = (g: Ctx, x: number, y: number, w: number, h: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

/** Dune : un versant au soleil, un versant à l'ombre, une crête nette. */
function dune(g: Ctx, x: number, y: number, l: number, h: number) {
  g.save(); g.translate(x, y); const crete = () => { g.moveTo(-l, h * 0.25); g.bezierCurveTo(-l * 0.5, -h * 0.9, l * 0.1, -h * 0.9, l * 0.28, -h * 0.35); g.bezierCurveTo(l * 0.45, h * 0.05, l * 0.7, h * 0.1, l, h * 0.2); };
  const o = g.createLinearGradient(0, -h, 0, h); o.addColorStop(0, 'rgba(255,226,160,.85)'); o.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = o; g.beginPath(); crete(); g.quadraticCurveTo(0, h * 1.5, -l, h * 0.25); g.fill();
  const b = g.createLinearGradient(0, -h * 0.6, 0, h); b.addColorStop(0, 'rgba(176,98,44,.55)'); b.addColorStop(1, 'rgba(190,112,56,0)'); g.fillStyle = b; g.beginPath(); g.moveTo(l * 0.28, -h * 0.35); g.bezierCurveTo(l * 0.45, h * 0.05, l * 0.7, h * 0.1, l, h * 0.2); g.quadraticCurveTo(l * 0.5, h * 1.1, -l * 0.15, h * 0.85); g.quadraticCurveTo(l * 0.25, h * 0.3, l * 0.28, -h * 0.35); g.fill();
  g.strokeStyle = 'rgba(255,240,200,.75)'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); crete(); g.stroke(); g.restore();
}
function sol(g: Ctx, r: Rnd, x0: number, y0: number, x1: number, y1: number) {
  sable(g, r, x0, y0, x1, y1, ['#f7cf83', '#eebb67', '#dd9a4b', '176,104,46', '255,232,178', '200,116,52', '150,86,40']); const w = x1 - x0, h = y1 - y0;
  for (let i = 0, n = Math.round((w * h) / 26000); i < n; i++) dune(g, x0 + r() * w, y0 + ((i + r()) / n) * h, 46 + r() * 46, 13 + r() * 9);
  const s = g.createLinearGradient(x1, y0, x0, y1); s.addColorStop(0, 'rgba(255,206,110,.26)'); s.addColorStop(0.5, 'rgba(255,170,90,0)'); s.addColorStop(1, 'rgba(170,70,50,.17)'); g.fillStyle = s; g.fillRect(x0, y0, w, h); // soleil bas
}
function touffe(g: Ctx, x: number, y: number, s: number) { g.lineCap = 'round'; for (const [d, c] of [[-0.9, '#3f8a4c'], [0.9, '#3f8a4c'], [-0.4, '#6db35a'], [0.4, '#6db35a'], [0, '#93cf6c']] as const) { g.strokeStyle = c; g.lineWidth = 1.9; g.beginPath(); g.moveTo(x + d * 2, y); g.quadraticCurveTo(x + d * 4, y - 5 * s, x + d * 8, y - 8 * s); g.stroke(); } }
function oasis(g: Ctx, r: Rnd, s: number) {
  const forme = (k: number, dy = 0) => { g.beginPath(); g.ellipse(-5 * s, dy, 21 * s * k, 15 * s * k, -0.15, 0, 7); g.ellipse(13 * s, dy + 4 * s, 13 * s * k, 11 * s * k, 0.2, 0, 7); g.fill(); };
  g.fillStyle = 'rgba(150,86,40,.3)'; forme(1.34, 1); g.fillStyle = '#8fbf63'; forme(1.25); g.fillStyle = '#6fa851'; forme(1.13, 0.8); g.fillStyle = '#eafaf2'; forme(1.02); g.fillStyle = '#3fb2bd'; forme(0.92, 0.8); g.fillStyle = '#6fd0cf'; forme(0.66, 1.6);
  g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.3; g.lineCap = 'round'; for (const [x, y] of [[-10, -3], [4, 5], [14, 1]]) { g.beginPath(); g.moveTo(x * s - 4, y * s); g.quadraticCurveTo(x * s, y * s - 2.4, x * s + 4, y * s); g.stroke(); }
  touffe(g, 22 * s, 15 * s, s); touffe(g, -22 * s, 12 * s, s); touffe(g, 4 * s, 19 * s, s * 0.8); g.save(); g.translate(-17 * s, -14 * s); palmier(g, r, s * 0.66); g.restore(); g.save(); g.translate(19 * s, -11 * s); palmier(g, r, s * 0.5); g.restore();
}
/** Pavillon de grès vu de dessus : terrasse, frise de zellige, coupole. */
function coupole(g: Ctx, _r: Rnd, s: number) {
  ombre(g, 7 * s, 11 * s, 33 * s, 27 * s, 0.46); const w = 21 * s; boite(g, -w, -w + 4 * s, 2 * w, 2 * w, 3, GRES[0]); boite(g, -w, -w, 2 * w, 2 * w, 3, GRES[1]); boite(g, -w + 2, -w + 1.5, 2 * w - 4, 2 * w - 4, 2, GRES[2]); boite(g, -w + 4.4 * s, -w + 4.2 * s, 2 * w - 8.8 * s, 2 * w - 8.8 * s, 2, TUILE[0]);
  for (let i = 0; i < 4; i++) for (const [x, y] of [[-1 + i * 0.5, -1], [1, -1 + i * 0.5], [1 - i * 0.5, 1], [-1, 1 - i * 0.5]]) etoile8(g, x * 14.6 * s, y * 14.6 * s, 1.9 * s, TUILE[1]);
  for (const x of [-1, 1]) for (const y of [-1, 1]) { dot(g, x * 18.5 * s, y * 18.5 * s + 1, 3.3 * s, GRES[0]); dot(g, x * 18.5 * s, y * 18.5 * s, 3 * s, GRES[3]); }
  dot(g, 1.5 * s, 2.4 * s, 13.6 * s, 'rgba(20,60,60,.35)'); dot(g, 0, 0, 13 * s, '#b9803f'); dot(g, 0, 0, 12 * s, '#e9bd76'); dot(g, -1.6 * s, -1.8 * s, 9.4 * s, '#f6d596'); dot(g, -3 * s, -3.6 * s, 5 * s, '#fdeabf');
  g.strokeStyle = 'rgba(160,98,44,.5)'; g.lineWidth = 0.9; for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39; g.beginPath(); g.moveTo(Math.cos(a) * 2, Math.sin(a) * 2); g.lineTo(Math.cos(a) * 11.6 * s, Math.sin(a) * 11.6 * s); g.stroke(); } dot(g, 0, 0.6, 2.4 * s, '#a8671f'); dot(g, 0, 0, 1.9 * s, '#ffd66b');
}
/** Porte sculptée : arc outrepassé, frise et merlons. */
function arche(g: Ctx, _r: Rnd, s: number) {
  ombre(g, 5 * s, 17 * s, 28 * s, 10 * s, 0.46); g.scale(s, s); for (const x of [-18, -9, 0, 9, 18]) { boite(g, x - 3, -25, 6, 8, 1.5, GRES[1]); boite(g, x - 3, -25, 6, 2.4, 1.2, GRES[3]); } boite(g, -23, -19, 46, 37, 2, GRES[0]); boite(g, -23, -20, 46, 36, 2, GRES[1]); boite(g, -23, -20, 46, 3, 1.5, GRES[3]);
  boite(g, -23, -15.5, 46, 6.4, 0, TUILE[0]); for (let x = -19; x <= 19; x += 7.6) etoile8(g, x, -12.3, 2.5, TUILE[1]);
  const arc = (k: number) => { g.beginPath(); g.arc(0, 1.5, 8.6 * k, 2.55, 0.59); g.lineTo(7 * k, 16); g.lineTo(-7 * k, 16); g.closePath(); g.fill(); }; g.fillStyle = GRES[3]; arc(1.32); g.fillStyle = TUILE[2]; arc(1.14); g.fillStyle = '#5a3320'; arc(0.98); g.fillStyle = 'rgba(255,190,96,.55)'; g.beginPath(); g.ellipse(0, 14, 5.6, 5, 0, Math.PI, 0); g.fill();
  for (const x of [-17.5, 17.5]) { boite(g, x - 2.2, -5, 4.4, 20, 1, GRES[2]); boite(g, x - 3.2, -6.5, 6.4, 2.6, 1, GRES[3]); }
}
/** Lanterne de laiton à verres colorés. Sa lueur est vivante : voir feux(). */
function lanterne(g: Ctx, _r: Rnd, s: number) {
  ombre(g, 2, 11 * s, 13 * s, 6 * s, 0.42); g.scale(s, s); boite(g, -7, 8, 14, 4.5, 1.5, '#8a5a22'); boite(g, -7, 7, 14, 3.4, 1.5, '#d9a441'); g.fillStyle = '#8a5a22'; g.beginPath(); g.moveTo(-6, -6); g.lineTo(6, -6); g.lineTo(8, 1); g.lineTo(5.6, 8); g.lineTo(-5.6, 8); g.lineTo(-8, 1); g.closePath(); g.fill();
  for (const [x, c] of [[-4.6, '#f08a3c'], [0, '#ffd978'], [4.6, '#3fb5ae']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(x - 1.5, -4.6); g.lineTo(x + 1.5, -4.6); g.lineTo(x * 1.25 + 1.8, 1); g.lineTo(x + 1.4, 6.6); g.lineTo(x - 1.4, 6.6); g.lineTo(x * 1.25 - 1.8, 1); g.closePath(); g.fill(); }
  g.fillStyle = '#c98e33'; g.beginPath(); g.moveTo(-7.6, -5.6); g.quadraticCurveTo(-6, -11, 0, -15.5); g.quadraticCurveTo(6, -11, 7.6, -5.6); g.closePath(); g.fill(); g.fillStyle = '#f0c468'; g.beginPath(); g.moveTo(-5.4, -6.4); g.quadraticCurveTo(-4, -10.6, 0, -14); g.quadraticCurveTo(-1, -10, -1.4, -6.4); g.closePath(); g.fill(); g.strokeStyle = '#c98e33'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, -17.4, 2.2, 0, 7); g.stroke();
}
function tapis(g: Ctx, r: Rnd, s: number) {
  g.rotate((r() - 0.5) * 0.9); g.scale(s, s); ombre(g, 2, 3, 26, 17, 0.3); g.strokeStyle = '#f6ead0'; g.lineWidth = 1.1; for (let y = -11; y <= 11; y += 2.75) { g.beginPath(); g.moveTo(-23, y); g.lineTo(23, y); g.stroke(); }
  boite(g, -20, -12.5, 40, 25, 1, '#a8342c'); boite(g, -18, -10.5, 36, 21, 1, '#f2dcae'); boite(g, -17, -9.5, 34, 19, 0.5, '#1f6f78'); boite(g, -14.5, -7, 29, 14, 0.5, '#c4453a');
  for (const x of [-9, 0, 9]) { g.fillStyle = '#f2dcae'; g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x, -5.6); g.lineTo(x + 5, 0); g.lineTo(x, 5.6); g.fill(); g.fillStyle = '#e29a3a'; g.beginPath(); g.moveTo(x - 2.6, 0); g.lineTo(x, -3); g.lineTo(x + 2.6, 0); g.lineTo(x, 3); g.fill(); }
}
/** Rosace de zellige à fleur de sable. */
function zellige(g: Ctx, _r: Rnd, s: number) {
  g.scale(s, s); dot(g, 0, 1.6, 17.5, 'rgba(140,80,36,.4)'); dot(g, 0, 0, 17, GRES[2]); dot(g, 0, 0, 15.4, TUILE[1]); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.3927; etoile8(g, Math.cos(a) * 11.6, Math.sin(a) * 11.6, 3.2, i % 2 ? TUILE[2] : TUILE[3]); } etoile8(g, 0, 0, 9.6, TUILE[0]); etoile8(g, 0, 0, 6.6, TUILE[1]); etoile8(g, 0, 0, 4.6, '#e29a3a');
}
function poterie(g: Ctx, _r: Rnd, s: number) { for (const [x, y, q, a, b] of [[-5, 0, 9, '#a9532c', '#d98353'], [8, 5, 6, '#1a6f74', '#3fa9a6']] as const) { ombre(g, (x + 3) * s, (y + 5) * s, q * 1.5 * s, q * 1.1 * s, 0.4); dot(g, x * s, y * s + 1.6, q * s, a); dot(g, x * s, y * s, q * s, b); g.strokeStyle = '#f6ead0'; g.lineWidth = 1.3; g.setLineDash([2.2, 2]); g.beginPath(); g.arc(x * s, y * s, q * 0.78 * s, 0, 7); g.stroke(); g.setLineDash([]); dot(g, x * s, y * s, q * 0.56 * s, a); dot(g, x * s, y * s + 0.8, q * 0.42 * s, '#4a2413'); } }
const OCRE = ['#9a5f33', '#cf965a', '#efc48a'], pierre = (g: Ctx, r: Rnd, s: number) => rocher(g, r, s * 0.7, OCRE);

export const ARABIE: Lieu = { ombre: '118,60,24', sol, semis: [[1, 20, 32, zellige], [1, 26, 36, tapis], [3, 18, 30, pierre], [1, 17, 28, poterie], [2, 20, 27, lanterne], [1, 30, 40, arche], [1, 31, 42, coupole], [1, 38, 47, oasis], [7, 33, 42, palmier]] };
const PIECES = { palmier, oasis, coupole, arche, lanterne, tapis, zellige, poterie, pierre };
type Pose = [keyof typeof PIECES, number, number, number?];
/** Composition des terrains de la série : ce qui habite les creux de leurs murs. [élément, x, y, taille] */
const POSES: Record<string, Pose[]> = {
  'a-oasis': [['oasis', 316, 300, 1], ['palmier', 40, 40, 0.8], ['lanterne', 296, 244, 0.9], ['zellige', 308, 364, 0.8]],
  'a-dunes': [['palmier', 26, 316, 0.9], ['lanterne', 36, 268, 0.9], ['oasis', 334, 288, 0.9], ['palmier', 34, 44, 0.9], ['palmier', 322, 46, 0.8]],
  'a-palais': [['coupole', 42, 92, 1.05], ['lanterne', 66, 166, 1], ['palmier', 322, 62, 1], ['arche', 322, 140, 0.9], ['palmier', 30, 44, 0.75], ['palmier', 34, 476, 0.85], ['zellige', 40, 540, 0.9], ['poterie', 322, 452, 0.95], ['oasis', 332, 518, 0.9]],
  'a-caravanes': [['lanterne', 78, 462, 0.85], ['pierre', 130, 463, 0.8], ['poterie', 34, 462, 0.8], ['lanterne', 282, 327, 0.85], ['poterie', 322, 328, 0.8], ['lanterne', 70, 191, 0.85], ['zellige', 30, 191, 0.7], ['palmier', 332, 38, 0.9], ['palmier', 26, 36, 0.9], ['coupole', 180, 34, 0.75], ['palmier', 334, 572, 0.8]],
  'a-cite': [['coupole', 50, 30, 0.72], ['palmier', 314, 28, 0.85], ['poterie', 34, 374, 0.85], ['lanterne', 324, 300, 0.85]],
  'a-labyrinthe': [['coupole', 46, 46, 0.85], ['palmier', 314, 552, 0.85]],
  cible26: [['oasis', 290, 318, 0.95], ['lanterne', 214, 318, 0.9]],
  cible33: [['oasis', 290, 318, 0.95], ['lanterne', 214, 318, 0.9]],
};
export const posesDe = (c: Course) => (POSES[c.id.split('~')[0]] ?? []).map(([k, x, y, s]) => ({ f: PIECES[k], x: c.id.endsWith('~m') ? 360 - x : x, y, s: s ?? 1 }));

// ---------------------------------------------------------------- lueurs
const lieux = new WeakMap<Course, [number, number, number][]>();
/** Retient où sont les lanternes du dessin fixe, pour les faire vivre. */
export const allume = (c: Course, l: { f: unknown; x: number; y: number; s: number }[]) => lieux.set(c, l.filter((o) => o.f === lanterne).map((o) => [o.x, o.y, o.s]));
let lueur: HTMLCanvasElement | null = null;
const halo = () => { if (!lueur) { lueur = document.createElement('canvas'); lueur.width = lueur.height = 64; const q = lueur.getContext('2d')!, r = q.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,240,180,.95)'); r.addColorStop(0.25, 'rgba(255,200,96,.55)'); r.addColorStop(1, 'rgba(255,160,60,0)'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); } return lueur; };
/** Flamme des lanternes : une respiration lente, chacune à son rythme. */
export function feux(g: Ctx, c: Course, t: number) { for (const [x, y, s] of lieux.get(c) ?? []) { const a = 0.62 + 0.2 * Math.sin(t * 2.1 + x) + 0.1 * Math.sin(t * 5.3 + y), R = (19 + 3 * Math.sin(t * 1.7 + x)) * s; g.globalAlpha = a; g.drawImage(halo(), x - R, y + 1 - R, R * 2, R * 2); } g.globalAlpha = 1; }
