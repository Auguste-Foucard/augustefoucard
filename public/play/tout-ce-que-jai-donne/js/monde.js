// Le monde : ciel, étoiles, nébuleuses, collines en parallaxe, sol, brumes, poussières,
// les fleurs, les étoiles qu'on dessine, les paysages qu'on révèle, et les objets de sa vie.
import { clamp, lerp, damp, ease, easeOutBack, TAU, hex, mixc, rgba, lighten, darken, grey, noise, seeded } from './util.js';
import { glow, glowOval } from './glow.js';
import { Palette } from './palette.js';

export const GROUND = 760;
export function groundY(x) { return GROUND + (noise(x * 0.0035 + 7.3) - 0.5) * 26 + (noise(x * 0.011 + 2.1) - 0.5) * 8; }

const HILLS = [
  { key: 'far', p: 0.2, base: 610, amp: 110, f: 0.0010, seed: 11 },
  { key: 'midH', p: 0.42, base: 665, amp: 70, f: 0.0017, seed: 23 },
  { key: 'near', p: 0.68, base: 716, amp: 40, f: 0.0026, seed: 37 },
];
const hillY = (L, x) => L.base - L.amp * (noise(x * L.f + L.seed) * 0.8 + noise(x * L.f * 3.1 + L.seed * 2) * 0.2);

export const FLEURS = {
  amour: ['#E8A6B8', '#B7A6E0', '#F3C078', '#FFF0B0', '#F2B49A', '#D9A0C8'].map(hex),
  lui: ['#A0AEC4', '#C6D4EA', '#F3C078'].map(hex),
  renouveau: ['#7FC8B8', '#A8C79A', '#F29E86', '#8EC3EB', '#F5D76E', '#C9A7EB'].map(hex),
};

