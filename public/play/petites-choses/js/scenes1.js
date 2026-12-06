// Chapitre un — Le pilote automatique. Écran-titre, réveil, puis les jours qui défilent comme un fil d'actualité,
// jusqu'à ce que le jeu se joue tout seul.
import { G, SAVE, sleep, until, camTo, camSet, view } from './engine.js';
import { stroke, fill, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, burst, hsl, FX, Filament } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, titleScreen, carnetButton } from './ui.js';
import { Hero, drawHead } from './hero.js';
import { Peel, drawSticker, drawBacking } from './sticker.js';
import { sheep } from './scenes2.js';
import { obj, label, floor, Rain, ROOM, windowView, bed, pillow, blanket, nightstand, hatch } from './draw.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, noise2 } from './util.js';

// ---------- Écran-titre ----------
// Une illustration vivante : assis par terre, il lit la lettre qui éclaire son visage ; à côté, la boîte ouverte,
// le mouton en peluche et la planche de gommettes (on peut déjà en décoller une, pour le plaisir).
const GROUND = 600;
export class Title {
  constructor(dir) {
    this.dir = dir; this.noCarnet = true; this.peel = new Peel(286, 634, 15, 'soleil', { invite: true, hintA: -0.7 });
    this.hero = new Hero({ x: 128, y: GROUND, s: 1.28, pose: 'hold' }); Object.assign(this.hero, { vivid: true, hunchK: 0, smileX: 0.9, worryX: -1, blushX: 1.3, closeT: 1, close: 1 });
    this.hero.setHand('a', 'pinch'); this.hero.setHand('b', 'pinch'); this.nextFil = 1.5;
  }
  enter() {
    camSet(222, 548, 1.24); carnetButton(false);
    this.close = titleScreen({ resume: !!SAVE.beat, onStart: () => this.start(false), onRestart: () => this.start(true) });
  }
  start(restart) {
    if (this.started) return; this.started = true; audio.unlock(); this.close();
    const d = document.documentElement; if (matchMedia('(pointer: coarse)').matches && d.requestFullscreen && !navigator.standalone) d.requestFullscreen().catch(() => {});
    setTimeout(() => this.dir.start(restart), 500);
  }
  update(dt) {
    this.peel.update(dt); this.hero.update(dt);
    if (Math.random() < dt * 5) { const v = view(); G.P.add(rand(v.x0, v.x1), rand(v.y0, v.y1), rand(-4, 4), rand(-6, 2), { h: rand(30, 48), life: rand(5, 9), k: 3, s: rand(1.5, 3.5), drag: 0.4, grav: -1.5, tur: 4, a: 0.7 }); }
    const L = this.letterP; if (L && Math.random() < dt * 4) G.P.add(L.x + rand(-14, 14), L.y - 18, rand(-6, 6), rand(-18, -8), { h: [44, 30, 346, 200][(Math.random() * 4) | 0], life: rand(2, 4), k: Math.random() < 0.3 ? 4 : 3, s: rand(1.5, 3), drag: 0.6, grav: -4, tur: 8 });
    this.nextFil -= dt; if (this.nextFil < 0 && L) { this.nextFil = rand(5, 8); for (let i = 0; i < 2; i++) FX.list.push(new Filament({ x0: L.x, y0: L.y, cx: L.x - 10, cy: L.y - 40, r: rand(60, 95), ry: rand(0.5, 0.7), turns: rand(0.4, 0.6), len: 40, h: rand(0, 360), born: G.t + i * 0.4, life: 7, w: 1.1 })); }
  }
  draw(ctx) {
    // ombre au sol
    // le sol : un plan doux plutôt qu'une ligne, pour que les objets posés devant y reposent vraiment
    const fl = ctx.createLinearGradient(0, GROUND - 6, 0, GROUND + 150); fl.addColorStop(0, 'rgba(38,34,82,0.0)'); fl.addColorStop(0.08, 'rgba(38,34,82,0.55)'); fl.addColorStop(1, 'rgba(38,34,82,0)');
    ctx.fillStyle = fl; ctx.fillRect(-60, GROUND - 6, 520, 160);
    const sh = ctx.createRadialGradient(200, GROUND, 0, 200, GROUND, 190); sh.addColorStop(0, 'rgba(4,3,18,0.45)'); sh.addColorStop(1, 'rgba(4,3,18,0)'); ctx.fillStyle = sh; ctx.save(); ctx.translate(0, GROUND); ctx.scale(1, 0.16); ctx.fillRect(0, -190, 400, 380); ctx.restore();
    stroke(ctx, `M10 ${GROUND + 4} Q120 ${GROUND + 1} 210 ${GROUND + 3} M250 ${GROUND + 2} Q330 ${GROUND + 5} 420 ${GROUND + 3}`, { w: 1.2, a: 0.35, double: false, halo: 0.4 });
    // la boîte ouverte, éclairée de l'intérieur
    const B = { x0: 236, x1: 352, top: 516 };
    obj(ctx, `M${B.x0} ${B.top} L${B.x0 - 22} ${B.top - 34} L${B.x0 + 58} ${B.top - 46} L${B.x0 + 64} ${B.top} Z`, { w: 1.7, seed: 501, fill: '#2b2445' });
    obj(ctx, `M${B.x1} ${B.top} L${B.x1 + 18} ${B.top - 40} L${B.x1 - 40} ${B.top - 52} L${B.x1 - 52} ${B.top} Z`, { w: 1.7, seed: 502, fill: '#2b2445' });
    obj(ctx, `M${B.x0} ${B.top} L${B.x1} ${B.top} L${B.x1 - 8} ${B.top - 10} L${B.x0 + 8} ${B.top - 10} Z`, { w: 1.4, seed: 503, fill: '#120f26' });
    obj(ctx, `M${B.x0} ${B.top} L${B.x1} ${B.top} L${B.x1} ${GROUND} L${B.x0} ${GROUND} Z`, { w: 1.8, seed: 504, fill: '#2d2647' });
    stroke(ctx, `M${B.x0 + 12} ${B.top + 20} l40 -2 M${B.x0 + 20} ${B.top + 44} l60 -3 M${B.x1 - 30} ${B.top + 60} l18 -1`, { w: 0.9, a: 0.3, double: false, halo: 0 });
    // planche de gommettes
    ctx.save(); ctx.translate(304, 640); ctx.rotate(-0.06); drawBacking(ctx, 0, 0, 104, 56, 0.95);
    for (const [gx, gy, ty] of [[18, -12, 'cafe'], [42, -12, 'pluie'], [18, 13, 'chat'], [42, 13, 'soleil']]) drawSticker(ctx, gx - 30, gy, 10.5, ty, { faded: 0.35 });
    ctx.restore();
    this.peel.draw(ctx);
    sheep(ctx, 228, 588, 0.36, 0.36, G.t);
    // lui, et la lettre entre ses mains
    this.hero.draw(ctx, (c) => { const a = this.hero.hand('a'), b = this.hero.hand('b'); const mx = (a.x + b.x) / 2 + 6, my = (a.y + b.y) / 2 - 12; this.letterP = { x: mx, y: my };
      c.save(); c.translate(mx, my); c.rotate(-0.16); const pg = [[-17, -24, 18, -26, 19, 22, -16, 24, -17, -24]]; stroke(c, pg, { w: 2.6, double: false, halo: 1.6 }); fill(c, pg, '#f6e6c8', 1, 9, 0.35);
      stroke(c, 'M-17 -2 L19 -3 M0 -25 L1 23', { w: 0.8, color: '#c9a77e', a: 0.6, double: false, halo: 0 });
      let d = ''; for (let i = 0; i < 6; i++) d += `M-12 ${-19 + i * 7 + (i > 2 ? 3 : 0)} l${18 + (i * 7) % 9} 0 `; stroke(c, d, { w: 0.9, color: '#7a6a9a', a: 0.6, double: false, halo: 0 });
      c.restore(); });
  }
  light(ctx) {
    const L = this.letterP; const b = 0.85 + 0.15 * Math.sin(G.t * 1.3);
    if (L) { ctx.save(); ctx.translate(L.x + 20, GROUND + 4); ctx.scale(1, 0.22); glow(ctx, 0, 0, 170 * b, 38, 0.18); ctx.restore(); glow(ctx, L.x, L.y, 150 * b, 40, 0.16); glow(ctx, L.x, L.y, 46 * b, 44, 0.3); glow(ctx, L.x - 6, L.y - 46, 70, 30, 0.08); }
    glow(ctx, 294, 500, 70, 42, 0.12); glow(ctx, 286, 634, 40 * b, 44, 0.14);
  }
  down(p) { this.peel.down(p); }
  move(p) { this.peel.move(p); }
  up(p) { this.peel.up(p); if (this.peel.state === 'free') this.peel.flyTo(286, 634, () => { this.peel.state = 'stuck'; audio.stick(); haptic('soft'); }); }
}

