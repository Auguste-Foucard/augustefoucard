// La créature : dessin vectoriel animé (respiration, squash & stretch, oreilles à ressort,
// regard qui suit le doigt, expressions), et transformations progressives liées à la corruption.
import { TAU, clamp, lerp, damp, hex, mix, rgb, shade, ramp, hueShift, noise, rand, Spring } from './util.js';

const P = (...l) => l.map(hex);
const BODY = P('#ffd0e1', '#e9c8ef', '#b9bedc', '#8a6aae', '#3a2a52');
const LIGHT = P('#fff2f7', '#f8ecfb', '#e0e3f3', '#b598d2', '#5a4478');
const BELLY = P('#fff8f2', '#f7eff8', '#e6e7f1', '#a88fc2', '#4b3966');
const INNER = P('#ff9fc0', '#d99bd8', '#9fa2cc', '#5e3f86', '#24163a');
const CHEEK = P('#ff8fb4', '#e69ac2', '#b3a3c9', '#a0507e', '#7a2a62');
const IRIS = P('#6a58d8', '#5b5fb0', '#46527c', '#d2386c', '#ff3d8b');
const IRIS2 = P('#9fd8ff', '#9fb4e8', '#8a96b8', '#ff9a6a', '#ffd23d');

export const EXPR0 = { eyeOpen: 1, happyEyes: 0, pupil: 1, smile: 0.35, mouth: 0, brow: 0, blush: 0.35, tears: 0, shiver: 0, droop: 0, sweat: 0, cat: 0.6, squint: 0 };

export class Creature {
  constructor() {
    this.x = 0; this.y = 0; this.R = 60; this.vx = 0; this.facing = 1; this.face = 0; this.jy = 0; this.jv = 0; this.grounded = true;
    this.squash = new Spring(0, 260, 11); this.tilt = new Spring(0, 140, 9); this.earL = new Spring(0, 90, 6); this.earR = new Spring(0, 90, 6);
    this.e = { ...EXPR0 }; this.target = { ...EXPR0 };
    this.look = { x: 0, y: 0 }; this.eo = { x: 0, y: 0 }; this.blinkT = 2; this.blink = 0; this.blink3 = 0; this.breath = 0; this.walk = 0;
    this.arm = 0; this.armT = 0; this.cover = 0; this.coverT = 0; this.wave = 0; this.hide = 0; this.hideT = 0; this.sleep = 0; this.sleepT = 0;
    this.glow = 0; this.glowC = [255, 230, 160]; this.ghosts = 0; this.alpha = 1; this.scale = 1; this.lie = 0; this.chew = 0; this.petting = 0;
    this.grow = {}; this.wag = 0; this.spin = 0; this.flip = 0;
  }
  get W() { return this.R * 2.1; } get H() { return this.R * 1.9; }
  kick(a) { this.squash.kick(a); }
  jump(v = 1) { if (!this.grounded) return; this.jv = this.R * 9 * v; this.grounded = false; this.kick(-6 * v); this.earL.kick(-4); this.earR.kick(4); }
  hit(px, py) { const cx = this.x, cy = this.y - this.jy - this.H * 0.55 * this.scale; return ((px - cx) / (this.W * 0.62 * this.scale)) ** 2 + ((py - cy) / (this.H * 0.72 * this.scale)) ** 2 < 1; }
  head() { return { x: this.x, y: this.y - this.jy - (this.H * (1.32 - this.hide * 0.35 - this.lie * 0.25)) * this.scale } }
  mouthPos() { return { x: this.x + this.face * this.W * 0.07, y: this.y - this.jy - this.H * 0.42 * this.scale }; }