// ---------------------------------------------------------------- fleurs
export class Fleur {
  constructor(x, y, o = {}) {
    const r = Math.random;
    this.x = x; this.y = y; this.h = o.h ?? 34 + r() * 46; this.c = o.c || FLEURS.amour[(r() * 6) | 0];
    this.n = o.n ?? 5 + ((r() * 3) | 0); this.size = o.size ?? 9 + r() * 8; this.t = -(o.delay || 0);
    this.lean = (r() - 0.5) * 0.5; this.ph = r() * 6; this.wither = 0; this.witherT = 0; this.grey = 0; this.alpha = 1; this.front = !!o.front;
    this.grow = o.instant ? 3 : 0;
    if (o.instant) this.t = 3;
  }
  update(dt) { this.t += dt; this.wither = damp(this.wither, this.witherT, 1.2, dt); }
  get g() { return ease(this.t / 1.0); }
  get b() { return clamp((this.t - 0.75) / 0.9); }
  draw(g, time, W) {
    if (this.t <= 0 || this.alpha <= 0.01) return;
    const gr = this.g, bl = easeOutBack(this.b, 2.2), wi = this.wither;
    const sway = Math.sin(time * 1.2 + this.ph) * 0.07 + this.lean + wi * 0.9 * Math.sign(this.lean || 1);
    const h = this.h * gr * (1 - wi * 0.25);
    const tx = this.x + Math.sin(sway) * h, ty = this.y - Math.cos(sway) * h;
    const gry = Math.max(this.grey, W.grey, wi * 0.8);
    const stem = grey(mixc(hex('#7da38a'), hex('#8a7a5c'), wi), gry);
    g.globalAlpha = this.alpha;
    g.strokeStyle = rgba(stem); g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(this.x, this.y); g.quadraticCurveTo(this.x + sway * h * 0.25, this.y - h * 0.55, tx, ty); g.stroke();
    if (gr > 0.4) {
      const lx = lerp(this.x, tx, 0.45), ly = lerp(this.y, ty, 0.45), ls = 9 * ease((gr - 0.4) / 0.6);
      g.fillStyle = rgba(stem); g.beginPath(); g.ellipse(lx + ls * 0.6, ly, ls, ls * 0.38, -0.5, 0, TAU); g.fill();
    }
    if (bl > 0.01) {
      const c = grey(this.c, gry), cl = lighten(c, 0.35);
      const R = this.size * bl;
      for (let i = 0; i < this.n; i++) {
        const a = (i / this.n) * TAU + this.ph + time * 0.04 + wi * 0.8;
        const px = tx + Math.cos(a) * R * 0.55, py = ty + Math.sin(a) * R * 0.55 + wi * R * 0.6;
        g.fillStyle = rgba(i % 2 ? c : cl, this.alpha * (1 - wi * 0.4));
        g.beginPath(); g.ellipse(px, py, R * 0.58, R * 0.32, a, 0, TAU); g.fill();
      }
      g.globalCompositeOperation = 'lighter';
      glow(g, tx, ty, R * 2.4, lighten(c, 0.3), 0.35 * (1 - wi) * W.ex * this.alpha);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = this.alpha; g.fillStyle = rgba(grey(hex('#ffe2a0'), gry));
      g.beginPath(); g.arc(tx, ty, R * 0.22, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  tip() { const h = this.h; return [this.x + Math.sin(this.lean) * h, this.y - Math.cos(this.lean) * h]; }
}

// ---------------------------------------------------------------- étoiles qu'on allume / relie
export class Etoile {
  constructor(x, y, o = {}) { this.x = x; this.y = y; this.r = o.r ?? 4; this.on = o.on ?? 0; this.onT = this.on; this.ph = Math.random() * 6; this.pop = 0; this.c = o.c || [255, 240, 210]; this.alpha = 1; }
  light() { this.onT = 1; this.pop = 1; }
  update(dt) { this.on = damp(this.on, this.onT, 4, dt); this.pop = Math.max(0, this.pop - dt * 1.5); }
  draw(g, time, W) {
    const tw = 0.75 + 0.25 * Math.sin(time * 2.3 + this.ph);
    const a = (0.18 + 0.82 * this.on) * this.alpha;
    const c = grey(this.c, W.grey);
    glow(g, this.x, this.y, (this.r * 7 + this.pop * 50) * (0.6 + 0.4 * this.on), c, a * 0.55 * tw * W.ex);
    glow(g, this.x, this.y, this.r * 2.2, [255, 255, 250], a * tw);
    if (this.on > 0.5) { // branches de l'étoile
      g.globalAlpha = (this.on - 0.5) * 0.9 * tw * this.alpha; g.strokeStyle = rgba(lighten(c, 0.5)); g.lineWidth = 1.2;
      const L = this.r * 5 * (1 + this.pop);
      g.beginPath(); g.moveTo(this.x - L, this.y); g.lineTo(this.x + L, this.y); g.moveTo(this.x, this.y - L); g.lineTo(this.x, this.y + L); g.stroke();
      g.globalAlpha = 1;
    }
  }
}

// ---------------------------------------------------------------- les objets de sa vie (et de la leur)
export class Objet {
  constructor(type, x, o = {}) {
    this.type = type; this.x = x; this.y = o.y ?? groundY(x); this.s = o.s ?? 1;
    this.life = o.life ?? 1; this.lifeT = this.life; this.here = o.here ?? 1; this.hereT = this.here;
    this.grey = 0; this.greyT = 0; this.flash = 0; this.d = o.d || {}; this.front = !!o.front; this.ph = Math.random() * 6;
  }
  set life_(v) { this.lifeT = v; }
  update(dt) {
    this.life = damp(this.life, this.lifeT, 2.2, dt); this.here = damp(this.here, this.hereT, 1.6, dt);
    this.grey = damp(this.grey, this.greyT, 1.5, dt); this.flash = Math.max(0, this.flash - dt * 1.2);
    if (this.type === 'amis') this.d.leave = damp(this.d.leave || 0, this.d.leaveT || 0, 0.7, dt);
    if (this.type === 'horloge') this.d.a = (this.d.a || 0) + dt * (this.d.spin || 0.05);
    if (this.type === 'tirelire') this.d.coins = damp(this.d.coins ?? 1, this.d.coinsT ?? 1, 2, dt);
    if (this.type === 'cadeau') { for (const k of ['form', 'ribbon', 'open']) this.d[k] = damp(this.d[k] || 0, this.d[k + 'T'] || 0, 2.5, dt); }
    if (this.type === 'table') { this.d.lit = this.d.lit || [0, 0, 0]; this.d.litV = (this.d.litV || [0, 0, 0]).map((v, i) => damp(v, this.d.lit[i], 5, dt)); }
  }
  // le point visé quand on donne de la lumière à cet objet
  center() {
    const s = this.s;
    switch (this.type) {
      case 'maison': return [this.x + 26 * s, this.y - 74 * s];
      case 'plante': return [this.x, this.y - 58 * s];
      case 'amis': return [this.x, this.y - 40 * s];
      case 'chevalet': return [this.x, this.y - 104 * s];
      case 'horloge': return [this.x, this.y - 62 * s];
      case 'tirelire': return [this.x, this.y - 46 * s];
      case 'arbre': return [this.x, this.y - 150 * s];
      case 'table': return [this.x, this.y - 62 * s];
      case 'cadeau': return [this.x, this.y - 30 * s];
      default: return [this.x, this.y - 40 * s];
    }
  }
  draw(g, t, W) { if (this.here < 0.01) return; const f = DESSIN[this.type]; if (f) { g.save(); g.globalAlpha = this.here; f(g, this, t, W); g.restore(); } }
}

const col = (o, W, c) => grey(c, Math.max(o.grey, W.grey));
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

const DESSIN = {
  maison(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y, w = 150 * s, h = 104 * s, L = o.life;
    const wall = col(o, W, mixc(hex('#33395a'), hex('#5b5f8a'), 0.25 + 0.3 * L));
    const roof = col(o, W, mixc(hex('#24284a'), hex('#6a4a66'), 0.3 * L));
    rr(g, x - w / 2, y - h, w, h, 12 * s); g.fillStyle = rgba(wall); g.fill();
    g.fillStyle = rgba(roof); g.beginPath();
    g.moveTo(x - w / 2 - 16 * s, y - h + 8 * s); g.quadraticCurveTo(x - w * 0.2, y - h - 40 * s, x, y - h - 66 * s);
    g.quadraticCurveTo(x + w * 0.2, y - h - 40 * s, x + w / 2 + 16 * s, y - h + 8 * s); g.closePath(); g.fill();
    g.fillStyle = rgba(roof); rr(g, x + w * 0.22, y - h - 52 * s, 16 * s, 34 * s, 3 * s); g.fill();
    // porte
    g.fillStyle = rgba(col(o, W, mixc(hex('#22253c'), hex('#4a3a3a'), 0.4 * L)));
    g.beginPath(); g.moveTo(x - w * 0.3, y); g.lineTo(x - w * 0.3, y - 44 * s); g.arc(x - w * 0.3 + 14 * s, y - 44 * s, 14 * s, Math.PI, 0); g.lineTo(x - w * 0.3 + 28 * s, y); g.fill();
    // fenêtre
    const win = col(o, W, mixc(hex('#1c2036'), hex('#ffcf8a'), L));
    rr(g, x + 8 * s, y - 88 * s, 38 * s, 32 * s, 5 * s); g.fillStyle = rgba(win); g.fill();
    g.strokeStyle = rgba(wall, 0.9); g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x + 27 * s, y - 88 * s); g.lineTo(x + 27 * s, y - 56 * s); g.moveTo(x + 8 * s, y - 72 * s); g.lineTo(x + 46 * s, y - 72 * s); g.stroke();
    if (L > 0.05) { g.globalCompositeOperation = 'lighter'; glow(g, x + 27 * s, y - 72 * s, 120 * s * L, col(o, W, hex('#ffbf70')), 0.4 * L * W.ex * o.here); glow(g, x + 27 * s, y - 20 * s, 160 * s * L, col(o, W, hex('#ff9f60')), 0.12 * L * o.here); g.globalCompositeOperation = 'source-over'; }
  },
  plante(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y, L = o.life;
    const pot = col(o, W, hex('#8a5f5a'));
    g.fillStyle = rgba(pot); g.beginPath(); g.moveTo(x - 20 * s, y - 30 * s); g.lineTo(x + 20 * s, y - 30 * s); g.lineTo(x + 15 * s, y); g.lineTo(x - 15 * s, y); g.closePath(); g.fill();
    rr(g, x - 23 * s, y - 36 * s, 46 * s, 9 * s, 3 * s); g.fill();
    const leaf = col(o, W, mixc(hex('#7a6a4c'), hex('#7fb38a'), L));
    const droop = (1 - L) * 0.9;
    const n = 3 + Math.round(L * 5);
    g.strokeStyle = rgba(leaf); g.lineWidth = 2.5 * s; g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const a = -1.2 + (i / (n - 1 || 1)) * 2.4, sway = Math.sin(t * 1.1 + i + o.ph) * 0.05;
      const len = (30 + 26 * L) * s * (0.7 + 0.3 * Math.cos(a));
      const ang = a * (0.6 + droop * 0.6) + sway;
      const ex = x + Math.sin(ang) * len, ey = y - 36 * s - Math.cos(ang) * len * (1 - droop * 0.8) + droop * len * 0.5;
      g.beginPath(); g.moveTo(x, y - 36 * s); g.quadraticCurveTo(x + Math.sin(ang) * len * 0.3, y - 36 * s - len * 0.7, ex, ey); g.stroke();
      g.fillStyle = rgba(leaf); g.beginPath(); g.ellipse(ex, ey, 9 * s, 4 * s, ang - Math.PI / 2, 0, TAU); g.fill();
    }
    if (L > 0.85) { const k = (L - 0.85) / 0.15; g.fillStyle = rgba(col(o, W, hex('#F3C078'))); g.beginPath(); g.arc(x, y - 36 * s - 58 * s, 6 * s * k, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter'; glow(g, x, y - 94 * s, 30 * s * k, hex('#F3C078'), 0.4 * k); g.globalCompositeOperation = 'source-over'; }
  },
  amis(g, o, t, W) {
    const s = o.s, L = o.life, leave = o.d.leave || 0;
    const x = o.x - leave * 520 * s, y = o.y;
    g.globalAlpha = o.here * (1 - leave * 0.95);
    // lanterne entre eux
    g.fillStyle = rgba(col(o, W, hex('#3a3346'))); rr(g, x - 6 * s, y - 30 * s, 12 * s, 30 * s, 3 * s); g.fill();
    g.fillStyle = rgba(col(o, W, mixc(hex('#3a3346'), hex('#ffcf8a'), L))); rr(g, x - 8 * s, y - 44 * s, 16 * s, 16 * s, 4 * s); g.fill();
    if (L > 0.05) { g.globalCompositeOperation = 'lighter'; glow(g, x, y - 36 * s, 90 * s * L, hex('#ffc074'), 0.45 * L * W.ex * (1 - leave)); g.globalCompositeOperation = 'source-over'; }
    const pals = [hex('#C9A36A'), hex('#8FB39A')];
    [-1, 1].forEach((sd, i) => {
      const bob = Math.sin(t * (2.2 + i * 0.4) + o.ph + i) * 2.5 * s * L + (leave > 0.02 ? Math.abs(Math.sin(t * 7 + i)) * -4 * s : 0);
      const cx = x + sd * 38 * s, cy = y - 22 * s + bob, c = col(o, W, mixc(darken(pals[i], 0.45), pals[i], 0.35 + 0.65 * L));
      g.fillStyle = rgba(c); g.beginPath(); g.ellipse(cx, cy, 16 * s, 22 * s, 0, 0, TAU); g.fill();
      g.beginPath(); g.arc(cx, cy - 26 * s, 13 * s, 0, TAU); g.fill();
      const look = leave > 0.02 ? -1 : -sd * 0.6;
      g.fillStyle = 'rgba(30,26,44,0.9)';
      for (const e of [-1, 1]) { g.beginPath(); g.ellipse(cx + look * 3 * s + e * 4.5 * s, cy - 27 * s, 1.8 * s, 2.4 * s, 0, 0, TAU); g.fill(); }
      if (L > 0.6) { g.strokeStyle = 'rgba(30,26,44,0.7)'; g.lineWidth = 1.2 * s; g.beginPath(); g.arc(cx + look * 3 * s, cy - 23 * s, 3 * s, 0.2, Math.PI - 0.2); g.stroke(); }
    });
  },
  chevalet(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y, L = o.life;
    const wood = col(o, W, hex('#6b5450'));
    g.strokeStyle = rgba(wood); g.lineWidth = 4 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 24 * s, y); g.lineTo(x - 4 * s, y - 140 * s); g.moveTo(x + 24 * s, y); g.lineTo(x + 4 * s, y - 140 * s); g.moveTo(x, y - 130 * s); g.lineTo(x + 6 * s, y); g.stroke();
    rr(g, x - 38 * s, y - 136 * s, 76 * s, 60 * s, 3 * s); g.fillStyle = rgba(col(o, W, hex('#e9e2d4'))); g.fill();
    const blobs = o.d.blobs || [];
    for (const b of blobs) {
      const a = L * (b.a ?? 1);
      if (a < 0.01) continue;
      g.globalAlpha = o.here * a * 0.9; g.fillStyle = rgba(col(o, W, b.c));
      g.beginPath(); g.ellipse(x + b.x * s, y - 106 * s + b.y * s, b.r * s, b.r * 0.7 * s, b.rot || 0, 0, TAU); g.fill();
    }
    g.globalAlpha = o.here; g.strokeStyle = rgba(wood); g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x - 42 * s, y - 74 * s); g.lineTo(x + 42 * s, y - 74 * s); g.stroke();
  },
  horloge(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y;
    const wood = col(o, W, hex('#5a4a52'));
    g.fillStyle = rgba(wood); rr(g, x - 16 * s, y - 38 * s, 32 * s, 8 * s, 3 * s); g.fill();
    g.strokeStyle = rgba(wood); g.lineWidth = 3 * s; g.beginPath(); g.moveTo(x - 11 * s, y); g.lineTo(x - 8 * s, y - 32 * s); g.moveTo(x + 11 * s, y); g.lineTo(x + 8 * s, y - 32 * s); g.stroke();
    g.fillStyle = rgba(col(o, W, hex('#e8dfcf'))); g.beginPath(); g.arc(x, y - 60 * s, 20 * s, 0, TAU); g.fill();
    g.strokeStyle = rgba(col(o, W, hex('#8a6a6a'))); g.lineWidth = 3 * s; g.stroke();
    const a = o.d.a || 0; g.strokeStyle = 'rgba(40,32,48,0.9)'; g.lineWidth = 2 * s;
    g.beginPath(); g.moveTo(x, y - 60 * s); g.lineTo(x + Math.sin(a) * 14 * s, y - 60 * s - Math.cos(a) * 14 * s); g.moveTo(x, y - 60 * s); g.lineTo(x + Math.sin(a / 12) * 9 * s, y - 60 * s - Math.cos(a / 12) * 9 * s); g.stroke();
  },
  tirelire(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y, n = Math.round((o.d.coins ?? 1) * 11);
    g.fillStyle = rgba(col(o, W, hex('#4b4258'))); rr(g, x - 22 * s, y - 22 * s, 44 * s, 22 * s, 4 * s); g.fill();
    // le bocal
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const cx = x - 10 * s + (i % 3) * 10 * s, cy = y - 28 * s - Math.floor(i / 3) * 8 * s; glow(g, cx, cy, 10 * s, col(o, W, hex('#F3C078')), 0.65 * W.ex); }
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = rgba(col(o, W, hex('#b8c4dc')), 0.55); g.lineWidth = 2 * s;
    rr(g, x - 18 * s, y - 64 * s, 36 * s, 42 * s, 8 * s); g.stroke();
    g.fillStyle = rgba(col(o, W, hex('#b8c4dc')), 0.08); g.fill();
  },
  arbre(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y, L = o.life;
    g.strokeStyle = rgba(col(o, W, hex('#3f3446'))); g.lineWidth = 10 * s; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 6 * s, y - 70 * s, x + 4 * s, y - 120 * s); g.stroke();
    const leaf = col(o, W, mixc(hex('#2c3550'), hex('#4f6a6a'), L));
    const sway = Math.sin(t * 0.7 + o.ph) * 3 * s;
    g.fillStyle = rgba(leaf);
    for (const [dx, dy, r] of [[-30, -140, 46], [26, -150, 50], [0, -185, 48], [-44, -176, 34], [44, -184, 34]]) { g.beginPath(); g.arc(x + dx * s + sway, y + dy * s, r * s, 0, TAU); g.fill(); }
    if (L > 0.1) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) glow(g, x + Math.sin(t * 0.6 + i * 2.1) * 60 * s, y - 160 * s + Math.cos(t * 0.8 + i) * 40 * s, 10 * s, hex('#f8e6a0'), 0.6 * L * W.ex); g.globalCompositeOperation = 'source-over'; }
  },
  table(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y, lit = o.d.litV || [0, 0, 0];
    g.fillStyle = rgba(col(o, W, hex('#4a3e52'))); rr(g, x - 4 * s, y - 40 * s, 8 * s, 40 * s, 3 * s); g.fill();
    g.fillStyle = rgba(col(o, W, hex('#e6dccb'))); g.beginPath(); g.ellipse(x, y - 42 * s, 58 * s, 10 * s, 0, 0, TAU); g.fill();
    [-28, 0, 28].forEach((dx, i) => {
      const cx = x + dx * s, cy = y - 46 * s, h = (i === 1 ? 26 : 20) * s;
      g.fillStyle = rgba(col(o, W, hex('#f4ead8'))); rr(g, cx - 3.5 * s, cy - h, 7 * s, h, 2 * s); g.fill();
      const v = lit[i];
      if (v > 0.02) {
        const fl = 1 + Math.sin(t * 13 + i * 2) * 0.12 + Math.sin(t * 7.3 + i) * 0.08;
        g.fillStyle = rgba(hex('#ffd38a'), v); g.beginPath(); g.ellipse(cx, cy - h - 6 * s, 3.5 * s * fl, 7 * s * fl, 0, 0, TAU); g.fill();
        g.globalCompositeOperation = 'lighter'; glow(g, cx, cy - h - 6 * s, 70 * s * v * fl, hex('#ffb35a'), 0.5 * v * W.ex); g.globalCompositeOperation = 'source-over';
      }
    });
  },
  cadeau(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y, f = ease(o.d.form || 0), rb = o.d.ribbon || 0, op = o.d.open || 0;
    if (f < 0.02) return;
    const w = 44 * s * f, h = 34 * s * f;
    g.fillStyle = rgba(col(o, W, hex('#C6A6B4'))); rr(g, x - w / 2, y - h, w, h, 4 * s); g.fill();
    // couvercle
    g.save(); g.translate(x, y - h); g.rotate(-op * 0.9); g.translate(-op * 14 * s, -op * 20 * s);
    g.fillStyle = rgba(col(o, W, hex('#b28fa0'))); rr(g, -w / 2 - 3 * s, -9 * s * f, w + 6 * s, 9 * s * f, 3 * s); g.fill();
    if (rb > 0.02) {
      g.strokeStyle = rgba(col(o, W, hex('#F3C078')), rb); g.lineWidth = 4 * s;
      g.beginPath(); g.ellipse(-8 * s, -14 * s, 9 * s * rb, 6 * s * rb, -0.5, 0, TAU); g.ellipse(8 * s, -14 * s, 9 * s * rb, 6 * s * rb, 0.5, 0, TAU); g.stroke();
    }
    g.restore();
    if (rb > 0.02) { g.fillStyle = rgba(col(o, W, hex('#F3C078')), rb); g.fillRect(x - 3 * s, y - h, 6 * s, h); }
    if (op > 0.02) { g.globalCompositeOperation = 'lighter'; glow(g, x, y - h - 10 * s, 140 * s * op, hex('#FFE8B0'), 0.6 * op * W.ex); g.globalCompositeOperation = 'source-over'; }
  },
  photo(g, o, t, W) {
    const s = o.s, img = o.d.img, w = 70 * s, h = 56 * s;
    const fx = o.x + Math.sin(t * 0.8 + o.ph) * 4, fy = o.y - 160 * s + Math.sin(t * 1.1 + o.ph) * 6;
    g.save(); g.translate(fx, fy); g.rotate(Math.sin(t * 0.6 + o.ph) * 0.08);
    g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, 110 * s, col(o, W, hex('#FFE0A8')), 0.3 * o.life * W.ex); g.globalCompositeOperation = 'source-over';
    g.globalAlpha = o.here; g.fillStyle = rgba(col(o, W, hex('#f6efe4'))); g.fillRect(-w / 2 - 5 * s, -h / 2 - 5 * s, w + 10 * s, h + 18 * s);
    if (img) { g.filter = Math.max(o.grey, W.grey) > 0.3 ? 'grayscale(0.8)' : 'none'; g.drawImage(img, -w / 2, -h / 2, w, h); g.filter = 'none'; }
    else { g.fillStyle = rgba(col(o, W, hex('#3a3258'))); g.fillRect(-w / 2, -h / 2, w, h); glow(g, -10 * s, 0, 14 * s, hex('#A0AEC4'), 0.9); glow(g, 10 * s, 0, 14 * s, hex('#C6A6B4'), 0.9); }
    g.restore();
  },
  banc(g, o, t, W) {
    const s = o.s, x = o.x, y = o.y; const c = col(o, W, hex('#3e3550'));
    g.fillStyle = rgba(c); rr(g, x - 60 * s, y - 30 * s, 120 * s, 8 * s, 3 * s); g.fill();
    g.fillRect(x - 52 * s, y - 24 * s, 6 * s, 24 * s); g.fillRect(x + 46 * s, y - 24 * s, 6 * s, 24 * s);
  },
};

