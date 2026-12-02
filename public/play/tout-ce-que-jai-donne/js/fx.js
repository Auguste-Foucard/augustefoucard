// La lumière : le cœur vivant, les filaments qu'on tire du doigt, les particules.
import { clamp, lerp, damp, ease, TAU, mixc, rgba, lighten, grey, noise, dist } from './util.js';
import { glow } from './glow.js';

// ---------------------------------------------------------------- particules
export class Particules {
  constructor(core, max = 900) { this.core = core; this.max = max; this.a = []; }
  add(x, y, o = {}) {
    const cap = Math.floor(this.max * this.core.q.parts);
    if (this.a.length >= cap) this.a.splice(0, this.a.length - cap + 1);
    this.a.push({ x, y, vx: o.vx || 0, vy: o.vy || 0, life: o.life || 1.2, t: 0, r: o.r || 5, c: o.c || [255, 220, 160], a: o.a ?? 0.8, drag: o.drag ?? 1.4, grav: o.grav ?? -10, kind: o.kind || 'glow', rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 3, to: o.to || null });
  }
  burst(x, y, n, o = {}) {
    n = Math.max(1, Math.round(n * this.core.q.parts));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = (o.speed ?? 120) * (0.3 + Math.random());
      this.add(x, y, { ...o, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up ?? 30), life: (o.life ?? 1.3) * (0.6 + Math.random() * 0.7), r: (o.r ?? 5) * (0.5 + Math.random()) });
    }
  }
  update(dt) {
    for (const p of this.a) {
      p.t += dt;
      if (p.to) { const [tx, ty] = p.to(); p.vx += (tx - p.x) * 6 * dt; p.vy += (ty - p.y) * 6 * dt; }
      const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.vy += p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    }
    this.a = this.a.filter((p) => p.t < p.life);
  }
  draw(g, W) {
    const gk = W ? W.grey : 0;
    // pétales (opaques)
    for (const p of this.a) {
      if (p.kind !== 'petale') continue;
      const k = 1 - p.t / p.life;
      g.globalAlpha = p.a * Math.min(1, k * 2); g.fillStyle = rgba(grey(p.c, gk));
      g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * 0.45, p.rot, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'lighter';
    for (const p of this.a) {
      if (p.kind === 'petale') continue;
      const k = 1 - p.t / p.life, e = Math.min(1, p.t * 8);
      glow(g, p.x, p.y, p.r * 3 * (0.5 + 0.5 * k), grey(p.c, gk), p.a * k * e);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- le cœur lumineux
// battement « lub-dub »
export function beat(ph) { const p = ((ph % 1) + 1) % 1; return Math.exp(-p * 13) + (p > 0.16 ? 0.55 * Math.exp(-(p - 0.16) * 13) : 0); }

export function drawCoeur(g, x, y, h, t, W) {
  const s = h.size * (1 + 0.2 * h.pulse + h.stretchK * 0.15), b = h.bright * (W ? W.ex : 1) * (1 - h.flicker * (0.5 + 0.5 * Math.sin(t * 31)));
  if (b <= 0.01 || s <= 0.01) return;
  const c = grey(h.c, W ? W.grey * 0.85 : 0);
  g.globalCompositeOperation = 'lighter';
  glow(g, x, y, 190 * s, c, 0.22 * b);
  glow(g, x, y, 80 * s, c, 0.45 * b);
  glow(g, x, y, 30 * s, lighten(c, 0.4), 0.85 * b);
  // le noyau : une goutte de lumière qui respire et se déforme vers le doigt
  const R = 10.5 * s, sx = h.sx || 0, sy = h.sy || 0;
  g.globalAlpha = Math.min(1, 0.95 * b); g.fillStyle = rgba(lighten(c, 0.72));
  g.beginPath();
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20) * TAU, cs = Math.cos(a), sn = Math.sin(a);
    const pull = Math.max(0, cs * sx + sn * sy);
    const rr = R * (1 + 0.16 * (noise(a * 1.4 + t * 1.6 + h.seed) - 0.5) + 0.05 * Math.sin(a * 3 + t * 2.2)) + pull * R * 1.6;
    const px = x + cs * rr, py = y + sn * rr;
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath(); g.fill();
  glow(g, x, y, 9 * s, [255, 255, 248], b);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}

// ---------------------------------------------------------------- le filament : la lumière qu'on tire du cœur
// Une chaîne de points : stable près du cœur, souple vers le doigt — comme un fluide qui suit.
export class Filament {
  constructor(S, from, o = {}) {
    this.S = S; this.from = from; this.c = o.c || [255, 210, 140]; this.N = 16;
    const [hx, hy] = from();
    this.tip = [hx, hy]; this.vel = [0, 0];
    this.nodes = Array.from({ length: this.N + 1 }, () => [hx, hy]);
    this.state = 'pull'; this.target = [hx, hy]; this.u = 0; this.alpha = 1; this.len = 0; this.lastStep = 0; this.sendDur = 0.55;
    this.width = o.width ?? 1;
  }
  get head() { return this.from(); }
  update(dt, { resist = 0, feel = 1 } = {}) {
    const [hx, hy] = this.from();
    const S = this.S, t = S.core.time;
    if (this.state === 'pull') {
      const k = lerp(28, 6, resist);
      const px = this.tip[0], py = this.tip[1];
      this.tip[0] = damp(this.tip[0], this.target[0], k, dt);
      this.tip[1] = damp(this.tip[1], this.target[1], k, dt);
      this.vel = [(this.tip[0] - px) / dt, (this.tip[1] - py) / dt];
    } else if (this.state === 'back') {
      // ressort amorti : la lumière rentre au cœur avec un petit rebond
      this.vel[0] += (hx - this.tip[0]) * 90 * dt; this.vel[1] += (hy - this.tip[1]) * 90 * dt;
      const d = Math.exp(-7 * dt); this.vel[0] *= d; this.vel[1] *= d;
      this.tip[0] += this.vel[0] * dt; this.tip[1] += this.vel[1] * dt;
      if (dist(this.tip[0], this.tip[1], hx, hy) < 6 && Math.hypot(...this.vel) < 60) this.state = 'done';
    } else if (this.state === 'send') {
      this.u += dt / this.sendDur;
      this.alpha = 1 - ease((this.u - 0.6) / 0.4);
      if (this.u >= 1 && !this.arrived) { this.arrived = true; this.onArrive && this.onArrive(this.tip.slice()); }
      if (this.u >= 1.3) this.state = 'done';
    }
    // la chaîne
    const L = dist(hx, hy, this.tip[0], this.tip[1]);
    this.len = L;
    const nx = -(this.tip[1] - hy) / (L || 1), ny = (this.tip[0] - hx) / (L || 1);
    for (let i = 0; i <= this.N; i++) {
      const u = i / this.N;
      const bx = lerp(hx, this.tip[0], u), by = lerp(hy, this.tip[1], u);
      const wave = Math.sin(u * Math.PI) * Math.min(28, L * 0.06) * Math.sin(t * 2.6 - u * 5);
      const sag = Math.sin(u * Math.PI) * Math.min(40, L * 0.12);
      const tx = bx + nx * wave, ty = by + ny * wave + sag * 0.6;
      const rate = i === 0 ? 1e3 : i === this.N ? 1e3 : 30 - 22 * u;
      this.nodes[i][0] = damp(this.nodes[i][0], tx, rate, dt);
      this.nodes[i][1] = damp(this.nodes[i][1], ty, rate, dt);
    }
    // traînée : des particules quand ça bouge
    const sp = Math.hypot(...this.vel);
    if (this.state === 'pull' && sp > 40 && Math.random() < dt * (10 + sp * 0.05) * feel) {
      const n = this.nodes[this.N - Math.floor(Math.random() * 5)];
      S.parts.add(n[0], n[1], { vx: (Math.random() - 0.5) * 30 - this.vel[0] * 0.05, vy: (Math.random() - 0.5) * 30 - this.vel[1] * 0.05, life: 0.9 + Math.random() * 0.8, r: 3 + Math.random() * 4, c: lighten(this.c, Math.random() * 0.5), a: 0.7 * feel, grav: -14 });
    }
    // musique du geste : une note de la gamme à chaque palier de longueur
    if (this.state === 'pull') {
      const step = Math.floor(L / 70);
      if (step !== this.lastStep && L > 30) { if (step > this.lastStep) S.tone(4 + Math.min(10, step), 0.05 + 0.05 * feel); this.lastStep = step; S.haptic(3); }
    }
  }
  send(target, onArrive) { this.state = 'send'; this.u = 0; this.dest = target; this.onArrive = onArrive; this.tip = target.slice(); }
  release() { this.state = 'back'; }
  // point sur la chaîne (0..1)
  at(u) {
    const f = clamp(u) * this.N, i = Math.min(this.N - 1, Math.floor(f)), k = f - i;
    return [lerp(this.nodes[i][0], this.nodes[i + 1][0], k), lerp(this.nodes[i][1], this.nodes[i + 1][1], k)];
  }
  draw(g, W, feel = 1) {
    if (this.state === 'done') return;
    const n = this.nodes, c = grey(this.c, W ? W.grey * 0.8 : 0), a = this.alpha;
    const w = this.width * (0.55 + 0.45 * feel);
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [lw, al, cc] of [[16, 0.08, c], [7, 0.22, c], [2.4, 0.85, lighten(c, 0.7)]]) {
      for (let i = 0; i < this.N; i++) {
        const u = i / this.N, taper = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1));
        const sendFade = this.state === 'send' ? (u < this.u - 0.15 ? 0.15 : 1) : 1;
        g.strokeStyle = rgba(cc, al * a * sendFade); g.lineWidth = lw * w * taper;
        const p0 = n[i], p1 = n[i + 1], m0 = i ? [(n[i - 1][0] + p0[0]) / 2, (n[i - 1][1] + p0[1]) / 2] : p0;
        g.beginPath(); g.moveTo(m0[0], m0[1]); g.quadraticCurveTo(p0[0], p0[1], (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2); g.stroke();
      }
    }
    if (this.state === 'pull' || this.state === 'back') {
      const [x, y] = n[this.N];
      glow(g, x, y, 34 * w, c, 0.55 * a); glow(g, x, y, 8 * w, [255, 255, 245], 0.9 * a);
    }
    if (this.state === 'send') {
      const [x, y] = this.at(Math.min(1, this.u));
      glow(g, x, y, 60, c, 0.6); glow(g, x, y, 14, [255, 255, 245], 1);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
}

// une lueur qui voyage d'un point à un autre en arc (dons, réponses, souvenirs)
export class Voyage {
  constructor(a, b, o = {}) { this.a = a; this.b = b; this.t = 0; this.dur = o.dur || 1.1; this.c = o.c || [255, 210, 150]; this.arc = o.arc ?? -120; this.onArrive = o.onArrive; this.fade = o.fade ?? 1; this.size = o.size ?? 1; this.done = false; this.stopAt = o.stopAt ?? 1; }
  pos(u) { const a = typeof this.a === 'function' ? this.a() : this.a, b = typeof this.b === 'function' ? this.b() : this.b; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + this.arc * Math.sin(Math.PI * u)]; }
  update(dt, S) {
    this.t += dt / this.dur;
    const u = ease(Math.min(this.t, this.stopAt));
    const [x, y] = this.pos(u);
    if (Math.random() < dt * 30 * S.core.q.parts) S.parts.add(x, y, { vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20, life: 0.7, r: 3 * this.size, c: this.c, a: 0.6 * this.fade, grav: -8 });
    if (this.t >= this.stopAt && !this.done) { this.done = true; this.onArrive && this.onArrive([x, y]); }
  }
  draw(g, W) {
    const u = ease(Math.min(this.t, this.stopAt)), [x, y] = this.pos(u);
    const k = this.t > this.stopAt ? 0 : this.fade * (this.stopAt < 1 ? 1 - ease((this.t - this.stopAt * 0.6) / (this.stopAt * 0.4)) * 0.9 : 1);
    g.globalCompositeOperation = 'lighter';
    glow(g, x, y, 46 * this.size, grey(this.c, W.grey), 0.6 * k); glow(g, x, y, 10 * this.size, [255, 255, 245], k);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
}
