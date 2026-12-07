// Le chat : un seul modèle pour tout le jeu. Un chaton crème au poil duveteux, le dos à peine fauve, oreilles arrondies et queue
// touffue brunes, un masque brun très doux autour des yeux (fondu, jamais de grosses taches), un liseré crème sur le front,
// un petit museau blanc, une petite truffe sombre ; des yeux doux (bleu nuit, deux reflets), des pattes rondes aux coussinets roses. Un squelette simple (poitrine, hanche, tête, quatre pattes,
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
const FUR = { base: '#f9eedb', wet: '#cdbfae', light: '#fffaf2', shade: '#e3c9a2', fawn: '#d7b48a', brown: '#6b4a3a', deep: '#3a2622', pink: '#f4a4aa', eye: '#2a2238', iris: '#4e5384', line: '#b08c6c', blaze: '#fbf1df', mask: [112, 78, 60] };
const MASK = (a) => `rgba(${FUR.mask[0]},${FUR.mask[1]},${FUR.mask[2]},${a})`;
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
// b1 b2 : pattes arrière ; chaque patte [x, y, rotation, coussinet visible 0…1] ; tb, tc : base et courbure de la queue ; arch : dos rond ;
// wrap : la queue s'enroule autour de lui, posée au sol devant les pattes (assis, en miche, endormi).
const P = (o) => o;
const POSES = {
  stand: P({ chx: 36, chy: -66, cr: 32, hpx: -36, hpy: -62, hr: 34, hdx: 84, hdy: -102, hrot: 0, hsc: 1, f1: [50, 0, 0, 0], f2: [32, 0, 0, 0], b1: [-52, 0, 0, 0], b2: [-28, 0, 0, 0], tb: 0.9, tc: 0.7, arch: 0, front: 0, belly: 0, wrap: 0 }),
  sit: P({ chx: 22, chy: -72, cr: 30, hpx: -16, hpy: -40, hr: 40, hdx: 40, hdy: -124, hrot: -0.05, hsc: 1, f1: [36, 0, 0, 0], f2: [19, 0, 0, 0], b1: [-12, 0, 0, 0], b2: [3, 0, 0, 0], tb: -0.3, tc: -1.9, arch: 0, front: 1, belly: 0, wrap: 1 }),
  loaf: P({ chx: 28, chy: -36, cr: 32, hpx: -34, hpy: -34, hr: 34, hdx: 78, hdy: -64, hrot: 0.05, hsc: 1, f1: [70, 0, 0, 0], f2: [54, 0, 0, 0], b1: [-28, 0, 0, 0], b2: [-12, 0, 0, 0], tb: -0.45, tc: -0.9, arch: 0.12, front: 1, belly: 0, wrap: 0.85 }),
  sleep: P({ chx: 22, chy: -30, cr: 30, hpx: -32, hpy: -33, hr: 36, hdx: 64, hdy: -40, hrot: 0.38, hsc: 1, f1: [80, 0, 0, 0], f2: [62, 0, 0, 0], b1: [-30, 0, 0, 0], b2: [-12, 0, 0, 0], tb: -0.5, tc: -1.3, arch: 0.18, front: 1, belly: 0, wrap: 1 }),
  crouch: P({ chx: 42, chy: -40, cr: 30, hpx: -38, hpy: -54, hr: 32, hdx: 88, hdy: -68, hrot: 0.1, hsc: 1, f1: [62, 0, 0, 0], f2: [46, 0, 0, 0], b1: [-50, 0, 0, 0], b2: [-32, 0, 0, 0], tb: 0.15, tc: 0.2, arch: 0.05, front: 0, belly: 0, wrap: 0 }),
  air: P({ chx: 42, chy: -76, cr: 29, hpx: -44, hpy: -58, hr: 31, hdx: 94, hdy: -108, hrot: -0.22, hsc: 1, f1: [98, -78, 0.5, 0], f2: [80, -94, 0.4, 0], b1: [-98, -34, -0.4, 0], b2: [-82, -48, -0.4, 0], tb: 0.1, tc: -0.2, arch: -0.05, front: 0, belly: 0, wrap: 0 }),
  stretch: P({ chx: 58, chy: -34, cr: 30, hpx: -38, hpy: -72, hr: 31, hdx: 100, hdy: -46, hrot: 0.25, hsc: 1, f1: [122, 0, 0, 0], f2: [104, 0, 0, 0], b1: [-50, 0, 0, 0], b2: [-32, 0, 0, 0], tb: 1.35, tc: 0.5, arch: -0.1, front: 0, belly: 0, wrap: 0 }),
  groom: P({ chx: 22, chy: -70, cr: 29, hpx: -16, hpy: -38, hr: 38, hdx: 34, hdy: -92, hrot: 0.5, hsc: 1, f1: [33, 0, 0, 0], f2: [46, -62, 0.8, 0], b1: [-12, 0, 0, 0], b2: [3, 0, 0, 0], tb: -0.3, tc: -1.9, arch: 0.05, front: 1, belly: 0, wrap: 1 }),
  yawn: P({ chx: 22, chy: -72, cr: 29, hpx: -16, hpy: -40, hr: 39, hdx: 38, hdy: -128, hrot: -0.42, hsc: 1.02, f1: [33, 0, 0, 0], f2: [19, 0, 0, 0], b1: [-12, 0, 0, 0], b2: [3, 0, 0, 0], tb: -0.3, tc: -1.9, arch: 0, front: 1, belly: 0, wrap: 1 }),
  knead: P({ chx: 32, chy: -42, cr: 31, hpx: -34, hpy: -38, hr: 34, hdx: 80, hdy: -72, hrot: 0.12, hsc: 1, f1: [68, 0, 0, 0], f2: [54, 0, 0, 0], b1: [-28, 0, 0, 0], b2: [-12, 0, 0, 0], tb: 0.4, tc: 0.8, arch: 0.05, front: 0, belly: 0, wrap: 0 }),
  // sur le côté, le ventre offert : la patte arrière en l'air (coussinets visibles), une patte avant qui attrape la main
  side: P({ chx: 40, chy: -40, cr: 33, hpx: -38, hpy: -44, hr: 36, hdx: 90, hdy: -60, hrot: -0.3, hsc: 1.03, f1: [60, -28, 0.4, 0], f2: [84, -76, -0.7, 1], b1: [-54, -70, -0.2, 0], b2: [-24, -98, -0.4, 1], tb: -0.4, tc: 1.1, arch: -0.15, front: 1, belly: 1, wrap: 0 }),
};
const KEYS = ['chx', 'chy', 'cr', 'hpx', 'hpy', 'hr', 'hdx', 'hdy', 'hrot', 'hsc', 'tb', 'tc', 'arch', 'front', 'belly', 'wrap'];
const LEGS = ['f1', 'f2', 'b1', 'b2'];
const clone = (p) => { const o = {}; for (const k of KEYS) o[k] = p[k] ?? 0; for (const l of LEGS) o[l] = [...p[l]]; return o; };
export const CAT_POSES = Object.keys(POSES);
/** Ajoute (ou règle) une pose : définePose('monitor', 'sit', { hdy: -130, f2: [30, -20, 0.3, 0] }) — les champs absents viennent de la pose de base. */
export function definePose(name, base, over = {}) { const b = clone(POSES[base]); POSES[name] = { ...b, ...over }; CAT_POSES.push(name); return POSES[name]; }

