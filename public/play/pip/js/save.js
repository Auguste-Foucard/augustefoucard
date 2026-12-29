// Sauvegarde locale. Sans stockage disponible (navigation privée), le jeu reste jouable.
import { DICE, DICE_IDS } from './data/dice.js';
import { MAPS } from './data/maps.js';
import { UPGRADES, BASE_DECK, MASTERY, crystalsFor } from './data/progression.js';

const KEY = 'pip.save.v1';
const fresh = () => ({
  crystals: 0, best: 0, games: 0, deck: ['impact', 'rafale', 'givre'], map: 'ruban',
  upgrades: { deck: 0, energy: 0, lives: 0, reroll: 0 }, mastery: {}, seen: {}, tips: {}, sound: true, speed: 1, run: null, fresh: [],
});
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && typeof raw === 'object') { const f = fresh(); return { ...f, ...raw, upgrades: { ...f.upgrades, ...raw.upgrades } }; }
  } catch { /* sauvegarde absente ou illisible */ }
  return fresh();
}
export const save = load();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* stockage indisponible */ } }

export const isUnlocked = (id) => save.best >= DICE[id].unlock;
export const mapUnlocked = (id) => !MAPS[id].hidden && save.best >= MAPS[id].unlock;
export const deckSize = () => BASE_DECK + save.upgrades.deck;
export const runMeta = () => ({ energy: 15 * save.upgrades.energy, lives: 2 * save.upgrades.lives, rerolls: save.upgrades.reroll, mastery: { ...save.mastery } });

export function toggleDeck(id) {
  const i = save.deck.indexOf(id);
  if (i >= 0) { if (save.deck.length <= BASE_DECK) return 'min'; save.deck.splice(i, 1); } else {
    if (!isUnlocked(id)) return 'locked';
    if (save.deck.length >= deckSize()) return 'full';
    save.deck.push(id);
  }
  persist(); return null;
}
export function swapDeck(index, id) {
  const at = save.deck.indexOf(id);
  if (at >= 0) [save.deck[at], save.deck[index]] = [save.deck[index], id];
  else save.deck[index] = id;
  persist();
}
export function buyUpgrade(id) {
  const cost = UPGRADES[id].costs[save.upgrades[id]];
  if (cost === undefined || save.crystals < cost) return false;
  save.crystals -= cost; save.upgrades[id]++; persist(); return true;
}
export function buyMastery(id) {
  const n = save.mastery[id] || 0;
  if (n >= MASTERY.max || save.crystals < MASTERY.cost(n) || !isUnlocked(id)) return false;
  save.crystals -= MASTERY.cost(n); save.mastery[id] = n + 1; persist(); return true;
}
// Partie d'une ancienne version : elle ne peut pas reprendre, mais ses cristaux sont versés.
if (save.run && save.run.v !== 2) { save.crystals += crystalsFor({ cleared: save.run.cleared || 0, bosses: save.run.bosses || 0, previousBest: save.run.prevBest ?? save.best }).total; save.run = null; persist(); }
// Une sauvegarde modifiée à la main ou ancienne ne doit jamais bloquer le jeu.
save.deck = [...new Set(save.deck)].filter((id) => DICE_IDS.includes(id) && isUnlocked(id)).slice(0, deckSize());
for (const id of DICE_IDS) if (save.deck.length < BASE_DECK && !save.deck.includes(id)) save.deck.push(id);
if (!MAPS[save.map] || !mapUnlocked(save.map)) save.map = 'ruban';
