import test from 'node:test';
import assert from 'node:assert/strict';
import { course, TIES } from '../src/shared/courses.ts';
import { pickCourses, DECIDERS, newMatch, NOT_PLAYED, ROUNDS, Runner, spotOf, tieCut, type Match, type Mode, type Slot } from '../src/shared/match.ts';
import { STANDARD } from '../src/shared/data.ts';
import { rng } from './partie.ts';

const slot = (team: number, diff: number, uid: string | null = null): Slot => ({ uid, name: 'x', avatar: '', ball: 'atlas', lvl: 1, team, P: STANDARD, powers: ['impulsion', 'bouclier'], ...(uid ? {} : { bot: { diff, profile: 4 } }) });
const PER: Partial<Record<Mode, number>> = { duo: 2, trio: 3 }, crew = (mode: Mode, diff = 2, human = false) => Array.from({ length: { duel: 2, duo: 4, trio: 6, ffa: 4, solo: 1 }[mode] }, (_, i) => slot(PER[mode] ? Math.floor(i / PER[mode]!) : i, diff, human ? 'u' + i : null));
/** Ouvre un tie-break sur le terrain voulu, après une manche partout. */
const open = (mode: Mode, id: string, rnd: () => number, o: { diff?: number; human?: boolean; tb?: number[] } = {}) => {
  const slots = crew(mode, o.diff, o.human), n = Math.max(...slots.map((s) => s.team)) + 1, m: Match = newMatch({ mort: true, id: 'a' + id, room: '', mode, kind: 'friendly', std: true, bo: ROUNDS, slots, courses: ['croix', 'chenes', id] });
  m.results = [0, 1].map((k) => ({ course: m.courses[k], order: slots.map((_, s) => ({ s, t: null, pts: 0, shots: 3, pen: 0 })), teams: Array(n).fill(3), win: k })); m.first = 0;
  const log: Record<string, any>[] = [], r = new Runner(m, rnd, (e) => log.push(JSON.parse(JSON.stringify(e)))); r.startRound(0, 2); m.wins = Array.from({ length: n }, (_, k) => (k < 2 ? 1 : 0)); m.tb = o.tb ?? [0, 1]; m.turn!.i = r.order()[0]; return { m, r, log };
};
const finish = (m: Match, r: Runner) => { let now = 0; while (m.winner < 0) { while (r.work(() => false, now)); now = r.nextWake(now); r.advance(now); } return now; };

