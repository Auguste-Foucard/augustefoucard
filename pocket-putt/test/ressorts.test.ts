// Ressorts ronds et zones de départ : ce que le joueur voit est ce qui se passe.
import test from 'node:test'; import assert from 'node:assert/strict';
import { COURSES, TIES, course } from '../src/shared/courses.ts'; import { compile, flowAt, simulate, RESSORT, type Params } from '../src/shared/physics.ts'; import { sigOf } from '../src/shared/film.ts'; import type { Course } from '../src/shared/course.ts';
const P: Params = { vmax: 1090, aim: 3.5, capture: 385, brake: 1, bounce: 0.044, resist: 0.856, grip: 1 };
const lab = (m: 'spring' | 'rubber') => compile({ id: 'labo-' + m, name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, size: [360, 2000], outline: [[0, 0], [360, 0], [360, 2000], [0, 2000]], start: [180, 400], hole: [30, 30], bumps: [{ x: 180, y: 200, r: 20, m }] } as Course);
test('un ressort renvoie toujours franchement, à toutes les forces', () => {
  for (const m of ['spring', 'rubber'] as const) { let prev = 0; for (const v of [330, 500, 700, 900, 1090]) { const r = simulate(lab(m), 180, 400, { tick: 0, dx: 0, dy: -v, mods: 0 }, P); assert.equal(r.bounces, 1); const recul = r.y - 229; assert.ok(recul > 480 && recul >= prev - 1, `${m} à ${v} : ${recul}`); prev = recul; } }
});
test('une balle coincée entre deux ressorts finit toujours par s’arrêter', () => {
  const cc = compile({ id: 'labo-deux', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 300], hole: [30, 30], bumps: [{ x: 180, y: 240, r: 20, m: 'spring' }, { x: 180, y: 360, r: 20, m: 'spring' }] } as Course);
  const r = simulate(cc, 180, 300, { tick: 0, dx: 0, dy: -1090, mods: 0 }, P); assert.ok(r.bounces > 3 && r.bounces < 60 && r.end < 120 * 15, `${r.bounces} touches, ${r.end}`); assert.ok(RESSORT.gain > 1);
});
test('aucune zone de départ ne touche des flèches', () => {
  for (const c of [...COURSES, ...TIES.map((t) => course(typeof t === 'string' ? t : t.id))]) for (const z of [c.tee, c.tee2]) if (z) for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) assert.ok(!flowAt(c, z[0] + (z[2] * i) / 20, z[1] + (z[3] * j) / 20), c.id);
});
test('les replays des terrains sans ressort restent valables', () => assert.ok(sigOf('cascade').startsWith('1kdthh7')));
