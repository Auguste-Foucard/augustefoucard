// Le chat : couché en « miche de pain », tête de face. Il respire, ronronne (le corps vibre à peine), bouge les
// oreilles, balance la queue, pétrit. Son poil réagit à la main (petits traits qui se couchent puis se relèvent).
import { G } from './engine.js';
import { stroke, fill, blob, grain, NIGHT, INK, ink } from './ink.js';
import { obj } from './draw.js';
import { tube } from './hero.js';
import { TAU, clamp, lerp, noise2, rand } from './util.js';

const N = (v) => +v.toFixed(1);
export function catState() {
  return { eyes: 1, happy: 0, earL: 0, earR: 0, tail: 0, purr: 0, wet: 1, kneadT: 0, knead: 0, hx: 0, hy: 0, breath: 0, ticks: Array.from({ length: 11 }, (_, i) => ({ b: 0, v: 0, j: rand(-0.7, 0.7) })), blink: 0, nextBlink: 2, look: 0 };
}
const SP = [[-70, -58], [-30, -82], [40, -82], [80, -58], [118, -36], [124, -4], [110, 30]];
function bez(p0, p1, p2, p3, t) { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; }
/** Ligne du dos (du cou à la croupe), en coordonnées locales, échantillonnée. */
export function spineLocal(n = 24, breath = 0) {
  const out = []; for (let i = 0; i <= n; i++) { const u = i / n; const p = u < 0.62 ? bez(SP[0], SP[1], SP[2], SP[3], u / 0.62) : bez(SP[3], SP[4], SP[5], SP[6], ((u - 0.62) / 0.38) * 0.55); out.push([p[0], p[1] * (1 + breath * 0.025)]); } return out;
}
export function catUpdate(st, dt) {
  st.breath = Math.sin(G.t * (1.6 + st.purr * 0.6)); st.tail += dt * (0.8 + (1 - st.purr) * 0.6);
  for (const k of ['earL', 'earR']) st[k] = Math.max(0, st[k] - dt * 3);
  st.nextBlink -= dt; if (st.nextBlink < 0) { st.blink = 1; st.nextBlink = rand(2.5, 6); } st.blink = Math.max(0, st.blink - dt * 6);
  st.hx *= Math.exp(-dt * 4); st.hy *= Math.exp(-dt * 4);
  for (const tk of st.ticks) { tk.v += (-tk.b * 120 - tk.v * 9) * dt; tk.b += tk.v * dt; }
  if (st.kneadT > 0) { st.kneadT -= dt; st.knead += dt * 6; }
}
// Pelage roux clair, ventre et museau crème, rayures de tigré, intérieur des oreilles et truffe roses.
const FUR = { base: '#dea06c', wet: '#b29684', light: '#f4d6ae', stripe: '#b06a3c', pink: '#ee9aa0', eye: '#2b1b24', line: '#8a4f34' };
const mixC = (a, b, t) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = (s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t)); return `rgb(${c(16)},${c(8)},${c(0)})`; };
const rim = (ctx, polys, seed) => stroke(ctx, polys, { w: 3.6, seed, double: false, halo: 1.3 });
const fine = (ctx, d, o = {}) => stroke(ctx, d, { w: 1.1, color: FUR.line, a: 0.65, double: false, halo: 0, ...o });
function smoothClosed(pts, n = 5) { const out = []; const m = pts.length; for (let s = 0; s < m; s++) { const p0 = pts[(s - 1 + m) % m], p1 = pts[s], p2 = pts[(s + 1) % m], p3 = pts[(s + 2) % m];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } } out.push(out[0], out[1]); return out; }

