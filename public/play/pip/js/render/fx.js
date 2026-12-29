// Effets éphémères : particules, anneaux, éclairs. Tout est plafonné pour rester lisible et fluide.
import { DICE } from '../data/dice.js';
import { drawSymbol } from './dice.js';
const TAU = Math.PI * 2;
const MAX = 180;

export class Fx {
  constructor() { this.list = []; this.shake = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; }
  clear() { this.list.length = 0; this.shake = 0; }
  add(o) { if (this.list.length < MAX) this.list.push({ t: 0, ...o }); }
  burst(x, y, color, n = 7, speed = 70, size = 2.6, life = 0.45) {
    if (this.calm) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.7, v = speed * (0.5 + Math.random() * 0.7);
      this.add({ k: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, size: size * (0.6 + Math.random() * 0.7), life: life * (0.7 + Math.random() * 0.6) });
    }
  }
  ring(x, y, color, r0, r1, life = 0.4, width = 3) { this.add({ k: 'ring', x, y, color, r0, r1, life, width }); }
  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 3.5);
    let n = 0;
    for (const p of this.list) {
      p.t += dt;
      if (p.t >= p.life) continue;
      if (p.vx !== undefined) { const f = Math.exp(-dt * 4); p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= f; p.vy *= f; if (p.g) p.vy += p.g * dt; }
      this.list[n++] = p;
    }
    this.list.length = n;
  }
  // below = vrai : effets au sol, sous les dés et les ennemis.
  draw(c, below) {
    for (const p of this.list) {
      if (!!p.below !== below) continue;
      const u = p.t / p.life, out = 1 - u, ease = 1 - out * out * out;
      c.globalAlpha = 1;
      if (p.k === 'dot') { c.globalAlpha = Math.min(1, out * 1.6); c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * out + 0.3, 0, TAU); c.fill(); }
      else if (p.k === 'ring') { c.globalAlpha = out; c.strokeStyle = p.color; c.lineWidth = p.width * out + 0.4; c.beginPath(); c.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * ease, 0, TAU); c.stroke(); }
      else if (p.k === 'blast') {
        c.globalAlpha = out * 0.5; c.fillStyle = '#FBB878'; c.beginPath(); c.arc(p.x, p.y, p.r * ease, 0, TAU); c.fill();
        c.globalAlpha = out * out * 0.9; c.fillStyle = '#FFF3E2'; c.beginPath(); c.arc(p.x, p.y, p.r * 0.55 * ease, 0, TAU); c.fill();
        c.globalAlpha = out; c.strokeStyle = '#F2934A'; c.lineWidth = 3 * out; c.beginPath(); c.arc(p.x, p.y, p.r * ease, 0, TAU); c.stroke();
      } else if (p.k === 'bolt') {
        c.lineJoin = 'round';
        for (const [w, col] of [[5, 'rgba(190,159,248,.5)'], [2, '#8B5FE0']]) { c.globalAlpha = out; c.lineWidth = w * out + 0.4; c.strokeStyle = col; c.beginPath(); p.pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.stroke(); }
      } else if (p.k === 'bubble') {
        const pop = Math.min(1, p.t * 9), w = p.w, x = p.x, y = p.y - 34;
        c.globalAlpha = Math.min(1, out * 5); c.save(); c.translate(x, y + 9); c.scale(pop, pop); c.translate(0, -9);
        c.fillStyle = 'rgba(70,60,45,.14)'; c.beginPath(); c.roundRect(-w / 2, -8.5, w, 20, 10); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-w / 2, -10.5, w, 20, 10); c.moveTo(-4, 7); c.lineTo(0, 13); c.lineTo(5, 7); c.fill();
        c.fillStyle = '#2E3145'; c.font = `700 12px ${p.font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.text, 0, 0); c.textBaseline = 'alphabetic'; c.restore();
      } else if (p.k === 'symbol') { c.globalAlpha = out; drawSymbol(c, p.family, p.x, p.y - ease * 16, 7, DICE[p.family].color); }
      else if (p.k === 'text') { c.globalAlpha = Math.min(1, out * 2); c.fillStyle = p.color; c.font = `700 12px ${p.font}`; c.textAlign = 'center'; c.fillText(p.text, p.x, p.y - ease * 18); }
      else if (p.k === 'glow') { c.globalAlpha = out * 0.8; const g = c.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, p.color); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  }
  bolt(pts) {
    const out = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], l = Math.hypot(b.x - a.x, b.y - a.y) || 1, n = Math.max(2, Math.round(l / 12));
      for (let k = 0; k < n; k++) { const j = k ? (Math.random() - 0.5) * 9 : 0, u = k / n; out.push([a.x + (b.x - a.x) * u - ((b.y - a.y) / l) * j, a.y + (b.y - a.y) * u + ((b.x - a.x) / l) * j]); }
    }
    const z = pts.at(-1); out.push([z.x, z.y]);
    this.add({ k: 'bolt', pts: out, life: 0.24 });
  }
}
