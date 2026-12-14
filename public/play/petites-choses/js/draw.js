// Décors et objets partagés, au trait. Les couleurs n'arrivent que par « lavis » : une teinte pastel posée en
// léger décalage du trait (comme une impression mal calée), qui ne s'allume qu'à mesure que le monde se colore.
import { G, view } from './engine.js';
import { stroke, fill, shape, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, hsl } from './light.js';
import { TAU, clamp, lerp, rand, noise2 } from './util.js';
import { gouache } from './vie.js';

export const PAL = { or: [44, 85, 70], peche: [22, 85, 74], ciel: [204, 62, 72], sauge: [140, 30, 64], rose: [348, 72, 80] };
const N = (v) => +v.toFixed(1);

/** Lavis pastel (mode « écran » : la couleur éclaire le bleu nuit au lieu de le salir). */
export function wash(ctx, d, key, a = 0.32, dx = 0, dy = 0) {
  const k = (G.color[key] || 0) * a; if (k < 0.01) return; const [h, s, l] = PAL[key];
  ctx.save(); ctx.translate(dx, dy); ctx.globalCompositeOperation = 'screen'; fill(ctx, d, `hsl(${h},${s}%,${l}%)`, k, 0, 0); ctx.restore();
}
/** Objet : masque de nuit, lavis éventuel, trait. */
export function obj(ctx, d, o = {}) { fill(ctx, d, o.fill ?? NIGHT, 1, o.seed || 0); if (o.wash) wash(ctx, d, o.wash, o.wa ?? 0.32); stroke(ctx, d, o); }
export function hatch(ctx, x0, y0, x1, y1, n = 4, o = {}) { let d = ''; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const x = lerp(x0, x1, u), y = lerp(y0, y1, u); d += `M${N(x - (o.len || 6))} ${N(y + (o.len || 6))} L${N(x + (o.len || 6))} ${N(y - (o.len || 6))} `; } stroke(ctx, d, { w: 0.9, a: o.a ?? 0.45, double: false }); }
export function label(ctx, text, x, y, { size = 12, font = 'Jost', a = 0.8, color = INK, align = 'center', spacing = 2, weight = 500, italic = false } = {}) {
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font === 'Jost' ? 'Jost, sans-serif' : `"${font}", serif`}`; ctx.textAlign = align; ctx.fillStyle = color; ctx.globalAlpha = a;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`; ctx.fillText(text, x, y); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; ctx.globalAlpha = 1;
}
/** Ligne de sol qui continue au-delà du cadre sur les écrans larges. */
/** Le sol : une plinthe, un parquet en perspective qui s'efface dans l'ombre, la ligne du sol à la craie. */
export function floor(ctx, y, a = 0.9, o = {}) {
  const v = view(); const X0 = v.x0 - 20, X1 = v.x1 + 20, Y1 = Math.max(v.y1 + 20, y + 40); const w = o.warm ?? (G.warm || 0); const mix = (p, q) => p.map((c, i) => Math.round(lerp(c, q[i], w))); const rgb = (c, al = 1) => `rgba(${c.join(',')},${al})`;
  // l'aplat du parquet, à la gouache : plus chaud que le mur, clair près de lui, perdu dans l'ombre vers nous
  const g = ctx.createLinearGradient(0, y, 0, Math.max(y + 300, Y1)); g.addColorStop(0, rgb(o.c0 || mix([24, 26, 66], [58, 42, 84]))); g.addColorStop(0.3, rgb(o.c1 || mix([17, 18, 50], [40, 30, 68]))); g.addColorStop(1, rgb(o.c2 || mix([9, 10, 32], [20, 16, 46])));
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(X0, y, X1 - X0, Y1 - y);
  // lames de parquet : fuyantes vers un point au-dessus de la scène ; une sur deux un peu plus sombre, quelques-unes plus claires
  const vx = (v.x0 + v.x1) / 2, vy = y - 520; const kk = (Y1 - vy) / (y - vy); const i0 = Math.floor((X0 - vx) / 34) - 1, i1 = Math.ceil((X1 - vx) / 34) + 1;
  for (const [tone, col] of [[0, 'rgba(5,5,24,0.12)'], [2, `rgba(255,226,200,${N(0.035 + 0.03 * w)})`]]) { ctx.beginPath(); for (let i = i0; i < i1; i++) { if ((((i * 7) % 5) + 5) % 5 !== tone) continue; const xa = vx + i * 34, xb = xa + 34; ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.lineTo(vx + (xb - vx) * kk, Y1); ctx.lineTo(vx + (xa - vx) * kk, Y1); ctx.closePath(); } ctx.fillStyle = col; ctx.fill(); }
  gouache(ctx, X0, y, X1, Y1, { light: 0.4, dark: 0.6, sc: 2.4, oy: 40 });
  const ao = ctx.createLinearGradient(0, y, 0, y + 30); ao.addColorStop(0, 'rgba(4,4,20,0.45)'); ao.addColorStop(1, 'rgba(4,4,20,0)'); ctx.fillStyle = ao; ctx.fillRect(X0, y, X1 - X0, 30);
  ctx.strokeStyle = 'rgba(243,213,169,1)'; ctx.lineWidth = 1 / (ink.scale || 1); ctx.beginPath();
  for (let i = i0; i <= i1; i++) { const bx = vx + i * 34; ctx.moveTo(bx, y); ctx.lineTo(vx + (bx - vx) * kk, Y1); }
  ctx.globalAlpha = (0.07 + 0.04 * w) * a; ctx.stroke();
  ctx.beginPath(); for (let i = i0; i < i1; i++) { const j = (((i * 7) % 5) + 5) % 5; const yy = y + 14 + j * 9 + ((((i * 13) % 3) + 3) % 3) * 46 + j * j * 3; if (yy > Y1) continue; const k = (yy - vy) / (y - vy); ctx.moveTo(vx + i * 34 * k, yy); ctx.lineTo(vx + (i + 1) * 34 * k, yy); } ctx.globalAlpha = (0.06 + 0.03 * w) * a; ctx.stroke();
  // plinthe : une bande à peine plus claire que le mur, et son trait
  if (o.skirt !== false) { ctx.globalAlpha = 0.5 * a; ctx.fillStyle = rgb(mix([30, 35, 82], [66, 50, 108])); ctx.fillRect(X0, y - 9, X1 - X0, 9); ctx.beginPath(); ctx.moveTo(X0, y - 9); ctx.lineTo(X1, y - 9); ctx.globalAlpha = 0.24 * a; ctx.stroke(); }
  ctx.globalAlpha = 1;
  stroke(ctx, `M${N(X0)} ${y} L${N(X1)} ${y}`, { w: 1.4, a, seed: 2 });
}

