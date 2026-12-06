// Chapitre trois — Les premiers petits bonheurs. Les rideaux, le café (verser, puis savourer), la pluie dans la main.
import { G, SAVE, save, sleep, until, camTo, camSet, colorOn, warmTo, view } from './engine.js';
import { stroke, fill, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, burst, chestLight, hsl, Filament, ribbon , rainbowBloom, rainbowArc, FX, Bloom, Motes, reflect, shafts } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp } from './ui.js';
import { Hero, tube , arm } from './hero.js';
import { mixPose } from './hand.js';
import { GOM } from './sticker.js';
import { obj, wash, label, floor, hatch, Rain, ROOM, windowView, curtains, bed, pillow, blanket, nightstand, plant } from './draw.js';
import { drawCat, catState, catUpdate } from './cat.js';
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
  FX.list.push(new Bloom(G.P, at.x, at.y, G.t, id, { scale: sc, to, audio })); haptic('soft');
  if (h) { h.closeT = 0.5; h.sigh?.(); } await sleep(0.5); if (h) { h.closeT = 1; h.worryX = 0; } // on inspire, les yeux se ferment
  await sleep(0.8); if (h) { h.perkT = 1; h.smileX = Math.max(h.smileX, 0.35); h.blushX = Math.max(h.blushX || 0, 0.25); } // les feuilles se redressent
  await sleep(1.7); haptic('soft'); if (h) h.smileX = Math.max(h.smileX, 0.6); warmTo(G.warmT + 0.04); // l'apogée
  peak(at, id);
  await sleep(2.2); if (h) { h.closeT = 0.3; } await sleep(0.9); if (h) h.closeT = 0; // il rouvre les yeux sur la gommette
  if (scene.opts?.replay) {
    const [sx, sy] = GOM[id].sky; SAVE.stars.push({ id, x: clamp(sx + rand(-0.3, 0.3), -0.9, 0.9), y: clamp(sy + rand(-0.25, 0.3), -0.85, 0.85), t: Date.now() }); save();
    await sleep(0.8); G.P.add(to.x, to.y, 0, -320, { h: GOM[id].hues[0], life: 2.2, k: 4, s: 9, drag: 0.3, grav: -60, tur: 0 }); audio.note(14, { kind: 'glass', vel: 0.3, delay: 0.3 });
    await sleep(2.2); scene.dir.back(); return false;
  }
  await sleep(1.2); if (h) h.perkT = 0.6; await scene.dir.stick(id); return true;
}

