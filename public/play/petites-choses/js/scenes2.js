// Chapitre deux — Ce qu’on garde (la boîte à souvenirs). Le carton (scotch, rabats), la boîte « trésor », l'enveloppe, la lettre
// pliée en trois, et le moment où tout s'arrête : « j'espère que t'es heureux, parce que moi oui !! ».
import { G, SAVE, sleep, until, camTo, camSet, colorOn, warmTo, view } from './engine.js';
import { stroke, fill, blob, handText, INK, NIGHT, PAPER, ink } from './ink.js';
import { glow, burst, chestLight, hsl, Filament, ribbon , rainbowBloom, Motes, reflect } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp, hush } from './ui.js';
import { Hero } from './hero.js';
import { drawSticker } from './sticker.js';
import { Song } from './song.js';
import { obj, wash, label, floor, hatch } from './draw.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, noise2 } from './util.js';

const N = (v) => +v.toFixed(1);
/** « Lettre triste » : le morceau qui monte quand il lit la lettre et comprend qu'il est triste. */
const sadSong = new Song('lettre-triste', { level: 0.36, verb: 0.12 });
/** La pièce du déménagement : une ampoule nue au bout de son fil, un sol où sa lumière fait une flaque chaude. */
const BULB = { x: 150, y: 372 };
function room(ctx) {
  const fl = ctx.createLinearGradient(0, 654, 0, 820); fl.addColorStop(0, 'rgba(38,34,82,0.6)'); fl.addColorStop(1, 'rgba(38,34,82,0)'); ctx.fillStyle = fl; ctx.fillRect(-100, 654, 600, 170);
  const sw = Math.sin(G.t * 0.5) * 2; stroke(ctx, `M${BULB.x} 0 Q${BULB.x + sw * 0.5} 200 ${N(BULB.x + sw)} ${BULB.y - 14}`, { w: 1, a: 0.6, double: false, halo: 0.3 });
  obj(ctx, `M${N(BULB.x + sw - 4)} ${BULB.y - 15} L${N(BULB.x + sw + 4)} ${BULB.y - 15} L${N(BULB.x + sw + 4)} ${BULB.y - 8} L${N(BULB.x + sw - 4)} ${BULB.y - 8} Z`, { w: 1.1, seed: 68, fill: '#3b3456' });
  const b = blob(BULB.x + sw, BULB.y, 8, 9.5, 3, 0.05); fill(ctx, [b], '#f6dfae', 1, 69, 0.3); stroke(ctx, [b], { w: 1.2, double: false });
}
/** La poussière qui danse sous l'ampoule nue. */
const bulbMotes = () => new Motes([BULB.x - 6, BULB.y + 8, BULB.x + 6, BULB.y + 8, BULB.x + 150, 660, BULB.x - 130, 660], 38, { hue: 40, a: 0.8 });
function roomLight(ctx) {
  const k = 0.9 + 0.1 * Math.sin(G.t * 2.3) * Math.sin(G.t * 0.7); const x = BULB.x + Math.sin(G.t * 0.5) * 2;
  glow(ctx, x, BULB.y, 24, 44, 0.55 * k); glow(ctx, x, BULB.y + 30, 230, 38, 0.11 * k); reflect(ctx, x, 662, 34, 70, 0.16 * k, 40);
  ctx.save(); ctx.translate(x + 30, 664); ctx.scale(1, 0.2); glow(ctx, 0, 0, 240, 36, 0.2 * k); ctx.restore();
}
/** Cartons empilés du fond (jamais ouverts). */
function cartons(ctx) {
  obj(ctx, 'M262 660 L262 548 L384 548 L384 660 Z M262 548 L276 520 L398 520 L384 548 M384 660 L398 632 L398 520', { w: 1.3, seed: 70, fill: '#2d2647' });
  stroke(ctx, 'M318 548 L318 590 M331 520 L318 548', { w: 1, a: 0.5 }); handText(ctx, 'cuisine', 290, 625, { size: 17, font: 'Caveat', color: INK, a: 0.7, seed: 2 });
  obj(ctx, 'M282 520 L282 440 L372 440 L372 520 Z M282 440 L294 420 L384 420 L372 440 M372 520 L384 500 L384 420', { w: 1.3, seed: 71, fill: '#2b2445' });
  handText(ctx, 'livres', 300, 490, { size: 17, font: 'Caveat', color: INK, a: 0.7, seed: 5 });
}

