// Chapitre un — Le pilote automatique. Écran-titre, réveil, puis les jours qui défilent comme un fil d'actualité,
// jusqu'à ce que le jeu se joue tout seul.
import { G, SAVE, sleep, until, camTo, camSet, view } from './engine.js';
import { stroke, fill, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, burst, hsl, FX, Filament, Motes, reflect, shafts } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, titleScreen, carnetButton } from './ui.js';
import { Hero, drawHead } from './hero.js';
import { Peel, drawSticker, drawBacking } from './sticker.js';
import { sheep } from './scenes2.js';
import { obj, label, floor, Rain, ROOM, windowView, bed, pillow, blanket, nightstand, hatch } from './draw.js';
import { Room } from './room.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, noise2, smooth } from './util.js';
import { sipCurve, heroHold } from './sip.js';
const rot2 = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

// ---------- Écran-titre ----------
// Une illustration vivante : assis par terre, il lit la lettre qui éclaire son visage ; à côté, la boîte ouverte,
// le mouton en peluche et la planche de gommettes (on peut déjà en décoller une, pour le plaisir).
const GROUND = 600;
export class Title {
  constructor(dir) {
    this.dir = dir; this.noCarnet = true; this.peel = new Peel(286, 634, 15, 'soleil', { invite: true, hintA: -0.7 });
    this.hero = new Hero({ x: 124, y: GROUND, s: 1.28, pose: 'read' }); Object.assign(this.hero, { vivid: true, legsUnder: true, hunchK: 0, smileX: 0.9, worryX: -1, blushX: 1.3, closeT: 1, close: 1 });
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
/** Courbe lisse (Catmull-Rom) passant par des points [x, y] rangés par x. */
function cr(P, x) {
  if (x <= P[0][0]) return P[0][1]; const n = P.length; if (x >= P[n - 1][0]) return P[n - 1][1];
  let i = 0; while (x > P[i + 1][0]) i++; const t = (x - P[i][0]) / (P[i + 1][0] - P[i][0]); const p0 = P[Math.max(0, i - 1)][1], p1 = P[i][1], p2 = P[i + 1][1], p3 = P[Math.min(n - 1, i + 2)][1];
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}
const POS = { lie: [184, 597], sit: [214, 604], edge: [300, 606], stand: [322, 590] };
export class Wake {
  constructor(dir) {
    this.dir = dir; this.phase = 'phone'; this.ai = 0; this.knob = 0; this.kv = 0; this.buzzT = 0; this.drag = null; this.clock = HM(ALARMS[0]); this.dayK = 0;
    this.off = 0; this.m = 0; this.e = 0; this.u = 0; this.step = null; this.zz = []; this.zzOn = false; this.ring = 0; this.tickN = 0;
    this.hero = new Hero({ x: POS.lie[0], y: POS.lie[1], s: 1.2, pose: 'lieSide' }); Object.assign(this.hero, { closeT: 1, close: 1, hunchK: 0.5, rate: 0.7, amp: 1.4 });
    this.rain = new Rain(ROOM.win[0], ROOM.win[1], ROOM.win[2] + 60, ROOM.win[3], 70, { a: 0.35 });
    this.room = new Room({ time: 'rain' }); // la chambre du début : froide, des cartons, des plantes fanées (elle changera)
    this.motes = new Motes([170, 430, 330, 430, 260, 660, 20, 660], 40, { hue: 215, a: 0.75 }); Object.defineProperty(this, 'motesK', { get: () => (this.phase === 'room' ? 0.5 + this.dayK * 0.5 : 0) });
  }
  async enter() {
    camSet(200, 430, 1); audio.loop('room', true, 0.6); audio.loop('rain', true, 0.25);
    for (let i = 0; i < ALARMS.length; i++) {
      this.ai = i; this.phase = 'phone'; this.off_ = false; this.knob = 0; this.kv = 0; this.buzzT = 0; this.clock = HM(ALARMS[i]); camSet(200, 430, 1);
      this.hint = { kind: 'drag', x: TRACK.x0 + 6, y: TRACK.y, x2: TRACK.x1 - 6, y2: TRACK.y, label: 'Fais glisser pour l’arrêter', delay: i ? 3.5 : 2, ly: 650 };
      await until(() => this.off_); this.hint = null;
      await sleep(0.9); G.fadeT = 1; await until(() => G.fade >= 0.999); this.phase = 'room'; camSet(...ROOM.cam); G.fadeT = 0; this.ring = 0;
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
    this.step = 'blanket'; this.hint = { kind: 'drag', x: 214, y: 600, x2: 320, y2: 618, label: 'Fais glisser la couverture', delay: 1.4, lx: 250, ly: 700 };
    await until(() => this.off >= 1); this.hint = null; await sleep(0.5);
    // 2. se redresser
    this.step = 'sit'; this.hint = { kind: 'drag', x: 190, y: 590, x2: 196, y2: 470, label: 'Glisse vers le haut', delay: 1.4, lx: 200, ly: 700 };
    await until(() => this.m >= 1); this.hint = null; this.step = null; await sleep(0.5);
    // 3. bâiller, s'étirer, se frotter les yeux
    await this.yawn(); await sleep(0.3); await this.rub(); await sleep(0.4);
    // 4. les pieds par terre
    this.step = 'edge'; this.hint = { kind: 'drag', x: 236, y: 600, x2: 318, y2: 648, label: 'Glisse vers le sol', delay: 1.4, lx: 250, ly: 700 };
    await until(() => this.e >= 1); this.hint = null; this.step = null; await sleep(0.4); this.hero.sigh(); await sleep(1.4);
    // 5. se lever (lourd)
    this.step = 'stand'; this.hint = { kind: 'drag', x: 300, y: 610, x2: 306, y2: 470, label: 'Glisse vers le haut', delay: 1.4, lx: 250, ly: 700 };
    await until(() => this.u >= 1); this.hint = null; this.step = null; await sleep(1.4);
    await say('Encore.', { hold: 1.6 }); await sleep(0.4); this.dir.next();
  }
  leave() { this.room.commit(); }
  async idleAct() {
    const h = this.hero; const st = this.step; this.acting = true;
    if (st === 'blanket' || st === 'sit') { h.closeT = 1; h.sigh(); audio.hiss({ f: 500, q: 0.6, a: 0.04, atk: 0.3, dec: 0.9, type: 'lowpass' }); const t0 = G.t; await until(() => G.t - t0 > 3 || this.drag || this.step !== st); h.closeT = 0; h.blink = 1; }
    else if (st === 'stand' && this.u < 0.05) await this.rub();
    else { h.sigh(); await sleep(1.6); }
    this.acting = false;
  }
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
        this.kv += (-this.knob * 160 - this.kv * 13) * dt; this.knob = Math.max(0, this.knob + this.kv * dt);
        // invitation : la glissière frémit et part un peu vers la droite, comme si elle voulait qu'on la pousse
        this.teaseT = (this.teaseT || 0) + dt; if (G.nudge > 0.05 && this.teaseT > 2.2) { this.teaseT = 0; this.kv += 1.1 * G.nudge; audio.hiss({ f: 3400, q: 5, a: 0.02, dec: 0.02 }); } }
      return;
    }
    // chambre
    this.room.update(dt); const h = this.hero; const E = easeInOut;
    if (this.ff) { const n = Math.floor(this.clock); if (n !== this.tickN) { this.tickN = n; audio.hiss({ f: 4200, q: 6, a: 0.025, dec: 0.012 }); } }
    if (this.zzOn && Math.random() < dt * 0.9) { const hd = h.head(); this.zz.push({ x: hd.x + 18, y: hd.y - 30, t: G.t, s: rand(0.8, 1.2) }); }
    this.zz = this.zz.filter((z) => G.t - z.t < 3);
    // étapes du lever : chaque valeur revient doucement si on lâche avant la fin (sauf une fois acquise)
    const relax = (k, key) => { if (this.drag?.key !== key && this[key] < 1) this[key] = Math.max(0, this[key] - dt * (key === 'u' ? 1.6 : 0.9) * (this[key] < 0.85 ? 1 : 0)); if (this[key] >= 0.85 && this.drag?.key !== key) this[key] = Math.min(1, this[key] + dt * 1.5); };
    for (const k of ['off', 'm', 'e', 'u']) relax(this[k], k);
    // invitations dans le décor : le coin de la couverture se soulève (il a chaud, il remue) ; au bord du lit, il regarde le sol
    const nu = this.drag ? 0 : (G.nudge || 0) * Math.max(0, Math.sin(G.t * 1.7)) ** 2;
    if (this.step === 'blanket' && nu > 0.001) this.off = Math.max(this.off, nu * 0.07);
    if (this.step === 'edge') { h.lookX = lerp(h.lookX || 0, (G.nudge || 0) * 0.5, 1 - Math.exp(-dt * 2)); if (nu > 0.6 && !this.edgeSigh) { this.edgeSigh = true; h.sigh?.(); } if (nu < 0.05) this.edgeSigh = false; }
    if (this.u > 0) { h.blend('sitEdge', 'stand', E(this.u)); [h.x, h.y] = [lerp(POS.edge[0], POS.stand[0], E(this.u)), lerp(POS.edge[1], POS.stand[1], E(this.u))]; if (this.u < 1) h.x += Math.sin(G.t * 9) * 2.2 * Math.sin(this.u * Math.PI); }
    else if (this.e > 0) { h.blend('sitBed', 'sitEdge', E(this.e)); [h.x, h.y] = [lerp(POS.sit[0], POS.edge[0], E(this.e)), lerp(POS.sit[1], POS.edge[1], E(this.e))]; }
    else if (!this.yawning) {
      // se redresser en trois temps : appui sur le coude, la main pousse sur le matelas (le coude se déplie), puis assis ;
      // la tête se redresse un peu avant le buste, comme on le fait vraiment
      const m = this.m; const K = [['lieSide', 'prop', 0, 0.38], ['prop', 'lean', 0.38, 0.72], ['lean', 'sitBed', 0.72, 1]];
      const [a, b, m0, m1] = K.find((k) => m <= k[3]) || K[2]; h.blend(a, b, E(clamp((m - m0) / (m1 - m0), 0, 1)));
      // la main du dessus quitte le menton, se pose à plat devant la poitrine et pousse ; elle glisse vers la hanche à mesure que le buste se redresse, puis rejoint les genoux
      const M = ROOM.mat; const plant = clamp((m - 0.03) / 0.13, 0, 1) * clamp((0.95 - m) / 0.17, 0, 1); h.grab('b', plant > 0.01 ? lerp(156, 188, clamp((m - 0.1) / 0.66, 0, 1)) : null, M - 6, easeInOut(plant)); h.setHand('b', plant > 0.4 ? 'flat' : 'relax');
      const em = E(m); [h.x, h.y] = [lerp(POS.lie[0], POS.sit[0], em), lerp(POS.lie[1], POS.sit[1], em) - Math.sin(m * Math.PI) * 4];
      h.rate = lerp(0.7, 1, Math.min(1, m * 3 + this.off * 0.5)); h.amp = lerp(1.4, 1, Math.min(1, m * 2 + this.off)); h.leafBreath = lerp(1, 0.3, Math.min(1, m * 2));
    }
    h.cur.legs = this.e > 0 || this.u > 0 ? 1 : 0;
    // s'il attend trop longtemps qu'on l'aide : couché, il referme les yeux et se rendort presque ; assis au bord du lit, il se frotte les yeux
    if (this.step && this.hint && !this.drag && !this.acting && (G.idle || 0) > 7 && G.t > (this.actNext || 0)) { this.actNext = G.t + rand(7, 11); this.idleAct(); }
    // tant qu'il dort, le visage est paisible (sourcils détendus, un soupçon de sourire, les joues roses) ; les soucis
    // reviennent avec les yeux qui s'ouvrent
    const sk = h.close * (1 - this.m); h.worryX = -0.75 * sk; h.smileX = 0.28 * sk; h.blushX = 0.4 * sk;
    // invitation : s'il attend qu'on l'aide, il tend doucement la main vers nous
    const ask = this.step === 'sit' || this.step === 'stand' ? (G.nudge || 0) * (this.drag ? 0 : 1) : 0; this.askK = lerp(this.askK || 0, ask, 1 - Math.exp(-dt * 2));
    if (this.askK > 0.02 && !this.drag) { const hd = h.head(); h.grab('a', hd.x + 34, hd.y - 26 + Math.sin(G.t * 1.6) * 3, this.askK * 0.85); h.setHand('a', 'open'); } else if (this.step === 'sit' || this.step === 'stand') { h.grab('a', null); h.setHand('a', 'relax'); }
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
    // la chambre (même cadre à chaque visite) : un matin gris de pluie, les rideaux tirés (une fente de jour froid), ternes
    const dk = this.dayK; this.room.drawBack(ctx, { breeze: 0.35, sky: (c) => { const g = c.createLinearGradient(0, ROOM.win[1], 0, ROOM.win[3]); g.addColorStop(0, `rgba(${60 + dk * 50},${70 + dk * 60},${110 + dk * 50},${0.25 + dk * 0.25})`); g.addColorStop(1, `rgba(${90 + dk * 60},${90 + dk * 70},${120 + dk * 40},${0.2 + dk * 0.2})`); c.fillStyle = g; c.fillRect(ROOM.win[0], ROOM.win[1], 200, 220); this.rain.draw(c); stroke(c, 'M170 410 L196 392 L214 404 L240 380 L262 396 L280 386 L330 400', { w: 1, a: 0.3, double: false }); } });
    this.drawPillow(ctx); this.drawClock(ctx);
    const pv = this.ring ? Math.sin(G.t * 80) * 1.2 * (G.t % 0.8 < 0.5 ? 1 : 0) : 0; obj(ctx, `M${356 + pv} 580 L${376 + pv} 580 L${376 + pv} 576 L${356 + pv} 576 Z`, { w: 1.1, seed: 59 }); // téléphone posé
    const cover = () => this.drawBlanket(ctx);
    // endormi, le bras du dessus est sous la couverture ; il en ressort quand on la repousse (quand le bord a dépassé le coude)
    const J = this.hero.J; const armX = Math.max(...[J.shB, J.eB, J.hB].map((q) => this.hero.toWorld(q).x)); this.hero.armBUnder = this.m < 0.02 && this.blanketX0() < armX + 16;
    if (this.e > 0.12) { cover(); this.hero.draw(ctx); } else this.hero.draw(ctx, cover);
    for (const z of this.zz) { const u = (G.t - z.t) / 3; handText(ctx, 'z', z.x + Math.sin(u * 6) * 6 + u * 18, z.y - u * 46, { size: 14 * z.s * (0.7 + u * 0.6), font: 'Caveat', color: INK, a: Math.sin(u * Math.PI) * 0.7 }); }
  }
  blanketX0() { const k = easeInOut(this.m), off = easeInOut(this.off), e = easeInOut(this.e); return lerp(lerp(130, 176, k), lerp(206, 216, k), off) + e * 64; }
  drawBlanket(ctx) {
    // La couverture épouse le corps couché sur le côté : l'épaule ronde, le creux de la taille, la hanche (le point le plus
    // haut), les genoux repliés vers l'avant, les pieds ; elle se soulève avec chaque respiration (surtout à l'épaule et aux
    // côtes). On la repousse jusqu'aux hanches, puis elle s'aplatit sur les jambes quand il s'assoit, et se froisse au pied
    // du lit quand les pieds sortent. Le profil est un « max doux » de bosses : aucun angle, que des volumes.
    const k = easeInOut(this.m); const off = easeInOut(this.off); const e = easeInOut(this.e); const M = ROOM.mat; const bx1 = ROOM.bed[1];
    const br = Math.sin(this.hero.ph) * this.hero.amp * (1 - k) * (1 - off * 0.5); const g = (x, c, w, h) => h * Math.exp(-((x - c) * (x - c)) / (2 * w * w));
    const sm = (...v) => Math.pow(v.reduce((s, h) => s + Math.pow(Math.max(0, h), 4), 0), 0.25);
    // couché : une courbe lisse passant par l'épaule, la taille, la hanche, les genoux repliés et les pieds
    const LIE = [[112, 30], [128, 48], [142, 58 + br * 2.2], [158, 53 + br * 1.8], [176, 46 + br * 1.3], [202, 53 + br * 0.5], [228, 46], [250, 40], [266, 41], [286, 31], [306, 24], [320, 15], [336, 12], [350, 12]];
    const hLie = (x) => cr(LIE, x);
    const hSit = (x) => sm(g(x, 238, 30, 30), g(x, 284, 28, 22), g(x, 322, 10, 20), 11);
    const H = (x) => lerp(hLie(x), hSit(x), k) * (1 - e * 0.55) + (e > 0 ? Math.sin(x * 0.21) * 3 * e : 0);
    const x0 = this.blanketX0(); const end = bx1 + 6;
    // le dessus, échantillonné puis lissé (courbes entre les milieux des points)
    const P = []; for (let x = x0 + 6; x <= end - 6; x += 5) P.push([x, M - H(x)]);
    let top = ''; for (let i = 1; i < P.length - 1; i++) { const m = [(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]; top += ` Q${N(P[i][0])} ${N(P[i][1])} ${N(m[0])} ${N(m[1])}`; }
    const pl = P[P.length - 1];
    let d = `M${N(x0 + 4)} ${M + 30} Q${N(x0 - 9)} ${N(M - H(x0) * 0.45)} ${N(x0 + 1)} ${N(M - H(x0 + 2) + 1)} Q${N(x0 + 3)} ${N(P[0][1] - 1)} ${N((P[0][0] + P[1][0]) / 2)} ${N((P[0][1] + P[1][1]) / 2)}` + top;
    d += ` L${N(pl[0])} ${N(pl[1])} Q${N(end + 2)} ${N(M - H(end - 6) + 2)} ${N(end + 3)} ${M + 6} L${N(end + 4)} ${M + 40} Q${N((x0 + end) / 2)} ${M + 47} ${N(x0 + 4)} ${M + 30} Z`;
    obj(ctx, d, { w: 1.5, seed: 54, wash: 'ciel', wa: 0.14 });
    // un peu de modelé : l'ombre douce sous les rondeurs (côté matelas), un reflet sur le haut de l'épaule et de la hanche
    ctx.save(); const path = new Path2D(d); ctx.clip(path);
    const sh = ctx.createLinearGradient(0, M - 50, 0, M + 44); sh.addColorStop(0, 'rgba(160,170,255,0.07)'); sh.addColorStop(0.55, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(4,4,24,0.3)'); ctx.fillStyle = sh; ctx.fillRect(x0 - 12, M - 80, end - x0 + 30, 130);
    ctx.restore();
    // plis : ils partent des creux (taille, derrière les genoux) et descendent vers le bord du lit
    const fold = (x, len, bend) => { const y = M - H(x) + 7; return `M${N(x)} ${N(y)} Q${N(x + bend)} ${N(y + len * 0.55)} ${N(x + bend * 1.6)} ${N(Math.min(M + 32, y + len))}`; };
    stroke(ctx, [fold(Math.max(x0 + 30, 166), 40, 10), fold(Math.max(x0 + 70, 246), 34, 8), fold(Math.max(x0 + 100, 300), 26, 6)].join(' '), { w: 0.9, a: 0.38, double: false, seed: 55 });
    // le bord rabattu du drap, tout en haut (comme un col), tant qu'il est bordé jusqu'à l'épaule
    const hemK = clamp(1 - off * 1.6, 0, 1) * (1 - k);
    if (hemK > 0.02) { const xs = []; for (let x = x0 + 2; x <= x0 + 74; x += 6) xs.push(x); const up = xs.map((x) => [x, M - H(x) + 1]), dn = xs.map((x) => [x, M - H(x) + 1 + 9 * Math.min(1, (x0 + 78 - x) / 22) + Math.sin(x * 0.3) * 0.8]).reverse();
      const hem = 'M' + up.map((q) => `${N(q[0])} ${N(q[1])}`).join(' L') + ' L' + dn.map((q) => `${N(q[0])} ${N(q[1])}`).join(' L') + ' Z';
      ctx.save(); ctx.globalAlpha = hemK; obj(ctx, hem, { w: 1.1, seed: 56, fill: '#232458', wash: 'ciel', wa: 0.22 }); ctx.restore(); }
    // l'ourlet roulé quand elle a été repoussée
    if (off > 0.05) { const hy = M - H(x0 + 6); const hem = `M${N(x0 - 2)} ${N(hy + 4)} Q${N(x0 + 2)} ${N(hy - 8 * off)} ${N(x0 + 16)} ${N(hy - 6 * off)} Q${N(x0 + 26)} ${N(hy - 2)} ${N(x0 + 22)} ${N(hy + 10)} Q${N(x0 + 10)} ${N(hy + 16)} ${N(x0 - 2)} ${N(hy + 4)} Z`; obj(ctx, hem, { w: 1.3, seed: 57, wash: 'ciel', wa: 0.18 }); }
  }
  drawPillow(ctx) {
    // l'oreiller se creuse sous la tête (il bombe de part et d'autre) ; une ombre douce là où la joue s'enfonce
    const p0 = ROOM.pillow[0] - 4, p1 = ROOM.pillow[1] + 14; const M = ROOM.mat; const hd = this.hero.head(); const sink = clamp(1 - (M - 30 - hd.y + 30) / 40, 0, 1) * clamp((hd.x - p0) / 20, 0, 1) * clamp((p1 - hd.x) / 20, 0, 1);
    const cx = clamp(hd.x, p0 + 24, p1 - 20); const dip = 7 * sink;
    const d = `M${p0 - 2} ${M} Q${p0 - 8} ${M - 22} ${p0 + 8} ${M - 28} Q${N(cx - 30)} ${N(M - 34 - dip * 0.4)} ${N(cx - 18)} ${N(M - 30 + dip * 0.2)} Q${N(cx)} ${N(M - 24 + dip)} ${N(cx + 18)} ${N(M - 30 + dip * 0.2)} Q${N(cx + 30)} ${N(M - 33 - dip * 0.4)} ${p1 - 6} ${M - 27} Q${p1 + 6} ${M - 20} ${p1 + 2} ${M} Z`;
    obj(ctx, d, { w: 1.4, seed: 53, fill: '#1f2050', wash: 'ciel', wa: 0.1 });
    stroke(ctx, `M${p0 + 6} ${M - 6} Q${N((p0 + p1) / 2)} ${M - 3} ${p1 - 4} ${M - 6}`, { w: 0.7, a: 0.3, double: false, halo: 0, seed: 58 }); // couture de la taie
    if (sink > 0.05) { ctx.save(); const r = ctx.createRadialGradient(hd.x + 6, M - 22, 2, hd.x + 6, M - 22, 34); r.addColorStop(0, `rgba(6,6,26,${0.4 * sink})`); r.addColorStop(1, 'rgba(6,6,26,0)'); ctx.fillStyle = r; ctx.beginPath(); ctx.ellipse(hd.x + 6, M - 20, 38, 14, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  }
  light(ctx) {
    if (this.phase === 'phone') { const a = this.off_ ? 0.06 : 0.16 + (this.vib ? 0.06 : 0); glow(ctx, 200, 420, 260, 215, a); if (this.knob > 0.02 && !this.off_) glow(ctx, lerp(TRACK.x0, TRACK.x1, this.knob), TRACK.y, 60, 40, 0.15 + this.knob * 0.2); return; }
    this.room.light(ctx, { lamp: 0 }); const dk = this.dayK; glow(ctx, 250, 330, 70, 220, 0.04 + dk * 0.05); glow(ctx, 369, 592, 20, 32, 0.25); reflect(ctx, 140, ROOM.floor, 40, 70, 0.06 + dk * 0.05, 215); reflect(ctx, 369, ROOM.floor, 22, 40, 0.1, 32);
    if (this.ring) glow(ctx, 366, 578, 30, 200, 0.25 * Math.abs(Math.sin(G.t * 10)));
    // les rideaux sont tirés : le jour froid ne passe que par la fente du milieu, une mince lame qui tombe sur le sol
    const [, wy0, , wy1] = ROOM.win; const sx = 250, F = ROOM.floor; const sg = ctx.createLinearGradient(0, wy0, 0, wy1); sg.addColorStop(0, 'hsla(215,70%,78%,0)'); sg.addColorStop(0.5, `hsla(215,70%,78%,${0.08 + dk * 0.08})`); sg.addColorStop(1, 'hsla(215,70%,78%,0.02)');
    ctx.globalAlpha = 1; ctx.fillStyle = sg; ctx.fillRect(sx - 5, wy0, 10, wy1 - wy0);
    const g = ctx.createLinearGradient(sx, wy1, 132, F); g.addColorStop(0, `hsla(215,70%,72%,${0.07 + dk * 0.08})`); g.addColorStop(1, 'hsla(215,60%,60%,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx - 7, wy1); ctx.lineTo(sx + 9, wy1); ctx.lineTo(154, F); ctx.lineTo(118, F); ctx.closePath(); ctx.fill();
    shafts(ctx, [sx - 6, wy1, sx + 8, wy1], [120, F, 152, F], 215, 0.03 + dk * 0.04, G.t, 2, 2);
  }
}

// ---------- Pilote automatique : la journée qui défile comme un fil d'actualité ----------
// Sept vignettes par jour, toujours les mêmes, aux mêmes heures, avec les mêmes gestes et les mêmes cadrages :
// le réveil, le miroir, le café bu machinalement, l'ordinateur, le repas seul, le téléphone, le lit. On fait défiler
// lundi, puis le fil se met à défiler tout seul, de plus en plus vite, jusqu'à ce que les jours se confondent.
const CARDS = ['reveil', 'miroir', 'cafe', 'travail', 'repas', 'tel', 'lit'];
const HOURS = ['09:00', '09:20', '09:30', '10:00 – 18:30', '13:00', '23:58', '01:17'];
const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const GAP = 262; const CW = 320, CH = 228; const FLOOR = 72;
const SCN = {
  reveil: { pose: 'lieSide', x: -61, y: 28, setup: (h) => { h.closeT = 1; h.armBUnder = true; } },
  miroir: { pose: 'stand', x: -22, y: 40 },
  cafe: { pose: 'table', x: -54, y: 44 },
  travail: { pose: 'table', x: -54, y: 44 },
  repas: { pose: 'table', x: -46, y: 44 },
  tel: { pose: 'sitEdge', x: -18, y: 36 },
  lit: { pose: 'lieSide', x: -61, y: 28, setup: (h) => { h.armBUnder = true; } },
};
function bedSmall(c, dark) {
  obj(c, 'M-146 72 L-146 -12 Q-146 -18 -140 -18 L-134 -18 L-134 72', { w: 1.3, seed: 80 });
  obj(c, 'M-134 42 L72 42 Q78 42 78 48 L78 60 L-134 60 Z', { w: 1.3, seed: 81, fill: dark ? '#14122c' : '#1c1a3a' }); stroke(c, 'M70 60 L70 72 M-120 60 L-120 72', { w: 1.2, seed: 82 });
  obj(c, 'M-128 42 Q-132 26 -116 23 Q-100 19 -86 25 Q-80 32 -84 42 Z', { w: 1.2, seed: 83 });
}
// la couverture suit le corps couché sur le côté : l'épaule, le creux de la taille, la hanche, les genoux repliés
function blanketSmall(c) { obj(c, 'M-76 46 Q-86 22 -76 8 Q-66 -3 -52 1 Q-40 5 -28 3 Q-14 0 -2 6 Q12 12 26 12 Q40 12 50 20 Q70 26 76 44 L78 58 Q0 64 -76 58 Z', { w: 1.3, seed: 84, fill: '#2a2848' }); stroke(c, 'M-44 14 Q-30 30 -22 50 M14 20 Q24 36 28 54', { w: 0.8, a: 0.35, double: false }); }
function nightstandSmall(c) { obj(c, 'M92 72 L92 32 L134 32 L134 72 M92 50 L134 50', { w: 1.2, seed: 85 }); }
function windowSmall(c, x, y, w, h, sky) { const d = `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`; fill(c, d, sky, 1, 86, 0.3); stroke(c, d, { w: 1.2, seed: 86 }); stroke(c, `M${x + w / 2} ${y} L${x + w / 2} ${y + h} M${x} ${y + h / 2} L${x + w} ${y + h / 2}`, { w: 0.9, a: 0.7, seed: 87 }); }
function phoneSmall(c, x, y, rot, lit) { c.save(); c.translate(x, y); c.rotate(rot); const d = 'M-5 -9 L5 -9 Q6 -9 6 -8 L6 8 Q6 9 5 9 L-5 9 Q-6 9 -6 8 L-6 -8 Q-6 -9 -5 -9 Z'; fill(c, d, lit ? '#9ec4ff' : '#14122c', 1, 88, 0); stroke(c, d, { w: 1, double: false }); c.restore(); }
/** Le téléphone tenu : toujours de la même façon d'une vignette à l'autre. Debout dans la main (les doigts derrière, on
 *  ne voit que le pouce posé sur le bas de l'écran), l'écran allumé tourné vers son visage. th : le pouce qui fait défiler. */
function heldPhone(c, x, y, rot, lit, th = 0) { phoneSmall(c, x, y, rot, lit); c.save(); c.translate(x, y); c.rotate(rot);
  const ty = 5 - th * 4; const d = `M-7 10 Q-8 ${N(ty + 3)} -2 ${N(ty)} Q2 ${N(ty - 1)} 2 ${N(ty + 2)} Q1 ${N(ty + 6)} -3 11 Z`; fill(c, d, '#cfc6c2', 1, 77, 0.2); stroke(c, d, { w: 0.8, double: false, halo: 0 }); c.restore(); }
/* la tasse grise du matin, son pied en (x, y), inclinée de rot ; l'anse de trois quarts, tournée vers nous (la main la tient comme ça) */
function mugSmall(c, x, y, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); const d = 'M-5 -9 L5 -9 L4.5 0 L-4.5 0 Z'; fill(c, d, '#a49a9c', 1, 89, 0.3); stroke(c, d, { w: 1, double: false }); stroke(c, 'M-0.8 -7.5 Q-4.6 -7.8 -4.3 -4.6 Q-4.1 -1.8 -0.8 -2.2', { w: 0.9, double: false }); c.restore(); }
const MRIM = [-5, -9], MGRIP = [-4, -4.7], MREST = [-14, 18];
/** Une vignette, dans son repère (centre de la carte). Le décor (B) est mis en cache ; les gestes (F) suivent l'horloge t,
 *  la même chaque jour : mêmes heures, mêmes gestes, même cadrage. */
const BG = 'M-150 -104 L150 -104 L150 104 L-150 104 Z';
const SCENE = {
  reveil: {
    bg(c) { windowSmall(c, -30, -84, 70, 56, '#1a2350'); bedSmall(c); nightstandSmall(c); },
    // 9 h : le téléphone sonne dans le lit, là où il l'a laissé cette nuit. Il le redresse d'une main, sans lever la tête
    // de l'oreiller, coupe la sonnerie du pouce et reste là, les yeux mi-clos, l'écran dans la figure.
    fg(c, h, t) { const u = (t % 4.2) / 4.2; const ring = u < 0.34; const up = easeInOut(clamp((u - 0.06) / 0.2, 0, 1)) * (1 - easeInOut(clamp((u - 0.9) / 0.1, 0, 1))); const tap = u > 0.3 && u < 0.4 ? Math.sin(((u - 0.3) / 0.1) * Math.PI) : 0;
      const hd = h.head(); const ph = [hd.x + lerp(27, 22, up) + (ring ? Math.sin(t * 70) * 0.9 : 0), hd.y + lerp(19, 9, up)]; const rot = lerp(Math.PI / 2, 0.16, up);
      h.cur.arms = 1; h.grab('b', ph[0] + 2, ph[1] + lerp(3, 10, up), 1); h.setHand('b', 'hold'); h.closeT = lerp(1, 0.5, up); h.lookX = 0.5 * up;
      h.draw(c, () => blanketSmall(c)); heldPhone(c, ph[0], ph[1], rot, true, tap);
      if (ring) stroke(c, `M${N(ph[0] - 12)} ${N(ph[1] - 12)} q-3 4 0 8 M${N(ph[0] + 12)} ${N(ph[1] - 12)} q3 4 0 8`, { w: 0.9, a: 0.6, double: false }); },
  },
  miroir: {
    bg(c) { let tl = ''; for (let i = 0; i < 6; i++) tl += `M${-150 + i * 50} -104 L${-150 + i * 50} ${FLOOR} `; stroke(c, tl + 'M-150 -30 L150 -30', { w: 0.7, a: 0.15, double: false });
      const mir = 'M24 -88 L112 -88 L112 -10 L24 -10 Z'; fill(c, mir, '#20295a', 1, 92, 0.2);
      c.save(); c.beginPath(); c.rect(24, -88, 88, 78); c.clip(); c.save(); c.translate(70, -36); c.scale(-0.62, 0.62); ink.local = 0.62; drawHead(c, 0, 0, 0.04, { look: 0.25, open: 0.55, smile: -0.25, worry: 0.6, mood: 0, seed: 4 }); c.restore(); ink.local = 1;
      stroke(c, 'M34 -80 L50 -64 M40 -84 L60 -64', { w: 1, a: 0.25, double: false }); c.restore(); stroke(c, mir, { w: 1.4, seed: 92 });
      obj(c, 'M14 8 L138 8 L138 18 L14 18 Z', { w: 1.3, seed: 93, fill: '#2a2848' }); obj(c, 'M44 8 Q70 26 96 8', { w: 1.1, seed: 94 }); stroke(c, 'M70 8 L70 -4 L78 -4', { w: 1.2, seed: 95 });
      obj(c, 'M24 18 L128 18 L128 72 L24 72 Z', { w: 1.2, seed: 96 }); },
    fg(c, h, t) { const u = (t % 0.5) / 0.5; const hp = h.head(); h.grab('b', hp.x + 13 * h.s + Math.sin(u * TAU) * 3, hp.y + 12 * h.s, 1); h.closeT = 0.4;
      h.draw(c); const hb = h.hand('b'); stroke(c, `M${N(hb.x - 2)} ${N(hb.y + 2)} L${N(hb.x + 10)} ${N(hb.y - 3)}`, { w: 1.6, color: '#9ec4d8', double: false, halo: 0.4 }); },
  },
  cafe: {
    bg(c) { obj(c, 'M84 6 L150 6 L150 72 L84 72 Z M84 30 L150 30', { w: 1.2, seed: 97 }); obj(c, 'M98 -34 L132 -34 L132 6 L98 6 Z', { w: 1.2, seed: 98, fill: '#24223f' }); stroke(c, 'M104 -24 L124 -24 M115 -14 L115 -6', { w: 1, a: 0.6, double: false }); windowSmall(c, -10, -86, 60, 50, '#1e2858');
      obj(c, 'M-40 18 L70 18 L70 24 L-40 24 Z M-30 24 L-30 72 M60 24 L60 72', { w: 1.3, seed: 99, fill: '#2a2848' }); obj(c, 'M-76 48 L-38 48 L-38 53 L-76 53 Z M-72 53 L-72 72 M-42 53 L-42 72', { w: 1.2, seed: 100 }); },
    /* le café machinal : la même gorgée que plus tard (sip.js), mais pressée et sans rien goûter : il tend la main, prend
       l'anse, boit sans fermer les yeux, repose la tasse et la lâche ; et ça recommence, pareil. */
    fg(c, h, t) { const P = 7.2, u = t % P; const reach = smooth(0, 0.7, u) * (1 - smooth(6.3, 6.95, u)); const v = sipCurve(Math.max(0, (u - 0.7) * 1.2));
      const J = h.J; if (!J) { h.draw(c, () => mugSmall(c, MREST[0], MREST[1])); return; }
      const m0 = rot2(J.rot, h.look * 8 * 1.05, 12.5); const m = h.toWorld([J.hd[0] + m0[0], J.hd[1] + m0[1]]); const rest = { x: MREST[0] + MRIM[0], y: MREST[1] + MRIM[1] }; let W = { ...rest, rot: 0 };
      if (v.up > 0) { const lt = 1 - v.tip, k = h.s / 1.35; const lip = { x: m.x - (2.5 - lt * 7) * k, y: m.y + (5.8 + lt * 9) * k }; const q = { x: lip.x + 15 * k, y: lerp(rest.y, lip.y, 0.62) }; const a = clamp(v.up, 0, 1), w = 1 - a;
        W = { x: w * w * rest.x + 2 * w * a * q.x + a * a * lip.x, y: w * w * rest.y + 2 * w * a * q.y + a * a * lip.y, rot: -(0.46 * v.tip + 0.07 * Math.sin(a * Math.PI)) }; }
      const R = heroHold(h, W, { rim: MRIM, grip: MGRIP, a0: -0.85, flex: 0.6, prev: h.wr0, minReach: 16, w: reach }); h.wr0 = R.wr; h.armSplit = 'b';
      h.closeT = 0.25 + v.eyes * 0.15; /* les yeux mi-clos, jamais fermés : il ne goûte rien */
      const held = v.up > 0; h.draw(c, () => (held ? mugSmall(c, R.base.x, R.base.y, R.rot) : mugSmall(c, MREST[0], MREST[1]))); },
  },
  travail: {
    bg(c) { obj(c, 'M-40 18 L140 18 L140 24 L-40 24 Z M-30 24 L-30 72 M130 24 L130 72', { w: 1.3, seed: 102, fill: '#2a2848' });
      obj(c, 'M-76 48 L-38 48 L-38 53 L-76 53 Z M-72 53 L-72 72 M-42 53 L-42 72 M-76 48 L-80 6', { w: 1.2, seed: 103 }); obj(c, circ(110, -60, 16), { w: 1.3, seed: 101 }); },
    fg(c, h, t) { windowSmall(c, -120, -86, 70, 54, mixSky((t * 0.12) % 1)); const ca = t * 4;
      stroke(c, `M110 -60 L${N(110 + Math.cos(ca) * 12)} ${N(-60 + Math.sin(ca) * 12)} M110 -60 L${N(110 + Math.cos(ca / 12) * 8)} ${N(-60 + Math.sin(ca / 12) * 8)}`, { w: 1.2, double: false });
      obj(c, 'M-24 18 L46 18 L42 13 L-20 13 Z', { w: 1.1, seed: 104, fill: '#24223f' }); const scr = 'M-12 13 L-4 -36 L60 -36 L52 13 Z'; fill(c, scr, '#26326a', 1, 105, 0.2); stroke(c, scr, { w: 1.3, seed: 105 });
      let ln = ''; for (let i = 0; i < 5; i++) ln += `M${2 + i * 0.9} ${-26 + i * 8} l${30 + ((i * 13 + Math.floor(t * 3)) % 20)} 0 `; stroke(c, ln, { w: 0.8, color: '#bcd2ff', a: 0.6, double: false, halo: 0 });
      const k1 = Math.sin(t * 22) > 0 ? 1 : 0; h.grab('a', -16, 12 - k1 * 2, 1); h.grab('b', 0, 12 - (1 - k1) * 2, 1); h.lookX = 0.4; h.draw(c); },
  },
  repas: {
    bg(c) { stroke(c, 'M30 -104 L30 -60', { w: 1, a: 0.6, double: false }); obj(c, 'M16 -60 L44 -60 L50 -46 L10 -46 Z', { w: 1.2, seed: 106, fill: '#24223f' });
      obj(c, 'M-20 22 L84 22 L84 28 L-20 28 Z M30 28 L30 72 M14 72 L46 72', { w: 1.3, seed: 107, fill: '#2a2848' }); obj(c, 'M-68 48 L-30 48 L-30 53 L-68 53 Z M-64 53 L-64 72 M-34 53 L-34 72', { w: 1.2, seed: 108 });
      obj(c, 'M96 48 L132 48 L132 53 L96 53 Z M100 53 L100 72 M128 53 L128 72 M132 48 L136 2', { w: 1.2, seed: 109, a: 0.85 }); // la chaise vide, en face
      stroke(c, 'M-10 20 Q4 14 18 20 M-8 20 Q4 23 16 20', { w: 1.1, double: false }); stroke(c, 'M40 22 L40 8 L48 8 L48 22', { w: 1, double: false }); },
    fg(c, h, t) { const u = (t % 4) / 4; const lift = u < 0.3 ? easeInOut(u / 0.3) : u < 0.5 ? 1 : u < 0.8 ? 1 - easeInOut((u - 0.5) / 0.3) : 0; const hp = h.head();
      h.grab('b', lerp(-2, hp.x + 15 * h.s, lift), lerp(16, hp.y + 13 * h.s, lift), 1); h.mouth = lift > 0.85 ? 0.25 : 0; h.draw(c); const hb = h.hand('b');
      stroke(c, `M${N(hb.x)} ${N(hb.y)} L${N(hb.x + 8)} ${N(hb.y - 4)}`, { w: 1.2, color: '#c9c3d4', double: false, halo: 0.3 }); },
  },
  tel: {
    bg(c) { windowSmall(c, 40, -88, 64, 52, '#0b1030'); stroke(c, 'M86 -78 q6 6 0 12 q3 -6 0 -12', { w: 1, a: 0.7, double: false });
      obj(c, 'M-150 36 L60 36 Q66 36 66 42 L66 56 L-150 56 Z', { w: 1.2, seed: 110, fill: '#14122c' }); stroke(c, 'M58 56 L58 72', { w: 1.2, seed: 111 }); },
    // 23 h 58 : assis au bord du lit, le téléphone tenu de la même main, à hauteur de poitrine, la tête penchée dessus ;
    // l'autre main le soutient par-dessous, le pouce fait défiler
    fg(c, h, t) { const ch = h.chest(); const ph = [ch.x + 15, ch.y + 1]; const th = 0.5 + 0.5 * Math.sin(t * 2.6);
      h.cur.na = 0.36; h.cur.ht = 0.16; h.grab('b', ph[0] + 3, ph[1] + 10, 1); h.setHand('b', 'hold'); h.grab('a', ph[0] - 3, ph[1] + 12, 1); h.setHand('a', 'cup'); h.closeT = 0.35; h.lookX = 0.35;
      h.draw(c); heldPhone(c, ph[0], ph[1], 0.22, true, th); },
  },
  lit: {
    bg(c) { windowSmall(c, -30, -84, 70, 56, '#0a0e28'); stroke(c, 'M22 -74 q7 7 0 14 q4 -7 0 -14', { w: 1, a: 0.8, double: false }); bedSmall(c, true); nightstandSmall(c); },
    // 1 h 17 : l'écran vient de s'éteindre. Le téléphone est resté couché sur le drap, sous sa main ; lui, les yeux ouverts dans le noir.
    fg(c, h, t) { const hd = h.head(); const ph = [hd.x + 27, hd.y + 19]; h.cur.arms = 1; h.grab('b', ph[0] + 2, ph[1] + 3, 1); h.setHand('b', 'relax'); h.closeT = 0; h.lookX = 0.15 + Math.sin(t * 0.4) * 0.2;
      h.draw(c, () => blanketSmall(c)); phoneSmall(c, ph[0], ph[1], Math.PI / 2, false); },
  },
};
function sceneBG(c, type) {
  fill(c, BG, type === 'tel' || type === 'lit' ? '#0d0f2a' : '#16183e', 1, 90, 0.5); fill(c, `M-150 ${FLOOR} L150 ${FLOOR} L150 104 L-150 104 Z`, '#101232', 1, 91, 0.3); stroke(c, `M-150 ${FLOOR} L150 ${FLOOR}`, { w: 1.1, a: 0.6, double: false });
  SCENE[type].bg(c);
}
function circ(x, y, r, n = 18) { let d = ''; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; d += (i ? 'L' : 'M') + N(x + Math.cos(a) * r) + ' ' + N(y + Math.sin(a) * r) + ' '; } return d + 'Z'; }
function mixSky(u) { const k = 0.5 - 0.5 * Math.cos(u * TAU); const r = Math.round(lerp(12, 70, k)), g = Math.round(lerp(16, 90, k)), b = Math.round(lerp(48, 140, k)); return `rgb(${r},${g},${b})`; }
export class Autopilot {
  constructor(dir) {
    this.dir = dir; this.scroll = 0; this.v = 0; this.idx = 0; this.auto = 0; this.autoV = 0; this.touch = false; this.ended = false; this.pool = [];
    this.H = {}; for (const k of CARDS) { const d = SCN[k]; const h = new Hero({ x: d.x, y: d.y, s: 0.6, pose: d.pose }); Object.assign(h, { hunchK: 1, smileX: -0.2, worryX: 0.4 }); d.setup?.(h); this.H[k] = h; }
  }
  async enter() {
    camSet(200, 430, 1); audio.loop('rain', false); audio.loop('room', true, 0.4);
    this.hint = { kind: 'drag', x: 200, y: 620, x2: 200, y2: 380, label: 'Fais défiler', delay: 2, ly: 565, any: true };
    await until(() => this.idx >= CARDS.length || G.t - this.t0 > 26); this.t0b = G.t;
    // le fil se met à défiler tout seul
    this.auto = 1; this.hint = null;
    await until(() => this.autoV > 3000 && G.t - this.t0b > 12);
    this.ended = true; G.fadeT = 1; audio.loop('room', false, 0.05); audio.stopMusic(0.1);
    await sleep(2.4); this.dir.next();
  }
  update(dt) {
    if (!this.t0) this.t0 = G.t;
    if (this.auto) { this.autoV = Math.min(3400, this.autoV + dt * (40 + this.autoV * 0.22)); this.scroll += this.autoV * dt; }
    else if (!this.touch) { this.scroll += this.v * dt; this.v *= Math.exp(-dt * 2.6); if (this.scroll < 0) { this.scroll = lerp(this.scroll, 0, 1 - Math.exp(-dt * 10)); this.v = 0; }
      else if (Math.abs(this.v) < 60) { const tgt = Math.round(this.scroll / GAP) * GAP + (this.hint ? (G.nudge || 0) * 26 * Math.max(0, Math.sin(G.t * 1.9)) ** 3 : 0); this.scroll = lerp(this.scroll, tgt, 1 - Math.exp(-dt * 4)); } } // les pages se calent doucement ; si on hésite, la suivante pointe le bout de son nez
    const idx = Math.round(this.scroll / GAP); if (idx > this.idx) { this.idx = idx; this.tick(CARDS[idx % CARDS.length]); }
    const first = Math.floor((this.scroll - 600) / GAP), last = Math.ceil((this.scroll + 600) / GAP); const seen = new Set(); for (let i = Math.max(0, first); i <= last; i++) seen.add(CARDS[i % CARDS.length]);
    for (const k of seen) this.H[k].update(dt);
  }
  tick(type) {
    if (this.ended) return; const v = this.autoV; const fast = v > 1400;
    audio.thock(fast ? 260 : 220, fast ? 0.1 : 0.16); if (!fast || this.idx % 2 === 0) audio.note(7, { kind: 'glass', vel: 0.1 }); // toujours la même note
    if (v < 2200) { // le petit bruit de chaque moment, identique tous les jours
      if (type === 'reveil') audio.buzz(0.35); if (type === 'miroir') audio.hiss({ f: 1400, q: 0.6, a: 0.05, atk: 0.05, dec: 0.4 }); if (type === 'cafe') audio.clink(12);
      if (type === 'travail') for (let i = 0; i < 5; i++) audio.hiss({ f: 3800, q: 4, a: 0.04, dec: 0.012, delay: i * 0.07 }); if (type === 'repas') audio.thock(420, 0.06);
      if (type === 'tel') audio.hiss({ f: 6000, q: 3, a: 0.03, dec: 0.01 }); if (type === 'lit') audio.hiss({ f: 500, q: 0.6, a: 0.05, atk: 0.3, dec: 0.8, type: 'lowpass' }); }
    if (this.idx % 7 === 0 && v < 2000) haptic('tick');
  }
  down(p) { if (this.auto) return; this.touch = true; this.v = 0; }
  move(p) { if (this.auto || !this.touch) return; this.scroll -= p.dy; this.scroll = Math.max(-80, this.scroll); }
  up(p) { if (this.auto) return; this.touch = false; this.v = clamp(-p.vy, -2400, 2400); }
  /** Chaque type de vignette a sa toile, redessinée au rythme du trait (8 images/s, comme l'encre qui frémit) :
   *  un petit film image par image. Le décor est mis en cache sur trois variantes de frémissement. */
  canvasFor(k, key) { const cw = Math.ceil(CW * k), ch = Math.ceil(CH * k); let c = this.pool[key]; if (!c) { c = this.pool[key] = document.createElement('canvas'); c.f = -1; }
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; c.f = -1; } return c; }
  card(type) {
    const k = Math.min(G.dpr, 2) * G.scale; const c = this.canvasFor(k, type); if (c.f === ink.frame && c.k === k) return c; c.f = ink.frame; c.k = k;
    const v = ink.frame % 3; const bk = this.canvasFor(k, type + ':' + v); const prev = ink.scale, pf = ink.frame; ink.scale = G.scale;
    if (bk.f !== v || bk.k !== k) { bk.f = v; bk.k = k; const g = bk.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bk.width, bk.height); g.setTransform(k, 0, 0, k, (CW / 2) * k, (CH / 2) * k);
      ink.frame = v * 5; g.save(); g.beginPath(); g.rect(-150, -104, 300, 208); g.clip(); sceneBG(g, type); g.restore(); ink.frame = pf; }
    const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(bk, 0, 0); g.setTransform(k, 0, 0, k, (CW / 2) * k, (CH / 2) * k);
    g.save(); g.beginPath(); g.rect(-150, -104, 300, 208); g.clip(); SCENE[type].fg(g, this.H[type], G.t); g.restore(); stroke(g, BG, { w: 1.3, a: 0.7, seed: CARDS.indexOf(type) });
    ink.scale = prev; return c;
  }
  draw(ctx) {
    const blur = clamp((this.autoV - 600) / 2400, 0, 1); const first = Math.floor((this.scroll - 600) / GAP), last = Math.ceil((this.scroll + 600) / GAP);
    for (let i = Math.max(0, first); i <= last; i++) {
      const y = 430 + i * GAP - this.scroll; const a = 1 - blur * 0.45; const img = this.card(CARDS[i % CARDS.length]);
      if (blur > 0.05) { ctx.globalAlpha = 0.2 * blur; for (const o of [-36, -18, 18, 36]) ctx.drawImage(img, 200 - CW / 2, y - CH / 2 + o * blur, CW, CH); }
      ctx.globalAlpha = a; ctx.drawImage(img, 200 - CW / 2, y - CH / 2, CW, CH); ctx.globalAlpha = 1;
      handText(ctx, HOURS[i % CARDS.length], 52, y + 128, { size: 16, font: 'Caveat', color: INK, a: a * 0.6, seed: i });
      if (i % CARDS.length === 0) { const day = DAYS[Math.floor(i / CARDS.length) % 7]; handText(ctx, day, 50, y - 120, { size: 26, font: 'Caveat', color: INK, a: 0.9 - blur * 0.4, seed: i * 3 }); }
    }
  }
  light(ctx) {
    const first = Math.floor((this.scroll - 600) / GAP), last = Math.ceil((this.scroll + 600) / GAP); const a = 1 - clamp((this.autoV - 600) / 2400, 0, 1) * 0.5;
    for (let i = Math.max(0, first); i <= last; i++) { const y = 430 + i * GAP - this.scroll; const type = CARDS[i % CARDS.length];
      if (type === 'travail') glow(ctx, 248, y - 14, 80, 215, 0.14 * a); if (type === 'tel') { const h = this.H.tel.head(); glow(ctx, 200 + h.x + 12, y + h.y + 12, 50, 210, 0.22 * a); }
      if (type === 'reveil') { const h = this.H.reveil.head(); glow(ctx, 200 + h.x + 22, y + h.y + 10, 40, 210, 0.16 * a); } if (type === 'repas') glow(ctx, 230, y - 40, 70, 40, 0.1 * a); }
  }
}
