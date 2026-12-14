// La rue derrière la vitrine du café (chapitre sept, « Malgré tout »).
// Tant que le café est éteint, la rue est telle qu'il la voit : des façades ternes aux volets de travers, des arbres nus,
// des jardinières fanées, un parasol replié, et, à la place des passants, de petits monstres gris (cornes, épines,
// oreilles tombantes, yeux tristes) qui marchent voûtés, tête baissée, sans se regarder. La rue n'a jamais changé :
// c'est son regard. Quand l'onde dorée partie de leurs deux mains passe sur une chose, cette chose redevient ce
// qu'elle est. Chaque passant se transforme pour de bon, sous nos yeux : la tête s'arrondit, les cornes deviennent
// des feuilles ou se rétractent, les yeux se relèvent, la bouche s'inverse, le dos se redresse, avec un petit rebond
// et un éclat de lumière ; puis ils retrouvent un pas léger, se saluent, bavardent.
// Tout est piloté par une seule fonction, S(x, y) : le nombre de secondes depuis que l'onde est passée en ce point
// (négatif tant qu'elle n'y est pas). Le décor s'en déduit à chaque image ; les passants, qui bougent, retiennent
// l'instant où elle les a touchés (calé, si possible, sur une attaque du morceau).
import { G } from './engine.js';
import { stroke, fill, blob, handText, INK, ink } from './ink.js';
import { glow } from './light.js';
import { tube } from './hero.js';
import { clipOut, innerLine } from './hand.js';
import { TAU, clamp, lerp, rand, smooth, noise2 } from './util.js';

const PI = Math.PI; const N = (v) => +v.toFixed(1);
export const VIT = [52, 300, 348, 566]; // la vitrine (repère du monde)
// La rue est vue d'un peu haut (on est assis derrière la vitrine) : les façades occupent le haut, tassées (KY), et le
// sol monte jusqu'à mi-hauteur, pour que les passants se voient au-dessus et autour de leurs deux têtes.
const KY = 0.8; const BY = (y) => 300 + (y - 300) * KY; const GL = BY(527);
const FAR = 492, TER = 498, NEAR = 541; // les pieds : trottoir d'en face, terrasse, trottoir de devant

/** Un rebond : 0 → 1 en dépassant un peu, puis se pose. */
const spring = (u, f = 8.5, d = 5.2) => (u <= 0 ? 0 : 1 - Math.exp(-d * u) * Math.cos(f * u));
const ease = (u, d = 1.2) => smooth(0, d, u);
const HEX = new Map(); const hex = (c) => { let v = HEX.get(c); if (!v) { v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); HEX.set(c, v); } return v; };
const MIX = new Map();
/** Mélange de deux couleurs « #rrggbb » (mis en cache par pas de 1/24). */
function mixc(a, b, t) { const q = Math.round(clamp(t, 0, 1) * 24); if (q === 0) return a; if (q === 24) return b; const k = a + b + q; let v = MIX.get(k); if (!v) { const A = hex(a), B = hex(b); v = `rgb(${A.map((x, i) => Math.round(x + (B[i] - x) * q / 24)).join(',')})`; if (MIX.size > 600) MIX.clear(); MIX.set(k, v); } return v; }
function leafPoly(ox, oy, ang, len, w) { const tx = ox + Math.cos(ang) * len, ty = oy + Math.sin(ang) * len; const nx = -Math.sin(ang), ny = Math.cos(ang); const mx = (ox + tx) / 2, my = (oy + ty) / 2; const o = [];
  for (const sd of [1, -1]) for (let i = 0; i <= 8; i++) { const u = sd > 0 ? i / 8 : 1 - i / 8; const v = 1 - u; const cx = mx + nx * w * sd, cy = my + ny * w * sd; o.push(v * v * ox + 2 * v * u * cx + u * u * tx, v * v * oy + 2 * v * u * cy + u * u * ty); } return o; }
function closedSpline(P, n = 4) { const out = []; const m = P.length;
  for (let s = 0; s < m; s++) { const p0 = P[(s - 1 + m) % m], p1 = P[s], p2 = P[(s + 1) % m], p3 = P[(s + 2) % m]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } }
  out.push(out[0], out[1]); return out; }
/** Un rectangle tourné autour d'un point (une charnière). */
function rotRect(x0, y0, x1, y1, hx, hy, a) { const c = Math.cos(a), s = Math.sin(a); const o = []; for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]) o.push(hx + (x - hx) * c - (y - hy) * s, hy + (x - hx) * s + (y - hy) * c); return o; }
const rect = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1, x0, y0];
const GREY = { skin: '#9f9aab', coat: '#74718a', coat2: '#63607a', pants: '#4b4962', leaf: '#77738c', fur: '#8c8898' };

// ---------- Les habitants ----------
// mon : ce que sa tristesse leur prête (spikes : épines dans le dos ; ears : oreilles tombantes ; tail : une queue ;
// wide / flat : la tête s'écrase ; irr : contour cabossé). Le reste (deux feuilles, une fleur, un béret) est ce
// qu'ils portent vraiment : monstres, cela faisait deux cornes, une antenne tordue, deux pointes.
const FOLKS = [
  // à deux : monstres, ils marchent loin l'un de l'autre sans se voir ; ensuite ils se rapprochent et bavardent
  { x: 300, v: -11.5, s: 0.86, z: 1, coat: '#9cc9b4', coat2: '#7fae99', pants: '#4a4a78', skin: '#f2cfae', top: 'leaf', leaf: '#8cc07e', scarf: '#ec9aa8', h: 1.05, talk: 'b', mon: { spikes: 1, wide: 0.16, flat: 0.12, irr: 0.13 } },
  { x: 346, v: -11.5, s: 0.8, z: 1, coat: '#c3b0e0', coat2: '#a592c8', pants: '#3f3b6a', skin: '#f5d2b4', top: 'flower', flower: '#f6a7bd', bag: '#e9c48a', h: 0.95, talk: 'a', pair: 0, mon: { ears: 1, wide: 0.05, flat: -0.08, irr: 0.11 } },
  // seul, au loin, sac en bandoulière ; il s'arrête un moment devant la boutique
  { x: 60, v: 12, s: 0.64, z: 0, coat: '#f1b9a0', coat2: '#d89a82', pants: '#4b3f63', skin: '#efc9a8', top: 'beret', hat: '#7d6aa6', bag: '#c98f74', h: 1.1, stopAt: 196, mon: { tail: 1, wide: 0.2, flat: 0.16, irr: 0.14 } },
  // un petit, en ciré jaune, une grande pousse sur la tête, et son chien
  { x: 150, v: 18, s: 0.64, z: 1, coat: '#f3d784', coat2: '#d9bb62', pants: '#5a5a8a', skin: '#f6d3b5', top: 'sprout', leaf: '#9ccf86', h: 0.82, hop: 1, dog: 1, mon: { wide: 0.1, flat: 0.04, irr: 0.16 } },
  // loin, avec un bouquet
  { x: 210, v: -8, s: 0.6, z: 0, coat: '#a9c7e6', coat2: '#8aaacb', pants: '#3e4670', skin: '#f0caa9', top: 'leaf', leaf: '#86b87a', scarf: '#f0c26a', bouquet: 1, h: 1, mon: { ears: 1, spikes: 1, wide: 0.12, flat: 0.1, irr: 0.12 } },
];
const SITTERS = [
  { x: 97, y: TER, dir: 1, coat: '#e6a3b0', coat2: '#c98794', pants: '#4a4470', skin: '#f2cfae', top: 'leaf', leaf: '#8cc07e', scarf: '#f3d784', talk: 1, sips: 1, seed: 0, mon: { spikes: 1, wide: 0.14, flat: 0.1, irr: 0.13 } },
  { x: 135, y: TER, dir: -1, coat: '#9fb8de', coat2: '#8099c2', pants: '#3e3b68', skin: '#f5d2b4', top: 'flower', flower: '#f6a7bd', talk: 1, seed: 2.2, mon: { ears: 1, wide: 0.08, flat: -0.05, irr: 0.12 } },
  { x: 285, y: TER, dir: 1, coat: '#b9d8a8', coat2: '#9cbd8c', pants: '#45406a', skin: '#efc9a8', top: 'flower', flower: '#f3d784', talk: 0, sips: 1, seed: 4.1, mon: { tail: 1, wide: 0.18, flat: 0.14, irr: 0.15 } },
];

