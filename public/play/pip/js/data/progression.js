import { DICE, DICE_IDS } from './dice.js';
import { MAPS } from './maps.js';

// Récompenses de record, triées par vague terminée.
export const MILESTONES = [
  ...DICE_IDS.filter((id) => DICE[id].unlock).map((id) => ({ wave: DICE[id].unlock, type: 'die', id })),
  ...Object.keys(MAPS).filter((id) => MAPS[id].unlock).map((id) => ({ wave: MAPS[id].unlock, type: 'map', id })),
].sort((a, b) => a.wave - b.wave);

// Cristaux d'une partie : même une défaite rapide rapporte.
export function crystalsFor({ cleared, bosses, previousBest }) {
  const base = 3 + cleared * 2;
  const depth = Math.floor((cleared * cleared) / 12);
  const boss = bosses * 6;
  const record = Math.max(0, cleared - previousBest) * 2;
  return { base, depth, boss, record, total: base + depth + boss + record };
}

// Améliorations permanentes, achetées avec les cristaux gagnés en jouant.
export const UPGRADES = {
  deck: { name: 'Composition', text: 'Un dé de plus dans la composition', costs: [40, 150], show: (n) => `${3 + n} dés` },
  energy: { name: 'Réserve', text: '+15 d’énergie au départ', costs: [25, 60, 120], show: (n) => `${100 + 15 * n}` },
  lives: { name: 'Vitalité', text: '+2 points de vie au départ', costs: [30, 70, 140], show: (n) => `${20 + 2 * n}` },
  reroll: { name: 'Seconde chance', text: 'Une relance des choix par partie', costs: [50, 130], show: (n) => `${n}` },
};
export const BASE_DECK = 3;

// Maîtrise d'une famille : petit bonus permanent, plafonné pour rester un coup de pouce.
export const MASTERY = { max: 5, bonus: 0.03, cost: (n) => 15 + 15 * n };
