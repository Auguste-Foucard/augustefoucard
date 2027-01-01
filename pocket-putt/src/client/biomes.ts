/** Dessin des environnements : matières, décor, eau et ambiance. Le choix de l'environnement est dans skins.ts. */
import { arbre } from './alentours.ts';
import { feux } from './arabie.ts';
import { inPoly, sizeOf, type Bump, type Course, type V } from '../shared/course.ts';
import { surfaceAt } from '../shared/physics.ts';
import { disc, poly, shade } from './render.ts';
import { BIOMES, biomeOf, hash, type BiomeId, type Mood, type Tile } from './skins.ts';

type Ctx = CanvasRenderingContext2D;
// ---------------------------------------------------------------- matières des bordures
const tiles = new Map<Tile, HTMLCanvasElement>();
/** [largeur, hauteur, dessin] : un petit carreau répété, dans les unités du terrain. */
const TILES: Record<Tile, [number, number, (q: Ctx) => void]> = {
  bambou: [26, 12, (q) => { q.fillStyle = '#c99f55'; q.fillRect(0, 0, 26, 12); for (const y of [0, 6]) { q.fillStyle = '#e3c37c'; q.fillRect(0, y + 1, 26, 2); q.fillStyle = '#8f6a30'; q.fillRect(0, y + 5.2, 26, 0.8); const x = y ? 17 : 4; q.fillRect(x, y, 1.6, 5.4); q.fillStyle = '#f0d999'; q.fillRect(x + 1.6, y + 0.6, 1, 4.4); } }],
  basalte: [24, 20.8, (q) => { q.fillStyle = '#3a2d31'; q.fillRect(0, 0, 24, 20.8); const h = (x: number, y: number, c: string) => { q.fillStyle = c; q.beginPath(); for (let i = 0; i < 6; i++) q.lineTo(x + 6.2 * Math.sin(i * 1.0472), y + 6.2 * Math.cos(i * 1.0472)); q.fill(); }; for (const [x, y, c] of [[0, 0, '#73636a'], [12, 0, '#66575e'], [24, 0, '#73636a'], [6, 10.4, '#7d6d74'], [18, 10.4, '#6b5c63'], [0, 20.8, '#73636a'], [12, 20.8, '#66575e'], [24, 20.8, '#73636a']] as [number, number, string][]) h(x, y, c); }],
  corail: [24, 24, (q) => { q.fillStyle = '#fbe9c4'; q.fillRect(0, 0, 24, 24); for (const [x, y, r, c] of [[5, 5, 3.4, '#f0d3a0'], [16, 9, 2.6, '#ffffff'], [9, 17, 2.8, '#f3a892'], [20, 20, 3, '#eed09b'], [21, 2, 1.6, '#f3a892']] as [number, number, number, string][]) disc(q, x, y, r, c); }],
  rondin: [30, 14, (q) => { q.fillStyle = '#8f5b34'; q.fillRect(0, 0, 30, 14); for (const y of [0, 7]) { q.fillStyle = '#b07a49'; q.fillRect(0, y + 1, 30, 2.2); q.fillStyle = '#55331c'; q.fillRect(0, y + 6.1, 30, 0.9); q.fillStyle = '#7a4b29'; q.fillRect(y ? 14 : 3, y + 3.8, 11, 0.9); } q.fillStyle = '#55331c'; q.fillRect(9, 0, 1, 7); q.fillRect(24, 7, 1, 7); }],
  marbre: [32, 20, (q) => { q.fillStyle = '#a4947a'; q.fillRect(0, 0, 32, 20); const b = (x: number, y: number, w: number, c: string) => { q.fillStyle = c; q.fillRect(x, y, w, 9); q.fillStyle = 'rgba(255,255,255,.55)'; q.fillRect(x, y, w, 1.4); }; b(0.5, 0.5, 31, '#ece1cb'); b(-15.5, 10.5, 31, '#e2d6bd'); b(16.5, 10.5, 31, '#f0e7d4'); q.fillStyle = '#b8a88c'; q.fillRect(7, 5, 4, 0.9); q.fillRect(22, 15, 5, 0.9); }],
  nuit: [24, 24, (q) => { q.fillStyle = '#4c61a8'; q.fillRect(0, 0, 24, 24); q.fillStyle = '#5b72bd'; q.fillRect(0, 0, 12, 12); q.fillRect(12, 12, 12, 12); disc(q, 6, 18, 1.5, '#ffe08a'); disc(q, 18, 6, 1.5, '#ffe08a'); }],
  mousse: [28, 22, (q) => { q.fillStyle = '#4b3a68'; q.fillRect(0, 0, 28, 22); const b = (x: number, y: number, w: number, c: string) => { q.fillStyle = c; q.beginPath(); q.roundRect(x, y, w, 9.6, 3); q.fill(); }; b(0.7, 0.6, 15, '#8a72ad'); b(17, 0.6, 10.4, '#7c659e'); b(-6, 11.6, 14, '#7c659e'); b(9.4, 11.6, 12, '#9079b4'); b(22, 11.6, 14, '#7c659e'); for (const [x, y, r] of [[5, 1.6, 2.4], [8, 1, 1.8], [19, 12.4, 2.4], [15, 12, 1.7]]) disc(q, x, y, r, '#63b57e'); }],
  nacre: [30, 20, (q) => { q.fillStyle = '#c5bde0'; q.fillRect(0, 0, 30, 20); const b = (x: number, y: number, w: number, c: string) => { q.fillStyle = c; q.beginPath(); q.roundRect(x, y, w, 9, 2.4); q.fill(); }; b(0.5, 0.5, 29, '#ffffff'); b(-14.5, 10.5, 29, '#f3effc'); b(15.5, 10.5, 29, '#ffffff'); q.fillStyle = '#f3cc62'; q.fillRect(13, 3.6, 4, 2.8); q.fillRect(-2, 13.6, 4, 2.8); q.fillRect(28, 13.6, 4, 2.8); }],
  gres: [40, 20, (q) => { q.fillStyle = '#b37a42'; q.fillRect(0, 0, 40, 20); const b = (x: number, y: number, w: number, c: string) => { q.fillStyle = c; q.beginPath(); q.roundRect(x, y, w, 9, 1.6); q.fill(); q.fillStyle = 'rgba(255,240,205,.5)'; q.fillRect(x + 1, y, w - 2, 1.3); }, z = (x: number, y: number) => { q.fillStyle = '#1f8a8c'; q.beginPath(); q.moveTo(x - 3.2, y); q.lineTo(x, y - 3.2); q.lineTo(x + 3.2, y); q.lineTo(x, y + 3.2); q.fill(); disc(q, x, y, 1, '#f6ead0'); }; b(0.5, 0.5, 19, '#ecbd7c'); b(20.5, 0.5, 19, '#e3b06b'); b(-9.5, 10.5, 19, '#e6b471'); b(10.5, 10.5, 19, '#f0c588'); b(30.5, 10.5, 19, '#e6b471'); z(30, 5); z(0, 15); z(40, 15); }],
};
export function wall(g: Ctx, b: BiomeId): CanvasPattern | string {
  const id = BIOMES[b].tile, [w, h, draw] = TILES[id], k = 5; let t = tiles.get(id);
  if (!t) { t = document.createElement('canvas'); t.width = Math.round(w * k); t.height = Math.round(h * k); const q = t.getContext('2d')!; q.scale(t.width / w, t.height / h); draw(q); tiles.set(id, t); }
  const p = g.createPattern(t, 'repeat'); if (!p) return BIOMES[b].pal.edgeTop as string; p.setTransform(new DOMMatrix([w / t.width, 0, 0, h / t.height, 0, 0])); return p;
}
/** Plots ronds : même taille et même rebond, une matière par environnement. */
export function post(g: Ctx, b: Bump, id: BiomeId) {
  const { x, y, r } = b, p = BIOMES[id].pal as Record<string, string>;
  disc(g, x, y + 2.5, r, p.solidDark); disc(g, x, y, r, p.solid);
  if (id === 'japon') { disc(g, x - r * 0.1, y - r * 0.12, r * 0.74, p.solidTop); g.fillStyle = '#7fae62'; g.beginPath(); g.ellipse(x + r * 0.2, y + r * 0.25, r * 0.5, r * 0.36, -0.5, 0, 7); g.fill(); }
  else if (id === 'volcanique') { disc(g, x, y, r * 0.78, p.solidTop); disc(g, x, y, r * 0.5, '#2f2529'); disc(g, x, y, r * 0.36, '#ff8a35'); disc(g, x, y, r * 0.17, '#ffe07a'); }
  else if (id === 'lagon') { disc(g, x, y, r * 0.82, p.solidTop); g.strokeStyle = p.solid; g.lineWidth = Math.max(1.4, r * 0.1); g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i * 0.8976; g.moveTo(x + Math.cos(a) * r * 0.24, y + Math.sin(a) * r * 0.24); g.lineTo(x + Math.cos(a) * r * 0.66, y + Math.sin(a) * r * 0.66); } g.stroke(); }
  else if (id === 'automne') { disc(g, x, y, r - 3, '#e0b67c'); g.strokeStyle = '#b98a52'; g.lineWidth = 1.5; for (let q = r - 7; q > 2; q -= 4.5) { g.beginPath(); g.arc(x + 1, y, q, 0, 7); g.stroke(); } }
  else if (id === 'antique') { g.strokeStyle = p.solidDark; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * 0.5236; g.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.97); } g.stroke(); disc(g, x, y, r * 0.78, p.solidTop); disc(g, x, y, r * 0.42, p.solid); disc(g, x, y, r * 0.32, p.solidTop); }
  else if (id === 'nuit') { disc(g, x, y, r * 0.8, '#2a3768'); disc(g, x, y, r * 0.62, '#ffd66e'); disc(g, x - r * 0.12, y - r * 0.14, r * 0.34, '#fff4c9'); }
  else if (id === 'enchantee') { disc(g, x, y, r, '#8d4fc0'); disc(g, x - r * 0.08, y - r * 0.1, r * 0.8, '#b173e0'); for (const [a, d, q] of [[0.4, 0.5, 0.17], [2, 0.55, 0.14], [3.6, 0.45, 0.19], [5.2, 0.58, 0.13]]) disc(g, x + Math.cos(a) * r * d, y + Math.sin(a) * r * d, r * q, '#f1e2ff'); }
  else if (id === 'arabie') { disc(g, x, y, r * 0.84, p.solidTop); disc(g, x, y, r * 0.64, '#1f8a8c'); for (const [q, c] of [[0.56, '#f6ead0'], [0.36, '#c8553d']] as const) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * 0.3927, d = r * q * (i % 2 ? 0.765 : 1); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.fill(); } }
  else { disc(g, x, y, r * 0.86, '#ffffff'); disc(g, x, y, r * 0.56, '#f3cc62'); disc(g, x, y, r * 0.4, '#fff3cf'); }
}

