/** Rendu Canvas 2D. Le décor fixe est peint une seule fois sur un calque ; seul le vivant est redessiné à chaque image. */
import { SAISON_ART } from './saisons.ts';
import { type Bump, inPoly, inShape, sizeOf, type Course, type Force, type Shape, type Theme, type V } from '../shared/course.ts';
import { compile, gateOpen, moverCaps, pulseOn, segDist2, surfaceAt, HOLE_R, BALL_R, PAD_R } from '../shared/physics.ts';
import { teesOf } from '../shared/tee.ts';
import { ballOf, type Ball } from '../shared/data.ts';
import { art, large, effect, ready, texture } from './balls.ts';
import { idle } from './finish.ts';
import { alentours, azur, lisiere } from './alentours.ts';
import { biomeOf, natif } from './skins.ts';
import { allume, posesDe } from './arabie.ts';
import { Ambience, DECOR, depth, post, pour, wall, water, type Water } from './biomes.ts';

type Ctx = CanvasRenderingContext2D;
export interface View { s: number; ox: number; oy: number; w: number; h: number }
interface Pal { bg: string; bg2: string; g1: string; g2: string; edge: string; edgeTop: string; edgeDark: string; solid: string; solidTop: string; solidDark: string; liquid: string; liquid2: string; foam: string; /** eau près du bord */ shallow: string; sand: string; sand2: string; props: string[] }
const P = (o: Partial<Pal>): Pal => ({
  bg: '#3f9e52', bg2: '#369048', g1: '#72d168', g2: '#5fc05a', edge: '#d5e4ee', edgeTop: '#ffffff', edgeDark: '#5b7f95', solid: '#3f8f43', solidTop: '#5cb257', solidDark: '#2a6630',
  liquid: '#3fa9dc', liquid2: '#2b8cc4', foam: '#d8f4ff', shallow: '#86d6f0', sand: '#f3dd98', sand2: '#e2c678', props: ['bush', 'flower', 'tree', 'flower'], ...o,
});
export const PAL: Record<Theme, Pal> = {
  jardin: P({}),
  plage: P({ bg: '#f3cf92', bg2: '#e9bd7c', edge: '#e6d6b8', edgeTop: '#fff7e6', edgeDark: '#a98557', props: ['palm', 'shell', 'parasol', 'shell'] }),
  foret: P({ bg: '#3b7440', bg2: '#336638', g1: '#79b84e', g2: '#6dac45', edge: '#8a5a34', edgeTop: '#ad7a49', edgeDark: '#54341d', solid: '#7a5230', solidTop: '#c79a62', solidDark: '#4a2f1a', props: ['pine', 'tree', 'pine', 'mush'] }),
  desert: P({ bg: '#e2a95f', bg2: '#d69a50', g1: '#a9c65a', g2: '#9dbb50', edge: '#c96f42', edgeTop: '#e89464', edgeDark: '#86412a', sand: '#f7d58d', sand2: '#e4b969', props: ['cactus', 'rock', 'cactus', 'rock'] }),
  montagne: P({ bg: '#7f9a6d', bg2: '#728d61', g1: '#93cb67', g2: '#87c05c', edge: '#8b8f94', edgeTop: '#b5babf', edgeDark: '#565b62', solid: '#878d95', solidTop: '#aab0b8', solidDark: '#535962', props: ['rock', 'pine', 'rock', 'pine'] }),
  neige: P({ bg: '#e6f0f5', bg2: '#d5e4ed', g1: '#8fc779', g2: '#84bd6f', edge: '#a8703f', edgeTop: '#f7fbff', edgeDark: '#6b4527', solid: '#8fb9d6', solidTop: '#c7e2f3', solidDark: '#5d87a6', liquid: '#2f86b8', liquid2: '#1f6d9c', shallow: '#74bfdf', sand: '#f8fcff', sand2: '#d9e8f1', props: ['snowpine', 'snowman', 'snowpine', 'rock'] }),
  iles: P({ bg: '#79c8ee', bg2: '#79c8ee', g1: '#93d65f', g2: '#86cb54', edge: '#a7dbf4', edgeTop: '#d8f1fc', edgeDark: '#5fb0d8', liquid: '#79c8ee', liquid2: '#61b7e2', foam: '#ffffff', props: ['cloud'] }),
  chateau: P({ bg: '#6d8f58', bg2: '#62834f', edge: '#9a9488', edgeTop: '#c6c0b2', edgeDark: '#5f594e', solid: '#9a9488', solidTop: '#c0b9ab', solidDark: '#635d52', props: ['banner', 'bush', 'tree', 'banner'] }),
  volcan: P({ bg: '#59423f', bg2: '#4c3735', g1: '#93a957', g2: '#889e4e', edge: '#4e4044', edgeTop: '#77646a', edgeDark: '#2a2124', solid: '#54464a', solidTop: '#7b6a70', solidDark: '#2f2528', liquid: '#f0642c', liquid2: '#cf3f1c', foam: '#ffd05a', shallow: '#ffa23c', sand: '#b9a59c', sand2: '#a08c84', props: ['darkrock', 'ember', 'darkrock', 'darkrock'] }),
  usine: P({ bg: '#8d7f6d', bg2: '#807260', g1: '#86bd74', g2: '#7bb26a', edge: '#b5793a', edgeTop: '#d9a052', edgeDark: '#6f4720', solid: '#93887a', solidTop: '#b8ad9d', solidDark: '#5c5348', props: ['crate', 'gear', 'pipe', 'crate'] }),
};
const INK = '#2b2a33';
const BRICK = { edge: '#df4f3c', edgeTop: '#ee6a54', edgeDark: '#8e2419', solid: '#df4f3c', solidTop: '#f4806a', solidDark: '#8e2419' };
export const palOf = (c: Course): Pal => (c.pal || c.brick ? { ...PAL[c.theme], ...(c.brick ? BRICK : {}), ...c.pal } as Pal : PAL[c.theme]);
/** Appareil de briques, calé sur le terrain : rangs de 9 unités, joints décalés. */
let wallTile: HTMLCanvasElement | null = null;
function bricks(g: Ctx): CanvasPattern | string {
  if (!wallTile) { const t = (wallTile = document.createElement('canvas')), k = 6; t.width = 22 * k; t.height = 18 * k; const q = t.getContext('2d')!; q.scale(k, k); q.fillStyle = '#b93526'; q.fillRect(0, 0, 22, 18); const b = (x: number, y: number, w: number, c: string) => { q.fillStyle = c; q.fillRect(x, y, w, 7.9); q.fillStyle = 'rgba(255,220,205,.28)'; q.fillRect(x, y, w, 1.1); }; b(0.5, 0.5, 21, '#e65a45'); b(-10.5, 9.5, 21, '#db4c39'); b(11.5, 9.5, 21, '#ea6550'); }
  const p = g.createPattern(wallTile, 'repeat'); if (!p) return BRICK.edgeTop; p.setTransform(new DOMMatrix([1 / 6, 0, 0, 1 / 6, 0, 0])); return p;
}
function rng(seed: string) { let h = 9; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 0x5f356495); return () => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return ((h >>> 0) % 1e6) / 1e6; }; }
export const poly = (g: Ctx, p: V[], dy = 0) => { g.beginPath(); p.forEach((v, i) => (i ? g.lineTo(v[0], v[1] + dy) : g.moveTo(v[0], v[1] + dy))); g.closePath(); };
function shape(g: Ctx, s: Shape, dy = 0) {
  if ('rect' in s) { g.beginPath(); g.roundRect(s.rect[0], s.rect[1] + dy, s.rect[2], s.rect[3], 5); }
  else if ('circle' in s) { g.beginPath(); g.arc(s.circle[0], s.circle[1] + dy, s.circle[2], 0, 7); }
  else poly(g, s.poly, dy);
}
function bbox(s: Shape): [number, number, number, number] {
  if ('rect' in s) return s.rect;
  if ('circle' in s) return [s.circle[0] - s.circle[2], s.circle[1] - s.circle[2], s.circle[2] * 2, s.circle[2] * 2];
  const xs = s.poly.map((p) => p[0]), ys = s.poly.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
}
export const disc = (g: Ctx, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const shade = (g: Ctx, x: number, y: number, rx: number, ry = rx * 0.5) => { g.fillStyle = 'rgba(30,25,45,.18)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };

// ---------------------------------------------------------------- décor autour du terrain
const PROPS: Record<string, (g: Ctx, r: () => number) => void> = {
  bush(g) { shade(g, 3, 9, 17, 8); disc(g, -7, 2, 10, '#2f7a37'); disc(g, 8, 3, 9, '#2f7a37'); disc(g, 0, -3, 12, '#3f9444'); disc(g, -3, -7, 6, '#58ad55'); },
  flower(g, r) { const c = ['#ffd84a', '#ff7f6b', '#fff', '#e98bd0'][Math.floor(r() * 4)]; for (let k = 0; k < 3; k++) { const x = (k - 1) * 9, y = (k % 2) * 7; for (let i = 0; i < 5; i++) disc(g, x + Math.cos(i * 1.257) * 3, y + Math.sin(i * 1.257) * 3, 2.3, c); disc(g, x, y, 1.9, '#e79a2c'); } },
  tree(g) { shade(g, 6, 12, 26, 14); disc(g, 0, 0, 24, '#2c6b33'); disc(g, -2, -3, 20, '#3c8740'); disc(g, -6, -8, 12, '#54a14f'); disc(g, -9, -11, 5, '#77bd63'); },
  pine(g) { shade(g, 6, 12, 22, 12); for (const [r, c] of [[22, '#1f5231'], [16, '#2a6a3d'], [10, '#38824b'], [4, '#5aa364']] as const) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, q = i % 2 ? r * 0.78 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q - (22 - r) * 0.25); } g.fill(); } },
  snowpine(g) { PROPS.pine(g, Math.random); for (const [x, y, r] of [[-7, -9, 7], [6, -4, 6], [-2, 5, 7], [1, -10, 5]]) disc(g, x, y, r, '#fff'); },
  mush(g) { shade(g, 2, 5, 9, 5); disc(g, 0, 0, 8, '#d1453b'); disc(g, -3, -2, 2, '#fff'); disc(g, 3, 1, 1.7, '#fff'); disc(g, 1, -5, 1.4, '#fff'); },
  palm(g) { shade(g, 8, 14, 24, 13); g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = i * 0.9; g.strokeStyle = i % 2 ? '#3f9c4e' : '#2f8443'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * 14, Math.sin(a) * 14 - 5, Math.cos(a) * 25, Math.sin(a) * 25); g.stroke(); } disc(g, -2, 1, 4, '#8a5a2f'); disc(g, 3, -2, 3.6, '#a06d3a'); },
  shell(g) { shade(g, 1, 4, 7, 3); g.fillStyle = '#fff1e2'; g.beginPath(); g.moveTo(0, 6); g.arc(0, 0, 7, 0.4, 2.74, true); g.fill(); g.strokeStyle = '#e8a98d'; g.lineWidth = 1; for (const a of [-2.3, -1.57, -0.8]) { g.beginPath(); g.moveTo(0, 5); g.lineTo(Math.cos(a) * 6, Math.sin(a) * 6); g.stroke(); } },
  parasol(g) { shade(g, 8, 14, 25, 13); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff8ec' : '#e8564a'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 24, (i * Math.PI) / 4, ((i + 1) * Math.PI) / 4); g.fill(); } disc(g, 0, 0, 3, '#f7c948'); },
  cactus(g) { shade(g, 4, 9, 15, 8); g.lineCap = 'round'; g.strokeStyle = '#2f7d4b'; g.lineWidth = 11; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, -12); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(0, 2); g.lineTo(-12, 0); g.lineTo(-12, -7); g.moveTo(0, -2); g.lineTo(11, -3); g.lineTo(11, -11); g.stroke(); g.strokeStyle = '#4fa267'; g.lineWidth = 2; g.beginPath(); g.moveTo(-2, 7); g.lineTo(-2, -11); g.stroke(); disc(g, 0, -17, 3, '#f27a9b'); },
  rock(g) { rock(g, '#8c8f93', '#b4b8bb'); }, darkrock(g) { rock(g, '#382a2a', '#6a5350'); },
  ember(g, r) { rock(g, '#382a2a', '#6a5350'); g.strokeStyle = '#ff7a35'; g.lineWidth = 2; g.beginPath(); g.moveTo(-9, 2); g.lineTo(-2, -3); g.lineTo(2, 3); g.lineTo(9, r() * 4 - 4); g.stroke(); },
  snowman(g) { shade(g, 4, 10, 14, 7); disc(g, 0, 3, 13, '#cfe0ea'); disc(g, -1, 1, 11.5, '#fff'); disc(g, -2, -4, 8, '#eef6fa'); disc(g, -4, -6, 1.3, INK); disc(g, 1, -6, 1.3, INK); g.fillStyle = '#ee8a3a'; g.beginPath(); g.moveTo(-2, -4); g.lineTo(-1, 2); g.lineTo(0.5, -4); g.fill(); },
  cloud(g) { g.globalAlpha = 0.75; for (const [x, y, r] of [[-16, 2, 11], [0, -3, 16], [16, 2, 12], [2, 6, 13]]) disc(g, x, y, r, '#fff'); g.globalAlpha = 1; },
  litpine(g) { PROPS.pine(g, Math.random); const c = ['#ffd45e', '#ff6b5e', '#7cc8ff', '#7fe08a']; for (let i = 0; i < 9; i++) { const a = i * 0.72, q = i % 2 ? 15 : 9, x = Math.cos(a) * q, y = Math.sin(a) * q - 3; g.globalAlpha = 0.35; disc(g, x, y, 4.2, c[i % 4]); g.globalAlpha = 1; disc(g, x, y, 1.9, c[i % 4]); } star(g, 0, -5, 7, 3, 5, '#ffd45e'); },
  giftpile(g, r) { shade(g, 4, 13, 19, 8); const k = Math.floor(r() * 4); giftBox(g, -16, -4, 18, 17, k); giftBox(g, 3, 0, 15, 13, k + 1); giftBox(g, -7, -16, 15, 13, k + 2); },
  candycane(g) { shade(g, 4, 13, 9, 4); g.lineCap = 'butt'; for (const [w, c, d] of [[9, '#a32a35', 0], [7, '#ffffff', 0], [7, '#e6464c', 1]] as const) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(d ? [5, 5] : []); g.beginPath(); g.moveTo(0, 14); g.lineTo(0, -8); g.arc(7, -8, 7, Math.PI, 0.2); g.stroke(); } g.setLineDash([]); g.lineCap = 'round'; },
  chalet(g) { solidLook(g, [[-20, -16], [20, -16], [20, 14], [-20, 14]], 'house'); }, stall(g) { solidLook(g, [[-22, -12], [22, -12], [22, 12], [-22, 12]], 'stall'); },
  lamp(g) { g.globalAlpha = 0.25; disc(g, 0, -6, 22, '#ffd45e'); g.globalAlpha = 1; shade(g, 2, 12, 7, 3); g.fillStyle = '#33394a'; g.fillRect(-2, -6, 4, 19); disc(g, 0, -8, 7, '#33394a'); disc(g, 0, -8, 5, '#ffe9a0'); },
  candles(g) { shade(g, 2, 12, 15, 6); for (const [x, h] of [[-9, 12], [0, 19], [9, 9]]) { g.fillStyle = '#fff3dc'; g.fillRect(x - 3.5, 12 - h, 7, h); g.globalAlpha = 0.3; disc(g, x, 7 - h, 8, '#ffb347'); g.globalAlpha = 1; g.fillStyle = '#ffcf4a'; g.beginPath(); g.ellipse(x, 7 - h, 2.2, 4.4, 0, 0, 7); g.fill(); } },
  sleigh(g) { shade(g, 3, 13, 24, 7); g.strokeStyle = '#e0a63a'; g.lineWidth = 3; g.beginPath(); g.moveTo(-22, 4); g.quadraticCurveTo(-26, 13, -14, 13); g.lineTo(20, 13); g.stroke(); g.fillStyle = '#d8343c'; g.beginPath(); g.moveTo(-20, -4); g.lineTo(-12, 9); g.lineTo(17, 9); g.lineTo(21, -13); g.lineTo(12, -11); g.lineTo(8, -2); g.fill(); giftBox(g, -11, -11, 12, 11, 1); giftBox(g, 0, -8, 9, 8, 2); },
  banner(g) { shade(g, 4, 14, 12, 5); g.fillStyle = '#6a4a2a'; g.fillRect(-2, -20, 4, 36); g.fillStyle = '#b32f3a'; g.beginPath(); g.moveTo(2, -19); g.lineTo(20, -19); g.lineTo(20, 5); g.lineTo(11, -1); g.lineTo(2, 5); g.fill(); disc(g, 11, -10, 4, '#f3c64b'); },
  crate(g) { shade(g, 4, 13, 17, 7); g.fillStyle = '#7d532c'; g.fillRect(-14, -12, 28, 28); g.fillStyle = '#b98048'; g.fillRect(-14, -15, 28, 26); g.strokeStyle = '#8b5c30'; g.lineWidth = 2.5; g.strokeRect(-11.5, -12.5, 23, 21); g.beginPath(); g.moveTo(-11, -12); g.lineTo(11, 8); g.stroke(); },
  gear(g) { shade(g, 4, 6, 20, 14); gear(g, 0, 0, 18, '#6f665b', '#978c7e'); },
  pipe(g) { shade(g, 3, 8, 24, 7); g.lineCap = 'butt'; for (const [c, w, o] of [['#5f8a83', 14, 0], ['#7fb0a7', 7, -2]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-24, o); g.lineTo(24, o); g.stroke(); } g.fillStyle = '#4b706a'; g.fillRect(-18, -9, 6, 18); g.fillRect(12, -9, 6, 18); },
};
function rock(g: Ctx, a: string, b: string) { shade(g, 4, 8, 17, 8); poly(g, [[-15, 5], [-11, -7], [0, -12], [11, -8], [16, 4], [8, 11], [-9, 11]]); g.fillStyle = a; g.fill(); poly(g, [[-11, -5], [0, -11], [9, -7], [4, 0], [-8, 2]]); g.fillStyle = b; g.fill(); }
function gear(g: Ctx, x: number, y: number, r: number, a: string, b: string, rot = 0) {
  g.fillStyle = a; g.beginPath(); const n = 10;
  for (let i = 0; i < n * 4; i++) { const u = rot + (i / (n * 4)) * 6.283, q = i % 4 < 2 ? r : r * 0.8; g.lineTo(x + Math.cos(u) * q, y + Math.sin(u) * q); }
  g.fill(); disc(g, x, y, r * 0.6, b); disc(g, x, y, r * 0.22, a);
}