/** Un mur peint à la gouache : dégradé vertical (c0 haut, c1 aux deux tiers, c2 bas ; par défaut selon la chaleur du monde),
 *  matière du pinceau, ombre du plafond. À poser avant le sol et les meubles (ou dans un Backdrop, pour ne le peindre qu'une fois). */
export function wall(ctx, x0, y0, x1, y1, o = {}) {
  const w = o.warm ?? (G.warm || 0); const mix = (p, q) => p.map((c, i) => Math.round(lerp(c, q[i], w))); const rgb = (c) => `rgb(${c.join(',')})`;
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, rgb(o.c0 || mix([15, 18, 52], [30, 24, 70]))); g.addColorStop(0.6, rgb(o.c1 || mix([25, 30, 74], [56, 42, 98]))); g.addColorStop(1, rgb(o.c2 || mix([19, 22, 60], [44, 32, 80])));
  ctx.globalAlpha = o.a ?? 1; ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); gouache(ctx, x0, y0, x1, y1, { light: o.light ?? 0.5 + 0.3 * w, dark: o.dark ?? 0.6, sc: o.sc ?? 1.7, a: o.a ?? 1 });
  if (o.ceil !== 0) { const h = Math.min(190, (y1 - y0) * 0.4); const c = ctx.createLinearGradient(0, y0, 0, y0 + h); c.addColorStop(0, `rgba(5,6,24,${(o.ceil ?? 0.6) * (o.a ?? 1)})`); c.addColorStop(1, 'rgba(5,6,24,0)'); ctx.fillStyle = c; ctx.fillRect(x0, y0, x1 - x0, h); }
  ctx.globalAlpha = 1;
}

