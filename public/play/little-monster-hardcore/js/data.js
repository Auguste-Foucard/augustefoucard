// Données d'équilibrage : stades, journée, campagne de 15 jours, boutique, machines, mini-jeux,
// objectifs quotidiens, événements nocturnes, combinaisons. Tout ce qui se règle est ici.

/** Six stades persistants. `trauma` = choc cumulé (chocs, potions, machines, mini-jeux, nuits blanches). */
export const STAGES = [
  { n: 1, id: 'innocence', name: 'Innocence', trauma: 0, desc: 'Lumineux, rebondissant, il t\'aime.' },
  { n: 2, id: 'alteration', name: 'Altération', trauma: 25, desc: 'Un œil plus grand que l\'autre. Il hésite avant de venir.' },
  { n: 3, id: 'fissuration', name: 'Fissuration', trauma: 120, desc: 'De la lumière passe par des fissures. Il trébuche.' },
  { n: 4, id: 'fragmentation', name: 'Fragmentation', trauma: 340, desc: 'Ses morceaux flottent autour de lui. Il les rappelle.' },
  { n: 5, id: 'desintegration', name: 'Désintégration', trauma: 780, desc: 'Il devient une gelée douce. Ses yeux sont restés.' },
  { n: 6, id: 'residu', name: 'Résidu', trauma: 1500, desc: 'Une éponge tiède et des éclats magiques. Il te regarde toujours.' },
];
export function stageOf(tr) { let n = 1; for (const s of STAGES) if (tr >= s.trauma) n = s.n; return n; }
export function stageProgress(tr) { const n = stageOf(tr); const a = STAGES[n - 1].trauma, b = STAGES[n] ? STAGES[n].trauma : a * 2; return Math.min(1, (tr - a) / (b - a)); }

/** Une journée de jeu : 4 minutes réelles. 0 = 6 h du matin. */
export const DAY_LEN = 240;
export const FAST = 8;
export const hourOf = (f) => (6 + f * 24) % 24;
export const NIGHT_F = (20.5 - 6) / 24; // 20 h 30
export const SLEEP_F = (22 - 6) / 24;
export const isNight = (f) => f >= NIGHT_F;

/** Campagne : 15 jours, un événement majeur tous les trois jours. Chaque jour débloque de nouvelles choses. */
export const CAMPAIGN = [
  { d: 1, title: 'Le premier jour', unlock: ['balle', 'p_rebond'], intro: 'Il vient d\'arriver. Il t\'attend.' },
  { d: 2, title: 'On joue ?', unlock: ['boxe', 'cube'], intro: 'Il a gardé la balle près de lui toute la nuit.' },
  { d: 3, title: 'Le premier rêve', unlock: ['trampoline', 'p_geant', 'chaise'], event: 'reve', minStage: 2, intro: 'Ce soir, regarde-le dormir.' },
  { d: 4, title: 'Les anomalies', unlock: ['baseball', 'anomalies', 'p_plume'], intro: 'Quelque chose bourdonne dans la chambre.' },
  { d: 5, title: 'Distorsion', unlock: ['ventilo', 'distorsion', 'gants'], intro: 'Il évite le coin de la pièce.' },
  { d: 6, title: 'La chambre a bougé', unlock: ['gravgen', 'p_fissure', 'main'], event: 'bouge', minStage: 3, energy: 4, intro: 'Ce matin, rien n\'était à sa place.' },
  { d: 7, title: 'Le panier', unlock: ['basket', 'canon', 'combo'], intro: 'Il a appris à se rouler en boule.' },
  { d: 8, title: 'Attraction', unlock: ['aimant', 'batte'], intro: 'Ses morceaux tirent un peu vers toi.' },
  { d: 9, title: 'Fragments', unlock: ['portail', 'p_eclats'], event: 'fragments', minStage: 4, intro: 'Il tient à peine ensemble.' },
  { d: 10, title: 'Synthèse', unlock: ['synthe', 'panier'], intro: 'Les éclats qui tombent de lui brillent.' },
  { d: 11, title: 'L\'interrupteur', unlock: ['gravite'], intro: 'Le plafond l\'attire.' },
  { d: 12, title: 'Le portail s\'ouvre', unlock: [], event: 'portail', minStage: 5, energy: 5, intro: 'Cette nuit, ne le lâche pas.' },
  { d: 13, title: 'Insomnie', unlock: [], intro: 'Il ne veut plus fermer les yeux.' },
  { d: 14, title: 'Avant la fin', unlock: [], intro: 'Il range ses jouets. Tous.' },
  { d: 15, title: 'Le dernier matin', unlock: [], event: 'finale', minStage: 6, intro: 'Reste jusqu\'à la nuit.' },
];
export const dayInfo = (d) => CAMPAIGN[Math.min(d, 15) - 1];
export const unlockDay = (id) => { for (const c of CAMPAIGN) if (c.unlock.includes(id)) return c.d; return 1; };
export const energyMax = (d) => (d >= 12 ? 5 : d >= 6 ? 4 : 3);

