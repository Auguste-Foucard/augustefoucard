// Chapitre un — Le pilote automatique. Écran-titre, réveil, puis les jours qui défilent comme un fil d'actualité,
// jusqu'à ce que le jeu se joue tout seul.
import { G, SAVE, sleep, until, camTo, camSet, view } from './engine.js';
import { stroke, fill, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, burst, hsl } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, titleScreen, carnetButton } from './ui.js';
import { Hero, drawHead } from './hero.js';
import { Peel, drawSticker } from './sticker.js';
import { obj, label, floor, Rain, ROOM, windowView, bed, pillow, blanket, nightstand, hatch } from './draw.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, noise2 } from './util.js';

// ---------- Écran-titre ----------
export class Title {
  constructor(dir) { this.dir = dir; this.noCarnet = true; this.peel = new Peel(200, 560, 30, 'soleil', { invite: true, hintA: -0.7 }); }
  enter() {
    camSet(200, 430, 1); carnetButton(false);
    this.close = titleScreen({ resume: !!SAVE.beat, onStart: () => this.start(false), onRestart: () => this.start(true) });
  }
  start(restart) {
    if (this.started) return; this.started = true; audio.unlock(); this.close();
    const d = document.documentElement; if (matchMedia('(pointer: coarse)').matches && d.requestFullscreen && !navigator.standalone) d.requestFullscreen().catch(() => {});
    setTimeout(() => this.dir.start(restart), 500);
  }
  update(dt) {
    this.peel.update(dt);
    if (Math.random() < dt * 5) { const v = view(); G.P.add(rand(v.x0, v.x1), rand(v.y0, v.y1), rand(-4, 4), rand(-6, 2), { h: rand(30, 48), life: rand(5, 9), k: 3, s: rand(1.5, 3.5), drag: 0.4, grav: -1.5, tur: 4, a: 0.7 }); }
  }
  draw(ctx) { this.peel.draw(ctx); }
  light(ctx) { const b = 0.85 + 0.15 * Math.sin(G.t * 1.3); glow(ctx, 200, 560, 120 * b, 40, 0.2); glow(ctx, 200, 560, 50 * b, 44, 0.18); }
  down(p) { this.peel.down(p); }
  move(p) { this.peel.move(p); }
  up(p) { this.peel.up(p); if (this.peel.state === 'free') this.peel.flyTo(200, 560, () => { this.peel.state = 'stuck'; audio.stick(); haptic('soft'); }); }
}

