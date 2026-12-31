import test from 'node:test'; import assert from 'node:assert/strict';
import * as pr from '../src/shared/progress.ts'; import { allTitles, botTitle, discover, earn, SECRETS, titleRar, type Coup, type Faits } from '../src/shared/titres.ts';
const tir = (o: Partial<Coup> = {}): Coup => ({ p: 60, n: 2, bounces: 1, wet: false, holed: false, lip: false, d0: 300, d1: 200, far: 100, sand: false, ice: false, portal: false, hit: 0, sunk: 0, kill: 0, gift: 0, oops: 0, help: 0, ...o });
const faits = (o: Partial<Faits> = {}): Faits => ({ shots: [], win: false, mode: 'duel', real: true, mate: false, mine: 1, theirs: 2, rounds: [1, -1, -1], card: [{ shots: 3, holed: true }], hio: 0, used: 0, gap: 0, elo: 1, tie: null, foeIn: true, victim: 0, gifted: 0, twin: false, clone: false, hour: 18, day: 7, month: 5, wday: 3, ...o });
const gain = (f: Partial<Faits>, title = 'Apprenti') => { const p = pr.freshProfile(); p.title = title; const had = new Set(p.titles); discover(p, faits(f)); return p.titles.filter((t) => !had.has(t)); };

test('catalogue : plus de cent nouveaux titres, uniques, courts, toutes raretés', () => {
  const all = allTitles(); assert.ok(all.length >= 200); assert.equal(new Set(all).size, all.length); assert.ok(all.every((t) => t.length <= 20 && !t.includes(':'))); assert.ok(SECRETS.length >= 80); for (const r of [0, 1, 2, 3, 4, 5]) assert.ok(SECRETS.some((t) => titleRar(t) === r), 'rareté ' + r);
});
test('seuls les exploits exceptionnels donnent un titre, le reste est dans les coffres', () => {
  assert.deepEqual(gain({ shots: [tir(), tir()] }), []);
  assert.deepEqual(gain({ shots: [tir({ wet: true }), tir({ wet: true }), tir({ wet: true }), tir({ gift: 1 }), tir({ bounces: 15 })], card: [{ shots: 10, holed: false }, { shots: 3, holed: false }] }), []); assert.deepEqual(gain({ shots: [tir({ holed: true, bounces: 8 })] }), ['Accident géométrique']); assert.ok(gain({ hio: 3 }).includes('Aspirateur à trous')); assert.ok(gain({ elo: 1234 }).includes('Un, deux, trois'));
  const chest = pr.CHEST_TITLES.flat(); assert.equal(new Set(chest).size, chest.length); for (const t of ['Sous-marin', 'Plus puceau', 'Canard laqué', 'Abonné', 'Petit poussin']) assert.ok(chest.includes(t), t);
  for (const t of allTitles()) assert.equal(Number(chest.includes(t)) + Number(Object.values(pr.TITLES).includes(t)) + Number(SECRETS.includes(t) && titleRar(t) >= 4) + Number(t === 'Apprenti'), 1, t + ' : une seule origine'); chest.forEach((t) => assert.ok(pr.CHEST_TITLES[titleRar(t)].includes(t)));
  const p = pr.freshProfile(); p.tot.games = 300; p.coins = 30000; p.tot.water = 200; discover(p); assert.deepEqual(p.titles, ['Apprenti']);
});
test('un titre gagné attend sa révélation, une seule fois', () => {
  const p = pr.freshProfile(); assert.ok(earn(p, 'Pigeon')); assert.ok(!earn(p, 'Pigeon')); assert.deepEqual(p.fresh, ['Pigeon']); assert.equal(p.titles.filter((t) => t === 'Pigeon').length, 1);
  const old = pr.hydrate({ xp: 0, titles: ['Apprenti', 'Canard'], title: 'Canard' } as never); assert.ok(old.titles.includes('Canard')); assert.equal(old.title, 'Canard'); assert.deepEqual(old.odd, {});
});
test('les adversaires virtuels portent un titre stable et varié', () => { const l = Array.from({ length: 60 }, (_, i) => botTitle('bot' + i, 20)); assert.equal(botTitle('bot3', 20), l[3]); assert.ok(new Set(l).size > 25); });
