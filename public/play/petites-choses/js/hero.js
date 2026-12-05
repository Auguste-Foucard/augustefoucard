// Le personnage : une marionnette dessinée au trait, entièrement procédurale. Squelette minimal (bassin, buste, tête,
// mains et pieds en cinématique inverse), poses mélangées par angles, et une vie propre : respiration, clignements,
// petits changements de posture, mèche qui suit les mouvements de la tête. Sa « chaleur » intérieure (jamais affichée)
// ouvre peu à peu sa posture, son regard et son sourire.
import { stroke, fill, blob, NIGHT, INK, ink } from './ink.js';
import { TAU, clamp, lerp, rand, noise2, easeInOut } from './util.js';
import { G } from './engine.js';

const L = { torso: 62, neck: 37, ua: 31, fa: 30, th: 42, sh: 40, r: 25 };
const PI = Math.PI;
export const POSES = {
  lie: { ta: PI + 0.04, na: 0, ht: 0, ha: [-30, 4], hb: [-20, 8], fa: [70, 2], fb: [74, 6], look: 0, legs: 0, arms: 0 },
  sitBed: { ta: -PI / 2 + 0.1, na: 0.06, ht: 0.04, ha: [28, -4], hb: [40, 0], fa: [70, 2], fb: [74, 6], look: 0.3, legs: 0, arms: 1 },
  hug: { ta: -PI / 2 + 0.3, na: 0.28, ht: 0.12, ha: [40, -28], hb: [46, -24], fa: [46, 8], fb: [55, 10], look: 0.45, legs: 1, arms: 1 },
  hold: { ta: -PI / 2 + 0.2, na: 0.42, ht: 0.18, ha: [42, -30], hb: [52, -27], fa: [46, 8], fb: [55, 10], look: 0.55, legs: 1, arms: 1 },
  table: { ta: -PI / 2 + 0.08, na: 0.1, ht: 0.04, ha: [50, -54], hb: [60, -52], fa: [40, 64], fb: [50, 66], look: 0.5, legs: 1, arms: 1 },
  sip: { ta: -PI / 2 + 0.02, na: 0.2, ht: 0.12, ha: [30, -82], hb: [40, -80], fa: [40, 64], fb: [50, 66], look: 0.55, legs: 1, arms: 1 },
};
const KEYS = ['ta', 'na', 'ht', 'look', 'legs', 'arms']; const PTS = ['ha', 'hb', 'fa', 'fb'];
const clone = (p) => ({ ...p, ha: [...p.ha], hb: [...p.hb], fa: [...p.fa], fb: [...p.fb] });