// ---------------------------------------------------------------- paysages qu'on révèle le long de l'horizon
// ax : la position de la caméra pour laquelle le paysage est centré
const PAYS = {
  montagnes(g, l, W, cx) {
    const p = 0.28, X = l.ax * p + cx * (1 - p), a = l.reveal;
    const c = grey(mixc(W.pal.c.far, hex('#9a8fc0'), 0.35), W.grey), snow = grey(hex('#f4eefc'), W.grey);
    for (let i = 0; i < 6; i++) {
      const px = X - 700 + i * 260 + (i % 2) * 60, h = 200 + ((i * 97) % 140), base = 640, rise = ease(a * 1.4 - i * 0.08);
      if (rise <= 0) continue;
      g.globalAlpha = rise; g.fillStyle = rgba(c);
      g.beginPath(); g.moveTo(px - 220, base); g.quadraticCurveTo(px - 60, base - h * rise * 0.9, px, base - h * rise); g.quadraticCurveTo(px + 60, base - h * rise * 0.9, px + 220, base); g.fill();
      g.fillStyle = rgba(snow, 0.85 * rise); g.beginPath(); g.moveTo(px - 46, base - h * rise * 0.8); g.quadraticCurveTo(px - 14, base - h * rise * 1.0, px, base - h * rise); g.quadraticCurveTo(px + 16, base - h * rise * 0.98, px + 46, base - h * rise * 0.8); g.quadraticCurveTo(px, base - h * rise * 0.86, px - 46, base - h * rise * 0.8); g.fill();
    }
    g.globalAlpha = 1;
  },
  ville(g, l, W, cx, t) {
    const p = 0.34, X = l.ax * p + cx * (1 - p), a = l.reveal, R = seeded(41);
    const c = grey(mixc(W.pal.c.far, hex('#2a2550'), 0.4), W.grey);
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26; i++) {
      const bx = X - 760 + i * 58 + R() * 20, bw = 40 + R() * 30, bh = (60 + R() * 170) * ease(a * 1.5 - i * 0.02), base = 650;
      if (bh <= 1) continue;
      g.globalAlpha = 1; g.fillStyle = rgba(c); g.fillRect(bx, base - bh, bw, bh);
      g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 6; k++) { const wx = bx + 6 + R() * (bw - 12), wy = base - 10 - R() * (bh - 16); if (R() < 0.6) glow(g, wx, wy, 7, grey(hex('#FFD08A'), W.grey), 0.6 * a * (0.7 + 0.3 * Math.sin(t * 2 + k + i))); }
      g.globalCompositeOperation = 'source-over';
    }
    g.globalCompositeOperation = 'lighter'; glowOval(g, X, 640, 800, 140, grey(hex('#ff9f70'), W.grey), 0.18 * a); g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  },
  lac(g, l, W, cx, t) {
    const p = 0.55, X = l.ax * p + cx * (1 - p), a = ease(l.reveal);
    if (a <= 0.01) return;
    g.globalAlpha = a; g.fillStyle = rgba(grey(mixc(W.pal.c.mid, hex('#2b3b6a'), 0.5), W.grey));
    g.beginPath(); g.ellipse(X, 704, 520 * a, 26, 0, 0, TAU); g.fill();
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const yy = 690 + i * 2.2, w = (60 + 40 * Math.sin(t * 1.3 + i)) * (1 - i / 16); glowOval(g, X + 120 + Math.sin(t * 0.7 + i * 0.9) * 8, yy, w, 3, grey(hex('#fff0c8'), W.grey), 0.35 * a); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  },
  lanternes(g, l, W, cx, t) {
    const p = 0.6, X = l.ax * p + cx * (1 - p), a = l.reveal;
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 22; i++) {
      const lx = X - 600 + ((i * 137) % 1200), ly = 600 - ((t * 14 + i * 53) % 600) * ease(a), sw = Math.sin(t + i) * 10;
      glow(g, lx + sw, ly, 26, grey(hex('#ffb86a'), W.grey), 0.55 * a);
      glow(g, lx + sw, ly, 6, [255, 240, 210], 0.9 * a);
    }
    g.globalCompositeOperation = 'source-over';
  },
};

