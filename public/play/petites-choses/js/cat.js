// Le chat : couché en « miche de pain », tête de face. Il respire, ronronne (le corps vibre à peine), bouge les
// oreilles, balance la queue, pétrit. Son poil réagit à la main (petits traits qui se couchent puis se relèvent).
import { G } from './engine.js';
import { stroke, fill, blob, NIGHT, INK, ink } from './ink.js';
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
export function drawCat(ctx, x, y, s, st, o = {}) {
  ctx.save(); ctx.translate(x + (st.purr > 0.05 ? Math.sin(G.t * 160) * st.purr * 0.35 : 0), y); ctx.scale(s, s); ink.local = s * (o.local || 1);
  const br = st.breath; const wash = o.wash ?? 'rose';
  // queue (derrière), qui se balance
  const tw = Math.sin(st.tail) * 10 * (1 - st.purr * 0.6) + (st.lash || 0) * 18 * Math.sin(G.t * 18);
  // corps
  const yb = (v) => N(v * (1 + br * 0.025));
  const body = `M-92 30 Q-102 ${yb(-40)} -70 ${yb(-58)} C-30 ${yb(-82)} 40 ${yb(-82)} 80 ${yb(-58)} C118 ${yb(-36)} 126 ${yb(0)} 110 32 Q40 54 -60 50 Q-92 48 -92 30 Z`;
  obj(ctx, body, { w: 1.6, seed: 120, wash, wa: 0.28 });
  // poil : petits traits le long du dos, couchés vers la queue, hérissés quand il est mouillé
  const sp = spineLocal(24, br); let fur = '';
  st.ticks.forEach((tk, i) => { const u = 0.08 + (i / (st.ticks.length - 1)) * 0.84; const k = u * 24; const a = sp[Math.floor(k)], b = sp[Math.min(24, Math.floor(k) + 1)]; const tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; const nx = ty / tl, ny = -tx / tl;
    const ang = Math.atan2(ty, tx) - 0.55 + tk.b + tk.j * st.wet * 1.2; const L = 7 + st.wet * 4; const px = a[0] + nx * 3, py = a[1] + ny * 3; fur += `M${N(px)} ${N(py)} L${N(px + Math.cos(ang) * L + nx * 4)} ${N(py + Math.sin(ang) * L + ny * 4)} `; });
  stroke(ctx, fur, { w: 1.1, a: 0.75, double: false, seed: 121 });
  if (st.wet > 0.3) stroke(ctx, 'M-20 -40 l6 9 M20 -30 l5 10 M60 -24 l4 9 M-50 -10 l6 8', { w: 1, a: st.wet * 0.5, double: false });
  // pattes (pétrissage)
  const k1 = st.kneadT > 0 ? Math.max(0, Math.sin(st.knead)) * 6 : 0, k2 = st.kneadT > 0 ? Math.max(0, -Math.sin(st.knead)) * 6 : 0;
  for (const [px, k] of [[-74, k1], [-46, k2]]) { const p = blob(px, 50 - k, 13, 7, px, 0.05, 16); obj(ctx, [p], { w: 1.4 }); }
  // queue enroulée devant le corps
  tube(ctx, [[100, 20], [N(146 + tw * 0.4), N(28 + tw * 0.5)], [N(128 + tw * 0.6), 62], [60, 62], [-8, N(56 + tw * 0.15)]], 17, 11, 125);
  // tête de face
  ctx.save(); ctx.translate(-112 + st.hx, -36 + st.hy + br * 0.6); ctx.rotate(st.hx * 0.01);
  for (const [side, fl] of [[-1, st.earL], [1, st.earR]]) { ctx.save(); ctx.translate(side * 24, -28); ctx.rotate(side * (fl * 0.5)); const e = `M${-side * 8} 6 L${side * 10} -28 L${side * 18} 4 Z`; obj(ctx, e, { w: 1.5, seed: 122 + side, wash, wa: 0.35 }); stroke(ctx, `M${side * 4} 0 L${side * 9} -16 L${side * 12} 0`, { w: 0.9, a: 0.5, double: false }); ctx.restore(); }
  const hd = blob(0, 0, 40, 36, 3, 0.03); obj(ctx, [hd], { w: 1.6, seed: 124, wash, wa: 0.28 });
  const open = clamp(st.eyes * (1 - st.blink), 0, 1); const lk = st.look * 3;
  for (const ex of [-15, 15]) {
    if (open < 0.3 || st.happy > 0.5) stroke(ctx, `M${ex - 7} 0 Q${ex} -6 ${ex + 7} 0`, { w: 1.5, double: false });
    else { const h = 5.5 * open; stroke(ctx, `M${ex - 7} -2 Q${ex} ${N(-2 - h)} ${ex + 7} -2 Q${ex} ${N(-2 + h)} ${ex - 7} -2`, { w: 1.3, double: false }); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex + lk, -2, 1.6, Math.max(0.5, 4.5 * open), 0, 0, TAU); ctx.fill(); }
  }
  stroke(ctx, 'M-3 9 L3 9 L0 13 Z M0 13 L0 16 M-6 16 q3 4 6 0 q3 4 6 0', { w: 1.1, double: false });
  stroke(ctx, 'M-16 12 L-44 7 M-16 16 L-42 19 M16 12 L44 7 M16 16 L42 19', { w: 0.8, a: 0.6, double: false });
  ctx.restore();
  ctx.restore(); ink.local = 1;
}
/** Point du dos en coordonnées du monde. */
export function spineWorld(x, y, s, breath = 0) { return spineLocal(24, breath).map(([px, py]) => [x + px * s, y + py * s]); }
