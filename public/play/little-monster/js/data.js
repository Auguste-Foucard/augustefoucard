// Données d'équilibrage : niveaux, interactions, arbre de pouvoirs, boutique.
// Tout ce qui se règle (coûts, effets, seuils) est ici pour faciliter les mises à jour.

export const STATS = [
  { id: 'happy', label: 'Bonheur', color: '#ffb3c7' },
  { id: 'energy', label: 'Énergie', color: '#ffd98a' },
  { id: 'trust', label: 'Confiance', color: '#9fd8ff' },
  { id: 'fear', label: 'Peur', color: '#b9a6e8' },
  { id: 'corruption', label: 'Corruption', color: '#c06cff' },
  { id: 'affection', label: 'Affection', color: '#ff9fb8' },
];

/** Cinq niveaux de corruption. `min` = seuil de la jauge Corruption (0..100). */
export const LEVELS = [
  { n: 1, name: 'Innocence', min: 0 },
  { n: 2, name: 'Inquiétude', min: 15 },
  { n: 3, name: 'Désespoir', min: 35 },
  { n: 4, name: 'Corruption', min: 60 },
  { n: 5, name: 'Irréversible', min: 85 },
];
export const IRREVERSIBLE = 85;
export function levelOf(c) { let l = 1; for (const L of LEVELS) if (c >= L.min) l = L.n; return l; }
/** Position continue 0..4 entre les niveaux (pour faire glisser couleurs et musique en douceur). */
export function levelPos(c) {
  for (let i = LEVELS.length - 1; i >= 0; i--) if (c >= LEVELS[i].min) {
    const next = LEVELS[i + 1]; if (!next) return 4;
    return i + (c - LEVELS[i].min) / (next.min - LEVELS[i].min);
  }
  return 0;
}

/** Une journée va de 8 h à 22 h. Chaque interaction fait avancer l'horloge. */
export const DAY_START = 8, DAY_END = 22;

/** Interactions bienveillantes. hours = temps de la journée consommé. */
export const CARE = [
  { id: 'pet', label: 'Caresser', hours: 0.5, icon: 'hand' },
  { id: 'feed', label: 'Nourrir', hours: 1, icon: 'food' },
  { id: 'play', label: 'Jouer', hours: 1.5, icon: 'ball' },
  { id: 'sleep', label: 'Dormir', hours: 3, icon: 'moon' },
  { id: 'gift', label: 'Cadeau', hours: 1, icon: 'gift' },
  { id: 'reassure', label: 'Rassurer', hours: 1, icon: 'heart' },
];

/** Interactions surnaturelles (débloquées dans l'arbre). Effets de base, modulés par l'état. */
export const POWERS = {
  potion: { short: 'Potion', name: 'Potion de lune', kind: 'Potion', icon: 'potion', hours: 1.5, perDay: 1, fx: { corruption: 5, happy: -2, fear: 3, trust: -2 }, frags: 3,
    desc: 'Un liquide nacré qui fait briller son pelage. Il change de couleur.' },
  murmure: { short: 'Murmure', name: 'Malédiction du murmure', kind: 'Malédiction', icon: 'curse', hours: 1.5, perDay: 1, fx: { corruption: 6, fear: 12, trust: -6, happy: -6 }, frags: 4,
    desc: 'Des voix minuscules lui parlent la nuit. Ses mots se brouillent.' },
  alteration: { short: 'Altérer', name: 'Papier peint vivant', kind: 'Altération', icon: 'wall', hours: 2, perDay: 1, fx: { corruption: 6, fear: 9, happy: -4 }, frags: 5,
    desc: 'La chambre se modifie un peu plus. Les motifs ouvrent les yeux.' },
  ombres: { short: 'Ombres', name: 'Ombres mystérieuses', kind: 'Ombres', icon: 'shadow', hours: 2, perDay: 1, fx: { corruption: 8, fear: 18, trust: -5, happy: -8 }, frags: 7,
    desc: 'De petites ombres s\'installent dans les coins. Elles font apparaître des anomalies.' },
  metamorphose: { short: 'Mutation', name: 'Élixir de métamorphose', kind: 'Transformation', icon: 'morph', hours: 2.5, perDay: 1, fx: { corruption: 9, happy: -8, trust: -6, fear: 8 }, frags: 8,
    desc: 'Il lui pousse quelque chose de nouveau. Ça ne repartira pas.' },
  distorsion: { short: 'Fêlure', name: 'Fêlure du réel', kind: 'Distorsion', icon: 'glitch', hours: 2, perDay: 1, fx: { corruption: 8, fear: 11, happy: -5 }, frags: 7,
    desc: 'Le monde se fendille. Il y a plusieurs lui, pendant un instant.' },
  eclipse: { short: 'Éclipse', name: 'Éclipse', kind: 'Ombres', icon: 'eclipse', hours: 3, perDay: 1, fx: { corruption: 13, fear: 22, trust: -8, happy: -12 }, frags: 13,
    desc: 'La lumière s\'éteint entièrement. Quelque chose bouge dans le noir.' },
  oubli: { short: 'Oubli', name: 'Philtre d\'oubli', kind: 'Potion', icon: 'forget', hours: 2, perDay: 1, fx: { corruption: 10, fear: -30, affection: -15, trust: -10 }, frags: 11,
    desc: 'Efface sa peur… et quelques souvenirs avec. Il ne se rappellera plus de certaines choses.' },
  inversion: { short: 'Inversion', name: 'Inversion', kind: 'Distorsion', icon: 'invert', hours: 3, perDay: 1, fx: { corruption: 12, fear: 15, happy: -8 }, frags: 13,
    desc: 'Le haut devient le bas. La chambre se retourne avec lui dedans.' },
  purifier: { short: 'Purifier', name: 'Purification', kind: 'Lueur', icon: 'light', hours: 1.5, perDay: 2, cost: 6, fx: { corruption: -11, fear: -8, trust: 3 }, frags: 0, light: true,
    desc: 'Coûte 6 fragments. Une lumière chaude dissout un peu d\'ombre. Sans effet au-delà de l\'irréversible.' },
};