// ---------- Réveil ----------
// Trois réveils (9 h, 10 h, 11 h). On l'arrête, il se rendort, le temps file jusqu'au suivant. Puis on l'aide à se
// lever, étape par étape : repousser la couverture, se redresser, bâiller, se frotter les yeux, poser les pieds par
// terre, se mettre debout (difficilement).
const N = (v) => +v.toFixed(1);
const ALARMS = ['09:00', '10:00', '11:00'];
const HM = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fmt = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
const TRACK = { x0: 132, x1: 268, y: 540 }; // glissière « arrêter » (grande, pour le pouce)
const POS = { lie: [214, 590], sit: [214, 604], edge: [300, 606], stand: [322, 590] };
export class Wake {
  constructor(dir) {
    this.dir = dir; this.phase = 'phone'; this.ai = 0; this.knob = 0; this.kv = 0; this.buzzT = 0; this.drag = null; this.clock = HM(ALARMS[0]); this.dayK = 0;
    this.off = 0; this.m = 0; this.e = 0; this.u = 0; this.step = null; this.zz = []; this.zzOn = false; this.ring = 0; this.tickN = 0;
    this.hero = new Hero({ x: POS.lie[0], y: POS.lie[1], s: 1.2, pose: 'lie' }); Object.assign(this.hero, { closeT: 1, close: 1, hunchK: 0.5 });
    this.rain = new Rain(ROOM.win[0], ROOM.win[1], ROOM.win[2] + 60, ROOM.win[3], 70, { a: 0.35 });
  }
  async enter() {
    camSet(200, 430, 1); audio.loop('room', true, 0.6); audio.loop('rain', true, 0.25);
    for (let i = 0; i < ALARMS.length; i++) {
      this.ai = i; this.phase = 'phone'; this.off_ = false; this.knob = 0; this.kv = 0; this.buzzT = 0; this.clock = HM(ALARMS[i]); camSet(200, 430, 1);
      this.hint = { kind: 'drag', x: TRACK.x0 + 6, y: TRACK.y, x2: TRACK.x1 - 6, y2: TRACK.y, label: 'glisser', delay: i ? 3.5 : 2, ly: 650 };
      await until(() => this.off_); this.hint = null;
      await sleep(0.9); G.fadeT = 1; await until(() => G.fade >= 0.999); this.phase = 'room'; camSet(222, 520, 1.12); G.fadeT = 0; this.ring = 0;
      if (i < ALARMS.length - 1) {
        // il entrouvre un œil… et se rendort
        this.hero.closeT = 0.55; await sleep(1.1); this.hero.sigh(); audio.hiss({ f: 600, q: 0.6, a: 0.05, atk: 0.3, dec: 0.9, type: 'lowpass' }); await sleep(0.6); this.hero.closeT = 1;
        say(['Encore cinq minutes…', 'Juste encore un peu.'][i], { hold: 1.6 }); await sleep(0.8); this.zzOn = true;
        // le temps file
        const from = HM(ALARMS[i]), to = HM(ALARMS[i + 1]); const t0 = G.t, dur = 3.4; this.ff = true;
        await until(() => { const u = clamp((G.t - t0) / dur, 0, 1); const e = u * u * (3 - 2 * u); this.clock = lerp(from, to, e); this.dayK = (i + e) / 2; return u >= 1; });
        this.ff = false; this.clock = to; await sleep(0.5); this.zzOn = false; this.ring = 1; audio.buzz(0.9); haptic('soft'); await sleep(1.6);
        G.fadeT = 1; await until(() => G.fade >= 0.999); this.phase = 'phone'; G.fadeT = 0;
      }
    }
    // 11 h. Il ouvre les yeux pour de bon.
    this.dayK = 1; this.zzOn = false; await sleep(1.2); this.hero.closeT = 0.35; await sleep(0.9); this.hero.closeT = 0; this.hero.blink = 1; await sleep(0.8);
    await say('Lundi. Onze heures.', { hold: 1.8 });
    // 1. la couverture
    this.step = 'blanket'; this.hint = { kind: 'drag', x: 214, y: 600, x2: 320, y2: 618, label: 'repousser la couverture', delay: 1.4 };
    await until(() => this.off >= 1); this.hint = null; await sleep(0.5);
    // 2. se redresser
    this.step = 'sit'; this.hint = { kind: 'drag', x: 190, y: 590, x2: 196, y2: 470, label: 'l’aider à s’asseoir', delay: 1.4 };
    await until(() => this.m >= 1); this.hint = null; this.step = null; await sleep(0.5);
    // 3. bâiller, s'étirer, se frotter les yeux
    await this.yawn(); await sleep(0.3); await this.rub(); await sleep(0.4);
    // 4. les pieds par terre
    this.step = 'edge'; this.hint = { kind: 'drag', x: 236, y: 600, x2: 318, y2: 648, label: 'poser les pieds par terre', delay: 1.4 };
    await until(() => this.e >= 1); this.hint = null; this.step = null; await sleep(0.4); this.hero.sigh(); await sleep(1.4);
    // 5. se lever (lourd)
    this.step = 'stand'; this.hint = { kind: 'drag', x: 300, y: 610, x2: 306, y2: 470, label: 'se lever', delay: 1.4 };
    await until(() => this.u >= 1); this.hint = null; this.step = null; await sleep(1.4);
    await say('Encore.', { hold: 1.6 }); await sleep(0.4); this.dir.next();
  }
  leave() { }
  async yawn() {
    const h = this.hero; const hd = h.head(); h.grab('a', hd.x - 26, hd.y - 44, 0); h.grab('b', hd.x + 22, hd.y - 46, 0);
    audio.hiss({ f: 1100, f2: 320, q: 3, a: 0.09, atk: 0.5, dec: 1.2, dur: 1.9, type: 'bandpass' }); audio.hiss({ f: 380, q: 1, a: 0.05, atk: 0.6, dec: 1.0, type: 'lowpass' });
    const t0 = G.t; await until(() => { const u = clamp((G.t - t0) / 2.4, 0, 1); const k = Math.sin(u * Math.PI); h.mouth = k * 1.1; h.closeT = k > 0.3 ? 1 : 0; h.reach.a && (h.reach.a.w = k); h.reach.b && (h.reach.b.w = k); h.perkT = k * 0.3; return u >= 1; });
    h.grab('a', null); h.grab('b', null); h.mouth = 0; h.closeT = 0; h.perkT = 0;
  }
  async rub() {
    const h = this.hero; const t0 = G.t; audio.hiss({ f: 1400, q: 0.8, a: 0.03, atk: 0.1, dec: 0.5 });
    await until(() => { const u = clamp((G.t - t0) / 1.8, 0, 1); const hd = h.head(); const w = Math.sin(Math.min(1, u * 1.2) * Math.PI); h.grab('b', hd.x + 10 * h.s + Math.sin(G.t * 16) * 3, hd.y + 4 * h.s + Math.cos(G.t * 16) * 2, w); h.closeT = w > 0.4 ? 1 : 0; return u >= 1; });
    h.grab('b', null); h.closeT = 0; h.blink = 1;
  }
  update(dt) {
    this.rain.update(dt);
    if (this.phase === 'phone') {
      this.buzzT += dt; const on = this.buzzT % 1.7 < 0.9 && !this.off_; if (on && !this.wasOn) audio.buzz(0.9); this.wasOn = on; this.vib = on ? 1 : 0;
      if (!this.drag && !this.off_) { // ressort : la glissière revient (avec un léger rebond) si on la lâche trop tôt
        this.kv += (-this.knob * 160 - this.kv * 13) * dt; this.knob = Math.max(0, this.knob + this.kv * dt); }
      return;
    }
    // chambre
    const h = this.hero; const E = easeInOut;
    if (this.ff) { const n = Math.floor(this.clock); if (n !== this.tickN) { this.tickN = n; audio.hiss({ f: 4200, q: 6, a: 0.025, dec: 0.012 }); } }
    if (this.zzOn && Math.random() < dt * 0.9) { const hd = h.head(); this.zz.push({ x: hd.x + 18, y: hd.y - 30, t: G.t, s: rand(0.8, 1.2) }); }
    this.zz = this.zz.filter((z) => G.t - z.t < 3);
    // étapes du lever : chaque valeur revient doucement si on lâche avant la fin (sauf une fois acquise)
    const relax = (k, key) => { if (this.drag?.key !== key && this[key] < 1) this[key] = Math.max(0, this[key] - dt * (key === 'u' ? 1.6 : 0.9) * (this[key] < 0.85 ? 1 : 0)); if (this[key] >= 0.85 && this.drag?.key !== key) this[key] = Math.min(1, this[key] + dt * 1.5); };
    for (const k of ['off', 'm', 'e', 'u']) relax(this[k], k);
    if (this.u > 0) { h.blend('sitEdge', 'stand', E(this.u)); [h.x, h.y] = [lerp(POS.edge[0], POS.stand[0], E(this.u)), lerp(POS.edge[1], POS.stand[1], E(this.u))]; if (this.u < 1) h.x += Math.sin(G.t * 9) * 2.2 * Math.sin(this.u * Math.PI); }
    else if (this.e > 0) { h.blend('sitBed', 'sitEdge', E(this.e)); [h.x, h.y] = [lerp(POS.sit[0], POS.edge[0], E(this.e)), lerp(POS.sit[1], POS.edge[1], E(this.e))]; }
    else if (!this.yawning) { h.blend('lie', 'sitBed', E(this.m)); [h.x, h.y] = [lerp(POS.lie[0], POS.sit[0], E(this.m)), lerp(POS.lie[1], POS.sit[1], E(this.m))]; }
    h.cur.legs = this.off > 0.35 ? 1 : 0; if (this.m > 0.5 || this.e > 0) h.cur.arms = 1;
    if (this.e >= 1 && !this.landed) { this.landed = true; audio.thock(110, 0.22); audio.thock(120, 0.18, 0.12); haptic('soft'); for (let i = 0; i < 8; i++) G.P.add(rand(300, 350), 658, rand(-20, 20), rand(-20, -5), { h: 40, life: 0.8, k: 0, s: 2, drag: 2, grav: 20, tur: 2, a: 0.4 }); }
    if (this.u >= 1 && !this.stood) { this.stood = true; audio.thock(90, 0.2); haptic('soft'); h.sigh(); }
    h.update(dt);
  }
  down(p) {
    if (this.phase === 'phone' && !this.off_) { const kx = lerp(TRACK.x0, TRACK.x1, this.knob); if (Math.abs(p.y - TRACK.y) < 56 && p.x > kx - 60 && p.x < kx + 60) { this.drag = { x0: p.x, k0: this.knob }; this.kv = 0; audio.hiss({ f: 3000, a: 0.03, dec: 0.02 }); haptic('tick'); } return; }
    if (this.phase === 'room' && this.step) { const key = { blanket: 'off', sit: 'm', edge: 'e', stand: 'u' }[this.step]; if (this[key] < 1) this.drag = { key, x0: p.x, y0: p.y, v0: this[key] }; }
  }
  move(p) {
    if (!this.drag) return;
    if (this.phase === 'phone') {
      // résistance : la glissière est un peu lourde au départ, puis se laisse aller
      const raw = clamp(this.drag.k0 + (p.x - this.drag.x0) / (TRACK.x1 - TRACK.x0), 0, 1); const k = raw < 0.5 ? raw * 0.82 : 0.41 + (raw - 0.5) * 1.18;
      if (Math.floor(k * 8) !== Math.floor(this.knob * 8)) { audio.hiss({ f: 2600 + k * 2400, q: 5, a: 0.03, dec: 0.015 }); if (k > this.knob) haptic('tick'); }
      this.knob = k; if (this.knob >= 0.96) this.stopAlarm(); return;
    }
    const d = this.drag; let v;
    if (d.key === 'off') v = d.v0 + ((p.x - d.x0) * 0.9 + (p.y - d.y0) * 0.3) / 120;
    else if (d.key === 'm') v = d.v0 + (d.y0 - p.y) / 130;
    else if (d.key === 'e') v = d.v0 + ((p.x - d.x0) + (p.y - d.y0) * 0.6) / 110;
    else v = d.v0 + ((d.y0 - p.y) / 150) * (1 - 0.25 * this.u); // se lever : lourd
    v = clamp(v, 0, 1); if (Math.abs(v - this[d.key]) > 0.002) { if (d.key === 'off') audio.rustle(Math.abs(v - this[d.key]) * 30); else audio.creak(Math.abs(v - this[d.key]) * 12); }
    this[d.key] = v;
  }
  up() {
    if (this.phase === 'phone' && this.drag && !this.off_) { this.kv = 0; if (this.knob > 0.1) audio.thock(260, 0.12); }
    if (this.drag && this.phase === 'room' && this[this.drag.key] < 0.85 && this[this.drag.key] > 0.1) { audio.thock(70, 0.2); if (this.drag.key === 'u') { this.hero.sigh(); haptic('soft'); } }
    this.drag = null;
  }
  stopAlarm() {
    if (this.off_) return; this.off_ = true; this.drag = null; this.knob = 1; this.vib = 0; audio.thock(380, 0.2); audio.note(audio.snap(5), { kind: 'glass', vel: 0.12 }); haptic('soft');
  }
  drawClock(ctx) {
    obj(ctx, 'M350 602 L350 584 Q350 580 354 580 L384 580 Q388 580 388 584 L388 602 Z', { w: 1.2, seed: 58, fill: '#1c1a36' });
    ctx.save(); ctx.fillStyle = '#f2b26a'; ctx.globalAlpha = 0.9; ctx.font = '500 10px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(fmt(this.clock), 369, 595); ctx.restore(); ctx.textAlign = 'left';
  }
  draw(ctx) {
    if (this.phase === 'phone') {
      const vx = this.vib ? Math.sin(G.t * 90) * 1.6 : 0; ctx.save(); ctx.translate(vx, 0);
      const d = 'M136 230 L264 230 Q290 230 290 256 L290 584 Q290 610 264 610 L136 610 Q110 610 110 584 L110 256 Q110 230 136 230 Z';
      obj(ctx, d, { w: 1.8, seed: 1 }); stroke(ctx, 'M180 246 L220 246', { w: 2, a: 0.7 });
      const a = this.off_ ? 0.25 : 0.95; ctx.globalAlpha = a; ctx.fillStyle = INK; ctx.font = '300 54px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ALARMS[this.ai], 200, 372); ctx.textAlign = 'left';
      label(ctx, 'LUNDI', 200, 400, { size: 11, spacing: 3, a: a * 0.6 });
      if (this.ai) label(ctx, this.ai === 1 ? 'RAPPEL' : 'RAPPEL · 2', 200, 424, { size: 9, spacing: 3, a: a * 0.4 });
      // glissière : grande, avec un sillon lumineux qui suit le pouce
      const { x0, x1, y } = TRACK; const kx = lerp(x0, x1, this.knob);
      const tr = `M${x0} ${y - 28} L${x1} ${y - 28} Q${x1 + 28} ${y - 28} ${x1 + 28} ${y} Q${x1 + 28} ${y + 28} ${x1} ${y + 28} L${x0} ${y + 28} Q${x0 - 28} ${y + 28} ${x0 - 28} ${y} Q${x0 - 28} ${y - 28} ${x0} ${y - 28} Z`;
      fill(ctx, tr, '#191a40', 1, 3, 0.4); stroke(ctx, tr, { w: 1.4, a: this.off_ ? 0.2 : 0.85 });
      if (this.knob > 0.02) { ctx.save(); ctx.globalAlpha = 0.18 + this.knob * 0.3; ctx.fillStyle = '#f3d5a9'; ctx.beginPath(); ctx.roundRect(x0 - 24, y - 24, kx - x0 + 48, 48, 24); ctx.fill(); ctx.restore(); }
      label(ctx, 'ARRÊTER', 214, y + 4, { size: 11, spacing: 3, a: (1 - this.knob) * 0.55 * (this.off_ ? 0 : 1) });
      const kb = blob(kx, y, 24, 24, 2, 0.03); fill(ctx, [kb], '#f3d5a9', 1, 2, 0.3); stroke(ctx, [kb], { w: 1.6, a: this.off_ ? 0.3 : 1 });
      stroke(ctx, `M${kx - 5} ${y - 7} L${kx + 3} ${y} L${kx - 5} ${y + 7}`, { w: 1.8, color: '#191a40', a: 0.8, double: false, halo: 0 });
      if (this.vib) { stroke(ctx, `M96 300 Q90 310 96 320 M88 296 Q80 310 88 324 M304 300 Q310 310 304 320 M312 296 Q320 310 312 324`, { w: 1.1, a: 0.5 * Math.abs(Math.sin(G.t * 12)), double: false }); }
      ctx.restore(); return;
    }
    floor(ctx, ROOM.floor);
    const dk = this.dayK; windowView(ctx, { sky: (c) => { const g = c.createLinearGradient(0, ROOM.win[1], 0, ROOM.win[3]); g.addColorStop(0, `rgba(${60 + dk * 50},${70 + dk * 60},${110 + dk * 50},${0.25 + dk * 0.25})`); g.addColorStop(1, `rgba(${90 + dk * 60},${90 + dk * 70},${120 + dk * 40},${0.2 + dk * 0.2})`); c.fillStyle = g; c.fillRect(ROOM.win[0], ROOM.win[1], 200, 220); this.rain.draw(c); stroke(c, 'M170 410 L196 392 L214 404 L240 380 L262 396 L280 386 L330 400', { w: 1, a: 0.3, double: false }); } });
    bed(ctx); pillow(ctx); nightstand(ctx); this.drawClock(ctx);
    const pv = this.ring ? Math.sin(G.t * 80) * 1.2 * (G.t % 0.8 < 0.5 ? 1 : 0) : 0; obj(ctx, `M${356 + pv} 580 L${376 + pv} 580 L${376 + pv} 576 L${356 + pv} 576 Z`, { w: 1.1, seed: 59 }); // téléphone posé
    const cover = () => this.drawBlanket(ctx);
    if (this.off >= 1) { cover(); this.hero.draw(ctx); } else this.hero.draw(ctx, cover);
    for (const z of this.zz) { const u = (G.t - z.t) / 3; handText(ctx, 'z', z.x + Math.sin(u * 6) * 6 + u * 18, z.y - u * 46, { size: 14 * z.s * (0.7 + u * 0.6), font: 'Caveat', color: INK, a: Math.sin(u * Math.PI) * 0.7 }); }
  }
  drawBlanket(ctx) {
    const k = easeInOut(this.m) * (1 - this.off); const off = easeInOut(this.off); const px = ROOM.bed[1] + 6, py = ROOM.mat + 38;
    ctx.save(); ctx.translate(px, py); ctx.scale(1 - off * 0.6, 1 - off * 0.38); ctx.translate(-px, -py); blanket(ctx, k); ctx.restore();
    if (off > 0.3) stroke(ctx, `M${N(px - 70)} ${ROOM.mat - 4} Q${N(px - 50)} ${ROOM.mat + 6} ${N(px - 30)} ${ROOM.mat - 2} M${N(px - 60)} ${ROOM.mat + 14} Q${N(px - 40)} ${ROOM.mat + 20} ${N(px - 16)} ${ROOM.mat + 12}`, { w: 1, a: 0.4 * off, double: false });
  }
  light(ctx) {
    if (this.phase === 'phone') { const a = this.off_ ? 0.06 : 0.16 + (this.vib ? 0.06 : 0); glow(ctx, 200, 420, 260, 215, a); if (this.knob > 0.02 && !this.off_) glow(ctx, lerp(TRACK.x0, TRACK.x1, this.knob), TRACK.y, 60, 40, 0.15 + this.knob * 0.2); return; }
    const dk = this.dayK; glow(ctx, 250, 330, 170, 220, 0.05 + dk * 0.07); glow(ctx, 369, 592, 20, 32, 0.25);
    if (this.ring) glow(ctx, 366, 578, 30, 200, 0.25 * Math.abs(Math.sin(G.t * 10)));
    const [wx0, , wx1, wy1] = ROOM.win; const g = ctx.createLinearGradient(wx1, wy1, wx0 - 60, ROOM.floor); g.addColorStop(0, `hsla(215,70%,72%,${0.06 + dk * 0.08})`); g.addColorStop(1, 'hsla(215,60%,60%,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(wx0, wy1); ctx.lineTo(wx1, wy1); ctx.lineTo(wx1 - 70, ROOM.floor); ctx.lineTo(wx0 - 150, ROOM.floor); ctx.closePath(); ctx.fill();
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