// ---------------------------------------------------------------- courants
interface Arrow { x: number; y: number; /** 1 : grande, 0 : petite */ z: number; /** position le long du courant */ u: number }
const field = new WeakMap<Force, Arrow[]>(), semis = new WeakMap<Course, Arrow[]>();
/** Semis de flèches d'un courant : en quinconce, aligné sur la plus longue arête de la zone, jamais coupé par un bord, un mur ou l'eau. */
function arrows(c: Course, f: Force): Arrow[] {
  const had = field.get(f); if (had) return had; const cc = compile(c), [bx, by, bw, bh] = bbox(f), P: V[] = 'poly' in f ? f.poly : [[bx, by], [bx + bw, by], [bx + bw, by + bh], [bx, by + bh]]; let ex = 1, ey = 0, top = 0;
  if ('poly' in f) P.forEach((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > top + 1) { top = l; ex = (b[0] - a[0]) / l; ey = (b[1] - a[1]) / l; } });
  // Courant qui tourne : ses tronçons sont courts, leurs flèches se répartissent toutes ensemble.
  const run = P.length === 4 && 'poly' in f, seme = semis.get(c) ?? []; semis.set(c, seme);
  const U = P.map((q) => q[0] * ex + q[1] * ey), V2 = P.map((q) => q[1] * ex - q[0] * ey), u0 = Math.min(...U), u1 = Math.max(...U), v0 = Math.min(...V2), v1 = Math.max(...V2), nu = Math.max(1, Math.round((u1 - u0) / 18)), nv = Math.max(1, Math.round((v1 - v0) / 15)), out: Arrow[] = [], [dx, dy] = f.dir;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = u0 + ((i + (nv > 1 ? 0.25 + (j % 2) * 0.5 : 0.5)) * (u1 - u0)) / nu, b = v0 + ((j + 0.5) * (v1 - v0)) / nv, x = a * ex - b * ey, y = a * ey + b * ex;
    if (![[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].every(([p, q]) => inShape(f, x + p, y + q) && inPoly(c.outline, x + p, y + q) && surfaceAt(c, x + p, y + q) !== 'water') || c.solids?.some((s) => inPoly(s.p, x, y)) || cc.caps.some((k) => segDist2(x, y, k) < (k.r + 6) ** 2)) continue;
    if (run && seme.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < 150)) continue; const a1 = { x, y, z: run ? (seme.length % 3 ? 0 : 1) : (i + j) % 2 ? 0 : 1, u: x * dx + y * dy }; out.push(a1); seme.push(a1);
  }
  field.set(f, out); return out;
}
function arrow(g: Ctx, a: Arrow, f: Force) { const [dx, dy] = f.dir, w = a.z ? 3.9 : 2.7, l = w * 0.62; g.moveTo(a.x - dx * l - dy * w, a.y - dy * l + dx * w); g.lineTo(a.x + dx * l, a.y + dy * l); g.lineTo(a.x - dx * l + dy * w, a.y - dy * l - dx * w); }