  update(dt, t, stats) {
    this.t = t;
    // Physique : saut, marche, rebond.
    if (!this.grounded) { this.jv -= this.R * 32 * dt; this.jy += this.jv * dt; if (this.jy <= 0) { this.jy = 0; this.grounded = true; const imp = clamp(-this.jv / (this.R * 9), 0.2, 1.4); this.kick(7 * imp); this.earL.kick(5 * imp); this.earR.kick(-5 * imp); this.jv = 0; this.landed = true; } }
    if (Math.abs(this.vx) > 4) { this.walk += dt * Math.abs(this.vx) / (this.R * 0.18); this.facing = Math.sign(this.vx); }
    this.x += this.vx * dt;
    this.face = damp(this.face, Math.abs(this.vx) > 4 ? this.facing : clamp((this.look.x - this.x) / (this.R * 8), -0.6, 0.6), 7, dt);
    // Ressorts
    this.squash.step(dt); this.tilt.t = clamp((this.look.x - this.x) / (this.R * 30), -0.07, 0.07) + (Math.abs(this.vx) > 4 ? this.facing * 0.06 : 0); this.tilt.step(dt);
    const sw = this.vx * 0.0008 + this.tilt.vel * 0.02; this.earL.t = sw; this.earR.t = sw; this.earL.step(dt); this.earR.step(dt);
    // Expressions (lissées)
    for (const k in this.target) this.e[k] = damp(this.e[k], this.target[k], 9, dt);
    // Clignement : moins souvent quand il a peur, jamais à l'Irréversible.
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = (stats?.corruption ?? 0) > 85 ? rand(8, 14) : rand(2.2, 5.5); if (Math.random() < 0.2) this.blinkT = 0.25; }
    this.blink = Math.max(0, this.blink - dt * 7); this.blink3 = Math.abs(Math.sin(t * 0.37)) > 0.995 ? 1 : Math.max(0, this.blink3 - dt * 4);
    const fear = (stats?.fear ?? 0) / 100; this.breath += dt * (2.1 + fear * 3 - this.sleep * 0.9);
    this.wag += dt * (2 + ((stats?.happy ?? 50) / 100) * 9);
    for (const k of ['arm', 'cover', 'hide', 'sleep']) this[k] = damp(this[k], this[k + 'T'], k === 'hide' ? 4 : 8, dt);
    this.lie = damp(this.lie, this.sleepT, 4, dt); this.glow = Math.max(0, this.glow - dt * 0.5); this.chew = Math.max(0, this.chew - dt);
    // Regard : les pupilles suivent la cible.
    const ex = this.x, ey = this.y - this.jy - this.H * 0.6; const dx = this.look.x - ex, dy = this.look.y - ey; const d = Math.hypot(dx, dy) || 1; const m = Math.min(1, d / (this.R * 4));
    this.eo.x = damp(this.eo.x, (dx / d) * m, 14, dt); this.eo.y = damp(this.eo.y, (dy / d) * m, 14, dt);
    for (const id in this.grow) this.grow[id] = Math.min(1, this.grow[id] + dt * 0.6);
  }

  palette(lp, hue) {
    const f = (L) => hueShift(ramp(L, lp), hue);
    return { body: f(BODY), light: f(LIGHT), belly: f(BELLY), inner: f(INNER), cheek: ramp(CHEEK, lp), iris: ramp(IRIS, lp), iris2: ramp(IRIS2, lp) };
  }

  /** opts : { lp (0..4), hue, features[], worn[], dim } */
  draw(g, opts) {
    const { lp } = opts; this.lp = lp; const pal = this.palette(lp, opts.hue || 0); this.pal = pal;
    g.save(); g.globalAlpha = this.alpha;
    if (this.ghosts > 0.02) { // distorsion : plusieurs lui
      for (let i = 0; i < 3; i++) { g.save(); g.globalAlpha = this.alpha * this.ghosts * 0.3; g.translate(Math.sin(this.t * 7 + i * 2) * this.R * 1.4 * this.ghosts, Math.cos(this.t * 5 + i) * this.R * 0.3 * this.ghosts); this.drawOne(g, opts, pal); g.restore(); }
    }
    if (lp > 4.1 && Math.sin(this.t * 13) > 0.92) { g.save(); g.globalAlpha = 0.35; g.translate(rand(-6, 6), 0); g.filter = 'hue-rotate(90deg)'; this.drawOne(g, opts, pal); g.restore(); }
    this.drawOne(g, opts, pal);
    g.restore();
  }

  drawOne(g, opts, pal) {
    const { lp } = opts; const R = this.R; const e = this.e; const t = this.t; const feats = opts.features || [];
    const has = (id) => feats.includes(id); const gr = (id) => (this.grow[id] ?? 1);
    const br = Math.sin(this.breath); const shiv = e.shiver * Math.sin(t * 60) * R * 0.025;
    const sq = this.squash.v * 0.06; let sx = (1 + sq * 0.6 - br * 0.012) * (1 + this.lie * 0.14), sy = (1 - sq + br * 0.022) * (1 - this.lie * 0.2) * (1 - this.hide * 0.12);
    const W = this.W * sx, H = this.H * sy; const fx = this.face * W * 0.075;
    g.save(); g.translate(this.x + shiv, this.y + this.hide * R * 0.55); g.scale(this.scale, this.scale);
    // Ombre au sol
    const sh = clamp(1 - this.jy / (R * 4), 0.3, 1); g.fillStyle = `rgba(50,20,50,${0.18 * sh})`; g.beginPath(); g.ellipse(0, R * 0.04, W * 0.5 * sh, R * 0.14 * sh, 0, 0, TAU); g.fill();
    if (lp > 3.4) { const a = clamp(lp - 3.4) * 0.5; const grd = g.createRadialGradient(0, -H * 0.5, R * 0.3, 0, -H * 0.5, R * 2.3); grd.addColorStop(0, `rgba(120,20,90,${a})`); grd.addColorStop(1, 'rgba(60,0,60,0)'); g.fillStyle = grd; g.fillRect(-R * 2.5, -H * 1.9, R * 5, R * 4); }
    if (this.glow > 0) { const grd = g.createRadialGradient(0, -H * 0.5, 0, 0, -H * 0.5, R * 2.2); grd.addColorStop(0, rgb(this.glowC, 0.55 * this.glow)); grd.addColorStop(1, rgb(this.glowC, 0)); g.fillStyle = grd; g.fillRect(-R * 2.5, -H * 1.8, R * 5, R * 4); }
    g.translate(0, -this.jy); g.rotate(this.tilt.v + (this.spin ? Math.sin(this.spin) * 0.15 : 0));
    const outline = rgb(shade(pal.body, -0.28), 0.9); const lw = R * 0.04; g.lineJoin = 'round'; g.lineCap = 'round';

    // Ailes de phalène (derrière)
    if (has('wings')) { const k = gr('wings'); const flap = Math.sin(t * 3.2) * 0.25;
      for (const s of [-1, 1]) { g.save(); g.translate(s * W * 0.28, -H * 0.62); g.rotate(s * (0.35 + flap)); g.scale(s * k, k);
        g.fillStyle = rgb(mix(shade(pal.body, -0.35), [120, 90, 140], 0.4), 0.95); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(R * 0.4, -R * 0.9, R * 1.3, -R * 0.8, R * 1.15, -R * 0.1); g.bezierCurveTo(R * 1.0, R * 0.25, R * 0.4, R * 0.2, 0, 0); g.fill();
        g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(R * 0.5, R * 0.2, R * 0.9, R * 0.5, R * 0.7, R * 0.8); g.bezierCurveTo(R * 0.4, R * 0.75, R * 0.1, R * 0.4, 0, 0); g.fill();
        g.fillStyle = rgb(pal.iris2, 0.9); g.beginPath(); g.arc(R * 0.75, -R * 0.35, R * 0.15, 0, TAU); g.fill(); g.fillStyle = '#1a0e20'; g.beginPath(); g.arc(R * 0.75, -R * 0.35, R * 0.07, 0, TAU); g.fill(); g.restore(); } }
    // Queue (côté opposé au regard)
    { const side = this.face >= 0 ? -1 : 1; const wagA = Math.sin(this.wag) * 0.35; g.save(); g.translate(side * W * 0.42, -H * 0.18); g.rotate(side * (0.4 + wagA));
      if (has('tail')) { const k = gr('tail'); g.strokeStyle = rgb(shade(pal.body, -0.2)); g.lineWidth = R * 0.12; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(side * R * 0.6 * k, -R * 0.1, side * R * 0.75 * k, -R * 0.6 * k); g.stroke();
        g.fillStyle = rgb(shade(pal.body, -0.45)); for (let i = 1; i <= 4; i++) { const u = i / 5; const px = side * R * 0.6 * k * u * 1.1, py = -R * 0.6 * k * u * u; g.beginPath(); g.moveTo(px - R * 0.06, py); g.lineTo(px + side * R * 0.08, py - R * 0.2 * k); g.lineTo(px + R * 0.06, py + R * 0.02); g.fill(); } }
      else { g.fillStyle = rgb(pal.light); g.strokeStyle = outline; g.lineWidth = lw; for (const [a, b, r] of [[0, 0, 0.2], [side * 0.12, -0.1, 0.17], [side * 0.05, 0.1, 0.15]]) { g.beginPath(); g.arc(a * R, b * R, r * R, 0, TAU); g.fill(); } }
      g.restore(); }
    // Oreilles (derrière la tête) + cornes
    const droop = e.droop; for (const s of [-1, 1]) {
      const spring = s < 0 ? this.earL.v : this.earR.v; const ang = s * (0.32 + droop * 1.25) + spring + (this.petting ? s * Math.sin(t * 8) * 0.05 : 0);
      g.save(); g.translate(fx * 0.6 + s * W * 0.2, -H * 0.86); g.rotate(ang);
      const el = R * (0.78 - droop * 0.1), ew = R * 0.36;
      g.fillStyle = rgb(pal.body); g.strokeStyle = outline; g.lineWidth = lw; g.beginPath(); g.moveTo(-ew * 0.5, 0); g.bezierCurveTo(-ew * 0.62, -el * 0.6, -ew * 0.25, -el, 0, -el); g.bezierCurveTo(ew * 0.25, -el, ew * 0.62, -el * 0.6, ew * 0.5, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = rgb(pal.inner); g.beginPath(); g.moveTo(-ew * 0.26, -el * 0.12); g.bezierCurveTo(-ew * 0.34, -el * 0.6, -ew * 0.12, -el * 0.86, 0, -el * 0.86); g.bezierCurveTo(ew * 0.12, -el * 0.86, ew * 0.34, -el * 0.6, ew * 0.26, -el * 0.12); g.closePath(); g.fill();
      if (s > 0 && (opts.worn || []).includes('ruban')) { g.save(); g.translate(0, -el * 0.25); g.rotate(-0.4); this.bow(g, R * 0.34); g.restore(); }
      g.restore();
      if (has('horns')) { const k = gr('horns'); g.save(); g.translate(fx * 0.6 + s * W * 0.1, -H * 0.94); g.rotate(s * 0.25); g.scale(k, k);
        const hg = g.createLinearGradient(0, 0, 0, -R * 0.5); hg.addColorStop(0, '#3a2450'); hg.addColorStop(1, lp > 3 ? '#ff6aa8' : '#d8c8ff'); g.fillStyle = hg;
        g.beginPath(); g.moveTo(-R * 0.09, 0); g.quadraticCurveTo(-R * 0.08, -R * 0.35, s * R * 0.14, -R * 0.5); g.quadraticCurveTo(R * 0.02, -R * 0.26, R * 0.09, 0); g.closePath(); g.fill(); g.restore(); }
    }
    // Pieds
    const lift = (ph) => (Math.abs(this.vx) > 4 && this.grounded ? Math.max(0, Math.sin(this.walk + ph)) * R * 0.14 : 0);
    for (const [s, ph] of [[-1, 0], [1, Math.PI]]) { g.fillStyle = rgb(pal.light); g.strokeStyle = outline; g.lineWidth = lw; g.beginPath(); g.ellipse(s * W * 0.23 + fx * 0.3, -R * 0.05 - lift(ph), R * 0.27, R * 0.16, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = rgb(pal.inner, 0.6); g.beginPath(); g.arc(s * W * 0.23 + fx * 0.3, -R * 0.06 - lift(ph), R * 0.06, 0, TAU); g.fill(); }
    // Corps (forme de « mochi »)
    const top = -H, wob = Math.sin(this.breath * 0.5) * R * 0.02;
    const body = new Path2D(); body.moveTo(-W * 0.5, -H * 0.2); body.bezierCurveTo(-W * 0.54, -H * 0.78, -W * 0.3, top + wob, fx * 0.4, top + wob); body.bezierCurveTo(W * 0.3, top + wob, W * 0.54, -H * 0.78, W * 0.5, -H * 0.2); body.bezierCurveTo(W * 0.47, -H * 0.02, W * 0.25, 0, 0, 0); body.bezierCurveTo(-W * 0.25, 0, -W * 0.47, -H * 0.02, -W * 0.5, -H * 0.2); body.closePath();
    const bg = g.createRadialGradient(-W * 0.18 + fx, -H * 0.75, R * 0.1, 0, -H * 0.45, R * 1.4); bg.addColorStop(0, rgb(pal.light)); bg.addColorStop(0.55, rgb(pal.body)); bg.addColorStop(1, rgb(shade(pal.body, -0.1)));
    g.fillStyle = bg; g.fill(body); g.strokeStyle = outline; g.lineWidth = lw; g.stroke(body);
    g.save(); g.clip(body);
    // Ventre, touffe de poils
    g.fillStyle = rgb(pal.belly, 0.9); g.beginPath(); g.ellipse(fx * 0.6, -H * 0.24, W * 0.3, H * 0.24, 0, 0, TAU); g.fill();
    g.fillStyle = rgb(shade(pal.body, -0.08), 0.5); g.beginPath(); g.ellipse(0, -H * 0.02, W * 0.5, H * 0.08, 0, 0, TAU); g.fill();
    // Fissures lumineuses (Corruption, Irréversible)
    if (lp > 3.2) { const a = clamp(lp - 3.2) * (0.6 + 0.4 * Math.sin(t * 2.4)); g.strokeStyle = `rgba(255,80,170,${a})`; g.shadowColor = '#ff3da8'; g.shadowBlur = 10; g.lineWidth = R * 0.035;
      for (const pts of [[[-0.3, -0.9], [-0.22, -0.7], [-0.32, -0.55], [-0.2, -0.35]], [[0.32, -0.8], [0.22, -0.62], [0.34, -0.45]], [[0.05, -0.25], [-0.08, -0.12], [0.06, -0.02]]]) { g.beginPath(); pts.forEach(([a2, b], i) => (i ? g.lineTo(a2 * W, b * H) : g.moveTo(a2 * W, b * H))); g.stroke(); }
      g.shadowBlur = 0; }
    // Yeux supplémentaires sur le corps
    if (has('eyes')) { const k = gr('eyes'); for (const [a, b, r, ph] of [[-0.36, -0.42, 0.07, 0], [0.38, -0.36, 0.06, 1.7], [-0.25, -0.15, 0.05, 3.1], [0.27, -0.12, 0.055, 4.4]]) { const o = Math.sin(t * 0.8 + ph) > 0.9 ? 0.1 : 1; g.fillStyle = '#fff3f8'; g.beginPath(); g.ellipse(a * W, b * H, r * R * 1.4 * k, r * R * o * k, 0, 0, TAU); g.fill(); g.fillStyle = rgb(pal.iris); g.beginPath(); g.arc(a * W + this.eo.x * r * R * 0.4, b * H, r * R * 0.55 * k * o, 0, TAU); g.fill(); } }
    g.restore();
    // Bras / pattes avant (caresse, saluer, se cacher les yeux)
    const armUp = clamp(this.arm + Math.max(0, Math.sin(this.wave)) * 0.2); const cov = this.cover;
    for (const s of [-1, 1]) {
      const bx = s * W * 0.41, by = -H * 0.3; const ux = s * W * 0.32, uy = -H * 0.7; const cx = fx + s * W * 0.2, cy = -H * 0.6;
      let px = lerp(bx, ux, armUp), py = lerp(by, uy, armUp); px = lerp(px, cx, cov); py = lerp(py, cy, cov);
      if (this.wave > 0 && s > 0) py -= Math.abs(Math.sin(t * 10)) * R * 0.1;
      g.fillStyle = rgb(pal.light); g.strokeStyle = outline; g.lineWidth = lw; g.beginPath(); g.ellipse(px, py, R * 0.15, R * 0.19, s * (0.5 + armUp * 0.6), 0, TAU); g.fill(); g.stroke();
    }
    // Visage
    g.save(); g.translate(fx, 0);
    // Joues
    if (e.blush > 0.02) for (const s of [-1, 1]) { const cg = g.createRadialGradient(s * W * 0.31, -H * 0.44, 0, s * W * 0.31, -H * 0.44, R * 0.2); cg.addColorStop(0, rgb(pal.cheek, 0.7 * e.blush)); cg.addColorStop(1, rgb(pal.cheek, 0)); g.fillStyle = cg; g.fillRect(s * W * 0.31 - R * 0.25, -H * 0.44 - R * 0.2, R * 0.5, R * 0.4); }
    // Yeux
    const ew = R * 0.27, eh = R * 0.33 * (1 + (e.eyeOpen - 1) * 0.35); const open = clamp(e.eyeOpen * (1 - this.blink) * (1 - this.sleep), 0, 1.3);
    for (const s of [-1, 1]) this.eye(g, s * W * 0.2, -H * 0.6, ew, eh, open, s, pal, lp);
    // Troisième œil
    if (has('eye3')) { const k = gr('eye3'); const o = (1 - this.blink3) * (1 - this.sleep * 0.5); g.save(); g.translate(0, -H * 0.86); g.scale(k, k);
      g.fillStyle = '#fff3f8'; g.beginPath(); g.ellipse(0, 0, ew * 0.42, ew * 0.62 * o, 0, 0, TAU); g.fill(); g.strokeStyle = outline; g.lineWidth = lw * 0.8; g.stroke();
      g.fillStyle = rgb(pal.iris2); g.beginPath(); g.ellipse(this.eo.x * ew * 0.12, this.eo.y * ew * 0.1, ew * 0.24, ew * 0.4 * o, 0, 0, TAU); g.fill(); g.fillStyle = '#12061a'; g.beginPath(); g.ellipse(this.eo.x * ew * 0.12, this.eo.y * ew * 0.1, ew * 0.07, ew * 0.26 * o, 0, 0, TAU); g.fill(); g.restore(); }
    // Sourcils (inquiétude / colère)
    if (Math.abs(e.brow) > 0.05) { g.strokeStyle = rgb(shade(pal.body, -0.45), clamp(Math.abs(e.brow))); g.lineWidth = R * 0.05; for (const s of [-1, 1]) { const a = e.brow * 0.45 * s; g.save(); g.translate(s * W * 0.2, -H * 0.6 - eh - R * 0.08); g.rotate(-a); g.beginPath(); g.moveTo(-ew * 0.6, 0); g.quadraticCurveTo(0, -R * 0.05, ew * 0.6, 0); g.stroke(); g.restore(); } }
    // Bouche
    this.mouth(g, this.eo.x * R * 0.03, -H * 0.42, pal, has('fangs') || lp > 3.6, lp);
    // Larmes, goutte de sueur
    if (e.tears > 0.05) for (const s of [-1, 1]) { const ty = -H * 0.6 + eh * 0.8; g.fillStyle = `rgba(160,210,255,${0.85 * e.tears})`; g.beginPath(); g.moveTo(s * W * 0.2 - ew * 0.5, ty); g.quadraticCurveTo(s * W * 0.25, ty + R * 0.2 + Math.sin(t * 3) * R * 0.05, s * W * 0.22 - ew * 0.3, ty + R * 0.42 * e.tears); g.lineTo(s * W * 0.2 - ew * 0.15, ty); g.fill(); }
    if (e.sweat > 0.05) { g.fillStyle = `rgba(170,220,255,${e.sweat})`; const sx2 = W * 0.42, sy2 = -H * 0.82 + ((t * 0.6) % 1) * R * 0.2; g.beginPath(); g.moveTo(sx2, sy2 - R * 0.12); g.quadraticCurveTo(sx2 + R * 0.09, sy2 + R * 0.02, sx2, sy2 + R * 0.05); g.quadraticCurveTo(sx2 - R * 0.09, sy2 + R * 0.02, sx2, sy2 - R * 0.12); g.fill(); }
    g.restore();
    // Touffe sur le dessus
    g.strokeStyle = rgb(shade(pal.body, -0.22)); g.lineWidth = R * 0.05; g.beginPath(); g.moveTo(fx * 0.4 - R * 0.05, top + wob + R * 0.02); g.quadraticCurveTo(fx * 0.4 - R * 0.02, top - R * 0.2, fx * 0.4 + R * 0.12, top - R * 0.14 + Math.sin(t * 2) * R * 0.02); g.stroke();
    // Couronne de fleurs
    if ((opts.worn || []).includes('fleurs')) for (let i = 0; i < 5; i++) { const u = (i - 2) / 2; const px = fx * 0.4 + u * W * 0.3, py = top + R * 0.14 + Math.abs(u) * R * 0.14; const col = ['#ffb3c7', '#fff2a8', '#c9b8ff'][i % 3]; for (let p = 0; p < 5; p++) { const b = (p / 5) * TAU; g.fillStyle = col; g.beginPath(); g.arc(px + Math.cos(b) * R * 0.06, py + Math.sin(b) * R * 0.06, R * 0.05, 0, TAU); g.fill(); } g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(px, py, R * 0.035, 0, TAU); g.fill(); }
    // Coulures d'encre (Irréversible)
    if (lp > 3.6) { const n = 4; g.fillStyle = 'rgba(24,8,30,0.9)'; for (let i = 0; i < n; i++) { const px = (i / (n - 1) - 0.5) * W * 0.7, len = R * (0.15 + 0.2 * (0.5 + 0.5 * Math.sin(t * 0.8 + i * 2))) * clamp(lp - 3.6, 0, 1); g.beginPath(); g.moveTo(px - R * 0.06, -R * 0.06); g.quadraticCurveTo(px - R * 0.04, len * 0.6, px, len); g.quadraticCurveTo(px + R * 0.04, len * 0.6, px + R * 0.06, -R * 0.06); g.fill(); } }
    g.restore();
  }

  eye(g, x, y, ew, eh, open, side, pal, lp) {
    const e = this.e; const R = this.R;
    // Yeux fermés de bonheur ( ^ ^ ) ou endormis
    if (e.happyEyes > 0.5 || open < 0.08) {
      g.strokeStyle = '#2b1d3a'; g.lineWidth = R * 0.06; g.beginPath();
      if (e.happyEyes > 0.5 && open >= 0.08) { g.moveTo(x - ew * 0.75, y + eh * 0.1); g.quadraticCurveTo(x, y - eh * 0.75, x + ew * 0.75, y + eh * 0.1); }
      else { g.moveTo(x - ew * 0.7, y); g.quadraticCurveTo(x, y + eh * 0.45, x + ew * 0.7, y); }
      g.stroke(); return;
    }
    const oh = eh * Math.min(open, 1.25);
    g.save(); g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.clip();
    g.fillStyle = '#fffafc'; g.fillRect(x - ew, y - oh, ew * 2, oh * 2);
    const ox = this.eo.x * ew * 0.3, oy = this.eo.y * eh * 0.22; const ir = ew * 0.84;
    const ig = g.createLinearGradient(0, y - ir, 0, y + ir); ig.addColorStop(0, '#20152e'); ig.addColorStop(0.55, rgb(pal.iris)); ig.addColorStop(1, rgb(pal.iris2));
    g.fillStyle = ig; g.beginPath(); g.ellipse(x + ox, y + oy, ir, ir * 1.12, 0, 0, TAU); g.fill();
    // Pupille : petite quand il a peur, grande quand il aime ; fente à la Corruption.
    const slit = clamp((lp - 3.1) * 1.2, 0, 0.8); const pr = ir * 0.5 * e.pupil;
    g.fillStyle = '#0c0614'; g.beginPath(); g.ellipse(x + ox, y + oy, pr * (1 - slit), pr * 1.1, 0, 0, TAU); g.fill();
    if (lp > 3.3) { g.globalCompositeOperation = 'lighter'; g.fillStyle = rgb(pal.iris, 0.35 * clamp(lp - 3.3)); g.beginPath(); g.ellipse(x + ox, y + oy, ir, ir * 1.1, 0, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
    // Reflets (fixes : l'œil a l'air humide et vivant)
    if (lp < 4.2) { g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(x - ew * 0.32 + ox * 0.3, y - eh * 0.35 + oy * 0.3, ew * 0.3, ew * 0.34, -0.4, 0, TAU); g.fill(); g.beginPath(); g.arc(x + ew * 0.3 + ox * 0.3, y + eh * 0.32, ew * 0.13, 0, TAU); g.fill(); }
    // Paupières (tristesse / colère inclinent la paupière)
    const squint = e.squint + (e.brow > 0 ? e.brow * 0.3 : 0); const sad = e.brow < 0 ? -e.brow : 0;
    if (squint > 0.02 || sad > 0.02 || open < 0.98) {
      g.fillStyle = rgb(this.pal.body); g.beginPath(); const lidY = y - oh + oh * 2 * clamp(1 - open, 0, 1) + oh * 0.5 * squint;
      const tiltIn = side * (sad * oh * 0.6 - (e.brow > 0 ? e.brow * oh * 0.5 : 0));
      g.moveTo(x - ew * 1.1, y - oh * 1.2); g.lineTo(x + ew * 1.1, y - oh * 1.2); g.lineTo(x + ew * 1.1, lidY + tiltIn); g.lineTo(x - ew * 1.1, lidY - tiltIn); g.closePath(); g.fill();
    }
    g.restore();
    g.strokeStyle = 'rgba(43,29,58,0.55)'; g.lineWidth = R * 0.03; g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.stroke();
    if (lp < 3) { g.strokeStyle = '#2b1d3a'; g.lineWidth = R * 0.04; g.beginPath(); g.moveTo(x + side * ew * 0.85, y - oh * 0.55); g.lineTo(x + side * ew * 1.12, y - oh * 0.8); g.stroke(); } // petit cil
  }

  mouth(g, x, y, pal, fangs, lp) {
    const e = this.e, R = this.R; const chew = this.chew > 0 ? Math.abs(Math.sin(this.chew * 18)) * 0.5 : 0;
    const open = clamp(e.mouth + chew, 0, 1); const w = R * (0.16 + Math.max(0, e.smile) * 0.08 + (e.smile > 1 ? (e.smile - 1) * 0.4 : 0)); const curve = e.smile * R * 0.12;
    g.strokeStyle = '#3a2038'; g.lineWidth = R * 0.045;
    if (open < 0.08) {
      if (e.cat > 0.5 && e.smile > 0.1) { g.beginPath(); g.moveTo(x - w, y - R * 0.02); g.quadraticCurveTo(x - w * 0.5, y + R * 0.08, x, y); g.quadraticCurveTo(x + w * 0.5, y + R * 0.08, x + w, y - R * 0.02); g.stroke(); }
      else { g.beginPath(); g.moveTo(x - w, y - curve * 0.3); g.quadraticCurveTo(x, y + curve, x + w, y - curve * 0.3); g.stroke(); }
      if (fangs) this.fangs(g, x, y, w);
      return;
    }
    const h = R * 0.28 * open; g.fillStyle = '#5a1f3e';
    g.beginPath(); g.moveTo(x - w, y - curve * 0.25); g.quadraticCurveTo(x, y + curve * 0.4 - R * 0.02, x + w, y - curve * 0.25); g.quadraticCurveTo(x + w * 0.8, y + h, x, y + h + curve * 0.2); g.quadraticCurveTo(x - w * 0.8, y + h, x - w, y - curve * 0.25); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = lp > 3.5 ? '#8a1f4a' : '#ff8fae'; g.beginPath(); g.ellipse(x, y + h * 0.9, w * 0.6, h * 0.45, 0, 0, TAU); g.fill(); g.restore();
    if (fangs) this.fangs(g, x, y, w);
  }
  fangs(g, x, y, w) { const R = this.R; g.fillStyle = '#fffaf5'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w * 0.55 - R * 0.04, y - R * 0.005); g.lineTo(x + s * w * 0.55 + R * 0.04, y - R * 0.005); g.lineTo(x + s * w * 0.55, y + R * 0.1); g.closePath(); g.fill(); } }
  bow(g, s) { g.fillStyle = '#ff8fb8'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * s * 0.6, -s * 0.5, k * s * 0.6, s * 0.15); g.closePath(); g.fill(); } g.beginPath(); g.arc(0, 0, s * 0.14, 0, TAU); g.fill(); }
}