// ---------------------------------------------------------------- le monde
export class Monde {
  constructor(core) {
    this.core = core; this.pal = new Palette('nuit');
    this.grey = 0; this.greyT = 0; this.ex = 1; this.pulse = 0;
    this.fleurs = []; this.etoiles = []; this.liens = []; this.objets = []; this.pays = []; this.traits = []; this.filantes = [];
    this.moon = { x: -260, y: 170, show: 0, showT: 0 };
    this.starsOn = 1; this.starsT = 1;
    const R = seeded(5);
    this.stars = Array.from({ length: 360 }, () => ({ x: (R() - 0.5) * 7000, y: -1600 + R() * 2180, r: 0.6 + Math.pow(R(), 3) * 2.6, ph: R() * 6, sp: 0.8 + R() * 2.4 }));
    this.nebs = Array.from({ length: 7 }, (_, i) => ({ x: (R() - 0.5) * 3600, y: 120 + R() * 360, r: 500 + R() * 500, k: i % 2 }));
    this.clouds = Array.from({ length: 7 }, () => ({ x: (R() - 0.5) * 5000, y: 300 + R() * 220, w: 260 + R() * 340, v: 4 + R() * 8 }));
    this.tufts = Array.from({ length: 900 }, (_, i) => ({ x: -9000 + i * 20 + R() * 14, h: 6 + R() * 14, ph: R() * 6 }));
    this.motes = Array.from({ length: 70 }, () => ({ x: R(), y: R(), z: 0.6 + R() * 0.8, ph: R() * 6, v: 6 + R() * 12 }));
  }
  get c() { return this.pal.c; }
  add(o) { this.objets.push(o); return o; }
  fleur(x, y, o) { const f = new Fleur(x, y ?? groundY(x) + (o && o.front ? 14 : Math.random() * 6), o); this.fleurs.push(f); return f; }
  etoile(x, y, o) { const e = new Etoile(x, y, o); this.etoiles.push(e); return e; }
  paysage(type, ax) { const l = { type, ax, reveal: 0 }; this.pays.push(l); return l; }
  filante() { const v = this.core.view(); this.filantes.push({ x: v.x0 + Math.random() * v.w, y: v.y0 + Math.random() * v.h * 0.25, vx: -420 - Math.random() * 300, vy: 220 + Math.random() * 120, t: 0 }); }
  clear() { this.fleurs = []; this.etoiles = []; this.liens = []; this.objets = []; this.pays = []; this.traits = []; this.filantes = []; }

