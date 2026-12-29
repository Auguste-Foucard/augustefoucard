// Règles du jeu : node --test tests/pip/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../public/play/pip/js/engine/game.js';
import { BALANCE as B } from '../../public/play/pip/js/data/balance.js';
import { DICE, DICE_IDS } from '../../public/play/pip/js/data/dice.js';
import { ENEMIES } from '../../public/play/pip/js/data/enemies.js';
import { waveDef } from '../../public/play/pip/js/data/waves.js';
import { EVENTS, GIFTS } from '../../public/play/pip/js/data/events.js';
import { PERKS } from '../../public/play/pip/js/data/perks.js';
import { MAPS } from '../../public/play/pip/js/data/maps.js';
import { MILESTONES, crystalsFor } from '../../public/play/pip/js/data/progression.js';
import { play } from './bot.mjs';

const game = (o = {}) => new Game({ deck: ['impact', 'rafale', 'givre'], ...o });
// Combat sous contrôle : aucune apparition, les ennemis sont posés à la main.
const fight = (o = {}, wave = 1) => { const g = game(o); g.phase = 'wave'; g.wave = wave; g.waveTime = 0; g.queue = [{ type: 'standard', at: 1e9, mul: 1 }]; return g; };
const run = (g, s) => { for (let i = 0; i < s * 60; i++) g.update(1 / 60); };
const nearest = (g, slot) => { const p = g.slots[slot]; let b = 0, bd = 1e9; for (let d = 40; d < g.path.length; d += 4) { const q = g.path.at(d), k = Math.hypot(q.x - p.x, q.y - p.y); if (k < bd) { bd = k; b = d; } } return b; };