// ---------------------------------------------------------------- calque fixe
export function paintStatic(g: Ctx, c: Course, v: View, dpr: number, props = true) {
  const p = palOf(c), r = rng(c.id.split('~')[0]), cc = compile(c), [W, H] = sizeOf(c), bio = biomeOf(c), mat = bio ? wall(g, bio) : c.brick ? bricks(g) : null, sea = c.theme === 'iles' && bio !== 'lagon' ? null : water(c, p);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = p.bg; g.fillRect(0, 0, v.w, v.h);
  g.setTransform(v.s * dpr, 0, 0, v.s * dpr, v.ox * dpr, v.oy * dpr);
  const x0 = -v.ox / v.s, y0 = -v.oy / v.s, x1 = x0 + v.w / v.s, y1 = y0 + v.h / v.s;
  if (props) {
    const deco = c.deco, mis = alentours(g, r, [x0, y0, x1, y1], c.theme, p.bg, (x, y, d) => !inPoly(c.outline, x, y) && cc.caps.every((k) => segDist2(x, y, k) >= d * d), deco ? (x, y) => { if (Math.abs(Math.round(x * 7 + y * 3)) % 10 >= 4) return false; if (deco.dust) { g.fillStyle = deco.dust; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(x, y + 9, 24, 11, 0, 0, 7); g.fill(); g.globalAlpha = 1; } const q = deco.props[Math.abs(Math.round(x + y)) % deco.props.length]; g.save(); g.translate(x, y); (PROPS[q] ?? PROPS.bush)(g, () => Math.abs(x * 13.7) % 1); g.restore(); return true; } : undefined, bio || c.theme === 'iles' || c.pal ? p.props.map((n) => PROPS[n] ?? DECOR[n]) : undefined, bio === 'lagon', bio === 'arabie' ? posesDe(c) : undefined); if (bio === 'arabie') allume(c, mis);
  }
  // Neige décorative : un liseré au pied des bordures, toujours à l'extérieur du terrain.
  if (c.deco?.dust || (c.theme === 'neige' && c.id[0] === 'x')) { const m = c.outline; g.fillStyle = c.deco?.dust ?? '#ffffff'; for (let i = 0; i < m.length; i++) { const a = m[i], b = m[(i + 1) % m.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 10; d < l; d += 46) { const x = a[0] + ((b[0] - a[0]) * d) / l, y = a[1] + ((b[1] - a[1]) * d) / l; g.beginPath(); g.ellipse(x, y + 8, 15 + (d % 7), 13, 0, 0, 7); g.fill(); } } }
  // Bordure
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (c.theme !== 'iles') {
    if (props) lisiere(g, (dy) => poly(g, c.outline, dy));
    poly(g, c.outline, 9); g.strokeStyle = 'rgba(30,25,45,.25)'; g.lineWidth = 27; g.stroke();
    poly(g, c.outline, 4); g.strokeStyle = p.edgeDark; g.lineWidth = 25; g.stroke();
    poly(g, c.outline); g.strokeStyle = p.edge; g.lineWidth = 25; g.stroke();
    poly(g, c.outline); g.strokeStyle = mat ?? p.edgeTop; g.lineWidth = mat ? 22 : 19; g.stroke();
    if (!bio && (c.edge === 'stone' || c.theme === 'montagne')) { g.setLineDash([20, 3]); g.strokeStyle = p.edge; g.lineWidth = 17; poly(g, c.outline); g.stroke(); g.setLineDash([]); }
    if (p.edge === '#e6464c') { g.setLineDash([15, 15]); g.lineCap = 'butt'; g.strokeStyle = p.edge; g.lineWidth = 19; poly(g, c.outline); g.stroke(); g.setLineDash([]); g.lineCap = 'round'; }
    if (c.edge === 'rubber') { for (const [w, col, dy] of [[19, '#8c1f2b', 2], [16, '#e23f45', 0], [6, '#ff9a90', -1]] as const) { poly(g, c.outline, dy); g.strokeStyle = col; g.lineWidth = w; g.stroke(); } }
    poly(g, c.outline); g.strokeStyle = p.edgeDark; g.lineWidth = 4; g.stroke();
  }
  g.save(); poly(g, c.outline); g.clip();
  const vide = props && c.theme === 'iles' && bio !== 'lagon' && !!c.grounds?.some((q) => q.s === 'water'); g.fillStyle = vide ? azur(g, y0, y1, p.bg) : p.g1; g.fillRect(-9, -9, W + 18, H + 18);
  // Pelouse en losanges : deux tontes croisées, dans les tons du thème.
  const mow = () => { const q = 44, d = q * Math.SQRT2; for (const k of [1, -1]) { g.save(); g.globalAlpha = 0.55; g.translate(W / 2, H / 2); g.rotate((k * Math.PI) / 4); g.fillStyle = p.g2; for (let y = -(8 + H / 70) * d; y < (8 + H / 70) * d; y += 2 * q) g.fillRect(-W * 1.5 - H, y, W * 3 + 2 * H, q); g.restore(); } };
  if (!vide) mow();
  for (const s of c.grounds ?? []) {
    if (s.s === 'grass') {
      if (s.look === 'planks') { planks(g, s); continue; }
      if (c.theme === 'iles') { shape(g, s, 13); g.fillStyle = '#8b6a4a'; g.fill(); shape(g, s, 7); g.fillStyle = '#a9825a'; g.fill(); }
      else { shape(g, s, 4); g.fillStyle = p.edgeDark; g.fill(); }
      g.save(); shape(g, s); g.clip(); g.fillStyle = p.g1; g.fillRect(0, 0, W, H); mow(); g.restore();
      shape(g, s); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.stroke();
      continue;
    }
    const col = s.s === 'sand' ? [p.sand, p.sand2] : s.s === 'ice' ? ['#cdeefb', '#a9dcf1'] : s.s === 'snow' ? ['#ffffff', '#a9c4d8'] : s.s === 'mud' ? ['#94714a', '#7b5b39'] : s.s === 'tape' ? ['#f59a23', '#c96a0c'] : [p.liquid, p.liquid2];
    if (c.theme === 'iles' && s.s === 'water' && bio !== 'lagon') { g.fillStyle = props ? azur(g, y0, y1, p.bg) : p.bg; g.fillRect(-9, -9, W + 18, H + 18); for (let i = 0; i < 13; i++) { g.save(); g.translate(62 + r() * (W - 124), 56 + r() * (H - 112)); g.scale(1.3, 1.1); PROPS.cloud(g, r); g.restore(); } continue; }
    shape(g, s); g.fillStyle = col[1]; g.fill(); g.save(); g.clip();
    if (s.s === 'water' && sea) pour(g, sea); else { shape(g, s, 3); g.fillStyle = col[0]; g.fill(); }
    const [bx, by, bw, bh] = bbox(s), n = Math.min(90, (bw * bh) / 90);
    if (s.s === 'sand' || s.s === 'mud') for (let i = 0; i < n; i++) disc(g, bx + r() * bw, by + r() * bh, s.s === 'mud' ? 1 + r() * 3 : 0.9, i % 3 ? col[1] : s.s === 'mud' ? '#a88259' : 'rgba(255,255,255,.5)');
    if (s.s === 'ice') { g.strokeStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < bw * bh / 3500; i++) { const x = bx + r() * bw, y = by + r() * bh, l = 8 + r() * 26; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.6); g.stroke(); } }
    // Scotch : bandes parallèles un peu brillantes, bords dentelés, pour le reconnaître même sans la couleur.
    if (s.s === 'tape') { const hor = bw >= bh, q = 18; for (let k = 0, o = hor ? by : bx, e = hor ? by + bh : bx + bw; o < e; o += q, k++) { g.fillStyle = k % 2 ? 'rgba(255,214,130,.34)' : 'rgba(190,84,0,.16)'; if (hor) g.fillRect(bx, o, bw, q); else g.fillRect(o, by, q, bh); g.fillStyle = 'rgba(255,255,255,.5)'; if (hor) g.fillRect(bx, o + 3, bw, 1.6); else g.fillRect(o + 3, by, 1.6, bh); g.fillStyle = 'rgba(140,60,0,.35)'; if (hor) g.fillRect(bx, o + q - 1.2, bw, 1.2); else g.fillRect(o + q - 1.2, by, 1.2, bh); } }
    // Neige épaisse : congères bombées et ombrées, pour ne jamais la confondre avec la glace ni avec le décor.
    if (s.s === 'snow') { for (let y = by - 6; y < by + bh + 14; y += 17) for (let x = bx - 6 + (Math.round(y / 17) % 2) * 13; x < bx + bw + 14; x += 26) { g.fillStyle = '#c4d9e7'; g.beginPath(); g.ellipse(x, y + 3, 12, 8, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - 1, y, 11.5, 7, 0, 0, 7); g.fill(); } }
    // Relief de la berge : une ombre nette sous le bord du haut.
    if (s.s === 'water' && c.theme !== 'iles') { g.save(); g.shadowColor = 'rgba(10,40,70,.45)'; g.shadowBlur = 4 * v.s * dpr; g.shadowOffsetY = 5 * v.s * dpr; shape(g, s); g.strokeStyle = p.foam; g.lineWidth = 3; g.stroke(); g.restore(); }
    g.restore();
    if (s.s === 'tape') { shape(g, s); g.strokeStyle = '#a95306'; g.lineWidth = 2; g.stroke(); shape(g, s); g.strokeStyle = 'rgba(255,236,190,.9)'; g.lineWidth = 2; g.setLineDash([3, 4]); g.stroke(); g.setLineDash([]); }
    if (s.s === 'snow') { shape(g, s); g.strokeStyle = '#8fb0c6'; g.lineWidth = 2.5; g.stroke(); }
    if (s.s === 'water' && c.theme !== 'iles') { shape(g, s); g.strokeStyle = c.theme === 'volcan' ? '#6b2a1a' : p.foam; g.lineWidth = 3; g.stroke(); }
  }
  // Courants : l'herbe est couchée, un ton plus sombre, sans contour. De petites flèches y sont tondues.
  const tint = (g.save(), new Path2D()); for (const f of c.forces ?? []) if (f.k !== 'wind') { if ('rect' in f) tint.rect(...f.rect); else if ('circle' in f) { tint.moveTo(f.circle[0] + f.circle[2], f.circle[1]); tint.arc(f.circle[0], f.circle[1], f.circle[2], 0, 7); } else { f.poly.forEach((q, i) => (i ? tint.lineTo(q[0], q[1]) : tint.moveTo(q[0], q[1]))); tint.closePath(); } } g.shadowColor = 'rgba(10,60,35,.5)'; g.shadowBlur = 5 * v.s * dpr; g.fillStyle = 'rgba(10,60,35,.13)'; g.fill(tint); g.restore(); // d'un seul tenant : aucune couture entre deux tronçons
  for (const f of c.forces ?? []) if (f.k !== 'wind') { g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(248,255,242,.42)'; for (const z of [0, 1]) { g.lineWidth = z ? 1.9 : 1.5; g.beginPath(); for (const a of arrows(c, f)) if (a.z === z) arrow(g, a, f); g.stroke(); } }
  // Ombre portée de la bordure vers l'intérieur : donne le léger relief.
  if (c.theme !== 'iles') { g.save(); g.shadowColor = 'rgba(25,30,40,.55)'; g.shadowBlur = 7 * v.s * dpr; g.shadowOffsetY = 6 * v.s * dpr; poly(g, c.outline); g.strokeStyle = p.edgeDark; g.lineWidth = 3; g.stroke(); g.restore(); }
  // Zone de départ : l'herbe tondue en damier, un ton plus sombre. Ni contour ni repère.
  for (const [x, y, w, h] of teesOf(c)) { const nx = Math.max(2, Math.round(w / 12)), ny = Math.max(2, Math.round(h / 12)), a = w / nx, b = h / ny; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(12,62,30,.07)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(12,62,30,.12)'; for (let i = 0; i < nx; i++) for (let j = i & 1; j < ny; j += 2) g.fillRect(x + i * a, y + j * b, a, b); g.restore(); }
  // Trou
  if (c.target) { const [tx, ty] = c.target; disc(g, tx, ty + 3, 104, 'rgba(20,40,20,.22)'); [[102, '#ffffff'], [96, '#2f86d6'], [74, '#ffffff'], [68, '#e23f45'], [46, '#ffffff'], [40, '#f7c948'], [17, '#ffffff'], [11, '#e23f45'], [3, '#ffffff']].forEach(([r, col]) => disc(g, tx, ty, r as number, col as string)); }
  else {
  for (const [x, y] of cc.holes) { disc(g, x, y, HOLE_R + 5, 'rgba(255,255,255,.35)'); disc(g, x, y, HOLE_R + 1.5, '#fff'); disc(g, x, y, HOLE_R, '#20242c'); g.save(); g.beginPath(); g.arc(x, y, HOLE_R, 0, 7); g.clip(); disc(g, x, y + 5, HOLE_R, '#3a4150'); g.restore(); }
  }
  // Obstacles fixes, avec épaisseur
  for (const s of c.solids ?? []) {
    if (s.look) { solidLook(g, s.p, s.look); continue; } if (s.m === 'spring') { for (const [dy, w, col] of [[8, 0, 'rgba(30,25,45,.22)'], [2, 0, '#8f1d5e'], [0, 0, '#ff3f8e']] as const) { poly(g, s.p, dy); g.fillStyle = col; g.lineWidth = w; g.fill(); } g.save(); poly(g, s.p); g.clip(); poly(g, s.p); g.strokeStyle = '#ffd257'; g.lineWidth = 9; g.stroke(); g.restore(); continue; }
    poly(g, s.p, 9); g.fillStyle = 'rgba(30,25,45,.22)'; g.fill(); poly(g, s.p, 2); g.fillStyle = p.solidDark; g.fill(); poly(g, s.p); g.fillStyle = mat ?? p.solid; g.fill();
    g.save(); poly(g, s.p); g.clip(); poly(g, s.p); g.strokeStyle = p.solidTop; g.lineWidth = mat ? 2.5 : 7; g.stroke(); g.restore(); poly(g, s.p); g.strokeStyle = p.solidDark; g.lineWidth = 1.5; g.stroke();
  }
  const rails = (c.bars ?? []).filter((b) => b.m === 'rail'); for (const [dy, k, col] of [[7, 2, 'rgba(30,25,45,.22)'], [2, 2, p.edgeDark], [0, 2, p.edge], [-1, 1.1, p.edgeTop]] as const) { g.strokeStyle = col; for (const w of new Set(rails.map((b) => b.r ?? 5))) { g.lineWidth = w * k; g.beginPath(); for (const b of rails) if ((b.r ?? 5) === w) { g.moveTo(b.a[0], b.a[1] + dy); g.lineTo(b.b[0], b.b[1] + dy); } g.stroke(); } }
  for (const b of c.bars ?? []) {
    if (b.m === 'rail') continue; const R = b.r ?? 5, line = (dy: number, w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(b.a[0], b.a[1] + dy); g.lineTo(b.b[0], b.b[1] + dy); g.stroke(); };
    if (b.m === 'candy') { line(7, R * 2, 'rgba(30,25,45,.22)'); candy(g, b.a, b.b, R); continue; }
    const [d, m, t] = b.m === 'rubber' ? ['#8c1f2b', '#e23f45', '#ff9a90'] : b.m === 'stone' ? ['#5a5550', '#8f8981', '#bdb7ac'] : c.theme === 'iles' ? ['#7a4a25', '#c58a4c', '#eebd7c'] : [p.edgeDark, p.edge, p.edgeTop];
    line(7, R * 2, 'rgba(30,25,45,.22)'); line(2, R * 2, d); line(0, R * 2, m); line(-1, R * 1.1, t);
  }
  for (const b of c.bumps ?? []) {
    disc(g, b.x + 2, b.y + 8, b.r, 'rgba(30,25,45,.22)');
    if (b.look) { bumpLook(g, b.x, b.y, b.r, b.look); continue; }
    if (b.m === 'spring' || b.m === 'rubber') boule(g, b);
    else if (bio) post(g, b, bio);
    else if (c.brick) { disc(g, b.x, b.y + 2.5, b.r, p.solidDark); disc(g, b.x, b.y, b.r, p.solidTop); g.fillStyle = bricks(g); g.beginPath(); g.arc(b.x, b.y + 0.6, b.r - 0.8, 0, 7); g.fill(); g.strokeStyle = p.solidDark; g.lineWidth = 1; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.stroke(); }
    else if (c.theme === 'foret') { disc(g, b.x, b.y + 2, b.r, '#4a2f1a'); disc(g, b.x, b.y, b.r, '#7a5230'); disc(g, b.x, b.y, b.r - 3.5, '#d8ae74'); g.strokeStyle = '#b98a52'; g.lineWidth = 1.5; for (let q = b.r - 8; q > 2; q -= 5) { g.beginPath(); g.arc(b.x + 1, b.y, q, 0, 7); g.stroke(); } }
    else if (c.theme === 'jardin') { disc(g, b.x, b.y + 2, b.r, '#8c4326'); disc(g, b.x, b.y, b.r, '#cf7044'); disc(g, b.x, b.y, b.r - 4, '#3f9444'); for (let i = 0; i < 6; i++) disc(g, b.x + Math.cos(i) * b.r * 0.42, b.y + Math.sin(i) * b.r * 0.42, 3, i % 2 ? '#ffd84a' : '#ff8a7a'); }
    else { disc(g, b.x, b.y + 2, b.r, p.solidDark); disc(g, b.x, b.y, b.r, p.solid); disc(g, b.x - 1, b.y - 1.5, b.r * 0.72, p.solidTop); }
  }
  g.restore();
  if (c.deco) lights(g, c.outline, c.deco.lights);
}
/** Guirlande posée sur l'extérieur de la bordure : décor, jamais d'effet sur la balle. */
function lights(g: Ctx, o: V[], cols: string[]) {
  const pts: V[] = []; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 34)), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, s = inPoly(o, (a[0] + b[0]) / 2 + nx * 4, (a[1] + b[1]) / 2 + ny * 4) ? -1 : 1; for (let k = 0; k < n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n + nx * s * 8, a[1] + ((b[1] - a[1]) * k) / n + ny * s * 8]); }
  g.strokeStyle = '#2c5a3a'; g.lineWidth = 1.6; g.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; g.moveTo(p[0], p[1]); g.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 5, q[0], q[1]); }); g.stroke();
  pts.forEach((p, i) => { const c = cols[i % cols.length]; g.globalAlpha = 0.35; disc(g, p[0], p[1] + 1, 6.5, c); g.globalAlpha = 1; disc(g, p[0], p[1] + 1, 3.2, c); disc(g, p[0] - 1, p[1], 1, '#fff'); });
}
function candy(g: Ctx, a: V, b: V, R: number) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (dy: number, k: number, c: string) => { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(a[0], a[1] + dy); g.lineTo(b[0], b[1] + dy); g.stroke(); };
  g.lineCap = 'round'; w(2, R * 2, '#a32a35'); w(0, R * 2, '#ffffff'); g.lineCap = 'butt'; g.setLineDash([7, 7]); w(0, R * 2, '#e6464c'); g.setLineDash([]); g.lineCap = 'round'; if (L > 6) w(-R * 0.45, R * 0.35, 'rgba(255,255,255,.75)');
}
const GIFT = [['#d8343c', '#ffd45e'], ['#2f9d57', '#ffffff'], ['#2f7fd6', '#ffd45e'], ['#7a3fb5', '#ffe9a8']];
function giftBox(g: Ctx, x: number, y: number, w: number, h: number, k: number) {
  const [a, b] = GIFT[Math.abs(k) % 4]; g.fillStyle = 'rgba(20,20,50,.35)'; g.beginPath(); g.roundRect(x, y + 4, w, h, 3); g.fill(); g.fillStyle = a; g.beginPath(); g.roundRect(x, y, w, h, 3); g.fill(); g.fillStyle = b; g.fillRect(x + w / 2 - 2.5, y, 5, h); g.fillRect(x, y + h / 2 - 2.2, w, 4.4); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 1, y + 1, w - 2, 3);
  g.fillStyle = b; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + w / 2 + s * 4.5, y + h / 2 - 3, 4.8, 3, s * 0.5, 0, 7); g.fill(); } g.strokeStyle = 'rgba(30,20,50,.5)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(x, y, w, h, 3); g.stroke();
}
function solidLook(g: Ctx, p: V[], look: string) {
  const [x, y] = p[0], w = p[2][0] - x, h = p[2][1] - y;
  if (look === 'gift') { const n = Math.max(1, Math.round(Math.max(w, h) / 24)), hor = w >= h; for (let i = 0; i < n; i++) giftBox(g, x + (hor ? (i * w) / n : 0), y + (hor ? 0 : (i * h) / n), hor ? w / n : w, hor ? h : h / n, Math.round(x + y) + i); return; }
  g.fillStyle = 'rgba(20,20,50,.25)'; g.fillRect(x + 3, y + 8, w, h);
  if (look === 'stall') { g.fillStyle = '#6d4128'; g.fillRect(x, y + 2, w, h); const n = Math.round(w / 11); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fff6ee' : '#e6464c'; g.beginPath(); g.roundRect(x + (i * w) / n, y, w / n + 0.4, h - 1, [0, 0, 5, 5]); g.fill(); } g.fillStyle = 'rgba(40,10,20,.16)'; g.fillRect(x, y + h * 0.55, w, h * 0.45 - 4); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x, y, w, 8, 5); g.fill(); for (let i = 0; i < w / 14; i++) disc(g, x + 6 + i * 14, y + h - 2, 2.4, i % 2 ? '#ffd45e' : '#7fe08a'); return; }
  // Chalet vu de dessus : toit de neige à deux pentes, cheminée, fenêtres éclairées.
  g.fillStyle = '#7a4630'; g.fillRect(x, y + 2, w, h); g.fillStyle = '#ffd45e'; for (let i = 0; i < 3; i++) g.fillRect(x + w * (0.18 + i * 0.27), y + h - 3, 9, 4); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x, y, w, h - 3, 5); g.fill(); g.fillStyle = '#d3e4ef'; g.beginPath(); g.roundRect(x, y + h / 2 - 1, w, h / 2 - 2, [0, 0, 5, 5]); g.fill(); g.strokeStyle = '#a9c4d8'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x + 2, y + h / 2 - 1); g.lineTo(x + w - 2, y + h / 2 - 1); g.stroke(); g.fillStyle = '#a9493c'; g.fillRect(x + w * 0.68, y + 7, 13, 13); g.fillStyle = '#5a2a28'; g.fillRect(x + w * 0.68 + 3, y + 10, 7, 7); g.strokeStyle = '#7fa0b6'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(x, y, w, h, 5); g.stroke();
}
/**
 * La boule qui relance : la même partout, rose et or, pour la reconnaître d'un coup d'œil.
 * `a` : enfoncement (1 au choc, puis il oscille jusqu'à 0) dans la direction (dx, dy). `feu` : éclat du choc.
 */