// ---------- Le carton « souvenirs » ----------
const TOP = { fl: [140, 560], fr: [300, 560], bl: [152, 500], br: [288, 500] }; const CX = 220;
/* l'aide des rabats montre celui qui reste fermé ; le geste montré suffit à l'ouvrir */
const FLAPHINT = { L: { kind: 'drag', x: 196, y: 530, x2: 140, y2: 505, label: 'Ouvre le carton', key: 'flapL', ly: 482 }, R: { kind: 'drag', x: 244, y: 530, x2: 300, y2: 505, label: 'Ouvre l’autre côté', key: 'flapR', ly: 482 } };
export class Carton {
  constructor(dir) {
    this.dir = dir; this.step = 'look'; this.bins = new Array(12).fill(0); this.flap = { L: { th: 0, v: 0, T: 0 }, R: { th: 0, v: 0, T: 0 } }; this.lid = 0; this.lidPop = 0; this.lidV = { x: 0, y: 0, r: 0 };
    this.hero = new Hero({ x: 66, y: 650, s: 1.2, pose: 'hug' }); this.hero.legsUnder = true; this.hero.setHand('a', 'hold'); this.hero.setHand('b', 'relax');
    this.motes = bulbMotes();
  }
  async enter() {
    camSet(190, 560, 1.3); audio.loop('room', true, 0.5); this.noCarnet = true;
    await card('Chapitre deux', 'Ce qu’on garde', 1.8);
    await sleep(0.5); this.hero.lookX = 0.2; await say('Trois mois que j’ai emménagé.', { hold: 2.6 });
    await say('Je les ai même pas ouverts.', { hold: 2.4 });
    camTo(220, 560, 2.1, 1.1); await sleep(0.8); this.step = 'tape';
    this.hint = { kind: 'drag', x: CX, y: 500, x2: CX, y2: 594, label: 'Coupe le scotch', key: 'tape', ly: 482 };
    await until(() => this.bins.every((b) => b));
    audio.hiss({ f: 2400, q: 1, a: 0.12, dec: 0.15 }); haptic('soft'); this.step = 'flaps'; this.hint = FLAPHINT.L; await sleep(0.4);
    await until(() => this.flap.L.T > 2 && this.flap.R.T > 2 && this.flap.L.th > 2.4 && this.flap.R.th > 2.4);
    this.hint = null; this.step = 'open'; audio.cardboard(0.2); await sleep(0.5); this.step = 'lid'; camTo(220, 540, 2.3, 1.4);
    this.hint = { kind: 'drag', x: CX, y: 532, x2: CX, y2: 444, label: 'Soulève-la', key: 'lid', ly: 430 };
    await until(() => this.lidPop > 0); this.hint = null;
    await sleep(1.8); this.dir.next();
  }
  update(dt) {
    this.hero.update(dt);
    if (this.step === 'flaps' && !(this.flap.L.T > 2 && this.flap.R.T > 2)) { const k = this.flap.L.T > 2 ? 'R' : 'L'; if (this.hint !== FLAPHINT[k]) this.hint = FLAPHINT[k]; }
    for (const k of ['L', 'R']) { const f = this.flap[k]; if (f.drag) continue; const a = (f.T - f.th) * 60 - f.v * 7; f.v += a * dt; f.th += f.v * dt; if (f.th > 2.9) { f.th = 2.9; if (f.v > 1) { audio.cardboard(0.12); haptic('tick'); } f.v *= -0.3; } if (f.th < 0) { f.th = 0; if (f.v < -1) audio.thock(110, 0.1); f.v *= -0.25; } }
    if (this.lidPop) { this.lidV.y += 900 * dt; this.lidOff = { x: (this.lidOff?.x || 0) + this.lidV.x * dt, y: (this.lidOff?.y || 0) + this.lidV.y * dt, r: (this.lidOff?.r || 0) + this.lidV.r * dt }; }
    else if (!this.lidDrag) this.lid = lerp(this.lid, 0, 1 - Math.exp(-dt * 12));
    // invitations : un reflet glisse le long du scotch ; les rabats, gonflés, se soulèvent un peu ; la boîte laisse filtrer sa lumière
    const nu = G.touching ? 0 : G.nudge || 0;
    if (nu > 0.02) { this.nT = (this.nT || 0) - dt;
      if (this.step === 'tape') { const u = (G.t * 0.45) % 1; if (Math.random() < dt * 30 * nu) G.P.add(CX + rand(-2, 2), 500 + u * 92, 0, rand(-4, 4), { h: 44, life: 0.6, s: 1.6, drag: 3, grav: 0, tur: 2, a: 0.7 * nu }); }
      if (this.step === 'flaps' && this.nT <= 0) { this.nT = 2.6 - nu; for (const k of ['L', 'R']) if (this.flap[k].T < 2 && !this.flap[k].drag) this.flap[k].v += 2.2 * nu; audio.cardboard(0.04 * nu); }
      if (this.step === 'lid' && !this.lidPop && !this.lidDrag) this.lid = Math.max(this.lid, nu * 5 * Math.max(0, Math.sin(G.t * 1.8)) ** 2);
    }
  }
  tapeAt(p) { // paramètre le long du scotch (0..1) si le doigt est dessus
    if (Math.abs(p.x - CX) > 30) return -1; if (p.y < 470 || p.y > 628) return -1; return clamp((p.y - 500) / 92, 0, 0.999);
  }
  down(p) {
    this.last = p;
    if (this.step === 'flaps') { if (p.y > 470 && p.y < 575 && p.x > 120 && p.x < 320) { const k = p.x < CX ? 'L' : 'R'; const f = this.flap[k]; f.drag = { x0: p.x, y0: p.y, th0: f.th }; audio.paper(0.08); } }
    if (this.step === 'lid' && !this.lidPop && dist(p.x, p.y, CX, 530) < 84) { this.lidDrag = { y0: p.y }; audio.hiss({ f: 1200, q: 3, a: 0.05, dec: 0.05 }); }
  }
  move(p) {
    if (this.step === 'tape') { const u = this.tapeAt(p); const sp = Math.hypot(p.dx, p.dy) / Math.max(G.dt, 0.008) / 500;
      if (u >= 0) { const i = Math.floor(u * 12); const prev = this.last ? this.tapeAt(this.last) : -1; const j = prev >= 0 ? Math.floor(prev * 12) : i;
        for (let b = Math.min(i, j); b <= Math.max(i, j); b++) if (!this.bins[b]) { this.bins[b] = 1; haptic('tick'); burst(G.P, CX + rand(-3, 3), 500 + (b + 0.5) * 92 / 12, { n: 2, speed: 30, hues: [40], life: 0.5, k: 1, s: 1.4, grav: 60, tur: 0 }); }
        audio.tape(sp); } }
    if (this.step === 'flaps') for (const k of ['L', 'R']) { const f = this.flap[k]; if (!f.drag) continue; const out = k === 'L' ? -1 : 1;
      const th = clamp(f.drag.th0 + ((p.x - f.drag.x0) * out) / 80 * 1.5 + (f.drag.y0 - p.y) / 90 * 0.8, 0, 2.9); f.v = (th - f.th) / Math.max(G.dt, 0.008); f.th = th; audio.rustle(Math.abs(f.v) * 0.12); }
    if (this.lidDrag) { const pull = Math.max(0, this.lidDrag.y0 - p.y); this.lid = pull < 50 ? pull * 0.45 : 22.5 + (pull - 50) * 0.8; if (pull > 30 && Math.random() < 0.3) audio.hiss({ f: 900, q: 5, a: 0.03, dec: 0.03 }); if (pull > 72) this.pop(); }
    this.last = p;
  }
  up(p) {
    for (const k of ['L', 'R']) { const f = this.flap[k]; if (!f.drag) continue; f.drag = null; f.T = f.th > 0.9 ? 2.9 : 0; if (f.T) f.v = Math.max(f.v, 3); audio.cardboard(0.1); }
    this.lidDrag = null; this.last = null;
  }
  pop() {
    if (this.lidPop) return; this.lidPop = 1; this.lidDrag = null; this.lidV = { x: 140, y: -420, r: 1.6 }; audio.thock(160, 0.3); audio.hiss({ f: 1800, q: 0.8, a: 0.14, dec: 0.18 }); haptic('soft');
    burst(G.P, CX, 528, { n: 36, speed: 70, hues: [42, 36, 48], life: 2.8, k: 3, s: 2.4, drag: 1.4, grav: -8, tur: 16 });
    audio.startMusic(); audio.arp([5, 7, 9], { kind: 'keys', vel: 0.22, gap: 0.2 }); warmTo(0.05);
  }
  draw(ctx) {
    room(ctx); floor(ctx, 660, 0.5); cartons(ctx); this.hero.draw(ctx);
    const { fl, fr, bl, br } = TOP;
    // corps du carton
    obj(ctx, `M${fl} L${fr} L300 660 L140 660 Z`.replace(/,/g, ' '), { w: 1.6, seed: 72, fill: '#2d2647' });
    handText(ctx, 'souvenirs', 166, 626, { size: 24, font: 'Caveat', color: INK, a: 0.9, seed: 9, jitter: 0.6 });
    const open = this.flap.L.th > 0.05 || this.flap.R.th > 0.05;
    fill(ctx, `M${fl} L${bl} L${br} L${fr} Z`.replace(/,/g, ' '), open ? '#050a1c' : NIGHT); stroke(ctx, `M${fl} L${bl} L${br} L${fr}`.replace(/,/g, ' '), { w: 1.4, seed: 73 });
    if (open) this.drawTin(ctx);
    // rabats
    for (const k of ['L', 'R']) {
      const th = this.flap[k].th; const hf = k === 'L' ? fl : fr, hb = k === 'L' ? bl : br; const c = Math.cos(th), s = Math.sin(th);
      const ifx = hf[0] + (CX - hf[0]) * c, ibx = hb[0] + (CX - hb[0]) * c; const ify = 560 - s * 66, iby = 500 - s * 60;
      const d = `M${hf[0]} ${hf[1]} L${hb[0]} ${hb[1]} L${N(ibx)} ${N(iby)} L${N(ifx)} ${N(ify)} Z`; obj(ctx, d, { w: 1.4, seed: k === 'L' ? 74 : 75 });
      if (th > Math.PI / 2) hatch(ctx, (hf[0] + ifx) / 2, (hf[1] + ify) / 2 - 8, (hb[0] + ibx) / 2, (hb[1] + iby) / 2 + 4, 4, { len: 5, a: 0.35 });
      if (th < 0.4) this.drawTape(ctx, k);
    }
    if (this.flap.L.th < 0.4 || this.flap.R.th < 0.4) this.drawTapeFront(ctx);
  }
  drawTape(ctx, side) { // moitié de bande sur le dessus, coupée par segments
    for (let b = 0; b < 9; b++) { const y0 = 500 + (b * 92) / 12, y1 = 500 + ((b + 1) * 92) / 12; if (y1 > 560.5) break; const cut = this.bins[b]; const g = cut ? 2.2 : 0;
      const x = side === 'L' ? CX - 7 - g : CX + g; ctx.globalAlpha = 0.16; ctx.fillStyle = INK; ctx.fillRect(x, y0, 7, y1 - y0); ctx.globalAlpha = 1; }
    stroke(ctx, side === 'L' ? `M${CX - 7} 500 L${CX - 7} 560` : `M${CX + 7} 500 L${CX + 7} 560`, { w: 1, a: 0.7, double: false });
  }
  drawTapeFront(ctx) {
    for (let b = 0; b < 12; b++) { const y0 = 500 + (b * 92) / 12, y1 = 500 + ((b + 1) * 92) / 12; if (y0 < 559.5) continue; const g = this.bins[b] ? 2.2 : 0; ctx.globalAlpha = 0.16; ctx.fillStyle = INK; ctx.fillRect(CX - 7 - g, y0, 7, y1 - y0); ctx.fillRect(CX + g, y0, 7, y1 - y0); ctx.globalAlpha = 1; }
    stroke(ctx, `M${CX - 7} 560 L${CX - 7} 592 L${CX + 7} 592 L${CX + 7} 560`, { w: 1, a: 0.7, double: false });
    let zz = ''; this.bins.forEach((c, b) => { if (!c) return; const y = 500 + (b * 92) / 12; zz += `M${CX} ${N(y)} l2 2 l-2 2 l2 2 l-2 2 `; }); if (zz) stroke(ctx, zz, { w: 0.8, a: 0.8, double: false });
  }
  drawTin(ctx) {
    const o = this.lidOff || { x: 0, y: 0, r: 0 }; const ly = -this.lid;
    stroke(ctx, 'M164 552 L174 510 L266 510 L276 552 Z', { w: 1.1, a: 0.5 });
    ctx.save(); ctx.translate(CX + o.x, 531 + ly + o.y); ctx.rotate(o.r);
    const d = 'M-56 21 L-46 -21 L46 -21 L56 21 Z'; obj(ctx, d, { w: 1.5, seed: 76 }); if (this.lid > 2 || this.lidPop) stroke(ctx, 'M-56 21 L-56 27 L56 27 L56 21', { w: 1.2 });
    handText(ctx, 'trésor', -24, 8, { size: 17, font: 'Schoolbell', color: INK, a: 0.95, seed: 3, jitter: 1.4 });
    stroke(ctx, 'M30 -10 l2.5 5 l5.5 .6 l-4 3.6 l1.2 5.4 l-5 -3 l-5 3 l1.2 -5.4 l-4 -3.6 l5.5 -.6 z', { w: 1, a: 0.9 });
    ctx.restore();
  }
  light(ctx) { roomLight(ctx); if (this.lid > 3 && !this.lidPop) glow(ctx, CX, 548, 30 + this.lid, 42, Math.min(0.5, this.lid / 50)); if (this.lidPop) glow(ctx, CX, 540, 70, 42, 0.3); }
}

