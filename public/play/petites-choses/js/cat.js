// Le chat : un seul modèle pour tout le jeu. Pelage crème et blanc, oreilles, queue et masque brun foncé, petite tache sombre sur
// le nez, grands yeux ronds, pattes arrondies aux coussinets roses. Un squelette simple (poitrine, hanche, tête, quatre pattes,
// queue) et des poses nommées entre lesquelles il se fond : debout, marche, assis, en miche, endormi, accroupi, saut, étirement,
// toilette, bâillement, pétrissage, sur le côté (le ventre offert aux caresses). Il respire, cligne des yeux, bouge les oreilles
// et la queue, ronronne (le corps vibre à peine) et son poil réagit à la main (petits traits qui se couchent puis se relèvent).
//
// Utilisation : const cat = new Cat('sit'); cat.pose('loaf', 0.8); cat.update(dt); cat.draw(ctx, x, y, s, { dir: -1 });
//   x, y : le sol sous le chat (le centre de son ventre) ; dir : −1 regarde à gauche (par défaut), +1 à droite.
// Réglages vivants : eyes (0 fermés … 1 ouverts), happy (yeux en arcs), sleepy, purr (0…1), wet (0…1), mouth (0…1),
//   earL / earR (1 = oreille qui frémit), look [−1…1], turn (la tête se tourne vers la caresse), gait (0…1, marche), kneadT (pétrit), hx/hy (poussée).
import { G } from './engine.js';
import { stroke, fill, blob, ink } from './ink.js';
import { tube } from './hero.js';
import { TAU, clamp, lerp, noise2, rand } from './util.js';

const N = (v) => +v.toFixed(1);
const PI = Math.PI;

// ---------- Couleurs : crème et blanc, brun foncé aux extrémités, rose aux coussinets ----------
const FUR = { base: '#f8edd9', wet: '#cdbfae', light: '#fffaf0', shade: '#dcc3a0', brown: '#6a4538', deep: '#3d2824', pink: '#f4a4aa', eye: '#2a1a1c', line: '#a98366', blaze: '#f7ead3' };
const mixC = (a, b, t) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = (s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t)); return `rgb(${c(16)},${c(8)},${c(0)})`; };
const rim = (ctx, polys, seed, w = 3.2) => stroke(ctx, polys, { w, seed, double: false, halo: 1.2 });
const fine = (ctx, d, o = {}) => stroke(ctx, d, { w: 1.1, color: FUR.line, a: 0.6, double: false, halo: 0, ...o });
function smoothClosed(pts, n = 5) { const out = []; const m = pts.length; for (let s = 0; s < m; s++) { const p0 = pts[(s - 1 + m) % m], p1 = pts[s], p2 = pts[(s + 1) % m], p3 = pts[(s + 2) % m];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } } out.push(out[0], out[1]); return out; }

/** Os à deux segments : `bd` = +1 le genou part vers l'avant (+x), −1 vers l'arrière (le coude du chat). */
function bone(a, f, l1, l2, bd) { const dx = f[0] - a[0], dy = f[1] - a[1]; const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01) || 0.01; const t = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - t * t));
  const ux = dx / d, uy = dy / d; let nx = -uy, ny = ux; if ((nx > 0) !== (bd > 0)) { nx = -nx; ny = -ny; } return [a[0] + ux * t + nx * h, a[1] + uy * t + ny * h]; }