export function boule(g: Ctx, { x, y, r }: { x: number; y: number; r: number }, a = 0, dx = 0, dy = 0, feu = 0) {
  disc(g, x, y + 2.5, r, '#8f1d5e'); disc(g, x, y, r, '#c42a77');
  g.save(); g.translate(x + dx * a * r * 0.2, y + dy * a * r * 0.2); const t = Math.atan2(dy, dx); g.rotate(t); g.scale(1 - 0.17 * a, 1 + 0.1 * a); g.rotate(-t);
  disc(g, 0, 0, r * 0.96, '#ff3f8e'); disc(g, 0, 0, r * 0.78, '#ffffff'); disc(g, 0, 0, r * 0.62, feu > 0 ? '#ffe88a' : '#ffd257'); g.rotate(a * 0.35); star(g, 0, 0, r * (0.42 + 0.1 * feu), r * (0.19 + 0.05 * feu), 5, '#ff3f8e');
  if (feu > 0) { g.globalAlpha = feu * 0.55; disc(g, 0, 0, r * 0.8, '#ffffff'); g.globalAlpha = 1; } g.restore();
}
function bumpLook(g: Ctx, x: number, y: number, r: number, look: string) {
  if (look === 'gift') { disc(g, x, y + 2, r, '#9db9cc'); disc(g, x, y, r, '#ffffff'); giftBox(g, x - r * 0.68, y - r * 0.68, r * 1.36, r * 1.36, Math.round(x + y)); return; }
  if (look === 'ornament') { disc(g, x, y + 2, r, '#7d1a2a'); disc(g, x, y, r, '#e23f45'); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.strokeStyle = '#ffd45e'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(x - r + (i * r) / 4, y + (i % 2 ? 4 : -4)); g.stroke(); g.restore(); disc(g, x - r * 0.35, y - r * 0.4, r * 0.24, 'rgba(255,255,255,.8)'); disc(g, x, y - r, 3.4, '#ffd45e'); return; }
  if (look === 'snowman') { disc(g, x, y + 2, r, '#9db9cc'); disc(g, x, y, r, '#ffffff'); disc(g, x, y - 1, r * 0.66, '#e9f3f9'); disc(g, x - 3, y - 3, 1.5, INK); disc(g, x + 3, y - 3, 1.5, INK); g.fillStyle = '#ee8a3a'; g.beginPath(); g.moveTo(x - 1.6, y - 1); g.lineTo(x, y + 7); g.lineTo(x + 1.6, y - 1); g.fill(); g.strokeStyle = '#d8343c'; g.lineWidth = 3.4; g.beginPath(); g.arc(x, y, r * 0.84, 0.5, 2.6); g.stroke(); return; }
  disc(g, x, y + 2, r, '#12382a'); star(g, x, y, r, r * 0.8, 14, '#1f6a45'); star(g, x, y - 1, r * 0.72, r * 0.56, 12, '#2b8456'); star(g, x, y - 2, r * 0.42, r * 0.3, 10, '#3da06c'); const c = ['#ffd45e', '#ff6b5e', '#7cc8ff']; for (let i = 0; i < 9; i++) { const a = i * 0.7 + x, q = r * (i % 2 ? 0.8 : 0.5); g.globalAlpha = 0.3; disc(g, x + Math.cos(a) * q, y + Math.sin(a) * q, 4.4, c[i % 3]); g.globalAlpha = 1; disc(g, x + Math.cos(a) * q, y + Math.sin(a) * q, 1.9, c[i % 3]); } star(g, x, y - 2, 6, 2.6, 5, '#ffd45e');
}
function star(g: Ctx, x: number, y: number, a: number, b: number, n: number, c: string) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < n * 2; i++) { const u = (i / n) * Math.PI - 1.57, q = i % 2 ? b : a; g.lineTo(x + Math.cos(u) * q, y + Math.sin(u) * q); } g.fill(); }
function planks(g: Ctx, s: Shape) {
  shape(g, s, 6); g.fillStyle = 'rgba(20,40,60,.3)'; g.fill(); shape(g, s); g.fillStyle = '#c99455'; g.fill(); g.save(); g.clip();
  const pts = 'poly' in s ? s.poly : 'rect' in s ? ([[s.rect[0], s.rect[1]], [s.rect[0] + s.rect[2], s.rect[1]], [s.rect[0] + s.rect[2], s.rect[1] + s.rect[3]], [s.rect[0], s.rect[1] + s.rect[3]]] as V[]) : [];
  const [a, b, c, d] = pts; // a-b et c-d : petits côtés
  g.strokeStyle = '#9a6a36'; g.lineWidth = 1.6; const n = Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / 11);
  for (let i = 1; i < n; i++) { const u = i / n; g.beginPath(); g.moveTo(a[0] + (d[0] - a[0]) * u, a[1] + (d[1] - a[1]) * u); g.lineTo(b[0] + (c[0] - b[0]) * u, b[1] + (c[1] - b[1]) * u); g.stroke(); }
  g.restore(); shape(g, s); g.strokeStyle = '#7d5429'; g.lineWidth = 2; g.stroke();
}

