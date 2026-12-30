/** Zone de départ : un rectangle propre à chaque parcours. On y pose sa balle où l'on veut avant son premier tir. */
import type { Course, V } from './course.ts';
import { BALL_R, compile, segDist2, surfaceAt } from './physics.ts';

export type Zone = readonly [number, number, number, number];
/** Parcours sans zone déclarée (événement envoyé au serveur) : une bande autour du départ. */
export const teesOf = (c: Course): Zone[] => [c.tee ?? [c.start[0] - 60, c.start[1] - 22, 120, 44], ...(c.tee2 ? [c.tee2] : [])];
/** Un endroit où une balle tient : ni dans un mur, ni sur un portail, ni dans l'eau. */
export function teeFree(c: Course, x: number, y: number): boolean {
  for (const s of compile(c).caps) if (segDist2(x, y, s) < (s.r + BALL_R + 0.6) ** 2) return false;
  for (const p of c.pads ?? []) if ((x - p.a[0]) ** 2 + (y - p.a[1]) ** 2 < ((p.r ?? 17) + BALL_R) ** 2) return false;
  for (const p of c.portals ?? []) for (const q of [p.a, p.b]) if ((x - q[0]) ** 2 + (y - q[1]) ** 2 < ((p.r ?? 13) + BALL_R) ** 2) return false;
  return surfaceAt(c, x, y) !== 'water';
}
type Spots = readonly (readonly [number, number])[];
/** Le doigt (ou la balle) est-il dans la zone, à `m` unités près ? */
export const inTee = (c: Course, x: number, y: number, m = 0) => teesOf(c).some(([a, b, w, h]) => x >= a - m && y >= b - m && x <= a + w + m && y <= b + h + m);
/** La balle peut-elle être posée ici ? `others` : balles déjà sur le terrain. */
export const teeOk = (c: Course, x: number, y: number, others: Spots = []): boolean => inTee(c, x, y) && teeFree(c, x, y) && others.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 >= (2 * BALL_R + 1) ** 2);
/** Position permise la plus proche, en coordonnées entières : le doigt peut sortir de la zone, jamais la balle. */
export function teeClamp(c: Course, x: number, y: number, others: Spots = []): V {
  const zones = teesOf(c).map(([a, b, w, h]) => { const X = Math.ceil(a), Y = Math.ceil(b), x1 = Math.floor(a + w), y1 = Math.floor(b + h), p: V = [Math.max(X, Math.min(x1, Math.round(x))), Math.max(Y, Math.min(y1, Math.round(y)))]; return { X, Y, x1, y1, p, d: (p[0] - x) ** 2 + (p[1] - y) ** 2 }; }).sort((a, b) => a.d - b.d);
  const p = zones[0].p; if (teeOk(c, p[0], p[1], others)) return p;
  let best: V = [Math.round(c.start[0]), Math.round(c.start[1])], bd = Infinity;
  for (const { X, Y, x1, y1 } of zones) for (let i = X; i <= x1; i += 2) for (let j = Y; j <= y1; j += 2) { const d = (i - p[0]) ** 2 + (j - p[1]) ** 2; if (d < bd && teeOk(c, i, j, others)) { bd = d; best = [i, j]; } }
  return best;
}
/** Positions qu'un adversaire virtuel compare : le départ, puis des points bien répartis dans la zone. */
export function teeSpots(c: Course, n: number, rnd: () => number, others: Spots = []): V[] {
  const out: V[] = [teeClamp(c, c.start[0], c.start[1], others)], z = teesOf(c), u = rnd(), v = rnd();
  for (let i = 1; i < n; i++) { const [a, b, w, h] = z[i % z.length], q = teeClamp(c, a + w * ((u + i * 0.754878) % 1), b + h * ((v + i * 0.56984) % 1), others); if (out.every((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 9)) out.push(q); }
  return out;
}
