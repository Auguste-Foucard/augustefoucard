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
import { Street, Clouds, Petals, Birds, skyGrad, faintStars, drawPuddle, drawBlossomBranch, drawTree, drawLamp, lampLight, lifeK, mixc } from './world.js';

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
    if (!this.opts.replay) await card('Deuxième partie', 'L’air de rien', 2.6);
    stamp('le lendemain'); this.hero.lookX = -0.1;
    /* la clé est là dès que le carton se lève : l'aide aussi (la flèche couvre toute la course : 44 unités pour deux crans) */
    this.hint = { kind: 'drag', key: 'porte-cle', x: this.handle.x + 4, y: this.handle.y + 26, x2: this.handle.x + 60, y2: this.handle.y + 26, label: 'Tourne la clé', lx: this.handle.x - 44, ly: this.handle.y + 34 };
    say('Bon.', { hold: 1.2 });
    await until(() => this.clicks >= 2); this.hint = null; await sleep(0.2);
    this.hint = { kind: 'drag', key: 'porte-poignee', x: this.handle.x, y: this.handle.y, x2: this.handle.x - 90, y2: this.handle.y, label: 'Tire la poignée', lx: this.handle.x - 50, ly: this.handle.y + 34 };
    await until(() => this.open > 0.96); this.hint = null; this.opened = true; this.drag = null; /* la porte est ouverte : on ne la referme plus */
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
    const h = this.hero; h.update(dt); if (this.open < 0.002 && !this.warm) { const W = doorWorld(); this.warm = W.street.prewarm(W.S, { x0: -150, x1: 550 }); }
    this.key = lerp(this.key, this.drag?.kind === 'key' ? this.key : this.keyT, 1 - Math.exp(-dt * 10));
    if (this.drag?.kind !== 'door') { const T = this.open > 0.3 ? 1 : 0; this.openV += ((T - this.open) * (T ? 18 : 60) - this.openV * (T ? 4.5 : 10)) * dt; this.open = clamp(this.open + this.openV * dt, 0, 1); }
    // la main va sur la poignée quand on la tient
    if (this.drag?.kind === 'door' && this.open < 0.4) { const hd = this.handle; h.grab('b', hd.x, hd.y, 1); h.setHand('b', 'grip'); } else if (this.open > 0.3) { h.grab('b', null); h.setHand('b', 'relax'); }
    if (this.walking) { this.walk = Math.min(1, this.walk + dt / 2.4); h.gait = 1; h.gph = (h.gph || 0) + dt * 7; h.x = lerp(284, 176, easeInOut(this.walk)); h.s = lerp(1.2, 0.95, this.walk); h.y = 690 - 52 * h.s - this.walk * 30; G.fadeT = smooth(0.35, 1, this.walk); }
    for (const b of this.birds) { b.x += b.v * dt; b.ph += dt * 9; if (b.x > 270) { b.x = 90; b.y = rand(400, 470); } }
    if (this.open > 0.5 && Math.random() < dt * 0.5) audio.bird(rand(-0.5, 0.2), rand(0.9, 1.2));
    // aide invisible : si l'on hésite, la clé frémit dans la serrure (petit tic métallique), puis la poignée bouge et un fil de lumière passe
    const n = G.touching || this.drag ? 0 : (G.nudge || 0); this.nudgeK = lerp(this.nudgeK || 0, n, 1 - Math.exp(-dt * (n > (this.nudgeK || 0) ? 2 : 12)));
    const pulse = Math.max(0, Math.sin(G.t * 2.4)) ** 6; this.jig = this.nudgeK * pulse;
    if (this.nudgeK > 0.05 && this.open < 0.05) { const on = pulse > 0.5; if (on && !this.jigOn) { if (this.clicks < 2) audio.hiss({ f: 5200, q: 4, a: 0.012 + 0.02 * this.nudgeK, dec: 0.02 }); else audio.creak(0.08 * this.nudgeK); } this.jigOn = on; }
  }
  down(p) {
    if (this.opened || this.walking) return; const hd = this.handle;
    if (this.clicks < 2 && dist(p.x, p.y, hd.x, hd.y + 24) < 50) { this.drag = { kind: 'key', x0: p.x, k0: this.key }; audio.note(16, { kind: 'glass', vel: 0.12 }); audio.note(18, { kind: 'glass', vel: 0.1, delay: 0.05 }); return; }
    if (this.clicks >= 2 && dist(p.x, p.y, hd.x, hd.y) < 70) { this.drag = { kind: 'door', x0: p.x, k0: this.open }; audio.creak(0.5); haptic('tick'); }
  }
  move(p) {
    const d = this.drag; if (!d) return; G.idle = 0;
    if (d.kind === 'key') { const k = clamp(d.k0 + (p.x - d.x0) / 46, 0, 1); this.key = k; const c = k > 0.95 ? 2 : k > 0.45 ? 1 : 0; if (c > this.clicks) { this.clicks = c; audio.thock(c === 2 ? 380 : 300, 0.16); audio.hiss({ f: 5000, q: 3, a: 0.06, dec: 0.02 }); haptic('tick'); } }
    if (d.kind === 'door' && !this.opened) { const k = clamp(d.k0 + (d.x0 - p.x) / 150, 0, 1); this.openV = (k - this.open) / Math.max(G.dt, 0.008); this.open = k; audio.creak(Math.abs(p.vx) / 300); }
  }
  up() { const d = this.drag; this.drag = null; if (d?.kind === 'key') this.keyT = this.clicks / 2; /* le cran gagné reste acquis */ if (d?.kind === 'door' && this.open > 0.3) { audio.whoosh(0.08); haptic('soft'); } }
  outside(ctx) {
    // ce qu'on voit par la porte : en face, la rue mouillée du matin, un café qui ouvre, un cerisier, le ciel qui se dore
    const W = doorWorld(); const v = { x0: D.x0, x1: D.x1, y0: D.y0, y1: D.y1 }; const t = G.t;
    skyGrad(ctx, D.y0, 600, 'morning', v, Math.max(0.55, lifeK())); W.clouds.draw(ctx, t, 'morning', v);
    for (const b of this.birds) bird(ctx, b.x, b.y, b.s, b.ph);
    // les façades d'en face, vues de loin (réduites)
    ctx.save(); ctx.translate(175, 606); ctx.scale(0.4, 0.4); ctx.translate(-200, -640); const sv = { x0: -150, x1: 550, y0: 0, y1: 900 };
    W.street.drawBack(ctx, W.S, sv); W.street.drawNear(ctx, W.S, sv); ctx.restore();
    // le trottoir d'en face, la chaussée mouillée qui reflète tout, notre trottoir
    const g = ctx.createLinearGradient(0, 604, 0, 690); g.addColorStop(0, mixc('#3a3466', '#7a5a7a', lifeK())); g.addColorStop(0.3, mixc('#2c2a5c', '#4a3a6c', lifeK())); g.addColorStop(1, '#24224c'); ctx.fillStyle = g; ctx.fillRect(D.x0, 604, DW, 86);
    drawPuddle(ctx, 170, 640, 64, 9, { seed: 4, t, sky: [mixc('#4a4074', '#f6cf9a', lifeK()), mixc('#2a2a5c', '#9a6a96', lifeK())], lights: W.lightsDoor, shimmer: 0.4 });
    stroke(ctx, 'M100 610 L250 610 M100 664 L250 668', { w: 1, a: 0.45, double: false }); // bordures
    drawLamp(ctx, 232, 676, 0.62, 811);
    drawBlossomBranch(ctx, 150, D.y0 - 4, 0.8, 1, t, 813);
    W.petals.update(G.dt || 0.016, 0); W.petals.draw(ctx, 0.9);
  }
  draw(ctx) {
    const v = view(); floor(ctx, D.y1);
    // le mur de l'entrée : un portemanteau, une écharpe, une plante, le tapis
    stroke(ctx, 'M30 420 L84 420 M38 420 l0 10 M60 420 l0 10 M80 420 l0 10', { w: 1.4, seed: 301 });
    obj(ctx, 'M56 428 Q48 470 54 520 L66 520 Q62 470 64 428 Z', { w: 1.3, seed: 302, wash: 'rose', wa: 0.5 }); stroke(ctx, 'M54 506 l12 0 M55 512 l11 0', { w: 0.8, a: 0.5, double: false });
    obj(ctx, 'M74 430 Q86 470 80 560 L72 560 Q74 480 70 430 Z', { w: 1.3, seed: 303, wash: 'ciel', wa: 0.4 });
    plant(ctx, 330, 690, 0.9, Math.sin(G.t * 0.8) * 0.03);
    doormat(ctx);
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
      const hd = this.handle; const wig = this.clicks >= 2 && this.open < 0.05 ? (this.jig || 0) * Math.sin(G.t * 26) * 3 : 0; stroke(ctx, `M${N(hd.x + 6)} ${N(hd.y)} L${N(hd.x - 12)} ${N(hd.y + 1 + wig)}`, { w: 3, seed: 308 }); const [kx, ky] = this.onPanel(0.88, 0.6);
      ctx.save(); ctx.translate(kx, ky); ctx.rotate(this.key * Math.PI / 2 + (this.clicks < 2 ? (this.jig || 0) * Math.sin(G.t * 34) * 0.16 : 0)); stroke(ctx, 'M0 -2 L0 8 M-4 10 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', { w: 1.4, double: false, halo: 0.6 }); ctx.restore();
      if (this.open < 0.2) { const sw = Math.sin(G.t * 3 + this.key * 6) * (1 - this.key) * 0.3; stroke(ctx, `M${N(kx)} ${N(ky + 14)} l${N(sw * 8)} 10 l-4 4 l5 1 l1 5 l3 -4 l5 1 l-3 -4 l4 -4 l-5 0 z`, { w: 1, a: 0.85, double: false, color: '#f6d27a' }); } }
    // le personnage
    this.hero.draw(ctx);
  }
  light(ctx) {
    const o = this.open;
    if (o < 0.02 && this.clicks >= 2 && (this.jig || 0) > 0.01) { const j = this.jig; ctx.fillStyle = `hsla(42,90%,74%,${N(0.55 * j)})`; ctx.fillRect(D.x1 - 2, D.y0, 1.6, D.y1 - D.y0); glow(ctx, D.x1, (D.y0 + D.y1) / 2, 60, 42, 0.12 * j); }
    if (o < 0.02) { // un fil de lumière sous la porte et par le trou de serrure
      ctx.fillStyle = 'hsla(42,90%,72%,0.5)'; ctx.fillRect(D.x0, D.y1 - 1.5, DW, 1.5); glow(ctx, (D.x0 + D.x1) / 2, D.y1, 70, 42, 0.12); const [kx, ky] = this.onPanel(0.88, 0.6); glow(ctx, kx, ky, 8, 44, 0.5); return; }
    const P = this.panel(); const ox = P[1][0];
    // la lumière qui se répand sur le sol de l'entrée, et des rayons dans la poussière
    const g = ctx.createLinearGradient(0, D.y1, 0, 900); g.addColorStop(0, `hsla(42,90%,74%,${0.3 * o})`); g.addColorStop(1, 'hsla(38,90%,60%,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, D.y1); ctx.lineTo(D.x1, D.y1); ctx.lineTo(D.x1 + 170, 900); ctx.lineTo(ox - 120, 900); ctx.closePath(); ctx.fill();
    shafts(ctx, [ox, D.y0 + 20, D.x1, D.y0 + 20], [ox - 60, 900, D.x1 + 200, 900], 42, 0.1 * o, G.t, 8, 11);
    { const W = doorWorld(); ctx.save(); ctx.beginPath(); ctx.rect(D.x0, D.y0, DW, D.y1 - D.y0); ctx.clip(); ctx.translate(175, 606); ctx.scale(0.4, 0.4); ctx.translate(-200, -640); W.street.light(ctx, W.S, { x0: -150, x1: 550, y0: 0, y1: 900 }, o); ctx.restore(); lampLight(ctx, 232, 676, 0.62, G.t, o); }
    glow(ctx, 176, 560, 220 * o, 42, 0.3 * o); glow(ctx, 176, 600, 70, 46, 0.4 * o); reflect(ctx, 176, D.y1, 80, 140, 0.18 * o, 42);
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.5 + o * 0.3, G.t, [44, 30], Math.sin(this.hero.ph)); glow(ctx, c.x - 10, c.y - 40, 90, 42, 0.18 * o);
  }
}

