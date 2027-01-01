/** Une balle poussée dans le trou est rentrée, avec les tirs de son propriétaire : dans tous les modes, quel que soit celui qui l'a poussée. */
import test from 'node:test'; import assert from 'node:assert/strict';
import { addCourse } from '../src/shared/courses.ts'; import type { Course } from '../src/shared/course.ts';
import { facts, filmOf, rerun } from '../src/shared/film.ts';
import { newMatch, playOut, podium, Runner, spots, type Mode, type Slot } from '../src/shared/match.ts';
import { HZ } from '../src/shared/physics.ts'; import { STANDARD as P } from '../src/shared/data.ts';

const base: Course = { id: 'pousse', name: 'Essai', theme: 'jardin', diff: 1, tip: '', limit: 60, outline: [[20, 20], [340, 20], [340, 580], [20, 580]], start: [180, 540], hole: [180, 120], tee: [100, 510, 160, 60] }; addCourse(base);
const slot = (team: number, bot = false): Slot => ({ uid: bot ? null : 'u' + Math.random(), name: 'J', avatar: 'balle', ball: 'atlas', lvl: 1, team, P, powers: [], ...(bot ? { bot: { diff: 4, profile: 0, r: 2300 } } : {}) });
const TEAMS: Record<string, number[]> = { duel: [0, 1], duo: [0, 0, 1, 1], trio: [0, 0, 0, 1, 1, 1], ffa: [0, 1, 2, 3] };
type Opt = { first?: number; kind?: 'friendly' | 'ranked' | 'tour'; bot?: number };
/** Une manche où chaque joueur a déjà `shots[i]` tirs. Les balles attendent loin du trou. */
function table(mode: Mode, shots: number[], o: Opt = {}) {
  const slots = TEAMS[mode].map((t, i) => slot(t, o.bot === i)), m = newMatch({ id: 'm', room: 'r', mode, kind: o.kind ?? 'friendly', std: true, bo: 2, slots, courses: ['pousse', 'pousse'], mort: true }), out: any[] = [], r = new Runner(m, () => 0.5, (e) => out.push(structuredClone(e))); m.first = o.first ?? 0; r.startRound(0, 0); m.phase = 'play'; const b = m.balls, at = (t: number) => m.t0 + (t * 1000) / HZ + 1;
  const put = (i: number, x: number, y: number) => { Object.assign(b[i], { x, y, prev: [x, y] }); delete b[i].place; delete b[i].out; }; b.forEach((q, i) => { put(i, 40 + i * 24, 560); q.shots = shots[i]; });
  const shoot = (i: number, dx: number, dy: number) => { m.turn = { i, at: m.turn!.at, end: m.turn!.at + 3000 }; b[i].rest = m.turn.at; const t = Math.max(m.turn.at, m.w ?? 0); assert.equal(r.shoot(i, dx, dy, t, [], at(t)), null); };
  /** Laisse finir les tours encore dus, sans jamais rentrer : chacun passe. */
  const rest = () => { let n = 0; const who: number[] = []; while (m.phase === 'play' && n++ < 200) { const t = m.turn!; if (t.i >= 0) who.push(t.i); r.advance(t.i < 0 ? at(t.at + 400) : at(t.end + 400)); } return who; };
  /** Le tireur pousse ces balles dans le trou, les unes devant les autres ; `too` : la sienne y tombe aussi. */
  const push = (i: number, l: number[], v = 420, y = 215) => { l.forEach((k, n) => put(k, 180, 165 + n * 18)); put(i, 180, y + (l.length - 1) * 18); shoot(i, 0, -v); };
  return { m, r, b, out, put, shoot, rest, push, at };
}
/** Tirs rares où deux balles tombent d'un coup : x, y, dx, dy du tireur, puis les balles visées. */
const SOI = [[199, 353, -23, -651, 187, 96], [252, 364, -389, -784, 157, 144], [188, 266, -11, -654, 183, 95], [233, 245, -173, -697, 201, 108]], DEUX = [[137, 304, 34, -730, 154, 101, 150, 122], [225, 291, -37, -485, 210, 148, 199, 108], [209, 220, -224, -863, 189, 172, 153, 140]];
/** Un tir qui fait tomber exactement ces balles. */
function sink(mode: Mode, shots: number[], i: number, l: number[], self: boolean, o: Opt = {}) {
  for (const [x, y, dx, dy, ...at] of self ? SOI : l.length > 1 ? DEUX : []) { const g = table(mode, shots, o); g.put(i, x, y); l.forEach((k, n) => g.put(k, at[n * 2], at[n * 2 + 1])); g.shoot(i, dx, dy); if (l.every((k) => g.b[k].fin !== null) && (g.b[i].fin !== null) === self) return g; }
  for (let y = 200; y <= 300; y += 10) for (let v = 120; v <= 900; v += 15) { const g = table(mode, shots, o); g.push(i, l, v, y); if (l.every((k) => g.b[k].fin !== null) && (g.b[i].fin !== null) === self) return g; } throw new Error(`aucun tir pour ${mode} ${i} ${l} ${self}`);
}