// ---------------------------------------------------------------- décor autour du terrain
const dots = (g: Ctx, c: string, l: number[][]) => l.forEach(([x, y, r]) => disc(g, x, y, r, c));
export const DECOR: Record<string, (g: Ctx, r: () => number) => void> = {
  cerisier(g, r) { arbre(g, r, 0.98, [['#b9577f', '#e58fb0', '#f5b6cb', '#ffe3ec']]); dots(g, '#ffe9f0', [[7, -9, 2.4], [-13, 2, 2.2], [4, 7, 2.6], [12, 1, 2]]); },
  lanterne(g) { shade(g, 3, 13, 15, 6); g.fillStyle = '#7e877f'; g.fillRect(-4, 0, 8, 13); g.fillRect(-9, 10, 18, 4); g.fillStyle = '#9aa39a'; g.fillRect(-8, -9, 16, 10); g.fillStyle = '#ffd777'; g.fillRect(-4.5, -7, 9, 6.5); poly(g, [[-14, -8], [-9, -16], [9, -16], [14, -8]]); g.fillStyle = '#6c756d'; g.fill(); disc(g, 0, -17, 3, '#6c756d'); },
  galets(g) { shade(g, 2, 6, 19, 8); for (const [x, y, w, h, c] of [[-8, 1, 10, 7, '#8f9a92'], [8, 3, 8, 6, '#a9b3aa'], [0, -6, 7, 5, '#b9c2b8']] as [number, number, number, number, string][]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); } g.fillStyle = '#7fae62'; g.beginPath(); g.ellipse(-10, -1, 5, 3, 0, 0, 7); g.fill(); },
  bambous(g) { shade(g, 4, 14, 16, 6); g.lineCap = 'round'; for (const [x, h] of [[-8, 20], [0, 26], [8, 17]]) { g.strokeStyle = '#5f9a48'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 12); g.lineTo(x, 12 - h); g.stroke(); g.fillStyle = '#d6e8a0'; for (let y = 6; y > 12 - h; y -= 7) g.fillRect(x - 2.5, y, 5, 1.2); g.fillStyle = '#7dbb5c'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * 5, 10 - h, 6, 2.2, s * 0.5, 0, 7); g.fill(); } } },
  cratere(g) { shade(g, 4, 9, 23, 11); poly(g, [[-22, 9], [-11, -9], [11, -9], [22, 9], [12, 14], [-13, 14]]); g.fillStyle = '#3b2c2f'; g.fill(); poly(g, [[-15, 5], [-9, -8], [2, -8], [-4, 9]]); g.fillStyle = '#64525a'; g.fill(); g.fillStyle = '#cf3b1a'; g.beginPath(); g.ellipse(0, -9, 11, 4.4, 0, 0, 7); g.fill(); g.fillStyle = '#ffb03c'; g.beginPath(); g.ellipse(0, -9, 7, 2.5, 0, 0, 7); g.fill(); },
  coulee(g) { for (const [k, c] of [[1, '#33262a'], [0.78, '#d9481c'], [0.5, '#ffab3a']] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(-5, 1, 15 * k, 8 * k, 0.1, 0, 7); g.ellipse(9, -2, 10 * k, 6 * k, -0.2, 0, 7); g.fill(); } },
  souche(g) { shade(g, 3, 12, 11, 5); g.lineCap = 'round'; g.strokeStyle = '#2b2125'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 12); g.lineTo(0, -8); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(-10, -11); g.moveTo(0, -4); g.lineTo(9, -15); g.stroke(); },
  cocotier(g) { ilot(g); g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = i * 0.9; g.strokeStyle = i % 2 ? '#43ab5a' : '#2f8f4c'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(Math.cos(a) * 12, Math.sin(a) * 12 - 7, Math.cos(a) * 21, Math.sin(a) * 21 - 2); g.stroke(); } disc(g, -2, -1, 3.6, '#8a5a2f'); disc(g, 3, -4, 3.2, '#a06d3a'); },
  coraux(g) { g.globalAlpha = 0.85; g.lineCap = 'round'; for (const [x, c] of [[-8, '#f0846f'], [7, '#f7b45e']] as const) { g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 9); g.lineTo(x, -5); g.moveTo(x, 4); g.lineTo(x - 6, -3); g.moveTo(x, 1); g.lineTo(x + 6, -7); g.stroke(); } g.globalAlpha = 1; },
  ilot(g) { ilot(g); disc(g, -5, 0, 6, '#4fae5f'); disc(g, 4, 2, 5, '#6cc573'); },
  erable(g, r) { arbre(g, r, 1, [['#8f3320', '#c4502a', '#e27a3e', '#f7b06a']]); }, erableor(g, r) { arbre(g, r, 0.96, [['#a96d18', '#d8982a', '#f0bd4c', '#ffe08f']]); },
  citrouille(g) { shade(g, 2, 8, 14, 5); for (const [x, c] of [[-7, '#d9701f'], [7, '#d9701f'], [0, '#f08a30']] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(x, 1, 7.5, 8.5, 0, 0, 7); g.fill(); } g.fillStyle = '#5d7a35'; g.fillRect(-1.6, -12, 3.4, 5); },
  tas(g) { shade(g, 2, 6, 19, 7); const c = ['#cf5a2e', '#e2a52f', '#a94a26', '#ec8646']; for (let i = 0; i < 12; i++) { const a = i * 2.4, q = 3 + i * 1.05; g.fillStyle = c[i % 4]; g.beginPath(); g.ellipse(Math.cos(a) * q * 1.25, Math.sin(a) * q * 0.5, 5, 2.8, a, 0, 7); g.fill(); } },
  champignon(g) { shade(g, 2, 9, 11, 4); g.fillStyle = '#f5e6cb'; g.fillRect(-3, 0, 6, 9); g.fillStyle = '#a5542f'; g.beginPath(); g.arc(0, 1, 11, Math.PI, 0); g.fill(); g.fillStyle = '#c97546'; g.beginPath(); g.arc(-2, 0, 7, Math.PI, 0); g.fill(); },
  colonne(g) { shade(g, 4, 15, 16, 6); g.fillStyle = '#a4947a'; g.fillRect(-12, 9, 24, 6); g.fillStyle = '#efe6d2'; g.fillRect(-8, -14, 16, 24); g.fillStyle = '#cbbd9f'; for (const x of [-4.5, 0, 4.5]) g.fillRect(x - 0.8, -13, 1.6, 23); poly(g, [[-11, -14], [-9, -20], [-2, -17], [4, -22], [11, -17], [11, -14]]); g.fillStyle = '#d8cbb2'; g.fill(); },
  olivier(g, r) { arbre(g, r, 0.86, [['#5d7039', '#7b9250', '#9fb573', '#c3d49a']]); dots(g, '#4e4a5c', [[6, -5, 1.8], [-9, 4, 1.8], [3, 8, 1.8]]); },
  amphore(g) { shade(g, 3, 13, 10, 4); g.strokeStyle = '#a4572f'; g.lineWidth = 2.6; g.beginPath(); g.arc(-7, -7, 5, 1.6, 4.9); g.moveTo(8, -12); g.arc(7, -7, 5, -1.6, 1.5); g.stroke(); g.fillStyle = '#c8703f'; g.beginPath(); g.ellipse(0, 2, 9, 12, 0, 0, 7); g.fill(); g.fillRect(-4, -15, 8, 8); g.fillRect(-6, -17, 12, 3); g.fillStyle = '#7c3c20'; g.fillRect(-8.6, -1, 17.2, 3.4); },
  debris(g) { shade(g, 3, 7, 18, 6); g.fillStyle = '#d8cbb2'; g.save(); g.rotate(-0.25); g.fillRect(-17, -5, 26, 12); g.fillStyle = '#f3ead7'; g.fillRect(-17, -5, 26, 4); g.restore(); disc(g, 14, 5, 5, '#cdbfa5'); },
  lampadaire(g) { const h = g.createRadialGradient(0, -8, 2, 0, -8, 34); h.addColorStop(0, 'rgba(255,214,110,.55)'); h.addColorStop(1, 'rgba(255,214,110,0)'); g.fillStyle = h; g.fillRect(-34, -42, 68, 68); shade(g, 2, 14, 7, 3); g.fillStyle = '#0f1733'; g.fillRect(-2, -6, 4, 20); disc(g, 0, -9, 8, '#0f1733'); disc(g, 0, -9, 5.8, '#ffe9a0'); },
  sapinnuit(g) { shade(g, 6, 12, 21, 11); for (const [r, c] of [[21, '#13254a'], [15, '#1c3560'], [9, '#284a7a']] as const) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, q = i % 2 ? r * 0.78 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q - (21 - r) * 0.25); } g.fill(); } },
  buissonnuit(g) { shade(g, 3, 9, 16, 7); dots(g, '#1c3b56', [[-7, 2, 10], [8, 3, 9]]); disc(g, 0, -3, 11, '#285570'); disc(g, -3, -6, 5, '#3a7285'); },
  champigeant(g) { shade(g, 4, 13, 18, 7); g.fillStyle = '#e8dcf5'; g.beginPath(); g.roundRect(-6, -2, 12, 16, 4); g.fill(); g.fillStyle = '#8d4fc0'; g.beginPath(); g.ellipse(0, -3, 21, 14, 0, Math.PI, 0); g.fill(); g.fillStyle = '#b173e0'; g.beginPath(); g.ellipse(-3, -5, 14, 9, 0, Math.PI, 0); g.fill(); dots(g, '#f6eaff', [[-10, -7, 2.6], [1, -11, 3], [11, -6, 2.2]]); },
  arbremagique(g, r) { arbre(g, r, 1, [['#1c4455', '#2b6873', '#489590', '#86cdb9']]); dots(g, '#c7f5d8', [[8, -8, 1.8], [-13, 3, 1.6], [4, 8, 1.8]]); },
  cristal(g) { shade(g, 2, 11, 14, 5); for (const [x, h, w, a, b] of [[-7, 17, 6, '#5fc6d8', '#b4f0f2'], [7, 14, 6, '#5fc6d8', '#b4f0f2'], [0, 25, 8, '#74dbe4', '#d8fbf8']] as [number, number, number, string, string][]) { poly(g, [[x - w, 10], [x - w, 14 - h], [x, 5 - h], [x + w, 14 - h], [x + w, 10]]); g.fillStyle = a; g.fill(); poly(g, [[x - w, 10], [x - w, 14 - h], [x, 5 - h], [x, 10]]); g.fillStyle = b; g.fill(); } },
  fougere(g) { g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = -2.9 + i * 0.52; g.strokeStyle = i % 2 ? '#3f8f78' : '#57ad8c'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 9); g.quadraticCurveTo(Math.cos(a) * 10, Math.sin(a) * 14, Math.cos(a) * 19, Math.sin(a) * 11); g.stroke(); } },
  nuage(g) { g.globalAlpha = 0.8; dots(g, '#ffffff', [[-18, 3, 12], [0, -3, 17], [18, 3, 13], [2, 7, 14]]); g.globalAlpha = 1; },
  ilotvolant(g) { poly(g, [[-20, 0], [20, 0], [9, 13], [2, 21], [-7, 14]]); g.fillStyle = '#a58a6e'; g.fill(); poly(g, [[-20, 0], [0, 0], [-4, 15], [-7, 14]]); g.fillStyle = '#c2a686'; g.fill(); g.fillStyle = '#7fc25a'; g.beginPath(); g.ellipse(0, 0, 21, 8, 0, 0, 7); g.fill(); g.fillStyle = '#a0dc74'; g.beginPath(); g.ellipse(-2, -1.5, 16, 5, 0, 0, 7); g.fill(); disc(g, 4, -7, 7, '#58ad55'); disc(g, 2, -10, 4, '#7dcc6e'); },
};
function ilot(g: Ctx) { for (const [x, y, c] of [[27, 15, 'rgba(242,255,251,.55)'], [23, 12, '#f5dfa6'], [19, 9, '#fdeec4']] as const) { g.fillStyle = c; g.beginPath(); g.ellipse(0, 6, x, y, 0, 0, 7); g.fill(); } }