/** Les toits d'en face, en bas de la fenêtre (même profil que la ligne d'horizon des scènes), et leurs fenêtres. */
const CITY_LINE = [[170, 410], [182, 410], [182, 400], [190, 400], [196, 392], [214, 404], [226, 404], [226, 392], [232, 392], [240, 380], [262, 396], [272, 396], [272, 388], [280, 386], [300, 386], [300, 394], [330, 400]];
export function cityBand(ctx) {
  const w = G.warm || 0; let d = 'M170 432 '; for (const [x, y] of CITY_LINE) d += `L${x} ${y} `; d += 'L330 432 Z';
  fill(ctx, d, '#0a1131', 0.92, 35, 0.6); stroke(ctx, 'M186 400 l0 -8 l4 0 l0 8 M268 388 l0 -9 l5 0 l0 9 M296 386 l0 -7 l4 0 l0 7', { w: 0.8, a: 0.35, double: false, halo: 0 });
  ctx.fillStyle = `hsl(40,${N(30 + 55 * w)}%,${N(55 + 15 * w)}%)`; for (const [x, y, k] of [[200, 414, 0.2], [208, 422, 0.5], [246, 404, 0.1], [256, 416, 0.35], [284, 400, 0.6], [292, 412, 0.25], [312, 414, 0.45], [178, 418, 0.7]]) { if (k > 0.25 + 0.6 * w) continue; ctx.globalAlpha = 0.5 + 0.25 * Math.sin(G.t * 0.4 + x); ctx.fillRect(x, y, 3, 4); } ctx.globalAlpha = 1;
}
/** Un reflet sur la vitre : deux traits obliques très pâles. */
export function glassSheen(ctx, x0, y0, x1, y1) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.06; ctx.fillStyle = '#e8e4ff'; ctx.beginPath(); ctx.moveTo(x0 + 30, y0); ctx.lineTo(x0 + 56, y0); ctx.lineTo(x0, y0 + 70); ctx.lineTo(x0, y0 + 36); ctx.closePath(); ctx.moveTo(x0 + 120, y0 + 98); ctx.lineTo(x0 + 132, y0 + 98); ctx.lineTo(x0 + 98, y0 + 140); ctx.lineTo(x0 + 92, y0 + 134); ctx.closePath(); ctx.fill(); ctx.restore(); }