/** Transformations visibles ajoutées une à une par l'Élixir de métamorphose (puis par la corruption). */
export const FEATURES = [
  { id: 'horns', name: 'Petites cornes' },
  { id: 'eye3', name: 'Troisième œil' },
  { id: 'wings', name: 'Ailes de phalène' },
  { id: 'tail', name: 'Queue d\'épines' },
  { id: 'fangs', name: 'Crocs' },
  { id: 'eyes', name: 'Yeux supplémentaires' },
];

/** Arbre de progression (Fragments d'ombre). x = branche, y = palier. */
export const TREE = [
  { id: 'l1', icon: 'moon', branch: 'lueur', tier: 1, name: 'Veilleuse', cost: 4, desc: 'Le sommeil efface les cauchemars et une grande partie de la peur.' },
  { id: 'l2', branch: 'lueur', tier: 2, name: 'Purification', cost: 10, req: 'l1', unlock: 'purifier', desc: 'Débloque Purification : dépenser des fragments pour dissiper la corruption.' },
  { id: 'l3', icon: 'heart', branch: 'lueur', tier: 3, name: 'Pardon', cost: 22, req: 'l2', desc: 'Rassurer agit même quand l\'ombre est profonde et réduit un peu la corruption.' },
  { id: 'o1', branch: 'ombre', tier: 1, name: 'Murmure', cost: 5, unlock: 'murmure', desc: 'Débloque la Malédiction du murmure.' },
  { id: 'o2', branch: 'ombre', tier: 2, name: 'Ombres', cost: 14, req: 'o1', unlock: 'ombres', desc: 'Débloque les Ombres mystérieuses.' },
  { id: 'o3', branch: 'ombre', tier: 3, name: 'Éclipse', cost: 30, req: 'o2', unlock: 'eclipse', desc: 'Débloque l\'Éclipse.' },
  { id: 'a1', branch: 'alchimie', tier: 1, name: 'Potion de lune', cost: 5, unlock: 'potion', desc: 'Débloque la Potion de lune.' },
  { id: 'a2', branch: 'alchimie', tier: 2, name: 'Métamorphose', cost: 15, req: 'a1', unlock: 'metamorphose', desc: 'Débloque l\'Élixir de métamorphose.' },
  { id: 'a3', branch: 'alchimie', tier: 3, name: 'Oubli', cost: 28, req: 'a2', unlock: 'oubli', desc: 'Débloque le Philtre d\'oubli.' },
  { id: 'r1', branch: 'reel', tier: 1, name: 'Papier vivant', cost: 6, unlock: 'alteration', desc: 'Débloque l\'altération de la chambre.' },
  { id: 'r2', branch: 'reel', tier: 2, name: 'Fêlure', cost: 16, req: 'r1', unlock: 'distorsion', desc: 'Débloque la Fêlure du réel.' },
  { id: 'r3', branch: 'reel', tier: 3, name: 'Inversion', cost: 32, req: 'r2', unlock: 'inversion', desc: 'Débloque l\'Inversion.' },
  { id: 'p1', icon: 'eye', branch: 'oeil', tier: 1, name: 'Œil attentif', cost: 7, desc: 'Une anomalie de plus apparaît chaque jour.' },
  { id: 'p2', icon: 'frag', branch: 'oeil', tier: 2, name: 'Moisson', cost: 18, req: 'p1', desc: 'Les anomalies rapportent 50 % de fragments en plus.' },
  { id: 'p3', icon: 'sparkle', branch: 'oeil', tier: 3, name: 'Clairvoyance', cost: 26, req: 'p2', desc: 'Les souvenirs cachés brillent plus fort et restent plus longtemps.' },
];
export const BRANCHES = [
  { id: 'lueur', name: 'Lueur', color: '#ffe2a8' },
  { id: 'oeil', name: 'Regard', color: '#a8e6ff' },
  { id: 'alchimie', name: 'Alchimie', color: '#c9a8ff' },
  { id: 'ombre', name: 'Ombre', color: '#9b7bd6' },
  { id: 'reel', name: 'Réalité', color: '#ff9fd0' },
];

