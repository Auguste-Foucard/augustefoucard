import test from 'node:test';
import assert from 'node:assert/strict';
import { BALLS, BALL, params, passives, PRICE, priceOf, statsOf, TRAITS, TRAIT_IDS, type Passives } from '../src/shared/data.ts';
import * as pr from '../src/shared/progress.ts';
import { compile, simulate, speedOf } from '../src/shared/physics.ts';
import { COURSES } from '../src/shared/courses.ts';
const C = BALLS.filter((b) => !b.solo), has = (id: string) => Object.keys(passives(id, 1)).length;
test('part des balles à atouts selon la rareté, et toutes les ancestrales', () => {
  const want = [5, 15, 35, 60, 60, 100]; for (let r = 0; r < 6; r++) { const l = C.filter((b) => b.rar === r), n = l.filter((b) => has(b.id)).length; assert.ok(Math.abs(n - (l.length * want[r]) / 100) <= 1, `rareté ${r} : ${n} sur ${l.length}`); }
  assert.ok(C.some((b) => has(b.id) === 2) && C.some((b) => has(b.id) === 3)); assert.ok(C.every((b) => has(b.id) <= 3));
});
test('les atouts montent à 125, 150, 175 et 200 %, sans dépasser leur plafond', () => {
  for (const b of C) for (const [t, v] of Object.entries(b.at ?? {})) { let last = 0; for (let l = 1; l <= 5; l++) { const x = passives(b.id, l)[t as keyof Passives]!, cap = TRAITS[t as keyof typeof TRAITS].cap; assert.ok(Math.abs(x - Math.min(cap, v! * (1 + 0.25 * (l - 1)))) <= 0.051, `${b.id} ${t} ${l}`); assert.ok(x > last, `${b.id} ${t} : le niveau ${l} n’apporte rien`); last = x; } }
  assert.equal(TRAIT_IDS.length, 10); for (const t of TRAIT_IDS) assert.ok(C.filter((b) => b.at?.[t]).length >= 3, `${t} trop rare`);
});
test('aucune balle n’est la meilleure partout, et une balle modeste peut briller', () => {
  const at = (id: string) => { const s = statsOf({ pow: 0, pre: 0 }, id, 5), p = passives(id, 5); return [s.pow, s.pre, ...TRAIT_IDS.map((t) => p[t] ?? 0)]; };
  for (const b of C) { const m = at(b.id); assert.ok(C.some((x) => x.id !== b.id && at(x.id).some((v, i) => v > m[i])), b.name); }
  for (const b of C) assert.ok(C.filter((x) => x !== b).filter((x) => at(b.id).every((v, i) => v >= at(x.id)[i])).length < C.length * 0.6, `${b.name} écrase trop de balles`);
  const top = (t: (typeof TRAIT_IDS)[number], r: number) => Math.max(0, ...C.filter((b) => b.rar <= r).map((b) => b.at?.[t] ?? 0)); assert.ok(TRAIT_IDS.some((t) => top(t, 2) >= 0.6 * top(t, 5)));
});
test('sans atout, la physique est exactement celle d’avant ; avec, le tir reste valable partout', () => {
  const P = params({ pow: 90, pre: 70 }); for (const k of ['keep', 'firm', 'dyn', 'near', 'port', 'soft', 'flex'] as const) assert.equal(P[k], undefined); assert.deepEqual([P.capture, P.resist, P.grip], [385, 0.856, 1]);
  const full = params({ pow: 90, pre: 70 }, Object.fromEntries(TRAIT_IDS.map((t) => [t, 999])) as Passives); for (const c of COURSES.slice(0, 60)) { const cc = compile(c); for (const a of [0, 1.3, 2.6, 4, 5.2]) { const r = simulate(cc, c.start[0], c.start[1], { tick: 0, dx: Math.trunc(Math.cos(a) * 900), dy: Math.trunc(Math.sin(a) * 900), mods: 0 }, full); assert.ok(Number.isFinite(r.x) && Number.isFinite(r.y) && r.end < 120 * 60, c.id); } }
});
test('chaque atout agit vraiment dans une vraie partie', () => {
  const seen = new Set<string>(); for (const t of TRAIT_IDS) { const A = params({ pow: 110, pre: 60 }), B = params({ pow: 110, pre: 60 }, { [t]: TRAITS[t].cap }); if (t === 'souple' || t === 'ancrage' || t === 'amorti') { assert.notDeepEqual(A, B); seen.add(t); continue; } // dispersion et chocs : mesurés ailleurs
    out: for (const c of COURSES) { const cc = compile(c); for (let i = 0; i < 40; i++) for (const f of [220, 300, 380, 1000]) { const a = (i / 40) * 6.283, s = { tick: 0, dx: Math.trunc(Math.cos(a) * f), dy: Math.trunc(Math.sin(a) * f), mods: 0 }, [u, v] = t === 'petit' ? [c.hole[0] - Math.cos(a) * 60, c.hole[1] - Math.sin(a) * 60] : c.start, x = simulate(cc, u, v, s, A), y = simulate(cc, u, v, s, B); if (x.x !== y.x || x.y !== y.y || x.end !== y.end) { seen.add(t); break out; } } } }
  assert.deepEqual([...seen].sort(), [...TRAIT_IDS].sort());
});
test('toute la collection sort des coffres, avec des chances exactes et variées', () => {
  assert.deepEqual(pr.DROPS.map((b) => b.id).sort(), C.filter((b) => b.id !== 'atlas').map((b) => b.id).sort()); const p = pr.freshProfile();
  pr.CHESTS.forEach((c, k) => { assert.ok(Math.abs(c.w.reduce((a, x) => a + x, 0) - 100) < 1e-9, c.name); const z = pr.DROPS.reduce((a, b) => a + pr.ballOdds(p, b.id, k), 0); assert.ok(Math.abs(z - c.ball) < 1e-9, `${c.name} : ${z}`); assert.equal(pr.ballOdds(p, 'reine', k), 0); });
  for (const b of pr.DROPS) assert.ok(pr.CHESTS.some((_, k) => pr.ballOdds(p, b.id, k) > 0), b.name);
  for (let r = 1; r < 6; r++) assert.ok(new Set(pr.DROPS.filter((b) => b.rar === r).map((b) => pr.ballOdds(p, b.id, 4).toFixed(6))).size >= 3, 'mêmes chances partout en rareté ' + r);
  for (let k = 1; k < 6; k++) for (const r of [3, 4, 5]) assert.ok(pr.CHESTS[k].w[r] > pr.CHESTS[k - 1].w[r]);
});
test('un joueur qui ne paie jamais finit par tout avoir : balles, cartes et titres de coffre', () => {
  let s = 7; const rnd = () => { s = (s * 48271) % 2147483647; return s / 2147483647; }, p = pr.freshProfile(); for (let i = 0; i < 60000 && pr.DROPS.some((b) => !p.balls[b.id]); i++) { p.chests = [i % 6]; pr.openChest(p, 0, rnd); }
  assert.ok(pr.DROPS.every((b) => p.balls[b.id])); assert.ok(!p.balls.reine); assert.equal(p.cards.length, new Set(p.cards).size); assert.ok(pr.CHEST_TITLES.flat().every((t) => p.titles.includes(t)));
});
test('prix variés dans chaque rareté, qui montent avec elle ; la Reine ne s’achète pas', () => {
  for (let r = 1; r < 6; r++) { const l = C.filter((b) => b.rar === r).map((b) => priceOf(b.id)); assert.ok(new Set(l).size >= 4, 'rareté ' + r); }
  for (const [id, n] of [['porcelaine', 650], ['grues', 800], ['mirage', 950], ['astrale', 1200], ['aurora', 1500], ['ames', 1800], ['rosace', 2500], ['singularite', 3300], ['mondes', 4200]] as const) assert.equal(priceOf(id), n);
  assert.ok(C.every((b) => b.id === 'atlas' || PRICE[b.id] > 0)); const p = pr.freshProfile(); p.gems = 1e6; assert.ok(pr.buy(p, 'ball', 'reine')); assert.ok(!p.balls.reine); assert.ok(BALL.get('reine')!.solo);
});
test('les améliorations déjà acquises restent, et profitent aux atouts', () => { const p = pr.hydrate({ ...pr.freshProfile(), balls: { atlas: { lvl: 1 }, glacier: { lvl: 4 } }, ball: 'glacier' } as never); assert.equal(p.balls.glacier.lvl, 4); assert.equal(passives('glacier', 4).polaire, 47.3); });
