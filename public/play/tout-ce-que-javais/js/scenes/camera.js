// La photographie : cadrer, faire la mise au point (maintenir), déclencher (relâcher).
import { W, H, U, clamp } from '../game.js';

const ease = (t) => t * t * (3 - 2 * t);

export class Viewfinder {
  constructor(game, { zoom = 2.3, aim = [W / 2, H / 2], bounds = [200, 120, W - 200, H - 120] } = {}) {
    this.game = game; this.Z = zoom; this.aim = { x: aim[0], y: aim[1] }; this.bounds = bounds;
    this.t = 0; this.active = false; this.focus = 0; this.magnet = null; this.ready = false;
    this.flash = 0; this.lastTick = 0; this.vel = { x: 0, y: 0 };
  }
  enter() { this.active = true; this.focus = 0; this.game.sfx && this.game.sfx.blip(this.game.ctx.currentTime, 900, 0.05, 0.12); }
  exit() { this.active = false; this.focus = 0; this.ready = false; }
  get zoom() { return 1 + (this.Z - 1) * ease(this.t); }
  center() {
    const k = ease(this.t);
    return { x: W / 2 + (this.aim.x - W / 2) * k, y: H / 2 + (this.aim.y - H / 2) * k };
  }
  drag(dx, dy, resist = 1) {
    // on « tient » l'appareil : le cadre suit le doigt, avec un peu d'inertie
    const z = this.Z;
    this.vel.x = (-dx * 1.15) / z * resist; this.vel.y = (-dy * 1.15) / z * resist;
    this.aim.x += this.vel.x; this.aim.y += this.vel.y;
    this.clampAim();
    if (Math.hypot(dx, dy) > 3) this.focus = Math.max(0, this.focus - 0.04);
  }
  clampAim() { const [x0, y0, x1, y1] = this.bounds; this.aim.x = clamp(this.aim.x, x0, x1); this.aim.y = clamp(this.aim.y, y0, y1); }
  update(dt, { holding = false, canFocus = true } = {}) {
    this.t = clamp(this.t + (this.active ? dt / 0.9 : -dt / 0.8));
    if (!this.game.holding) { this.aim.x += this.vel.x * 0.2; this.aim.y += this.vel.y * 0.2; this.vel.x *= 0.85; this.vel.y *= 0.85; }
    if (this.magnet) {
      const m = this.magnet();
      if (m) {
        const k = (this.game.holding ? m.hold ?? m.k * 0.4 : m.k) * dt;
        this.aim.x += (m.x - this.aim.x) * k; this.aim.y += (m.y - this.aim.y) * k;
      }
    }
    this.clampAim();
    const before = this.focus;
    if (this.active && holding && canFocus && this.t > 0.95) {
      this.focus = clamp(this.focus + dt / 1.5);
      if (this.game.time - this.lastTick > 0.12 && this.focus < 1) { this.lastTick = this.game.time; this.game.sfx && this.game.sfx.focusTick(); }
      for (const q of [0.33, 0.66]) if (before < q && this.focus >= q) this.game.haptic(6);
      if (before < 1 && this.focus >= 1) { this.ready = true; this.game.haptic(14); }
    } else if (!holding) this.focus = Math.max(0, this.focus - dt * 0.7);
    if (this.focus < 1) this.ready = false;
    this.flash = Math.max(0, this.flash - dt * 2.5);
  }
  // transformation de la vue : à appliquer avant de dessiner le monde
  apply(g) {
    const c = this.center(), z = this.zoom;
    g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-c.x, -c.y);
  }
  // le cadre de visée, en coordonnées d'écran-monde (sans zoom)
  frameRect() {
    const v = this.game.visibleWorld();
    const vw = v.x1 - v.x0, vh = v.y1 - v.y0;
    let fw = vw * 0.82, fh = fw / 1.5;
    if (fh > vh * 0.8) { fh = vh * 0.8; fw = fh * 1.5; }
    const cx = this.game.portrait ? (v.x0 + v.x1) / 2 : W / 2, cy = (v.y0 + v.y1) / 2;
    return { x: cx - fw / 2, y: cy - fh / 2, w: fw, h: fh, cx, cy };
  }
  // un point du monde est-il dans le cadre ? (renvoie la distance au centre, normalisée)
  inFrame(x, y) {
    const z = this.Z, f = this.frameRect();
    const sx = (x - this.aim.x) * z, sy = (y - this.aim.y) * z;
    return { inside: Math.abs(sx) < f.w / 2 && Math.abs(sy) < f.h / 2, d: Math.hypot(sx / (f.w / 2), sy / (f.h / 2)) };
  }
  drawOverlay(g) {
    if (this.t < 0.02) return;
    const a = ease(this.t), f = this.frameRect();
    g.save();
    // assombrir hors du cadre
    g.globalAlpha = 0.42 * a; g.fillStyle = '#1b1624';
    g.beginPath(); g.rect(-W, -H, W * 3, H * 3); g.rect(f.x + f.w, f.y, -f.w, f.h); g.fill('evenodd');
    // coins du cadre, au crayon
    g.globalAlpha = 0.85 * a;
    g.strokeStyle = this.ready ? '#ffd79a' : '#f4ece2'; g.lineWidth = 2.2 * U; g.lineCap = 'round';
    const L = 34 * U, jit = () => (Math.random() - 0.5) * 0.8 * U;
    const corners = [[f.x, f.y, 1, 1], [f.x + f.w, f.y, -1, 1], [f.x, f.y + f.h, 1, -1], [f.x + f.w, f.y + f.h, -1, -1]];
    g.beginPath();
    for (const [x, y, sx, sy] of corners) { g.moveTo(x + sx * L + jit(), y + jit()); g.lineTo(x + jit(), y + jit()); g.lineTo(x + jit(), y + sy * L + jit()); }
    g.stroke();
    // anneau de mise au point
    const r = 22 * U;
    g.globalAlpha = 0.6 * a; g.lineWidth = 1.4 * U;
    g.beginPath(); g.arc(f.cx, f.cy, r, 0, Math.PI * 2); g.stroke();
    if (this.focus > 0) { g.globalAlpha = 0.95 * a; g.lineWidth = 3 * U; g.beginPath(); g.arc(f.cx, f.cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.focus); g.stroke(); }
    g.globalAlpha = 0.5 * a; g.beginPath(); g.moveTo(f.cx - 6 * U, f.cy); g.lineTo(f.cx + 6 * U, f.cy); g.moveTo(f.cx, f.cy - 6 * U); g.lineTo(f.cx, f.cy + 6 * U); g.stroke();
    g.restore();
    if (this.flash > 0) { g.save(); g.globalAlpha = this.flash; g.fillStyle = '#fffaf2'; g.fillRect(-W, -H, W * 3, H * 3); g.restore(); }
  }
  // prise de vue : on recopie ce que le cadre contient
  capture(srcCanvas) {
    const f = this.frameRect();
    const gm = this.game;
    const [sx, sy] = gm.toScreen(f.x, f.y);
    const d = gm.dpr;
    const out = document.createElement('canvas');
    out.width = 600; out.height = 400;
    const o = out.getContext('2d');
    o.drawImage(srcCanvas, sx * d, sy * d, f.w * gm.vs * d, f.h * gm.vs * d, 0, 0, 600, 400);
    // développement : chaleur, grain léger
    o.globalCompositeOperation = 'soft-light'; o.fillStyle = 'rgba(255,190,120,0.35)'; o.fillRect(0, 0, 600, 400);
    o.globalCompositeOperation = 'source-over';
    this.flash = 1;
    return out;
  }
}

// La photo qui sort, se pose un instant, puis rejoint l'album.
export function polaroid(game, canvas, caption = '') {
  const el = document.createElement('div');
  el.className = 'polaroid';
  const im = new Image(); im.src = canvas.toDataURL('image/jpeg', 0.85);
  el.appendChild(im);
  if (caption) { const c = document.createElement('div'); c.className = 'cap'; c.textContent = caption; el.appendChild(c); }
  document.getElementById('ui').appendChild(el);
  game.sfx && setTimeout(() => game.sfx.paper(0.08, 0.3), 400);
  requestAnimationFrame(() => el.classList.add('in'));
  return new Promise((res) => {
    setTimeout(() => { el.classList.add('away'); game.sfx && game.sfx.paper(0.06, 0.25); }, 2600);
    setTimeout(() => { el.remove(); res(); }, 3600);
  });
}
