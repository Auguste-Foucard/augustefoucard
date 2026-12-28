import test from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, playOut, pickCourses, Runner, type Mode, type Slot } from '../src/shared/match.ts';
import { STANDARD, BALLS } from '../src/shared/data.ts';
import { ratingOf } from '../src/shared/ai.ts';
import * as pr from '../src/shared/progress.ts';

const slot = (team: number, diff: number, uid: string | null = null): Slot => ({ uid, name: 'x', avatar: '', ball: 'atlas', lvl: 1, trail: '', team, P: STANDARD, powers: ['impulsion', 'bouclier'], ...(uid ? {} : { bot: { diff, profile: 4 } }) });
const mk = (mode: Mode, slots: Slot[], bo = 3) => newMatch({ id: 'a', room: '', mode, kind: 'friendly', std: true, bo, slots, courses: pickCourses(3, null, Math.random) });
const run = (m: ReturnType<typeof mk>) => { const g = playOut(m, Math.random); while (!g.next().done); return m; };

test('un 2v2 entier entre bots : points 4-3-2-1 et vainqueur cohérent', () => {
  const m = run(mk('duo', [slot(0, 4), slot(0, 4), slot(1, 0), slot(1, 0)]));
  assert.equal(m.phase, 'done'); assert.ok(m.results.length >= 2);
  for (const r of m.results) { const f = r.order.filter((o) => o.t !== null); f.forEach((o, i) => assert.equal(o.pts, 4 - i)); assert.equal(r.teams[0] + r.teams[1], f.reduce((a, o) => a + o.pts, 0)); assert.ok(r.teams[r.win] >= r.teams[1 - r.win]); }
  assert.equal(m.wins[m.winner], 2);
});
test('Champion bat Débutant presque toujours, sans tricher', () => { let w = 0; for (let i = 0; i < 24; i++) if (run(mk("duel", [slot(0, 4), slot(1, 0)], 1)).winner === 0) w++; assert.ok(w >= 18, w + "/24"); });
test('tirs invalides refusés, latence bornée', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0)]); const r = new Runner(m, Math.random, () => {}); r.startRound(0, 0);
  assert.ok(r.shoot(0, 500, 0, 0, [], 1000)); r.advance(4000);
  assert.ok(r.shoot(0, 2000, 0, 0, [], 5000)); assert.ok(r.shoot(0, NaN, 0, 0, [], 5000)); assert.ok(r.shoot(0, 0, 0, 0, [], 5000));
  assert.equal(r.shoot(0, 0, -300, 0, [0, 1], 5000), null);
  assert.equal(m.balls[0].seg!.shot.tick, 120 - 42); assert.equal(m.balls[0].seg!.shot.mods, 17); assert.deepEqual(m.balls[0].uses, [0, 0]);
  assert.ok(r.shoot(0, 0, -300, 100, [], 5050), 'pas de second tir en mouvement');
});
test('un joueur déconnecté est relayé par un bot puis reprend la main', () => {
  const m = mk('duel', [slot(0, 0, 'u'), slot(1, 0)]); const r = new Runner(m, Math.random, () => {}); r.startRound(0, 0); r.advance(4000);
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
  assert.equal(m.phase, 'done'); assert.ok(n > 1 && n < 400, String(n)); assert.equal(m.wins[m.winner], 2);
});
