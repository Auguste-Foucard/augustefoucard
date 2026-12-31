/** Obstacles mobiles : ils percutent aussi les balles posées, partout et pour tout le monde. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, EVERY, TARGETS, course } from '../src/shared/courses.ts';
import '../src/shared/events.ts';
import { NOEL } from '../src/shared/events/noel2026.ts';
import type { Course } from '../src/shared/course.ts';
import { inPoly } from '../src/shared/course.ts';
import { BALL_R, compile, HZ, moverCaps, segDist2, simulate, surfaceAt, flowAt, World, type Params } from '../src/shared/physics.ts';
import { Runner, newMatch, worldOf, type Slot } from '../src/shared/match.ts';
import { rerun, takeOf } from '../src/shared/film.ts';

const P: Params = { vmax: 1100, aim: 17, capture: 385, brake: 1, bounce: 0.044, resist: 0.856, grip: 1 };
const LIST: Course[] = [...new Map([...EVERY, ...COURSES, ...NOEL.courses].flatMap((c) => [c, course(c.id)]).filter((c) => c.movers).map((c) => [c.id, c])).values()];
const free = (c: Course, x: number, y: number) => { const cc = compile(c); return inPoly(c.outline, x, y) && !c.solids?.some((s) => inPoly(s.p, x, y)) && cc.caps.every((k) => segDist2(x, y, k) >= (k.r + BALL_R) ** 2) && surfaceAt(c, x, y) !== 'water' && !flowAt(c, x, y) && !cc.holes.some((h) => Math.hypot(h[0] - x, h[1] - y) < 14); };
const deep = (c: Course, tick: number, x: number, y: number) => Math.max(0, ...c.movers!.flatMap((m) => moverCaps(m, tick).map((k) => k.r + BALL_R - Math.sqrt(segDist2(x, y, k)))));
const inWall = (c: Course, x: number, y: number) => Math.max(0, ...compile(c).caps.map((k) => k.r + BALL_R - Math.sqrt(segDist2(x, y, k))));

test('balle posée : jamais traversée, jamais coincée, et toujours tranquille à la fin', () => {
  assert.ok(LIST.length >= 8, String(LIST.length)); let hits = 0, balls = 0, worst = 0, wall = 0, long = 0, over = 0; const bad: string[] = [];
  for (const c of LIST) { const cc = compile(c); let n = 0;
    for (let x = 12; x < 350; x += 13) for (let y = 12; y < 560; y += 13) {
      const t0 = ((x * 7 + y * 13) % 900) | 0; if (!free(c, x, y) || deep(c, t0, x, y) > 0) continue; balls++;
      const w = new World(cc, [{ k: 0, x, y, P }], t0), b = w.bodies[0]; let last = t0, moved = false, px = x, py = y;
      for (let k = 0; k < 40 * HZ && (w.live || k < 2); k++) {
        w.run(w.tick + 1); if (b.dead) { px = b.x; py = b.y; continue; } if (b.x !== px || b.y !== py) { moved = true; last = w.tick; }
        if (!b.glide && !b.back) { const d = deep(c, w.tick, b.x, b.y), z = inWall(c, b.x, b.y); if (d > 0.5) { over++; if (d > worst) worst = d; if (d > 2 && bad.length < 12) bad.push(`${c.id} ${x},${y} t${w.tick} ${b.x.toFixed(1)},${b.y.toFixed(1)} d${d.toFixed(1)} mur${z.toFixed(1)}`); } if (z > wall) wall = z; }
        px = b.x; py = b.y;
      }
      if (moved) { hits++; n++; } long = Math.max(long, (last - t0) / HZ);
      assert.ok(inPoly(c.outline, b.x, b.y), `${c.id} sortie`);
    }
    assert.ok(n > 0, c.id + ' : aucun obstacle ne touche jamais une balle posée');
  }
  console.log({ balls, hits, worst, wall, long, over, bad }); assert.ok(worst < 2, 'enfoncement ' + worst); assert.ok(wall < 1, 'mur ' + wall); assert.ok(long < 40);
});

test('la force du choc suit la vitesse et le sens de l’obstacle', () => {
  const box = (movers: Course['movers']): Course => ({ id: 'x', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 540], hole: [30, 30], movers }) as Course;
  const push = (period: number, d: number) => { const w = new World(compile(box([{ k: 'spin', c: [180, 300], len: 100, r: 5, arms: 1, period }])), [{ k: 0, x: 180 + d, y: 300, P }], Math.round(Math.abs(period) * HZ * 0.7)), b = w.bodies[0]; w.run(w.tick + 9 * HZ, null, () => b.on); return Math.hypot(b.vx, b.vy) * Math.sign(b.vy); };
  assert.ok(push(3, 80) > push(6, 80) * 1.6, `${push(3, 80)} ${push(6, 80)}`); assert.ok(push(4, 90) > push(4, 45) * 1.6); assert.ok(push(4, 80) > 0 && push(-4, 80) < 0, 'sens');
});

test('un obstacle qui pousse une balle n’allonge pas le tir d’un autre, et le résultat est le même calcul partout', () => {
  for (const c of LIST) for (let k = 0; k < 30; k++) {
    const [sx, sy] = c.start, spot = (n: number): [number, number] => { for (let i = 0; i < 400; i++) { const x = 15 + ((n * 97 + i * 53) % 330), y = 15 + ((n * 61 + i * 71) % 520); if (free(c, x, y) && Math.hypot(x - sx, y - sy) > 30) return [x, y]; } return [sx, sy + 20]; };
    const [x, y] = spot(k), o = { others: [{ k: 1, x, y, P, t: 1 }], t: 0 }, shot = { tick: k * 77, dx: (k * 137) % 700 - 350, dy: -300 - ((k * 91) % 600), mods: 0 }, a = simulate(compile(c), sx, sy, shot, P, o), b = simulate(compile(c), sx, sy, shot, P, { ...o, record: true });
    assert.deepEqual([a.x, a.y, a.end, a.vx, a.others[0].x, a.others[0].y, a.others[0].vx], [b.x, b.y, b.end, b.vx, b.others[0].x, b.others[0].y, b.others[0].vx]); assert.ok(a.end - shot.tick <= 26 * HZ);
  }
});

test('partie entière entre bots : tirs exacts, positions reproduites par le film, aucune manche sans fin', () => {
  let s = 5; const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); let shoves = 0;
  for (const c of LIST.slice(0, 14)) {
    const slot = (i: number): Slot => ({ uid: null, name: 'B' + i, avatar: '', ball: 'atlas', lvl: 1, team: i, bot: { diff: 1, profile: i }, P, powers: [] });
    const m = newMatch({ id: 'o' + c.id, room: '', mode: 'duel', kind: 'friendly', std: false, bo: 1, slots: [slot(0), slot(1)], courses: [c.id] }); let now = 1, shots = 0; const log: any[] = [];
    if (!course(c.id).movers) continue;
    const r = new Runner(m, rnd, (q: any) => { if (q.t === 'shot') { shots++; const g = q.seg, t = takeOf(m.round, q.s, g), again = rerun({ slots: m.slots as never, courses: m.courses }, JSON.parse(JSON.stringify(t))); log.push(again); if (g.o?.some((z: any) => z[4] || z[5])) shoves++; if (!again.water) assert.deepEqual([again.x, again.y], [q.balls[q.s].x, q.balls[q.s].y]);
      // un autre écran : même terrain, avancé image par image
      const w1 = worldOf(JSON.parse(JSON.stringify(m)), course(c.id)), w2 = worldOf(JSON.parse(JSON.stringify(m)), course(c.id)); const end = (m.w ?? 0) + 900; w1.run(end); while (w2.tick < end) w2.run(Math.min(end, w2.tick + 1 + ((shots * 7) % 9))); assert.deepEqual(w1.bodies.map((b) => [b.x, b.y, b.vx]), w2.bodies.map((b) => [b.x, b.y, b.vx])); } });
    r.startRound(1, 0); for (let n = 0; m.results.length < 1 && n < 4000; n++) { while (r.work(() => false, now)); now = r.nextWake(now); r.advance(now); }
    assert.equal(m.results.length, 1, c.id); const total = m.balls.reduce((a, b) => a + b.shots, 0); assert.ok(total <= shots + 2 && shots <= total, `${c.id} : ${total} tirs comptés, ${shots} joués`); assert.ok(now < 1000 * 60 * 9, c.id + ' ' + now);
  }
  console.log({ shoves });
});
void TARGETS;