test('épreuves : cinq types, terrains distincts, bornes voulues', () => {
  assert.deepEqual(Object.values(TIES).map((t) => t.shots), [1, 2, 4, 5, 4]); assert.equal(Object.values(TIES).reduce((a, t) => a + t.odds, 0), 100);
  for (const [k, t] of Object.entries(TIES)) for (const id of t.on) { const c = course(id); assert.equal(c.id, id, id + ' existe'); assert.equal(c.tie!.kind, k); assert.equal(c.tie!.shots, t.shots); assert.equal(!!c.target, k === 'express'); if (k === 'long') assert.ok(c.size, id); }
});
for (const [kind, t] of Object.entries(TIES)) test(`${kind} : même nombre de tirs pour tous, verdict juste, dans tous les modes`, () => {
  const rnd = rng(kind.length * 97 + 3); let extra = 0, inn = 0, n = 0; const list = [...t.on];
  for (const [j, id] of list.entries()) for (const mode of (['duel', 'ffa', 'duo', 'trio'] as Mode[]).slice(...(j % 3 ? [0, 1] : [0, 4]))) {
    const { m, r, log } = open(mode, id, rnd, { diff: 2 }); finish(m, r); const res = m.tie!, ends = log.filter((e) => e.t === 'extra').length, shots = res.order.map((o) => o.shots), team = (k: number) => res.order.filter((o) => m.slots[o.s].team === k);
    n++; extra += ends ? 1 : 0; inn += res.order.some((o) => o.t !== null) ? 1 : 0;
    assert.ok(res.tie); assert.equal(m.courses.length, 3); assert.equal(log.filter((e) => e.t === 'round').length, 1, 'une seule manche'); assert.equal(res.sd ?? 0, ends);
    const squad = mode === 'duo' || mode === 'trio', most = ends ? 1 : tieCut(t.shots, res.order.length); if (squad) for (const o of res.order) assert.ok(o.t !== null ? o.shots <= most : o.shots === most, 'en équipe, chacun va au bout'); else assert.equal(new Set(shots).size, 1, `${id} ${mode} : ${shots}`); assert.ok(Math.max(...shots) <= most); if (mode === 'duo' || mode === 'trio') assert.equal(res.order.length, ends ? res.order.length : m.slots.length, 'tous les membres jouent');
    const ok = (k: number) => team(k).filter((o) => o.t !== null).length, near = (k: number) => res.teams[k]; for (const k of m.tb!) assert.ok(ok(res.win) > ok(k) || (ok(res.win) === ok(k) && near(res.win) <= near(k)), 'meilleur résultat'); assert.equal(m.winner, res.win); assert.equal(m.wins[res.win], 2);
    for (const o of res.order) assert.equal(o.t !== null, o.d === 0);
  } console.log(kind, { n, extra, rentrees: inn });
});
test('égalité parfaite : un tir de plus entre les ex æquo, sur le même terrain, et l’ordre tourne', () => {
  const { m, r, log } = open('ffa', TIES.double.on[0], rng(5), { human: true, tb: [0, 1, 2] }); r.advance(m.t0); const at = (k: number) => m.t0 + (k * 1000) / 120, [hx, hy] = r.course.hole; assert.deepEqual([...r.order()].sort(), [0, 1, 2]);
  const end = (f: (b: Match['balls'][number], i: number) => void) => { m.balls.forEach((b, i) => { if (!m.tb!.includes(m.slots[i].team)) return; delete b.place; delete b.out; b.prev = [180, 500]; f(b, i); }); const t = m.turn!.at + 60; m.turn!.i = -1; m.turn!.at = t; r.advance(at(t + 60)); };
  end((b, i) => { b.shots = 2; if (i < 2) { b.fin = 50; b.x = hx; b.y = hy; } else { b.x = hx + 40; b.y = hy; } });
  assert.equal(m.winner, -1); assert.equal(m.phase, 'play'); assert.equal(m.sd, 1); assert.deepEqual(m.tb, [0, 1]); assert.equal(m.courses.length, 3); assert.equal(m.results.length, 2);  assert.equal(r.cap(), 1); const p = spotOf(r.course)!; assert.ok(m.balls.slice(0, 2).every((b) => !b.place && b.shots === 0 && b.fin === null && b.x === p[0] && b.y === p[1]), 'tous du même endroit'); assert.ok(!m.balls[m.turn!.i].out); assert.equal(log.at(-1)!.t, 'extra');
  // Encore à égalité deux fois, puis le verdict tombe quoi qu'il arrive.
  for (let k = 2; k <= DECIDERS; k++) { const was = r.order()[0]; end((b) => { b.shots = 1; b.fin = 50; b.x = hx; b.y = hy; }); assert.equal(m.sd, k); assert.equal(m.winner, -1); assert.notEqual(m.turn!.i, was, 'l’autre commence'); }
  end((b) => { b.shots = 1; b.fin = 50; b.x = hx; b.y = hy; }); assert.ok(m.winner >= 0); assert.equal(m.tie!.sd, DECIDERS);
});
test('personne ne joue le tie-break : il se termine sans tir décisif', () => { const { m, r } = open('duel', TIES.tech.on[0], rng(9), { human: true }); let now = 0; for (let k = 0; k < 400 && m.winner < 0; k++) { now = r.nextWake(now); r.advance(now); } assert.ok(m.winner >= 0); assert.equal(m.sd, undefined); assert.ok(m.tie!.order.every((o) => o.d === NOT_PLAYED)); });
test('tirage : les cinq épreuves sortent, jamais un terrain déjà joué, et la même pour un tour de tournoi', () => {
  const rnd = rng(11), seen = new Map<string, number>(); const draw = (o: Partial<Match>) => { const { m, r } = open('duel', 'croix', rnd); m.courses = pickCourses(2, null, rnd); m.round = 1; delete m.tb; Object.assign(m, o); (r as unknown as { shootout(t: number[]): void }).shootout([0, 1]); assert.equal(m.courses.length, 3); const id = m.courses[2]; assert.ok(!m.courses.slice(0, 2).some((x) => x.split('~')[0] === id.split('~')[0])); return id; };
  for (let k = 0; k < 3000; k++) { const c = course(draw({})).tie!.kind; seen.set(c, (seen.get(c) ?? 0) + 1); } for (const [k, t] of Object.entries(TIES)) assert.ok(Math.abs((seen.get(k) ?? 0) / 30 - t.odds) < 3, k + ' ' + seen.get(k));
  const tour = new Set<string>(); for (let k = 0; k < 200; k++) { const courses = ['croix', 'chenes'], o = { tour: 't' + k, leg: 1 }; const a = draw({ ...o, courses: [...courses] }), b = draw({ ...o, courses: [...courses] }); assert.equal(a, b); tour.add(course(a).tie!.kind); } assert.equal(tour.size, 5);
});