// ---------- Les poses (le chat regarde vers +x ; le sol est à y = 0 ; unités : le chat debout mesure ~ 125 de haut) ----------
// ch / hp : poitrine et hanche (centre, rayon) ; hd : tête (centre, rotation, échelle) ; f1 f2 : pattes avant (loin / près) ;
// b1 b2 : pattes arrière ; chaque patte [x, y, rotation, coussinet visible 0…1] ; tb, tc : base et courbure de la queue ; arch : dos rond.
const P = (o) => o;
const POSES = {
  stand: P({ chx: 38, chy: -66, cr: 33, hpx: -44, hpy: -62, hr: 35, hdx: 88, hdy: -100, hrot: 0, hsc: 1, f1: [54, 0, 0, 0], f2: [34, 0, 0, 0], b1: [-62, 0, 0, 0], b2: [-34, 0, 0, 0], tb: 0.55, tc: 0.5, arch: 0, front: 0, belly: 0 }),
  sit: P({ chx: 30, chy: -72, cr: 32, hpx: -32, hpy: -38, hr: 42, hdx: 72, hdy: -118, hrot: -0.04, hsc: 1, f1: [46, 0, 0, 0], f2: [28, 0, 0, 0], b1: [-4, 0, 0, 0], b2: [8, 0, 0, 0], tb: -0.35, tc: -0.8, arch: 0, front: 1, belly: 0 }),
  loaf: P({ chx: 30, chy: -36, cr: 32, hpx: -40, hpy: -34, hr: 35, hdx: 84, hdy: -62, hrot: 0.05, hsc: 1, f1: [76, 0, 0, 0], f2: [58, 0, 0, 0], b1: [-34, 0, 0, 0], b2: [-16, 0, 0, 0], tb: -0.45, tc: -0.9, arch: 0.12, front: 1, belly: 0 }),
  sleep: P({ chx: 24, chy: -30, cr: 30, hpx: -38, hpy: -33, hr: 37, hdx: 70, hdy: -40, hrot: 0.38, hsc: 1, f1: [86, 0, 0, 0], f2: [66, 0, 0, 0], b1: [-34, 0, 0, 0], b2: [-14, 0, 0, 0], tb: -0.5, tc: -1.3, arch: 0.18, front: 1, belly: 0 }),
  crouch: P({ chx: 46, chy: -40, cr: 30, hpx: -44, hpy: -56, hr: 32, hdx: 92, hdy: -66, hrot: 0.1, hsc: 1, f1: [66, 0, 0, 0], f2: [48, 0, 0, 0], b1: [-56, 0, 0, 0], b2: [-36, 0, 0, 0], tb: 0.15, tc: 0.2, arch: 0.05, front: 0, belly: 0 }),
  air: P({ chx: 44, chy: -76, cr: 29, hpx: -50, hpy: -58, hr: 31, hdx: 98, hdy: -108, hrot: -0.22, hsc: 1, f1: [102, -78, 0.5, 0], f2: [84, -94, 0.4, 0], b1: [-104, -34, -0.4, 0], b2: [-88, -48, -0.4, 0], tb: 0.1, tc: -0.2, arch: -0.05, front: 0, belly: 0 }),
  stretch: P({ chx: 62, chy: -34, cr: 30, hpx: -42, hpy: -72, hr: 31, hdx: 106, hdy: -44, hrot: 0.25, hsc: 1, f1: [128, 0, 0, 0], f2: [108, 0, 0, 0], b1: [-54, 0, 0, 0], b2: [-36, 0, 0, 0], tb: 1.25, tc: 0.4, arch: -0.1, front: 0, belly: 0 }),
  groom: P({ chx: 30, chy: -70, cr: 29, hpx: -32, hpy: -36, hr: 37, hdx: 56, hdy: -84, hrot: 0.5, hsc: 1, f1: [46, 0, 0, 0], f2: [62, -60, 0.8, 0], b1: [-4, 0, 0, 0], b2: [8, 0, 0, 0], tb: -0.35, tc: -0.8, arch: 0.05, front: 1, belly: 0 }),
  yawn: P({ chx: 30, chy: -72, cr: 29, hpx: -32, hpy: -36, hr: 37, hdx: 70, hdy: -122, hrot: -0.42, hsc: 1.02, f1: [46, 0, 0, 0], f2: [28, 0, 0, 0], b1: [-4, 0, 0, 0], b2: [8, 0, 0, 0], tb: -0.35, tc: -0.8, arch: 0, front: 1, belly: 0 }),
  knead: P({ chx: 34, chy: -42, cr: 31, hpx: -40, hpy: -38, hr: 35, hdx: 86, hdy: -70, hrot: 0.12, hsc: 1, f1: [74, 0, 0, 0], f2: [58, 0, 0, 0], b1: [-34, 0, 0, 0], b2: [-16, 0, 0, 0], tb: 0.25, tc: 0.7, arch: 0.05, front: 0, belly: 0 }),
  // sur le côté, le ventre offert : la patte arrière en l'air (coussinets visibles), une patte avant qui attrape la main
  side: P({ chx: 40, chy: -40, cr: 33, hpx: -42, hpy: -44, hr: 36, hdx: 92, hdy: -60, hrot: -0.3, hsc: 1.03, f1: [60, -28, 0.4, 0], f2: [84, -76, -0.7, 1], b1: [-58, -70, -0.2, 0], b2: [-26, -98, -0.4, 1], tb: -0.4, tc: 1.1, arch: -0.15, front: 1, belly: 1 }),
};
const KEYS = ['chx', 'chy', 'cr', 'hpx', 'hpy', 'hr', 'hdx', 'hdy', 'hrot', 'hsc', 'tb', 'tc', 'arch', 'front', 'belly'];
const LEGS = ['f1', 'f2', 'b1', 'b2'];
const clone = (p) => { const o = {}; for (const k of KEYS) o[k] = p[k]; for (const l of LEGS) o[l] = [...p[l]]; return o; };
export const CAT_POSES = Object.keys(POSES);
/** Ajoute (ou règle) une pose : définePose('monitor', 'sit', { hdy: -130, f2: [30, -20, 0.3, 0] }) — les champs absents viennent de la pose de base. */
export function definePose(name, base, over = {}) { const b = clone(POSES[base]); POSES[name] = { ...b, ...over }; CAT_POSES.push(name); return POSES[name]; }