// ---------- Les rideaux ----------
export class Curtains {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.k = [0.02, 0.02]; this.v = [0, 0]; this.T = [0.02, 0.02]; this.drag = null; this.sway = 0;
    this.hero = new Hero({ x: 211, y: 604, s: 1.2, pose: 'sitBed' }); this.hero.hunchK = 0.8;
    this.motes = new Motes([170, 236, 330, 236, 290, 660, 60, 660], 56, { hue: 44, a: 1.1 }); Object.defineProperty(this, 'motesK', { get: () => smooth(0.1, 0.6, this.open || 0) });
  }
  get open() { return (this.k[0] + this.k[1]) / 2; }
  async enter() {
    camSet(200, 500, 1.05); audio.loop('room', true, 0.4); audio.loop('rain', false);
    if (!this.opts.replay) await card('Chapitre trois', 'Les premiers petits bonheurs');
    stamp('le matin');
    this.hint = { kind: 'drag', x: 258, y: 340, x2: 330, y2: 340, label: 'Tire les rideaux', delay: 2.5 };
    await until(() => this.k[0] > 0.9 || this.k[1] > 0.9);
    this.hint = this.k[1] > 0.9 ? { kind: 'drag', x: 242, y: 340, x2: 172, y2: 340, label: 'Et l’autre', delay: 1.2 } : { kind: 'drag', x: 258, y: 340, x2: 330, y2: 340, label: 'Et l’autre', delay: 1.2 };
    await until(() => this.k[0] > 0.9 && this.k[1] > 0.9);
    this.hint = null; audio.startMusic(); audio.swell(1, 5); audio.arp([2, 4, 7, 9, 12], { kind: 'harp', vel: 0.24, gap: 0.16 }); warmTo(0.26); audio.setWarm(0.26);
    this.hero.lookX = 0.3; await sleep(0.6);
    if (this.opts.replay) { await gather(this, 'soleil', this.hero.chest()); return; }
    // le soleil sur le visage : premier vrai petit bonheur (la gommette du soleil, elle, vient de la lettre)
    FX.list.push(new Bloom(G.P, this.hero.chest().x, this.hero.chest().y, G.t, 'soleil', { scale: 1.1, sticker: false, audio }));
    this.hero.closeT = 1; await sleep(1.3); this.hero.perkT = 1; this.hero.smileX = 0.45; await sleep(1.7); peak(this.hero.chest(), 'soleil'); haptic('soft'); await sleep(0.5); this.hero.smileX = 0.35; await sleep(1.6); this.hero.closeT = 0; this.hero.perkT = 0.5; await sleep(1.2);
    await say('Bon.', { hold: 1.4 }); await say('Un café, d’abord.', { hold: 2 }); this.dir.next();
  }
  update(dt) {
    this.hero.update(dt); this.sway *= Math.exp(-dt * 3);
    // indice diégétique : un souffle d'air entrouvre le rideau, un trait de soleil passe
    const nu = this.hint && !this.drag ? (G.nudge || 0) * Math.max(0, Math.sin(G.t * 1.6)) ** 2 : 0; this.sway += (nu * 0.5 - this.sway) * Math.min(1, dt * 2) * (nu > 0.01 ? 1 : 0);
    for (let i = 0; i < 2; i++) { if (this.drag?.i === i) continue; const T = this.T[i] < 0.5 ? this.T[i] + nu * 0.13 : this.T[i]; this.v[i] += ((T - this.k[i]) * 70 - this.v[i] * 9) * dt; this.k[i] = clamp(this.k[i] + this.v[i] * dt, 0, 1.04); }
    const o = this.open; if (o > 0.15 && Math.random() < dt * 22 * o) { const x = rand(180, 320), y = rand(300, 640); G.P.add(x, y, rand(-3, 3), rand(-4, 2), { h: rand(36, 50), life: rand(4, 7), k: 3, s: rand(1.2, 2.6), drag: 0.6, grav: -1, tur: 5, a: 0.8 }); }
  }
  down(p) { const [x0, y0, x1, y1] = ROOM.win; if (p.y < y0 - 40 || p.y > y1 + 40 || p.x < x0 - 40 || p.x > x1 + 40) return; const i = p.x < (x0 + x1) / 2 ? 0 : 1; this.drag = { i, x0: p.x, k0: this.k[i] }; audio.curtain(0.5); }
  move(p) { const d = this.drag; if (!d) return; const out = d.i ? 1 : -1; const k = clamp(d.k0 + ((p.x - d.x0) * out) / 72, 0, 1); this.v[d.i] = (k - this.k[d.i]) / Math.max(G.dt, 0.008); this.k[d.i] = k; this.sway = clamp(p.vx / 300, -1, 1); audio.curtain(Math.abs(p.vx) / 300); }
  up() { const d = this.drag; if (!d) return; this.drag = null; this.T[d.i] = this.k[d.i] > 0.45 ? 1 : 0.02; if (this.T[d.i] === 1) { haptic('tick'); audio.note(d.i ? 9 : 7, { kind: 'harp', vel: 0.25 }); } }
  draw(ctx) {
    floor(ctx, ROOM.floor);
    windowView(ctx, { sky: (c) => { fill(c, 'M170 236 L330 236 L330 430 L170 430 Z', '#111d44'); wash(c, 'M170 236 L330 236 L330 430 L170 430 Z', 'or', 0.25 * this.open, 0, 0); stroke(c, 'M232 352 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0', { w: 1.3, a: 0.8 }); stroke(c, 'M170 410 L196 392 L214 404 L240 380 L262 396 L280 386 L330 400', { w: 1, a: 0.5, double: false }); } });
    plant(ctx, 304, 422, 0.8, Math.sin(G.t * 0.9) * 0.04);
    curtains(ctx, this.k, this.sway, { wash: 'peche' });
    bed(ctx); pillow(ctx); nightstand(ctx);
    this.hero.draw(ctx, () => blanket(ctx, 1));
  }
  light(ctx) {
    const o = this.open; const [x0, y0, x1, y1] = ROOM.win; const mx = (x0 + x1) / 2; const w = (x1 - x0) * o;
    if (o < 0.12) { glow(ctx, mx, (y0 + y1) / 2, 40, 44, 0.25); ctx.globalAlpha = 0.5; ctx.fillStyle = 'hsla(44,90%,75%,0.5)'; ctx.fillRect(mx - 1, y0 - 20, 2, y1 - y0 + 40); ctx.globalAlpha = 1; return; }
    // rayons du matin jusqu'au lit
    const g = ctx.createLinearGradient(0, y0, 0, ROOM.floor); g.addColorStop(0, `hsla(44,90%,72%,${0.22 * o})`); g.addColorStop(1, 'hsla(40,90%,60%,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(mx - w / 2, y0); ctx.lineTo(mx + w / 2, y0); ctx.lineTo(mx + w / 2 - 40, ROOM.floor); ctx.lineTo(mx - w / 2 - 110, ROOM.floor); ctx.closePath(); ctx.fill();
    shafts(ctx, [mx - w / 2, y0, mx + w / 2, y0], [mx - w / 2 - 110, ROOM.floor, mx + w / 2 - 40, ROOM.floor], 44, 0.09 * o, G.t, 8, 5);
    glow(ctx, 232, 352, 90, 44, 0.4 * o); reflect(ctx, 190, ROOM.floor, 130, 100, 0.13 * o, 44); const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.3 + o * 0.15, G.t, [44, 30], Math.sin(this.hero.ph));
  }
}

