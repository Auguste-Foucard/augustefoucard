// Outils partagés : maths, couleurs, ressorts, tweens et séquences (anticipation → action → retombée).
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const chance = (p) => Math.random() < p;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const ease = {
  linear: (t) => t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; },
  elastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1),
  anticip: (t) => { const s = 1.4; return t * t * ((s + 1) * t - s); },
};
export function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const shade = (c, k) => (k >= 0 ? mix(c, [255, 255, 255], k) : mix(c, [0, 0, 0], -k));
export function ramp(list, x) { const i = clamp(Math.floor(x), 0, list.length - 2); return mix(list[i], list[i + 1], clamp(x - i)); }
const P = new Float32Array(256); for (let i = 0; i < 256; i++) P[i] = Math.random() * 2 - 1;
export function noise(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(P[i & 255], P[(i + 1) & 255], u); }
export const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

/** Ressort amorti : mouvement secondaire (oreilles, queue, squash). */
export class Spring {
  constructor(v = 0, k = 180, d = 12) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.d = d; }
  kick(f) { this.vel += f; }
  step(dt) { const a = (this.t - this.v) * this.k - this.vel * this.d; this.vel += a * dt; this.v += this.vel * dt; return this.v; }
}

/** Petit moteur de tweens et de séquences temporelles, mis à jour par la boucle principale. */
export class Tweens {
  constructor() { this.list = []; this.timers = []; }
  to(obj, key, to, dur, e = ease.out, delay = 0) {
    const tw = { obj, key, from: null, to, dur: Math.max(0.001, dur), e, t: -delay };
    this.list = this.list.filter((x) => !(x.obj === obj && x.key === key && x.t >= 0)); this.list.push(tw); return tw;
  }
  /** fn(k) appelée de 0 à 1 pendant dur secondes. */
  run(dur, fn, delay = 0, e = ease.linear) { const tw = { fn, dur: Math.max(0.001, dur), e, t: -delay }; this.list.push(tw); return tw; }
  at(delay, fn) { this.timers.push({ t: delay, fn }); }
  /** seq([[0, fn], [0.4, fn2], …]) : appelle chaque fonction à son instant. */
  seq(steps) { for (const [t, fn] of steps) this.at(t, fn); }
  update(dt) {
    for (const tw of this.list) {
      tw.t += dt; if (tw.t < 0) continue;
      const k = Math.min(1, tw.t / tw.dur); const v = tw.e(k);
      if (tw.fn) tw.fn(v, k); else { if (tw.from === null) tw.from = tw.obj[tw.key]; tw.obj[tw.key] = lerp(tw.from, tw.to, v); }
      if (k >= 1) tw.done = true;
    }
    this.list = this.list.filter((t) => !t.done);
    for (const tm of this.timers) { tm.t -= dt; if (tm.t <= 0 && !tm.done) { tm.done = true; try { tm.fn(); } catch (e) { console.error(e); } } }
    this.timers = this.timers.filter((t) => !t.done);
  }
  clear() { this.list = []; this.timers = []; }
}
export function fmt(n) {
  n = Math.floor(n); if (n < 10000) return n.toLocaleString('fr-FR');
  const u = ['', ' k', ' M', ' Md']; let i = 0; let v = n; while (v >= 1000 && i < u.length - 1) { v /= 1000; i++; }
  return v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0).replace('.', ',') + u[i];
}
