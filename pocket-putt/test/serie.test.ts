/** Séries de victoires, « Tout récupérer » et caractère des adversaires virtuels. */
import test from 'node:test'; import assert from 'node:assert/strict'; import * as nodeModule from 'node:module'; import * as pr from '../src/shared/progress.ts'; import { plannedBounces, skillOf, styleOf, STYLES, ratingOf } from '../src/shared/ai.ts'; import { RIVALS } from '../src/shared/rivals.ts'; import { formOf } from '../src/shared/match.ts';
test('bonus de série : le barème demandé, et jamais plus de 120 points', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 9, 10, 14, 15, 19, 20, 60].map(pr.streakBonus), [0, 0, 20, 30, 40, 50, 50, 60, 60, 70, 70, 80, 80]);
  for (const mode of ['duel', 'duo', 'trio']) for (let gap = -2000; gap <= 2000; gap += 50) for (let n = 1; n < 30; n++) { const d = pr.eloDelta(mode, 1500, 1500 + gap, true), b = pr.bonusFor(n, d); assert.ok(b >= 0 && b <= pr.streakBonus(n) && d + b <= Math.max(d, pr.MAX_GAIN)); if (d + pr.streakBonus(n) <= 120) assert.equal(b, pr.streakBonus(n)); }
  assert.ok(pr.bonusFor(20, 5, 0.2) <= 16, 'entre amis qui se retrouvent sans cesse, le bonus fond aussi');
});
test('une défaite remet la série à zéro, le record reste', () => { const r = pr.freshRow(); for (let i = 0; i < 6; i++) pr.applyRow(r, 30, true); assert.equal(r.streak, 6); pr.applyRow(r, -30, false); assert.ok(r.streak <= 0); assert.equal(r.best, 6); pr.applyRow(r, 30, true); assert.equal(r.streak, 1); assert.equal(pr.streakBonus(r.streak), 0); });
test('tout récupérer : chaque récompense une seule fois, comme une par une', () => {
  const now = Date.UTC(2027, 0, 5), make = () => { const p = pr.freshProfile(); pr.refreshMissions(p, now); for (const m of [...p.missions.d.slice(0, 2), p.missions.w[0]]) m.n = pr.MISSIONS[m.id].goal; return p; }, a = make(), b = make();
  const g = pr.claimMissions(a, now)!; let coins = 0; for (const m of [...b.missions.d, ...b.missions.w]) coins += pr.claimMission(b, m.id, now)?.coins ?? 0; assert.equal(g.coins, coins); assert.equal(a.coins, b.coins); assert.equal(a.xp, b.xp); assert.equal(a.gems, b.gems); assert.deepEqual(a.chests, b.chests); assert.equal(pr.claimMissions(a, now), null); assert.equal([...a.missions.d, ...a.missions.w].filter((m) => m.got).length, 3);
});
test('bots : rebonds préparés limités, caractère sans lien avec le niveau, erreur à tout niveau', () => {
  assert.equal(plannedBounces(900), 0); assert.equal(plannedBounces(1300), 1); assert.equal(plannedBounces(1800), 2); assert.equal(plannedBounces(4000, 0.9), 2); assert.equal(plannedBounces(4000, 0.1), 3); for (let r = 0; r < 5000; r += 37) assert.ok(plannedBounces(r, 0) <= 3);
  const top = skillOf(4000); assert.ok(top.ang > 0.008 && top.pow > 0.035 && top.blunder >= 0.05);
  const by = STYLES.map((_, k) => RIVALS.filter((q) => styleOf({ diff: 1, profile: q.profile, id: q.id }) === k).map((q) => ratingOf({ diff: 1, profile: 0, r: q.r }))); for (const l of by) { assert.ok(l.length >= 15, String(by.map((x) => x.length))); assert.ok(Math.min(...l) < 1200 && Math.max(...l) > 2100); }
  const f = Array.from({ length: 4000 }, (_, i) => formOf('match' + i, i % 6)), avg = f.reduce((a, b) => a + b) / f.length; assert.ok(Math.min(...f) >= 0.8 && Math.max(...f) <= 1.3 && Math.abs(avg - 1.05) < 0.02, String(avg)); assert.equal(formOf('a', 1), formOf('a', 1));
});
test('calcul de fin de partie côté serveur : une seule série pour tous les modes, 120 points au plus', async () => {
  // Le module du serveur attend l'hébergeur : on lui donne une classe vide, seule la règle de calcul est essayée.
  (nodeModule as unknown as { registerHooks: Function }).registerHooks({ resolve: (u: string, c: unknown, next: Function) => (u.startsWith('cloudflare:') ? { url: 'data:text/javascript,export class DurableObject{}', shortCircuit: true } : next(u, c)) });
  const { League } = await import('../src/server/league.ts'), rows: Record<string, pr.LadderRow> = { a: pr.freshRow(), b: pr.freshRow() }, me = { row: (u: string) => ({ ...rows[u] }), track() {}, putRow: (u: string, r: pr.LadderRow) => { rows[u] = r; }, damp: () => 1, duo: () => pr.freshRow(), putDuo: () => {} };
  const play = (mode: string, winner: number, out: Record<string, { d: number; b?: number; s?: number }> = {}) => { const n = mode === 'duel' ? 1 : mode === 'duo' ? 2 : 3, slots = Array.from({ length: 2 * n }, (_, i) => ({ uid: i ? null : 'a', team: i < n ? 0 : 1, bot: i ? { diff: 1, profile: 0, r: rows.a.rating } : undefined })); (League.prototype as unknown as { settle: Function }).settle.call(me, { mode, winner, slots, wins: [0, 0] }, out); return out.a; };
  const seen = ['duel', 'duo', 'trio', 'duel', 'duo', 'trio', 'duel', 'duel', 'duel', 'duo'].map((m) => { const was = rows.a.rating, d = play(m, 0); assert.equal(rows.a.rating, was + d.d); assert.ok(d.d <= 120); return d; });
  assert.deepEqual(seen.map((d) => d.b ?? 0), [0, 20, 30, 40, 50, 40, 50, 50, 50, 60]); assert.deepEqual(seen.map((d) => d.d), [30, 80, 110, 70, 110, 120, 80, 80, 80, 120]);
  const r = rows.a.rating; assert.equal(play('duel', -1), undefined); assert.equal(rows.a.rating, r); assert.equal(rows.a.streak, 10, 'une égalité garde la série'); const l = play('duel', 1); assert.ok(l.d < 0 && !l.b); assert.ok(rows.a.streak <= 0); assert.equal(rows.a.best, 10); assert.equal(play('duel', 0).b, undefined);
});
test('chacun pour soi : les deux premiers prennent leurs points aux deux derniers, sans en créer', async () => {
  assert.deepEqual(pr.ffaDeltas([1000, 1000, 1000, 1000]), [40, 20, -20, -40]);
  for (let k = 0; k < 3000; k++) { const l = [0, 1, 2, 3].map(() => 800 + Math.random() * 2200), d = pr.ffaDeltas(l, [1, 0.6, 0.05][k % 3]); assert.equal(d.reduce((a, b) => a + b), 0); assert.ok(d[0] > d[1] && d[1] > 0 && d[2] < 0 && d[3] < d[2] && d[0] <= pr.MAX_GAIN, d.join()); }
  const n = [0, 0, 0, 0], t: number[][] = [[], []]; for (let k = 0; k < 40000; k++) for (const p of [0, 1, 2, 3]) { const c = pr.ffaChest(p, Math.random); if (c !== undefined) { n[p]++; t[p].push(c); } } assert.ok(Math.abs(n[0] / 40000 - 0.3) < 0.02 && Math.abs(n[1] / 40000 - 0.3) < 0.02 && !n[2] && !n[3]); assert.ok(Math.min(...t[0]) > Math.max(...t[1]));
  const { League } = await import('../src/server/league.ts'), L = League.prototype as any, rows: Record<string, pr.LadderRow> = Object.fromEntries(['a', 'b', 'c', 'd'].map((u) => [u, { ...pr.freshRow(), streak: 3 }])), me = { row: (u: string) => ({ ...rows[u] }), track() {}, putRow: (u: string, r: pr.LadderRow) => { rows[u] = r; }, damp: () => 1, places: L.places }, out: any = {};
  // « a » a gagné sur le terrain mais a quitté la partie : il passe dernier.
  L.settle4.call(me, { mode: 'ffa', place: [0, 1, 2, 3], slots: ['a', 'b', 'c', 'd'].map((uid, team) => ({ uid, team, left: uid === 'a' })) }, out); assert.ok(out.a.d < out.d.d && out.d.d < 0 && out.c.d > 0 && out.b.d > out.c.d); assert.equal(rows.b.streak, 4); assert.equal(rows.c.streak, 3); assert.ok(rows.a.streak < 0 && rows.d.streak < 0); assert.equal(out.b.b, pr.bonusFor(4, 40));
});

