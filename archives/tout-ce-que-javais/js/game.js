// TOUT CE QUE J'AVAIS — le cœur du jeu : rendu, gestes, transitions, textes, sauvegarde.
import { Engine } from './audio/engine.js';
import { Director } from './audio/director.js';
import { Sfx, haptic } from './audio/sfx.js';
import { paperTexture } from './paper.js';
import { Assets, loadCatalogue, draw } from './assets.js';

// Le monde a la taille de la toile des illustrations (art/catalogue.json → toile).
export const W = 3072, H = 2048;
export const U = W / 1600; // unité de mesure des effets (traits, flocons…)
const SAVE_KEY = 'tcja.save.v1';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export { clamp };

export class Game {
  constructor() {
    this.canvas = document.getElementById('stage');
    this.g = this.canvas.getContext('2d');
    this.ui = document.getElementById('ui');
    this.scenes = {};
    this.fx = [];
    this.scene = null;
    this.time = 0;
    this.fade = 1;           // voile de papier (1 = page blanche)
    this.fadeTarget = 0;
    this.grade = { cold: 0, desat: 0, warm: 0, dark: 0 };
    this.focusX = W / 2;     // point d'intérêt (cadrage en portrait)
    this.focusY = H / 2;
    this.save = this.loadSave();
    this.photos = this.save.photos || [];
    this.resize();
    addEventListener('resize', () => this.resize());
    this.bindInput();
    this.paper = paperTexture(512, 512);
    this.assets = new Assets(this);
    this.ready = loadCatalogue().then(async () => {
      const p = await this.assets.get('t00.papier', { placeholder: false });
      if (p) this.paper = p.c;
    });
    this.vignette = null;
    this.paperOffset = 0;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend(); else this.ctx.resume();
    });
  }

  // ---------- audio (après le premier toucher : exigence d'iOS) ----------
  async startAudio() {
    if (this.ctx) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'playback' });
    // petit son muet pour déverrouiller iOS
    const b = this.ctx.createBuffer(1, 1, 22050); const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start();
    await this.ctx.resume();
    this.engine = new Engine(this.ctx);
    this.music = new Director(this.engine);
    this.sfx = new Sfx(this.engine);
    // le piano d'abord (on peut commencer), les cordes ensuite, en arrière-plan
    // la nuance moyenne du piano suffit pour commencer ; le reste arrive pendant le jeu
    this.audioReady = this.engine.load(['piano'], (p) => (this.loadProgress = p), { layers: ['p'] });
  }
  // le reste des sons (cordes, autres nuances du piano) : seulement une fois la première scène affichée,
  // pour ne pas lui voler la bande passante
  async loadRest() {
    if (this.restLoading) return; this.restLoading = true;
    await this.audioReady;
    await this.engine.load(['cello', 'violin'], null, { layers: ['p'] });
    await this.engine.load(['piano', 'cello', 'violin']);
  }

  haptic(ms) { haptic(ms); }

  // ---------- affichage ----------
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = innerWidth, ch = innerHeight;
    this.canvas.width = Math.round(cw * dpr); this.canvas.height = Math.round(ch * dpr);
    this.canvas.style.width = cw + 'px'; this.canvas.style.height = ch + 'px';
    this.dpr = dpr; this.cw = cw; this.ch = ch;
    // paysage : on couvre l'écran ; portrait : on suit le point d'intérêt
    this.portrait = ch > cw * 1.05;
    this.vs = this.portrait ? ch / (H * 0.98) : Math.max(cw / W, ch / H);
    this.vignette = null;
  }
  // monde → pixels CSS
  get viewOX() { return this.cw / 2 - clamp(this.focusX, this.cw / 2 / this.vs, W - this.cw / 2 / this.vs) * this.vs; }
  get viewOY() { return this.ch / 2 - clamp(this.focusY, this.ch / 2 / this.vs, H - this.ch / 2 / this.vs) * this.vs; }
  toWorld(x, y) { return [(x - this.viewOX) / this.vs, (y - this.viewOY) / this.vs]; }
  toScreen(x, y) { return [x * this.vs + this.viewOX, y * this.vs + this.viewOY]; }
  visibleWorld() { const a = this.toWorld(0, 0), b = this.toWorld(this.cw, this.ch); return { x0: a[0], y0: a[1], x1: b[0], y1: b[1] }; }


  // ---------- scènes ----------
  register(id, scene) { this.scenes[id] = scene; scene.game = this; }
  async go(id, { fade = 1.2 } = {}) {
    this.fadeTarget = 1;
    await this.wait(fade * 0.6);
    if (this.scene && this.scene.exit) this.scene.exit();
    this.clearUI();
    const sc = this.scenes[id];
    if (!sc.loaded) { await sc.load(); sc.loaded = true; }
    this.scene = sc;
    this.grade = { cold: 0, desat: 0, warm: 0, dark: 0 };
    this.save.scene = id; this.persist();
    sc.enter && sc.enter();
    this.fadeTarget = 0;
  }
  wait(s) { return new Promise((r) => setTimeout(r, s * 1000)); }

  loop = (t) => {
    const now = t / 1000;
    const dt = Math.min(0.05, this.last ? now - this.last : 0.016);
    this.last = now; this.time += dt;
    this.fade += (this.fadeTarget - this.fade) * Math.min(1, dt * 2.2);
    if (this.scene && this.scene.update) this.scene.update(dt);
    this.draw();
    requestAnimationFrame(this.loop);
  };

  draw() {
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#e9e0d4'; g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const s = this.vs * this.dpr;
    g.setTransform(s, 0, 0, s, this.viewOX * this.dpr, this.viewOY * this.dpr);
    if (this.scene && this.scene.draw) this.scene.draw(g);
    this.drawFx(g);
    this.post(g);
  }

  // ---------- retours au toucher : une goutte d'encre, une traînée de lumière, une éclosion ----------
  bloom(x, y, big = 1) { this.fx.push({ kind: 'eclosion', x, y, t: 0, big }); }
  drawFx(g) {
    const dt = 1 / 60;
    for (const f of this.fx) f.t += dt;
    this.fx = this.fx.filter((f) => f.t < (f.kind === 'eclosion' ? 1.6 : f.kind === 'trace' ? 0.55 : 0.9));
    g.save();
    for (const f of this.fx) {
      if (f.kind === 'goutte') {
        const k = f.t / 0.9;
        g.globalAlpha = 0.55 * (1 - k); g.strokeStyle = '#fff3df'; g.lineWidth = 3 * U;
        g.beginPath(); g.arc(f.x, f.y, (20 + 110 * Math.sqrt(k)) * U, 0, 6.283); g.stroke();
        g.globalAlpha = 0.25 * (1 - k); g.beginPath(); g.arc(f.x, f.y, (10 + 60 * Math.sqrt(k)) * U, 0, 6.283); g.stroke();
      } else if (f.kind === 'trace') {
        g.globalCompositeOperation = 'lighter';
        glow(g, f.x, f.y, 46 * U * (1 - f.t / 0.55) + 6 * U, '255,226,176', 0.32 * (1 - f.t / 0.55));
        g.globalCompositeOperation = 'source-over';
      } else {
        const k = f.t / 1.6;
        g.globalCompositeOperation = 'lighter';
        glow(g, f.x, f.y, (160 + 520 * Math.sqrt(k)) * U * f.big, '255,214,150', 0.55 * (1 - k));
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 0.7 * (1 - k); g.strokeStyle = '#ffe2b0'; g.lineWidth = 4 * U;
        g.beginPath(); g.arc(f.x, f.y, (60 + 380 * Math.sqrt(k)) * U * f.big, 0, 6.283); g.stroke();
        g.globalAlpha = 1;
      }
    }
    g.restore();
  }

  // étalonnage, papier, vignettage, voile
  post(g) {
    const gr = this.grade;
    g.setTransform(1, 0, 0, 1, 0, 0);
    const Wc = this.canvas.width, Hc = this.canvas.height;
    if (gr.desat > 0.01) { g.globalCompositeOperation = 'saturation'; g.globalAlpha = gr.desat; g.fillStyle = '#808080'; g.fillRect(0, 0, Wc, Hc); }
    if (gr.cold > 0.01) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = gr.cold; g.fillStyle = '#4f6a96'; g.fillRect(0, 0, Wc, Hc); }
    if (gr.warm > 0.01) { g.globalCompositeOperation = 'soft-light'; g.globalAlpha = gr.warm; g.fillStyle = '#ffb36b'; g.fillRect(0, 0, Wc, Hc); }
    if (gr.dark > 0.01) { g.globalCompositeOperation = 'multiply'; g.globalAlpha = gr.dark; g.fillStyle = '#3b3550'; g.fillRect(0, 0, Wc, Hc); }
    // le papier « respire » légèrement, comme des dessins animés à la main
    if (this.time - (this.lastBoil || 0) > 0.16) { this.lastBoil = this.time; this.paperOffset = (this.paperOffset + 1) % 3; }
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.3;
    const ts = Math.round(512 * this.dpr * 0.9);
    const ox = -this.paperOffset * 37 * this.dpr, oy = -this.paperOffset * 23 * this.dpr;
    for (let y = oy; y < Hc; y += ts) for (let x = ox; x < Wc; x += ts) g.drawImage(this.paper, Math.round(x), Math.round(y), ts, ts);
    if (!this.vignette || this.vignette.width !== Wc) {
      const v = document.createElement('canvas'); v.width = Wc; v.height = Hc;
      const vg = v.getContext('2d');
      const rg = vg.createRadialGradient(Wc / 2, Hc * 0.48, Math.min(Wc, Hc) * 0.35, Wc / 2, Hc / 2, Math.max(Wc, Hc) * 0.75);
      rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(70,50,70,0.55)');
      vg.fillStyle = rg; vg.fillRect(0, 0, Wc, Hc); this.vignette = v;
    }
    g.globalAlpha = 1; g.drawImage(this.vignette, 0, 0);
    g.globalCompositeOperation = 'source-over';
    if (this.fade > 0.003) {
      g.globalAlpha = Math.min(1, this.fade);
      g.fillStyle = this.fadeColor || '#ebe2d6'; g.fillRect(0, 0, Wc, Hc);
      g.globalCompositeOperation = 'multiply'; g.globalAlpha = Math.min(1, this.fade) * 0.35;
      for (let y = 0; y < Hc; y += ts) for (let x = 0; x < Wc; x += ts) g.drawImage(this.paper, x, y, ts, ts);
      g.globalCompositeOperation = 'source-over';
    }
    g.globalAlpha = 1;
  }

  // ---------- gestes ----------
  bindInput() {
    const c = this.canvas;
    const pos = (e) => this.toWorld(e.clientX, e.clientY);
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this.pointer = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: this.time, moved: 0 };
      const [x, y] = pos(e);
      this.touchAt = [x, y];
      this.fx.push({ kind: 'goutte', x, y, t: 0 });
      this.scene && this.scene.onDown && this.scene.onDown(x, y, e);
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.pointer || this.pointer.id !== e.pointerId) { const [x, y] = pos(e); this.scene && this.scene.onHover && this.scene.onHover(x, y); return; }
      const [x, y] = pos(e);
      const dx = (e.movementX || 0) / this.vs, dy = (e.movementY || 0) / this.vs;
      this.pointer.moved += Math.hypot(e.clientX - (this.pointer.lx ?? this.pointer.x0), e.clientY - (this.pointer.ly ?? this.pointer.y0));
      const ddx = (e.clientX - (this.pointer.lx ?? this.pointer.x0)) / this.vs, ddy = (e.clientY - (this.pointer.ly ?? this.pointer.y0)) / this.vs;
      this.pointer.lx = e.clientX; this.pointer.ly = e.clientY;
      this.touchAt = [x, y];
      if (this.time - (this.lastTrail || 0) > 0.03) { this.lastTrail = this.time; this.fx.push({ kind: 'trace', x, y, t: 0 }); }
      this.scene && this.scene.onMove && this.scene.onMove(x, y, ddx, ddy, e);
    });
    const up = (e) => {
      if (!this.pointer || this.pointer.id !== e.pointerId) return;
      const [x, y] = pos(e);
      const p = this.pointer; this.pointer = null;
      this.scene && this.scene.onUp && this.scene.onUp(x, y, { moved: p.moved, held: this.time - p.t0 });
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    // empêcher le zoom / défilement d'iOS
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    c.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }
  get holding() { return !!this.pointer; }
  get holdTime() { return this.pointer ? this.time - this.pointer.t0 : 0; }

  // ---------- textes manuscrits ----------
  clearUI() { this.ui.querySelectorAll('.line,.hint').forEach((n) => n.remove()); }
  say(text, { x = W / 2, y = H * 0.86, who = '', dur = 4, size = 1, delay = 0, maxw = 0 } = {}) {
    return new Promise((res) => setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'line ' + who;
      el.style.setProperty('--s', size);
      if (maxw) { el.classList.add('wrap'); el.style.maxWidth = Math.max(140, maxw * this.vs) + 'px'; }
      // lettre par lettre, mais sans jamais couper un mot en fin de ligne
      let i = 0;
      text.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        const word = document.createElement('span'); word.className = 'mot';
        for (const ch of w) { const sp = document.createElement('span'); sp.textContent = ch; sp.style.animationDelay = (i++ * 0.045).toFixed(3) + 's'; word.appendChild(sp); }
        el.appendChild(word);
      });
      this.ui.appendChild(el);
      const place = () => {
        let [sx, sy] = this.toScreen(x, y);
        const bw = el.offsetWidth || 0, bh = el.offsetHeight || 0, m = 14;
        sx = Math.min(Math.max(sx, bw / 2 + m), this.cw - bw / 2 - m);
        sy = Math.min(Math.max(sy, bh / 2 + m + (this.portrait ? 0 : 6)), this.ch - bh / 2 - m);
        el.style.left = sx + 'px'; el.style.top = sy + 'px';
      };
      place(); el._place = place;
      if (this.sfx) { let k = 0; const n = Math.min(text.length, 40); const iv = setInterval(() => { if (k++ > n / 3) return clearInterval(iv); this.sfx.pencil(0.02); }, 120); }
      setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 1500); res(); }, (dur + text.length * 0.045) * 1000);
    }, delay * 1000));
  }
  hint(kind, x, y, label = '') {
    const el = document.createElement('div');
    el.className = 'hint ' + kind;
    const mot = { hold: 'maintenir', tap: 'toucher', drag: 'glisser', 'drag-right': 'glisser', 'drag-left': 'glisser' }[kind];
    if (mot || label) { const l = document.createElement('span'); l.className = 'mot-geste'; l.textContent = label || mot; el.appendChild(l); }
    this.ui.appendChild(el);
    const place = () => { const [sx, sy] = this.toScreen(x, y); el.style.left = sx + 'px'; el.style.top = sy + 'px'; };
    place(); el._place = place;
    return { el, move: (nx, ny) => { x = nx; y = ny; place(); }, remove: () => { el.classList.add('out'); setTimeout(() => el.remove(), 900); } };
  }
  reflowUI() { this.ui.querySelectorAll('.line,.hint').forEach((n) => n._place && n._place()); }

  // ---------- cartes de chapitre ----------
  async chapter(num, title, { hold = 3.2 } = {}) {
    const card = document.getElementById('card');
    card.querySelector('.num').textContent = num;
    card.querySelector('.title').textContent = title;
    card.classList.remove('out'); card.classList.add('on');
    this.sfx && this.sfx.paper(0.1, 0.5);
    await this.wait(hold);
    card.classList.add('out');
    await this.wait(1.4);
    card.classList.remove('on', 'out');
  }

  // ---------- sauvegarde automatique ----------
  loadSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } }
  persist() { try { this.save.photos = this.photos.map((p) => ({ src: p.src, tag: p.tag })); localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) {} }
  addPhoto(canvas, tag) {
    const src = canvas.toDataURL('image/jpeg', 0.78);
    this.photos.push({ src, tag });
    this.persist();
    this.updateAlbum();
  }
  updateAlbum() {
    const a = document.getElementById('album');
    a.innerHTML = '';
    this.photos.slice(-3).forEach((p, i) => { const d = document.createElement('div'); d.className = 'mini'; const im = new Image(); im.src = p.src; d.appendChild(im); d.style.setProperty('--r', (i - 1) * 7 + 'deg'); a.appendChild(d); });
    a.classList.toggle('on', this.photos.length > 0);
  }
}