export class Cat {
  constructor(pose = 'sit', o = {}) {
    this.cur = clone(POSES[pose]); this.poseName = pose; this.home = pose; this.back = null; this.life = false; this.from = null; this.to = null; this.t0 = 0; this.dur = 1;
    Object.assign(this, { dir: -1, eyes: 1, happy: 0, sleepy: 0, earL: 0, earR: 0, purr: 0, wet: 0, mouth: 0, look: 0, turn: 0, gait: 0, gph: rand(0, TAU), kneadT: 0, knead: 0, hx: 0, hy: 0, breath: 0, tail: rand(0, TAU), lash: 0, blink: 0, nextBlink: rand(1.5, 3.5), eyeV: 1, earPose: 0, flick: [0, 0], groomT: 0, yawnT: -9, lick: 0, whisk: 0, seed: rand(0, TAU), tiltK: 1, sb: 0, sbAt: -99, sbNext: rand(4, 8) }, o);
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
    // un clignement lent, de temps en temps (le « je t'aime » des chats) : les paupières descendent, restent, remontent
    this.sbNext -= dt; if (this.sbNext <= 0) { this.sbAt = G.t; this.sbNext = rand(6, 11); }
    { const u = (G.t - this.sbAt) / 1.9; this.sb = u < 0 || u >= 1 ? 0 : u < 0.35 ? Math.sin((u / 0.35) * PI / 2) : u < 0.55 ? 1 : 1 - (u - 0.55) / 0.45; }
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
    const base = mixC(FUR.base, FUR.wet, wet * 0.8), belly = mixC(FUR.light, '#c4b8aa', wet * 0.7), shade = mixC(FUR.shade, '#9a8a80', wet * 0.6);
    const col = { base, belly, shade, fawn: mixC(FUR.fawn, '#8d7d72', wet * 0.6), far: mixC(FUR.base, FUR.shade, 0.4 + wet * 0.2), dark: wet > 0 ? mixC(FUR.brown, '#4a3f44', wet * 0.5) : FUR.brown };
    const L = this.legs(); const hip = (w) => [c.hpx + (w === 'b1' ? -4 : 8), c.hpy + c.hr * 0.45], sh = (w) => [c.chx + (w === 'f1' ? 2 : 10), c.chy + c.cr * 0.5];
    const tailPts = this.tailPts(); const tailFront = c.wrap > 0.5;
    if (!tailFront) this.drawTail(ctx, tailPts, col);
    // les pattes posées sortent de sous le corps (le contour du corps fait l'épaule et la cuisse) ; leurs pattes rondes
    // se dessinent par-dessus. Une patte levée (toilette, sur le côté, qui attrape la main) passe entière devant le corps.
    const up = (l) => L[l][1] < -25; const LEG = { b1: [hip('b1'), true, 131], f1: [sh('f1'), true, 133], b2: [hip('b2'), false, 135], f2: [sh('f2'), false, 137] };
    for (const l of ['b1', 'f1']) this.drawLeg(ctx, l, LEG[l][0], L[l], col, true, LEG[l][2], up(l) ? 'all' : 'leg');
    for (const l of ['b2', 'f2']) if (!up(l)) this.drawLeg(ctx, l, LEG[l][0], L[l], col, false, LEG[l][2], 'leg');
    this.drawBody(ctx, col, br); this.drawFur(ctx, col, wet);
    // la queue enroulée passe devant la cuisse ; les pattes posées dessus
    if (tailFront) this.drawTail(ctx, tailPts, col);
    for (const l of ['b1', 'f1']) if (!up(l)) this.drawLeg(ctx, l, LEG[l][0], L[l], col, true, LEG[l][2], 'paw');
    if (!up('b2')) this.drawLeg(ctx, 'b2', LEG.b2[0], L.b2, col, false, 135, 'paw'); else this.drawLeg(ctx, 'b2', LEG.b2[0], L.b2, col, false, 135, 'all');
    this.drawLeg(ctx, 'f2', LEG.f2[0], L.f2, col, false, 137, up('f2') ? 'all' : 'paw');
    this.drawHead(ctx, col, o);
    if (wet > 0.3) { ctx.fillStyle = `rgba(190,225,255,${0.5 * wet})`; for (const [dx, dy] of [[-30, -90], [10, -100], [50, -80], [-60, -50]]) { ctx.beginPath(); ctx.ellipse(dx, dy + Math.sin(G.t * 2 + dx) * 0.5, 1.6, 2.4, 0, 0, TAU); ctx.fill(); } }
    ctx.restore(); ink.local = 1;
  }

