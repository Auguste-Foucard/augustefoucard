// MIMO — données d'équilibrage : espaces, étapes, journée, campagne, boutique (10 équipements),
// améliorations industrielles, mini-jeux, objectifs, nuit. Tout ce qui se règle est ici.

/** Quatre espaces. Chacun s'ouvre à une étape de la progression. */
export const ROOMS = [
  { id: 'chambre', name: 'Chambre', icon: 'bed', step: 1, x: 0 },
  { id: 'sport', name: 'Sport', icon: 'glove', step: 2, x: 300 },
  { id: 'atelier', name: 'Atelier', icon: 'hammer', step: 3, x: 600 },
  { id: 'usine', name: 'Usine', icon: 'gear', step: 4, x: 900 },
];
export const roomById = (id) => ROOMS.find((r) => r.id === id);

/** Cinq étapes, chacune apporte de vraies nouveautés de jeu. */
export const STEPS = [
  { n: 1, day: 1, title: 'Découverte', text: 'Attrape Mimo, lance-le, joue à la balle avec lui.' },
  { n: 2, day: 3, title: 'La salle de sport', text: 'Sac de frappe, batte, panier : Mimo t\'encourage.' },
  { n: 3, day: 6, title: 'L\'atelier', text: 'Un mannequin démontable, des outils, une presse, une boule de démolition.' },
  { n: 4, day: 9, title: 'L\'usine', text: 'Un tapis roulant, une presse automatique : la production tourne seule.' },
  { n: 5, day: 12, title: 'Automatisation', text: 'Améliore la ligne : cadence, tri automatique, double frappe.' },
];
export const stepOf = (day, endless) => (endless ? 5 : STEPS.filter((s) => day >= s.day).length);

/** Une journée de jeu : 4 minutes réelles. 0 = 6 h du matin. */
export const DAY_LEN = 240;
export const FAST = 8;
export const hourOf = (f) => (6 + f * 24) % 24;
export const NIGHT_F = (20.5 - 6) / 24;
export const SLEEP_F = (22 - 6) / 24;
export const isNight = (f) => f >= NIGHT_F;

/** Campagne de 15 jours ; un événement tous les trois jours ouvre une étape. Ensuite, mode infini. */
export const CAMPAIGN = [
  { d: 1, title: 'Bonjour Mimo', intro: 'Il vient d\'arriver. Il t\'attend.' },
  { d: 2, title: 'La balle', intro: 'Il a dormi avec la balle.' },
  { d: 3, title: 'La salle de sport', event: 'sport', intro: 'Il a trouvé une porte au fond du couloir.' },
  { d: 4, title: 'Échauffement', intro: 'Il fait des étirements. Enfin, il essaie.' },
  { d: 5, title: 'Record', intro: 'Il compte tes paniers sur ses doigts.' },
  { d: 6, title: 'L\'atelier', event: 'atelier', intro: 'Une odeur de sciure. Il est intrigué.' },
  { d: 7, title: 'Le mannequin', intro: 'Il fait des signes au mannequin. Il ne répond pas.' },
  { d: 8, title: 'Bricolage', intro: 'Il a rangé les outils par taille.' },
  { d: 9, title: 'L\'usine', event: 'usine', intro: 'On entend des machines derrière la porte.' },
  { d: 10, title: 'Production', intro: 'Il regarde le tapis roulant pendant des heures.' },
  { d: 11, title: 'Contrôle qualité', intro: 'Il a repéré une caisse abîmée avant toi.' },
  { d: 12, title: 'Automatisation', event: 'auto', intro: 'Les machines peuvent tourner sans toi maintenant.' },
  { d: 13, title: 'Cadence', intro: 'Il bat la mesure avec la presse.' },
  { d: 14, title: 'Veille', intro: 'Il veut te montrer quelque chose demain.' },
  { d: 15, title: 'Un dessin', event: 'finale', intro: 'Reste jusqu\'au soir.' },
];
export const dayInfo = (d) => CAMPAIGN[Math.min(d, 15) - 1];
export const energyMax = (step) => (step >= 5 ? 5 : step >= 4 ? 4 : 3);

