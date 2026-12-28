import test from 'node:test';
import assert from 'node:assert/strict';
import { COURSES, course } from '../src/shared/courses.ts';
import { compile, simulate, HZ, HOLE_R, surfaceAt, sinT } from '../src/shared/physics.ts';
import { STANDARD, params, POWERS } from '../src/shared/data.ts';
import { nav, distAt, think } from '../src/shared/ai.ts';
import { inPoly } from '../src/shared/course.ts';

const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function play(id: string, diff: number, seed: number, profile = 0) {
  const c = course(id), cc = compile(c), r = rng(seed);
  let x = c.start[0], y = c.start[1], from = 0, shots = 0, water = 0;
  while (from < c.limit * HZ && shots < 40) {
    const g = think({ c, x, y, from, P: STANDARD, cfg: { diff, profile }, mods: 0, behind: false }, r);
    let s = g.next(); while (!s.done) s = g.next();
    const res = simulate(cc, x, y, s.value.shot, STANDARD);
    shots++; if (res.water) water++;
    x = res.x; y = res.y; from = res.end;
    if (res.holed) return { t: from / HZ, shots, water };
  }
  return { t: Infinity, shots, water };
}

test('sinT est précis', () => { for (let i = -50; i < 50; i++) assert.ok(Math.abs(sinT(i / 37) - Math.sin((i / 37) * 2 * Math.PI)) < 1e-6); });

test('chaque parcours : départ et trou valides et reliés', () => {
  for (const c0 of COURSES) for (const c of [c0, course(c0.id + '~m')]) {
    assert.ok(inPoly(c.outline, ...c.start) && inPoly(c.outline, ...c.hole), c.id);
    assert.notEqual(surfaceAt(c, ...c.start), 'water'); assert.notEqual(surfaceAt(c, ...c.hole), 'water');
    assert.ok(distAt(nav(c), ...c.start) < 2500, c.id + ' relié ' + distAt(nav(c), ...c.start));
  }
});

test('4 000 tirs aléatoires : déterministes, jamais hors du terrain ni dans un mur', () => {
  const r = rng(7);
  for (const c of COURSES) {
    const cc = compile(c);
    let x = c.start[0], y = c.start[1], t = 0;
    for (let i = 0; i < 400; i++) {
      const a = r() * 6.283, p = 0.1 + r() * 0.9, s = { tick: t, dx: Math.trunc(Math.cos(a) * p * 1000), dy: Math.trunc(Math.sin(a) * p * 1000), mods: Math.floor(r() * 32) };
      const A = simulate(cc, x, y, s, STANDARD, { record: true }), B = simulate(cc, x, y, s, STANDARD);
      assert.deepEqual([A.x, A.y, A.end, A.holed], [B.x, B.y, B.end, B.holed]);
      assert.ok(inPoly(c.outline, A.x, A.y), `${c.id} hors terrain ${A.x},${A.y}`);
      assert.ok(!c.solids?.some((q) => inPoly(q.p, A.x, A.y)), c.id + ' dans un mur');
      for (let k = 0; k < A.path.length; k += 2) assert.ok(inPoly(c.outline, A.path[k], A.path[k + 1]), c.id + ' traverse une bordure');
      if (A.holed) { x = c.start[0]; y = c.start[1]; } else { x = A.x; y = A.y; }
      t = A.end + 30;
    }
  }
});

test('un rebond à 45° sur bois est symétrique et amorti', () => {
  const c = { id: 't', name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [100, 300], hole: [350, 590] } as never as Parameters<typeof compile>[0];
  const s = simulate(compile(c), 100, 100, { tick: 0, dx: 500, dy: -500, mods: 0 }, STANDARD, { record: true });
  const w = s.events.find((e) => e.k === 'wall')!;
  assert.ok(Math.abs(w.y - 7) < 0.01 && Math.abs(w.x - 193) < 4, `${w.x},${w.y}`);
  const i = w.t * 2, dx = s.path[i + 20] - s.path[i + 2], dy = s.path[i + 21] - s.path[i + 3];
  assert.ok(dy > 0 && dy / dx > 0.75 && dy / dx < 0.95, 'angle ' + dy / dx);
});

test('chaque caractéristique change réellement la simulation', () => {
  const cc = compile(course('chenes')), lo = params({ pow: 1, bra: 1, bou: 1, res: 1, con: 1, pre: 1 });
  const d = (P: typeof lo, dx: number, dy: number, sx = 180, sy = 540, id = cc) => { const r = simulate(id, sx, sy, { tick: 0, dx, dy, mods: 0 }, P); return Math.hypot(r.x - sx, r.y - sy); };
  const hi = (k: string) => params({ pow: 1, bra: 1, bou: 1, res: 1, con: 1, pre: 1, [k]: 20 });
  assert.ok(d(hi('pow'), 100, 0) > d(lo, 100, 0)); assert.ok(d(hi('bra'), 200, 0) < d(lo, 200, 0));
  assert.ok(d(hi('res'), -150, 0, 60, 290) > d(lo, -150, 0, 60, 290) || d(hi('res'), 0, 300, 50, 250) > d(lo, 0, 300, 50, 250));
  assert.ok(hi('con').capture > lo.capture && hi('bou').bounce > lo.bounce && hi('pre').aim > lo.aim);
});

test('un trou : lente elle tombe, trop rapide elle passe', () => {
  const c = course('chenes'), cc = compile(c);
  assert.ok(simulate(cc, c.hole[0] - 60, c.hole[1], { tick: 0, dx: 220, dy: 0, mods: 0 }, STANDARD).holed);
  assert.ok(simulate(cc, c.hole[0] - 60, c.hole[1], { tick: 0, dx: 1000, dy: 0, mods: 0 }, STANDARD, { record: true }).events.some((e) => e.k === 'lip'));
  assert.ok(HOLE_R > 7 && POWERS.ancrage.uses === 1);
});

test('les bots finissent tous les parcours, et le niveau se voit', () => {
  const avg: number[] = [];
  for (let d = 0; d < 5; d++) {
    let tot = 0, line = '';
    for (const c of COURSES) {
      let s = 0, sh = 0, w = 0, dnf = 0; const N = 6;
      for (let i = 0; i < N; i++) { const r = play(c.id, d, i * 31 + d, i % 5); if (r.t === Infinity) dnf++; s += Math.min(r.t, c.limit); sh += r.shots; w += r.water; }
      tot += s / N; line += ` ${c.id}:${(s / N).toFixed(0)}s/${(sh / N).toFixed(1)}t${w ? '/' + (w / N).toFixed(1) + 'e' : ''}${dnf ? '!' + dnf : ''}`;
      if (d >= 2) assert.equal(dnf, 0, c.id + ' non terminé au niveau ' + d);
    }
    avg.push(tot / COURSES.length); console.log(d, avg[d].toFixed(1) + 's', line);
  }
  for (let d = 1; d < 5; d++) assert.ok(avg[d] < avg[d - 1], avg.join(' '));
});