test('départ : 20 PV, 100 énergies, 15 emplacements par terrain', () => {
  for (const map of Object.keys(MAPS).filter((m) => !MAPS[m].hidden)) { const g = game({ map }); assert.deepEqual([g.lives, g.energy, g.slots.length], [20, 100, 15]); }
});
test('invocation : un seul geste, le dé tombe sur une place libre, 30 puis +5', () => {
  const g = game();
  assert.ok(g.summon().ok); assert.deepEqual([g.energy, g.dice.length, g.summonCost], [70, 1, 35]);
  g.summon(); assert.equal(g.energy, 35); assert.equal(g.summon().why, 'energy'); assert.equal(g.dice.length, 2);
});
test('terrain plein : invocation refusée, recyclage possible', () => {
  const g = game(); g.energy = 1e4;
  for (let i = 0; i < 15; i++) g.addDie('impact', 1, i);
  assert.equal(g.summon().why, 'full'); g.recycle(g.dice[0]); assert.ok(g.summon().ok);
});
test('fusion : même famille et même niveau seulement, plafond au niveau 6', () => {
  const g = game();
  const a = g.addDie('impact', 1, 0), b = g.addDie('impact', 1, 1), c = g.addDie('rafale', 1, 2), d = g.addDie('impact', 2, 3);
  assert.equal(g.merge(a, c), false); assert.equal(g.merge(a, d), false); assert.equal(g.merge(a, a), false);
  assert.ok(g.merge(a, b)); assert.ok(b.level === 2 || b.level === 3); assert.equal(g.dieAt(0), null); assert.equal(g.dice.length, 3);
  const x = g.addDie('givre', 6, 5), y = g.addDie('givre', 6, 6); assert.equal(g.merge(x, y), false);
});
test('un niveau gagne en puissance mais vaut moins que deux dés', () => {
  for (const id of DICE_IDS) for (let l = 1; l < 6; l++) {
    const p = Game.baseStats(id, l), q = Game.baseStats(id, l + 1);
    assert.ok(q.special >= p.special, id);
    if (DICE[id].dmg) { const r = q.dmg / q.interval / (p.dmg / p.interval); assert.ok(r > 1.4 && r < 2, `${id} ${l} ${r}`); }
  }
});
test('déplacement toujours possible, mais étourdit en combat ; interdit aux dés endormis', () => {
  const g = game(); const a = g.addDie('impact', 1, 0); assert.ok(g.move(a, 4)); assert.equal(a.stun, 0);
  g.startWave(); assert.ok(g.move(a, 0)); assert.ok(a.stun > 0);
  g.blocked.set(0, { warn: 0, off: 1 }); assert.equal(g.move(a, 3), false);
});
test('les vagues partent seules, et lancer tôt rapporte de l’énergie', () => {
  const g = game({ auto: true }); run(g, 20); assert.equal(g.phase, 'prep', 'attend le premier dé');
  g.addDie('impact', 1, 0); run(g, B.autoFirst + 0.2); assert.equal(g.phase, 'wave');
  const h = game({ auto: true }); h.wave = 1; h.toPrep(); const e = h.energy; h.startWave(); assert.equal(h.energy - e, B.auto * B.earlyBonus);
});
test('invité : une famille en plus, différente selon la partie', () => {
  const seen = new Set(); for (let seed = 1; seed < 60; seed++) { const g = game({ seed, guest: true }); assert.equal(new Set(g.deck).size, 4); seen.add(g.guest); }
  assert.ok(seen.size >= 8);
});
test('deux parties ne se ressemblent pas : vagues et boss tirés au sort', () => {
  const plan = (s) => JSON.stringify(Array.from({ length: 30 }, (_, i) => waveDef(i + 1, s).map((g) => g[0])));
  assert.equal(new Set(Array.from({ length: 40 }, (_, s) => plan(s * 977 + 1))).size, 40);
  for (let s = 1; s < 60; s++) {
    const b = [10, 20, 25].map((w) => waveDef(w, s).at(-1)[0]); assert.equal(new Set(b).size, 3);
    for (let w = 7; w < 30; w++) assert.notDeepEqual(waveDef(w, s).map((g) => g[0] + g[1]), waveDef(w - 1, s).map((g) => g[0] + g[1]));
  }
});
test('caractères : chacun a un effet réel', () => {
  const dps = (trait, alone = true) => { const g = game(), a = g.addDie('impact', 1, 0, { trait }); if (!alone) g.addDie('rafale', 1, 1); return a.stats; };
  const n = dps(null);
  assert.ok(dps('costaud').dmg > n.dmg); assert.ok(dps('nerveux').interval < n.interval); assert.ok(dps('curieux').range > n.range); assert.ok(dps('timide').dmg > dps('timide', false).dmg);
  const g = game(), a = g.addDie('impact', 1, 0), d = a.stats.dmg; g.addDie('rafale', 1, 1, { trait: 'copain' }); assert.ok(a.stats.dmg > d);
  const f = fight(), o = f.addDie('impact', 1, 0, { trait: 'gourmand' }), e0 = f.energy; f.kill(f.spawn('standard'), 'direct', o, 1, {}); assert.equal(f.energy - e0, 6); assert.equal(o.kills, 1);
});
test('événements et cadeaux : tous jouables, sans jamais bloquer la vague', () => {
  for (const id of Object.keys(EVENTS)) { const g = game(); g.addDie('impact', 3, 0); g.wave = 5; g.nextEvent = id; g.startWave(); run(g, 25); assert.ok(g.enemies.length + g.queue.length > 0 || g.phase !== 'wave', id); }
  const kinds = new Set(); for (let s = 1; s < 80; s++) { const g = fight({ seed: s }); g.addDie('impact', 1, 0); g.spawn('standard'); g.addGift(null); run(g, 3); kinds.add(g.events.find((e) => e.type === 'gift').id); }
  assert.equal(kinds.size, Object.keys(GIFTS).length);
});
test('La Reine sème des bébés, Le Farceur prévient puis échange deux dés', () => {
  let g = fight(); g.spawn('reine'); run(g, 4); assert.ok(g.enemies.some((e) => e.type === 'bebe'));
  g = fight(); const a = g.addDie('givre', 1, 0), b = g.addDie('rafale', 1, 14); g.spawn('farceur'); run(g, 3.6); assert.ok(g.prank); assert.equal(a.slot, 0); run(g, 1.8); assert.deepEqual([a.slot, b.slot], [14, 0]);
});
test('amélioration de famille : coûte de l’énergie et renforce', () => {
  const g = game(); const a = g.addDie('impact', 1, 0), d = a.stats.dmg; g.energy = 60;
  assert.ok(g.upgrade('impact')); assert.equal(g.energy, 10); assert.ok(a.stats.dmg > d); assert.equal(g.upgrade('impact'), false);
});
test('chaque dé d’attaque blesse un ennemi à portée', () => {
  for (const id of DICE_IDS.filter((d) => DICE[d].dmg)) {
    const g = fight({ deck: [id, 'impact', 'rafale'] }), d = g.addDie(id, 1, 7);
    const e = g.spawn('tank', { mul: 50, dist: nearest(g, 7) - 30 }); run(g, 5);
    assert.ok(e.hp < e.max, id); assert.ok(d.dealt > 0, id);
  }
});
test('Givre ralentit, le Spectre y résiste', () => {
  const slow = (type) => { const g = fight(); g.addDie('givre', 3, 7); const e = g.spawn(type, { mul: 50, dist: nearest(g, 7) }); run(g, 1); return e.slow; };
  assert.ok(slow('standard') > 0.35); assert.ok(slow('spectre') < 0.15);
});
test('le blindage pénalise les petits tirs, pas le poison', () => {
  const g = fight({}, 12), hit = (v, k) => { const e = g.spawn('blinde', { mul: 100 }); return g.damage(e, v, k, null) / v; };
  assert.ok(hit(5, 'direct') < 0.3); assert.ok(hit(60, 'direct') > 0.7); assert.equal(hit(5, 'poison'), 1);
});
test('Détonation touche un groupe, Arc rebondit, Gravité regroupe puis relâche', () => {
  let g = fight(); const d0 = nearest(g, 7);
  let es = [0, 12, 24].map((o) => g.spawn('standard', { mul: 50, dist: d0 + o, lat: 0 })); g.explode(es[1].x, es[1].y, 10, 35, null);
  assert.ok(es.every((e) => e.hp < e.max));
  g = fight(); const a = g.addDie('arc', 1, 7); es = [0, 30, 60].map((o) => g.spawn('standard', { mul: 50, dist: d0 - o, lat: 0 })); g.lightning(a, g.slots[7], es[0]);
  assert.ok(es.every((e) => e.hp < e.max));
  g = fight(); const w = g.addDie('gravite', 1, 7); es = [-40, 0, 40].map((o) => g.spawn('standard', { mul: 50, dist: d0 + o, lat: 0 }));
  run(g, 1); assert.ok(es[2].dist - es[0].dist < 40, 'regroupés'); g.recycle(w); run(g, 0.9); assert.ok(es[0].grip > 0, 'immunité après un puits');
});
test('Résonance renforce ses voisins, sans cumul ; Extraction plafonne par vague', () => {
  const g = game(); const a = g.addDie('impact', 1, 1), d = a.stats.dmg; g.addDie('resonance', 1, 0); const one = a.stats.dmg; assert.ok(one > d);
  g.addDie('resonance', 1, 2); assert.equal(a.stats.dmg, one);
  const h = fight(); h.addDie('extraction', 1, 0); h.spawn('tank', { mul: 1e4 }); const e0 = h.energy; run(h, 30);
  assert.equal(h.energy - e0, DICE.extraction.pulses * DICE.extraction.special.values[0]);
});
test('Éclipse monte en puissance sur une même cible', () => {
  const g = fight(); g.addDie('eclipse', 1, 7); const e = g.spawn('titan', { mul: 100, dist: nearest(g, 7) - 40 });
  run(g, 1); const first = e.max - e.hp; run(g, 1); assert.ok(e.max - e.hp - first > first * 1.3);
});
test('ennemis : Diviseur, Régénérateur, Protecteur', () => {
  const g = fight(); g.kill(g.spawn('diviseur'), 'direct', null, 1, {}); assert.equal(g.enemies.filter((e) => e.type === 'eclat').length, 3);
  const r = g.spawn('regenerateur'); r.hp /= 2; const h = r.hp; run(g, 1); assert.ok(r.hp > h);
  const p = fight(), n = p.spawn('standard', { dist: 20 }); p.spawn('protecteur', { dist: 20 }); run(p, 2.2); assert.ok(n.shield > 0); assert.equal(p.damage(n, 1, 'direct', null), 0);
});
test('boss : Titan accélère, Fragment se brise, Silence prévient puis endort, Anomalie alterne', () => {
  let g = fight(); const t = g.spawn('titan'); run(g, 1); const a = t.dist; t.hp = t.max * 0.1; run(g, 1); assert.ok(t.dist - a > a * 1.8);
  g = fight(); g.kill(g.spawn('fragment'), 'direct', null, 1, {}); assert.equal(g.enemies.filter((e) => e.type === 'morceau').length, 4);
  g = fight(); g.addDie('impact', 1, 0); g.spawn('silence'); run(g, 4.2); assert.ok(g.blocked.has(0)); assert.equal(g.isBlocked(0), false); run(g, 2.4); assert.ok(g.isBlocked(0)); run(g, 5); assert.equal(g.isBlocked(0), false);
  g = fight(); const n = g.spawn('anomalie'), hit = (k) => g.damage(n, 10, k, null);
  assert.ok(hit('direct') < hit('arc')); n.phase = 1; assert.ok(hit('direct') > hit('arc')); n.phase = 2; assert.ok(hit('direct') > 10);
});
test('défaite à 0 PV, vague close seulement quand tout est sorti', () => {
  const g = game(); g.startWave(); run(g, 5); assert.equal(g.phase, 'wave');
  g.lives = 1; run(g, 90); assert.equal(g.phase, 'over'); assert.equal(g.lives, 0); assert.equal(g.summon().ok, false);
});
test('victoire à la vague 30, puis suite sans fin', () => {
  const g = game(); g.wave = 29; g.startWave(); g.queue = []; g.enemies = []; g.update(1 / 60);
  assert.equal(g.phase, 'victory'); g.continueEndless(); assert.equal(g.phase, 'perk'); g.choosePerk(g.perkChoices[0]); assert.ok(g.startWave()); assert.equal(g.wave, 31);
});
test('choix toutes les cinq vagues : trois options distinctes et utiles', () => {
  for (let seed = 1; seed < 80; seed++) {
    const g = game({ seed }); g.wave = 4; g.startWave(); g.queue = []; g.enemies = []; g.update(1 / 60);
    assert.equal(g.phase, 'perk'); assert.equal(new Set(g.perkChoices).size, 3);
    for (const id of g.perkChoices) assert.ok(!PERKS[id].needs || PERKS[id].needs.some((f) => g.deck.includes(f)));
  }
});
test('améliorations : fusion rentable, emplacement, chaîne', () => {
  const g = game({ deck: ['detonation', 'impact', 'givre'] }), take = (id) => { g.phase = 'perk'; g.perkChoices = [id]; assert.ok(g.choosePerk(id), id); };
  for (const id of Object.keys(PERKS)) take(id); assert.equal(g.slots.length, 16); assert.equal(g.deck.length, 4);
  g.mods.critMerge = -1; g.dice.length = 0;
  const e = g.energy; g.merge(g.addDie('impact', 1, 0), g.addDie('impact', 1, 1)); assert.equal(g.energy - e, 24);
});
test('les trois premières invocations sont toujours des attaquants', () => {
  for (let seed = 1; seed < 100; seed++) { const g = game({ seed, deck: ['resonance', 'extraction', 'impact'] }); g.energy = 999; for (let i = 0; i < 3; i++) assert.equal(g.summon().die.family, 'impact'); }
});
test('sauvegarde : une partie restaurée se poursuit à l’identique', () => {
  const g = game({ seed: 9, guest: true, mirror: true }); g.summon(); g.summon(); g.phase = 'perk'; g.perkChoices = ['terrain']; g.choosePerk('terrain');
  const h = Game.restore(JSON.parse(JSON.stringify(g.serialize())));
  for (const x of [g, h]) { x.startWave(); run(x, 60); }
  assert.deepEqual(h.serialize(), g.serialize()); assert.equal(h.slots.length, 16);
});
test('données : vagues valides jusqu’à 100, types introduits un à un', () => {
  const seen = new Set();
  for (let w = 1; w <= 100; w++) for (const [type, n, gap] of waveDef(w)) { assert.ok(ENEMIES[type] && n > 0 && gap > 0, `vague ${w}`); if (w <= 30) seen.add(type); }
  for (let s = 0; s < 40; s++) for (let w = 1; w <= 30; w++) waveDef(w, s).forEach(([t]) => seen.add(t));
  for (const t of Object.keys(ENEMIES).filter((k) => !ENEMIES[k].hidden)) assert.ok(seen.has(t), t);
  for (let s = 0; s < 40; s++) { assert.ok(waveDef(5, s).some((g) => g[0] === 'colosse')); assert.equal(waveDef(30, s).at(-1)[0], 'anomalie'); }
});
test('terrains : aucun emplacement ne chevauche le chemin ou un voisin', () => {
  for (const id in MAPS) { if (MAPS[id].hidden) continue; const g = game({ map: id }), all = [...MAPS[id].slots, ...MAPS[id].extra];
    all.forEach(([x, y], i) => {
      for (let k = 0; k < g.path.xs.length; k++) assert.ok(Math.max(Math.abs(g.path.xs[k] - x), Math.abs(g.path.ys[k] - y)) > 33, `${id} ${i}`);
      all.forEach(([a, b], j) => assert.ok(j <= i || Math.max(Math.abs(a - x), Math.abs(b - y)) >= 43, `${id} ${i}/${j}`));
    }); }
});
test('progression : déblocages demandés, cristaux même en perdant', () => {
  const m = Object.fromEntries(MILESTONES.map((x) => [x.id, x.wave]));
  assert.deepEqual(m, { detonation: 5, venin: 10, resonance: 15, extraction: 20, arc: 25, spirale: 30, orbite: 40, gravite: 50, prisme: 60, eclipse: 75 });
  assert.ok(crystalsFor({ cleared: 0, bosses: 0, previousBest: 50 }).total > 0);
});
test('équilibrage : un débutant passe le premier mini-boss, le chapitre reste un défi', () => {
  const med = (o) => Array.from({ length: 9 }, (_, i) => play({ ...o, seed: i * 17 + 3 }).cleared).sort((a, b) => a - b)[4];
  const novice = med({ skill: 'debutant', guest: true }), good = med({ guest: true });
  assert.ok(novice >= 7 && novice <= 24, `débutant ${novice}`); assert.ok(good >= 17 && good <= 40, `bon joueur ${good}`);
});