/** Articulation à deux segments : renvoie le coude (ou le genou). */
function ik(rx, ry, tx, ty, a, b, bend) {
  const dx = tx - rx, dy = ty - ry; const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.5, a + b - 0.5); const th = Math.atan2(dy, dx);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)); return [rx + Math.cos(th + bend * al) * a, ry + Math.sin(th + bend * al) * a];
}
/** Spline passant par les articulations, échantillonnée. */
function spline(P, n = 8) {
  const out = []; const m = P.length;
  for (let s = 0; s < m - 1; s++) { const p0 = P[Math.max(0, s - 1)], p1 = P[s], p2 = P[s + 1], p3 = P[Math.min(m - 1, s + 2)];
    for (let k = s ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
  return out;
}
/** Membre en tube (manche, jambe de pantalon) : rempli de nuit, contour ouvert côté épaule pour se fondre dans le buste. */
export function tube(ctx, joints, w0, w1, seed = 0) {
  const S = spline(joints); const n = S.length; const Lft = [], Rgt = [];
  for (let i = 0; i < n; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const w = lerp(w0, w1, i / (n - 1)) / 2;
    Lft.push(S[i][0] + nx * w, S[i][1] + ny * w); Rgt.push(S[i][0] - nx * w, S[i][1] - ny * w); }
  const e = S[n - 1], p = S[n - 2]; const ang = Math.atan2(e[1] - p[1], e[0] - p[0]); const cap = []; for (let k = 0; k <= 6; k++) { const a = ang + PI / 2 - (k / 6) * PI; cap.push(e[0] + Math.cos(a) * w1 / 2, e[1] + Math.sin(a) * w1 / 2); }
  const rev = []; for (let i = Rgt.length - 2; i >= 0; i -= 2) rev.push(Rgt[i], Rgt[i + 1]);
  const outline = [...Lft, ...cap, ...rev]; fill(ctx, [outline], NIGHT, 1, seed); stroke(ctx, [outline], { w: 1.5, seed });
}

/** Tête seule (aussi utilisée dans les vignettes du pilote automatique). o : look, open, closed, smile, worry, blush, tuft, mouth */
export function drawHead(ctx, x, y, rot, o = {}) {
  const { look = 0, open = 1, smile = 0, worry = 0, blush = 0, tuft = [0, 0], mouth = 0, seed = 3 } = o; const r = L.r;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const head = blob(0, 0, r, r * 1.04, seed, 0.025); fill(ctx, [head]); stroke(ctx, [head], { w: 1.6, seed });
  // oreille, côté nuque
  stroke(ctx, `M${-19 + look * 3} ${-1} Q${-27 + look * 3} 3 ${-19 + look * 3} 11`, { w: 1.3, seed: seed + 1 });
  // cheveux : une calotte bosselée et une frange en deux mouvements, plus la mèche rebelle
  const cap = []; for (let k = 0; k <= 16; k++) { const a = PI * 1.06 + (k / 16) * PI * 0.92; const rr = r + 3 + Math.sin(k * 1.7 + seed) * 1.6; cap.push(Math.cos(a) * rr, Math.sin(a) * rr * 1.04); }
  const fx = look * 6; cap.push(r * 0.9, -8, 12 + fx, -12, 5 + fx, -9, -2 + fx, -15, -12 + fx, -9, -22, -4);
  fill(ctx, [cap], NIGHT, 1, seed); stroke(ctx, [cap], { w: 1.5, seed: seed + 2 });
  stroke(ctx, `M${-6 + fx} -24 Q${0 + fx} -18 ${4 + fx} -20 M${8 + fx} -26 Q${12 + fx} -20 ${16 + fx} -19`, { w: 1, a: 0.6, seed: seed + 3 });
  stroke(ctx, `M2 -29 Q${4 + tuft[0] * 0.5} ${-36 + tuft[1] * 0.5} ${8 + tuft[0]} ${-40 + tuft[1]} M-3 -29 Q${-4 + tuft[0] * 0.4} ${-35 + tuft[1] * 0.4} ${-1 + tuft[0] * 0.8} ${-38 + tuft[1] * 0.8}`, { w: 1.4, seed: seed + 4 });
  // visage
  const e0 = -9 + look * 13, e1 = 9 + look * 10, ey = 3, cx = look * 11;
  if (blush > 0.02) { ctx.globalAlpha = 0.28 * blush; ctx.fillStyle = 'hsl(350,75%,78%)'; ctx.beginPath(); ctx.ellipse(e0 - 1, 11, 4.5, 2.6, 0, 0, TAU); ctx.ellipse(e1 + 1, 11, 5, 2.8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  for (const ex of [e0, e1]) {
    if (open < 0.28) { const happy = smile > 0.35; stroke(ctx, happy ? `M${ex - 3.6} ${ey + 1} Q${ex} ${ey - 3} ${ex + 3.6} ${ey + 1}` : `M${ex - 3.6} ${ey} Q${ex} ${ey + 3.2} ${ex + 3.6} ${ey}`, { w: 1.4, double: false }); }
    else { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex, ey, 2.3, 2.9 * open, 0, 0, TAU); ctx.fill(); if (open < 0.82) stroke(ctx, `M${ex - 3.4} ${ey - 2.9 * open} L${ex + 3.4} ${ey - 2.9 * open}`, { w: 1.1, double: false }); }
    const inner = ex < cx ? 1 : -1; const wy = worry * 2.6; // sourcils : l'intérieur se relève quand il est soucieux
    stroke(ctx, `M${ex - 4 * inner} ${-6 + worry * 0.8} L${ex + 3.6 * inner} ${-7.2 - wy}`, { w: 1.3, double: false, seed: ex });
  }
  if (look > 0.2) stroke(ctx, `M${6 + look * 15} 6 Q${9 + look * 15} 9.5 ${6 + look * 15} 10.5`, { w: 1.1, double: false, a: 0.8 });
  const mx = look * 12 + 1, my = 15;
  if (mouth > 0.15) { ctx.fillStyle = INK; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(mx, my, 1.8 + mouth, 1.2 + mouth * 1.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  else { const w = 7 + Math.max(0, smile) * 3, c = smile * 3; stroke(ctx, `M${mx - w / 2} ${my - c * 0.4} Q${mx} ${my + c * 1.7} ${mx + w / 2} ${my - c * 0.4}`, { w: 1.3, double: false }); }
  ctx.restore();
}

export class Hero {
  constructor(o = {}) {
    Object.assign(this, { x: 200, y: 600, s: 1.3, flip: 1 }, o);
    this.cur = clone(POSES[o.pose || 'hug']); this.from = null; this.to = null; this.t0 = 0; this.dur = 1;
    this.ph = rand(TAU); this.rate = 1; this.amp = 1; this.blink = 0; this.nextBlink = rand(1.5, 3.5); this.close = 0; this.closeT = 0;
    this.smileX = 0; this.worryX = 0; this.blushX = 0; this.mouth = 0; this.hunchK = 1; this.reach = { a: null, b: null }; this.rw = { a: 0, b: 0 };
    this.shift = 0; this.shiftT = 0; this.nextShift = rand(4, 8); this.tuft = [0, 0]; this.tv = [0, 0]; this.prevHd = null; this.sighT = -9; this.J = null; this.lookX = 0;
    this.update(0);
  }
  pose(name, dur = 1.2) { this.from = clone(this.cur); this.to = clone(POSES[name]); this.t0 = G.t; this.dur = dur; this.poseName = name; }
  sigh() { this.sighT = G.t; }
  /** Pose intermédiaire pilotée directement (le joueur tire le personnage d'une pose à l'autre). */
  blend(a, b, m) { const A = POSES[a], B = POSES[b]; this.to = null; for (const k of KEYS) this.cur[k] = lerp(A[k], B[k], m); for (const k of PTS) for (let i = 0; i < 2; i++) this.cur[k][i] = lerp(A[k][i], B[k][i], m); }
  /** Une main va saisir un point du monde (w : 0 = pose normale, 1 = la main y est). */
  grab(hand, x, y, w = 1) { this.reach[hand] = x === null ? null : { x, y, w }; }
  toLocal(wx, wy) { return [(wx - this.x) / (this.s * this.flip), (wy - this.y) / this.s]; }
  toWorld(p) { return { x: this.x + p[0] * this.s * this.flip, y: this.y + p[1] * this.s }; }
  update(dt) {
    if (this.to) { const m = easeInOut((G.t - this.t0) / this.dur); for (const k of KEYS) this.cur[k] = lerp(this.from[k], this.to[k], m); for (const k of PTS) for (let i = 0; i < 2; i++) this.cur[k][i] = lerp(this.from[k][i], this.to[k][i], m); if (m >= 1) this.to = null; }
    const p = this.cur; const w = G.warm;
    this.ph += (dt * TAU) / (4.2 / this.rate); const b = Math.sin(this.ph) * this.amp;
    // clignements
    this.nextBlink -= dt; if (this.nextBlink <= 0) { this.blink = 1; this.nextBlink = rand(2.2, 5.5) * (Math.random() < 0.15 ? 0.15 : 1); }
    this.blink = Math.max(0, this.blink - dt * 7);
    this.close = lerp(this.close, this.closeT, 1 - Math.exp(-dt * 3));
    // petits changements de posture
    this.nextShift -= dt; if (this.nextShift <= 0) { this.shiftT = rand(-1, 1); this.nextShift = rand(5, 9); }
    this.shift = lerp(this.shift, this.shiftT, 1 - Math.exp(-dt * 1.2));
    const sg = clamp((G.t - this.sighT) / 2.2, 0, 1); const sighK = sg > 0 && sg < 1 ? Math.sin(sg * PI) : 0;
    const hunch = (1 - w) * this.hunchK;
    const ta = p.ta + hunch * 0.1 + b * 0.012 + this.shift * 0.025 + sighK * 0.06; const na = p.na + hunch * 0.16 + this.shift * 0.04 + sighK * 0.12 + noise2(G.t * 0.21, 3) * 0.05;
    const ux = Math.cos(ta), uy = Math.sin(ta), nx = -uy, ny = ux;
    const pel = [0, 0]; const ch = [ux * (L.torso + b * 1.2 - sighK * 2), uy * (L.torso + b * 1.2 - sighK * 2)];
    const hd = [ch[0] + Math.cos(ta + na) * L.neck, ch[1] + Math.sin(ta + na) * L.neck + b * 0.4];
    const rot = ta + na + PI / 2 + p.ht + hunch * 0.06 + noise2(G.t * 0.17, 7) * 0.04;
    const shA = [ch[0] - ux * 7 - nx * 9, ch[1] - uy * 7 - ny * 9], shB = [ch[0] - ux * 7 + nx * 8, ch[1] - uy * 7 + ny * 8];
    const hand = (k, sh) => { let t = [p[k][0] + b * 0.6, p[k][1] - b * 0.8]; const R = this.reach[k === 'ha' ? 'a' : 'b']; const key = k === 'ha' ? 'a' : 'b';
      this.rw[key] = lerp(this.rw[key], R ? R.w : 0, 1 - Math.exp(-dt * 6)); if (R || this.rw[key] > 0.01) { const tl = R ? this.toLocal(R.x, R.y) : t; this._last = tl; t = [lerp(t[0], tl[0], this.rw[key]), lerp(t[1], tl[1], this.rw[key])]; }
      return [t, ik(sh[0], sh[1], t[0], t[1], L.ua, L.fa, 1)]; };
    const [hA, eA] = hand('ha', shA), [hB, eB] = hand('hb', shB);
    const hipA = [-nx * 5, -ny * 5], hipB = [nx * 5, ny * 5];
    const kA = ik(hipA[0], hipA[1], p.fa[0], p.fa[1], L.th, L.sh, -1), kB = ik(hipB[0], hipB[1], p.fb[0], p.fb[1], L.th, L.sh, -1);
    // mèche : un petit ressort qui traîne derrière les mouvements de la tête
    const hw = this.toWorld(hd); if (this.prevHd && dt > 0) { const vx = (hw.x - this.prevHd.x) / dt, vy = (hw.y - this.prevHd.y) / dt;
      for (let i = 0; i < 2; i++) { const target = -(i ? vy : vx) * 0.05; this.tv[i] += ((target - this.tuft[i]) * 90 - this.tv[i] * 7) * dt; this.tuft[i] = clamp(this.tuft[i] + this.tv[i] * dt, -7, 7); } }
    this.prevHd = hw;
    this.J = { pel, ch, hd, rot, ux, uy, nx, ny, shA, shB, hA, eA, hB, eB, hipA, hipB, kA, kB, b, sighK };
  }
  get look() { return clamp(this.cur.look + this.shift * 0.06 + this.lookX, -1, 1); }
  face() {
    const w = G.warm; const J = this.J;
    return { look: this.look, open: clamp(lerp(0.6, 1, Math.min(1, w * 1.6)) * (1 - this.blink) * (1 - this.close), 0, 1), smile: clamp(lerp(-0.25, 0.5, w) + this.smileX, -1, 1),
      worry: clamp(lerp(0.9, 0, Math.min(1, w * 1.5)) + this.worryX, 0, 1), blush: clamp((w - 0.45) * 2 + this.blushX, 0, 1), tuft: this.tuft, mouth: Math.max(this.mouth, J.sighK * 0.7) };
  }
  chest() { const J = this.J; return this.toWorld([J.ch[0] * 0.66 + J.nx * 4, J.ch[1] * 0.66 + J.ny * 4]); }
  head() { return this.toWorld(this.J.hd); }
  hand(k = 'b') { return this.toWorld(k === 'a' ? this.J.hA : this.J.hB); }
  draw(ctx, between) {
    const J = this.J; const p = this.cur; const enter = () => { ctx.save(); ctx.translate(this.x, this.y); ctx.scale(this.s * this.flip, this.s); ink.local = this.s; }; const leave = () => { ctx.restore(); ink.local = 1; };
    const arm = (sh, el, h, seed) => { tube(ctx, [sh, el, h], 13.5, 11, seed); const a = Math.atan2(h[1] - el[1], h[0] - el[0]); const hx = h[0] + Math.cos(a) * 5, hy = h[1] + Math.sin(a) * 5;
      const m = blob(hx, hy, 6.8, 6.2, seed, 0.05, 18); fill(ctx, [m]); stroke(ctx, [m], { w: 1.3, seed }); };
    const leg = (hip, k, f, seed) => { tube(ctx, [hip, k, f], 16, 13, seed); const m = blob(f[0] + 5, f[1] + 1, 10, 5.6, seed, 0.05, 18); fill(ctx, [m]); stroke(ctx, [m], { w: 1.3, seed }); };
    enter();
    if (p.arms > 0.5) arm(J.shA, J.eA, J.hA, 11);
    if (p.legs > 0.5) leg(J.hipA, J.kA, p.fa, 21);
    // buste : un pull ample
    const { ch, ux, uy, nx, ny } = J; const P = (bx, by, n, u) => [+(bx + nx * n + ux * u).toFixed(1), +(by + ny * n + uy * u).toFixed(1)];
    const TB = P(ch[0], ch[1], -19, 2), TF = P(ch[0], ch[1], 17, 2), BB = P(0, 0, -18, -5), BF = P(0, 0, 17, -5); const hunch = (1 - G.warm) * this.hunchK;
    const c1 = P(TB[0], TB[1], 7, 8), c2 = P(TF[0], TF[1], -6, 8), c3 = P(TF[0], TF[1], 6, -22), c4 = P(BF[0], BF[1], 4, 20), c5 = P(BB[0], BB[1], -4, 22), c6 = P(TB[0], TB[1], -6 - hunch * 4, -16);
    const d = `M${TB} C${c1} ${c2} ${TF} C${c3} ${c4} ${BF} Q${P(0, 0, 0, -8)} ${BB} C${c5} ${c6} ${TB}`.replace(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g, '$1 $2');
    fill(ctx, d); stroke(ctx, d, { w: 1.6, seed: 5 });
    const col = P(ch[0], ch[1], -7, 1), cor = P(ch[0], ch[1], 8, 1), coc = P(ch[0], ch[1], 1, -5);
    stroke(ctx, `M${col[0]} ${col[1]} Q${coc[0]} ${coc[1]} ${cor[0]} ${cor[1]}`, { w: 1.2, a: 0.8 });
    if (p.legs > 0.5) leg(J.hipB, J.kB, p.fb, 23);
    drawHead(ctx, J.hd[0], J.hd[1], J.rot, this.face());
    leave();
    if (between) between(ctx);
    if (p.arms > 0.5) { enter(); arm(J.shB, J.eB, J.hB, 13); leave(); }
  }
}
