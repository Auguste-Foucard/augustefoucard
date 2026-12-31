/** Départ avec une seule balle, puis succès de collection, y compris ceux des événements. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BALLS, RARITIES } from '../src/shared/data.ts';
import { EVENTS } from '../src/shared/events.ts';
import { ACH, checkAch, freshProfile, noGains, openChest, ownedBalls } from '../src/shared/progress.ts';

test('on commence avec une seule balle, commune', () => {
  const p = freshProfile(); assert.deepEqual(Object.keys(p.balls), ['atlas']); assert.equal(RARITIES[BALLS.find((b) => b.id === p.ball)!.rar].name, 'Commune');
  openChest(p, 0, Math.random); assert.equal(ownedBalls(p), 2, 'un coffre donne une balle');
});
test('chaque collection complète, événement compris, donne son succès une seule fois', () => {
  for (const e of EVENTS.values()) {
    const p = freshProfile(), id = 'col_' + e.id, l = e.balls; for (const b of l.slice(1)) p.balls[b.id] = { lvl: 1 }; let g = noGains(); checkAch(p, g, 1); assert.ok(!p.ach[id]); assert.deepEqual(ACH[id].n!(p), [l.length - 1, l.length]);
    p.balls[l[0].id] = { lvl: 1 }; g = noGains(); const gems = p.gems; checkAch(p, g, 2); assert.equal(p.ach[id], 2); assert.ok(g.ach.includes(e.name)); assert.equal(p.gems, gems + 25); g = noGains(); checkAch(p, g, 3); assert.deepEqual(g.ach, []);
  }
  const p = freshProfile(); for (const b of BALLS) p.balls[b.id] = { lvl: 1 }; checkAch(p, noGains(), 1); for (const k of ['balls3', 'set0', 'set1', 'set2', 'set3', 'set4', 'nuit', 'glace', 'feu', 'balls30']) assert.ok(p.ach[k], k);
});
test('La Reine ♡ ne se gagne pas, ne s’achète pas et ne manque à personne', async () => {
  const { openChest, buy, giveBall, ownedBalls } = await import('../src/shared/progress.ts') as any, p = freshProfile(); p.gems = 1e9;
  for (let i = 0; i < 6000 || (!p.balls.roi && i < 90000); i++) { p.chests = [5]; openChest(p, 0, Math.random); } assert.ok(p.balls.roi); assert.ok(!p.balls.reine);
  assert.equal(buy(p, 'ball', 'reine'), 'Article inconnu.'); const n = ownedBalls(p); assert.deepEqual(giveBall(p, 'reine'), { id: 'reine', rar: 6, isNew: true, shards: 0 }); assert.equal(ownedBalls(p), n); assert.equal(giveBall(p, 'reine').isNew, false); assert.equal(giveBall(p, 'rien'), null);
});
