import test from 'node:test';
import assert from 'node:assert/strict';
import { INTRO, LEAD, newMatch, playOut, pickCourses, READY, Runner, TURN, type Mode, type Slot } from '../src/shared/match.ts';
import { STANDARD, BALLS } from '../src/shared/data.ts';
import { ratingOf } from '../src/shared/ai.ts';
import * as pr from '../src/shared/progress.ts';

const slot = (team: number, diff: number, uid: string | null = null): Slot => ({ uid, name: 'x', avatar: '', ball: 'atlas', lvl: 1, trail: '', team, P: STANDARD, powers: ['impulsion', 'bouclier'], ...(uid ? {} : { bot: { diff, profile: 4 } }) });
const mk = (mode: Mode, slots: Slot[], bo = 3) => newMatch({ id: 'a', room: '', mode, kind: 'friendly', std: true, bo, slots, courses: pickCourses(3, null, Math.random) });
const run = (m: ReturnType<typeof mk>) => { const g = playOut(m, Math.random); while (!g.next().done); return m; };

test('un 2v2 entier entre bots : le moins de tirs l’emporte, chacun a joué à son tour', () => {
  for (let n = 0; n < 6; n++) {
    const m = run(mk('duo', [slot(0, 4), slot(0, 1), slot(1, 0), slot(1, 2)], 2)); assert.equal(m.phase, 'done'); assert.equal(m.results.length, 2);
    for (const r of m.results) for (const t of [0, 1]) assert.equal(r.teams[t], r.order.filter((o) => m.slots[o.s].team === t).reduce((a, o) => a + o.shots, 0));
    assert.deepEqual(m.wins, [0, 1].map((t) => m.results.reduce((a, r) => a + r.teams[t], 0)));
    if (m.tb) assert.equal(m.wins[0], m.wins[1]); else assert.equal(m.winner, m.wins[0] < m.wins[1] ? 0 : 1); assert.equal(m.place![m.winner], 0);
  }
});
test('Champion bat Débutant presque toujours, sans tricher', () => { let w = 0; for (let i = 0; i < 24; i++) if (run(mk("duel", [slot(0, 4), slot(1, 0)], 2)).winner === 0) w++; assert.ok(w >= 21, w + "/24"); });
const human = (m: ReturnType<typeof mk>, first = 0) => { const log: Record<string, any>[] = [], r = new Runner(m, Math.random, (e) => log.push(e)); r.startRound(0, 0); m.first = first; m.turn!.i = r.order()[0]; r.advance(m.t0); return { r, log, at: (t: number) => m.t0 + (t * 1000) / 120 }; };
test('tirs invalides refusés, chacun son tour, latence bornée', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')]), { r, at } = human(m);
  assert.equal(m.turn!.i, 0); assert.ok(r.shoot(1, 0, -300, 0, [], at(120)), 'pas son tour');
  assert.ok(r.shoot(0, 2000, 0, 0, [], at(120))); assert.ok(r.shoot(0, NaN, 0, 0, [], at(120))); assert.ok(r.shoot(0, 0, 0, 0, [], at(120)));
  assert.equal(r.shoot(0, 0, -300, 0, [0, 1], at(120)), null);
  assert.equal(m.balls[0].seg!.shot.tick, 120 - 42); assert.equal(m.balls[0].seg!.shot.mods, 17); assert.deepEqual(m.balls[0].uses, [0, 0]); assert.equal(m.turn!.i, 1);
  assert.ok(r.shoot(0, 0, -300, 100, [], at(125)), 'pas de second tir de suite'); assert.ok(r.shoot(1, 0, -300, 130, [], at(130)), 'la balle adverse roule encore');
  assert.equal(r.shoot(1, 0, -300, m.turn!.at, [], at(m.turn!.at)), null); assert.equal(m.turn!.i, 0);
});
test('temps de tour écoulé : le tour passe et compte un tir', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')]), { r, log, at } = human(m); r.advance(at(TURN - 1)); assert.equal(m.turn!.i, 0); r.advance(at(TURN + 60)); assert.equal(m.turn!.i, 1); assert.equal(m.balls[0].shots, 1); assert.ok(log.some((e) => e.t === 'skip'));
  for (let i = 0; i < 400 && m.winner < 0; i++) r.advance(r.nextWake(m.t0 + i)); let n = m.t0; while (m.phase !== 'done') { n = r.nextWake(n); r.advance(n); } assert.ok(m.winner >= 0, 'deux joueurs absents : le match se termine quand même');
});
test('après la première balle rentrée, les autres gardent des tirs, puis la manche s’arrête', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 1), { r, at } = human(m); m.courses[0] = 'chenes'; let t = 10; assert.equal(r.shoot(0, 0, -100, t, [], at(t)), null);
  m.balls[0].fin = m.turn!.at - 1; let n = 0; while (m.phase === 'play' && n < 20) { if (m.turn!.i === 1) { t = m.turn!.at; assert.equal(r.shoot(1, 30, 0, t, [], at(t)), null); n++; } r.advance(at(t = Math.max(t + 1, m.turn!.at + 60))); }
  assert.equal(n, 1 + LEAD); assert.equal(m.winner, 0); assert.deepEqual(m.wins, [1, 2 + LEAD]);
});
test('place prise : la balle percutée quitte le terrain et rejoue d’où elle venait', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 1), { r, at } = human(m); m.courses[0] = 'chenes';
  r.shoot(0, 0, -30, 5, [], at(5)); let t = m.turn!.at; r.shoot(1, 300, 0, t, [], at(t)); t = m.turn!.at; r.shoot(0, 300, 0, t, [], at(t));
  // On les met face à face, sans obstacle, puis tir plein axe.
  Object.assign(m.balls[0], { x: 60, y: 500, out: undefined }); Object.assign(m.balls[1], { x: 110, y: 500, prev: [50, 560] }); m.turn = { i: 0, at: t = m.turn!.at, end: t + TURN };
  assert.equal(r.shoot(0, 200, 0, t, [], at(t)), null); assert.equal(m.balls[1].out, true); assert.deepEqual([m.balls[1].x, m.balls[1].y], [50, 560]); assert.equal(m.balls[1].shots, 1, 'aucun tir ajouté');
  assert.ok(Math.abs(m.balls[0].x - 110) < 21, String(m.balls[0].x)); t = m.turn!.at; assert.equal(r.shoot(1, 0, -100, t, [], at(t)), null); assert.ok(!m.balls[1].out);
});
test('l’ancrage pendant un choc recalcule toutes les balles', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 1); m.slots[0].powers = ['ancrage']; const { r, at } = human(m); m.courses[0] = 'chenes';
  r.shoot(0, 0, -30, 5, [], at(5)); let t = m.turn!.at; r.shoot(1, 0, -30, t, [], at(t)); t = m.turn!.at; Object.assign(m.balls[0], { x: 60, y: 500 }); Object.assign(m.balls[1], { x: 200, y: 500 });
  r.shoot(0, 400, 0, t, [], at(t)); assert.ok(m.balls[1].x !== 200 || m.balls[1].out); assert.equal(r.power(0, 0, t + 20, at(t + 20)), null); assert.equal(m.balls[1].x, 200); assert.equal(m.balls[1].out, undefined); assert.ok(m.balls[0].x < 186); assert.equal(m.turn!.i, 1);
});
test('égalité : départage au plus près du centre, avec les distances', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0, 'v')], 1), { r, at } = human(m); m.courses[0] = 'chenes'; r.shoot(0, 0, -30, 5, [], at(5)); let t = m.turn!.at; r.shoot(1, 0, -30, t, [], at(t)); for (const b of m.balls) b.fin = 10; m.turn!.i = -1; t = m.turn!.at; r.advance(at(t + 90));
  assert.deepEqual(m.tb, [0, 1]); assert.equal(m.winner, -1); r.advance(m.until); assert.ok(r.course.target); r.advance(m.t0); const a = m.turn!.i, b = 1 - a, cx = r.course.target![0];
  assert.equal(r.shoot(a, 0, -40, 0, [], at(0)), null); t = m.turn!.at; assert.equal(m.turn!.i, b); assert.equal(r.shoot(b, cx - 180, -420, t, [], at(t)), null); assert.deepEqual(m.balls[b].seg!.o, undefined); assert.equal(m.turn!.i, -1); r.advance(at(m.turn!.at + 90));
  assert.equal(m.winner, b); assert.ok(m.tie!.order[0].d! < m.tie!.order[1].d!); assert.equal(m.results.length, 1);
});
test('présentation : la partie démarre plus tôt quand tout le monde est prêt', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0)]), r = new Runner(m, Math.random, () => {}); r.startRound(0, 0); assert.equal(m.t0, INTRO); r.go('u', 2000); assert.equal(m.t0, 2000 + READY); r.go('u', 2500); assert.equal(m.t0, 2000 + READY);
});
test('une partie de l’ancienne formule reprend au tour par tour', () => {
  const m = mk('duel', [slot(0, 2), slot(1, 2)], 1); delete m.v; m.phase = 'play'; m.t0 = 1; m.wins = [1, 0]; m.results = [{} as never]; m.balls = [{ fin: null, uses: [] } as never, { fin: null, uses: [] } as never];
  const r = new Runner(m, Math.random, () => {}); let now = 100; while (m.phase !== 'done') { while (r.work(() => false, now)); now = r.nextWake(now); r.advance(now); } assert.equal(m.results.length, 1); assert.ok(m.winner >= 0);
});
test('un joueur déconnecté est relayé par un bot puis reprend la main', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0)]); const r = new Runner(m, Math.random, () => {}); r.startRound(0, 0); r.advance(m.t0);
  r.presence('u', false, 4000); r.advance(18000); assert.ok(!m.slots[0].relay); r.advance(19001); assert.ok(m.slots[0].relay); r.presence('u', true, 20000); assert.ok(!m.slots[0].relay);
});
test('économie : 30 balles, montée de niveau, ligues, Elo', () => {
  assert.equal(BALLS.length, 30); assert.equal(new Set(BALLS.map((b) => b.id)).size, 30);
  const p = pr.freshProfile(), g = pr.noGains(); pr.grant(p, g, { xp: 5000 }); assert.ok(g.levels.length > 10); assert.equal(pr.levelOf(1e9).lvl, 100);
  assert.equal(pr.upgradeStat(p, 'pow'), null); assert.equal(p.stats.pow, 2); p.coins = 0; assert.ok(pr.upgradeStat(p, 'pow'));
  p.chests = [2]; assert.ok(pr.openChest(p, 0, Math.random)); assert.equal(pr.openChest(p, 0, Math.random), null);
  assert.equal(pr.eloDelta(1000, 1000, 1, 32), 16); assert.ok(pr.eloDelta(1000, 1400, 1, 32) > 28); assert.equal(pr.leagueOf(1000).name, 'Bronze'); assert.equal(pr.leagueOf(2000).name, 'Légende');
  assert.equal(pr.hydrate({ coins: 7, stats: { pow: 9 } as never }).stats.pre, 1); assert.equal(pr.hydrate({ coins: 7 }).coins, 7);
});
test('classement contre les bots : progresser demande de vraies victoires', () => {
  assert.ok(pr.botK(1600) < pr.botK(1000)); assert.ok(pr.tourGain(0, 0.75, 0) > 0, 'Bronze ne perd rien'); assert.ok(pr.tourGain(0, 1.75, 1000) < 0, 'en Légende, sortir au premier tour coûte'); assert.ok(pr.tourGain(3, 1.75, 1000) > 0);
  assert.equal(pr.leagueOf(pr.LEAGUES[5][1]).name, 'Master');
});
test('un bot relais joue au niveau du joueur, un ancien match sans classement reste lisible', () => {
  assert.equal(ratingOf({ diff: 4, profile: 0 }), 1700); assert.equal(ratingOf({ diff: 1, profile: 0, r: 1500 }), 1500);
});
test('un match entre bots interrompu sans cesse finit quand même', () => {
  let m = mk('duo', [slot(0, 4), slot(0, 3), slot(1, 3), slot(1, 4)]), clock = { now: 0 }, n = 0;
  while (n++ < 400) { const g = playOut(m, Math.random, clock); let end = false; for (let k = 0; k < 500 && !end; k++) end = !!g.next().done; if (end) break; ({ m, clock } = JSON.parse(JSON.stringify({ m, clock }))); }
  assert.equal(m.phase, 'done'); assert.ok(n > 1 && n < 400, String(n)); assert.equal(m.results.length, 3);
});
