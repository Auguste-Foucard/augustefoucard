// MIMO — données d'équilibrage : espaces, niveau, journée, campagne, boutique (12 équipements), améliorations,
// jeux d'arcade, humeurs, nuit. Progression libre : aucun ordre d'achat, aucune mission. Tout ce qui se règle est ici.

/** Quatre espaces, ouverts dès le début : on les équipe dans l'ordre qu'on veut. */
export const ROOMS = [
  { id: 'chambre', name: 'Chambre', icon: 'bed', x: 0 },
  { id: 'sport', name: 'Sport', icon: 'glove', x: 300 },
  { id: 'atelier', name: 'Atelier', icon: 'hammer', x: 600 },
  { id: 'usine', name: 'Usine', icon: 'gear', x: 900 },
];
export const roomById = (id) => ROOMS.find((r) => r.id === id);

/** Niveau du joueur : il monte avec tout ce qu'on gagne (aucune mission). */
export const levelNeed = (n) => Math.round(80 * Math.pow(n, 1.5)); // pièces gagnées au total pour passer du niveau n au niveau n + 1
export function levelOf(earned) { let n = 1; while (earned >= levelNeed(n) && n < 99) n++; return n; }
export const levelProg = (earned) => { const n = levelOf(earned); const a = n > 1 ? levelNeed(n - 1) : 0, b = levelNeed(n); return Math.max(0, Math.min(1, (earned - a) / (b - a))); };
export const START_PTS = 100;

/** Une journée de jeu : 4 minutes réelles. 0 = 6 h du matin. */
export const DAY_LEN = 240;
export const FAST = 8;
export const hourOf = (f) => (6 + f * 24) % 24;
export const NIGHT_F = (20.5 - 6) / 24;
export const SLEEP_F = (22 - 6) / 24;
export const isNight = (f) => f >= NIGHT_F;

/** Quinze journées racontées, puis le mode infini. Rien n'est verrouillé par le calendrier. */
export const CAMPAIGN = [
  { d: 1, title: 'Bonjour Mimo', intro: 'Il vient d\'arriver. Il t\'attend.' },
  { d: 2, title: 'La balle', intro: 'Il a rêvé qu\'il était une balle.' },
  { d: 3, title: 'Le couloir', intro: 'Il a trouvé une porte au fond du couloir.' },
  { d: 4, title: 'Échauffement', intro: 'Il fait des étirements. Enfin, il essaie.' },
  { d: 5, title: 'Record', intro: 'Il compte tes points sur ses doigts.' },
  { d: 6, title: 'La sciure', intro: 'Une odeur de sciure. Il est intrigué.' },
  { d: 7, title: 'Le mannequin', intro: 'Il fait des signes au mannequin. Il ne répond pas.' },
  { d: 8, title: 'Bricolage', intro: 'Il a rangé les outils par taille.' },
  { d: 9, title: 'Les machines', intro: 'On entend des machines derrière la porte.' },
  { d: 10, title: 'Production', intro: 'Il regarde le tapis roulant pendant des heures.' },
  { d: 11, title: 'Contrôle qualité', intro: 'Il a repéré une caisse abîmée avant toi.' },
  { d: 12, title: 'Cadence', intro: 'Il bat la mesure avec la presse.' },
  { d: 13, title: 'Mascotte', intro: 'Il s\'entraîne à rouler en boule.' },
  { d: 14, title: 'Veille', intro: 'Il veut te montrer quelque chose demain.' },
  { d: 15, title: 'Un dessin', event: 'finale', intro: 'Reste jusqu\'au soir.' },
];
export const dayInfo = (d) => CAMPAIGN[Math.min(d, 15) - 1];

/** Boutique : douze équipements concrets, tous visibles dès le début. Trois sont à portée avec les 100 pièces de départ.
 *  Chaque équipement ajoute une mécanique ; aucun n'est décoratif. */