test('en équipe entre amis : le mieux classé gagne moins et perd plus, sans rien créer ni perdre', async () => {
  const { League } = await import('../src/server/league.ts');
  for (const l of [[1000, 1000], [1500, 1400], [2742, 1000], [12000, 9000], [2000, 1500, 1000], [3100, 900, 900]]) { const p = pr.teamShares(l); assert.ok(Math.abs(p.reduce((a, x) => a + x, 0) - l.length) < 1e-9); l.forEach((r, i) => l.forEach((q, j) => { if (r > q) assert.ok(p[i] < p[j]); if (r === q) assert.ok(Math.abs(p[i] - p[j]) < 1e-9); })); assert.ok(p.every((x) => x > 0.45 && x < 1.55)); }
  assert.deepEqual(pr.teamShares([1500]), [1]);
  const joue = (r: number[], winner: number, mode = 'duo') => { const rows: Record<string, pr.LadderRow> = {}, me = { row: (u: string) => rows[u], putRow() {}, track() {}, damp: () => 1, duo: () => pr.freshRow(), putDuo() {} }, n = mode === 'duo' ? 2 : 3, slots = Array.from({ length: 2 * n }, (_, i) => { if (r[i]) rows['u' + i] = { ...pr.freshRow(), rating: r[i], peak: r[i] }; return { uid: r[i] ? 'u' + i : null, team: i < n ? 0 : 1, bot: r[i] ? undefined : { diff: 1, profile: 0, r: 1500 } }; }), out: Record<string, { d: number }> = {}; (League.prototype as unknown as { settle: Function }).settle.call(me, { mode, winner, slots, wins: [0, 0] }, out); return [0, 1].map((i) => out['u' + i]?.d); };
  const [h, b] = joue([1900, 1100], 0), [H, B] = joue([1900, 1100], 1); assert.ok(h > 0 && b > h * 1.5 && H < B && B < 0, [h, b, H, B].join()); assert.ok(Math.abs(h + b - 120) <= 4 && Math.abs(H + B + 120) <= 4);
  const [e, f] = joue([1500, 1500], 0); assert.equal(e, f); const [seul] = joue([1900, 0], 0), [seul2] = joue([1900, 0], 1); assert.ok(seul > 0 && seul2 < 0); // équipier virtuel : part entière
  for (const w of [0, 1]) for (const x of joue([3000, 300], w)) assert.ok(x !== 0 && Math.abs(x) <= pr.MAX_GAIN);
});
