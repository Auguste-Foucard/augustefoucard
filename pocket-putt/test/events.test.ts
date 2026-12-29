import test from 'node:test';
import assert from 'node:assert/strict';
import { activeEvent, advance, checkEvent, courseOpen, evState, EVENTS, matchPoints, pastEvents, poolAt, register } from '../src/shared/events.ts';
import { baseId, COURSES, course } from '../src/shared/courses.ts';
import { compile, simulate, surfaceAt, HZ } from '../src/shared/physics.ts';
import { inPoly } from '../src/shared/course.ts';
import { STANDARD, BALL, BALLS } from '../src/shared/data.ts';
import { think } from '../src/shared/ai.ts';
import { pickCourses } from '../src/shared/match.ts';
import * as pr from '../src/shared/progress.ts';

const E = EVENTS.get('noel2026')!, rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
test('dates : ouvert jusqu’au 17 janvier 2027 à 23 h 59, heure de Paris', () => {
  const paris = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'medium' }).format(E.end); assert.equal(paris, '17/01/2027 23:59:59');
  assert.equal(activeEvent(E.end - 1), E); assert.equal(activeEvent(E.end), null); assert.deepEqual(pastEvents(E.end), [E]);
  assert.ok(courseOpen('xlac', E.end - 1, false)); assert.ok(!courseOpen('xlac', E.end, false)); assert.ok(courseOpen('xlac', E.end, true)); assert.equal(poolAt(E.end, false), null);
});
test('tirage : environ 70 % classiques, 20 % décorés, 10 % parcours d’hiver ; plus rien après la fin', () => {
  const r = rng(3), n = { c: 0, d: 0, x: 0 }; for (let i = 0; i < 6000; i++) { const id = pickCourses(1, null, r, poolAt(E.start, false))[0]; if (id[0] === 'x') n.x++; else if (id.includes('~')) n.d++; else n.c++; }
  assert.ok(Math.abs(n.c / 6000 - 0.7) < 0.02 && Math.abs(n.d / 6000 - 0.2) < 0.02 && Math.abs(n.x / 6000 - 0.1) < 0.02, JSON.stringify(n));
  for (let i = 0; i < 200; i++) assert.ok(pickCourses(3, null, r, poolAt(E.start, true)).every((id) => id[0] === 'x')); for (let i = 0; i < 200; i++) assert.ok(pickCourses(3, null, r, null).every((id) => COURSES.some((c) => c.id === id)));
});
test('un parcours décoré garde exactement la même physique', () => {
  const r = rng(5); for (const c of COURSES) for (let i = 0; i < 40; i++) { const s = { tick: i * 50, dx: Math.trunc((r() - 0.5) * 1400), dy: Math.trunc((r() - 0.5) * 1400), mods: 0 }, f = (id: string) => { const q = simulate(compile(course(id)), ...c.start, s, STANDARD); return [q.x, q.y, q.end, q.holed]; }; assert.deepEqual(f(c.id + '~noel2026'), f(c.id)); }
});
test('huit parcours valides, déterministes, sans sortie de terrain', () => {
  assert.equal(E.courses.length, 8); assert.equal(checkEvent(E), null); const r = rng(9);
  for (const c of E.courses) { const cc = compile(c); let [x, y] = c.start, t = 0; for (let i = 0; i < 400; i++) { const a = r() * 6.283, p = 0.1 + r() * 0.9, s = { tick: t, dx: Math.trunc(Math.cos(a) * p * 1000), dy: Math.trunc(Math.sin(a) * p * 1000), mods: Math.floor(r() * 32) }, A = simulate(cc, x, y, s, STANDARD, { record: true }), B = simulate(cc, x, y, s, STANDARD); assert.deepEqual([A.x, A.y, A.end], [B.x, B.y, B.end]); for (let k = 0; k < A.path.length; k += 2) assert.ok(inPoly(c.outline, A.path[k], A.path[k + 1]), c.id); assert.ok(!c.solids?.some((q) => inPoly(q.p, A.x, A.y)), c.id + ' dans un mur'); [x, y] = A.holed ? c.start : [A.x, A.y]; t = A.end + 30; } }
});
test('glace, herbe et neige épaisse : la balle va de moins en moins loin', () => {
  const at = (s: 'ice' | 'grass' | 'snow') => simulate(compile({ id: 't' + s, name: '', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[0, 0], [360, 0], [360, 600], [0, 600]], start: [180, 560], hole: [20, 20], grounds: [{ s, rect: [0, 0, 360, 600] }] }), 180, 560, { tick: 0, dx: 0, dy: -330, mods: 0 }, STANDARD), d = (s: 'ice' | 'grass' | 'snow') => 560 - at(s).y + 550 * (at(s).bounces ? 1 : 0);
  assert.ok(d('ice') > d('grass') * 1.4 && d('grass') > d('snow') * 1.8, [d('ice'), d('grass'), d('snow')].join()); assert.equal(surfaceAt(course('xlac'), 180, 300), 'snow');
});
test('les bots finissent les huit parcours et le niveau compte', () => {
  const avg: number[] = []; for (const d of [0, 2, 4]) { let tot = 0, line = ''; for (const c of E.courses) { const cc = compile(c); let sum = 0, sh = 0, wa = 0, dnf = 0; const N = 6; for (let i = 0; i < N; i++) { const r = rng(i * 17 + d); let [x, y] = c.start, from = 0, holed = false; while (from < c.limit * HZ && !holed) { const g = think({ c, x, y, from, P: STANDARD, cfg: { diff: 1, profile: i % 5, r: [950, 0, 1285, 0, 2000][d] }, mods: 0, behind: false }, r); let s = g.next(); while (!s.done) s = g.next(); const q = simulate(cc, x, y, s.value.shot, STANDARD); sh++; if (q.water) wa++; x = q.x; y = q.y; from = q.end; holed = q.holed; } if (!holed) dnf++; sum += Math.min(c.limit, from / HZ); } tot += sum / N; line += ` ${c.id}:${(sum / N).toFixed(0)}s/${(sh / N).toFixed(1)}t${wa ? '/' + wa + 'e' : ''}${dnf ? '!' + dnf : ''}`; if (d >= 2) assert.equal(dnf, 0, c.id); } avg.push(tot / 8); console.log(d, line); } assert.ok(avg[0] > avg[1] && avg[1] > avg[2]);
});
test('récompenses : données une seule fois, complètes, conservées', () => {
  const p = pr.freshProfile(), g = pr.noGains(); advance(E, p, g, 1000, { evwin: 9, duowin: 9, hio: 1, evtour: 1 }); assert.equal(E.balls.filter((b) => p.balls[b.id]).length, 7); assert.equal(evState(p, E.id).got.length, E.track.length + E.missions.length);
  for (const k of Object.keys(E.avatars)) assert.ok(p.avatars.includes(k)); for (const k of Object.keys(E.trails)) assert.ok(p.trails.includes(k)); for (const k of Object.keys(E.victories)) assert.ok(p.victories.includes(k));
  const c = p.coins, t = p.titles.length; advance(E, p, pr.noGains(), 50, { evwin: 9 }); assert.equal(p.coins, c); assert.equal(p.titles.length, t); assert.equal(BALLS.length, 27); assert.ok(pr.upgradeBall(p, 'xneige')); assert.equal(pr.ownedBalls(p), 1); assert.ok(E.balls.every((b) => Object.keys(BALL.get(b.id)!.st).length === 0), 'cosmétiques sans bonus');
  assert.deepEqual(pr.hydrate(JSON.parse(JSON.stringify(p))).ev, p.ev);
});
test('un futur événement s’ajoute par simples données ; les erreurs sont refusées', () => {
  const N = { ...E, id: 'paques2027', start: E.end + 1e9, end: E.end + 2e9, courses: E.courses.slice(0, 3).map((c) => ({ ...c, id: 'p' + c.id })), balls: [{ ...E.balls[0], id: 'poeuf' }], track: [{ pts: 5, r: { ball: 'poeuf' } }], missions: [] };
  assert.equal(checkEvent(N), null); register(N); assert.equal(activeEvent(N.start)!.id, N.id); assert.equal(baseId(course('pxlac').id), 'pxlac'); assert.ok(checkEvent({ ...N, end: 0 })); assert.ok(checkEvent({ ...N, id: 'autre', balls: [] })); assert.ok(checkEvent({} as never)); assert.equal(matchPoints(N, { slots: [{ team: 0 }], results: [], winner: 0, mode: 'solo' } as never, 0), 0);
});
