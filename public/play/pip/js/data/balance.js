// Réglages globaux. Tout l'équilibrage général se modifie ici.
export const BALANCE = {
  lives: 20,
  energy: 100,
  summonCost: 30,
  summonStep: 5,
  maxLevel: 6,

  // Multiplicateurs par niveau (1 → 6). Un niveau vaut MOINS que deux dés du niveau
  // précédent (≈ ×1,75) : fusionner libère de la place, mais coûte de la puissance brute.
  levelDamage: [1, 1.6, 2.5, 3.9, 6.0, 9.2],
  levelRate: [1, 1.1, 1.21, 1.33, 1.46, 1.6],
  levelRange: 5, // portée gagnée par niveau

  // Amélioration d'une famille pendant la partie.
  upgradeMax: 20,
  upgradeCost: (n) => 50 + 30 * n + 4 * n * n,

  // Recyclage d'un dé : énergie rendue selon le niveau.
  recycle: [10, 22, 46, 95, 190, 380],

  waveBonus: (w) => 30 + 5 * w,

  // Points de vie d'un ennemi standard à la vague w.
  enemyHp: (w) => 24 * (1 + 0.24 * (w - 1)) * Math.pow(1.06, Math.min(w, 30) - 1) * Math.pow(1.035, Math.max(0, w - 30)),
  // Blindage : dégâts réels = d² / (d + blindage). Les gros coups passent mieux.
  enemyArmor: (w) => 5 + 1.1 * w,

  neighbourDistance: 56,
  // Harmonie : bonus de dégâts par famille présente sur le terrain au-delà de la troisième.
  harmonyFrom: 3,
  harmony: 0.12,
  safeSummons: 3, // les premières invocations sont toujours des dés d'attaque

  perkEvery: 5,
  luckyMax: 3, // la chance ne fait plus monter un dé au-delà de ce niveau
  critMerge: 0.08, // chance qu'une fusion saute un niveau
  // Les vagues partent seules ; toucher ▶ avant la fin rapporte de l'énergie.
  autoFirst: 12, auto: 7, earlyBonus: 2,
  moveStun: 1.2, // un dé déplacé en plein combat met ce temps à se réveiller
  chapterEnd: 30,
};