// ---------------------------------------------------------------- calque vivant
export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; r: number; c: string; g?: number }
export interface DrawBall { x: number; y: number; ball: Ball; lvl?: number; team: string; label?: string; me?: boolean; idle?: boolean; roll: number; sink?: number }
/** Plusieurs passages sur un terrain : une couleur par paire. L'entrée est pleine, la sortie est claire, cerclée de la même couleur. */
const PAIRS = ['#7a4fd0', '#ef7d1a', '#0f9d8c', '#e0407b', '#2f6fe0', '#c79a00'];
export class Scene {
  ripples: { x: number; y: number; o: number }[] = []; private sea: Water | null; private air: Ambience; private splashes: { x: number; y: number; t: number; hot: boolean }[] = [];
  parts: Particle[] = []; /** bumpers touchés à l'instant */ lit: { b: Bump; t: number; dx: number; dy: number }[] = [];
  c: Course;
  constructor(c: Course) {
    this.c = c;
    const r = rng(c.id + 'w'), [W, H] = sizeOf(c), sky = c.theme === 'iles' && biomeOf(c) !== 'lagon', o = (this.sea = sky ? null : water(c, palOf(c))), most = Math.min(48, 16 + (W * H) / 26000);
    this.air = new Ambience(c, matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (o) for (let i = 0; i < 700 && this.ripples.length < most; i++) { const x = r() * W, y = r() * H; if (depth(o, x, y) > 13 && !this.ripples.some((q) => Math.hypot(q.x - x, q.y - y) < 30)) this.ripples.push({ x, y, o: r() * 6 }); }
  }
  burst(x: number, y: number, n: number, c: string | string[], sp = 90, r = 2.6, life = 0.5, g = 0) {
    if (this.parts.length > 220) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = sp * (0.3 + Math.random() * 0.7); this.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life, max: life, r: r * (0.6 + Math.random() * 0.7), c: Array.isArray(c) ? c[i % c.length] : c, g }); }
  }
  /** La balle tombe à l'eau : une couronne de gouttes, puis des ronds qui s'élargissent. */
  splash(x: number, y: number, hot = false) {
    this.splashes.push({ x, y, t: performance.now(), hot }); const p = palOf(this.c), col = hot ? ['#ffd05a', '#f0642c', '#ffe9a0'] : ['#ffffff', p.foam, p.shallow];
    for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283 + Math.random() * 0.3, v = 48 + Math.random() * 40; this.parts.push({ x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.55 - 95 - Math.random() * 45, life: 0.62, max: 0.62, r: 1.5 + Math.random() * 2, c: col[i % 3], g: 430 }); }
  }
  private rings(g: Ctx) {
    this.splashes = this.splashes.filter(({ x, y, t, hot }) => {
      const u = (performance.now() - t) / 1000; if (u > 1.25) return false;
      for (let i = 0; i < 3; i++) { const k = (u - i * 0.17) / 0.85; if (k <= 0 || k >= 1) continue; const e = 1 - (1 - k) ** 2; g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = hot ? '#ffe07a' : '#ffffff'; g.lineWidth = 3.4 * (1 - k) + 0.6; g.beginPath(); g.ellipse(x, y, 7 + e * (30 - i * 5), (7 + e * (30 - i * 5)) * 0.62, 0, 0, 7); g.stroke(); }
      if (u < 0.34) { const k = u / 0.34, h = Math.sin(k * Math.PI) * 24; g.globalAlpha = 0.95; g.fillStyle = hot ? '#ffd05a' : '#ffffff'; g.beginPath(); g.moveTo(x - 6 * (1 - k * 0.5), y); g.quadraticCurveTo(x - 1.5, y - h * 0.5, x, y - h); g.quadraticCurveTo(x + 1.5, y - h * 0.5, x + 6 * (1 - k * 0.5), y); g.fill(); }
      g.globalAlpha = 1; return true;
    });
  }
  /** Ambiance, par-dessus le terrain. */
  sky(g: Ctx, time: number, box: number[]) { this.air.draw(g, time, box); }
  under(g: Ctx, tick: number, time: number) {
    const c = this.c, p = palOf(c);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = p.foam; g.lineWidth = 2;
    if (this.sea) { // vagues qui longent la rive, puis rides et reflets au large
      const u = (time * 0.42) % 1, k = u * 3, n = Math.floor(k); g.lineWidth = 1.8; for (const [l, a] of [[n, 1 - (k - n)], [n + 1, k - n]] as const) { const e = a * Math.sin(u * Math.PI) * 0.55; if (e > 0.03) { g.globalAlpha = e; g.stroke(this.sea.waves[l]); } }
      g.lineWidth = 2; for (const [i, q] of this.ripples.entries()) {
        const u = (time * 0.35 + q.o) % 2; if (u > 1) continue; const a = Math.sin(u * Math.PI), w = 4 + u * 6; g.globalAlpha = a * 0.6;
        if (i % 3) { g.beginPath(); g.moveTo(q.x - w, q.y); g.quadraticCurveTo(q.x - w / 2, q.y - 4, q.x, q.y); g.quadraticCurveTo(q.x + w / 2, q.y - 4, q.x + w, q.y); g.stroke(); }
        else { g.globalAlpha = a * 0.85; g.fillStyle = p.foam; g.beginPath(); g.ellipse(q.x, q.y, 1 + a * 5, 1.1, 0, 0, 7); g.ellipse(q.x + 3, q.y + 4, 1 + a * 2.6, 0.9, 0, 0, 7); g.fill(); }
      }
    }
    g.globalAlpha = 1;
    for (const f of c.forces ?? []) {
      if (f.k !== 'wind') { // une vague de lumière remonte les flèches dans le sens du courant : on voit d'un coup d'œil où il mène
        const L = arrows(c, f), w = 92, sp = 105; g.strokeStyle = '#fff'; g.lineWidth = 2;
        for (let l = 0; l < 3; l++) { g.globalAlpha = [0.12, 0.26, 0.42][l]; g.beginPath(); let any = false; for (const a of L) { const d = ((((a.u - time * sp) % w) + w) % w) / w, h = 1 - Math.abs(d - 0.5) * 5.2, q = h <= 0 ? -1 : h < 0.34 ? 0 : h < 0.7 ? 1 : 2; if (q === l) { arrow(g, a, f); any = true; } } if (any) g.stroke(); }
        g.globalAlpha = 1; continue;
      }
      const [bx, by, bw, bh] = bbox(f), on = pulseOn(f.pulse, tick), hor = f.dir[0] !== 0;
      g.save(); shape(g, f); g.clip(); const sgn = f.dir[0] + f.dir[1];
        if (on) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.4; for (let i = 0; i < 8; i++) { const u = (time * 1.6 + i * 0.37) % 1, k = Math.sin(u * 3.14) * 24; if (hor) { const x = bx + (sgn > 0 ? u : 1 - u) * bw, y = by + ((i * 0.31) % 1) * bh; g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * sgn, y); g.stroke(); } else { const x = bx + 5 + ((i * 0.31) % 1) * (bw - 10), y = by + (sgn > 0 ? u : 1 - u) * bh; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(u * 9 + i) * 3, y + k * sgn); g.stroke(); } } }
        else { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(bx, by, bw, bh); }
      g.restore();
    }
    // Catapultes : plaque à ressort, trajectoire en pointillés et point de chute.
    for (const q of c.pads ?? []) {
      const R = q.r ?? PAD_R, [x, y] = q.a, [X, Y] = q.b, a = Math.atan2(Y - y, X - x), l = Math.hypot(X - x, Y - y), n = Math.round(l / 15), k = (time * 1.1) % 1, up = Math.min(34, l * 0.2);
      for (let i = 1; i < n; i++) { const u = i / n; g.globalAlpha = 0.35 + 0.5 * Math.max(0, 1 - Math.abs(u - k) * 6); disc(g, x + (X - x) * u, y + (Y - y) * u - up * 4 * u * (1 - u), 1.7, '#ffffff'); } g.globalAlpha = 0.7; g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.arc(X, Y, 12, 0, 7); g.stroke(); g.setLineDash([]); g.globalAlpha = 0.25; disc(g, X, Y, 9, '#ffffff'); g.globalAlpha = 1;
      disc(g, x, y + 3, R, 'rgba(20,25,45,.35)'); disc(g, x, y, R, '#2c3a63'); disc(g, x, y, R - 3, '#4a7df0'); g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#ffffff'; g.lineWidth = 3.2; for (const o of [-6, 2]) { g.globalAlpha = 0.65 + 0.35 * Math.sin(time * 6 - o * 0.4); g.beginPath(); g.moveTo(o - 2, -R * 0.42); g.lineTo(o + 5, 0); g.lineTo(o - 2, R * 0.42); g.stroke(); } g.restore();
    }
    for (const q of c.portals ?? []) for (const [i, e] of [q.a, q.b].entries()) {
      const many = c.portals!.length > 1, pair = PAIRS[c.portals!.indexOf(q) % PAIRS.length], out = many && i === 1 && !q.twoWay, col = many ? pair : i === 0 || q.twoWay ? '#7a4fd0' : '#f09a2c', R = q.r ?? 13;
      disc(g, e[0], e[1], R + 3, '#fff'); disc(g, e[0], e[1], R + 1, col); if (out) disc(g, e[0], e[1], R - 3, '#f4f8ff'); g.strokeStyle = out ? col : 'rgba(255,255,255,.75)'; g.lineWidth = 2.5;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(e[0], e[1], 3 + k * 4, time * (i ? -3 : 3) + k * 2, time * (i ? -3 : 3) + k * 2 + 2.4); g.stroke(); }
    }
  }
  /** Le bumper touché s'allume et gonfle un instant. */
  ping(x: number, y: number) { let best: Bump | null = null, d = 1e9; for (const b of this.c.bumps ?? []) { if (b.look || (b.m !== 'spring' && b.m !== 'rubber')) continue; const e = Math.hypot(b.x - x, b.y - y) - b.r; if (e < d) { d = e; best = b; } } if (!best || d >= 16) return; const l = Math.hypot(best.x - x, best.y - y) || 1, b = best; this.lit = this.lit.filter((q) => q.b !== b); this.lit.push({ b, t: performance.now(), dx: (b.x - x) / l, dy: (b.y - y) / l }); }
  over(g: Ctx, tick: number, time: number, near: boolean) {
    const c = this.c;
    this.lit = this.lit.filter(({ b, t, dx, dy }) => { const u = (performance.now() - t) / 620; if (u >= 1) return false; const a = Math.exp(-4.2 * u) * Math.cos(u * 21); g.globalAlpha = (1 - u) ** 2; g.strokeStyle = '#ffd257'; g.lineWidth = 1 + 3.5 * (1 - u); g.beginPath(); g.arc(b.x, b.y, b.r + 3 + 15 * (1 - (1 - u) ** 3), 0, 7); g.stroke(); g.globalAlpha = 1; boule(g, b, a, dx, dy, Math.max(0, 1 - u * 2.4)); return true; });
    for (const m of c.movers ?? []) {
      if (m.k === 'gate') {
        if (m.look === 'garland') { const on = gateOpen(m, tick), u = (tick / 120 / m.period + (m.phase ?? 0)) % 1, l = on ? 1 - (u * m.period) / m.open : 0; for (const e of [m.a, m.b]) { disc(g, e[0], e[1] + 1.5, m.r, '#1f3b2c'); disc(g, e[0], e[1], m.r, '#2f9d57'); disc(g, e[0], e[1], m.r * 0.55, on ? (l < 0.25 ? '#f6b52c' : '#9dffb0') : '#ff5a4a'); } if (!on) { g.strokeStyle = 'rgba(20,20,50,.25)'; g.lineWidth = 9; ln(g, m.a, m.b, 7); candy(g, m.a, m.b, m.r); } continue; }
        const open = gateOpen(m, tick), u = (tick / 120 / m.period + (m.phase ?? 0)) % 1, left = open ? 1 - (u * m.period) / m.open : 0;
        for (const e of [m.a, m.b]) { disc(g, e[0], e[1] + 1.5, m.r, '#3d3a3a'); disc(g, e[0], e[1], m.r, '#8d8782'); disc(g, e[0], e[1], m.r * 0.55, open ? (left < 0.25 ? '#f6b52c' : '#58c662') : '#e23f45'); }
        if (!open) { g.strokeStyle = 'rgba(30,25,45,.25)'; g.lineWidth = m.r * 2; ln(g, m.a, m.b, 7); g.strokeStyle = '#4e4a4d'; g.lineWidth = m.r * 2; ln(g, m.a, m.b, 2); g.strokeStyle = '#a7a0a0'; g.lineWidth = m.r; ln(g, m.a, m.b, -1); g.strokeStyle = '#3f3b3e'; g.lineWidth = 2.5; g.setLineDash([2, 8]); ln(g, m.a, m.b, 0); g.setLineDash([]); }
        continue;
      }
      if (m.look === 'snowball') { const k = moverCaps(m, tick)[0], a = (tick / 120 / m.period) * 12; disc(g, k.ax + 2, k.ay + 8, m.r, 'rgba(20,20,50,.22)'); disc(g, k.ax, k.ay + 2, m.r, '#9fbdd2'); disc(g, k.ax, k.ay, m.r - 0.5, '#ffffff'); for (let i = 0; i < 4; i++) { g.strokeStyle = '#c4d9e7'; g.lineWidth = 2.4; g.beginPath(); g.arc(k.ax, k.ay, m.r * 0.6, a + i * 1.57, a + i * 1.57 + 0.8); g.stroke(); } continue; }
      if (m.look === 'gift') { const k = moverCaps(m, tick)[0]; disc(g, k.ax + 2, k.ay + 7, m.r, 'rgba(20,20,50,.22)'); disc(g, k.ax, k.ay, m.r, '#ffffff'); giftBox(g, k.ax - m.r * 0.72, k.ay - m.r * 0.72, m.r * 1.44, m.r * 1.44, Math.round(m.period * 10)); continue; }
      if (m.look === 'candy') { for (const k of moverCaps(m, tick)) { g.strokeStyle = 'rgba(20,20,50,.22)'; g.lineWidth = m.r * 2; g.beginPath(); g.moveTo(k.ax, k.ay + 8); g.lineTo(k.bx, k.by + 8); g.stroke(); candy(g, [k.ax, k.ay], [k.bx, k.by], m.r); } if (m.k === 'spin') { disc(g, m.c[0], m.c[1], m.r, '#a32a35'); disc(g, m.c[0], m.c[1], m.r - 0.5, '#ffd45e'); star(g, m.c[0], m.c[1], m.r * 0.9, m.r * 0.42, 5, '#ffffff'); } continue; }
      for (const [dy, w, col] of [[8, 2, 'rgba(30,25,45,.22)'], [2, 2, '#7d2a22'], [0, 2, '#e2543f'], [-1, 1, '#ff9276']] as const) { g.strokeStyle = col; g.lineWidth = m.r * w; for (const k of moverCaps(m, tick)) { g.beginPath(); g.moveTo(k.ax, k.ay + dy); g.lineTo(k.bx, k.by + dy); g.stroke(); } }
      if (m.k === 'spin') { const u = (tick / 120 / m.period) * 6.283; if (c.theme === 'usine') gear(g, m.c[0], m.c[1], m.r, '#6b6259', '#c9bda9', u); else { disc(g, m.c[0], m.c[1], m.r, '#7d2a22'); disc(g, m.c[0], m.c[1], m.r - 1.5, '#ffd28a'); } }
    }
    // Drapeau : s'efface quand une balle approche pour ne jamais gêner la visée.
    if (c.target) return; for (const [hx, hy] of c.hole2 ? [c.hole, c.hole2] : [c.hole]) { g.globalAlpha = near ? 0.3 : 1; g.strokeStyle = 'rgba(30,25,45,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + 20, hy + 10); g.stroke();
    g.strokeStyle = '#fffdf5'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy + 1); g.lineTo(hx, hy - 38); g.stroke();
    const w1 = Math.sin(time * 4) * 2, w2 = Math.sin(time * 4 + 1.4) * 2.5; g.fillStyle = '#e23f45'; g.beginPath(); g.moveTo(hx + 1, hy - 39); g.quadraticCurveTo(hx + 12, hy - 40 + w1, hx + 25, hy - 31 + w2); g.quadraticCurveTo(hx + 12, hy - 26 + w1, hx + 1, hy - 22); g.fill(); g.globalAlpha = 1; }
  }
  particles(g: Ctx, dt: number) {
    this.rings(g);
    this.parts = this.parts.filter((q) => (q.life -= dt) > 0);
    for (const q of this.parts) { q.vy += (q.g ?? 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.96; q.vy *= 0.96; g.globalAlpha = Math.min(1, (q.life / q.max) * 1.6); disc(g, q.x, q.y, q.r, q.c); }
    g.globalAlpha = 1;
  }
}
const ln = (g: Ctx, a: V, b: V, dy: number) => { g.beginPath(); g.moveTo(a[0], a[1] + dy); g.lineTo(b[0], b[1] + dy); g.stroke(); };

