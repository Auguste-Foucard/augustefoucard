// Outils partagés : maths, couleurs, easing.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const irand = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const chance = (p) => Math.random() < p;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t) => clamp(t) ** 3;
export const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOutBack = (t) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
export const easeOutElastic = (t) => { t = clamp(t); if (t === 0 || t === 1) return t; return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1; };
/** Rapproche a de b, indépendamment du nombre d'images par seconde. */
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Couleurs : on manipule des tableaux [r, g, b] pour interpoler les palettes selon la corruption.
export function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const shade = (c, k) => (k >= 0 ? mix(c, [255, 255, 255], k) : mix(c, [0, 0, 0], -k));
/** Interpole une liste de couleurs (une par niveau) avec une position continue 0..n-1. */
export function ramp(list, x) { const i = clamp(Math.floor(x), 0, list.length - 2); return mix(list[i], list[i + 1], clamp(x - i)); }
/** Décale la teinte d'une couleur (degrés). */
export function hueShift(c, deg) {
  if (!deg) return c;
  const a = (deg * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  const m = [0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
    0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.140, 0.072 - cos * 0.072 - sin * 0.283,
    0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072];
  return [clamp(c[0] * m[0] + c[1] * m[1] + c[2] * m[2], 0, 255), clamp(c[0] * m[3] + c[1] * m[4] + c[2] * m[5], 0, 255), clamp(c[0] * m[6] + c[1] * m[7] + c[2] * m[8], 0, 255)];
}

// Bruit lissé 1D (mouvements organiques : respiration, hésitations, tremblements).
const P = new Float32Array(256); for (let i = 0; i < 256; i++) P[i] = Math.random() * 2 - 1;
export function noise(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(P[i & 255], P[(i + 1) & 255], u); }

/** Ressort amorti (squash & stretch, oreilles, rebonds). */
export class Spring {
  constructor(v = 0, k = 180, d = 12) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
  kick(f) { this.vel += f; }
  step(dt) { const a = (this.t - this.v) * this.k - this.vel * this.d; this.vel += a * dt; this.v += this.vel * dt; return this.v; }
}

/** Remplace {name}, {gift}… dans un texte. */
export const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
