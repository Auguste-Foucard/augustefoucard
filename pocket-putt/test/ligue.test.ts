import test from 'node:test'; import assert from 'node:assert/strict';
import { LIG_MS, LIG_PLAN, LIG_PRIZE, LIG_TEAMS, ligOpen, ligTable, ligTurn, type LigPair } from '../src/shared/ligue.ts';
const P = (a: number, b: number, score: string, tb = false): LigPair => { const [x, y] = score.split(' – ').map(Number); return { a, b, win: x > y ? 0 : 1, score, tb }; };
test('cinq minutes de tournoi, cinq minutes de Ligue, à heure fixe', () => {
  const h = Date.parse('2026-12-30T18:00:00Z'), at = (m: number, s = 0) => h + m * 6e4 + s * 1e3;
  assert.deepEqual([0, 4, 5, 9, 10, 15, 20, 55].map((m) => ligOpen(at(m))), [false, false, true, true, false, true, false, true]);
  assert.equal(ligOpen(at(4, 59)), false); assert.equal(ligOpen(at(9, 59)), true); assert.equal(ligTurn(at(7)), at(10)); assert.equal(ligTurn(at(10)), at(15)); assert.equal(LIG_MS, 5 * 6e4);
});
test('chaque équipe rencontre les trois autres, une fois par journée', () => {
  const seen = new Set<string>(); for (const d of LIG_PLAN) { assert.equal(new Set(d.flat()).size, LIG_TEAMS); for (const p of d) seen.add([...p].sort().join()); } assert.equal(seen.size, 6); assert.equal(LIG_PRIZE.length, LIG_TEAMS);
});
test('classement : points, écart de manches, puis confrontation directe', () => {
  const t = ligTable([[P(0, 1, '2 – 0'), P(2, 3, '2 – 1', true)], [P(0, 2, '1 – 2', true), P(3, 1, '2 – 0')], [P(3, 0, '0 – 2'), P(1, 2, '2 – 0')]], () => 1000);
  assert.deepEqual(t.map((r) => [r.e, r.pts, r.n, r.diff]), [[0, 7, 3, 3], [2, 6, 3, 0], [3, 4, 3, -1], [1, 3, 3, -2]]);
  const d = ligTable([[P(0, 1, '2 – 0'), P(2, 3, '0 – 2')], [P(0, 2, '0 – 2'), P(3, 1, '0 – 2')], [P(3, 0, '2 – 0'), P(1, 2, '2 – 0')]], () => 1000), pts = d.map((r) => r.pts);
  assert.deepEqual(pts, [6, 6, 3, 3]); assert.deepEqual(d.slice(0, 2).map((r) => r.e), [1, 3], '1 a battu 3'); assert.deepEqual(d.slice(2).map((r) => r.e), [2, 0], '2 a battu 0');
  assert.deepEqual(ligTable([], (e) => 1000 - e).map((r) => r.e), [3, 2, 1, 0]);
});