export function drawCat(ctx, x, y, s, st, o = {}) {
  ctx.save(); ctx.translate(x + (st.purr > 0.05 ? Math.sin(G.t * 160) * st.purr * 0.35 : 0), y); ctx.scale(s, s); ink.local = s * (o.local || 1);
  const br = st.breath; const wet = clamp(st.wet, 0, 1); const base = mixC(FUR.base, FUR.wet, wet * 0.8), belly = mixC(FUR.light, '#b9a596', wet * 0.7);
  const tw = Math.sin(st.tail) * 10 * (1 - st.purr * 0.6) + (st.lash || 0) * 18 * Math.sin(G.t * 18);
  const yb = (v) => v * (1 + br * 0.025);
  // corps : une miche bien ronde (le dos suit la ligne utilisée pour la caresse)
  const sp = spineLocal(24, br);
  const bodyPts = [[-96, 34], [-104, yb(-6)], ...[0, 4, 8, 12, 16, 20, 24].map((i) => [sp[i][0], sp[i][1] - 2]), [122, 10], [112, 38], [60, 54], [-10, 56], [-70, 52]];
  const body = smoothClosed(bodyPts, 5);
  // queue (derrière le corps, elle dépasse et revient devant)
  const tail = [[104, 26], [150 + tw * 0.4, 20 + tw * 0.5], [140 + tw * 0.6, 62], [70, 64], [-2, 58 + tw * 0.15]];
  rim(ctx, [body], 120);
  const bp = fill(ctx, [body], base, 1, 120, 0.35);
  ctx.save(); ctx.clip(bp);
  // ventre clair et ombre douce dessous, rayures du dos
  const g = ctx.createLinearGradient(0, -80, 0, 56); g.addColorStop(0, 'rgba(255,236,205,0.22)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(70,30,40,0.35)'); ctx.fillStyle = g; ctx.fillRect(-120, -100, 260, 170);
  let stripes = ''; for (const i of [5, 9, 13, 17, 21]) { const p = sp[i], q = sp[Math.min(24, i + 1)]; const ta = Math.atan2(q[1] - p[1], q[0] - p[0]); const nx = -Math.sin(ta), ny = Math.cos(ta); stripes += `M${N(p[0] - nx * 2)} ${N(p[1] - ny * 2)} q${N(nx * 14 + Math.cos(ta) * 6)} ${N(ny * 14 + Math.sin(ta) * 6)} ${N(nx * 26 + Math.cos(ta) * 2)} ${N(ny * 26 + Math.sin(ta) * 2)} `; }
  stroke(ctx, stripes, { w: 5, color: FUR.stripe, a: 0.55 - wet * 0.25, double: false, halo: 0, seed: 126 });
  ctx.restore();
  // poil : petites touffes le long du dos, couchées vers la queue, hérissées quand il est mouillé
  let fur = ''; st.ticks.forEach((tk, i) => { const u = 0.08 + (i / (st.ticks.length - 1)) * 0.84; const k = u * 24; const a = sp[Math.floor(k)], b = sp[Math.min(24, Math.floor(k) + 1)]; const tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; const nx = ty / tl, ny = -tx / tl;
    const ang = Math.atan2(ty, tx) - 0.5 + tk.b + tk.j * wet * 1.3; const L = 6 + wet * 5; const px = a[0] + nx * 1, py = a[1] + ny * 1; fur += `M${N(px - Math.cos(ang) * 3)} ${N(py - Math.sin(ang) * 3)} Q${N(px + nx * 3)} ${N(py + ny * 3)} ${N(px + Math.cos(ang) * L + nx * 4)} ${N(py + Math.sin(ang) * L + ny * 4)} `; });
  stroke(ctx, fur, { w: 1.4, a: 0.9, double: false, seed: 121, halo: 0.6 });
  if (wet > 0.3) { stroke(ctx, 'M-20 -40 l3 8 l3 -6 l3 7 M20 -30 l3 8 l3 -6 M60 -24 l3 8 l3 -5 M-50 -10 l3 7 l3 -6', { w: 1.1, color: FUR.line, a: wet * 0.6, double: false, halo: 0 });
    ctx.fillStyle = `rgba(190,225,255,${0.5 * wet})`; for (const [dx, dy] of [[-30, -50], [10, -60], [50, -40], [-60, 10]]) { ctx.beginPath(); ctx.ellipse(dx, dy + Math.sin(G.t * 2 + dx) * 0.5, 1.6, 2.4, 0, 0, TAU); ctx.fill(); } }
  // queue enroulée devant
  const tp = []; const TS = []; for (let i = 0; i < tail.length - 1; i++) for (let k = 0; k < 6; k++) { const u = k / 6; TS.push([lerp(tail[i][0], tail[i + 1][0], u), lerp(tail[i][1], tail[i + 1][1], u)]); } TS.push(tail[tail.length - 1]);
  tube(ctx, tail, 19, 13, 125, { color: base });
  stroke(ctx, `M${N(138 + tw * 0.5)} ${N(30 + tw * 0.4)} l8 4 M${N(134 + tw * 0.55)} 50 l9 -1 M96 63 l2 -8 M60 64 l2 -8`, { w: 3.2, color: FUR.stripe, a: 0.5, double: false, halo: 0 });
  // pattes avant (pétrissage)
  const k1 = st.kneadT > 0 ? Math.max(0, Math.sin(st.knead)) * 6 : 0, k2 = st.kneadT > 0 ? Math.max(0, -Math.sin(st.knead)) * 6 : 0;
  for (const [px, k] of [[-74, k1], [-48, k2]]) { const p = blob(px, 50 - k, 13, 8, px, 0.04, 18); rim(ctx, [p], 130); fill(ctx, [p], belly, 1, 130, 0.5); fine(ctx, `M${px - 4} ${54 - k} l0 -4 M${px + 3} ${54 - k} l0 -4`, { a: 0.5 }); }
  // tête de face : grosses joues duveteuses, oreilles roses, grands yeux
  ctx.save(); ctx.translate(-112 + st.hx, -36 + st.hy + br * 0.6); ctx.rotate(st.hx * 0.01);
  for (const [side, fl] of [[-1, st.earL], [1, st.earR]]) { ctx.save(); ctx.translate(side * 22, -26); ctx.rotate(side * (fl * 0.5)); const e = smoothClosed([[-side * 10, 8], [side * 4, -24], [side * 9, -28], [side * 18, 6]], 4); rim(ctx, [e], 122 + side); fill(ctx, [e], base, 1, 122 + side, 0.6);
    const ie = smoothClosed([[-side * 3, 4], [side * 5, -16], [side * 11, 3]], 4); fill(ctx, [ie], FUR.pink, 0.85, 3, 0.3); fine(ctx, `M${side * 4} -10 l${side * 3} 6 M${side * 7} -12 l${side * 1} 7`, { color: FUR.light, a: 0.7 }); ctx.restore(); }
  const headPts = []; for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; let rx = 41, ry = 34; const cheek = Math.max(0, Math.sin(a)) * Math.abs(Math.cos(a)); const fluff = cheek > 0.25 ? Math.sin(k * 2.6) * 2.6 * cheek : 0; headPts.push([Math.cos(a) * (rx + cheek * 8 + fluff), Math.sin(a) * (ry + fluff * 0.5) + (Math.sin(a) > 0 ? 2 : 0)]); }
  const hd = smoothClosed(headPts, 3); rim(ctx, [hd], 124); const hp = fill(ctx, [hd], base, 1, 124, 0.3);
  ctx.save(); ctx.clip(hp); fill(ctx, [blob(0, 14, 24, 15, 5, 0.05)], belly, 0.95, 5, 0.3); stroke(ctx, 'M-6 -32 l2 10 M0 -34 l0 11 M6 -32 l-2 10', { w: 3, color: FUR.stripe, a: 0.55, double: false, halo: 0 });
  for (const [bx, by] of [[-22, 10], [22, 10]]) { const gr = ctx.createRadialGradient(bx, by, 0, bx, by, 9); gr.addColorStop(0, 'rgba(240,130,140,0.35)'); gr.addColorStop(1, 'rgba(240,130,140,0)'); ctx.fillStyle = gr; ctx.fillRect(bx - 9, by - 9, 18, 18); } ctx.restore();
  const open = clamp(st.eyes * (1 - st.blink), 0, 1); const lk = st.look * 3;
  for (const ex of [-15, 15]) {
    if (open < 0.3 || st.happy > 0.5) stroke(ctx, `M${ex - 7} 0 Q${ex} -7 ${ex + 7} 0`, { w: 1.8, color: FUR.eye, double: false, halo: 0 });
    else { const h = 6.5 * open; ctx.fillStyle = FUR.eye; ctx.beginPath(); ctx.ellipse(ex + lk, -1, 6, h, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,248,236,0.95)'; ctx.beginPath(); ctx.arc(ex + lk + 2.2, -1 - h * 0.4, 1.9 * open, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(ex + lk - 2, -1 + h * 0.35, 0.9 * open, 0, TAU); ctx.fill(); }
  }
  const nose = [[-4, 8], [4, 8], [0, 12.5]]; fill(ctx, [smoothClosed(nose, 3)], FUR.pink, 1, 7, 0); fine(ctx, 'M0 12.5 L0 15.5 M-6 15 q3 4 6 0 q3 4 6 0', { color: FUR.eye, a: 0.75 });
  stroke(ctx, 'M-20 12 Q-34 8 -48 7 M-20 16 Q-34 17 -46 21 M20 12 Q34 8 48 7 M20 16 Q34 17 46 21', { w: 0.9, a: 0.75, double: false, halo: 0.5 });
  ctx.restore();
  ctx.restore(); ink.local = 1;
}
/** Point du dos en coordonnées du monde. */
export function spineWorld(x, y, s, breath = 0) { return spineLocal(24, breath).map(([px, py]) => [x + px * s, y + py * s]); }
