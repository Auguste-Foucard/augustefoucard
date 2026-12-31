// Recherche de joueurs : les vrais joueurs d'abord, dans tous les modes.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { crews, gather, next, QMODES, reach, SEARCH, seatsOf, split, type QEntry, type QMode } from '../src/server/queue.ts';
const R = new Map<string, number>(), rate = (u: string) => R.get(u) ?? 1000, rnd = Math.random; let k = 0;
const E = (mode: QMode, n = 1, ts = 0, elo = 1000, x: Partial<QEntry> = {}): QEntry => { const uids = Array.from({ length: n }, () => { const u = 'u' + ++k; R.set(u, elo); return u; }); return { mode, uids, ts, room: null, ...x }; }, humans = (g: QEntry[] | null) => g?.flatMap((e) => e.uids).length ?? 0;

test('deux joueurs proches se trouvent tout de suite, deux joueurs éloignés en deux secondes', () => {
  for (let i = 0; i < 300; i++) { const a = E('duel', 1, 0, 1000), b = E('duel', 1, 0, 1140); assert.equal(humans(next([a, b], 0, SEARCH, rate, rnd)), 2); const c = E('duel', 1, 0, 2600); assert.equal(next([a, c], 0, SEARCH, rate, rnd), null); assert.equal(next([a, c], 1000, SEARCH, rate, rnd), null); assert.equal(humans(next([a, c], 2000, SEARCH, rate, rnd)), 2); }
  assert.ok(reach(0) < reach(1000) && reach(1000) < reach(1900) && reach(1900) < reach(2000)); assert.ok(SEARCH <= 3000 && SEARCH > 2000, 'trois secondes au plus, et le temps de s’ouvrir à tous');
});
test('un joueur seul attend la fin de la recherche, dans tous les modes', () => { for (const m of QMODES) { const a = E(m); assert.equal(next([a], SEARCH - 1, SEARCH, rate, rnd), null, m); assert.equal(humans(next([a], SEARCH, SEARCH, rate, rnd)), 1, m); } });
test('jamais deux parties avec des virtuels quand une seule suffit', () => {
  for (const m of QMODES) for (let i = 0; i < 400; i++) {
    const big = m === 'duel' || m === 'ffa' ? 1 : m === 'trio' ? 3 : 2, q = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => { const n = 1 + Math.floor(rnd() * big); return E(m, n, Math.floor(rnd() * 9000), 600 + rnd() * 2000, n === 2 && (m === 'tour2' || m === 'lig') ? { duos: 1 } : {}); });
    let l = [...q]; const parts: QEntry[][] = []; for (let t = 0; t <= 30000 && l.length; t += 1000) for (let g; (g = next(l.filter((e) => e.ts <= t), t, 15000, rate, rnd)); ) { parts.push(g); l = l.filter((e) => !g!.includes(e)); }
    assert.equal(l.length, 0, 'tout le monde joue'); const open = parts.filter((g) => humans(g) < seatsOf(g)); if (open.length > 1 && (m === 'duel' || m === 'ffa' || m === 'tour')) assert.fail(m);
    for (const a of open) for (const b of open) if (a !== b) assert.ok(gather(a[0], [...a, ...b], 1e9, rate, rnd).length < a.length + b.length, m + ' : ces deux parties tenaient en une');
  }
});
test('sur une file fournie, on joue surtout avec des joueurs proches, avec une part de hasard', () => {
  let d = 0, far = 0; for (let i = 0; i < 1500; i++) { const a = E('duel', 1, 0, 1500), q = [a, ...Array.from({ length: 12 }, () => E('duel', 1, 0, 700 + rnd() * 1600))], g = gather(a, q, 9000, rate, rnd), x = Math.abs(rate(g[1].uids[0]) - 1500); d += x; if (x > 150) far++; }
  assert.ok(d / 1500 < 260, 'écart moyen ' + d / 1500); assert.ok(far > 100 && far < 1000, 'hasard ' + far);
});
test('équipes : personne n’est séparé, camps équilibrés, deux joueurs seuls tantôt ensemble tantôt face à face', () => {
  for (let i = 0; i < 300; i++) { const p = E('trio', 2), s = [E('trio'), E('trio')], [a, b] = split([p, ...s], rate, rnd); assert.deepEqual([a.length, b.length], [2, 2]); assert.deepEqual(a, p.uids); }
  let same = 0; for (let i = 0; i < 600; i++) { const [a, b] = split([E('duo'), E('duo')], rate, rnd); assert.equal(a.length + b.length, 2); if (!b.length) same++; } assert.ok(same > 200 && same < 400, 'ensemble ' + same);
  let good = 0; for (let i = 0; i < 300; i++) { const [a, b] = split([E('duo', 1, 0, 2000), E('duo', 1, 0, 1900), E('duo', 1, 0, 800), E('duo', 1, 0, 900)], rate, rnd), m = (l: string[]) => l.reduce((x, u) => x + rate(u), 0) / 2; assert.equal(a.length, 2); if (Math.abs(m(a) - m(b)) < 200) good++; } assert.ok(good > 295);
  for (let i = 0; i < 50; i++) assert.deepEqual(split([E('duel'), E('duel')], rate, rnd).map((x) => x.length), [1, 1]);
});
test('tournois à deux : les joueurs seuls font équipe, sans casser celles qui existent ni dépasser le tableau', () => {
  assert.deepEqual(crews([[['a', 'b']], [['c']], [['d']]], 4), [['a', 'b'], ['c', 'd']]);
  assert.deepEqual(crews([[['a'], ['b']], [['c']]], 4), [['a', 'c'], ['b']], 'deux amis qui s’opposent restent adversaires');
  assert.equal(crews([[['a'], ['b'], ['c'], ['d']], [['e', 'f'], ['g', 'h']]], 4).length, 4);
  assert.equal(seatsOf([E('tour', 1, 0, 0, { size: 16 })]), 16); assert.equal(seatsOf([E('lig')]), 8); assert.equal(seatsOf([E('tour2')]), 16);
});
