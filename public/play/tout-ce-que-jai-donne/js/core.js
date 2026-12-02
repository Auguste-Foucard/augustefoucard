// Le cadre : canvas, caméra, gestes, qualité, étalonnage final (papier, vignette, froid, gris).
import { clamp, damp } from './util.js';
import { paperTexture } from './paper.js';

// Le monde mesure 1000 unités de haut ; sa largeur visible dépend de l'écran (aucune coupe).
export class Core {
  constructor(canvas) {
    this.cv = canvas;
    this.g = canvas.getContext('2d', { alpha: false });
    this.cam = { x: 0, dy: 0, z: 1 };
    this.camT = { x: 0, dy: 0, z: 1 };
    this.camK = 1.4;
    this.time = 0;
    this.grade = { desat: 0, dark: 0, warm: 0, cold: 0, flash: 0 };
    this.pointers = new Map();
    this.handler = null;
    this.qualityName = localStorage.getItem('tcjad.qualite') || 'auto';
    this.q = { dpr: 2, parts: 1, stars: 1 };
    this.frameMs = 16; this.slow = 0;
    this.paper = paperTexture();
    this.resize();
    addEventListener('resize', () => this.resize());
    addEventListener('orientationchange', () => setTimeout(() => this.resize(), 200));
    this.bind();
  }

  setQuality(name) {
    this.qualityName = name;
    try { localStorage.setItem('tcjad.qualite', name); } catch (e) {}
    const Q = { doux: { dpr: 1.25, parts: 0.45, stars: 0.5 }, auto: this.q, riche: { dpr: 2, parts: 1, stars: 1 } };
    if (name !== 'auto') this.q = { ...Q[name] };
    this.resize();
  }
  // en mode automatique, on allège si l'appareil peine
  adapt(dt) {
    this.frameMs = this.frameMs * 0.97 + dt * 1000 * 0.03;
    if (this.qualityName !== 'auto') return;
    if (this.frameMs > 24) this.slow += dt; else this.slow = Math.max(0, this.slow - dt * 0.5);
    if (this.slow > 2.5 && this.q.parts > 0.4) { this.q.parts = Math.max(0.4, this.q.parts - 0.2); this.q.stars = Math.max(0.5, this.q.stars - 0.15); this.q.dpr = Math.max(1.25, this.q.dpr - 0.25); this.slow = 0; this.resize(); }
  }

  resize() {
    const dpr = Math.min(this.q.dpr, window.devicePixelRatio || 1);
    const W = innerWidth, H = innerHeight;
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
    this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
    this.W = W; this.H = H; this.dpr = dpr;
    this.s = Math.min(H / 1000, W / 900);
    this.portrait = H > W;
    this.vignette = null;
  }
  get k() { return this.s * this.cam.z; }
  get cx() { return this.cam.x; }
  get cy() { return 1000 - this.H / this.s / 2 + this.cam.dy; }
  apply(g, parallax = 1) {
    const k = this.k * this.dpr;
    const cx = this.cam.x * parallax, cy = this.cy;
    g.setTransform(k, 0, 0, k, (this.W / 2) * this.dpr - cx * k, (this.H / 2) * this.dpr - cy * k);
  }
  toWorld(sx, sy) { const k = this.k; return [(sx - this.W / 2) / k + this.cx, (sy - this.H / 2) / k + this.cy]; }
  toScreen(wx, wy) { const k = this.k; return [(wx - this.cx) * k + this.W / 2, (wy - this.cy) * k + this.H / 2]; }
  view() { const a = this.toWorld(0, 0), b = this.toWorld(this.W, this.H); return { x0: a[0], y0: a[1], x1: b[0], y1: b[1], w: b[0] - a[0], h: b[1] - a[1] }; }
  // cadrer une étendue horizontale (avec une marge) ; dy décale vers le haut (négatif) ou le bas
  frame(x0, x1, { dy = 0, minZ = 0.5, maxZ = 1.5, now = false } = {}) {
    const w = Math.max(200, x1 - x0) * 1.18;
    const z = clamp(this.W / this.s / w, minZ, maxZ);
    this.camT = { x: (x0 + x1) / 2, dy, z };
    if (now) this.cam = { ...this.camT };
  }
  update(dt) {
    const k = this.camK;
    this.cam.x = damp(this.cam.x, this.camT.x, k, dt);
    this.cam.dy = damp(this.cam.dy, this.camT.dy, k, dt);
    this.cam.z = damp(this.cam.z, this.camT.z, k * 0.8, dt);
  }

  bind() {
    const c = this.cv;
    const P = (e) => { const [x, y] = this.toWorld(e.clientX, e.clientY); return { id: e.pointerId, x, y, sx: e.clientX, sy: e.clientY, t: this.time }; };
    c.addEventListener('pointerdown', (e) => {
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
      const p = P(e); p.t0 = this.time; p.x0 = p.x; p.y0 = p.y;
      this.pointers.set(e.pointerId, p);
      this.lastInput = this.time;
      this.handler && this.handler.down && this.handler.down(p, this.pointers);
    });
    c.addEventListener('pointermove', (e) => {
      const old = this.pointers.get(e.pointerId);
      if (!old) { this.hover = P(e); return; }
      const p = P(e); p.t0 = old.t0; p.x0 = old.x0; p.y0 = old.y0; p.px = old.x; p.py = old.y;
      this.pointers.set(e.pointerId, p);
      this.lastInput = this.time;
      this.handler && this.handler.move && this.handler.move(p, this.pointers);
    });
    const up = (e) => {
      const old = this.pointers.get(e.pointerId);
      if (!old) return;
      const p = P(e); p.t0 = old.t0; p.x0 = old.x0; p.y0 = old.y0;
      this.pointers.delete(e.pointerId);
      this.lastInput = this.time;
      this.handler && this.handler.up && this.handler.up(p, this.pointers);
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
  }
  get holding() { return this.pointers.size > 0; }
  // le monde suit-il le doigt en coordonnées actuelles (la caméra bouge) ?
  refresh(p) { const [x, y] = this.toWorld(p.sx, p.sy); p.x = x; p.y = y; return p; }

  // étalonnage final
  post(g) {
    const gr = this.grade, W = this.cv.width, H = this.cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (gr.desat > 0.01) { g.globalCompositeOperation = 'saturation'; g.globalAlpha = Math.min(1, gr.desat); g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); }
    if (gr.cold > 0.01) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = gr.cold; g.fillStyle = '#4a6a9a'; g.fillRect(0, 0, W, H); }
    if (gr.warm > 0.01) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = gr.warm; g.fillStyle = '#ffb36b'; g.fillRect(0, 0, W, H); }
    // papier
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.24;
    const ts = Math.round(384 * this.dpr);
    for (let y = 0; y < H; y += ts) for (let x = 0; x < W; x += ts) g.drawImage(this.paper, x, y, ts, ts);
    // vignette
    if (!this.vignette || this.vignette.width !== W || this.vignette.height !== H) {
      const v = document.createElement('canvas'); v.width = W; v.height = H;
      const vg = v.getContext('2d');
      const rg = vg.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.78);
      rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(30,20,50,0.5)');
      vg.fillStyle = rg; vg.fillRect(0, 0, W, H); this.vignette = v;
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.drawImage(this.vignette, 0, 0);
    if (gr.dark > 0.005) { g.globalAlpha = Math.min(1, gr.dark); g.fillStyle = '#05060c'; g.fillRect(0, 0, W, H); }
    if (gr.flash > 0.005) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, gr.flash); g.fillStyle = '#fff4e0'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = 1;
  }
}