// ---------- Réveil ----------
export class Wake {
  constructor(dir) {
    this.dir = dir; this.phase = 'phone'; this.knob = 0; this.knobT = 0; this.buzzT = 0; this.m = 0; this.mT = 0; this.drag = null;
    this.hero = new Hero({ x: 211, y: 588, s: 1.15, pose: 'lie' }); this.hero.closeT = 1; this.hero.close = 1; this.hero.hunchK = 0.4;
    this.rain = new Rain(ROOM.win[0], ROOM.win[1], ROOM.win[2] + 60, ROOM.win[3], 70, { a: 0.35 });
  }
  async enter() {
    camSet(200, 430, 1); audio.loop('room', true, 0.6); audio.loop('rain', true, 0.25);
    this.hint = { kind: 'drag', x: 154, y: 538, x2: 246, y2: 538, label: 'glisser', delay: 2.2, ly: 650 };
    await until(() => this.phase === 'room');
    // la chambre
    camSet(200, 500, 1.05); this.hint = null; await sleep(0.6);
    await sleep(1.2); this.hero.closeT = 0; await sleep(0.9); this.hero.blink = 1; await sleep(1.2);
    await say('Lundi.', { hold: 1.8 });
    this.canRise = true; this.hint = { kind: 'drag', x: 196, y: 590, x2: 210, y2: 490, label: 'se redresser', delay: 1.5 };
    await until(() => this.m >= 0.999);
    this.hint = null; this.hero.sigh(); audio.hiss({ f: 700, q: 0.6, a: 0.05, atk: 0.3, dec: 0.9, type: 'lowpass' }); await sleep(2.4);
    await say('Encore.', { hold: 1.6 }); await sleep(0.4); this.dir.next();
  }
  leave() { }
  update(dt) {
    if (this.phase === 'phone') {
      this.buzzT += dt; const on = this.buzzT % 1.7 < 0.9 && !this.off; if (on && !this.wasOn) audio.buzz(0.9); this.wasOn = on; this.vib = on ? 1 : 0;
      if (!this.drag) this.knob = lerp(this.knob, this.off ? 1 : 0, 1 - Math.exp(-dt * 14));
    } else {
      this.rain.update(dt);
      if (!this.drag && this.canRise) this.m = lerp(this.m, this.mT, 1 - Math.exp(-dt * (this.mT ? 2.4 : 6))); if (this.mT === 1 && this.m > 0.995) this.m = 1;
      this.hero.blend('lie', 'sitBed', easeInOut(this.m)); this.hero.update(dt);
    }
  }
  down(p) {
    if (this.phase === 'phone' && !this.off) { const kx = lerp(154, 246, this.knob); if (dist(p.x, p.y, kx, 538) < 40) { this.drag = { x0: p.x, k0: this.knob }; audio.hiss({ f: 3000, a: 0.03, dec: 0.02 }); } }
    else if (this.phase === 'room' && this.canRise && this.m < 1) this.drag = { y0: p.y, m0: this.m };
  }
  move(p) {
    if (!this.drag) return;
    if (this.phase === 'phone') { this.knob = clamp(this.drag.k0 + (p.x - this.drag.x0) / 92, 0, 1); if (this.knob >= 0.97) this.stopAlarm(); }
    else { const m = clamp(this.drag.m0 + (this.drag.y0 - p.y) / 150, 0, 1); if (Math.floor(m * 5) !== Math.floor(this.m * 5)) audio.rustle(0.4); this.m = m; }
  }
  up() {
    if (this.phase === 'room' && this.drag) { this.mT = this.m > 0.5 ? 1 : 0; if (!this.mT && this.m > 0.1) { audio.thock(70, 0.25, 0.3); } }
    this.drag = null;
  }
  async stopAlarm() {
    if (this.off) return; this.off = true; this.drag = null; this.knob = 1; audio.thock(380, 0.2); haptic('soft'); this.vib = 0;
    await sleep(1.1); G.fade = 1; G.fadeT = 1; await sleep(0.4); this.phase = 'room'; G.fadeT = 0;
  }
  draw(ctx) {
    if (this.phase === 'phone') {
      const vx = this.vib ? Math.sin(G.t * 90) * 1.6 : 0; ctx.save(); ctx.translate(vx, 0);
      const d = 'M136 230 L264 230 Q290 230 290 256 L290 584 Q290 610 264 610 L136 610 Q110 610 110 584 L110 256 Q110 230 136 230 Z';
      obj(ctx, d, { w: 1.8, seed: 1 }); stroke(ctx, 'M180 246 L220 246', { w: 2, a: 0.7 });
      const a = this.off ? 0.25 : 0.95; ctx.globalAlpha = a; ctx.fillStyle = INK; ctx.font = '300 54px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('07:00', 200, 372); ctx.textAlign = 'left';
      label(ctx, 'LUNDI', 200, 400, { size: 11, spacing: 3, a: a * 0.6 });
      stroke(ctx, 'M138 520 L262 520 Q280 520 280 538 Q280 556 262 556 L138 556 Q120 556 120 538 Q120 520 138 520 Z', { w: 1.3, a: this.off ? 0.2 : 0.8 });
      label(ctx, 'ARRÊTER', 212, 542, { size: 9.5, spacing: 2.4, a: (1 - this.knob) * 0.45 * (this.off ? 0 : 1) });
      const kx = lerp(154, 246, this.knob); const kb = blob(kx, 538, 14, 14, 2, 0.04); fill(ctx, [kb], NIGHT); stroke(ctx, [kb], { w: 1.5, a: this.off ? 0.25 : 1 });
      if (this.vib) { stroke(ctx, `M96 300 Q90 310 96 320 M88 296 Q80 310 88 324 M304 300 Q310 310 304 320 M312 296 Q320 310 312 324`, { w: 1.1, a: 0.5 * Math.abs(Math.sin(G.t * 12)), double: false }); }
      ctx.restore(); return;
    }
    floor(ctx, ROOM.floor);
    windowView(ctx, { sky: (c) => { this.rain.draw(c); stroke(c, 'M170 410 L196 392 L214 404 L240 380 L262 396 L280 386 L330 400', { w: 1, a: 0.3, double: false }); } });
    bed(ctx); pillow(ctx); nightstand(ctx);
    stroke(ctx, 'M358 600 L382 600 L382 596 L358 596 Z', { w: 1.1, a: 0.7 }); // téléphone posé
    this.hero.draw(ctx, () => blanket(ctx, easeInOut(this.m)));
  }
  light(ctx) {
    if (this.phase === 'phone') { const a = this.off ? 0.06 : 0.16 + (this.vib ? 0.06 : 0); glow(ctx, 200, 420, 260, 215, a); return; }
    glow(ctx, 250, 330, 170, 220, 0.07); glow(ctx, 370, 598, 18, 215, 0.05);
  }
}

