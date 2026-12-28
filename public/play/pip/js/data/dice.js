// Les douze familles de dés.
//   dmg / interval / range : valeurs au niveau 1 (voir levelDamage… dans balance.js)
//   special.values : efficacité de la capacité aux niveaux 1 → 6
//   up : effet d'une amélioration de famille pendant la partie (dégâts, capacité)
//   kind : direct | blast | poison | arc (seul « direct » subit pleinement le blindage)
const pct = (v) => `${Math.round(v * 100)} %`;
const sec = (v) => `${String(Math.round(v * 10) / 10).replace('.', ',')} s`;

export const DICE = {
  impact: {
    name: 'Impact', color: '#EE6A68', light: '#F98F88', role: 'Dégâts directs', unlock: 0,
    kind: 'direct', dmg: 15, interval: 0.95, range: 96,
    desc: 'Des tirs lourds et réguliers. Un tir sur quatre est un coup de masse.',
    special: { label: 'Coup de masse', values: [2, 2.2, 2.4, 2.7, 3, 3.4], fmt: (v) => `×${v.toFixed(1).replace('.', ',')}` },
    up: { dmg: 0.2 },
    synergies: [['givre', 'Un ennemi ralenti encaisse plus de tirs.'], ['resonance', 'Ses gros coups profitent pleinement du renfort.']],
  },
  rafale: {
    name: 'Rafale', color: '#3FBFD0', light: '#71DCE6', role: 'Attaques rapides', unlock: 0,
    kind: 'direct', dmg: 4.4, interval: 0.3, range: 88,
    desc: 'Tire sans relâche et accélère tant qu’une cible reste à portée. Peu efficace contre le blindage.',
    special: { label: 'Emballement', values: [0.3, 0.38, 0.46, 0.55, 0.65, 0.8], fmt: (v) => `+${pct(v)}` },
    up: { dmg: 0.2 },
    synergies: [['givre', 'Les cibles restent à portée : la cadence s’emballe.'], ['gravite', 'Un groupe retenu, c’est un tir qui ne s’arrête jamais.']],
  },
  givre: {
    name: 'Givre', color: '#6796F0', light: '#93B8FB', role: 'Ralentissement', unlock: 0,
    kind: 'direct', dmg: 6.5, interval: 0.75, range: 92,
    desc: 'Ralentit ses cibles. Vise d’abord les ennemis encore libres.',
    special: { label: 'Ralentissement', values: [0.32, 0.37, 0.42, 0.47, 0.52, 0.58], fmt: pct },
    slowTime: 1.8,
    up: { dmg: 0.18, special: 0.03 },
    synergies: [['detonation', 'Les groupes ralentis se resserrent.'], ['venin', 'Plus de temps sur le terrain, plus de poison.']],
  },
  detonation: {
    name: 'Détonation', color: '#F2934A', light: '#FBB878', role: 'Dégâts de zone', unlock: 5,
    kind: 'blast', dmg: 11, interval: 1.55, range: 90,
    desc: 'Des charges lentes qui explosent au milieu des groupes. Ignore la moitié du blindage.',
    special: { label: 'Rayon', values: [32, 35, 38, 42, 46, 51], fmt: (v) => `${Math.round(v)}` },
    up: { dmg: 0.2 },
    synergies: [['gravite', 'Le puits rassemble, l’explosion conclut.'], ['givre', 'Ralentir la tête, c’est tasser la file.']],
  },
  venin: {
    name: 'Venin', color: '#5DB87F', light: '#8AD8A4', role: 'Dégâts progressifs', unlock: 10,
    kind: 'poison', dmg: 4.6, interval: 1.0, range: 94,
    desc: 'Empoisonne : les dégâts s’accumulent, ignorent le blindage et freinent la régénération.',
    special: { label: 'Durée', values: [4, 4.4, 4.8, 5.3, 5.8, 6.4], fmt: sec },
    maxStacks: 7,
    up: { dmg: 0.2 },
    synergies: [['givre', 'Le poison a le temps d’agir.'], ['impact', 'Le poison use les blindés, Impact achève le reste.']],
  },
  resonance: {
    name: 'Résonance', color: '#F0C63C', light: '#FADF7E', role: 'Renfort des voisins', unlock: 15,
    kind: 'support', dmg: 0, interval: 0, range: 80,
    desc: 'N’attaque pas. Renforce les dégâts et la cadence des dés dans son cercle. Seul le renfort le plus fort compte.',
    special: { label: 'Renfort', values: [0.18, 0.23, 0.29, 0.36, 0.43, 0.5], fmt: (v) => `+${pct(v)}` },
    up: { dmg: 0, special: 0.07 },
    synergies: [['impact', 'À placer au centre d’un groupe d’attaquants.'], ['eclipse', 'Un rayon plus fort qui monte plus vite.']],
  },
  extraction: {
    name: 'Extraction', color: '#C08A35', light: '#E3B766', role: 'Production d’énergie', unlock: 20,
    kind: 'support', dmg: 0, interval: 4, range: 0,
    desc: 'N’attaque pas. Produit de l’énergie quatre fois par vague. Rentable si on l’installe tôt.',
    special: { label: 'Énergie par impulsion', values: [4, 6, 10, 15, 22, 32], fmt: (v) => `+${Math.round(v)}` },
    pulses: 4,
    up: { dmg: 0, special: 0.18 },
    synergies: [['resonance', 'Laisse-lui les places du bord, garde le centre pour le combat.'], ['impact', 'L’énergie produite paie les améliorations d’Impact.']],
  },
  arc: {
    name: 'Arc', color: '#9B72E8', light: '#BE9FF8', role: 'Éclairs rebondissants', unlock: 25,
    kind: 'arc', dmg: 10, interval: 1.15, range: 90,
    desc: 'Un éclair instantané qui rebondit d’ennemi en ennemi et ignore le blindage.',
    special: { label: 'Cibles', values: [3, 3, 4, 5, 6, 7], fmt: (v) => `${Math.round(v)}` },
    falloff: 0.78, jump: 62,
    up: { dmg: 0.2 },
    synergies: [['gravite', 'Des ennemis groupés, des rebonds assurés.'], ['givre', 'Les files serrées conduisent mieux.']],
  },
  orbite: {
    name: 'Orbite', color: '#E77FB3', light: '#F7A9CF', role: 'Projectiles tournants', unlock: 40,
    kind: 'direct', dmg: 10.5, interval: 0.4, range: 66,
    desc: 'Des satellites tournent sans fin et frappent tout ce qu’ils croisent, même en foule.',
    special: { label: 'Satellites', values: [2, 2, 3, 3, 4, 5], fmt: (v) => `${Math.round(v)}` },
    up: { dmg: 0.2 },
    synergies: [['gravite', 'Un puits placé sur l’orbite devient un broyeur.'], ['givre', 'Les ennemis lents prennent plusieurs passages.']],
  },
  gravite: {
    name: 'Gravité', color: '#3B3E4E', light: '#5D6175', role: 'Regroupement', unlock: 50,
    kind: 'blast', dmg: 5, interval: 5.5, range: 100,
    desc: 'Ouvre un puits qui aspire et retient les ennemis. Un ennemi relâché y résiste quelques secondes, les boss toujours.',
    special: { label: 'Durée du puits', values: [1.3, 1.5, 1.7, 1.95, 2.2, 2.5], fmt: sec },
    wellRadius: 58, immunity: 4,
    up: { dmg: 0.15, special: 0.03 },
    synergies: [['detonation', 'Tout le groupe dans une seule explosion.'], ['arc', 'Chaque rebond trouve une cible.']],
  },
  prisme: {
    name: 'Prisme', color: '#B79BE8', light: '#F6B7C8', role: 'Projectiles divisés', unlock: 60,
    rainbow: true,
    kind: 'direct', dmg: 9.5, interval: 0.95, range: 98,
    desc: 'Chaque tir se brise en éclats qui filent vers les ennemis proches.',
    special: { label: 'Éclats', values: [2, 3, 3, 4, 5, 6], fmt: (v) => `${Math.round(v)}` },
    shard: 0.55, shardRange: 80,
    up: { dmg: 0.2 },
    synergies: [['resonance', 'Le renfort s’applique aussi à chaque éclat.'], ['gravite', 'Assez de cibles pour tous les éclats.']],
  },
  eclipse: {
    name: 'Éclipse', color: '#4C4FBF', light: '#7B7DE4', role: 'Dégâts croissants', unlock: 75,
    kind: 'direct', dmg: 2.1, interval: 0.25, range: 104,
    desc: 'Un rayon qui s’intensifie tant qu’il garde la même cible. Redoutable contre les boss.',
    special: { label: 'Intensité maximale', values: [4, 4.4, 4.8, 5.3, 5.8, 6.4], fmt: (v) => `×${v.toFixed(1).replace('.', ',')}` },
    rampTime: 4,
    up: { dmg: 0.2 },
    synergies: [['givre', 'La cible reste plus longtemps dans le rayon.'], ['resonance', 'Un rayon plus fort qui monte plus vite.']],
  },
};
export const DICE_IDS = Object.keys(DICE);