/** Boutique : une seule monnaie. cat : jeu, objet, potion, amelio, machine. Débloqués par jour de campagne. */
export const SHOP = [
  { id: 'boxe', cat: 'jeu', name: 'Boxe', icon: 'glove', price: 0, desc: 'Punching-ball sur ressort : enchaîne, remplis la jauge, place un super coup.' },
  { id: 'baseball', cat: 'jeu', name: 'Baseball', icon: 'bat', price: 250, desc: 'Il se roule en boule. Frappe au bon moment, envoie-le le plus loin possible.' },
  { id: 'basket', cat: 'jeu', name: 'Basketball', icon: 'hoop', price: 450, desc: 'Il devient tout élastique. Vise, tire, enchaîne les paniers.' },
  { id: 'balle', cat: 'objet', name: 'Balle rebondissante', icon: 'ball', price: 40, desc: 'Il adore la pousser. Au début.' },
  { id: 'cube', cat: 'objet', name: 'Cube en peluche', icon: 'box', price: 80, desc: 'Lourd et mou : idéal pour les réactions en chaîne.' },
  { id: 'trampoline', cat: 'objet', name: 'Trampoline', icon: 'spring', price: 160, desc: 'Tout ce qui tombe dessus repart très haut.' },
  { id: 'ventilo', cat: 'objet', name: 'Ventilateur', icon: 'fan', price: 220, desc: 'Touche-le : un courant d\'air pousse tout sur le côté.' },
  { id: 'canon', cat: 'objet', name: 'Canon à confettis', icon: 'cannon', price: 320, desc: 'Touche-le : il tire ce qui est devant lui à travers la pièce.' },
  { id: 'aimant', cat: 'objet', name: 'Aimant', icon: 'magnet', price: 380, desc: 'Attire la créature, ses éclats et les objets.' },
  { id: 'gravite', cat: 'objet', name: 'Interrupteur de gravité', icon: 'invert', price: 500, desc: 'Touche-le : tout tombe au plafond, puis revient.' },
  { id: 'p_rebond', cat: 'potion', name: 'Potion caoutchouc', icon: 'potion', color: '#7fd8ff', price: 60, qty: 2, desc: 'Super rebondissant pendant 20 secondes.' },
  { id: 'p_geant', cat: 'potion', name: 'Potion géante', icon: 'potion', color: '#ffb84d', price: 90, qty: 2, desc: 'Il grossit pendant 20 secondes. Ses chocs comptent double.' },
  { id: 'p_plume', cat: 'potion', name: 'Potion plume', icon: 'potion', color: '#c9f7d8', price: 100, qty: 2, desc: 'Il flotte comme un ballon pendant 15 secondes.' },
  { id: 'p_fissure', cat: 'potion', name: 'Potion de fissure', icon: 'potion', color: '#ff7fc8', price: 160, qty: 1, desc: 'Ça le transforme plus vite. Beaucoup plus vite.' },
  { id: 'p_eclats', cat: 'potion', name: 'Potion d\'éclats', icon: 'potion', color: '#b48cff', price: 220, qty: 1, desc: 'Il éclate en morceaux… puis se reforme. Presque pareil.' },
  { id: 'gants', cat: 'amelio', name: 'Gants renforcés', icon: 'glove', price: 260, desc: 'Boxe : les crochets envoient des ondes de choc.' },
  { id: 'main', cat: 'amelio', name: 'Main de géant', icon: 'hand', price: 300, desc: 'Garde-le serré une seconde sans bouger : ton lancer part comme une fusée.' },
  { id: 'combo', cat: 'amelio', name: 'Combo infini', icon: 'merge', price: 420, desc: 'Le combo tient trois secondes et chaque objet touché le prolonge.' },
  { id: 'batte', cat: 'amelio', name: 'Batte dorée', icon: 'bat', price: 480, desc: 'Baseball : un « coup parfait » le fait rebondir sur les nuages.' },
  { id: 'panier', cat: 'amelio', name: 'Paniers spéciaux', icon: 'hoop', price: 520, desc: 'Basketball : panier doré ×3 et panier mobile ×2.' },
  { id: 'chaise', cat: 'machine', name: 'Chaise de transformation', icon: 'chair', price: 450, desc: 'Pose-le dessus, active : une transformation fantastique, pour toujours.' },
  { id: 'anomalies', cat: 'machine', name: 'Machine à anomalies', icon: 'orb', price: 400, desc: 'Fabrique des anomalies flottantes à éclater. Tourne même quand tu es parti.' },
  { id: 'distorsion', cat: 'machine', name: 'Chambre de distorsion', icon: 'warp', price: 650, desc: 'Une capsule qui tord le temps et l\'espace autour de lui.' },
  { id: 'gravgen', cat: 'machine', name: 'Générateur de gravité', icon: 'rings', price: 800, desc: 'Une bulle d\'apesanteur : tout ce qui y entre flotte et tourne.' },
  { id: 'portail', cat: 'machine', name: 'Portail dimensionnel', icon: 'portal', price: 1000, desc: 'Deux anneaux reliés : ce qui entre d\'un côté sort de l\'autre. La nuit, il s\'ouvre seul.' },
  { id: 'synthe', cat: 'machine', name: 'Synthétiseur de fragments', icon: 'crystal', price: 900, desc: 'Fabrique des éclats magiques à lui lancer dessus. Produit des points hors connexion.' },
];
export const byId = (id) => SHOP.find((x) => x.id === id);
export const CATS = [{ id: 'mine', name: 'Mes affaires' }, { id: 'objet', name: 'Objets' }, { id: 'potion', name: 'Potions' }, { id: 'machine', name: 'Machines' }, { id: 'amelio', name: 'Améliorations' }];

