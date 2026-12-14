// Troisième partie — le dimanche. Le gâteau au yaourt de Mamie (casser les œufs sur le bord du saladier, verser,
// fouetter en rond, regarder le four, décorer, couper une part et la descendre au voisin), puis le soir, le vieux
// disque retrouvé au fond du carton : on le pose sur la platine, l'aiguille grésille, et on danse tout seul.
import { G, sleep, until, camTo, camSet, view, warmTo } from './engine.js';
import { stroke, fill, blob, handText, INK, ink } from './ink.js';
import { glow, burst, chestLight, hsl, Motes, reflect, shafts } from './light.js';
import { audio } from './audio.js';
import { swing, BEAT } from './swing.js';
import { track } from './track.js';
import { choreo, endsOf, TOTAL, BREAK } from './danse.js';
import { DanceGame } from './jeu.js';
import { haptic } from './haptics.js';
import { say, card, stamp } from './ui.js';
import { Hero, arm, POSES } from './hero.js';
import { obj, wash, plant, floor, PAL, sunIcon } from './draw.js';
import { GOM } from './sticker.js';
import { gather } from './scenes3.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, noise2, smooth } from './util.js';

const N = (v) => +v.toFixed(1);
/** Mélange de deux couleurs (#rrggbb). */
const mixHex = (a, b, k) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * clamp(k, 0, 1)).toString(16).padStart(2, '0')).join(''); };
const PI = Math.PI;

// ---------- Poses propres à ces deux scènes ----------
POSES.offer = { ta: -PI / 2 + 0.04, na: 0.14, ht: 0.05, ha: [30, -30], hb: [38, -28], fa: [-4, 52], fb: [8, 52], look: 0.45, legs: 1, arms: 1 };
POSES.offerFar = { ta: -PI / 2 + 0.12, na: 0.1, ht: 0.04, ha: [46, -34], hb: [54, -32], fa: [-6, 52], fb: [12, 52], look: 0.55, legs: 1, arms: 1 };
POSES.kneel = { ta: -PI / 2 + 0.42, na: 0.32, ht: 0.1, ha: [34, 10], hb: [44, 12], fa: [-14, 30], fb: [22, 36], look: 0.4, legs: 1, arms: 1, kb: -1 };
POSES.swayL = { ta: -PI / 2 - 0.2, na: -0.16, ht: -0.14, ha: [-34, -10], hb: [18, -40], fa: [-14, 52], fb: [10, 50], look: 0.15, legs: 1, arms: 1 };
POSES.swayR = { ta: -PI / 2 + 0.2, na: 0.18, ht: 0.14, ha: [-16, -40], hb: [36, -10], fa: [-8, 50], fb: [16, 52], look: 0.45, legs: 1, arms: 1 };
POSES.armsUp = { ta: -PI / 2 + 0.02, na: -0.2, ht: -0.08, ha: [-26, -86], hb: [28, -88], fa: [-9, 52], fb: [11, 52], look: 0.3, legs: 1, arms: 1 };
POSES.groove = { ta: -PI / 2 + 0.03, na: 0.04, ht: 0, ha: [-16, -10], hb: [20, -12], fa: [-6, 52], fb: [10, 52], look: 0.3, legs: 1, arms: 1 };
POSES.dip = { ta: -PI / 2 + 0.08, na: 0.22, ht: 0.06, ha: [-30, -30], hb: [32, -32], fa: [-16, 40], fb: [18, 40], look: 0.35, legs: 1, arms: 1 };

const PKEYS = ['ta', 'na', 'ht', 'look']; const PPTS = ['ha', 'hb', 'fa', 'fb'];
/** Mélange de deux poses (objets), sans passer par l'interpolation brusque du personnage. */
function mixP(A, B, m) { const o = { legs: 1, arms: 1, kb: B.kb ?? A.kb ?? -1 }; for (const k of PKEYS) o[k] = lerp(A[k], B[k], m); for (const k of PPTS) o[k] = [lerp(A[k][0], B[k][0], m), lerp(A[k][1], B[k][1], m)]; return o; }
/** Le personnage glisse vers une pose cible (ressort amorti, jamais de saut). */
function approach(h, T, rate, dt) { h.to = null; const k = 1 - Math.exp(-dt * rate); const c = h.cur; for (const key of PKEYS) c[key] = lerp(c[key], T[key], k); for (const key of PPTS) { c[key][0] = lerp(c[key][0], T[key][0], k); c[key][1] = lerp(c[key][1], T[key][1], k); } c.legs = 1; c.arms = 1; c.kb = T.kb ?? -1; }

/** Avant-bras en vue subjective (gros plan) : il monte d'un coin bas de l'écran, large près de nous (la manche du pull,
 *  le coude hors champ), et s'affine vers le poignet, avec une légère courbe, des plis de manche et le poignet côtelé.
 *  side 1 : main droite (coin bas droit), -1 : main gauche. k : 0 = rentré hors champ. La main reste celle de hero.js. */
function reach(ctx, gx, gy, { side = 1, pose = 'grip', hand = 19, k = 1, seed = 300 } = {}) {
  if (k < 0.01) return; const v = view(); const off = (1 - easeOut(k)) * 260;
  // la base de la manche, sous le bord de l'écran, côté de la main : jamais trop loin de la main (pas d'étirement)
  const bx0 = side > 0 ? Math.max(gx + 110, v.x1 + 80) : Math.min(gx - 110, v.x0 - 80); const by0 = gy + 280;
  const dx = gx - bx0, dy = gy - by0; const L = Math.hypot(dx, dy) || 1; const ux = dx / L, uy = dy / L; const nx = -uy * side, ny = ux * side;
  // en entrant / sortant, tout le bras glisse le long de son axe, depuis le coin
  const bx = bx0 - ux * off, by = by0 - uy * off, wy0 = gy - uy * off; gx -= ux * off;
  // le coude, hors champ, pousse la manche vers l'extérieur : une courbe douce plutôt qu'une barre
  const mx = bx + dx * 0.5 + nx * 20, my = by + dy * 0.5 + ny * 20;
  const wx = gx - ux * 10, wy = wy0 - uy * 10;
  const joints = [[bx, by], [mx, my], [wx, wy]];
  const r = arm(ctx, joints, { w0: 96, w1: 23, pose, hand, flip: side > 0, seed, bend: -0.18 * side });
  // plis de manche : des arcs plus serrés près du poignet (la manche se tasse), plus amples vers nous
  const at = (u) => { const q = u < 0.5 ? u * 2 : (u - 0.5) * 2; const A = u < 0.5 ? joints[0] : joints[1], B = u < 0.5 ? joints[1] : joints[2]; return [lerp(A[0], B[0], q), lerp(A[1], B[1], q)]; };
  let d = ''; [[0.5, 0.55, 1], [0.66, 0.5, -1], [0.78, 0.45, 1], [0.86, 0.38, -1], [0.3, 0.6, -1]].forEach(([u, len, sd], i) => {
    const c = at(u), c2 = at(Math.min(1, u + 0.02)); const ta = Math.atan2(c2[1] - c[1], c2[0] - c[0]); const w = lerp(96, 23, u) * 0.5 * len; const px = -Math.sin(ta), py = Math.cos(ta); const o0 = sd * w * 0.15;
    d += `M${N(c[0] + px * (o0 - w))} ${N(c[1] + py * (o0 - w))} Q${N(c[0] + Math.cos(ta) * w * 0.28 + px * o0)} ${N(c[1] + Math.sin(ta) * w * 0.28 + py * o0)} ${N(c[0] + px * (o0 + w * 0.7))} ${N(c[1] + py * (o0 + w * 0.7))} `; void i; });
  stroke(ctx, d, { w: 1, a: 0.42, double: false, halo: 0, seed: seed + 7 });
  // un peu de volume : la lumière de la fenêtre effleure le dessus de la manche
  const e0 = at(0.2), e1 = at(0.85); const ta = Math.atan2(e1[1] - e0[1], e1[0] - e0[0]); const px = -Math.sin(ta) * -side, py = Math.cos(ta) * -side;
  stroke(ctx, `M${N(e0[0] + px * 24)} ${N(e0[1] + py * 24)} Q${N((e0[0] + e1[0]) / 2 + px * 20)} ${N((e0[1] + e1[1]) / 2 + py * 20)} ${N(e1[0] + px * 8)} ${N(e1[1] + py * 8)}`, { w: 2.2, color: '#b9a6e0', a: 0.18, double: false, halo: 0 });
  return r;
}
function rect(x0, y0, x1, y1) { return `M${N(x0)} ${N(y0)} L${N(x1)} ${N(y0)} L${N(x1)} ${N(y1)} L${N(x0)} ${N(y1)} Z`; }
function ellP(cx, cy, rx, ry, a0 = 0, a1 = TAU, n = 28) { let d = ''; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; d += (i ? 'L' : 'M') + N(cx + Math.cos(a) * rx) + ' ' + N(cy + Math.sin(a) * ry) + ' '; } return d; }
function ellFill(ctx, cx, cy, rx, ry, color, a = 1) { ctx.globalAlpha = a; ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
/** Ciel de fenêtre (dégradé) + toits de la ville au loin, fenêtres allumées. */
function windowScape(ctx, x0, y0, x1, y1, stops, t, seed = 1, lit = 0.6, sun = null) {
  const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([u, c]) => g.addColorStop(u, c)); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip();
  if (sun) { const [sx, sy, sr, c] = sun; const hg = ctx.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 4); hg.addColorStop(0, c + 'aa'); hg.addColorStop(1, c + '00'); ctx.fillStyle = hg; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff4dc'; ctx.beginPath(); ctx.arc(sx - sr * 0.2, sy - sr * 0.2, sr * 0.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    // deux petits nuages étirés devant le soleil
    for (const [cx, cy, w] of [[sx - sr * 2.2, sy - sr * 1.4, sr * 2.4], [sx + sr * 1.4, sy - sr * 0.4, sr * 1.8]]) { ctx.globalAlpha = 0.55; ctx.fillStyle = '#f6b8a0'; ctx.beginPath(); ctx.ellipse(cx + Math.sin(t * 0.05) * 6, cy, w, sr * 0.22, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  let d = `M${x0 - 4} ${y1}`; let x = x0 - 4; let k = seed; const R = () => { k = (k * 16807) % 2147483647; return k / 2147483647; }; const wins = [];
  while (x < x1 + 10) { const w = 18 + R() * 26, h = (y1 - y0) * (0.16 + R() * 0.26); const top = y1 - h; d += ` L${N(x)} ${N(top + 6)} L${N(x + w * 0.5)} ${N(top - 4 - R() * 4)} L${N(x + w)} ${N(top + 6)}`; if (R() < 0.5) d += ` L${N(x + w * 0.75)} ${N(top + 2)} L${N(x + w * 0.75)} ${N(top - 8)} L${N(x + w * 0.85)} ${N(top - 8)} L${N(x + w * 0.85)} ${N(top + 4)}`;
    for (let i = 0; i < 3; i++) if (R() < 0.6) wins.push([x + 4 + R() * (w - 10), top + 12 + R() * (h - 20), R()]); x += w + 2; }
  d += ` L${x1 + 10} ${y1} Z`; fill(ctx, d, '#232650', 0.92, seed + 3, 0.5); stroke(ctx, d, { w: 0.8, a: 0.35, double: false, halo: 0, seed });
  for (const [wx, wy, r] of wins) { if (r > lit) continue; const tw = 0.75 + 0.25 * Math.sin(t * (0.5 + r) + r * 9); ctx.globalAlpha = 0.85 * tw; ctx.fillStyle = r < 0.2 ? '#ffd9a0' : '#f6c27a'; ctx.fillRect(wx, wy, 3.2, 4.2); }
  ctx.globalAlpha = 1; ctx.restore();
}
/** Rideau qui respire (pli doux, ourlet). side : -1 gauche, 1 droite. */
function curtain(ctx, x, y0, y1, w, side, sway, key = 'rose', seed = 900) {
  const s = sway; const xi = x + side * w; let d = `M${N(x)} ${y0} L${N(xi)} ${y0}`; const n = 7;
  for (let i = 1; i <= n; i++) { const u = i / n; d += ` L${N(xi + Math.sin(u * 3 + s * 2) * 4 * u + s * 10 * u * u * side)} ${N(lerp(y0, y1, u))}`; }
  d += ` Q${N(lerp(x, xi, 0.5) + s * 6)} ${N(y1 + 8)} ${N(x + s * 3)} ${N(y1)} Z`; obj(ctx, d, { w: 1.3, seed, fill: '#262252', wash: key, wa: 0.4 });
  let f = ''; for (const u of [0.3, 0.6]) { const fx = lerp(x, xi, u); f += `M${N(fx)} ${y0 + 6} Q${N(fx + s * 5 * side)} ${N((y0 + y1) / 2)} ${N(fx + s * 9 * side)} ${N(y1 - 6)} `; } stroke(ctx, f, { w: 0.9, a: 0.4, double: false, halo: 0, seed: seed + 1 });
}
function hangingPlant(ctx, x, y, t, s = 1) {
  stroke(ctx, `M${x - 14} ${y - 120} L${x} ${y} L${x + 14} ${y - 120}`, { w: 0.9, a: 0.5, double: false });
  obj(ctx, `M${x - 18} ${y} Q${x - 16} ${y + 22} ${x} ${y + 24} Q${x + 16} ${y + 22} ${x + 18} ${y} Z`, { w: 1.3, seed: 911, fill: '#2c2446', wash: 'peche', wa: 0.35 });
  for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1; const L = (40 + i * 13) * s; const sw = Math.sin(t * 0.7 + i) * 4; let d = `M${x + side * (6 + i)} ${y + 4}`; const pts = [];
    for (let j = 1; j <= 5; j++) { const u = j / 5; const px = x + side * (10 + i * 2) + Math.sin(u * 3 + i) * 6 + sw * u, py = y + 4 + L * u; d += ` L${N(px)} ${N(py)}`; pts.push([px, py]); }
    stroke(ctx, d, { w: 0.9, a: 0.6, double: false, halo: 0 });
    for (const [px, py] of pts) obj(ctx, [blob(px + side * 4, py, 5, 3.2, i + py, 0.1, 10)], { w: 0.8, seed: i, fill: '#24324a', wash: 'sauge', wa: 0.55 }); }
}

// =====================================================================================================
// ---------- Le gâteau ----------
// =====================================================================================================
const BOWL = { x: 190, rim: 540, rx: 80, ry: 20 };
const COUNTER = 606;
const POT_REST = [{ x: 74, y: 604 }, { x: 74, y: 604 }];
const CAKE = { x: 200, top: 520, rx: 92, ry: 24, h: 44 };
const FL = 700; // sol (plans larges)

/** Un œuf : debout au repos, couché quand on l'ouvre (fissure verticale), ses deux moitiés s'écartent. */
function egg(ctx, x, y, rot, { cracks = 0, open = 0, a = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = a;
  const shell = (half) => { // half : 0 entier, -1 moitié haute (vers la gauche une fois couché), 1 moitié basse
    let d = ''; const n = 22; for (let i = 0; i <= n; i++) { const t = (i / n) * TAU; const yy = -Math.cos(t) * 19, xx = Math.sin(t) * 14 * (1 - 0.12 * Math.cos(t)); d += (i ? 'L' : 'M') + N(xx) + ' ' + N(yy) + ' '; } return d + 'Z'; };
  if (open < 0.02) { obj(ctx, shell(0), { w: 1.4, seed: 401, fill: '#eadcc6', wash: 'peche', wa: 0.2 });
    ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.ellipse(-5, -7, 3.4, 6, -0.3, 0, TAU); ctx.fill(); ctx.globalAlpha = a;
    if (cracks > 0) stroke(ctx, cracks > 1 ? 'M-14 1 L-9 -2 L-5 3 L-1 -3 L3 2 L7 -2 L11 2 L14 0' : 'M-8 0 L-4 -3 L0 2 L4 -2', { w: 1.1, color: '#5a4438', double: false, halo: 0 }); }
  else {
    // deux coquilles, coupées par la fissure ; elles s'ouvrent comme deux petites coupes
    for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * open * 16, -open * 4); ctx.rotate(sd * open * 0.9);
      let d = 'M-14 0'; for (let i = 0; i <= 12; i++) { const t = (i / 12) * PI; const xx = -Math.cos(t) * 14, yy = sd * Math.sin(t) * 19 * (sd > 0 ? 1 : 0.94); d += ` L${N(xx)} ${N(yy)}`; } d += ' L11 1 L7 -2 L3 2 L-1 -3 L-5 3 L-9 -2 Z';
      obj(ctx, d, { w: 1.3, seed: 402 + sd, fill: '#eadcc6' }); ctx.restore(); }
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
function yolk(ctx, x, y, s = 1, a = 1) {
  ctx.globalAlpha = a * 0.85; ctx.fillStyle = '#f6efe0'; ctx.beginPath(); ctx.ellipse(x, y + 1, 15 * s, 5 * s, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = a; ctx.fillStyle = '#f4a640'; ctx.beginPath(); ctx.ellipse(x, y, 6.5 * s, 3.6 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,240,200,0.8)'; ctx.beginPath(); ctx.ellipse(x - 2 * s, y - 1.2 * s, 1.6 * s, 0.9 * s, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
}
/** Le pot de yaourt (en verre) qui sert de mesure : « sucre », « farine ». */
function pot(ctx, x, y, tilt, kind, fillK) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  const d = 'M-17 -44 L-14 0 Q0 4 14 0 L17 -44 Z'; fill(ctx, d, '#2a3060', 0.55, 410, 0.3);
  if (fillK > 0.01) { // le contenu suit l'inclinaison (il reste à plat)
    ctx.save(); ctx.beginPath(); ctx.moveTo(-17, -44); ctx.lineTo(-14, 0); ctx.quadraticCurveTo(0, 4, 14, 0); ctx.lineTo(17, -44); ctx.closePath(); ctx.clip(); ctx.rotate(-tilt);
    const lv = 4 - fillK * 40; ctx.fillStyle = kind === 'sucre' ? '#f4ecdc' : '#efe8de'; ctx.fillRect(-40, lv, 80, 60); if (kind === 'sucre') { ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 14; i++) ctx.fillRect(-14 + ((i * 7) % 28), lv + 2 + ((i * 5) % 30), 1.2, 1.2); } ctx.restore(); }
  stroke(ctx, d, { w: 1.4, seed: 411 }); stroke(ctx, 'M-15 -30 L15 -30', { w: 0.8, a: 0.35, double: false, halo: 0 });
  ctx.restore();
}
/** Le fouet : un manche, des boucles de fil. */
function whisk(ctx, hx, hy, ang, spin) {
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(ang);
  let d = ''; for (let i = 0; i < 4; i++) { const w = 8 * Math.cos(spin + (i * PI) / 4); d += `M0 -40 Q${N(w * 1.6)} -6 0 6 Q${N(-w * 1.6)} -6 0 -40 `; } stroke(ctx, d, { w: 1, color: '#d9dce6', a: 0.95, double: false, halo: 0.6 });
  obj(ctx, 'M-3.5 -40 L-4 -96 Q0 -100 4 -96 L3.5 -40 Z', { w: 1.2, seed: 420, fill: '#3a2a3a', wash: 'peche', wa: 0.5 });
  ctx.restore();
}
/** Le saladier, vu de trois quarts : le fond d'abord, la lèvre devant ensuite (le contenu passe entre les deux). */
function bowlBack(ctx, x, rim, tilt = 0) {
  const { rx, ry } = BOWL; const body = `M${x - rx} ${rim} Q${x - rx + 4} ${rim + 60} ${x - 30} ${rim + 66} L${x + 30} ${rim + 66} Q${x + rx - 4} ${rim + 60} ${x + rx} ${rim} Z`;
  obj(ctx, body, { w: 1.6, seed: 430, fill: '#d8ccb6', wash: 'ciel', wa: 0.25 });
  ctx.save(); ctx.beginPath(); const P = new Path2D(); P.moveTo(x - rx, rim); P.quadraticCurveTo(x - rx + 4, rim + 60, x - 30, rim + 66); P.lineTo(x + 30, rim + 66); P.quadraticCurveTo(x + rx - 4, rim + 60, x + rx, rim); P.closePath(); ctx.clip(P);
  const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, 'rgba(20,16,50,0.35)'); g.addColorStop(0.35, 'rgba(255,250,240,0.12)'); g.addColorStop(1, 'rgba(20,16,50,0.45)'); ctx.fillStyle = g; ctx.fillRect(x - rx, rim, rx * 2, 70); ctx.restore();
  stroke(ctx, `M${x - rx + 3} ${rim + 14} Q${x} ${rim + 30} ${x + rx - 3} ${rim + 14}`, { w: 3, color: '#6d8fd0', a: 0.75, double: false, halo: 0 });
  ellFill(ctx, x, rim, rx, ry, '#b7a991'); ellFill(ctx, x, rim + 3, rx - 6, ry - 4, '#a09079');
}
function bowlLip(ctx, x, rim) { const { rx, ry } = BOWL; stroke(ctx, ellP(x, rim, rx, ry, 0, PI, 20), { w: 1.6, seed: 431 }); stroke(ctx, ellP(x, rim, rx, ry, PI, TAU, 20), { w: 1.2, a: 0.7, seed: 432 }); }

/** La cuisine en gros plan (plan de travail, carrelage, fenêtre du dimanche matin, étagère, recette de Mamie). */
function kitchenClose(ctx, t, sway, o = {}) {
  const v = view(); const X0 = v.x0 - 20, X1 = v.x1 + 20;
  const wg = ctx.createLinearGradient(0, v.y0, 0, COUNTER); wg.addColorStop(0, '#171a44'); wg.addColorStop(1, '#232457'); ctx.fillStyle = wg; ctx.fillRect(X0, v.y0 - 10, X1 - X0, COUNTER - v.y0 + 10);
  wash(ctx, rect(X0, v.y0 - 10, X1, COUNTER), 'peche', 0.1);
  // fenêtre
  windowScape(ctx, 36, 170, 206, 400, [[0, '#4e5fa8'], [0.55, '#9b86b8'], [1, '#f3c99a']], t, 7, 0.35, [156, 340, 16, '#ffe2b0']);
    stroke(ctx, rect(36, 170, 206, 400), { w: 1.6, seed: 440 }); stroke(ctx, 'M121 170 L121 400 M36 285 L206 285', { w: 1.2, seed: 441 });
  curtain(ctx, 30, 160, 330, 34, 1, Math.sin(t * 0.6) * 0.5 + sway, 'peche', 442); curtain(ctx, 212, 160, 330, 34, -1, Math.sin(t * 0.6 + 1) * 0.5 + sway, 'peche', 443);
  obj(ctx, 'M26 400 L216 400 L212 410 L30 410 Z', { w: 1.3, seed: 444, fill: '#2b2445' }); plant(ctx, 176, 400 - 22, 0.7, Math.sin(t * 0.8) * 0.06);
  // étagère et bocaux
  stroke(ctx, 'M236 330 L388 330', { w: 1.5, seed: 445 });
  for (const [jx, jh, c, w] of [[252, 34, 'or', 11], [278, 24, 'peche', 10], [304, 42, 'sauge', 12], [336, 28, 'rose', 13], [364, 20, 'ciel', 10]]) obj(ctx, `M${jx - w} 330 L${jx - w - 1} ${330 - jh + 5} Q${jx} ${330 - jh - 3} ${jx + w + 1} ${330 - jh + 5} L${jx + w} 330 Z`, { w: 1.2, seed: jx, fill: '#252652', wash: c, wa: 0.5 });
  hangingPlant(ctx, 336, 200, t);
  // carrelage (à la main : pas deux carreaux pareils)
  let tl = ''; for (let i = 0; i < 18; i++) { const x = X0 + i * 30 + 6; tl += `M${N(x + noise2(i, 1) * 2)} 452 L${N(x + noise2(i, 2) * 2)} ${COUNTER} `; } for (let j = 0; j < 6; j++) { const y = 452 + j * 26; tl += `M${N(X0)} ${N(y + noise2(j, 3))} L${N(X1)} ${N(y + noise2(j, 4) * 2)} `; }
  stroke(ctx, tl, { w: 0.8, a: 0.22, double: false, halo: 0, seed: 446 });
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i + j) % 3 === 0) wash(ctx, rect(X0 + i * 30 + 8 + 120, 454 + j * 26, X0 + i * 30 + 34 + 120, 476 + j * 26), j % 2 ? 'ciel' : 'sauge', 0.12);
  // la recette de Mamie, punaisée sur le carrelage
  if (!o.noRecipe) { ctx.save(); ctx.translate(318, 474); ctx.rotate(0.06); const pc = 'M-44 -36 L44 -38 L46 40 L-42 42 Z'; fill(ctx, pc, '#e9dcc0', 0.96, 447, 0.4); stroke(ctx, pc, { w: 1.1, a: 0.8, seed: 447 });
    handText(ctx, 'Gâteau', -34, -18, { size: 12, color: '#4a3040', seed: 2, jitter: 1.4 }); handText(ctx, 'au yaourt', -34, -4, { size: 11, color: '#4a3040', seed: 3, jitter: 1.4 });
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#6a5060'; ctx.lineWidth = 0.6; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-34, 10 + i * 7); ctx.lineTo(-34 + 40 + ((i * 17) % 30), 10 + i * 7); ctx.stroke(); } ctx.globalAlpha = 1;
    handText(ctx, 'Mamie ♥', 6, 36, { size: 10, color: '#b0485a', seed: 4 }); ctx.fillStyle = '#d0584e'; ctx.beginPath(); ctx.arc(0, -34, 3, 0, TAU); ctx.fill(); ctx.restore(); }
  // plan de travail
  const top = `M${N(X0)} ${COUNTER - 8} L${N(X1)} ${COUNTER - 8} L${N(X1)} ${COUNTER + 10} L${N(X0)} ${COUNTER + 10} Z`; obj(ctx, top, { w: 1.4, seed: 448, fill: '#3a2c48', wash: 'or', wa: 0.3 });
  const cab = `M${N(X0)} ${COUNTER + 10} L${N(X1)} ${COUNTER + 10} L${N(X1)} ${N(v.y1 + 20)} L${N(X0)} ${N(v.y1 + 20)} Z`; fill(ctx, cab, '#1d1b45', 1, 449, 0.6); wash(ctx, cab, 'sauge', 0.12);
  // tiroirs, portes à panneaux, boutons ronds, plinthe et carrelage du sol : la cuisine continue sous le plan de travail
  const FY = COUNTER + 236; let cd = ''; for (const x of [40, 200, 360]) cd += `M${x} ${COUNTER + 10} L${x} ${FY} `; cd += `M${N(X0)} ${COUNTER + 52} L${N(X1)} ${COUNTER + 52} `;
  stroke(ctx, cd, { w: 1.1, a: 0.6, seed: 450 });
  let pn = ''; for (const [a, b] of [[X0 + 10, 30], [50, 190], [210, 350], [370, X1 - 10]]) { if (b - a < 30) continue; pn += rect(a + 10, COUNTER + 66, b - 10, FY - 18) + ' '; } stroke(ctx, pn, { w: 0.9, a: 0.35, double: false, halo: 0, seed: 451 });
  for (const kx of [120, 280]) { stroke(ctx, `M${kx - 14} ${COUNTER + 31} Q${kx} ${COUNTER + 36} ${kx + 14} ${COUNTER + 31}`, { w: 2, seed: kx }); }
  for (const kx of [178, 222]) obj(ctx, [blob(kx, COUNTER + 150, 4.5, 4.5, kx, 0.08, 10)], { w: 1, seed: kx + 1, fill: '#e8c46a' });
  // torchon pendu à la poignée du tiroir
  const tw = 'M108 ' + (COUNTER + 34) + ' L132 ' + (COUNTER + 34) + ' Q136 ' + (COUNTER + 70) + ' 134 ' + (COUNTER + 104) + ' L106 ' + (COUNTER + 106) + ' Q102 ' + (COUNTER + 70) + ' 108 ' + (COUNTER + 34) + ' Z';
  obj(ctx, tw, { w: 1.2, seed: 452, fill: '#2e2c58', wash: 'rose', wa: 0.45 }); stroke(ctx, `M106 ${COUNTER + 88} L134 ${COUNTER + 87} M106 ${COUNTER + 94} L134 ${COUNTER + 93}`, { w: 0.9, color: '#e27f86', a: 0.6, double: false, halo: 0 });
  obj(ctx, `M${N(X0)} ${FY} L${N(X1)} ${FY} L${N(X1)} ${FY + 8} L${N(X0)} ${FY + 8} Z`, { w: 1, seed: 453, fill: '#151338' });
  floor(ctx, FY + 8, 0.6);
  // un panier de pommes posé au sol, une petite plante : quelqu'un vit ici
  for (const [ax, ay] of [[310, FY + 22], [326, FY + 18], [340, FY + 23]]) obj(ctx, [blob(ax, ay, 8, 7.5, ax, 0.08, 12)], { w: 1, seed: ax, fill: '#7a2e3a', wash: 'rose', wa: 0.5 });
  obj(ctx, `M294 ${FY + 24} L356 ${FY + 24} L350 ${FY + 50} L300 ${FY + 50} Z`, { w: 1.2, seed: 454, fill: '#4a3428', wash: 'or', wa: 0.4 }); stroke(ctx, `M297 ${FY + 33} L353 ${FY + 33} M299 ${FY + 42} L351 ${FY + 42}`, { w: 0.8, a: 0.5, double: false, halo: 0 });
  plant(ctx, 62, FY + 34, 1.1, Math.sin(t * 0.7 + 1) * 0.05);
}
/** Lumière de la fenêtre du matin sur le plan de travail. */
function kitchenLight(ctx, t) {
  const ok = 0.5 + 0.5 * G.color.or; const g = ctx.createLinearGradient(200, 300, 120, COUNTER); g.addColorStop(0, `hsla(36,90%,72%,${0.12 * ok})`); g.addColorStop(1, 'hsla(30,90%,60%,0)');
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(40, 400); ctx.lineTo(206, 400); ctx.lineTo(330, COUNTER); ctx.lineTo(90, COUNTER); ctx.closePath(); ctx.fill();
  shafts(ctx, [40, 400, 206, 400], [90, COUNTER, 330, COUNTER], 36, 0.05 * ok, t, 6, 12); glow(ctx, 121, 285, 140, 30, 0.08 * ok);
}

