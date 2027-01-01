import test from 'node:test'; import assert from 'node:assert/strict';
import { MURS, SEMAINES, SEM_TRACK, hands, semAdvance, semEnd, semOf, semSlot, semState, type SemId } from '../src/shared/semaine.ts';
import { COURSES, TARGETS, baseId } from '../src/shared/courses.ts'; import { newMatch, playOut, pickCourses, ranks, Runner, type Slot } from '../src/shared/match.ts';
import { CAP, POWERS, POWER_IDS, params, precious, speedOf } from '../src/shared/data.ts'; import { freshProfile, noGains } from '../src/shared/progress.ts'; import { filmOf, rerun } from '../src/shared/film.ts'; import { rng } from './partie.ts';

const P = params({ pow: 90, pre: 60 }), slot = (team: number, uid: string | null = null): Slot => ({ uid, name: 'j' + team, avatar: '', ball: 'atlas', lvl: 1, team, st: { pow: 90, pre: 60 }, P, powers: ['impulsion', 'bouclier'], ...(uid ? {} : { bot: { diff: 2, profile: team % 5 } }) });
const mk = (sem: SemId, k: number, r = Math.random) => { const n = sem === 'survie' ? 4 : 2; return newMatch({ id: 'sem' + sem + k, room: '', mode: n === 4 ? 'ffa' : 'duel', kind: 'ranked', std: false, bo: 2, mort: true, sem, slots: Array.from({ length: n }, (_, i) => semSlot(sem, slot(i))), courses: sem === 'precision' ? TARGETS.slice(k, k + 3) : pickCourses(2, null, r, sem === 'murs' ? { id: 'murs', courses: MURS, mix: [0, 0], only: true } : null, n) }); };
const run = (m: ReturnType<typeof mk>, r = Math.random) => { const g = playOut(m, r); while (!g.next().done); return m; };

