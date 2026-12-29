// Les dés sont des personnages : un surnom, un tempérament, des répliques courtes.
export const CHARACTERS = {
  impact: { nick: 'Bobo', bio: 'Cogne d’abord, s’excuse ensuite.', lines: ['Et bam !', 'Pardon !', 'Encore !'] },
  rafale: { nick: 'Zip', bio: 'Parle aussi vite qu’elle tire.', lines: ['Vitevitevite !', 'Tac tac tac !', 'Trop lent !'] },
  givre: { nick: 'Flocon', bio: 'A froid même en août.', lines: ['Brrr…', 'On se calme.', 'Glaçon ?'] },
  detonation: { nick: 'Mèche', bio: 'N’a jamais fini un gâteau d’anniversaire.', lines: ['Hi hi hi !', 'Bouchez-vous !', 'Oups.'] },
  venin: { nick: 'Bave', bio: 'Adorable. Ne pas lécher.', lines: ['Blurp.', 'Un bisou ?', 'Miam.'] },
  resonance: { nick: 'Vibi', bio: 'Met l’ambiance, ne se bat jamais.', lines: ['Montez le son !', 'Boum boum !', 'Allez les copains !'] },
  extraction: { nick: 'Pépite', bio: 'Creuse. Même quand il ne faut pas.', lines: ['Ça brille !', 'Cling !', 'J’ai trouvé !'] },
  arc: { nick: 'Zouzou', bio: 'S’est coiffé avec une prise.', lines: ['Bzzt !', 'Ça chatouille ?', 'Oh, pardon.'] },
  orbite: { nick: 'Lune', bio: 'Toujours un peu ailleurs.', lines: ['Ça tourne…', 'Wouhou !', 'Où suis-je ?'] },
  gravite: { nick: 'Ogre', bio: 'Très attirant. Au sens strict.', lines: ['Viens là.', 'J’ai faim.', 'Slurp.'] },
  prisme: { nick: 'Iris', bio: 'Se trouve magnifique. A raison.', lines: ['Admirez !', 'Ta-daa !', 'Je brille.'] },
  eclipse: { nick: 'Nox', bio: 'Fixe les gens. Longtemps.', lines: ['Je te vois.', '…', 'Bonne nuit.'] },
};
export const NAMES = ['Gaston', 'Mireille', 'Biscotte', 'Raoul', 'Pistache', 'Ginette', 'Marcel', 'Noisette', 'Hubert', 'Zoé', 'Cannelle', 'Basile', 'Praline', 'Igor', 'Colette', 'Plouf', 'Momo', 'Suzon', 'Titouan', 'Olive', 'Archibald', 'Chouquette', 'Firmin', 'Lulu', 'Pépin', 'Rosalie', 'Barnabé', 'Miette', 'Oscar', 'Bulle'];

// Caractères tirés au sort à l'invocation. weight : poids du tirage.
export const TRAIT_CHANCE = 0.55;
export const TRAITS = {
  costaud: { name: 'balèze', text: '+30 % de dégâts', dmg: 0.3, weight: 4 },
  nerveux: { name: 'fébrile', text: '+25 % de cadence', rate: 0.25, weight: 4 },
  curieux: { name: 'hypermétrope', text: '+22 % de portée', range: 0.22, weight: 4 },
  chanceux: { name: 'qui a du bol', text: 'Un coup sur huit fait ×3', crit: 0.125, weight: 3 },
  gourmand: { name: 'vorace', text: '+3 énergies par ennemi vaincu', greed: 3, weight: 3 },
  timide: { name: 'timide', text: '+55 % de dégâts sans voisin', shy: 0.55, weight: 3 },
  teigneux: { name: 'rebelle', text: '+60 % de dégâts contre les boss', boss: 0.6, weight: 2 },
  copain: { name: 'sociable', text: 'Ses voisins gagnent +18 % de dégâts', friend: 0.18, weight: 3 },
  etoile: { name: 'superstar', text: 'Rare : +50 % de dégâts et +20 % de cadence', dmg: 0.5, rate: 0.2, weight: 1 },
};
