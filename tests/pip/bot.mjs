// Joueurs automatiques pour mesurer la difficulté et l'économie.
import { Game } from '../../public/play/pip/js/engine/game.js';
import { DICE } from '../../public/play/pip/js/data/dice.js';

const DT = 1 / 30;
// Longueur de chemin couverte depuis un emplacement pour une portée donnée.
function coverage(g, slot, range) {
  const p = g.slots[slot]; let n = 0;
  for (let i = 0; i < g.path.xs.length; i += 4) if ((g.path.xs[i] - p.x) ** 2 + (g.path.ys[i] - p.y) ** 2 < range * range) n++;
  return n;
}
const PRIORITY = ['folie', 'critique', 'doublon', 'popcorn', 'tombola', 'noel', 'cadence', 'puissance', 'essaim', 'portee', 'bris', 'chaine', 'contagion', 'coupdegrace', 'forge', 'rabais', 'chance', 'famille', 'terrain', 'sommet', 'coeur', 'chasse', 'interets', 'solitaire'];

// skill : 'debutant' (place au hasard, n'améliore pas, fusionne tout de suite) ou 'bon'.
export function think(g, skill, rnd) {
  const good = skill === 'bon';
  if (g.phase === 'perk') { const c = g.perkChoices; g.choosePerk(good ? [...c].sort((a, b) => PRIORITY.indexOf(a) - PRIORITY.indexOf(b))[0] : c[Math.floor(rnd() * c.length)]); return; }
  for (let guard = 0; guard < 60; guard++) {
    // Fusions : le bon joueur attend d'avoir besoin de place.
    if (!good || g.freeSlots.length <= 1) {
      let done = false;
      const D = [...g.dice].sort((a, b) => a.level - b.level);
      for (const a of D) { const b = D.find((x) => g.canMerge(a, x)); if (b) { g.merge(a, b); done = true; break; } }
      if (done) continue;
      if (!g.freeSlots.length) { if (good) { const w = D.find((d) => d.level === 1); if (w && g.energy > g.summonCost + 60) { g.recycle(w); continue; } } }
    }
    if (good) {
      const up = g.deck.filter((f) => DICE[f].up.dmg || g.dice.some((d) => d.family === f)).map((f) => {
        const own = g.dice.filter((d) => d.family === f).reduce((s, d) => s + d.dealt + 1, 0), c = g.upgradeCost(f);
        return c === null ? null : { f, c, v: own / c / (1 + 0.2 * g.ups[f]) };
      }).filter(Boolean).sort((a, b) => b.v - a.v)[0];
      if (up && g.dice.length >= 7 && up.c <= g.summonCost * 1.15) { if (g.energy >= up.c) { g.upgrade(up.f); continue; } else return; }
    }
    if (!g.canSummon()) {
      const { die } = g.summon(), f = DICE[die.family];
      // Le bon joueur déplace le nouveau venu là où il couvre le plus de chemin.
      if (good && f.range) {
        const near = (i) => g.dice.filter((d) => d !== die && Math.hypot(g.slots[d.slot].x - g.slots[i].x, g.slots[d.slot].y - g.slots[i].y) < 80).length;
        const val = (i) => (f.kind === 'support' ? near(i) : coverage(g, i, f.range));
        const best = [...g.freeSlots, die.slot].sort((a, b) => val(b) - val(a))[0];
        if (best !== die.slot) g.move(die, best);
      }
      continue;
    }
    if (g.canSummon() === 'full' && good) { const up = g.deck.map((f) => [f, g.upgradeCost(f)]).filter((x) => x[1] !== null).sort((a, b) => a[1] - b[1])[0]; if (up && g.upgrade(up[0])) continue; }
    return;
  }
}
export function play({ skill = 'bon', deck = ['impact', 'rafale', 'givre'], map = 'ruban', seed = 1, meta = {}, max = 80, guest = false, mirror = false, log } = {}) {
  const g = new Game({ deck, map, seed, meta, guest, mirror });
  let s = seed * 7919; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let ticks = 0;
  const per = [];
  while (g.phase !== 'over' && g.cleared < max) {
    if (g.phase === 'victory') g.continueEndless();
    think(g, skill, rnd);
    if (g.phase === 'prep') g.startWave();
    let i = 0;
    while (g.phase === 'wave') { g.update(DT); ticks++; if (++i % 60 === 0 && skill === 'bon') think(g, skill, rnd); g.events.length = 0; if (i > 30 * 900) throw new Error('vague interminable ' + g.wave); }
    per.push({ w: g.wave, lives: g.lives, s: Math.round(i * DT), e: g.energy, sum: g.summons });
    if (log) log(per.at(-1), g);
  }
  return { g, cleared: g.cleared, seconds: ticks * DT, per };
}
