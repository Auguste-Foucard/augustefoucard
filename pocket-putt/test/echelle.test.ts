/** Même échelle partout, et flèches : toute la largeur du couloir, dans le sens du virage. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, TARGETS, course, EVERY } from '../src/shared/courses.ts';
import { EVENTS } from '../src/shared/events.ts';
import { inPoly, inShape, sizeOf } from '../src/shared/course.ts';
import { BALL_R, compile, flowAt, HZ, segDist2, simulate, speedOf } from '../src/shared/physics.ts';
import { params, statsOf, passives } from '../src/shared/data.ts';
const P = params(statsOf({ pow: 0, pre: 0 }, 'atlas', 1), passives('atlas', 1));
const ALL = [...EVERY, ...TARGETS.map(course), ...[...EVENTS.values()].flatMap((e) => e.courses)];

test('tous les terrains tiennent dans le format commun : aucun n’a besoin d’être dézoomé', () => { for (const c of ALL) { const X = c.outline.map((p) => p[0]), Y = c.outline.map((p) => p[1]); assert.ok(Math.max(...X) - Math.min(...X) <= 320.1 && Math.max(...Y) - Math.min(...Y) <= 560.1, c.id); assert.deepEqual(sizeOf(c), [360, 600], c.id); } });
test('un tir à 50 % parcourt la même distance, sur une pelouse dégagée, quel que soit le terrain', () => {
  const ds: number[] = []; for (const id of ['billard', 'l-dunes', 'g-labyrinthe', 'pre']) { const c = { ...course(id), id: id + '-nu', grounds: [], forces: [], solids: [], bars: [], bumps: [], movers: [], outline: [[22, 22], [338, 22], [338, 578], [22, 578]], hole: [40, 40] } as never; const r = simulate(compile(c), 180, 560, { tick: 0, dx: 0, dy: -Math.round((1000 * speedOf(50)) / P.vmax), mods: 0 }, P); ds.push(r.y); } assert.ok(ds.every((d) => d === ds[0]), ds.join());
});
test('couloirs à flèches : aucune bande morte le long des murs', () => {
  for (const id of ['serpent', 'g-serpent', 'g-spirale', 'escargot', 'canyon', 'g-bobsleigh', 'l-fusee', 'toboggan']) {
    const c = course(id), cc = compile(c); let n = 0, dead = 0;
    for (const f of c.forces!) { if (!('poly' in f) || f.poly.length !== 4) continue; const [a, b, e, g] = f.poly, mx = (a[0] + b[0] + e[0] + g[0]) / 4, my = (a[1] + b[1] + e[1] + g[1]) / 4, px = -f.dir[1], py = f.dir[0];
      for (const s of [1, -1]) for (let d = 0; d < 50; d++) { const x = mx + px * s * d, y = my + py * s * d; if (!inPoly(c.outline, x, y) || cc.caps.some((k) => segDist2(x, y, k) < (k.r + BALL_R) ** 2)) break; n++; if (!flowAt(c, x, y)) dead++; } }
    assert.ok(n > 100 && dead / n < 0.06, `${id} ${dead}/${n}`);
  }
});
test('les tronçons se suivent sans à-coup : jamais plus d’un petit angle entre deux', () => { for (const id of ['g-serpent', 'g-spirale', 'escargot']) { const F = course(id).forces!; for (let i = 1; i < F.length; i++) { const a = F[i - 1], b = F[i]; if (!('poly' in a) || !('poly' in b) || a.poly[1][0] !== b.poly[0][0] || a.poly[1][1] !== b.poly[0][1]) continue; assert.ok(a.dir[0] * b.dir[0] + a.dir[1] * b.dir[1] > 0.88, id + i); } } });
test('un accélérateur ne fait jamais dépasser une vitesse raisonnable, et la balle finit toujours par en sortir', () => { for (const c of COURSES.filter((q) => q.forces && !q.portals?.length && !q.pads?.length)) { const cc = compile(c), r = simulate(cc, c.start[0], c.start[1], { tick: 0, dx: 0, dy: -1000, mods: 0 }, P, { record: true }); assert.ok(r.stopped || r.holed || r.water, c.id); let top = 0; for (let i = 2; i < r.path.length; i += 2) top = Math.max(top, Math.hypot(r.path[i] - r.path[i - 2], r.path[i + 1] - r.path[i - 1]) * HZ); assert.ok(top < 2600, c.id + ' ' + top); } void inShape; });
