// Une balle ne gagne jamais d'élan toute seule : hors choc, flèches, pente, vent, obstacle ou portail, sa vitesse ne fait que baisser. Changer de sol (pont, sable, glace) ne la relance pas. Les frôlements de mur à moins de 25 px/s, invisibles, sont ignorés.
import test from 'node:test'; import assert from 'node:assert/strict';
import { EVERY, course } from '../src/shared/courses.ts'; import { compile, simulate, type Params } from '../src/shared/physics.ts'; import { inShape } from '../src/shared/course.ts'; import { params } from '../src/shared/data.ts';
test('aucune réaccélération sans cause, sur tous les terrains', () => {
  const P: Params = params({ pow: 100, pre: 110 } as never), mal: string[] = []; let tirs = 0, pas = 0;
  for (const b of EVERY) { const c = course(b.id), cc = compile(c); for (let k = 0; k < 24; k++) {
    const a = (k / 24) * 6.2832 + 0.07, p = 260 + ((k * 313) % 740), r = simulate(cc, c.start[0], c.start[1], { tick: 0, dx: Math.trunc(Math.cos(a) * p), dy: Math.trunc(Math.sin(a) * p), mods: 0 }, P, { record: true }); tirs++; const q = r.path, n = q.length / 2, v = (i: number) => Math.hypot(q[i * 2] - q[i * 2 - 2], q[i * 2 + 1] - q[i * 2 - 1]) * 120;
    for (let i = 3; i < n - 1; i++) { const x = q[i * 2], y = q[i * 2 + 1]; if (v(i) - v(i - 1) < 2 || v(i) < 25) { pas++; continue; } if (r.events.some((e) => Math.abs(e.t - i) <= 3)) continue; if (c.forces?.some((f) => [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]].some(([X, Y]) => inShape(f, x + X, y + Y)))) continue; if (c.movers?.length) continue; const h = [c.hole, ...(c.hole2 ? [c.hole2] : [])]; if (h.some((z) => Math.hypot(z[0] - x, z[1] - y) < 26)) continue; mal.push(`${c.id} tir ${k} tick ${i} : ${v(i - 1).toFixed(0)} → ${v(i).toFixed(0)} en ${x.toFixed(0)},${y.toFixed(0)}`); break; }
  } }
  console.log(tirs, 'tirs,', pas, 'pas vérifiés,', mal.length, 'anomalies', mal.slice(0, 12)); assert.deepEqual(mal, []);
});