export const SHOP = [
  { id: 'ballon', room: 'chambre', name: 'Ballon', icon: 'ball', price: 40, desc: 'Lance-le : Mimo court le chercher et te le rapporte.' },
  { id: 'sac', room: 'sport', name: 'Punching-ball Mimo', icon: 'glove', price: 90, game: 'boxe', desc: 'Boxe : un Mimo en mousse sur ressort. Tape, enchaîne, place des contres.' },
  { id: 'mannequin', room: 'atelier', name: 'Mannequin de test', icon: 'dummy', price: 100, desc: 'En bois, articulé et démontable. Attrape un membre, tire, lance.' },
  { id: 'panier', room: 'sport', name: 'Panier de basket', icon: 'hoop', price: 220, game: 'basket', desc: 'Basketball : Mimo est le ballon. Attrape-le, lance-le dans le panier.' },
  { id: 'marteau', room: 'atelier', name: 'Marteau', icon: 'hammer', price: 250, desc: 'Touche une pièce du mannequin : bosses, fissures, puis rupture.' },
  { id: 'batte', room: 'sport', name: 'Batte et lanceur', icon: 'bat', price: 350, game: 'baseball', desc: 'Baseball : la machine lance Mimo, tu tiens la batte. Timing, distance, rebonds.' },
  { id: 'quilles', room: 'sport', name: 'Piste de bowling', icon: 'pins', price: 500, game: 'bowling', desc: 'Bowling : Mimo roule en boule. Tu choisis la direction et la puissance.' },
  { id: 'cage', room: 'sport', name: 'Cage de foot', icon: 'goal', price: 700, game: 'foot', desc: 'Football : Mimo est le ballon. Vise les cibles dans les coins de la cage.' },
  { id: 'presse', room: 'atelier', name: 'Presse hydraulique', icon: 'press', price: 800, desc: 'Pose une pièce dessous, appuie sur le bouton : elle s\'écrase lentement.' },
  { id: 'convoyeur', room: 'usine', name: 'Ligne de convoyage', icon: 'conveyor', price: 1200, desc: 'Distributeur, tapis roulant, bac d\'expédition : la production tourne seule, même hors ligne.' },
  { id: 'boule', room: 'atelier', name: 'Boule de démolition', icon: 'wrecking', price: 1400, desc: 'Tire la boule, lâche-la : 60 kg d\'acier au bout d\'une chaîne.' },
  { id: 'presse_auto', room: 'usine', name: 'Presse automatique', icon: 'stamp', price: 2400, desc: 'Emboutit chaque bloc qui passe : un produit vaut trois fois plus.' },
];
export const byId = (id) => SHOP.find((x) => x.id === id);
/** Améliorations : disponibles dès qu'on possède l'équipement. Chaque niveau change le fonctionnement, pas seulement un chiffre. */
export const UPGRADES = {
  sac: [{ price: 300, name: 'Ressort renforcé', desc: 'Il revient plus vite et plus fort : les contres valent triple.' }],
  panier: [{ price: 450, name: 'Panier mobile', desc: 'Le panier glisse de gauche à droite : chaque panier vaut double.' }],
  batte: [{ price: 600, name: 'Batte en aluminium', desc: 'Mimo part 25 % plus vite, et chaque rebond rapporte plus.' }],
  quilles: [{ price: 800, name: 'Piste cirée', desc: 'Mimo glisse mieux et les quilles volent plus loin : chaînes de quilles.' }],
  cage: [{ price: 900, name: 'Gardien en mousse', desc: 'Un gardien défend la cage : chaque but vaut double.' }],
  mannequin: [{ price: 500, name: 'Établi de remontage', desc: 'Le mannequin se remonte tout seul quand il est démonté.' }, { price: 1500, name: 'Recyclage des copeaux', desc: 'Chaque pièce cassée rapporte trois fois plus.' }],
  marteau: [{ price: 900, name: 'Marteau automatique', desc: 'Un bras mécanique frappe le mannequin pendant que tu fais autre chose.' }],
  convoyeur: [{ price: 1800, name: 'Moteur renforcé', desc: 'Le tapis va 1,5 fois plus vite, le distributeur suit.' }, { price: 3500, name: 'Tri automatique', desc: 'Un bras écarte tout seul les blocs défectueux.' }],
  presse_auto: [{ price: 2500, name: 'Vérin rapide', desc: 'La presse frappe 1,6 fois plus souvent.' }, { price: 5000, name: 'Double matrice', desc: 'Deux produits par frappe.' }],
};
export const OFFLINE_CAP_H = 8;
/** Production de l'usine : pièces par bloc et blocs par minute selon les machines et leurs niveaux. */
export function factoryRate(s) {
  if (!s.owned.convoyeur) return { perMin: 0, value: 0 }; const lc = s.mlv.convoyeur || 1, lp = s.mlv.presse_auto || 1; const press = !!s.owned.presse_auto;
  const perMin = 8 * (lc >= 2 ? 1.5 : 1) * (press && lp >= 2 ? 1.25 : 1); const value = press ? 3 * (lp >= 3 ? 2 : 1) : 1; const loss = lc >= 3 ? 0 : 0.15;
  return { perMin, value, loss };
}

/** Jeux d'arcade : Mimo devient une mascotte élastique (balle, ballon, boule). Pas d'énergie : on joue quand on veut. */
export const GAMES = {
  boxe: { name: 'Boxe', icon: 'glove', need: 'sac', dur: 20, k: 2.4, desc: 'Frappe le punching-ball Mimo' },
  basket: { name: 'Basketball', icon: 'hoop', need: 'panier', dur: 40, k: 2.4, desc: 'Lance Mimo dans le panier' },
  baseball: { name: 'Baseball', icon: 'bat', need: 'batte', pitches: 3, k: 1.3, desc: 'Frappe Mimo le plus loin possible' },
  bowling: { name: 'Bowling', icon: 'pins', need: 'quilles', frames: 3, k: 3, desc: 'Fais rouler Mimo sur les quilles' },
  foot: { name: 'Football', icon: 'goal', need: 'cage', shots: 6, k: 2.6, desc: 'Tire Mimo dans les cibles' },
};
export const gamePts = (id, score) => Math.min(300, Math.round(GAMES[id].k * Math.sqrt(Math.max(0, score))));

/** Points libres (jeu dans la chambre) par journée, avant de devenir rares. */
export const FREE_CAP = 150;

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