// ---------- La boîte « trésor », vue de dessus ----------
/** Le mouton en peluche : une toison de petites boucles crème, une tête douce aux oreilles tombantes. */
export function sheep(ctx, x, y, sx, sy, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); const wool = '#efdcc0', face = '#f6e6d2', line = '#a07a5c';
  const legs = [[-30, 34], [-8, 40], [18, 40], [38, 32]].map(([lx, ly]) => blob(lx, ly + 4, 8, 9, lx, 0.05, 14));
  const puffs = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; puffs.push(blob(Math.cos(a) * 46, Math.sin(a) * 30, 17, 15, k, 0.08, 14)); } puffs.push(blob(0, 0, 50, 34, 9, 0.05, 20));
  const head = blob(-64, -4, 19, 22, 3, 0.04, 20); const ears = [blob(-84, -10, 9, 14, 5, 0.05, 14), blob(-44, -12, 9, 14, 6, 0.05, 14)];
  for (const q of [...legs, ...puffs, ...ears, head]) stroke(ctx, [q], { w: 3.6, double: false, halo: 1.3 });
  for (const q of legs) fill(ctx, [q], '#d7c0a8', 1, 2, 0.4);
  for (const q of puffs) fill(ctx, [q], wool, 1, 3, 0.35);
  let d = ''; for (let i = 0; i < 9; i++) { const cx = -30 + (i % 5) * 15 + (i > 4 ? 8 : 0), cy = -12 + (i > 4 ? 16 : 0); d += `M${cx - 4} ${cy + 1} q1 -5 5 -4 q4 1 2 5 `; } stroke(ctx, d, { w: 1, color: line, a: 0.45, double: false, halo: 0 });
  for (const q of ears) fill(ctx, [q], '#e8c8b4', 1, 4, 0.4);
  fill(ctx, [head], face, 1, 5, 0.35); stroke(ctx, [head], { w: 0.9, color: line, a: 0.4, double: false, halo: 0 });
  const tuft = []; for (const [cx, cy, r] of [[-72, -24, 7], [-64, -28, 8], [-55, -24, 7]]) tuft.push(blob(cx, cy, r, r * 0.8, cx, 0.08, 12)); for (const q of tuft) fill(ctx, [q], wool, 1, 6, 0.3);
  ctx.fillStyle = '#3a2830'; for (const ex of [-71, -57]) { ctx.beginPath(); ctx.ellipse(ex, -3, 1.8, 2.3, 0, 0, TAU); ctx.fill(); }
  stroke(ctx, 'M-67 8 q3 3 6 0', { w: 1.2, color: '#7a4a48', double: false, halo: 0 });
  for (const bx of [-76, -52]) { const gr = ctx.createRadialGradient(bx, 5, 0, bx, 5, 6); gr.addColorStop(0, 'rgba(240,140,140,0.4)'); gr.addColorStop(1, 'rgba(240,140,140,0)'); ctx.fillStyle = gr; ctx.fillRect(bx - 6, -1, 12, 12); }
  ctx.restore();
}
function envelopeFront(ctx, x, y, rot, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ink.local = s;
  obj(ctx, 'M-112 -70 L112 -70 L112 70 L-112 70 Z', { w: 1.6, seed: 90, wash: 'or', wa: 0.12 });
  stroke(ctx, 'M-112 -70 L0 6 L112 -70', { w: 0.9, a: 0.35, double: false });
  handText(ctx, 'Pour moi', -64, 22, { size: 21, font: 'Schoolbell', color: INK, seed: 2, jitter: 1.3 }); handText(ctx, 'du futur', -38, 48, { size: 21, font: 'Schoolbell', color: INK, seed: 7, jitter: 1.3 });
  stroke(ctx, 'M64 28 c-6 -9 -16 -2 -9 6 l9 8 l9 -8 c7 -8 -3 -15 -9 -6 z', { w: 1.3 });
  ctx.restore(); ink.local = 1;
}
/** Dos de l'enveloppe (rabat fermé, cœur), le même que dans la scène de la lettre. */
function envelopeBack(ctx, x, y, rot, sx, sy) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sx, sy); ink.local = Math.max(0.3, sy);
  obj(ctx, 'M-112 -70 L112 -70 L112 70 L-112 70 Z', { w: 1.6, seed: 90 });
  stroke(ctx, 'M-112 -60 L0 13 L112 -60 M-112 70 L-22 6 M112 70 L22 6', { w: 1.1, seed: 91 }); obj(ctx, 'M-112 -70 L0 12 L112 -70 Z', { w: 1.3, seed: 92, fill: '#0c1432' });
  const r = blob(0, 2, 9, 8, 3, 0.05); obj(ctx, [r], { w: 1.1 }); stroke(ctx, 'M-3 0 c-2 -3 -6 -1 -3 2 l3 3 l3 -3 c3 -3 -1 -5 -3 -2 z', { w: 0.9, double: false });
  ctx.restore(); ink.local = 1;
}
/** Le carton de souvenirs vu de dessus. Chaque objet répond quand on le touche (un petit mot écrit à la main) ;
 *  l'enveloppe appelle doucement. On la prend (toucher ou glisser vers le haut) : elle vient vers nous, on lit
 *  « Pour moi du futur », on la retourne — et la scène suivante commence exactement là. */