// ---------- petits effets dessinés à l'exécution ----------
export function glow(g, x, y, r, rgb = '255,214,150', a = 0.6) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.35, `rgba(${rgb},${a * 0.35})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}

export class Snow {
  constructor(n = 140, { rain = false } = {}) {
    this.rain = rain;
    this.p = Array.from({ length: n }, () => this.spawn(true));
  }
  spawn(any) { return { x: Math.random() * W * 1.2 - W * 0.1, y: any ? Math.random() * H : -20, z: 0.3 + Math.random() * 1.4, ph: Math.random() * 6.28 }; }
  update(dt, wind = 0) {
    for (const f of this.p) {
      if (this.rain) { f.y += 900 * U * f.z * dt; f.x += (wind - 60) * U * f.z * dt; }
      else { f.y += 28 * U * f.z * dt; f.x += (Math.sin(f.ph += dt * 0.8) * 12 + wind) * U * dt * f.z; }
      if (f.y > H + 20) Object.assign(f, this.spawn(false));
    }
  }
  draw(g, a = 1) {
    if (this.rain) {
      g.strokeStyle = 'rgba(210,215,235,0.35)'; g.lineWidth = U;
      g.beginPath();
      for (const f of this.p) { g.moveTo(f.x, f.y); g.lineTo(f.x - 4 * U * f.z, f.y - 22 * U * f.z); }
      g.globalAlpha = a; g.stroke(); g.globalAlpha = 1;
      return;
    }
    g.fillStyle = '#fbf7f4';
    for (const f of this.p) { g.globalAlpha = a * (0.35 + f.z * 0.4); g.beginPath(); g.arc(f.x, f.y, (1 + f.z * 1.6) * U, 0, 6.283); g.fill(); }
    g.globalAlpha = 1;
  }
}