  /** La queue : 8 points de la racine à la pointe. Libre, elle se balance ; enroulée (wrap), elle se pose au sol devant lui
   *  et seul le bout bouge (il se relève et se rabat). */
  tailPts() {
    const c = this.cur; const root = [c.hpx - c.hr * 0.82, c.hpy - c.hr * 0.2]; const out = [root]; let a = PI + c.tb; const seg = 15; let [px, py] = root;
    const sway = Math.sin(this.tail) * 0.28 * (1 - this.purr * 0.5) + this.lash * 0.7 * Math.sin(G.t * 16);
    for (let i = 1; i <= 7; i++) { const u = i / 7; a += -(c.tc / 7) + sway * 0.2 * u + Math.sin(this.tail * 1.3 - u * 2.6) * 0.1 * u; px += Math.cos(a) * seg; py += Math.sin(a) * seg; out.push([px, py]); }
    for (let i = 1; i < out.length; i++) out[i][1] = Math.min(-7, out[i][1]); // la queue ne passe jamais sous le sol
    const w = clamp(c.wrap, 0, 1); if (w <= 0.001) return out;
    // enroulée : de l'arrière de la cuisse, elle descend au sol puis revient vers l'avant, le bout un peu relevé
    const x0 = c.hpx - c.hr * 0.72, x1 = c.chx + c.cr * 0.95; const flick = Math.sin(this.tail * 1.6) * 0.5 + 0.5; const up = 6 + flick * 5 + this.lash * 10 * Math.abs(Math.sin(G.t * 9));
    const W = [[x0 - 2, -22], [x0 - 7, -11], [x0 + 4, -6.5], [lerp(x0, x1, 0.36), -6], [lerp(x0, x1, 0.56), -6.5], [lerp(x0, x1, 0.76), -8], [x1 - 3, -11 - up * 0.35], [x1 + 2, -16 - up * 0.7]];
    return out.map((p, i) => [lerp(p[0], W[i][0], w), lerp(p[1], W[i][1], w)]);
  }
  /** Une queue touffue : plus épaisse au milieu, le bord duveteux, la racine un peu plus claire, la pointe plus foncée. */
  drawTail(ctx, pts, col) {
    // on lisse la ligne (Catmull-Rom ouverte)
    const sp = []; const m = pts.length;
    for (let i = 0; i < m - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(m - 1, i + 2)];
      for (let k = 0; k < 4; k++) { const t = k / 4, t2 = t * t, t3 = t2 * t; sp.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); } }
    sp.push(pts[m - 1]); const n = sp.length - 1; const Lf = [], Rt = [];
    for (let i = 0; i <= n; i++) { const a = sp[Math.max(0, i - 1)], b = sp[Math.min(n, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const u = i / n;
      const w = (8.5 + 5.5 * Math.sin(Math.min(1, u * 1.15) * PI * 0.92)) * (u > 0.93 ? Math.sqrt(Math.max(0.05, (1 - u) / 0.07)) : 1) * (1 - 0.22 * this.cur.wrap) * (u < 0.1 ? 0.6 + 4 * u : 1); const f = u > 0.18 && u < 0.95 ? (i % 2 ? 1.5 : -0.3) : 0;
      Lf.push([sp[i][0] + nx * (w + f), sp[i][1] + ny * (w + f)]); Rt.push([sp[i][0] - nx * (w - f * 0.6), sp[i][1] - ny * (w - f * 0.6)]); }
    const poly = [...Lf.flatMap((q) => q), ...Rt.slice().reverse().flatMap((q) => q)];
    stroke(ctx, [poly], { w: 2.8, seed: 125, double: false, halo: 1 }); const P2 = fill(ctx, [poly], col.dark, 1, 125, 0.45);
    ctx.save(); ctx.clip(P2); ctx.lineCap = 'round';
    // la racine se fond dans le crème du corps ; une lueur douce sur le dessus ; la pointe un peu plus sombre
    const r = sp[0], q = sp[Math.floor(n * 0.3)]; const g = ctx.createLinearGradient(r[0], r[1], q[0], q[1]); g.addColorStop(0, col.fawn); g.addColorStop(1, 'rgba(215,180,138,0)'); ctx.fillStyle = g; ctx.fillRect(-200, -200, 400, 220);
    ctx.strokeStyle = 'rgba(255,236,210,0.16)'; ctx.lineWidth = 5; ctx.beginPath(); sp.forEach(([x, y], i) => { const k = Lf[i]; const mx = (x + k[0]) / 2, my = (y + k[1]) / 2; if (i) ctx.lineTo(mx, my); else ctx.moveTo(mx, my); }); ctx.stroke();
    const e = sp[n], e2 = sp[Math.floor(n * 0.8)]; const g2 = ctx.createLinearGradient(e2[0], e2[1], e[0], e[1]); g2.addColorStop(0, 'rgba(58,38,34,0)'); g2.addColorStop(1, 'rgba(58,38,34,0.45)'); ctx.fillStyle = g2; ctx.fillRect(-200, -200, 400, 220);
    ctx.restore();
    // quelques poils fins au bord
    let hair = ''; for (const i of [Math.floor(n * 0.4), Math.floor(n * 0.62), Math.floor(n * 0.84)]) { const p = Lf[i], b = Lf[Math.min(n, i + 2)], o = sp[Math.min(n, i + 2)]; hair += `M${N(p[0])} ${N(p[1])} L${N(b[0] + (b[0] - o[0]) * 0.25)} ${N(b[1] + (b[1] - o[1]) * 0.25)} `; }
    stroke(ctx, hair, { w: 1, color: '#c9a27c', a: 0.5, double: false, halo: 0 });
  }
  /** Une patte : cuisse/épaule, coude, patte ronde aux coussinets roses. `far` : côté lointain (plus sombre). Le haut de la patte se fond dans le corps (pas de contour là). */
  drawLeg(ctx, id, S, F, col, far, seed, part = 'all') {
    const front = id[0] === 'f'; const fx = F[0], fy = F[1]; const E = [fx, fy - 7]; const J = bone(S, E, 34, 34, front ? -1 : 1); const w0 = front ? 25 : 28, w1 = front ? 20 : 20; const n = 14;
    const pts = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; pts.push([v * v * S[0] + 2 * v * u * J[0] + u * u * E[0], v * v * S[1] + 2 * v * u * J[1] + u * u * E[1]]); }
    const Lf = [], Rt = []; for (let i = 0; i <= n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const w = lerp(w0, w1, i / n) / 2; Lf.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rt.push([pts[i][0] - nx * w, pts[i][1] - ny * w]); }
    if (part !== 'paw') { const poly = [...Lf.flatMap((q) => q), ...Rt.slice().reverse().flatMap((q) => q)]; const c = far ? col.far : col.base; const LP = fill(ctx, [poly], c, 1, seed, 0.4);
    // un peu de volume : le côté arrière de la patte, légèrement ombré
    ctx.save(); ctx.clip(LP); ctx.strokeStyle = far ? 'rgba(120,85,60,0.16)' : 'rgba(160,120,85,0.14)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); Rt.forEach(([x, y], i) => { if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); ctx.restore();
    const i0 = Math.floor(n * 0.5); const out = []; for (let i = i0; i <= n; i++) out.push(Lf[i][0], Lf[i][1]); for (let i = n; i >= i0; i--) out.push(Rt[i][0], Rt[i][1]); stroke(ctx, [out], { w: far ? 2.2 : 2.8, seed, double: false, halo: 1 }); }
    if (part === 'leg') return;
    // la patte : un petit galet arrondi, plus clair, deux plis d'orteils, et ses coussinets si on la voit par en dessous
    ctx.save(); ctx.translate(fx, fy - 1); ctx.rotate(F[2]); const p = blob(5, -0.5, 14.5, 9.5, seed, 0.035, 18); rim(ctx, [p], seed + 1, far ? 2.2 : 2.8); fill(ctx, [p], far ? col.far : col.belly, 1, seed + 1, 0.4);
    if (!far) fine(ctx, 'M9 2 Q9.5 -2 8.5 -5 M14.5 3 Q15 -1 14 -4.5', { a: 0.42 });
    if (F[3] > 0.05) { const k = F[3]; ctx.globalAlpha = k; ctx.fillStyle = FUR.pink; ctx.beginPath(); ctx.ellipse(5, 1.6, 5.4, 4, 0, 0, TAU); ctx.fill(); for (const [px, py] of [[-4, -2.6], [0, -5.6], [6, -5.8], [11, -3]]) { ctx.beginPath(); ctx.ellipse(px + 3, py + 1.4, 1.9, 2.2, 0, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.restore();
  }
  drawBody(ctx, col, br) {
    const c = this.cur; const r1 = c.cr * (1 + br * 0.03), r2 = c.hr * (1 + br * 0.02); const mx = (c.chx + c.hpx) / 2, my = (c.chy + c.hpy) / 2, mr = (r1 + r2) / 2 * 0.9; const ar = c.arch * 28; const bl = 3 + (c.belly ? 6 : 0);
    const pts = [[c.chx + r1 * 0.98, c.chy + 3], [c.chx + r1 * 0.55, c.chy - r1 * 0.9], [c.chx - 4, c.chy - r1 - 1 - br * 0.8], [mx, my - mr - ar - br * 1.6], [c.hpx + r2 * 0.3, c.hpy - r2 - 1], [c.hpx - r2 * 0.85, c.hpy - r2 * 0.55], [c.hpx - r2 * 1.02, c.hpy + 4], [c.hpx - r2 * 0.6, c.hpy + r2 * 0.82], [c.hpx + r2 * 0.1, c.hpy + r2 * 0.98], [mx, my + mr * 0.88 + bl + br * 0.8], [c.chx - 6, c.chy + r1 * 0.96], [c.chx + r1 * 0.6, c.chy + r1 * 0.82]];
    for (const p of pts) p[1] = Math.min(p[1], 1.5); // jamais sous le sol
    const body = smoothClosed(pts, 5); rim(ctx, [body], 120); const bp = fill(ctx, [body], col.base, 1, 120, 0.4);
    ctx.save(); ctx.clip(bp); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const g = ctx.createLinearGradient(0, -130, 0, 6); g.addColorStop(0, 'rgba(255,250,240,0.3)'); g.addColorStop(0.55, 'rgba(255,240,220,0)'); g.addColorStop(1, 'rgba(120,80,62,0.24)'); ctx.fillStyle = g; ctx.fillRect(-130, -140, 290, 150);
    // le dos à peine fauve : un fondu doux le long de l'échine (plusieurs passes, pas de rayures)
    const sp = this.spineLocal(14, br); for (const [w, a] of [[30, 0.07], [20, 0.08], [11, 0.08]]) { ctx.strokeStyle = `rgba(205,165,118,${a})`; ctx.lineWidth = w; ctx.beginPath(); sp.forEach(([px, py], i) => { if (i) ctx.lineTo(px, py + 9); else ctx.moveTo(px, py + 9); }); ctx.stroke(); }
    // le poitrail et le ventre, plus clairs
    { const bx = c.chx + r1 * 0.45, by = c.chy + r1 * 0.3; ctx.save(); ctx.translate(bx, by); ctx.scale(0.8, 1); const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, r1); bg.addColorStop(0, 'rgba(255,251,243,0.95)'); bg.addColorStop(0.55, 'rgba(255,251,243,0.6)'); bg.addColorStop(1, 'rgba(255,251,243,0)'); ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(0, 0, r1, 0, TAU); ctx.fill(); ctx.restore(); }
    if (c.belly) { const b = blob(mx, my + 6, mr * 1.05, mr * 0.6, 3, 0.04, 20); fill(ctx, [b], col.belly, 0.9, 3, 0.3); }
    // la cuisse : un ovale doux sur la hanche
    const th = blob(c.hpx + 4, c.hpy + 6, r2 * 0.66, r2 * 0.74, 8, 0.03, 20); stroke(ctx, [th], { w: 1.2, color: FUR.line, a: 0.3, double: false, halo: 0 });
    ctx.restore();
  }
  /** Le poil : une collerette duveteuse sur le poitrail ; le long du dos, de petites touffes qui ne se voient que quand
   *  la main les ébouriffe (elles se lèvent et retombent) ou quand il est trempé. */
  drawFur(ctx, col, wet) {
    const sp = this.spineLocal(24, this.breath); let fur = ''; let amt = wet * 0.7;
    this.ticks.forEach((tk, i) => { const lift = Math.abs(tk.b); if (lift < 0.02 && wet < 0.15) return; amt = Math.max(amt, Math.min(0.7, lift * 6));
      const u = 0.06 + (i / (this.ticks.length - 1)) * 0.88; const k = u * 24; const a = sp[Math.floor(k)], b = sp[Math.min(24, Math.floor(k) + 1)]; const tx = b[0] - a[0], ty = b[1] - a[1]; const tl = Math.hypot(tx, ty) || 1; const nx = ty / tl, ny = -tx / tl;
      const ang = Math.atan2(ty, tx) - 0.55 + tk.b + tk.j * wet * 1.3; const Lg = 4 + wet * 5 + lift * 10; const px = a[0] + nx * 1, py = a[1] + ny * 1; fur += `M${N(px - Math.cos(ang) * 3)} ${N(py - Math.sin(ang) * 3)} Q${N(px + nx * 3)} ${N(py + ny * 3)} ${N(px + Math.cos(ang) * Lg + nx * 3)} ${N(py + Math.sin(ang) * Lg + ny * 3)} `; });
    if (fur) stroke(ctx, fur, { w: 1.2, color: FUR.line, a: amt, double: false, seed: 121, halo: 0.3 });
    // la collerette : des mèches claires qui débordent un peu du poitrail
    const c = this.cur; const x = c.chx + c.cr * 0.78, y = c.chy + c.cr * 0.05; let ruff = '';
    for (let k = 0; k < 4; k++) { const yy = y + k * c.cr * 0.2, xx = x + Math.sin(k * 1.7) * 1.5 - k * 1.2; ruff += `M${N(xx - 6)} ${N(yy - 3)} Q${N(xx + 2)} ${N(yy)} ${N(xx + 3.5)} ${N(yy + 4.5)} `; }
    stroke(ctx, ruff, { w: 1.3, color: '#fffaf0', a: 0.9, double: false, halo: 0.4 }); fine(ctx, `M${N(x - 2)} ${N(y + c.cr * 0.55)} l-5 5 M${N(x - 6)} ${N(y + c.cr * 0.8)} l-5 4`, { a: 0.35 });
  }
  drawHead(ctx, col, o) {
    const c = this.cur; const br = this.breath; const sleepish = this.poseName === 'sleep' ? 0.25 : 1;
    const tilt = 0.075 * Math.sin(G.t * 0.37 + this.seed) * this.tiltK * sleepish + 0.04 * this.look;
    ctx.save(); ctx.translate(c.hdx + this.hx, c.hdy + this.hy + br * 0.7); ctx.rotate(c.hrot + this.hx * 0.01 + this.lick * 0.06 + tilt); ctx.scale(c.hsc * 1.06, c.hsc * 1.06);
    const tn = clamp(this.turn, -1, 1) * 7 + 3; // la tête est vue de trois quarts, tournée vers l'avant
    const sq = clamp(this.happy, 0, 1);
    // oreilles : arrondies au bout, brunes, l'intérieur rose duveteux ; un frémissement les fait vibrer un instant
    for (const [side, fl] of [[-1, this.earL], [1, this.earR]]) { const tw = fl > 0.02 ? Math.sin((1 - fl) * PI * 5) * fl * 0.3 : 0;
      ctx.save(); ctx.translate(tn * 0.6 + side * 23, -23); ctx.rotate(side * (0.14 + this.earPose * 0.32) + side * tw);
      const e = smoothClosed([[-side * 13, 9], [-side * 5, -12], [side * 1, -25], [side * 7, -28.5], [side * 13, -22], [side * 20, 6]], 4);
      rim(ctx, [e], 122 + side, 2.8); const EP = fill(ctx, [e], col.dark, 1, 122 + side, 0.45);
      ctx.save(); ctx.clip(EP); const eg = ctx.createLinearGradient(0, 8, 0, -26); eg.addColorStop(0, 'rgba(215,180,138,0.55)'); eg.addColorStop(0.45, 'rgba(215,180,138,0)'); ctx.fillStyle = eg; ctx.fillRect(-30, -40, 60, 52); ctx.restore();
      const ie = smoothClosed([[-side * 5, 6], [side * 1, -14], [side * 6, -18.5], [side * 11, -10], [side * 13, 5]], 4); fill(ctx, [ie], FUR.pink, 0.85, 3, 0.2);
      fine(ctx, `M${side * 2} 6 q${side * 1} -6 ${side * 3} -10 M${side * 6} 6 q${side * 0.5} -5 ${side * 2} -9 M${side * 9} 6 q0 -4 ${side * 1} -7`, { color: FUR.light, a: 0.75 }); ctx.restore(); }
    // visage : rond, les joues pleines et duveteuses (petites mèches sur les côtés, en bas)
    const hp = []; for (let k = 0; k < 36; k++) { const a = (k / 36) * TAU; const ch = Math.max(0, Math.sin(a)) * Math.abs(Math.cos(a)); const tuft = ch > 0.28 ? (k % 2 ? 2.6 : -0.4) * ch * 1.4 : 0;
      hp.push([Math.cos(a) * (38.5 + ch * 8 + tuft) + tn * 0.5, Math.sin(a) * (33 + tuft * 0.4) + (Math.sin(a) > 0 ? 2.5 : 0)]); }
    const hd = smoothClosed(hp, 3); rim(ctx, [hd], 124); const hpth = fill(ctx, [hd], col.base, 1, 124, 0.3);
    ctx.save(); ctx.clip(hpth);
    // le haut de la tête un peu fauve
    const fg = ctx.createRadialGradient(tn, -34, 2, tn, -30, 30); fg.addColorStop(0, 'rgba(215,180,138,0.42)'); fg.addColorStop(1, 'rgba(215,180,138,0)'); ctx.fillStyle = fg; ctx.fillRect(-60, -60, 120, 60);
    // le masque : un brun très doux, fondu, autour des yeux et sur l'arête du nez (aucun bord net)
    const radial = (cx, cy, rx, ry, a0, a1, r0 = 0.15) => { ctx.save(); ctx.translate(cx, cy); ctx.scale(rx / 30, ry / 30); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, MASK(a0)); g.addColorStop(r0 + 0.35, MASK(a1)); g.addColorStop(1, MASK(0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill(); ctx.restore(); };
    radial(tn, 7, 31, 23, 0.72, 0.42); radial(tn - 16, 2, 19, 15, 0.68, 0.34); radial(tn + 16, 2, 19, 15, 0.68, 0.34); radial(tn, 12, 9, 9, 0.55, 0.3);
    // un liseré crème sur le front, qui s'efface entre les yeux
    const bz = smoothClosed([[tn - 4.5, -31], [tn + 4.5, -31], [tn + 3.2, -12], [tn + 1.2, 1], [tn - 1.2, 1], [tn - 3.2, -12]], 4); const bg = ctx.createLinearGradient(0, -30, 0, 2); bg.addColorStop(0, 'rgba(251,241,223,0.95)'); bg.addColorStop(0.65, 'rgba(251,241,223,0.6)'); bg.addColorStop(1, 'rgba(251,241,223,0)');
    ctx.fillStyle = bg; const BZ = new Path2D(); BZ.moveTo(bz[0], bz[1]); for (let i = 2; i < bz.length; i += 2) BZ.lineTo(bz[i], bz[i + 1]); BZ.closePath(); ctx.fill(BZ);
    // le petit museau blanc (deux coussinets à moustaches, le menton)
    fill(ctx, [blob(tn - 7.5, 19.5, 9.5, 7.2, 4, 0.03, 18)], col.belly, 1, 4, 0.1); fill(ctx, [blob(tn + 7.5, 19.5, 9.5, 7.2, 7, 0.03, 18)], col.belly, 1, 7, 0.1); fill(ctx, [blob(tn, 26, 7.5, 5, 9, 0.03, 16)], col.belly, 0.95, 9, 0.1);
    ctx.fillStyle = 'rgba(190,160,130,0.6)'; for (const [dx, dy] of [[-11, 17], [-7, 19.5], [-11, 21.5], [11, 17], [7, 19.5], [11, 21.5]]) { ctx.beginPath(); ctx.arc(tn + dx, dy, 0.7, 0, TAU); ctx.fill(); }
    for (const bx of [-25, 25]) { const g2 = ctx.createRadialGradient(tn + bx, 15, 0, tn + bx, 15, 10); g2.addColorStop(0, `rgba(244,150,160,${0.32 + sq * 0.12 + this.purr * 0.1})`); g2.addColorStop(1, 'rgba(244,150,160,0)'); ctx.fillStyle = g2; ctx.fillRect(tn + bx - 10, 5, 20, 20); }
    ctx.restore();
    // yeux : plus petits, doux, bleu nuit avec deux reflets ; la paupière du haut adoucit le regard ; fermés : un arc
    const op = clamp(this.eyeV * (1 - this.blink) * (1 - this.sleepy * 0.7) * (1 - this.sb * 0.95), 0, 1); const lk = this.look * 2;
    for (const ex of [tn - 15, tn + 15]) {
      if (sq > 0.5) stroke(ctx, `M${N(ex - 6.5)} 4 Q${N(ex)} -4 ${N(ex + 6.5)} 4`, { w: 2, color: FUR.eye, double: false, halo: 0 }); // les yeux heureux : ^ ^
      else if (op < 0.2) stroke(ctx, `M${N(ex - 6.5)} 2 Q${N(ex)} ${N(6 - op * 10)} ${N(ex + 6.5)} 2`, { w: 1.9, color: FUR.eye, double: false, halo: 0 });
      else { const h = 7.6 * op, ey = 2.5; const ig = ctx.createLinearGradient(0, ey - h, 0, ey + h); ig.addColorStop(0, FUR.eye); ig.addColorStop(0.55, '#3b3d68'); ig.addColorStop(1, FUR.iris);
        ctx.fillStyle = ig; ctx.beginPath(); ctx.ellipse(ex + lk, ey, 6.4, h, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(20,14,26,0.85)'; ctx.beginPath(); ctx.ellipse(ex + lk, ey - h * 0.05, 3.3, h * 0.72, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,250,240,0.96)'; ctx.beginPath(); ctx.arc(ex + lk + 2.2, ey - h * 0.42, 2.2 * Math.min(1, op + 0.25), 0, TAU); ctx.fill(); ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(ex + lk - 2, ey + h * 0.45, 1.05 * op, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        stroke(ctx, `M${N(ex - 7.4)} ${N(ey - h * 0.25)} Q${N(ex)} ${N(ey - h * 1.32)} ${N(ex + 7.4)} ${N(ey - h * 0.25)}`, { w: 1.6, color: FUR.deep, a: 0.9, double: false, halo: 0 }); }
    }
    // truffe : petit cœur sombre ; bouche en « w » qui sourit ; moustaches fines
    const nz = smoothClosed([[tn - 4.8, 12.3], [tn + 4.8, 12.3], [tn + 1.4, 17], [tn - 1.4, 17]], 3); fill(ctx, [nz], FUR.deep, 1, 7, 0); ctx.fillStyle = 'rgba(255,220,210,0.35)'; ctx.beginPath(); ctx.ellipse(tn - 1.2, 13.4, 1.6, 0.9, 0, 0, TAU); ctx.fill();
    const m = this.mouth; if (m > 0.1) { const mo = blob(tn, 24 + m * 3, 5 + m * 4, 2.5 + m * 8, 4, 0.02, 16); fill(ctx, [mo], '#7a3040', 1, 4, 0); fill(ctx, [blob(tn, 27 + m * 6, 3.5 + m * 2, 1.8 + m * 3, 5, 0.02, 12)], FUR.pink, 0.9, 5, 0); stroke(ctx, [mo], { w: 1.2, color: FUR.deep, double: false, halo: 0 }); }
    else { const sm = clamp(sq * 0.6 + this.purr * 0.6, 0, 1); stroke(ctx, `M${N(tn)} 17 L${N(tn)} 19.5 M${N(tn - 6)} ${N(20 - sm)} q3 ${N(3.4 + sm)} 6 0 q3 ${N(3.4 + sm)} 6 0`, { w: 1.15, color: FUR.deep, a: 0.85, double: false, halo: 0 });
      if (sm > 0.3) { ctx.globalAlpha = (sm - 0.3) * 1.2; ctx.fillStyle = FUR.pink; ctx.beginPath(); ctx.ellipse(tn, 21.6 + sm, 1.7, 1.2, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; } }
    stroke(ctx, `M${N(tn - 18)} 18 Q${N(tn - 34)} 14 ${N(tn - 50)} 14 M${N(tn - 18)} 21 Q${N(tn - 34)} 22 ${N(tn - 48)} 27 M${N(tn + 18)} 18 Q${N(tn + 34)} 14 ${N(tn + 50)} 14 M${N(tn + 18)} 21 Q${N(tn + 34)} 22 ${N(tn + 48)} 27`, { w: 0.85, color: '#fff3df', a: 0.8, double: false, halo: 0.5 });
    ctx.restore();
  }
}

// ---------- Compatibilité : l'ancienne interface (catState / catUpdate / drawCat / spineWorld) passe par le même chat ----------
export function catState() { const c = new Cat('loaf'); c.dir = -1; return c; }
export function catUpdate(st, dt) { st.update(dt); }
export function drawCat(ctx, x, y, s, st, o = {}) { st.draw(ctx, x, y, s, o); }
export function spineWorld(x, y, s, breath = 0, st) { const c = st || new Cat('loaf'); return c.spineLocal(24, breath).map(([px, py]) => [x - px * s, y + py * s]); }
