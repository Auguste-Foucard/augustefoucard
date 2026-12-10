// Petits outils mathématiques partagés.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
export const smooth = (t) => t * t * (3 - 2 * t);
export const easeOut = (t) => 1 - (1 - t) * (1 - t) * (1 - t);
export const easeIn = (t) => t * t * t;
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
export const easeOutElastic = (t) =>
  t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1;
/** Amortissement exponentiel indépendant du framerate. */
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dampAngle = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));
export const wrapAngle = (a) => {
  a = (a + Math.PI) % TAU;
  if (a < 0) a += TAU;
  return a - Math.PI;
};
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const sign = (v) => (v < 0 ? -1 : 1);
export const len2 = (x, z) => Math.sqrt(x * x + z * z);

/** Distance signée à un rectangle arrondi centré (négatif = à l'intérieur). */
export function sdRoundRect(x, z, hw, hd, r) {
  const qx = Math.abs(x) - hw + r;
  const qz = Math.abs(z) - hd + r;
  const ox = Math.max(qx, 0), oz = Math.max(qz, 0);
  return Math.sqrt(ox * ox + oz * oz) + Math.min(Math.max(qx, qz), 0) - r;
}
/** Gradient (normale sortante) du rectangle arrondi. */
export function sdRoundRectNormal(x, z, hw, hd, r) {
  const e = 0.01;
  const dx = sdRoundRect(x + e, z, hw, hd, r) - sdRoundRect(x - e, z, hw, hd, r);
  const dz = sdRoundRect(x, z + e, hw, hd, r) - sdRoundRect(x, z - e, hw, hd, r);
  const l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

/** Ressort amorti (pour mouvements secondaires et squash & stretch). */
export class Spring {
  constructor(k = 120, d = 12, v = 0) { this.k = k; this.d = d; this.x = v; this.v = 0; this.target = v; }
  step(dt) {
    const a = (this.target - this.x) * this.k - this.v * this.d;
    this.v += a * dt; this.x += this.v * dt;
    return this.x;
  }
  kick(v) { this.v += v; }
}

/** Petit générateur de bruit lisse 1D (somme de sinus) pour les animations ambiantes. */
export const wobble = (t, seed = 0) =>
  Math.sin(t * 1.3 + seed) * 0.5 + Math.sin(t * 2.17 + seed * 1.7) * 0.3 + Math.sin(t * 3.71 + seed * 2.3) * 0.2;

export function hexToRgb(hex) {
  const c = typeof hex === 'string' ? parseInt(hex.replace('#', ''), 16) : hex;
  return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
}
export function shade(hex, amt) {
  // amt > 0 éclaircit, < 0 assombrit
  const [r, g, b] = hexToRgb(hex);
  const f = (v) => clamp(Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt)), 0, 255);
  return (f(r) << 16) | (f(g) << 8) | f(b);
}
export const cssHex = (c) => '#' + (typeof c === 'number' ? c.toString(16).padStart(6, '0') : c.replace('#', ''));
