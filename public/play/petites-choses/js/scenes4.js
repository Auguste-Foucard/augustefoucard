// Le chat qu'on caresse, puis le soir : la même chambre qu'au réveil, mais en couleurs, et le ciel des petites choses.
import { G, SAVE, save, sleep, until, camTo, camSet, colorOn, warmTo, view } from './engine.js';
import { stroke, fill, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, burst, chestLight, hsl, Motes, reflect } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp, carnetButton, pulseCarnet } from './ui.js';
import { Hero, tube, arm } from './hero.js';
import { mixPose, fingertips } from './hand.js';
import { drawSky } from './sticker.js';
import { obj, wash, floor, Rain, ROOM, windowView, curtains, bed, pillow, blanket, nightstand, plant } from './draw.js';
import { drawCat, catState, catUpdate, spineWorld } from './cat.js';
import { gather } from './scenes3.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist } from './util.js';

const N = (v) => +v.toFixed(1);
function nearest(pts, x, y) { let best = { d: 1e9, u: 0, x: 0, y: 0 }; for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const dx = bx - ax, dy = by - ay; const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); const px = ax + dx * t, py = ay + dy * t; const d = Math.hypot(x - px, y - py); if (d < best.d) best = { d, u: (i + t) / (pts.length - 1), x: px, y: py }; } return best; }

// La main qui caresse : un vrai bras de pull venu du bas de l'écran, main posée à plat, doigts serrés qui épousent le dos.
function strokingArm(ctx, x, y, soft, press) {
  y += 16; const ex = x + 118, ey = y + 118; /* le coude, posé plus bas, reste dans le cadre */ const dx = x - ex, dy = y - ey; const l = Math.hypot(dx, dy); const ux = dx / l, uy = dy / l; const size = 44;
  const wx = x - ux * size * 0.62, wy = y - uy * size * 0.62 + press * 2;
  const pose = mixPose('flat', 'relax', 0.25 + soft * 0.2);
  return arm(ctx, [[x + 420, y + 720], [ex, ey], [wx, wy]], { w0: 48, w1: 34, pose, hand: size, flip: true, seed: 195, bend: 0.12, trail: { key: 'chat', rainbow: soft * 0.8, k: 0.7 + soft } });
}

