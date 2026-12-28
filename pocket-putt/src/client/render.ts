/** Rendu Canvas 2D. Le décor fixe est peint une seule fois sur un calque ; seul le vivant est redessiné à chaque image. */
import { H, inPoly, inShape, W, type Course, type Shape, type Theme, type V } from '../shared/course.ts';
import { compile, gateOpen, moverCaps, pulseOn, segDist2, surfaceAt, HOLE_R, BALL_R } from '../shared/physics.ts';
import { BALL, type Ball } from '../shared/data.ts';

type Ctx = CanvasRenderingContext2D;
export interface View { s: number; ox: number; oy: number; w: number; h: number }
interface Pal { bg: string; bg2: string; g1: string; g2: string; edge: string; edgeTop: string; edgeDark: string; solid: string; solidTop: string; solidDark: string; liquid: string; liquid2: string; foam: string; sand: string; sand2: string; props: string[] }
const P = (o: Partial<Pal>): Pal => ({
  bg: '#5da447', bg2: '#4f943c', g1: '#8bcf57', g2: '#7ec44c', edge: '#b9793f', edgeTop: '#dba261', edgeDark: '#7a4a25', solid: '#3f8f43', solidTop: '#5cb257', solidDark: '#2a6630',
  liquid: '#3fa9dc', liquid2: '#2b8cc4', foam: '#bfe9fb', sand: '#f3dd98', sand2: '#e2c678', props: ['bush', 'flower', 'tree', 'flower'], ...o,
});
export const PAL: Record<Theme, Pal> = {
  jardin: P({}),
  plage: P({ bg: '#f0d793', bg2: '#e6c97e', edge: '#e9e2d0', edgeTop: '#fffaf0', edgeDark: '#a99a78', props: ['palm', 'shell', 'parasol', 'shell'] }),
  foret: P({ bg: '#3b7440', bg2: '#336638', g1: '#79b84e', g2: '#6dac45', edge: '#8a5a34', edgeTop: '#ad7a49', edgeDark: '#54341d', solid: '#7a5230', solidTop: '#c79a62', solidDark: '#4a2f1a', props: ['pine', 'tree', 'pine', 'mush'] }),
  desert: P({ bg: '#e2a95f', bg2: '#d69a50', g1: '#a9c65a', g2: '#9dbb50', edge: '#c96f42', edgeTop: '#e89464', edgeDark: '#86412a', sand: '#f7d58d', sand2: '#e4b969', props: ['cactus', 'rock', 'cactus', 'rock'] }),
  montagne: P({ bg: '#7f9a6d', bg2: '#728d61', g1: '#93cb67', g2: '#87c05c', edge: '#8b8f94', edgeTop: '#b5babf', edgeDark: '#565b62', solid: '#878d95', solidTop: '#aab0b8', solidDark: '#535962', props: ['rock', 'pine', 'rock', 'pine'] }),
  neige: P({ bg: '#e6f0f5', bg2: '#d5e4ed', g1: '#8fc779', g2: '#84bd6f', edge: '#a8703f', edgeTop: '#f7fbff', edgeDark: '#6b4527', solid: '#8fb9d6', solidTop: '#c7e2f3', solidDark: '#5d87a6', liquid: '#2f86b8', liquid2: '#1f6d9c', sand: '#f8fcff', sand2: '#d9e8f1', props: ['snowpine', 'snowman', 'snowpine', 'rock'] }),
  iles: P({ bg: '#79c8ee', bg2: '#79c8ee', g1: '#93d65f', g2: '#86cb54', edge: '#a7dbf4', edgeTop: '#d8f1fc', edgeDark: '#5fb0d8', liquid: '#79c8ee', liquid2: '#61b7e2', foam: '#ffffff', props: ['cloud'] }),
  chateau: P({ bg: '#6d8f58', bg2: '#62834f', edge: '#9a9488', edgeTop: '#c6c0b2', edgeDark: '#5f594e', solid: '#9a9488', solidTop: '#c0b9ab', solidDark: '#635d52', props: ['banner', 'bush', 'tree', 'banner'] }),
  volcan: P({ bg: '#59423f', bg2: '#4c3735', g1: '#93a957', g2: '#889e4e', edge: '#4e4044', edgeTop: '#77646a', edgeDark: '#2a2124', solid: '#54464a', solidTop: '#7b6a70', solidDark: '#2f2528', liquid: '#f0642c', liquid2: '#cf3f1c', foam: '#ffd05a', sand: '#b9a59c', sand2: '#a08c84', props: ['darkrock', 'ember', 'darkrock', 'darkrock'] }),
  usine: P({ bg: '#8d7f6d', bg2: '#807260', g1: '#86bd74', g2: '#7bb26a', edge: '#b5793a', edgeTop: '#d9a052', edgeDark: '#6f4720', solid: '#93887a', solidTop: '#b8ad9d', solidDark: '#5c5348', props: ['crate', 'gear', 'pipe', 'crate'] }),
};
const INK = '#2b2a33';
function rng(seed: string) { let h = 9; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 0x5f356495); return () => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12; return ((h >>> 0) % 1e6) / 1e6; }; }
const poly = (g: Ctx, p: V[], dy = 0) => { g.beginPath(); p.forEach((v, i) => (i ? g.lineTo(v[0], v[1] + dy) : g.moveTo(v[0], v[1] + dy))); g.closePath(); };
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
const disc = (g: Ctx, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const shade = (g: Ctx, x: number, y: number, rx: number, ry = rx * 0.5) => { g.fillStyle = 'rgba(30,25,45,.18)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };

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

// ---------------------------------------------------------------- calque fixe
export function paintStatic(g: Ctx, c: Course, v: View, dpr: number, props = true) {
  const p = PAL[c.theme], r = rng(c.id), cc = compile(c);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = p.bg; g.fillRect(0, 0, v.w, v.h);
  g.setTransform(v.s * dpr, 0, 0, v.s * dpr, v.ox * dpr, v.oy * dpr);
  const x0 = -v.ox / v.s, y0 = -v.oy / v.s, x1 = x0 + v.w / v.s, y1 = y0 + v.h / v.s;
  if (props) {
    for (let i = 0; i < 26; i++) { g.fillStyle = p.bg2; g.beginPath(); g.ellipse(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 26 + r() * 50, 14 + r() * 26, 0, 0, 7); g.fill(); }
    const far = (x: number, y: number) => { for (const k of cc.caps) if (segDist2(x, y, k) < 38 * 38) return false; return true; };
    for (let y = Math.floor(y0 / 54) * 54; y < y1 + 30; y += 54) for (let x = Math.floor(x0 / 54) * 54; x < x1 + 30; x += 54) {
      const px = x + r() * 34, py = y + r() * 34, name = p.props[Math.floor(r() * p.props.length)];
      if (inPoly(c.outline, px, py) || !far(px, py) || r() < 0.18) continue;
      g.save(); g.translate(px, py); const k = 0.8 + r() * 0.4; g.scale(k, k); PROPS[name](g, r); g.restore();
    }
  }
  // Bordure
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (c.theme !== 'iles') {
    poly(g, c.outline, 9); g.strokeStyle = 'rgba(30,25,45,.25)'; g.lineWidth = 27; g.stroke();
    poly(g, c.outline, 4); g.strokeStyle = p.edgeDark; g.lineWidth = 25; g.stroke();
    poly(g, c.outline); g.strokeStyle = p.edge; g.lineWidth = 25; g.stroke();
    poly(g, c.outline); g.strokeStyle = p.edgeTop; g.lineWidth = 19; g.stroke();
    if (c.edge === 'stone' || c.theme === 'montagne') { g.setLineDash([20, 3]); g.strokeStyle = p.edge; g.lineWidth = 17; poly(g, c.outline); g.stroke(); g.setLineDash([]); }
    poly(g, c.outline); g.strokeStyle = p.edgeDark; g.lineWidth = 4; g.stroke();
  }
  g.save(); poly(g, c.outline); g.clip();
  g.fillStyle = p.g1; g.fillRect(0, 0, W, H);
  const mow = () => { g.fillStyle = p.g2; for (let y = 0; y < H; y += 60) g.fillRect(0, y, W, 30); };
  mow();
  for (const s of c.grounds ?? []) {
    if (s.s === 'grass') {
      if (s.look === 'planks') { planks(g, s); continue; }
      if (c.theme === 'iles') { shape(g, s, 13); g.fillStyle = '#8b6a4a'; g.fill(); shape(g, s, 7); g.fillStyle = '#a9825a'; g.fill(); }
      else { shape(g, s, 4); g.fillStyle = p.edgeDark; g.fill(); }
      g.save(); shape(g, s); g.clip(); g.fillStyle = p.g1; g.fillRect(0, 0, W, H); mow(); g.restore();
      shape(g, s); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.stroke();
      continue;
    }
    const col = s.s === 'sand' ? [p.sand, p.sand2] : s.s === 'ice' ? ['#cdeefb', '#a9dcf1'] : s.s === 'mud' ? ['#94714a', '#7b5b39'] : [p.liquid, p.liquid2];
    if (c.theme === 'iles' && s.s === 'water') { g.fillStyle = p.bg; g.fillRect(-9, -9, W + 18, H + 18); for (let i = 0; i < 13; i++) { g.save(); g.translate(r() * W, r() * H); g.scale(1.3, 1.1); PROPS.cloud(g, r); g.restore(); } continue; }
    shape(g, s); g.fillStyle = col[1]; g.fill(); g.save(); g.clip();
    shape(g, s, s.s === 'water' ? 5 : 3); g.fillStyle = col[0]; g.fill();
    const [bx, by, bw, bh] = bbox(s), n = Math.min(90, (bw * bh) / 90);
    if (s.s === 'sand' || s.s === 'mud') for (let i = 0; i < n; i++) disc(g, bx + r() * bw, by + r() * bh, s.s === 'mud' ? 1 + r() * 3 : 0.9, i % 3 ? col[1] : s.s === 'mud' ? '#a88259' : 'rgba(255,255,255,.5)');
    if (s.s === 'ice') { g.strokeStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < bw * bh / 3500; i++) { const x = bx + r() * bw, y = by + r() * bh, l = 8 + r() * 26; g.lineWidth = 1 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.6); g.stroke(); } }
    g.restore();
    if (s.s === 'water') { shape(g, s); g.strokeStyle = c.theme === 'volcan' ? '#6b2a1a' : p.foam; g.lineWidth = 3; g.stroke(); }
  }
  for (const f of c.forces ?? []) if (f.k === 'slope') {
    const [bx, by, bw, bh] = bbox(f), k = Math.min(1, f.f / 420);
    g.save(); shape(g, f); g.clip();
    const cx = bx + bw / 2, cy = by + bh / 2, hx = (f.dir[0] * bw) / 2, hy = (f.dir[1] * bh) / 2, q = g.createLinearGradient(cx - hx, cy - hy, cx + hx, cy + hy);
    q.addColorStop(0, `rgba(255,255,220,${0.22 + 0.25 * k})`); q.addColorStop(1, `rgba(20,60,30,${0.15 + 0.22 * k})`); g.fillStyle = q; g.fillRect(bx, by, bw, bh);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2.6;
    for (let y = by + 17; y < by + bh - 6; y += 30) for (let x = bx + 17; x < bx + bw - 6; x += 32) chevron(g, x, y, f.dir, 5);
    g.restore();
  }
  // Ombre portée de la bordure vers l'intérieur : donne le léger relief.
  if (c.theme !== 'iles') { g.save(); g.shadowColor = 'rgba(25,30,40,.55)'; g.shadowBlur = 7 * v.s * dpr; g.shadowOffsetY = 6 * v.s * dpr; poly(g, c.outline); g.strokeStyle = p.edgeDark; g.lineWidth = 3; g.stroke(); g.restore(); }
  // Départ, tremplins, trou
  g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2.5; g.setLineDash([6, 5]); g.beginPath(); g.arc(c.start[0], c.start[1], 17, 0, 7); g.stroke(); g.setLineDash([]);
  for (const q of c.ramps ?? []) {
    const [x, y, w, h] = q.rect; g.fillStyle = 'rgba(30,25,45,.3)'; g.fillRect(x + 2, y + 4, w, h + 2);
    const gr = g.createLinearGradient(x, y + (q.dir[1] < 0 ? h : 0), x, y + (q.dir[1] < 0 ? 0 : h)); gr.addColorStop(0, '#a86a34'); gr.addColorStop(1, '#ffd992'); g.fillStyle = gr; g.fillRect(x, y, w, h);
    g.strokeStyle = '#d9562b'; g.lineWidth = 3.5; for (const o of [0.25, 0.5, 0.75]) chevron(g, x + w * o, y + h / 2, q.dir, 4);
  }
  disc(g, c.hole[0], c.hole[1], HOLE_R + 5, 'rgba(255,255,255,.35)'); disc(g, c.hole[0], c.hole[1], HOLE_R + 1.5, '#fff'); disc(g, c.hole[0], c.hole[1], HOLE_R, '#20242c'); g.save(); g.beginPath(); g.arc(c.hole[0], c.hole[1], HOLE_R, 0, 7); g.clip(); disc(g, c.hole[0], c.hole[1] + 5, HOLE_R, '#3a4150'); g.restore();
  // Obstacles fixes, avec épaisseur
  for (const s of c.solids ?? []) {
    poly(g, s.p, 9); g.fillStyle = 'rgba(30,25,45,.22)'; g.fill(); poly(g, s.p, 4); g.fillStyle = p.solidDark; g.fill(); poly(g, s.p); g.fillStyle = p.solid; g.fill();
    g.save(); poly(g, s.p); g.clip(); poly(g, s.p); g.strokeStyle = p.solidTop; g.lineWidth = 7; g.stroke(); g.restore(); poly(g, s.p); g.strokeStyle = p.solidDark; g.lineWidth = 1.5; g.stroke();
  }
  for (const b of c.bars ?? []) {
    const R = b.r ?? 5, line = (dy: number, w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(b.a[0], b.a[1] + dy); g.lineTo(b.b[0], b.b[1] + dy); g.stroke(); };
    const [d, m, t] = b.m === 'stone' ? ['#5a5550', '#8f8981', '#bdb7ac'] : b.low ? ['#8d3a22', '#d9673c', '#ffb27f'] : c.theme === 'iles' ? ['#7a4a25', '#c58a4c', '#eebd7c'] : [p.edgeDark, p.edge, p.edgeTop];
    line(7, R * 2, 'rgba(30,25,45,.22)'); line(3.5, R * 2, d); line(0, R * 2, m); line(-1, R * 1.1, t);
    if (b.low) { g.setLineDash([1, 13]); line(-1, 4, '#fff'); g.setLineDash([]); }
  }
  for (const b of c.bumps ?? []) {
    disc(g, b.x + 2, b.y + 8, b.r, 'rgba(30,25,45,.22)');
    if (b.m === 'rubber') { disc(g, b.x, b.y + 4, b.r, '#8c1f2b'); disc(g, b.x, b.y, b.r, '#e23f45'); disc(g, b.x, b.y, b.r * 0.68, '#fff6ea'); disc(g, b.x, b.y, b.r * 0.36, '#e23f45'); }
    else if (c.theme === 'foret') { disc(g, b.x, b.y + 4, b.r, '#4a2f1a'); disc(g, b.x, b.y, b.r, '#7a5230'); disc(g, b.x, b.y, b.r - 3.5, '#d8ae74'); g.strokeStyle = '#b98a52'; g.lineWidth = 1.5; for (let q = b.r - 8; q > 2; q -= 5) { g.beginPath(); g.arc(b.x + 1, b.y, q, 0, 7); g.stroke(); } }
    else if (c.theme === 'jardin') { disc(g, b.x, b.y + 4, b.r, '#8c4326'); disc(g, b.x, b.y, b.r, '#cf7044'); disc(g, b.x, b.y, b.r - 4, '#3f9444'); for (let i = 0; i < 6; i++) disc(g, b.x + Math.cos(i) * b.r * 0.42, b.y + Math.sin(i) * b.r * 0.42, 3, i % 2 ? '#ffd84a' : '#ff8a7a'); }
    else { disc(g, b.x, b.y + 4, b.r, p.solidDark); disc(g, b.x, b.y, b.r, p.solid); disc(g, b.x - 1, b.y - 1.5, b.r * 0.72, p.solidTop); }
  }
  g.restore();
}
function chevron(g: Ctx, x: number, y: number, d: V, r: number) { g.beginPath(); g.moveTo(x - d[0] * r * 0.6 - d[1] * r, y - d[1] * r * 0.6 + d[0] * r); g.lineTo(x + d[0] * r * 0.6, y + d[1] * r * 0.6); g.lineTo(x - d[0] * r * 0.6 + d[1] * r, y - d[1] * r * 0.6 - d[0] * r); g.stroke(); }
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
export interface DrawBall { x: number; y: number; air: number; ball: Ball; lvl?: number; team: string; label?: string; me?: boolean; idle?: boolean; roll: number; sink?: number; trail?: string }
export class Scene {
  ripples: { x: number; y: number; o: number }[] = [];
  parts: Particle[] = [];
  c: Course;
  constructor(c: Course) {
    this.c = c;
    const r = rng(c.id + 'w'), n = c.theme === 'iles' ? 0 : 400;
    for (let i = 0; i < n && this.ripples.length < 26; i++) { const x = r() * W, y = r() * H; if (inPoly(c.outline, x, y) && [[0, 0], [11, 0], [-11, 0], [0, 6], [0, -6]].every(([a, b]) => surfaceAt(c, x + a, y + b) === 'water')) this.ripples.push({ x, y, o: r() * 6 }); }
  }
  burst(x: number, y: number, n: number, c: string | string[], sp = 90, r = 2.6, life = 0.5, g = 0) {
    if (this.parts.length > 220) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = sp * (0.3 + Math.random() * 0.7); this.parts.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, life, max: life, r: r * (0.6 + Math.random() * 0.7), c: Array.isArray(c) ? c[i % c.length] : c, g }); }
  }
  under(g: Ctx, tick: number, time: number) {
    const c = this.c, p = PAL[c.theme];
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = p.foam; g.lineWidth = 2;
    for (const q of this.ripples) { const u = (time * 0.35 + q.o) % 2; if (u > 1) continue; g.globalAlpha = Math.sin(u * Math.PI) * 0.6; const w = 4 + u * 6; g.beginPath(); g.moveTo(q.x - w, q.y); g.quadraticCurveTo(q.x, q.y - 4, q.x + w, q.y); g.stroke(); }
    g.globalAlpha = 1;
    for (const f of c.forces ?? []) {
      if (f.k === 'slope') continue;
      const [bx, by, bw, bh] = bbox(f), on = pulseOn(f.pulse, tick), hor = f.dir[0] !== 0;
      g.save(); shape(g, f);
      if (f.k === 'boost') { g.fillStyle = '#f2b91f'; g.fill(); } else if (f.k === 'belt') { g.fillStyle = '#5d6470'; g.fill(); g.strokeStyle = '#3c424c'; g.lineWidth = 3; g.stroke(); }
      g.clip();
      const step = f.k === 'belt' ? 24 : 20, off = ((((tick / 120) * (f.k === 'belt' ? f.f : 70)) % step) + step) % step, sgn = f.dir[0] + f.dir[1];
      if (f.k === 'wind') {
        if (on) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.4; for (let i = 0; i < 8; i++) { const u = (time * 1.6 + i * 0.37) % 1, k = Math.sin(u * 3.14) * 24; if (hor) { const x = bx + (sgn > 0 ? u : 1 - u) * bw, y = by + ((i * 0.31) % 1) * bh; g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * sgn, y); g.stroke(); } else { const x = bx + 5 + ((i * 0.31) % 1) * (bw - 10), y = by + (sgn > 0 ? u : 1 - u) * bh; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(u * 9 + i) * 3, y + k * sgn); g.stroke(); } } }
        else { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(bx, by, bw, bh); }
      } else {
        g.strokeStyle = f.k === 'boost' ? '#fff' : '#99a2ae'; g.lineWidth = f.k === 'boost' ? 5 : 4;
        const len = hor ? bw : bh, r = (hor ? bh : bw) * 0.24;
        for (let q = -step; q < len + step; q += step) { const u = q + (sgn > 0 ? off : step - off); if (hor) chevron(g, bx + u, by + bh / 2, f.dir, Math.min(12, r)); else chevron(g, bx + bw / 2, by + u, f.dir, Math.min(12, r)); }
      }
      g.restore();
    }
    for (const q of c.portals ?? []) for (const [i, e] of [q.a, q.b].entries()) {
      const col = i === 0 || q.twoWay ? '#7a4fd0' : '#f09a2c', R = q.r ?? 13;
      disc(g, e[0], e[1], R + 3, '#fff'); disc(g, e[0], e[1], R + 1, col); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5;
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(e[0], e[1], 3 + k * 4, time * (i ? -3 : 3) + k * 2, time * (i ? -3 : 3) + k * 2 + 2.4); g.stroke(); }
    }
  }
  over(g: Ctx, tick: number, time: number, near: boolean) {
    const c = this.c;
    for (const m of c.movers ?? []) {
      if (m.k === 'gate') {
        const open = gateOpen(m, tick), u = (tick / 120 / m.period + (m.phase ?? 0)) % 1, left = open ? 1 - (u * m.period) / m.open : 0;
        for (const e of [m.a, m.b]) { disc(g, e[0], e[1] + 3, 8, '#3d3a3a'); disc(g, e[0], e[1], 8, '#8d8782'); disc(g, e[0], e[1], 4, open ? (left < 0.25 ? '#f6b52c' : '#58c662') : '#e23f45'); }
        if (!open) { g.strokeStyle = 'rgba(30,25,45,.25)'; g.lineWidth = m.r * 2; ln(g, m.a, m.b, 7); g.strokeStyle = '#4e4a4d'; g.lineWidth = m.r * 2; ln(g, m.a, m.b, 2); g.strokeStyle = '#a7a0a0'; g.lineWidth = m.r; ln(g, m.a, m.b, -1); g.strokeStyle = '#3f3b3e'; g.lineWidth = 2.5; g.setLineDash([2, 8]); ln(g, m.a, m.b, 0); g.setLineDash([]); }
        continue;
      }
      for (const [dy, w, col] of [[8, 2, 'rgba(30,25,45,.22)'], [4, 2, '#7d2a22'], [0, 2, '#e2543f'], [-1, 1, '#ff9276']] as const) { g.strokeStyle = col; g.lineWidth = m.r * w; for (const k of moverCaps(m, tick)) { g.beginPath(); g.moveTo(k.ax, k.ay + dy); g.lineTo(k.bx, k.by + dy); g.stroke(); } }
      if (m.k === 'spin') { const u = (tick / 120 / m.period) * 6.283; if (c.theme === 'usine') gear(g, m.c[0], m.c[1], 17, '#6b6259', '#c9bda9', u); else { disc(g, m.c[0], m.c[1], m.r + 3, '#7d2a22'); disc(g, m.c[0], m.c[1], m.r + 1, '#ffd28a'); } }
    }
    // Drapeau : s'efface quand une balle approche pour ne jamais gêner la visée.
    const [hx, hy] = c.hole; g.globalAlpha = near ? 0.3 : 1; g.strokeStyle = 'rgba(30,25,45,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + 20, hy + 10); g.stroke();
    g.strokeStyle = '#fffdf5'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy + 1); g.lineTo(hx, hy - 38); g.stroke();
    const w1 = Math.sin(time * 4) * 2, w2 = Math.sin(time * 4 + 1.4) * 2.5; g.fillStyle = '#e23f45'; g.beginPath(); g.moveTo(hx + 1, hy - 39); g.quadraticCurveTo(hx + 12, hy - 40 + w1, hx + 25, hy - 31 + w2); g.quadraticCurveTo(hx + 12, hy - 26 + w1, hx + 1, hy - 22); g.fill(); g.globalAlpha = 1;
  }
  particles(g: Ctx, dt: number) {
    this.parts = this.parts.filter((q) => (q.life -= dt) > 0);
    for (const q of this.parts) { q.vy += (q.g ?? 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.96; q.vy *= 0.96; g.globalAlpha = Math.min(1, (q.life / q.max) * 1.6); disc(g, q.x, q.y, q.r, q.c); }
    g.globalAlpha = 1;
  }
}
const ln = (g: Ctx, a: V, b: V, dy: number) => { g.beginPath(); g.moveTo(a[0], a[1] + dy); g.lineTo(b[0], b[1] + dy); g.stroke(); };