/** Motif d'une balle, à plat, centré sur l'origine : c'est aussi la texture posée sur la sphère pendant un match. */
function pattern(g: Ctx, b: Ball, r: number) {
  g.fillStyle = g.strokeStyle = b.c2; g.lineWidth = r * 0.42;
  if (b.pat === 'plain') { g.fillStyle = '#3f74cf'; g.fillRect(-r, -r * 0.13, 2 * r, r * 0.26); g.fillStyle = b.c1; g.beginPath(); g.arc(0, 0, r * 0.4, 0, 7); g.fill(); g.fillStyle = '#e2514b'; g.beginPath(); g.arc(0, 0, r * 0.25, 0, 7); g.fill(); }
  else if (b.pat === 'bauble') { g.lineWidth = r * 0.22; g.beginPath(); for (let i = 0; i < 9; i++) g.lineTo(-r + (i * r) / 4, i % 2 ? r * 0.24 : -r * 0.24); g.stroke(); for (const k of [-1, 1]) for (let i = -1; i < 2; i++) { g.beginPath(); g.arc(i * r * 0.5, k * r * 0.62, r * 0.1, 0, 7); g.fill(); } }
  else if (b.pat === 'snow') { g.globalAlpha = 0.8; for (const [a, c, q] of [[-0.3, 0.35, 0.42], [0.45, 0.1, 0.34], [-0.1, -0.5, 0.3], [0.35, 0.68, 0.24]]) { g.beginPath(); g.arc(a * r, c * r, q * r, 0.3, 2.6); g.lineWidth = r * 0.12; g.stroke(); } g.globalAlpha = 1; }
  else if (b.pat === 'ginger') { g.lineWidth = r * 0.13; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 40; i++) { const u = (i / 40) * 6.283, q = r * (0.76 + Math.sin(u * 10) * 0.07); g.lineTo(Math.cos(u) * q, Math.sin(u) * q); } g.stroke(); for (const [x, y] of [[-0.28, -0.18], [0.28, -0.18]]) { g.beginPath(); g.arc(x * r, y * r, r * 0.11, 0, 7); g.fill(); } g.beginPath(); g.arc(0, r * 0.05, r * 0.34, 0.4, 2.74); g.stroke(); }
  else if (b.pat === 'deer') { g.fillStyle = '#e2bd90'; g.beginPath(); g.ellipse(0, r * 0.42, r * 0.56, r * 0.44, 0, 0, 7); g.fill(); g.strokeStyle = '#5c3820'; g.lineWidth = r * 0.14; g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * r * 0.24, -r * 0.42); g.lineTo(s * r * 0.5, -r * 0.88); g.moveTo(s * r * 0.36, -r * 0.62); g.lineTo(s * r * 0.68, -r * 0.6); g.stroke(); disc(g, s * r * 0.3, -r * 0.1, r * 0.11, '#2b1a12'); } disc(g, 0, r * 0.26, r * 0.23, b.c2); disc(g, -r * 0.07, r * 0.19, r * 0.07, '#fff'); }
  else if (b.pat === 'santa') { g.fillStyle = '#f6c9a4'; g.fillRect(-r, -r * 0.22, 2 * r, r * 0.6); g.fillStyle = b.c2; g.fillRect(-r, -r * 0.42, 2 * r, r * 0.26); g.beginPath(); g.moveTo(-r, r * 0.05); g.quadraticCurveTo(0, r * 0.55, r, r * 0.05); g.lineTo(r, r); g.lineTo(-r, r); g.fill(); for (const s of [-1, 1]) disc(g, s * r * 0.26, r * 0.0, r * 0.09, '#2b1a12'); disc(g, 0, r * 0.18, r * 0.13, '#ef9a86'); }
  else if (b.pat === 'gold') { const q = g.createLinearGradient(-r, -r, r, r); q.addColorStop(0, '#fff0a8'); q.addColorStop(0.5, '#f2b92e'); q.addColorStop(1, '#b87412'); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); star(g, 0, 0, r * 0.8, r * 0.36, 5, '#fff6cf'); g.strokeStyle = '#c98518'; g.lineWidth = r * 0.07; g.stroke(); }
  else if (b.pat === 'gift') { g.fillRect(-r * 0.17, -r, r * 0.34, 2 * r); g.fillRect(-r, -r * 0.17, 2 * r, r * 0.34); for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.7); g.beginPath(); g.ellipse(0, -r * 0.42, r * 0.17, r * 0.32, 0, 0, 7); g.fill(); g.restore(); } disc(g, 0, 0, r * 0.18, '#fff6cf'); }
  else if (b.pat === 'saison') { g.save(); g.scale(r, r); g.lineCap = g.lineJoin = 'round'; SAISON_ART[b.id]?.(g); g.restore(); }
  else if (b.pat === 'img') { g.globalAlpha = 0.5; g.beginPath(); g.arc(0, 0, r * 0.5, 0, 7); g.fill(); g.globalAlpha = 1; } // le temps que l'illustration arrive
}
/** Motif tracé par le jeu, vu de face, à la taille voulue : net même en grand. Sert à la vitrine des balles sans illustration. */
export function flatSkin(b: Ball, n: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'), r = n / 2, g = cv.getContext('2d')!; cv.width = cv.height = n; g.fillStyle = b.c1; g.fillRect(0, 0, n, n); g.translate(r, r); g.save(); pattern(g, b, r); g.restore();
  for (let i = 0; i < 110; i++) { const u = Math.sqrt((i + 0.5) / 110) * r, a = i * 2.39996; disc(g, Math.cos(a) * u, Math.sin(a) * u, r * 0.05, 'rgba(20,20,60,.1)'); disc(g, Math.cos(a) * u + r * 0.007, Math.sin(a) * u + r * 0.009, r * 0.043, 'rgba(255,255,255,.12)'); } return cv;
}
/** Dessin d'une balle immobile, dans les menus. `turn` incline le motif. */
export function drawBall(g: Ctx, b: Ball, x: number, y: number, r: number, turn = 0, time = -1) {
  g.save(); g.translate(x, y); if (time >= 0) effect(g, b, r, time, 1, true);
  if (b.img !== undefined) { const H = r > 100 ? large(b) : null; g.save(); if (H) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); } g.rotate(turn); const ok = H ? (g.imageSmoothingQuality = 'high', g.drawImage(H, -r / 0.935, -r / 0.935, (r * 2) / 0.935, (r * 2) / 0.935), true) : art(g, b, r); g.restore(); if (H) gloss(g, r, false); if (ok) { if (time >= 0) { effect(g, b, r, time, 1, false); idle(g, b, r, time, 1, 1.32); } g.restore(); return; } }
  g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = b.c1; g.fill(); g.save(); g.clip(); g.rotate(turn); pattern(g, b, r); g.restore();
  if (r > 20) { g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); for (let j = -5; j < 6; j++) for (let i = -5; i < 6; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * r * 0.27, y = j * r * 0.235, d = Math.hypot(x, y) / r; if (d > 0.93) continue; const k = Math.sqrt(1 - d * d), a = Math.atan2(y, x); g.save(); g.translate(x, y); g.rotate(a); g.scale(Math.max(0.35, k), 1); disc(g, 0, 0, r * 0.082, 'rgba(20,20,60,.13)'); disc(g, 0, r * 0.024, r * 0.07, 'rgba(255,255,255,.15)'); g.restore(); } g.restore(); }
  gloss(g, r); g.restore();
}
/** Lumière fixe, venue d'en haut à gauche : elle ne tourne jamais avec la balle. */
function gloss(g: Ctx, r: number, arc = true) {
  const q = g.createRadialGradient(-r * 0.32, -r * 0.42, r * 0.08, 0, 0, r * 1.05); q.addColorStop(0, 'rgba(255,255,255,.7)'); q.addColorStop(0.32, 'rgba(255,255,255,.1)'); q.addColorStop(0.7, 'rgba(20,20,70,.05)'); q.addColorStop(1, 'rgba(15,15,60,.5)');
  g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); if (r > 20) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-r * 0.36, -r * 0.52, r * 0.24, r * 0.13, -0.6, 0, 7); g.fill(); if (arc) { g.strokeStyle = 'rgba(160,220,255,.5)'; g.lineWidth = r * 0.07; g.beginPath(); g.arc(0, 0, r * 0.88, 0.5, 1.9); g.stroke(); } } g.lineWidth = Math.max(0.8, r * (arc ? 0.09 : 0.03)); g.strokeStyle = 'rgba(25,20,40,.55)'; if (!arc) { g.beginPath(); g.arc(0, 0, r * 0.985, 0, 7); } g.stroke();
}