/** M. Bernard, le voisin du dessous : même petite espèce, mais la tête plus ridée, deux feuilles argentées, une
 *  moustache blanche, de petites lunettes rondes et un gilet. o : smile, open (yeux), blush, look, reach (0..1), leaf. */
function bernard(ctx, x, y, o = {}) {
  const t = G.t; const br = Math.sin(t * 1.3) * 1.2; const { smile = 0, open = 1, blush = 0, reach: rk = 0, leaf = 0, tilt = 0, talk = 0 } = o; const jaw = talk * (0.5 + 0.5 * Math.sin(t * 13) * Math.sin(t * 4.7 + 1)) ; const s = 1.18;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink.local = s;
  // jambes, pantoufles
  obj(ctx, 'M-14 -2 L-12 -50 L-1 -50 L-3 -2 Z M3 -2 L2 -50 L13 -50 L15 -2 Z', { w: 1.6, seed: 470, fill: '#3b3446' });
  obj(ctx, 'M-18 0 Q-18 -8 -8 -8 L0 -6 Q2 0 -4 2 Z M2 0 Q2 -8 12 -8 L20 -6 Q22 0 16 2 Z', { w: 1.3, seed: 471, fill: '#5a3a46', wash: 'rose', wa: 0.4 });
  // gilet sur une chemise
  const body = `M-24 ${-46} Q-30 ${-90 + br} -16 ${-108 + br} L16 ${-108 + br} Q30 ${-90 + br} 24 -46 Q0 -40 -24 -46 Z`; stroke(ctx, body, { w: 3.2, seed: 472, double: false, halo: 1.2 }); const bp = fill(ctx, body, '#4c4560', 1, 472, 0.8); wash(ctx, body, 'sauge', 0.35);
  stroke(ctx, `M0 ${-104 + br} L0 -44 M-5 -84 l0 0.1 M-5 -70 l0 0.1 M-5 -56 l0 0.1`, { w: 1.8, a: 0.7, double: false, halo: 0 }); stroke(ctx, `M-10 ${-106 + br} L0 ${-92 + br} L10 ${-106 + br}`, { w: 1.2, color: '#e9dcc8', double: false, halo: 0 });
  // bras : les siens, pas ceux du héros — manches du même gilet (même teinte, même lavis), poignets côtelés plus
  // sombres, bras un peu plus épais et plus courts (épaules tombantes). L'un pend contre la porte, l'autre vient
  // se glisser sous le bord de l'assiette. Pas de contour doré à la jonction : il est découpé hors du gilet.
  const sauge = (c, P) => { const k = (G.color.sauge || 0) * 0.35; if (k < 0.01 || !P) return; const [h, s2, l] = PAL.sauge; c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = k; c.fillStyle = `hsl(${h},${s2}%,${l}%)`; c.fill(P); c.restore(); };
  const shA = [-19, -97 + br], shB = [19, -97 + br]; const hA = [lerp(-33, -12, rk), lerp(-62, -79, rk)], hB = [32, -62];
  const elA = [lerp(-30, -33, rk), lerp(-80, -80, rk)], elB = [30, -80 + br * 0.5];
  for (const [sh, el, hd, sd] of [[shB, elB, hB, 1], [shA, elA, hA, -1]]) arm(ctx, [sh, el, hd], { w0: 15, w1: 12.5, pose: sd < 0 && rk > 0.4 ? 'cup' : 'relax', hand: 10.5, seed: 473 + sd, flip: sd < 0, mood: 0.6, own: [bp], sleeve: '#4c4560', cuffC: '#3a3450', skin: '#e7c2a2', tint: sauge });
  // tête : un mochi un peu plus large, quelques rides, cheveux blancs en nuage sur les côtés
  ctx.save(); ctx.translate(0, -136 + br - jaw * 0.8); ctx.rotate(tilt + talk * Math.sin(t * 3.1) * 0.035);
  for (const sd of [-1, 1]) obj(ctx, [blob(sd * 27, -6, 9, 11, sd + 2, 0.18, 14)], { w: 1.1, seed: 474 + sd, fill: '#e8e4dc' });
  const face = blob(0, 0, 30, 27, 5, 0.03, 34); stroke(ctx, [face], { w: 3.4, seed: 475, double: false, halo: 1.3 }); fill(ctx, [face], '#e7c2a2', 1, 475, 0.45);
  // feuilles argentées : elles se redressent un peu quand il est touché
  for (const sd of [-1, 1]) { const a = -PI / 2 + sd * lerp(1.15, 0.6, leaf) + Math.sin(t * 1.1 + sd) * 0.04; const L = 18; const ox = 0, oy = -27; const tx = ox + Math.cos(a) * L, ty = oy + Math.sin(a) * L + (1 - leaf) * 6; const nx = -Math.sin(a) * 6, ny = Math.cos(a) * 6; const mx = (ox + tx) / 2, my = (oy + ty) / 2;
    const d = `M${N(ox)} ${oy} Q${N(mx + nx)} ${N(my + ny)} ${N(tx)} ${N(ty)} Q${N(mx - nx)} ${N(my - ny)} ${N(ox)} ${oy} Z`; stroke(ctx, d, { w: 2.6, double: false, halo: 1 }); fill(ctx, d, '#b9c6b4', 1, 476 + sd, 0.4); }
  stroke(ctx, 'M-12 -15 Q-7 -17 -2 -15 M3 -15 Q8 -17 13 -15', { w: 0.8, color: '#7a5a5a', a: 0.6, double: false, halo: 0 });
  // lunettes rondes et yeux
  for (const ex of [-9, 9]) { if (open < 0.3) stroke(ctx, smile > 0.3 ? `M${ex - 3} 2 Q${ex} -1.5 ${ex + 3} 2` : `M${ex - 3} 1 Q${ex} 3 ${ex + 3} 1`, { w: 1.4, color: '#2b1b2e', double: false, halo: 0 }); else { ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex, 1, 2.3, 3.2 * open, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff8ec'; ctx.beginPath(); ctx.arc(ex + 0.8, -0.4, 0.8, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 0.7; ctx.strokeStyle = '#d8c7a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ex, 1, 6.5, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  stroke(ctx, 'M-2.6 1 L2.6 1', { w: 0.9, color: '#d8c7a0', a: 0.7, double: false, halo: 0 });
  const bl = 0.25 + blush * 0.6; for (const bx of [-17, 17]) { const gr = ctx.createRadialGradient(bx, 11, 0, bx, 11, 6); gr.addColorStop(0, `rgba(238,140,130,${0.5 * bl})`); gr.addColorStop(1, 'rgba(238,140,130,0)'); ctx.fillStyle = gr; ctx.fillRect(bx - 7, 5, 14, 12); }
  // moustache blanche et bouche
  if (jaw > 0.05) { ctx.fillStyle = '#5a2a3a'; ctx.beginPath(); ctx.ellipse(0, 15.5 + jaw * 1.2, 3.4 + smile, 0.8 + jaw * 2.8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#d0707a'; ctx.beginPath(); ctx.ellipse(0, 16.5 + jaw * 2.2, 2, 0.6 + jaw, 0, 0, PI); ctx.fill(); }
  ctx.save(); ctx.translate(0, -jaw * 1.2); obj(ctx, 'M0 9 Q-6 6 -12 10 Q-8 15 -1 12 Q0 13 1 12 Q8 15 12 10 Q6 6 0 9 Z', { w: 0.9, seed: 477, fill: '#efe9df' }); ctx.restore();
  if (jaw <= 0.05) stroke(ctx, `M-4 ${N(16 - smile)} Q0 ${N(16 + smile * 3)} 4 ${N(16 - smile)}`, { w: 1.1, color: '#5a2a3a', double: false, halo: 0 });
  ctx.restore(); ctx.restore(); ink.local = 1;
}

/** Le saladier qu'on penche : la main gauche le soulève par le bord opposé, il pivote autour d'un point sous sa lèvre
 *  droite. R : du repère du saladier au monde. lip : le point le plus bas de la lèvre une fois penchée (là où la pâte
 *  déborde : jamais à travers la paroi). */
function bowlFrame(tb) {
  const bx = BOWL.x - tb * 10, brim = BOWL.rim - tb * 12, a = tb * 0.55; const px = bx + BOWL.rx, py = brim + 60; const c = Math.cos(a), s = Math.sin(a);
  const R = (x, y) => [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c];
  const th = Math.atan2(BOWL.ry * c, BOWL.rx * s + 1e-6); const lip = R(bx + Math.cos(th) * BOWL.rx, brim + Math.sin(th) * BOWL.ry);
  return { bx, brim, a, px, py, R, lip };
}
const MOULD = { x: 296, y: 606, rx: 50, ry: 11 };
/** Le niveau de la pâte dans le moule : elle monte doucement jusque sous le bord. */
function mouldLevel(m) { return MOULD.y - 9 - m * 8; }
/** Ruban de pâte : un polygone effilé le long d'une ligne (épais à la lèvre, fin en bas), contour à l'encre. */
function ribbon(ctx, pts, w0, w1, a = 1) {
  const n = pts.length; if (n < 2) return; const L = [], Rr = [];
  for (let i = 0; i < n; i++) { const A = pts[Math.max(0, i - 1)], B = pts[Math.min(n - 1, i + 1)]; const dx = B[0] - A[0], dy = B[1] - A[1]; const l = Math.hypot(dx, dy) || 1; const u = i / (n - 1); const w = lerp(w0, w1, Math.sqrt(u)) / 2; L.push([pts[i][0] - (dy / l) * w, pts[i][1] + (dx / l) * w]); Rr.push([pts[i][0] + (dy / l) * w, pts[i][1] - (dx / l) * w]); }
  ctx.globalAlpha = a; const g = ctx.createLinearGradient(pts[0][0] - w0, 0, pts[0][0] + w0, 0); g.addColorStop(0, '#f1d29c'); g.addColorStop(0.5, '#e6bf86'); g.addColorStop(1, '#c99a5c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (let i = 1; i < n; i++) ctx.lineTo(L[i][0], L[i][1]); for (let i = n - 1; i >= 0; i--) ctx.lineTo(Rr[i][0], Rr[i][1]); ctx.closePath(); ctx.fill();
  // reflet : un filet clair le long du bord éclairé
  ctx.strokeStyle = '#fff3da'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(0.8, w0 * 0.16); ctx.globalAlpha = 0.55 * a; ctx.beginPath(); for (let i = 0; i < n - 1; i++) { const q = [lerp(pts[i][0], L[i][0], 0.45), lerp(pts[i][1], L[i][1], 0.45)]; if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.stroke(); ctx.globalAlpha = 1;
  let d = `M${N(L[0][0])} ${N(L[0][1])}`; for (let i = 1; i < n; i++) d += ` L${N(L[i][0])} ${N(L[i][1])}`; d += ` M${N(Rr[0][0])} ${N(Rr[0][1])}`; for (let i = 1; i < n; i++) d += ` L${N(Rr[i][0])} ${N(Rr[i][1])}`;
  stroke(ctx, d, { w: 0.9, a: 0.45 * a, double: false, halo: 0, seed: 485 });
}

export class Gateau {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.view = 'counter'; this.step = null; this.drag = null;
    this.eggs = [{ x: 300, y: 586, rot: 0.1, cracks: 0, open: 0, st: 'rest', a: 1 }, { x: 334, y: 588, rot: -0.12, cracks: 0, open: 0, st: 'rest', a: 1 }]; this.ei = 0;
    this.yolks = []; this.fallers = []; this.drops = []; this.flakes = []; this.sugar = 0; this.flour = 0; this.mix = 0; this.turns = 0; this.lastAng = null; this.spin = 0; this.speed = 0;
    this.pot = null; this.pi = 0; this.wh = { x: BOWL.x + 30, y: BOWL.rim + 8, on: false }; this.whK = 0; this.armK = 0; this.lArmK = 0;
    this.pourK = 0; this.mould = 0; this.tiltB = 0; this.beads = []; this.rings = []; this.folds = []; this.pourPeak = 0; this.gluT = 0; this.mStep = 0; this.foldT = 0; this.ringT = 0; this.impact = null; this.cake = 0; this.dollops = []; this.berries = []; this.berry = null; this.cuts = []; this.knife = null; this.slice = 0;
    this.knocks = 0; this.knockT = -9; this.doorK = 0; this.plate = { x: 0, y: 0 }; this.offerK = 0; this.bern = { smile: 0, open: 1, blush: 0, reach: 0, leaf: 0, tilt: 0 };
    this.hero = new Hero({ x: 150, y: FL - 14, s: 1.2, pose: 'hug' }); delete this.hero.pose; this.hero.setHand('a', 'hold'); this.hero.setHand('b', 'hold'); this.hero.hunchK = 0.2;
    this.motes = new Motes([40, 400, 206, 400, 330, 606, 90, 606], 40, { hue: 38, a: 0.8 }); Object.defineProperty(this, 'motesK', { get: () => (this.view === 'counter' || this.view === 'deco' ? 0.4 + 0.6 * G.color.or : 0) });
    this.aroma = []; this.rise = 0; this.ovenT = 0;
  }
  async enter() {
    camSet(200, 500, 1.18); audio.loop('room', true, 0.3); if (!audio.musicOn) audio.startMusic();
    if (!this.opts.replay) track.load(); // le vieux disque du chapitre suivant se charge pendant qu'on cuisine
    if (!this.opts.replay) await card('Chapitre onze', 'Comme avant', 2.2);
    stamp('dimanche'); await sleep(0.8);
    if (!this.opts.replay) { await say('La recette de Mamie.', { hold: 1.8 }); await say('« Tout se mesure avec le pot de yaourt. »', { kind: 'child', hold: 2.4 }); }
    // 1. les œufs : on les cogne sur le bord du saladier, puis on écarte les deux moitiés
    for (let i = 0; i < 2; i++) {
      this.ei = i; const E = this.eggs[i]; this.step = 'egg';
      this.hint = { kind: 'drag', x: E.x, y: E.y - 6, x2: BOWL.x + 40, y2: BOWL.rim - 12, label: 'Cogne l’œuf sur le bord', key: 'egg' + i };
      await until(() => E.cracks >= 2); this.hint = null; this.drag = null; E.st = 'toOpen'; await sleep(0.5);
      this.step = 'open'; this.hint = { kind: 'drag', x: BOWL.x - 6, y: 466, x2: BOWL.x + 74, y2: 466, label: 'Écarte les deux moitiés', key: 'open' + i };
      await until(() => E.open >= 1); this.hint = null; this.drag = null; await sleep(1.1);
    }
    // 2. le sucre, puis la farine
    for (let i = 0; i < 2; i++) {
      this.pi = i; this.pot = { kind: i ? 'farine' : 'sucre', x: POT_REST[i].x - 80, y: POT_REST[i].y, tilt: 0, lift: 0, fill: 1, a: 1, flow: 0 }; this.step = 'potIn'; await sleep(0.7); this.step = 'pour';
      this.hint = { kind: 'drag', x: POT_REST[i].x, y: POT_REST[i].y - 24, x2: BOWL.x - 10, y2: BOWL.rim - 40, label: i ? 'Verse la farine' : 'Verse le sucre', pace: i ? 0.6 : 1 };
      await until(() => (i ? this.flour : this.sugar) >= 1); this.hint = null; this.drag = null; this.step = 'potOut'; await sleep(0.9);
    }
    this.pot = null;
    // 3. fouetter
    this.step = 'whisk'; this.hint = { kind: 'drag', x: BOWL.x - 40, y: BOWL.rim + 10, x2: BOWL.x + 40, y2: BOWL.rim + 2, label: 'Tourne le fouet en rond' };
    await until(() => this.mix >= 1); this.hint = null; this.wh.on = false; this.drag = null; audio.arp([7, 9, 12, 14].map((d) => audio.snap(d)), { kind: 'kalimba', vel: 0.25, gap: 0.08 }); await sleep(0.6);
    if (!this.opts.replay) await say('Lisse comme un ruban.', { hold: 1.8 });
    // 4. dans le moule
    this.step = 'mould'; this.hint = { kind: 'drag', x: BOWL.x, y: BOWL.rim + 20, x2: BOWL.x + 40, y2: BOWL.rim + 130, label: 'Penche le saladier' };
    await until(() => this.mould >= 1); this.hint = null; this.drag = null; await sleep(1.7);
    // 5. le four : on s'assoit par terre et on regarde
    await this.oven();
    // 6. décorer
    G.fadeT = 1; await until(() => G.fade > 0.97); this.view = 'deco'; camSet(200, 520, 1.22); G.fadeT = 0; await sleep(1);
    this.step = 'cream'; this.hint = { kind: 'drag', x: CAKE.x - 50, y: CAKE.top, x2: CAKE.x + 50, y2: CAKE.top + 4, label: 'Dessine avec la crème' };
    await until(() => this.dollops.length >= 30); this.hint = null; this.drag = null; await sleep(0.5);
    this.step = 'berries';
    for (let i = 0; i < 4; i++) { this.hint = { kind: 'drag', x: 72, y: 584, x2: CAKE.x + (i - 1.5) * 30, y2: CAKE.top - 2, label: 'Pose les fraises', pace: i ? 0.5 : 1 }; await until(() => this.berries.length > i); this.hint = null; }
    await sleep(0.6); if (!this.opts.replay) await say('Il est beau.', { hold: 1.6 });
    // 7. couper une part (deux coups de couteau)
    this.step = 'cut'; this.berry = null; this.knife = { x: 340, y: 540, a: 0, on: false };
    for (let i = 0; i < 2; i++) { this.hint = { kind: 'drag', x: CAKE.x, y: CAKE.top, x2: CAKE.x + (i ? 70 : 34), y2: CAKE.top + (i ? 22 : 40), label: 'Coupe une part', pace: i ? 0.5 : 1 }; await until(() => this.cuts.length > i); this.hint = null; await sleep(0.3); }
    this.knife = null; const t0 = G.t; await until(() => { this.slice = clamp((G.t - t0) / 1.3, 0, 1); return this.slice >= 1; }); audio.thock(260, 0.12); await sleep(0.8);
    // 8. chez le voisin
    await this.door();
  }
  async oven() {
    G.fadeT = 1; await until(() => G.fade > 0.97); this.view = 'oven'; camSet(214, 560, 1.08); camTo(200, 560, 1.12, 0.2); G.fadeT = 0; this.ovenT = G.t;
    const h = this.hero; h.x = 150; h.y = FL - 14; h.flip = 1; h.pose('hug', 0.01); h.legsUnder = true; h.lookX = 0.3; h.closeT = 0;
    audio.loop('wind', true, 0.25); audio.tune('wind', { f: 260 }); // le souffle du four
    /* on regarde le four : un toucher fait passer le temps (le gâteau monte d'autant), jamais d'attente imposée */
    const nap = async (s) => { const t0 = G.t; this.skip = false; await until(() => G.t - t0 >= s || this.skip); const left = s - (G.t - t0); if (left > 0) this.ovenT -= left; };
    await nap(1.6); if (!this.opts.replay) await say('Ça sent comme chez Mamie.', { hold: 2.4 }); await nap(0.8);
    h.closeT = 1; h.perkT = 0.6; h.smileX = 0.3; await nap(2.6); h.closeT = 0; h.perkT = 0.2; await nap(1.0);
    this.ding = G.t; audio.note(16, { kind: 'bell', vel: 0.4 }); audio.note(16, { kind: 'bell', vel: 0.3, delay: 0.35 }); haptic('soft'); h.lookX = 0.5; h.blink = 1; await sleep(1.2); audio.loop('wind', false);
  }
  async door() {
    G.fadeT = 1; await until(() => G.fade > 0.97); this.view = 'door'; camSet(200, 556, 1.1); G.fadeT = 0; audio.loop('room', true, 0.2);
    const h = this.hero; h.x = 140; h.y = FL - 52 * 1.2; h.flip = 1; h.pose('offer', 0.01); h.legsUnder = false; h.update(0); h.cur.legs = 1; h.closeT = 0; h.lookX = 0.2; h.setHand('a', 'hold'); h.setHand('b', 'hold');
    await sleep(1.2); if (!this.opts.replay) await say('Le voisin du dessous. On ne s’est jamais vraiment parlé.', { hold: 2.6 });
    this.step = 'knock'; this.hint = { kind: 'tap', x: 262, y: 590, label: 'Frappe à la porte' };
    await until(() => this.knocks >= 2); this.hint = null; this.step = null;
    // des pas derrière la porte, la lumière sous la porte, le loquet
    await sleep(0.6); for (let i = 0; i < 4; i++) audio.thock(64, 0.14, i * 0.42); this.under = G.t; await sleep(1.9); audio.hiss({ f: 3200, q: 3, a: 0.08, dec: 0.03 }); audio.thock(400, 0.08); await sleep(0.3);
    const t0 = G.t; audio.creak(4); await until(() => { this.doorK = easeInOut((G.t - t0) / 1.4); if (Math.random() < 0.3) audio.creak(2); return this.doorK >= 1; }); await sleep(0.5);
    this.bern.smile = -0.2; await sleep(0.5);
    await say('« Oui ? »', { kind: 'quiet', hold: 1.4, pos: 'high' });
    await say('Bonjour, monsieur Bernard. J’ai fait un gâteau.', { hold: 2.2 }); await say('J’en ai fait trop.', { hold: 1.6 });
    this.step = 'offer'; const pl0 = this.plateAt(); this.hint = { kind: 'drag', x: pl0.x, y: pl0.y, x2: pl0.x + 62, y2: pl0.y - 8, label: 'Tends l’assiette' };
    await until(() => this.offerK >= 1); this.hint = null; this.drag = null; this.step = 'given'; audio.thock(300, 0.1); haptic('soft');
    this.bern.reach = 1; await sleep(0.8);
    await say('« Oh… »', { kind: 'quiet', hold: 1.4, pos: 'high' }); this.bern.leaf = 0.6; this.bern.blush = 0.6; this.bern.smile = 0.6;
    await say('« Ma femme en faisait, des gâteaux au yaourt. »', { kind: 'quiet', hold: 2.6, pos: 'high' });
    this.bern.open = 0.2; this.bern.smile = 0.9; this.bern.leaf = 1;
    const first = await gather(this, 'gateau', { x: 214, y: this.plateAt().y - 10 }); if (!first) return;
    warmTo(0.97); this.bern.open = 1; await sleep(0.6);
    await say('« Entrez donc. Je fais du thé. »', { kind: 'quiet', hold: 2.4, pos: 'high' });
    this.hero.smileX = 0.6; await say('Comme chez Mamie.', { hold: 2 }); await sleep(0.6); this.dir.next();
  }
  leave() { audio.loop('wind', false); }
  update(dt) {
    const h = this.hero; const t = G.t; const E = this.eggs[this.ei];
    // ---- œufs
    for (const e of this.eggs) {
      if (e.st === 'rest' && e === E && this.step === 'egg' && G.nudge > 0) e.rot = Math.sin(t * 5) * 0.14 * G.nudge; // il se dandine : prends-moi
      if (e.st === 'toOpen') { e.x = lerp(e.x, BOWL.x + 4, 1 - Math.exp(-dt * 6)); e.y = lerp(e.y, 466, 1 - Math.exp(-dt * 6)); e.rot = lerp(e.rot, PI / 2, 1 - Math.exp(-dt * 6)); }
      if (e.st === 'gone') { e.a = Math.max(0, e.a - dt * 1.5); e.x += (e.side || 1) * dt * 60; e.y += dt * 30; }
    }
    if (this.step === 'open' && G.nudge > 0 && !this.drag) E.open = Math.max(E.open, 0.04 * G.nudge * (0.5 + 0.5 * Math.sin(t * 4))); // la fissure s'entrouvre d'elle-même
    // le contenu qui tombe dans le saladier
    for (const f of this.fallers) { f.vy += 900 * dt; f.y += f.vy * dt; f.st = Math.min(1.6, f.st + dt * 3); if (f.y >= f.ty) { this.yolks.push({ x: f.x, y: f.ty, s: 1, t: t }); f.dead = true; audio.note(audio.snap(2 + this.yolks.length * 2), { kind: 'drop', vel: 0.4 }); audio.thock(90, 0.14); haptic('soft');
      for (let i = 0; i < 9; i++) this.drops.push({ x: f.x, y: f.ty - 2, vx: rand(-70, 70), vy: rand(-140, -60), c: i % 3 ? '#f6efe0' : '#f4a640', life: 0.6 }); } }
    this.fallers = this.fallers.filter((f) => !f.dead);
    // ---- pots (sucre, farine)
    const P = this.pot;
    if (P) {
      const R = POT_REST[this.pi]; const hold = this.drag?.kind === 'pot';
      if (this.step === 'potIn') { P.x = lerp(P.x, R.x, 1 - Math.exp(-dt * 6)); }
      else if (this.step === 'potOut') { P.lift = lerp(P.lift, 0, 1 - Math.exp(-dt * 5)); P.tilt = lerp(P.tilt, 0, 1 - Math.exp(-dt * 7)); P.x = lerp(P.x, R.x - 140, 1 - Math.exp(-dt * 2.4)); P.flow = 0; }
      else { P.lift = lerp(P.lift, hold ? 1 : P.lift > 0.5 && P.tilt > 0.2 ? 1 : 0, 1 - Math.exp(-dt * 7)); if (!hold) P.tilt = lerp(P.tilt, 0, 1 - Math.exp(-dt * 5));
        P.x = lerp(R.x, BOWL.x - 44, easeOut(P.lift)); P.y = lerp(R.y, BOWL.rim - 50, easeOut(P.lift)) - Math.sin(P.lift * PI) * 10;
        if (this.step === 'pour' && P.nudge !== false && G.nudge > 0 && !hold) P.tilt = Math.max(P.tilt, 0.08 * G.nudge * (0.5 + 0.5 * Math.sin(t * 3))); }
      const amt = P.kind === 'sucre' ? 'sugar' : 'flour'; P.flow = lerp(P.flow, this.step === 'pour' && this[amt] < 1 ? smooth(0.75, 1.25, P.tilt) * P.lift : 0, 1 - Math.exp(-dt * 10));
      if (P.flow > 0.03) { this[amt] = Math.min(1, this[amt] + P.flow * dt * 0.42); P.fill = 1 - this[amt] * 0.9; const lip = this.potLip();
        const n = P.kind === 'sucre' ? 3 : 2; for (let i = 0; i < n; i++) if (Math.random() < P.flow * dt * 60) this.flakes.push({ x: lip.x + rand(-3, 3), y: lip.y, vx: rand(-10, 25), vy: rand(10, 40), kind: P.kind, life: 1.2 });
        if (P.kind === 'sucre') { if (Math.random() < P.flow * dt * 26) audio.hiss({ f: rand(5000, 8000), q: 4, a: 0.03 * P.flow, dec: 0.01 }); } else if (Math.random() < P.flow * dt * 10) audio.hiss({ f: 900, q: 0.6, a: 0.04 * P.flow, dec: 0.08, type: 'lowpass' });
        if (this[amt] >= 1) { audio.arp([7, 9, 12].map((d) => audio.snap(d + this.pi * 2)), { kind: 'kalimba', vel: 0.22, gap: 0.09 }); haptic('soft'); } }
    }
    for (const f of this.flakes) { f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt; if (f.y > COUNTER) f.life = 0; const surf = BOWL.rim + 6; if (f.y > surf && Math.abs(f.x - BOWL.x) < BOWL.rx - 8) { f.life = 0; if (f.kind === 'farine' && Math.random() < 0.35) for (let i = 0; i < 2; i++) this.drops.push({ x: f.x, y: surf - 2, vx: rand(-30, 30), vy: rand(-50, -20), c: 'puff', life: 0.9, r: rand(4, 9) }); } }
    this.flakes = this.flakes.filter((f) => f.life > 0);
    // ---- fouet
    this.whK = lerp(this.whK, this.step === 'whisk' || (this.step === 'mould' && this.mix >= 1 && this.tiltB < 0.05 && false) ? 1 : 0, 1 - Math.exp(-dt * 5));
    if (this.step === 'whisk' && !this.drag) { const nd = G.nudge; this.wh.x = lerp(this.wh.x, BOWL.x + 30 + Math.cos(t * 3) * 14 * nd, 1 - Math.exp(-dt * 5)); this.wh.y = lerp(this.wh.y, BOWL.rim + 8 + Math.sin(t * 3) * 4 * nd, 1 - Math.exp(-dt * 5)); }
    this.speed = lerp(this.speed, 0, 1 - Math.exp(-dt * 4)); this.spin += dt * (2 + this.speed * 2);
    // ---- verser dans le moule
    if (this.step === 'mould') this.updatePour(dt);
    // ---- éclaboussures
    for (const d of this.drops) { if (d.c === 'puff') { d.vy -= 10 * dt; d.vx *= Math.exp(-dt * 2); } else d.vy += 600 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt; }
    this.drops = this.drops.filter((d) => d.life > 0 && (d.c === 'puff' || d.y < BOWL.rim + 80));
    // ---- four
    if (this.view === 'oven') { const u = (t - this.ovenT) / 9; this.rise = clamp(Math.max(u, this.ding ? this.rise + dt * 1.2 : 0), 0, 1); // à la sonnerie, il finit de monter
      if (Math.random() < dt * 1.6) this.aroma.push({ x: 296 + rand(-30, 30), y: 548, t0: t, ph: rand(TAU), h: rand(30, 44) }); this.aroma = this.aroma.filter((a) => t - a.t0 < 6);
      if (Math.floor(t * 2) !== this.tick) { this.tick = Math.floor(t * 2); audio.hiss({ f: 4200, q: 6, a: 0.012, dec: 0.01 }); }
      h.update(dt); }
    // ---- crème, fraises
    for (const d of this.dollops) d.k = Math.min(1, d.k + dt * 7);
    for (const b of this.berries) { b.k = Math.min(1, b.k + dt * 2.4); }
    if (this.berry && !this.drag) { this.berry.x = lerp(this.berry.x, 72, 1 - Math.exp(-dt * 8)); this.berry.y = lerp(this.berry.y, 584, 1 - Math.exp(-dt * 8)); if (dist(this.berry.x, this.berry.y, 72, 584) < 3) this.berry = null; }
    // ---- porte du voisin
    if (this.view === 'door') {
      const kt = (t - this.knockT) / 0.32; const hd = h.hand('b');
      if (kt < 1) { h.grab('b', 226, 584 + Math.sin(kt * PI) * 4, Math.sin(clamp(kt, 0, 1) * PI)); h.setHand('b', 'grip'); } else if (this.step === 'knock' && G.nudge > 0) { h.grab('b', 196 + G.nudge * 18, 590, G.nudge * 0.55 * (0.6 + 0.4 * Math.sin(t * 1.6))); h.setHand('b', 'relax'); } // il lève la main, hésite
      else if (this.step !== 'offer' && this.step !== 'given') { const pl = this.plateAt(); h.grab('b', pl.x + 1, pl.y + 6, 1); h.setHand('b', 'cup'); }
      /* l'assiette se porte à deux mains, devant lui, posée sur ses paumes : le bras du dessous passe lui aussi devant le buste */
      { const pl = this.plateAt(); h.armAFront = true; h.grab('a', pl.x - 19, pl.y + 6, 1); h.setHand('a', 'cup'); h.handAim = { a: -0.05, b: -0.05 }; }
      if (this.step === 'offer' || this.step === 'given' || this.step === null) { const ok = this.step === 'given' ? 1 : this.offerK; h.blend('offer', 'offerFar', easeInOut(ok)); const pl = this.plateAt(); h.grab('a', pl.x - 19, pl.y + 6, 1); h.grab('b', pl.x + 1, pl.y + 6, 1); h.setHand('a', 'cup'); h.setHand('b', 'cup');
        if (this.step === 'offer' && !this.drag && G.nudge > 0) this.offerK = Math.max(this.offerK, 0.12 * G.nudge * (0.5 + 0.5 * Math.sin(t * 2.4))); }
      void hd; h.update(dt);
      const B = this.bern; B.tilt = lerp(B.tilt, this.step === 'given' ? 0.08 : 0, 1 - Math.exp(-dt * 2));
    }
  }
  /** Verser dans le moule. La pâte reste à plat dans le saladier : elle n'atteint la lèvre qu'une fois le saladier assez
   *  penché (d'autant plus qu'il se vide), puis déborde en un ruban qui s'affine, s'empile dans le moule et s'y étale.
   *  Quand on relève le saladier, le filet se rompt et quelques gouttes se détachent de la lèvre. */
  updatePour(dt) {
    if (this.drag?.kind !== 'tilt') this.tiltB = lerp(this.tiltB, 0, 1 - Math.exp(-dt * (this.mould >= 1 ? 2.6 : 3.2)));
    const F = bowlFrame(this.tiltB); const vol = 1 - this.mould; const th = lerp(0.22, 0.4, 1 - vol);
    const want = this.mould < 1 ? clamp((F.a - th) / 0.11, 0, 1) : 0; this.pourK = lerp(this.pourK, want, 1 - Math.exp(-dt * (want > this.pourK ? 6 : 9)));
    const lv = mouldLevel(this.mould); const k = this.pourK;
    if (k > 0.04 && this.mould < 1) {
      this.mould = Math.min(1, this.mould + k * dt * 0.21); this.pourPeak = Math.max(this.pourPeak, k);
      const E = this.streamPts(F, k).at(-1); this.impact = E;
      // glouglou : de petites bulles sourdes, de plus en plus aiguës à mesure que le moule se remplit
      this.gluT -= dt; if (this.gluT <= 0) { audio.thock(rand(110, 170) * (1 + this.mould * 0.5), 0.035 + 0.06 * k, 0, 0.07); this.gluT = rand(0.08, 0.2) / (0.5 + k); }
      if (Math.random() < dt * 6) audio.hiss({ f: 420 + this.mould * 200, q: 0.8, a: 0.025 * k, dec: 0.2, type: 'lowpass' });
      // le ruban se plie en tombant : des plis à la surface, qui se lissent ensuite ; des ronds autour de l'impact
      this.foldT -= dt; if (this.foldT <= 0) { this.folds.push({ x: E[0] + rand(-5, 5) * (0.4 + this.mould), dy: rand(-1.5, 1.5), t: G.t, w: rand(4, 8) * (0.6 + k * 0.5), r: rand(-0.3, 0.3) }); this.foldT = 0.07; }
      this.ringT -= dt; if (this.ringT <= 0) { this.rings.push({ x: E[0], t: G.t, a: 0.5 }); this.ringT = 0.22; }
      const ms = Math.floor(this.mould * 5); if (ms > this.mStep && ms < 5) { this.mStep = ms; audio.note(audio.snap(4 + ms * 2), { kind: 'kalimba', vel: 0.16, pan: 0.3 }); haptic('tick'); }
      if (this.mould >= 1) { audio.arp([9, 12, 14].map((d) => audio.snap(d)), { kind: 'kalimba', vel: 0.24, gap: 0.09 }); haptic('soft'); this.mStep = 5; }
    }
    // le filet se rompt : trois gouttes perlent à la lèvre puis tombent
    if (k < 0.12 && this.pourPeak > 0.35) { this.pourPeak = 0; for (let j = 0; j < 3; j++) this.beads.push({ t0: G.t + 0.08 + j * rand(0.35, 0.5), st: 'wait', g: 0, x: 0, y: 0, vy: 0, s: 1 - j * 0.2 }); }
    for (const b of this.beads) {
      if (b.st === 'wait' && G.t >= b.t0) b.st = 'grow';
      if (b.st === 'grow') { b.g = Math.min(1, b.g + dt / 0.32); b.x = F.lip[0] + 1.5; b.y = F.lip[1] + 2 + b.g * 3; if (b.g >= 1) { b.st = 'fall'; b.vy = 20; } }
      else if (b.st === 'fall') { b.vy += 1100 * dt; b.y += b.vy * dt; if (b.y >= lv) { b.st = 'done'; this.rings.push({ x: b.x, t: G.t, a: 0.7 }); this.folds.push({ x: b.x, dy: 0, t: G.t, w: 3, r: 0 }); audio.thock(rand(420, 520) * b.s, 0.09, 0, 0.05); audio.note(audio.snap(11 + Math.round(b.s * 3)), { kind: 'glass', vel: 0.06, pan: 0.3 }); } }
    }
    this.beads = this.beads.filter((b) => b.st !== 'done'); this.rings = this.rings.filter((r) => G.t - r.t < 0.9); this.folds = this.folds.filter((f) => G.t - f.t < 2.6).slice(-60);
  }
  /** Le filet de pâte : il passe par-dessus la lèvre puis tombe en parabole jusqu'à la surface du moule. */
  streamPts(F, k) {
    const [lx, ly] = F.lip; const lv = mouldLevel(this.mould); const v0 = 14 + 30 * k; const g = 1100; const T = Math.sqrt((2 * Math.max(4, lv - ly)) / g); const pts = [[lx - 9, ly + 1.2], [lx - 3, ly - 0.6]];
    for (let i = 0; i <= 12; i++) { const u = i / 12, tt = u * T; const wob = Math.sin(G.t * 7.5 - u * 8) * 1.6 * u * (0.5 + k); pts.push([lx + 1.5 + v0 * tt + wob, ly + 0.8 + 0.5 * g * tt * tt]); }
    return pts;
  }
  potLip() { const P = this.pot; const c = Math.cos(P.tilt), s = Math.sin(P.tilt); const lx = 17, ly = -44; return { x: P.x + lx * c - ly * s, y: P.y + lx * s + ly * c }; }
  plateAt() { const k = this.step === 'given' ? 1 : this.offerK; return { x: lerp(194, 224, easeInOut(k)), y: lerp(610, 602, k) }; } // devant lui, portée à deux mains
  down(p) {
    const E = this.eggs[this.ei];
    if (this.view === 'oven') { this.skip = true; this.aroma.push({ x: 296 + rand(-24, 24), y: 548, t0: G.t, ph: rand(TAU), h: rand(30, 44) }); audio.hiss({ f: 900, q: 0.6, a: 0.03, dec: 0.12, type: 'lowpass' }); haptic('tick'); return; } // une bouffée de gâteau
    if (this.step === 'egg' && E.st === 'rest' && dist(p.x, p.y, E.x, E.y - 8) < 46) { this.drag = { kind: 'egg', ox: E.x - p.x, oy: E.y - p.y }; E.st = 'held'; audio.thock(300, 0.06); haptic('tick'); }
    else if (this.step === 'open' && dist(p.x, p.y, E.x, E.y) < 80) { this.drag = { kind: 'open', x0: p.x, o0: E.open }; }
    else if (this.step === 'pour' && this.pot && dist(p.x, p.y, this.pot.x, this.pot.y - 22) < 70) { this.drag = { kind: 'pot', x0: p.x, y0: p.y, t0: this.pot.tilt }; audio.thock(240, 0.08); haptic('tick'); }
    else if (this.step === 'whisk') { this.drag = { kind: 'whisk' }; this.lastAng = null; this.lastUV = null; this.move(p); }
    else if (this.step === 'mould' && this.mould < 1) { this.drag = { kind: 'tilt', y0: p.y, x0: p.x, t0: this.tiltB }; }
    else if (this.step === 'cream') { this.drag = { kind: 'cream', lx: null, ly: null }; this.move(p); }
    else if (this.step === 'berries' && dist(p.x, p.y, 72, 584) < 60) { this.berry = { x: p.x, y: p.y }; this.drag = { kind: 'berry' }; audio.hiss({ f: 1500, q: 1, a: 0.03, dec: 0.05 }); haptic('tick'); }
    else if (this.step === 'cut' && this.knife && dist(p.x, p.y, CAKE.x, CAKE.top) < 70) { this.drag = { kind: 'cut', x0: p.x, y0: p.y }; this.knife.on = true; this.knife.x = p.x; this.knife.y = p.y; audio.hiss({ f: 6000, q: 3, a: 0.03, dec: 0.04 }); }
    else if (this.step === 'knock' && p.x > 200 && p.x < 340 && p.y > 470 && p.y < 720 && G.t - this.knockT > 0.4) { this.knockT = G.t; this.knocks++; audio.thock(150, 0.32, 0.06); audio.thock(140, 0.3, 0.26); haptic('soft'); setTimeout(() => haptic('soft'), 200); this.doorShake = G.t; }
    else if (this.step === 'offer' && dist(p.x, p.y, this.plateAt().x, this.plateAt().y) < 70) { this.drag = { kind: 'offer', x0: p.x, k0: this.offerK }; }
  }
  move(p) {
    const d = this.drag; if (!d) return; G.idle = 0; const E = this.eggs[this.ei];
    if (d.kind === 'egg') {
      let x = p.x + d.ox, y = p.y + d.oy; const over = Math.abs(x - BOWL.x) < BOWL.rx + 6; const lim = BOWL.rim - 17;
      /* on le cogne d'en haut, ou on l'amène vite contre le bord, de côté */
      /* chaque fois que l'œuf arrive contre le bord (d'en haut ou de côté, vite ou doucement), il se fêle : le geste montré suffit */
      const atRim = over && y > lim; const arrive = atRim && !d.atRim; d.atRim = atRim;
      if (atRim) { if (arrive && G.t - (this.crackT || 0) > 0.22) { this.crackT = G.t; E.cracks++; audio.thock(520, 0.16); audio.hiss({ f: 3800, q: 2, a: 0.14, dec: 0.025 }); haptic(E.cracks >= 2 ? 'strong' : 'tick');
          for (let i = 0; i < 4; i++) this.drops.push({ x, y: lim + 14, vx: rand(-60, 60), vy: rand(-120, -40), c: '#eadcc6', life: 0.5 }); E.bump = G.t; } y = lim; }
      E.x = clamp(x, 30, 370); E.y = Math.min(y, COUNTER - 18 + 18); E.rot = clamp((p.vx || 0) * 0.0006, -0.3, 0.3); d.over = over;
    } else if (d.kind === 'open') { E.open = clamp(d.o0 + Math.abs(p.x - d.x0) / 60, 0, 1); if (Math.random() < 0.3) audio.hiss({ f: 2600, q: 3, a: 0.03, dec: 0.02 });
      if (E.open >= 1 && E.st !== 'gone') { E.st = 'gone'; E.side = 1; this.fallers.push({ x: BOWL.x + rand(-16, 16), y: E.y + 4, vy: 0, ty: BOWL.rim + 6 + rand(-2, 4), st: 0.6 }); audio.hiss({ f: 1800, q: 1, a: 0.06, dec: 0.08 }); } }
    else if (d.kind === 'pot') { this.pot.tilt = clamp(d.t0 + (Math.abs(p.x - d.x0) + Math.abs(p.y - d.y0)) * 0.75 / 90, 0, 1.6); } // le pot se penche dès qu'on l'emmène, quel que soit le sens
    else if (d.kind === 'whisk') {
      const u = (p.x - BOWL.x) / 74, v = (p.y - (BOWL.rim + 14)) / 36; const r = Math.hypot(u, v); const k = r > 1 ? 1 / r : 1; const wx = BOWL.x + u * k * 58, wy = BOWL.rim + 7 + v * k * 12; this.wh.x = wx; this.wh.y = wy;
      /* le chemin parcouru compte aussi : des allers-retours fouettent tout autant que des ronds */
      const tr = this.lastUV ? Math.hypot(u * k - this.lastUV[0], v * k - this.lastUV[1]) : 0; this.lastUV = [u * k, v * k];
      const ang = Math.atan2(v, u); if (this.lastAng !== null && r > 0.15) { let da = ang - this.lastAng; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const dtt = Math.max(1 / 120, G.dt || 1 / 60); const sp = Math.abs(da) / dtt; this.speed = lerp(this.speed, sp, 0.3);
        this.mix = Math.min(1, this.mix + Math.max(Math.abs(da) / (TAU * 7), tr / 20)); this.turns += Math.max(Math.abs(da), tr);
        if (this.turns > TAU) { this.turns -= TAU; this.turnN = (this.turnN || 0) + 1; const MEL = [4, 7, 9, 7, 9, 12, 11, 14]; audio.note(audio.snap(MEL[(this.turnN - 1) % MEL.length]), { kind: 'kalimba', vel: 0.24 }); haptic('tick'); }
        if (G.t - (this.swT || 0) > 0.07) { this.swT = G.t; audio.hiss({ f: 1200 + Math.min(12, sp) * 260, q: 2.4, a: 0.02 + Math.min(12, sp) * 0.003, dec: 0.06 }); }
        if (sp > 9 && Math.random() < 0.35) this.drops.push({ x: wx + rand(-10, 10), y: wy - 4, vx: rand(-80, 80), vy: rand(-200, -90), c: lerp(0, 1, this.mix) > 0.5 ? '#e8c38a' : '#f3e5c8', life: 0.7 }); }
      this.lastAng = ang; this.wh.on = true;
    } else if (d.kind === 'tilt') { this.tiltB = clamp(d.t0 + ((p.y - d.y0) + (p.x - d.x0) * 0.5) / 120, 0, 1.1); }
    else if (d.kind === 'cream') {
      const inside = ((p.x - CAKE.x) / (CAKE.rx - 10)) ** 2 + ((p.y - CAKE.top) / (CAKE.ry - 3)) ** 2 < 1; this.bag = { x: p.x, y: p.y };
      if (inside && (d.lx === null || dist(p.x, p.y, d.lx, d.ly) > 9) && this.dollops.length < 64) { d.lx = p.x; d.ly = p.y; this.dollops.push({ x: p.x, y: p.y, r: rand(5.5, 7.5), k: 0, s: this.dollops.length }); audio.hiss({ f: 700, q: 0.8, a: 0.05, dec: 0.06, type: 'lowpass' }); if (this.dollops.length % 5 === 0) { audio.note(audio.snap(7 + (this.dollops.length / 5) % 8), { kind: 'keys', vel: 0.18 }); haptic('tick'); } }
    } else if (d.kind === 'berry') { this.berry.x = p.x; this.berry.y = p.y; }
    else if (d.kind === 'cut') { if (!this.knife) return; this.knife.x = p.x; this.knife.y = p.y; if (Math.random() < 0.4) audio.hiss({ f: 2400, q: 1.4, a: 0.025, dec: 0.03 }); }
    else if (d.kind === 'offer') { this.offerK = clamp(d.k0 + (p.x - d.x0) / 60, 0, 1); }
  }
  up(p) {
    const d = this.drag; if (!d) return; const E = this.eggs[this.ei];
    if (d.kind === 'egg' && E.cracks < 2) { E.st = 'rest'; E.x = lerp(E.x, 300 + this.ei * 34, 0.0); this.eggBack = true; const R = { x: 300 + this.ei * 34, y: 586 }; const ex = E.x, ey = E.y; const t0 = G.t; const back = () => { const u = clamp((G.t - t0) / 0.4, 0, 1); E.x = lerp(ex, R.x, easeOut(u)); E.y = lerp(ey, R.y, easeOut(u)) - Math.sin(u * PI) * 14; E.rot = 0; if (u < 1 && E.st === 'rest') requestAnimationFrame(back); }; back(); }
    if (d.kind === 'whisk') this.wh.on = false;
    if (d.kind === 'berry') { const b = this.berry; const inside = ((b.x - CAKE.x) / (CAKE.rx - 6)) ** 2 + ((b.y - CAKE.top) / (CAKE.ry + 6)) ** 2 < 1;
      if (inside) { this.berries.push({ x: b.x, y: Math.min(b.y, CAKE.top + CAKE.ry - 8), k: 0, r: rand(-0.4, 0.4) }); this.berry = null; audio.thock(180, 0.12); audio.note(audio.snap(9 + this.berries.length * 2), { kind: 'kalimba', vel: 0.28 }); haptic('soft'); burst(G.P, b.x, b.y - 6, { n: 10, speed: 40, hues: [352, 10, 44], life: 1, k: 4, s: 2.4, grav: 10 }); } }
    if (d.kind === 'cut') { const dx = p.x - d.x0, dy = p.y - d.y0; if (Math.hypot(dx, dy) > 26 && this.cuts.length < 2) { let a = Math.atan2(dy / CAKE.ry, dx / CAKE.rx);
        if (this.cuts.length === 1) { let da = a - this.cuts[0]; while (da > PI) da -= TAU; while (da < -PI) da += TAU; if (Math.abs(da) < 0.45 || Math.abs(da) > 1.4) a = this.cuts[0] + (da >= 0 ? 0.75 : -0.75); }
        this.cuts.push(a); audio.hiss({ f: 1800, f2: 600, q: 1, a: 0.06, dec: 0.12 }); audio.thock(220, 0.1, 0.1); haptic('soft'); if (this.cuts.length >= 2) this.step = null; } if (this.knife) this.knife.on = false; }
    if (d.kind === 'offer' && this.offerK < 0.6) { const k0 = this.offerK; const t0 = G.t; const back = () => { const u = clamp((G.t - t0) / 0.4, 0, 1); if (this.step !== 'offer') return; this.offerK = lerp(k0, 0, easeOut(u)); if (u < 1) requestAnimationFrame(back); }; back(); }
    if (d.kind === 'offer' && this.offerK >= 0.6) this.offerK = 1;
    this.drag = null;
  }
  // ---------- dessin ----------
  drawBowlContents(ctx, x, rim) {
    // ce qu'il y a dedans : du blanc et des jaunes, du sucre, de la farine, puis une pâte lisse et dorée
    const amount = clamp(this.yolks.length * 0.18 + this.sugar * 0.25 + this.flour * 0.35, 0, 1); if (amount < 0.02) return; const ly = rim + 12 - amount * 6; const m = this.mix;
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, rim + 3, BOWL.rx - 7, BOWL.ry - 4, 0, 0, TAU); ctx.clip();
    ellFill(ctx, x, ly, BOWL.rx - 8, BOWL.ry - 4, '#f2e6cf', 0.9 * (1 - m)); ellFill(ctx, x, ly, BOWL.rx - 8, BOWL.ry - 4, '#e6bf86', m);
    if (m < 1) { for (const y of this.yolks) yolk(ctx, y.x + (x - BOWL.x), y.y - (BOWL.rim - rim), 1, 1 - m);
      if (this.sugar > 0) { ctx.globalAlpha = (1 - m) * 0.9; ctx.fillStyle = '#fbf6ec'; ctx.beginPath(); ctx.ellipse(x - 26, ly - 1, 22 * this.sugar, 6 * this.sugar, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; for (let i = 0; i < 12 * this.sugar; i++) ctx.fillRect(x - 40 + ((i * 11) % 30), ly - 4 + ((i * 7) % 6), 1.3, 1.3); }
      if (this.flour > 0) { ctx.globalAlpha = (1 - m) * 0.95; ctx.fillStyle = '#f7f2ea'; ctx.beginPath(); ctx.ellipse(x - 6, ly - 3 * this.flour, 30 * this.flour, 9 * this.flour, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1; }
    // tourbillons du fouet
    if (m > 0.02) { let d = ''; for (let i = 0; i < 3; i++) { const a0 = this.spin * 0.6 + (i * TAU) / 3; for (let j = 0; j <= 10; j++) { const u = j / 10; const a = a0 + u * 2.4; const r = 8 + u * 46; d += (j ? 'L' : 'M') + N(x + Math.cos(a) * r) + ' ' + N(ly + Math.sin(a) * r * 0.25) + ' '; } } stroke(ctx, d, { w: 0.9, color: '#b0854e', a: 0.45 * Math.min(1, m * 2), double: false, halo: 0 });
      // grumeaux qui disparaissent
      if (m < 0.9) { ctx.fillStyle = '#f7efe0'; for (let i = 0; i < 10; i++) { const a = i * 2.3 + this.spin * 0.3, r = 10 + ((i * 13) % 44); ctx.globalAlpha = 0.8 * (1 - m / 0.9); ctx.beginPath(); ctx.arc(x + Math.cos(a) * r, ly + Math.sin(a) * r * 0.25, 2.4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
      ctx.globalAlpha = 0.35 * m; ctx.fillStyle = '#fff3d8'; ctx.beginPath(); ctx.ellipse(x - 20, ly - 3, 22, 3, -0.1, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.restore();
  }
  drawDrops(ctx) { for (const d of this.drops) { if (d.c === 'puff') { ctx.globalAlpha = 0.35 * (d.life / 0.9); ctx.fillStyle = '#f7f2ea'; ctx.beginPath(); ctx.arc(d.x, d.y, d.r * (1.6 - d.life), 0, TAU); ctx.fill(); continue; } ctx.globalAlpha = Math.min(1, d.life * 2.5); ctx.fillStyle = d.c; ctx.beginPath(); ctx.arc(d.x, d.y, 2.2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    for (const f of this.flakes) { ctx.globalAlpha = 0.9; ctx.fillStyle = f.kind === 'sucre' ? '#ffffff' : '#f3eee6'; if (f.kind === 'sucre') ctx.fillRect(f.x, f.y, 1.6, 1.6); else { ctx.beginPath(); ctx.arc(f.x, f.y, 2.6, 0, TAU); ctx.fill(); } } ctx.globalAlpha = 1; }
  drawCounter(ctx) {
    const t = G.t; kitchenClose(ctx, t, 0);
    // torchon et œufs
    obj(ctx, 'M276 606 Q300 596 360 600 L364 612 L272 614 Z', { w: 1.2, seed: 455, fill: '#2c2a52', wash: 'rose', wa: 0.4 }); stroke(ctx, 'M286 606 L352 604 M290 610 L356 608', { w: 0.8, color: '#e27f86', a: 0.5, double: false, halo: 0 });
    const E = this.eggs[this.ei]; const holding = this.drag?.kind === 'egg'; const opening = this.step === 'open' || E.st === 'gone';
    for (const e of this.eggs) if (e !== E || (!holding && !opening && e.st !== 'toOpen')) if (e.a > 0.02 && e.st !== 'gone') egg(ctx, e.x, e.y - 19, e.rot, { cracks: e.cracks, open: e.open, a: e.a });
    // pot
    if (this.pot && this.pot.lift < 0.3) pot(ctx, this.pot.x, this.pot.y, this.pot.tilt, this.pot.kind, this.pot.fill);
    const tb = this.tiltB; const F = bowlFrame(tb); const bx = F.bx, brim = F.brim; const level = this.mix >= 1 && (this.step === 'mould' || this.mould > 0);
    if (this.step === 'mould' || this.mould > 0) this.drawMould(ctx);
    ctx.save(); if (tb > 0.001) { ctx.translate(F.px, F.py); ctx.rotate(F.a); ctx.translate(-F.px, -F.py); }
    bowlBack(ctx, bx, brim); if (level) this.drawBatter(ctx, F); else this.drawBowlContents(ctx, bx, brim);
    if (this.whK > 0.02 || this.wh.on) { const ang = clamp((this.wh.x - BOWL.x) / 300, -0.25, 0.25) + 0.3; whisk(ctx, this.wh.x, this.wh.y + (1 - this.whK) * 60, ang, this.spin * 3); }
    bowlLip(ctx, bx, brim); ctx.restore();
    // la pâte qui déborde par la lèvre et tombe dans le moule (par-dessus le bord, jamais à travers la paroi)
    if (this.pourK > 0.03) { const k = this.pourK; ribbon(ctx, this.streamPts(F, k), 4 + 8 * k, 1.6 + 2.6 * k, Math.min(1, k * 4)); }
    for (const b of this.beads) { if (b.st === 'wait') continue; const r = 2.6 * b.s * (b.st === 'grow' ? 0.5 + b.g * 0.5 : 1); const sy = b.st === 'fall' ? Math.min(1.8, 1 + b.vy / 900) : 1 + b.g * 0.3;
      ctx.fillStyle = '#e6bf86'; ctx.beginPath(); ctx.ellipse(b.x, b.y, r / Math.sqrt(sy), r * sy, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,243,218,0.7)'; ctx.beginPath(); ctx.arc(b.x - r * 0.3, b.y - r * 0.3, r * 0.3, 0, TAU); ctx.fill();
      if (b.st === 'grow') { ctx.strokeStyle = '#e6bf86'; ctx.lineWidth = 1.6 * b.s; ctx.beginPath(); ctx.moveTo(F.lip[0] - 1, F.lip[1]); ctx.lineTo(b.x, b.y - r); ctx.stroke(); } }
    this.drawDrops(ctx);
    // les mains
    const P = this.pot; if (P && P.lift >= 0.3) pot(ctx, P.x, P.y, P.tilt, P.kind, P.fill);
    if (P && (P.lift > 0.02 || this.drag?.kind === 'pot')) { const c = Math.cos(P.tilt), s = Math.sin(P.tilt); const gx = P.x + (-17) * c - (-24) * s, gy = P.y + (-17) * s + (-24) * c; reach(ctx, gx - 4, gy, { side: -1, pose: 'grip', k: Math.max(P.lift, 0.6), seed: 460 }); }
    if (holding) { egg(ctx, E.x, E.y - 19, E.rot, { cracks: E.cracks }); reach(ctx, E.x + 8, E.y - 10, { side: 1, pose: 'hold', hand: 18, seed: 462 }); }
    if (E.st === 'toOpen' || (this.step === 'open' && E.st !== 'gone')) { const o = E.open; egg(ctx, E.x, E.y, E.rot, { cracks: 2, open: o }); reach(ctx, E.x - 18 - o * 16, E.y + 6, { side: -1, pose: 'hold', hand: 17, seed: 463 }); reach(ctx, E.x + 18 + o * 16, E.y + 6, { side: 1, pose: 'hold', hand: 17, seed: 464 }); }
    if (E.st === 'gone' && E.a > 0.02 && this.step === 'open') { egg(ctx, E.x, E.y, E.rot, { cracks: 2, open: 1, a: E.a }); reach(ctx, E.x - 34, E.y + 6, { side: -1, pose: 'hold', hand: 17, seed: 463, k: E.a }); reach(ctx, E.x + 34, E.y + 6, { side: 1, pose: 'hold', hand: 17, seed: 464, k: E.a }); }
    for (const f of this.fallers) yolk(ctx, f.x, f.y, f.st * 0.6);
    if (this.whK > 0.05) { const ang = clamp((this.wh.x - BOWL.x) / 300, -0.25, 0.25) + 0.3; const hx = this.wh.x + Math.sin(ang) * 86, hy = this.wh.y + (1 - this.whK) * 60 - Math.cos(ang) * 86; reach(ctx, hx + 2, hy + 6, { side: 1, pose: 'grip', k: this.whK, seed: 466 }); }
    if (this.step === 'mould' && (this.tiltB > 0.02 || this.drag?.kind === 'tilt')) { const k = Math.min(1, 0.4 + this.tiltB * 2); const g = F.R(bx - BOWL.rx + 8, brim + 4); reach(ctx, g[0] - 2, g[1] + 6, { side: -1, pose: 'hold', seed: 467, k }); }
  }
  drawMould(ctx) {
    const { x, y, rx, ry } = MOULD; const m = this.mould; const rim = y - 18;
    obj(ctx, `M${x - rx} ${rim} L${x - 46} ${y} Q${x} ${y + 6} ${x + 46} ${y} L${x + rx} ${rim} Z`, { w: 1.4, seed: 480, fill: '#5a5a7a', wash: 'or', wa: 0.2 });
    ellFill(ctx, x, rim, rx, ry, '#3b3a5c'); ellFill(ctx, x, rim + 2.5, rx - 4, ry - 3, '#2f2e50');
    const lv = mouldLevel(m); const t = G.t;
    if (m > 0.002) {
      ctx.save(); ctx.beginPath(); ctx.ellipse(x, rim, rx - 1.5, ry - 1, 0, 0, TAU); ctx.clip();
      // la flaque naît sous le filet et s'étale jusqu'aux bords ; le niveau monte
      const sp = Math.min(1, 0.22 + m * 3); const ix = this.impact ? this.impact[0] : x; const cx = lerp(ix, x, smooth(0, 0.45, m)); const prx = lerp(40, 48, m) * sp;
      ellFill(ctx, cx, lv, prx, prx * 0.22, '#d9ad72'); ellFill(ctx, cx - 1, lv - 0.8, prx - 2, prx * 0.2, '#e6bf86');
      ctx.globalAlpha = 0.4; ctx.fillStyle = '#fff1d6'; ctx.beginPath(); ctx.ellipse(cx - prx * 0.35, lv - prx * 0.08, prx * 0.32, prx * 0.045, -0.05, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      // plis du ruban : ils s'affaissent et la surface se lisse
      for (const f of this.folds) { const age = (t - f.t) / 2.6; const a = 0.55 * (1 - age) * (1 - age); if (a < 0.02) continue; const fy = lv + f.dy, w = f.w * (1 + age * 0.8);
        ctx.strokeStyle = '#b98a50'; ctx.globalAlpha = a; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(f.x - w, fy + f.r * w * 0.3); ctx.quadraticCurveTo(f.x, fy - 2.6 * (1 - age), f.x + w, fy - f.r * w * 0.3); ctx.stroke();
        ctx.strokeStyle = '#fff0d0'; ctx.globalAlpha = a * 0.6; ctx.beginPath(); ctx.moveTo(f.x - w * 0.7, fy - 1); ctx.quadraticCurveTo(f.x, fy - 3 * (1 - age), f.x + w * 0.5, fy - 1.2); ctx.stroke(); }
      // ronds concentriques autour du point d'impact
      for (const r of this.rings) { const age = (t - r.t) / 0.9; const R = 2 + easeOut(age) * 20; ctx.globalAlpha = r.a * (1 - age); ctx.strokeStyle = '#fff0d0'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(r.x, lv, R, R * 0.24, 0, 0, TAU); ctx.stroke(); }
      ctx.globalAlpha = 1;
      // le ruban qui s'empile un instant avant de s'étaler
      if (this.pourK > 0.05 && this.impact) { const k = this.pourK; const [ex] = this.impact; for (let j = 0; j < 3; j++) { const ox = Math.sin(t * 5.5 + j * 2.1) * 3 * k, w = (7 - j * 2) * (0.5 + k * 0.6); ellFill(ctx, ex + ox, lv - 0.6 - j * 1.4 * k, w, w * 0.32, j % 2 ? '#e6bf86' : '#efcd96', 0.95);
        stroke(ctx, ellP(ex + ox, lv - 0.6 - j * 1.4 * k, w, w * 0.32, PI * 0.05, PI * 0.95, 8), { w: 0.7, color: '#b98a50', a: 0.5, double: false, halo: 0 }); } }
      ctx.restore();
    }
    stroke(ctx, ellP(x, rim, rx, ry), { w: 1.3, seed: 481 });
  }
  /** La pâte dans le saladier penché : sa surface reste horizontale (c'est un liquide). Elle glisse vers la lèvre quand
   *  on penche, ne l'atteint qu'au-delà d'un certain angle, et baisse à mesure qu'elle s'écoule. Dessinée dans le repère
   *  du saladier, découpée par l'ouverture, mais la surface est tracée dans celui du monde. */
  drawBatter(ctx, F) {
    const vol = 1 - this.mould; const { bx, brim, a, px, py } = F; const th = lerp(0.22, 0.46, 1 - vol); const e = smooth(0, th, a);
    ctx.save(); ctx.beginPath(); ctx.ellipse(bx, brim + 2.5, BOWL.rx - 5, BOWL.ry - 3.5, 0, 0, TAU); ctx.clip();
    // un voile de pâte reste accroché aux parois quand le saladier se vide
    if (vol < 0.98) { const fa = 0.22 * (1 - vol * 0.7); ellFill(ctx, bx, brim + 4, BOWL.rx - 7, BOWL.ry - 5, '#d8ad70', fa);
      let d = ''; for (let i = 0; i < 7; i++) { const u = (i + 0.5) / 7; const x0 = bx - BOWL.rx + 14 + u * (BOWL.rx * 2 - 28); const y0 = brim - Math.sqrt(Math.max(0, 1 - ((x0 - bx) / BOWL.rx) ** 2)) * (BOWL.ry - 5) + 2; d += `M${N(x0)} ${N(y0)} L${N(x0 + 1)} ${N(y0 + 5 + (i % 3) * 3)} `; } stroke(ctx, d, { w: 1.6, color: '#d8ad70', a: 0.45 * (1 - vol), double: false, halo: 0 }); }
    // retour au repère du monde pour une surface bien horizontale
    ctx.translate(px, py); ctx.rotate(-a); ctx.translate(-px, -py);
    const rest = brim + 9 + (1 - vol) * 26; const rx0 = (BOWL.rx - 8) * (0.6 + 0.4 * vol); const rxl = rx0 * lerp(1, 0.78 + 0.22 * vol, e);
    const Ys = lerp(rest, F.lip[1] + 1.2, e); const cx = lerp(bx, F.lip[0] - rxl * 0.96, e); const ryl = rxl * 0.24;
    if (vol > 0.03) {
      ellFill(ctx, cx, Ys + 1, rxl, ryl, '#c48a48'); ellFill(ctx, cx, Ys, rxl - 1.5, ryl - 1, '#e8b874');
      const sg = ctx.createLinearGradient(cx - rxl, 0, cx + rxl, 0); sg.addColorStop(0, 'rgba(255,236,196,0.35)'); sg.addColorStop(0.6, 'rgba(255,236,196,0)'); sg.addColorStop(1, 'rgba(120,70,30,0.18)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(cx, Ys, rxl - 1.5, ryl - 1, 0, 0, TAU); ctx.fill();
      stroke(ctx, ellP(cx, Ys, rxl - 0.5, ryl - 0.4, 0, TAU, 30), { w: 0.9, color: '#9a6434', a: 0.5, double: false, halo: 0 });
      // le reflet de la fenêtre, et quelques rides qui filent vers la lèvre quand ça coule
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff3d8'; ctx.beginPath(); ctx.ellipse(cx - rxl * 0.35, Ys - ryl * 0.35, rxl * 0.3, ryl * 0.16, -0.05, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      if (this.pourK > 0.05) { let d = ''; for (let i = 0; i < 4; i++) { const u = ((G.t * 0.9 + i / 4) % 1); const ax = lerp(cx - rxl * 0.6, F.lip[0] - 6, u), w = lerp(10, 4, u); d += `M${N(ax - 2)} ${N(Ys - w)} Q${N(ax + 2)} ${N(Ys)} ${N(ax - 2)} ${N(Ys + w * 0.6)} `; } stroke(ctx, d, { w: 0.8, color: '#b98a50', a: 0.35 * this.pourK, double: false, halo: 0 }); }
      else if (e < 0.6) { // au repos : les traces du fouet s'estompent doucement
        let d = ''; for (let i = 0; i < 2; i++) { const a0 = this.spin * 0.2 + i * PI; for (let j = 0; j <= 8; j++) { const u = j / 8; const an = a0 + u * 2.2; const r = 8 + u * rxl * 0.7; d += (j ? 'L' : 'M') + N(cx + Math.cos(an) * r) + ' ' + N(Ys + Math.sin(an) * r * 0.24) + ' '; } } stroke(ctx, d, { w: 0.8, color: '#b0854e', a: 0.28 * (1 - e) * vol, double: false, halo: 0 }); }
    }
    ctx.restore();
  }
  drawOven(ctx) {
    const v = view(); const t = G.t; const X0 = v.x0 - 20, X1 = v.x1 + 20;
    const wg = ctx.createLinearGradient(0, v.y0, 0, FL); wg.addColorStop(0, '#171a44'); wg.addColorStop(1, '#211f50'); ctx.fillStyle = wg; ctx.fillRect(X0, v.y0 - 10, X1 - X0, FL - v.y0 + 10); wash(ctx, rect(X0, v.y0, X1, FL), 'peche', 0.08);
    floor(ctx, FL);
    // le plan de travail au-dessus du four, une plante, le torchon pendu
    obj(ctx, `M150 512 L${N(X1)} 512 L${N(X1)} 526 L150 526 Z`, { w: 1.4, seed: 490, fill: '#3a2c48', wash: 'or', wa: 0.3 });
    fill(ctx, `M150 526 L${N(X1)} 526 L${N(X1)} ${FL} L150 ${FL} Z`, '#1c1a42', 1, 491, 0.6); stroke(ctx, `M150 526 L150 ${FL}`, { w: 1.3, seed: 492 });
    plant(ctx, 196, 490, 0.8, Math.sin(t * 0.7) * 0.05); obj(ctx, 'M340 470 Q352 474 364 470 L366 512 L338 512 Z', { w: 1.2, seed: 493, fill: '#2a2444', wash: 'ciel', wa: 0.4 });
    // le four : porte vitrée, la lumière orange, le gâteau qui monte
    const ox0 = 232, ox1 = 384, oy0 = 540, oy1 = 690; obj(ctx, rect(ox0, oy0, ox1, oy1), { w: 1.5, seed: 494, fill: '#25234a' });
    stroke(ctx, `M${ox0 + 14} ${oy0 + 16} L${ox1 - 14} ${oy0 + 16}`, { w: 2.2, seed: 495 }); for (const kx of [262, 300, 338]) stroke(ctx, ellP(kx, oy0 - 14 + 0, 7, 7), { w: 1.1, a: 0.8, seed: kx });
    const timer = clamp(1 - (t - this.ovenT) / 9, 0, 1); stroke(ctx, `M300 526 L${N(300 + Math.cos(-PI / 2 + timer * TAU) * 6)} ${N(526 + Math.sin(-PI / 2 + timer * TAU) * 6)}`, { w: 1, double: false });
    const gx0 = ox0 + 16, gx1 = ox1 - 16, gy0 = oy0 + 34, gy1 = oy1 - 22; const og = ctx.createLinearGradient(0, gy0, 0, gy1); og.addColorStop(0, '#ffb35a'); og.addColorStop(1, '#c4552a'); ctx.globalAlpha = 0.86; ctx.fillStyle = og; ctx.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0); ctx.globalAlpha = 1;
    ctx.save(); ctx.beginPath(); ctx.rect(gx0, gy0, gx1 - gx0, gy1 - gy0); ctx.clip();
    stroke(ctx, `M${gx0} ${gy1 - 22} L${gx1} ${gy1 - 22}`, { w: 1, color: '#6a2a1a', a: 0.6, double: false, halo: 0 });
    const cx = (gx0 + gx1) / 2, by = gy1 - 24; ctx.fillStyle = '#5a4a5a'; ctx.fillRect(cx - 40, by - 14, 80, 14); const dome = 4 + this.rise * 20; ctx.fillStyle = '#a8662e'; ctx.beginPath(); ctx.moveTo(cx - 38, by - 14); ctx.quadraticCurveTo(cx, by - 14 - dome * 2, cx + 38, by - 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,150,0.35)'; ctx.beginPath(); ctx.ellipse(cx - 8, by - 16 - dome * 0.7, 14, 3, -0.1, 0, TAU); ctx.fill(); ctx.restore();
    stroke(ctx, rect(gx0, gy0, gx1, gy1), { w: 1.3, seed: 496 });
    // odeur : des volutes qui s'échappent et glissent vers lui
    for (const a of this.aroma) { const u = (t - a.t0) / 6; const x = lerp(a.x, this.hero.x + 20, easeInOut(u)) + Math.sin(u * 7 + a.ph) * 10, y = lerp(a.y, this.hero.head().y - 10, easeInOut(u)) - Math.sin(u * PI) * 40; let d = `M${N(x)} ${N(y)}`; for (let j = 1; j < 5; j++) d += ` L${N(x - j * 6 + Math.sin(u * 9 + j + a.ph) * 4)} ${N(y + Math.cos(j * 1.3 + a.ph) * 3)}`; stroke(ctx, d, { w: 1, color: hsl(a.h, 80, 1), a: 0.5 * Math.sin(u * PI), double: false, halo: 0.6 }); }
    // lui, assis par terre, les genoux contre lui
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; ctx.beginPath(); ctx.ellipse(this.hero.x + 10, FL + 2, 40, 6, 0, 0, TAU); ctx.fill(); this.hero.draw(ctx);
  }
  drawDeco(ctx) {
    const t = G.t; kitchenClose(ctx, t, 0, { noRecipe: false });
    const { x, top, rx, ry, h } = CAKE;
    // assiette, gâteau doré
    ellFill(ctx, x, top + h + 12, rx + 22, ry + 8, 'rgba(5,8,30,0.4)'); obj(ctx, ellP(x, top + h + 8, rx + 18, ry + 7), { w: 1.4, seed: 500, fill: '#d8d2c8', wash: 'ciel', wa: 0.2 });
    const side = `M${x - rx} ${top} L${x - rx + 2} ${top + h} Q${x} ${top + h + ry * 2} ${x + rx - 2} ${top + h} L${x + rx} ${top} Z`; obj(ctx, side, { w: 1.6, seed: 501, fill: '#b9773a', wash: 'or', wa: 0.3 });
    ctx.save(); ctx.clip(new Path2D(side)); ctx.fillStyle = 'rgba(80,30,10,0.2)'; for (let i = 0; i < 40; i++) { ctx.beginPath(); ctx.arc(x - rx + ((i * 37) % (rx * 2)), top + 6 + ((i * 23) % h), 1.2, 0, TAU); ctx.fill(); } ctx.restore();
    const topP = ellP(x, top, rx, ry); fill(ctx, topP, '#d39a55', 1, 502, 0.4); stroke(ctx, topP, { w: 1.4, seed: 503 });
    // la part : deux coups de couteau, puis la part qui s'en va
    if (this.cuts.length) { for (const a of this.cuts) stroke(ctx, `M${x} ${top} L${N(x + Math.cos(a) * rx)} ${N(top + Math.sin(a) * ry)}`, { w: 1.3, color: '#6a3a1a', double: false, halo: 0 });
      if (this.cuts.length === 2) { const [a0, a1] = [this.cuts[0], this.cuts[1]]; let da = a1 - a0; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const s0 = da > 0 ? a0 : a1, sw = Math.abs(da);
        if (this.slice > 0) { const ga = clamp(this.slice * 3, 0, 1); let d = `M${x} ${top}`; let side = ''; for (let i = 0; i <= 10; i++) { const a = s0 + (sw * i) / 10; d += ` L${N(x + Math.cos(a) * rx)} ${N(top + Math.sin(a) * ry)}`; } d += ' Z';
          // le creux laissé par la part : la mie à l'intérieur, et l'entaille sur le flanc
          for (let i = 0; i <= 10; i++) { const a = s0 + (sw * i) / 10; if (Math.sin(a) < 0) continue; side += (side ? ' L' : 'M') + N(x + Math.cos(a) * rx) + ' ' + N(top + Math.sin(a) * ry); }
          fill(ctx, d, '#f0d098', ga, 504, 0.7); ctx.globalAlpha = ga * 0.5; ctx.fillStyle = '#b07a3e'; for (let i = 0; i < 16; i++) { const a = s0 + sw * ((i * 0.618) % 1), r = 0.2 + ((i * 0.37) % 0.75); ctx.beginPath(); ctx.arc(x + Math.cos(a) * rx * r, top + Math.sin(a) * ry * r, 1.1, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
          if (side) { const pts = side.slice(1).split(' L').map((q) => q.split(' ').map(Number)); let sd = side; for (let i = pts.length - 1; i >= 0; i--) sd += ` L${pts[i][0]} ${N(pts[i][1] + h)}`; sd += ' Z'; fill(ctx, sd, '#e6be82', ga, 505, 0.7); stroke(ctx, sd, { w: 1, a: ga * 0.6, double: false, halo: 0 }); }
          stroke(ctx, d, { w: 1, a: ga * 0.7, double: false });
          const u = easeInOut(this.slice); const sx = lerp(x + Math.cos(s0 + sw / 2) * rx * 0.5, 338, u), sy = lerp(top + Math.sin(s0 + sw / 2) * ry * 0.5, 592, u) - Math.sin(u * PI) * 70; this.sliceAt = { x: sx, y: sy, s: lerp(1, 0.8, u) }; } } }
    // crème et fraises
    const ds = [...this.dollops].sort((a, b) => a.y - b.y); for (const d of ds) { const r = d.r * easeOut(d.k) * (1 + Math.sin(d.k * PI) * 0.15); if (this.cuts.length === 2 && this.slice > 0 && this.inSlice(d.x, d.y)) continue; ellFill(ctx, d.x, d.y + 1, r + 1, r * 0.55, 'rgba(90,40,20,0.25)'); obj(ctx, [blob(d.x, d.y - r * 0.3, r, r * 0.72, d.s, 0.12, 12)], { w: 0.9, seed: d.s, fill: '#fbf3e6' }); stroke(ctx, `M${N(d.x - r * 0.3)} ${N(d.y - r * 0.6)} q${N(r * 0.3)} ${N(-r * 0.4)} ${N(r * 0.5)} 0`, { w: 0.7, color: '#c7b7a8', a: 0.6, double: false, halo: 0 }); }
    for (const b of this.berries) { if (this.cuts.length === 2 && this.slice > 0 && this.inSlice(b.x, b.y)) continue; const k = easeOut(b.k); const bounce = Math.sin(b.k * PI * 2) * (1 - b.k) * 6; this.strawberry(ctx, b.x, b.y - 6 - bounce, 1 * (0.8 + 0.2 * k), b.r); }
    // la petite assiette pour le voisin, et la part qui s'y pose
    if (this.cuts.length) { obj(ctx, ellP(338, 604, 26, 7), { w: 1.2, seed: 549, fill: '#d8d2c8', wash: 'rose', wa: 0.2 }); stroke(ctx, ellP(338, 603, 17, 4), { w: 0.7, a: 0.4, double: false, halo: 0 }); }
    if (this.sliceAt && this.slice > 0) this.drawSlice(ctx, this.sliceAt.x, this.sliceAt.y, this.sliceAt.s);
    // bol de fraises, poche à douille, couteau
    obj(ctx, `M40 588 Q42 612 72 614 Q102 612 104 588 Z`, { w: 1.3, seed: 505, fill: '#d8ccb6', wash: 'ciel', wa: 0.3 }); ellFill(ctx, 72, 588, 32, 8, '#a09079'); for (let i = 0; i < 5 - this.berries.length; i++) this.strawberry(ctx, 56 + i * 8, 586 - (i % 2) * 4, 0.9, i * 0.4 + (this.step === 'berries' && G.nudge > 0 && i === 0 ? Math.sin(G.t * 9) * 0.3 * G.nudge : 0));
    stroke(ctx, ellP(72, 588, 32, 8), { w: 1.2, seed: 506 });
    if (this.berry) { this.strawberry(ctx, this.berry.x, this.berry.y - 4, 1, 0); { const sd = this.berry.x > 190 ? 1 : -1; reach(ctx, this.berry.x + sd * 8, this.berry.y - 2, { side: sd, pose: 'pinch', hand: 17, seed: 507 }); } }
    if (this.step === 'cream') { const b = this.bag || { x: 330, y: 470 }; const bx = this.drag ? b.x : 330, by = this.drag ? b.y : 470; const ooze = G.nudge * (0.5 + 0.5 * Math.sin(G.t * 3));
      ctx.save(); ctx.translate(bx, by); ctx.rotate(0.5); obj(ctx, 'M-3 -2 L3 -2 L16 -56 Q0 -66 -16 -56 Z', { w: 1.3, seed: 508, fill: '#e9e2d6', wash: 'ciel', wa: 0.2 }); stroke(ctx, 'M-12 -50 Q0 -46 12 -50', { w: 0.8, a: 0.5, double: false, halo: 0 }); if (ooze > 0.05) { ctx.fillStyle = '#fbf3e6'; ctx.beginPath(); ctx.arc(0, 2 + ooze * 3, 2 + ooze * 2, 0, TAU); ctx.fill(); } ctx.restore();
      reach(ctx, bx + Math.sin(0.5) * 40 + 2, by - Math.cos(0.5) * 40 + 2, { side: 1, pose: 'grip', hand: 18, seed: 509 }); }
    if (this.knife) { const k = this.knife; const kx = k.on ? k.x : 160, ky = k.on ? k.y : 613; const gl = G.nudge * Math.max(0, Math.sin(G.t * 2.2));
      ctx.save(); ctx.translate(kx, ky); ctx.rotate(k.on ? -0.4 : -PI / 2 - 0.05); obj(ctx, 'M0 0 L4 -50 Q8 -56 10 -50 L8 0 Z', { w: 1.2, seed: 510, fill: '#cfd3dc' }); obj(ctx, 'M1 0 L9 0 L9 36 Q5 40 1 36 Z', { w: 1.2, seed: 511, fill: '#4a2e3a' }); ctx.restore();
      if (gl > 0.05) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, k.on ? kx + 8 : kx - 36, k.on ? ky - 40 : ky - 4, 16, 200, gl * 0.6); ctx.globalCompositeOperation = 'source-over'; }
      if (k.on) { reach(ctx, kx + 12, ky + 24, { side: 1, pose: 'grip', hand: 18, seed: 512 }); if (this.drag) stroke(ctx, `M${N(this.drag.x0)} ${N(this.drag.y0)} L${N(k.x)} ${N(k.y)}`, { w: 1, a: 0.35, double: false, halo: 0 }); } }
  }
  inSlice(px, py) { const [a0, a1] = this.cuts; let da = a1 - a0; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const s0 = da > 0 ? a0 : a1; let a = Math.atan2((py - CAKE.top) / CAKE.ry, (px - CAKE.x) / CAKE.rx) - s0; while (a < 0) a += TAU; return a < Math.abs(da); }
  strawberry(ctx, x, y, s, r = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); obj(ctx, 'M0 8 Q-8 2 -7 -3 Q-6 -8 0 -7 Q6 -8 7 -3 Q8 2 0 8 Z', { w: 1, seed: 520, fill: '#d8434e', wash: 'rose', wa: 0.4 }); ctx.fillStyle = '#ffe3a0'; for (const [a, b] of [[-3, -2], [2, -3], [-1, 2], [3, 1]]) ctx.fillRect(a, b, 1, 1.2); obj(ctx, 'M-4 -6 L0 -9 L4 -6 L0 -7 Z', { w: 0.8, seed: 521, fill: '#3a6a4a', wash: 'sauge', wa: 0.5 }); ctx.restore(); }
  drawSlice(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    obj(ctx, 'M-26 0 L24 -6 L26 18 L-24 24 Z', { w: 1.3, seed: 530, fill: '#e3b87a' }); stroke(ctx, 'M-25 6 L25 0', { w: 0.8, color: '#a0602a', a: 0.6, double: false, halo: 0 });
    obj(ctx, 'M-26 0 L24 -6 L34 -18 Z', { w: 1.2, seed: 531, fill: '#d39a55' }); obj(ctx, [blob(10, -11, 8, 5, 3, 0.12, 12)], { w: 0.8, seed: 532, fill: '#fbf3e6' }); this.strawberry(ctx, 12, -16, 0.8, 0.2);
    ctx.restore();
  }
  drawDoor(ctx) {
    const v = view(); const t = G.t; const X0 = v.x0 - 20, X1 = v.x1 + 20;
    // palier : mur crème usé, plinthe, rampe d'escalier, applique
    const wg = ctx.createLinearGradient(0, v.y0, 0, FL); wg.addColorStop(0, '#1a1d48'); wg.addColorStop(1, '#25255a'); ctx.fillStyle = wg; ctx.fillRect(X0, v.y0 - 10, X1 - X0, FL - v.y0 + 10); wash(ctx, rect(X0, v.y0, X1, FL), 'or', 0.07);
    floor(ctx, FL); stroke(ctx, `M${N(X0)} 520 L${N(X1)} 520`, { w: 1, a: 0.25, double: false }); wash(ctx, rect(X0, 520, X1, FL - 10), 'sauge', 0.08);
    stroke(ctx, 'M-60 700 L60 590 M-60 640 L60 530 M-40 682 L-40 622 M-10 655 L-10 595 M20 628 L20 568 M50 600 L50 540', { w: 1.3, a: 0.7, seed: 540 });
    obj(ctx, 'M120 420 L136 420 L140 440 L116 440 Z', { w: 1.2, seed: 541, fill: '#3a2c48' }); ctx.globalCompositeOperation = 'lighter'; glow(ctx, 128, 444, 60, 40, 0.18); ctx.globalCompositeOperation = 'source-over';
    // porte de M. Bernard
    const dx0 = 210, dx1 = 316, dy0 = 470, dy1 = FL; const sh = this.doorShake && G.t - this.doorShake < 0.25 ? Math.sin(G.t * 90) * 0.8 : 0;
    obj(ctx, rect(dx0 - 10, dy0 - 10, dx1 + 10, dy1), { w: 1.5, seed: 542, fill: '#2b2550' });
    if (this.doorK > 0) { // l'intérieur, chaud : un tapis, un portemanteau, une lampe
      const ig = ctx.createLinearGradient(0, dy0, 0, dy1); ig.addColorStop(0, '#6a4a5a'); ig.addColorStop(1, '#8a5a4a'); ctx.fillStyle = ig; ctx.fillRect(dx0, dy0, dx1 - dx0, dy1 - dy0); wash(ctx, rect(dx0, dy0, dx1, dy1), 'peche', 0.5);
      stroke(ctx, `M${dx0 + 70} ${dy0 + 40} L${dx0 + 70} ${dy0 + 150} M${dx0 + 60} ${dy0 + 46} L${dx0 + 80} ${dy0 + 46}`, { w: 1, a: 0.6, double: false }); obj(ctx, rect(dx0 + 14, dy0 + 40, dx0 + 44, dy0 + 76), { w: 1, seed: 543, fill: '#4a3a5a', wash: 'or', wa: 0.4 });
      ctx.globalCompositeOperation = 'lighter'; glow(ctx, dx0 + 60, dy0 + 60, 120, 36, 0.35 * this.doorK); ctx.globalCompositeOperation = 'source-over';
      this.bern.talk = lerp(this.bern.talk || 0, G.talk?.who === 'other' ? 1 : 0, 0.2); bernard(ctx, dx0 + 46, dy1, this.bern);
      const w = (dx1 - dx0) * Math.cos(this.doorK * 1.4); const leaf = `M${dx1} ${dy0} L${N(dx1 - w)} ${dy0 - 6 * this.doorK} L${N(dx1 - w)} ${dy1 + 4 * this.doorK} L${dx1} ${dy1} Z`;
      obj(ctx, leaf, { w: 1.5, seed: 544, fill: '#3a2c48', wash: 'rose', wa: 0.25 });
    } else {
      obj(ctx, rect(dx0 + sh, dy0, dx1 + sh, dy1), { w: 1.5, seed: 545, fill: '#3a2c48', wash: 'rose', wa: 0.25 }); stroke(ctx, `${rect(dx0 + 14 + sh, dy0 + 18, dx1 - 14 + sh, dy0 + 100)} ${rect(dx0 + 14 + sh, dy0 + 122, dx1 - 14 + sh, dy1 - 18)}`, { w: 1, a: 0.5, double: false, seed: 546 });
      ellFill(ctx, dx1 - 18 + sh, 590, 4, 4, '#e8c46a'); obj(ctx, rect(dx0 + 30 + sh, dy0 + 40, dx1 - 30 + sh, dy0 + 60), { w: 0.9, seed: 549, fill: '#d8c8a8' }); handText(ctx, 'M. Bernard', dx0 + 35 + sh, dy0 + 55, { size: 11, font: 'Caveat', color: '#3a2a3a', seed: 5, jitter: 0.5 });
      if (this.under) { ctx.globalCompositeOperation = 'lighter'; const k = clamp((G.t - this.under) / 1.2, 0, 1); glow(ctx, (dx0 + dx1) / 2, dy1, 60, 36, 0.4 * k); ctx.globalCompositeOperation = 'source-over'; }
    }
    // un cadre sur le palier, un portemanteau d'escalier, le numéro de l'étage
    obj(ctx, rect(338, 446, 384, 500), { w: 1.2, seed: 556, fill: '#2a2650' }); ctx.save(); ctx.beginPath(); ctx.rect(342, 450, 38, 46); ctx.clip(); const pg = ctx.createLinearGradient(0, 450, 0, 496); pg.addColorStop(0, '#f2a86a'); pg.addColorStop(1, '#5a6aa8'); ctx.fillStyle = pg; ctx.globalAlpha = 0.6 + 0.3 * G.color.peche; ctx.fillRect(342, 450, 38, 46); ctx.globalAlpha = 1; fill(ctx, 'M342 484 L352 474 L362 482 L372 470 L380 478 L380 496 L342 496 Z', '#2a2650', 0.8, 557); ctx.restore();
    obj(ctx, `M${dx0 - 6} ${FL - 2} L${dx1 + 6} ${FL - 2} L${dx1 + 16} ${FL + 12} L${dx0 - 16} ${FL + 12} Z`, { w: 1.1, seed: 547, fill: '#4a3048', wash: 'rose', wa: 0.3 });
    plant(ctx, 352, FL - 22, 0.9, Math.sin(t * 0.6) * 0.04);
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; ctx.beginPath(); ctx.ellipse(this.hero.x, FL + 2, 30, 5, 0, 0, TAU); ctx.fill();
    // l'assiette posée sur ses deux paumes : dessinée par-dessus ses mains (on voit ses doigts dessous)
    const pl = this.plateAt(); this.hero.draw(ctx); obj(ctx, ellP(pl.x, pl.y, 26, 7), { w: 1.2, seed: 548, fill: '#d8d2c8' }); this.drawSlice(ctx, pl.x, pl.y - 8, 0.62);
  }
  draw(ctx) {
    if (this.view === 'counter') this.drawCounter(ctx);
    else if (this.view === 'oven') this.drawOven(ctx);
    else if (this.view === 'deco') this.drawDeco(ctx);
    else this.drawDoor(ctx);
  }
  light(ctx) {
    const t = G.t;
    if (this.view === 'counter' || this.view === 'deco') { kitchenLight(ctx, t); if (this.pot?.flow > 0.05) glow(ctx, BOWL.x - 10, BOWL.rim, 50, 44, 0.12 * this.pot.flow); if (this.mix > 0) glow(ctx, BOWL.x, BOWL.rim + 6, 60, 38, 0.1 * this.mix * (this.whK)); return; }
    if (this.view === 'oven') { const k = 0.8 + 0.2 * Math.sin(t * 3) * Math.sin(t * 1.7); glow(ctx, 308, 620, 130, 30, 0.3 * k); glow(ctx, 308, 620, 260, 26, 0.12 * k); reflect(ctx, 308, FL, 90, 70, 0.14, 30);
      const hd = this.hero.head(); glow(ctx, hd.x + 14, hd.y, 50, 32, 0.18 * k); const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.45 + this.rise * 0.3, t, [36, 22], Math.sin(this.hero.ph));
      if (this.ding && t - this.ding < 1.2) glow(ctx, 300, 526, 40, 46, 0.5 * (1 - (t - this.ding) / 1.2)); return; }
    glow(ctx, 128, 450, 120, 40, 0.12); if (this.doorK > 0) { glow(ctx, 263, 600, 140, 34, 0.22 * this.doorK); reflect(ctx, 263, FL, 60, 60, 0.15 * this.doorK, 34); }
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.5, t, [2, 44], Math.sin(this.hero.ph));
  }
}

// =====================================================================================================
// ---------- Le vinyle ----------
// =====================================================================================================
const DISC = { x: 186, y: 566, rx: 118, ry: 46 }; const PIVOT = { x: 330, y: 476 }; const ARM_L = 168; const REST_A = 1.92; // angle du bras au repos
const RF = 700; // sol du salon
const OMEGA = TAU * 33.33 / 60; // la vitesse du disque : 33 tours et un tiers par minute
const TITLE = 'Comme ça vient'; // le titre inscrit sur la pochette du vrai disque (le fichier audio n'en porte pas)

/** La pochette : un soleil, la mer, un enfant et son cerf-volant, dessinés comme une affiche des années quatre-vingt. */
function sleeve(ctx, x, y, s, t, real = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink.local = s;
  const d = 'M-110 -110 L110 -110 L110 110 L-110 110 Z'; const g = ctx.createLinearGradient(0, -110, 0, 110); g.addColorStop(0, '#f2a65a'); g.addColorStop(0.55, '#e66a6a'); g.addColorStop(0.56, '#3a6aa8'); g.addColorStop(1, '#24407a');
  ctx.fillStyle = g; ctx.fill(new Path2D('M-110 -110 L110 -110 L110 110 L-110 110 Z')); fill(ctx, d, '#000', 0.0, 600, 0.6);
  ctx.globalAlpha = 0.95; ctx.fillStyle = '#ffe0a0'; ctx.beginPath(); ctx.arc(0, 10, 46, PI, TAU); ctx.fill(); ctx.globalAlpha = 1;
  stroke(ctx, 'M-110 12 Q-60 4 -20 12 Q30 20 110 10 M-90 34 Q-50 28 -10 34 M10 54 Q50 48 90 54 M-70 78 Q-30 72 10 78', { w: 1.2, color: '#cfe3ff', a: 0.7, double: false, halo: 0 });
  if (real) { // le vrai disque : son titre sur deux lignes, le cerf-volant passe à droite
    ctx.save(); ctx.translate(112, -4); stroke(ctx, 'M-60 -60 L-40 -84 L-22 -62 L-40 -40 Z M-40 -40 Q-50 -10 -64 6', { w: 1.2, color: '#2a2040', a: 0.9, double: false, halo: 0 }); ctx.restore();
    handText(ctx, 'Comme ça', -98, -84, { size: 22, font: 'Caveat', color: '#2a1838', seed: 9, jitter: 0.6 }); handText(ctx, 'vient', -98, -62, { size: 22, font: 'Caveat', color: '#2a1838', seed: 11, jitter: 0.6 });
    if (track.artist) handText(ctx, track.artist, 34, 98, { size: 15, font: 'Caveat', color: '#ffe8c0', seed: 3, jitter: 0.5 });
  } else {
    stroke(ctx, 'M-60 -60 L-40 -84 L-22 -62 L-40 -40 Z M-40 -40 Q-50 -10 -64 6', { w: 1.2, color: '#2a2040', a: 0.9, double: false, halo: 0 });
    handText(ctx, 'Soleil d’été', -96, -80, { size: 22, font: 'Caveat', color: '#2a1838', seed: 9, jitter: 0.6 }); handText(ctx, 'les Petites Ondes', 20, 98, { size: 14, font: 'Caveat', color: '#ffe8c0', seed: 3, jitter: 0.5 });
  }
  stroke(ctx, d, { w: 1.8, seed: 601 }); ctx.restore(); ink.local = 1;
}
/** Un disque noir, ses sillons, son étiquette orange : rx/ry pour la perspective, rot pour la rotation (repères sur l'étiquette). */
function disc(ctx, x, y, rx, ry, rot, a = 1, sheen = 0) {
  ctx.globalAlpha = a; ctx.fillStyle = '#111024'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(160,150,200,0.22)'; ctx.lineWidth = 0.6; for (let i = 0; i < 9; i++) { const k = 0.42 + i * 0.065; ctx.beginPath(); ctx.ellipse(x, y, rx * k, ry * k, 0, 0, TAU); ctx.stroke(); }
  // reflet qui reste fixe pendant que le disque tourne
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.clip(); ctx.globalAlpha = a * (0.16 + sheen * 0.3); ctx.fillStyle = '#e6dcff'; ctx.beginPath(); ctx.moveTo(x - rx * 0.1, y); ctx.lineTo(x - rx * 0.6, y - ry); ctx.lineTo(x - rx * 0.3, y - ry); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + rx * 0.1, y); ctx.lineTo(x + rx * 0.6, y + ry); ctx.lineTo(x + rx * 0.3, y + ry); ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.globalAlpha = a; ctx.fillStyle = '#f2964a'; ctx.beginPath(); ctx.ellipse(x, y, rx * 0.3, ry * 0.3, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#6a2a1a'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < 3; i++) { const an = rot + (i * TAU) / 3; ctx.moveTo(x + Math.cos(an) * rx * 0.12, y + Math.sin(an) * ry * 0.12); ctx.lineTo(x + Math.cos(an) * rx * 0.25, y + Math.sin(an) * ry * 0.25); } ctx.stroke();
  ctx.fillStyle = '#ffe9c4'; ctx.beginPath(); ctx.ellipse(x + Math.cos(rot) * rx * 0.2, y + Math.sin(rot) * ry * 0.2, 2.2, 1.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1a1020'; ctx.beginPath(); ctx.ellipse(x, y, 2.4, 1.2, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  stroke(ctx, ellP(x, y, rx, ry, 0, TAU, 36), { w: 1.4, a: a * 0.9, double: false });
}
/** Petite note de musique vivante (tête, hampe, crochet) à la craie colorée. */
function noteGlyph(ctx, x, y, s, h, a, rot = 0, kind = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha = a; ctx.strokeStyle = hsl(h, 82); ctx.fillStyle = hsl(h, 82); ctx.lineWidth = 1.5 / s; ctx.lineCap = 'round';
  if (kind === 2) { ctx.beginPath(); for (let i = 0; i < 5; i++) { const an = -PI / 2 + (i * TAU) / 5; ctx.lineTo(Math.cos(an) * 6, Math.sin(an) * 6); ctx.lineTo(Math.cos(an + PI / 5) * 2.6, Math.sin(an + PI / 5) * 2.6); } ctx.closePath(); ctx.fill(); }
  else { ctx.beginPath(); ctx.ellipse(0, 6, 4.2, 3, -0.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(3.8, 5); ctx.lineTo(3.8, -10); ctx.quadraticCurveTo(8, -6, 9, -1); if (kind === 1) { ctx.moveTo(3.8, -10); ctx.lineTo(14, -12); ctx.lineTo(14, 3); } ctx.stroke(); if (kind === 1) { ctx.beginPath(); ctx.ellipse(10.2, 4, 4.2, 3, -0.4, 0, TAU); ctx.fill(); } }
  ctx.restore(); ctx.globalAlpha = 1;
}

// ---------- La danse : un groove simple, sur la batterie ----------
/* Tout se passe dans le repère du personnage (unités locales, + = devant lui), autour d'un centre au sol :
 *  - un « pas-touche » de côté : sur le 1 il pose le pied droit dehors (le poids part dessus), sur le 2 le pied gauche
 *    vient toucher à côté (sur la pointe, sans poids), sur le 3 il repart à gauche, sur le 4 le droit vient toucher ;
 *  - un pied posé ne glisse jamais : il ne bouge que pendant un pas (une demi-pulsation, petit arc de levée) ;
 *  - le bassin passe au-dessus du pied d'appui et ressort un peu sur la caisse claire (2 et 4) ; les épaules font
 *    l'inverse (contrapposto), la tête reste à peu près droite et hoche sur le temps ; les genoux plient sur chaque temps
 *    (un peu plus sur la grosse caisse) ;
 *  - les bras, coudes pliés, se balancent à l'opposé des pas, et s'ouvrent sur les coups de cuivres ;
 *  - les gestes du joueur colorent ce groove (bras levés, descente, déplacement) sans jamais le casser.
 * Rien n'est tiré au hasard d'une image à l'autre : tout vient de l'horloge du morceau (swing.js). */
const HOME = { a: -7, b: 9 }; const ANK = 52; const KNEE0 = 4.5; // genoux toujours un peu pliés
const sm = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
/** Bras : balancier al (0 = pendant, + = vers l'avant puis le haut), pli du coude ph (> 0 : l'avant-bras se replie vers l'avant). */
function fkArm(sh, al, ph) { const d1 = PI / 2 - al, d2 = d1 - clamp(ph, 0.15, 2.4); return [sh[0] + Math.cos(d1) * 21 + Math.cos(d2) * 20.2, sh[1] + Math.sin(d1) * 21 + Math.sin(d2) * 20.2]; }
const bounce = (b) => Math.pow(0.5 + 0.5 * Math.cos(TAU * b), 2); // le rebond des genoux : en bas sur le temps
/** Le poids (0 = sur le pied gauche a, 1 = sur le droit b) au fil de la mesure : il part avec le pied qui sort, juste avant le temps. */
function weightAt(b) { const x = (((b + 0.5) % 4) + 4) % 4; return x < 0.6 ? sm(x / 0.6) : x < 2 ? 1 : x < 2.6 ? 1 - sm((x - 2) / 0.6) : 0; }
const env = (s, k) => (s === Infinity || s < 0 ? 0 : Math.exp(-s * k)); // enveloppe d'un accent (s : battements depuis)
const REST_Z = { t: 0, I: 0.1, nod: 1, sway: 0.4, sh: 0, tap: 0, step: 0, grow: 0, wide: 0, up: 0, tender: 0, hop: 0, laugh: 0, fin: 0, rel: 0 }; // la danse « au repos » (hors morceau)
class Dancer {
  constructor(h, cx, music) { this.h = h; this.cx = cx; this.mu = music; this.feet = { a: { u: HOME.a, mv: null, lift: 0, toe: 0 }, b: { u: HOME.b, mv: null, lift: 0, toe: 0 } };
    this.b = 0; this.half = null; this.I = 0; this.C = 0; this.Ct = 0; this.lastTravel = -99; this.joy = 0; this.joyT = -99; this.deep = 0; this.deepT = -99; this.acc = -9; this.flour = -9; this.snap = null; this.smile = 0; this.ll = 0; this.lv = 0; this.fig = null; this.face = 1; this.wide = 0; this.grow = 0; this.cur = 0; this.prev = 0; this.phr = null; this.fl = []; this.nf = 0; this.waveK = 0; this.holding = false; this.gk = 0; }
  /** Un geste du joueur, tout de suite en réponse : tap (un pas décoré, quatre façons qui tournent), dbl (deux petits coups), drop (le retour après le break) ; q : 1 bien, 2 pile. */
  gesture(kind, q = 1) { this.fl.push({ kind, b0: this.b, q, n: this.nf++ }); if (this.fl.length > 5) this.fl.shift(); }
  stepFoot(k, to, h, b0, touch = false) { const f = this.feet[k]; const from = f.mv ? f.mv.to : f.u; if (Math.abs(to - from) < 0.4 && !touch) return; f.mv = { from, to, b0, d: 0.5, h, touch }; }
  /** Z : les intentions du moment (danse.js) ; tout le reste vient de l'horloge du morceau. */
  update(dt, beats, playing, Z) {
    Z = Z || REST_Z; this.Z = Z; this.peak = false; this.b = playing ? beats : this.b + dt / (this.mu.BEAT || BEAT); const b = this.b;
    this.I = lerp(this.I, Z.I, 1 - Math.exp(-dt * 1.4)); const I = this.I;
    const stepping = !!Z.step && playing && I > 0.15 && this.waveK < 0.45;
    // les pas : planifiés une demi-pulsation à l'avance, pour tomber pile sur le temps
    const hi = Math.floor(b * 2); if (this.half === null || hi - this.half > 4) this.half = hi - 1;
    while (this.half < hi) { this.half++; if (this.half % 2 === 0) continue; const n = (this.half + 1) / 2; const bb = n - 0.5; const p = ((n % 4) + 4) % 4;
      if (p === 0) { /* à chaque mesure, le centre de sa danse dérive doucement (un pas de côté, puis il revient) */ const ph = Math.floor(n / 4); const drift = Z.I > 0.55 && !Z.tender ? [0, -9, 0, 7, 0, -6, 4, 0][((ph % 8) + 8) % 8] : 0; this.Ct = drift; this.C = lerp(this.C, this.Ct, 0.7); }
      if (stepping) { const W = (6 + 8 * I * (1 - 0.45 * this.deep) * (1 - 0.3 * this.joy)) * (1 - 0.35 * (Z.tender || 0)); const gap = 12; const C = this.C;
        if (p === 0) this.stepFoot('b', C + W + 1, 3 + 2 * I, bb); else if (p === 1) this.stepFoot('a', C + W + 1 - gap, 2.2, bb, true);
        else if (p === 2) this.stepFoot('a', C - W - 1, 3 + 2 * I, bb); else this.stepFoot('b', C - W - 1 + gap, 2.2, bb, true); }
      else { for (const k of ['a', 'b']) { const f = this.feet[k]; if (!f.mv && Math.abs(f.u - (HOME[k] + this.C)) > 0.5) { this.stepFoot(k, HOME[k] + this.C, 3, bb); break; } } } }
    for (const k of ['a', 'b']) { const f = this.feet[k]; f.lift = 0; const m = f.mv;
      if (m && b >= m.b0) { const u = clamp((b - m.b0) / m.d, 0, 1); f.u = lerp(m.from, m.to, sm(u)); f.lift = Math.sin(PI * u) * m.h; f.toe = m.touch ? Math.min(1, u * 2) : Math.max(0, f.toe - dt * 6); if (u >= 1) { f.u = m.to; f.mv = null; } }
      else if (!m) f.toe = Math.max(0, f.toe - dt * (stepping ? 0 : 3)); }
    // le pied qui tape : l'autre porte le poids ; le talon se lève entre les temps et retombe pile sur le temps
    const fr = b - Math.floor(b); const tapShape = sm(0.3, 0.88, fr) * (1 - sm(0.93, 1, fr)); if (Z.tap > 0.01 && !this.feet.b.mv) { this.feet.b.lift += Z.tap * 2.4 * tapShape; this.feet.b.toe = Math.max(this.feet.b.toe, Z.tap * tapShape); }
    // les accents du morceau
    const sn = env(this.mu.since('snare', b), 5), kk = env(this.mu.since('kick', b), 6), st = env(this.mu.since('stab', b), 3.5);
    const k = clamp(I / 0.5, 0, 1); // l'ampleur : à peine quand il écoute, franche quand il danse
    /* la joie qui gagne : au début il danse « petit » (dos un peu rond, tête basse, gestes serrés) ; peu à peu les épaules roulent,
     * la tête se relève, les bras osent de nouvelles figures */
    this.grow = lerp(this.grow, Z.grow, 1 - Math.exp(-dt * 0.5)); const g = this.grow; const and8 = Math.exp(-(((fr - 0.64) / 0.09) ** 2)); // la croche « en l'air », swinguée
    this.joy = lerp(this.joy, Z.up || 0, 1 - Math.exp(-dt * 2.2)); this.wide = lerp(this.wide || 0, Z.wide || 0, 1 - Math.exp(-dt * 1.8)); this.deep = 0;
    const J = this.joy, Wd = this.wide;
    // le poids : un vrai transfert d'un pied à l'autre quand il fait ses pas ; sinon un balancement sur place, qui grandit avec l'envie
    const swayW = 0.5 + 0.34 * Math.sin(PI * (b - 0.5)) * Z.sway * (0.45 + 0.55 * k);
    let w = stepping ? lerp(0.5, weightAt(b), clamp((I - 0.15) / 0.15, 0, 1)) : swayW; w = lerp(w, 0.18, Z.tap || 0);
    const side = (w - 0.5) * 2; const bo = bounce(b);
    const P = {};
    P.w = w; P.hipOut = side * (2 + 3 * k) + Math.sign(side || 1) * sn * 2.4 * k; // la hanche sort du côté de l'appui, un peu plus sur la caisse claire
    const hopP = Math.pow(Math.sin(PI * ((b / 2) % 1)), 1.25); P.hop = (Z.hop || 0) * (1 - 0.7 * (Z.tender || 0)) * hopP * 5.2 * (0.5 + 0.5 * I) * (1 - (Z.fin || 0)); // des rebonds de joie : il décolle sur un temps fort et retombe sur le suivant
    P.dip = 0.8 + bo * (0.5 + 2.2 * I) + kk * (0.8 + 1.2 * g) * I + and8 * 0.9 * g * k + (Z.rel > 0 ? Math.sin(PI * Math.min(1, Z.rel)) * 2.5 : 0);
    const sway = Math.sin(PI * (b - 0.25)); // le balancement des épaules : une épaule par temps, en avance sur le pas
    P.lean = -side * 0.07 * k + sway * 0.035 * g * k - J * 0.04 - Wd * 0.05 - 0.03 * g; // les épaules repartent à l'opposé du bassin ; la poitrine s'ouvre
    P.na = 0.05 + bo * (0.04 + 0.07 * I) * (0.4 + 0.6 * Z.nod) + (0.05 + 0.05 * Z.nod) * bo * (1 - k) + 0.09 * (1 - g) * (0.4 + 0.6 * k) - 0.05 * g - J * 0.1 - Wd * 0.12; // tête basse au début, relevée ensuite ; renversée quand les bras s'ouvrent
    P.ht = side * 0.05 * k + Math.sin(PI * b / 2) * 0.03 * k + Math.sign(side || 1) * sn * 0.07 * g + (Z.tender || 0) * Math.sin(PI * b / 4) * 0.1; // la tête penche sur la caisse claire
    const shim = st * g * Math.sin(TAU * b * 4) * 1.3; // un petit frisson des épaules sur les gros accents
    const alt = 0.5 + 0.5 * Math.cos(PI * b); const shr = (Z.sh || 0) * (0.6 + 0.6 * k) * 2.1; // une épaule monte à chaque temps, à tour de rôle
    P.shA = (side > 0 ? side * 1.6 : 0) * k + (side < 0 ? sn * 1.4 : 0) * k + Math.max(0, sway) * 1.5 * g * k + shim + J * 1.5 + shr * alt;
    P.shB = (side < 0 ? -side * 1.6 : 0) * k + (side > 0 ? sn * 1.4 : 0) * k + Math.max(0, -sway) * 1.5 * g * k - shim + J * 1.5 + shr * (1 - alt); // l'épaule du côté libre se soulève sur le 2 et le 4
    P.heelA = this.feet.a.toe * 0.32 + Math.max(0, side) * 0.12 * k + st * 0.22 * g; P.heelB = this.feet.b.toe * 0.32 + Math.max(0, -side) * 0.12 * k + st * 0.22 * g; // pied touché sur la pointe ; sur la pointe des pieds sur les gros accents
    // les bras : coudes pliés, ils se balancent à l'opposé des pas ; une petite ouverture sur les cuivres
    const fl = st * clamp((I - 0.4) / 0.3, 0, 1);
    /* plusieurs façons de porter les bras, qui changent toutes les deux mesures (en fondu sur un temps) :
     * 0 balancier (mains basses, à l'opposé des pas), 1 claquements (la main de devant remonte près de l'épaule),
     * 2 coudes qui marquent le temps ; quand il écoute à peine, les bras pendent et suivent juste le balancement */
    const swA = side * 0.3 * k; const sp = env(this.mu.since('snare', b), 7);
    const up = sm(((b % 4) + 4) % 4 < 2 ? 1 - Math.abs((((b % 4) + 4) % 4) - 0.95) * 1.2 : 0);
    const style = (id) => id === 1 ? [[0.22 + swA, 0.95 + 0.22 * bo], [0.78 + 0.06 * sp, 1.95 - 0.3 * sp]]
      : id === 2 ? [[0.42 + swA * 0.5, 1.1 + 0.55 * bo], [0.5 - swA * 0.5, 1.15 + 0.55 * bo]]
      : id === 3 ? [[0.62 + 0.2 * alt, 1.45 - 0.22 * alt + 0.12 * bo], [0.66 + 0.2 * (1 - alt), 1.4 - 0.22 * (1 - alt) + 0.12 * bo]] // mains ouvertes qui montent et descendent, une par temps
      : id === 4 ? [[0.24 + swA * 0.6, 1.25 + 0.2 * bo], [lerp(0.55, 2.45, up), lerp(1.25, 0.22, up)]] // le doigt vers le ciel, puis qui redescend en travers
      : [[0.2 + swA, 0.85 + 0.25 * bo], [0.3 - swA, 0.9 + 0.25 * bo]];
    /* la figure des bras change à chaque phrase (deux mesures), en fondu sur un temps ; le répertoire s'agrandit avec la joie */
    const phr = Math.floor(b / 8); if (phr !== this.phr) { this.prev = this.phr === null ? 0 : this.cur; this.phr = phr; const q = ((phr % 4) + 4) % 4; this.cur = I <= 0.3 ? 0 : g > 0.55 ? [1, 3, 2, 4][q] : [0, 1, 0, 2][q]; }
    const S0 = style(this.prev), S1 = style(this.cur); const xf = sm((b - phr * 8) / 1); const fig = xf > 0.5 ? this.cur : this.prev;
    let aA = [lerp(S0[0][0], S1[0][0], xf), lerp(S0[0][1], S1[0][1], xf)], aB = [lerp(S0[1][0], S1[1][0], xf), lerp(S0[1][1], S1[1][1], xf)];
    const rest = clamp(1 - I / 0.22, 0, 1); aA = [lerp(aA[0], 0.06 + swA * 0.5, rest), lerp(aA[1], 0.55 + 0.1 * bo, rest)]; aB = [lerp(aB[0], 0.12 - swA * 0.5, rest), lerp(aB[1], 0.6 + 0.1 * bo, rest)];
    aA[0] += fl * 0.4; aA[1] -= fl * 0.2; aB[0] += fl * 0.6; aB[1] -= fl * 0.3; // une petite ouverture sur les cuivres
    /* les bras grands ouverts (de profil : l'un part devant, haut ; l'autre derrière, haut), qui ondulent comme des algues ; puis les deux en l'air, mains ouvertes */
    const wv = Math.sin(PI * b / 2) * 0.16, wv2 = Math.sin(PI * b / 2 + 1.2) * 0.14; const tdr = Z.tender || 0;
    aA = [lerp(aA[0], -1.55 + wv * (1 + tdr) + st * 0.2, Wd), lerp(aA[1], 0.3 + 0.1 * bo, Wd)]; aB = [lerp(aB[0], 1.85 + wv2 * (1 + tdr) + st * 0.2, Wd), lerp(aB[1], 0.28 + 0.1 * bo, Wd)];
    const lift = Math.sin(PI * b) * 0.12; aA = [lerp(aA[0], -2.55 + lift + kk * 0.1, J), lerp(aA[1], 0.28 + 0.1 * bo, J)]; aB = [lerp(aB[0], 2.2 - lift * 0.8 - kk * 0.1, J), lerp(aB[1], 0.24 + 0.08 * bo, J)]; // en V, de part et d'autre de la tête (jamais devant le visage)
    if (Z.fin > 0) { const f1 = Z.fin * (1 - (Z.rel || 0)); aA = [lerp(aA[0], -2.75, f1), lerp(aA[1], 0.2, f1)]; aB = [lerp(aB[0], 2.4, f1), lerp(aB[1], 0.2, f1)]; }
    P.aA = aA; P.aB = aB;
    // claquements de doigts sur le 2 et le 4 quand la danse a pris (main du devant), sinon mains souples
    const snapping = I > 0.45 && J < 0.3 && Wd < 0.3 && this.cur === 1 && xf > 0.9; this.snapping = snapping;
    const openH = J > 0.35 || Wd > 0.35 || (fig === 3 && J < 0.3 && I > 0.45);
    P.hA = openH ? 'open' : 'relax'; P.hB = openH ? 'open' : fig === 4 && up > 0.5 && I > 0.45 ? 'point' : snapping && this.mu.since('snare', b) < 0.35 ? 'pinch' : 'relax';
    if (snapping && this.mu.since('snare', b) < 0.06 && this.lastSnap !== Math.floor(b)) { this.lastSnap = Math.floor(b); this.snap = 'b'; }
    // le visage : les yeux se ferment de plus en plus (une mesure sur quatre, puis presque tout le temps), un vrai sourire, qui devient rire
    const bar = Math.floor(b / 4); const t = Z.t;
    const shut = Z.eyes >= 3 ? bar % 3 !== 2 : Z.eyes === 2 ? bar % 8 !== 7 : Z.eyes === 1 ? bar % 4 === 2 : 0;
    P.close = shut && !(Z.rel > 0.2) ? 1 : 0; P.smile = 0.28 + 0.34 * I + 0.16 * J + 0.12 * Wd + 0.2 * g + 0.12 * (Z.laugh || 0); P.mouth = (Z.laugh || 0) * (1 - (Z.rel || 0)) * (0.05 + 0.26 * Math.max(kk, st)); // il rit : la bouche s'ouvre sur les coups
    this.gest(P, b, dt, Z, side, I);
    this.apply(P);
  }
  /** Ce que le joueur ajoute à la danse (posé par-dessus le groove, jamais à sa place) : l'ondulation d'une phrase de basse tenue,
   *  puis les pas décorés / doubles / le grand saut du retour après le break. Chaque geste commence par une petite flexion (anticipation). */
  gest(P, b, dt, Z, side, I) {
    const wt = this.holding ? 1 : 0.4 * (Z.brk || 0); this.waveK = lerp(this.waveK, wt, 1 - Math.exp(-dt * (wt > this.waveK ? 5 : 3))); const wk = this.waveK;
    let dip = 0, lean = 0, na = 0, ht = 0, shA = 0, shB = 0, hop = 0, hipOut = 0, la = 0, lb = 0, wx = 0, A = [0, 0], B = [0, 0], sm0 = 0;
    const s1 = (x) => Math.sin(PI * clamp(x, 0, 1)); const arms = (k, a, b2) => { if (k <= 0.001) return; const r = wx <= 0 ? 1 : k / (k + wx); A = [lerp(A[0], a[0], r), lerp(A[1], a[1], r)]; B = [lerp(B[0], b2[0], r), lerp(B[1], b2[1], r)]; wx = Math.max(wx, k); }; // plusieurs gestes à la fois : leurs bras se mélangent
    // la phrase de basse : tout le corps ondule d'un bout à l'autre (épaules, bassin, genoux, tête en retard, bras comme des algues)
    if (wk > 0.01) { const ph = PI * b; const s = Math.sin(ph);
      lean += 0.15 * wk * s; hipOut += 6.5 * wk * Math.sin(ph + 0.7); dip += wk * (1.3 + 1.5 * (0.5 - 0.5 * Math.cos(2 * ph))); na += 0.05 * wk * Math.sin(2 * ph - 0.6); ht += 0.15 * wk * Math.sin(ph - 1); shA += 2.6 * wk * Math.max(0, s); shB += 2.6 * wk * Math.max(0, -s); sm0 += 0.12 * wk;
      arms(0.88 * wk, [-1.15 + 0.5 * Math.sin(ph + 0.4), 0.55], [1.45 + 0.5 * Math.sin(ph + 1.7), 0.5]); }
    // les gestes ponctuels
    this.fl = this.fl.filter((f) => b - f.b0 < 3);
    for (const f of this.fl) {
      const d = b - f.b0; const dur = f.kind === 'drop' ? 2.8 : f.kind === 'dbl' ? 1.5 : 1.15; if (d < 0 || d > dur) continue;
      const q = f.q >= 2 ? 1 : 0.8; const sg = f.n % 2 ? 1 : -1; const an = d < 0.2 ? s1(d / 0.2) : 0; // la petite flexion d'anticipation
      if (f.kind === 'tap') {
        const e = d < 0.1 ? 0 : Math.pow(s1((d - 0.1) / (dur - 0.1)), 0.7); const v = f.n % 4; dip += 2.4 * an * q; sm0 += 0.1 * e;
        if (v === 0) { hop += 4.6 * q * e * e; shA += 3.2 * e; shB += 3.2 * e; na -= 0.08 * e; arms(1.0 * e, [-1.95, 0.5], [1.95, 0.45]); } // un petit saut : les deux bras partent
        else if (v === 1) { hipOut += sg * 6 * q * e; lean -= sg * 0.13 * e; ht += sg * 0.12 * e; shA += (sg > 0 ? 3 : 0.4) * e; shB += (sg > 0 ? 0.4 : 3) * e; if (sg > 0) lb += 2.4 * e; else la += 2.4 * e; arms(1.0 * e, [sg > 0 ? 1.2 : -0.9, 0.9], [sg > 0 ? 0.2 : 1.5, 0.85]); } // le bassin part de côté, les bras balaient, un pied se pose sur la pointe
        else if (v === 2) { const free = sg > 0 ? 'a' : 'b'; const up = 6.5 * q * Math.pow(e, 1.2); if (free === 'a') la += up; else lb += up; P.w = lerp(P.w, free === 'a' ? 1 : 0, 0.7 * e); dip += 0.7 * e; ht -= sg * 0.1 * e; arms(0.95 * e, [sg > 0 ? -1.2 : 0.4, 0.75], [sg > 0 ? 1.95 : 1.0, 0.9]); } // un genou qui monte, les bras à contretemps
        else { const o = Math.sin(TAU * Math.min(1, d / dur)); shA += 3.2 * e * Math.max(0, o) + 0.5 * e; shB += 3.2 * e * Math.max(0, -o) + 0.5 * e; ht += 0.17 * e * o; lean += 0.07 * e * Math.cos(TAU * Math.min(1, d / dur)); dip += 0.6 * e; arms(0.9 * e, [-0.9 + 0.5 * o, 0.9], [1.3 - 0.5 * o, 0.9]); } // les épaules roulent, la tête dessine un petit huit
      } else if (f.kind === 'dbl') {
        const e1 = d < 0.06 ? 0 : s1((d - 0.06) / 0.4), e2 = d < 0.5 ? 0 : s1((d - 0.5) / 0.45); const e = Math.max(e1, e2); dip += 1.5 * an * q; hop += 3.2 * q * (e1 * e1 + e2 * e2); shA += 3 * e1 + 1.5 * e2; shB += 1.5 * e1 + 3 * e2; na += 0.05 * (e1 + e2) - 0.05 * e; sm0 += 0.14 * e;
        arms(1.0 * e, [-1.7 - 0.5 * e1, 0.4], [1.8 + 0.5 * e2, 0.4]); // deux petites pompes : les poings montent deux fois, les épaules claquent
      } else if (f.kind === 'drop') {
        const crouch = d < 0.4 ? s1(d / 0.4) * (1 - sm(clamp((d - 0.3) / 0.1, 0, 1))) : 0; const e = d < 0.35 ? 0 : s1((d - 0.35) / (dur - 0.35));
        dip += 3.2 * crouch * q; hop += 9.5 * q * Math.pow(e, 0.9); shA += 3.4 * e; shB += 3.4 * e; na -= 0.13 * e; sm0 += 0.3 * e; lean -= 0.12 * e; arms(0.95 * e, [-2.55, 0.28], [2.2, 0.24]); // le retour de la batterie : il ploie, puis explose en l'air, les bras en V
      }
    }
    this.gk = lerp(this.gk, clamp(wx, 0, 1), 1 - Math.exp(-dt * 12));
    P.dip += dip; P.lean += lean; P.na += na; P.ht += ht; P.shA += shA; P.shB += shB; P.hop = (P.hop || 0) + hop; P.hipOut += hipOut; P.smile += sm0; this.feet.a.lift += la; this.feet.b.lift += lb;
    if (wx > 0.01) { const k = clamp(wx, 0, 1); P.aA = [lerp(P.aA[0], A[0], k), lerp(P.aA[1], A[1], k)]; P.aB = [lerp(P.aB[0], B[0], k), lerp(P.aB[1], B[1], k)]; if (k > 0.35) { P.hA = 'open'; P.hB = 'open'; } }
  }
  apply(P) {
    const h = this.h; const c = h.cur; const fa = this.feet.a, fb = this.feet.b; h.to = null;
    const pelU = lerp(fa.u, fb.u, P.w) + P.hipOut; let pelV = KNEE0 + Math.max(0, P.dip); const hop = P.hop || 0; const la = fa.lift + hop, lb = fb.lift + hop; pelV -= hop; /* un rebond : le corps monte, les pieds quittent le sol */
    /* jambes jamais tendues au-delà de leur longueur : si un pied est loin, le bassin descend un peu plus */
    const J0 = h.J; if (J0) for (const [f, hip, lf] of [[fa, J0.hipA, la], [fb, J0.hipB, lb]]) { const dx = f.u - pelU - hip[0]; const v = Math.sqrt(Math.max(0, 50.6 * 50.6 - dx * dx)); pelV = Math.max(pelV, ANK - hip[1] - lf - v); }
    h.flip = this.face; h.x = this.cx + pelU * h.s; h.y = RF - ANK * h.s + pelV * h.s;
    c.fa[0] = fa.u - pelU; c.fa[1] = ANK - pelV - la; c.fb[0] = fb.u - pelU; c.fb[1] = ANK - pelV - lb; c.kb = -1; c.legs = 1; c.arms = 1; c.eb = 1;
    c.ta = -PI / 2 + 0.03 + P.lean; c.na = P.na; c.ht = P.ht; c.look = 0.3;
    h.heel = [P.heelA, P.heelB]; h.shrug = [P.shA, P.shB]; h.footDir = 1; h.hunchK = 0.9 * (1 - this.grow); // le dos se redresse avec la joie
    const J = h.J; if (J) { const ha = fkArm(J.shA, P.aA[0], P.aA[1]), hb = fkArm(J.shB, P.aB[0], P.aB[1]); c.ha[0] = ha[0]; c.ha[1] = ha[1]; c.hb[0] = hb[0]; c.hb[1] = hb[1]; }
    h.setHand('a', P.hA); h.setHand('b', P.hB); if (!this.peak) h.closeT = P.close; this.smile = P.smile; h.idleLife = 0; h.mouth = P.mouth > 0.12 ? P.mouth : 0;
    this.P = P;
  }
  /** Après h.update : les feuilles suivent la tête avec un petit retard (ressort amorti), l'étincelle du claquement de doigts. */
  fx(dt) {
    const h = this.h; const hd = h.head(); const rot = h.J.rot;
    if (this.ph && dt > 0) { const vx = (hd.x - this.ph.x) / dt; const vr = (rot - this.ph.r) / dt; const tgt = clamp(-vx * 0.0045 - vr * 0.09, -0.45, 0.45);
      this.lv += ((tgt - this.ll) * 140 - this.lv * 9) * dt; this.ll = clamp(this.ll + this.lv * dt, -0.6, 0.6); }
    this.ph = { x: hd.x, r: rot }; h.leafLean = this.ll;
    if (this.snap) { const p = h.hand(this.snap); burst(G.P, p.x, p.y, { n: 4, speed: 34, hues: [44, 340, 200], life: 0.5, k: 4, s: 1.6, grav: 0 }); this.snap = null; return p; }
    return null;
  }
}

export class Vinyle {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.view = 'room'; this.step = null; this.drag = null;
    this.out = 0.08; this.dsc = { x: 240, y: 330, held: true, placed: false, a: 1 }; this.armA = REST_A; this.armLift = 1; this.rpm = 0; this.rot = 0; this.playing = false;
    this.vibe = 0; this.Z = null; this.fakeT = null; this.ended = false; this.pk = 99; this.ps = 99; this.spun = {}; this.game = null; this.waves = []; this.hitK = 0; this.dropped = false; this.notes = []; this.hop = 0; this.flash = 0; this.peakOn = false;
    this.hero = new Hero({ x: 96, y: RF - 36, s: 1.22, pose: 'kneel' }); delete this.hero.pose; this.hero.poseName = 'kneel'; this.hero.setHand('a', 'hold'); this.hero.setHand('b', 'hold'); this.hero.hunchK = 0.2; this.dz = new Dancer(this.hero, 190, swing); this.mu = swing; this.real = false; this.warmK = 0; this.rvel = 0; this.bar = -1;
    this.lights = Array.from({ length: 14 }, (_, i) => ({ x: 128 + i * 16, y: 176 + Math.sin(i * 0.9) * 6 + (i % 2) * 3, h: [44, 340, 200, 120, 280][i % 5] }));
    this.motes = new Motes([120, 200, 330, 200, 360, 700, 60, 700], 50, { hue: 30, a: 0.8 }); Object.defineProperty(this, 'motesK', { get: () => (this.view === 'room' ? 0.4 + this.vibe * 0.6 : 0) });
  }
  /** Le disque mène : tant qu'il joue (lancement, danse, jusqu'à la dernière note), le temps du jeu ne s'accélère pas, sinon l'image quitterait la musique ;
   *  ni au tout début, tant que le vrai morceau se charge encore (cette attente-là est comptée en temps de jeu : l'accélérer ferait retomber sur le morceau de secours). */
  get noFF() { return this.playing || (!this.game && !track.ready); }
  /** Position musicale : temps (en battements) depuis le premier temps fort du morceau (voir swing.js, track.js). */
  get beats() { if (this.fakeT != null) return this.real && track.map ? track.beatOf(track.map, track.fileT(this.fakeT)) : this.fakeT / BEAT; return this.playing ? this.mu.beats() : 0; }
  /** Où en est le morceau (secondes de lecture) : c'est lui, et lui seul, qui mène le spectacle. Après la dernière note : bien au-delà de la fin. */
  get songT() { if (this.fakeT != null) return this.fakeT; if (this.ended) return 999; if (!this.playing) return 0; return this.real ? track.pos().tau : this.mu.beats() * BEAT; }
  /** L'instant qu'on entend (le son sort de la machine avec un petit retard) : c'est lui qui juge le toucher du joueur et qui dessine les cercles. */
  get heardT() { return this.fakeT != null || !this.real ? this.songT : this.songT - track.lat(); }
  get brk() { return (this.real && track.map?.game?.brk) || BREAK; }
  get total() { return (this.real && track.map?.total) || TOTAL; }
  /** La durée d'un temps du morceau qui joue. */
  get BT() { return this.real ? track.BEAT : BEAT; }
  async enter() {
    camSet(200, 548, 1.1); audio.loop('room', true, 0.3); if (!audio.musicOn) audio.startMusic(); const disk = track.load().then(() => track.decode()).catch(() => {}); const t00 = G.t; // le vrai disque, s'il est là (préchargé pendant le gâteau)
    if (!this.opts.replay) await card('Chapitre douze', 'Comme ça vient', 2.2);
    stamp('le soir'); await sleep(0.6);
    if (!this.opts.replay) await say('Au fond du carton, il restait ça.', { hold: 2 });
    await sleep(0.4); this.hero.lookX = 0.2; this.hero.smileX = 0.2;
    await Promise.race([disk, sleep(Math.max(0, (this.opts.replay ? 2.5 : 4) - (G.t - t00)))]); this.real = track.ready; /* l'attente compte depuis l'entrée : le titre et la réplique l'ont déjà couverte */ // le disque qu'on a sous la main : le vrai morceau, sinon « Soleil d’été »
    this.game = new DanceGame(this.real && track.map.game ? track.map.game : DanceGame.fallback(BEAT, this.total), this.brk);
    // 1. la pochette : on fait glisser le disque
    G.fadeT = 1; await until(() => G.fade > 0.97); this.view = 'sleeve'; camSet(200, 440, 1); G.fadeT = 0; await sleep(0.8);
    this.step = 'slide'; this.hint = { kind: 'drag', x: 250, y: 440, x2: 370, y2: 440, label: 'Fais glisser le disque' };
    await until(() => this.out >= 1); this.hint = null; this.drag = null; this.step = null; audio.arp([7, 11, 14].map((d) => audio.snap(d)), { kind: 'glass', vel: 0.22, gap: 0.1 }); this.sheenT = G.t;
    if (!this.opts.replay) { await sleep(0.6); await say(this.real ? `« ${TITLE} ». J’avais dix ans.` : '« Soleil d’été ». J’avais dix ans.', { hold: 2.2 }); } else await sleep(0.8);
    // 2. la platine : poser le disque, puis l'aiguille
    G.fadeT = 1; await until(() => G.fade > 0.97); this.view = 'deck'; camSet(200, 470, 1); G.fadeT = 0; await sleep(0.7);
    this.step = 'place'; this.hint = { kind: 'drag', x: this.dsc.x, y: this.dsc.y, x2: DISC.x, y2: DISC.y, label: 'Pose le disque sur la platine' };
    await until(() => this.dsc.placed); this.hint = null; this.step = null; await sleep(0.5);
    this.step = 'needle'; const tip = this.needle(); this.hint = { kind: 'drag', x: tip.x, y: tip.y, x2: DISC.x + 70, y2: DISC.y - 4, label: 'Pose l’aiguille sur le disque' };
    await until(() => this.playing); this.hint = null; this.step = null;
    await until(() => this.songT >= 4.4 || !this.playing); // le disque tourne, le diamant a pris : cinq secondes de lancement
    // 3. retour au salon : la musique remplit la pièce
    G.fadeT = 1; await until(() => G.fade > 0.97); this.view = 'room'; const h = this.hero; h.x = 190; h.y = RF - 52 * 1.22; h.flip = 1; h.pose('groove', 0.01); h.update(0); this.danceOn = true; this.step = 'show'; for (let i = 0; i < 2; i++) { this.dz.update(0, this.beats, this.playing, choreo(this.songT, 0.2)); h.update(0); } camSet(200, 548, 1.1); G.fadeT = 0;
    // 4. le spectacle : on ne fait rien, on regarde. Le morceau mène tout (voir danse.js) ; le joueur peut seulement poser un doigt pour une étincelle.
    await until(() => this.songT >= 5.2 || !this.playing); if (!this.opts.replay) await say('Je connaissais toutes les paroles.', { hold: 2 });
    h.lookX = 0.5; await sleep(1.0); h.lookX = -0.2; await sleep(0.7); h.lookX = 0.2;
    await until(() => this.songT >= 8.8 || !this.playing); if (!this.opts.replay) await say('Personne ne regarde.', { hold: 1.8 }); // avant les premiers cercles : un toucher sur une réplique ne compterait pas
    h.lookX = 0.2;
    await until(() => this.songT >= endsOf(this.total).pose + 1.6 || !this.playing); // jusqu'à la dernière note, le corps et l'âme
    const first = await gather(this, 'danse', { x: h.x, y: h.y - 70 });
    if (!first) { this.stopMusic(); return; }
    warmTo(0.98); this.step = 'after'; await until(() => this.songT >= this.total + 0.4 || !this.playing); this.ended = true; this.stopMusic(); await sleep(2.4);
    if (!this.opts.replay) await say('…Tant mieux.', { hold: 2 }); await sleep(1.2); this.dir.next();
  }
  leave() { this.stopMusic(true); }
  stopMusic(now = false) { this.stopped = true; this.fakeT = null; this.noWatch = false; this.noCarnet = false; if (this.hint?.key === 'son') this.hint = null; if (!this.playing && !this.mu.on) return; this.playing = false; this.mu.stop(now ? 0.6 : 3.2); audio.hush(false); audio.duckPad(1, 4); if (!audio.musicOn) audio.startMusic(); }
  needle() { return { x: PIVOT.x + Math.cos(this.armA) * ARM_L, y: PIVOT.y + Math.sin(this.armA) * ARM_L * 0.62 }; }
  startMusic() {
    this.rot0 = this.rot; this.mu = this.real && track.start() ? track : swing; if (this.mu === swing) { this.real = false; swing.energy = 0.2; swing.peak = false; swing.start(); } this.dz.mu = this.mu; this.playing = true; audio.hush(true, 1.2); audio.duckPad(0, 1.2);
    this.fakeT = null; this.rawLast = null; this.rawStill = 0; this.lagging = false; this.noWatch = true; this.noCarnet = true; // le morceau mène, long et sans indication : pas de chien de garde, pas de carnet en plein morceau
    for (let i = 0; i < 6; i++) audio.hiss({ f: rand(3000, 7000), q: 2, a: 0.03, dec: 0.006, delay: rand(0, 0.12) });
  }
  /** Le morceau suit la danse : son élan (couches qui entrent), le sommet ; le grésillement du disque ; quelques notes, rares. */
  schedule() {
    if (!this.playing) return; const V = this.vibe;
    if (!this.real) { const I = this.Z ? this.Z.I : 0.15; swing.energy = clamp(I * 1.1, 0, 1); swing.peak = I > 0.95; } /* le swing de secours monte avec le même déroulé */
    if (Math.random() < 0.08) audio.hiss({ f: rand(3000, 7000), q: 2, a: 0.006, dec: 0.005 }); // le grésillement du disque
    const n = Math.floor(this.beats / 4); if (n !== this.bar) { this.bar = n; if (this.view === 'room' && n % 2 === 0 && n > 0) this.spawnNote(304 + rand(-14, 14), 588, rand(-30, -60), rand(-50, -80)); }
  }
  /** L'horloge du spectacle : le son la mène. S'il se fige (contexte audio suspendu, coupé par iOS, fichier muet), le temps du jeu
   *  prend aussitôt le relais (fakeT) : rien n'attend jamais le son. Quand il revient, le disque reprend là où en est le spectacle. */
  clock(dt) {
    if (!this.playing || this.ended) { this.fakeT = null; return; }
    const raw = this.real ? track.pos().tau : this.mu.beats() * BEAT; const moved = this.rawLast == null || raw !== this.rawLast; this.rawLast = raw;
    this.rawStill = moved ? 0 : this.rawStill + dt;
    if (!moved) { this.fakeT = (this.fakeT ?? raw) + dt; if (this.rawStill > 0.5) this.lagging = true; }
    else if (this.lagging) { const T = this.fakeT ?? raw; this.lagging = false; this.fakeT = null; this.rawLast = null; if (Math.abs(raw - T) > 0.3) { if (this.real) track.start(T); else swing.seek(T); } }
    else this.fakeT = null;
    // le son ne revient pas tout seul : un mot discret (un toucher le réveille)
    const lost = this.lagging && this.rawStill > 1.5 && audio.on;
    if (lost && !this.hint) { const at = this.view === 'deck' ? { x: DISC.x, y: DISC.y } : { x: this.hero.x, y: RF - 150 }; this.hint = { kind: 'tap', ...at, label: 'Touche pour remettre le son', key: 'son', any: true }; }
    else if (!lost && this.hint?.key === 'son') this.hint = null;
  }
  spawnNote(x, y, vx, vy, h) { if (this.notes.length > 9) this.notes.shift(); this.notes.push({ x, y, vx, vy, h: h ?? [44, 340, 200, 120, 280, 20][(Math.random() * 6) | 0], t0: G.t, life: rand(4, 6.5), ph: rand(TAU), kind: (Math.random() * 3) | 0, s: rand(0.8, 1.25) }); }
  /** Ce que fait le personnage (et la pièce) quand le joueur l'accompagne : jamais de son de validation, la musique reste la seule voix. */
  react(r, p) {
    if (!r) return; const dz = this.dz; const q = r.q || 1;
    if (r.k === 'stray') { this.touch(p || { x: r.x, y: r.y }); return; }
    if (r.k === 'tap') { dz.gesture('tap', q); this.hit(q, 1, r.ev); }
    else if (r.k === 'dbl1') { dz.gesture('dbl', q); this.hit(q, 0.8, r.ev); }
    else if (r.k === 'dbl2') { this.hit(q, 0.8, r.ev); haptic('tick'); }
    else if (r.k === 'hold') { dz.holding = true; this.hit(q, 0.6, r.ev); }
    else if (r.k === 'holdEnd') { dz.holding = false; if (r.full && r.ev.kind !== 'brk') this.hit(q, 1.2, r.ev); }
  }
  /** Une réussite : une petite explosion dorée, une onde sur le sol, les fleurs du pull qui s'allument, la lumière qui respire. k : l'ampleur. */
  hit(q, k, ev) {
    const h = this.hero; const c = h.chest(); const n = Math.round((9 + 9 * (q - 1)) * k); const hd = h.head();
    burst(G.P, c.x + rand(-6, 6), c.y - 4, { n, speed: 78 * (0.8 + 0.3 * k), hues: [44, 38, 52, 340, 200], life: 1.3, k: 4, s: 2.1, grav: -6, tur: 8, ring: q === 2 });
    if (q === 2) burst(G.P, hd.x, hd.y + 6, { n: 5, speed: 40, hues: [44, 52], life: 1, k: 1, s: 1.5, grav: -14, tur: 6 });
    this.waves.push({ t0: G.t, x: h.x, q: k }); if (this.waves.length > 5) this.waves.shift();
    h.mkGlow = 1; this.hitK = Math.max(this.hitK, 0.55 + 0.25 * q); this.flash = Math.max(this.flash, 0.35 + 0.2 * q); haptic(q === 2 ? 'soft' : 'tick');
    if (this.view === 'room' && Math.random() < 0.6) this.spawnNote(c.x + rand(-26, 26), c.y - 16, rand(-30, 30), rand(-70, -45));
  }
  /** Le retour après le break : une grande vague de lumière. */
  bigHit(k) {
    const h = this.hero; const c = h.chest(); burst(G.P, c.x, c.y, { n: 46, speed: 120, hues: [44, 340, 200, 280, 52], life: 1.9, k: 4, s: 2.4, grav: -6, tur: 8, ring: true }); burst(G.P, h.x, RF - 6, { n: 20, speed: 60, hues: [44, 30], life: 1.6, k: 3, s: 1.8, grav: -12, tur: 6 });
    this.waves.push({ t0: G.t, x: h.x, q: 2.2 * k }); this.waves.push({ t0: G.t + 0.15, x: h.x, q: 1.6 * k }); h.mkGlow = 1; this.hitK = 1; this.flash = 1; G.flashAt = { x: c.x, y: c.y }; G.flashH = 42; G.flash = Math.max(G.flash || 0, 0.7 * k); haptic('soft');
    for (let i = 0; i < 4; i++) this.spawnNote(c.x + rand(-50, 50), c.y - 10, rand(-50, 50), rand(-90, -50));
  }
  /** Les cercles du jeu, en bas de l'écran (en pixels : voir main.js, hud). */
  hud(ctx, W, H) { if (this.view !== 'room' || !this.danceOn || !this.game || !this.playing) return; this.game.draw(ctx, W, H, this.heardT, G.t); }
  /** Un doigt posé pendant le spectacle : une étincelle, une note, rien de plus (aucun jugement, aucun score : on regarde). */
  touch(p) {
    G.idle = 0; if (G.t - (this.lastTouch || 0) < 0.35) return; this.lastTouch = G.t; haptic('tick');
    burst(G.P, p.x, p.y, { n: 6, speed: 46, hues: [44, 340, 200, 280], life: 1.1, k: 4, s: 2, grav: 8 });
    if (this.playing) audio.note(audio.snap(10 + ((Math.random() * 6) | 0)), { kind: 'glass', vel: 0.05, pan: clamp((p.x - 200) / 260, -0.6, 0.6) });
    this.spawnNote(p.x, p.y - 8, rand(-40, 40), rand(-70, -40));
  }
  update(dt) {
    const t = G.t; const h = this.hero; this.clock(dt); this.schedule();
    if (this.fadeOut) { /* les dernières croches s'éteignent toutes seules */ }
    // platine
    /* le disque : dès qu'il est posé, le moteur le lance (il prend sa vitesse en deux ou trois secondes) ; un tour par mesure environ (33 tours) ; il ralentit quand la musique s'arrête */
    { const want = this.dsc.placed && !this.stopped ? OMEGA : 0; this.rvel = lerp(this.rvel, want, 1 - Math.exp(-dt * (want ? 1.1 : 0.8))); this.rot += this.rvel * dt; this.rpm = clamp(this.rvel / OMEGA, 0, 1); }
    if (this.view === 'deck') {
      if (this.step === 'place' && !this.drag) { this.dsc.x = lerp(this.dsc.x, 240 + Math.sin(t * 1.4) * 4 * G.nudge, 1 - Math.exp(-dt * 4)); this.dsc.y = lerp(this.dsc.y, 330 - Math.sin(t * 2) * 6 * G.nudge, 1 - Math.exp(-dt * 4)); }
      if (this.dsc.placed) { this.dsc.x = lerp(this.dsc.x, DISC.x, 1 - Math.exp(-dt * 10)); this.dsc.y = lerp(this.dsc.y, DISC.y, 1 - Math.exp(-dt * 10)); }
      if (this.step === 'needle' && !this.drag && G.nudge > 0) this.armA = REST_A + 0.04 * G.nudge * (0.5 + 0.5 * Math.sin(t * 3)); // le bras se soulève un peu vers le disque, invite
      if (this.armTo != null && !this.playing) this.armA = lerp(this.armA, this.armTo, 1 - Math.exp(-dt * 6)); // un simple toucher : le bras va tout seul sur le disque
      if (this.dropT) { const u = clamp((t - this.dropT) / 1.2, 0, 1); this.armLift = 1 - easeInOut(u) + Math.sin(PI * clamp((u - 0.9) / 0.1, 0, 1)) * 0.05; if (u >= 1 && !this.playing) { this.dropT = null; audio.thock(300, 0.03); audio.hiss({ f: 4200, q: 1.5, a: 0.04, dec: 0.05 }); haptic('soft'); this.startMusic(); } } /* le diamant descend lentement, se pose à peine */
      if (this.playing) this.armA -= dt * 0.0015;
    }
    // notes vivantes : elles dansent, suivent le tempo
    const b = this.beats; this.hitK = Math.max(0, this.hitK - dt * 2.6); const pulse = this.playing ? Math.max(Math.exp(-this.mu.since('kick', b) * 4), 0.7 * Math.exp(-this.mu.since('snare', b) * 4), this.hitK) : 0; this.pulse = pulse; // les lumières respirent sur la batterie
    if (this.danceOn) { const Zw = this.Z || { warm: 0.1, vibe: 0 }; this.warmK = lerp(this.warmK, Zw.warm, 1 - Math.exp(-dt * 0.6)); this.vibe = lerp(this.vibe, Zw.vibe, 1 - Math.exp(-dt * 0.5)); warmTo(lerp(0.5, 0.96, Zw.warm)); } // la pièce se réchauffe peu à peu, la guirlande s'allume
    for (const n of this.notes) { const u = (t - n.t0) / n.life; const a = noise2(n.x * 0.01 + t * 0.2, n.y * 0.01) * TAU; n.vx += Math.cos(a) * 30 * dt; n.vy += (Math.sin(a) * 30 - 8) * dt; n.vx *= Math.exp(-dt * 0.6); n.vy *= Math.exp(-dt * 0.6); n.x += n.vx * dt; n.y += n.vy * dt; n.u = u; }
    this.notes = this.notes.filter((n) => n.u === undefined || n.u < 1);
    this.flash = Math.max(0, this.flash - dt * 3);
    // le personnage
    if (this.view === 'room') {
      if (!this.danceOn) { h.update(dt); return; }
      // le spectacle : le morceau mène (danse.js) ; le danseur en fait des gestes, la pièce se réchauffe, la lumière respire sur la batterie
      const lv = this.real ? track.level(b) : 0.5; const T = this.songT; const Z = choreo(T, lv, this.total, this.brk); this.Z = Z; const dz = this.dz; const gm = this.game; const JY = gm ? gm.joy : 0;
      // le jeu : ce que le joueur accompagne rend le personnage plus expressif, la pièce plus chaude (jamais l'inverse : rien n'est retiré quand on rate)
      Z.I = clamp(Z.I * (0.94 + 0.1 * JY), 0, 1); Z.grow = clamp(Z.grow + 0.12 * JY, 0, 1); Z.warm = clamp(Z.warm + 0.08 * JY, 0, 1); Z.vibe = clamp(Z.vibe + 0.1 * JY, 0, 1);
      if (gm && this.playing) { for (const r of gm.update(this.heardT, dt)) this.react(r); h.mkBase = 0.1 + 0.5 * JY; h.mkGlow = Math.max(0, (h.mkGlow || 0) - dt * 2.4);
        if (!this.dropped && T >= this.brk[1] - 0.03 && T < this.brk[1] + 1) { this.dropped = true; const brkEv = gm.ev.find((e) => e.kind === 'brk'); const held = brkEv && (brkEv.s === 'live' || brkEv.s === 'done'); dz.gesture('drop', held ? 2 : 1); this.bigHit(held ? 1 : 0.7); dz.face = -1; this.faceB = Math.floor(b) + 3; } } // le retour de la batterie : la tenue du break se relâche, il bondit (même si on n'a rien touché)
      // un tour sur lui-même (demi-tour, puis retour) sur un temps fort, aux grands moments
      for (const s0 of [60.4, 66.2]) if (T >= s0 && !this.spun[s0] && this.playing && Math.floor(b) % 4 === 0) { this.spun[s0] = 1; dz.face = -1; this.faceB = Math.floor(b) + 2; }
      if (dz.face === -1 && b >= this.faceB) dz.face = 1;
      dz.update(dt, b, this.playing, Z); h.smileX = Math.max(h.smileX * 0.98, dz.smile); h.jig = clamp(Z.I * 1.1, 0, 1); h.update(dt); if (dz.fx(dt) && audio.live()) audio.hiss({ f: 3800, q: 2.5, a: 0.025, dec: 0.02 });
      this.accents(b, Z, h);
      this.camera(dt, Z, h, pulse);
    } else h.update(dt);
  }
  /** De petites particules colorées sur les accents de la musique : poussière dorée sur la grosse caisse, éclat sur les coups de cuivres. */
  accents(b, Z, h) {
    if (!this.playing) { this.pk = this.ps = 99; return; }
    const k = this.mu.since('kick', b), st = this.mu.since('stab', b), sn = this.mu.since('snare', b);
    if (k < this.pk - 0.01 && Z.I > 0.3) { const n = 1 + Math.round(2.2 * Z.I); burst(G.P, h.x + rand(-34, 34), RF - rand(0, 26), { n, speed: 20, hues: [44, 30, 340], life: 1.5, k: 3, s: 1.5, grav: -10, tur: 6 }); this.flash = Math.max(this.flash, 0.35 * Z.I); }
    if (sn < this.ps - 0.01 && Z.I > 0.5 && Math.random() < 0.5) { const c = h.chest(); burst(G.P, c.x + rand(-24, 24), c.y + rand(-30, 20), { n: 2, speed: 30, hues: [340, 200, 280], life: 1.1, k: 4, s: 1.6, grav: -6, tur: 8 }); }
    if (st < 0.06 && this.lastStab !== Math.round(b) && Z.I > 0.4) { this.lastStab = Math.round(b); const hd = h.head(); burst(G.P, hd.x, hd.y + 20, { n: 14, speed: 78, hues: [44, 340, 200, 280], life: 1.6, k: 3, s: 2.2, grav: -4, ring: true }); this.spawnNote(hd.x + rand(-30, 30), hd.y, rand(-30, 30), rand(-70, -40)); this.flash = 1; haptic('tick'); }
    this.pk = k; this.ps = sn;
  }
  /** La caméra suit l'énergie, très doucement : un peu plus près quand tout monte, un souffle de côté avec lui. Jamais de tremblement. */
  camera(dt, Z, h, pulse) {
    const t = G.t; const I = Z.I; const fin = (Z.fin || 0) * (1 - (Z.rel || 0));
    const z = 1.1 + 0.05 * I + 0.012 * pulse * I + 0.035 * fin; const x = 200 + (h.x - 190) * 0.3 + Math.sin(t * 0.21) * 5 * I; const y = 548 - 12 * I - 8 * fin + Math.sin(t * 0.29) * 3 * I;
    camTo(x, y, z, 0.9);
  }
  down(p) {
    if (this.step === 'slide' && p.x > 120 && p.x < 380 && p.y > 300 && p.y < 580) { this.drag = { kind: 'slide', x0: p.x, o0: this.out }; audio.hiss({ f: 1800, q: 0.7, a: 0.03, dec: 0.05 }); haptic('tick'); }
    else if (this.step === 'place' && dist(p.x, p.y, this.dsc.x, this.dsc.y) < 110) { this.drag = { kind: 'disc', ox: this.dsc.x - p.x, oy: this.dsc.y - p.y }; haptic('tick'); }
    else if (this.step === 'needle') { const n = this.needle(); if (dist(p.x, p.y, n.x, n.y) < 70) { this.drag = { kind: 'arm', x0: p.x, y0: p.y }; audio.thock(500, 0.04); haptic('tick'); } }
    else if (this.view === 'room' && this.danceOn) { if (this.game && this.playing) this.react(this.game.press(this.heardT, p.x, p.y), p); else this.touch(p); }
  }
  move(p) {
    const d = this.drag; if (!d) return; G.idle = 0;
    if (d.kind === 'slide') { const o = clamp(d.o0 + (p.x - d.x0) / 150, 0, 1); if (Math.random() < 0.5) audio.hiss({ f: 1400 + o * 1600, q: 1.2, a: 0.02, dec: 0.04 }); this.out = o; }
    else if (d.kind === 'disc') { this.dsc.x = p.x + d.ox; this.dsc.y = p.y + d.oy; }
    else if (d.kind === 'arm') { if (dist(p.x, p.y, d.x0, d.y0) > 10) d.moved = true; const a = Math.atan2((p.y - PIVOT.y) / 0.62, p.x - PIVOT.x); this.armA = clamp(a, 1.55, 2.1); const n = this.needle(); this.overDisc = ((n.x - DISC.x) / DISC.rx) ** 2 + ((n.y - DISC.y) / DISC.ry) ** 2 < 0.95 && ((n.x - DISC.x) / DISC.rx) ** 2 + ((n.y - DISC.y) / DISC.ry) ** 2 > 0.2; }
  }
  up(p) {
    if (this.game?.live) this.react(this.game.release(this.heardT));
    const d = this.drag; if (!d) return; this.drag = null;
    if (d.kind === 'slide' && this.out < 1) { if (this.out > 0.6) { this.out = 1; audio.hiss({ f: 3000, q: 1, a: 0.05, dec: 0.08 }); haptic('soft'); } else { const o0 = this.out; const t0 = G.t; const back = () => { const u = clamp((G.t - t0) / 0.35, 0, 1); if (this.out >= 1) return; this.out = lerp(o0, 0.08, easeOut(u)); if (u < 1) requestAnimationFrame(back); }; back(); } }
    if (d.kind === 'disc') { if (dist(this.dsc.x, this.dsc.y, DISC.x, DISC.y) < 70) { this.dsc.placed = true; audio.thock(120, 0.25); audio.hiss({ f: 800, q: 0.8, a: 0.04, dec: 0.2, type: 'lowpass' }); haptic('soft'); } }
    if (d.kind === 'arm') { if (this.overDisc || !d.moved) { if (!d.moved) this.armTo = 2.02; this.dropT = G.t; this.step = 'dropping'; } else { const a0 = this.armA; const t0 = G.t; const back = () => { const u = clamp((G.t - t0) / 0.4, 0, 1); if (this.dropT || this.playing) return; this.armA = lerp(a0, REST_A, easeOut(u)); if (u < 1) requestAnimationFrame(back); }; back(); } }
  }
  // ---------- dessin ----------
  drawRoom(ctx) {
    const v = view(); const t = G.t; const X0 = v.x0 - 20, X1 = v.x1 + 20; const V = this.vibe; const pulse = this.pulse || 0;
    const W = this.warmK || 0; const wg = ctx.createLinearGradient(0, v.y0, 0, RF); wg.addColorStop(0, mixHex('#191846', '#2a1a4c', W)); wg.addColorStop(1, mixHex('#2a2058', '#4a2a56', W)); ctx.fillStyle = wg; ctx.fillRect(X0, v.y0 - 10, X1 - X0, RF - v.y0 + 10);
    wash(ctx, rect(X0, v.y0, X1, RF), 'rose', 0.08 + V * 0.1); if (W > 0.02) wash(ctx, rect(X0, v.y0, X1, RF), 'peche', W * 0.14); // la pièce se réchauffe
    // papier peint : de petites fleurs, à peine
    let pp = ''; for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) { const x = X0 + i * 34 + (j % 2) * 17, y = 120 + j * 64; if (x > 110 && x < 345 && y > 150 && y < 490) continue; pp += `M${N(x)} ${N(y)} l2 -3 l2 3 l-2 3 z `; } stroke(ctx, pp, { w: 0.7, a: 0.16 + V * 0.12, double: false, halo: 0 });
    // la grande fenêtre du soir
    const wx0 = 124, wx1 = 334, wy0 = 190, wy1 = 470; windowScape(ctx, wx0, wy0, wx1, wy1, [[0, '#2c2f7a'], [0.45, '#7a4f8f'], [0.8, '#e0786e'], [1, '#f7b26a']], t, 21, 0.5 + V * 0.4, [262, 418, 22, '#ffc27a']);
    // des oiseaux au loin
    let bd = ''; for (let i = 0; i < 3; i++) { const bx = 150 + ((t * 6 + i * 50) % 200), by = 250 + i * 14 + Math.sin(t * 0.8 + i) * 4, w = Math.sin(t * 6 + i * 2) * 2; bd += `M${N(bx - 4)} ${N(by - w)} Q${N(bx - 2)} ${N(by - 2)} ${N(bx)} ${N(by)} Q${N(bx + 2)} ${N(by - 2)} ${N(bx + 4)} ${N(by - w)} `; } ctx.save(); ctx.beginPath(); ctx.rect(wx0, wy0, wx1 - wx0, wy1 - wy0); ctx.clip(); stroke(ctx, bd, { w: 0.9, color: '#2a1838', a: 0.7, double: false, halo: 0 }); ctx.restore();
    stroke(ctx, rect(wx0, wy0, wx1, wy1), { w: 1.7, seed: 610 }); stroke(ctx, `M${(wx0 + wx1) / 2} ${wy0} L${(wx0 + wx1) / 2} ${wy1} M${wx0} 320 L${wx1} 320`, { w: 1.2, seed: 611 });
    obj(ctx, `M${wx0 - 10} ${wy1} L${wx1 + 10} ${wy1} L${wx1 + 6} ${wy1 + 10} L${wx0 - 6} ${wy1 + 10} Z`, { w: 1.2, seed: 612, fill: '#2b2445' });
    const sw = Math.sin(t * 0.7) * 0.4 + pulse * V * 0.5 + (this.playing ? Math.sin(t * 2.2) * 0.2 : 0);
    curtain(ctx, wx0 - 22, wy0 - 14, 520, 40, 1, sw, 'rose', 613); curtain(ctx, wx1 + 22, wy0 - 14, 520, 40, -1, sw * 0.9, 'rose', 614); stroke(ctx, `M${wx0 - 34} ${wy0 - 14} L${wx1 + 34} ${wy0 - 14}`, { w: 1.5, seed: 615 });
    // guirlande lumineuse qui s'allume avec la danse
    stroke(ctx, `M${wx0 - 8} 176 Q${(wx0 + wx1) / 2} 196 ${wx1 + 8} 176`, { w: 0.8, a: 0.6, double: false, halo: 0 });
    // étagère à disques, cadre, petit cactus
    stroke(ctx, 'M14 352 L104 352', { w: 1.4, seed: 616 }); for (let i = 0; i < 9; i++) { const x = 18 + i * 9; obj(ctx, rect(x, 352 - 30 - (i % 3) * 3, x + 7, 352), { w: 0.9, seed: 617 + i, fill: '#262450', wash: ['rose', 'ciel', 'or', 'sauge', 'peche'][i % 5], wa: 0.45 + V * 0.3 }); }
    obj(ctx, rect(30, 250, 84, 300), { w: 1.2, seed: 627, fill: '#2a2650' }); sunIcon(ctx, 57, 276, 12.5, t, { seed: 4, a: 0.95 }); /* l'affiche au mur : un soleil dessiné à la main, au halo qui respire */
    // lampadaire
    stroke(ctx, `M372 ${RF} L372 420 M356 ${RF} L388 ${RF}`, { w: 1.4, seed: 628 }); obj(ctx, 'M350 420 L394 420 L384 384 L360 384 Z', { w: 1.3, seed: 629, fill: '#4a3a40', wash: 'or', wa: 0.6 });
    floor(ctx, RF);
    // tapis
    obj(ctx, ellP(196, RF + 26, 160, 26), { w: 1.3, seed: 630, fill: '#2c2250', wash: 'rose', wa: 0.3 + V * 0.3 }); stroke(ctx, ellP(196, RF + 26, 130, 18), { w: 0.9, a: 0.4, double: false, seed: 631 });
    // canapé à gauche, plante à droite du lampadaire
    obj(ctx, `M-60 600 Q-60 586 -46 586 L70 586 Q84 586 84 600 L84 ${RF} L-60 ${RF} Z`, { w: 1.4, seed: 632, fill: '#2c2652', wash: 'ciel', wa: 0.35 + V * 0.2 }); obj(ctx, 'M-50 640 L90 640 Q100 640 100 652 L100 690 L-50 690 Z', { w: 1.3, seed: 633, fill: '#2a2450', wash: 'ciel', wa: 0.3 });
    obj(ctx, [blob(40, 624, 18, 14, 3, 0.1, 14)], { w: 1.1, seed: 634, fill: '#3a2a50', wash: 'peche', wa: 0.6 });
    // meuble et platine
    obj(ctx, rect(252, 614, 400, RF), { w: 1.4, seed: 635, fill: '#2a2244', wash: 'or', wa: 0.25 }); stroke(ctx, 'M326 620 L326 694 M300 656 L310 656 M342 656 L352 656', { w: 1, a: 0.5, double: false });
    obj(ctx, rect(262, 596, 360, 614), { w: 1.3, seed: 636, fill: '#3a2c3c', wash: 'peche', wa: 0.3 });
    disc(ctx, 304, 597, 36, 6, this.rot, this.dsc.placed ? 1 : 0); stroke(ctx, `M350 592 L${N(this.playing ? 322 : 352)} ${this.playing ? 596 : 606}`, { w: 1.4, seed: 637 });
    for (let i = 0; i < 3; i++) { const sx = 22 + i * 4; } plant(ctx, 228, RF - 22, 1.1, Math.sin(t * 0.8) * 0.05 + pulse * 0.06 * V);
    // ombre et personnage
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; ctx.beginPath(); ctx.ellipse(this.hero.x, RF + 2, 34, 5, 0, 0, TAU); ctx.fill();
    if (!this.playing && this.step === null && this.hero.poseName === 'kneel') { obj(ctx, `M120 ${RF} L124 640 L190 638 L194 ${RF} Z`, { w: 1.4, seed: 638, fill: '#3a2c40', wash: 'peche', wa: 0.3 }); stroke(ctx, 'M124 640 L110 620 M190 638 L204 618', { w: 1.2, seed: 639 }); }
    this.hero.draw(ctx);
    // notes vivantes
    for (const n of this.notes) { const u = n.u ?? 0; const a = Math.sin(clamp(u, 0, 1) * PI) * 0.95; noteGlyph(ctx, n.x, n.y, n.s * (1 + (this.pulse || 0) * 0.22), n.h, a, Math.sin(G.t * 2 + n.ph) * 0.3, n.kind); }
  }
  drawSleeve(ctx) {
    const v = view(); const t = G.t; const g = ctx.createLinearGradient(0, v.y0, 0, v.y1); g.addColorStop(0, '#191846'); g.addColorStop(1, '#2a1f50'); ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, v.y0 - 20, v.x1 - v.x0 + 40, v.y1 - v.y0 + 40);
    ctx.globalCompositeOperation = 'lighter'; for (const [x, y, r, h] of [[60, 160, 60, 30], [330, 220, 80, 340], [300, 700, 70, 40], [80, 720, 50, 200]]) glow(ctx, x, y, r, h, 0.12); ctx.globalCompositeOperation = 'source-over';
    const sx = 150, sy = 440; const o = easeOut(this.out); ctx.save(); ctx.translate(200, 440); ctx.scale(1.12, 1.12); ctx.translate(-200, -440);
    // le disque glisse hors de la pochette (dessous), la pochette par-dessus
    const dx = sx + 20 + o * 150; disc(ctx, dx, sy, 100, 100, -o * 1.2, 1, this.sheenT ? Math.max(0, 1 - (G.t - this.sheenT)) : 0);
    sleeve(ctx, sx, sy, 1, t, this.real);
    reach(ctx, sx - 96, sy + 70, { side: -1, pose: 'grip', hand: 22, seed: 640 });
    reach(ctx, dx + 92, sy + 24, { side: 1, pose: 'pinch', hand: 22, seed: 641 });
    if (this.step === 'slide' && G.nudge > 0) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, dx + 96, sy, 30, 44, 0.3 * G.nudge * (0.6 + 0.4 * Math.sin(t * 3))); ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore();
  }
  drawDeck(ctx) {
    const v = view(); const t = G.t; const g = ctx.createLinearGradient(0, v.y0, 0, v.y1); g.addColorStop(0, '#1a1946'); g.addColorStop(1, '#271e4e'); ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, v.y0 - 20, v.x1 - v.x0 + 40, v.y1 - v.y0 + 40);
    // le meuble en bois, la platine vue d'au-dessus
    const top = 'M10 470 L390 450 L398 676 L2 700 Z'; obj(ctx, top, { w: 1.6, seed: 650, fill: '#3a2a3e', wash: 'peche', wa: 0.35 }); obj(ctx, 'M2 700 L398 676 L398 700 L2 724 Z', { w: 1.3, seed: 651, fill: '#2a1e30' });
    stroke(ctx, 'M30 490 L370 474 M26 690 L374 668', { w: 0.8, a: 0.3, double: false, halo: 0 });
    obj(ctx, ellP(DISC.x, DISC.y + 8, DISC.rx + 8, DISC.ry + 6), { w: 1.4, seed: 652, fill: '#5a5470' }); ellFill(ctx, DISC.x, DISC.y, DISC.rx + 2, DISC.ry + 1, '#2c2840');
    for (let i = 0; i < 24; i++) { const an = this.rot * 0.6 + (i * TAU) / 24; ctx.fillStyle = '#8a84a0'; ctx.fillRect(DISC.x + Math.cos(an) * (DISC.rx + 5) - 1, DISC.y + 8 + Math.sin(an) * (DISC.ry + 4) - 1, 2, 2); }
    if (!this.dsc.placed) { ellFill(ctx, DISC.x, DISC.y, 6, 3, '#c9c3d4'); stroke(ctx, `M${DISC.x} ${DISC.y} l0 -8`, { w: 1.4, double: false }); }
    // le disque : tenu au-dessus, puis posé
    const D = this.dsc; const lift = D.placed ? 0 : 1; if (lift) { ellFill(ctx, D.x + 10, D.y + 40, DISC.rx * 0.9, DISC.ry * 0.9, 'rgba(5,4,20,0.35)'); }
    disc(ctx, D.x, D.y, DISC.rx, DISC.ry, this.rot, 1, this.playing ? 0.3 : 0);
    if (!D.placed) reach(ctx, D.x + DISC.rx - 6, D.y + 10, { side: 1, pose: 'pinch', hand: 22, seed: 653 });
    // boutons, voyant
    stroke(ctx, ellP(340, 620, 12, 6) + ellP(368, 612, 8, 4), { w: 1.2, a: 0.8, seed: 654 }); ellFill(ctx, 360, 648, 3, 2, this.playing ? '#ff8a5a' : '#5a3a3a');
    // le bras de lecture
    const n = this.needle(); const lf = this.armLift * 10; obj(ctx, ellP(PIVOT.x, PIVOT.y, 18, 9), { w: 1.3, seed: 655, fill: '#6a6480' });
    ctx.globalAlpha = 0.35; ctx.strokeStyle = '#05040f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(PIVOT.x + 6, PIVOT.y + 8); ctx.lineTo(n.x + 6 + lf, n.y + 8 + lf); ctx.stroke(); ctx.globalAlpha = 1;
    stroke(ctx, `M${PIVOT.x} ${PIVOT.y} Q${N((PIVOT.x + n.x) / 2 + 10)} ${N((PIVOT.y + n.y) / 2 - lf)} ${N(n.x)} ${N(n.y - lf)}`, { w: 3, color: '#d9d4e4', double: false, halo: 0.6 });
    ctx.save(); ctx.translate(n.x, n.y - lf); ctx.rotate(this.armA - PI / 2 + 0.3); obj(ctx, 'M-7 -4 L7 -4 L6 10 L-6 10 Z', { w: 1.1, seed: 656, fill: '#3a3448' }); ctx.restore();
    stroke(ctx, `M${PIVOT.x - 20} ${PIVOT.y + 154} l14 0`, { w: 2, a: 0.7 }); // repose-bras
    if (this.drag?.kind === 'arm' || this.step === 'needle') { if (this.drag?.kind === 'arm') reach(ctx, n.x + 10, n.y - lf + 6, { side: 1, pose: 'pinch', hand: 18, seed: 657 }); }
    if (this.step === 'needle' && this.overDisc && this.drag) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, n.x, n.y, 20, 44, 0.4); ctx.globalCompositeOperation = 'source-over'; }
    // notes qui s'échappent du sillon
    for (const nt of this.notes) { const u = nt.u ?? 0; noteGlyph(ctx, nt.x, nt.y, nt.s * 1.4, nt.h, Math.sin(clamp(u, 0, 1) * PI) * 0.9, Math.sin(G.t * 2 + nt.ph) * 0.3, nt.kind); }
    if (this.playing && Math.random() < 0.015) this.spawnNote(n.x, n.y - 10, rand(-60, 20), rand(-90, -50));
  }
  draw(ctx) { if (this.view === 'sleeve') this.drawSleeve(ctx); else if (this.view === 'deck') this.drawDeck(ctx); else this.drawRoom(ctx); }
  light(ctx) {
    const t = G.t; const V = this.vibe; const pulse = this.pulse || 0;
    if (this.view === 'sleeve') { glow(ctx, 200, 300, 220, 30, 0.08); return; }
    if (this.view === 'deck') { glow(ctx, DISC.x, DISC.y, 200, 30, 0.08 + pulse * 0.06); if (this.playing) glow(ctx, this.needle().x, this.needle().y, 24, 40, 0.2 + pulse * 0.2); return; }
    // couchant par la fenêtre, lampe, guirlande qui s'allume
    const g = ctx.createLinearGradient(230, 470, 180, RF + 30); g.addColorStop(0, `hsla(20,90%,64%,${0.14 + V * 0.06})`); g.addColorStop(1, 'hsla(330,80%,60%,0)'); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(124, 470); ctx.lineTo(334, 470); ctx.lineTo(300, RF + 40); ctx.lineTo(40, RF + 40); ctx.closePath(); ctx.fill();
    shafts(ctx, [124, 470, 334, 470], [40, RF + 30, 300, RF + 30], 18, 0.05 + V * 0.03, t, 7, 22);
    glow(ctx, 372, 402, 90 + V * 40, 40, 0.22 + V * 0.14 + pulse * 0.03 * V); glow(ctx, 372, 402, 20, 44, 0.6); if (this.warmK > 0.02) glow(ctx, 200, 560, 260, 32, 0.09 * this.warmK); reflect(ctx, 372, RF, 40, 60, 0.12, 40);
    this.lights.forEach((l, i) => { const on = clamp(V * this.lights.length * 1.1 - i, 0, 1); if (on <= 0) return; const tw = 0.7 + 0.3 * Math.sin(t * 3 + i) + pulse * 0.3; glow(ctx, l.x, l.y, 14, l.h, 0.5 * on * tw); glow(ctx, l.x, l.y, 3, l.h, on); });
    if (this.playing) glow(ctx, 304, 596, 50 + pulse * 20, 30, 0.1 + pulse * 0.1);
    if (V > 0.05) { const hs = [340, 44, 200, 280, 120]; for (let i = 0; i < 5; i++) { const px = 200 + Math.sin(t * 0.3 + i * 1.7) * 170, py = 420 + Math.cos(t * 0.23 + i * 2.3) * 160; glow(ctx, px, py, 110 + 30 * Math.sin(t + i), hs[i], V * 0.09 * (0.7 + pulse * 0.5)); } }
    for (const n of this.notes) { const u = n.u ?? 0; glow(ctx, n.x, n.y, 16 * n.s, n.h, 0.25 * Math.sin(clamp(u, 0, 1) * PI)); }
    for (const w of this.waves) { const u = (G.t - w.t0) / 1.0; if (u < 0 || u > 1) continue; ctx.save(); ctx.translate(w.x, RF + 8); ctx.scale(1, 0.2); ctx.globalAlpha = (1 - u) * 0.85; ctx.strokeStyle = 'hsla(44,95%,74%,1)'; ctx.lineWidth = (4 * (1 - u) + 0.8) * 3; ctx.beginPath(); ctx.arc(0, 0, 26 + easeOut(u) * (80 + 40 * w.q), 0, TAU); ctx.stroke(); ctx.globalAlpha = (1 - u) * 0.3; ctx.lineWidth = 12 * (1 - u) * 3; ctx.stroke(); ctx.restore(); } ctx.globalAlpha = 1; // l'onde autour des pieds
    if (this.view === 'room' && this.danceOn && this.Z) { const hd = this.hero.head(); glow(ctx, hd.x, hd.y + 40, 120 + V * 80, [340, 44, 200][Math.floor(this.beats) % 3], (0.06 + V * 0.1) * (0.6 + pulse * 0.4) + this.flash * 0.1); const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.4 + V * 0.6, t, [44, 340], Math.sin(this.hero.ph)); }
  }
}

// ---------- Icônes des gommettes ----------
GOM.gateau.icon = (ctx) => {
  const P = (fn) => { ctx.beginPath(); fn(ctx); ctx.stroke(); }; const eye = (x, y, r = 0.045) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  // une part de gâteau, de la crème, une fraise
  P((c) => { c.moveTo(-0.5, 0.06); c.lineTo(0.48, -0.12); c.lineTo(0.5, 0.38); c.lineTo(-0.48, 0.5); c.closePath(); });
  P((c) => { c.moveTo(-0.5, 0.06); c.quadraticCurveTo(-0.2, -0.04, 0.1, -0.1); c.lineTo(0.48, -0.12); c.moveTo(-0.49, 0.24); c.lineTo(0.49, 0.1); });
  P((c) => { c.moveTo(-0.18, -0.02); c.quadraticCurveTo(-0.16, -0.22, 0, -0.2); c.quadraticCurveTo(0.14, -0.26, 0.18, -0.08); });
  P((c) => { c.moveTo(0.02, -0.2); c.bezierCurveTo(-0.24, -0.3, -0.2, -0.54, 0.02, -0.5); c.bezierCurveTo(0.24, -0.54, 0.28, -0.3, 0.02, -0.2); c.moveTo(-0.12, -0.52); c.lineTo(-0.04, -0.47); c.lineTo(0.02, -0.58); c.lineTo(0.08, -0.47); c.lineTo(0.16, -0.52); });
  for (const [sx, sy] of [[-0.06, -0.4], [0.08, -0.38], [0.01, -0.3]]) eye(sx, sy, 0.022);
  eye(-0.14, 0.3); eye(0.12, 0.27); ctx.beginPath(); ctx.arc(-0.01, 0.34, 0.07, 0.3, PI - 0.3); ctx.stroke();
};
GOM.danse.icon = (ctx) => {
  const P = (fn) => { ctx.beginPath(); fn(ctx); ctx.stroke(); };
  // un vinyle (sillons, étiquette, trou, reflet) et deux notes qui s'envolent
  ctx.beginPath(); ctx.arc(-0.08, 0.1, 0.46, 0, TAU); ctx.stroke(); ctx.save(); ctx.globalAlpha = 0.5; for (const r of [0.38, 0.31, 0.24]) { ctx.beginPath(); ctx.arc(-0.08, 0.1, r, 0, TAU); ctx.stroke(); } ctx.restore();
  ctx.beginPath(); ctx.arc(-0.08, 0.1, 0.15, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(-0.08, 0.1, 0.035, 0, TAU); ctx.fill();
  ctx.save(); ctx.globalAlpha = 0.85; ctx.lineWidth = 0.1; ctx.beginPath(); ctx.arc(-0.08, 0.1, 0.4, -2.5, -1.5); ctx.stroke(); ctx.beginPath(); ctx.arc(-0.08, 0.1, 0.4, 0.65, 1.2); ctx.stroke(); ctx.restore();
  ctx.beginPath(); ctx.ellipse(0.4, -0.34, 0.08, 0.06, -0.4, 0, TAU); ctx.fill(); P((c) => { c.moveTo(0.47, -0.36); c.lineTo(0.47, -0.66); c.quadraticCurveTo(0.58, -0.6, 0.62, -0.5); });
  ctx.beginPath(); ctx.ellipse(0.56, 0.04, 0.07, 0.05, -0.4, 0, TAU); ctx.fill(); P((c) => { c.moveTo(0.62, 0.02); c.lineTo(0.62, -0.22); });
};