/** Boutique : dix équipements concrets. Chacun ajoute une mécanique. */
export const SHOP = [
  { id: 'ballon', room: 'chambre', step: 1, name: 'Ballon', icon: 'ball', price: 40, desc: 'Lance-le : Mimo court le chercher et te le rapporte.' },
  { id: 'sac', room: 'sport', step: 2, name: 'Sac de frappe', icon: 'glove', price: 120, desc: 'Boxe : il se balance au bout de sa chaîne. Frappe-le quand il revient vers toi.' },
  { id: 'batte', room: 'sport', step: 2, name: 'Batte de baseball', icon: 'bat', price: 200, desc: 'Baseball : Mimo lance, tu frappes au bon moment, la balle part loin.' },
  { id: 'panier', room: 'sport', step: 2, name: 'Panier de basket', icon: 'hoop', price: 300, desc: 'Basketball : tire comme au lance-pierre, Mimo te renvoie la balle.' },
  { id: 'mannequin', room: 'atelier', step: 3, name: 'Mannequin de test', icon: 'dummy', price: 150, desc: 'En bois, articulé et démontable. Il s\'abîme, se fend, perd ses membres.' },
  { id: 'marteau', room: 'atelier', step: 3, name: 'Marteau', icon: 'hammer', price: 120, desc: 'Un outil : touche une pièce pour la frapper. Bosses, fissures, puis rupture.' },
  { id: 'presse', room: 'atelier', step: 3, name: 'Presse hydraulique', icon: 'press', price: 400, desc: 'Pose une pièce dessous, appuie sur le bouton : elle s\'écrase lentement.' },
  { id: 'boule', room: 'atelier', step: 3, name: 'Boule de démolition', icon: 'wrecking', price: 600, desc: 'Tire la boule, lâche-la : 60 kg d\'acier au bout d\'une chaîne.' },
  { id: 'convoyeur', room: 'usine', step: 4, name: 'Ligne de convoyage', icon: 'conveyor', price: 500, desc: 'Distributeur, tapis roulant, bac d\'expédition : chaque bloc expédié rapporte.' },
  { id: 'presse_auto', room: 'usine', step: 4, name: 'Presse automatique', icon: 'stamp', price: 900, desc: 'Emboutit chaque bloc qui passe : un produit vaut trois fois plus.' },
];
export const byId = (id) => SHOP.find((x) => x.id === id);
/** Améliorations industrielles (étape 5). Chaque niveau change le fonctionnement, pas seulement un chiffre. */
export const UPGRADES = {
  convoyeur: [{ price: 600, name: 'Moteur renforcé', desc: 'Le tapis va 1,5 fois plus vite, le distributeur suit.' }, { price: 1200, name: 'Tri automatique', desc: 'Un bras écarte tout seul les blocs défectueux.' }],
  presse_auto: [{ price: 800, name: 'Vérin rapide', desc: 'La presse frappe 1,6 fois plus souvent.' }, { price: 1500, name: 'Double matrice', desc: 'Deux produits par frappe.' }],
};
export const OFFLINE_CAP_H = 8;
/** Production de l'usine : pièces par bloc et blocs par minute selon les machines et leurs niveaux. */
export function factoryRate(s) {
  if (!s.owned.convoyeur) return { perMin: 0, value: 0 }; const lc = s.mlv.convoyeur || 1, lp = s.mlv.presse_auto || 1; const press = !!s.owned.presse_auto;
  const perMin = 8 * (lc >= 2 ? 1.5 : 1) * (press && lp >= 2 ? 1.25 : 1); const value = press ? 3 * (lp >= 3 ? 2 : 1) : 1; const loss = lc >= 3 ? 0 : 0.15;
  return { perMin, value, loss };
}

/** Mini-jeux de la salle de sport (une énergie par partie). */
export const GAMES = {
  boxe: { name: 'Boxe', icon: 'glove', need: 'sac', dur: 20, k: 2.2 },
  baseball: { name: 'Baseball', icon: 'bat', need: 'batte', pitches: 3, k: 1.2 },
  basket: { name: 'Basketball', icon: 'hoop', need: 'panier', dur: 45, k: 2.6 },
};
export const gamePts = (id, score) => Math.min(250, Math.round(GAMES[id].k * Math.sqrt(Math.max(0, score))));

/** Points libres (jeu dans la chambre) par journée, avant de devenir rares. */
export const FREE_CAP = 120;

/** Confiance de Mimo (0 à 100) : elle change sa posture, son regard, sa façon de bouger et de parler. */
export const MOODS = [
  { min: 75, id: 'joueur', name: 'Joueur' }, { min: 50, id: 'calme', name: 'Calme' }, { min: 25, id: 'prudent', name: 'Prudent' }, { min: 0, id: 'craintif', name: 'Craintif' },
];
export const moodOf = (t) => MOODS.find((m) => t >= m.min);

/** Événements de nuit : rien de surnaturel, seulement Mimo et sa chambre. */
export const NIGHT_EVENTS = [
  { id: 'reve', name: 'Un rêve', sleep: true },
  { id: 'etoiles', name: 'Il regarde les étoiles', sleep: false },
  { id: 'boite', name: 'La boîte à musique', sleep: false },
  { id: 'peluche', name: 'Il serre sa peluche', sleep: true },
  { id: 'cauchemar', name: 'Un mauvais rêve', sleep: true, cond: (G) => G.s.trust < 45 || G.s.mem.debt > 0 },
];
