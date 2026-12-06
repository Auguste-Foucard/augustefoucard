// Deuxième partie — Dehors. La porte qu'on ouvre sur la lumière, puis la rue d'après la pluie, où l'on saute
// dans les flaques (la « piscine comme dans les films » de la lettre, en petit).
import { G, sleep, until, camTo, camSet, view, warmTo } from './engine.js';
import { stroke, fill, handText, INK } from './ink.js';
import { glow, burst, chestLight, hsl, Motes, reflect, shafts, rainbowArc } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp } from './ui.js';
import { Hero } from './hero.js';
import { obj, wash, floor, plant } from './draw.js';
import { gather, peak } from './scenes3.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, smooth } from './util.js';

const N = (v) => +v.toFixed(1);
/** Petit générateur pseudo-aléatoire (le décor est le même à chaque partie). */
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Ciel du matin : bleu profond en haut, lavande, puis l'or près de l'horizon. */
export function morningSky(ctx, y0, y1, k = 1, bright = false) {
  const v = view(); const g = ctx.createLinearGradient(0, y0, 0, y1);
  if (bright) { g.addColorStop(0, '#6d6fb4'); g.addColorStop(0.5, '#d59aa0'); g.addColorStop(1, '#fbe1a8'); ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, y0, v.x1 - v.x0 + 40, y1 - y0); return; }
  g.addColorStop(0, '#1b2154'); g.addColorStop(0.35, '#3e3f7c'); g.addColorStop(0.62, '#8b6b95'); g.addColorStop(0.82, '#e3a27f'); g.addColorStop(1, '#f6d39a');
  ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, y0, v.x1 - v.x0 + 40, y1 - y0); ctx.globalAlpha = 1;
}
/** Nuages : de longues traînes crème bordées d'or, qui dérivent. */
export function clouds(ctx, list, t) {
  for (const c of list) { const x = ((c.x + t * c.v) % 900 + 900) % 900 - 250; const d = `M${N(x)} ${c.y} Q${N(x + c.w * 0.2)} ${c.y - c.h} ${N(x + c.w * 0.45)} ${c.y - c.h * 0.6} Q${N(x + c.w * 0.6)} ${c.y - c.h * 1.3} ${N(x + c.w * 0.8)} ${c.y - c.h * 0.5} Q${N(x + c.w)} ${c.y - c.h * 0.4} ${N(x + c.w)} ${c.y} Z`;
    ctx.save(); ctx.translate(0, 0); fill(ctx, d, '#f3c9a6', 0.16, c.s, 0); stroke(ctx, d, { w: 1, a: 0.35, double: false, halo: 0.6, seed: c.s }); ctx.restore(); }
}
/** Un oiseau en « v » qui bat des ailes. */
export function bird(ctx, x, y, s, ph) { const f = Math.sin(ph) * 5 * s; stroke(ctx, `M${N(x - 7 * s)} ${N(y - f)} Q${N(x - 3 * s)} ${N(y - 3 * s)} ${N(x)} ${N(y)} Q${N(x + 3 * s)} ${N(y - 3 * s)} ${N(x + 7 * s)} ${N(y - f)}`, { w: 1.2, a: 0.8, double: false, halo: 0.5 }); }

