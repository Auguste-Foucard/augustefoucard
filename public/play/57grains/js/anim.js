/* --------------------------------------------------------------------------
   Moteur d'animation minimal : une seule boucle requestAnimationFrame,
   courbes d'accélération sur mesure, ressorts, séquences annulables.
   -------------------------------------------------------------------------- */

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outQuint: (t) => 1 - Math.pow(1 - t, 5),
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  outSine: (t) => Math.sin((t * Math.PI) / 2),
  inBack: (t) => 2.70158 * t * t * t - 1.70158 * t * t,
  outBack: (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2),
  outBackSoft: (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2),
  // rebond organique : dépasse, revient, se pose
  outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3.2)) + 1),
  // « poser » : léger dépassement amorti, idéal pour les apparitions
  settle: (t) => 1 - Math.exp(-6.5 * t) * Math.cos(7.5 * t),
};

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];

/* ---------- Boucle unique ---------- */
const tasks = new Set();
let last = 0;
let running = false;
export let time = 0;
function frame(now) {
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
  last = now;
  time += dt;
  for (const t of Array.from(tasks)) t(dt, time);
  if (tasks.size) requestAnimationFrame(frame);
  else {
    running = false;
    last = 0;
  }
}
/** Ajoute une fonction appelée à chaque image (dt en secondes). Renvoie la fonction de retrait. */
export function onFrame(fn) {
  tasks.add(fn);
  if (!running) {
    running = true;
    requestAnimationFrame(frame);
  }
  return () => tasks.delete(fn);
}
document.addEventListener('visibilitychange', () => {
  last = 0;
});

/* ---------- Ressort (follow-through, squash & stretch) ---------- */
export class Spring {
  constructor(value = 0, stiffness = 180, damping = 14) {
    this.x = value;
    this.v = 0;
    this.target = value;
    this.k = stiffness;
    this.d = damping;
  }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = -this.k * (this.x - this.target) - this.d * this.v;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v) {
    this.v += v;
  }
  set(v) {
    this.x = this.target = v;
    this.v = 0;
  }
}

/* ---------- Séquences annulables (intro, victoire) ---------- */
export class Seq {
  constructor() {
    this.done = false;
    this.pending = new Set();
  }
  /** Interpole de 0 à 1 sur dur secondes ; fn(t) reçoit la valeur après la courbe. */
  tween(dur, fn, e = ease.outCubic) {
    if (this.done || reduced.matches) {
      fn(1, 1);
      return Promise.resolve();
    }
    return new Promise((res) => {
      let t = 0;
      const job = { finish: null };
      const stop = onFrame((dt) => {
        t += dt;
        const k = Math.min(1, t / dur);
        fn(e(k), k);
        if (k >= 1) end();
      });
      const end = () => {
        stop();
        this.pending.delete(job);
        res();
      };
      job.finish = () => {
        fn(1, 1);
        end();
      };
      this.pending.add(job);
    });
  }
  wait(s) {
    if (this.done || reduced.matches) return Promise.resolve();
    return this.tween(s, () => {}, ease.linear);
  }
  /** Termine instantanément toutes les animations en cours et à venir. */
  skip() {
    this.done = true;
    for (const j of Array.from(this.pending)) j.finish();
  }
}

/** Petite animation autonome (hors séquence). */
export function tween(dur, fn, e = ease.outCubic) {
  return new Seq().tween(dur, fn, e);
}
export const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