/** Boutique. cur: 'stars' (★) ou 'frags' (◆, Bazar étrange). */
export const SHOP = [
  // Nourriture (consommable)
  { id: 'biscuit', cat: 'food', name: 'Biscuit étoile', price: 4, fx: { energy: 10, happy: 4 }, desc: 'Croustillant, en forme d\'étoile.' },
  { id: 'lait', cat: 'food', name: 'Lait de nuage', price: 9, fx: { energy: 22, happy: 5, fear: -3 }, desc: 'Tiède et léger. Calme un peu.' },
  { id: 'baie', cat: 'food', name: 'Baie de lune', price: 12, fx: { energy: 12, happy: 12 }, desc: 'Son fruit préféré, il ne le sait pas encore.' },
  { id: 'gateau', cat: 'food', name: 'Gâteau arc-en-ciel', price: 24, fx: { energy: 25, happy: 18, affection: 4 }, desc: 'Pour les grands jours.' },
  // Cadeaux (consommés, restent exposés dans la chambre)
  { id: 'ruban', cat: 'gift', name: 'Ruban rose', price: 18, fx: { affection: 10, happy: 8, trust: 3 }, desc: 'Il le portera sur l\'oreille.' },
  { id: 'fleurs', cat: 'gift', name: 'Couronne de fleurs', price: 30, fx: { affection: 12, happy: 10, trust: 4 }, desc: 'Des fleurs qui ne fanent jamais. Normalement.' },
  { id: 'lapin', cat: 'gift', name: 'Peluche lapin', price: 42, fx: { affection: 16, happy: 12, fear: -8, trust: 5 }, desc: 'Un ami pour les nuits difficiles.' },
  { id: 'neige', cat: 'gift', name: 'Boule à neige', price: 55, fx: { affection: 15, happy: 14, trust: 5 }, desc: 'Une petite maison sous la neige. Quelqu\'un vit dedans ?' },
  { id: 'boite', cat: 'gift', name: 'Boîte à musique', price: 85, fx: { affection: 22, happy: 16, fear: -10, trust: 8 }, desc: 'Elle joue votre mélodie. Il s\'en souviendra.' },
  // Jouets (permanents)
  { id: 'pelote', cat: 'toy', name: 'Pelote de laine', price: 28, desc: 'Roule moins vite, mais il adore la rattraper.', toy: true },
  { id: 'etoile', cat: 'toy', name: 'Étoile rebondissante', price: 58, desc: 'Rebondit très haut et rapporte plus d\'étoiles.', toy: true },
  // Décorations (permanentes)
  { id: 'coussins', cat: 'decor', name: 'Coussins moelleux', price: 32, desc: 'Une cachette douce. +Bonheur au réveil.' },
  { id: 'plante', cat: 'decor', name: 'Petite plante', price: 30, desc: 'Elle pousse si tout va bien.' },
  { id: 'guirlande', cat: 'decor', name: 'Guirlande lumineuse', price: 45, desc: 'Des petites lumières chaudes. −Peur chaque matin.' },
  { id: 'tapis', cat: 'decor', name: 'Tapis nuage', price: 50, desc: 'Moelleux sous les pattes.' },
  { id: 'mobile', cat: 'decor', name: 'Mobile d\'étoiles', price: 60, desc: 'Tourne doucement au-dessus du lit. +Énergie la nuit.' },
  { id: 'veilleuse', cat: 'decor', name: 'Veilleuse lune', price: 70, desc: 'Une lune qui veille. La peur baisse plus vite la nuit.' },
  // Bazar étrange (fragments)
  { id: 'bougie', cat: 'odd', cur: 'frags', name: 'Bougie noire', price: 6, fx: { affection: 6, fear: 6, corruption: 4 }, gift: true, desc: 'Sa flamme brûle vers le bas. Un cadeau… particulier.' },
  { id: 'oeuf', cat: 'odd', cur: 'frags', name: 'Œuf d\'ombre', price: 12, desc: 'Décoration. Il est chaud. Il bouge parfois. +1 anomalie par jour.' },
  { id: 'miroir', cat: 'odd', cur: 'frags', name: 'Miroir ancien', price: 20, desc: 'Son reflet ne suit pas tout à fait. Il garde peut-être un secret.' },
];
export const SHOP_CATS = [
  { id: 'food', name: 'Goûters' }, { id: 'gift', name: 'Cadeaux' }, { id: 'toy', name: 'Jouets' }, { id: 'decor', name: 'Chambre' }, { id: 'odd', name: 'Bazar étrange' },
];
export const byId = (list, id) => list.find((x) => x.id === id);

/** Nombre de souvenirs cachés (fin secrète). */
export const SOUVENIRS = 7;
export const FINAL_DAY = 20;
