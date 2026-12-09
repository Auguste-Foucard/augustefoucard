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
  for (const f of FX.list) { if (f.draw) { f.draw(ctx, t); continue; } if (t < f.born) continue; ribbon(ctx, f.build(t, Math.sin(t * 1.5)), { width: f.w, alpha: 0.6, strands: 1, t, hueOf: (u) => (f.h + u * 140 + t * 35) % 360, sat: 86 }); }
}
/** Arc-en-ciel peint : bandes douces du rouge au violet (k : apparition, de 0 à 1). */
export function rainbowArc(ctx, cx, cy, R, k, w = 26) {
  if (k <= 0.01) return; const bands = [[0, 0.6], [28, 0.7], [52, 0.75], [120, 0.6], [195, 0.65], [235, 0.6], [280, 0.55]];
  ctx.lineCap = 'round'; bands.forEach(([h, a], i) => { ctx.globalAlpha = 0.16 * a * k; ctx.strokeStyle = `hsl(${h},85%,72%)`; ctx.lineWidth = w / bands.length * 1.6; ctx.beginPath(); ctx.arc(cx, cy, R - (i * w) / bands.length, Math.PI * (1.05 + (1 - k) * 0.45), Math.PI * (1.95 - (1 - k) * 0.45)); ctx.stroke(); });
  ctx.globalAlpha = 1;
}