// ---------------------------------------------------------------- eau
const Q = 5, hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export interface Water { w: number; h: number; d: Float32Array; img: HTMLCanvasElement | null; waves: Path2D[] }
const waters = new WeakMap<Course, Water | null>();
/** Distance au bord, mesurée une fois sur une grille : elle donne le dégradé, les vagues qui longent la rive et la place des reflets. */
export function water(c: Course, p: { liquid: string; liquid2: string; shallow?: string }): Water | null {
  const seen = waters.get(c); if (seen !== undefined) return seen;
  if (!c.grounds?.some((s) => s.s === 'water')) { waters.set(c, null); return null; }
  const [W, H] = sizeOf(c), w = Math.ceil(W / Q) + 1, h = Math.ceil(H / Q) + 1, d = new Float32Array(w * h), open = c.theme === 'iles'; // archipel : la mer continue au-delà du terrain
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = i * Q, y = j * Q; d[j * w + i] = (open || inPoly(c.outline, x, y)) && surfaceAt(c, x, y) === 'water' && !c.solids?.some((s) => inPoly(s.p, x, y)) ? 1e3 : 0; }
  const pass = (a: number, b: number, s: number) => { for (let j = a; j !== b; j += s) for (let k = 0; k < w; k++) { const i = s > 0 ? k : w - 1 - k, n = j * w + i; let v = d[n]; if (!v) continue; const at = (x: number, y: number, z: number) => { if (x >= 0 && x < w && y >= 0 && y < h) v = Math.min(v, d[y * w + x] + z); }; at(i - s, j, Q); at(i, j - s, Q); at(i - s, j - s, Q * 1.414); at(i + s, j - s, Q * 1.414); d[n] = v; } };
  pass(0, h, 1); pass(h - 1, -1, -1);
  const img = document.createElement('canvas'); img.width = w; img.height = h; const q = img.getContext('2d')!, o = q.createImageData(w, h), a = hex(p.shallow ?? p.liquid), b = hex(p.liquid), e = hex(p.liquid2);
  for (let n = 0; n < d.length; n++) { const v = d[n], u = open ? Math.min(1, v / 26) * 2 : v < 20 ? v / 20 : 1 + Math.min(1, (v - 20) / 62), [f, t, k] = open ? [a, e, u / 2] : u < 1 ? [a, b, u] : [b, e, u - 1]; for (let z = 0; z < 3; z++) o.data[n * 4 + z] = f[z] + (t[z] - f[z]) * k; o.data[n * 4 + 3] = 255; }
  q.putImageData(o, 0, 0);
  // Les vagues : la ligne à égale distance de la rive, à plusieurs distances.
  const waves = [17, 14, 11, 8].map((l) => { const s = new Path2D(); for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const v = [d[j * w + i], d[j * w + i + 1], d[(j + 1) * w + i + 1], d[(j + 1) * w + i]]; let m = 0; for (let k = 0; k < 4; k++) if (v[k] > l) m |= 1 << k; if (!m || m === 15) continue;
    const X = i * Q, Y = j * Q, E = [[X, Y], [X + Q, Y], [X + Q, Y + Q], [X, Y + Q]], pt: number[][] = [];
    for (let k = 0; k < 4; k++) { const z = (k + 1) % 4; if (v[k] > l !== v[z] > l) { const u = (l - v[k]) / (v[z] - v[k]); pt.push([E[k][0] + (E[z][0] - E[k][0]) * u, E[k][1] + (E[z][1] - E[k][1]) * u]); } }
    for (let k = 0; k + 1 < pt.length; k += 2) { s.moveTo(pt[k][0], pt[k][1]); s.lineTo(pt[k + 1][0], pt[k + 1][1]); }
  } return s; });
  const r = { w, h, d, img, waves }; waters.set(c, r); return r;
}
export const depth = (o: Water, x: number, y: number) => o.d[Math.round(y / Q) * o.w + Math.round(x / Q)] ?? 0;
/** Étend l'image de la grille sur le terrain, adoucie par le navigateur. */
export function pour(g: Ctx, o: Water) { g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(o.img!, -Q / 2, -Q / 2, o.w * Q, o.h * Q); }