// ---------- Pilote automatique : la journée qui défile comme un fil d'actualité ----------
const CARDS = ['reveil', 'dents', 'ecran', 'micro', 'scroll', 'plafond'];
const HOURS = ['07:00', '07:12', '09:00 – 18:30', '20:41', '23:58', '01:17'];
const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const GAP = 262;
function flatHead(ctx, x, y, rot, s = 0.8, o = {}) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink.local = s; drawHead(ctx, 0, 0, rot, { look: 0.1, open: 0.55, worry: 0.85, smile: -0.2, seed: 7, ...o }); ctx.restore(); ink.local = 1; }
function drawCard(ctx, type, cx, cy, a) {
  ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = a;
  stroke(ctx, 'M-150 -104 L150 -104 L150 104 L-150 104 Z', { w: 1.2, a: a * 0.55, seed: CARDS.indexOf(type) });
  if (type === 'reveil') { obj(ctx, 'M-26 -64 L26 -64 Q34 -64 34 -56 L34 56 Q34 64 26 64 L-26 64 Q-34 64 -34 56 L-34 -56 Q-34 -64 -26 -64 Z', { w: 1.4, a }); ctx.globalAlpha = a; ctx.fillStyle = INK; ctx.font = '300 20px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('07:00', 0, -8); ctx.textAlign = 'left';
    const h = blob(40, 48, 13, 12, 4, 0.06); fill(ctx, [h]); stroke(ctx, [h], { w: 1.4, a }); stroke(ctx, 'M30 38 Q22 30 18 22', { w: 1.4, a }); }
  if (type === 'dents') { obj(ctx, 'M-58 -84 L58 -84 Q66 -84 66 -76 L66 76 Q66 84 58 84 L-58 84 Q-66 84 -66 76 L-66 -76 Q-66 -84 -58 -84 Z', { w: 1.4, a }); flatHead(ctx, 0, 0, 0, 1.1); stroke(ctx, 'M10 18 L52 34 M50 28 L58 40', { w: 1.6, a }); }
  if (type === 'ecran') { flatHead(ctx, -66, -6, 0.05, 1, { look: 0.6 }); obj(ctx, 'M6 -62 L104 -70 L108 14 L10 20 Z', { w: 1.5, a }); stroke(ctx, 'M2 22 L120 16 L130 30 L-6 36 Z', { w: 1.3, a }); for (let i = 0; i < 4; i++) stroke(ctx, `M${22} ${-48 + i * 14} L${70 + (i % 2) * 18} ${-52 + i * 14}`, { w: 0.8, a: a * 0.4, double: false }); }
  if (type === 'micro') { obj(ctx, 'M-90 -54 L90 -54 L90 54 L-90 54 Z', { w: 1.5, a }); stroke(ctx, 'M-76 -40 L30 -40 L30 40 L-76 40 Z M48 -40 L76 -40 L76 -20 L48 -20 Z', { w: 1.2, a }); ctx.fillStyle = INK; ctx.globalAlpha = a; ctx.font = '300 11px Jost, sans-serif'; ctx.fillText('0:00', 51, -26); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(62, 0 + i * 14, 3.5, 0, TAU); ctx.stroke(); } handText(ctx, 'bip', 94, -62, { size: 18, font: 'Caveat', color: INK, a: a * 0.7 }); }
  if (type === 'scroll') { stroke(ctx, 'M-140 58 L140 58', { w: 1.2, a }); flatHead(ctx, -40, 26, -Math.PI / 2, 1, { look: 0 }); obj(ctx, 'M10 -70 L40 -70 Q46 -70 46 -64 L46 -20 Q46 -14 40 -14 L10 -14 Q4 -14 4 -20 L4 -64 Q4 -70 10 -70 Z', { w: 1.3, a }); stroke(ctx, 'M12 -58 L38 -58 M12 -48 L34 -48 M12 -38 L38 -38 M12 -28 L28 -28', { w: 0.8, a: a * 0.5, double: false }); }
  if (type === 'plafond') { stroke(ctx, 'M-140 58 L140 58', { w: 1.2, a }); flatHead(ctx, 0, 26, -Math.PI / 2, 1, { look: 0, open: 1, worry: 1 }); }
  ctx.restore(); ctx.globalAlpha = 1;
}
export class Autopilot {
  constructor(dir) { this.dir = dir; this.scroll = 0; this.v = 0; this.idx = 0; this.auto = 0; this.autoV = 0; this.touch = false; this.ended = false; }
  async enter() {
    camSet(200, 430, 1); audio.loop('rain', false); audio.loop('room', true, 0.4);
    this.hint = { kind: 'drag', x: 200, y: 620, x2: 200, y2: 380, label: 'faire défiler', delay: 2 };
    await until(() => this.idx >= 7 || G.t - this.t0 > 26); this.t0b = G.t;
    // le jeu se met à jouer tout seul
    this.auto = 1; this.hint = null;
    await until(() => this.autoV > 3000 && G.t - this.t0b > 6);
    this.ended = true; G.fade = 1; G.fadeT = 1; audio.loop('room', false, 0.05); audio.stopMusic(0.1);
    await sleep(2.4); this.dir.next();
  }
  update(dt) {
    if (!this.t0) this.t0 = G.t;
    if (this.auto) { this.autoV = Math.min(3400, this.autoV + dt * (180 + this.autoV * 0.55)); this.scroll += this.autoV * dt; }
    else if (!this.touch) { this.scroll += this.v * dt; this.v *= Math.exp(-dt * 2.6); if (this.scroll < 0) { this.scroll = lerp(this.scroll, 0, 1 - Math.exp(-dt * 10)); this.v = 0; } }
    const idx = Math.round(this.scroll / GAP); if (idx > this.idx) { this.idx = idx; this.tick(); }
  }
  tick() {
    if (this.ended) return; const fast = this.autoV > 1400;
    audio.thock(fast ? 260 : 220, fast ? 0.12 : 0.18); if (!fast || this.idx % 2 === 0) audio.note(7, { kind: 'glass', vel: 0.12 }); // toujours la même note
    if (this.idx % 6 === 0 && this.autoV < 2000) haptic('tick');
  }
  down(p) { if (this.auto) return; this.touch = true; this.v = 0; }
  move(p) { if (this.auto || !this.touch) return; this.scroll -= p.dy; this.scroll = Math.max(-80, this.scroll); }
  up(p) { if (this.auto) return; this.touch = false; this.v = clamp(-p.vy, -2400, 2400); }
  draw(ctx) {
    const blur = clamp(this.autoV / 3000, 0, 1); const first = Math.floor((this.scroll - 600) / GAP), last = Math.ceil((this.scroll + 600) / GAP);
    for (let i = Math.max(0, first); i <= last; i++) {
      const y = 430 + i * GAP - this.scroll; const type = CARDS[i % 6]; const a = 1 - blur * 0.55;
      drawCard(ctx, type, 200, y, a); if (blur > 0.2) { drawCard(ctx, type, 200, y - 26 * blur, a * 0.25); drawCard(ctx, type, 200, y + 26 * blur, a * 0.25); }
      handText(ctx, HOURS[i % 6], 52, y + 128, { size: 16, font: 'Caveat', color: INK, a: a * 0.6, seed: i });
      if (i % 6 === 0) { const day = DAYS[Math.floor(i / 6) % 7]; handText(ctx, day, 50, y - 120, { size: 26, font: 'Caveat', color: INK, a: 0.9 - blur * 0.4, seed: i * 3 }); }
    }
  }
  light(ctx) {
    const first = Math.floor((this.scroll - 600) / GAP), last = Math.ceil((this.scroll + 600) / GAP);
    for (let i = Math.max(0, first); i <= last; i++) { const y = 430 + i * GAP - this.scroll; const type = CARDS[i % 6];
      if (type === 'ecran') glow(ctx, 256, y - 26, 90, 215, 0.16); if (type === 'scroll') glow(ctx, 225, y - 42, 70, 215, 0.18); if (type === 'reveil') glow(ctx, 200, y, 60, 215, 0.12); }
  }
}
