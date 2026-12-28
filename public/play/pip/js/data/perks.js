// Choix roguelite, proposés toutes les cinq vagues. Effets additifs dans game.mods.
//   needs : au moins une de ces familles dans la composition ; max : nombre de prises possibles.
export const PERKS = {
  portee: { name: 'Longue-vue', text: '+20 % de portée', icon: 'range', mods: { range: 0.2 }, max: 1 },
  cadence: { name: 'Métronome', text: '+15 % de cadence', icon: 'rate', mods: { rate: 0.15 }, max: 3 },
  puissance: { name: 'Poids du dé', text: '+18 % de dégâts', icon: 'power', mods: { dmg: 0.18 }, max: 3 },
  bris: { name: 'Verre froid', text: 'Les ennemis ralentis subissent 30 % de dégâts en plus', icon: 'shatter', mods: { shatter: 0.3 }, max: 1, needs: ['givre'] },
  forge: { name: 'Forge', text: 'Chaque fusion rapporte de l’énergie : 12 par niveau obtenu', icon: 'merge', mods: { mergeEnergy: 12 }, max: 1 },
  chaine: { name: 'Réaction en chaîne', text: 'Un ennemi tué par une explosion explose à son tour', icon: 'chain', mods: { chain: 0.6 }, max: 1, needs: ['detonation'] },
  famille: { name: 'Esprit de famille', text: '+14 % de dégâts par voisin de la même famille', icon: 'kin', mods: { kin: 0.14 }, max: 1 },
  solitaire: { name: 'Solitaire', text: '+45 % de dégâts pour les dés sans aucun voisin', icon: 'solo', mods: { solo: 0.45 }, max: 1 },
  essaim: { name: 'Essaim', text: '+35 % de dégâts pour les dés de niveau 1 à 3', icon: 'swarm', mods: { low: 0.35 }, max: 1 },
  sommet: { name: 'Sommet', text: '+30 % de dégâts pour les dés de niveau 4 et plus', icon: 'peak', mods: { high: 0.3 }, max: 1 },
  chance: { name: 'Dé pipé', text: 'Une invocation sur cinq arrive au niveau 2', icon: 'luck', mods: { lucky: 0.2 }, max: 1 },
  rabais: { name: 'Main légère', text: 'Les invocations coûtent 20 % de moins', icon: 'cheap', mods: { cheap: 0.2 }, max: 1 },
  terrain: { name: 'Fondations', text: 'Un emplacement de plus sur le terrain', icon: 'slot', slot: 1, max: 3 },
  coeur: { name: 'Second souffle', text: 'Rend 6 points de vie', icon: 'heart', lives: 6, max: 3 },
  interets: { name: 'Épargne', text: 'Fin de vague : +12 % de l’énergie gardée, 60 au plus', icon: 'save', mods: { interest: 0.12 }, max: 1 },
  chasse: { name: 'Chasse au gros', text: '+35 % de dégâts contre les boss', icon: 'boss', mods: { boss: 0.35 }, max: 1 },
  coupdegrace: { name: 'Coup de grâce', text: 'Achève les ennemis sous 12 % de vie, sauf les boss', icon: 'execute', mods: { execute: 0.12 }, max: 1 },
  contagion: { name: 'Contagion', text: 'À la mort, le poison saute sur les ennemis proches', icon: 'spread', mods: { spread: 1 }, max: 1, needs: ['venin'] },
};