/** Dessin d'une balle. `roll` fait tourner le motif avec la distance parcourue. */
export function drawBall(g: Ctx, b: Ball, x: number, y: number, r: number, roll = 0) {
  g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = b.c1; g.fill(); g.save(); g.clip(); g.rotate(roll); g.fillStyle = g.strokeStyle = b.c2; g.lineWidth = r * 0.42;
  if (b.pat === 'stripe') g.fillRect(-r, -r * 0.3, 2 * r, r * 0.6);
  else if (b.pat === 'half') g.fillRect(-r, 0, 2 * r, r);
  else if (b.pat === 'dots') for (const [a, c] of [[0, 0], [0.62, 0.3], [-0.6, 0.35], [0.25, -0.62], [-0.4, -0.5], [0, 0.72]]) { g.beginPath(); g.arc(a * r, c * r, r * 0.17, 0, 7); g.fill(); }
  else if (b.pat === 'ring') { g.beginPath(); g.arc(0, 0, r * 0.55, 0, 7); g.lineWidth = r * 0.26; g.stroke(); }
  else if (b.pat === 'star') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.57, q = i % 2 ? r * 0.3 : r * 0.74; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); }
  else if (b.pat === 'swirl') { g.lineWidth = r * 0.3; g.lineCap = 'round'; for (const o of [0, 3.14]) { g.beginPath(); for (let t = 0; t < 1; t += 0.1) g.lineTo(Math.cos(o + t * 2.6) * t * r, Math.sin(o + t * 2.6) * t * r); g.stroke(); } }
  else if (b.pat === 'facet') { g.globalAlpha = 0.75; for (let i = 0; i < 6; i += 2) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * 1.047) * r * 1.2, Math.sin(i * 1.047) * r * 1.2); g.lineTo(Math.cos((i + 1) * 1.047) * r * 1.2, Math.sin((i + 1) * 1.047) * r * 1.2); g.fill(); } }
  g.restore();
  const q = g.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.05); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.35, 'rgba(255,255,255,.08)'); q.addColorStop(1, 'rgba(20,15,40,.38)');
  g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.lineWidth = Math.max(0.8, r * 0.09); g.strokeStyle = 'rgba(25,20,40,.55)'; g.stroke(); g.restore();
}
export function thumb(c: Course, w: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'), k = 2, h = Math.round((w * 620) / 380); cv.width = w * k; cv.height = h * k; cv.style.aspectRatio = '380/620';
  const s = w / 380, v = { s, ox: 10 * s, oy: 10 * s, w, h }, g = cv.getContext('2d')!; paintStatic(g, c, v, k); g.setTransform(s * k, 0, 0, s * k, v.ox * k, v.oy * k); const sc = new Scene(c); sc.under(g, 260, 0); sc.over(g, 260, 0, false); return cv;
}
export const ballOf = (id: string) => BALL.get(id) ?? BALL.get('atlas')!;
export { BALL_R, inShape };