// ---------- Le chat ----------
const CAT = { x: 210, y: 574, s: 1 };
const CW = { x0: 236, y0: 262, x1: 376, y1: 452 }; // la fenêtre (il pleut encore, il vient de rentrer)
export class Chat {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.st = catState(); this.purr = 0; this.prog = 0; this.hand = { x: 470, y: 900, on: 0 }; this.lastU = null; this.contactT = -9; this.startU = null; this.pulses = []; this.grumbleT = -9; this.shake = 0; this.scratch = 0; this.noteI = 0;
    this.rain = new Rain(CW.x0, CW.y0, CW.x1, CW.y1, 26, { a: 0.32, speed: 480, len: 14 });
    this.motes = new Motes([44, 412, 66, 412, 190, 640, -70, 640], 34, { hue: 38, a: 0.85 });
  }
  async enter() {
    camSet(206, 540, 0.95); audio.loop('room', true, 0.25); audio.loop('rain', true, 0.2); audio.open(0.2); if (!audio.musicOn) audio.startMusic();
    await sleep(0.6); this.shake = 1; audio.hiss({ f: 1800, q: 0.7, a: 0.1, atk: 0.05, dec: 0.5 }); burst(G.P, CAT.x, CAT.y - 40, { n: 40, speed: 160, hues: [200, 190, 210], life: 0.9, k: 1, s: 1.6, grav: 260, tur: 0 }); await sleep(1); audio.meow(false, 1.05);
    this.hint = { kind: 'stroke', x: 140, y: 505, x2: 300, y2: 530, label: 'Caresse-le', delay: 2.4, ly: 690 };
    await until(() => this.prog >= 1); this.hint = null; this.st.kneadT = 3.2; this.st.happy = 1; audio.swell(1, 4); await sleep(2.6);
    const sp = spineWorld(CAT.x, CAT.y, CAT.s); const first = await gather(this, 'chat', { x: sp[10][0], y: sp[10][1] - 10 });
    if (!first) return;
    colorOn('rose'); warmTo(0.76); audio.setWarm(0.76); await sleep(1.4); audio.loop('purr', false, 1, 2); this.dir.next();
  }
  update(dt) {
    this.rain.update(dt); const st = this.st; catUpdate(st, dt); this.shake = Math.max(0, this.shake - dt * 1.4);
    const touching = G.touching && this.ptr; const H = this.hand; const tx = touching ? this.ptr.x : 470, ty = touching ? this.ptr.y : 900;
    H.x = lerp(H.x, tx, 1 - Math.exp(-dt * (touching ? 22 : 5))); H.y = lerp(H.y, ty, 1 - Math.exp(-dt * (touching ? 22 : 5)));
    const recent = G.t - this.contactT < 1.4; const target = recent ? clamp(0.3 + this.prog * 0.75, 0, 1) : this.prog * 0.35; this.purr = lerp(this.purr, Math.max(target, st.kneadT > 0 ? 1 : 0), 1 - Math.exp(-dt * (recent ? 1.5 : 0.5)));
    st.purr = this.purr; st.eyes = clamp(1 - this.purr * 1.1, 0, 1); st.happy = this.purr > 0.55 || st.kneadT > 0 ? 1 : 0; st.wet = clamp(1 - this.prog * 1.4, 0, 1);
    // invitation : s'il attend la caresse, il tend la tête, ferme les yeux et miaule tout doucement
    const ask = this.hint && !G.touching ? (G.nudge || 0) : 0; this.askK = lerp(this.askK || 0, ask, 1 - Math.exp(-dt * 2)); st.eyes = Math.min(st.eyes, 1 - this.askK * 0.9); st.hx = lerp(st.hx, -this.askK * 8, 1 - Math.exp(-dt * 3)); st.hy = lerp(st.hy, this.askK * 4, 1 - Math.exp(-dt * 3));
    if (ask > 0.6 && !this.mewed) { this.mewed = true; audio.meow(true, 1.25); } if (ask < 0.1) this.mewed = false;
    audio.loop('purr', this.purr > 0.04, this.purr, 0.6); audio.tune('purr', { level: this.purr, rate: 23 + this.purr * 4 });
    this.pulses = this.pulses.filter((p) => (p.u += dt * 0.55) < 1.05);
    if (Math.random() < dt * this.purr * 3) this.pulses.push({ u: this.lastU ?? 0.2, h: rand(340, 360) });
    if (st.wet > 0.2 && Math.random() < dt * 3 * st.wet) { const sp = spineWorld(CAT.x, CAT.y, CAT.s); const p = sp[(Math.random() * 24) | 0]; G.P.add(p[0], p[1] + 30, 0, 40, { h: 200, life: 0.7, k: 1, s: 1.2, grav: 300, tur: 0, a: 0.6 }); }
  }
  down(p) { this.ptr = p; this.lastU = null; this.startU = null; }
  move(p) {
    this.ptr = p; if (this.prog >= 1) return; const st = this.st; const sp = spineWorld(CAT.x, CAT.y, CAT.s, st.breath); const n = nearest(sp, p.x, p.y + 6);
    const head = { x: CAT.x - 112 * CAT.s, y: CAT.y - 36 * CAT.s }; const dh = dist(p.x, p.y, head.x, head.y);
    if (n.d < 34) {
      this.contactT = G.t; if (this.lastU !== null) { const du = n.u - this.lastU;
        if (du > 0) { this.prog = Math.min(1, this.prog + du * 0.2); G.colorT.rose = Math.max(G.colorT.rose, this.prog * 0.7); if (this.startU === null) this.startU = n.u;
          st.ticks.forEach((tk, i) => { const u = 0.08 + (i / (st.ticks.length - 1)) * 0.84; if (Math.abs(u - n.u) < 0.1) tk.v += du * 60; });
          if (Math.random() < 0.5) G.P.add(n.x, n.y - 4, rand(-10, 10), rand(-14, -4), { h: rand(338, 365), life: rand(1, 1.8), k: 0, s: rand(3, 6), drag: 1.4, grav: -4, tur: 6, a: 0.7 });
          audio.rustle(du * 8); if (this.startU < 0.35 && n.u > 0.85) { this.startU = 9; const base = 5 + (this.noteI++ % 3) * 2; audio.arp([base, base + 2, base + 4].map((d) => audio.snap(d)), { kind: 'keys', vel: 0.22, gap: 0.13 }); this.pulses.push({ u: 0.1, h: 350 }, { u: 0.0, h: 15 }); haptic('tick'); } }
        else if (du < -0.035 && G.t - this.grumbleT > 1.4) { this.grumbleT = G.t; st.earL = st.earR = 1; st.lash = 1; this.purr = Math.max(0, this.purr - 0.2); audio.meow(true, 0.72); setTimeout(() => { st.lash = 0; }, 600); } }
      this.lastU = n.u;
    } else if (dh < 50) { // derrière les oreilles
      this.contactT = G.t; this.scratch += Math.hypot(p.dx, p.dy); this.prog = Math.min(1, this.prog + Math.hypot(p.dx, p.dy) * 0.0012); st.hx = clamp(st.hx + (p.x - head.x) * 0.04, -8, 8); st.hy = clamp(st.hy + (p.y - head.y) * 0.03, -6, 6); st.happy = 1;
      if (this.scratch > 140) { this.scratch = 0; audio.note(audio.snap(10 + (this.noteI++ % 3)), { kind: 'kalimba', vel: 0.2 }); }
      this.lastU = null;
    } else this.lastU = null;
  }
  up() { this.ptr = null; this.lastU = null; this.startU = null; }
  draw(ctx) {
    // la pièce : une fenêtre où il pleut encore, une lampe qui fait une flaque de lumière chaude
    const win = `M${CW.x0} ${CW.y0} L${CW.x1} ${CW.y0} L${CW.x1} ${CW.y1} L${CW.x0} ${CW.y1} Z`; fill(ctx, win, '#0b1030', 1, 70, 0.4);
    ctx.save(); ctx.beginPath(); ctx.rect(CW.x0, CW.y0, CW.x1 - CW.x0, CW.y1 - CW.y0); ctx.clip(); this.rain.draw(ctx); stroke(ctx, `M${CW.x0} 430 L262 414 L280 424 L304 404 L326 418 L344 410 L${CW.x1} 420`, { w: 1, a: 0.3, double: false }); ctx.restore();
    stroke(ctx, win, { w: 1.7, seed: 71 }); stroke(ctx, `M${(CW.x0 + CW.x1) / 2} ${CW.y0} L${(CW.x0 + CW.x1) / 2} ${CW.y1} M${CW.x0} 352 L${CW.x1} 352`, { w: 1.3, seed: 72 });
    obj(ctx, `M${CW.x0 - 12} ${CW.y1} L${CW.x1 + 12} ${CW.y1} L${CW.x1 + 8} ${CW.y1 + 9} L${CW.x0 - 8} ${CW.y1 + 9} Z`, { w: 1.4, seed: 73, fill: '#2b2445' });
    plant(ctx, 350, CW.y1 - 1, 0.62, Math.sin(G.t * 0.6) * 0.03);
    stroke(ctx, 'M52 640 Q50 520 54 404 M34 640 Q52 632 72 640', { w: 1.6, seed: 74 });
    obj(ctx, 'M28 404 Q30 378 40 356 Q54 350 70 356 Q80 378 82 404 Q55 410 28 404 Z', { w: 1.6, seed: 75, fill: '#3b2f4e', wash: 'or', wa: 0.4 });
    floor(ctx, 640);
    const cush = 'M70 618 Q60 596 100 590 Q210 576 320 590 Q356 596 350 618 Q340 640 210 642 Q80 640 70 618 Z'; obj(ctx, cush, { w: 1.5, seed: 190, wash: 'peche', wa: 0.3 }); stroke(ctx, 'M110 604 Q210 596 310 604', { w: 0.9, a: 0.4, double: false });
    const sx = this.shake > 0 ? Math.sin(G.t * 60) * this.shake * 4 : 0; drawCat(ctx, CAT.x + sx, CAT.y, CAT.s, this.st);
    const H = this.hand; if (H.y < 880) strokingArm(ctx, H.x, H.y, this.purr, G.t - this.contactT < 0.2 ? 1 : 0);
  }
  light(ctx) {
    const sp = spineWorld(CAT.x, CAT.y, CAT.s, this.st.breath);
    for (const p of this.pulses) { const i = clamp(Math.floor(p.u * 24), 0, 24); const a = Math.sin(clamp(p.u, 0, 1) * Math.PI); glow(ctx, sp[i][0], sp[i][1] + 6, 26 + this.purr * 16, p.h, 0.35 * a * (0.4 + this.purr)); }
    glow(ctx, 55, 410, 150, 38, 0.16); glow(ctx, 55, 404, 30, 44, 0.4); reflect(ctx, 300, 640, 50, 70, 0.06, 215); ctx.save(); ctx.translate(120, 640); ctx.scale(1, 0.25); glow(ctx, 0, 0, 220, 36, 0.2); ctx.restore();
    glow(ctx, CAT.x, CAT.y - 10, 180, 350, this.purr * 0.12 + (this.st.kneadT > 0 ? 0.1 : 0));
  }
}