// ---------- Pluie ----------
export class Rain {
  constructor(x0, y0, x1, y1, n = 60, o = {}) { Object.assign(this, { x0, y0, x1, y1, wind: 0.18, speed: 520, len: 16, a: 0.4 }, o); this.d = []; for (let i = 0; i < n; i++) this.d.push(this.spawn(true)); }
  spawn(any) { return { x: rand(this.x0 - 60, this.x1), y: any ? rand(this.y0, this.y1) : this.y0 - rand(0, 80), v: this.speed * rand(0.85, 1.15), l: this.len * rand(0.7, 1.3), z: rand(0.4, 1) }; }
  update(dt, hit) { for (let i = 0; i < this.d.length; i++) { const p = this.d[i]; const px = p.x, py = p.y; p.y += p.v * dt * p.z; p.x += p.v * this.wind * dt * p.z; if (hit && p.z > 0.6 && hit(p, px, py)) { this.d[i] = this.spawn(); continue; } if (p.y > this.y1) this.d[i] = this.spawn(); } }
  draw(ctx, clip) {
    ctx.save(); if (clip) { ctx.beginPath(); ctx.rect(clip[0], clip[1], clip[2] - clip[0], clip[3] - clip[1]); ctx.clip(); }
    const c = G.color.ciel; ctx.strokeStyle = c > 0.05 ? `hsl(204,${N(40 * c)}%,${N(88 - c * 8)}%)` : INK; ctx.lineCap = 'round';
    for (const p of this.d) { ctx.globalAlpha = this.a * p.z; ctx.lineWidth = 0.6 + p.z * 0.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - this.wind * p.l, p.y - p.l * p.z); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

// ---------- Chambre ----------
export const ROOM = { floor: 660, win: [170, 236, 330, 430], bed: [36, 330], mat: 612, pillow: [58, 142],
  cam: [203, 492, 1.02], // le même cadrage à chaque visite de la chambre (pour que le contraste se voie)
  lamp: [372, 552] }; // la lampe de chevet (centre de l'abat-jour)
/** Fenêtre à petits carreaux. o : sky (fn de dessin du dehors), curtain (0 fermé → 1 ouvert), light (or du matin) */
export function windowView(ctx, o = {}) {
  const [x0, y0, x1, y1] = ROOM.win; const fr = `M${x0} ${y0} L${x1} ${y0} L${x1} ${y1} L${x0} ${y1} Z`;
  fill(ctx, fr, '#081028'); if (o.sky) { ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); o.sky(ctx); if (o.city !== false) cityBand(ctx); glassSheen(ctx, x0, y0, x1, y1); ctx.restore(); }
  // l'épaisseur du mur dans l'embrasure (un peu d'ombre côté gauche et en haut)
  ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#060a20'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1 - 6, y0 + 6); ctx.lineTo(x0 + 6, y0 + 6); ctx.lineTo(x0 + 6, y1 - 4); ctx.lineTo(x0, y1); ctx.closePath(); ctx.fill(); ctx.restore();
  stroke(ctx, fr, { w: 1.6, seed: 31 }); stroke(ctx, `M${x0 + 6} ${y1 - 4} L${x0 + 6} ${y0 + 6} L${x1 - 6} ${y0 + 6}`, { w: 0.8, a: 0.35, double: false, seed: 34 });
  const mx = (x0 + x1) / 2, my = y0 + (y1 - y0) * 0.45; stroke(ctx, `M${mx} ${y0} L${mx} ${y1} M${x0} ${my} L${x1} ${my}`, { w: 1.2, seed: 32 });
  stroke(ctx, `M${x0 - 12} ${y1 + 4} L${x1 + 12} ${y1 + 4} L${x1 + 8} ${y1 + 12} L${x0 - 8} ${y1 + 12} Z`, { w: 1.2, seed: 33 }); // rebord
}
/** Rideaux : deux pans qui se froncent vers les côtés quand on les tire. k : 0 fermé, 1 ouvert. */
export function curtains(ctx, k, sway = 0, o = {}) {
  const [x0, y0, x1, y1] = ROOM.win; const top = y0 - 22, bot = y1 + 22; const mx = (x0 + x1) / 2; stroke(ctx, `M${x0 - 26} ${top} L${x1 + 26} ${top}`, { w: 1.8, seed: 40 });
  for (const side of [-1, 1]) {
    const k1 = Array.isArray(k) ? k[side < 0 ? 0 : 1] : k; const outer = side < 0 ? x0 - 22 : x1 + 22; const inner = lerp(mx + side * 2, outer - side * 26, k1); const n = 5;
    // un souffle d'air : le bas du pan s'écarte et revient, très lentement (même quand les rideaux sont ouverts)
    const bz = (o.breeze || 0) * (0.6 + 0.4 * Math.sin(G.t * 0.23 + side)); const bw = bz * (Math.sin(G.t * 0.55 + side * 1.3) * 3.2 + Math.sin(G.t * 1.17 + side) * 1.1);
    let d = `M${N(outer)} ${top} L${N(inner)} ${top} `; const sw = sway * (1 - k1) * side;
    d += `Q${N(inner + sw * 6 + bw * 0.4)} ${N((top + bot) / 2)} ${N(inner + sw * 3 + side * 4 + bw)} ${bot} `;
    for (let i = 0; i <= n; i++) { const u = i / n; const x = lerp(inner + side * 4 + bw, outer, u); d += `Q${N(x - side * 5)} ${N(bot + 7 + Math.sin(i * 2 + G.t) * 1.2 + bz * Math.sin(G.t * 0.8 + i) * 0.8)} ${N(x)} ${bot} `; }
    d += `L${N(outer)} ${top} Z`; obj(ctx, d, { w: 1.5, seed: 41 + side, wash: o.wash, wa: 0.22 });
    let folds = ''; for (let i = 1; i < 4; i++) { const u = i / 4; const xt = lerp(inner, outer, u), xb = lerp(inner + side * 4 + bw, outer, u) + Math.sin(G.t * 0.7 + i) * 1.2; folds += `M${N(xt)} ${top + 6} Q${N(xt + side * 3)} ${N((top + bot) / 2)} ${N(xb)} ${bot - 4} `; }
    stroke(ctx, folds, { w: 0.9, a: 0.5, double: false, seed: 44 + side });
    // un ourlet, et un petit motif de fleurettes qui ne se voit que lorsque la couleur revient
    stroke(ctx, `M${N(inner + side * 3)} ${bot - 8} L${N(outer)} ${bot - 8}`, { w: 0.7, a: 0.35, double: false, halo: 0, seed: 46 + side });
    const ck = o.wash ? (G.color[o.wash] || 0) : 0; if (ck > 0.05 && Math.abs(outer - inner) > 14) { const [h, sa, l] = PAL[o.wash]; ctx.fillStyle = `hsl(${h},${sa}%,${l + 8}%)`; for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) { const u = (c + 0.5 + (r % 2) * 0.5) / 4.5; const x = lerp(inner + side * 4, outer - side * 4, u), y = top + 14 + r * ((bot - top - 26) / 8); ctx.globalAlpha = 0.35 * ck; ctx.beginPath(); ctx.arc(x + Math.sin(G.t * 0.7 + r) * (1 - k1) * sway * 2, y, 1.3, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  }
}
export function bed(ctx, o = {}) {
  const [bx0, bx1] = ROOM.bed; const F = ROOM.floor, M = ROOM.mat;
  obj(ctx, `M${bx0} ${F} L${bx0} ${M - 78} Q${bx0} ${M - 88} ${bx0 + 10} ${M - 88} L${bx0 + 12} ${M - 88} Q${bx0 + 20} ${M - 88} ${bx0 + 20} ${M - 78} L${bx0 + 20} ${F}`, { w: 1.5, seed: 50, wash: o.wash, wa: 0.2 });
  obj(ctx, `M${bx0 + 20} ${M} L${bx1} ${M} Q${bx1 + 6} ${M} ${bx1 + 6} ${M + 8} L${bx1 + 6} ${M + 26} L${bx0 + 20} ${M + 26} Z`, { w: 1.5, seed: 51 });
  stroke(ctx, `M${bx1 - 4} ${M + 26} L${bx1 - 4} ${F} M${bx0 + 40} ${M + 26} L${bx0 + 40} ${F}`, { w: 1.4, seed: 52 });
  if (o.decor !== false) wallDecor(ctx);
}
/** Au-dessus du lit : un cadre (une petite montagne au soleil), une guirlande de photos tenues par des pinces. */
function wallDecor(ctx) {
  const c = G.color || {}; const fr = 'M46 404 L104 404 L104 452 L46 452 Z'; obj(ctx, fr, { w: 1.2, seed: 70, wash: 'or', wa: 0.12 }); stroke(ctx, 'M52 410 L98 410 L98 446 L52 446 Z', { w: 0.7, a: 0.45, double: false, seed: 71 });
  const mt = 'M54 444 L68 424 L76 432 L84 420 L96 444 Z'; fill(ctx, mt, '#141a44', 1, 72, 0.4); wash(ctx, mt, 'sauge', 0.4); stroke(ctx, mt, { w: 0.8, a: 0.6, double: false, seed: 72 }); stroke(ctx, 'M88 416 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', { w: 0.8, a: 0.7, double: false, color: (c.or || 0) > 0.3 ? '#f6d27a' : INK });
  const sw = Math.sin(G.t * 0.6) * 0.6; stroke(ctx, `M112 470 Q138 ${N(484 + sw)} 164 474`, { w: 0.8, a: 0.55, double: false, seed: 73 });
  [[120, 476, -0.12, 'peche'], [142, 481, 0.05, 'ciel']].forEach(([x, y, r, key], i) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r + sw * 0.02); const ph = 'M-8 2 L8 2 L8 22 L-8 22 Z'; obj(ctx, ph, { w: 1, seed: 74 + i, fill: '#1c1c4a', wash: key, wa: 0.3 }); stroke(ctx, 'M-6 4 L6 4 L6 16 L-6 16 Z', { w: 0.6, a: 0.45, double: false, seed: 76 + i }); stroke(ctx, 'M-1 -2 L-1 4 M1 -2 L1 4', { w: 0.9, a: 0.7, double: false, halo: 0 }); ctx.restore(); });
}
export function pillow(ctx) { const [p0, p1] = ROOM.pillow; const M = ROOM.mat; obj(ctx, `M${p0} ${M} Q${p0 - 4} ${M - 22} ${p0 + 10} ${M - 26} Q${(p0 + p1) / 2} ${M - 32} ${p1 - 8} ${M - 26} Q${p1 + 4} ${M - 20} ${p1} ${M} Z`, { w: 1.4, seed: 53 }); }
/** Couverture : k = 0 couché (jusqu'au cou), 1 assis (sur les jambes). */
export function blanket(ctx, k, o = {}) {
  const M = ROOM.mat; const [, bx1] = ROOM.bed; const x0 = o.x0 ?? lerp(128, 176, k); const topY = o.top ?? lerp(M - 36, M - 14, k);
  // bord replié (un ourlet épais) quand la couverture a été repoussée
  const lump = o.lump || 0; const mx = Math.max(x0 + 40, lerp(220, 250, k)), kx = Math.max(x0 + 70, lerp(270, 290, k));
  const d = `M${N(x0)} ${N(M + 2)} Q${N(x0 - 6 - lump * 6)} ${N(topY + 4)} ${N(x0 + 18)} ${N(topY - lump * 3)} Q${N(mx)} ${N(topY - lerp(6, 10, k))} ${N(kx)} ${N(lerp(M - 26, M - 22, k))} Q${bx1 - 4} ${M - 18} ${bx1 + 6} ${M + 4} L${bx1 + 8} ${M + 40} Q${N((x0 + bx1) / 2)} ${M + 46} ${N(x0 + 6)} ${M + 34} Z`;
  obj(ctx, d, { w: 1.5, seed: 54, wash: o.wash, wa: 0.24 }); stroke(ctx, `M${N(x0 + 30)} ${N(topY + 10)} Q${N(x0 + 70)} ${N(topY + 24)} ${N(x0 + 96)} ${M + 20}`, { w: 0.9, a: 0.45, double: false, seed: 55 });
}
export function nightstand(ctx, o = {}) { const F = ROOM.floor; obj(ctx, `M344 ${F} L344 602 L396 602 L396 ${F} M344 626 L396 626`, { w: 1.4, seed: 56 });
  stroke(ctx, 'M366 614 l8 0', { w: 2, a: 0.7, double: false, seed: 58 }); // la poignée du tiroir
  [[350, 7, 26, 'ciel'], [358, 6, 22, 'rose'], [365, 8, 28, 'or']].forEach(([x, w, h, key], i) => { const d = `M${x} ${F - 2} L${x} ${F - h + 2} L${x + w} ${F - h + 2} L${x + w} ${F - 2} Z`; obj(ctx, d, { w: 0.9, seed: 80 + i, wash: key, wa: 0.3 }); }); // des livres en bas
  { const d = `M377 ${F - 2} L377 ${F - 10} L391 ${F - 10} L391 ${F - 2} Z`; obj(ctx, d, { w: 0.9, seed: 83, wash: 'peche', wa: 0.25 }); stroke(ctx, `M377 ${F - 13} L391 ${F - 13}`, { w: 0.8, a: 0.5, double: false, seed: 84 }); } if (o.lamp) { stroke(ctx, `M370 602 L370 560 M354 560 L386 560 L378 534 L362 534 Z`, { w: 1.3, seed: 57 }); } }

/** Petite plante (sur le rebord, dans l'appartement) : la sauge verdit quand le monde se colore. */
export function plant(ctx, x, y, s = 1, sway = 0, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink.local = s; const wilt = o.wilt || 0, lush = o.lush || 0;
  // fanée : les feuilles retombent de part et d'autre du pot, raccourcissent et perdent leur vert
  const droop = (a) => a + wilt * (a > -Math.PI / 2 ? 1 : -1) * (0.55 + 0.5 * Math.abs(a + Math.PI / 2));
  const lf = (a0, l0, seed, wa = 0.45) => { const a = droop(a0), l = l0 * (1 - wilt * 0.28); wa *= 1 - wilt * 0.85; const c = Math.cos(a + sway), sn = Math.sin(a + sway); const tx = c * l, ty = sn * l; const d = `M0 0 Q${N(tx * 0.5 - sn * 8)} ${N(ty * 0.5 + c * 8)} ${N(tx)} ${N(ty)} Q${N(tx * 0.5 + sn * 8)} ${N(ty * 0.5 - c * 8)} 0 0`; obj(ctx, d, { w: 1.2, seed, wash: 'sauge', wa }); stroke(ctx, `M0 0 Q${N(tx * 0.45)} ${N(ty * 0.45)} ${N(tx * 0.85)} ${N(ty * 0.85)}`, { w: 0.6, a: 0.4, double: false, halo: 0, seed: seed + 5 }); };
  lf(-2.6, 20, 65, 0.3); lf(-0.6, 22, 66, 0.3); // les feuilles du fond, plus sombres
  obj(ctx, 'M-14 0 L14 0 L11 22 L-11 22 Z', { w: 1.4, seed: 60, wash: 'peche', wa: 0.25 }); stroke(ctx, 'M-15 0 L15 0 L15 5 L-15 5 Z', { w: 1, a: 0.7, double: false, seed: 67 }); stroke(ctx, 'M-6 12 q3 -3 6 0 q3 3 6 0', { w: 0.7, a: 0.4, double: false, halo: 0, seed: 68 });
  lf(-2.2, 30, 61); lf(-1.6, 38, 62); lf(-1.0, 30, 63); lf(-1.9, 22, 64); lf(-1.3, 26, 69);
  if (lush > 0.01) { lf(-2.45, 34 * lush, 90); lf(-0.75, 32 * lush, 91); lf(-1.45, 46 * lush, 92); }
  if (o.flower > 0.01) { const f = o.flower; const fx = Math.cos(-1.5 + sway) * 44 * (0.8 + 0.2 * f), fy = Math.sin(-1.5 + sway) * 44 * (0.8 + 0.2 * f);
    stroke(ctx, `M0 -4 Q${N(fx * 0.4 + 3)} ${N(fy * 0.5)} ${N(fx)} ${N(fy)}`, { w: 0.9, a: 0.6, double: false, halo: 0, seed: 93 });
    for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU + 0.4; obj(ctx, [blob(fx + Math.cos(an) * 3.4 * f, fy + Math.sin(an) * 3.4 * f, 2.6 * f, 2.2 * f, i, 0.06, 12)], { w: 0.7, seed: 94 + i, wash: 'rose', wa: 0.7 }); }
    fill(ctx, [blob(fx, fy, 1.8 * f, 1.8 * f, 3, 0.05, 10)], '#f6d27a', 0.9, 99, 0); }
  ctx.restore(); ink.local = 1;
}