// ---------- La porte ----------
const D = { x0: 100, x1: 250, y0: 370, y1: 690 }; const DW = D.x1 - D.x0;
export class Porte {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.key = 0; this.keyT = 0; this.open = 0; this.openV = 0; this.drag = null; this.out = 0; this.walk = 0; this.clicks = 0;
    this.hero = new Hero({ x: 284, y: 628, s: 1.2, pose: 'stand' }); this.hero.flip = -1; this.hero.hunchK = 0.4; this.hero.boots = '#e7bf4c';
    this.motes = new Motes([D.x0, D.y0, D.x1, D.y0, 420, 900, -60, 900], 60, { hue: 42, a: 1.1 }); Object.defineProperty(this, 'motesK', { get: () => smooth(0.05, 0.6, this.open) });
    this.birds = Array.from({ length: 4 }, (_, i) => ({ x: rand(110, 240), y: rand(400, 470), v: rand(14, 26), ph: rand(TAU), s: rand(0.6, 0.9) }));
  }
  get angle() { return this.open * 1.38; }
  /** Coins du battant (il pivote sur la gauche et vient vers nous en s'ouvrant). */
  panel() { const a = this.angle; const w = DW * Math.cos(a); const d = Math.sin(a) * 26; return [[D.x0, D.y0], [D.x0 + w, D.y0 - d], [D.x0 + w, D.y1 + d], [D.x0, D.y1]]; }
  onPanel(u, v) { const P = this.panel(); const top = [lerp(P[0][0], P[1][0], u), lerp(P[0][1], P[1][1], u)], bot = [lerp(P[3][0], P[2][0], u), lerp(P[3][1], P[2][1], u)]; return [lerp(top[0], bot[0], v), lerp(top[1], bot[1], v)]; }
  get handle() { const [x, y] = this.onPanel(0.88, 0.53); return { x, y }; }
  async enter() {
    G.fadeColor = null; camSet(176, 540, 1.24); audio.loop('room', true, 0.2); audio.loop('rain', false); audio.loop('wind', true, 0.25); audio.open(0.05); if (!audio.musicOn) audio.startMusic(); audio.setWarm(Math.max(0.78, G.warm));
    if (!this.opts.replay) await card('Deuxième partie', 'Dehors', 2.6);
    stamp('le lendemain'); await sleep(1.4); this.hero.lookX = -0.1;
    await say('Bon.', { hold: 1.2 });
    this.hint = { kind: 'drag', x: this.handle.x + 4, y: this.handle.y + 26, x2: this.handle.x + 40, y2: this.handle.y + 26, label: 'Tourne la clé', delay: 2, ly: 760 };
    await until(() => this.clicks >= 2); this.hint = null; await sleep(0.4);
    this.hint = { kind: 'drag', x: this.handle.x, y: this.handle.y, x2: this.handle.x - 90, y2: this.handle.y, label: 'Tire la poignée', delay: 1.6, ly: 760 };
    await until(() => this.open > 0.96); this.hint = null;
    // la lumière entre d'un coup : on ferme les yeux, on respire
    const h = this.hero; h.grab('b', null); audio.swell(1, 6); audio.arp([4, 7, 9, 11, 14, 16], { kind: 'harp', vel: 0.22, gap: 0.12 }); audio.open(0.9); audio.loop('wind', true, 0.6, 3);
    G.flash = 0.9; G.flashAt = { x: 175, y: 520 }; G.flashH = 44; haptic('soft'); camTo(176, 548, 1.18, 0.4);
    h.closeT = 1; h.perkT = 1; h.smileX = 0.4; await sleep(2.2); h.closeT = 0; await sleep(0.6);
    await say('Ça sent la pluie.', { hold: 2 }); h.blushX = 0.2; await sleep(0.4);
    await say('Allez.', { hold: 1.2 });
    // il sort, et la lumière l'avale
    this.walking = true; G.fadeColor = '#fff1d6'; await sleep(2.4); this.dir.next();
  }
  update(dt) {
    const h = this.hero; h.update(dt);
    this.key = lerp(this.key, this.drag?.kind === 'key' ? this.key : this.keyT, 1 - Math.exp(-dt * 10));
    if (this.drag?.kind !== 'door') { const T = this.open > 0.3 ? 1 : 0; this.openV += ((T - this.open) * (T ? 18 : 60) - this.openV * (T ? 4.5 : 10)) * dt; this.open = clamp(this.open + this.openV * dt, 0, 1); }
    // la main va sur la poignée quand on la tient
    if (this.drag?.kind === 'door' && this.open < 0.4) { const hd = this.handle; h.grab('b', hd.x, hd.y, 1); h.setHand('b', 'grip'); } else if (this.open > 0.3) { h.grab('b', null); h.setHand('b', 'relax'); }
    if (this.walking) { this.walk = Math.min(1, this.walk + dt / 2.4); h.gait = 1; h.gph = (h.gph || 0) + dt * 7; h.x = lerp(284, 176, easeInOut(this.walk)); h.s = lerp(1.2, 0.95, this.walk); h.y = 690 - 52 * h.s - this.walk * 30; G.fadeT = smooth(0.35, 1, this.walk); }
    for (const b of this.birds) { b.x += b.v * dt; b.ph += dt * 9; if (b.x > 270) { b.x = 90; b.y = rand(400, 470); } }
    if (this.open > 0.5 && Math.random() < dt * 0.5) audio.bird(rand(-0.5, 0.2), rand(0.9, 1.2));
  }
  down(p) {
    const hd = this.handle;
    if (this.clicks < 2 && dist(p.x, p.y, hd.x, hd.y + 24) < 50) { this.drag = { kind: 'key', x0: p.x, k0: this.key }; audio.note(16, { kind: 'glass', vel: 0.12 }); audio.note(18, { kind: 'glass', vel: 0.1, delay: 0.05 }); return; }
    if (this.clicks >= 2 && dist(p.x, p.y, hd.x, hd.y) < 70) { this.drag = { kind: 'door', x0: p.x, k0: this.open }; audio.creak(0.5); haptic('tick'); }
  }
  move(p) {
    const d = this.drag; if (!d) return; G.idle = 0;
    if (d.kind === 'key') { const k = clamp(d.k0 + (p.x - d.x0) / 46, 0, 1); this.key = k; const c = k > 0.95 ? 2 : k > 0.45 ? 1 : 0; if (c > this.clicks) { this.clicks = c; audio.thock(c === 2 ? 380 : 300, 0.16); audio.hiss({ f: 5000, q: 3, a: 0.06, dec: 0.02 }); haptic('tick'); } }
    if (d.kind === 'door') { const k = clamp(d.k0 + (d.x0 - p.x) / 150, 0, 1); this.openV = (k - this.open) / Math.max(G.dt, 0.008); this.open = k; audio.creak(Math.abs(p.vx) / 300); }
  }
  up() { const d = this.drag; this.drag = null; if (d?.kind === 'key') this.keyT = this.clicks >= 2 ? 1 : 0; if (d?.kind === 'door' && this.open > 0.3) { audio.whoosh(0.08); haptic('soft'); } }
  outside(ctx) {
    // ce qu'on voit par la porte : la rue mouillée du matin, le soleil au bout
    morningSky(ctx, D.y0, 600, 1, true); clouds(ctx, [{ x: 140, y: 430, w: 110, h: 12, v: 4, s: 3 }, { x: 420, y: 470, w: 80, h: 9, v: 6, s: 4 }], G.t);
    fill(ctx, 'M100 600 L100 520 L124 520 L124 500 L150 500 L150 540 L170 540 L170 510 L196 494 L222 510 L222 530 L250 530 L250 600 Z', '#3b3466', 1, 81, 0.4);
    stroke(ctx, 'M100 520 L124 520 L124 500 L150 500 L150 540 L170 540 L170 510 L196 494 L222 510 L222 530 L250 530', { w: 1, a: 0.4, double: false });
    ctx.fillStyle = '#f2c27a'; for (const [wx, wy] of [[110, 532], [136, 512], [180, 552], [204, 522], [232, 548]]) { ctx.globalAlpha = 0.6; ctx.fillRect(wx, wy, 4, 6); } ctx.globalAlpha = 1;
    const g = ctx.createLinearGradient(0, 600, 0, 690); g.addColorStop(0, '#5a4a76'); g.addColorStop(1, '#2a2650'); ctx.fillStyle = g; ctx.fillRect(D.x0, 600, DW, 90);
    stroke(ctx, 'M100 612 L250 612 M100 640 L250 646', { w: 1, a: 0.3, double: false }); // le trottoir
    for (const b of this.birds) bird(ctx, b.x, b.y, b.s, b.ph);
    stroke(ctx, 'M140 600 L140 560 M132 566 Q140 540 148 566', { w: 1.2, a: 0.5, double: false }); // un réverbère
  }
  draw(ctx) {
    const v = view(); floor(ctx, D.y1);
    // le mur de l'entrée : un portemanteau, une écharpe, une plante, le tapis
    stroke(ctx, 'M30 420 L84 420 M38 420 l0 10 M60 420 l0 10 M80 420 l0 10', { w: 1.4, seed: 301 });
    obj(ctx, 'M56 428 Q48 470 54 520 L66 520 Q62 470 64 428 Z', { w: 1.3, seed: 302, wash: 'rose', wa: 0.5 }); stroke(ctx, 'M54 506 l12 0 M55 512 l11 0', { w: 0.8, a: 0.5, double: false });
    obj(ctx, 'M74 430 Q86 470 80 560 L72 560 Q74 480 70 430 Z', { w: 1.3, seed: 303, wash: 'ciel', wa: 0.4 });
    plant(ctx, 330, 690, 0.9, Math.sin(G.t * 0.8) * 0.03);
    obj(ctx, `M${D.x0 - 6} ${D.y1 + 2} L${D.x1 + 6} ${D.y1 + 2} L${D.x1 + 26} ${D.y1 + 22} L${D.x0 - 26} ${D.y1 + 22} Z`, { w: 1.2, seed: 304, wash: 'peche', wa: 0.35 });
    handText(ctx, 'bonjour', D.x0 + 38, D.y1 + 17, { size: 13, font: 'Caveat', color: INK, a: 0.6, seed: 3 });
    // l'ouverture : dehors quand le battant s'écarte
    if (this.open > 0.002) { ctx.save(); ctx.beginPath(); ctx.rect(D.x0, D.y0, DW, D.y1 - D.y0); ctx.clip(); this.outside(ctx); ctx.restore(); }
    else fill(ctx, `M${D.x0} ${D.y0} L${D.x1} ${D.y0} L${D.x1} ${D.y1} L${D.x0} ${D.y1} Z`, '#1a1840');
    // le chambranle
    stroke(ctx, `M${D.x0 - 8} ${D.y1} L${D.x0 - 8} ${D.y0 - 8} L${D.x1 + 8} ${D.y0 - 8} L${D.x1 + 8} ${D.y1} M${D.x0} ${D.y1} L${D.x0} ${D.y0} L${D.x1} ${D.y0} L${D.x1} ${D.y1}`, { w: 1.6, seed: 305 });
    // le battant, en perspective
    const P = this.panel(); const pd = `M${N(P[0][0])} ${N(P[0][1])} L${N(P[1][0])} ${N(P[1][1])} L${N(P[2][0])} ${N(P[2][1])} L${N(P[3][0])} ${N(P[3][1])} Z`;
    obj(ctx, pd, { w: 1.6, seed: 306, fill: '#2b2552', wash: 'peche', wa: 0.25 });
    const inset = (u0, v0, u1, v1) => { const a = this.onPanel(u0, v0), b = this.onPanel(u1, v0), c = this.onPanel(u1, v1), d = this.onPanel(u0, v1); return `M${N(a[0])} ${N(a[1])} L${N(b[0])} ${N(b[1])} L${N(c[0])} ${N(c[1])} L${N(d[0])} ${N(d[1])} Z `; };
    if (Math.cos(this.angle) > 0.12) { stroke(ctx, inset(0.14, 0.07, 0.86, 0.44) + inset(0.14, 0.56, 0.86, 0.93), { w: 1, a: 0.55, double: false, seed: 307 });
      // poignée, serrure et clé (avec son porte-clés étoile)
      const hd = this.handle; stroke(ctx, `M${N(hd.x + 6)} ${N(hd.y)} L${N(hd.x - 12)} ${N(hd.y + 1)}`, { w: 3, seed: 308 }); const [kx, ky] = this.onPanel(0.88, 0.6);
      ctx.save(); ctx.translate(kx, ky); ctx.rotate(this.key * Math.PI / 2); stroke(ctx, 'M0 -2 L0 8 M-4 10 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', { w: 1.4, double: false, halo: 0.6 }); ctx.restore();
      if (this.open < 0.2) { const sw = Math.sin(G.t * 3 + this.key * 6) * (1 - this.key) * 0.3; stroke(ctx, `M${N(kx)} ${N(ky + 14)} l${N(sw * 8)} 10 l-4 4 l5 1 l1 5 l3 -4 l5 1 l-3 -4 l4 -4 l-5 0 z`, { w: 1, a: 0.85, double: false, color: '#f6d27a' }); } }
    // le personnage
    this.hero.draw(ctx);
  }
  light(ctx) {
    const o = this.open;
    if (o < 0.02) { // un fil de lumière sous la porte et par le trou de serrure
      ctx.fillStyle = 'hsla(42,90%,72%,0.5)'; ctx.fillRect(D.x0, D.y1 - 1.5, DW, 1.5); glow(ctx, (D.x0 + D.x1) / 2, D.y1, 70, 42, 0.12); const [kx, ky] = this.onPanel(0.88, 0.6); glow(ctx, kx, ky, 8, 44, 0.5); return; }
    const P = this.panel(); const ox = P[1][0];
    // la lumière qui se répand sur le sol de l'entrée, et des rayons dans la poussière
    const g = ctx.createLinearGradient(0, D.y1, 0, 900); g.addColorStop(0, `hsla(42,90%,74%,${0.3 * o})`); g.addColorStop(1, 'hsla(38,90%,60%,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, D.y1); ctx.lineTo(D.x1, D.y1); ctx.lineTo(D.x1 + 170, 900); ctx.lineTo(ox - 120, 900); ctx.closePath(); ctx.fill();
    shafts(ctx, [ox, D.y0 + 20, D.x1, D.y0 + 20], [ox - 60, 900, D.x1 + 200, 900], 42, 0.1 * o, G.t, 8, 11);
    glow(ctx, 176, 560, 220 * o, 42, 0.3 * o); glow(ctx, 176, 600, 70, 46, 0.4 * o); reflect(ctx, 176, D.y1, 80, 140, 0.18 * o, 42);
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.5 + o * 0.3, G.t, [44, 30], Math.sin(this.hero.ph)); glow(ctx, c.x - 10, c.y - 40, 90, 42, 0.18 * o);
  }
}

