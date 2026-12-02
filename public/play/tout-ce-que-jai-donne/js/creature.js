// Les deux personnages : de petites créatures arrondies, une lumière vivante au milieu de la poitrine.
// Toute leur personnalité passe par les regards, les postures, la respiration et les gestes.
import { clamp, lerp, damp, ease, TAU, hex, mixc, rgba, lighten, darken, grey } from './util.js';
import { drawCoeur, beat } from './fx.js';
import { groundY } from './monde.js';

const STYLE = {
  lui: { body: hex('#A0AEC4'), bodyD: hex('#7a88a6'), limb: hex('#8492ae'), hair: hex('#56627f'), cheek: [214, 150, 160], heart: hex('#F3C078') },
  elle: { body: hex('#D3B2C0'), bodyD: hex('#B08EA2'), limb: hex('#c09fb0'), hair: hex('#8F86AA'), hairL: hex('#ACA3C8'), cheek: [236, 140, 152], heart: hex('#FFD3A6') },
};

// poses des bras : angle depuis la verticale (0 = bras le long du corps, + vers la droite)
const POSES = {
  repos: (d) => [-0.16, 0.16],
  tendre: (d) => (d > 0 ? [-0.12, 1.35] : [-1.35, 0.12]),
  main: (d) => (d > 0 ? [-0.14, 0.95] : [-0.95, 0.14]),
  joie: () => [-2.5, 2.5],
  offrir: (d) => (d > 0 ? [0.85, 1.15] : [-1.15, -0.85]),
  calin: (d) => (d > 0 ? [0.95, 1.35] : [-1.35, -0.95]),
  replie: () => [0.42, -0.42],
  ciel: (d) => (d > 0 ? [-0.2, 2.6] : [-2.6, 0.2]),
  ouvert: () => [-0.75, 0.75],
};

export class Creature {
  constructor(who, x, o = {}) {
    this.who = who; this.st = STYLE[who];
    this.x = x; this.tx = x; this.y = groundY(x); this.k = o.k ?? 230; this.scale = 1; this.alpha = 1; this.alphaT = 1;
    this.face = 0; this.faceT = 0; this.look = [0, 0]; this.gaze = null; this.speed = 140;
    this.blinkT = 2 + Math.random() * 2; this.blink = 0; this.walking = 0; this.walkPh = 0; this.jump = 0;
    this.v = { smile: 0.25, joy: 0, sad: 0, sit: 0, lean: 0, slump: 0, tilt: 0, closed: 0, blush: who === 'elle' ? 0.5 : 0.15 };
    this.t_ = { ...this.v };
    this.pose = 'repos'; this.arms = [-0.16, 0.16]; this.armOverride = null;
    this.heart = { size: 1, sizeT: 1, bright: 1, brightT: 1, c: this.st.heart.slice(), cT: this.st.heart.slice(), pulse: 0, period: who === 'lui' ? 1.2 : 0.92, ph: Math.random(), manual: 0, seed: Math.random() * 10, flicker: 0, flickerT: 0, sx: 0, sy: 0, stretchK: 0, locked: null };
    this.laughT = 0; this.grey = 0; this.greyT = 0; this.ghost = 0; this.hairSway = 0; this.dirToOther = 1; this.offset = [0, 0];
  }
  set(o) { for (const k in o) { if (k in this.t_) this.t_[k] = o[k]; else if (k === 'pose') this.pose = o[k]; else this[k] = o[k]; } return this; }
  coeur(o) { const h = this.heart; if (o.size != null) h.sizeT = o.size; if (o.bright != null) h.brightT = o.bright; if (o.period != null) h.period = o.period; if (o.c) h.cT = o.c; if (o.flicker != null) h.flickerT = o.flicker; return this; }
  laugh(d = 1.8) { this.laughT = d; this.jump = 1; }
  hop() { this.jump = 1; }
  pulseNow(k = 1) { this.heart.manual = Math.max(this.heart.manual, k); }
  walkTo(x, speed = 140) {
    this.tx = x; this.speed = speed;
    return new Promise((res) => { const chk = () => (Math.abs(this.x - this.tx) < 3 ? res() : setTimeout(chk, 60)); chk(); });
  }
  // position d'un point du corps dans le monde (lx, ly en fractions de k)
  P(lx, ly) {
    const k = this.k * this.scale, a = this.v.lean * 0.22 + this.walking * this.face * 0.05;
    const x = lx * k, y = ly * k, c = Math.cos(a), s = Math.sin(a);
    return [this.x + this.offset[0] + x * c - y * s, this.y + this.offset[1] - this.jumpY() + x * s + y * c];
  }
  jumpY() { return Math.sin(Math.PI * clamp(1 - this.jump)) * 0 + (this.jump > 0 ? Math.sin(Math.PI * (1 - this.jump)) * 0.09 * this.k * this.scale : 0); }
  geom() { const sd = this.v.sit * 0.17, sl = this.v.slump * 0.05; return { hip: -0.19 + sd, sh: -0.56 + sd + sl * 0.5, head: -0.8 + sd + sl, heart: -0.42 + sd + sl * 0.4 }; }
  heartPos() { const G = this.geom(); return this.P(this.face * 0.012, G.heart); }
  headPos() { const G = this.geom(); return this.P(this.face * 0.03, G.head); }

