// Le chien (Cookie) : de profil, tout rond, crème et caramel, grandes oreilles qui volent quand il court.
// Il halète, remue la queue (plus vite quand il est content), court en petites foulées bondissantes et saute.
import { G } from './engine.js';
import { stroke, fill, blob, ink } from './ink.js';
import { tube } from './hero.js';
import { TAU, clamp, lerp, rand } from './util.js';

const N = (v) => +v.toFixed(1);
const FUR = { base: '#f3e1c4', patch: '#d79a5e', dark: '#a8693a', eye: '#2b1b24', nose: '#3a2630', pink: '#ee8f98', line: '#8a5a3c' };
export function dogState() { return { run: 0, ph: 0, wag: 0, happy: 0.5, tongue: 0, ball: false, tilt: 0, air: 0, blink: 0, nextBlink: 2, ear: 0, earV: 0, look: 0, sit: 0 }; }
export function dogUpdate(st, dt, vx = 0) {
  st.ph += dt * (6 + st.run * 9); st.wag += dt * (8 + st.happy * 16);
  st.nextBlink -= dt; if (st.nextBlink < 0) { st.blink = 1; st.nextBlink = rand(2, 5); } st.blink = Math.max(0, st.blink - dt * 7);
  // les oreilles : un petit ressort qui traîne derrière la vitesse et les sauts
  const target = clamp(-vx / 400, -1, 1) * 0.8 + st.air * 0.9 + Math.sin(st.ph) * st.run * 0.25; st.earV += ((target - st.ear) * 120 - st.earV * 9) * dt; st.ear += st.earV * dt;
  st.tongue = lerp(st.tongue, st.ball ? 0 : clamp(st.run + st.happy * 0.6, 0, 1), 1 - Math.exp(-dt * 4));
}
const rim = (ctx, polys, seed) => stroke(ctx, polys, { w: 3.4, seed, double: false, halo: 1.3 });
const fine = (ctx, d, o = {}) => stroke(ctx, d, { w: 1.1, color: FUR.line, a: 0.6, double: false, halo: 0, ...o });
function smoothClosed(pts, n = 5) { const out = []; const m = pts.length; for (let s = 0; s < m; s++) { const p0 = pts[(s - 1 + m) % m], p1 = pts[s], p2 = pts[(s + 1) % m], p3 = pts[(s + 2) % m];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } } out.push(out[0], out[1]); return out; }