/** Un soleil dessiné à la main (jamais un emoji) : contour fin et un peu irrégulier, aplat pastel doré avec des hachures de crayon, rayons délicats
 *  (longs et courts, un peu courbes) et un léger halo qui respire. x, y : centre ; r : rayon du disque ; t : le temps (animation) ; seed : change le tremblé. */
export function sunIcon(ctx, x, y, r, t = 0, { seed = 7, a = 1, rays = 11, halo = 1, face = false } = {}) {
  const br = 0.5 + 0.5 * Math.sin(t * 1.5 + seed); ctx.save(); ctx.globalAlpha = a;
  if (halo > 0) { const R = r * (2.6 + 0.25 * br); const g = ctx.createRadialGradient(x, y, r * 0.5, x, y, R); g.addColorStop(0, `hsla(44,100%,74%,${(0.3 + 0.12 * br) * halo})`); g.addColorStop(0.5, `hsla(38,95%,66%,${0.1 * halo})`); g.addColorStop(1, 'hsla(38,95%,66%,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fill(); }
  // les rayons : alternés long / court, chacun un peu courbe, qui respirent chacun à leur rythme ; le tout tourne à peine
  const rot = Math.sin(t * 0.35 + seed) * 0.05 + seed; const polys = [];
  for (let i = 0; i < rays; i++) { const ang = (i / rays) * TAU + rot + noise2(i * 1.7, seed) * 0.08; const long = i % 2 === 0; const br2 = 0.5 + 0.5 * Math.sin(t * 1.5 + i * 0.9 + seed);
    const r0 = r * (1.28 + 0.04 * noise2(i, seed + 3)), r1 = r * ((long ? 1.82 : 1.55) + 0.06 * br2 + 0.1 * noise2(i + 9, seed)); const bend = 0.07 * (long ? 1 : -1) + noise2(i * 2.1, seed) * 0.05; const m = (r0 + r1) / 2;
    polys.push([x + Math.cos(ang) * r0, y + Math.sin(ang) * r0, x + Math.cos(ang + bend) * m, y + Math.sin(ang + bend) * m, x + Math.cos(ang + bend * 0.4) * r1, y + Math.sin(ang + bend * 0.4) * r1]); }
  stroke(ctx, polys, { w: 0.85, color: '#f0b650', seed: seed + 11, double: true, halo: 0 });
  // l'aplat : un jaune pastel qui devient plus chaud vers le bord, avec le grain du papier
  const disc = blob(x, y, r, r, seed, 0.045, 22); const g2 = ctx.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.1, x, y, r); g2.addColorStop(0, '#fff0b8'); g2.addColorStop(0.6, '#f9cf6c'); g2.addColorStop(1, '#eaa24a'); ctx.save(); const dp = new Path2D(); for (let k = 0; k < disc.length; k += 2) k ? dp.lineTo(disc[k], disc[k + 1]) : dp.moveTo(disc[k], disc[k + 1]); dp.closePath(); ctx.fillStyle = g2; ctx.globalAlpha = 0.92 * a; ctx.fill(dp); ctx.clip(dp);
  // hachures de crayon (quelques traits obliques, à peine)
  const hat = []; for (let i = -4; i <= 4; i++) { const o = i * r * 0.3; hat.push([x - r + o, y + r * 0.95, x + o * 0.9 + r * 0.45, y - r * 0.95 + noise2(i, seed) * 2]); } ctx.globalAlpha = 0.32 * a; stroke(ctx, hat, { w: 0.5, color: '#d98c3a', seed: seed + 5, double: false, halo: 0 }); ctx.restore();
  stroke(ctx, [blob(x, y, r, r, seed + 1, 0.04, 26)], { w: 1.1, color: '#c9822c', seed: seed + 2, double: true, halo: 0 }); // le contour, fin, repassé
  if (face) { ctx.fillStyle = '#9a5a22'; for (const dx of [-0.32, 0.32]) { ctx.beginPath(); ctx.arc(x + dx * r, y - 0.08 * r, r * 0.07, 0, TAU); ctx.fill(); } stroke(ctx, `M${(x - 0.26 * r).toFixed(1)} ${(y + 0.2 * r).toFixed(1)} Q${x.toFixed(1)} ${(y + 0.46 * r).toFixed(1)} ${(x + 0.26 * r).toFixed(1)} ${(y + 0.2 * r).toFixed(1)}`, { w: 0.9, color: '#9a5a22', double: false, halo: 0, seed: seed + 8 }); }
  ctx.restore();
}
