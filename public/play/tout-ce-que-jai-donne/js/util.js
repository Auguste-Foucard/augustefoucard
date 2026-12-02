// Petits outils : interpolations, couleurs, bruit lisse.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t) => Math.pow(clamp(t), 3);
export const easeOutBack = (t, s = 1.7) => { t = clamp(t) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
export const easeOutElastic = (t) => { t = clamp(t); return t === 0 || t === 1 ? t : Math.pow(2, -9 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1; };
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const lighten = (c, k) => mixc(c, [255, 248, 236], k);
export const darken = (c, k) => mixc(c, [12, 12, 24], k);
export function grey(c, k) { if (!k) return c; const l = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return mixc(c, [l * 0.97, l, l * 1.06], k); }
export function seeded(s) { let x = s >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
const R = seeded(7);
const P = new Float32Array(1024); for (let i = 0; i < 1024; i++) P[i] = R();
// bruit lisse à une dimension (déterministe)
export function noise(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return P[i & 1023] * (1 - u) + P[(i + 1) & 1023] * u; }
export const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