test('sept événements, un par semaine, du lundi minuit au dimanche soir à l’heure de Paris', () => {
  const lundi = Date.UTC(2026, 11, 27, 23); assert.equal(semOf(lundi).id, 'puissance'); assert.notEqual(semOf(lundi - 1).id, 'puissance'); assert.equal(semEnd(lundi), Date.UTC(2027, 0, 3, 23)); assert.equal(semEnd(semEnd(lundi) - 1), Date.UTC(2027, 0, 3, 23));
  assert.deepEqual(Array.from({ length: 7 }, (_, i) => semOf(lundi + i * 7 * 864e5).id), SEMAINES.map((s) => s.id)); assert.equal(semOf(lundi + 49 * 864e5).id, 'puissance'); assert.equal(new Set(SEMAINES.map((s) => s.title)).size, 7);
});
test('terrains de Maître des rebonds : tous existent, sans doublon', () => { assert.equal(new Set(MURS).size, MURS.length); for (const id of MURS) assert.ok(COURSES.some((c) => c.id === id && !c.rest), id); });
test('Pleine puissance : la même Force pour tous, la Précision ne change pas', () => { const s = semSlot('puissance', slot(0)); assert.equal(s.P.vmax, speedOf(CAP.pow)); assert.equal(s.st!.pow, CAP.pow); assert.equal(s.P.sure, P.sure); });
test('Chaos : mêmes raretés pour tous, deux cartes différentes, une précieuse au plus, et toutes les cartes sortent', () => {
  const r = rng(5), seen = new Set<string>(); for (let i = 0; i < 4000; i++) { const h = hands(2, r); for (const [a, b] of h) { assert.notEqual(a, b); assert.ok(!(precious(a) && precious(b))); seen.add(a); seen.add(b); } for (const k of [0, 1]) assert.equal(POWERS[h[0][k]].rar, POWERS[h[1][k]].rar); } assert.equal(seen.size, POWER_IDS.length - 3);
  const m = mk('chaos', 1), hand: string[] = [], R = new Runner(m, Math.random, (x) => { if (x.t === 'match') hand.push(JSON.stringify(m.slots.map((s) => s.powers))); }); R.startRound(1, 0); R.startRound(1, 1); assert.equal(hand.length, 2); assert.ok(m.slots.every((s) => s.powers.length === 2 && s.have === undefined)); assert.ok(m.balls.every((b) => b.uses.every((u) => u === 1) && b.left === undefined), 'la réserve du joueur ne bouge pas');
});
test('chaque événement va au bout, avec un gagnant et trois manches au plus', () => {
  for (const s of SEMAINES) if (s.id !== 'coupe') for (let k = 0; k < 4; k++) { const m = run(mk(s.id, k)); assert.equal(m.phase, 'done'); assert.ok(m.winner >= 0 && m.results.length + (m.tie ? 1 : 0) <= 3, s.id); if (s.id === 'puriste') assert.ok(m.balls.every((b) => b.used === 0)); if (s.id === 'murs') assert.ok(m.courses.filter((c) => !TARGETS.includes(c)).every((c) => MURS.includes(baseId(c)))); for (const t of filmOf(m, 0, 1).takes) rerun(filmOf(m, 0, 1), t); }
});
test('Précision absolue : que des cibles, deux manches gagnantes, celui qui commence change', () => {
  for (let k = 0; k < 12; k++) { const m = run(mk('precision', k)); assert.ok(m.results.every((r) => r.tie && r.dec && r.win >= 0)); assert.equal(m.tie, undefined); assert.equal(m.wins[m.winner], 2); assert.equal(m.results.length, m.wins[0] + m.wins[1]); for (const r of m.results) assert.ok(r.order[0].d! <= r.order[1].d!); const f = m.film!.filter((t, i, l) => !i || l[i - 1][0] !== t[0]).map((t) => t[1]); for (let i = 1; i < f.length; i++) assert.notEqual(f[i], f[i - 1]); }
});
test('Survie : un éliminé par manche, jamais le meilleur, puis une finale à deux ; les éliminés ne jouent plus', () => {
  let egal = 0; for (let k = 0; k < 14; k++) {
    const m = run(mk('survie', k)); assert.equal(m.results.length, 2); assert.equal(m.gone!.length, 2); assert.ok(m.tie); assert.deepEqual([...m.place!].sort(), [0, 1, 2, 3]); assert.equal(m.place![m.winner], 0); assert.equal(m.place![m.gone![0]], 3); assert.equal(m.place![m.gone![1]], 2);
    m.results.forEach((r, i) => { assert.equal(r.order.length, 4 - i); const z = r.order.at(-1)!; assert.equal(m.slots[z.s].team, r.out); assert.notEqual(r.win, r.out); for (const o of r.order) assert.ok(z.t === null || (o.t !== null && o.shots <= z.shots), 'le dernier est bien le plus mauvais'); if (r.order.at(-2)!.shots === z.shots && z.t !== null) egal++; });
    for (const t of m.film!) assert.ok(!m.gone!.slice(0, t[0]).includes(m.slots[t[1]].team), 'un éliminé ne tire plus'); assert.equal(m.tie!.order.length, 2);
  }
  assert.deepEqual(ranks({ wins: [0, 0, 0, 0], gone: [2] }, 1), [2 - 1, 0, 3, 2]);
});
test('étapes : données une seule fois, titre exclusif à la fin, remise à zéro la semaine suivante sans rien reprendre', () => {
  const p = freshProfile(), now = Date.UTC(2026, 11, 31), g = noGains(), c0 = p.coins; for (let i = 0; i < 40; i++) semAdvance(p, g, now, 3, true); assert.equal(p.sem!.got, SEM_TRACK.length); assert.equal(p.coins - c0, SEM_TRACK.reduce((a, r) => a + (r.coins ?? 0), 0)); assert.equal(g.chests.length, 2); assert.ok(p.titles.includes('Force de la nature')); assert.equal(p.titles.filter((t) => t === 'Force de la nature').length, 1);
  const had = [p.coins, p.gems, p.titles.length]; assert.equal(semState(p, semEnd(now)).pts, 0); semAdvance(p, noGains(), semEnd(now), 1, false); assert.equal(p.sem!.pts, 1); assert.equal(p.sem!.got, 0); assert.deepEqual([p.coins, p.gems, p.titles.length], had);
});