// ---------------------------------------------------------------- ambiance
interface Bit { x: number; y: number; o: number; s: number; k: number }
const NATURAL: Partial<Record<Course['theme'], Mood[]>> = { jardin: ['papillons'], foret: ['vertes'], neige: ['flocons'], iles: ['nuages'], volcan: ['braises'] };
const COUNT: Record<Mood, number> = { petales: 9, braises: 9, feuilles: 9, olives: 6, vertes: 6, lucioles: 12, etoiles: 16, nuages: 4, flocons: 12, papillons: 3, houle: 12, sable: 20 };
const LEAF: Partial<Record<Mood, string[]>> = { petales: ['#f7b3cb', '#ffd9e5'], feuilles: ['#d9602c', '#efb23c', '#b0431f'], olives: ['#8ca25c', '#b3c486'], vertes: ['#8fc45a', '#5f9a3f'] };
let glow: HTMLCanvasElement | null = null;
/** Une seule petite image de lueur pour toutes les lucioles : bien moins cher qu'un flou à chaque image. */
const halo = () => { if (!glow) { glow = document.createElement('canvas'); glow.width = glow.height = 48; const q = glow.getContext('2d')!, r = q.createRadialGradient(24, 24, 1, 24, 24, 24); r.addColorStop(0, '#fffbd0'); r.addColorStop(0.18, 'rgba(238,255,150,.9)'); r.addColorStop(0.5, 'rgba(200,255,130,.25)'); r.addColorStop(1, 'rgba(200,255,130,0)'); q.fillStyle = r; q.fillRect(0, 0, 48, 48); } return glow; };
/** Quelques éléments vivants, comptés sur les doigts. Ils s'effacent au-dessus du terrain pour ne jamais gêner la lecture. */
export class Ambience {
  private bits: { m: Mood; l: Bit[] }[] = []; private c: Course; private out: Path2D;
  constructor(c: Course, still: boolean) {
    this.c = c; const b = biomeOf(c), h = hash(c.id + (b ?? '')); let n = h; const r = () => ((n = Math.imul(n ^ (n >>> 13), 0x2c1b3c6d) + 0x9e3779b9) >>> 8) / 0x1000000;
    if (!still && !c.deco) for (const m of b ? BIOMES[b].mood : NATURAL[c.theme] ?? []) this.bits.push({ m, l: Array.from({ length: COUNT[m] }, (_, i) => ({ x: r(), y: r(), o: r() * 6.283, s: 0.8 + r() * 0.4, k: i })) });
    this.out = new Path2D(); this.out.rect(-4000, -4000, 12000, 12000); c.outline.forEach((q: V, i) => (i ? this.out.lineTo(q[0], q[1]) : this.out.moveTo(q[0], q[1]))); this.out.closePath();
  }
  /** `box` : partie visible du terrain, en unités. */
  draw(g: Ctx, t: number, box: number[]) {
    const [x0, y0, x1, y1] = box, w = x1 - x0 + 60, h = y1 - y0 + 60, mod = (a: number, b: number) => ((a % b) + b) % b, at = (x: number, y: number) => [x0 - 30 + mod(x - x0 + 30, w), y0 - 30 + mod(y - y0 + 30, h)];
    if (biomeOf(this.c) === 'arabie') { g.save(); g.clip(this.out, 'evenodd'); feux(g, this.c, t); g.restore(); }
    for (const { m, l } of this.bits) {
      // Sable porté par le vent : de fins filets, en deux teintes, toujours hors du terrain.
      if (m === 'sable') { g.save(); g.clip(this.out, 'evenodd'); g.lineCap = 'round'; for (const c of [0, 1]) { g.strokeStyle = c ? '#fff1c9' : '#c98544'; g.lineWidth = c ? 1.5 : 1.1; g.globalAlpha = 0.55 + 0.2 * Math.sin(t * 0.6 + c * 2); g.beginPath(); for (const q of l) { if (q.k % 2 !== c) continue; const [x, y] = at(q.x * w + t * 46 * q.s, q.y * h + t * 7 + Math.sin(t * 0.9 + q.o) * 7), e = 5 + 9 * Math.abs(Math.sin(t * 0.7 + q.o)); g.moveTo(x - e, y - e * 0.16); g.quadraticCurveTo(x, y + 1.6, x + e, y + e * 0.1); } g.stroke(); } g.restore(); g.globalAlpha = 1; continue; }
      if (m === 'nuages') { g.save(); g.clip(this.out, 'evenodd'); for (const q of l) { const [x, y] = [x0 - 60 + mod(q.x * 1.4 * w + t * (5 + q.k * 2), w + 120), y0 + ((q.k + 0.5) / l.length) * h]; g.fillStyle = '#ffffff'; g.globalAlpha = 0.6; g.beginPath(); for (const [a, b, r] of [[-20, 3, 11], [0, -3, 16], [19, 3, 12], [2, 6, 13]]) { g.moveTo(x + (a + r) * q.s, y + b * q.s); g.arc(x + a * q.s, y + b * q.s, r * q.s, 0, 7); } g.fill(); } g.restore(); g.globalAlpha = 1; continue; }
      if (m === 'houle') { g.save(); g.clip(this.out, 'evenodd'); g.strokeStyle = '#eafffb'; g.lineWidth = 2; g.lineCap = 'round'; for (const q of l) { const u = (t * 0.28 + q.o) % 1.6; if (u > 1) continue; const [x, y] = at(q.x * w + x0, q.y * h + y0), e = 7 + u * 9; g.globalAlpha = Math.sin(u * Math.PI) * 0.7; g.beginPath(); g.moveTo(x - e, y); g.quadraticCurveTo(x - e / 2, y - 5, x, y); g.quadraticCurveTo(x + e / 2, y - 5, x + e, y); g.stroke(); } g.restore(); g.globalAlpha = 1; continue; }
      for (const q of l) {
        const sway = Math.sin(t * 0.7 + q.o), [x, y] = m === 'etoiles' ? at(q.x * w, q.y * h) : m === 'lucioles' || m === 'papillons' ? at(q.x * w + Math.sin(t * 0.23 + q.o) * 46, q.y * h + Math.cos(t * 0.31 + q.o * 2) * 34) : m === 'braises' ? at(q.x * w + sway * 8, q.y * h - t * 17 * q.s) : at(q.x * w + sway * 20 + t * 5, q.y * h + t * 15 * q.s);
        const over = inPoly(this.c.outline, x, y); if (over && (m === 'etoiles' || m === 'papillons')) continue; const k = over ? 0.45 : 0.95;
        if (m === 'lucioles') { const a = Math.max(0, Math.sin(t * 1.3 + q.o * 3)); if (a > 0.02) { g.globalAlpha = a * k; g.drawImage(halo(), x - 9, y - 9, 18, 18); } }
        else if (m === 'etoiles') { const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.8 + q.o)), r = 2.6 * q.s; g.globalAlpha = a; g.fillStyle = '#fff2c0'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.3, y - r * 0.3); g.lineTo(x + r, y); g.lineTo(x + r * 0.3, y + r * 0.3); g.lineTo(x, y + r); g.lineTo(x - r * 0.3, y + r * 0.3); g.lineTo(x - r, y); g.lineTo(x - r * 0.3, y - r * 0.3); g.fill(); }
        else if (m === 'braises') { g.globalAlpha = k * (0.55 + 0.45 * Math.sin(t * 5 + q.o)); disc(g, x, y, 1.7 * q.s, q.k % 2 ? '#ffb03c' : '#ff7a35'); }
        else if (m === 'flocons') { g.globalAlpha = k * 0.9; disc(g, x, y, 1.9 * q.s, '#ffffff'); }
        else if (m === 'papillons') { const f = Math.abs(Math.sin(t * 9 + q.o)) * 0.8 + 0.2; g.globalAlpha = 1; g.fillStyle = ['#ffd84a', '#ffffff', '#ff9a8a'][q.k % 3]; g.beginPath(); g.ellipse(x - 3 * f, y, 3.4 * f, 4, 0.4, 0, 7); g.ellipse(x + 3 * f, y, 3.4 * f, 4, -0.4, 0, 7); g.fill(); g.fillStyle = '#4a3a30'; g.fillRect(x - 0.6, y - 3, 1.2, 6); }
        else { const c = LEAF[m]!, a = t * 0.9 * q.s + q.o, f = 0.35 + 0.65 * Math.abs(Math.cos(t * 1.1 + q.o)); g.globalAlpha = k; g.fillStyle = c[q.k % c.length]; g.beginPath(); g.ellipse(x, y, 4.2 * q.s, 2.3 * q.s * f, a, 0, 7); g.fill(); }
      }
      g.globalAlpha = 1;
    }
  }
}
