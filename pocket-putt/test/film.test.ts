/** Replays : une rencontre entière, avec les nouveaux atouts, se rejoue exactement comme elle s'est jouée. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { newMatch, playOut } from '../src/shared/match.ts';
import { filmOf, highlights, rerun, sigOf, valid } from '../src/shared/film.ts';
import { POWER_IDS } from '../src/shared/data.ts';
import { rng, own } from './partie.ts';
test('un replay rejoue chaque tir à l’identique, et se périme si le terrain change', () => {
  let takes = 0, best = 0, size = 0;
  for (let k = 0; k < 6; k++) {
    const r = rng(k * 37 + 3), size2 = k % 3 + 1, mode = (['duel', 'duo', 'trio'] as const)[k % 3], slot = (i: number) => ({ uid: i ? null : 'u', name: 'n' + i, avatar: '', ball: 'atlas', lvl: 1, team: i < size2 ? 0 : 1, P: own(1400 + 100 * i, 0), powers: [POWER_IDS[9 + ((k + i) % 6)], POWER_IDS[9 + ((k + i + 2) % 6)]], bot: { diff: 1, profile: i % 5, r: 1400 } });
    const ends: number[][] = [], m = newMatch({ id: 'x', room: '', mode, kind: 'friendly', std: false, bo: 2, mort: true, slots: Array.from({ length: size2 * 2 }, (_, i) => slot(i)) as never, courses: k % 2 ? ['g-archipel', 'maree'] : ['lac', 'g-canyon'] }); const g = playOut(m, r); while (!g.next().done);
    const f = JSON.parse(JSON.stringify(filmOf(m, 0, 1))) as ReturnType<typeof filmOf>; size = Math.max(size, JSON.stringify(f).length); assert.ok(f.takes.length > 2 && valid(f)); takes += f.takes.length;
    // Chaque tir repart de l'endroit où le précédent a laissé les balles : le résultat recalculé doit tomber sur les positions enregistrées ensuite.
    f.takes.forEach((t, i) => { const res = rerun(f, t); ends.push([res.x, res.y]); const n = f.takes[i + 1]; if (!n || n[0] !== t[0]) return; const me = n[1] === t[1] ? [n[2], n[3]] : n[8].find((o) => o[0] === t[1])?.slice(1, 3); if (me && !res.water && !f.slots[n[1]].powers.includes('echange') && !f.slots.some((s) => s.powers.includes('echange'))) assert.deepEqual(me, [res.x, res.y], `tir ${i}`); });
    for (const h of highlights(f, 0)) { best++; assert.ok(h.film.tag && h.film.takes.length === 1 && rerun(h.film, h.film.takes[0]).end > 0 && valid(h.film)); }
    f.sig[0] = 'autre'; assert.ok(!valid(f));
  }
  assert.equal(sigOf('lac'), sigOf('lac')); assert.notEqual(sigOf('lac'), sigOf('maree')); console.log(takes, 'tirs,', best, 'beaux coups, film le plus lourd', size, 'octets'); assert.ok(size < 20000);
});
test('l’empreinte du moteur ne bouge qu’avec le moteur : les replays déjà enregistrés restent visibles', () => {
  assert.equal(sigOf('cascade').split('.')[0], '1kdthh7', 'le moteur a changé : les replays existants seraient masqués. Si c’est voulu, mettre cette valeur à jour.');
});