/** Le chien, pieds au sol en (x, y). dir : 1 regarde à droite, -1 à gauche. */
export function drawDog(ctx, x, y, s, st, dir = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s); ink.local = s;
  const run = st.run, ph = st.ph, air = st.air; const gallop = Math.sin(ph); const bounce = run * Math.abs(Math.sin(ph)) * 6 + air * 10;
  ctx.translate(0, -bounce); ctx.rotate(st.tilt + run * gallop * 0.06 - air * 0.18);
  const sit = st.sit; const happy = st.happy;
  // queue : un plumeau qui remue
  const wagA = Math.sin(st.wag) * (0.35 + happy * 0.45); const tx = -44, ty = -46 + sit * 8; const tl = 26;
  const tail = [[tx + 4, ty + 4], [tx - Math.cos(-0.9 + wagA) * tl * 0.6, ty + Math.sin(-0.9 + wagA) * tl * 0.6], [tx - Math.cos(-1.3 + wagA * 1.3) * tl, ty + Math.sin(-1.3 + wagA * 1.3) * tl]];
  tube(ctx, tail, 14, 8, 210, { color: FUR.patch });
  // pattes arrière et avant : petites foulées (paire avant / paire arrière en opposition), repliées en l'air
  const leg = (hx, hy, phase, front, seed, far) => { const sw = Math.sin(ph + phase) * run; const lift = Math.max(0, Math.cos(ph + phase)) * run * 8 + air * 10;
    const fx = hx + sw * 16 + (front ? air * 10 : -air * 12) - (front ? 0 : sit * 6), fy = -lift + (front ? 0 : -sit * 2); const kx = (hx + fx) / 2 + (front ? -3 : 4), ky = (hy + fy) / 2 - 2;
    tube(ctx, [[hx, hy], [kx, ky], [fx, fy - 4]], 13, 11, seed, { color: far ? FUR.patch : FUR.base });
    const pw = blob(fx + 3, fy - 3, 7, 4.5, seed, 0.05, 14); rim(ctx, [pw], seed); fill(ctx, [pw], far ? FUR.patch : FUR.base, 1, seed, 0.4); };
  leg(-26, -34 + sit * 10, 0.6, false, 212, true); leg(30, -30, 3.6, true, 213, true);
  // corps : un haricot rond et duveteux
  const body = smoothClosed([[-46, -40 + sit * 8], [-36, -62 + sit * 6], [0, -68], [34, -64], [48, -50], [42, -26], [10, -20], [-30, -22 + sit * 6]], 5);
  rim(ctx, [body], 214); const bp = fill(ctx, [body], FUR.base, 1, 214, 0.35);
  ctx.save(); ctx.clip(bp); fill(ctx, [blob(-10, -62, 26, 14, 9, 0.12)], FUR.patch, 0.9, 9, 0.3);
  const g = ctx.createLinearGradient(0, -70, 0, -18); g.addColorStop(0, 'rgba(255,240,215,0.2)'); g.addColorStop(1, 'rgba(90,40,50,0.28)'); ctx.fillStyle = g; ctx.fillRect(-60, -80, 120, 70); ctx.restore();
  fine(ctx, 'M-30 -30 l3 -5 l2 4 M-10 -24 l2 -5 l3 4 M14 -24 l2 -5 l3 4', { a: 0.45 });
  leg(-34, -30 + sit * 8, 0, false, 215, false); leg(24, -28, 3, true, 216, false);
  // tête
  ctx.save(); ctx.translate(46, -64 + sit * 2); ctx.rotate(-0.08 + st.look * 0.2 + Math.sin(ph * 2) * run * 0.04);
  // oreille du fond
  const ear = (side, seed) => { const a = 0.25 + st.ear * 1.1 + side * 0.08; ctx.save(); ctx.translate(-8 + side * 6, -16); ctx.rotate(a); const e = smoothClosed([[-6, 0], [6, -2], [8, 16], [2, 30], [-8, 26], [-10, 10]], 4); rim(ctx, [e], seed); fill(ctx, [e], FUR.patch, 1, seed, 0.5); ctx.restore(); };
  ear(-1, 217);
  const head = smoothClosed([[-22, 2], [-20, -18], [-4, -28], [14, -24], [24, -10], [38, -4], [40, 6], [30, 14], [6, 16], [-14, 14]], 4);
  rim(ctx, [head], 218); const hp = fill(ctx, [head], FUR.base, 1, 218, 0.3);
  ctx.save(); ctx.clip(hp); fill(ctx, [blob(-6, -12, 14, 12, 4, 0.1)], FUR.patch, 0.85, 4, 0.3); const gr = ctx.createRadialGradient(10, 6, 0, 10, 6, 9); gr.addColorStop(0, 'rgba(240,120,130,0.35)'); gr.addColorStop(1, 'rgba(240,120,130,0)'); ctx.fillStyle = gr; ctx.fillRect(0, -4, 20, 20); ctx.restore();
  // truffe, yeux, bouche
  const nose = blob(39, -2, 5, 4, 3, 0.05, 14); fill(ctx, [nose], FUR.nose, 1, 3, 0); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(38, -4, 1.2, 0, TAU); ctx.fill();
  const open = 1 - st.blink; if (happy > 0.85 && !st.ball) stroke(ctx, 'M8 -12 Q13 -18 18 -12', { w: 1.8, color: FUR.eye, double: false, halo: 0 });
  else { ctx.fillStyle = FUR.eye; ctx.beginPath(); ctx.ellipse(13 + st.look * 2, -11, 4.2, 5 * open, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,248,236,0.95)'; ctx.beginPath(); ctx.arc(14.6 + st.look * 2, -13, 1.6 * open, 0, TAU); ctx.fill(); }
  if (st.ball) { ctx.fillStyle = '#e8d24a'; ctx.beginPath(); ctx.arc(32, 12, 9, 0, TAU); ctx.fill(); stroke(ctx, 'M24 8 Q32 14 40 8', { w: 1, color: '#fff7c8', a: 0.8, double: false, halo: 0 }); stroke(ctx, [blob(32, 12, 9, 9, 6, 0.02, 18)], { w: 1.6, double: false, halo: 0.8 }); }
  else { fine(ctx, 'M38 4 Q32 10 22 8', { a: 0.8, color: FUR.eye }); if (st.tongue > 0.1) { const tg = smoothClosed([[24, 8], [32, 8], [32, 12 + st.tongue * 10], [27, 15 + st.tongue * 10]], 3); fill(ctx, [tg], FUR.pink, 1, 8, 0); fine(ctx, `M28 9 L28 ${N(12 + st.tongue * 8)}`, { color: '#c0606a', a: 0.6 }); } }
  ear(1, 219);
  ctx.restore();
  ctx.restore(); ink.local = 1;
}