  update(dt, t) {
    this.pal.update(dt);
    this.grey = damp(this.grey, this.greyT, 1.2, dt);
    this.starsOn = damp(this.starsOn, this.starsT, 1, dt);
    this.moon.show = damp(this.moon.show, this.moon.showT, 1, dt);
    this.pulse = Math.max(0, this.pulse - dt * 0.6);
    this.ex = this.pal.c.exposure * (1 + this.pulse * 0.6);
    for (const f of this.fleurs) f.update(dt);
    for (const e of this.etoiles) e.update(dt);
    for (const o of this.objets) o.update(dt);
    for (const l of this.liens) l.t = Math.min(1, l.t + dt * 2.5);
    for (const c of this.clouds) c.x += c.v * dt;
    for (const s of this.filantes) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    this.filantes = this.filantes.filter((s) => s.t < 1.4);
  }

  // ciel, en coordonnées d'écran
  drawSky(g) {
    const C = this.core, c = this.c, W = C.cv.width, H = C.cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const hy = clamp(C.toScreen(0, 650)[1] * C.dpr / H, 0.3, 1.2);
    const gr = g.createLinearGradient(0, 0, 0, H);
    const gc = (k) => grey(k, this.grey);
    gr.addColorStop(0, rgba(gc(c.top))); gr.addColorStop(clamp(hy * 0.55), rgba(gc(c.mid))); gr.addColorStop(clamp(hy * 0.97), rgba(gc(c.low))); gr.addColorStop(1, rgba(gc(c.low)));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }

  drawBack(g, t) {
    const C = this.core, cx = C.cam.x, v = C.view(), c = this.c, gk = this.grey;
    const par = (p) => cx * (1 - p);
    g.globalCompositeOperation = 'lighter';
    for (const n of this.nebs) glow(g, n.x + par(0.04), n.y, n.r, grey(n.k ? c.neb1 : c.neb2, gk), 0.24 * this.ex);
    // étoiles du fond
    const minR = 1.1 / C.k, nS = Math.floor(this.stars.length * C.q.stars);
    const sc = grey(c.star, gk);
    for (let i = 0; i < nS; i++) {
      const s = this.stars[i], x = s.x + par(0.06), y = s.y;
      if (x < v.x0 - 20 || x > v.x1 + 20 || y < v.y0 - 20 || y > 680) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * s.sp + s.ph);
      const a = this.starsOn * tw * (y < 560 ? 1 : (680 - y) / 120);
      glow(g, x, y, Math.max(s.r, minR) * 4, sc, a * 0.5);
      if (s.r > 1.8) glow(g, x, y, Math.max(s.r, minR) * 1.4, [255, 255, 255], a * 0.8);
    }
    for (const s of this.filantes) {
      const k = 1 - s.t / 1.4, x = s.x + par(0.1), y = s.y;
      g.globalAlpha = k * 0.8; g.strokeStyle = rgba(lighten(sc, 0.4)); g.lineWidth = 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - s.vx * 0.12, y - s.vy * 0.12); g.stroke();
      glow(g, x, y, 14, sc, k);
    }
    // lune
    if (this.moon.show > 0.01) {
      const mx = this.moon.x + par(0.1), my = this.moon.y, a = this.moon.show;
      glow(g, mx, my, 220, grey(hex('#fff0c8'), gk), 0.25 * a * this.ex);
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = a;
      g.fillStyle = rgba(grey(hex('#fff4dc'), gk)); g.beginPath(); g.arc(mx, my, 40, 0, TAU); g.fill();
      g.fillStyle = rgba(grey(c.mid, gk), 0.92); g.beginPath(); g.arc(mx + 16, my - 9, 36, 0, TAU); g.fill();
      g.globalCompositeOperation = 'lighter';
    }
    // nuages
    for (const cl of this.clouds) {
      const x = ((cl.x + par(0.25) - v.x0 + 3000) % 6000) + v.x0 - 3000;
      glowOval(g, x, cl.y, cl.w, cl.w * 0.22, grey(mixc(c.low, c.neb1, 0.4), gk), 0.13 * this.ex);
      glowOval(g, x + cl.w * 0.3, cl.y - 10, cl.w * 0.6, cl.w * 0.16, grey(c.neb1, gk), 0.08 * this.ex);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // étoiles dessinées et constellations (au premier plan du ciel)
    g.globalCompositeOperation = 'lighter';
    for (const l of this.liens) {
      const a = l.a, b = l.b, k = ease(l.t);
      g.globalAlpha = 0.55 * (l.alpha ?? 1); g.strokeStyle = rgba(grey(lighten(c.accent, 0.3), gk)); g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(lerp(a.x, b.x, k), lerp(a.y, b.y, k)); g.stroke();
      g.globalAlpha = 0.18 * (l.alpha ?? 1); g.lineWidth = 9; g.stroke();
    }
    for (const e of this.etoiles) e.draw(g, t, this);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // paysages lointains
    for (const l of this.pays) if (l.reveal > 0.01) PAYS[l.type](g, l, this, cx, t);
    // collines
    for (const L of HILLS) this.hill(g, L, v, cx);
    // sol
    this.ground(g, v, t);
  }

  // le lavis : de grandes taches d'aquarelle, aux bords plus foncés, qui dérivent lentement
  lavisTexture() {
    if (this._lavis) return this._lavis;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d'), R = seeded(17);
    g.fillStyle = '#808080'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 70; i++) {
      const x = R() * 1024, y = R() * 512, r = 40 + R() * 160, l = 90 + R() * 80;
      const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r);
      gr.addColorStop(0, `rgba(${l},${l},${l},0.25)`); gr.addColorStop(0.82, `rgba(${l - 30},${l - 30},${l - 30},0.35)`); gr.addColorStop(0.92, `rgba(${l - 55},${l - 55},${l - 55},0.4)`); gr.addColorStop(1, 'rgba(128,128,128,0)');
      g.fillStyle = gr; g.beginPath();
      for (let k = 0; k <= 24; k++) { const a = (k / 24) * TAU, rr = r * (0.8 + 0.25 * noise(a * 2 + i * 7)); k ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
      g.fill();
    }
    return (this._lavis = c);
  }
  drawLavis(g) {
    const C = this.core, W = C.cv.width, H = C.cv.height, T = this.lavisTexture();
    g.setTransform(1, 0, 0, 1, 0, 0);
    const sc = Math.max(W / 1024, H / 512) * 1.4, ox = -((C.cam.x * C.k * C.dpr * 0.15) % (1024 * sc)) - 1024 * sc * 0.2;
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = 0.55;
    for (let x = ox; x < W; x += 1024 * sc) g.drawImage(T, x, -H * 0.1, 1024 * sc, 512 * sc);
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.07; g.fillStyle = rgba(grey(this.c.wash, this.grey)); g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  hill(g, L, v, cx) {
    const off = cx * (1 - L.p), col = grey(this.c[L.key], this.grey);
    const x0 = v.x0 - off - 40, x1 = v.x1 - off + 40, step = 26;
    g.beginPath(); g.moveTo(x0 + off, v.y1 + 60);
    for (let x = x0; x <= x1 + step; x += step) g.lineTo(x + off, hillY(L, x));
    g.lineTo(x1 + off + step, v.y1 + 60); g.closePath();
    const gr = g.createLinearGradient(0, L.base - L.amp, 0, L.base + 200);
    gr.addColorStop(0, rgba(lighten(col, 0.06))); gr.addColorStop(1, rgba(darken(col, 0.25)));
    g.fillStyle = gr; g.fill();
    g.beginPath();
    for (let x = x0; x <= x1 + step; x += step) { const y = hillY(L, x); x === x0 ? g.moveTo(x + off, y) : g.lineTo(x + off, y); }
    // le pigment s'accumule au bord du lavis, et un liseré de lumière
    g.strokeStyle = rgba(darken(col, 0.25), 0.35); g.lineWidth = 5; g.stroke();
    g.strokeStyle = rgba(lighten(col, 0.3), 0.3); g.lineWidth = 1.6; g.stroke();
  }

  ground(g, v, t) {
    const col = grey(this.c.ground, this.grey), step = 22;
    g.beginPath(); g.moveTo(v.x0 - 40, v.y1 + 60);
    for (let x = v.x0 - 40; x <= v.x1 + 60; x += step) g.lineTo(x, groundY(x));
    g.lineTo(v.x1 + 60, v.y1 + 60); g.closePath();
    const gr = g.createLinearGradient(0, GROUND - 20, 0, GROUND + 260);
    gr.addColorStop(0, rgba(lighten(col, 0.1))); gr.addColorStop(1, rgba(darken(col, 0.3)));
    g.fillStyle = gr; g.fill();
    g.beginPath();
    for (let x = v.x0 - 40; x <= v.x1 + 60; x += step) { const y = groundY(x); x === v.x0 - 40 ? g.moveTo(x, y) : g.lineTo(x, y); }
    g.strokeStyle = rgba(darken(col, 0.25), 0.35); g.lineWidth = 5; g.stroke();
    g.strokeStyle = rgba(lighten(col, 0.3), 0.35); g.lineWidth = 1.6; g.stroke();
    // herbes
    g.strokeStyle = rgba(lighten(col, 0.18), 0.7); g.lineWidth = 1.6; g.lineCap = 'round';
    g.beginPath();
    for (const tf of this.tufts) {
      if (tf.x < v.x0 - 20 || tf.x > v.x1 + 20) continue;
      const y = groundY(tf.x) + 2, sw = Math.sin(t * 1.4 + tf.ph + tf.x * 0.01) * 3;
      g.moveTo(tf.x, y); g.quadraticCurveTo(tf.x + sw * 0.4, y - tf.h * 0.6, tf.x + sw, y - tf.h);
    }
    g.stroke();
  }

  // traits de couleur dessinés librement (chapitre 8)
  drawTraits(g) {
    for (const tr of this.traits) {
      if (tr.pts.length < 2) continue;
      g.globalCompositeOperation = 'source-over'; g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = rgba(tr.c, 0.5 * (tr.a ?? 1)); g.lineWidth = tr.w;
      g.beginPath(); g.moveTo(tr.pts[0][0], tr.pts[0][1]);
      for (let i = 1; i < tr.pts.length - 1; i++) { const a = tr.pts[i], b = tr.pts[i + 1]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      g.stroke();
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(lighten(tr.c, 0.4), 0.18 * (tr.a ?? 1)); g.lineWidth = tr.w * 2.4; g.stroke();
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  drawFront(g, t) {
    const C = this.core, v = C.view(), cx = C.cam.x, p = 1.22, off = cx * (1 - p);
    const col = grey(this.c.fore, this.grey);
    g.beginPath(); g.moveTo(v.x0 - 80, v.y1 + 80);
    for (let x = v.x0 - off - 80; x <= v.x1 - off + 80; x += 30) g.lineTo(x + off, 968 - 40 * noise(x * 0.004 + 91));
    g.lineTo(v.x1 + 80, v.y1 + 80); g.closePath(); g.fillStyle = rgba(col); g.fill();
    // poussières lumineuses
    g.globalCompositeOperation = 'lighter';
    const mc = grey(this.c.mote, this.grey), n = Math.min(this.motes.length, Math.floor(this.motes.length * C.q.parts + 10));
    for (let i = 0; i < n; i++) {
      const m = this.motes[i];
      const x = v.x0 + (((m.x * v.w + Math.sin(t * 0.3 + m.ph) * 40 - cx * (m.z - 1) * 0.3) % v.w) + v.w) % v.w;
      const y = v.y0 + ((((m.y * v.h - t * m.v) % v.h) + v.h) % v.h);
      glow(g, x, y, 5 * m.z, mc, (0.25 + 0.25 * Math.sin(t * 2 + m.ph)) * this.ex);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
}
