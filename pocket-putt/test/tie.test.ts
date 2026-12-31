import test from 'node:test';
import assert from 'node:assert/strict';
import { course, TARGETS } from '../src/shared/courses.ts';
import { params, statsOf } from '../src/shared/data.ts';
import { compile, simulate } from '../src/shared/physics.ts';

/** Balle de départ, aucune amélioration. */
const NEW = params(statsOf({ pow: 0, pre: 0 }, 'atlas', 1));
test('terrains de tie-break : du tout près au très loin, et la cible toujours à portée d’un débutant en un tir', () => {
  const far: number[] = []; for (const id of TARGETS) {
    const c = course(id), cc = compile(c), [tx, ty] = c.target!, [x, y] = c.start; assert.equal(c.id, id); assert.ok(c.tie); far.push(Math.hypot(tx - x, ty - y)); let best = 1e9;
    for (let a = 0; a < 360; a += 1.5) for (let p = 100; p <= 1000; p += 25) { const r = simulate(cc, x, y, { tick: 0, dx: Math.trunc(Math.cos(a / 57.2958) * p), dy: Math.trunc(Math.sin(a / 57.2958) * p), mods: 0 }, NEW); if (!r.water) best = Math.min(best, Math.hypot(r.x - tx, r.y - ty)); }
    assert.ok(best < 60, `${id} : au mieux à ${best}`);
  } assert.ok(TARGETS.length >= 18); assert.ok(Math.min(...far) < 230); assert.ok(Math.max(...far) > 600); assert.ok(far.filter((d) => d > 400).length >= 4);
});