/** Une tête (repère local : son centre à l'origine, regard vers +x). c : 0 monstre → 1 lui-même ; o : la même valeur,
 *  avec son rebond (les formes dépassent un peu, puis se posent). */
function head(ctx, f, r, c, o, t, a = {}) {
  const j = 1 - c, M = f.mon || {}; const skin = mixc(GREY.skin, f.skin, c); const sd0 = f.seed || 0; const lw = { w: 2.8, double: false, halo: 0.5 + 0.7 * c };
  const po = Math.max(0, o), jo = clamp(1 - o, -0.2, 1);
  // ce qui dépasse du monstre, derrière la tête : des épines sur la nuque, des oreilles qui pendent ; tout se rétracte
  if (j > 0.03) {
    if (M.spikes) for (let i = 0; i < 3; i++) { const a0 = PI + 0.75 - i * 0.55; const bx = Math.cos(a0) * r * 0.9, by = Math.sin(a0) * r * 0.82; const L = (6 - i * 0.9) * j, wd = 2.6 * Math.sqrt(j); const p = [bx - Math.sin(a0) * wd, by + Math.cos(a0) * wd, bx + Math.cos(a0) * L - 1.2, by + Math.sin(a0) * L, bx + Math.sin(a0) * wd, by - Math.cos(a0) * wd];
      stroke(ctx, [p], { w: 1.8, double: false, halo: 0.4, seed: 60 + i }); fill(ctx, [p], skin, 1, 60 + i, 0.4); }
    if (M.ears) for (const sd of [-1, 1]) { const ex = sd * r * 0.82, ey = -r * 0.25; tube(ctx, [[ex, ey], [ex + sd * r * 0.42 * j, ey + r * 0.5 * j], [ex + sd * r * 0.2 * j, ey + r * 1.15 * j]], 6 * Math.sqrt(j), 3.4 * j, 64 + sd, { color: skin, flat: true, w: 1.8 }); }
  }
  // le visage : d'abord cabossé, écrasé ; il s'arrondit
  const rx = r * (1 + (M.wide ?? 0.1) * jo), ry = r * 0.92 * (1 - (M.flat ?? 0.1) * jo);
  const face = blob(0, 0, rx, ry, 21 + sd0, lerp(0.025, M.irr ?? 0.13, j), 26); stroke(ctx, [face], { ...lw, seed: 21 }); fill(ctx, [face], skin, 1, 21, 0.4);
  const lk = clamp(a.look ?? 0.55, -1, 1) * (0.45 + 0.55 * c);
  for (const sd of [-1, 1]) {
    const ex = sd * r * 0.33 + lk * r * 0.3, ey = r * 0.06 + j * 1.8;
    if (c > 0.05) { const bl = ctx.createRadialGradient(ex + sd * 1.2, ey + r * 0.32, 0, ex + sd * 1.2, ey + r * 0.32, r * 0.3); bl.addColorStop(0, `rgba(240,130,140,${N(0.5 * c)})`); bl.addColorStop(1, 'rgba(240,130,140,0)'); ctx.fillStyle = bl; ctx.fillRect(ex - r * 0.35, ey, r * 0.75, r * 0.6); }
    if ((a.blink || 0) > 0.5 || (a.happy && c > 0.8)) stroke(ctx, `M${N(ex - 2)} ${N(ey + 0.6)} Q${N(ex)} ${N(ey - 1.6)} ${N(ex + 2)} ${N(ey + 0.6)}`, { w: 1.2, color: '#2b1b2e', double: false, halo: 0 });
    else { ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex, ey, 1.5 + 0.25 * j, 2.1 - 0.75 * j, 0, 0, TAU); ctx.fill(); }
    if (j > 0.04) { // la paupière lourde, qui tombe vers l'extérieur, et un cerne
      ctx.strokeStyle = '#2b1b2e'; ctx.lineCap = 'round'; ctx.globalAlpha = j * 0.9; ctx.lineWidth = 1.15; ctx.beginPath(); ctx.moveTo(ex - sd * 3, ey - 3.1); ctx.lineTo(ex + sd * 3.1, ey - 0.7); ctx.stroke();
      ctx.globalAlpha = j * 0.3; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(ex, ey + 1.6, 2.6, 0.25, PI - 0.25); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  // la bouche : un pli triste, qui s'inverse en sourire
  const mx = lk * r * 0.32, my = r * 0.46 + j * 1.1;
  if ((a.mouth || 0) > 0.15 && c > 0.7) { ctx.fillStyle = '#6a2a3a'; ctx.beginPath(); ctx.ellipse(mx, my + 0.6, 1.4, 0.8 + a.mouth * 1.6, 0, 0, TAU); ctx.fill(); }
  else { const bend = lerp(-1.7, 1.5 + (a.happy ? 0.7 : 0), clamp(o, 0, 1.15)); stroke(ctx, `M${N(mx - 2.2)} ${N(my - bend * 0.27)} Q${N(mx)} ${N(my + bend)} ${N(mx + 2.2)} ${N(my - bend * 0.27)}`, { w: 1, color: '#5a2a3a', double: false, halo: 0 }); }
  // sur le dessus : deux cornes qui s'ouvrent en feuilles, une antenne tordue qui fleurit, deux pointes qui rentrent sous un béret
  const top = -ry * 0.97; const sw2 = (Math.sin(t * 1.6 + sd0) * 0.08 - (f.dir || 1) * 0.05 * (f.walk ?? 1)) * c; const leafC = mixc(GREY.leaf, f.leaf || '#8cc07e', c);
  if (f.top === 'leaf' || f.top === 'sprout') { const L = f.top === 'sprout' ? 15 : 10, sp = f.top === 'sprout' ? 0.55 : 0.8;
    for (const sd of [-1, 1]) { const len = L * (sd > 0 ? 1 : 0.85) * lerp(0.6, 1, po); const lp = leafPoly(sd * 2.2 * j, top + 0.5, -PI / 2 + sd * lerp(0.3, sp, clamp(o, 0, 1.2)) + sw2, len, len * lerp(0.13, 0.42, clamp(o, 0, 1.15))); stroke(ctx, [lp], { ...lw, w: 2, seed: 23 + sd }); fill(ctx, [lp], leafC, 1, 23 + sd, 0.4); } }
  else if (f.top === 'flower') { const tx = sw2 * 20 + 6 * j, ty = top - 8 + 3.5 * j; stroke(ctx, `M0 ${N(top + 2)} Q${N(1 - 4 * j)} ${N(top - 4.5)} ${N(tx)} ${N(ty)}`, { w: 1.3, color: mixc('#5b5870', '#5f9a5a', c), double: false, halo: 0.4 });
    if (j > 0.05) { ctx.fillStyle = '#4a4660'; ctx.globalAlpha = j; ctx.beginPath(); ctx.arc(tx, ty, 2.1, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    if (po > 0.03) { for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU + (1 - c) * 1.2; const pp = blob(tx + Math.cos(an) * 3 * po, ty + Math.sin(an) * 3 * po, 2.4 * po, 2.4 * po, i, 0.05, 10); fill(ctx, [pp], f.flower, 1, i, 0.3); } ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(tx, ty, 1.6 * Math.min(1, po), 0, TAU); ctx.fill(); } }
  else if (f.top === 'beret') {
    if (j > 0.04) for (const sd of [-1, 1]) { const lp = leafPoly(sd * 4, top + 1, -PI / 2 + sd * 0.42, 8.5 * j, 1.5); stroke(ctx, [lp], { ...lw, w: 1.8, seed: 25 + sd }); fill(ctx, [lp], skin, 1, 25 + sd, 0.4); }
    if (po > 0.03) { const bt = blob(-1, top + 2.5, r * 0.82 * po, r * 0.32 * Math.min(1.1, po), 27, 0.04, 16); stroke(ctx, [bt], { ...lw, w: 2, seed: 27 }); fill(ctx, [bt], f.hat, 1, 27, 0.4); stroke(ctx, `M0 ${N(top - 1)} l0.6 ${N(-2.4 * po)}`, { w: 1.2, double: false, halo: 0 }); } }
}

/** Un passant (f.x, f.y : ses pieds ; f.dir : son sens de marche). Repère local tourné vers +x. */
function passer(ctx, f, t) {
  const s = f.s, c = f.c, o = f.o, j = 1 - c, w = f.walk ?? 1, ph = f.ph; const live = 0.5 + 0.5 * c;
  const bob = -Math.abs(Math.sin(ph)) * 1.6 * w * live - (f.hop ? Math.abs(Math.sin(ph)) * 1.4 * w * c : 0); const sway = Math.sin(ph) * 0.035 * w * live;
  ctx.save(); ctx.translate(f.x, f.y - (f.jump || 0)); ctx.scale(s * f.dir * (2 - (f.sq || 1)), s * (f.sq || 1)); const il = ink.local; ink.local = il * s; ctx.globalAlpha = f.a ?? 1;
  const H = f.h || 1; const hip = -13 * H, shY = hip - 21 * H + 2.5 * j; const lw = { w: 2.4, double: false, halo: 0.4 + 0.5 * c };
  const coatC = mixc(GREY.coat, f.coat, c), coat2 = mixc(GREY.coat2, f.coat2, c), pants = mixc(GREY.pants, f.pants, c), skin = mixc(GREY.skin, f.skin, c);
  ctx.translate(0, bob); ctx.rotate(sway + 0.1 * j); // voûté, tant qu'il est monstre
  const leg = (off, seed) => { const fx = Math.sin(ph + off) * 6.5 * w * (0.55 + 0.45 * c), lift = Math.max(0, Math.cos(ph + off)) * 3.4 * w * live; const hx = off ? 2.5 : -1.5;
    tube(ctx, [[hx, hip + 1], [(hx + fx) / 2 + 0.8, hip / 2 - lift * 0.4], [fx, -2.6 - lift]], 7, 6.2, seed, { color: pants, flat: true });
    const sb = blob(fx + 1.8, -2.2 - lift, 4.4, 2.9, seed, 0.05, 12); stroke(ctx, [sb], { ...lw, w: 2, seed }); fill(ctx, [sb], mixc('#55505f', f.shoe || '#6a4a5a', c), 1, seed, 0.4); };
  // les bras : ballants et trop longs chez le monstre ; ensuite ils balancent, et une main se lève pour saluer
  const arm = (off, seed, col, own) => { const sw = -Math.sin(ph + off) * 5.5 * w * (0.25 + 0.75 * c); const sh = [off ? 5 : -3, shY + 4]; const wave = !off && (f.greet || 0) > 0 && c > 0.8;
    const hd = wave ? [8.5 + Math.sin(t * 10) * 2.4, shY - 7 + Math.cos(t * 10) * 1.2] : f.gest && !off && c > 0.8 ? [9, shY + 6 + Math.sin(t * 5) * 1.5] : [sh[0] + sw, shY + 17 * H + 4 * j];
    const e = wave ? [sh[0] + 6, shY + 5] : [(sh[0] + hd[0]) / 2 - 1.2, (sh[1] + hd[1]) / 2 + 0.5]; const T = tube(ctx, [sh, e, hd], 6, 5, seed, { color: col, flat: true, own, root: 0.4 });
    const hb = blob(hd[0] + 0.5, hd[1] + 1, 2.8, 2.8, seed + 1, 0.05, 10); stroke(ctx, [hb], { ...lw, w: 1.6, seed }); fill(ctx, [hb], skin, 1, seed, 0.3); return { hd, p: T.path }; };
  const backArm = arm(PI, 3, coat2); leg(PI, 5);
  if (f.mon?.tail && j > 0.04) tube(ctx, [[-10, hip + 1], [-17 * j - 4, hip + 7], [-24 * j - 2, hip + 3 + Math.sin(t * 1.3 + f.seed) * 1.5]], 4.5 * Math.sqrt(j), 1.6 * j, 17, { color: coat2, flat: true, w: 1.6 });
  // le manteau : un haricot ; chez le monstre, l'ourlet pend en lambeaux et une bosse monte dans le dos
  const hem = hip + 3; const coat = closedSpline([[-6 * H + 1.2 * j, shY - 2.6 * j], [-13 - 1.6 * j, (shY + hip) / 2 - 2 * j], [-12.5 - 1.8 * j, hem + 1.6 * j], [-6.5, hem + 2.4 - 3.2 * j], [-0.5, hem + 3.4 + 2.6 * j], [6, hem + 2.6 - 2.4 * j], [12.5 + 1.2 * j, hem + 2.2 * j], [13 - 2.2 * j, (shY + hip) / 2], [6 * H - 1.4 * j, shY + 1.2 * j], [0, shY - 3 + j]]);
  leg(0, 7); stroke(ctx, [coat], { w: 1.1, color: innerLine(1), a: 0.6, seed: 9, double: false, halo: 0 }); ctx.save(); clipOut(ctx, [backArm.p]); stroke(ctx, [coat], { ...lw, w: 2.6, seed: 9 }); ctx.restore(); const coatP = fill(ctx, [coat], coatC, 1, 9, 0.6);
  stroke(ctx, `M1 ${N(shY + 2)} L1.5 ${N(hip + 4)}`, { w: 0.8, a: 0.4, double: false, halo: 0 });
  if (f.bag) { stroke(ctx, `M-5 ${N(shY + 1)} L7 ${N(hip - 3)}`, { w: 1.1, a: 0.8, double: false, halo: 0.3 }); const bg = blob(-6.5, hip - 1 + 2 * j, 4.6, 4, 11, 0.05, 12); stroke(ctx, [bg], { ...lw, w: 1.8, seed: 11 }); fill(ctx, [bg], mixc('#77738a', f.bag, c), 1, 11, 0.4); }
  const { hd } = arm(0, 13, coatC, [coatP]);
  // le bouquet : des tiges qui pendent, puis les fleurs s'ouvrent une à une
  if (f.bouquet) for (let i = 0; i < 3; i++) { const po = Math.max(0, spring((f.u ?? -1) - 0.25 - i * 0.18)); const dr = 1 - Math.min(1, po); const bx = hd[0] + 2 + i * 2.2 + dr * 3, by = hd[1] - (8 + (i % 2) * 2.5) * (1 - dr * 1.5);
    stroke(ctx, `M${N(hd[0] + 1)} ${N(hd[1])} L${N(bx)} ${N(by)}`, { w: 0.9, color: mixc('#5b5870', '#5f9a5a', c), double: false, halo: 0 }); if (po > 0.03) { ctx.fillStyle = ['#f6a7bd', '#f3d784', '#c3b0e0'][i]; ctx.beginPath(); ctx.arc(bx, by, 2.2 * po, 0, TAU); ctx.fill(); } }
  if (f.scarf) { const sc = blob(0.5, shY + 0.5, 8.5, 3.2, 15, 0.05, 14); stroke(ctx, [sc], { ...lw, w: 1.9, seed: 15 }); fill(ctx, [sc], mixc('#807c92', f.scarf, c), 1, 15, 0.4); tube(ctx, [[-3, shY + 2], [-5 - w * 1.5 * c, shY + 8 + 2 * j + Math.sin(ph * 2) * 0.8 * w * c]], 4, 3.6, 16, { color: mixc('#807c92', f.scarf, c), flat: true }); }
  const r = 13.5 * (0.92 + H * 0.08); ctx.translate(1 + 3.4 * j, shY - r * 0.86 + 1.5 + 3.2 * j); ctx.rotate((f.nod || 0) * 0.12 * c + sway * 0.5 + 0.28 * j + (f.away || 0) * 0.12);
  head(ctx, f, r, c, o, t, { look: f.look, blink: f.blink, happy: f.happy || (f.greet || 0) > 0, mouth: f.mouth });
  ctx.restore(); ink.local = il; ctx.globalAlpha = 1;
}

/** Un habitué attablé en terrasse. Monstre : tassé sur sa chaise, le nez dans sa tasse, muet ; puis il se redresse,
 *  bavarde, boit son café. */
function sitter(ctx, f, t) {
  const s = 0.6, c = f.c, o = f.o, j = 1 - c; ctx.save(); ctx.translate(f.x, f.y - (f.jump || 0)); ctx.scale(s * f.dir * (2 - (f.sq || 1)), s * (f.sq || 1)); const il = ink.local; ink.local = il * s; const lw = { w: 2.4, double: false, halo: 0.4 + 0.5 * c };
  const coatC = mixc(GREY.coat, f.coat, c), coat2 = mixc(GREY.coat2, f.coat2, c), skin = mixc(GREY.skin, f.skin, c);
  tube(ctx, [[0, -16], [12, -16], [13, 0]], 7, 6, 31, { color: mixc(GREY.pants, f.pants, c), flat: true }); const sb = blob(15, -2, 4.4, 2.9, 31, 0.05, 12); stroke(ctx, [sb], { ...lw, w: 2 }); fill(ctx, [sb], '#6a4a5a', 1, 31, 0.4);
  if (f.mon?.tail && j > 0.04) tube(ctx, [[-9, -15], [-17 * j - 3, -9], [-22 * j - 2, -3]], 4.5 * Math.sqrt(j), 1.6 * j, 32, { color: coat2, flat: true, w: 1.6 });
  ctx.translate(0, -14); ctx.rotate(0.2 * j); ctx.translate(0, 14); // il se tasse vers la table
  const shY = -38 + 2 * j; const coat = closedSpline([[-6 + 1.2 * j, shY - 2.4 * j], [-12 - 1.5 * j, -26], [-11 - 1.5 * j, -13 + 1.5 * j], [0, -11 - 2 * j], [11, -14 + 1.5 * j], [12 - 2 * j, -26], [6, shY + j], [0, shY - 3]]);
  stroke(ctx, [coat], { ...lw, w: 2.6, seed: 33 }); fill(ctx, [coat], coatC, 1, 33, 0.6);
  if (f.scarf) { const sc = blob(0.5, shY + 0.5, 8, 3, 35, 0.05, 14); stroke(ctx, [sc], { ...lw, w: 1.9 }); fill(ctx, [sc], mixc('#807c92', f.scarf, c), 1, 35, 0.4); }
  const sip = f.sips ? Math.max(0, Math.sin(t * 0.45 + f.seed)) ** 6 * c : 0; const hd = [lerp(12, 7, sip), lerp(-22, shY - 2, sip)]; tube(ctx, [[4, shY + 4], [8, -24], hd], 6, 5, 37, { color: coat2, flat: true });
  if (f.sips) { ctx.save(); ctx.translate(hd[0] + 3, hd[1] + 1); ctx.rotate(-sip * 0.5); const cp = 'M-3 -6 L3 -6 L2.4 0 L-2.4 0 Z'; fill(ctx, cp, '#f1e4cd', 1, 39, 0.3); stroke(ctx, cp, { ...lw, w: 1.6 }); ctx.restore(); }
  const hb = blob(hd[0], hd[1] + 1, 2.8, 2.8, 41, 0.05, 10); stroke(ctx, [hb], { ...lw, w: 1.6 }); fill(ctx, [hb], skin, 1, 41, 0.3);
  const r = 13.5, talk = f.talk && c > 0.85 ? Math.max(0, Math.sin(t * 7 + f.seed)) * (Math.sin(t * 0.7 + f.seed) > 0 ? 1 : 0) : 0;
  ctx.translate(1 + 2.5 * j, shY - r * 0.86 + 1.5 + sip * 1.5 + 3 * j); ctx.rotate(Math.sin(t * 0.9 + f.seed) * 0.04 * c + sip * 0.12 + 0.24 * j);
  head(ctx, f, r, c, o, t, { look: lerp(0.15, 0.36, c), blink: sip > 0.3 || (t + f.seed) % 4.3 < 0.12 ? 1 : 0, mouth: talk > 0.3 ? talk * 0.9 : 0, happy: c > 0.9 && Math.sin(t * 0.4 + f.seed * 2) > 0.75 });
  ctx.restore(); ink.local = il;
}

/** Le chien du petit. Monstre : une petite boule grise hérissée, tête basse, queue qui traîne ; puis un chien blanc
 *  qui trottine, les oreilles souples, la queue en l'air. */
function dog(ctx, x, y, dir, s, ph, c, o, t, jump = 0, sq = 1) {
  const j = 1 - c; ctx.save(); ctx.translate(x, y - jump); ctx.scale(s * dir * (2 - sq), s * sq); const il = ink.local; ink.local = il * s; const fur = mixc(GREY.fur, '#fbf2e4', c); const lw = { w: 2, double: false, halo: 0.4 + 0.5 * c };
  const trot = 0.5 + 0.5 * c; let lg = ''; for (const [lx, of] of [[-6, 0], [-3.5, PI], [4.5, PI * 0.6], [7, PI * 1.6]]) lg += `M${lx} -5 L${N(lx + Math.sin(ph * 1.6 + of) * 3 * trot)} ${N(-0.5 - Math.max(0, Math.cos(ph * 1.6 + of)) * 1.6 * trot)} `;
  stroke(ctx, lg, { w: 2.2, color: fur, double: false, halo: 0.6 });
  // la queue : elle traîne, puis se dresse et bat
  const ta = lerp(PI * 0.82, -PI / 2 - 0.5 + Math.sin(t * 15) * 0.5, clamp(o, 0, 1)); stroke(ctx, `M-8.5 -9 Q${N(-10.5 + Math.cos(ta) * 3)} ${N(-9 + Math.sin(ta) * 3)} ${N(-8.5 + Math.cos(ta) * 7.5)} ${N(-9 + Math.sin(ta) * 7.5)}`, { w: 2.2, color: fur, double: false, halo: 0.7 });
  if (j > 0.04) for (let i = 0; i < 3; i++) { const bx = -5 + i * 4.2; const p = [bx - 1.8, -12, bx + 0.4, -12 - 4.6 * j, bx + 1.8, -12]; stroke(ctx, [p], { w: 1.4, double: false, halo: 0.3, seed: 70 + i }); fill(ctx, [p], fur, 1, 70 + i, 0.3); }
  const body = blob(0, -8.5 + Math.abs(Math.sin(ph * 1.6)) * -0.6 * c, 9.8, 5.2 + 0.8 * j, 71, lerp(0.03, 0.13, j), 18); stroke(ctx, [body], { ...lw, seed: 71 }); fill(ctx, [body], fur, 1, 71, 0.4);
  ctx.translate(9.5, -13 + 3.4 * j); ctx.rotate(0.45 * j);
  const hd = blob(0, 0, 5 + 0.5 * j, 4.5 - 0.3 * j, 73, lerp(0.03, 0.12, j), 16); stroke(ctx, [hd], { ...lw, seed: 73 }); fill(ctx, [hd], fur, 1, 73, 0.4);
  const ear = leafPoly(-2, -3, lerp(-PI / 2 - 0.35, PI / 2 + 0.75 + Math.sin(ph * 1.6) * 0.18, clamp(o, 0, 1.1)), lerp(5.5, 5, c), lerp(1.1, 2.1, c)); stroke(ctx, [ear], { w: 1.6, double: false, halo: 0.4, seed: 75 }); fill(ctx, [ear], mixc(GREY.coat2, '#e2c39c', c), 1, 75, 0.3);
  ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(1.6, -0.6 + j, 0.95, 1.1 - 0.4 * j, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(5, 0.8, 0.9, 0, TAU); ctx.fill();
  if (c > 0.6) { ctx.fillStyle = '#e87f8c'; ctx.globalAlpha = (c - 0.6) / 0.4; ctx.beginPath(); ctx.ellipse(3.4, 3.4, 1, 1.6 + Math.sin(t * 9) * 0.3, 0.2, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } // la langue
  ctx.restore(); ink.local = il;
}

// ---------- Le décor ----------
// fenêtres : x, y, couleur des volets, de travers (angle de chaque volet quand la rue est terne), jardinière ?
const WINS = [
  [62, 400, 0, [0.16, -0.05], 0], [96, 400, 0, [0.03, 0.2], 0], [62, 450, 0, [-0.08, -0.14], 1], [96, 450, 0, [0.12, 0.04], 1],
  [170, 380, 1, [0.1, 0.18], 1], [216, 380, 1, [-0.14, 0.02], 1], [170, 430, 1, [0.05, -0.1], 0], [216, 430, 1, [0.2, 0.08], 0],
  [280, 400, 2, [0.07, -0.16], 1], [314, 400, 2, [0.18, 0.06], 0], [280, 450, 2, [-0.12, 0.1], 0], [314, 450, 2, [0.04, 0.15], 1],
];
const SHUT = ['#8fb6a6', '#b08ac0', '#e3a08e'];
const BLOOM = ['#f6a7bd', '#ffe08a', '#fff4e2', '#c9b3ec', '#f58f9c'];
const TREES = [
  { trunk: [[86, 532], [88, 502], [90, 476]], w: [6.5, 4], br: 'M90 478 L75 454 M90 478 L93 448 M90 480 L106 458 M83 466 L72 462 M98 468 L110 470', col: ['#bcd97c', '#a9cf73', '#d2e594'], dot: '#f6b7cc',
    can: [[90, 445, 22, 0], [74, 453, 15, 1], [106, 454, 15, 2], [82, 431, 14, 2], [100, 430, 14, 1], [91, 420, 11, 0], [66, 466, 9, 0], [113, 468, 9, 2]] },
  { trunk: [[354, 550], [340, 504], [328, 456], [323, 426]], w: [10, 4.5], br: 'M324 430 L302 408 M324 430 L330 394 M326 440 L346 412 M332 470 L350 452 M312 418 L296 424', col: ['#f7bdd3', '#f3a9c6', '#fbd5e2'], dot: '#fff0f4',
    can: [[322, 398, 26, 0], [300, 409, 17, 1], [344, 405, 18, 2], [310, 385, 16, 2], [334, 381, 16, 1], [322, 368, 12, 0], [287, 422, 11, 0], [350, 432, 12, 1], [304, 372, 9, 1]] },
];
const PLANTS = [[64, 5], [112, 4], [158, 3], [236, 3], [286, 4], [332, 5]]; // les fleurs au pied de la vitrine : x, nombre de tiges

export class Rue {
  constructor() {
    this.pass = FOLKS.map((f, i) => ({ ...f, dir: Math.sign(f.v), ph: rand(TAU), seed: i * 1.7, blink: 0, nb: rand(1, 4), look: 0.55, c: 0, o: 0, u: -1, t0: null, gap: 62 }));
    this.sit = SITTERS.map((f) => ({ ...f, c: 0, o: 0, u: -1, t0: null }));
    this.pet = { x: 0, c: 0, o: 0, u: -1, t0: null, ph: 0 };
    let sd = 4711; const R = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); this.R = R;
    this.petals = Array.from({ length: 18 }, () => ({ x: lerp(VIT[0], VIT[2], R()), y: lerp(VIT[1], VIT[3], R()), ph: R() * TAU, sp: 0.6 + R() * 0.8, r: 1.6 + R() * 1.3, z: R() }));
    this.clouds = [{ x: 96, y: 326, s: 1 }, { x: 236, y: 318, s: 0.75 }, { x: 318, y: 338, s: 0.55 }];
    this.leaves = Array.from({ length: 9 }, () => ({ x: 70 + R() * 60 + (R() < 0.4 ? 230 : 0), y: FAR - 5 + R() * 8, a: R() * PI, s: 1.6 + R() * 1.4 }));
    this.dots = TREES.map((T) => Array.from({ length: 16 }, () => { const b = T.can[(R() * T.can.length) | 0]; const an = R() * TAU, d = Math.sqrt(R()) * b[2] * 0.85; return { x: b[0] + Math.cos(an) * d, y: b[1] + Math.sin(an) * d, r: 1.2 + R() * 1.4, d: R() * 0.9 }; }));
    this.stems = PLANTS.map(([x, n], k) => Array.from({ length: n }, (_, i) => ({ x: x + (i - (n - 1) / 2) * 6.5 + (R() - 0.5) * 3, h: 13 + R() * 9, sd: (i + k) % 2 ? 1 : -1, col: BLOOM[(i * 2 + k) % BLOOM.length], d: R() * 0.5, tul: R() < 0.5 })));
    this.boxes = WINS.map(() => Array.from({ length: 4 }, (_, i) => ({ col: BLOOM[(R() * BLOOM.length) | 0], d: R() * 0.4, sd: i < 2 ? -1 : 1, h: 6 + R() * 3 })));
    this.flash = [];
  }
  /** S(x, y) : secondes depuis le passage de l'onde ; o.snap() : délai jusqu'à la prochaine attaque du morceau ;
   *  o.bloom(x, y, quoi) : prévenu à l'instant de chaque transformation (un éclat, une note, quelques paillettes). */
  update(dt, S, o = {}) {
    const t = G.t; const P = this.pass;
    const morph = (q, x, y) => { if (q.t0 === null && S(x, y) > 0) q.t0 = t + (o.snap ? o.snap() : 0);
      const u = q.t0 === null ? -1 : t - q.t0; if (u >= 0 && !q.done) { q.done = true; this.flash.push({ x, y, t0: t, r: 46 * (q.s || 0.5) + 12 }); o.bloom?.(x, y, q); }
      q.u = u; q.c = ease(u, 0.85); q.o = spring(u); q.jump = u > 0 && u < 0.46 ? 9 * (q.s || 0.5) * Math.sin((u / 0.46) * PI) : 0; q.sq = u > 0 && u < 1.4 ? 1 + 0.2 * Math.sin(u * 11.5) * Math.exp(-4.2 * u) : 1; };
    for (const q of P) {
      const y = q.z ? NEAR : FAR; morph(q, q.x, y - 24 * q.s);
      const stop = q.stopT && t < q.stopT; if (q.stopAt != null && Math.abs(q.x - q.stopAt) < 2 && !q.stopped) { q.stopped = true; q.stopT = t + 3.2; }
      q.walk = lerp(q.walk ?? 1, stop ? 0 : 1, 1 - Math.exp(-dt * 4)); const sp = (0.55 + 0.45 * q.c) * (q.u > 0 && q.u < 0.5 ? 0.3 : 1); q.x += q.v * dt * q.walk * sp; q.ph += dt * Math.abs(q.v) * q.walk * sp / (q.s * 6.5);
      const lookT = stop ? -0.5 : q.talk && q.c > 0.8 ? (q.pair === 0 ? 0.6 : -0.45) : 0.55; q.look = lerp(q.look, lookT, 1 - Math.exp(-dt * 3));
      if (q.x > 404 || q.x < -4) { q.x = q.v > 0 ? 0 : 400; q.stopped = false; q.stopT = 0; }
      q.nb -= dt; if (q.nb <= 0) { q.blink = 1; q.nb = rand(2, 5); } q.blink = Math.max(0, q.blink - dt * 7);
      q.greet = Math.max(0, (q.greet || 0) - dt); q.away = lerp(q.away || 0, 0, 1 - Math.exp(-dt * 2));
      if (q.talk && q.c > 0.8) { const speaking = (Math.floor(t / 2.4) % 2 === 0) === (q.talk === 'a'); q.mouth = speaking ? Math.abs(Math.sin(t * 8 + q.seed)) * 0.7 : 0; q.gest = speaking && Math.sin(t * 0.8) > 0; q.nod = speaking ? 0 : Math.sin(t * 3) * 0.6; q.happy = !speaking && Math.sin(t * 0.5 + q.seed) > 0.6; } else { q.mouth = 0; q.gest = false; q.nod = 0; q.happy = false; }
    }
    // les deux amis : loin l'un de l'autre et pas du même pas, puis côte à côte
    { const a = P[0], b = P[1]; b.gap = lerp(b.gap, a.c > 0.8 && b.c > 0.8 ? 33 : 62, 1 - Math.exp(-dt * 1.2)); b.x = a.x + b.gap; b.ph = a.ph + 1.3 + (62 - b.gap) * 0.02; }
    // ceux qui se croisent : monstres, ils détournent la tête ; redevenus eux-mêmes, ils se saluent
    for (let i = 0; i < P.length; i++) for (let k = i + 1; k < P.length; k++) { const a = P[i], b = P[k]; if (a.dir === b.dir || Math.abs(a.x - b.x) > 40) continue; const closing = (b.x - a.x) * a.dir > 0;
      if (a.c > 0.9 && b.c > 0.9) { if (closing && !a.greet && !b.greet && (a.met !== k || t - (a.metT || 0) > 6)) { a.greet = b.greet = 1.5; a.met = k; a.metT = t; } }
      else if (closing) { if (a.c < 0.5) a.away = 1; if (b.c < 0.5) b.away = 1; } }
    for (const q of this.sit) morph(q, q.x, q.y - 22);
    // le chien suit le petit, au bout de sa laisse
    { const k = P[3], d = this.pet; d.x = k.x + k.dir * 23; d.ph = k.ph; if (d.t0 === null && k.t0 !== null) d.t0 = k.t0 + 0.32; const u = d.t0 === null ? -1 : t - d.t0; if (u >= 0 && !d.done) { d.done = true; this.flash.push({ x: d.x, y: NEAR - 7, t0: t, r: 28 }); o.bloom?.(d.x, NEAR - 8, d, true); }
      d.u = u; d.c = ease(u, 0.8); d.o = spring(u); d.jump = u > 0 && u < 0.4 ? 4.5 * Math.sin((u / 0.4) * PI) : 0; d.sq = u > 0 && u < 1.4 ? 1 + 0.22 * Math.sin(u * 12) * Math.exp(-4.2 * u) : 1; }
    this.flash = this.flash.filter((f) => t - f.t0 < 1.4);
    for (const p of this.petals) { p.x -= dt * (7 + 9 * p.sp) + Math.sin(t * 0.9 + p.ph) * dt * 4; p.y += dt * (5 + 6 * p.sp) + Math.cos(t * 1.3 + p.ph) * dt * 3; if (p.y > VIT[3] + 4 || p.x < VIT[0] - 6) { if (this.R() < 0.5) { p.x = VIT[2] + 4; p.y = lerp(VIT[1], VIT[3] - 60, this.R()); } else { p.x = lerp(VIT[0] + 60, VIT[2], this.R()); p.y = VIT[1] - 4; } } }
  }
  draw(ctx, t, S) {
    const [X0, Y0, X1, Y1] = VIT; const il = ink.local;
    ctx.save(); ctx.beginPath(); ctx.rect(X0, Y0, X1 - X0, Y1 - Y0); ctx.clip();
    // le ciel : du bleu au pêche, quelques nuages
    const sg = ctx.createLinearGradient(0, Y0, 0, 470); sg.addColorStop(0, '#8fbbe8'); sg.addColorStop(0.5, '#cfe0ee'); sg.addColorStop(1, '#f6ddb8'); ctx.fillStyle = sg; ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    ctx.fillStyle = 'rgba(255,251,242,0.82)'; for (const c of this.clouds) { const x = X0 - 40 + ((c.x + t * 1.6 * c.s) % (X1 - X0 + 80)); for (const [dx, dy, rx, ry] of [[0, 0, 20, 7], [-12, 2, 12, 5], [13, 1.5, 14, 5.5], [3, -5, 11, 6]]) { ctx.beginPath(); ctx.ellipse(x + dx * c.s, c.y + dy * c.s, rx * c.s, ry * c.s, 0, 0, TAU); ctx.fill(); } }
    // les façades (tassées : voir KY) ; l'onde, elle, se lit dans le repère de la vitrine
    const S0 = S; S = (x, y) => S0(x, BY(y)); ctx.save(); ctx.translate(0, 300); ctx.scale(1, KY); ctx.translate(0, -300);
    const o1 = { w: 1.1, a: 0.6, double: false };
    const A = 'M40 566 L40 384 L62 368 L118 368 L118 346 L132 346 L132 368 L150 368 L150 566 Z', B = 'M150 566 L150 354 Q206 320 262 354 L262 566 Z', C = 'M262 566 L262 374 L338 374 L352 392 L352 566 Z';
    fill(ctx, A, '#f4dfb2', 1, 711, 0.35); fill(ctx, C, '#dde9cf', 1, 713, 0.35); fill(ctx, B, '#ecc3d6', 1, 712, 0.35);
    fill(ctx, 'M40 384 L62 368 L150 368 L150 376 L64 376 L40 393 Z', '#e7a08a', 0.9, 714, 0.3); fill(ctx, 'M262 374 L338 374 L352 392 L352 400 L335 382 L262 382 Z', '#a9bbdc', 0.9, 715, 0.3); fill(ctx, 'M116 346 L134 346 L134 351 L116 351 Z', '#e7a08a', 0.9, 716, 0.2);
    stroke(ctx, A, { ...o1, seed: 711 }); stroke(ctx, C, { ...o1, seed: 713 }); stroke(ctx, B, { ...o1, seed: 712 });
    stroke(ctx, 'M150 368 Q206 334 262 368 M156 372 L156 464 M256 372 L256 464 M40 420 L150 420 M262 424 L352 424 M40 478 L150 478 M262 480 L352 480', { w: 0.8, a: 0.3, double: false, halo: 0 });
    // du lierre sur la façade de droite
    ctx.fillStyle = '#8fbf7d'; for (let i = 0; i < 22; i++) { const u = i / 21; const x = 265 + Math.sin(i * 2.1) * 3.5 + u * 5, y = 560 - u * 176; const k = ease(S(x, y), 1.4); if (k < 0.02) continue; ctx.globalAlpha = 0.85 * k; ctx.beginPath(); ctx.ellipse(x, y, 3 * k, 2 * k, i, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    this.windows(ctx, t, S);
    // l'enseigne, un peu de travers tant que la rue est terne
    { const u = S(206, 352), o = spring(u), c = ease(u); ctx.save(); ctx.translate(206, 352); ctx.rotate(0.09 * (1 - o)); handText(ctx, 'café', -19, 6 + 3 * (1 - c), { size: 20, font: 'Caveat', color: '#fff6e4', a: 0.45 + 0.5 * c, seed: 3 }); ctx.restore(); }
    this.shop(ctx, t, S);
    this.trees(ctx, t, S);
    ctx.restore(); S = S0;
    // un peu d'air entre nous et les façades : elles sont loin
    { const hz = ctx.createLinearGradient(0, Y0, 0, 520); hz.addColorStop(0, 'rgba(255,244,226,0.2)'); hz.addColorStop(1, 'rgba(255,244,226,0)'); ctx.fillStyle = hz; ctx.fillRect(X0, Y0, X1 - X0, GL - Y0); }
    // le trottoir d'en face, la chaussée pavée, le trottoir de devant
    { const g0 = N(GL); fill(ctx, `M40 ${g0} L360 ${g0} L360 503 L40 503 Z`, '#eedfc8', 1, 728, 0.35); fill(ctx, 'M40 503 L360 503 L360 531 L40 531 Z', '#d9c6bd', 1, 729, 0.4); fill(ctx, 'M40 531 L360 531 L360 570 L40 570 Z', '#f3e6d0', 1, 730, 0.35);
      stroke(ctx, `M40 ${g0} L360 ${g0} M40 503 L360 503 M40 531 L360 531`, { w: 0.9, a: 0.4, double: false });
      let cb = ''; [[507.5, 13, 3.2], [513.5, 15, 3.6], [520, 17, 4], [527, 19, 4.4]].forEach(([y, st, w], r) => { for (let x = 44 + (r % 2) * st / 2; x < 356; x += st) cb += `M${N(x)} ${y} q${w} -${N(w * 0.7)} ${w * 2} 0 `; }); stroke(ctx, cb, { w: 0.6, a: 0.18, double: false, halo: 0 });
      // la bordure du trottoir de devant, et ses dalles
      let sl = ''; for (let x = 58; x < 356; x += 34) sl += `M${x} 531 L${x - 5} 570 `; stroke(ctx, sl + 'M40 548 L360 548', { w: 0.6, a: 0.14, double: false, halo: 0 }); }
    // des feuilles mortes au pied des arbres, tant qu'ils sont nus
    for (const l of this.leaves) { const k = 1 - ease(S(l.x, l.y), 1); if (k < 0.03) continue; ctx.globalAlpha = 0.55 * k; ctx.fillStyle = '#8a8496'; ctx.beginPath(); ctx.ellipse(l.x, l.y, l.s, l.s * 0.45, l.a, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    // l'ombre douce des feuillages et des passants : elle vient avec le soleil
    { const k = ease(S(96, 492), 1.6); if (k > 0.02) { ctx.fillStyle = `rgba(90,70,110,${N(0.13 * k)})`; for (const [x, y, rx, ry] of [[84, 490, 28, 4], [110, 493, 15, 2.8], [68, 493, 11, 2.2], [322, 494, 32, 4.4], [296, 497, 13, 2.6]]) { ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 0.7 + x) * 1.5, y, rx, ry, 0, 0, TAU); ctx.fill(); } } }
    const shade = (x, y, s, c) => { ctx.fillStyle = `rgba(70,56,96,${N(0.1 + 0.1 * c)})`; ctx.beginPath(); ctx.ellipse(x, y + 0.5, 15 * s, 2.6 * s, 0, 0, TAU); ctx.fill(); };
    for (const q of this.pass) if (q.z === 0) { shade(q.x, FAR, q.s, q.c); passer(ctx, { ...q, y: FAR, a: 0.86 }, t); }
    // la terrasse d'en face : deux guéridons, trois habitués, un parasol
    this.terrace(ctx, t, S);
    for (const q of this.pass) if (q.z === 1) { shade(q.x, NEAR, q.s, q.c); passer(ctx, { ...q, y: NEAR }, t); }
    { const d = this.pet, k = this.pass[3]; shade(d.x, NEAR, 0.42, d.c); ctx.strokeStyle = INK; ctx.globalAlpha = 0.45; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(k.x + k.dir * 4, NEAR - 16.5 - (k.jump || 0)); ctx.quadraticCurveTo(k.x + k.dir * 12, NEAR - 8, d.x + k.dir * 4, NEAR - 8.8 - (d.jump || 0)); ctx.stroke(); ctx.globalAlpha = 1; dog(ctx, d.x, NEAR, k.dir, 0.63, d.ph, d.c, d.o, t, d.jump, d.sq); }
    this.plants(ctx, t, S);
    // des pétales dans l'air, portés par le vent depuis le grand arbre rose
    for (const p of this.petals) { const k = ease(S(p.x, p.y) - 0.6, 1.6); if (k < 0.02) continue; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(t * (0.8 + p.sp) + p.ph); ctx.globalAlpha = k * (0.55 + 0.4 * p.z); ctx.fillStyle = p.z > 0.5 ? '#fbd0de' : '#f7b6cc'; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * (0.35 + 0.3 * Math.abs(Math.sin(t * 2 * p.sp + p.ph))), 0, 0, TAU); ctx.fill(); ctx.restore(); } ctx.globalAlpha = 1;
    // les reflets de la vitre : deux bandes de lumière en biais, qui glissent très lentement
    { const kS = ease(S(200, 430), 2); const sl = Math.sin(t * 0.12) * 14; ctx.save(); ctx.beginPath(); for (const [x, w] of [[96 + sl, 26], [140 + sl, 9], [262 + sl * 0.7, 16]]) { ctx.moveTo(x, Y0); ctx.lineTo(x + w, Y0); ctx.lineTo(x + w - 96, Y1); ctx.lineTo(x - 96, Y1); ctx.closePath(); }
      ctx.fillStyle = `rgba(255,250,236,${N(0.05 + 0.05 * kS)})`; ctx.fill(); ctx.restore(); }
    ctx.restore(); ink.local = il;
  }
  /** Les fenêtres : carreaux sombres qui s'éclairent, volets de travers qui se remettent d'aplomb, jardinières
   *  fanées qui refleurissent ; un petit balcon de fer forgé. */
  windows(ctx, t, S) {
    const glass = [], shut = [[], [], []], box = []; let fr = '';
    WINS.forEach(([x, y, b, sk, hasBox]) => { const u = S(x + 11, y + 15), o = spring(u), j = 1 - o;
      glass.push(rect(x, y, x + 22, y + 30)); fr += `M${x} ${y} L${x + 22} ${y} L${x + 22} ${y + 30} L${x} ${y + 30} Z M${x + 11} ${y} L${x + 11} ${y + 30} M${x} ${y + 13} L${x + 22} ${y + 13} `;
      shut[b].push(rotRect(x - 8, y - 1, x - 1, y + 31, x - 8, y - 1, sk[0] * j), rotRect(x + 23, y - 1, x + 30, y + 31, x + 30, y - 1, sk[1] * j));
      if (hasBox) box.push(rotRect(x - 4, y + 32, x + 26, y + 37, x - 4, y + 32, 0.05 * j * (sk[0] > 0 ? 1 : -1))); });
    fill(ctx, glass, '#474b76', 0.92, 731, 0.25);
    WINS.forEach(([x, y]) => { const c = ease(S(x + 11, y + 15), 1.1); if (c < 0.02) return; ctx.globalAlpha = 0.88 * c; const g = ctx.createLinearGradient(0, y, 0, y + 30); g.addColorStop(0, '#fff0bf'); g.addColorStop(1, '#ffc977'); ctx.fillStyle = g; ctx.fillRect(x + 0.6, y + 0.6, 20.8, 28.8); }); ctx.globalAlpha = 1;
    stroke(ctx, fr, { w: 0.8, a: 0.5, double: false, halo: 0, seed: 733 });
    shut.forEach((P, b) => { fill(ctx, P, SHUT[b], 0.95, 735 + b, 0.3); }); stroke(ctx, [].concat(...shut), { w: 0.7, a: 0.45, double: false, halo: 0, seed: 739 });
    // le balcon du premier, sur la façade rose : il penche un peu, puis se redresse
    { const o = spring(S(206, 412)); ctx.save(); ctx.translate(162, 414); ctx.rotate(0.035 * (1 - o)); let d = 'M0 0 L88 0 M0 -9 L88 -9 '; for (let x = 2; x <= 86; x += 6) d += `M${x} -9 L${x} 0 `; stroke(ctx, d, { w: 0.9, a: 0.75, double: false, halo: 0.3, seed: 741 }); ctx.restore(); }
    if (box.length) { fill(ctx, box, '#c08a72', 1, 743, 0.3); stroke(ctx, box, { w: 0.7, a: 0.45, double: false, halo: 0, seed: 744 }); }
    // les fleurs des jardinières : elles pendaient par-dessus le bord ; elles se relèvent et s'ouvrent
    ctx.lineCap = 'round'; WINS.forEach(([x, y, b, sk, hasBox], wi) => { if (!hasBox) return; const u0 = S(x + 11, y + 34); this.boxes[wi].forEach((fl, i) => { const u = u0 - fl.d, c = ease(u, 0.9), po = Math.max(0, spring(u)); const bx = x + 1.5 + i * 6.4, by = y + 32.5; const an = lerp(fl.sd * 2.35, (i - 1.5) * 0.2 + Math.sin(t * 1.4 + i + wi) * 0.07, c); const tx = bx + Math.sin(an) * fl.h, ty = by - Math.cos(an) * fl.h;
      ctx.strokeStyle = mixc('#6c6a80', '#6fa868', c); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + Math.sin(an) * fl.h * 0.2, by - fl.h * 0.6, tx, ty); ctx.stroke();
      if (po > 0.03) { ctx.fillStyle = fl.col; ctx.beginPath(); ctx.arc(tx, ty, 2.5 * po, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(tx, ty, 0.9 * Math.min(1, po), 0, TAU); ctx.fill(); } else { ctx.fillStyle = '#6c6a80'; ctx.beginPath(); ctx.arc(tx, ty, 1, 0, TAU); ctx.fill(); } }); });
  }
  /** La boutique : son auvent rayé (qui pendait), sa vitrine et sa porte (qui s'éclairent), une lanterne. */
  shop(ctx, t, S) {
    const u = S(208, 478), o = spring(u, 7, 4), j = 1 - o, c = ease(u);
    fill(ctx, [rect(178, 494, 236, 527), rect(242, 492, 257, 527)], '#474b76', 0.9, 751, 0.25);
    if (c > 0.02) { ctx.globalAlpha = 0.85 * c; const g = ctx.createLinearGradient(0, 494, 0, 527); g.addColorStop(0, '#ffeab4'); g.addColorStop(1, '#ffc57a'); ctx.fillStyle = g; ctx.fillRect(178.6, 494.6, 56.8, 31.8); ctx.fillRect(244.5, 495, 10, 14); ctx.globalAlpha = 1;
      // derrière la vitrine : un comptoir, deux pots, des gâteaux
      ctx.globalAlpha = 0.5 * c; ctx.fillStyle = '#b06a58'; ctx.fillRect(182, 516, 50, 11); ctx.fillStyle = '#f6a7bd'; for (const x of [190, 203, 216]) { ctx.beginPath(); ctx.arc(x, 513.5, 3, PI, 0); ctx.fill(); } ctx.globalAlpha = 1; }
    stroke(ctx, 'M178 527 L178 494 L236 494 L236 527 M207 494 L207 527 M242 527 L242 496 Q249.5 487 257 496 L257 527 M244.5 511 L254.5 511', { w: 0.8, a: 0.45, double: false, halo: 0, seed: 752 });
    // l'auvent : accroché de travers et affaissé, il se retend
    ctx.save(); ctx.translate(160, 466); ctx.rotate(0.05 * j); const sag = 7 * j; const yb = (uu) => 18 + sag * Math.sin(uu * PI) + Math.sin(t * 1.2 + uu * 5) * 0.5 * c; const ev = [], od = [];
    for (let i = 0; i < 7; i++) { const u0 = i / 7, u1 = (i + 1) / 7; (i % 2 ? od : ev).push([u0 * 96, 0, u1 * 96, 0, -2 + u1 * 100, yb(u1), -2 + u0 * 100, yb(u0), u0 * 96, 0]); }
    fill(ctx, ev, '#fbefd6', 1, 755, 0.25); fill(ctx, od, '#ec8672', 1, 756, 0.25); let ed = `M0 0 L96 0 M-2 ${N(yb(0))}`; for (let i = 1; i <= 7; i++) ed += ` Q${N(-2 + (i - 0.5) / 7 * 100)} ${N(yb((i - 0.5) / 7) + 3.4)} ${N(-2 + i / 7 * 100)} ${N(yb(i / 7))}`;
    stroke(ctx, ed, { w: 0.9, a: 0.55, double: false, seed: 757 }); ctx.restore();
    // la lanterne, près de la porte
    stroke(ctx, 'M166 486 L166 492 M163 492 L169 492 L168 499 L164 499 Z', { w: 0.8, a: 0.6, double: false, halo: 0 }); if (c > 0.02) { ctx.globalAlpha = c; ctx.fillStyle = '#ffe2a0'; ctx.fillRect(164.4, 493, 3.2, 5.4); ctx.globalAlpha = 1; }
  }
  /** Les arbres : nus, leurs branches à découvert ; le feuillage revient touffe par touffe, puis les fleurs. */
  trees(ctx, t, S) {
    TREES.forEach((T, ti) => {
      tube(ctx, T.trunk, T.w[0], T.w[1], 761 + ti, { color: '#9a7868', flat: true, w: 1.5 }); stroke(ctx, T.br, { w: 1.5, color: '#9a7868', double: false, halo: 0.3, seed: 765 + ti });
      const grp = [[], [], []], all = []; T.can.forEach(([x, y, r, k], i) => { const u = S(x, y) - (i % 3) * 0.12; const po = Math.max(0, spring(u, 7.5, 4.2)); if (po < 0.03) return; const sw = Math.sin(t * 0.9 + i * 1.3) * 1.2; const b = blob(x + sw, y + Math.cos(t * 0.7 + i) * 0.6, r * po, r * 0.9 * po, 770 + i + ti * 20, 0.09, 18); grp[k].push(b); all.push(b); });
      if (!all.length) return; stroke(ctx, all, { w: 1.2, a: 0.55, double: false, halo: 0.5, seed: 780 + ti }); grp.forEach((P, k) => { if (P.length) fill(ctx, P, T.col[k], 1, 784 + k + ti * 5, 0.4); });
      stroke(ctx, all, { w: 0.6, a: 0.16, double: false, halo: 0, seed: 790 + ti });
      for (const d of this.dots[ti]) { const po = Math.max(0, spring(S(d.x, d.y) - 0.5 - d.d)); if (po < 0.03) continue; ctx.globalAlpha = 0.9; ctx.fillStyle = T.dot; ctx.beginPath(); ctx.arc(d.x + Math.sin(t * 0.9 + d.y) * 1.1, d.y, d.r * po, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    });
  }
  terrace(ctx, t, S) {
    const table = (x, sd) => { const o = spring(S(x, TER - 10)); ctx.save(); ctx.translate(x, TER); ctx.scale(1.36, 1.36); ctx.rotate(0.07 * sd * (1 - o)); const d = 'M-9 -16 L9 -16 L8 -13 L-8 -13 Z M0 -13 L0 0 M-5 0 L5 0'; fill(ctx, 'M-9 -16 L9 -16 L8 -13 L-8 -13 Z', '#6b5a7c', 1, 726, 0.3); stroke(ctx, d, { w: 1, a: 0.8, double: false, halo: 0.3, seed: 726 }); ctx.restore(); };
    sitter(ctx, this.sit[0], t); sitter(ctx, this.sit[1], t); table(116, -1);
    // le parasol : replié et penché ; il se redresse et s'ouvre d'un coup
    { const o = spring(S(307, TER - 36), 7, 4), po = clamp(o, 0, 1.15); ctx.save(); ctx.translate(307, TER); ctx.scale(1.22, 1.22); ctx.rotate(0.16 * (1 - o)); stroke(ctx, 'M0 0 L0 -52', { w: 1.3, a: 0.8, double: false, halo: 0.3, seed: 771 });
      const hw = lerp(4.5, 27, po), dr = lerp(30, 11, po), top = -53; const ev = [], od = []; for (let i = 0; i < 6; i++) { const u0 = i / 6, u1 = (i + 1) / 6; const x0 = lerp(-hw, hw, u0), x1 = lerp(-hw, hw, u1); const y0 = top + dr - Math.sin(u0 * PI) * 2.5 * po, y1 = top + dr - Math.sin(u1 * PI) * 2.5 * po; (i % 2 ? od : ev).push([0, top, x0, y0, (x0 + x1) / 2, Math.max(y0, y1) + 2.2 * po, x1, y1, 0, top]); }
      fill(ctx, ev, '#fdf2da', 1, 772, 0.25); fill(ctx, od, '#f4b9a2', 1, 773, 0.25); stroke(ctx, [[0, top, -hw, top + dr, hw, top + dr, 0, top]], { w: 0.9, a: 0.6, double: false, seed: 774 }); ctx.restore(); }
    sitter(ctx, this.sit[2], t); table(307, 1);
  }
  /** Au pied de la vitrine, dehors : des fleurs. Couchées contre la vitre, elles se relèvent une à une et s'ouvrent. */
  plants(ctx, t, S) {
    ctx.lineCap = 'round'; this.stems.forEach((cl, k) => { for (const s of cl) { const u = S(s.x, 562) - s.d, c = ease(u, 1), po = Math.max(0, spring(u)); const an = lerp(s.sd * 1.75, s.sd * 0.12 + Math.sin(t * 1.3 + s.x) * 0.08, c); const by = 568; const tx = s.x + Math.sin(an) * s.h, ty = by - Math.cos(an) * s.h; const mx = s.x + Math.sin(an) * s.h * 0.25, my = by - s.h * 0.6;
      ctx.strokeStyle = mixc('#6c6a80', '#5f9a5a', c); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(s.x, by); ctx.quadraticCurveTo(mx, my, tx, ty); ctx.stroke();
      ctx.fillStyle = mixc('#77738c', '#7fb873', c); ctx.beginPath(); ctx.ellipse(s.x + s.sd * 3, by - 4, 4.4, 1.7, -s.sd * (0.9 - 0.4 * c), 0, TAU); ctx.fill();
      if (po > 0.03) { ctx.fillStyle = s.col; if (s.tul) { ctx.beginPath(); ctx.ellipse(tx, ty - 1, 2.7 * po, 3.6 * po, an, 0, TAU); ctx.fill(); } else { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t * 0.15; ctx.beginPath(); ctx.arc(tx + Math.cos(a) * 2.5 * po, ty + Math.sin(a) * 2.5 * po, 1.9 * po, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffd56a'; ctx.beginPath(); ctx.arc(tx, ty, 1.4 * Math.min(1, po), 0, TAU); ctx.fill(); } }
      else { ctx.fillStyle = '#6c6a80'; ctx.beginPath(); ctx.arc(tx, ty, 1.3, 0, TAU); ctx.fill(); } } });
  }
  /** La lumière (ajoutée) : les fenêtres, la vitrine, la lanterne, le soleil qui revient, l'éclat de chaque transformation. */
  light(ctx, t, S) {
    const [X0, Y0, X1, Y1] = VIT; ctx.save(); ctx.beginPath(); ctx.rect(X0, Y0, X1 - X0, Y1 - Y0); ctx.clip();
    for (const [x, y] of WINS) { const Y = BY(y + 15); const c = ease(S(x + 11, Y), 1.1); if (c > 0.02) glow(ctx, x + 11, Y, 22, 40, 0.2 * c * (0.9 + 0.1 * Math.sin(t * 1.7 + x))); }
    { const c = ease(S(208, BY(500))); glow(ctx, 207, BY(510), 50, 38, 0.24 * c); glow(ctx, 166, BY(496), 14, 44, 0.4 * c); glow(ctx, 206, BY(350), 34, 44, 0.16 * c); }
    { const k = ease(S(300, 340), 2.4); glow(ctx, 330, 326, 170, 44, 0.2 * k); glow(ctx, 200, 524, 190, 34, 0.09 * ease(S(200, 524), 2)); }
    for (const f of this.flash) { const a = t - f.t0; const k = a < 0.08 ? a / 0.08 : Math.pow(Math.max(0, 1 - (a - 0.08) / 1.3), 2); glow(ctx, f.x, f.y, f.r * (0.7 + 0.6 * Math.min(1, a * 3)), 44, 0.42 * k); glow(ctx, f.x, f.y, f.r * 0.35, 48, 0.4 * k); }
    ctx.restore();
  }
}