// ---------- Les flaques ----------
const GROUND = 652; const HX = 128; const SPEED = 92; const AIR = 0.72;
function buildStreet() {
  const R = seeded(7); const near = []; let x = -40; let i = 0;
  const shops = [['boulangerie', 'peche'], ['fleurs', 'rose'], ['café', 'or'], ['livres', 'ciel']];
  while (x < 1500) { const w = 96 + R() * 80; const top = 300 + R() * 150; near.push({ x, w, top, shop: i % 2 === 0 ? shops[(i / 2) % shops.length] : null, hue: R(), win: R() }); x += w + (R() < 0.3 ? 40 + R() * 60 : 6); i++; }
  const far = []; x = -60; while (x < 1500) { const w = 50 + R() * 70; far.push({ x, w, top: 400 + R() * 110 }); x += w; }
  return { near, far, period: 1500 };
}
const STREET = buildStreet();
function streetPaths() {
  // les façades proches : contour, fenêtres (cadres), portes et auvents ; tout est dessiné une fois puis translaté
  let walls = '', wins = '', lit = []; const awn = [];
  for (const b of STREET.near) {
    walls += `M${N(b.x)} ${GROUND - 12} L${N(b.x)} ${N(b.top)} L${N(b.x + b.w)} ${N(b.top)} L${N(b.x + b.w)} ${GROUND - 12} `;
    walls += `M${N(b.x - 4)} ${N(b.top)} L${N(b.x + b.w + 4)} ${N(b.top)} `;
    const cols = Math.max(2, Math.floor(b.w / 38)); const gap = b.w / cols;
    for (let r = 0; r * 70 + b.top + 30 < GROUND - 140; r++) for (let c = 0; c < cols; c++) { const wx = b.x + gap * c + gap / 2 - 10, wy = b.top + 30 + r * 70; wins += `M${N(wx)} ${N(wy)} l20 0 l0 30 l-20 0 z M${N(wx + 10)} ${N(wy)} l0 30 `; if ((c * 7 + r * 3 + Math.floor(b.win * 10)) % 5 === 0) lit.push([wx, wy]); }
    if (b.shop) { const ax = b.x + 8, aw = b.w - 16, ay = GROUND - 120; awn.push({ x: ax, w: aw, y: ay, name: b.shop[0], wash: b.shop[1] }); wins += `M${N(ax + 6)} ${GROUND - 12} L${N(ax + 6)} ${ay + 24} L${N(ax + aw - 6)} ${ay + 24} L${N(ax + aw - 6)} ${GROUND - 12} `; }
    else wins += `M${N(b.x + b.w / 2 - 14)} ${GROUND - 12} l0 -52 q14 -12 28 0 l0 52 `;
  }
  let far = 'M-60 640 '; for (const b of STREET.far) far += `L${N(b.x)} ${N(b.top)} L${N(b.x + b.w)} ${N(b.top)} `; far += 'L1500 640 Z';
  return { walls, wins, lit, awn, far };
}
const SP = streetPaths();
export class Flaques {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.S = 0; this.jy = 0; this.air = -1; this.land = 0; this.splashes = 0; this.combo = 0; this.joy = 0; this.waves = []; this.crowns = []; this.noteI = 0; this.big = null; this.stopped = false; this.started = false;
    this.hero = new Hero({ x: HX, y: GROUND - 52 * 1.05, s: 1.05, pose: 'stand' }); this.hero.boots = '#e7bf4c'; this.hero.hunchK = 0.2;
    this.puddles = []; this.nextP = 360; this.pigeons = [];
    this.cloudL = [{ x: 0, y: 150, w: 180, h: 18, v: 6, s: 1 }, { x: 320, y: 230, w: 130, h: 12, v: 9, s: 2 }, { x: 600, y: 110, w: 220, h: 20, v: 4, s: 5 }];
    this.flock = Array.from({ length: 5 }, (_, i) => ({ x: -60 - i * 26, y: 200 + (i % 2) * 14 + i * 4, ph: rand(TAU), s: 0.8 }));
    this.motes = new Motes([180, 60, 400, 60, 400, 700, 60, 700], 40, { hue: 40, a: 0.9 });
    for (let i = 0; i < 3; i++) this.addPuddle();
  }
  addPuddle() { const w = rand(54, 84); this.puddles.push({ x: this.nextP, w, done: false, wob: 0 }); if (Math.random() < 0.45) this.pigeons.push({ x: this.nextP + rand(60, 120), y: GROUND, ph: rand(TAU), fly: 0, vx: 0, vy: 0 }); this.nextP += rand(250, 360); }
  async enter() {
    camSet(200, 470, 1); audio.loop('room', false); audio.loop('wind', true, 0.5); audio.open(1); if (!audio.musicOn) audio.startMusic();
    await until(() => G.fade < 0.02); G.fadeColor = null; stamp('la rue, après la pluie'); this.started = true;
    this.hint = { kind: 'tap', x: 200, y: 600, label: 'Touche pour sauter', delay: 3, ly: 760 };
    await until(() => this.splashes >= 1); this.hint = null;
    await until(() => this.splashes >= 6); await sleep(0.4);
    // la grande flaque : la piscine
    this.big = { x: this.S + 520, w: 210, done: false, wob: 0 }; this.puddles = this.puddles.filter((p) => p.x < this.big.x - 300);
    await until(() => this.stopped); this.hero.lookX = 0.3; await sleep(0.5); await say('Oh.', { hold: 1 }); this.hero.smileX = 0.5;
    this.hint = { kind: 'tap', x: this.big.x - this.S, y: GROUND + 4, label: 'Touche pour plonger', delay: 0.8, ly: 760 };
    await until(() => this.big.done); this.hint = null;
    await sleep(0.6); const first = await gather(this, 'flaque', this.hero.chest());
    if (!first) return;
    warmTo(0.84); await sleep(0.6); await say('Elle est un peu petite, la piscine.', { hold: 2.4 }); this.hero.smileX = 0.6; await say('Mais elle est bien.', { hold: 2 }); await sleep(0.4); this.dir.next();
  }
  jump(bigJump = false) {
    if (this.air >= 0 || this.landingT > 0) return; this.air = 0; this.airDur = bigJump ? 1.5 : AIR; this.H = bigJump ? 170 : 84; this.bigJ = bigJump; audio.whoosh(0.05); haptic('tick');
    if (bigJump) { this.target = this.big.x; this.from = this.S; }
  }
  update(dt) {
    const h = this.hero; const walking = this.started && !this.stopped && !(this.big?.done);
    // l'arrêt au bord de la grande flaque
    if (this.big && !this.stopped && this.air < 0 && this.big.x - this.big.w / 2 - (this.S + HX) < 60) this.stopped = true;
    if (this.air >= 0) {
      let slow = 1; if (this.bigJ) { const u = this.air / this.airDur; slow = 1 - 0.6 * Math.exp(-(((u - 0.5) / 0.14) ** 2)); } // ralenti au sommet
      this.air += dt * slow; const u = clamp(this.air / this.airDur, 0, 1); this.jy = -4 * this.H * u * (1 - u);
      if (this.bigJ) this.S = lerp(this.from, this.target - HX, easeInOut(u)); else this.S += SPEED * 1.15 * dt;
      h.gait = 0; h.blend('stand', this.bigJ ? 'crouch' : 'jump', Math.min(1, u * 5) * (u < 0.85 ? 1 : (1 - u) / 0.15 * 0.6 + 0.4));
      if (u >= 1) this.landed();
    } else {
      if (walking) this.S += SPEED * dt; this.jy = 0;
      this.landingT = Math.max(0, (this.landingT || 0) - dt); const lk = this.landingT > 0 ? Math.sin((this.landingT / 0.22) * Math.PI) : 0;
      h.blend('stand', 'crouch', lk * 0.8); h.gait = walking ? 1 - lk : 0; if (walking) h.gph = (h.gph || 0) + dt * 7.4;
    }
    h.y = GROUND - 52 * h.s + this.jy; h.update(dt);
    // décor qui vit
    while (this.nextP < this.S + 900 && !this.big) this.addPuddle();
    this.puddles = this.puddles.filter((p) => p.x > this.S - 200); for (const p of this.puddles) p.wob = Math.max(0, p.wob - dt * 1.5); if (this.big) this.big.wob = Math.max(0, this.big.wob - dt * 0.8);
    this.waves = this.waves.filter((w) => G.t - w.t < 1.2); this.crowns = this.crowns.filter((c) => G.t - c.t < 0.6);
    for (const b of this.pigeons) { if (!b.fly && Math.abs(b.x - (this.S + HX)) < 70) { b.fly = 1; b.vx = rand(60, 140); b.vy = rand(-180, -120); audio.bird(0.3, 0.8); audio.hiss({ f: 1200, q: 0.6, a: 0.05, dec: 0.2 }); } if (b.fly) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy *= Math.exp(-dt * 0.4); } b.ph += dt * (b.fly ? 22 : 3); }
    this.pigeons = this.pigeons.filter((b) => b.y > -100 && b.x > this.S - 100);
    for (const f of this.flock) { f.x += dt * 30; f.ph += dt * 8; if (f.x > 520) { f.x = -80; } }
    if (Math.random() < dt * 0.4) audio.bird(rand(-0.6, 0.6), rand(0.9, 1.25));
    this.joy = lerp(this.joy, Math.min(1, this.splashes / 6), 1 - Math.exp(-dt * 1.5));
  }
  landed() {
    const h = this.hero; this.air = -1; this.jy = 0; this.landingT = 0.22; const fx = this.S + HX + 6;
    const hitP = this.bigJ ? this.big : [...this.puddles].find((p) => !p.done && Math.abs(p.x - fx) < p.w / 2 + 14);
    if (!hitP) { audio.thock(110, 0.15); this.combo = 0; return; }
    hitP.done = true; hitP.wob = 1; const big = this.bigJ; const n = this.splashes++; this.combo++;
    const sx = hitP.x - this.S, sy = GROUND + 6; const k = big ? 2.2 : 1 + Math.min(this.combo, 5) * 0.12;
    audio.splash(k, (sx - 200) / 200); const MEL = [7, 9, 11, 12, 14, 16, 18];
    if (big) { audio.arp([7, 11, 14, 16, 18, 21], { kind: 'kalimba', vel: 0.3, gap: 0.08 }); G.shake = 0.6; haptic('strong'); h.closeT = 1; h.perkT = 1; h.smileX = 0.7; }
    else { audio.note(audio.snap(MEL[Math.min(n, MEL.length - 1)] + (this.combo > 2 ? 2 : 0)), { kind: 'kalimba', vel: 0.3, pan: (sx - 200) / 200 }); audio.note(audio.snap(MEL[Math.min(n, MEL.length - 1)] + 4), { kind: 'glass', vel: 0.12, delay: 0.08 }); haptic('soft'); h.smileX = Math.min(0.6, 0.1 + n * 0.08); }
    // la gerbe : des gouttes irisées, une couronne, des ronds dans l'eau
    const hues = [188, 200, 172, 214, 44, 330];
    for (let i = 0; i < (big ? 120 : 40); i++) { const a = -Math.PI / 2 + rand(-1.25, 1.25); const sp = rand(120, 330) * (big ? 1.5 : 1) * k * 0.8; G.P.add(sx + rand(-10, 10), sy - 4, Math.cos(a) * sp, Math.sin(a) * sp, { h: hues[i % hues.length], life: rand(0.6, 1.2), k: 1, s: rand(1.2, 2.6), drag: 0.5, grav: 620, tur: 0, a: 0.9 }); }
    burst(G.P, sx, sy - 20, { n: big ? 30 : 10, speed: 50, hues, life: 1.8, k: 4, s: 3, grav: -10 });
    this.crowns.push({ x: sx, y: sy, t: G.t, k: big ? 2 : 1 }); for (let i = 0; i < (big ? 4 : 2); i++) this.waves.push({ x: hitP.x, w: hitP.w, t: G.t + i * 0.18 });
    if (big) { peak({ x: sx, y: sy - 60 }, 'flaque'); this.rainbow = G.t; }
    else if (n === 2 || n === 4) { this.rainbow = G.t; }
  }
  down(p) { if (!this.started) return; if (this.big && this.stopped) { if (!this.big.done && this.air < 0) this.jump(true); return; } this.jump(false); }
  puddle(ctx, p, sx) {
    const rx = p.w / 2, ry = 8 + p.w * 0.04; const wob = p.wob ? Math.sin(G.t * 30) * p.wob * 1.5 : 0;
    ctx.save(); ctx.beginPath(); ctx.ellipse(sx, GROUND + 8, rx + wob, ry - wob * 0.3, 0, 0, TAU); ctx.clip();
    const g = ctx.createLinearGradient(0, GROUND, 0, GROUND + 20); g.addColorStop(0, '#f2c899'); g.addColorStop(0.5, '#9a7aa6'); g.addColorStop(1, '#3a3a78'); ctx.fillStyle = g; ctx.globalAlpha = 0.85; ctx.fillRect(sx - rx - 4, GROUND - 4, p.w + 8, 30); ctx.globalAlpha = 1;
    // le reflet du personnage quand il passe au-dessus
    const h = this.hero; if (Math.abs(sx - HX) < rx + 30) { ctx.globalAlpha = 0.35; ctx.translate(0, (GROUND + 8) * 2); ctx.scale(1, -1); h.draw(ctx); }
    ctx.restore(); ctx.globalAlpha = 1;
    stroke(ctx, `M${N(sx - rx)} ${GROUND + 8} Q${N(sx)} ${N(GROUND + 8 + ry * 1.6)} ${N(sx + rx)} ${GROUND + 8}`, { w: 1, a: 0.6, double: false, halo: 0.5 });
    stroke(ctx, `M${N(sx - rx * 0.5)} ${GROUND + 5} L${N(sx + rx * 0.2)} ${GROUND + 5}`, { w: 1.4, a: 0.6, double: false, halo: 0.8, color: '#fff2d6' });
  }
  draw(ctx) {
    const v = view(); const S = this.S;
    morningSky(ctx, v.y0 - 10, GROUND); clouds(ctx, this.cloudL, G.t);
    for (const f of this.flock) bird(ctx, f.x, f.y + Math.sin(f.ph * 0.3) * 3, f.s, f.ph);
    // loin : la ville en silhouette, lavande
    const mod = (a, m) => ((a % m) + m) % m;
    for (const [k, col, a, seed] of [[0.25, '#4b3f78', 0.9, 401]]) { const off = mod(S * k, STREET.period); for (const o of [-off, -off + STREET.period]) { ctx.save(); ctx.translate(o, 0); fill(ctx, SP.far, col, a, seed, 0.3); ctx.restore(); } }
    // près : les façades (translatées pour ne pas recalculer les tracés)
    const off = mod(S * 0.75, STREET.period);
    for (const o of [-off, -off + STREET.period]) { if (o > v.x1 || o + STREET.period < v.x0 - 20) continue; ctx.save(); ctx.translate(o, 0);
      for (const b of STREET.near) { if (b.x + o > v.x1 || b.x + b.w + o < v.x0) continue; fill(ctx, `M${N(b.x)} ${GROUND - 12} L${N(b.x)} ${N(b.top)} L${N(b.x + b.w)} ${N(b.top)} L${N(b.x + b.w)} ${GROUND - 12} Z`, '#232052', 1, Math.floor(b.x), 0.5); }
      ctx.fillStyle = '#f2c27a'; for (const [wx, wy] of SP.lit) { if (wx + o < v.x0 - 30 || wx + o > v.x1) continue; ctx.globalAlpha = 0.28 + 0.08 * Math.sin(G.t * 0.5 + wx); ctx.fillRect(wx + 1, wy + 1, 18, 28); } ctx.globalAlpha = 1;
      stroke(ctx, SP.walls, { w: 1.5, seed: 402 }); stroke(ctx, SP.wins, { w: 1, a: 0.55, double: false, seed: 403 });
      for (const a of SP.awn) { if (a.x + o > v.x1 || a.x + a.w + o < v.x0) continue; const d = `M${N(a.x)} ${a.y} L${N(a.x + a.w)} ${a.y} L${N(a.x + a.w + 8)} ${a.y + 24} L${N(a.x - 8)} ${a.y + 24} Z`;
        obj(ctx, d, { w: 1.3, seed: Math.floor(a.x), fill: '#3a2f5a', wash: a.wash, wa: 0.35 + this.joy * 0.4 }); let st = ''; for (let i = 1; i < 6; i++) { const x = a.x + (a.w * i) / 6; st += `M${N(x)} ${a.y} L${N(x + (i - 3) * 2.6)} ${a.y + 24} `; } stroke(ctx, st, { w: 0.8, a: 0.5, double: false });
        handText(ctx, a.name, a.x + a.w / 2 - a.name.length * 4, a.y - 8, { size: 16, font: 'Caveat', color: INK, a: 0.8, seed: 5 }); }
      ctx.restore(); }
    // le trottoir, la bordure, la chaussée mouillée
    const sw = `M${N(v.x0 - 10)} ${GROUND - 12} L${N(v.x1 + 10)} ${GROUND - 12} L${N(v.x1 + 10)} 722 L${N(v.x0 - 10)} 722 Z`; fill(ctx, sw, '#2a2656', 1, 404, 0.6);
    let tiles = ''; const to = mod(S, 60); for (let x = -to - 60; x < v.x1 + 60; x += 60) tiles += `M${N(x)} ${GROUND - 12} L${N(x - 20)} 722 `; stroke(ctx, tiles, { w: 0.8, a: 0.22, double: false });
    stroke(ctx, `M${N(v.x0 - 10)} ${GROUND - 12} L${N(v.x1 + 10)} ${GROUND - 12} M${N(v.x0 - 10)} 722 L${N(v.x1 + 10)} 722 M${N(v.x0 - 10)} 730 L${N(v.x1 + 10)} 730`, { w: 1.4, seed: 405 });
    const rd = ctx.createLinearGradient(0, 730, 0, v.y1); rd.addColorStop(0, '#2c2a5e'); rd.addColorStop(1, '#16163c'); ctx.fillStyle = rd; ctx.fillRect(v.x0 - 10, 730, v.x1 - v.x0 + 20, v.y1 - 730);
    let dash = ''; const dO = mod(S * 1.0, 90); for (let x = -dO - 90; x < v.x1 + 90; x += 90) dash += `M${N(x)} 800 L${N(x + 44)} 800 `; stroke(ctx, dash, { w: 2, a: 0.4, double: false });
    // réverbères et arbres (au rythme du trottoir)
    const lo = mod(S, 340); for (let x = -lo + 60; x < v.x1 + 340; x += 340) { stroke(ctx, `M${N(x)} ${GROUND - 12} L${N(x)} 470 Q${N(x)} 452 ${N(x + 18)} 452 M${N(x + 10)} 452 l16 0 l-4 10 l-8 0 z`, { w: 1.5, seed: 406 }); }
    // flaques
    for (const p of this.puddles) { const sx = p.x - S; if (sx > v.x0 - 100 && sx < v.x1 + 100) this.puddle(ctx, p, sx); }
    if (this.big) { const sx = this.big.x - S; if (sx < v.x1 + 140) this.puddle(ctx, this.big, sx); }
    // pigeons
    for (const b of this.pigeons) { const x = b.x - S; if (x < v.x0 - 40 || x > v.x1 + 40) continue; if (b.fly) bird(ctx, x, b.y - 10, 1.2, b.ph); else { const peck = Math.max(0, Math.sin(b.ph)) * 3; fill(ctx, `M${N(x - 9)} ${GROUND - 6} Q${N(x - 8)} ${GROUND - 16} ${N(x + 2)} ${GROUND - 16} Q${N(x + 9)} ${N(GROUND - 22 + peck)} ${N(x + 12)} ${N(GROUND - 15 + peck)} L${N(x + 6)} ${GROUND - 6} Z`, '#3d3a62', 1, 3, 0); stroke(ctx, `M${N(x - 9)} ${GROUND - 6} Q${N(x - 8)} ${GROUND - 16} ${N(x + 2)} ${GROUND - 16} Q${N(x + 9)} ${N(GROUND - 22 + peck)} ${N(x + 12)} ${N(GROUND - 15 + peck)} M${N(x - 2)} ${GROUND - 6} l0 6 M${N(x + 3)} ${GROUND - 6} l0 6`, { w: 1, double: false, halo: 0.5 }); } }
    this.hero.draw(ctx);
    // la couronne d'eau, au premier plan
    for (const c of this.crowns) { const u = (G.t - c.t) / 0.6; let d = ''; const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1)) * Math.PI; const r = (18 + u * 30) * c.k; const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r * 0.25; d += `M${N(x)} ${N(y)} l${N(Math.cos(a) * 6 * c.k)} ${N(-(14 + 10 * Math.sin(i)) * c.k * Math.sin(u * Math.PI))} `; } stroke(ctx, d, { w: 1.3, a: (1 - u) * 0.9, double: false, halo: 0.8, color: '#dff2ff' }); }
  }
  light(ctx) {
    const S = this.S; const j = this.joy;
    // le soleil au bout de la rue : un grand halo, des rayons qui traversent tout
    glow(ctx, 300, 250, 420, 36, 0.2 + j * 0.1); glow(ctx, 300, 250, 140, 42, 0.4); glow(ctx, 300, 250, 44, 48, 0.95); glow(ctx, 200, 520, 380, 30, 0.12); // soleil, et l'horizon qui rougeoie
    shafts(ctx, [240, 230, 380, 230], [-160, 900, 400, 900], 40, 0.05 + j * 0.03, G.t, 9, 21);
    reflect(ctx, 330, 730, 60, 160, 0.22, 40);
    for (const p of this.puddles) { const sx = p.x - S; glow(ctx, sx, GROUND + 8, p.w * 0.7, 40, 0.1 + p.wob * 0.3); }
    if (this.big) { const sx = this.big.x - S; glow(ctx, sx, GROUND + 8, 140, 44, 0.15 + this.big.wob * 0.4); }
    for (const w of this.waves) { const u = (G.t - w.t) / 1.2; if (u < 0) continue; ctx.globalAlpha = (1 - u) * 0.7; ctx.strokeStyle = hsl(195, 85); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(w.x - S, GROUND + 8, 6 + u * w.w * 0.45, 2 + u * 7, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    if (this.rainbow && G.t - this.rainbow < 4) { const u = (G.t - this.rainbow) / 4; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); rainbowArc(ctx, HX + 60, GROUND + 10, this.big?.done ? 220 : 110, Math.min(1, u * 3), this.big?.done ? 34 : 18); ctx.restore(); }
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.5 + j * 0.4, G.t, [44, 190], Math.sin(this.hero.ph));
  }
}