const MEMO = [
  { x: 122, y: 300, r: 70, t: 'mon mouton', dy: -66 },
  { x: 280, y: 286, r: 70, t: 'mes gommettes préférées', dy: -64 },
  { x: 112, y: 640, r: 64, t: 'un carnet tout vide', dy: -58 },
  { x: 310, y: 640, r: 30, t: 'un caillou tout lisse', dy: 34 },
  { x: 270, y: 600, r: 22, t: 'ma plus belle bille', dy: -24 },
];
export class Tresor {
  constructor(dir) {
    this.dir = dir; this.env = { x: 200, y: 500, r: -0.04, s: 1, held: null }; this.sh = { sx: 1, sy: 1, vx: 0, vy: 0 }; this.book = 0; this.glint = 0; this.memo = []; this.take = 0; this.flip = 0; this.focus = 0;
  }
  async enter() {
    camSet(200, 450, 1.05); camTo(200, 440, 1, 0.3); this.noCarnet = true; audio.paper(0.1);
    this.hint = { kind: 'drag', x: 200, y: 520, x2: 200, y2: 330, label: 'Prends l’enveloppe', key: 'env', ly: 594, explore: true };
    await sleep(1); if (!this.taken) await say('Mes affaires d’enfant…', { hold: 2.2 });
    await until(() => this.taken); this.hint = null;
    // elle vient vers nous…
    const e = this.env; const from = { x: e.x, y: e.y, r: e.r, s: e.s }; audio.paper(0.16); haptic('soft');
    let t0 = G.t; await until(() => { const k = easeInOut((G.t - t0) / 0.9); this.take = k; this.focus = k; e.x = lerp(from.x, 200, k); e.y = lerp(from.y, 470, k); e.r = lerp(from.r, 0, k); e.s = lerp(from.s, 1.34, k); return k >= 1; });
    await say('Pour moi du futur.', { hold: 2.2 }); await sleep(0.3);
    // …on la retourne
    audio.paper(0.14); audio.hiss({ f: 1600, f2: 4200, q: 0.7, a: 0.05, dec: 0.2 }); t0 = G.t;
    await until(() => { const k = easeInOut((G.t - t0) / 0.8); this.flip = k; e.y = lerp(470, 520, k); return k >= 1; });
    audio.thock(170, 0.08); await sleep(0.5); this.dir.next();
  }
  update(dt) {
    const s = this.sh; s.vx += ((1 - s.sx) * 220 - s.vx * 9) * dt; s.vy += ((1 - s.sy) * 220 - s.vy * 9) * dt; s.sx += s.vx * dt; s.sy += s.vy * dt;
    const e = this.env; if (!e.held && !this.taken) { const wig = Math.max(0, Math.sin(G.t * 1.3)) ** 12 * 0.03 * Math.sin(G.t * 30); // un petit frémissement de temps en temps
      e.x = lerp(e.x, 200, 1 - Math.exp(-dt * 5)); const nu = this.hint ? (G.nudge || 0) * Math.max(0, Math.sin(G.t * 1.5)) ** 2 : 0; // si on hésite, elle se soulève un peu, comme si elle voulait qu'on la prenne
      e.y = lerp(e.y, 500 - nu * 14, 1 - Math.exp(-dt * 5)); e.r = lerp(e.r, -0.04 + wig * (1 + (G.nudge || 0) * 2) + nu * 0.03, 1 - Math.exp(-dt * 8)); e.s = lerp(e.s, 1, 1 - Math.exp(-dt * 6)); }
    this.book = Math.max(0, this.book - dt * 2.5); this.glint = Math.max(0, this.glint - dt * 1.5); this.memo = this.memo.filter((m) => G.t - m.t0 < 2.6);
  }
  say(i) { const m = MEMO[i]; this.memo = this.memo.filter((q) => q.i !== i); this.memo.push({ i, t0: G.t }); }
  down(p) {
    if (this.taken) return; const e = this.env;
    if (Math.abs(p.x - e.x) < 118 && Math.abs(p.y - e.y) < 76) { e.held = { dx: e.x - p.x, dy: e.y - p.y, x0: p.x, y0: p.y, t0: G.t }; e.s = 1.05; audio.paper(0.12); haptic('tick'); return; }
    if (dist(p.x, p.y, 122, 300) < 70) { this.sh.sx = 1.12; this.sh.sy = 0.86; audio.note(9, { kind: 'keys', vel: 0.2 }); audio.note(7, { kind: 'keys', vel: 0.16, delay: 0.14 }); audio.hiss({ f: 500, q: 1, a: 0.05, dec: 0.1, type: 'lowpass' }); haptic('soft'); this.say(0); return; }
    if (dist(p.x, p.y, 280, 286) < 70) { this.glint = 1; audio.note(13, { kind: 'glass', vel: 0.22 }); burst(G.P, 236, 282, { n: 8, speed: 30, hues: [44], life: 1.4, k: 4, s: 4, grav: -6 }); this.say(1); return; }
    if (dist(p.x, p.y, 112, 640) < 64) { this.book = 1; audio.paper(0.14); this.say(2); return; }
    if (dist(p.x, p.y, 310, 640) < 32) { audio.thock(240, 0.12); haptic('tick'); this.say(3); return; }
    if (dist(p.x, p.y, 270, 600) < 24) { audio.note(16, { kind: 'glass', vel: 0.16 }); haptic('tick'); this.say(4); return; }
  }
  move(p) { const e = this.env; if (!e.held || this.taken) return; e.x = p.x + e.held.dx; e.y = p.y + e.held.dy; e.r = lerp(e.r, clamp(p.vx * 0.0004, -0.25, 0.25), 0.3); if (e.y < 400) { this.taken = true; e.held = null; } }
  up(p) { const e = this.env; if (!e.held || this.taken) return; const h = e.held; e.held = null;
    const tap = dist(p.x, p.y, h.x0, h.y0) < 12 && G.t - h.t0 < 0.5; if (tap || (p.vy < -400 && e.y < 480)) this.taken = true; } // un simple toucher suffit aussi
  draw(ctx) {
    obj(ctx, 'M30 148 L370 148 Q378 148 378 156 L378 716 Q378 724 370 724 L30 724 Q22 724 22 716 L22 156 Q22 148 30 148 Z', { w: 1.6, seed: 95 });
    stroke(ctx, 'M40 166 L360 166 L360 706 L40 706 Z', { w: 1, a: 0.5, seed: 96 });
    // carnet
    ctx.save(); ctx.translate(112, 640); ctx.rotate(-0.16 + Math.sin(this.book * 12) * 0.05 * this.book);
    obj(ctx, 'M-62 -44 L62 -44 L62 44 L-62 44 Z', { w: 1.5, seed: 97 }); stroke(ctx, 'M-48 -44 L-48 44 M50 -44 L50 44', { w: 1, a: 0.6 });
    stroke(ctx, 'M6 -16 l4 8 l9 1 l-7 6 l2 9 l-8 -4.6 l-8 4.6 l2 -9 l-7 -6 l9 -1 z', { w: 1.3 }); ctx.restore();
    // planche de gommettes : la seule couleur du monde, délavée
    ctx.save(); ctx.translate(280, 286); ctx.rotate(0.1);
    ctx.globalAlpha = 0.85; ctx.fillStyle = '#d9cdb4'; ctx.beginPath(); ctx.roundRect(-70, -46, 140, 92, 6); ctx.fill(); ctx.globalAlpha = 1;
    [['soleil', -44, -14], ['cafe', 0, -14], ['pluie', 44, -14], ['chat', -22, 24], ['soleil', 22, 24]].forEach(([id, x, y], i) => drawSticker(ctx, x, y, 17, id, { faded: i === 0 ? 0.35 : 0.8, rot: (i - 2) * 0.2 }));
    ctx.restore();
    sheep(ctx, 112 + 10, 300, this.sh.sx, this.sh.sy, G.t);
    // petit caillou et bille
    stroke(ctx, [blob(310, 640, 20, 14, 5, 0.12)], { w: 1.3 }); const b = blob(270, 600, 9, 9, 2, 0.02); stroke(ctx, [b], { w: 1.2 }); stroke(ctx, 'M265 597 q5 6 10 0', { w: 0.9, a: 0.6, double: false });
    // les petits mots écrits à la main
    for (const m of this.memo) { const M = MEMO[m.i]; const u = (G.t - m.t0) / 2.6; const a = Math.min(1, u * 6) * (1 - clamp((u - 0.7) / 0.3, 0, 1));
      handText(ctx, M.t, clamp(M.x - M.t.length * 4, 34, 366 - M.t.length * 8), M.y + M.dy - u * 8, { size: 20, font: 'Caveat', color: INK, a, seed: m.i + 3 }); }
    // on se concentre sur l'enveloppe
    if (this.focus > 0) { const v = view(); ctx.globalAlpha = 0.55 * this.focus; ctx.fillStyle = '#050818'; ctx.fillRect(v.x0 - 20, v.y0 - 20, v.x1 - v.x0 + 40, v.y1 - v.y0 + 40); ctx.globalAlpha = 1; }
    const e = this.env; const fx = Math.cos(this.flip * Math.PI); const sy = e.s * (e.held ? 1.04 : 1);
    if (fx >= 0) { ctx.save(); ctx.translate(e.x, e.y); ctx.scale(Math.max(0.02, fx), 1); envelopeFront(ctx, 0, 0, e.r, sy); ctx.restore(); }
    else envelopeBack(ctx, e.x, e.y, e.r, -fx * e.s, e.s * (1 + Math.sin(this.flip * Math.PI) * 0.04));
  }
  light(ctx) {
    glow(ctx, 236, 282, 40, 44, 0.12 + this.glint * 0.3); const e = this.env;
    if (!this.taken) glow(ctx, e.x, e.y, 130 + Math.sin(G.t * 1.6) * 10, 42, 0.05 + 0.04 * (0.5 + 0.5 * Math.sin(G.t * 1.6)) + (e.held ? 0.05 : 0)); // l'enveloppe appelle
    else glow(ctx, e.x, e.y, 180 * e.s, 42, 0.1 * (1 - this.flip * 0.5));
  }
}

