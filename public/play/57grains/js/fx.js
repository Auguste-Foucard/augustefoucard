/* --------------------------------------------------------------------------
   Particules dessinées à la main (canvas) : étoiles, fleurs, miettes,
   traits d'impact, cercles, « +1 ». Le tracé « vibre » à 12 i/s (line boil)
   pour rappeler l'animation image par image.
   -------------------------------------------------------------------------- */
import { LINE } from './sprites.js';
import { rand, reduced } from './anim.js';

const TAU = Math.PI * 2;
function starPath(inner = 0.17) {
  const p = new Path2D();
  const i = inner;
  p.moveTo(0, -1);
  p.quadraticCurveTo(i, -i, 1, 0);
  p.quadraticCurveTo(i, i, 0, 1);
  p.quadraticCurveTo(-i, i, -1, 0);
  p.quadraticCurveTo(-i, -i, 0, -1);
  p.closePath();
  return p;
}
const STAR = starPath();
const backOut = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);
const STAR2 = starPath(0.26);

export class Fx {
  constructor(canvas, pal) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.pal = pal;
    this.list = [];
    this.boil = 0;
    this.boilT = 0;
    this.dpr = 1;
  }
  resize(w, h, dpr) {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.c.width = Math.round(w * dpr);
    this.c.height = Math.round(h * dpr);
    this.c.style.width = w + 'px';
    this.c.style.height = h + 'px';
  }
  clear() {
    this.list.length = 0;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.c.width, this.c.height);
  }
  add(p) {
    p.t = 0;
    p.life ??= 0.8;
    p.vx ??= 0;
    p.vy ??= 0;
    p.g ??= 0;
    p.drag ??= 2.5;
    p.rot ??= rand(0, TAU);
    p.vr ??= rand(-3, 3);
    p.size ??= 8;
    p.seed = Math.random() * 100;
    this.list.push(p);
    if (this.list.length > 160) this.list.shift();
    return p;
  }

  /* ---------- recettes ---------- */
  catchBurst(x, y, kind = 'bean', amount = 1) {
    const n = reduced.matches ? 2 : Math.round((kind === 'bean' ? 4 : 7) * amount);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + rand(-1.25, 1.25);
      const sp = rand(70, 170) * (kind === 'bean' ? 0.8 : 1.15);
      this.add({ type: i % 3 === 2 && kind !== 'bean' ? 'flower' : 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: rand(4, 7.5) * (kind === 'bean' ? 1 : 1.3), life: rand(0.42, 0.62), drag: 3.5, fill: kind === 'special' && i % 2 ? 'accent' : 'cream' });
    }
    if (kind !== 'bean') this.add({ type: 'ring', x, y, size: 10, grow: 46, life: 0.4 });
    this.add({ type: 'lines', x, y: y - 4, size: kind === 'bean' ? 12 : 18, life: 0.22, rot: 0, vr: 0 });
  }
  text(x, y, str, big = false, color = 'taupe') {
    this.add({ type: 'text', x, y, str, vy: -70, drag: 2.2, life: 0.75, size: big ? 26 : 19, rot: 0, vr: 0, color });
  }
  missPuff(x, y) {
    for (let i = 0; i < 3; i++) this.add({ type: 'dot', x: x + rand(-6, 6), y, vx: rand(-50, 50), vy: rand(-80, -30), g: 420, size: rand(1.2, 2), life: 0.4, drag: 1 });
  }
  celebrate(x, y, spread = 1, n = 22) {
    if (reduced.matches) n = 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.2, 0.2);
      const sp = rand(140, 330) * spread;
      const type = i % 4 === 0 ? 'flower' : i % 5 === 1 ? 'dot' : 'star';
      this.add({ type, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, g: 160, drag: 1.6, size: type === 'dot' ? rand(1.6, 2.6) : rand(6, 12), life: rand(0.9, 1.5), fill: i % 3 === 0 ? 'accent' : 'cream' });
    }
    this.add({ type: 'ring', x, y, size: 14, grow: 120 * spread, life: 0.55 });
  }
  sparkleAround(x, y, r) {
    this.add({ type: 'star', x: x + rand(-r, r), y: y + rand(-r, r), size: rand(3, 5), life: 0.5, vy: -20, drag: 1, fill: 'cream' });
  }

  update(dt) {
    this.boilT += dt;
    if (this.boilT > 1 / 12) {
      this.boilT = 0;
      this.boil++;
    }
    const L = this.list;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i];
      p.t += dt;
      if (p.t >= p.life) {
        L.splice(i, 1);
        continue;
      }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  }

  draw() {
    const ctx = this.ctx;
    const dpr = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.c.width, this.c.height);
    if (!this.list.length) return;
    const pal = this.pal;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const p of this.list) {
      const k = p.t / p.life;
      // apparition avec dépassement, disparition en douceur
      const pop = k < 0.2 ? backOut(k / 0.2) : 1 - Math.pow((k - 0.2) / 0.8, 2) * 0.85;
      const jitter = ((Math.sin(this.boil * 12.9898 + p.seed) * 43758.5453) % 1) * 0.12;
      ctx.setTransform(dpr, 0, 0, dpr, p.x * dpr, p.y * dpr);
      ctx.globalAlpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      switch (p.type) {
        case 'star': {
          const s = p.size * Math.max(0.05, pop);
          ctx.rotate(p.rot * 0.15 + jitter);
          ctx.scale(s, s);
          ctx.lineWidth = LINE / s;
          ctx.fillStyle = p.fill === 'accent' ? pal.accent : pal.cream;
          ctx.strokeStyle = pal.ink;
          ctx.fill(p.fill === 'accent' ? STAR2 : STAR);
          ctx.stroke(p.fill === 'accent' ? STAR2 : STAR);
          break;
        }
        case 'flower': {
          const s = p.size * Math.max(0.05, pop);
          ctx.rotate(p.rot);
          ctx.lineWidth = LINE;
          ctx.strokeStyle = pal.ink;
          ctx.fillStyle = pal.cream;
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.4, 0, TAU);
            ctx.fill();
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.28, 0, TAU);
          ctx.fillStyle = pal.accent;
          ctx.fill();
          ctx.stroke();
          break;
        }
        case 'dot':
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, TAU);
          ctx.fillStyle = p.fill === 'accent' ? pal.accent : pal.ink;
          ctx.fill();
          break;
        case 'ring': {
          const r = p.size + p.grow * (1 - Math.pow(1 - k, 3));
          ctx.globalAlpha = 1 - k;
          ctx.lineWidth = LINE * (1.3 - k);
          ctx.strokeStyle = pal.ink;
          ctx.beginPath();
          // cercle « à main levée » : léger ovale, ne se referme pas tout à fait
          ctx.ellipse(0, 0, r, r * 0.92, p.seed, 0.3, TAU + 0.05);
          ctx.stroke();
          break;
        }
        case 'lines': {
          const r0 = p.size * (0.6 + k * 0.9);
          const r1 = r0 + p.size * 0.55 * (1 - k);
          ctx.lineWidth = LINE;
          ctx.strokeStyle = pal.ink;
          ctx.beginPath();
          for (const a of [-2.5, -2.0, -1.57, -1.14, -0.64]) {
            ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
            ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
          }
          ctx.stroke();
          break;
        }
        case 'text': {
          const s = Math.max(0.3, k < 0.18 ? 0.6 + (k / 0.18) * 0.6 : 1.2 - Math.min(0.2, (k - 0.18) * 0.8));
          ctx.scale(s, s);
          ctx.font = `800 ${p.size}px Outfit, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 5;
          ctx.strokeStyle = pal.paper;
          ctx.strokeText(p.str, 0, 0);
          ctx.fillStyle = p.color === 'accent' ? pal.accent : pal.taupe;
          ctx.fillText(p.str, 0, 0);
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}
