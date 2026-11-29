// Effets visuels : particules, monnaies qui volent vers les compteurs, anneaux, tremblements, flashs.
import { TAU, rand, clamp, lerp, easeInOut, easeOut, rgb, hex } from './util.js';

export class FX {
  constructor() { this.p = []; this.fly = []; this.rings = []; this.shakeA = 0; this.flashA = 0; this.flashC = [255, 255, 255]; this.texts = []; this.motion = true; }

  burst(kind, x, y, n = 8, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = o.angle !== undefined ? o.angle + rand(-(o.spread ?? 0.6), o.spread ?? 0.6) : rand(TAU); const sp = rand(o.speedMin ?? 60, o.speed ?? 220);
      this.p.push({ kind, x: x + rand(-(o.jitter ?? 6), o.jitter ?? 6), y: y + rand(-(o.jitter ?? 6), o.jitter ?? 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + (o.up ?? 0), age: 0, life: rand(o.lifeMin ?? 0.6, o.life ?? 1.3),
        s: rand(o.sizeMin ?? 6, o.size ?? 12), rot: rand(TAU), vr: rand(-4, 4), g: o.gravity ?? 0, drag: o.drag ?? 2.2, c: o.color ? (Array.isArray(o.color[0]) ? o.color[(Math.random() * o.color.length) | 0] : o.color) : null });
    }
  }
  /** Une particule qui monte doucement (cœur, note, zzz…). */
  float(kind, x, y, o = {}) { this.p.push({ kind, x, y, vx: rand(-20, 20), vy: -rand(40, 70), age: 0, life: o.life ?? 1.6, s: o.size ?? 14, rot: 0, vr: 0, g: -10, drag: 0.6, c: o.color || null, wob: rand(TAU) }); }
  ring(x, y, color = [255, 255, 255], max = 120, life = 0.6, w = 3) { this.rings.push({ x, y, c: color, max, life, age: 0, w }); }
  shake(a) { if (this.motion) this.shakeA = Math.max(this.shakeA, a); }
  flash(c = [255, 255, 255], a = 0.6) { this.flashC = c; this.flashA = Math.max(this.flashA, a); }
  text(str, x, y, color = '#fff', size = 18) { this.texts.push({ str, x, y, color, size, age: 0, life: 1.2 }); }
  /** Une monnaie vole vers le compteur (getTarget renvoie {x,y}). onArrive est appelé à l'arrivée. */
  flyTo(kind, x, y, getTarget, onArrive, delay = 0) { this.fly.push({ kind, x0: x, y0: y, getTarget, onArrive, t: -delay, dur: rand(0.55, 0.8), cx: x + rand(-120, 120), cy: y - rand(80, 200), rot: rand(TAU) }); }

  offset() { if (this.shakeA < 0.2) return [0, 0]; return [rand(-1, 1) * this.shakeA, rand(-1, 1) * this.shakeA]; }

  update(dt) {
    this.shakeA *= Math.exp(-dt * 9); this.flashA = Math.max(0, this.flashA - dt * 1.6);
    for (const q of this.p) { q.age += dt; const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy = q.vy * d + q.g * dt; q.x += q.vx * dt + (q.wob !== undefined ? Math.sin(q.age * 4 + q.wob) * 0.6 : 0); q.y += q.vy * dt; q.rot += q.vr * dt; }
    this.p = this.p.filter((q) => q.age < q.life); if (this.p.length > 500) this.p.splice(0, this.p.length - 500);
    for (const r of this.rings) r.age += dt; this.rings = this.rings.filter((r) => r.age < r.life);
    for (const t of this.texts) { t.age += dt; t.y -= dt * 40; } this.texts = this.texts.filter((t) => t.age < t.life);
    for (const f of this.fly) { f.t += dt; if (f.t >= f.dur && !f.done) { f.done = true; f.onArrive?.(); } } this.fly = this.fly.filter((f) => !f.done);
  }

