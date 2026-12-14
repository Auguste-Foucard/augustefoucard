// Chapitre trois — Presque rien (les premiers petits bonheurs). Les rideaux, le café (verser, puis savourer), la pluie dans la main.
import { G, SAVE, save, sleep, until, camTo, camSet, colorOn, warmTo, view } from './engine.js';
import { stroke, fill, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, burst, chestLight, hsl, Filament, ribbon , rainbowBloom, rainbowArc, FX, Bloom, Motes, reflect, shafts } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp } from './ui.js';
import { Hero, tube , arm } from './hero.js';
import { mixPose, fingertips } from './hand.js';
import { Sip, heroHold } from './sip.js';
import { GOM } from './sticker.js';
import { obj, wash, label, floor, hatch, Rain, ROOM, windowView, curtains, bed, pillow, blanket, nightstand, plant } from './draw.js';
import { Cat } from './cat.js';
import { Room, Sleeper } from './room.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, noise2, smooth } from './util.js';

const N = (v) => +v.toFixed(1);
/** Fin d'une activité : un vrai moment de bonheur. Il ferme doucement les yeux, son visage se détend, la lumière
 *  monte dans sa poitrine, puis tout éclot autour de lui, et les lumières se rassemblent en une gommette. */
/** L'apogée : une vague de lumière traverse l'écran, la caméra respire avec (un léger pas en avant, puis elle revient). */
export function peak(at, id) {
  G.flash = 1; G.flashAt = { x: at.x, y: at.y }; G.flashH = { soleil: 44, cafe: 34, pluie: 196, chat: 350, flaque: 188, chien: 70, ami: 290, ciel: 224 }[id] ?? GOM[id]?.h ?? 42; const z0 = G.camT.z; G.camT = { ...G.camT, z: z0 * 1.05 }; G.camK = 1.6;
  sleep(1.4).then(() => { if (Math.abs(G.camT.z - z0 * 1.05) < 1e-6) G.camT = { ...G.camT, z: z0 }; G.camK = 0.8; });
}
export async function gather(scene, id, at, o = {}) {
  const h = scene.hero; const sc = o.scale ?? 1; const to = o.to || { x: clamp(at.x, 90, 310), y: at.y - 110 * sc };
  FX.list.push(new Bloom(G.P, at.x, at.y, G.t, id, { scale: sc, to, audio, flowers: o.flowers })); haptic('soft');
  if (h) { h.closeT = 0.5; h.sigh?.(); } await sleep(0.5); if (h) { h.closeT = 1; h.worryX = 0; } // on inspire, les yeux se ferment
  await sleep(0.8); if (h) { h.perkT = 1; h.smileX = Math.max(h.smileX, 0.35); h.blushX = Math.max(h.blushX || 0, 0.25); } // les feuilles se redressent
  await sleep(1.7); haptic('soft'); if (h) h.smileX = Math.max(h.smileX, 0.6); warmTo(G.warmT + 0.04); // l'apogée
  peak(at, id);
  await sleep(1.4); if (h) { h.closeT = 0.3; } await sleep(0.9); if (h) h.closeT = 0; // il rouvre les yeux sur la gommette
  if (scene.opts?.replay) {
    const [sx, sy] = GOM[id].sky; SAVE.stars.push({ id, x: clamp(sx + rand(-0.3, 0.3), -0.9, 0.9), y: clamp(sy + rand(-0.25, 0.3), -0.85, 0.85), t: Date.now() }); save();
    await sleep(0.8); G.P.add(to.x, to.y, 0, -320, { h: GOM[id].hues[0], life: 2.2, k: 4, s: 9, drag: 0.3, grav: -60, tur: 0 }); audio.note(14, { kind: 'glass', vel: 0.3, delay: 0.3 });
    await sleep(2.2); scene.dir.back(); return false;
  }
  await sleep(0.5); if (h) h.perkT = 0.6; await scene.dir.stick(id); return true;
}

// ---------- Les rideaux ----------
export class Curtains {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.k = [0.02, 0.02]; this.v = [0, 0]; this.T = [0.02, 0.02]; this.drag = null; this.sway = 0;
    // la chambre telle qu'elle est (rejouée : telle qu'elle était ce matin-là) ; il est assis dans son lit, la couverture sur les jambes
    this.room = new Room({ time: 'morning', upto: opts.replay ? 'soleil' : null }); this.sl = new Sleeper(this.room); this.hero = this.sl.hero; this.hero.hunchK = 0.8;
    this.motes = new Motes([170, 236, 330, 236, 290, 660, 60, 660], 56, { hue: 44, a: 1.1 }); Object.defineProperty(this, 'motesK', { get: () => smooth(0.1, 0.6, this.open || 0) });
  }
  get open() { return (this.k[0] + this.k[1]) / 2; }
  async enter() {
    camSet(...ROOM.cam); audio.loop('room', true, 0.4); audio.loop('rain', false);
    if (!this.opts.replay) await card('Chapitre trois', 'Presque rien');
    this.room.reveal(); // ce qui a changé depuis le réveil éclot doucement (le dessin du soleil, au mur)
    stamp('le matin');
    this.hint = { kind: 'drag', x: 258, y: 340, x2: 330, y2: 340, label: 'Tire les rideaux', key: 'rideau1' };
    await until(() => this.k[0] > 0.9 || this.k[1] > 0.9);
    this.hint = { kind: 'drag', x: 258, y: 340, x2: 330, y2: 340, label: 'Et l’autre', key: 'rideau2' }; // il suit le rideau encore fermé (voir update)
    await until(() => this.k[0] > 0.9 && this.k[1] > 0.9);
    this.hint = null; audio.startMusic(); audio.swell(1, 5); audio.arp([2, 4, 7, 9, 12], { kind: 'harp', vel: 0.24, gap: 0.16 }); warmTo(0.26); audio.setWarm(0.26);
    this.hero.lookX = 0.3; await sleep(0.6);
    if (this.opts.replay) { await gather(this, 'soleil', this.hero.chest()); return; }
    // le soleil sur le visage : premier vrai petit bonheur (la gommette du soleil, elle, vient de la lettre)
    FX.list.push(new Bloom(G.P, this.hero.chest().x, this.hero.chest().y, G.t, 'soleil', { scale: 1.1, sticker: false, audio }));
    this.hero.closeT = 1; await sleep(1.3); this.hero.perkT = 1; this.hero.smileX = 0.45; await sleep(1.7); peak(this.hero.chest(), 'soleil'); haptic('soft'); await sleep(0.5); this.hero.smileX = 0.35; await sleep(1.6); this.hero.closeT = 0; this.hero.perkT = 0.5; await sleep(1.2);
    await say('Bon.', { hold: 1.4 }); await say('Un café, d’abord.', { hold: 2 }); this.dir.next();
  }
  leave() { if (!this.opts.replay) this.room.commit(); }
  update(dt) {
    this.room.update(dt); this.sl.update(dt); this.sway *= Math.exp(-dt * 3);
    if (this.hint?.key === 'rideau2') Object.assign(this.hint, this.k[0] < this.k[1] ? { x: 242, x2: 172 } : { x: 258, x2: 330 });
    // indice diégétique : un souffle d'air entrouvre le rideau, un trait de soleil passe
    const nu = this.hint && !this.drag ? (G.nudge || 0) * Math.max(0, Math.sin(G.t * 1.6)) ** 2 : 0; this.sway += (nu * 0.5 - this.sway) * Math.min(1, dt * 2) * (nu > 0.01 ? 1 : 0);
    for (let i = 0; i < 2; i++) { if (this.drag?.i === i) continue; const T = this.T[i] < 0.5 ? this.T[i] + nu * 0.13 : this.T[i]; this.v[i] += ((T - this.k[i]) * 70 - this.v[i] * 9) * dt; this.k[i] = clamp(this.k[i] + this.v[i] * dt, 0, 1.04); }
    const o = this.open; if (o > 0.15 && Math.random() < dt * 22 * o) { const x = rand(180, 320), y = rand(300, 640); G.P.add(x, y, rand(-3, 3), rand(-4, 2), { h: rand(36, 50), life: rand(4, 7), k: 3, s: rand(1.2, 2.6), drag: 0.6, grav: -1, tur: 5, a: 0.8 }); }
  }
  down(p) { const [x0, y0, x1, y1] = ROOM.win; if (p.y < y0 - 40 || p.y > y1 + 40 || p.x < x0 - 40 || p.x > x1 + 40) return; const i = p.x < (x0 + x1) / 2 ? 0 : 1; this.drag = { i, x0: p.x, k0: this.k[i] }; audio.curtain(0.5); }
  move(p) { const d = this.drag; if (!d) return; const out = d.i ? 1 : -1; const k = clamp(d.k0 + ((p.x - d.x0) * out) / 72, 0, 1); this.v[d.i] = (k - this.k[d.i]) / Math.max(G.dt, 0.008); this.k[d.i] = k; this.sway = clamp(p.vx / 300, -1, 1); audio.curtain(Math.abs(p.vx) / 300); }
  up() { const d = this.drag; if (!d) return; this.drag = null; this.T[d.i] = this.k[d.i] > 0.45 ? 1 : 0.02; if (this.T[d.i] === 1) { haptic('tick'); audio.note(d.i ? 9 : 7, { kind: 'harp', vel: 0.25 }); } }
  draw(ctx) {
    this.room.drawBack(ctx, { curtains: this.k, sway: this.sway, breeze: 0.3 + 0.4 * this.open, sky: (c) => { fill(c, 'M170 236 L330 236 L330 430 L170 430 Z', '#111d44'); wash(c, 'M170 236 L330 236 L330 430 L170 430 Z', 'or', 0.25 * this.open, 0, 0); stroke(c, [blob(232, 352, 22, 22, 2, 0.02)], { w: 1.3, a: 0.8 }); stroke(c, 'M170 410 L196 392 L214 404 L240 380 L262 396 L280 386 L330 400', { w: 1, a: 0.5, double: false }); } });
    this.sl.draw(ctx);
  }
  light(ctx) {
    const o = this.open; const [x0, y0, x1, y1] = ROOM.win; const mx = (x0 + x1) / 2; const w = (x1 - x0) * o; this.room.light(ctx, { lamp: 0 });
    if (o < 0.12) { glow(ctx, mx, (y0 + y1) / 2, 40, 44, 0.25); ctx.globalAlpha = 0.5; ctx.fillStyle = 'hsla(44,90%,75%,0.5)'; ctx.fillRect(mx - 1, y0 - 20, 2, y1 - y0 + 40); ctx.globalAlpha = 1; return; }
    // rayons du matin jusqu'au lit
    const g = ctx.createLinearGradient(0, y0, 0, ROOM.floor); g.addColorStop(0, `hsla(44,90%,72%,${0.22 * o})`); g.addColorStop(1, 'hsla(40,90%,60%,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(mx - w / 2, y0); ctx.lineTo(mx + w / 2, y0); ctx.lineTo(mx + w / 2 - 40, ROOM.floor); ctx.lineTo(mx - w / 2 - 110, ROOM.floor); ctx.closePath(); ctx.fill();
    shafts(ctx, [mx - w / 2, y0, mx + w / 2, y0], [mx - w / 2 - 110, ROOM.floor, mx + w / 2 - 40, ROOM.floor], 44, 0.09 * o, G.t, 8, 5);
    glow(ctx, 232, 352, 90, 44, 0.4 * o); reflect(ctx, 190, ROOM.floor, 130, 100, 0.13 * o, 44); const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.3 + o * 0.15, G.t, [44, 30], Math.sin(this.hero.ph));
  }
}

