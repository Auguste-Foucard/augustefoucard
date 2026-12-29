// Surprises : un événement peut tomber sur une vague, un cadeau peut tomber d'un ennemi.
export const EVENT_FROM = 3, EVENT_CHANCE = 0.55;
export const EVENTS = {
  fete: { name: 'Jour de fête', text: 'Tout le monde tire 35 % plus vite.', rate: 0.35 },
  orage: { name: 'Orage', text: 'La foudre frappe les ennemis au hasard.', storm: 1.3 },
  or: { name: 'Ruée vers l’or', text: 'Énergie doublée, mais ils courent plus vite.', reward: 2, speed: 1.18 },
  geants: { name: 'Pays des géants', text: 'Deux fois moins nombreux, bien plus gros.', count: 0.5, hp: 2, size: 1.35 },
  minus: { name: 'Pays des minus', text: 'Deux fois plus nombreux, tout petits.', count: 2, hp: 0.5, size: 0.72 },
  neige: { name: 'Sol gelé', text: 'Ils patinent : 22 % plus lents.', speed: 0.78 },
  voleurs: { name: 'Bande de voleurs', text: 'Attrapez-les, ils ont des cadeaux.', thieves: 3 },
  nuit: { name: 'Nuit noire', text: 'Portée réduite, coups plus forts.', range: -0.12, dmg: 0.3 },
  cadeaux: { name: 'Anniversaire', text: 'Les cadeaux pleuvent.', gifts: 5 },
};
export const GIFT = { chance: 0.022, delay: 2.6 }; // s'ouvre seul, un toucher l'ouvre plus tôt
export const GIFTS = {
  energie: { name: 'Énergie !', weight: 5 },
  frenesie: { name: 'Frénésie !', weight: 4, time: 6, rate: 0.7 },
  bombe: { name: 'Badaboum !', weight: 3, dmg: 1.3 },
  gel: { name: 'Tout gelé !', weight: 3, slow: 0.65, time: 3.5 },
  niveau: { name: 'Niveau +1 !', weight: 2 },
  copain: { name: 'Un copain !', weight: 3 },
};