// ---------- Les flaques ----------
const GROUND = 652; const HX = 128; const SPEED = 92; const AIR = 0.72;
/** Le monde du dehors (world.js) : une rue pour la porte, une autre pour la promenade. */
let DOOR = null;
/** Le paillasson : un vrai petit tapis tissé, vu à plat sur le sol. « bonjour » fait partie du tissage (imprimé dans
 *  la fibre, la trame passe par-dessus), avec une bordure cousue, deux petites feuilles et des franges aux deux bouts. */
function doormat(ctx) {
  const yt = D.y1 + 4, yb = D.y1 + 34, cx = (D.x0 + D.x1) / 2, wt = DW / 2 + 2, wb = DW / 2 + 30; const hw = (y) => lerp(wt, wb, (y - yt) / (yb - yt));
  const trap = (c, y0, y1, m) => { c.beginPath(); c.moveTo(cx - hw(y0) + m, y0); c.lineTo(cx + hw(y0) - m, y0); c.lineTo(cx + hw(y1) - m * 1.25, y1); c.lineTo(cx - hw(y1) + m * 1.25, y1); c.closePath(); };
  /* franges : de petits brins aux deux bouts */
  let fr = ''; for (let i = 0; i <= 7; i++) { const y = lerp(yt + 1.5, yb - 1.5, i / 7), w = hw(y); const l = 4 + (i % 2); fr += `M${N(cx - w)} ${N(y)} l${-l} ${N(0.6 + i * 0.25)} M${N(cx + w)} ${N(y)} l${l} ${N(0.6 + i * 0.25)} `; }
  stroke(ctx, fr, { w: 0.9, a: 0.55, double: false, halo: 0, seed: 311 });
  /* l'ombre portée, puis le tapis */
  ctx.save(); ctx.fillStyle = 'rgba(6,6,24,0.35)'; trap(ctx, yt + 2.5, yb + 3, -1); ctx.fill(); ctx.restore();
  obj(ctx, `M${N(cx - wt)} ${yt} L${N(cx + wt)} ${yt} L${N(cx + wb)} ${yb} L${N(cx - wb)} ${yb} Z`, { w: 1.3, seed: 304, fill: '#4a3a58', wash: 'peche', wa: 0.42 });
  ctx.save(); trap(ctx, yt, yb, 0); ctx.clip();
  /* un peu de volume : plus sombre contre la porte, plus clair vers nous */
  const g = ctx.createLinearGradient(0, yt, 0, yb); g.addColorStop(0, 'rgba(10,8,30,0.28)'); g.addColorStop(1, 'rgba(255,230,200,0.08)'); ctx.fillStyle = g; ctx.fillRect(cx - wb, yt, wb * 2, yb - yt);
  /* la bordure tissée : une bande plus foncée, bordée d'un liseré clair cousu */
  ctx.fillStyle = 'rgba(30,22,58,0.42)'; trap(ctx, yt, yb, 0); trap2(); ctx.fill('evenodd');
  function trap2() { const y0 = yt + 4.5, y1 = yb - 6, m = 9; ctx.moveTo(cx - hw(y0) + m, y0); ctx.lineTo(cx + hw(y0) - m, y0); ctx.lineTo(cx + hw(y1) - m * 1.25, y1); ctx.lineTo(cx - hw(y1) + m * 1.25, y1); ctx.closePath(); }
  ctx.strokeStyle = 'rgba(246,222,170,0.5)'; ctx.lineWidth = 0.8; ctx.setLineDash([2.4, 1.8]); trap(ctx, yt + 4.5, yb - 6, 9); ctx.stroke(); ctx.setLineDash([]);
  /* « bonjour », imprimé dans la fibre, couché sur le sol comme le tapis ; deux petites feuilles de part et d'autre */
  ctx.save(); ctx.translate(cx, (yt + yb) / 2 + 0.5); ctx.scale(1, 0.58); ctx.font = '600 26px Caveat, cursive'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const word = 'bonjour'; const sp = 2.4; let tw = -sp; const ws = [...word].map((ch) => { const w = ctx.measureText(ch).width; tw += w + sp; return w; });
  const print = (dx, dy, col) => { ctx.fillStyle = col; let x = -tw / 2 + dx; [...word].forEach((ch, i) => { ctx.fillText(ch, x, dy); x += ws[i] + sp; });
    for (const sd of [-1, 1]) { const lx = sd * (tw / 2 + 17) + dx; for (const an of [-0.55, 0.5]) { ctx.save(); ctx.translate(lx, dy + 3); ctx.rotate(an * sd - Math.PI / 2 + sd * 0.25); ctx.beginPath(); ctx.ellipse(7, 0, 7, 2.6, 0, 0, TAU); ctx.fill(); ctx.restore(); } } };
  print(0, 1.4, 'rgba(255,232,196,0.16)'); print(0, 0, 'rgba(28,20,56,0.86)'); ctx.restore();
  /* la trame par-dessus tout (le mot est dans le tissu, pas posé dessus) : des rangs serrés, et quelques fils de chaîne */
  ctx.lineWidth = 0.6; for (let y = yt + 1.2, i = 0; y < yb; y += lerp(1.5, 2.5, (y - yt) / (yb - yt)), i++) { ctx.strokeStyle = i % 2 ? 'rgba(255,236,206,0.10)' : 'rgba(16,10,40,0.16)'; ctx.beginPath(); ctx.moveTo(cx - hw(y), y); ctx.lineTo(cx + hw(y), y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(16,10,40,0.10)'; for (let i = -14; i <= 14; i++) { ctx.beginPath(); ctx.moveTo(cx + (i / 14) * wt, yt); ctx.lineTo(cx + (i / 14) * wb, yb); ctx.stroke(); }
  ctx.restore();
}
function doorWorld() {
  if (DOOR) return DOOR; const street = new Street({ seed: 19, base: 640, shops: ['café', 'fleurs', 'boulangerie'] }); const cafe = street.near.find((b) => b.shop === 'café') || street.near[0];
  DOOR = { street, S: cafe.x + cafe.w / 2 - 200, clouds: new Clouds([{ x: 60, y: 420, w: 120, h: 16, v: 4, seed: 3, a: 0.6, par: 0 }, { x: 380, y: 460, w: 90, h: 12, v: 6, seed: 4, a: 0.55, par: 0 }]), petals: new Petals(9, { area: [90, 360, 260, 700], wind: 10 }) };
  DOOR.lightsDoor = street.lights(DOOR.S, { x0: -150, x1: 550 }).map((L) => ({ ...L, x: 175 + (L.x - 200) * 0.4 })); return DOOR;
}
const STREET_W = () => new Street({ seed: 7, base: GROUND - 12, shops: ['boulangerie', 'fleurs', 'café', 'livres', 'épicerie'] });
export class Flaques {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.S = 0; this.jy = 0; this.air = -1; this.land = 0; this.splashes = 0; this.combo = 0; this.joy = 0; this.waves = []; this.crowns = []; this.noteI = 0; this.big = null; this.stopped = false; this.started = false;
    this.hero = new Hero({ x: HX, y: GROUND - 52 * 1.05, s: 1.05, pose: 'stand' }); this.hero.boots = '#e7bf4c'; this.hero.hunchK = 0.2;
    this.puddles = []; this.nextP = 360; this.pigeons = [];
    this.cloudL = [{ x: 0, y: 150, w: 180, h: 18, v: 6, s: 1 }, { x: 320, y: 230, w: 130, h: 12, v: 9, s: 2 }, { x: 600, y: 110, w: 220, h: 20, v: 4, s: 5 }];
    this.flock = Array.from({ length: 5 }, (_, i) => ({ x: -60 - i * 26, y: 200 + (i % 2) * 14 + i * 4, ph: rand(TAU), s: 0.8 }));
    this.motes = new Motes([180, 60, 400, 60, 400, 700, 60, 700], 40, { hue: 40, a: 0.9 });
    this.street = STREET_W(); this.sky = new Clouds([{ x: 0, y: 140, w: 210, h: 30, v: 5, seed: 1, a: 0.6 }, { x: 260, y: 230, w: 150, h: 22, v: 8, seed: 2, a: 0.55 }, { x: 520, y: 90, w: 250, h: 36, v: 4, seed: 5, a: 0.5 }, { x: 800, y: 190, w: 120, h: 18, v: 7, seed: 6, a: 0.55 }, { x: 960, y: 60, w: 180, h: 24, v: 3, seed: 8, a: 0.45 }]);
    this.petals = new Petals(26, { area: [-40, 20, 440, 860], wind: 16 }); this.birdsW = new Birds({ y: [80, 240], every: [6, 13] }); this.lastS = 0;
    for (let i = 0; i < 3; i++) this.addPuddle();
  }
  /** On saute du début à la grande flaque, même quand l'aide se tait (entre la sixième flaque et le bord de la « piscine ») : pas d'avance rapide. */
  get noFF() { return this.started && !this.big?.done; }
  addPuddle() { const w = rand(54, 84); this.puddles.push({ x: this.nextP, w, done: false, wob: 0 }); if (Math.random() < 0.45) this.pigeons.push({ x: this.nextP + rand(60, 120), y: GROUND, ph: rand(TAU), fly: 0, vx: 0, vy: 0 }); this.nextP += rand(250, 360); }
  async enter() {
    camSet(200, 470, 1); audio.loop('room', false); audio.loop('wind', true, 0.5); audio.open(1); if (!audio.musicOn) audio.startMusic();
    await until(() => G.fade < 0.02); G.fadeColor = null; stamp('la rue, après la pluie'); this.started = true;
    this.hint = { kind: 'tap', key: 'flaques-saut', x: 200, y: 600, label: 'Touche pour sauter', any: true };
    await until(() => this.splashes >= 6); this.hint = null; await sleep(0.4); /* l'indice revient s'il s'arrête de sauter */
    // la grande flaque : la piscine
    this.big = { x: this.S + 520, w: 210, done: false, wob: 0 }; this.puddles = this.puddles.filter((p) => p.x < this.big.x - 300);
    await until(() => this.stopped); this.hero.lookX = 0.3;
    /* on peut plonger dès l'arrêt : l'aide est là tout de suite, le « Oh. » passe pendant */
    this.hint = { kind: 'tap', key: 'flaques-plonge', x: this.big.x - this.S, y: GROUND + 4, label: 'Touche pour plonger', any: true };
    await sleep(0.5); if (!this.big.done) { await say('Oh.', { hold: 1 }); this.hero.smileX = 0.5; }
    await until(() => this.big.done); this.hint = null;
    await sleep(0.6); const first = await gather(this, 'flaque', this.hero.chest());
    if (!first) return;
    warmTo(0.84); await sleep(0.6); await say('Elle est un peu petite, la piscine.', { hold: 2.4 }); this.hero.smileX = 0.6; await say('Mais elle est bien.', { hold: 2 }); await sleep(0.4); this.dir.next();
  }
  jump(bigJump = false) {
    if (this.air >= 0 || this.landingT > 0) { this.buf = G.t; return; } /* touché un peu tôt : on le garde pour l'atterrissage */ this.buf = 0; this.air = 0; this.airDur = bigJump ? 1.5 : AIR; this.H = bigJump ? 170 : 84; this.bigJ = bigJump; audio.whoosh(0.05); haptic('tick');
    if (bigJump) { this.target = this.big.x; this.from = this.S; }
  }
  update(dt) {
    const h = this.hero; const walking = this.started && !this.stopped && !(this.big?.done); if (!this.warm) this.warm = this.street.prewarm(this.S, { x0: -200, x1: 640 });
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
      // anticipation : les genoux plient un peu juste avant une flaque (davantage si l'on hésite, ou au bord de la grande)
      const nu = G.touching ? 0 : (G.nudge || 0); let ant = 0; for (const p of this.puddles) { if (p.done) continue; const d = p.x - p.w / 2 - (this.S + HX); if (d > -10 && d < 90) ant = Math.max(ant, Math.sin(clamp(1 - d / 90, 0, 1) * Math.PI) * (0.18 + 0.3 * nu)); }
      if (this.big && this.stopped && !this.big.done) ant = Math.max(ant, nu * 0.35 * (0.5 + 0.5 * Math.sin(G.t * 3)));
      this.antK = lerp(this.antK || 0, ant, 1 - Math.exp(-dt * 8));
      h.blend('stand', 'crouch', Math.max(lk * 0.8, this.antK)); h.gait = walking ? 1 - lk : 0; if (walking) h.gph = (h.gph || 0) + dt * 8.2;
    }
    if (this.buf && this.air < 0 && !(this.landingT > 0)) { const b = this.buf; this.buf = 0; if (G.t - b < 0.3 && !this.big?.done) this.jump(!!(this.big && this.stopped)); }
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
    if (!hitP && this.big && !this.big.done && Math.abs(this.big.x - fx) < this.big.w / 2 + 14) { /* un petit saut qui retombe déjà dans la grande flaque : une petite gerbe quand même */
      this.big.wob = 0.6; audio.splash(1, (this.big.x - this.S - 200) / 200); haptic('soft'); this.crowns.push({ x: fx - this.S, y: GROUND + 6, t: G.t, k: 1 }); this.waves.push({ x: fx, w: 60, t: G.t }); return; }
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
  puddle(ctx, p, sx, lights) {
    const rx = p.w / 2, ry = 8 + p.w * 0.04; const h = this.hero; const k = lifeK();
    // la flaque scintille doucement quand on s'en approche (et davantage si l'on semble hésiter)
    const ahead = sx - HX; const near = !p.done && ahead > -rx && ahead < 240 ? 1 - Math.max(0, ahead - rx) / 240 : 0; const sh = Math.min(1, near * 0.55 + (G.nudge || 0) * 0.8 * (ahead > -rx ? 1 : 0));
    drawPuddle(ctx, sx, GROUND + 8, rx, ry, { seed: (p.x | 0) % 97, t: G.t, wob: p.wob, shimmer: sh, lights, sky: [mixc('#5a4a7e', '#f4c896', k), mixc('#262a5c', '#6a5296', k)],
      mirror: Math.abs(sx - HX) < rx + 30 ? (c) => { c.globalAlpha = 0.35; c.translate(0, (GROUND + 8) * 2); c.scale(1, -1); h.draw(c); } : null });
  }
  draw(ctx) {
    const v = view(); const S = this.S;
    const W = this.street; const dt = G.dt || 0.016; const dS = S - this.lastS; this.lastS = S;
    skyGrad(ctx, v.y0 - 10, 430, 'morning', v); ctx.fillStyle = mixc('#a07c8c', '#f7d59c', lifeK()); ctx.fillRect(v.x0 - 30, 429, v.x1 - v.x0 + 60, GROUND - 429); faintStars(ctx, v, 170, G.t, 18, 3, 0.35); this.sky.draw(ctx, G.t, 'morning', v);
    this.birdsW.update(dt, v); this.birdsW.draw(ctx); for (const f of this.flock) bird(ctx, f.x, f.y + Math.sin(f.ph * 0.3) * 3, f.s, f.ph);
    // loin, puis les façades : toits, cheminées, balcons, volets, jardinières, boutiques, terrasse du café
    W.drawBack(ctx, S, v); W.drawNear(ctx, S, v);
    const mod = (a, m) => ((a % m) + m) % m;
    // le trottoir, la bordure, la chaussée mouillée
    const sw = `M${N(v.x0 - 10)} ${GROUND - 12} L${N(v.x1 + 10)} ${GROUND - 12} L${N(v.x1 + 10)} 722 L${N(v.x0 - 10)} 722 Z`; fill(ctx, sw, mixc('#2a2656', '#4a3a66', lifeK()), 1, 404, 0.6); { const g = ctx.createLinearGradient(0, GROUND - 12, 0, 722); g.addColorStop(0, `rgba(255,200,140,${0.05 + 0.1 * lifeK()})`); g.addColorStop(1, 'rgba(255,200,140,0)'); ctx.fillStyle = g; ctx.fillRect(v.x0 - 10, GROUND - 12, v.x1 - v.x0 + 20, 734 - GROUND); }
    let tiles = ''; const to = mod(S, 60); for (let x = -to - 60; x < v.x1 + 60; x += 60) tiles += `M${N(x)} ${GROUND - 12} L${N(x - 20)} 722 `; tiles += `M${N(v.x0 - 10)} ${GROUND + 18} L${N(v.x1 + 10)} ${GROUND + 18} M${N(v.x0 - 10)} 690 L${N(v.x1 + 10)} 690 `; stroke(ctx, tiles, { w: 0.8, a: 0.22, double: false });
    stroke(ctx, `M${N(v.x0 - 10)} ${GROUND - 12} L${N(v.x1 + 10)} ${GROUND - 12} M${N(v.x0 - 10)} 722 L${N(v.x1 + 10)} 722 M${N(v.x0 - 10)} 730 L${N(v.x1 + 10)} 730`, { w: 1.4, seed: 405 });
    const rd = ctx.createLinearGradient(0, 730, 0, v.y1); rd.addColorStop(0, mixc('#2c2a5e', '#4a3c6e', lifeK())); rd.addColorStop(0.4, mixc('#22224e', '#2e2a5c', lifeK())); rd.addColorStop(1, '#16163c'); ctx.fillStyle = rd; ctx.fillRect(v.x0 - 10, 730, v.x1 - v.x0 + 20, v.y1 - 730);
    W.drawReflection(ctx, S, v, 731, v.y1, 0.15); let dash = ''; const dO = mod(S * 1.0, 90); for (let x = -dO - 90; x < v.x1 + 90; x += 90) dash += `M${N(x)} 800 L${N(x + 44)} 800 `; stroke(ctx, dash, { w: 2, a: 0.4, double: false });
    // arbres, réverbères, bornes et pots au bord du trottoir (au rythme du trottoir)
    W.drawProps(ctx, S, v, GROUND - 8);
    // flaques
    const lights = W.lights(S, v); lights.push({ x: 300, h: 40, a: 1.4 }); this.lightsF = lights;
    for (const p of this.puddles) { const sx = p.x - S; if (sx > v.x0 - 100 && sx < v.x1 + 100) this.puddle(ctx, p, sx, lights); }
    if (this.big) { const sx = this.big.x - S; if (sx < v.x1 + 140) this.puddle(ctx, this.big, sx, lights); }
    // pigeons
    for (const b of this.pigeons) { const x = b.x - S; if (x < v.x0 - 40 || x > v.x1 + 40) continue; if (b.fly) bird(ctx, x, b.y - 10, 1.2, b.ph); else { const peck = Math.max(0, Math.sin(b.ph)) * 3; fill(ctx, `M${N(x - 9)} ${GROUND - 6} Q${N(x - 8)} ${GROUND - 16} ${N(x + 2)} ${GROUND - 16} Q${N(x + 9)} ${N(GROUND - 22 + peck)} ${N(x + 12)} ${N(GROUND - 15 + peck)} L${N(x + 6)} ${GROUND - 6} Z`, '#3d3a62', 1, 3, 0); stroke(ctx, `M${N(x - 9)} ${GROUND - 6} Q${N(x - 8)} ${GROUND - 16} ${N(x + 2)} ${GROUND - 16} Q${N(x + 9)} ${N(GROUND - 22 + peck)} ${N(x + 12)} ${N(GROUND - 15 + peck)} M${N(x - 2)} ${GROUND - 6} l0 6 M${N(x + 3)} ${GROUND - 6} l0 6`, { w: 1, double: false, halo: 0.5 }); } }
    this.hero.draw(ctx);
    // la couronne d'eau, au premier plan
    for (const c of this.crowns) { const u = (G.t - c.t) / 0.6; let d = ''; const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1)) * Math.PI; const r = (18 + u * 30) * c.k; const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r * 0.25; d += `M${N(x)} ${N(y)} l${N(Math.cos(a) * 6 * c.k)} ${N(-(14 + 10 * Math.sin(i)) * c.k * Math.sin(u * Math.PI))} `; } stroke(ctx, d, { w: 1.3, a: (1 - u) * 0.9, double: false, halo: 0.8, color: '#dff2ff' }); }
    // des pétales qui dérivent, et le premier plan (massifs, branches fleuries) qui défile plus vite
    this.petals.update(dt, dS * 0.6); this.petals.draw(ctx, 0.95); W.drawFront(ctx, S, v);
  }
  light(ctx) {
    const S = this.S; const j = this.joy;
    // le soleil au bout de la rue : un grand halo, des rayons qui traversent tout
    glow(ctx, 300, 250, 330, 36, 0.14 + j * 0.08); glow(ctx, 300, 250, 140, 42, 0.4); glow(ctx, 300, 250, 44, 48, 0.95); glow(ctx, 200, 520, 380, 30, 0.12); // soleil, et l'horizon qui rougeoie
    shafts(ctx, [240, 230, 380, 230], [-160, 900, 400, 900], 40, 0.05 + j * 0.03, G.t, 9, 21);
    reflect(ctx, 330, 730, 60, 160, 0.22, 40); this.street.light(ctx, S, view(), 0.9);
    // la chaussée mouillée : chaque lumière s'y étire en un long reflet qui tremble
    for (const L of this.lightsF || []) { const k = 0.4 + 0.6 * lifeK(); for (let i = 0; i < 9; i++) { const y = 736 + i * 9; const sx = Math.sin(G.t * 1.6 + i * 0.9 + L.x * 0.05) * (1 + i * 0.35); ctx.fillStyle = `hsla(${L.h ?? 40},90%,68%,${N(0.07 * (L.a ?? 1) * k * (1 - i / 10))})`; ctx.fillRect(L.x - 2.5 - i * 0.2 + sx, y, 5 + i * 0.4, 5); } }
    for (const p of this.puddles) { const sx = p.x - S; glow(ctx, sx, GROUND + 8, p.w * 0.7, 40, 0.1 + p.wob * 0.3); }
    if (this.big) { const sx = this.big.x - S; glow(ctx, sx, GROUND + 8, 140, 44, 0.15 + this.big.wob * 0.4); }
    for (const w of this.waves) { const u = (G.t - w.t) / 1.2; if (u < 0) continue; ctx.globalAlpha = (1 - u) * 0.7; ctx.strokeStyle = hsl(195, 85); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(w.x - S, GROUND + 8, 6 + u * w.w * 0.45, 2 + u * 7, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    if (this.rainbow && G.t - this.rainbow < 4) { const u = (G.t - this.rainbow) / 4; ctx.save(); ctx.globalAlpha = Math.sin(u * Math.PI); rainbowArc(ctx, HX + 60, GROUND + 10, this.big?.done ? 220 : 110, Math.min(1, u * 3), this.big?.done ? 34 : 18); ctx.restore(); }
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.5 + j * 0.4, G.t, [44, 190], Math.sin(this.hero.ph));
  }
}
