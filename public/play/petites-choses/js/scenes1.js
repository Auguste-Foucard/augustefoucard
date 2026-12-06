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
    // le jour gris de lundi : un rayon froid qui tombe de la fenêtre sur le lit
    const [wx0, wy0, wx1, wy1] = ROOM.win; const g = ctx.createLinearGradient(wx1, wy0, wx0 - 60, ROOM.floor); g.addColorStop(0, 'hsla(215,70%,72%,0.12)'); g.addColorStop(1, 'hsla(215,60%,60%,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(wx0, wy1); ctx.lineTo(wx1, wy1); ctx.lineTo(wx1 - 70, ROOM.floor); ctx.lineTo(wx0 - 150, ROOM.floor); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate((wx0 + wx1) / 2 - 80, ROOM.floor); ctx.scale(1, 0.2); glow(ctx, 0, 0, 200, 215, 0.14); ctx.restore();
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