// ---------- La lettre ----------
const LW = 280, LH = 570, PH = 190; // la lettre dépliée fait trois panneaux de 190
const TEXT = [
  ['Coucou moi du futur,', 0],
  ['J’espère que tu es devenu astronaute et que tu as un chien, il doit s’appeler Cookie !', 0],
  ['Et une graaaande maison avec une piscine comme dans les films, avec un grand jardin et même un toboggan et une voiture qui vole !', 0],
  ['J’espère aussi que tu es marié avec notre copine de l’école, que tu as beaucoup beaucoup d’enfants et que ta tirelire est pleine comme les grands à la télé !!', 0],
  ['P.S. : Si tu n’as rien de tout ça, j’espère que t’es heureux, parce que moi oui !!', 1],
  ['P.S. 2 : Je t’ai laissé plein de gommettes. Elles, c’est mes préférées !', 1],
];
/** Feutre d'enfant : un trait repassé deux fois, un peu tremblé. */
function crayon(g, d, color, w = 2.2) { for (let i = 0; i < 2; i++) { g.save(); g.translate(i * 0.6, i * 0.4); g.strokeStyle = color; g.globalAlpha = 0.75; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); g.restore(); } }
function makeLetter() {
  const K = 4; const c = document.createElement('canvas'); c.width = LW * K; c.height = LH * K; const g = c.getContext('2d'); g.scale(K, K);
  g.fillStyle = '#ecdfc3'; g.fillRect(0, 0, LW, LH);
  for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(120,96,60,0.05)' : 'rgba(255,255,255,0.08)'; g.fillRect(Math.random() * LW, Math.random() * LH, 1, 1); }
  g.strokeStyle = 'rgba(110,140,190,0.32)'; g.lineWidth = 0.6; for (let y = 34; y < LH - 8; y += 22) { g.beginPath(); g.moveTo(0, y + 4); g.lineTo(LW, y + 4); g.stroke(); }
  g.strokeStyle = 'rgba(214,110,120,0.45)'; g.beginPath(); g.moveTo(24, 0); g.lineTo(24, LH); g.stroke();
  const font = 16; const lh = 22; g.font = `${font}px Schoolbell, 'Comic Sans MS', cursive`; const words = {}; let y = 34; const x0 = 30, maxW = LW - x0 - 14;
  const fold = (yy) => [PH, PH * 2].some((f) => yy - 15 < f + 4 && yy + 5 > f - 4);
  TEXT.forEach(([para, ps], pi) => {
    if (pi === 4) y = PH * 2 + 36; // le post-scriptum commence sur le dernier pan
    const toks = para.split(' '); let line = []; let lw = 0; const lines = [];
    for (const t of toks) { const w = g.measureText(t + ' ').width; if (lw + w > maxW && line.length) { lines.push(line); line = []; lw = 0; } line.push(t); lw += w; }
    if (line.length) lines.push(line);
    lines.forEach((ln) => { while (fold(y)) y += 6; let x = x0; ln.forEach((t, ti) => {
      const w = g.measureText(t + ' ').width; const key = t.replace(/[,!.]/g, '').toLowerCase(); if (pi === 4 && ['heureux', 'moi', 'oui'].includes(key)) words[key] = { x, y: y - font * 0.8, w: g.measureText(t).width, h: font * 1.1 };
      for (let i = 0; i < t.length; i++) { const ch = t[i]; const cw = g.measureText(ch).width; const n1 = noise2(x * 0.1 + pi, y * 0.07), n2 = noise2(y * 0.05, x * 0.13 + 3); g.save(); g.translate(x + cw / 2, y + n1 * 1.8); g.rotate(n2 * 0.08); g.fillStyle = '#3b3456'; g.globalAlpha = 0.9; g.fillText(ch, -cw / 2, 0); g.restore(); x += cw; }
      x += g.measureText(' ').width; }); words['end' + pi] = { x, y }; y += lh; });
    y += pi === 0 ? 6 : 10;
  });
  // dessins d'enfant au feutre
  g.save(); g.translate(236, 20); crayon(g, 'M0 26 L8 0 L16 26 Z M8 26 L8 32 M3 32 L13 32', '#6d8fd4', 1.8); crayon(g, 'M5 36 Q8 44 11 36', '#e79a5b', 1.6); g.restore();
  const e1 = words.end1; if (e1) { g.save(); g.translate(Math.min(LW - 36, e1.x + 4), e1.y - 17); g.scale(0.8, 0.8); crayon(g, 'M8 14 a10 9 0 1 0 20 0 a10 9 0 1 0 -20 0 M8 10 q-6 8 -2 14 M28 10 q6 8 2 14 M14 14 l0 1 M22 14 l0 1 M16 19 q2 2 4 0', '#c98a4e', 1.8); g.restore(); }
  g.save(); g.translate(LW - 96, PH - 26); g.scale(0.9, 0.9); crayon(g, 'M4 22 L4 40 L32 40 L32 22 M0 24 L18 8 L36 24 M14 40 L14 30 L22 30 L22 40', '#7b9be0', 1.6); crayon(g, 'M32 30 Q44 34 50 44', '#e6a14f', 1.6); crayon(g, 'M38 44 L66 44', '#6fb7d8', 2.6); g.restore();
  const e3 = words.end3; if (e3) { g.save(); g.translate(Math.min(LW - 40, e3.x + 4), e3.y - 22); crayon(g, 'M12 8 c-5 -7 -14 -1 -8 6 l8 8 l8 -8 c6 -7 -3 -13 -8 -6 z', '#e5738f', 1.8); g.restore(); }
  const e4 = words.end4; if (e4) { g.save(); g.translate(Math.min(LW - 30, e4.x + 2), e4.y - 18); crayon(g, 'M12 8 c-5 -7 -14 -1 -8 6 l8 8 l8 -8 c6 -7 -3 -13 -8 -6 z', '#e5738f', 1.8); g.restore(); }
  g.save(); g.translate(LW - 58, LH - 58); crayon(g, 'M22 22 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M22 2 L22 -4 M22 42 L22 48 M2 22 L-4 22 M42 22 L48 22 M8 8 L4 4 M36 36 L40 40 M36 8 L40 4 M8 36 L4 40 M17 19 l0 1 M27 19 l0 1 M16 26 q6 5 12 0', '#e2b13c', 1.8); g.restore();
  // plis
  g.strokeStyle = 'rgba(90,70,40,0.18)'; g.lineWidth = 1; for (const f of [PH, PH * 2]) { g.beginPath(); g.moveTo(0, f); g.lineTo(LW, f); g.stroke(); }
  return { c, K, words };
}
let LETTER = null;
export class Letter {
  constructor(dir) {
    this.dir = dir; this.step = 'flap'; this.flap = 0; this.flapT = 0; this.flapV = 0; this.pull = 0; this.pullT = 0; this.pullV = 0; this.bend = 0; this.grabbed = false; this.peeled = false; this.flopped = false; this.envY = 0; this.LS = 1; this.Ly = 0; this.thA = Math.PI; this.thC = Math.PI; this.drag = null; this.mark = 0; this.tapOk = false; this.noCarnet = true;
    if (!LETTER) LETTER = makeLetter(); this.L = LETTER;
  }
  async enter() {
    camSet(200, 440, 1); audio.loop('room', true, 0.45);
    this.hint = { kind: 'drag', x: 200, y: 520, x2: 200, y2: 360, label: 'Ouvre l’enveloppe', key: 'flap' };
    // 1. soulever le rabat ; passé la moitié, il bascule et se replie derrière l'enveloppe
    await until(() => this.flap > 2.9 && !this.drag); this.step = 'pull';
    // 2. attraper la lettre, 3. la faire glisser : elle suit le doigt avec un peu de retard, se bombe, puis sort d'elle-même
    this.hint = { kind: 'drag', x: 200, y: 470, x2: 200, y2: 260, label: 'Tire la lettre', key: 'pull' };
    await until(() => this.pull > 214); this.step = 'out'; this.hint = null; audio.paper(0.2); audio.hiss({ f: 2200, f2: 5200, q: 0.8, a: 0.07, atk: 0.02, dec: 0.25 }); haptic('soft');
    const t0 = G.t; const from = { LS: this.LS }; await until(() => { const k = easeInOut((G.t - t0) / 1.1); this.LS = lerp(from.LS, 1.25, k); this.envY = k * 520; return k >= 1; });
    this.step = 'foldA'; this.hint = { kind: 'drag', x: 200, y: this.B1() - 16, x2: 200, y2: this.Ly + 30, label: 'Déplie la lettre', key: 'foldA' };
    await until(() => this.thA === 0); this.hint = null; audio.paper(0.16); haptic('tick');
    await sleep(0.5); this.step = 'foldC'; this.hint = { kind: 'drag', x: 200, y: this.B1() - 10, x2: 200, y2: this.B1() + 170, label: 'Déplie le bas', key: 'foldC' };
    await until(() => this.thC === 0); this.hint = null; this.step = 'read'; audio.paper(0.12); haptic('tick'); // dépliée pour de bon : plus rien ne la replie
    // le moment : silence, on s'approche du post-scriptum
    audio.loop('room', true, 0.12, 4); audio.hush(true, 1);
    await sleep(1.2); const w = this.L.words; const hx = this.wx(w.heureux.x + w.heureux.w / 2), hy = this.wy(w.heureux.y + 30);
    camTo(this.wx(148), hy, 1.28, 0.7); await sleep(2.8);
    const t1 = G.t; await until(() => { this.mark = clamp((G.t - t1) / 1.1, 0, 1); if (Math.random() < 0.3) audio.hiss({ f: 2600, q: 3, a: 0.025, dec: 0.02 }); return this.mark >= 1; });
    await sleep(1); audio.note(4, { kind: 'piano', vel: 0.32, dur: 1.6 }); await sleep(2.8); audio.note(2, { kind: 'piano', vel: 0.22, dur: 1.8 });
    await sleep(1.2); this.tapOk = true; this.hint = { kind: 'tap', x: 200, y: hy + 110, label: 'Touche-la', key: 'touch' };
    await until(() => this.tapped); this.dir.next();
  }
  B0() { return this.Ly + PH * this.LS; } B1() { return this.Ly + 2 * PH * this.LS; }
  wx(lx) { return 200 - (LW * this.LS) / 2 + lx * this.LS; } wy(ly) { return this.Ly + ly * this.LS; }
  update(dt) {
    if (this.step === 'flap' || this.step === 'pull') {
      // le rabat : un ressort léger (il hésite, puis bascule) ; la lettre : un ressort plus mou, qui traîne derrière le doigt
      if (!this.drag || this.drag.step !== 'flap') this.flapT = this.flap > 1.35 ? Math.PI : 0;
      this.flapV += (70 * (this.flapT - this.flap) - 8 * this.flapV) * dt; this.flap = clamp(this.flap + this.flapV * dt, 0, Math.PI + 0.12);
      if (!this.peeled && this.flap > 0.1) { this.peeled = true; for (let i = 0; i < 9; i++) audio.hiss({ f: rand(3200, 7000), q: 2, a: 0.035, dec: 0.012, delay: i * 0.028 }); haptic('tick'); } // le rabat se décolle
      if (!this.flopped && this.flap > 2.95) { this.flopped = true; audio.thock(150, 0.12); audio.paper(0.08); haptic('soft'); } // et se pose derrière
      if (this.step === 'pull') { if (!this.drag) this.pullT = this.pull > 110 ? 230 : 0;
        const pv = this.pullV; this.pullV += (90 * (this.pullT - this.pull) - 13 * this.pullV) * dt; this.pull = clamp(this.pull + this.pullV * dt, -6, 236);
        if (Math.abs(this.pullV) > 40) audio.rustle(Math.abs(this.pullV) / 700); if (pv > 30 && this.pull > 228 && this.pullV < pv) audio.paper(0.06); }
      this.bend = lerp(this.bend, clamp(this.pullV * 0.016, -7, 9) + (this.grabbed ? 4 : 0), 1 - Math.exp(-dt * 12));
      this.Ly = 520 - 95 - 190 + 12 - this.pull; } // la lettre est encore dans l'enveloppe (pan B visible)
    else { const target = 430 - 285 * this.LS; this.Ly = lerp(this.Ly, target, 1 - Math.exp(-dt * (this.step === 'out' ? 8 : 3))); }
    if (this.drag && this.drag.step !== this.step) this.drag = null;
    if (this.step === 'out') this.bend = lerp(this.bend, 0, 1 - Math.exp(-dt * 5));
    if (!this.drag) {
      if (this.step === 'foldA' && this.thA > 0 && this.thA < Math.PI) { this.thA = this.thA < 1.45 ? Math.max(0, this.thA - dt * 3.2) : Math.min(Math.PI, this.thA + dt * 3.2); }
      if (this.step === 'foldC' && this.thC > 0 && this.thC < Math.PI) { this.thC = this.thC < 1.2 ? Math.max(0, this.thC - dt * 2.6) : Math.min(Math.PI, this.thC + dt * 3.2); } }
    // invitations : si on hésite, le papier bouge un peu tout seul (le rabat se soulève, la lettre pointe, un coin se relève)
    const nu = (G.nudge || 0) * Math.max(0, Math.sin(G.t * 2.2)) ** 2;
    if (!this.drag && nu > 0.001) {
      if (this.step === 'flap' && this.flapT === 0) this.flapT = nu * 0.4;
      if (this.step === 'pull' && this.pullT === 0) this.pullT = nu * 26;
      if (this.step === 'foldA' && this.thA >= Math.PI - 0.35) this.thA = Math.PI - nu * 0.32;
      if (this.step === 'foldC' && this.thC >= Math.PI - 0.35) this.thC = Math.PI - nu * 0.32; }
  }
  aOpen() { return clamp(Math.cos(this.thA) * 0.5 + 0.5, 0, 1); } cOpen() { return Math.max(0, Math.cos(this.thC)); }
  down(p) {
    if (this.tapOk) { this.tapped = true; audio.paper(0.06); return; }
    if (this.step === 'read') { if (G.t > (this.rustT || 0)) { this.rustT = G.t + 0.5; audio.paper(0.04); haptic('tick'); } return; } // le moment : le papier frémit sous le doigt, rien de plus
    if (this.step === 'flap' && Math.abs(p.x - 200) < 150 && p.y > 400 && p.y < 560) this.drag = { step: 'flap', y0: p.y, f0: this.flap };
    if (this.step === 'pull' && Math.abs(p.x - 200) < 150 && p.y > 300 && p.y < 580) { this.drag = { step: 'pull', y0: p.y, p0: this.pullT }; this.grabbed = true; audio.paper(0.05); audio.thock(520, 0.04); haptic('tick'); }
    if (this.step === 'foldA' && Math.abs(p.x - 200) < 175 && p.y > this.Ly - 20 && p.y < this.B1() + 40) this.drag = { step: 'foldA', dy: p.y - (this.B0() - PH * this.LS * Math.cos(this.thA)) };
    if (this.step === 'foldC' && Math.abs(p.x - 200) < 175 && p.y > this.B0()) this.drag = { step: 'foldC', dy: p.y - (this.B1() + PH * this.LS * this.cOpen()) };
  }
  move(p) {
    const d = this.drag; if (!d || d.step !== this.step) return; const sp = Math.abs(p.dy) / Math.max(G.dt, 0.008) / 900;
    if (this.step === 'flap') { const raw = ((d.y0 - p.y) / 150) * Math.PI; this.flapT = clamp(d.f0 + raw - (raw > 0 && raw < 0.5 ? raw * 0.4 : 0), 0, Math.PI); audio.rustle(sp); } // un peu de colle au début
    if (this.step === 'pull') { this.pullT = clamp(d.p0 + (d.y0 - p.y) * 0.95, 0, 236); }
    if (this.step === 'foldA') { const e = p.y - d.dy; this.thA = Math.acos(clamp((this.B0() - e) / (PH * this.LS), -1, 1)); audio.rustle(sp); }
    if (this.step === 'foldC') { const e = p.y - d.dy; const c = clamp((e - this.B1()) / (PH * this.LS), 0, 1); this.thC = Math.acos(c); audio.rustle(sp); }
  }
  up() { if (this.step === 'flap' && this.drag) audio.paper(0.06); this.drag = null; this.grabbed = false; }
  /** Le rabat, en perspective : face extérieure tant qu'il est rabattu, doublure claire une fois basculé derrière. */
  drawFlap(ctx, ey) {
    const y0 = ey - 95, c = Math.cos(this.flap), tip = y0 + 110 * c, bow = Math.sin(this.flap) * 7 * Math.sign(c || 1); const my = (y0 + tip) / 2 + bow;
    const fl = `M50 ${y0} Q122 ${N(my)} 200 ${N(tip)} Q278 ${N(my)} 350 ${y0} Z`;
    if (c >= 0) { obj(ctx, fl, { w: 1.5, seed: 102, fill: '#0c1432' }); if (this.flap > 0.05) fill(ctx, fl, '#000', 0.25 * Math.sin(this.flap), 103); }
    else { fill(ctx, fl, '#2a3262', 1, 104, 0.3); fill(ctx, fl, '#000', 0.35 * (1 + c), 105); // la doublure, plus claire, ombrée en se couchant
      ctx.save(); ctx.clip(new Path2D(`M50 ${y0} L200 ${N(tip)} L350 ${y0} Z`)); let d = ''; for (let i = -12; i < 14; i++) d += `M${110 + i * 16} ${y0} l${-40} ${N(tip - y0)} `; stroke(ctx, d, { w: 0.8, a: 0.18, double: false, halo: 0 }); ctx.restore();
      stroke(ctx, fl, { w: 1.5, seed: 102 }); }
  }
  draw(ctx) {
    const ex = 200, ey = 520 + this.envY; const LS = this.LS; const x0 = 200 - (LW * LS) / 2;
    if (this.envY < 500) {
      // enveloppe vue de dos : fond, lettre, poche, rabat
      fill(ctx, `M50 ${ey - 95} L350 ${ey - 95} L350 ${ey + 95} L50 ${ey + 95} Z`, '#060b20'); stroke(ctx, `M50 ${ey - 95} L350 ${ey - 95} L350 ${ey + 95} L50 ${ey + 95} Z`, { w: 1.6, seed: 100 });
      if (Math.cos(this.flap) < 0) this.drawFlap(ctx, ey); // une fois basculé, le rabat est DERRIÈRE la lettre
    }
    // lettre
    const { c, K } = this.L; const sh = (y0, h, k) => { if (k > 0.005) { ctx.globalAlpha = k; ctx.fillStyle = '#1a1206'; ctx.fillRect(x0, y0, LW * LS, h); ctx.globalAlpha = 1; } };
    const Bt = this.B0(), Bb = this.B1(); ctx.save();
    if (this.step === 'flap' || this.step === 'pull') { ctx.beginPath(); ctx.rect(-200, -400, 800, ey + 95 + 400); ctx.clip(); }
    { const ca = Math.cos(this.thA); const top = Bt - (ca > 0 ? PH * LS * ca : 0), bot = Bb + PH * LS * this.cOpen(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#01030c'; ctx.fillRect(x0 + 6, top + 8, LW * LS, bot - top); ctx.globalAlpha = 1; }
    { const n = 24, bend = this.bend; for (let j = 0; j < n; j++) { const u = (j + 0.5) / n, off = bend * (1 - (2 * u - 1) ** 2); // pan B, bombé là où le doigt le tient
      ctx.drawImage(c, (j * LW * K) / n, PH * K, (LW * K) / n, PH * K, x0 + (j * LW * LS) / n, Bt - off, (LW * LS) / n + 0.6, PH * LS + off * 0.4); }
      if (Math.abs(bend) > 0.5) { ctx.globalAlpha = Math.min(0.2, Math.abs(bend) * 0.025); ctx.fillStyle = '#1a1206'; ctx.fillRect(x0, Bt - bend * 0.6, LW * LS * 0.18, PH * LS); ctx.fillRect(x0 + LW * LS * 0.82, Bt - bend * 0.6, LW * LS * 0.18, PH * LS); ctx.globalAlpha = 1; } }
    const cC = this.cOpen(); if (cC > 0.002) { ctx.drawImage(c, 0, 2 * PH * K, LW * K, PH * K, x0, Bb, LW * LS, PH * LS * cC); sh(Bb, PH * LS * cC, (1 - cC) * 0.35); }
    const cA = Math.cos(this.thA);
    if (cA >= 0) { ctx.drawImage(c, 0, 0, LW * K, PH * K, x0, Bt - PH * LS * cA, LW * LS, PH * LS * cA); sh(Bt - PH * LS * cA, PH * LS * cA, (1 - cA) * 0.3); }
    else { const h = PH * LS * -cA; ctx.fillStyle = '#e0d1b1'; ctx.fillRect(x0, Bt, LW * LS, h); sh(Bt, h, (1 + cA) * 0.25); ctx.globalAlpha = 0.12; ctx.fillStyle = '#3b3456'; for (let i = 0; i < 6; i++) ctx.fillRect(x0 + 30 * LS, Bt + (h * (i + 1)) / 7, (120 + (i % 3) * 30) * LS, 1); ctx.globalAlpha = 1; }
    // surligneur
    if (this.mark > 0) { const w = this.L.words.heureux; const xa = this.wx(w.x - 3), xb = this.wx(w.x + w.w + 3), yy = this.wy(w.y + w.h * 0.55); ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.strokeStyle = 'hsl(48,96%,62%)'; ctx.globalAlpha = 0.75; ctx.lineCap = 'round'; ctx.lineWidth = w.h * 0.85 * LS;
      ctx.beginPath(); ctx.moveTo(xa, yy + 1); const n = 10; for (let i = 1; i <= n * this.mark; i++) ctx.lineTo(lerp(xa, xb, i / n), yy + Math.sin(i * 1.3) * 1.2); ctx.stroke(); ctx.restore(); }
    ctx.restore();
    if (this.envY < 500) {
      const pocket = `M50 ${ey - 82} L200 ${ey + 18} L350 ${ey - 82} L350 ${ey + 95} L50 ${ey + 95} Z`; fill(ctx, pocket); stroke(ctx, `M50 ${ey - 82} L200 ${ey + 18} L350 ${ey - 82} M50 ${ey + 95} L170 ${ey + 8} M350 ${ey + 95} L230 ${ey + 8}`, { w: 1.3, seed: 101 });
      if (Math.cos(this.flap) >= 0) this.drawFlap(ctx, ey); // encore rabattu : devant tout
      if (this.flap < 0.2) { const r = blob(200, ey - 6, 11, 10, 3, 0.05); obj(ctx, [r], { w: 1.2 }); stroke(ctx, `M196 ${ey - 8} c-3 -4 -8 -1 -4 3 l4 4 l4 -4 c4 -4 -1 -7 -4 -3 z`, { w: 1, double: false }); }
    }
  }
  light(ctx) { if (this.step !== 'flap' && this.step !== 'pull') { const LS = this.LS; glow(ctx, 200, this.B0() + 95 * LS, 300 * LS, 42, 0.07); } else if (this.flap > 2) glow(ctx, 200, 430 - this.pull, 120, 42, 0.1); if (this.mark > 0) { const w = this.L.words.heureux; glow(ctx, this.wx(w.x + w.w / 2), this.wy(w.y + 6), 70 * this.mark, 46, 0.18 * this.mark); } }
}

// ---------- Prise de conscience ----------
export class Realize {
  constructor(dir) { this.dir = dir; this.hero = new Hero({ x: 104, y: 650, s: 1.3, pose: 'floorRead' }); this.hero.legsUnder = true; this.hero.hunchK = 0.6; this.hero.rate = 0.8; this.hero.amp = 1.5; this.hero.perkT = -0.4; this.hero.setHand('a', 'pinch'); this.hero.setHand('b', 'pinch'); this.chest = 0; this.chestT = 0; this.noCarnet = true; this.fil = []; this.motes = bulbMotes(); }
  /** Ce n'est pas du bonheur : c'est un bouleversement. Du silence, des mains qui tremblent, une larme, un regard
   *  qui s'en va vers la fenêtre puis revient à la lettre. La première couleur arrive à peine, comme un souvenir. */
  async enter() {
    const h = this.hero; h.update(0); const hp = h.hand('b'); camSet(hp.x - 10, hp.y - 10, 2.3); camTo(150, 585, 1.75, 0.3);
    audio.loop('room', true, 0.12); audio.hush(true, 2); h.tremble = 0.35; h.worryX = 0.3; h.lookX = -0.12; h.closeT = 0.25;
    sadSong.load().then(() => sadSong.decode()).catch(() => {});
    await sleep(1.2); sadSong.decode().then(() => sadSong.start(7)).catch(() => {}); await sleep(2.2); // le silence, puis la musique qui monte à peine
    await say('Heureux.', { hold: 2.6 }); h.tremble = 0.55; await sleep(1.2);
    const t0 = G.t; await until(() => { h.tear = clamp((G.t - t0) / 2.4, 0, 1); return h.tear >= 1; }); // une larme monte, puis coule
    h.closeT = 0.6; h.hunchK = 0.9; await say('Je sais plus trop ce que ça fait.', { hold: 3.2 }); h.sigh(); await sleep(0.9);
    h.closeT = 0.1; h.lookX = 0.45; h.hunchK = 0.7; await sleep(1.7); // le regard s'en va, vers la fenêtre, loin
    audio.note(2, { kind: 'piano', vel: 0.14, dur: 2.4 }); await sleep(1.1); h.lookX = -0.15; h.tremble = 0.3; await sleep(0.7);
    camTo(146, 588, 2.05, 0.18); // la caméra s'approche doucement, comme on se penche
    await say('Je t’ai laissé plein de gommettes. Elles, c’est mes préférées !', { kind: 'child', hold: 4.4 });
    h.closeT = 0.5; h.worryX = 0.15; await sleep(1); h.closeT = 0; audio.hush(false, 4); await sleep(0.4);
    await this.dir.stick('soleil', { sheet: true });
    // la première couleur : à peine, comme un souvenir qui revient. Pas encore d'éclat.
    sadSong.level(0.45, 5); camTo(190, 540, 1.2, 0.3); colorOn('or'); warmTo(0.14); this.chestT = 0.22; h.tremble = 0.12; h.perkT = 0.15; h.hunchK = 0.45; h.amp = 1.1; h.smileX = 0.1; h.worryX = 0.1; audio.setWarm(0.14); audio.note(4, { kind: 'piano', vel: 0.18, dur: 2.6 });
    const c = h.chest(); burst(G.P, c.x, c.y, { n: 10, speed: 14, hues: [44, 30], life: 4, k: 3, s: 2.4, drag: 0.8, grav: -8, tur: 6 });
    sadSong.stop(7); await sleep(2.2); h.tear = 0.6; h.lookX = 0.2; await sleep(1.8); this.dir.next();
  }
  leave() { sadSong.stop(3); }
  down(p) { if (G.t > (this.touchT || 0)) { this.touchT = G.t + 0.35; burst(G.P, p.x, p.y, { n: 5, speed: 14, hues: [44], life: 1.1, k: 3, s: 1.8, drag: 1, grav: -10, tur: 4 }); } } // un toucher : un peu de poussière de lumière, sans rien presser
  update(dt) { this.hero.update(dt); this.chest = lerp(this.chest, this.chestT, 1 - Math.exp(-dt * 0.8)); this.fil = this.fil.filter((f) => f.alive(G.t)); }
  draw(ctx) {
    room(ctx); floor(ctx, 660, 0.5); cartons(ctx);
    obj(ctx, 'M220 660 L220 560 L330 560 L330 660 Z', { w: 1.5, seed: 72, fill: '#2d2647' }); stroke(ctx, 'M220 560 L196 520 M330 560 L354 524 M232 560 L240 530 L312 530 L318 560', { w: 1.3, seed: 73 });
    wash(ctx, 'M220 660 L220 560 L330 560 L330 660 Z', 'or', 0.12);
    handText(ctx, 'souvenirs', 238, 626, { size: 22, font: 'Caveat', color: INK, a: 0.85, seed: 9 });
    /* la lettre : tenue par le bas, au-dessus des genoux, légèrement penchée vers lui */
    this.hero.draw(ctx, (c) => { const a = this.hero.hand('a'), b = this.hero.hand('b'); const mx = (a.x + b.x) / 2 + 1, my = (a.y + b.y) / 2 + 3; c.save(); c.translate(mx, my); c.rotate(0.2 + Math.sin(G.t * 9) * 0.012 * (this.hero.tremble || 0)); c.transform(0.9, 0, -0.08, 1, 0, 0); c.fillStyle = '#e8dbbd'; c.globalAlpha = 0.95; c.fillRect(-18, -42, 36, 48); c.globalAlpha = 0.5; c.fillStyle = '#3b3456'; for (let i = 0; i < 5; i++) c.fillRect(-13, -35 + i * 6.5, 19 + (i % 3) * 3.5, 1); c.globalAlpha = 0.3; c.fillRect(-18, -18, 36, 0.8); c.restore(); c.globalAlpha = 1;
      /* l'autre main tient le bord d'en face : on n'en voit que le pouce, posé sur le papier */
      c.save(); c.translate(a.x - 2, a.y + 2); c.rotate(0.55); c.scale(1.2, 1.2); const th = 'M-7 5 Q-8 -2 -2 -4 Q3 -5 3 -1.5 Q2 3 -3 6 Z'; fill(c, th, '#cfc6c2', 1, 77, 0.2); stroke(c, th, { w: 0.8, double: false, halo: 0 }); c.restore(); });
  }
  light(ctx) {
    roomLight(ctx); const c = this.hero.chest(); chestLight(ctx, c.x, c.y, this.chest, G.t, [44, 30], Math.sin(this.hero.ph));
    for (const f of this.fil) { if (G.t < f.born) continue; f.cx = c.x; f.cy = c.y - 30; ribbon(ctx, f.build(G.t, Math.sin(this.hero.ph)), { width: 1.1, alpha: 0.6, strands: 1, t: G.t, hueOf: (u) => f.h + u * 10 }); }
    const a = this.hero.hand('b'); glow(ctx, a.x, a.y - 14, 60, 42, 0.08);
  }
}