// ---------- L'éclosion : la chorégraphie d'un petit bonheur ----------
// Pas d'orbites : une respiration. Anticipation (on inspire, la lumière se rassemble), montée (des tiges poussent
// depuis la poitrine), apogée (les fleurs s'ouvrent, la couleur se diffuse), retombée (pétales, étoiles), puis les
// lumières se rassemblent en une gommette qui sourit. Chaque bonheur a sa matière, ses couleurs et sa musique.
export const BLOOM = {
  soleil: { hues: [46, 32, 18, 54], petals: 7, shape: 'round', vines: 7, spread: 1.15, curl: 0.9, notes: [7, 9, 11, 14, 16, 18], kind: 'bell', extra: 'rays' },
  cafe: { hues: [34, 24, 44, 16], petals: 6, shape: 'star', vines: 6, spread: 0.8, curl: 1.8, notes: [2, 4, 7, 9, 11, 14], kind: 'piano', extra: 'steam' },
  pluie: { hues: [198, 184, 152, 214, 170], petals: 4, shape: 'drop', vines: 8, spread: 1.35, curl: 0.7, notes: [14, 11, 9, 7, 4, 2], kind: 'glass', extra: 'ripples' },
  chat: { hues: [346, 10, 26, 330], petals: 5, shape: 'heart', vines: 6, spread: 1.05, curl: 1.3, notes: [4, 7, 9, 11, 14, 16], kind: 'piano', extra: 'puffs' },
  flaque: { hues: [188, 172, 204, 150, 48], petals: 4, shape: 'drop', vines: 9, spread: 1.5, curl: 0.6, notes: [7, 9, 12, 14, 16, 19], kind: 'kalimba', extra: 'ripples' },
  chien: { hues: [92, 48, 70, 34], petals: 5, shape: 'round', vines: 7, spread: 1.2, curl: 1.1, notes: [4, 7, 9, 12, 14, 16], kind: 'keys', extra: 'puffs' },
  ami: { hues: [276, 300, 250, 330], petals: 6, shape: 'heart', vines: 7, spread: 1.1, curl: 1.4, notes: [2, 4, 7, 9, 12, 14], kind: 'piano', extra: 'puffs' },
  ciel: { hues: [228, 260, 200, 44, 300], petals: 5, shape: 'star', vines: 10, spread: 1.6, curl: 0.8, notes: [7, 11, 14, 16, 18, 21], kind: 'glass', extra: 'rays' },
  rire: { hues: [335, 290, 20, 48], petals: 6, shape: 'heart', vines: 8, spread: 1.2, curl: 1.5, notes: [4, 7, 9, 12, 14, 16], kind: 'piano', extra: 'puffs' },
  pousse: { hues: [118, 90, 150, 60], petals: 5, shape: 'round', vines: 9, spread: 1.0, curl: 1.2, notes: [2, 4, 7, 9, 11, 14], kind: 'kalimba', extra: 'ripples' },
  bulles: { hues: [170, 200, 290, 330, 48], petals: 4, shape: 'drop', vines: 8, spread: 1.5, curl: 0.7, notes: [9, 12, 14, 16, 19, 21], kind: 'glass', extra: 'ripples' },
  oranges: { hues: [30, 44, 16, 90], petals: 5, shape: 'round', vines: 7, spread: 1.1, curl: 1.0, notes: [4, 7, 9, 11, 14, 16], kind: 'keys', extra: 'puffs' },
  gateau: { hues: [2, 340, 44, 22], petals: 6, shape: 'heart', vines: 7, spread: 1.0, curl: 1.4, notes: [2, 4, 7, 9, 12, 14], kind: 'bell', extra: 'steam' },
  danse: { hues: [255, 300, 200, 44], petals: 6, shape: 'star', vines: 9, spread: 1.4, curl: 1.6, notes: [7, 9, 11, 14, 16, 18], kind: 'keys', extra: 'rays' },
  nuages: { hues: [212, 190, 240, 44], petals: 5, shape: 'round', vines: 8, spread: 1.5, curl: 0.8, notes: [9, 11, 14, 16, 18, 21], kind: 'glass', extra: 'puffs' },
  couchant: { hues: [312, 20, 44, 260, 340], petals: 6, shape: 'star', vines: 10, spread: 1.5, curl: 0.9, notes: [2, 7, 9, 11, 14, 18], kind: 'bell', extra: 'rays' },
};
const backOut = (u) => { u = clamp(u, 0, 1); const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const BT = { rise: 1.3, peak: 3.0, fade: 3.8, gather: 6.0, sticker: 6.9, end: 8.6 };
export class Bloom {
  constructor(P, x, y, t, id, { scale = 1, to, audio, sticker = true, flowers = true } = {}) {
    const S = BLOOM[id] || BLOOM.soleil; Object.assign(this, { P, x, y, born: t, S, scale, to: to || { x, y: y - 96 * scale }, sticker, last: t, popped: new Set(), audio });
    this.vines = []; const n = flowers === false ? 0 : S.vines; /* flowers: false : de la lumière seulement, pas de fleurs */
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + ((i / (n - 1)) - 0.5) * 2 * S.spread + rand(-0.12, 0.12); const L = rand(64, 118) * scale; const c = rand(0.6, 1.2) * S.curl * (i < n / 2 ? -1 : 1); const ph = rand(TAU);
      const pts = []; let px = x, py = y, a = a0; const N = 30;
      for (let j = 0; j <= N; j++) { const u = j / N; pts.push([px, py]); a = a0 + c * u ** 1.4 + 0.22 * Math.sin(u * 6 + ph); px += Math.cos(a) * (L / N); py += Math.sin(a) * (L / N); }
      const t0 = BT.rise + i * 0.1 + rand(0, 0.15); const dur = rand(1.3, 1.7);
      this.vines.push({ pts, t0, dur, h: S.hues[i % S.hues.length], leaves: [rand(0.3, 0.42), rand(0.55, 0.7)], side: Math.random() < 0.5 ? 1 : -1, fs: rand(0.8, 1.15) * scale, spin: rand(TAU), note: S.notes[i % S.notes.length] });
    }
    if (audio) { // la partition, calée sur la chorégraphie
      audio.hiss({ type: 'lowpass', f: 300, f2: 1500, q: 0.7, a: 0.05, atk: 1.1, dec: 0.5, dur: 1.4 }); // on inspire
      this.vines.forEach((v, i) => audio.note(v.note, { kind: S.kind, vel: 0.12 + i * 0.012, delay: v.t0, pan: (v.pts[30][0] - x) / 160 }));
      audio.swell(1, 5);
    }
  }
  alive(t) { return t - this.born < (this.sticker ? BT.end : BT.gather + 1.6); }
  pt(v, u) { const N = v.pts.length - 1; const f = clamp(u, 0, 1) * N; const i = Math.min(N - 1, f | 0); const k = f - i; const a = v.pts[i], b = v.pts[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])]; }
  spawn(t, dt) {
    const e = t - this.born, P = this.P, S = this.S, x = this.x, y = this.y, sc = this.scale;
    if (e < BT.rise) { const n = dt * 60; for (let i = 0; i < n; i++) { const a = rand(TAU), r = rand(70, 140) * sc; P.add(x + Math.cos(a) * r, y + Math.sin(a) * r, -Math.cos(a) * r * 0.9, -Math.sin(a) * r * 0.9, { h: S.hues[i % S.hues.length], life: 1, k: 0, s: rand(2, 3.6), drag: 0.6, grav: 0, tur: 4 }); } } // la lumière se rassemble
    for (const v of this.vines) { const tip = v.t0 + v.dur; if (e >= tip && !this.popped.has(v)) { this.popped.add(v); const [px, py] = this.pt(v, 1);
      burst(P, px, py, { n: 10, speed: 40, hues: [v.h, v.h + 20], life: 1.6, k: 4, s: 3.5, drag: 1.6, grav: -6, tur: 6 }); } }
    if (e >= BT.peak && !this.peaked) { this.peaked = true; burst(P, x, y - 30 * sc, { n: 26, speed: 120, hues: S.hues, life: 2.8, k: 4, s: 4, drag: 1.4, grav: -4, tur: 10 });
      if (this.audio) { this.audio.arp([7, 11, 14, 18, 21].map((d) => d + (S.notes[1] % 2)), { kind: S.kind === 'glass' ? 'glass' : 'bell', vel: 0.22, gap: 0.07 }); this.audio.note(0, { kind: 'piano', vel: 0.25, dur: 2.5 }); } }
    if (this.vines.length && e > BT.peak && e < BT.gather) { const n = dt * 14; for (let i = 0; i < n; i++) { const v = this.vines[(Math.random() * this.vines.length) | 0]; const [px, py] = this.pt(v, 1); // pétales qui se détachent
      P.add(px + rand(-6, 6), py + rand(-6, 6), rand(-14, 14), rand(-10, 4), { h: v.h + rand(-10, 10), life: rand(2.4, 3.6), k: S.extra === 'puffs' ? 0 : 2, s: rand(3, 5) * sc, drag: 1.2, grav: S.extra === 'steam' ? -14 : 16, tur: 18 }); } }
    if (!this.sticker) return;
    if (e > BT.gather && e < BT.sticker + 0.3) { const n = dt * 70; for (let i = 0; i < n; i++) { const a = rand(TAU), r = rand(40, 170) * sc; const sx = this.to.x + Math.cos(a) * r, sy = this.to.y + Math.sin(a) * r * 0.8; // tout converge
      P.add(sx, sy, (this.to.x - sx) * 1.6, (this.to.y - sy) * 1.6, { h: S.hues[i % S.hues.length], life: 0.62, k: 0, s: rand(2, 3.5), drag: 0, grav: 0, tur: 0 }); } }
    if (e >= BT.sticker && !this.stuck) { this.stuck = true; burst(P, this.to.x, this.to.y, { n: 30, speed: 90, hues: S.hues, life: 1.4, k: 1, s: 3, drag: 2.2, grav: 0, tur: 4, ring: true }); if (this.audio) { this.audio.thock(260, 0.12); this.audio.note(14, { kind: 'glass', vel: 0.3 }); } }
  }
  petal(ctx, shape, r, w) {
    ctx.beginPath();
    if (shape === 'round') ctx.ellipse(r * 0.55, 0, r * 0.55, w, 0, 0, TAU);
    else if (shape === 'star') { ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * 0.5, -w * 0.9, r, 0); ctx.quadraticCurveTo(r * 0.5, w * 0.9, 0, 0); }
    else if (shape === 'drop') { ctx.moveTo(0, 0); ctx.quadraticCurveTo(r * 0.3, -w * 1.3, r * 0.75, -w * 0.5); ctx.arc(r * 0.72, 0, w * 0.55, -Math.PI / 2, Math.PI / 2); ctx.quadraticCurveTo(r * 0.3, w * 1.3, 0, 0); }
    else { ctx.moveTo(0, 0); ctx.bezierCurveTo(r * 0.3, -w * 1.6, r * 1.05, -w * 1.3, r * 0.85, 0); ctx.bezierCurveTo(r * 1.05, w * 1.3, r * 0.3, w * 1.6, 0, 0); }
    ctx.fill();
  }
  draw(ctx, t) {
    const dt = clamp(t - this.last, 0, 0.05); this.last = t; this.spawn(t, dt);
    const e = t - this.born, S = this.S, x = this.x, y = this.y, sc = this.scale; const br = Math.sin(e * 1.6); // la respiration
    const fadeV = 1 - sm(BT.fade + 1.2, BT.gather + 1.4, e);
    // anticipation puis cœur de lumière
    const core = sm(0, BT.rise, e) * (1 - sm(BT.fade, BT.gather + 1.5, e) * 0.8);
    glow(ctx, x, y, (38 + 22 * sm(BT.rise, BT.peak, e) + br * 4) * sc, S.hues[0], 0.32 * core); glow(ctx, x, y, 12 * sc * (1 + br * 0.1), S.hues[1], 0.7 * core);
    // la couleur se diffuse : une onde douce qui s'élargit et laisse la pièce un peu plus colorée
    const wv = sm(BT.peak - 0.2, BT.peak + 2.4, e); if (wv > 0 && wv < 1) S.hues.forEach((h, i) => glow(ctx, x + Math.cos(i * 2.1) * 30 * wv, y - 20 - Math.sin(i * 2.1) * 30 * wv, (60 + 300 * wv) * sc, h, 0.11 * Math.sin(wv * Math.PI)));
    // signatures
    const pk = sm(BT.peak - 0.3, BT.peak + 0.4, e) * (1 - sm(BT.fade, BT.gather, e));
    if (pk > 0.01) {
      if (S.extra === 'rays') { ctx.lineCap = 'round'; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + e * 0.15; const r0 = 30 * sc, r1 = (80 + 40 * Math.sin(i * 3 + e * 2)) * sc * pk; ctx.globalAlpha = 0.28 * pk; ctx.strokeStyle = hsl(S.hues[i % 2], 86); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y - 20 + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * (r0 + r1), y - 20 + Math.sin(a) * (r0 + r1)); ctx.stroke(); } }
      if (S.extra === 'ripples') { for (let i = 0; i < 3; i++) { const u = ((e - BT.peak + 0.3) * 0.6 + i / 3) % 1; ctx.globalAlpha = 0.4 * pk * (1 - u); ctx.strokeStyle = hsl(S.hues[i], 86); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y + 10, (20 + 150 * u) * sc, (8 + 50 * u) * sc, 0, 0, TAU); ctx.stroke(); } }
      if (S.extra === 'steam') { ctx.lineCap = 'round'; for (let i = 0; i < 5; i++) { ctx.globalAlpha = 0.3 * pk; ctx.strokeStyle = hsl(S.hues[i % S.hues.length], 84); ctx.lineWidth = 1.6; ctx.beginPath(); for (let j = 0; j <= 20; j++) { const u = j / 20; const px = x + (i - 2) * 22 * sc + Math.sin(u * 7 + e * 2.4 + i) * 10 * u; const py = y - 30 * sc - u * 150 * sc * pk; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); } }
      if (S.extra === 'puffs') for (let i = 0; i < 7; i++) { const u = ((e * 0.3 + i / 7) % 1); glow(ctx, x + Math.sin(i * 2.4 + e) * 70 * sc, y - 20 - u * 130 * sc, (18 + 10 * Math.sin(i)) * sc, S.hues[i % S.hues.length], 0.25 * pk * Math.sin(u * Math.PI)); }
    }
    // les tiges, les feuilles, les fleurs
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const v of this.vines) {
      const g = easeO((e - v.t0) / v.dur); if (g <= 0) continue; const tail = sm(BT.fade + 0.6, BT.gather + 1.2, e); // la tige s'efface de la base vers la pointe
      const N = v.pts.length - 1; const i1 = Math.max(1, Math.round(g * N)), i0 = Math.min(i1 - 1, Math.round(tail * N));
      for (const [lw, al, l] of [[5 * sc, 0.12, 70], [1.6 * sc * (1 + br * 0.12), 0.75, 86]]) {
        ctx.globalAlpha = al * fadeV; ctx.strokeStyle = hsl(v.h, l); ctx.lineWidth = lw; ctx.beginPath(); for (let j = i0; j <= i1; j++) { const p = v.pts[j]; j === i0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]); } ctx.stroke(); }
      for (const lu of v.leaves) { const lk = sm(lu, lu + 0.15, g) * (1 - sm(lu - 0.1, lu + 0.1, tail)); if (lk <= 0) continue; const [lx, ly, la] = this.pt(v, lu); const sd = v.side * (lu > 0.5 ? -1 : 1);
        ctx.save(); ctx.translate(lx, ly); ctx.rotate(la + sd * 1.0); ctx.globalAlpha = 0.55 * lk * fadeV; ctx.fillStyle = hsl(S.extra === 'ripples' ? 150 : v.h + 40, 78); this.petal(ctx, 'round', 13 * sc * lk, 4.2 * sc * lk); ctx.restore(); }
      const fk = backOut((e - v.t0 - v.dur + 0.1) / 0.55) * (1 - sm(BT.gather - 0.4, BT.gather + 0.8, e)); if (fk > 0.01) {
        const [fx, fy] = this.pt(v, g); const r = 12 * v.fs * fk * (1 + br * 0.06); glow(ctx, fx, fy, r * 2.2, v.h, 0.22 * fk);
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(v.spin + e * 0.25); ctx.globalAlpha = 0.36 * Math.min(1, fk); ctx.fillStyle = hsl(v.h, 74);
        for (let k = 0; k < S.petals; k++) { ctx.rotate(TAU / S.petals); this.petal(ctx, S.shape, r, r * 0.34); }
        ctx.restore(); glow(ctx, fx, fy, r * 0.55, v.h + 20, 0.7 * Math.min(1, fk)); }
    }
    // la gommette qui sourit
    const st = this.sticker ? backOut((e - BT.sticker) / 0.5) * (1 - sm(BT.end - 0.5, BT.end, e)) : 0; if (st > 0.01) {
      const { x: sx, y: sy } = this.to; const R = 24 * sc * st * (1 + br * 0.03); glow(ctx, sx, sy, R * 3, S.hues[0], 0.4 * st);
      ctx.globalAlpha = 0.55 * Math.min(1, st); ctx.fillStyle = hsl(S.hues[0], 74); ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.9 * Math.min(1, st); ctx.strokeStyle = 'hsl(40,60%,94%)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(sx, sy, R, 0, TAU);
      ctx.moveTo(sx - R * 0.48, sy - R * 0.12); ctx.quadraticCurveTo(sx - R * 0.33, sy - R * 0.32, sx - R * 0.18, sy - R * 0.12); ctx.moveTo(sx + R * 0.18, sy - R * 0.12); ctx.quadraticCurveTo(sx + R * 0.33, sy - R * 0.32, sx + R * 0.48, sy - R * 0.12);
      ctx.moveTo(sx - R * 0.34, sy + R * 0.2); ctx.quadraticCurveTo(sx, sy + R * 0.55, sx + R * 0.34, sy + R * 0.2); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
const easeO = (u) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

// ---------- Atmosphère : poussière dans la lumière, reflets au sol ----------
/** Poussière qui flotte dans un rayon : des grains minuscules qui dérivent, scintillent quand ils traversent la lumière.
 *  zone : polygone [x0,y0,x1,y1,…] (le rayon) ; hue : teinte de la lumière. */
export class Motes {
  constructor(poly, n = 46, o = {}) {
    this.poly = poly; this.hue = o.hue ?? 42; this.a = o.a ?? 1; this.size = o.size ?? 1.35; this.p = [];
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < poly.length; i += 2) { x0 = Math.min(x0, poly[i]); x1 = Math.max(x1, poly[i]); y0 = Math.min(y0, poly[i + 1]); y1 = Math.max(y1, poly[i + 1]); }
    this.box = [x0, y0, x1, y1]; for (let i = 0; i < n; i++) this.p.push({ x: rand(x0, x1), y: rand(y0, y1), z: rand(0.35, 1), ph: rand(TAU), sp: rand(0.4, 1.2) });
  }
  inside(x, y) { const P = this.poly; let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { if ((P[i + 1] > y) !== (P[j + 1] > y) && x < ((P[j] - P[i]) * (y - P[i + 1])) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; } return c; }
  draw(ctx, t, dt, k = 1) {
    const [x0, y0, x1, y1] = this.box; const A = this.a * k; if (A < 0.01) return;
    for (const m of this.p) {
      const a = noise2(m.x * 0.02 + t * 0.05, m.y * 0.02) * TAU * 2; m.x += (Math.cos(a) * 4 + 1.2) * m.sp * dt * m.z; m.y += (Math.sin(a) * 3 + 0.8) * m.sp * dt * m.z;
      if (m.x > x1) m.x = x0; if (m.x < x0) m.x = x1; if (m.y > y1) m.y = y0; if (m.y < y0) m.y = y1;
      if (!this.inside(m.x, m.y)) continue; const tw = 0.55 + 0.45 * Math.sin(t * (1.3 + m.sp) + m.ph);
      glow(ctx, m.x, m.y, (2.2 + m.z * 2.6) * this.size, this.hue, A * 0.55 * tw * m.z);
    }
  }
}
/** Reflet d'une source de lumière sur le sol ciré : une traînée verticale douce sous la ligne du sol. */
export function reflect(ctx, x, fy, w, len, a, h = 42) {
  if (a <= 0.004) return; ctx.save(); ctx.translate(x, fy); ctx.scale(w / len, 1); glow(ctx, 0, len * 0.42, len * 0.5, h, a); glow(ctx, 0, len * 0.12, len * 0.22, h, a * 0.8); ctx.restore();
}
/** Faisceaux de lumière (rayons volumétriques) : des bandes fines qui ondulent doucement dans le rayon d'une fenêtre.
 *  top = [xa, ya, xb, yb] (bord haut), bot = [xc, yc, xd, yd] (bord bas). */
export function shafts(ctx, top, bot, h, a, t, n = 7, seed = 1) {
  if (a <= 0.004) return; ctx.globalAlpha = 1;
  for (let i = 0; i < n; i++) {
    const c = (i + 0.5) / n + noise2(i * 3.1 + seed, t * 0.07) * 0.06; const w = (0.35 + 0.65 * Math.abs(noise2(i * 1.7 + seed, 4.2))) * 0.6 / n; const k = Math.max(0, 0.35 + 0.65 * noise2(i * 2.3 + seed, t * 0.18));
    const u0 = clamp(c - w, 0, 1), u1 = clamp(c + w, 0, 1); const P = (u, e) => [lerp(e[0], e[2], u), lerp(e[1], e[3], u)];
    const A = P(u0, top), B = P(u1, top), C = P(u1, bot), D = P(u0, bot); const g = ctx.createLinearGradient(0, (A[1] + B[1]) / 2, 0, (C[1] + D[1]) / 2);
    g.addColorStop(0, `hsla(${h},85%,78%,${a * k})`); g.addColorStop(0.55, `hsla(${h},80%,70%,${a * k * 0.45})`); g.addColorStop(1, `hsla(${h},80%,62%,0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.lineTo(D[0], D[1]); ctx.closePath(); ctx.fill();
  }
}
