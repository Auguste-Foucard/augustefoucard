// La lumière des petits bonheurs. Repris du moteur d'AURA (sprites de halo par teinte, réserve de particules en
// tableaux typés, champ de courants, rubans multicouches), adapté : palette pastel chaude, signatures par activité,
// lumière de poitrine qui respire, filaments qui s'enroulent autour du personnage.
import { TAU, clamp, lerp, rand, noise2, hueWrap } from './util.js';

/** Signatures lumineuses : chaque petit bonheur a ses teintes, sa matière et sa façon de bouger. */
export const SIGN = {
  lettre: { hues: [42, 30, 350], sat: 72, name: 'Le soleil de la lettre' },
  soleil: { hues: [44, 28, 18], sat: 78, name: 'Le soleil du matin' },
  cafe: { hues: [40, 32, 46, 24], sat: 80, name: 'Le premier café' },
  pluie: { hues: [198, 186, 150, 210], sat: 52, name: 'La pluie sur la main' },
  chat: { hues: [346, 12, 24, 336], sat: 62, name: 'Le chat qui ronronne' },
};

// ---------- Sprites de halo (un par tranche de 10° de teinte, saturation pastel) ----------
const SAT = 68; const sprites = [];
for (let i = 0; i < 36; i++) {
  const h = i * 10; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `hsla(${h},${SAT}%,94%,1)`); gr.addColorStop(0.14, `hsla(${h},${SAT}%,80%,0.78)`);
  gr.addColorStop(0.34, `hsla(${h},${SAT}%,68%,0.3)`); gr.addColorStop(0.64, `hsla(${h},${SAT}%,58%,0.07)`); gr.addColorStop(1, `hsla(${h},${SAT}%,50%,0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sprites.push(c);
}
export const sprite = (h) => sprites[Math.round(hueWrap(h) / 10) % 36];
export function glow(ctx, x, y, r, h, a = 1) { if (a <= 0.004 || r <= 0.2) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(sprite(h), x - r, y - r, r * 2, r * 2); }
export const hsl = (h, l = 80, a = 1, s = SAT) => `hsla(${h | 0},${s}%,${l}%,${a})`;

// ---------- Particules (structure de tableaux, comme AURA) ----------
// kind : 0 halo · 1 étincelle à traînée · 2 pétale (lent, étiré) · 3 braise flottante · 4 petite étoile dessinée
export class Particles {
  constructor(cap = 2400) {
    this.cap = cap; this.n = 0; const F = () => new Float32Array(cap);
    this.x = F(); this.y = F(); this.vx = F(); this.vy = F(); this.age = F(); this.life = F(); this.h = F(); this.s = F();
    this.drag = F(); this.grav = F(); this.tur = F(); this.hd = F(); this.k = new Uint8Array(cap); this.a = F(); this.rot = F();
    this.budget = cap; this.attractors = [];
  }
  add(x, y, vx, vy, o = {}) {
    if (this.n >= this.budget) { const i = (Math.random() * this.n) | 0; if (this.age[i] / this.life[i] < 0.6) return false; this.set(i, x, y, vx, vy, o); return true; }
    this.set(this.n++, x, y, vx, vy, o); return true;
  }
  set(i, x, y, vx, vy, o) {
    this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy; this.age[i] = 0; this.life[i] = o.life ?? rand(1.2, 2.6); this.h[i] = o.h ?? 40; this.s[i] = o.s ?? rand(3, 7);
    this.drag[i] = o.drag ?? 1.6; this.grav[i] = o.grav ?? -6; this.tur[i] = o.tur ?? 14; this.hd[i] = o.hd ?? rand(-6, 6); this.k[i] = o.k ?? 0; this.a[i] = o.a ?? 1; this.rot[i] = rand(TAU);
  }
  update(dt, t) {
    const A = this.attractors; const nt = t * 0.12;
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt; if (this.age[i] >= this.life[i]) { this.swap(i, --this.n); i--; continue; }
      let ax = 0, ay = this.grav[i]; const tu = this.tur[i];
      if (tu > 0) { const ang = noise2(this.x[i] * 0.011 + nt, this.y[i] * 0.011) * TAU * 2; ax += Math.cos(ang) * tu; ay += Math.sin(ang) * tu; }
      for (let j = 0; j < A.length; j++) {
        const at = A[j]; const dx = at.x - this.x[i], dy = at.y - this.y[i]; const d2 = dx * dx + dy * dy; if (d2 > at.r * at.r || d2 < 0.5) continue; const d = Math.sqrt(d2); const f = (1 - d / at.r) * at.str;
        ax += (dx / d) * f - (dy / d) * f * (at.swirl || 0); ay += (dy / d) * f + (dx / d) * f * (at.swirl || 0);
      }
      const dr = Math.exp(-this.drag[i] * dt); this.vx[i] = (this.vx[i] + ax * dt) * dr; this.vy[i] = (this.vy[i] + ay * dt) * dr;
      this.x[i] += this.vx[i] * dt; this.y[i] += this.vy[i] * dt; this.h[i] += this.hd[i] * dt; this.rot[i] += dt * 0.8;
    }
  }
  swap(i, j) { if (i === j) return; for (const a of [this.x, this.y, this.vx, this.vy, this.age, this.life, this.h, this.s, this.drag, this.grav, this.tur, this.hd, this.k, this.a, this.rot]) a[i] = a[j]; }
  draw(ctx, k = 1) {
    ctx.lineCap = 'round';
    for (let i = 0; i < this.n; i++) {
      const p = this.age[i] / this.life[i]; const kind = this.k[i];
      const fin = kind === 3 ? Math.sin(p * Math.PI) : (p < 0.1 ? p / 0.1 : 1) * Math.pow(1 - p, 1.3); const al = fin * this.a[i] * k; if (al < 0.015) continue;
      const x = this.x[i], y = this.y[i]; let s = this.s[i] * (kind === 1 ? 1 - p * 0.6 : 0.75 + p * 0.5);
      if (kind === 1) { const tk = 0.05; ctx.globalAlpha = Math.min(1, al * 0.75); ctx.strokeStyle = hsl(this.h[i], 82); ctx.lineWidth = Math.max(0.6, s * 0.28); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - this.vx[i] * tk, y - this.vy[i] * tk); ctx.stroke(); s *= 0.8; }
      if (kind === 4) { // petite étoile à quatre branches, tracée comme au crayon
        ctx.globalAlpha = Math.min(1, al); ctx.strokeStyle = hsl(this.h[i], 88); ctx.lineWidth = 0.9; const r = s * 0.9, c = Math.cos(this.rot[i]) * r, sn = Math.sin(this.rot[i]) * r;
        ctx.beginPath(); ctx.moveTo(x - c, y - sn); ctx.lineTo(x + c, y + sn); ctx.moveTo(x + sn, y - c); ctx.lineTo(x - sn, y + c); ctx.stroke(); s *= 0.7;
      }
      if (kind === 2) { ctx.globalAlpha = Math.min(1, al); const sp = sprite(this.h[i]); ctx.save(); ctx.translate(x, y); ctx.rotate(this.rot[i]); ctx.drawImage(sp, -s * 1.6, -s * 0.7, s * 3.2, s * 1.4); ctx.restore(); continue; }
      ctx.globalAlpha = Math.min(1, al); ctx.drawImage(sprite(this.h[i]), x - s, y - s, s * 2, s * 2);
    }
    ctx.globalAlpha = 1;
  }
}

/** Gerbe douce. */
export function burst(P, x, y, { n = 30, speed = 60, hues = [40], life = 2, k = 0, s = 4, drag = 1.8, grav = -4, tur = 10, ring = false } = {}) {
  for (let i = 0; i < n; i++) { const a = ring ? (i / n) * TAU : rand(TAU); const v = ring ? speed * rand(0.9, 1.05) : speed * Math.sqrt(Math.random()) * rand(0.4, 1);
    P.add(x, y, Math.cos(a) * v, Math.sin(a) * v, { h: hues[i % hues.length] + rand(-8, 8), life: life * rand(0.7, 1.25), k, s: s * rand(0.7, 1.3), drag, grav, tur }); }
}

/** Ruban lumineux multicouche (repris d'AURA) : halo, cœur, fibres latérales qui respirent. */
export function ribbon(ctx, pts, { width = 2, alpha = 1, strands = 2, t = 0, hueOf, sat = SAT } = {}) {
  const n = pts.length; if (n < 3) return; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const mid = (i) => ({ x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 }); const CH = 6;
  for (let layer = 0; layer < 3; layer++) {
    const lw = layer === 0 ? width * 7 : layer === 1 ? width * 2.4 : width * 0.8; const la = layer === 0 ? 0.07 : layer === 1 ? 0.22 : 0.85; const l = layer === 2 ? 92 : layer === 1 ? 76 : 66;
    for (let i0 = 0; i0 < n - 1; i0 += CH) {
      const i1 = Math.min(n - 1, i0 + CH); const pm = pts[(i0 + i1) >> 1]; const f = ((pts[i0].f ?? 1) + (pts[i1].f ?? 1)) / 2; const a = la * alpha * f; if (a < 0.008) continue;
      ctx.globalAlpha = Math.min(1, a); ctx.strokeStyle = `hsl(${hueOf((i0 + i1) / 2 / n) | 0},${sat}%,${l}%)`; ctx.lineWidth = lw * (pm.w ?? 1);
      ctx.beginPath(); const s0 = i0 === 0 ? pts[0] : mid(i0 - 1); ctx.moveTo(s0.x, s0.y);
      for (let i = i0; i < i1; i++) { const m = i + 1 < n - 1 ? mid(i) : pts[n - 1]; ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y); } ctx.stroke();
    }
  }
  for (let s = 0; s < strands; s++) {
    const ph = s * 2.1 + t * (1.2 + s * 0.4); const amp = width * (2 + s * 1.3); ctx.lineWidth = 0.7; ctx.beginPath(); let started = false;
    for (let i = 1; i < n - 1; i++) {
      const p = pts[i]; const nx = -(pts[i + 1].y - pts[i - 1].y), ny = pts[i + 1].x - pts[i - 1].x; const nl = Math.hypot(nx, ny) || 1; const o = Math.sin(i * 0.25 + ph) * amp * Math.sin((i / n) * Math.PI);
      const x = p.x + (nx / nl) * o, y = p.y + (ny / nl) * o; if (!started) { ctx.moveTo(x, y); started = true; continue; } ctx.lineTo(x, y);
      if (i % 8 === 0 || i === n - 2) { ctx.globalAlpha = 0.4 * alpha * (p.f ?? 1); ctx.strokeStyle = `hsl(${(hueOf(i / n) + 25 * (s + 1)) | 0},${sat}%,84%)`; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); }
    }
  }
  ctx.globalAlpha = 1;
}

/**
 * Filament : une courbe vivante qui naît d'un point (la vapeur, la poitrine, une goutte), s'enroule autour d'un centre
 * et respire. Chaque filament garde sa phase, sa teinte, son rayon et sa vitesse : jamais deux identiques.
 */
export class Filament {
  constructor(o) { Object.assign(this, { x0: 0, y0: 0, cx: 0, cy: 0, r: 80, ry: 0.7, turns: 1.4, len: 60, h: 40, w: 1.6, born: 0, life: 9, ph: rand(TAU), spin: rand(0.35, 0.7) * (Math.random() < 0.5 ? -1 : 1), rise: rand(-0.3, 0.3), tilt: rand(-0.4, 0.4) }, o); this.pts = []; }
  alive(t) { return t - this.born < this.life; }
  build(t, breath = 0) {
    const age = t - this.born; const grow = clamp(age / 2.2, 0, 1); const fade = clamp((this.life - age) / 2.5, 0, 1); const n = this.len; const pts = this.pts; pts.length = 0;
    const ease = 1 - Math.pow(1 - grow, 3); const R = this.r * (1 + breath * 0.07);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1); // 0 = origine (vapeur), 1 = tête du filament qui tourne autour du centre
      const reach = u * ease; const a = this.ph + t * this.spin + reach * this.turns * TAU; const wob = noise2(i * 0.08 + this.ph, t * 0.3) * 14;
      const ox = this.cx + Math.cos(a) * (R + wob), oy = this.cy + Math.sin(a) * (R + wob) * this.ry + Math.cos(a) * R * this.tilt * 0.3 + (u - 0.5) * this.rise * 60;
      const k = clamp(reach * 2.2, 0, 1) ** 1.5; // près de l'origine, le filament monte encore comme une volute
      pts.push({ x: lerp(this.x0 + Math.sin(u * 9 + t * 1.3 + this.ph) * 6 * (1 - k), ox, k), y: lerp(this.y0 - u * 140, oy, k), f: fade * Math.sin(Math.min(1, u * 1.05) * Math.PI) ** 0.6 * (u < ease ? 1 : 0), w: 0.6 + Math.sin(u * Math.PI) * 0.8 });
    }
    return pts;
  }
}

/** Lumière de poitrine : un petit cœur de lumière qui respire, puis grandit avec les bonheurs vécus. */
export function chestLight(ctx, x, y, k, t, hues, breath = 0) {
  if (k <= 0.01) return; const p = 0.82 + 0.18 * Math.sin(t * 1.6) + breath * 0.12; const h = hues[0];
  glow(ctx, x, y, 70 * k * p, h, 0.22 * k); glow(ctx, x, y, 26 * k * p, hues[1 % hues.length], 0.5 * k); glow(ctx, x, y, 9 * Math.sqrt(k) * p, h, 0.95 * Math.min(1, k * 1.6));
}

// ---------- Éclats de bonheur en arc-en-ciel ----------
// Quand un petit bonheur se condense, des filaments aux couleurs du spectre s'enroulent autour de lui, puis se
// dissipent. Ils vivent ici (et non dans la scène) pour survivre aux changements de pas et au carnet qui s'ouvre.
export const FX = { list: [] };
export function rainbowBloom(P, x, y, t, { r = 70, n = 7, life = 6.5, rise = -10 } = {}) {
  for (let i = 0; i < n; i++) FX.list.push(new Filament({ x0: x + rand(-8, 8), y0: y + 24, cx: x, cy: y + rise, r: r * (0.62 + i * 0.09), ry: rand(0.5, 0.72), turns: rand(0.45, 0.8), len: 46, h: (i * 360) / n, born: t + i * 0.1, life: life + rand(-0.8, 0.8), w: rand(1, 1.5) }));
  const hues = [0, 30, 50, 120, 190, 230, 290]; burst(P, x, y, { n: 60, speed: 95, hues, life: 2.6, k: 3, s: 3.2, drag: 1.4, grav: -14, tur: 16 }); burst(P, x, y, { n: 18, speed: 50, hues, life: 3.4, k: 4, s: 5, drag: 1, grav: -10, tur: 8 });
}
export function drawFX(ctx, t) {
  FX.list = FX.list.filter((f) => f.alive(t)); if (!FX.list.length) return;
  for (const f of FX.list) { if (t < f.born) continue; ribbon(ctx, f.build(t, Math.sin(t * 1.5)), { width: f.w, alpha: 0.6, strands: 1, t, hueOf: (u) => (f.h + u * 140 + t * 35) % 360, sat: 86 }); }
}
/** Arc-en-ciel peint : bandes douces du rouge au violet (k : apparition, de 0 à 1). */
export function rainbowArc(ctx, cx, cy, R, k, w = 26) {
  if (k <= 0.01) return; const bands = [[0, 0.6], [28, 0.7], [52, 0.75], [120, 0.6], [195, 0.65], [235, 0.6], [280, 0.55]];
  ctx.lineCap = 'round'; bands.forEach(([h, a], i) => { ctx.globalAlpha = 0.16 * a * k; ctx.strokeStyle = `hsl(${h},85%,72%)`; ctx.lineWidth = w / bands.length * 1.6; ctx.beginPath(); ctx.arc(cx, cy, R - (i * w) / bands.length, Math.PI * (1.05 + (1 - k) * 0.45), Math.PI * (1.95 - (1 - k) * 0.45)); ctx.stroke(); });
  ctx.globalAlpha = 1;
}
