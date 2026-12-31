// Cadeau du Nouvel An : dates à la seconde, une seule fois, contenu exact, rien d'autre ne change.
import test from 'node:test'; import assert from 'node:assert/strict';
import { feteOpen, NOUVEL_AN as F, takeFete } from '../src/shared/fetes.ts'; import { CHESTS, freshProfile, hydrate, openChest } from '../src/shared/progress.ts'; import { allTitles, CHEST_TITLES, SECRETS } from '../src/shared/titres.ts';
test('de minuit le 1er au 7 janvier inclus, heure de Paris', () => {
  const at = (n: number) => new Date(n).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' }); assert.match(at(F.start), /^01\/01\/2027 00:00:00/); assert.match(at(F.end - 1), /^07\/01\/2027 23:59:59/);
  for (const [n, ok] of [[F.start - 1, false], [F.start, true], [F.end - 1, true], [F.end, false]] as const) { const p = freshProfile(); assert.equal(feteOpen(p, n), ok); const s = JSON.stringify(p), r = takeFete(p, n); assert.equal(r === null, ok); if (!ok) assert.equal(JSON.stringify(p), s, 'refus : rien ne bouge'); }
});
test('contenu exact, une seule fois, même après une sauvegarde', () => {
  let p = freshProfile(); const q = freshProfile(); assert.equal(takeFete(p, F.start), null); assert.equal(p.coins - q.coins, 2027); assert.equal(p.gems - q.gems, 100); assert.deepEqual(p.chests, [...q.chests, F.chest]); assert.ok(p.titles.includes('Survivant de 2026')); assert.ok(!p.fresh.includes('Survivant de 2026'));
  p = hydrate(JSON.parse(JSON.stringify(p))); const s = JSON.stringify(p); assert.match(takeFete(p, F.start + 5)!, /déjà/); assert.equal(JSON.stringify(p), s);
});
test('titre exclusif', () => { assert.ok(![...allTitles(), ...SECRETS, ...CHEST_TITLES.flat()].includes(F.title)); });
test('le coffre garde ses chances habituelles', () => { const w = CHESTS[F.chest].w, n = [0, 0, 0, 0, 0, 0], N = 40000; for (let i = 0; i < N; i++) { const p = freshProfile(); p.chests = []; takeFete(p, F.start); n[openChest(p, 0, Math.random)!.rar]++; } n.forEach((x, r) => assert.ok(Math.abs((100 * x) / N - w[r]) < 0.9, `${r} : ${(100 * x) / N} pour ${w[r]}`)); assert.ok(w[4] > 0 && w[5] > 0 && w[3] < 50); });
