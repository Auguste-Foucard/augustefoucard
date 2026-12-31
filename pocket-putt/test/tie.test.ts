import test from 'node:test';
import assert from 'node:assert/strict';
import { RIVALS } from '../src/shared/rivals.ts'; import { newMatch, playOut } from '../src/shared/match.ts'; import { passives, BALL } from '../src/shared/data.ts'; import { sizeOf, inPoly } from '../src/shared/course.ts';
import { course, TARGETS } from '../src/shared/courses.ts';
import { params, statsOf } from '../src/shared/data.ts';
import { BALL_R, compile, simulate } from '../src/shared/physics.ts';

/** Balle de départ, aucune amélioration. */
const NEW = params(statsOf({ pow: 0, pre: 0 }, 'atlas', 1));
test('terrains de tie-break : du tout près au très loin, et la cible toujours à portée d’un débutant en un tir', () => {
  const far: number[] = []; for (const id of TARGETS.slice(0, 18)) {
    const c = course(id), cc = compile(c), [tx, ty] = c.target!, [x, y] = c.start; assert.equal(c.id, id); assert.ok(c.tie); far.push(Math.hypot(tx - x, ty - y)); let best = 1e9;
    for (let a = 0; a < 360; a += 1.5) for (let p = 100; p <= 1000; p += 25) { const r = simulate(cc, x, y, { tick: 0, dx: Math.trunc(Math.cos(a / 57.2958) * p), dy: Math.trunc(Math.sin(a / 57.2958) * p), mods: 0 }, NEW); if (!r.water) best = Math.min(best, Math.hypot(r.x - tx, r.y - ty)); }
    assert.ok(best < 60, `${id} : au mieux à ${best}`);
  } assert.ok(TARGETS.length >= 18); assert.ok(Math.min(...far) < 230); assert.ok(Math.max(...far) > 600); assert.ok(far.filter((d) => d > 400).length >= 4);
});
test('longs tie-breaks : cible entière sur le terrain, atteinte en quelques tirs par des joueurs virtuels, au même nombre de tirs', () => {
  const near = (r: number) => [...RIVALS].sort((a, b) => Math.abs(a.r - r) - Math.abs(b.r - r)).slice(0, 6);
  for (const id of TARGETS.slice(18)) {
    const c = course(id), [tx, ty] = c.target!, [W, H] = sizeOf(c); assert.ok(W <= 540 && H <= 960); for (let a = 0; a < 6.28; a += 0.2) assert.ok(inPoly(c.outline, tx + Math.cos(a) * 102, ty + Math.sin(a) * 102), `${id} : cible coupée`);
    const n: Record<number, number[]> = {}; for (const lv of [950, 1500, 2300]) for (let g = 0; g < 8; g++) {
      const q = near(lv), slots = [0, 1].map((t) => { const s = q[(g + t) % 6]; return { uid: null, name: s.name, avatar: '', ball: s.ball, lvl: s.blvl, team: t, P: params(statsOf(s.up, s.ball, s.blvl), passives(s.ball, s.blvl)), powers: [], bot: { diff: 1, profile: s.profile, r: s.r, id: s.id } }; });
      const m = newMatch({ id: id + lv + g, room: '', mode: 'duel', kind: 'friendly', std: false, bo: 0, mort: true, slots, courses: [id] } as never); m.tb = [0, 1]; m.results = [{ course: '', order: [0, 1].map((s) => ({ s, t: null, pts: 0, shots: 1, pen: 0 })), teams: [1, 1], win: 0 }];
      const p = playOut(m, Math.random); while (!p.next().done); assert.ok(m.winner >= 0); const o = m.tie!.order; assert.equal(o[0].shots, o[1].shots); (n[lv] ??= []).push(o[0].d! <= 102 + BALL_R ? o[0].shots : 99);
    }
    console.log(id, JSON.stringify(n)); assert.ok(Object.values(n).flat().filter((x) => x < 11).length >= 18, id); assert.ok(Object.values(n).flat().some((x) => x > 1), id + ' : trop court');
  }
});