// ---------- Le soir ----------
export class Night {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.hub = !!opts.hub; this.reveal = this.hub ? 1 : 0; this.lamp = 1; this.m = 0; this.cat = catState(); this.cat.purr = 0.3; this.cat.happy = 1; this.cat.wet = 0; this.cat.eyes = 0;
    this.hero = new Hero({ x: 211, y: 604, s: 1.2, pose: 'sitBed' }); this.hero.hunchK = 0.3; this.stars = Array.from({ length: 26 }, () => ({ x: rand(172, 328), y: rand(238, 400), r: rand(0.4, 1.2), p: rand(TAU) }));
    this.motes = new Motes([356, 560, 384, 560, 430, 660, 300, 660], 22, { hue: 40, a: 0.8 }); Object.defineProperty(this, 'motesK', { get: () => this.lamp });
  }
  async enter() {
    camSet(200, 500, 1.05); audio.loop('rain', false); audio.loop('room', true, 0.25); if (!audio.musicOn) audio.startMusic(); audio.setWarm(Math.max(0.7, G.warm));
    if (this.hub) { this.hero.smileX = 0.25; carnetButton(true); await sleep(1.2); pulseCarnet(); return; }
    stamp('le soir'); await sleep(2.2); this.hero.lookX = 0.2; this.lookUp = 1;
    const t0 = G.t; let last = -1; await until(() => { this.reveal = clamp((G.t - t0) / 6, 0, 1); const n = Math.floor(this.reveal * Math.max(1, SAVE.gom.length + SAVE.stars.length)); if (n > last) { last = n; audio.note(audio.snap(9 + n * 2), { kind: 'bell', vel: 0.22, pan: (n - 2) * 0.2 }); } return this.reveal >= 1; });
    this.hero.smileX = 0.35; this.hero.blushX = 0.2; await sleep(1.4);
    await say('C’était bien, aujourd’hui.', { hold: 3 }); this.lookUp = 0; await sleep(0.8);
    const t1 = G.t; await until(() => { this.m = easeInOut((G.t - t1) / 2.6); return this.m >= 1; }); this.hero.closeT = 1; await sleep(1.2);
    const t2 = G.t; await until(() => { this.lamp = 1 - clamp((G.t - t2) / 2, 0, 1) * 0.6; return G.t - t2 > 2; }); await sleep(2);
    // il dort ; la nuit passe (les étoiles tournent doucement), et c'est déjà demain
    this.dir.finish(); const t3 = G.t; await until(() => { this.night = clamp((G.t - t3) / 3, 0, 1); return this.night >= 1; });
    this.dir.next();
  }
  update(dt) {
    const h = this.hero; h.blend('sitBed', 'lie', this.m); h.x = lerp(211, this.lieX ?? 240, easeInOut(this.m)); /* couché, la tête sur l'oreiller (pas dans le montant du lit) */ if (this.lookUp) h.lookX = lerp(h.lookX, 0.35, 1 - Math.exp(-dt * 2)); h.update(dt); catUpdate(this.cat, dt);
    if (this.hub && Math.random() < dt * 2) G.P.add(rand(172, 328), rand(240, 420), 0, rand(-2, 2), { h: [44, 26, 200, 346][(Math.random() * 4) | 0], life: rand(3, 5), k: 3, s: rand(1, 2.2), drag: 0.5, grav: -1, tur: 3, a: 0.6 });
  }
  down(p) {
    if (!this.hub) return;
    if (dist(p.x, p.y, 300, 580) < 40) { this.cat.purr = 1; this.cat.earL = 1; audio.loop('purr', true, 0.6, 0.3); setTimeout(() => { audio.loop('purr', false, 1, 1.5); this.cat.purr = 0.3; }, 1800); haptic('soft'); return; }
    const [x0, y0, x1, y1] = ROOM.win; if (p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1) { audio.arp([9, 12, 14, 16].map((d) => audio.snap(d)), { kind: 'bell', vel: 0.2, gap: 0.14 }); burst(G.P, p.x, p.y, { n: 14, speed: 40, hues: [44, 200, 346], life: 1.6, k: 4, s: 4, grav: -2 }); return; }
    const hd = this.hero.head(); if (dist(p.x, p.y, hd.x, hd.y + 30) < 60) { this.hero.blink = 1; this.hero.smileX = 0.5; setTimeout(() => { this.hero.smileX = 0.25; }, 1600); audio.note(audio.snap(7), { kind: 'keys', vel: 0.22 }); }
  }
  draw(ctx) {
    floor(ctx, ROOM.floor);
    windowView(ctx, { sky: (c) => { fill(c, 'M170 236 L330 236 L330 430 L170 430 Z', '#070e2a'); wash(c, 'M170 236 L330 236 L330 430 L170 430 Z', 'ciel', 0.08, 0, 0); c.fillStyle = INK; for (const s of this.stars) { c.globalAlpha = 0.35 + 0.35 * Math.sin(G.t * 1.5 + s.p); c.beginPath(); c.arc(s.x, s.y, s.r, 0, TAU); c.fill(); } c.globalAlpha = 1;
      stroke(c, 'M302 252 Q326 270 302 288 Q314 270 302 252 Z', { w: 1.2, a: 0.85 }); stroke(c, 'M170 410 L196 392 L214 404 L240 380 L262 396 L280 386 L330 400', { w: 1, a: 0.45, double: false }); } });
    plant(ctx, 304, 422, 0.8, Math.sin(G.t * 0.7) * 0.03); curtains(ctx, 1, 0, { wash: 'peche' });
    bed(ctx, { wash: 'peche' }); pillow(ctx); nightstand(ctx, { lamp: true });
    this.hero.draw(ctx, () => { blanket(ctx, lerp(1, 0, this.m), { wash: 'rose', x0: lerp(176, 156, this.m) }); drawCat(ctx, 300, 598, 0.3, this.cat, { wash: 'rose', local: 1 }); });
  }
  light(ctx) {
    ctx.save(); ctx.beginPath(); ctx.rect(ROOM.win[0], ROOM.win[1], ROOM.win[2] - ROOM.win[0], ROOM.win[3] - ROOM.win[1]); ctx.clip(); ctx.globalCompositeOperation = 'lighter'; drawSky(ctx, 250, 330, 70, 1, { reveal: this.reveal }); ctx.restore();
    glow(ctx, 370, 540, 140 * this.lamp, 40, 0.22 * this.lamp); glow(ctx, 370, 546, 26, 44, 0.5 * this.lamp); reflect(ctx, 370, ROOM.floor, 30, 60, 0.14 * this.lamp, 40);
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.55, G.t, [44, 346], Math.sin(this.hero.ph));
  }
}