  update(dt, t, other) {
    const v = this.v, T = this.t_;
    for (const k in v) v[k] = damp(v[k], T[k], k === 'sit' ? 3 : 4, dt);
    this.alpha = damp(this.alpha, this.alphaT, 2, dt);
    this.grey = damp(this.grey, this.greyT, 1.4, dt);
    // marche
    const dx = this.tx - this.x;
    if (Math.abs(dx) > 2) {
      const sp = Math.sign(dx) * Math.min(this.speed, Math.abs(dx) * 3.2 + 20);
      this.x += sp * dt; if (Math.abs(this.tx - this.x) < 2.5 || Math.sign(this.tx - this.x) !== Math.sign(dx)) this.x = this.tx;
      this.walking = damp(this.walking, Math.min(1, Math.abs(sp) / 90), 8, dt);
      this.faceT = Math.sign(dx) * 0.85;
    } else this.walking = damp(this.walking, 0, 6, dt);
    this.walkPh += dt * (6 + this.speed * 0.012) * (this.walking > 0.05 ? 1 : 0);
    this.y = groundY(this.x);
    this.jump = Math.max(0, this.jump - dt * 2.4);
    // regard
    let gx, gy;
    const g = typeof this.gaze === 'function' ? this.gaze() : this.gaze;
    if (g && g.headPos) [gx, gy] = g.headPos(); else if (Array.isArray(g)) [gx, gy] = g; else { gx = this.x + (this.faceT || 0.0001) * 400; gy = this.headPos()[1]; }
    const [hx, hy] = this.headPos();
    const d = Math.hypot(gx - hx, gy - hy) || 1;
    this.look[0] = damp(this.look[0], clamp((gx - hx) / d * 1.2, -1, 1), 7, dt);
    this.look[1] = damp(this.look[1], clamp((gy - hy) / d * 1.2, -1, 1), 7, dt);
    if (this.walking < 0.3) this.faceT = clamp((gx - this.x) / 260, -1, 1) * 0.75;
    this.face = damp(this.face, this.faceT, 5, dt);
    if (other) this.dirToOther = Math.sign(other.x - this.x) || 1;
    // clignements
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blink = 1; this.blinkT = 2.4 + Math.random() * 3.6; }
    this.blink = Math.max(0, this.blink - dt * 8);
    // rire
    if (this.laughT > 0) { this.laughT -= dt; this.t_.joy = 1; if (this.laughT <= 0) this.t_.joy = 0; }
    // bras
    const base = (POSES[this.pose] || POSES.repos)(this.dirToOther);
    const sw = this.walking * Math.sin(this.walkPh) * 0.45;
    const tgt = this.armOverride || [base[0] + sw, base[1] - sw];
    const laughUp = v.joy * (this.pose === 'repos' ? 0.5 : 0);
    this.arms[0] = damp(this.arms[0], tgt[0] - laughUp, 9, dt);
    this.arms[1] = damp(this.arms[1], tgt[1] + laughUp, 9, dt);
    // cœur
    const h = this.heart;
    h.size = damp(h.size, h.sizeT, 1.6, dt); h.bright = damp(h.bright, h.brightT, 2, dt); h.flicker = damp(h.flicker, h.flickerT, 3, dt);
    h.c = mixc(h.c, h.cT, 1 - Math.exp(-2 * dt));
    if (h.locked) h.ph = h.locked(); else h.ph += dt / h.period;
    h.manual = Math.max(0, h.manual - dt * 3);
    h.pulse = Math.max(beat(h.ph) * 0.9, h.manual);
    h.sx = damp(h.sx, 0, 6, dt); h.sy = damp(h.sy, 0, 6, dt); h.stretchK = damp(h.stretchK, 0, 4, dt);
    this.hairSway = Math.sin(t * 1.3 + this.heart.seed) * 0.02 + this.walking * Math.sin(this.walkPh * 2) * 0.02;
  }

  draw(g, t, W) {
    if (this.alpha < 0.01) return;
    const st = this.st, v = this.v, k = this.k * this.scale, G = this.geom();
    const gk = Math.max(this.grey, W ? W.grey : 0);
    const C = (c) => grey(c, gk);
    const body = C(mixc(st.body, darken(st.body, 0.25), v.slump * 0.6)), bodyD = C(st.bodyD), limb = C(st.limb);
    const breathe = Math.sin(t * TAU / (this.who === 'lui' ? 4.2 : 3.8)) * 0.012 * (1 - v.slump * 0.5);
    const bob = -Math.abs(Math.sin(this.walkPh)) * 0.022 * this.walking;
    g.save();
    g.globalAlpha = this.alpha;
    // ombre
    g.fillStyle = 'rgba(6,6,18,0.28)'; g.beginPath(); g.ellipse(this.x + this.offset[0], this.y + 2, k * (0.2 + v.sit * 0.08), k * 0.035, 0, 0, TAU); g.fill();
    g.translate(this.x + this.offset[0], this.y + this.offset[1] - this.jumpY());
    g.rotate(v.lean * 0.22 + this.walking * this.face * 0.05);
    g.translate(0, bob * k);
    const f = this.face;
    // jambes
    g.lineCap = 'round'; g.strokeStyle = rgba(limb); g.lineWidth = 0.085 * k;
    for (const sd of [-1, 1]) {
      const hx = sd * 0.07 * k, hy = G.hip * k;
      if (v.sit > 0.5) { const fx = hx + (f >= 0 ? 1 : -1) * 0.2 * k * v.sit, fy = hy + 0.03 * k; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + (fx - hx) * 0.5, hy + 0.05 * k, fx, fy); g.stroke(); }
      else { const sw = this.walking * Math.sin(this.walkPh + (sd > 0 ? 0 : Math.PI)) * 0.42; const fx = hx + Math.sin(sw) * 0.17 * k, fy = Math.min(0, hy + Math.cos(sw) * 0.17 * k); g.beginPath(); g.moveTo(hx, hy); g.lineTo(fx, fy - 0.01 * k); g.stroke(); }
    }
    // cheveux longs (derrière)
    if (this.who === 'elle') {
      const hy = G.head * k, sway = this.hairSway * k + f * -0.02 * k;
      g.fillStyle = rgba(C(st.hair));
      g.beginPath();
      g.moveTo(-0.215 * k, hy - 0.02 * k);
      g.arc(0, hy, 0.215 * k, Math.PI, 0);
      g.lineTo(0.225 * k + sway * 0.5, hy + 0.3 * k);
      g.quadraticCurveTo(0.23 * k + sway, hy + 0.44 * k, 0.15 * k + sway, hy + 0.45 * k);
      g.lineTo(-0.15 * k + sway, hy + 0.45 * k);
      g.quadraticCurveTo(-0.23 * k + sway, hy + 0.44 * k, -0.225 * k + sway * 0.5, hy + 0.3 * k);
      g.closePath(); g.fill();
    }
    // corps
    const sy = G.sh * k, hy2 = G.hip * k, wTop = 0.15 * k, wBot = (this.who === 'elle' ? 0.21 : 0.18) * k;
    g.save(); g.translate(0, hy2); g.scale(1, 1 + breathe); g.translate(0, -hy2);
    const grd = g.createLinearGradient(0, sy, 0, hy2 + 0.05 * k);
    grd.addColorStop(0, rgba(lighten(body, 0.08))); grd.addColorStop(1, rgba(bodyD));
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, sy - 0.05 * k);
    g.bezierCurveTo(-wTop * 0.8, sy - 0.05 * k, -wTop, sy + 0.02 * k, -(wTop + wBot) / 2, (sy + hy2) / 2);
    if (this.who === 'elle') { g.bezierCurveTo(-wBot, hy2 - 0.04 * k, -wBot * 1.05, hy2 + 0.04 * k, -wBot * 0.7, hy2 + 0.05 * k); g.quadraticCurveTo(0, hy2 + 0.08 * k, wBot * 0.7, hy2 + 0.05 * k); g.bezierCurveTo(wBot * 1.05, hy2 + 0.04 * k, wBot, hy2 - 0.04 * k, (wTop + wBot) / 2, (sy + hy2) / 2); }
    else { g.bezierCurveTo(-wBot, hy2 - 0.04 * k, -wBot * 0.85, hy2 + 0.05 * k, 0, hy2 + 0.05 * k); g.bezierCurveTo(wBot * 0.85, hy2 + 0.05 * k, wBot, hy2 - 0.04 * k, (wTop + wBot) / 2, (sy + hy2) / 2); }
    g.bezierCurveTo(wTop, sy + 0.02 * k, wTop * 0.8, sy - 0.05 * k, 0, sy - 0.05 * k);
    g.fill();
    // reflet de la lumière du cœur sur le corps
    g.globalCompositeOperation = 'soft-light'; g.globalAlpha = this.alpha * 0.5 * this.heart.bright;
    const rg = g.createRadialGradient(0, G.heart * k, 0, 0, G.heart * k, 0.3 * k);
    rg.addColorStop(0, rgba(this.heart.c)); rg.addColorStop(1, rgba(this.heart.c, 0));
    g.fillStyle = rg; g.fill();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = this.alpha;
    g.restore();
    // bras
    g.strokeStyle = rgba(limb); g.lineWidth = 0.072 * k;
    for (const [i, sd] of [[0, -1], [1, 1]]) {
      const a = this.arms[i], shx = sd * 0.13 * k, shy = sy + 0.04 * k, L = 0.27 * k;
      const ex = shx + Math.sin(a) * L, ey = shy + Math.cos(a) * L;
      const mx = (shx + ex) / 2 + Math.cos(a) * sd * 0.035 * k, my = (shy + ey) / 2 - Math.sin(a) * sd * 0.035 * k;
      g.beginPath(); g.moveTo(shx, shy); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
      g.fillStyle = rgba(lighten(limb, 0.06)); g.beginPath(); g.arc(ex, ey, 0.045 * k, 0, TAU); g.fill();
    }
    // tête
    const hx = f * 0.02 * k, hy = G.head * k;
    g.save(); g.translate(hx, hy); g.rotate(v.tilt * 0.35 + this.hairSway * 0.5);
    const hg = g.createRadialGradient(-0.06 * k, -0.08 * k, 0.02 * k, 0, 0, 0.22 * k);
    hg.addColorStop(0, rgba(lighten(body, 0.16))); hg.addColorStop(1, rgba(body));
    g.fillStyle = hg; g.beginPath(); g.arc(0, 0, 0.19 * k, 0, TAU); g.fill();
    // visage
    const fx = f * 0.055 * k + this.look[0] * 0.028 * k, fy = this.look[1] * 0.024 * k + v.slump * 0.02 * k;
    const ink = 'rgba(38,32,56,0.95)';
    // joues
    g.fillStyle = rgba(st.cheek, (v.blush + v.joy * 0.25) * 0.45 * (1 - gk * 0.7));
    for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(fx + sd * 0.105 * k, 0.065 * k + fy, 0.036 * k, 0.022 * k, 0, 0, TAU); g.fill(); }
    // yeux
    const happy = v.joy > 0.5, closed = Math.max(v.closed, happy ? 1 : 0);
    for (const sd of [-1, 1]) {
      const ex = fx + sd * 0.066 * k, ey = 0.012 * k + fy;
      if (closed > 0.5) {
        g.strokeStyle = ink; g.lineWidth = 0.014 * k; g.beginPath();
        if (happy) g.arc(ex, ey + 0.012 * k, 0.026 * k, Math.PI * 1.15, Math.PI * 1.85);
        else g.arc(ex, ey - 0.006 * k, 0.024 * k, Math.PI * 0.15, Math.PI * 0.85);
        g.stroke(); continue;
      }
      const ry = 0.034 * k * Math.max(0.08, 1 - this.blink);
      g.fillStyle = ink; g.beginPath(); g.ellipse(ex, ey, 0.025 * k, ry, 0, 0, TAU); g.fill();
      if (ry > 0.01 * k) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(ex - 0.008 * k + this.look[0] * 0.004 * k, ey - 0.012 * k, 0.008 * k, 0, TAU); g.fill(); }
      if (v.sad > 0.05) { // paupière triste : le coin extérieur tombe
        g.fillStyle = rgba(lighten(body, 0.1)); g.beginPath();
        g.moveTo(ex - 0.034 * k, ey - 0.04 * k); g.lineTo(ex + 0.034 * k, ey - 0.04 * k);
        g.lineTo(ex + 0.034 * k, ey - 0.04 * k + v.sad * 0.03 * k + (sd > 0 ? 0.012 * k : 0) * v.sad);
        g.lineTo(ex - 0.034 * k, ey - 0.04 * k + v.sad * 0.03 * k + (sd < 0 ? 0.012 * k : 0) * v.sad); g.fill();
      }
    }
    // bouche
    const mx = fx, my = 0.078 * k + fy;
    if (happy) { g.fillStyle = 'rgba(70,40,60,0.9)'; g.beginPath(); g.ellipse(mx, my, 0.03 * k, 0.022 * k, 0, 0, Math.PI); g.fill(); }
    else { const sm = v.smile - v.sad * 0.8; g.strokeStyle = ink; g.lineWidth = 0.012 * k; g.beginPath(); g.moveTo(mx - 0.026 * k, my); g.quadraticCurveTo(mx, my + sm * 0.03 * k, mx + 0.026 * k, my); g.stroke(); }
    // cheveux devant
    if (this.who === 'elle') {
      g.fillStyle = rgba(C(st.hair));
      g.beginPath();
      g.moveTo(-0.2 * k, 0.0);
      g.arc(0, 0, 0.2 * k, Math.PI * 1.02, Math.PI * 1.98);
      g.quadraticCurveTo(0.12 * k, -0.11 * k, -0.02 * k + f * 0.02 * k, -0.075 * k);
      g.quadraticCurveTo(-0.12 * k, -0.06 * k, -0.2 * k, 0.0);
      g.fill();
      g.strokeStyle = rgba(lighten(C(st.hairL), 0.1), 0.6); g.lineWidth = 0.012 * k;
      g.beginPath(); g.arc(0, 0.01 * k, 0.17 * k, Math.PI * 1.25, Math.PI * 1.6); g.stroke();
    } else {
      // cheveux courts en bataille : une calotte, une frange en mèches ondulées, un épi
      const hc = C(st.hair), sw = this.hairSway * k * 0.6;
      g.fillStyle = rgba(hc);
      g.beginPath();
      g.moveTo(-0.195 * k, 0.0);
      g.arc(0, 0, 0.198 * k, Math.PI * 1.0, Math.PI * 2.0);
      // bord de la frange : des mèches arrondies qui tombent sur le front
      const pts = [[0.19, -0.02], [0.15, -0.075], [0.11, -0.05], [0.07, -0.1], [0.02, -0.065], [-0.03, -0.11], [-0.08, -0.07], [-0.12, -0.1], [-0.16, -0.05], [-0.195, 0.0]];
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        g.quadraticCurveTo(((x0 + x1) / 2 + f * 0.01) * k + sw, (Math.max(y0, y1) + 0.025) * k, x1 * k + sw * (i % 2), y1 * k);
      }
      g.closePath(); g.fill();
      // l'épi sur le dessus
      g.beginPath(); g.moveTo(0.0, -0.19 * k); g.quadraticCurveTo(0.05 * k + sw, -0.29 * k, 0.1 * k + sw * 1.5, -0.25 * k); g.quadraticCurveTo(0.05 * k, -0.24 * k, 0.03 * k, -0.18 * k); g.fill();
      g.beginPath(); g.moveTo(-0.05 * k, -0.19 * k); g.quadraticCurveTo(-0.07 * k + sw, -0.26 * k, -0.02 * k + sw, -0.27 * k); g.quadraticCurveTo(-0.02 * k, -0.23 * k, 0.0, -0.19 * k); g.fill();
      // reflets
      g.strokeStyle = rgba(lighten(hc, 0.25), 0.55); g.lineWidth = 0.01 * k; g.lineCap = 'round';
      g.beginPath(); g.arc(-0.02 * k, -0.02 * k, 0.15 * k, Math.PI * 1.2, Math.PI * 1.45); g.stroke();
    }
    g.restore();
    g.restore();
    // la lumière du cœur
    const [cx, cy] = this.heartPos();
    drawCoeur(g, cx, cy, this.alpha < 1 ? { ...this.heart, bright: this.heart.bright * this.alpha } : this.heart, t, W);
    g.globalAlpha = 1;
  }
}
