/** Zones à flèches : la balle y est entraînée, ne s'y arrête jamais, et ne peut pas y rester coincée. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES } from '../src/shared/courses.ts';
import { EVENTS } from '../src/shared/events.ts';
import { compile, flowAt, simulate, segDist2, surfaceAt, BALL_R, HZ, type SimResult } from '../src/shared/physics.ts';
import { inPoly, sizeOf, type Course } from '../src/shared/course.ts';
import { params } from '../src/shared/data.ts';

const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const P = params({ pow: 90, pre: 100 }), box = (o: Partial<Course>): Course => ({ id: 'z', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 560], hole: [20, 20], ...o }) as never;
const free = (c: Course, r: () => number, inZone: boolean): [number, number] => { const cc = compile(c), [W, H] = c.size ? sizeOf(c) : [360, 600]; for (let n = 0; ; n++) { assert.ok(n < 200000, c.id + ' : aucun point libre'); const x = r() * W, y = r() * H; if (!!flowAt(c, x, y) === inZone && inPoly(c.outline, x, y) && surfaceAt(c, x, y) !== 'water' && !c.solids?.some((q) => inPoly(q.p, x, y)) && !cc.caps.some((k) => segDist2(x, y, k) < (k.r + BALL_R + 0.5) ** 2)) return [x, y]; } };
const shot = (r: () => number, p = r()) => { const a = r() * 6.283; return { tick: Math.floor(r() * 3000), dx: Math.trunc(Math.cos(a) * p * 1000), dy: Math.trunc(Math.sin(a) * p * 1000), mods: Math.floor(r() * 32) }; };
const rested = (c: Course, q: SimResult) => { assert.ok(q.holed || q.water || !flowAt(c, q.x, q.y), `${c.id} : arrêt dans la zone en ${q.x.toFixed(1)},${q.y.toFixed(1)}`); for (const o of q.others) if (o.hit && !o.holed && !o.water) assert.ok(!flowAt(c, o.x, o.y), c.id + ' : balle percutée arrêtée dans la zone'); };

/** Un quart des parcours par test : ils tournent ainsi côte à côte. */
const quart = (part: number) => {
  const all = [...COURSES, ...Object.values(EVENTS as never as Record<string, { courses: Course[] }>).flatMap((e) => e.courses)].filter((c) => c.forces?.length), r = rng(5 + part); let worst = 0, long = 0, n = 0; assert.ok(all.length >= 6, String(all.length));
  for (const c of all.filter((_, k) => k % 4 === part)) for (let i = 0; i < 400; i++) {
    const cc = compile(c), at = free(c, r, i % 4 === 3), others = [1, 2, 3].map((k) => { const [x, y] = free(c, r, false); return { k, x, y, P }; }), s = { ...shot(r), ...(i % 5 ? {} : { anchor: 60 }) }, q = simulate(cc, ...at, s, P, { others }), z = simulate(cc, ...at, s, P, { others, record: true });
    assert.deepEqual([q.x, q.y, q.end], [z.x, z.y, z.end]); rested(c, q); const t = (q.end - s.tick) / HZ; worst = Math.max(worst, t); if (t > 9) long++; n++;
    for (let k = 0; k < z.path.length; k += 2) assert.ok(inPoly(c.outline, z.path[k], z.path[k + 1]), c.id + ' sort du terrain');
  }
  console.log(`${n} tirs sur ${all.length} parcours, le plus long ${worst.toFixed(1)} s, ${long} au-delà de 9 s`); assert.ok(worst < 24);
};
test('aucune balle ne s’arrête dans une zone à flèches, parcours 1 sur 4', () => quart(0));
test('aucune balle ne s’arrête dans une zone à flèches, parcours 2 sur 4', () => quart(1));
test('aucune balle ne s’arrête dans une zone à flèches, parcours 3 sur 4', () => quart(2));
test('aucune balle ne s’arrête dans une zone à flèches, parcours 4 sur 4', () => quart(3));
test('la zone redirige la balle progressivement et l’entraîne jusqu’à la sortie', () => {
  for (const k of ['slope', 'belt', 'wind', 'boost'] as const) {
    const c = box({ forces: [{ k, rect: [60, 200, 240, 200], dir: [0, -1], f: 90, ...(k === 'wind' ? { pulse: [3, 1] } : {}) }] as never }), q = simulate(compile(c), 100, 300, { tick: 0, dx: 260, dy: 0, mods: 0 }, P, { record: true }), v = (i: number) => [q.path[2 * i + 2] - q.path[2 * i], q.path[2 * i + 3] - q.path[2 * i + 1]];
    assert.ok(Math.abs(v(2)[1]) < Math.abs(v(2)[0]) * 0.2, k + ' : pas de virage brutal'); const out = v(60); assert.ok(-out[1] > Math.abs(out[0]), k + ' : tournée vers les flèches'); assert.ok(q.y < 200, k + ' sort en aval'); rested(c, q);
  }
});
test('jamais coincée : murs, coins, poches et obstacles en aval', () => {
  const f = (rect: number[], dir: number[], v = 200) => ({ k: 'slope', rect, dir, f: v }), cases: [string, Partial<Course>][] = [
    ['mur en aval', { forces: [f([60, 7, 240, 200], [0, -1])] as never }], ['coin', { forces: [f([0, 0, 180, 250], [0, -1]), f([0, 0, 100, 250], [-1, 0])] as never }],
    ['poche', { forces: [f([40, 100, 280, 300], [0, -1], 400)] as never, solids: [{ p: [[80, 140], [280, 140], [280, 160], [80, 160]] }, { p: [[80, 160], [100, 160], [100, 260], [80, 260]] }, { p: [[260, 160], [280, 160], [280, 260], [260, 260]] }] as never }],
    ['butoirs', { forces: [f([40, 100, 280, 300], [0, 1], 90)] as never, bumps: [90, 128, 166, 204, 242, 280].map((x) => ({ x, y: 330, r: 12, m: 'rubber' })) as never }],
    ['zones opposées', { forces: [f([40, 100, 280, 150], [0, 1], 90), f([40, 250, 280, 150], [0, -1], 90)] as never }],
    ['porte', { forces: [f([40, 100, 280, 200], [0, -1], 90)] as never, movers: [{ k: 'gate', a: [0, 140], b: [360, 140], r: 5, period: 8, open: 0.5 }] as never }],
  ], r = rng(9);
  for (const [name, o] of cases) { const c = box({ ...o, id: name }); let w = 0; for (let i = 0; i < 300; i++) { const s = shot(r, i % 3 ? r() : 0.02), others = [1, 2].map((k) => { const [x, y] = free(c, r, false); return { k, x, y, P }; }), q = simulate(compile(c), ...free(c, r, i % 3 > 0), s, P, { others }); rested(c, q); w = Math.max(w, (q.end - s.tick) / HZ); } console.log(name, 'au plus', w.toFixed(1), 's'); }
});
