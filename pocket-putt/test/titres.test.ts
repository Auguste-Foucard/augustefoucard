import test from 'node:test'; import assert from 'node:assert/strict';
import * as pr from '../src/shared/progress.ts'; import { allTitles, botTitle, discover, earn, SECRETS, titleRar, type Coup, type Faits } from '../src/shared/titres.ts';
const tir = (o: Partial<Coup> = {}): Coup => ({ p: 60, n: 2, bounces: 1, wet: false, holed: false, lip: false, d0: 300, d1: 200, far: 100, sand: false, ice: false, portal: false, hit: 0, sunk: 0, kill: 0, gift: 0, oops: 0, help: 0, ...o });
const faits = (o: Partial<Faits> = {}): Faits => ({ shots: [], win: false, mode: 'duel', real: true, mine: 1, theirs: 2, rounds: [1, -1, -1], card: [{ shots: 3, holed: true }], hio: 0, used: 0, gap: 0, elo: 1, tie: null, foeIn: true, victim: 0, gifted: 0, twin: false, clone: false, hour: 18, day: 7, month: 5, wday: 3, ...o });
const gain = (f: Partial<Faits>, title = 'Apprenti') => { const p = pr.freshProfile(); p.title = title; const had = new Set(p.titles); discover(p, faits(f)); return p.titles.filter((t) => !had.has(t)); };

test('catalogue : plus de cent nouveaux titres, uniques, courts, toutes raretés', () => {
  const all = allTitles(); assert.ok(all.length >= 200); assert.equal(new Set(all).size, all.length); assert.ok(all.every((t) => t.length <= 20 && !t.includes(':'))); assert.ok(SECRETS.length >= 80); for (const r of [0, 1, 2, 3, 4, 5]) assert.ok(SECRETS.some((t) => titleRar(t) === r), 'rareté ' + r);
});
test('exploits et ratés donnent leur titre, une partie ordinaire ne donne rien', () => {
  assert.deepEqual(gain({ shots: [tir(), tir()] }), []);
  assert.ok(gain({ shots: [tir({ wet: true }), tir({ wet: true }), tir({ wet: true })] }).includes('Sous-marin')); assert.ok(gain({ shots: [tir({ gift: 1 })] }).includes('Donateur généreux')); assert.ok(gain({ shots: [tir({ bounces: 9 })] }).includes('Boule de flipper')); assert.ok(gain({ hio: 3 }).includes('Aspirateur à trous')); assert.ok(gain({ elo: 1234 }).includes('Un, deux, trois'));
  assert.ok(gain({ hio: 1 }, 'Puceau').includes('Plus puceau')); assert.ok(!gain({ hio: 1 }).includes('Plus puceau')); assert.ok(gain({ shots: [tir({ wet: true })] }, 'Canard').includes('Canard laqué'));
});
test('un titre gagné attend sa révélation, une seule fois', () => {
  const p = pr.freshProfile(); assert.ok(earn(p, 'Pigeon')); assert.ok(!earn(p, 'Pigeon')); assert.deepEqual(p.fresh, ['Pigeon']); assert.equal(p.titles.filter((t) => t === 'Pigeon').length, 1);
  const old = pr.hydrate({ xp: 0, titles: ['Apprenti', 'Canard'], title: 'Canard' } as never); assert.ok(old.titles.includes('Canard')); assert.equal(old.title, 'Canard'); assert.deepEqual(old.odd, {});
});
test('les adversaires virtuels portent un titre stable et varié', () => { const l = Array.from({ length: 60 }, (_, i) => botTitle('bot' + i, 20)); assert.equal(botTitle('bot3', 20), l[3]); assert.ok(new Set(l).size > 25); });