// ------------------------------------------------------------ balle qui roule
/** Orientation d'une balle : matrice de rotation, colonne par colonne. */
export type Rot = number[];
export const upright = (): Rot => [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** Fait rouler la balle d'un angle `a` vers la direction (dx, dy), de norme 1 : le dessus de la balle part dans le sens de la marche. */
export function rolled(m: Rot, dx: number, dy: number, a: number): Rot {
  const c = Math.cos(a), s = Math.sin(a), o: Rot = [];
  for (let k = 0; k < 9; k += 3) { const x = m[k], y = m[k + 1], z = m[k + 2], d = x * dx + y * dy, e = d * c + z * s - d; o.push(x + dx * e, y + dy * e, z * c - d * s); }
  for (let k = 0; k < 9; k += 3) { const l = Math.hypot(o[k], o[k + 1], o[k + 2]) || 1; o[k] /= l; o[k + 1] /= l; o[k + 2] /= l; } // aucune dérive, même après des milliers d'images
  return o;
}
const skins = new Map<string, Uint8ClampedArray>(), spheres = new Map<number, Float32Array>(), balls = new WeakMap<object, { n: number; cv: HTMLCanvasElement; g: Ctx; img: ImageData }>();
/**
 * Repères de roulement. Une balle au flanc uni aurait l'air de glisser dès que son motif passe dessous : on mesure le relief de la couronne extérieure
 * de la texture (le flanc de la sphère) et, s'il manque, on y pose des touches de sa couleur d'effet. Toute balle ajoutée plus tard en profite.
 */
function marksOn(g: Ctx, b: Ball, TX: number) {
  const d = g.getImageData(0, 0, TX, TX).data, h = TX / 2, l: number[] = []; for (let k = 0; k < 48; k++) { const a = (k / 48) * 6.283, i = (Math.round(h + Math.sin(a) * h * 0.8) * TX + Math.round(h + Math.cos(a) * h * 0.8)) * 4; l.push(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11); }
  const m = [...l].sort((a, x) => a - x)[24], part = l.filter((x) => Math.abs(x - m) > 38).length / 48, turns = l.filter((x, i) => Math.abs(x - l[(i + 45) % 48]) > 40).length; if (part > 0.42 && turns > 20) return; // le flanc a déjà du relief, et il alterne
  const lum = (c: string) => [1, 3, 5].reduce((a, i, j) => a + parseInt(c.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][j], 0), c = Math.abs(lum(b.c2) - m) > 45 ? b.c2 : m > 128 ? '#2a3350' : '#ffffff';
  g.save(); g.setTransform(1, 0, 0, 1, h, h); g.fillStyle = g.strokeStyle = c; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * 1.0472 + 0.52); g.translate(0, -h * 0.79); g.globalAlpha = Math.max(0.65, 0.9 - part); if (i % 2) { g.beginPath(); g.moveTo(0, -h * 0.19); g.lineTo(h * 0.13, 0); g.lineTo(0, h * 0.19); g.lineTo(-h * 0.13, 0); g.fill(); } else { g.lineWidth = h * 0.09; g.beginPath(); g.arc(0, h * 0.3, h * 0.36, -2.1, -1.04); g.stroke(); g.beginPath(); g.arc(0, h * 0.12, h * 0.06, 0, 7); g.fill(); } g.restore(); }
  g.restore();
}
/**
 * Texture dépliée tirée du dessin en haute définition : même projection que la fiche en relief (vitrine.ts). Nulle tant que le dessin n'est pas arrivé.
 * Les huit dernières suffisent : on ne regarde jamais plus de balles de près à la fois.
 */