// ---------- Le café ----------
const TB = 562, SEAT_FOOT = 37, FLOOR2 = 646; // assis : le plateau de la table (à hauteur du ventre), les pieds, le sol
const MUG = { x: 225, rim: 482, base: 520 }; const KH = { x: 346, y: 360 }; const KREST = { x: 368, y: 492 }; const GRIP = [-6, 6]; const KS = 1.15;
/** La grande tasse du gros plan (on la voit d'un peu plus haut : la surface du café monte, tourne, se couvre de crème). */
const PM = { x: 214, base: 521, rim: 467, rx: 30, ry: 10.5, depth: 27 };
const hexMix = (a, b, m) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(lerp(p(a, i), p(b, i), clamp(m, 0, 1))).toString(16).padStart(2, '0')).join(''); };
/** La bouilloire émaillée : ventre rond, bec épais, couvercle qui tressaute, une petite fleur peinte sur le flanc.
 *  Elle prend sa couleur (corail chaud) à mesure que la pêche revient. o : rattle (0..1) pour le couvercle. */
function kettle(ctx, x, y, a, o = {}) {
  const rt = o.rattle || 0; const warm = G.color.peche; const enamel = hexMix('#4c4274', '#d8684f', 0.4 + 0.6 * warm), dark = hexMix('#2c2650', '#8c3a34', 0.3 + 0.55 * warm);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-a); ctx.scale(-KS, KS); ctx.translate(-GRIP[0], -GRIP[1]); ink.local = KS;
  // anse : un ruban de bois sombre, là où la main tient
  stroke(ctx, 'M14 -10 C-10 -16 -16 26 12 25', { w: 5.2, color: '#3a2630', double: false, halo: 1 }); stroke(ctx, 'M14 -10 C-10 -16 -16 26 12 25', { w: 1.4, color: '#7a5048', a: 0.8, double: false, halo: 0 });
  // bec, puis ventre
  const sp = 'M60 16 C76 20 82 4 88 -8 Q93 -19 104 -24.5 L105.5 -19 Q97 -14 93 -4 C87 12 80 28 62 27 Z'; obj(ctx, sp, { w: 1.5, seed: 129, fill: enamel, wash: 'peche', wa: 0.25 });
  const kb = 'M10 30 C-2 14 2 -12 24 -18 Q38 -22 52 -18 C74 -12 78 14 66 30 Q38 37 10 30 Z';
  obj(ctx, kb, { w: 1.7, seed: 130, fill: enamel, wash: 'peche', wa: 0.3 });
  ctx.save(); ctx.clip(new Path2D(kb)); const sh = ctx.createLinearGradient(0, -20, 0, 34); sh.addColorStop(0, 'rgba(255,240,220,0.14)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(20,10,40,0.38)'); ctx.fillStyle = sh; ctx.fillRect(-4, -24, 84, 62); ctx.restore();
  stroke(ctx, 'M11 27 Q38 34 65 27', { w: 3, color: dark, a: 0.9, double: false, halo: 0 });
  // une petite fleur peinte, à la main
  for (let i = 0; i < 5; i++) { const an = (i / 5) * TAU + 0.3; ctx.fillStyle = '#f6e6c8'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(46 + Math.cos(an) * 3.6, 9 + Math.sin(an) * 3.6, 2.4, 1.6, an, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(46, 9, 1.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; stroke(ctx, 'M42 14 Q40 20 36 22 M38 19 L35 17', { w: 0.9, color: '#9cc09a', a: 0.8, double: false, halo: 0 });
  // reflets de la fenêtre sur l'émail
  stroke(ctx, 'M16 14 C12 2 16 -7 25 -12', { w: 2.4, color: '#fff3e0', a: 0.62, double: false, halo: 0.6 }); stroke(ctx, 'M19 20 L20.5 19', { w: 2.4, color: '#fff3e0', a: 0.5, double: false, halo: 0 }); stroke(ctx, 'M84 -6 Q86 -10 88 -12', { w: 1.6, color: '#fff3e0', a: 0.45, double: false, halo: 0 });
  // couvercle (il tressaute quand l'eau frémit) et son bouton
  ctx.save(); ctx.translate(38, -17); ctx.rotate(Math.sin(G.t * 31) * 0.05 * rt); ctx.translate(0, -Math.abs(Math.sin(G.t * 23)) * 2.2 * rt);
  stroke(ctx, 'M-18 1 Q0 6 18 1', { w: 1.6, color: '#f3e2c6', a: 0.7, double: false, halo: 0 });
  const lid = 'M-16 0 Q0 -14 16 0 Q0 3 -16 0 Z'; obj(ctx, lid, { w: 1.4, seed: 133, fill: dark, wash: 'peche', wa: 0.2 }); const kn = blob(0, -10, 4.4, 3.4, 2, 0.08); fill(ctx, [kn], '#3a2630'); stroke(ctx, [kn], { w: 1.2 }); stroke(ctx, 'M-9 -4 Q-4 -8 1 -8', { w: 1.4, color: '#fff3e0', a: 0.4, double: false, halo: 0 });
  ctx.restore();
  ctx.restore(); ink.local = 1;
}
export function kettleTip(x, y, a) { const lx = -(104.5 - GRIP[0]) * KS, ly = (-21.8 - GRIP[1]) * KS; const c = Math.cos(-a), s = Math.sin(-a); return { x: x + lx * c - ly * s, y: y + lx * s + ly * c }; }
/** Avant-bras en vue subjective : il entre par le coin bas (large près de nous, il s'affine vers le poignet), avec des
 *  plis de manche et une légère courbe (le coude reste hors champ). La main est celle de hero.js. */
function cornerArm(ctx, gx, gy, { side = 1, k = 1, pose = 'grip', hand = 19, seed = 150, trail } = {}) {
  if (k < 0.01) return; const v = view(); const off = (1 - easeOut(k)) * 260;
  const bx0 = side > 0 ? Math.max(gx + 110, v.x1 + 80) : Math.min(gx - 110, v.x0 - 80); const by0 = gy + 280;
  const dx = gx - bx0, dy = gy - by0; const L = Math.hypot(dx, dy) || 1; const ux = dx / L, uy = dy / L; const nx = -uy * side, ny = ux * side;
  // en entrant / sortant, tout le bras glisse le long de son axe, depuis le coin
  const bx = bx0 - ux * off, by = by0 - uy * off, ex = gx - ux * off, ey = gy - uy * off;
  const J = [[bx, by], [bx + dx * 0.5 + nx * 20, by + dy * 0.5 + ny * 20], [ex - ux * 10, ey - uy * 10]];
  arm(ctx, J, { w0: 96, w1: 23, pose, hand, flip: side > 0, seed, bend: -0.2 * side, trail });
  const at = (u) => { const q = u < 0.5 ? u * 2 : (u - 0.5) * 2; const A = u < 0.5 ? J[0] : J[1], B = u < 0.5 ? J[1] : J[2]; return [lerp(A[0], B[0], q), lerp(A[1], B[1], q)]; };
  let d = ''; for (const [u, len, sd] of [[0.3, 0.6, -1], [0.5, 0.55, 1], [0.66, 0.5, -1], [0.78, 0.45, 1], [0.86, 0.38, -1]]) { const c = at(u), c2 = at(Math.min(1, u + 0.02)); const ta = Math.atan2(c2[1] - c[1], c2[0] - c[0]); const w = lerp(96, 23, u) * 0.5 * len; const px = -Math.sin(ta), py = Math.cos(ta); const o0 = sd * w * 0.15;
    d += `M${N(c[0] + px * (o0 - w))} ${N(c[1] + py * (o0 - w))} Q${N(c[0] + Math.cos(ta) * w * 0.28 + px * o0)} ${N(c[1] + Math.sin(ta) * w * 0.28 + py * o0)} ${N(c[0] + px * (o0 + w * 0.7))} ${N(c[1] + py * (o0 + w * 0.7))} `; }
  stroke(ctx, d, { w: 1, a: 0.42, double: false, halo: 0, seed: seed + 7 });
}
/** Couleur du café : d'abord ambré et clair (peu de liquide), puis profond. */
const coffeeCol = (f) => hexMix('#9a6236', '#2e1a12', smooth(0.05, 0.8, f));
/** La grande tasse du gros plan. f : remplissage, o : { lt (horloge locale), flow, impact x, ring } */
function bigMug(ctx, f, o = {}) {
  const { x, base, rim, rx, ry, depth } = PM; const lt = o.lt ?? G.t; const brx = rx - 4;
  // ombre portée sur la table
  ctx.fillStyle = 'rgba(8,6,24,0.35)'; ctx.beginPath(); ctx.ellipse(x + 6, base + 1, rx + 10, 5, 0, 0, TAU); ctx.fill();
  // anse (derrière à gauche), corps
  stroke(ctx, `M${x - rx + 1} ${rim + 12} Q${x - rx - 22} ${rim + 10} ${x - rx - 20} ${rim + 28} Q${x - rx - 18} ${rim + 44} ${x - rx + 3} ${rim + 40}`, { w: 5, color: '#e4cfae', double: false, halo: 1 });
  stroke(ctx, `M${x - rx + 1} ${rim + 12} Q${x - rx - 22} ${rim + 10} ${x - rx - 20} ${rim + 28} Q${x - rx - 18} ${rim + 44} ${x - rx + 3} ${rim + 40}`, { w: 1.3, double: false, seed: 160 });
  const body = `M${x - rx} ${rim} L${x - brx} ${base - 5} Q${x} ${base + 4} ${x + brx} ${base - 5} L${x + rx} ${rim} Q${x} ${rim + ry * 1.05} ${x - rx} ${rim} Z`;
  obj(ctx, body, { w: 1.6, seed: 161, fill: '#e6d2b0', wash: 'peche', wa: 0.3 });
  ctx.save(); ctx.clip(new Path2D(body)); const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0); g.addColorStop(0, 'rgba(255,248,232,0.25)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,16,50,0.35)'); ctx.fillStyle = g; ctx.fillRect(x - rx, rim, rx * 2, base - rim + 6); ctx.restore();
  stroke(ctx, `M${x - rx + 1.5} ${rim + 22} Q${x} ${rim + 22 + ry} ${x + rx - 1.5} ${rim + 22}`, { w: 3.2, color: '#d98a7a', a: 0.85, double: false, halo: 0 });
  stroke(ctx, `M${x - rx + 2} ${rim + 28} Q${x} ${rim + 28 + ry} ${x + rx - 2} ${rim + 28}`, { w: 1.2, color: '#d98a7a', a: 0.5, double: false, halo: 0 });
  // l'intérieur : la paroi du fond, puis le café qui monte
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, rim, rx - 1.5, ry - 0.8, 0, 0, TAU); ctx.clip();
  ctx.fillStyle = '#b89d7e'; ctx.fillRect(x - rx, rim - ry, rx * 2, ry * 2); ctx.fillStyle = 'rgba(40,20,30,0.35)'; ctx.beginPath(); ctx.ellipse(x, rim - ry * 0.35, rx, ry * 0.8, 0, 0, TAU); ctx.fill();
  if (f > 0.01) {
    const ly = rim + (1 - f) * depth; const lrx = lerp(brx - 2, rx - 1.5, f), lry = lerp(ry - 2, ry - 0.8, f); const col = coffeeCol(f);
    // une ligne mouillée sur la paroi, juste au-dessus du café
    ctx.fillStyle = 'rgba(60,30,20,0.3)'; ctx.beginPath(); ctx.ellipse(x, ly - 1.2, lrx, lry, 0, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, ly, lrx, lry, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, ly, lrx, lry, 0, 0, TAU); ctx.clip();
    // un léger reflet de fenêtre, puis le tourbillon qui tourne avec le débit
    ctx.fillStyle = 'rgba(255,220,170,0.16)'; ctx.beginPath(); ctx.ellipse(x - lrx * 0.25, ly - lry * 0.3, lrx * 0.5, lry * 0.35, -0.1, 0, TAU); ctx.fill();
    const sp = lt * (1.2 + (o.flow || 0) * 3.5); ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { ctx.beginPath(); for (let j = 0; j <= 14; j++) { const u = j / 14; const an = sp + (i * TAU) / 3 + u * 3.2; const r = (0.15 + u * 0.75); const px = x + Math.cos(an) * lrx * r, py = ly + Math.sin(an) * lry * r; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.strokeStyle = `rgba(214,160,100,${0.22 + 0.25 * smooth(0.3, 0.9, f)})`; ctx.lineWidth = 1.1 + i * 0.3; ctx.stroke(); }
    // la crème qui se forme sur les bords, et des petites bulles
    const cr = smooth(0.35, 0.86, f); if (cr > 0) { ctx.strokeStyle = `rgba(214,158,96,${0.75 * cr})`; ctx.lineWidth = 2.2 + cr * 2.5; ctx.beginPath(); ctx.ellipse(x, ly, lrx - 1, lry - 0.5, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = `rgba(245,214,170,${0.4 * cr})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, ly, lrx - 3.4, lry - 1.4, 0, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 16; i++) { const an = i * 2.39 + lt * (0.4 + (i % 3) * 0.15) * (1 + (o.flow || 0) * 2); const r = 0.62 + ((i * 0.37) % 0.33); const k = (Math.sin(lt * 2 + i * 1.7) + 1) / 2; if (k < 0.3 || f < 0.15) continue;
      ctx.fillStyle = `rgba(250,226,190,${0.55 * k * Math.min(1, f * 2)})`; ctx.beginPath(); ctx.arc(x + Math.cos(an) * lrx * r, ly + Math.sin(an) * lry * r, 0.7 + (i % 3) * 0.5, 0, TAU); ctx.fill(); }
    // les vaguelettes là où tombe le filet
    for (const rp of o.ripples || []) { const u = (lt - rp.t) / 0.9; if (u < 0 || u > 1) continue; ctx.strokeStyle = `rgba(255,230,190,${0.5 * (1 - u)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(rp.x, ly, 3 + u * 16, (3 + u * 16) * (lry / lrx), 0, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
  stroke(ctx, `M${x - rx} ${rim} Q${x} ${rim - ry * 2.05} ${x + rx} ${rim}`, { w: 1.2, a: 0.75, seed: 162 });
  stroke(ctx, `M${x - rx} ${rim} Q${x} ${rim + ry * 2.05} ${x + rx} ${rim}`, { w: 1.6, seed: 163 });
  stroke(ctx, `M${x - rx + 5} ${rim + 8} Q${x - rx + 3} ${rim + 24} ${x - rx + 6} ${rim + 36}`, { w: 2, color: '#fff6e4', a: 0.55, double: false, halo: 0 });
}
/** Le filet : épais à la sortie du bec, il s'affine en tombant, ondule à peine, brille sur un côté. */
function stream(ctx, tp, to, flow, lt) {
  const n = 16; const L = [], R = []; const pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n; const x = lerp(tp.x, to.x, u), y = lerp(tp.y, to.y, u * 0.35 + u * u * 0.65); pts.push([x + Math.sin(lt * 17 + u * 9) * 0.9 * u * (0.5 + flow), y]); }
  for (let i = 0; i <= n; i++) { const u = i / n; const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const w = (lerp(2.4 + flow * 5.2, 1.3 + flow * 2.4, Math.pow(u, 0.7)) * (1 + Math.sin(lt * 23 + u * 14) * 0.08)) / 2; L.push(pts[i][0] + nx * w, pts[i][1] + ny * w); R.push(pts[i][0] - nx * w, pts[i][1] - ny * w); }
  const path = new Path2D(); path.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) path.lineTo(L[i], L[i + 1]); for (let i = R.length - 2; i >= 0; i -= 2) path.lineTo(R[i], R[i + 1]); path.closePath();
  const g = ctx.createLinearGradient(tp.x, tp.y, to.x, to.y); g.addColorStop(0, '#5a321c'); g.addColorStop(1, '#3a2012'); ctx.globalAlpha = 0.95; ctx.fillStyle = g; ctx.fill(path); ctx.globalAlpha = 1;
  // le reflet qui court le long du filet
  ctx.strokeStyle = 'rgba(255,226,180,0.7)'; ctx.lineWidth = 0.8 + flow * 0.6; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 1; i < n; i++) { const x = L[i * 2] * 0.62 + pts[i][0] * 0.38, y = L[i * 2 + 1] * 0.62 + pts[i][1] * 0.38; i > 1 ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  stroke(ctx, [L], { w: 0.8, a: 0.5, double: false, halo: 0 });
}
/** La tasse posée ou tenue : rl = bord gauche (pivot de la gorgée), rot = inclinaison ; l'anse est de son côté (à gauche). */
function heldMug(ctx, T, fill1) { ctx.save(); ctx.translate(T.base.x, T.base.y); ctx.rotate(T.rot); ctx.scale(MS, MS); ink.local = MS; mug(ctx, 0, 0, fill1, { level: -T.rot, front: true }); ink.local = 1; ctx.restore(); }
/* l'anse tournée vers nous (de trois quarts), quand il tient la tasse : repère local de mug(ctx, 0, 0) */
const HANDLE_F = 'M-3 -31 Q-19 -33 -18 -20 Q-17 -8 -3 -10';
/* la tasse tenue, repère de la tasse (origine : le milieu du pied) : RL, le bord côté lèvres ; HG, l'anse dans le poing ;
   CA0, l'angle de la main par rapport à la tasse (la main tient l'anse de trois quarts, le pouce dessus) */
const MS = 0.7; const RL = [-18 * MS, -38 * MS], HG = [-16.5 * MS, -20 * MS]; const CA0 = -0.85; /* MS : à table, la tasse à l'échelle du personnage */
const rot2 = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
function handleF(ctx) { stroke(ctx, HANDLE_F, { w: 5.6, double: false }); stroke(ctx, HANDLE_F, { w: 3.2, color: '#e4cfae', double: false, halo: 0 }); }
function mug(ctx, x, y, fill1, o = {}) {
  const r = y - MUG.base; const R = (v) => N(v + r); const X = (v) => N(v - MUG.x + x);
  const body = `M${X(207)} ${R(482)} L${X(210)} ${R(516)} Q${X(225)} ${R(523)} ${X(240)} ${R(516)} L${X(243)} ${R(482)} Q${X(225)} ${R(488)} ${X(207)} ${R(482)} Z`;
  obj(ctx, body, { w: 1.5, seed: 131, fill: '#e4cfae', wash: 'peche', wa: 0.25 });
  stroke(ctx, `M${X(209)} ${R(499)} Q${X(225)} ${R(504)} ${X(241)} ${R(499)}`, { w: 2.2, color: '#d98a7a', a: 0.8, double: false, halo: 0 });
  if (o.front) { ctx.save(); ctx.translate(x, y); handleF(ctx); ctx.restore(); }
  else stroke(ctx, `M${X(207)} ${R(490)} Q${X(193)} ${R(492)} ${X(195)} ${R(502)} Q${X(197)} ${R(511)} ${X(209)} ${R(509)}`, { w: 1.4 });
  if (fill1 > 0.02) { const lev = Math.min(0.6, Math.abs(o.level || 0)); const ly = 482 + r + (1 - fill1) * 8 * (1 - lev * 1.4); ctx.save(); ctx.beginPath(); ctx.ellipse(x, 482 + r, 18, 5.5, 0, 0, TAU); ctx.clip(); ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.ellipse(x - lev * 9, ly + 1, 18, 5.5, 0, 0, TAU); /* penchée, le café glisse vers le bord des lèvres */ ctx.fill(); ctx.strokeStyle = 'rgba(240,200,160,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x + Math.sin(G.t * 3) * 3, ly + 1, 6 + fill1 * 4, 1.5, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  stroke(ctx, `M${X(207)} ${R(482)} Q${X(225)} ${R(476)} ${X(243)} ${R(482)}`, { w: 1.3 });
}
/** L'arôme : des volutes qui montent de la tasse et s'enroulent, plus hautes à mesure qu'elle se remplit. */
function aroma(ctx, x, y, f, t) { const k = smooth(0.08, 0.7, f); if (k < 0.02) return; let d = '';
  for (let i = 0; i < 3; i++) { const ph = t * 0.7 + i * 2.2; const H = (26 + 46 * k) * (0.8 + 0.25 * i); const x0 = x - 12 + i * 12; d += `M${N(x0)} ${N(y)} `;
    for (let j = 1; j <= 12; j++) { const u = j / 12; const curl = u > 0.7 ? Math.sin((u - 0.7) * 14 + ph) * 5 * (u - 0.6) * 3 : 0; d += `L${N(x0 + Math.sin(ph + u * 5) * (2 + u * 7) + curl)} ${N(y - u * H - (u > 0.7 ? Math.cos((u - 0.7) * 14 + ph) * 4 * (u - 0.6) * 3 : 0))} `; } }
  stroke(ctx, d, { w: 1, a: 0.32 * k, double: false, halo: 1 }); }
function steam(ctx, x, y, k, t) { if (k < 0.02) return; let d = ''; for (let i = 0; i < 3; i++) { const ph = t * 0.9 + i * 2.1; const x0 = x - 8 + i * 8; d += `M${N(x0)} ${y} `; for (let j = 1; j <= 6; j++) d += `L${N(x0 + Math.sin(ph + j * 0.9) * (3 + j * 1.4))} ${N(y - j * 9)} `; } stroke(ctx, d, { w: 1, a: 0.45 * k, double: false }); }
export class Cafe {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.step = 'pour'; this.fill = 0; this.tilt = 0; this.tiltT = 0; this.lift = 0; this.kpos = { ...KREST }; this.drag = null; this.flow = 0; this.heat = 0; this.held = false; this.prog = 0; this.hk = 0; this.fil = []; this.lastSpawn = 0; this.noteI = 0; this.armK = 0; this.chest = 0.3; this.done = false; this.lt = 0; this.slow = 1; this.ripples = []; this.glouT = 0; this.tickT = 0; this.perfT = null; this.perfDone = false; this.drip = null; this.rattle = 0; this.sip = new Sip();
    this.hero = new Hero({ x: 128, y: 590, s: 1.35, pose: 'table' }); this.hero.hunchK = 0.7; this.hero.setHand('a', 'hold'); this.hero.setHand('b', 'hold'); this.mugP = { x: MUG.x, y: MUG.base };
    this.motes = new Motes([250, 268, 360, 268, 300, 560, 120, 560], 50, { hue: 40, a: 0.9 }); Object.defineProperty(this, 'motesK', { get: () => 0.45 + 0.55 * G.color.or });
  }
  /** Pas d'avance rapide tant que la bouilloire est en jeu : lâchée bien penchée, elle verse seule (l'aide s'efface) et on peut la reprendre ; puis vient la dernière goutte, au ralenti. */
  get noFF() { return this.step === 'pour'; }
  async enter() {
    camSet(264, 462, 1.85); audio.loop('room', true, 0.35); if (!audio.musicOn) audio.startMusic();
    this.kHint = this.hint = { kind: 'drag', x: 328, y: 480, x2: 296, y2: 540, label: 'Penche la bouilloire', key: 'kettle', ly: 590 }; // il suit la bouilloire (voir update)
    await until(() => this.fill >= 0.86); this.hint = this.kHint = null; this.tiltT = 0; this.autoPour = false;
    await until(() => this.perfDone); // la dernière goutte tombe au ralenti, l'anneau doré s'ouvre
    await sleep(0.6); this.step = 'rest'; audio.thock(150, 0.25); haptic('tick'); await sleep(0.4);
    // la main se retire ; un fondu (on change de point de vue) et on le retrouve assis, la tasse devant lui
    await sleep(0.3); G.fadeT = 1; await until(() => G.fade > 0.97); this.step = 'sit'; this.mugX = MUG.x; camSet(205, 470, 1.32); camTo(190, 470, 1.25, 0.6); G.fadeT = 0; await sleep(1.1);
    this.step = 'savor'; this.hint = { kind: 'hold', x: MUG.x, y: 500, label: 'Garde le doigt posé', key: 'savor', ly: 596 };
    await until(() => this.prog >= 1); this.hint = null; this.done = true; this.held = false;
    // la lumière se resserre dans la poitrine
    const t0 = G.t; this.hero.closeT = 1; await until(() => { this.conv = clamp((G.t - t0) / 1.5, 0, 1); this.chest = 0.45 + this.conv * 0.6; return this.conv >= 1; });
    this.fil = []; const c = this.hero.chest(); const first = await gather(this, 'cafe', c);
    if (!first) return;
    colorOn('peche'); warmTo(0.45); audio.setWarm(0.45); this.hero.closeT = 0; this.hero.smileX = 0.3; this.chest = 0.5; await sleep(1.8);
    await say('Il est bon, ce café.', { hold: 2.4 }); await sleep(0.6); this.dir.next();
  }
  update(dt) {
    const h = this.hero;
    // horloge locale : elle ralentit au moment parfait (la dernière goutte), puis reprend
    this.slow = lerp(this.slow, this.perfT !== null && !this.perfDone ? 0.28 : 1, 1 - Math.exp(-dt * 6)); this.lt += dt * this.slow;
    // bouilloire
    if (this.step === 'pour') {
      this.lift = lerp(this.lift, this.drag ? 1 : this.lift > 0.5 && this.fill > 0.02 ? 1 : 0, 1 - Math.exp(-dt * 7));
      if (!this.drag) { this.tv = (this.tv || 0) + ((this.tiltT - this.tilt) * 110 - (this.tv || 0) * 11) * dt; this.tilt = clamp(this.tilt + this.tv * dt, -0.15, 1.05); } else this.tv = 0;
      const tgt = { x: lerp(KREST.x, KH.x, this.lift), y: lerp(KREST.y, KH.y, easeOut(this.lift)) - Math.sin(this.lift * Math.PI) * 6 }; this.kpos = tgt;
      if (this.kHint) this.hint = this.autoPour ? null : this.kHint; /* lâchée bien penchée, elle verse d'elle-même : plus rien à montrer */
      if (this.hint) { const hx = tgt.x - 40, hy = tgt.y - 12; Object.assign(this.hint, { x: hx, y: hy, x2: hx - 32, y2: hy + 60 }); } // restée levée après une première verse : l'aide la suit
      // le débit suit l'inclinaison
      this.flow = lerp(this.flow, this.fill < 0.86 ? smooth(0.5, 0.95, this.tilt) : 0, 1 - Math.exp(-dt * 10));
      const ly = PM.rim + (1 - this.fill) * PM.depth; const tp = kettleTip(this.kpos.x, this.kpos.y, this.tilt); const ix = clamp(tp.x - 4 - this.flow * 4, PM.x - PM.rx + 8, PM.x + PM.rx - 8); this.impact = { x: ix, y: ly };
      if (this.flow > 0.02) {
        const f0 = this.fill; this.fill = Math.min(0.86, this.fill + this.flow * dt * 0.2); this.heat = Math.min(1, this.heat + dt * this.flow * 0.5);
        // éclaboussures et vaguelettes au point d'impact
        if (Math.random() < this.flow * dt * 26) burst(G.P, ix + rand(-3, 3), ly - 1, { n: 2, speed: 30 + this.flow * 30, hues: [32, 26], life: 0.45, k: 1, s: 1.3, grav: 160, tur: 0 });
        if (this.lt - (this.ripT || 0) > 0.16) { this.ripT = this.lt; this.ripples.push({ x: ix, t: this.lt }); if (this.ripples.length > 8) this.ripples.shift(); }
        // « glou » : de petites notes rondes qui montent avec le niveau, et de petits tics sous le doigt
        this.glouT -= dt * (0.6 + this.flow); if (this.glouT <= 0) { this.glouT = rand(0.28, 0.5); audio.note(-6 + Math.round(this.fill * 8), { kind: 'drop', vel: 0.12 + this.flow * 0.14, pan: -0.2, dur: 0.4 }); }
        this.tickT -= dt; if (this.tickT <= 0) { this.tickT = 0.42 - this.flow * 0.16; haptic('tick'); }
        // le moment parfait : on arrête de verser pile au bon niveau
        if (f0 < 0.86 && this.fill >= 0.86) { this.perfT = G.t; this.flow = 0; this.drip = { y: tp.y, x: tp.x, lt: this.lt }; haptic('soft'); camTo(PM.x + 34, 486, 2.08, 1.6); }
      }
      // la dernière goutte, au ralenti, puis le « ploc » et l'anneau doré
      if (this.drip && !this.drip.hit) { const u = (this.lt - this.drip.lt) / 0.32; this.drip.y = lerp(this.drip.y, ly, clamp(u * u, 0, 1)); this.drip.x = lerp(this.drip.x, ix, 0.05);
        if (u >= 1) { this.drip.hit = true; this.ringT = G.t; this.ripples.push({ x: ix, t: this.lt }, { x: ix, t: this.lt + 0.15 });
          audio.note(-3, { kind: 'drop', vel: 0.45 }); audio.thock(120, 0.18); audio.note(audio.snap(14), { kind: 'glass', vel: 0.34, delay: 0.06 }); audio.note(audio.snap(19), { kind: 'glass', vel: 0.2, delay: 0.24 }); haptic('strong');
          burst(G.P, ix, ly - 2, { n: 14, speed: 60, hues: [44, 36], life: 1.2, k: 4, s: 2.4, grav: 30, ring: true });
          setTimeout(() => { this.perfDone = true; camTo(264, 462, 1.85, 0.8); }, 1100); } }
      audio.loop('pour', this.flow > 0.04, 1, 0.15); audio.tune('pour', { f: 520 + this.fill * 1500, level: this.flow });
      if (this.fill >= 0.86 && this.tilt > 0.1 && !this.drag) this.tilt = lerp(this.tilt, 0, 1 - Math.exp(-dt * 6));
      this.rattle = lerp(this.rattle, this.flow > 0.05 ? 0.25 : 0, 1 - Math.exp(-dt * 4));
      // indice diégétique : la bouilloire frémit, le couvercle tressaute et un peu de vapeur s'échappe
      if (this.hint && !this.drag && this.fill < 0.02 && (G.nudge || 0) > 0.05) { this.bubT = (this.bubT || 0) - dt; this.rattle = Math.max(this.rattle, G.nudge * Math.max(0, 1 - (this.bubT % 2.4) * 2)); if (this.bubT <= 0) { this.bubT = 2.4 - G.nudge; this.tv = (this.tv || 0) + 1.4 * G.nudge; audio.thock(420, 0.06 * G.nudge); const tp = kettleTip(this.kpos?.x ?? KREST.x, this.kpos?.y ?? KREST.y, this.tilt); for (let j = 0; j < 4; j++) G.P.add(tp.x + rand(-3, 3), tp.y - 4, rand(-8, 4), rand(-26, -12), { h: 210, life: rand(1.2, 2), s: rand(3, 6), drag: 1, grav: -6, tur: 10, a: 0.5 }); } }
    }
    if (this.step === 'rest') { this.lift = lerp(this.lift, 0, 1 - Math.exp(-dt * 6)); this.tilt = lerp(this.tilt, 0, 1 - Math.exp(-dt * 8)); this.kpos = { x: KREST.x, y: lerp(KREST.y, KH.y, this.lift) }; audio.loop('pour', false); }
    this.armK = lerp(this.armK, this.step === 'pour' && (this.drag || this.lift > 0.05) ? 1 : 0, 1 - Math.exp(-dt * 5));
    // savourer (un doigt déjà posé pendant le fondu compte aussi)
    if (this.step === 'savor' && !this.done && G.touching && !this.held) this.held = true;
    const holding =this.step === 'savor' && this.held && !this.done; this.hk = lerp(this.hk, holding || (this.done && this.conv < 1) ? 1 : 0, 1 - Math.exp(-dt * (holding ? 2.2 : 3)));
    if (this.step === 'savor' || this.step === 'sit') {
      // en s'asseyant, il ramène doucement la tasse vers lui (on ne boit pas les bras tendus)
      this.mugX = lerp(this.mugX ?? MUG.x, 206, 1 - Math.exp(-dt * 1.6));
      /* Boire (la même gorgée que partout, sip.js) : la main droite tient la tasse par l'anse, l'autre reste posée à plat
         sur la table. Garder le doigt posé lance une gorgée ; relâcher avant d'avoir bu la fait redescendre en douceur.
         La tasse est accrochée à la main (jamais l'inverse) : c'est le poignet qu'on cherche, la main prolonge
         l'avant-bras à un petit pli près, et la tasse en découle ; son bord vient contre la lèvre du bas. */
      const S = this.sip;
      if (this.step === 'savor' && !this.done) {
        if (holding && !S.on) { this.sipGap = (this.sipGap ?? 0) - dt; if (this.sipGap <= 0) S.start(); }
        if (!holding && S.on) S.abort();
      }
      const wasOn = S.on;
      for (const e of S.update(dt)) {
        if (e === 'lip') audio.thock(240, 0.05);
        if (e === 'gulp') { audio.note(-8, { kind: 'drop', vel: 0.1, dur: 0.3 }); haptic('tick'); }
        if (e === 'down') { audio.thock(170, 0.1); haptic('tick'); }
        if (e === 'sigh') h.sigh();
      }
      if (wasOn && !S.on) { this.sipGap = 0.9; if (S.fired.gulp) this.smile0 = Math.min(0.3, (this.smile0 ?? 0) + 0.12); } /* entre deux gorgées, on garde la tasse en main, posée ; chaque gorgée laisse un peu plus de sourire */
      const v = S.v; this.upK = Math.max(0, v.up); this.tip = v.tip;
      h.blend('table', 'sip', this.upK * 0.3);
      h.cur.ta += v.head * 0.04; h.cur.na += v.head * 0.15 + v.gulp * 0.03; h.cur.ht -= v.head * 0.05; /* la tête va à la rencontre de la tasse */
      for (const f of ['fa', 'fb']) h.cur[f][1] = SEAT_FOOT; /* les deux pieds posés à plat sur le sol */
      const J = h.J, fl = h.flip || 1; const mo = rot2(J.rot, h.look * 8 * 1.05, 12.5); const m = h.toWorld([J.hd[0] + mo[0], J.hd[1] + mo[1]]);
      const rest = { x: this.mugX + RL[0], y: TB + RL[1] }; let W = { ...rest, rot: 0 };
      if (S.on) { const lt = 1 - v.tip; const lip = { x: m.x - fl * (2.5 - lt * 7), y: m.y + 5.8 + lt * 9 }; /* droite, la tasse attend juste sous la lèvre ; c'est en s'inclinant qu'elle vient la toucher */ const c = { x: lip.x + fl * 15, y: lerp(rest.y, lip.y, 0.62) }; const u = clamp(v.up, 0, 1), w = 1 - u;
        /* un arc doux : la tasse passe un peu devant, puis vient vers la bouche ; elle s'incline contre la lèvre */
        W = { x: w * w * rest.x + 2 * w * u * c.x + u * u * lip.x, y: w * w * rest.y + 2 * w * u * c.y + u * u * lip.y, rot: -fl * (0.46 * v.tip + 0.07 * Math.sin(u * Math.PI)) }; }
      h.handAim = { a: 0.12 }; const R = heroHold(h, W, { rim: RL, grip: HG, a0: CA0, flex: 0.6, prev: this.wr0, minReach: 16 }); this.wr0 = R.wr;
      this.mugT = { base: R.base, rot: R.rot }; this.mugP = R.base;
      h.armSplit = 'b'; h.grab('a', this.mugX - 34, TB - 3, 1); h.setHand('a', 'flat'); /* l'autre main reste à plat sur la table */
      if (!this.done) { h.closeT = Math.max(v.eyes, holding && !S.on ? 0.3 : 0); h.smileX = lerp(h.smileX, (this.smile0 ?? 0) + v.savor * 0.22, 1 - Math.exp(-dt * 3)); h.sighMouth = 0.28; }
      this.sh = v.sh; h.rate = lerp(1, 0.72, this.hk); h.amp = lerp(1, 1.8, this.hk);
      if (holding && this.hk > 0.6) {
        this.prog = Math.min(1, this.prog + dt / 5.8); /* une seule gorgée suffit */ this.chest = lerp(this.chest, 0.4 + this.prog * 0.6, 1 - Math.exp(-dt * 2));
        if (false && G.t - this.lastSpawn > 0.85 && this.fil.length < 9) { /* plus de filaments lumineux qui tournent autour de lui : la chaleur passe par la vapeur et la lumière de la poitrine */ this.lastSpawn = G.t; const c = h.chest(); this.fil.push(new Filament({ x0: this.mugP.x, y0: this.mugP.y - 42, cx: c.x + 10, cy: c.y - 34, r: rand(48, 92), ry: rand(0.4, 0.62), turns: rand(0.38, 0.62), len: 40, h: rand(30, 50), born: G.t, life: rand(7, 10), w: rand(0.9, 1.4) })); audio.hiss({ f: 800, q: 0.7, a: 0.03, atk: 0.4, dec: 0.6, type: 'lowpass' }); }
        // une note à chaque haut de respiration
        const s = Math.sin(h.ph), up = Math.cos(h.ph) > 0; if (this.wasUp && !up) { const MEL = [7, 9, 12, 10, 9, 12, 14, 12]; audio.note(audio.snap(MEL[this.noteI++ % MEL.length]), { kind: 'keys', vel: 0.26, pan: -0.2 }); audio.swell(0.4, 2.5); } this.wasUp = up;
        if (Math.random() < dt * 8) G.P.add(this.mugP.x + rand(-10, 10), this.mugP.y - 44, rand(-6, 6), rand(-20, -10), { h: rand(30, 48), life: rand(2, 3.5), k: 3, s: rand(1.4, 3), drag: 0.8, grav: -6, tur: 8 });
      }
      if (!holding && !this.done) for (const f of this.fil) f.life = Math.min(f.life, G.t - f.born + 2.4);
    }
    h.update(dt);
    /* la respiration de la gorgée : on inspire en montant la tasse (les épaules montent à peine), on expire en la reposant */
    if (this.sh && h.J) { const r = this.sh * 1.6, J = h.J; J.shB[1] -= r; J.shA[1] -= r * 0.8; J.ch[1] -= r * 0.55; J.hd[1] -= r * 0.5; }
    this.fil = this.fil.filter((f) => f.alive(G.t) || this.done);
    this.heat = Math.max(this.heat, this.step !== 'pour' ? 1 : 0);
  }
  down(p) {
    if (this.step === 'pour' && this.fill < 0.86 && dist(p.x, p.y, this.kpos.x - 40, this.kpos.y) < 90) { this.drag = { x0: p.x, y0: p.y, t0: this.tilt }; audio.thock(200, 0.12); haptic('tick'); if (this.lift < 0.1) audio.hiss({ f: 600, q: 1, a: 0.05, dec: 0.1 }); }
    if (this.step === 'savor') { this.held = true; G.idle = 0; }
  }
  move(p) { const d = this.drag; if (!d) return; this.tilt = clamp(d.t0 + ((p.y - d.y0) - (p.x - d.x0) * 0.6) / 120, 0, 1.05); G.idle = 0; }
  /* lâchée bien penchée, la bouilloire reste inclinée et finit de verser toute seule : le geste montré (pencher puis lever le doigt) suffit */
  up() { if (this.drag) { this.drag = null; const keep = this.step === 'pour' && this.tilt > 0.55 && this.fill < 0.86; this.autoPour = keep; this.tiltT = keep ? 0.82 : 0; } this.held = false; }
  draw(ctx) {
    const v = view(); const sit = this.step === 'sit' || this.step === 'savor'; const F = sit ? FLOOR2 : 680, T = sit ? TB : 520; floor(ctx, F);
    // table et chaise (assis, la table arrive à hauteur du ventre et ses pieds touchent le sol)
    stroke(ctx, `M150 ${T} L${N(Math.max(420, v.x1 + 10))} ${T} M150 ${T} L150 ${T + 10} L${N(Math.max(420, v.x1 + 10))} ${T + 10} M170 ${T + 10} L170 ${F}`, { w: 1.5, seed: 140 });
    obj(ctx, `M60 600 L130 600 L130 610 L60 610 Z M66 610 L66 ${F} M124 610 L124 ${F} M64 600 L58 470`, { w: 1.4, seed: 141 });
    // derrière : la fenêtre du matin et l'étagère
    const kw = 'M236 262 L364 262 L364 430 L236 430 Z'; const sky = ctx.createLinearGradient(0, 262, 0, 430); sky.addColorStop(0, '#2a2f6a'); sky.addColorStop(0.7, '#7a5a7a'); sky.addColorStop(1, '#e0a27c');
    fill(ctx, kw, sky, 0.55 + 0.35 * G.color.or, 142, 0.4);
    stroke(ctx, 'M236 430 L262 418 L282 424 L300 408 L322 420 L346 412 L364 418', { w: 1, a: 0.35, double: false });
    stroke(ctx, kw, { w: 1.6, seed: 143 }); stroke(ctx, 'M300 262 L300 430 M236 346 L364 346', { w: 1.2, seed: 144 });
    obj(ctx, 'M226 430 L374 430 L370 439 L230 439 Z', { w: 1.3, seed: 145, fill: '#2b2445' });
    stroke(ctx, 'M40 372 L150 372', { w: 1.5, seed: 146 });
    for (const [jx, jh, c] of [[58, 30, 'or'], [84, 22, 'peche'], [112, 34, 'sauge']]) obj(ctx, `M${jx - 9} 372 L${jx - 10} ${372 - jh + 4} Q${jx} ${372 - jh - 2} ${jx + 10} ${372 - jh + 4} L${jx + 9} 372 Z`, { w: 1.2, seed: jx, wash: c, wa: 0.35 });
    if (this.step === 'pour' || this.step === 'rest') { // une nappe à carreaux tombe du bord de la table
      const x0 = 150, x1 = Math.max(420, v.x1 + 10);
      const clo = `M${x0} 522 L${N(x1)} 522 L${N(x1)} 596` + (() => { let d = ''; for (let x = x1; x > x0; x -= 14) d += ` Q${N(x - 7)} ${N(606 + Math.sin(x * 0.3) * 1.5)} ${N(x - 14)} 596`; return d; })() + ' Z';
      obj(ctx, clo, { w: 1.4, seed: 170, fill: '#2a2a5a', wash: 'peche', wa: 0.3 }); let ck = ''; for (let x = x0 + 12; x < x1; x += 16) ck += `M${x} 524 L${N(x + 2)} 594 `; for (let y = 536; y < 596; y += 16) ck += `M${x0} ${y} L${N(x1)} ${y + 1} `; stroke(ctx, ck, { w: 2.4, color: '#d98a7a', a: 0.22 + 0.2 * G.color.peche, double: false, halo: 0 }); }
    if (this.step === 'sit' || this.step === 'savor') { this.hero.draw(ctx, (c) => (this.mugT ? heldMug(c, this.mugT, this.fill) : mug(c, this.mugP.x, this.mugP.y, this.fill, { front: true }))); steam(ctx, this.mugP.x, this.mugP.y - 30, this.heat * (1 - this.hk * 0.8) * (this.done ? 0.4 : 1), G.t); return; }
    // gros plan : la grande tasse, le filet, la bouilloire et la main
    bigMug(ctx, this.fill, { lt: this.lt, flow: this.flow, ripples: this.ripples });
    aroma(ctx, PM.x, PM.rim - 4, this.fill, this.lt);
    const tp = kettleTip(this.kpos.x, this.kpos.y, this.tilt); const to = this.impact || { x: PM.x, y: PM.base };
    ctx.save(); const cp = new Path2D(); cp.rect(v.x0 - 20, v.y0 - 20, v.x1 - v.x0 + 40, PM.rim - v.y0 + 20); cp.ellipse(PM.x, PM.rim, PM.rx - 1.5, PM.ry - 0.8, 0, 0, TAU); ctx.clip(cp);
    if (this.flow > 0.03) stream(ctx, tp, to, this.flow, this.lt);
    if (this.drip && !this.drip.hit) { const d = this.drip; ctx.fillStyle = '#4a2a18'; ctx.beginPath(); ctx.ellipse(d.x, d.y, 2.2, 3.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,226,180,0.8)'; ctx.beginPath(); ctx.arc(d.x - 0.7, d.y - 1, 0.7, 0, TAU); ctx.fill(); }
    ctx.restore();
    kettle(ctx, this.kpos.x, this.kpos.y, this.tilt, { rattle: this.rattle });
    // avant de verser, un filet de vapeur s'échappe du bec (l'eau est prête)
    if (this.flow < 0.05 && this.fill < 0.02) { let d = ''; for (let i = 0; i < 2; i++) { const ph = G.t * 0.8 + i * 2.6; const u0 = (G.t * 0.35 + i * 0.5) % 1; d += `M${N(tp.x + i * 3)} ${N(tp.y - 3)} `; for (let j = 1; j <= 6; j++) d += `L${N(tp.x + i * 3 + Math.sin(ph + j * 0.9) * (1.5 + j * 1.3) - j * 0.8)} ${N(tp.y - 3 - j * 6 * (0.7 + u0 * 0.3))} `; } stroke(ctx, d, { w: 0.9, a: 0.4 + 0.3 * (G.nudge || 0), double: false, halo: 0.4 }); }
    cornerArm(ctx, this.kpos.x + 2, this.kpos.y + 4, { side: 1, k: this.armK, pose: 'grip', hand: 19, seed: 150, trail: { key: 'cafe', k: 0.6 } });
  }
  light(ctx) {
    // le rayon de soleil qui tombe de la fenêtre sur la table
    const ok = 0.4 + 0.6 * G.color.or; const g = ctx.createLinearGradient(330, 270, 200, 540); g.addColorStop(0, `hsla(38,90%,70%,${0.13 * ok})`); g.addColorStop(1, 'hsla(30,90%,60%,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(250, 268); ctx.lineTo(360, 268); ctx.lineTo(300, 560); ctx.lineTo(120, 560); ctx.closePath(); ctx.fill();
    shafts(ctx, [250, 268, 360, 268], [120, 560, 300, 560], 38, 0.07 * ok, G.t, 7, 9);
    glow(ctx, 300, 330, 90, 34, 0.12 * ok);
    if (this.step === 'pour' || this.step === 'rest') { const im = this.impact || { x: PM.x, y: PM.rim }; if (this.flow > 0.03) glow(ctx, im.x, im.y, 24 + this.flow * 18, 38, 0.32 * this.flow); glow(ctx, PM.x, PM.rim + 4, 40, 34, 0.12 * this.fill);
      // l'anneau doré du moment parfait
      if (this.ringT) { const u = (G.t - this.ringT) / 1.5; if (u < 1) { const r = PM.rx * (0.4 + easeOut(u) * 1.6); ctx.globalAlpha = 1 - u; ctx.strokeStyle = hsl(44, 90, 0.85); ctx.lineWidth = 3 * (1 - u) + 0.6; ctx.beginPath(); ctx.ellipse(im.x, im.y, r, r * PM.ry / PM.rx, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; glow(ctx, im.x, im.y, 30 + u * 40, 44, 0.5 * (1 - u)); } }
      return; }
    const h = this.hero; const c = h.chest(); const conv = this.conv || 0; const br = Math.sin(h.ph);
    chestLight(ctx, c.x, c.y, this.chest * (0.7 + this.hk * 0.3), G.t, [42, 30], br);
    if (this.hk > 0.05) glow(ctx, c.x + 10, c.y - 30, 200, 38, 0.06 * this.hk + this.prog * 0.06);
    for (const f of this.fil) { if (conv > 0) { f.r *= 1 - conv * 0.06; f.cx = lerp(f.cx, c.x, conv * 0.1); f.cy = lerp(f.cy, c.y, conv * 0.1); } else { f.cx = c.x + 10; f.cy = c.y - 34; f.x0 = this.mugP.x; f.y0 = this.mugP.y - 42; }
      ribbon(ctx, f.build(G.t, br), { width: f.w * 0.8, alpha: 0.42, strands: 1, t: G.t, hueOf: (u) => f.h + u * 12, sat: 82 }); }
    if (this.done && this.fill) glow(ctx, c.x, c.y, 50 + conv * 60, 44, 0.3 * conv);
  }
}

// ---------- La pluie dans la main ----------
// Mini-jeu : la main, paume vers le ciel, glisse de gauche à droite pour recueillir des gouttes lumineuses parmi la pluie.
// Chaque goutte attrapée : éclaboussure, ondulation, note de piano, et l'eau monte dans la paume. Après dix gouttes, la main
// se retourne doucement et l'eau coule entre les doigts.
const WIN = { x0: 40, x1: 360, top: 104, mid: 440, bot: 770 };
const HY = 612, GOAL = 10; // hauteur de la main ; nombre de gouttes à recueillir
const PHRASE = [7, 9, 11, 14, 12, 16, 14, 18, 21, 19]; // une petite phrase de piano qui monte, une note par goutte
const CATCH = { f: [[-0.06, 0.18, 0.22, 0.15, 0.8], [-0.02, 0.2, 0.24, 0.16, 0.8], [0.03, 0.22, 0.26, 0.17, 0.78], [0.08, 0.26, 0.28, 0.2, 0.74]], t: [-0.62, 0.22, 0.16, 0.88], palm: true }; // paume ouverte vers le ciel, doigts légèrement recourbés
const SIZE = 64;
// La main tendue sous la pluie. pk = 0 : la paume est creusée vers le ciel ; pk = 1 : le poignet s'est retourné, doigts pendants.
function rainArm(ctx, x, y, pk, dip, sway) {
  const e = easeInOut(pk); y += dip;
  const ex = lerp(x + 96, x + 112, e), ey = lerp(y + 210, y + 135, e); const l = Math.hypot(ex - x, ey - y); const ux = (x - ex) / l, uy = (y - ey) / l;
  const wx = x - ux * SIZE * 0.36, wy = y - uy * SIZE * 0.36 + 6; const pose = mixPose(CATCH, 'relax', smooth(0.3, 0.85, pk)); const sq = lerp(0.7, 1, e);
  const r = arm(ctx, [[N(x + 190), 1040], [N(ex), N(ey)], [N(wx), N(wy)]], { w0: 54, w1: 40, pose, hand: SIZE, seed: 180, bend: lerp(-0.12 + sway, -1.75, e), sq });
  const ox = r.x - Math.cos(r.ang) * SIZE * 0.12, oy = r.y - Math.sin(r.ang) * SIZE * 0.12; // origine de la main
  return { ...r, ox, oy, pose, pc: { x: ox + Math.cos(r.ang) * SIZE * 0.5 * sq, y: oy + Math.sin(r.ang) * SIZE * 0.5 * sq } };
}
const dropPath = (ctx, x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y - r * 2.3); ctx.bezierCurveTo(x + r * 0.3, y - r * 1.3, x + r, y - r * 0.55, x + r, y + r * 0.25); ctx.arc(x, y + r * 0.25, r, 0, Math.PI, false); ctx.bezierCurveTo(x - r, y - r * 0.55, x - r * 0.3, y - r * 1.3, x, y - r * 2.3); ctx.closePath(); };
export class Pluie {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.sash = 0; this.sashV = 0; this.step = 'open'; this.drag = null; this.hand = { x: 200, y: 1000, tx: 200, vx: 0 }; this.pk = 0; this.dip = 0; this.caught = 0; this.ripples = []; this.cat = null; this.water = 0; this.waterV = 0;
    this.gd = []; this.nextDrop = 0; this.spawned = 0; this.pc = { x: 200, y: HY + 12 }; this.tips = []; this.t1 = 0; this.sway = 0; this.arm = null; this.sillT = 0;
    this.rain = new Rain(WIN.x0, WIN.top - 40, WIN.x1 + 40, WIN.bot, 46, { a: 0.5, speed: 560, len: 22, wind: 0.08 });
    this.drops = []; for (let i = 0; i < 40; i++) this.drops.push({ x: rand(WIN.x0 + 10, WIN.x1 - 10), y: rand(WIN.top + 10, WIN.bot - 10), r: rand(1, 3), run: Math.random() < 0.25 ? rand(10, 40) : 0, v: 0 });
  }
  get openTop() { return WIN.bot - this.sash; }
  /** Attraper les gouttes : l'aide s'efface au premier toucher, mais la main suit le doigt jusqu'à la dernière (pas d'avance rapide). */
  get noFF() { return this.step === 'hand'; }
  async enter() {
    camSet(200, 440, 1); audio.loop('room', true, 0.25); audio.loop('rain', true, 0.7); audio.open(0); if (!audio.musicOn) audio.startMusic();
    if (!this.opts.replay) stamp('l’après-midi');
    this.hint = { kind: 'drag', x: 200, y: 740, x2: 200, y2: 520, label: 'Ouvre la fenêtre', key: 'window' }; // il suit le bas de la vitre (voir update)
    await until(() => this.sash > 150); this.hint = null; this.step = 'rise'; audio.thock(130, 0.2); haptic('tick'); // la vitre finit de glisser seule
    await sleep(1.5); this.step = 'hand'; this.t1 = G.t; // la main est sortie ; le mot discret s'écrit dans la pluie (voir draw)
    this.hint = { kind: 'stroke', x: 150, y: HY + 70, x2: 260, y2: HY + 70, label: 'Attrape les gouttes', key: 'catch', any: true }; // jusqu'au premier toucher
    await until(() => this.caught >= GOAL); this.hint = null; this.step = 'hold';
    // un instant : la paume pleine, la lumière dans l'eau, un dernier accord tout doux
    audio.note(0, { kind: 'piano', vel: 0.2, dur: 2.2 }); audio.note(7, { kind: 'piano', vel: 0.14, dur: 2.2, delay: 0.08 }); await sleep(1.5);
    // elle retourne délicatement la main : l'eau s'écoule entre les doigts
    this.step = 'pour'; const t0 = G.t; await until(() => { this.pk = clamp((G.t - t0) / 2.6, 0, 1); return this.pk >= 1; });
    await until(() => this.water <= 0.01); await sleep(0.6);
    this.step = 'leave'; await sleep(1.0);
    const first = await gather(this, 'pluie', { x: 200, y: 600 }, { flowers: false, to: { x: 200, y: 500 } });
    if (!first) return;
    colorOn('ciel'); colorOn('sauge'); warmTo(0.6); audio.setWarm(0.6); this.step = 'after'; await sleep(1.6);
    // un chat trempé, sur le rebord
    // il arrive en marchant sur le rebord, tout trempé, s'arrête devant la fenêtre, s'ébroue, s'assoit et miaule
    const wc = new Cat('stand', { dir: -1, wet: 1, eyes: 1 }); wc.gait = 1; this.cat = { st: wc, x: 470, y: WIN.bot - 2, s: 0.55, walk: true }; await sleep(0.4); audio.meow(true, 1.15);
    await until(() => !this.cat.walk); await sleep(0.5); wc.pose('sit', 0.9); await sleep(1); this.cat.shake = 1.1; audio.thock(90, 0.12); haptic('soft'); await sleep(1.4); wc.turn = -0.6; wc.earL = 1; audio.meow(true, 0.95); await sleep(1.2);
    await say('Toi aussi, t’es trempé.', { hold: 2.2, pos: 'high' }); await sleep(0.4); this.dir.next();
  }
  spawnDrop(first) {
    const H = this.hand; const near = first || Math.random() < 0.45; const x = near ? clamp(H.x + rand(-80, 80), WIN.x0 + 24, WIN.x1 - 24) : rand(WIN.x0 + 24, WIN.x1 - 24);
    this.gd.push({ x, y: first ? HY - 330 : WIN.top + 8, v: rand(175, 205), ph: rand(TAU), age: 0 }); this.spawned++;
  }
  update(dt) {
    // fenêtre à guillotine : elle colle un peu, puis glisse
    if (!this.drag) { if (this.step !== 'open' && this.sash < 280) this.sashV = Math.max(this.sashV, (280 - this.sash) * 4); /* assez ouverte : elle finit de glisser */ this.sashV *= Math.exp(-dt * 12); this.sash = clamp(this.sash + this.sashV * dt, 0, 300); }
    if (this.hint?.key === 'window') { const hy = WIN.bot - 30 - this.sash; this.hint.y = hy; this.hint.y2 = hy - 220; }
    // invitation : un courant d'air soulève la vitre d'un rien (elle claque doucement)
    const nu = G.touching ? 0 : (G.nudge || 0) * Math.max(0, Math.sin(G.t * 1.6)) ** 4; const sn = this.step === 'open' && !this.drag ? nu * 7 : 0;
    this.sash = Math.max(0, this.sash - (this.sashN || 0) + sn); this.sashN = sn; if (sn > 5 && !this.rattled) { this.rattled = true; audio.thock(320, 0.05); audio.thock(300, 0.04, 0.09); } if (sn < 1) this.rattled = false;
    audio.open(this.sash / 300); audio.loop('rain', true, 0.7 + (this.sash / 300) * 0.5, 0.3);
    // la main : glissement horizontal seulement, un peu de ressort ; elle monte du bas de l'écran, et repart de même
    const H = this.hand; if (this.step !== 'hand') H.tx = this.step === 'pour' || this.step === 'hold' ? H.x : H.tx;
    H.vx += ((H.tx - H.x) * 62 - H.vx * 11.5) * dt; H.x += H.vx * dt; this.sway = clamp(-H.vx * 0.0011, -0.2, 0.2);
    const ty = this.step === 'open' ? 1000 : this.step === 'leave' || this.step === 'after' ? 1060 : HY; H.y = lerp(H.y, ty, 1 - Math.exp(-dt * (this.step === 'leave' ? 1.5 : 2.2)));
    this.dip *= Math.exp(-dt * 9);
    // l'eau de la paume : elle monte au rythme des gouttes ; elle se vide quand la main est retournée
    const target = this.step === 'pour' ? (this.pk > 0.6 ? 0 : this.caught / GOAL) : this.step === 'leave' || this.step === 'after' ? 0 : this.caught / GOAL;
    this.waterV += ((target - this.water) * (this.step === 'pour' ? 3.2 : 60) - this.waterV * (this.step === 'pour' ? 4 : 12)) * dt; this.water = clamp(this.water + this.waterV * dt, 0, 1);
    if (this.step === 'pour' && this.pk > 0.6) this.water = Math.max(0, this.water - dt * 0.3);
    // gouttes lumineuses : une toutes les ~1,1 s, une partie vers la main (jamais de frustration : celles qui passent près sont attirées)
    if (this.step === 'hand') { this.nextDrop -= dt; const live = this.gd.filter((d) => !d.gone).length; if (this.nextDrop <= 0 && live < 4) { this.spawnDrop(this.spawned === 0); this.nextDrop = rand(0.95, 1.3); } }
    const PC = this.pc; const catchY = PC.y - 4;
    for (const d of this.gd) {
      d.age += dt; const py = d.y; d.y += d.v * dt; d.x += Math.sin(d.age * 3 + d.ph) * 4 * dt;
      if (this.step === 'hand' && d.y > catchY - 190 && d.y < catchY) { const dx = PC.x - d.x; if (Math.abs(dx) < 64) d.x += dx * Math.min(1, dt * 1.5); } // un léger aimant, discret
      if (this.step === 'hand' && !d.gone && py < catchY && d.y >= catchY && Math.abs(d.x - PC.x) < 30) { d.gone = true; this.hit(d.x, catchY); }
      else if (d.y > WIN.bot - 6 && !d.gone) { d.gone = true; burst(G.P, d.x, WIN.bot - 4, { n: 4, speed: 45, hues: [198], life: 0.5, k: 1, s: 1.2, grav: 200, tur: 0 }); }
    }
    this.gd = this.gd.filter((d) => !d.gone && d.y < WIN.bot + 40);
    // la pluie ordinaire passe et s'éteint sur la paume sans rien déclencher
    this.rain.update(dt, this.step === 'hand' || this.step === 'hold' ? (p) => { if (p.y < this.openTop) return false; const dx = (p.x - PC.x) / 30, dy = (p.y - (PC.y - 2)) / 10; if (dx * dx + dy * dy < 1) { if (Math.random() < 0.2) burst(G.P, p.x, p.y, { n: 1, speed: 25, hues: [200], life: 0.3, k: 1, s: 0.9, grav: 160, tur: 0 }); return true; } if (p.y > WIN.bot - 6 && Math.random() < 0.3) { burst(G.P, p.x, WIN.bot - 4, { n: 2, speed: 40, hues: [200], life: 0.4, k: 1, s: 1, grav: 200, tur: 0 }); } return false; } : null);
    // l'eau qui coule entre les doigts : des gouttes à l'extrémité du fil, un petit clapotis sur le rebord
    if (this.step === 'pour' && this.pk > 0.7 && this.water > 0.03) { this.sillT -= dt; if (this.sillT <= 0 && this.tips.length) { this.sillT = rand(0.12, 0.22); const t = this.tips[(Math.random() * this.tips.length) | 0]; burst(G.P, t[0] + rand(-2, 2), WIN.bot - 4, { n: 2, speed: 36, hues: [198, 190], life: 0.5, k: 1, s: 1.1, grav: 220, tur: 0 }); if (Math.random() < 0.5) audio.thock(900 + rand(0, 500), 0.012); } }
    this.ripples = this.ripples.filter((r) => G.t - r.t < 1.1);
    for (const d of this.drops) if (d.run) { d.v = d.v || rand(8, 30); d.y += d.v * dt; if (d.y > WIN.bot) { d.y = rand(WIN.top, WIN.mid); d.x = rand(WIN.x0 + 10, WIN.x1 - 10); } }
    if (this.cat) { const c = this.cat; const st = c.st; if (c.walk) { const sp = Math.min(1, (c.x - 292) / 40 + 0.15); c.x -= 78 * dt * clamp(sp, 0.2, 1); st.gait = clamp(sp + 0.2, 0.3, 1); if (c.x <= 292) { c.walk = false; st.gait = 0; st.pose('stand', 0.5); } }
      if (c.shake > 0) { c.shake -= dt; st.hx = Math.sin(G.t * 42) * 5 * Math.min(1, c.shake * 3); st.wet = Math.max(0.55, st.wet - dt * 0.5); if (Math.random() < dt * 40) burst(G.P, c.x + rand(-40, 40) * c.s * 1.6, c.y - rand(30, 80) * c.s, { n: 2, speed: 60, hues: [200, 190], life: 0.6, k: 1, s: 1.2, grav: 180, tur: 0 }); }
      st.update(dt); }
  }
  hit(x, y) {
    this.caught++; this.dip = 3; const k = this.caught / GOAL; const pan = clamp((x - 200) / 200, -0.8, 0.8); G.colorT.ciel = Math.max(G.colorT.ciel, k * 0.6); G.colorT.sauge = Math.max(G.colorT.sauge, k * 0.4);
    audio.note(PHRASE[(this.caught - 1) % PHRASE.length], { kind: 'piano', vel: 0.26 + k * 0.08, pan, dur: 1.2 }); if (this.caught % 3 === 0) audio.note(PHRASE[(this.caught - 1) % PHRASE.length] - 7, { kind: 'piano', vel: 0.1, dur: 1.6, delay: 0.04, pan });
    burst(G.P, x, y - 2, { n: 9, speed: 85, hues: [198, 186, 210], life: 0.7, k: 1, s: 1.5, grav: 230, tur: 0 }); this.ripples.push({ t: G.t });
    audio.thock(1300, 0.015); haptic('tick');
  }
  down(p) { if (this.step === 'open' && p.y > this.openTop - 360 && p.y < WIN.bot + 60) { this.drag = { y0: p.y, s0: this.sash, stuck: this.sash < 4 }; audio.creak(0.4); } /* on peut la saisir n'importe où sous la vitre (l'élan compte, pas l'endroit) */
    if (this.step === 'hand') { this.hand.tx = clamp(p.x, WIN.x0 + 34, WIN.x1 - 34); this.hint = null; } } // il a compris : la main le suit
  move(p) {
    if (this.drag && this.step !== 'open') this.drag = null; // un doigt resté posé depuis la fenêtre ne la referme pas
    if (this.drag) { let pull = this.drag.y0 - p.y; if (this.drag.stuck) { if (pull < 22) { this.sash = Math.max(0, pull * 0.12); return; } this.drag.stuck = false; this.drag.y0 = p.y; this.drag.s0 = this.sash; pull = 0; audio.thock(120, 0.18); haptic('tick'); }
      const s = clamp(this.drag.s0 + pull * 0.9, 0, 300); this.sashV = (s - this.sash) / Math.max(G.dt, 0.008); this.sash = s; audio.creak(Math.abs(this.sashV) / 400); }
    if (this.step === 'hand') this.hand.tx = clamp(p.x, WIN.x0 + 34, WIN.x1 - 34);
  }
  up() { this.drag = null; }
  draw(ctx) {
    const { x0, x1, top, mid, bot } = WIN; const ot = this.openTop; const v = view();
    // dehors
    const sk = ctx.createLinearGradient(0, top, 0, bot); sk.addColorStop(0, '#0b1636'); sk.addColorStop(0.45, '#1d2a5c'); sk.addColorStop(0.62, '#3a3f6e'); sk.addColorStop(1, '#141a3e');
    fill(ctx, `M${x0} ${top} L${x1} ${top} L${x1} ${bot} L${x0} ${bot} Z`, sk, 1, 0, 0.5); wash(ctx, `M${x0} ${top} L${x1} ${top} L${x1} ${bot} L${x0} ${bot} Z`, 'ciel', 0.14, 0, 0);
    // la ville sous la pluie : silhouettes pleines, quelques fenêtres allumées
    const city = 'M40 520 L70 520 L70 470 L120 440 L170 470 L170 500 L220 500 L220 455 L236 455 L236 430 L246 430 L246 455 L290 455 L290 488 L330 470 L360 486 L360 770 L40 770 Z';
    fill(ctx, city, '#161638', 1, 77, 0.5); stroke(ctx, 'M40 520 L70 520 L70 470 L120 440 L170 470 L170 500 L220 500 L220 455 L236 455 L236 430 L246 430 L246 455 L290 455 L290 488 L330 470 L360 486', { w: 1.1, a: 0.45, double: false });
    ctx.fillStyle = '#f2c27a'; for (const [wx, wy] of [[84, 492], [100, 506], [138, 480], [190, 516], [256, 470], [270, 500], [306, 506], [338, 500]]) { ctx.globalAlpha = 0.35 + 0.2 * Math.sin(G.t * 0.4 + wx); ctx.fillRect(wx, wy, 5, 7); } ctx.globalAlpha = 1;
    stroke(ctx, 'M150 470 L150 420 M140 430 L160 430 M144 422 L156 422', { w: 0.9, a: 0.35, double: false });
    this.rain.draw(ctx, [x0, top, x1, bot]);
    // les gouttes lumineuses : une vraie forme de goutte, un fil de lumière derrière, un anneau doré qui respire
    for (const d of this.gd) this.drawDrop(ctx, d);
    // vitres : gouttes posées, avec un léger voile
    ctx.save(); ctx.beginPath(); ctx.rect(x0, top, x1 - x0, ot - top); ctx.clip(); ctx.fillStyle = 'rgba(150,180,230,0.05)'; ctx.fillRect(x0, top, x1 - x0, ot - top);
    ctx.strokeStyle = INK; for (const d of this.drops) { ctx.globalAlpha = 0.45; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.stroke(); if (d.run) { ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.moveTo(d.x, d.y - d.r); ctx.lineTo(d.x + Math.sin(d.y * 0.05), d.y - d.run); ctx.stroke(); } } ctx.restore();
    // chat sur le rebord (après)
    if (this.cat) this.cat.st.draw(ctx, this.cat.x, this.cat.y, this.cat.s);
    // châssis
    stroke(ctx, `M${x0 - 10} ${top - 10} L${x1 + 10} ${top - 10} L${x1 + 10} ${bot + 6} L${x0 - 10} ${bot + 6} Z`, { w: 1.8, seed: 170 });
    stroke(ctx, `M${x0} ${top} L${x1} ${top} L${x1} ${mid} L${x0} ${mid} Z M200 ${top} L200 ${mid}`, { w: 1.4, seed: 171 });
    const sy = -this.sash; const sash = `M${x0} ${N(mid + sy + 4)} L${x1} ${N(mid + sy + 4)} L${x1} ${N(bot + sy)} L${x0} ${N(bot + sy)} Z`;
    stroke(ctx, sash + ` M200 ${N(mid + sy + 4)} L200 ${N(bot + sy)} M${x0} ${N(mid + sy + 16)} L${x1} ${N(mid + sy + 16)}`, { w: 1.6, seed: 172 });
    stroke(ctx, `M180 ${N(bot + sy - 14)} L220 ${N(bot + sy - 14)}`, { w: 2.2 });
    // rebord intérieur, le mur
    obj(ctx, `M${N(v.x0 - 10)} ${bot + 6} L${N(v.x1 + 10)} ${bot + 6} L${N(v.x1 + 10)} ${bot + 22} L${N(v.x0 - 10)} ${bot + 22} Z`, { w: 1.5, seed: 173 });
    // l'indication de départ : quelques mots écrits à la main dans la pluie, qui s'effacent dès la première goutte
    if (this.step === 'hand' || this.step === 'hold') { const a = clamp((G.t - this.t1 - 0.4) / 1.4, 0, 1) * clamp(1 - (this.caught - 0.5) / 1.5, 0, 1); if (a > 0.01) { ctx.font = '27px Caveat, cursive'; const tw = ctx.measureText('Attrape quelques gouttes de pluie…').width; const bob = Math.sin(G.t * 1.5) * 1.5;
      ctx.save(); ctx.translate(200, 318 + bob); ctx.scale(1, 0.32); const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, tw * 0.62); gr.addColorStop(0, `rgba(6,10,32,${0.62 * a})`); gr.addColorStop(1, 'rgba(6,10,32,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, tw * 0.62, 0, TAU); ctx.fill(); ctx.restore();
      handText(ctx, 'Attrape quelques gouttes de pluie…', 200 - tw / 2, 326 + bob, { size: 27, font: 'Caveat', color: '#fbf1da', a, seed: 5 }); } }
    // le bras, la main et l'eau
    const H = this.hand; this.tips = [];
    if (H.y < 1040) { const r = rainArm(ctx, H.x, H.y, this.pk, this.dip, this.sway); this.arm = r; this.pc = r.pc; this.drawWater(ctx, r); }
  }
  drawDrop(ctx, d) {
    const r = 5.2 + Math.sin(d.age * 5) * 0.4; ctx.save();
    // fil de lumière
    const g = ctx.createLinearGradient(d.x, d.y - 46, d.x, d.y - 8); g.addColorStop(0, 'rgba(190,225,255,0)'); g.addColorStop(1, 'rgba(210,235,255,0.5)'); ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(d.x, d.y - 46); ctx.lineTo(d.x, d.y - 9); ctx.stroke();
    // anneau doré
    ctx.strokeStyle = 'rgba(255,214,140,0.55)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(d.x, d.y, 13 + Math.sin(d.age * 4) * 1.5, 0, TAU); ctx.stroke();
    ctx.setLineDash([2, 5]); ctx.strokeStyle = 'rgba(255,226,170,0.35)'; ctx.beginPath(); ctx.arc(d.x, d.y, 18 + Math.sin(d.age * 4 + 1) * 1.5, d.age, d.age + TAU * 0.8); ctx.stroke(); ctx.setLineDash([]);
    // la goutte
    dropPath(ctx, d.x, d.y, r); const f = ctx.createLinearGradient(d.x - r, d.y - r * 2, d.x + r, d.y + r); f.addColorStop(0, '#f4fbff'); f.addColorStop(0.55, '#a9d8ff'); f.addColorStop(1, '#6fb2f0'); ctx.fillStyle = f; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.9; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.ellipse(d.x - r * 0.35, d.y - r * 0.1, r * 0.18, r * 0.38, 0.3, 0, TAU); ctx.fill(); ctx.restore();
  }
  /** L'eau recueillie dans la paume (elle suit la main), les ondulations, puis les fils d'eau entre les doigts. */
  drawWater(ctx, r) {
    const k = this.water, e = easeInOut(this.pk), pc = r.pc; const t = G.t;
    // le centre de la flaque : au creux de la paume, qui glisse vers les doigts quand on retourne la main
    const sh = e * SIZE * 0.5; const cx = pc.x + Math.cos(r.ang) * sh, cy = pc.y + Math.sin(r.ang) * sh;
    if (k > 0.015) {
      const rx = (9 + 17 * k) * (1 - e * 0.35), ry = 1.8 + 6.4 * Math.sqrt(k) * (1 - e * 0.5); const surf = cy - 1 - 3.2 * k * (1 - e);
      ctx.save(); ctx.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU; const w = 1 + 0.05 * Math.sin(a * 3 + t * 3) * k; const x = cx + Math.cos(a) * rx * w, y = surf + Math.sin(a) * ry * w; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath();
      const g = ctx.createLinearGradient(0, surf - ry, 0, surf + ry); g.addColorStop(0, 'rgba(206,236,255,0.78)'); g.addColorStop(1, 'rgba(96,160,235,0.7)'); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(240,250,255,0.9)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(cx - rx * 0.2, surf - ry * 0.25, rx * 0.45, ry * 0.3, 0, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
      // ondulations : un anneau qui s'élargit à chaque goutte
      for (const rp of this.ripples) { const u = (t - rp.t) / 1.1; ctx.globalAlpha = (1 - u) * 0.85; ctx.strokeStyle = 'rgba(235,248,255,1)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(cx, surf, rx * (0.25 + u * 0.8), ry * (0.25 + u * 0.8), 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; ctx.restore();
    }
    // les fils d'eau entre les doigts
    if (this.pk > 0.55) { const tips = fingertips(r.ox, r.oy, r.ang, SIZE, r.pose, false).slice(0, 4); this.tips = tips; const flow = smooth(0.02, 0.2, k) * smooth(0.55, 0.9, this.pk);
      if (flow > 0.01) { ctx.save(); ctx.lineCap = 'round'; tips.forEach((tp, i) => { const L = Math.min(WIN.bot - 4 - tp[1], 40 + flow * 260); if (L < 4) return; const sw = Math.sin(t * 2.4 + i * 1.7) * 1.2;
        const g = ctx.createLinearGradient(0, tp[1], 0, tp[1] + L); g.addColorStop(0, 'rgba(225,244,255,0.85)'); g.addColorStop(1, 'rgba(150,205,255,0.35)'); ctx.strokeStyle = g; ctx.lineWidth = 1.5 + flow * 1.1; ctx.beginPath(); ctx.moveTo(tp[0], tp[1] + 1); ctx.quadraticCurveTo(tp[0] + sw, tp[1] + L * 0.5, tp[0] + sw * 1.6, tp[1] + L); ctx.stroke();
        ctx.setLineDash([3, 11]); ctx.lineDashOffset = -t * 160 - i * 20; ctx.strokeStyle = `rgba(255,255,255,${0.8 * flow})`; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(tp[0], tp[1] + 1); ctx.lineTo(tp[0] + sw * 1.6, tp[1] + L); ctx.stroke(); ctx.setLineDash([]);
        if (tp[1] + L >= WIN.bot - 8) { const u = ((t * 1.4 + i * 0.27) % 1); ctx.globalAlpha = (1 - u) * 0.6 * flow; ctx.strokeStyle = 'rgba(225,244,255,1)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(tp[0] + sw * 1.6, WIN.bot - 3, 3 + u * 12, 1 + u * 3, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } }); ctx.restore(); } }
  }
  light(ctx) {
    if (this.step === 'after') { this.arcK = Math.min(1, (this.arcK || 0) + G.dt * 0.35); ctx.save(); ctx.beginPath(); ctx.rect(WIN.x0, WIN.top, WIN.x1 - WIN.x0, WIN.bot - WIN.top); ctx.clip(); rainbowArc(ctx, 200, 640, 300, this.arcK, 40); ctx.restore(); }
    // halo des gouttes lumineuses : on les repère tout de suite parmi la pluie
    for (const d of this.gd) { const p = 0.75 + 0.25 * Math.sin(d.age * 4); glow(ctx, d.x, d.y, 30, 198, 0.4 * p); glow(ctx, d.x, d.y, 11, 190, 0.7); glow(ctx, d.x, d.y - 4, 20, 44, 0.12 * p); }
    // la paume : un léger éclat bleu qui grandit avec l'eau (jamais de fleurs)
    const H = this.hand; const k = clamp(this.water, 0, 1);
    if (H.y < 1000 && k > 0.02) { glow(ctx, this.pc.x, this.pc.y - 2, 24 + k * 30, 200, 0.06 + k * 0.18); glow(ctx, this.pc.x, this.pc.y - 4, 10 + k * 10, 196, 0.1 + k * 0.2); }
    if (this.sash > 10) glow(ctx, 200, this.openTop + this.sash / 2, 160, 205, 0.05);
    for (const [wx, wy] of [[86, 495], [140, 483], [258, 473], [308, 509]]) glow(ctx, wx, wy, 14, 38, 0.12);
    glow(ctx, 0, 820, 220, 36, 0.12); glow(ctx, 400, 820, 160, 36, 0.08); // la lampe de la pièce, hors champ
  }
}
