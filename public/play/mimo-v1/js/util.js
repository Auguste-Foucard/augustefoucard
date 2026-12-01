// Outils partagés : maths, ressorts, petites animations programmées.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const chance = (p) => Math.random() < p;
/** Amortissement exponentiel indépendant de la cadence d'images. */
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const fmt = (n) => Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ');

/** Ressort amorti (rebonds secondaires : oreilles, écrasement, vibrations). */
export class Spring {
  constructor(t = 0, k = 120, d = 10) { this.v = t; this.t = t; this.vel = 0; this.k = k; this.d = d; }
  kick(f) { this.vel += f; }
  step(dt) { const n = dt > 0.02 ? 2 : 1; const h = dt / n; for (let i = 0; i < n; i++) { this.vel += (-this.k * (this.v - this.t) - this.d * this.vel) * h; this.v += this.vel * h; } if (!Number.isFinite(this.v + this.vel)) { this.v = this.t; this.vel = 0; } return this.v; }
}

/** Minuteries et interpolations : at(sec, fn), run(sec, fn(k)). */
export class Tweens {
  constructor() { this.list = []; }
  at(sec, fn) { this.list.push({ t: sec, fn, run: false }); }
  run(sec, fn, done) { this.list.push({ t: 0, d: sec, fn, done, run: true, e: 0 }); }
  clear() { this.list = []; }
  update(dt) {
    const cur = this.list; this.list = []; const keep = []; // ce qui est ajouté pendant les rappels va dans la nouvelle liste
    for (const w of cur) {
      if (w.run) { w.e += dt; try { w.fn(clamp(w.e / w.d)); } catch (e) { console.error(e); } if (w.e < w.d) keep.push(w); else if (w.done) try { w.done(); } catch (e) { console.error(e); } }
      else { w.t -= dt; if (w.t <= 0) { try { w.fn(); } catch (e) { console.error(e); } } else keep.push(w); }
    }
    this.list = keep.concat(this.list);
  }
}
