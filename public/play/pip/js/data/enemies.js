// Ennemis : hp = multiple du standard de la vague ; speed en unités/s ; leak = PV perdus à la sortie.
export const ENEMIES = {
  standard: { name: 'Standard', hp: 1, speed: 44, r: 11, reward: 3, leak: 1, tip: 'Équilibré, sans surprise.' },
  rapide: { name: 'Rapide', hp: 0.5, speed: 84, r: 9, reward: 2, leak: 1, tip: 'Fragile mais véloce. Couvrez plusieurs portions du chemin.' },
  tank: { name: 'Tank', hp: 3.4, speed: 30, r: 15, reward: 7, leak: 2, tip: 'Lent et résistant. Concentrez vos tirs.' },
  blinde: { name: 'Blindé', hp: 1.25, speed: 40, r: 12, reward: 4, leak: 1, armor: 1, tip: 'Son blindage absorbe les petits tirs. Frappez fort, ou contournez-le.' },
  diviseur: { name: 'Diviseur', hp: 1.5, speed: 40, r: 13, reward: 3, leak: 2, split: { type: 'eclat', count: 3 }, tip: 'Se sépare en trois. Gardez de quoi finir le travail plus loin.' },
  eclat: { name: 'Éclat', hp: 0.35, speed: 58, r: 7, reward: 1, leak: 1, hidden: true, tip: '' },
  regenerateur: { name: 'Régénérateur', hp: 1.6, speed: 38, r: 12, reward: 5, leak: 1, regen: 0.045, tip: 'Récupère ses forces en marchant. Ne le laissez pas souffler.' },
  spectre: { name: 'Spectre', hp: 1.15, speed: 52, r: 11, reward: 4, leak: 1, slowResist: 0.75, tip: 'Presque insensible au ralentissement.' },
  protecteur: { name: 'Protecteur', hp: 2.2, speed: 36, r: 13, reward: 7, leak: 1, shield: { every: 5, radius: 62, amount: 0.6, time: 4 }, tip: 'Protège ses voisins d’une bulle. Éliminez-le en priorité.' },

  sauteur: { name: 'Sauteur', hp: 0.95, speed: 46, r: 11, reward: 3, leak: 1, hop: true, tip: 'Avance par bonds. Difficile à suivre.' },
  bebe: { name: 'Bébé', hp: 0.28, speed: 56, r: 7.5, reward: 0.7, leak: 1, tip: 'Minuscule, mais jamais seul.' },
  voleur: { name: 'Voleur', hp: 1.5, speed: 82, r: 12, reward: 8, leak: 0, gift: true, tip: 'Il s’enfuit avec un cadeau. Ne prend aucune vie.' },

  colosse: { name: 'Colosse', boss: true, mini: true, hp: 11, speed: 28, r: 20, reward: 40, leak: 5, slowResist: 0.3, tip: 'Très résistant pour son époque.' },
  titan: { name: 'Le Titan', boss: true, hp: 24, speed: 23, r: 26, reward: 80, leak: 10, slowResist: 0.45, rage: 1.3, tip: 'Accélère à mesure que sa vie diminue.' },
  fragment: { name: 'Le Fragment', boss: true, hp: 16, speed: 26, r: 25, reward: 80, leak: 10, slowResist: 0.45, split: { type: 'morceau', count: 4 }, tip: 'Se brise en quatre morceaux puissants.' },
  morceau: { name: 'Morceau', boss: true, mini: true, hidden: true, hp: 4, speed: 36, r: 14, reward: 12, leak: 3, slowResist: 0.3, tip: '' },
  silence: { name: 'Le Silence', boss: true, hp: 26, speed: 24, r: 25, reward: 90, leak: 10, slowResist: 0.45, silence: { every: 8, warn: 2.2, time: 4.5, count: 3 }, tip: 'Endort les emplacements cerclés. Un dé visé peut être déplacé avant l’impact.' },
  reine: { name: 'La Reine', boss: true, hp: 22, speed: 21, r: 26, reward: 85, leak: 10, slowResist: 0.45, brood: { every: 3.2, count: 2, type: 'bebe' }, tip: 'Sème des bébés tout le long du chemin.' },
  farceur: { name: 'Le Farceur', boss: true, hp: 23, speed: 25, r: 24, reward: 85, leak: 10, slowResist: 0.45, prank: { every: 5.5, warn: 1.6 }, tip: 'Échange la place de vos dés. Un trait annonce la blague.' },
  anomalie: { name: 'L’Anomalie', boss: true, hp: 36, speed: 23, r: 27, reward: 120, leak: 20, slowResist: 0.45, phases: { list: ['direct', 'effet', 'faille'], time: 5, warn: 1.4, resist: 0.7, weak: 0.4 }, tip: 'Carré : résiste aux tirs directs. Rond : résiste au poison, aux éclairs et aux explosions. Ouvert : vulnérable à tout.' },
};
