/** Chaque parcours doit rester réalisable avec la balle de départ, et aucun ne doit pouvoir bloquer une balle. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/shared/courses.ts';
import { inPoly } from '../src/shared/course.ts';
import { compile, HZ, MODS, simulate, spread, surfaceAt } from '../src/shared/physics.ts';
import { params, statsOf, passives } from '../src/shared/data.ts';
import { teeFree, teeSpots, teesOf } from '../src/shared/tee.ts';
import { think } from '../src/shared/ai.ts';

const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Balle de départ, aucune amélioration. */
const NEW = params(statsOf({ pow: 0, pre: 0 }, 'atlas', 1), passives('atlas', 1));

test('balle de départ : trou accessible partout, sans tir parfait', () => {
  let line = '';
  for (const c of COURSES) {
    const cc = compile(c), counts: number[] = [];
    for (let g = 0; g < 3; g++) {
      const r = rng(g * 97 + 5); let x = 0, y = 0, from = 0, n = 0, holed = false;
      while (n < (c.size ? 16 : 10) && !holed) {
        const it = think({ c, x: c.start[0], y: c.start[1], ...(n ? { x, y } : { place: { taken: [] } }), from, P: NEW, cfg: { diff: 1, profile: 0, r: 1500 }, mods: 0, behind: false }, r); let q = it.next(); while (!q.done) q = it.next();
        if (!n) [x, y] = q.value.at!; const s = q.value.shot, a = (r() + r() - 1) * spread(NEW, Math.hypot(s.dx, s.dy) / 1000), C = Math.cos(a), S = Math.sin(a), e = simulate(cc, x, y, { ...s, dx: Math.trunc(s.dx * C - s.dy * S), dy: Math.trunc(s.dx * S + s.dy * C) }, NEW);
        n++; holed = e.holed; x = e.x; y = e.y; from = e.end;
      }
      counts.push(holed ? n : 99);
    }
    counts.sort((a, b) => a - b); line += ` ${c.id}:${counts.join('/')}`; assert.ok(counts[1] <= (c.size ? 12 : 7), c.id + ' trop dur : ' + counts);
  }
  console.log(line);
});
test('zones de départ entièrement jouables', () => { for (const c of COURSES) { let ok = 0, n = 0; for (const [x, y, w, h] of teesOf(c)) for (let i = 0; i <= 12; i++) for (let j = 0; j <= 6; j++) { n++; if (teeFree(c, x + (w * i) / 12, y + (h * j) / 6)) ok++; } assert.ok(ok / n > 0.85, `${c.id} ${ok}/${n}`); assert.ok(teeSpots(c, 6, rng(1)).length > 1); } });
test('scotch : la balle s’y arrête vite, mais peut toujours en sortir', () => {
  const c = { id: 'sc', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 580], hole: [15, 15], grounds: [{ s: 'tape', rect: [0, 200, 360, 200] }] } as never as Parameters<typeof compile>[0], cc = compile(c), up = (y: number, p: number, mods = 0) => simulate(cc, 180, y, { tick: 0, dx: 0, dy: -1000 * p, mods }, NEW);
  const into = up(470, 1); assert.ok(into.y > 330 && into.y < 400, 'arrêtée dans le scotch : ' + into.y);
  let y = into.y, n = 0; while (y > 200 && n < 9) { const e = up(y, 1); n++; if (e.bounces) break; assert.ok(y - e.y > 30, 'jamais bloquée'); y = e.y; } assert.ok(n <= 4, n + ' tirs pour sortir');
  const oil = up(470, 1, MODS.oil), free = simulate(compile({ ...c, id: 'x', grounds: [] }), 180, 470, { tick: 0, dx: 0, dy: -1000, mods: 0 }, NEW); assert.deepEqual([oil.x, oil.y, oil.end], [free.x, free.y, free.end], 'huilée : comme sur la pelouse');
});
test('huile : les flèches sont ignorées, l’eau et les murs non', () => {
  const base = { name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 580], hole: [15, 15] }, S = (o: object, id: string, dy: number, mods: number) => simulate(compile({ ...base, id, ...o } as never), 180, 500, { tick: 0, dx: 0, dy, mods }, NEW);
  const f = { forces: [{ k: 'slope', rect: [0, 200, 360, 200], dir: [1, 0], f: 90 }] }; assert.ok(S(f, 'a', -1000, 0).x > 200); assert.ok(Math.abs(S(f, 'a', -1000, MODS.oil).x - 180) < 0.01);
  const stop = S(f, 'a', -350, MODS.oil); assert.ok(stop.stopped && !(stop.y > 200 && stop.y < 400 && stop.x < 350), 'jamais au repos sur des flèches');
  assert.ok(S({ grounds: [{ s: 'water', rect: [0, 200, 360, 200] }] }, 'b', -1000, MODS.oil).water); assert.ok(S({ bars: [{ a: [0, 300], b: [360, 300] }] }, 'c', -1000, MODS.oil).y > 300);
});
test('scotch et huile : aucun parcours ne laisse une balle dans un mur ou hors du terrain', () => { const r = rng(3); for (const c of COURSES.filter((q) => q.grounds?.some((g) => g.s === 'tape'))) { let [x, y] = c.start; for (let i = 0; i < 300; i++) { const a = r() * 6.283, p = 0.2 + r() * 0.8, e = simulate(compile(c), x, y, { tick: i * HZ, dx: Math.trunc(Math.cos(a) * p * 1000), dy: Math.trunc(Math.sin(a) * p * 1000), mods: r() < 0.3 ? 64 : 0 }, NEW); assert.ok(inPoly(c.outline, e.x, e.y)); assert.ok(surfaceAt(c, e.x, e.y) !== 'water'); [x, y] = e.holed ? c.start : [e.x, e.y]; } } });
test('jamais deux terrains faisables en un tir à la suite : partie normale, à six, avec l’événement, terrain choisi', async () => {
  const { pickCourses } = await import('../src/shared/match.ts'), { aceable, lengthOf } = await import('../src/shared/pars.ts'), { baseId, hasCourse } = await import('../src/shared/courses.ts'), { poolAt } = await import('../src/shared/events.ts'), { MURS } = await import('../src/shared/semaine.ts'), noel = Date.UTC(2027, 0, 1, 12);
  for (const [first, pool, crowd] of [[null, null, 2], [null, null, 6], [null, poolAt(noel, false), 2], [null, poolAt(noel, true), 2], [null, { id: 'murs', courses: MURS, mix: [0, 0], only: true }, 2], ['cuvette', null, 2]] as const) {
    const k = [0, 0, 0, 0]; for (let i = 0; i < 3000; i++) { const l = pickCourses(3, first, Math.random, pool as never, crowd).map(baseId); assert.equal(new Set(l).size, 3); l.forEach((id, j) => { assert.ok(hasCourse(id)); k[lengthOf(id)]++; if (j) assert.ok(!(aceable(l[j - 1]) && aceable(id)), l.join(' ')); }); }
    if (!first && !pool) assert.ok(k[0] / 9000 > 0.2 && k[1] / 9000 < 0.62, 'les proportions tiennent : ' + k);
  }
});