test('1v1 : pousser l’adversaire dans le trou lui donne la manche, avec ses tirs à lui', () => {
  for (const kind of ['friendly', 'ranked', 'tour'] as const) { const g = sink('duel', [2, 2], 0, [1], false, { kind }); assert.equal(g.b[1].shots, 2); assert.equal(g.b[0].shots, 3); assert.equal(g.m.turn!.i, -1, 'aucun tour de plus'); g.rest(); const r = g.m.results[0]; assert.equal(r.win, 1); assert.deepEqual(r.order[0].s, 1); assert.equal(r.order[0].shots, 2); assert.deepEqual(g.m.wins, [0, 1]); }
});
test('1v1 : les deux balles tombent pendant le même tir', () => {
  const g = sink('duel', [2, 2], 0, [1], true); g.rest(); assert.equal(g.m.results[0].win, 1, '2 contre 3'); const n = sink('duel', [2, 3], 0, [1], true, { first: 1 }); n.rest(); assert.equal(n.m.results[0].win, -1, '3 partout : nulle'); assert.deepEqual(n.m.wins, [0, 0]); assert.equal(n.m.results[0].order.every((x) => x.shots === 3), true);
});
test('1v1 : l’adversaire peut encore égaliser s’il a joué un tir de moins', () => {
  const g = sink('duel', [1, 2], 1, [0], false, { first: 1 }); assert.equal(g.b[0].shots, 1); g.rest(); assert.equal(g.m.results[0].win, 0); const h = sink('duel', [2, 2], 0, [1], false, { first: 0 }); assert.equal(h.m.turn!.i, -1);
});
test('2v2 et 3v3 : pousser un équipier le fait rentrer avec ses tirs, et l’équipe gagne', () => {
  const g = sink('duo', [2, 2, 2, 2], 0, [1], false); assert.equal(g.b[1].shots, 2); assert.equal(g.m.turn!.i, -1); g.rest(); assert.equal(g.m.results[0].win, 0); assert.equal(g.m.results[0].order[0].s, 1); assert.equal(g.m.results[0].order[0].shots, 2);
  const t = sink('trio', [2, 2, 2, 2, 2, 2], 0, [2], true); t.rest(); assert.equal(t.m.results[0].win, 0); assert.equal(t.m.results[0].order[0].s, 2); const e = sink('duo', [1, 1, 1, 1], 0, [1], false); assert.equal(e.b[1].shots, 1); e.rest(); assert.equal(e.m.results[0].win, 0);
  const u = sink('duo', [1, 2, 1, 1], 0, [1], false); assert.deepEqual(u.rest(), [2, 3], 'les adversaires jouent encore leur 2e tir'); assert.equal(u.m.results[0].win, 0);
});
test('2v2 et 3v3 : pousser un adversaire peut coûter la manche, même si notre balle tombe aussi', () => {
  for (const mode of ['duo', 'trio'] as const) { const n = TEAMS[mode].length, two = Array<number>(n).fill(2), foe = n / 2; const a = sink(mode, two, 0, [foe], false); a.rest(); assert.equal(a.m.results[0].win, 1, mode); const b = sink(mode, two, 0, [foe], true); b.rest(); assert.equal(b.m.results[0].win, 1, mode + ' : 2 contre 3, pas de nulle'); const c = sink(mode, two, 0, [foe, 1], false); c.rest(); assert.equal(c.m.results[0].win, -1, mode + ' : 2 partout'); const d = sink(mode, two, 0, [1], true); d.rest(); assert.equal(d.m.results[0].win, 0, mode); }
  // Notre équipe avait déjà rentré une balle en 3, l'adversaire poussé ensuite n'en a que 2.
  const g = table('duo', [3, 2, 2, 2]); g.b[0].fin = 1; g.b[0].x = 180; g.b[0].y = 120; let ok = false; for (let v = 120; v < 900 && !ok; v += 15) { const h = table('duo', [3, 2, 2, 2]); h.b[0].fin = 1; h.push(1, [2], v, 240); if (h.b[2].fin === null || h.b[1].fin !== null) continue; ok = true; h.rest(); assert.equal(h.m.results[0].win, 1, '2 contre 3'); } assert.ok(ok);
});
test('Chacun pour soi : la balle poussée prend sa place avec ses propres tirs', () => {
  const g = sink('ffa', [2, 2, 2, 2], 0, [2], false); assert.equal(g.b[2].shots, 2); g.rest(); const r = g.m.results[0]; assert.equal(r.win, 2); assert.equal(r.order[0].s, 2); const d = sink('ffa', [2, 2, 2, 2], 0, [2, 3], false); d.rest(); assert.equal(d.m.results[0].win, -1, 'deux premiers à égalité'); assert.deepEqual(spots(d.m.results[0]).slice(0, 2), [0, 0]); assert.ok(podium(d.m));
});
test('Replay et exploits : la balle appartient à son joueur, le tir à son auteur', () => {
  const g = sink('duel', [0, 0], 0, [1], true); const f = filmOf(g.m, 0, 0), q = rerun(f, JSON.parse(JSON.stringify(f.takes.at(-1)))); assert.ok(q.holed); assert.ok(q.others[0].holed); const s = sink('duel', [1, 1], 0, [1], false); s.rest(); const z = filmOf(s.m, 0, 0), o = { win: false, used: 0, gap: 0, elo: 1000, now: 0, title: '' }; assert.equal(facts(z, 0, o).shots.at(-1)!.gift, 1); assert.equal(facts(z, 0, o).shots.at(-1)!.holed, false); assert.equal(facts(z, 1, o).gifted, 1); assert.deepEqual(facts(z, 1, o).card, [{ shots: 1, holed: true }]);
});
test('Au hasard, dans tous les modes : le résultat suit toujours les tirs personnels', () => {
  let q = 5, n = 0, multi = 0; const r = () => ((q = (Math.imul(q, 1103515245) + 12345) >>> 0) >>> 8) / 2 ** 24;
  for (let k = 0; k < 2600; k++) {
    const mode = (['duel', 'duo', 'trio', 'ffa'] as const)[k % 4], T = TEAMS[mode], first = Math.floor(r() * T.length), lo = 1 + Math.floor(r() * 4), order = [...T.keys()]; const probe = table(mode, T.map(() => lo), { first }), seq = probe.r.order(), at = Math.floor(r() * seq.length), me = seq[at], shots = T.map((_, i) => lo + (seq.indexOf(i) < at ? 1 : 0)); void order;
    const g = table(mode, shots, { first }), l = seq.filter((i) => i !== me).sort(() => r() - 0.5).slice(0, 1 + Math.floor(r() * Math.min(3, T.length - 1))); if (k % 2) { const e = l.length > 1 ? DEUX[k % DEUX.length] : SOI[k % SOI.length], [x, y, dx, dy, ...p] = e; l.length = Math.min(2, l.length); g.put(me, x, y); l.forEach((i, n) => g.put(i, p[n * 2], p[n * 2 + 1])); g.shoot(me, dx, dy); } else g.push(me, l, 200 + r() * 600, 210 + r() * 60); const fell = g.b.flatMap((b, i) => (b.fin !== null ? [i] : [])); if (!fell.length) continue; n++; if (fell.length > 1) multi++;
    const mine = g.b.map((b) => b.shots); assert.deepEqual(mine, shots.map((s, i) => s + (i === me ? 1 : 0)), 'seul le tireur a un tir de plus'); g.rest(); const res = g.m.results[0], best = Math.min(...fell.map((i) => mine[i])), won = [...new Set(fell.filter((i) => mine[i] === best).map((i) => T[i]))];
    assert.equal(res.win, won.length === 1 ? won[0] : -1, `${mode} tirs ${mine} tombées ${fell} tireur ${me}`); for (const i of fell) assert.equal(res.order.find((o) => o.s === i)!.shots, mine[i]);
  }
  console.log('tirs avec une balle rentrée :', n, 'dont plusieurs à la fois :', multi); assert.ok(n > 400 && multi > 60, `${n} ${multi}`);
});