  draw(g) {
    for (const r of this.rings) { const k = r.age / r.life; g.strokeStyle = rgb(r.c, (1 - k) * 0.8); g.lineWidth = r.w * (1 - k) + 0.5; g.beginPath(); g.arc(r.x, r.y, easeOut(k) * r.max, 0, TAU); g.stroke(); }
    for (const q of this.p) {
      const k = q.age / q.life; const a = k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.55) / 0.45); const s = q.s * (q.kind === 'shard' ? 1 : (0.6 + 0.4 * Math.min(1, k * 5)));
      g.save(); g.globalAlpha = clamp(a); g.translate(q.x, q.y); g.rotate(q.rot * (q.kind === 'heart' || q.kind === 'zzz' || q.kind === 'note' ? 0.1 : 1));
      drawParticle(g, q.kind, s, q.c); g.restore();
    }
    for (const t of this.texts) { const k = t.age / t.life; g.globalAlpha = 1 - k * k; g.font = `700 ${t.size}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(60,30,60,0.35)'; g.strokeText(t.str, t.x, t.y); g.fillStyle = t.color; g.fillText(t.str, t.x, t.y); g.globalAlpha = 1; }
    for (const f of this.fly) {
      if (f.t < 0) continue; const k = easeInOut(f.t / f.dur); const tg = f.getTarget(); const x = (1 - k) ** 2 * f.x0 + 2 * (1 - k) * k * f.cx + k * k * tg.x, y = (1 - k) ** 2 * f.y0 + 2 * (1 - k) * k * f.cy + k * k * tg.y;
      g.save(); g.translate(x, y); g.rotate(f.rot + k * 6); const s = 12 * (1 - k * 0.4); drawParticle(g, f.kind === 'frag' ? 'frag' : 'star', s, f.kind === 'frag' ? [190, 120, 255] : [255, 214, 110]);
      g.globalAlpha = 0.4; g.globalCompositeOperation = 'lighter'; drawParticle(g, 'glow', s * 2.2, f.kind === 'frag' ? [190, 120, 255] : [255, 220, 140]); g.restore();
    }
  }
  drawFlash(g, W, H) { if (this.flashA > 0.01) { g.fillStyle = rgb(this.flashC, this.flashA); g.fillRect(0, 0, W, H); } }
}

export function drawParticle(g, kind, s, c) {
  switch (kind) {
    case 'heart': g.fillStyle = rgb(c || [255, 120, 160]); g.beginPath(); g.moveTo(0, s * 0.35); g.bezierCurveTo(-s * 0.9, -s * 0.25, -s * 0.45, -s * 0.95, 0, -s * 0.45); g.bezierCurveTo(s * 0.45, -s * 0.95, s * 0.9, -s * 0.25, 0, s * 0.35); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(-s * 0.32, -s * 0.4, s * 0.12, 0, TAU); g.fill(); break;
    case 'star': g.fillStyle = rgb(c || [255, 220, 120]); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.42 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); break;
    case 'sparkle': g.fillStyle = rgb(c || [255, 255, 255]); g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(0, 0, s, 0); g.quadraticCurveTo(0, 0, 0, s); g.quadraticCurveTo(0, 0, -s, 0); g.quadraticCurveTo(0, 0, 0, -s); g.fill(); break;
    case 'frag': g.fillStyle = rgb(c || [150, 90, 220]); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.62, -s * 0.1); g.lineTo(s * 0.2, s); g.lineTo(-s * 0.55, s * 0.3); g.lineTo(-s * 0.5, -s * 0.4); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.55)'; g.beginPath(); g.moveTo(0, -s * 0.8); g.lineTo(s * 0.35, -s * 0.15); g.lineTo(-s * 0.05, -s * 0.1); g.fill(); break;
    case 'shard': g.fillStyle = rgb(c || [40, 20, 60]); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.5, s * 0.4); g.lineTo(-s * 0.4, s * 0.6); g.closePath(); g.fill(); break;
    case 'crumb': g.fillStyle = rgb(c || [230, 170, 100]); g.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6); break;
    case 'dot': g.fillStyle = rgb(c || [255, 255, 255]); g.beginPath(); g.arc(0, 0, s * 0.5, 0, TAU); g.fill(); break;
    case 'glow': { const gr = g.createRadialGradient(0, 0, 0, 0, 0, s); gr.addColorStop(0, rgb(c || [255, 255, 255], 0.8)); gr.addColorStop(1, rgb(c || [255, 255, 255], 0)); g.fillStyle = gr; g.fillRect(-s, -s, s * 2, s * 2); break; }
    case 'bubble': g.strokeStyle = rgb(c || [200, 240, 255], 0.9); g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, s * 0.5, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(-s * 0.15, -s * 0.18, s * 0.12, 0, TAU); g.fill(); break;
    case 'smoke': g.fillStyle = rgb(c || [30, 14, 40], 0.5); g.beginPath(); g.arc(0, 0, s, 0, TAU); g.fill(); break;
    case 'tear': g.fillStyle = 'rgba(160,210,255,0.9)'; g.beginPath(); g.moveTo(0, -s * 0.6); g.quadraticCurveTo(s * 0.45, s * 0.1, 0, s * 0.45); g.quadraticCurveTo(-s * 0.45, s * 0.1, 0, -s * 0.6); g.fill(); break;
    case 'zzz': case 'note': case 'q': case 'ex': {
      const ch = kind === 'zzz' ? 'z' : kind === 'note' ? '♪' : kind === 'q' ? '?' : '!';
      g.font = `800 ${s * 1.6}px ui-rounded, "SF Pro Rounded", system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.strokeText(ch, 0, 0); g.fillStyle = rgb(c || (kind === 'zzz' ? [140, 130, 220] : kind === 'note' ? [255, 130, 180] : [120, 90, 200])); g.fillText(ch, 0, 0); break; }
    case 'confetti': g.fillStyle = rgb(c || [255, 180, 200]); g.fillRect(-s * 0.5, -s * 0.2, s, s * 0.4); break;
  }
}
export const COL = { pink: hex('#ff8fb4'), gold: hex('#ffd36b'), violet: hex('#b06cff'), mint: hex('#8ee6c0'), sky: hex('#9fd8ff'), white: [255, 255, 255], ink: hex('#24102e'), magenta: hex('#ff3da8') };
