// Vagues : liste de groupes [type, nombre, intervalle (s), départ (s), multiplicateur de vie].
export const WAVES = [
  /* 1 */ [['standard', 6, 1.5, 0]],
  /* 2 */ [['standard', 9, 1.15, 0]],
  /* 3 */ [['standard', 8, 1.1, 0], ['rapide', 4, 0.8, 7]],
  /* 4 — première horde rapide */ [['rapide', 18, 0.45, 0]],
  /* 5 — mini-boss */ [['standard', 6, 1, 0], ['colosse', 1, 1, 5]],
  /* 6 */ [['standard', 8, 0.9, 0], ['tank', 2, 3, 4]],
  /* 7 */ [['tank', 3, 2.5, 0], ['rapide', 10, 0.5, 6]],
  /* 8 */ [['standard', 16, 0.55, 0], ['tank', 2, 2, 5]],
  /* 9 */ [['rapide', 10, 0.45, 0], ['tank', 4, 2, 3], ['standard', 8, 0.7, 6]],
  /* 10 — Le Titan */ [['standard', 8, 0.9, 0], ['titan', 1, 1, 4]],
  /* 11 — blindés */ [['blinde', 6, 1.2, 0], ['standard', 6, 0.8, 4]],
  /* 12 */ [['blinde', 9, 0.9, 0], ['rapide', 10, 0.4, 7]],
  /* 13 */ [['blinde', 7, 0.9, 0], ['tank', 4, 1.8, 4]],
  /* 14 */ [['blinde', 14, 0.65, 0], ['rapide', 12, 0.4, 6]],
  /* 15 — horde massive */ [['standard', 36, 0.32, 0, 0.8], ['rapide', 20, 0.3, 6, 0.9]],
  /* 16 — capacités spéciales */ [['diviseur', 8, 1.2, 0], ['standard', 8, 0.7, 5]],
  /* 17 */ [['regenerateur', 8, 1.1, 0], ['blinde', 6, 0.9, 5]],
  /* 18 */ [['spectre', 14, 0.7, 0], ['rapide', 10, 0.4, 7]],
  /* 19 */ [['standard', 14, 0.55, 0], ['protecteur', 3, 2.6, 1], ['tank', 3, 2, 4]],
  /* 20 — Le Fragment */ [['diviseur', 5, 1.4, 0], ['fragment', 1, 1, 5]],
  /* 21 */ [['blinde', 10, 0.7, 0], ['protecteur', 3, 2.4, 1], ['spectre', 6, 0.7, 7]],
  /* 22 */ [['tank', 8, 1.2, 0], ['regenerateur', 7, 1, 4]],
  /* 23 */ [['diviseur', 13, 0.7, 0], ['rapide', 16, 0.35, 6]],
  /* 24 */ [['spectre', 12, 0.55, 0], ['blinde', 12, 0.6, 5], ['protecteur', 2, 3, 6]],
  /* 25 — Le Silence */ [['standard', 14, 0.6, 0], ['silence', 1, 1, 5]],
  /* 26 */ [['regenerateur', 12, 0.7, 0], ['protecteur', 4, 2, 1]],
  /* 27 */ [['rapide', 40, 0.24, 0], ['spectre', 12, 0.5, 5]],
  /* 28 */ [['tank', 9, 1, 0], ['blinde', 12, 0.6, 4], ['protecteur', 3, 2.4, 2]],
  /* 29 */ [['diviseur', 12, 0.7, 0], ['regenerateur', 9, 0.7, 5], ['spectre', 10, 0.5, 9]],
  /* 30 — L'Anomalie */ [['blinde', 8, 0.8, 0], ['anomalie', 1, 1, 5], ['protecteur', 2, 4, 8]],
];

// Au-delà du chapitre : modèles qui tournent, avec des effectifs croissants.
const ENDLESS = [
  [['spectre', 12, 0.5, 0], ['tank', 6, 1.2, 4]],
  [['blinde', 16, 0.5, 0], ['protecteur', 3, 2, 1]],
  [['rapide', 34, 0.24, 0], ['diviseur', 8, 0.8, 4]],
  [['regenerateur', 14, 0.6, 0], ['spectre', 8, 0.5, 6]],
  'boss',
  [['standard', 40, 0.25, 0], ['protecteur', 4, 1.8, 1]],
  [['tank', 11, 0.9, 0], ['regenerateur', 8, 0.7, 5]],
  [['diviseur', 14, 0.6, 0], ['blinde', 12, 0.5, 6]],
  [['spectre', 16, 0.4, 0], ['rapide', 20, 0.25, 5], ['protecteur', 3, 2, 2]],
  'boss',
];
const BOSSES = ['titan', 'fragment', 'silence', 'anomalie'];

export function waveDef(n) {
  if (n <= WAVES.length) return WAVES[n - 1];
  const i = n - WAVES.length - 1;
  const tpl = ENDLESS[i % ENDLESS.length];
  const more = 1 + i * 0.012;
  if (tpl === 'boss') {
    const boss = BOSSES[Math.floor(i / 5) % BOSSES.length];
    const guards = ['blinde', 'regenerateur', 'spectre', 'diviseur'][Math.floor(i / 5) % 4];
    return [[guards, Math.round(9 * more), 0.7, 0], [boss, 1, 1, 4]];
  }
  return tpl.map(([t, c, gap, at]) => [t, Math.round(c * more), gap / more, at]);
}
