/** Une partie jouée par un adversaire virtuel, avec la vraie physique et la vraie dispersion. Lancé seul (`node test/partie.ts 1600`), mesure un classement sur tous les parcours. */
import { COURSES, course } from '../src/shared/courses.ts';
import { compile, simulate, spread, HZ } from '../src/shared/physics.ts';
import { RIVALS } from '../src/shared/rivals.ts';
import { params, passives, STANDARD, statsOf } from '../src/shared/data.ts';
import { think } from '../src/shared/ai.ts';

export const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Dispersion au départ du tir, comme le fait le serveur. */
export const scatter = (s: { tick: number; dx: number; dy: number; mods: number }, P: typeof STANDARD, r: () => number) => { const a = (r() + r() - 1) * spread(P, Math.hypot(s.dx, s.dy) / 1000), c = Math.cos(a), n = Math.sin(a); return { ...s, dx: Math.trunc(s.dx * c - s.dy * n), dy: Math.trunc(s.dx * n + s.dy * c) }; };
/** Caractéristiques des vrais adversaires virtuels de ce niveau. */
export const own = (r: number, k: number) => { const q = RIVALS.map((x) => ({ x, d: Math.abs(x.r - r) })).sort((a, b) => a.d - b.d)[k].x; return params(statsOf(q.up, q.ball, q.blvl), passives(q.ball, q.blvl)); };
export function play(id: string, rating: number, seed: number, profile = 0) {
  const c = course(id), cc = compile(c), r = rng(seed), P = own(rating, profile);
  let x = c.start[0], y = c.start[1], from = 0, shots = 0, water = 0, wet = 0;
  while (from < c.limit * HZ && shots < 40) {
    const g = think({ c, x, y, from, P, wet, cfg: { diff: 1, profile, r: rating }, mods: 0, behind: false }, r);
    let s = g.next(); while (!s.done) s = g.next();
    const res = simulate(cc, x, y, scatter(s.value.shot, P, r), P);
    shots++; wet = res.water ? wet + 1 : 0; if (res.water) water++;
    x = res.x; y = res.y; from = res.end;
    if (res.holed) return { t: from / HZ, shots, water };
  }
  return { t: Infinity, shots, water };
}
/** Chaque parcours a ses propres tirages au sort : avec les mêmes partout, une seule série chanceuse fausserait toute la moyenne. */
if (process.argv[1]?.endsWith('partie.ts')) {
  const r = Number(process.argv[2]), N = Number(process.env.N ?? 8), out: [string, number, number, number][] = [];
  COURSES.forEach((c, k) => { let sh = 0, dnf = 0, one = 0; for (let i = 0; i < N; i++) { const p = play(c.id, r, (k * 1009 + i * 31 + r) * 7919, i % 5); if (p.t === Infinity) dnf++; sh += p.shots; if (p.shots === 1) one++; } out.push([c.id, sh / N, dnf, one]); });
  console.log(JSON.stringify(out));
}
