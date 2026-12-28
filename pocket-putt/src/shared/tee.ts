/** Zone de départ : un petit cercle autour du point de départ, coupé par les bordures et les obstacles. On y pose sa balle où l'on veut. */
import type { Course, V } from './course.ts';
import { BALL_R, compile, segDist2, surfaceAt } from './physics.ts';

export const TEE_R = 40;
const N = 72, edges = new WeakMap<Course, number[]>();
/** Un endroit où une balle tient : ni dans un mur, ni sur un portail, ni dans l'eau. */
function free(c: Course, x: number, y: number): boolean {
  for (const s of compile(c).caps) if (segDist2(x, y, s) < (s.r + BALL_R + 0.6) ** 2) return false;
  for (const p of c.portals ?? []) for (const q of [p.a, p.b]) if ((x - q[0]) ** 2 + (y - q[1]) ** 2 < ((p.r ?? 13) + BALL_R) ** 2) return false;
  return surfaceAt(c, x, y) !== 'water';
}
/** Rayon autorisé dans chaque direction : on avance depuis le départ jusqu'au premier obstacle. */
export function teeEdge(c: Course): number[] {
  let e = edges.get(c); if (e) return e;
  e = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; let r = 0; while (r + 1 <= TEE_R && free(c, c.start[0] + Math.cos(a) * (r + 1), c.start[1] + Math.sin(a) * (r + 1))) r++; return r; });
  edges.set(c, e); return e;
}
const reach = (c: Course, x: number, y: number) => { const e = teeEdge(c), u = ((Math.atan2(y - c.start[1], x - c.start[0]) / (Math.PI * 2) + 1) % 1) * N, i = Math.floor(u) % N; return Math.min(e[i], e[(i + 1) % N]); };
type Spots = readonly (readonly [number, number])[];
/** La balle peut-elle être posée ici ? `others` : balles déjà sur le terrain. */
export function teeOk(c: Course, x: number, y: number, others: Spots = []): boolean {
  return Math.hypot(x - c.start[0], y - c.start[1]) <= reach(c, x, y) + 1.2 && others.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 >= (2 * BALL_R + 1) ** 2);
}
/** Position permise la plus proche, en coordonnées entières : le doigt peut sortir de la zone, jamais la balle. */
export function teeClamp(c: Course, x: number, y: number, others: Spots = []): V {
  let dx = x - c.start[0], dy = y - c.start[1]; const l = Math.hypot(dx, dy), m = reach(c, x, y); if (l > m) { dx *= m / l; dy *= m / l; }
  const p: V = [Math.round(c.start[0] + dx), Math.round(c.start[1] + dy)]; if (teeOk(c, p[0], p[1], others)) return p;
  let best: V = [Math.round(c.start[0]), Math.round(c.start[1])], bd = Infinity;
  for (let i = -TEE_R; i <= TEE_R; i += 2) for (let j = -TEE_R; j <= TEE_R; j += 2) { const q: V = [Math.round(c.start[0]) + i, Math.round(c.start[1]) + j], d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < bd && teeOk(c, q[0], q[1], others)) { bd = d; best = q; } }
  return best;
}
/** Positions qu'un adversaire virtuel compare : le départ, puis des points répartis dans la zone. */
export function teeSpots(c: Course, n: number, rnd: () => number, others: Spots = []): V[] {
  const out: V[] = [teeClamp(c, c.start[0], c.start[1], others)], o = rnd();
  for (let i = 1; i < n; i++) { const a = (o + i * 0.381966) * Math.PI * 2, r = TEE_R * (i % 2 ? 0.95 : 0.6), q = teeClamp(c, c.start[0] + Math.cos(a) * r, c.start[1] + Math.sin(a) * r, others); if (out.every((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 9)) out.push(q); }
  return out;
}