export class Cat {
  constructor(pose = 'sit', o = {}) {
    this.cur = clone(POSES[pose]); this.poseName = pose; this.home = pose; this.back = null; this.life = false; this.from = null; this.to = null; this.t0 = 0; this.dur = 1;
    Object.assign(this, { dir: -1, eyes: 1, happy: 0, sleepy: 0, earL: 0, earR: 0, purr: 0, wet: 0, mouth: 0, look: 0, turn: 0, gait: 0, gph: rand(0, TAU), kneadT: 0, knead: 0, hx: 0, hy: 0, breath: 0, tail: rand(0, TAU), lash: 0, blink: 0, nextBlink: rand(1.5, 3.5), eyeV: 1, earPose: 0, flick: [0, 0], groomT: 0, yawnT: -9, lick: 0, whisk: 0 }, o);
    this.ticks = Array.from({ length: 11 }, () => ({ b: 0, v: 0, j: rand(-0.7, 0.7) }));
  }
  /** Se fond vers une pose nommée en `dur` secondes. */
  pose(name, dur = 0.7) { if (!this.back) this.home = name; this.from = clone(this.cur); this.to = clone(POSES[name]); this.t0 = G.t; this.dur = Math.max(0.01, dur); this.poseName = name; return this; }
  /** Quelques instants plus tard, la pose est-elle atteinte ? */
  get settled() { return !this.to; }
  update(dt) {
    if (this.to) { let m = clamp((G.t - this.t0) / this.dur, 0, 1); m = m * m * (3 - 2 * m); for (const k of KEYS) this.cur[k] = lerp(this.from[k], this.to[k], m); for (const l of LEGS) for (let i = 0; i < 4; i++) this.cur[l][i] = lerp(this.from[l][i], this.to[l][i], m); if (m >= 1) this.to = null; }
    const sl = this.poseName === 'sleep' || this.poseName === 'loaf' ? 0.55 : 1;
    this.breath = Math.sin(G.t * (1.5 * sl + this.purr * 0.5)); this.tail += dt * (0.8 + (1 - this.purr) * 0.6);
    for (const k of ['earL', 'earR']) this[k] = Math.max(0, this[k] - dt * 3);
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = rand(2.2, 5.5); } this.blink = Math.max(0, this.blink - dt * 6);
    this.hx *= Math.exp(-dt * 4); this.hy *= Math.exp(-dt * 4); this.eyeV = lerp(this.eyeV, this.eyes, 1 - Math.exp(-dt * 6));
    for (const tk of this.ticks) { tk.v += (-tk.b * 120 - tk.v * 9) * dt; tk.b += tk.v * dt; }
    this.lash = Math.max(0, this.lash - dt * 0.8);
    if (this.kneadT > 0) { this.kneadT -= dt; this.knead += dt * 5.2; }
    if (this.gait > 0.02) this.gph += dt * (6 + this.gait * 5);
    if (this.yawnT > -9) { const u = (G.t - this.yawnT) / 2.2; this.mouth = u >= 0 && u < 1 ? Math.sin(u * PI) : 0; if (u >= 1) this.yawnT = -9; }
    if (this.groomT > 0) { this.groomT -= dt; this.lick = Math.sin(G.t * 9) * 0.5 + 0.5; } else this.lick = 0;
    // une oreille frémit de temps en temps, tout seul
    this.whisk -= dt; if (this.whisk <= 0) { this[Math.random() < 0.5 ? 'earL' : 'earR'] = 1; this.whisk = rand(3, 8); }
    if (this.life) this.lifeStep(dt);
  }
  /** Vie propre (à activer avec cat.life = true quand il est assis, en miche ou endormi) : bâille, fait sa toilette, s'étire, tourne la tête,
   *  cligne lentement, agite la queue ; puis reprend sa pose. Rien ne se passe pendant une transition ni une marche. */
  lifeStep(dt) {
    if (this.back && G.t >= this.back.at) { this.pose(this.back.name, 0.9); this.eyes = this.back.eyes ?? 1; this.look = 0; this.turn = 0; this.back = null; this.lifeT = rand(4, 8); return; }
    if (this.to || this.back || this.gait > 0.05 || this.kneadT > 0) return;
    this.lifeT = (this.lifeT ?? rand(3, 6)) - dt; if (this.lifeT > 0) return;
    const home = this.home || this.poseName; const r = Math.random();
    if (home === 'sit') {
      if (r < 0.28) { this.back = { at: G.t + 3.4, name: 'sit' }; this.pose('yawn', 0.7); this.yawnT = G.t + 0.5; }
      else if (r < 0.55) { this.back = { at: G.t + 4, name: 'sit' }; this.pose('groom', 0.8); this.groomT = 3; this.eyes = 0.4; }
      else if (r < 0.75) { this.back = { at: G.t + 3.6, name: 'sit' }; this.pose('stretch', 1.1); }
      else if (r < 0.9) { this.look = rand(-1, 1); this.turn = this.look; this.earL = 1; this.back = { at: G.t + 2.2, name: 'sit' }; }
      else { this.lash = 1; this.back = { at: G.t + 1.4, name: 'sit' }; }
    } else if (home === 'loaf') {
      if (r < 0.35) { this.eyes = 0.15; this.back = { at: G.t + 3, name: 'loaf', eyes: 1 }; }
      else if (r < 0.7) { this.back = { at: G.t + 3.6, name: 'loaf' }; this.pose('yawn', 0.9); this.yawnT = G.t + 0.6; }
      else { this.earR = 1; this.lash = 1; this.back = { at: G.t + 1.6, name: 'loaf' }; }
    } else { this.earL = 1; this.back = { at: G.t + 1.2, name: home }; }
    this.lifeT = rand(3, 7); this.lash = Math.max(0, this.lash);
  }
  /** Fait bâiller le chat (bouche grande ouverte, yeux plissés) — la pose assise et la tête haute sont à régler par la scène. */
  yawn() { this.yawnT = G.t; }
  /** Pétrit pendant `secs` secondes (pattes avant en alternance). */
  doKnead(secs = 4) { this.kneadT = secs; }
  /** Fait sa toilette pendant `secs` secondes (pose « groom » à demander séparément). */
  doGroom(secs = 3) { this.groomT = secs; }

  /** Poses des pattes à cet instant (marche et pétrissage s'y ajoutent). */
  legs() {
    const c = this.cur; const L = {}; for (const l of LEGS) L[l] = [...c[l]];
    const g = clamp(this.gait, 0, 1);
    if (g > 0.02) { const st = 22 * g, lift = 15 * g; const ph = this.gph; const seq = { f2: 0, b1: 0, f1: PI, b2: PI }; // diagonales : patte avant proche avec patte arrière lointaine
      for (const l of LEGS) { const a = ph + seq[l]; const s = Math.sin(a), up = Math.max(0, Math.cos(a)); L[l][0] += s * st; L[l][1] -= up * lift; L[l][2] += -0.35 * up * g; } }
    if (this.kneadT > 0) { const a = this.knead; for (const [l, ph] of [['f2', 0], ['f1', PI]]) { const u = Math.max(0, Math.sin(a + ph)); L[l][1] -= u * 14; L[l][0] += u * 8 - (1 - u) * 2; L[l][2] += u * 0.5; } }
    return L;
  }
  /** Quelques points du monde pour la scène : tête, dos (du cou à la croupe), pattes avant. */
  anchors(x, y, s, dir = this.dir) { const c = this.cur; const w = (px, py) => [x + px * s * dir, y + py * s]; const br = this.breath;
    return { head: w(c.hdx + this.hx * 0.4, c.hdy + this.hy * 0.4), chest: w(c.chx, c.chy), hip: w(c.hpx, c.hpy), spine: this.spineLocal(24, br).map(([px, py]) => w(px, py)), pawF: w(this.legs().f2[0], this.legs().f2[1]), pawF1: w(this.legs().f1[0], this.legs().f1[1]) }; }
  /** Ligne du dos (de la nuque à la croupe), en coordonnées locales, échantillonnée. */
  spineLocal(n = 24, breath = 0) {
    const c = this.cur; const A = [c.chx + c.cr * 0.45, c.chy - c.cr * (1 + breath * 0.02) + 1], B = [(c.chx + c.hpx) / 2, (c.chy + c.hpy) / 2 - (c.cr + c.hr) / 2 * 0.9 - c.arch * 28 - breath * 1.2 + 1], C = [c.hpx - c.hr * 0.4, c.hpy - c.hr * 0.96];
    const out = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; out.push([v * v * A[0] + 2 * v * u * B[0] + u * u * C[0], v * v * A[1] + 2 * v * u * B[1] + u * u * C[1]]); } return out;
  }

  /** Dessine le chat. (x, y) : le sol sous son ventre ; s : échelle ; o.dir : −1 vers la gauche (défaut), +1 vers la droite. */
  draw(ctx, x, y, s, o = {}) {
    const dir = o.dir ?? this.dir; const c = this.cur; const br = this.breath; const wet = clamp(this.wet, 0, 1); const purrJ = this.purr > 0.05 ? Math.sin(G.t * 160) * this.purr * 0.35 : 0;
    ctx.save(); ctx.translate(x + purrJ, y); ctx.scale(s * dir, s); ink.local = s * (o.local || 1);
    const base = mixC(FUR.base, FUR.wet, wet * 0.8), belly = mixC(FUR.light, '#bfb2a4', wet * 0.7), shade = mixC(FUR.shade, '#9a8a80', wet * 0.6);
    const col = { base, belly, shade, far: mixC(FUR.base, FUR.shade, 0.35 + wet * 0.2), dark: wet > 0 ? mixC(FUR.brown, '#4a3f44', wet * 0.5) : FUR.brown };
    const L = this.legs(); const hip = (w) => [c.hpx + (w === 'b1' ? -4 : 8), c.hpy + c.hr * 0.45], sh = (w) => [c.chx + (w === 'f1' ? 2 : 10), c.chy + c.cr * 0.5];
    const tailPts = this.tailPts(); const tailFront = false;
    const drawTail = () => this.drawTail(ctx, tailPts, col);
    if (!tailFront) drawTail();
    // pattes lointaines (un peu plus sombres)
    this.drawLeg(ctx, 'b1', hip('b1'), L.b1, col, true, 131); this.drawLeg(ctx, 'f1', sh('f1'), L.f1, col, true, 133);
    this.drawBody(ctx, col, br); this.drawFur(ctx, col, wet);
    // pattes proches
    this.drawLeg(ctx, 'b2', hip('b2'), L.b2, col, false, 135);
    if (tailFront) drawTail();
    this.drawLeg(ctx, 'f2', sh('f2'), L.f2, col, false, 137);
    this.drawHead(ctx, col, o);
    if (wet > 0.3) { ctx.fillStyle = `rgba(190,225,255,${0.5 * wet})`; for (const [dx, dy] of [[-30, -90], [10, -100], [50, -80], [-60, -50]]) { ctx.beginPath(); ctx.ellipse(dx, dy + Math.sin(G.t * 2 + dx) * 0.5, 1.6, 2.4, 0, 0, TAU); ctx.fill(); } }
    ctx.restore(); ink.local = 1;
  }

  tailPts() {
    const c = this.cur; const root = [c.hpx - c.hr * 0.82, c.hpy - c.hr * 0.2]; const out = [root]; let a = PI + c.tb; const seg = 17; let [px, py] = root;
    const sway = Math.sin(this.tail) * 0.28 * (1 - this.purr * 0.5) + this.lash * 0.7 * Math.sin(G.t * 16);
    for (let i = 1; i <= 7; i++) { const u = i / 7; a += -(c.tc / 7) + sway * 0.2 * u + Math.sin(this.tail * 1.3 - u * 2.6) * 0.1 * u; px += Math.cos(a) * seg; py += Math.sin(a) * seg; out.push([px, py]); }
    for (let i = 1; i < out.length; i++) out[i][1] = Math.min(-7, out[i][1]); // la queue ne passe jamais sous le sol
    return out;
  }
  drawTail(ctx, pts, col) {
    tube(ctx, pts, 24, 17, 125, { color: col.dark, w: 3 }); const e = pts[pts.length - 1], q = pts[pts.length - 2]; const a = Math.atan2(e[1] - q[1], e[0] - q[0]);
    stroke(ctx, `M${N(pts[2][0])} ${N(pts[2][1] - 3)} L${N(pts[4][0])} ${N(pts[4][1] - 3)}`, { w: 2.2, color: FUR.deep, a: 0.35, double: false, halo: 0 }); void a;
  }
  /** Une patte : cuisse/épaule, coude, patte ronde aux coussinets roses. `far` : côté lointain (plus sombre). Le haut de la patte se fond dans le corps (pas de contour là). */
  drawLeg(ctx, id, S, F, col, far, seed) {
    const front = id[0] === 'f'; const fx = F[0], fy = F[1]; const E = [fx, fy - 7]; const J = bone(S, E, 34, 34, front ? -1 : 1); const w0 = front ? 24 : 27, w1 = front ? 19 : 19; const n = 14;
    const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; pts.push([v * v * S[0] + 2 * v * u * J[0] + u * u * E[0], v * v * S[1] + 2 * v * u * J[1] + u * u * E[1]]); }
    const Lf = [], Rt = []; for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const w = lerp(w0, w1, i / n) / 2; Lf.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rt.push([pts[i][0] - nx * w, pts[i][1] - ny * w]); }
    const poly = [...Lf.flatMap((q) => q), ...Rt.slice().reverse().flatMap((q) => q)]; const c = far ? col.far : col.base; fill(ctx, [poly], c, 1, seed, 0.4);
    const i0 = Math.floor(n * 0.45); const out = []; for (let i = i0; i <= n; i++) out.push(Lf[i][0], Lf[i][1]); for (let i = n; i >= i0; i--) out.push(Rt[i][0], Rt[i][1]); stroke(ctx, [out], { w: far ? 2.4 : 3, seed, double: false, halo: 1 });
    // la patte : un petit galet arrondi, plus clair, avec ses coussinets si on la voit par en dessous
    ctx.save(); ctx.translate(fx, fy - 1); ctx.rotate(F[2]); const p = blob(5, 0, 15.5, 9.5, seed, 0.04, 18); rim(ctx, [p], seed + 1, far ? 2.4 : 3); fill(ctx, [p], far ? col.far : col.belly, 1, seed + 1, 0.4);
    if (!far) fine(ctx, 'M10 -1 l0 -5 M15 1 l1 -5', { a: 0.45 });
    if (F[3] > 0.05) { const k = F[3]; ctx.globalAlpha = k; ctx.fillStyle = FUR.pink; ctx.beginPath(); ctx.ellipse(5, 1.6, 5.6, 4, 0, 0, TAU); ctx.fill(); for (const [px, py] of [[-4, -2.6], [0, -5.6], [6, -5.8], [11, -3]]) { ctx.beginPath(); ctx.ellipse(px + 3, py + 1.4, 1.9, 2.2, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.restore();
  }
  drawBody(ctx, col, br) {
    const c = this.cur; const r1 = c.cr * (1 + br * 0.018), r2 = c.hr * (1 + br * 0.012); const mx = (c.chx + c.hpx) / 2, my = (c.chy + c.hpy) / 2, mr = (r1 + r2) / 2 * 0.9; const ar = c.arch * 28; const bl = 3 + (c.belly ? 6 : 0);
    const pts = [[c.chx + r1 * 0.98, c.chy + 3], [c.chx + r1 * 0.55, c.chy - r1 * 0.9], [c.chx - 4, c.chy - r1 - 1], [mx, my - mr - ar - br * 1.2], [c.hpx + r2 * 0.3, c.hpy - r2 - 1], [c.hpx - r2 * 0.85, c.hpy - r2 * 0.55], [c.hpx - r2 * 1.02, c.hpy + 4], [c.hpx - r2 * 0.6, c.hpy + r2 * 0.82], [c.hpx + r2 * 0.1, c.hpy + r2 * 0.98], [mx, my + mr * 0.88 + bl + br * 0.6], [c.chx - 6, c.chy + r1 * 0.96], [c.chx + r1 * 0.6, c.chy + r1 * 0.82]];
    for (const p of pts) p[1] = Math.min(p[1], 1.5); // jamais sous le sol
    const body = smoothClosed(pts, 5); rim(ctx, [body], 120); const bp = fill(ctx, [body], col.base, 1, 120, 0.4);
    ctx.save(); ctx.clip(bp);
    const g = ctx.createLinearGradient(0, -130, 0, 6); g.addColorStop(0, 'rgba(255,248,236,0.35)'); g.addColorStop(0.5, 'rgba(255,240,220,0)'); g.addColorStop(1, 'rgba(120,70,60,0.32)'); ctx.fillStyle = g; ctx.fillRect(-130, -140, 290, 150);
    // le dos un peu plus chaud, le ventre clair
    const sp = this.spineLocal(12, br); ctx.strokeStyle = 'rgba(190,140,100,0.20)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); sp.forEach(([px, py], i) => (i ? ctx.lineTo(px, py + 8) : ctx.moveTo(px, py + 8))); ctx.stroke();
    if (c.belly) { const b = blob(mx, my + 6, mr * 1.05, mr * 0.6, 3, 0.04, 20); fill(ctx, [b], col.belly, 0.9, 3, 0.3); }
    // la cuisse : un ovale doux sur la hanche
    const th = blob(c.hpx + 4, c.hpy + 6, r2 * 0.66, r2 * 0.74, 8, 0.03, 20); stroke(ctx, [th], { w: 1.3, color: FUR.line, a: 0.45, double: false, halo: 0 });
    ctx.restore();
  }
  /** Petites touffes le long du dos, couchées vers la queue ; elles se lèvent et retombent au passage de la main. */
  drawFur(ctx, col, wet) {
    const sp = this.spineLocal(24, this.breath); let fur = '';
    this.ticks.forEach((tk, i) => { const u = 0.06 + (i / (this.ticks.length - 1)) * 0.88; const k = u * 24; const a = sp[Math.floor(k)], b = sp[Math.min(24, Math.floor(k) + 1)]; const tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; const nx = ty / tl, ny = -tx / tl;
      const ang = Math.atan2(ty, tx) - 0.55 + tk.b + tk.j * wet * 1.3; const Lg = 5 + wet * 5; const px = a[0] + nx * 1, py = a[1] + ny * 1; fur += `M${N(px - Math.cos(ang) * 3)} ${N(py - Math.sin(ang) * 3)} Q${N(px + nx * 3)} ${N(py + ny * 3)} ${N(px + Math.cos(ang) * Lg + nx * 3)} ${N(py + Math.sin(ang) * Lg + ny * 3)} `; });
    stroke(ctx, fur, { w: 1.3, color: FUR.line, a: 0.7, double: false, seed: 121, halo: 0.4 });
    // une petite fraise de poil clair sur le poitrail
    const c = this.cur; fine(ctx, `M${N(c.chx + c.cr * 0.5)} ${N(c.chy + c.cr * 0.5)} l-6 5 M${N(c.chx + c.cr * 0.7)} ${N(c.chy + c.cr * 0.2)} l-7 4 M${N(c.chx + c.cr * 0.3)} ${N(c.chy + c.cr * 0.72)} l-5 6`, { a: 0.45 });
  }
  drawHead(ctx, col, o) {
    const c = this.cur; const br = this.breath; ctx.save(); ctx.translate(c.hdx + this.hx, c.hdy + this.hy + br * 0.5); ctx.rotate(c.hrot + this.hx * 0.01 + (this.lick * 0.06)); ctx.scale(c.hsc, c.hsc);
    const tn = clamp(this.turn, -1, 1) * 7 + 3; // la tête est vue de trois quarts, tournée vers l'avant
    const sq = clamp(this.happy, 0, 1);
    // le cou : un ovale qui relie la tête à la poitrine (sous la tête)
    // oreilles (brun foncé, intérieur rose, un duvet clair)
    for (const [side, fl] of [[-1, this.earL], [1, this.earR]]) { ctx.save(); ctx.translate(tn * 0.6 + side * 25, -27); ctx.rotate(side * (0.12 + fl * 0.45 + this.earPose * 0.2)); const e = smoothClosed([[-side * 12, 9], [side * 1, -30], [side * 8, -33], [side * 21, 7]], 4);
      rim(ctx, [e], 122 + side, 3); fill(ctx, [e], col.dark, 1, 122 + side, 0.5); const ie = smoothClosed([[-side * 4, 5], [side * 4, -20], [side * 12, 4]], 4); fill(ctx, [ie], FUR.pink, 0.9, 3, 0.2); fine(ctx, `M${side * 3} -9 l${side * 3} 6 M${side * 7} -11 l${side * 1} 7`, { color: FUR.light, a: 0.7 }); ctx.restore(); }
    // visage : large, rond, un peu aplati sous les joues duveteuses
    const hp = []; for (let k = 0; k < 30; k++) { const a = (k / 30) * TAU; const ch = Math.max(0, Math.sin(a)) * Math.abs(Math.cos(a)); const fl = ch > 0.22 ? Math.sin(k * 2.7) * 2.6 * ch : 0; hp.push([Math.cos(a) * (39 + ch * 9 + fl) + tn * 0.5, Math.sin(a) * (33 + fl * 0.5) + (Math.sin(a) > 0 ? 2 : 0)]); }
    const hd = smoothClosed(hp, 3); rim(ctx, [hd], 124); const hpth = fill(ctx, [hd], col.base, 1, 124, 0.3);
    ctx.save(); ctx.clip(hpth);
    // le masque brun : deux lobes autour des yeux, qui descendent jusqu'au museau ; une raie claire entre les yeux
    const mk = (cx, cy, rx, ry, a) => { const b = blob(cx, cy, rx, ry, 6 + cx, 0.04, 22); ctx.globalAlpha = a; fill(ctx, [b], col.dark, 1, 6, 0.2); ctx.globalAlpha = 1; };
    mk(tn - 16, 3, 15, 15, 0.95); mk(tn + 16, 3, 15, 15, 0.95); mk(tn, 9, 14, 17, 0.92); mk(tn, -9, 9, 7, 0.16);
    const gr = ctx.createRadialGradient(tn, 6, 6, tn, 6, 36); gr.addColorStop(0, 'rgba(61,40,36,0)'); gr.addColorStop(1, 'rgba(61,40,36,0.05)'); ctx.fillStyle = gr; ctx.fillRect(-50, -40, 100, 80);
    const bz = smoothClosed([[tn - 2.4, -26], [tn + 2.4, -26], [tn + 4, -2], [tn + 1.5, 15], [tn - 1.5, 15], [tn - 4, -2]], 4); fill(ctx, [bz], FUR.blaze, 0.95, 5, 0.1);
    // museau clair
    fill(ctx, [blob(tn - 9, 19, 11.5, 9, 4, 0.03, 18)], col.belly, 1, 4, 0.1); fill(ctx, [blob(tn + 9, 19, 11.5, 9, 7, 0.03, 18)], col.belly, 1, 7, 0.1);
    for (const bx of [-25, 25]) { const g2 = ctx.createRadialGradient(tn + bx, 16, 0, tn + bx, 16, 9); g2.addColorStop(0, 'rgba(244,150,160,0.38)'); g2.addColorStop(1, 'rgba(244,150,160,0)'); ctx.fillStyle = g2; ctx.fillRect(tn + bx - 9, 7, 18, 18); }
    ctx.restore();
    // yeux : grands, ronds, brun très foncé, deux reflets ; fermés ils dessinent un arc doux
    const op = clamp(this.eyeV * (1 - this.blink) * (1 - this.sleepy * 0.7), 0, 1); const lk = this.look * 3;
    for (const [i, ex] of [[0, tn - 16], [1, tn + 16]]) {
      if (op < 0.22 || sq > 0.5) stroke(ctx, `M${N(ex - 8)} 3 Q${N(ex)} ${sq > 0.5 ? -6 : 8} ${N(ex + 8)} 3`, { w: 2.1, color: FUR.eye, double: false, halo: 0 });
      else { const h = 10.5 * op; ctx.fillStyle = FUR.eye; ctx.beginPath(); ctx.ellipse(ex + lk, 2, 8.2, h, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(120,80,70,0.55)'; ctx.beginPath(); ctx.ellipse(ex + lk, 2 + h * 0.5, 5.4, h * 0.38, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,250,240,0.97)'; ctx.beginPath(); ctx.arc(ex + lk + 2.8, 2 - h * 0.42, 2.9 * Math.min(1, op + 0.2), 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(ex + lk - 2.8, 2 + h * 0.42, 1.4 * op, 0, TAU); ctx.fill(); }
      void i; }
    // nez : petite tache sombre ; bouche en « w » ; moustaches fines
    const nz = smoothClosed([[tn - 5.5, 12], [tn + 5.5, 12], [tn, 18]], 3); fill(ctx, [nz], FUR.deep, 1, 7, 0); fill(ctx, [blob(tn, 14, 3.6, 2.2, 9, 0.02, 12)], '#5a3a36', 0.8, 9, 0);
    const m = this.mouth; if (m > 0.1) { const mo = blob(tn, 25 + m * 3, 6 + m * 4, 3 + m * 8, 4, 0.02, 16); fill(ctx, [mo], '#7a3040', 1, 4, 0); fill(ctx, [blob(tn, 28 + m * 6, 4 + m * 2, 2 + m * 3, 5, 0.02, 12)], FUR.pink, 0.9, 5, 0); stroke(ctx, [mo], { w: 1.3, color: FUR.deep, double: false, halo: 0 }); }
    else stroke(ctx, `M${N(tn)} 18 L${N(tn)} 21 M${N(tn - 7)} 22 q3.5 4 7 0 q3.5 4 7 0`, { w: 1.2, color: FUR.deep, a: 0.85, double: false, halo: 0 });
    stroke(ctx, `M${N(tn - 22)} 17 Q${N(tn - 38)} 12 ${N(tn - 54)} 12 M${N(tn - 22)} 21 Q${N(tn - 38)} 22 ${N(tn - 52)} 27 M${N(tn + 22)} 17 Q${N(tn + 38)} 12 ${N(tn + 54)} 12 M${N(tn + 22)} 21 Q${N(tn + 38)} 22 ${N(tn + 52)} 27`, { w: 0.9, color: '#fff3df', a: 0.85, double: false, halo: 0.5 });
    ctx.restore();
  }
}

// ---------- Compatibilité : l'ancienne interface (catState / catUpdate / drawCat / spineWorld) passe par le même chat ----------
export function catState() { const c = new Cat('loaf'); c.dir = -1; return c; }
export function catUpdate(st, dt) { st.update(dt); }
export function drawCat(ctx, x, y, s, st, o = {}) { st.draw(ctx, x, y, s, o); }
export function spineWorld(x, y, s, breath = 0, st) { const c = st || new Cat('loaf'); return c.spineLocal(24, breath).map(([px, py]) => [x - px * s, y + py * s]); }