// ---------- Le café ----------
const MUG = { x: 225, rim: 482, base: 520 }; const KH = { x: 318, y: 420 }; const KREST = { x: 321, y: 490 }; const GRIP = [-6, 6];
function kettle(ctx, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-a); ctx.scale(-1, 1); ctx.translate(-GRIP[0], -GRIP[1]);
  // corps émaillé tout rond, couvercle bombé, petit bouton ; un reflet de fenêtre sur le flanc
  const kb = 'M12 28 C2 14 6 -10 26 -16 Q38 -20 50 -16 C70 -10 74 14 64 28 Q38 35 12 28 Z';
  obj(ctx, kb, { w: 1.6, seed: 130, fill: '#3d3768', wash: 'sauge', wa: 0.35 });
  stroke(ctx, 'M20 -14 Q38 -24 56 -14', { w: 1.3, seed: 133 }); const kn = blob(38, -24, 4.2, 3.4, 2, 0.08); fill(ctx, [kn], '#3d3768'); stroke(ctx, [kn], { w: 1.2 });
  stroke(ctx, 'M18 16 C14 6 18 -4 26 -9', { w: 2, a: 0.55, double: false, halo: 0.6 }); stroke(ctx, 'M22 22 L24 21', { w: 2, a: 0.4, double: false, halo: 0 });
  stroke(ctx, 'M14 -10 C-8 -14 -12 24 12 24', { w: 1.8 });
  stroke(ctx, 'M64 22 C82 28 86 2 92 -10 Q96 -20 104 -20 M64 15 C78 18 80 -2 87 -13 Q92 -24 104 -23', { w: 1.3 });
  ctx.restore();
}
export function kettleTip(x, y, a) { const lx = -(104 - GRIP[0]), ly = -21.5 - GRIP[1]; const c = Math.cos(-a), s = Math.sin(-a); return { x: x + lx * c - ly * s, y: y + lx * s + ly * c }; }
function mug(ctx, x, y, fill1, o = {}) {
  const r = y - MUG.base; const R = (v) => N(v + r); const X = (v) => N(v - MUG.x + x);
  const body = `M${X(207)} ${R(482)} L${X(210)} ${R(516)} Q${X(225)} ${R(523)} ${X(240)} ${R(516)} L${X(243)} ${R(482)} Q${X(225)} ${R(488)} ${X(207)} ${R(482)} Z`;
  obj(ctx, body, { w: 1.5, seed: 131, fill: '#e4cfae', wash: 'peche', wa: 0.25 });
  stroke(ctx, `M${X(209)} ${R(499)} Q${X(225)} ${R(504)} ${X(241)} ${R(499)}`, { w: 2.2, color: '#d98a7a', a: 0.8, double: false, halo: 0 });
  stroke(ctx, `M${X(207)} ${R(490)} Q${X(193)} ${R(492)} ${X(195)} ${R(502)} Q${X(197)} ${R(511)} ${X(209)} ${R(509)}`, { w: 1.4 });
  if (fill1 > 0.02) { const ly = 482 + r + (1 - fill1) * 8; ctx.save(); ctx.beginPath(); ctx.ellipse(x, 482 + r, 18, 5.5, 0, 0, TAU); ctx.clip(); ctx.fillStyle = '#2a1a14'; ctx.beginPath(); ctx.ellipse(x, ly + 1, 18, 5.5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(240,200,160,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.ellipse(x + Math.sin(G.t * 3) * 3, ly + 1, 6 + fill1 * 4, 1.5, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  stroke(ctx, `M${X(207)} ${R(482)} Q${X(225)} ${R(476)} ${X(243)} ${R(482)}`, { w: 1.3 });
}
function steam(ctx, x, y, k, t) { if (k < 0.02) return; let d = ''; for (let i = 0; i < 3; i++) { const ph = t * 0.9 + i * 2.1; const x0 = x - 8 + i * 8; d += `M${N(x0)} ${y} `; for (let j = 1; j <= 6; j++) d += `L${N(x0 + Math.sin(ph + j * 0.9) * (3 + j * 1.4))} ${N(y - j * 9)} `; } stroke(ctx, d, { w: 1, a: 0.45 * k, double: false }); }
export class Cafe {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.step = 'pour'; this.fill = 0; this.tilt = 0; this.tiltT = 0; this.lift = 0; this.kpos = { ...KREST }; this.drag = null; this.flow = 0; this.heat = 0; this.held = false; this.prog = 0; this.hk = 0; this.fil = []; this.lastSpawn = 0; this.noteI = 0; this.armK = 0; this.chest = 0.3; this.done = false;
    this.hero = new Hero({ x: 128, y: 590, s: 1.35, pose: 'table' }); this.hero.hunchK = 0.7; this.hero.setHand('a', 'hold'); this.hero.setHand('b', 'hold'); this.mugP = { x: MUG.x, y: MUG.base };
    this.motes = new Motes([250, 268, 360, 268, 300, 560, 120, 560], 50, { hue: 40, a: 0.9 }); Object.defineProperty(this, 'motesK', { get: () => 0.45 + 0.55 * G.color.or });
  }
  async enter() {
    camSet(280, 432, 1.85); audio.loop('room', true, 0.35); if (!audio.musicOn) audio.startMusic();
    this.hint = { kind: 'drag', x: 300, y: 470, x2: 268, y2: 520, label: 'Penche la bouilloire', delay: 2.4, ly: 560 };
    await until(() => this.fill >= 0.86); this.hint = null; this.tiltT = 0;
    await sleep(0.8); this.step = 'rest'; audio.thock(150, 0.25); haptic('tick'); await sleep(0.6);
    // la main se retire ; un fondu (on change de point de vue) et on le retrouve assis, la tasse devant lui
    await sleep(0.5); G.fadeT = 1; await until(() => G.fade > 0.97); this.step = 'sit'; this.mugX = MUG.x; camSet(205, 470, 1.32); camTo(190, 470, 1.25, 0.6); G.fadeT = 0; await sleep(1.4);
    this.step = 'savor'; this.hint = { kind: 'hold', x: MUG.x, y: 500, label: 'Garde le doigt posé', delay: 1.6, ly: 596 };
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
    // bouilloire
    if (this.step === 'pour') {
      this.lift = lerp(this.lift, this.drag ? 1 : this.lift > 0.5 && this.fill > 0.02 ? 1 : 0, 1 - Math.exp(-dt * 7));
      if (!this.drag) { this.tv = (this.tv || 0) + ((this.tiltT - this.tilt) * 110 - (this.tv || 0) * 11) * dt; this.tilt = clamp(this.tilt + this.tv * dt, -0.15, 1.05); } else this.tv = 0;
      const tgt = { x: lerp(KREST.x, KH.x, this.lift), y: lerp(KREST.y, KH.y, easeOut(this.lift)) - Math.sin(this.lift * Math.PI) * 6 }; this.kpos = tgt;
      this.flow = lerp(this.flow, this.fill < 0.86 ? smooth(0.5, 0.9, this.tilt) : 0, 1 - Math.exp(-dt * 10));
      if (this.flow > 0.02) { this.fill = Math.min(0.88, this.fill + this.flow * dt * 0.16); this.heat = Math.min(1, this.heat + dt * this.flow * 0.5); const tp = kettleTip(this.kpos.x, this.kpos.y, this.tilt); if (Math.random() < this.flow * dt * 30) burst(G.P, MUG.x + rand(-6, 6), 482 + (1 - this.fill) * 8, { n: 2, speed: 40, hues: [40, 30], life: 0.5, k: 1, s: 1.2, grav: 120, tur: 0 }); }
      audio.loop('pour', this.flow > 0.04, 1, 0.15); audio.tune('pour', { f: 520 + this.fill * 1500, level: this.flow });
      if (this.fill >= 0.86 && this.tilt > 0.1 && !this.drag) this.tilt = lerp(this.tilt, 0, 1 - Math.exp(-dt * 6));
      // indice diégétique : la bouilloire frémit, le couvercle tressaute et un peu de vapeur s'échappe
      if (this.hint && !this.drag && this.fill < 0.02 && (G.nudge || 0) > 0.05) { this.bubT = (this.bubT || 0) - dt; if (this.bubT <= 0) { this.bubT = 2.4 - G.nudge; this.tv = (this.tv || 0) + 1.4 * G.nudge; audio.thock(420, 0.06 * G.nudge); const tp = kettleTip(this.kpos?.x ?? KREST.x, this.kpos?.y ?? KREST.y, this.tilt); for (let j = 0; j < 4; j++) G.P.add(tp.x + rand(-3, 3), tp.y - 4, rand(-8, 4), rand(-26, -12), { h: 210, life: rand(1.2, 2), s: rand(3, 6), drag: 1, grav: -6, tur: 10, a: 0.5 }); } }
    }
    if (this.step === 'rest') { this.lift = lerp(this.lift, 0, 1 - Math.exp(-dt * 6)); this.tilt = lerp(this.tilt, 0, 1 - Math.exp(-dt * 8)); this.kpos = { x: KREST.x, y: lerp(KREST.y, KH.y, this.lift) }; audio.loop('pour', false); }
    this.armK = lerp(this.armK, this.step === 'pour' && (this.drag || this.lift > 0.05) ? 1 : 0, 1 - Math.exp(-dt * 5));
    // savourer
    const holding = this.step === 'savor' && this.held && !this.done; this.hk = lerp(this.hk, holding || (this.done && this.conv < 1) ? 1 : 0, 1 - Math.exp(-dt * (holding ? 2.2 : 3)));
    if (this.step === 'savor' || this.step === 'sit') {
      // en s'asseyant, il ramène doucement la tasse vers lui (on ne boit pas les bras tendus)
      this.mugX = lerp(this.mugX ?? MUG.x, 196, 1 - Math.exp(-dt * 1.6));
      h.blend('table', 'sip', easeInOut(this.hk)); const sipP = { x: 186, y: 468 };
      this.mugP = { x: lerp(this.mugX, sipP.x, easeInOut(this.hk)), y: lerp(MUG.base, sipP.y + 38, easeInOut(this.hk)) };
      h.grab('a', this.mugP.x - 20, this.mugP.y - 22, 1); h.grab('b', this.mugP.x + 18, this.mugP.y - 20, 1);
      h.closeT = this.hk > 0.6 ? 1 : 0; h.rate = lerp(1, 0.72, this.hk); h.amp = lerp(1, 1.8, this.hk);
      if (holding && this.hk > 0.6) {
        this.prog = Math.min(1, this.prog + dt / 7.5); this.chest = lerp(this.chest, 0.4 + this.prog * 0.6, 1 - Math.exp(-dt * 2));
        if (G.t - this.lastSpawn > 0.85 && this.fil.length < 9) { this.lastSpawn = G.t; const c = h.chest(); this.fil.push(new Filament({ x0: this.mugP.x, y0: this.mugP.y - 42, cx: c.x + 10, cy: c.y - 34, r: rand(48, 92), ry: rand(0.4, 0.62), turns: rand(0.38, 0.62), len: 40, h: rand(30, 50), born: G.t, life: rand(7, 10), w: rand(0.9, 1.4) })); audio.hiss({ f: 800, q: 0.7, a: 0.03, atk: 0.4, dec: 0.6, type: 'lowpass' }); }
        // une note à chaque haut de respiration
        const s = Math.sin(h.ph), up = Math.cos(h.ph) > 0; if (this.wasUp && !up) { const MEL = [7, 9, 12, 10, 9, 12, 14, 12]; audio.note(audio.snap(MEL[this.noteI++ % MEL.length]), { kind: 'keys', vel: 0.26, pan: -0.2 }); audio.swell(0.4, 2.5); } this.wasUp = up;
        if (Math.random() < dt * 8) G.P.add(this.mugP.x + rand(-10, 10), this.mugP.y - 44, rand(-6, 6), rand(-20, -10), { h: rand(30, 48), life: rand(2, 3.5), k: 3, s: rand(1.4, 3), drag: 0.8, grav: -6, tur: 8 });
      }
      if (!holding && !this.done) for (const f of this.fil) f.life = Math.min(f.life, G.t - f.born + 2.4);
    }
    h.update(dt); this.fil = this.fil.filter((f) => f.alive(G.t) || this.done);
    this.heat = Math.max(this.heat, this.step !== 'pour' ? 1 : 0);
  }
  down(p) {
    if (this.step === 'pour' && dist(p.x, p.y, this.kpos.x - 30, this.kpos.y + 6) < 75) { this.drag = { x0: p.x, y0: p.y, t0: this.tilt }; audio.thock(200, 0.12); haptic('tick'); if (this.lift < 0.1) audio.hiss({ f: 600, q: 1, a: 0.05, dec: 0.1 }); }
    if (this.step === 'savor') { this.held = true; G.idle = 0; }
  }
  move(p) { const d = this.drag; if (!d) return; this.tilt = clamp(d.t0 + ((p.y - d.y0) - (p.x - d.x0) * 0.6) / 120, 0, 1.05); G.idle = 0; }
  up() { if (this.drag) { this.drag = null; this.tiltT = 0; } this.held = false; }
  draw(ctx) {
    const v = view(); floor(ctx, 680);
    // table et chaise
    stroke(ctx, `M150 520 L${N(Math.max(420, v.x1 + 10))} 520 M150 520 L150 530 L${N(Math.max(420, v.x1 + 10))} 530 M170 530 L170 680`, { w: 1.5, seed: 140 });
    obj(ctx, 'M60 600 L130 600 L130 610 L60 610 Z M66 610 L66 680 M124 610 L124 680 M64 600 L58 470', { w: 1.4, seed: 141 });
    // derrière : la fenêtre du matin et l'étagère
    const kw = 'M236 262 L364 262 L364 430 L236 430 Z'; const sky = ctx.createLinearGradient(0, 262, 0, 430); sky.addColorStop(0, '#2a2f6a'); sky.addColorStop(0.7, '#7a5a7a'); sky.addColorStop(1, '#e0a27c');
    fill(ctx, kw, sky, 0.55 + 0.35 * G.color.or, 142, 0.4);
    stroke(ctx, 'M236 430 L262 418 L282 424 L300 408 L322 420 L346 412 L364 418', { w: 1, a: 0.35, double: false });
    stroke(ctx, kw, { w: 1.6, seed: 143 }); stroke(ctx, 'M300 262 L300 430 M236 346 L364 346', { w: 1.2, seed: 144 });
    obj(ctx, 'M226 430 L374 430 L370 439 L230 439 Z', { w: 1.3, seed: 145, fill: '#2b2445' });
    stroke(ctx, 'M40 372 L150 372', { w: 1.5, seed: 146 });
    for (const [jx, jh, c] of [[58, 30, 'or'], [84, 22, 'peche'], [112, 34, 'sauge']]) obj(ctx, `M${jx - 9} 372 L${jx - 10} ${372 - jh + 4} Q${jx} ${372 - jh - 2} ${jx + 10} ${372 - jh + 4} L${jx + 9} 372 Z`, { w: 1.2, seed: jx, wash: c, wa: 0.35 });
    if (this.step === 'sit' || this.step === 'savor') this.hero.draw(ctx, (c) => mug(c, this.mugP.x, this.mugP.y, this.fill));
    else mug(ctx, MUG.x, MUG.base, this.fill);
    steam(ctx, this.mugP.x, this.mugP.y - 42, this.heat * (1 - this.hk * 0.8) * (this.done ? 0.4 : 1), G.t);
    // bouilloire et la main qui la tient
    kettle(ctx, this.kpos.x, this.kpos.y, this.tilt);
    if (this.armK > 0.01) { const gx = this.kpos.x + 6, gy = this.kpos.y + 4; const off = (1 - this.armK) * 160; const ex = gx + 54 + off * 0.8 - this.tilt * 8, ey = gy + 118 + off - this.tilt * 6; const dx = gx - ex, dy = gy - ey; const l = Math.hypot(dx, dy);
      // l'avant-bras monte en biais depuis le bas à droite ; le coude reste dans le cadre, le bras plonge hors champ
      arm(ctx, [[gx + 290 + off, gy + 560 + off], [ex, ey], [gx - (dx / l) * 12, gy - (dy / l) * 12 + off * 0.3]], { w0: 36, w1: 22, pose: 'grip', hand: 19, flip: true, seed: 150, bend: -0.25, trail: { key: 'cafe', k: 0.6 } }); }
    if (this.flow > 0.03) { const tp = kettleTip(this.kpos.x, this.kpos.y, this.tilt); const ly = 482 + (1 - this.fill) * 8; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.globalAlpha = 0.85; ctx.lineWidth = 0.8 + this.flow * 1.6; ctx.beginPath(); ctx.moveTo(tp.x, tp.y); for (let i = 1; i <= 10; i++) { const u = i / 10; ctx.lineTo(lerp(tp.x, MUG.x + 2, u * u) + Math.sin(G.t * 30 + i) * 0.4, lerp(tp.y, ly, u)); } ctx.stroke(); ctx.globalAlpha = 1; }
  }
  light(ctx) {
    // le rayon de soleil qui tombe de la fenêtre sur la table
    const ok = 0.4 + 0.6 * G.color.or; const g = ctx.createLinearGradient(330, 270, 200, 540); g.addColorStop(0, `hsla(38,90%,70%,${0.13 * ok})`); g.addColorStop(1, 'hsla(30,90%,60%,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(250, 268); ctx.lineTo(360, 268); ctx.lineTo(300, 560); ctx.lineTo(120, 560); ctx.closePath(); ctx.fill();
    shafts(ctx, [250, 268, 360, 268], [120, 560, 300, 560], 38, 0.07 * ok, G.t, 7, 9);
    glow(ctx, 300, 330, 90, 34, 0.12 * ok);
    if (this.flow > 0.03) glow(ctx, MUG.x, 482, 22 + this.flow * 14, 40, 0.3 * this.flow);
    if (this.step === 'pour') return;
    const h = this.hero; const c = h.chest(); const conv = this.conv || 0; const br = Math.sin(h.ph);
    chestLight(ctx, c.x, c.y, this.chest * (0.7 + this.hk * 0.3), G.t, [42, 30], br);
    if (this.hk > 0.05) glow(ctx, c.x + 10, c.y - 30, 200, 38, 0.06 * this.hk + this.prog * 0.06);
    for (const f of this.fil) { if (conv > 0) { f.r *= 1 - conv * 0.06; f.cx = lerp(f.cx, c.x, conv * 0.1); f.cy = lerp(f.cy, c.y, conv * 0.1); } else { f.cx = c.x + 10; f.cy = c.y - 34; f.x0 = this.mugP.x; f.y0 = this.mugP.y - 42; }
      ribbon(ctx, f.build(G.t, br), { width: f.w * 0.8, alpha: 0.42, strands: 1, t: G.t, hueOf: (u) => f.h + u * 12, sat: 82 }); }
    if (this.done && this.fill) glow(ctx, c.x, c.y, 50 + conv * 60, 44, 0.3 * conv);
  }
}

// ---------- La pluie dans la main ----------
const WIN = { x0: 40, x1: 360, top: 104, mid: 440, bot: 770 };
const MEL = [7, 9, 12, 9, 10, 12, 14, 12, 9, 7, 9, 10, 12, 14, 16, 14];
// La main tendue sous la pluie : paume vers le ciel, doigts légèrement ouverts ; elle se referme sur ce qu'elle a recueilli.
function rainArm(ctx, x, y, close, dip) {
  // l'avant-bras arrive en biais depuis le bas à droite et s'enfonce vers la fenêtre ; la main, vue de biais
  // (raccourcie dans l'axe), creuse sa paume vers le ciel au lieu de se dresser comme un « stop »
  const size = 52; y += dip; const ex = x + 96, ey = y + 210; const l = Math.hypot(ex - x, ey - y); const ux = (x - ex) / l, uy = (y - ey) / l;
  const wx = x - ux * size * 0.36, wy = y - uy * size * 0.36 + 6; const pose = mixPose('bowl', 'hold', close);
  return arm(ctx, [[N(x + 190), 1040], [N(ex), N(ey)], [N(wx), N(wy)]], { w0: 54, w1: 40, pose, hand: size, seed: 180, bend: -0.12, sq: 0.7, trail: { key: 'pluie', rainbow: close * 0.6, k: 0.8 } });
}
export class Pluie {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.sash = 0; this.sashV = 0; this.step = 'open'; this.drag = null; this.hand = { x: 200, y: 980, tx: 200, ty: 980, vx: 0, vy: 0 }; this.close = 0; this.dip = 0; this.caught = 0; this.ripples = []; this.noteI = 0; this.cat = null; this.armOff = 1;
    this.rain = new Rain(WIN.x0, WIN.top - 40, WIN.x1 + 40, WIN.bot, 46, { a: 0.5, speed: 560, len: 22, wind: 0.08 }); this.drops = [];
    for (let i = 0; i < 40; i++) this.drops.push({ x: rand(WIN.x0 + 10, WIN.x1 - 10), y: rand(WIN.top + 10, WIN.bot - 10), r: rand(1, 3), run: Math.random() < 0.25 ? rand(10, 40) : 0, v: 0 });
  }
  get openTop() { return WIN.bot - this.sash; }
  async enter() {
    camSet(200, 440, 1); audio.loop('room', true, 0.25); audio.loop('rain', true, 0.7); audio.open(0); if (!audio.musicOn) audio.startMusic();
    if (!this.opts.replay) stamp('l’après-midi');
    this.hint = { kind: 'drag', x: 200, y: 740, x2: 200, y2: 520, label: 'Ouvre la fenêtre', delay: 2.5 };
    await until(() => this.sash > 240); this.hint = null; this.step = 'hand'; audio.thock(130, 0.2); haptic('tick');
    this.hint = { kind: 'drag', x: 200, y: 780, x2: 200, y2: 620, label: 'Tends la main dehors', delay: 2.2 };
    await until(() => this.caught >= 24); this.hint = null; this.step = 'close';
    const t0 = G.t; await until(() => { this.close = easeInOut((G.t - t0) / 0.9); return this.close >= 1; });
    audio.note(5, { kind: 'bell', vel: 0.3 }); await sleep(0.4);
    const first = await gather(this, 'pluie', { x: this.hand.x, y: this.hand.y - 10 });
    if (!first) return;
    colorOn('ciel'); colorOn('sauge'); warmTo(0.6); audio.setWarm(0.6); this.step = 'after'; await sleep(1.6);
    // un chat trempé, sur le rebord
    this.cat = { st: catState(), x: 460, y: WIN.bot - 22, t0: G.t }; this.cat.st.eyes = 1; await sleep(0.3); audio.meow(true); await sleep(1.8);
    await say('Toi aussi, t’es trempé.', { hold: 2.2, pos: 'high' }); await sleep(0.4); this.dir.next();
  }
  update(dt) {
    // fenêtre à guillotine : elle colle un peu, puis glisse
    if (!this.drag) { this.sashV *= Math.exp(-dt * 12); this.sash = clamp(this.sash + this.sashV * dt, 0, 300); }
    // invitations : un courant d'air soulève la vitre d'un rien (elle claque doucement) ; puis la main qui hésite à sortir
    const nu = G.touching ? 0 : (G.nudge || 0) * Math.max(0, Math.sin(G.t * 1.6)) ** 4; const sn = this.step === 'open' && !this.drag ? nu * 7 : 0;
    this.sash = Math.max(0, this.sash - (this.sashN || 0) + sn); this.sashN = sn; if (sn > 5 && !this.rattled) { this.rattled = true; audio.thock(320, 0.05); audio.thock(300, 0.04, 0.09); } if (sn < 1) this.rattled = false;
    audio.open(this.sash / 300); audio.loop('rain', true, 0.7 + (this.sash / 300) * 0.5, 0.3);
    const H = this.hand; const want = this.step === 'hand' && G.touching; const tx = want ? H.tx : 200, ty = want ? H.ty : (this.step === 'close' || this.step === 'after' ? H.y + 0 : 980 - (this.step === 'hand' ? nu * 150 : 0));
    if (this.step === 'after') { H.y = lerp(H.y, 1000, 1 - Math.exp(-dt * 2)); }
    else { H.vx += ((tx - H.x) * 70 - H.vx * 13) * dt; H.vy += ((ty - H.y) * 70 - H.vy * 13) * dt; H.x += H.vx * dt; H.y += H.vy * dt; }
    this.dip *= Math.exp(-dt * 10);
    const inRain = (x, y) => y > this.openTop - 10 || x < 0;
    this.rain.update(dt, this.step === 'hand' ? (p) => { if (p.y < this.openTop) return false; const dx = (p.x - H.x) / 36, dy = (p.y - (H.y - 4)) / 20; if (dx * dx + dy * dy < 1) { this.hit(p.x, p.y); return true; } if (p.y > WIN.bot - 6 && Math.random() < 0.3) { burst(G.P, p.x, WIN.bot - 4, { n: 2, speed: 40, hues: [200], life: 0.4, k: 1, s: 1, grav: 200, tur: 0 }); } return false; } : null);
    this.ripples = this.ripples.filter((r) => G.t - r.t < 0.9);
    for (const d of this.drops) if (d.run) { d.v = d.v || rand(8, 30); d.y += d.v * dt; if (d.y > WIN.bot) { d.y = rand(WIN.top, WIN.mid); d.x = rand(WIN.x0 + 10, WIN.x1 - 10); } }
    if (this.cat) { const c = this.cat; const k = clamp((G.t - c.t0) / 0.9, 0, 1); c.x = lerp(460, 270, easeOut(k)); c.y = WIN.bot - 22 - Math.sin(k * Math.PI) * 70; catUpdate(c.st, dt); if (k >= 1 && !c.landed) { c.landed = true; audio.thock(90, 0.2); burst(G.P, c.x, c.y - 10, { n: 16, speed: 70, hues: [200, 190], life: 0.8, k: 1, s: 1.4, grav: 180, tur: 0 }); c.st.earL = 1; } }
  }
  hit(x, y) {
    this.caught++; const H = this.hand; this.dip = 2.4; const pan = (x - 200) / 200; const k = this.caught / 24; G.colorT.ciel = Math.max(G.colorT.ciel, k * 0.6); G.colorT.sauge = Math.max(G.colorT.sauge, k * 0.4);
    audio.note(MEL[this.noteI++ % MEL.length], { kind: Math.random() < 0.7 ? 'kalimba' : 'drop', vel: 0.24 + k * 0.1, pan });
    burst(G.P, x, y, { n: 5, speed: 60, hues: [198, 186, 150], life: 0.6, k: 1, s: 1.4, grav: 160, tur: 0 }); this.ripples.push({ x: x - H.x, y: y - H.y, t: G.t });
    if (this.caught % 4 === 0) haptic('tick');
  }
  down(p) {
    if (this.step === 'open' && p.y > this.openTop - 360 && p.y < this.openTop + 40) { this.drag = { y0: p.y, s0: this.sash, stuck: this.sash < 4 }; audio.creak(0.4); }
    if (this.step === 'hand') { this.hand.tx = clamp(p.x, WIN.x0 + 30, WIN.x1 - 30); this.hand.ty = clamp(p.y + 40, this.openTop + 40, 900); }
  }
  move(p) {
    if (this.drag) { let pull = this.drag.y0 - p.y; if (this.drag.stuck) { if (pull < 22) { this.sash = Math.max(0, pull * 0.12); return; } this.drag.stuck = false; this.drag.y0 = p.y; this.drag.s0 = this.sash; pull = 0; audio.thock(120, 0.18); haptic('tick'); }
      const s = clamp(this.drag.s0 + pull * 0.9, 0, 300); this.sashV = (s - this.sash) / Math.max(G.dt, 0.008); this.sash = s; audio.creak(Math.abs(this.sashV) / 400); }
    if (this.step === 'hand') { this.hand.tx = clamp(p.x, WIN.x0 + 30, WIN.x1 - 30); this.hand.ty = clamp(p.y + 40, this.openTop + 40, 900); }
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
    // vitres : gouttes posées, avec un léger voile
    ctx.save(); ctx.beginPath(); ctx.rect(x0, top, x1 - x0, ot - top); ctx.clip(); ctx.fillStyle = 'rgba(150,180,230,0.05)'; ctx.fillRect(x0, top, x1 - x0, ot - top);
    ctx.strokeStyle = INK; for (const d of this.drops) { ctx.globalAlpha = 0.45; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.stroke(); if (d.run) { ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.moveTo(d.x, d.y - d.r); ctx.lineTo(d.x + Math.sin(d.y * 0.05), d.y - d.run); ctx.stroke(); } } ctx.restore(); ctx.globalAlpha = 1;
    // chat sur le rebord (après)
    if (this.cat) drawCat(ctx, this.cat.x, this.cat.y, 0.42, this.cat.st, { wash: 'rose' });
    // châssis
    stroke(ctx, `M${x0 - 10} ${top - 10} L${x1 + 10} ${top - 10} L${x1 + 10} ${bot + 6} L${x0 - 10} ${bot + 6} Z`, { w: 1.8, seed: 170 });
    stroke(ctx, `M${x0} ${top} L${x1} ${top} L${x1} ${mid} L${x0} ${mid} Z M200 ${top} L200 ${mid}`, { w: 1.4, seed: 171 });
    const sy = -this.sash; const sash = `M${x0} ${N(mid + sy + 4)} L${x1} ${N(mid + sy + 4)} L${x1} ${N(bot + sy)} L${x0} ${N(bot + sy)} Z`;
    stroke(ctx, sash + ` M200 ${N(mid + sy + 4)} L200 ${N(bot + sy)} M${x0} ${N(mid + sy + 16)} L${x1} ${N(mid + sy + 16)}`, { w: 1.6, seed: 172 });
    stroke(ctx, `M180 ${N(bot + sy - 14)} L220 ${N(bot + sy - 14)}`, { w: 2.2 });
    // rebord intérieur, le mur
    obj(ctx, `M${N(v.x0 - 10)} ${bot + 6} L${N(v.x1 + 10)} ${bot + 6} L${N(v.x1 + 10)} ${bot + 22} L${N(v.x0 - 10)} ${bot + 22} Z`, { w: 1.5, seed: 173 });
    // le bras et la main
    const H = this.hand; if (H.y < 960) rainArm(ctx, H.x, H.y, this.close, this.dip);
  }
  light(ctx) {
    if (this.step === 'after') { this.arcK = Math.min(1, (this.arcK || 0) + G.dt * 0.35); ctx.save(); ctx.beginPath(); ctx.rect(WIN.x0, WIN.top, WIN.x1 - WIN.x0, WIN.bot - WIN.top); ctx.clip(); rainbowArc(ctx, 200, 640, 300, this.arcK, 40); ctx.restore(); }
    const H = this.hand; const k = clamp(this.caught / 24, 0, 1);
    if (H.y < 960) { glow(ctx, H.x, H.y, 30 + k * 70, lerp(198, 160, k), 0.15 + k * 0.45); glow(ctx, H.x, H.y, 12 + k * 14, 190, 0.3 + k * 0.5); }
    ctx.lineWidth = 0.8; for (const r of this.ripples) { const a = (G.t - r.t) / 0.9; ctx.globalAlpha = (1 - a) * 0.7; ctx.strokeStyle = hsl(195, 85); ctx.beginPath(); ctx.ellipse(H.x + r.x, H.y + r.y + this.dip, 3 + a * 16, 1.5 + a * 6, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    if (this.sash > 10) glow(ctx, 200, this.openTop + this.sash / 2, 160, 205, 0.05);
    for (const [wx, wy] of [[86, 495], [140, 483], [258, 473], [308, 509]]) glow(ctx, wx, wy, 14, 38, 0.12);
    glow(ctx, 0, 820, 220, 36, 0.12); glow(ctx, 400, 820, 160, 36, 0.08); // la lampe de la pièce, hors champ
  }
}