/** Machines : où elles se posent, ce que coûtent leurs améliorations, ce qu'apporte chaque niveau. */
export const MACHINES = {
  chaise: { place: 'floor', w: 1.3, up: [450, 900], lv: ['Une transformation par séance', 'Transformations rares', 'Deux transformations à la fois'], energy: 1 },
  anomalies: { place: 'wall', w: 1.0, up: [350, 700], lv: ['Une anomalie toutes les 75 s', 'Anomalies dorées (×3)', 'Les anomalies éclatent en chaîne'], rate: [30, 50, 80] },
  distorsion: { place: 'floor', w: 1.3, up: [500, 1000], lv: ['Ralentit et étire le temps', 'Il se dédouble en échos', 'Gel complet, puis rebond'], energy: 1 },
  gravgen: { place: 'ceil', w: 1.4, up: [600, 1200], lv: ['Bulle d\'apesanteur', 'Tout se met en orbite', 'Touche : onde de choc'] },
  portail: { place: 'walls', w: 0.4, up: [700, 1400], lv: ['Deux anneaux reliés', 'La nuit, des visiteurs passent', 'Accélère ce qui le traverse'], offline: true },
  synthe: { place: 'floor', w: 1.1, up: [600, 1200], lv: ['Un éclat magique toutes les 60 s', 'Éclats explosifs', 'Éclats arc-en-ciel (×2)'], rate: [40, 60, 90] },
};
export const OFFLINE_CAP_H = 8;

/** Mini-jeux : réglages. Les points suivent une courbe douce (racine du score) et coûtent une énergie. */
export const GAMES = {
  boxe: { name: 'Boxe', icon: 'glove', dur: 20, k: 2.2, trauma: 0.004 },
  baseball: { name: 'Baseball', icon: 'bat', pitches: 3, k: 1.2, trauma: 0.0015 },
  basket: { name: 'Basketball', icon: 'hoop', dur: 45, k: 2.6, trauma: 0.006 },
};
export const gamePts = (id, score) => Math.min(250, Math.round(GAMES[id].k * Math.sqrt(Math.max(0, score))));

/** Points libres (jeu physique) par journée, avant de devenir rares. */
export const FREE_CAP = 140;

/** Événements nocturnes (secrets). cond(G) : disponibles ou non. */
export const NIGHT_EVENTS = [
  { id: 'reve', name: 'Un rêve', cond: () => true },
  { id: 'etoiles', name: 'Il compte les étoiles', cond: () => true },
  { id: 'boite', name: 'La boîte à musique joue seule', cond: () => true },
  { id: 'somnambule', name: 'Somnambule', cond: (G) => G.stage >= 2 },
  { id: 'jouets', name: 'Les jouets bougent seuls', cond: (G) => G.props.list.some((p) => p.body && (p.kind === 'balle' || p.kind === 'cube')) },
  { id: 'lune', name: 'La lune a cligné', cond: (G) => G.stage >= 3 },
  { id: 'ombre', name: 'Son ombre ne le suit plus', cond: (G) => G.stage >= 3 },
  { id: 'lucioles', name: 'Ses éclats dansent', cond: (G) => G.stage >= 4 },
  { id: 'cauchemar', name: 'Cauchemar', cond: (G) => G.stage >= 4 || G.s.mem.debt > 0 },
  { id: 'visiteur', name: 'Un visiteur par le portail', cond: (G) => !!G.machines?.find('portail') },
];

/** Combinaisons de pouvoirs à découvrir. */
export const COMBOS = {
  geant_elastique: 'Géant élastique', montgolfiere: 'Montgolfière', bulle: 'Bulle de savon', cerf_volant: 'Cerf-volant',
  super_ressort: 'Super-ressort', puzzle: 'Puzzle magnétique', dopage: 'Métamorphose dopée', apesanteur: 'Apesanteur totale',
};

/** Transformations fantastiques de la chaise (gardent son identité kawaii). */
export const FEATURES = [
  { id: 'antenne', name: 'Antenne étoilée', rare: 0 }, { id: 'taches', name: 'Taches lumineuses', rare: 0 }, { id: 'aureole', name: 'Auréole', rare: 0 },
  { id: 'ailes', name: 'Ailes de papillon', rare: 1 }, { id: 'corne', name: 'Corne de cristal', rare: 1 }, { id: 'oeil', name: 'Troisième œil', rare: 1 },
  { id: 'queues', name: 'Trois queues', rare: 2 }, { id: 'couronne', name: 'Couronne de pétales', rare: 2 },
];