const fines = new Map<string, Uint8ClampedArray>();
function fineSkin(b: Ball, TX: number): Uint8ClampedArray | null {
  const id = b.id + TX, d = fines.get(id); if (d) return d; const cv = large(b); if (!cv) return null; const N = TX > 200 ? 640 : 320; let g = cv.getContext('2d')!; if (N !== cv.width) { const c = document.createElement('canvas'); c.width = c.height = N; g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, N, N); }
  const t = g.getImageData(0, 0, N, N).data, o = new Uint8ClampedArray(TX * TX * 4), h = TX / 2, H = N / 2;
  for (let y = 0; y < TX; y++) for (let x = 0; x < TX; x++) { const X = (x + 0.5 - h) / h, Y = (y + 0.5 - h) / h, l = Math.max(1e-4, Math.hypot(X, Y)), e = Math.min(1, l), R = ((0.56 * Math.sin((e * Math.PI) / 2) + 0.375 * e) * H) / l, U = H + X * R - 0.5, V = H + Y * R - 0.5, u = U | 0, v = V | 0, a = U - u, c = V - v, i = (v * N + u) * 4, j = i + N * 4, k = (y * TX + x) * 4; for (let q = 0; q < 3; q++) o[k + q] = (t[i + q] * (1 - a) + t[i + 4 + q] * a) * (1 - c) + (t[j + q] * (1 - a) + t[j + 4 + q] * a) * c; o[k + 3] = 255; }
  fines.set(id, o); if (fines.size > 8) fines.delete(fines.keys().next().value!); return o;
}
function skin(b: Ball, TX = 96): Uint8ClampedArray {
  const id = TX === 96 ? b.id : b.id + TX; let d = skins.get(id); if (d) return d; const cv = document.createElement('canvas'); cv.width = cv.height = TX; const g = cv.getContext('2d', { willReadFrequently: true })!, r = TX / 2; g.imageSmoothingQuality = 'high'; if (texture(g, b, TX)) { if (!b.solo) marksOn(g, b, TX); d = g.getImageData(0, 0, TX, TX).data; skins.set(id, d); return d; } g.fillStyle = b.c1; g.fillRect(0, 0, TX, TX); g.translate(r, r); g.save(); pattern(g, b, r); g.restore();
  for (let i = 0; i < 38; i++) { const u = Math.sqrt((i + 0.5) / 38) * r * 0.96, a = i * 2.39996; disc(g, Math.cos(a) * u, Math.sin(a) * u, r * 0.06, 'rgba(20,20,60,.16)'); } // alvéoles
  marksOn(g, b, TX); d = g.getImageData(0, 0, TX, TX).data; if (b.img === undefined) skins.set(id, d); else void ready.then(() => skins.delete(id)); return d;
}
/** acos(z) / (sin × π/2) : place un point de la sphère sur la texture, sans déformer le motif près du bord. */
const LIFT = Float32Array.from({ length: 257 }, (_, i) => { const z = Math.min(0.99999, i / 256), s = Math.sqrt(1 - z * z); return (Math.acos(z) * 2) / Math.PI / s; });
/**
 * Balle en trois dimensions : chaque pixel de la sphère va chercher sa couleur dans le motif, selon l'orientation de la balle.
 * `who` désigne la balle dessinée : chacune a sa propre toile. Safari ne recopie une toile qu'à la fin de l'image ; avec une seule pour toutes, chaque
 * joueur recevait l'apparence de la dernière balle peinte, toujours celle du joueur local.
 * `poses` contient plusieurs orientations quand elle tourne vite : leur moyenne donne un filé, comme sur une vraie balle. `px` : taille d'une unité à l'écran.
 */
export function drawRoll(g: Ctx, b: Ball, x: number, y: number, r: number, poses: Rot[], px: number, fine = false, who: object = g.canvas) {
  const n = fine ? Math.min(b.solo ? 320 : 256, Math.ceil(r * (b.solo ? 3 : 2))) : Math.max(16, Math.min(96, Math.ceil(BALL_R * 2 * px))), TX = !fine || (b.solo && n < 90) ? 96 : n > (b.solo ? 180 : 130) ? 384 : 192; let p = spheres.get(n)!, q = balls.get(who)!;
  if (!p) { p = new Float32Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = ((i + 0.5) * 2) / n - 1, Y = ((j + 0.5) * 2) / n - 1, l = Math.hypot(X, Y), f = l > 0.999 ? 0.999 / l : 1, k = (j * n + i) * 4; p[k] = X * f; p[k + 1] = Y * f; p[k + 2] = Math.sqrt(Math.max(0, 1 - (l * f) ** 2)); p[k + 3] = l > 1.12 ? 0 : 1; } spheres.set(n, p); }
  if (q?.n !== n) { const cv = document.createElement('canvas'); cv.width = cv.height = n; const c = cv.getContext('2d')!; q = { n, cv, g: c, img: c.createImageData(n, n) }; balls.set(who, q); }
  const t = (fine && n >= 90 && fineSkin(b, TX)) || skin(b, TX), o = q.img.data, h = TX / 2 - 0.01, w = 1 / poses.length;
  for (let k = 0; k < p.length; k += 4) {
    if (!p[k + 3]) continue; const X = p[k], Y = p[k + 1], Z = p[k + 2]; let R = 0, G = 0, B = 0;
    if (fine) { // vu de près (accueil, fiches) : chaque point mélange ses quatre voisins, les bords du motif restent lisses
      const m = poses[0], z = Math.min(255.99, Math.abs(X * m[6] + Y * m[7] + Z * m[8]) * 256), e = z | 0, f = (LIFT[e] + (LIFT[e + 1] - LIFT[e]) * (z - e)) * h, U = Math.max(0, Math.min(TX - 1.01, h + (X * m[0] + Y * m[1] + Z * m[2]) * f - 0.5)), V = Math.max(0, Math.min(TX - 1.01, h + (X * m[3] + Y * m[4] + Z * m[5]) * f - 0.5)), u = U | 0, v = V | 0, a = U - u, c = V - v, i = (v * TX + u) * 4, j = i + TX * 4, A = (1 - a) * (1 - c), D = a * (1 - c), E = (1 - a) * c, F = a * c;
      o[k] = t[i] * A + t[i + 4] * D + t[j] * E + t[j + 4] * F; o[k + 1] = t[i + 1] * A + t[i + 5] * D + t[j + 1] * E + t[j + 5] * F; o[k + 2] = t[i + 2] * A + t[i + 6] * D + t[j + 2] * E + t[j + 6] * F; o[k + 3] = 255; continue;
    }
    for (const m of poses) { const z = Math.abs(X * m[6] + Y * m[7] + Z * m[8]), f = LIFT[Math.min(256, (z * 256) | 0)] * h, u = Math.max(0, Math.min(TX - 1, (h + (X * m[0] + Y * m[1] + Z * m[2]) * f) | 0)), v = Math.max(0, Math.min(TX - 1, (h + (X * m[3] + Y * m[4] + Z * m[5]) * f) | 0)), i = (v * TX + u) * 4; R += t[i]; G += t[i + 1]; B += t[i + 2]; }
    o[k] = R * w; o[k + 1] = G * w; o[k + 2] = B * w; o[k + 3] = 255;
  }
  q.g.putImageData(q.img, 0, 0); g.save(); g.translate(x, y); g.save(); g.beginPath(); g.arc(0, 0, r, 0, 7); g.clip(); g.drawImage(q.cv, -r, -r, r * 2, r * 2); g.restore(); gloss(g, r, !(fine && n >= 90 && b.img !== undefined)); g.restore();
}
export function thumb(c0: Course, w: number): HTMLCanvasElement {
  const c = natif(c0);
  const cv = document.createElement('canvas'), k = 2, h = Math.round((w * 620) / 380); cv.width = w * k; cv.height = h * k; cv.style.aspectRatio = '380/620';
  const [cw, ch] = sizeOf(c), s = Math.min(w / (cw + 20), h / (ch + 20)), v = { s, ox: (w - cw * s) / 2, oy: (h - ch * s) / 2, w, h }, g = cv.getContext('2d')!; paintStatic(g, c, v, k); g.setTransform(s * k, 0, 0, s * k, v.ox * k, v.oy * k); const sc = new Scene(c); sc.under(g, 260, 0); sc.over(g, 260, 0, false); return cv;
}
export { ballOf };
/** Balle équipée du menu : la vraie balle du jeu, qui tourne lentement sur elle-même. Son reflet, lui, reste en place. */
export function drawSpin(g: Ctx, b: Ball, x: number, y: number, r: number, t: number, aura: boolean) {
  g.save(); g.translate(x, y); if (aura) effect(g, b, r, t, 1, true); drawRoll(g, b, 0, 0, r, [rolled(upright(), 0.96, 0.28, (t * 6.2832) / 16)], 1, true); if (aura) { effect(g, b, r, t, 1, false); idle(g, b, r, t, 1, 1.32); } g.restore();
}
export { BALL_R, inShape };
/** Le damier de départ s'éclaire doucement : c'est le moment de choisir sa place. `a` de 0 à 1. */
export function teeGlow(g: CanvasRenderingContext2D, c: Course, a: number) {
  for (const [x, y, w, h] of teesOf(c)) { const nx = Math.max(2, Math.round(w / 12)), ny = Math.max(2, Math.round(h / 12)), p = w / nx, q = h / ny; g.fillStyle = `rgba(255,255,255,${(0.1 * a).toFixed(3)})`; g.fillRect(x, y, w, h); g.fillStyle = `rgba(255,255,255,${(0.26 * a).toFixed(3)})`; for (let i = 0; i < nx; i++) for (let j = i & 1; j < ny; j += 2) g.fillRect(x + i * p, y + j * q, p, q); }
}
