// Vagues tirées au sort à chaque partie dans des réserves par palier.
// Groupe : [type, nombre, intervalle (s), départ (s), multiplicateur de vie].
import { Rng } from '../engine/rng.js';

// [de, à, croissance par vague au-delà de « de », variantes]
const STAGES = [
  [1, 1, 0, [[['standard', 6, 1.4, 0]], [['standard', 4, 1.3, 0], ['standard', 3, 0.5, 6]]]],
  [2, 2, 0, [[['standard', 9, 1.1, 0]], [['standard', 6, 1, 0], ['sauteur', 2, 1.4, 5]]]],
  [3, 3, 0, [[['standard', 8, 1.1, 0], ['rapide', 4, 0.8, 7]], [['sauteur', 5, 1.1, 0], ['standard', 6, 0.9, 3]], [['rapide', 9, 0.9, 0]]]],
  [4, 4, 0, [[['rapide', 18, 0.45, 0]], [['rapide', 8, 0.25, 0], ['rapide', 10, 0.25, 6]], [['rapide', 12, 0.4, 0], ['sauteur', 5, 0.8, 4]]]],
  [5, 5, 0, [[['standard', 6, 1, 0], ['colosse', 1, 1, 5]], [['colosse', 1, 1, 0], ['rapide', 9, 0.5, 6]], [['colosse', 2, 7, 2, 0.6], ['standard', 5, 1, 0]]]],
  [6, 9, 0.12, [
    [['standard', 8, 0.8, 0], ['tank', 2, 3, 4]], [['tank', 3, 2.4, 0], ['rapide', 9, 0.5, 6]], [['sauteur', 12, 0.7, 0]],
    [['rapide', 9, 0.45, 0], ['standard', 8, 0.7, 4]], [['tank', 4, 1.8, 0], ['sauteur', 4, 0.9, 4]],
    [['standard', 18, 0.4, 0, 0.8]], [['voleur', 2, 4, 3], ['standard', 12, 0.7, 0]],
  ]],
  [11, 14, 0.12, [
    [['blinde', 6, 1.1, 0], ['standard', 6, 0.8, 4]], [['blinde', 8, 0.9, 0], ['rapide', 9, 0.4, 7]], [['blinde', 6, 0.9, 0], ['tank', 3, 1.8, 4]],
    [['blinde', 11, 0.55, 0]], [['sauteur', 9, 0.6, 0], ['blinde', 6, 0.8, 4]], [['voleur', 2, 4, 2], ['blinde', 8, 0.8, 0]],
  ]],
  [15, 15, 0, [[['standard', 36, 0.32, 0, 0.8], ['rapide', 20, 0.3, 6, 0.9]], [['sauteur', 30, 0.32, 0, 0.75], ['standard', 14, 0.3, 7, 0.8]], [['bebe', 60, 0.18, 0], ['tank', 5, 1.6, 2]]]],
  [16, 19, 0.1, [
    [['diviseur', 8, 1.1, 0], ['standard', 8, 0.7, 5]], [['regenerateur', 8, 1, 0], ['blinde', 5, 0.9, 5]], [['spectre', 14, 0.65, 0], ['rapide', 8, 0.4, 7]],
    [['standard', 14, 0.5, 0], ['protecteur', 3, 2.4, 1]], [['diviseur', 6, 1, 0], ['spectre', 7, 0.6, 5]], [['sauteur', 12, 0.55, 0], ['regenerateur', 5, 1, 4]], [['voleur', 3, 3, 1], ['spectre', 11, 0.6, 0]],
  ]],
  [21, 29, 0.045, [
    [['blinde', 10, 0.65, 0], ['protecteur', 3, 2.4, 1], ['spectre', 6, 0.7, 7]], [['tank', 8, 1.1, 0], ['regenerateur', 7, 0.9, 4]], [['diviseur', 13, 0.65, 0], ['rapide', 14, 0.35, 6]],
    [['spectre', 12, 0.5, 0], ['blinde', 10, 0.6, 5], ['protecteur', 2, 3, 6]], [['regenerateur', 11, 0.65, 0], ['protecteur', 4, 2, 1]], [['rapide', 34, 0.24, 0], ['spectre', 9, 0.5, 5]],
    [['sauteur', 22, 0.4, 0], ['tank', 5, 1.2, 4]], [['bebe', 55, 0.17, 0], ['protecteur', 3, 2, 1], ['diviseur', 5, 0.9, 6]], [['voleur', 4, 2.4, 1], ['blinde', 14, 0.5, 0]],
  ]],
];
const GUARDS = [['standard', 8, 0.9, 0], ['rapide', 9, 0.6, 0], ['sauteur', 7, 0.8, 0], ['blinde', 5, 0.9, 0], ['diviseur', 4, 1.2, 0], ['regenerateur', 5, 1, 0]];
export const BOSSES = ['titan', 'fragment', 'silence', 'reine', 'farceur'];
export const isBossWave = (n) => n === 5 || n % 10 === 0 || (n > 20 && n % 5 === 0);

// Ordre des boss mélangé par partie : jamais deux fois le même avant la vague finale.
function bossFor(n, seed) {
  if (n % 30 === 0) return 'anomalie';
  const r = new Rng(seed ^ 0x51ed), order = [...BOSSES];
  for (let i = order.length - 1; i > 0; i--) { const j = r.int(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  return order[(n < 25 ? n / 10 - 1 : n / 5 - 3) % order.length];
}
export function waveDef(n, seed = 1) {
  const r = new Rng((seed + n * 7919) >>> 0); r.next();
  if (n > 5 && isBossWave(n)) {
    const [t, c, g, a] = r.pick(GUARDS.slice(0, n < 15 ? 3 : 6));
    return [[t, Math.round(c * (1 + Math.max(0, n - 20) * 0.02)), g, a], [bossFor(n, seed), 1, 1, 4]];
  }
  const late = n > 30, stage = late ? STAGES.at(-1) : STAGES.find(([a, b]) => n >= a && n <= b);
  const grow = late ? 1.35 + (n - 30) * 0.014 : 1 + (n - stage[0]) * stage[2];
  // Deux vagues voisines ne partagent jamais la même variante.
  const list = stage[3], shift = new Rng(seed + stage[0]).int(list.length);
  const step = [1, 2, 3, 4].find((s) => gcd(s + (seed % 3), list.length) === 1) + (seed % 3);
  const v = list[(shift + (n - stage[0]) * step) % list.length];
  return v.map(([t, c, g, a, h]) => [t, Math.max(1, Math.round(c * grow * (t === 'colosse' ? 1 : 0.9 + r.next() * 0.2))), g / Math.sqrt(grow), a, h ?? 1]);
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
