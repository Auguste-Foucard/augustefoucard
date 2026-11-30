// Équilibrage et contenu : paliers, familles, 25 pouvoirs, combinaisons, pièces, esprits et fusions.

/** Sept paliers. `min` = points d'anomalie cumulés depuis le début. */
export const LEVELS = [
  { n: 1, name: 'Innocence', min: 0, news: 'Un univers tout doux. Trois pouvoirs t\'attendent.' },
  { n: 2, name: 'Anomalie', min: 100, news: 'Quelque chose est entré dans la maison. Il sourit un peu trop longtemps. La salle de jeux s\'ouvre.' },
  { n: 3, name: 'Malédiction', min: 500, news: 'Ce que tu fais reste. Il s\'en souvient. Il te regarde, maintenant.' },
  { n: 4, name: 'Distorsion', min: 1500, news: 'La maison respire. Il ne cligne plus des yeux. Le jardin d\'hiver s\'ouvre.' },
  { n: 5, name: 'Chaos', min: 5000, news: 'Il n\'est plus tout à fait lui. Il est ailleurs aussi. Il se rapproche.' },
  { n: 6, name: 'Effondrement', min: 15000, news: 'Il est contre l\'écran. Il frappe, doucement. Il sait que tu es là.' },
  { n: 7, name: 'Néant', min: 50000, news: 'Il n\'y a plus de lui. Il y a ce qu\'il y avait derrière.' },
];
export function levelOf(xp) { let l = 1; for (const L of LEVELS) if (xp >= L.min) l = L.n; return l; }
/** Avancement dans le palier courant (0..1). */
export function levelProgress(xp) { const l = levelOf(xp); const a = LEVELS[l - 1].min, b = LEVELS[l] ? LEVELS[l].min : a * 2; return Math.min(1, (xp - a) / (b - a)); }
/** Position continue 0..6 (pour faire glisser couleurs et musique). */
export function levelPos(xp) { const l = levelOf(xp); return l - 1 + (l < 7 ? levelProgress(xp) : 0); }

export const FAMILIES = [
  { id: 'alch', name: 'Alchimie', color: '#7fd8ff', icon: 'potion' },
  { id: 'curse', name: 'Malédictions', color: '#b48cff', icon: 'curse' },
  { id: 'shadow', name: 'Ombres', color: '#6b5ba8', icon: 'shadow' },
  { id: 'time', name: 'Temps', color: '#7ee0c3', icon: 'hourglass' },
  { id: 'morph', name: 'Transformations', color: '#ff9fce', icon: 'morph' },
  { id: 'grav', name: 'Gravité', color: '#ffc66b', icon: 'orbit' },
  { id: 'frag', name: 'Fragmentation', color: '#ff6aa8', icon: 'shard' },
];

/** kind : instant (effet visuel), temp (dure un moment), persist (change durablement), delayed (se révèle plus tard). */
export const POWERS = [
  // Alchimie fantastique
  { id: 'potion', fam: 'alch', name: 'Potion arc-en-ciel', lvl: 1, cost: 0, pts: 12, kind: 'persist', desc: 'Son pelage change de couleur. À chaque gorgée, un peu plus.' },
  { id: 'bulles', fam: 'alch', name: 'Élixir de bulles', lvl: 1, cost: 30, pts: 14, kind: 'temp', desc: 'Il flotte dans une bulle géante… jusqu\'à ce qu\'elle éclate.' },
  { id: 'cristal', fam: 'alch', name: 'Graine de cristal', lvl: 2, cost: 160, pts: 24, kind: 'delayed', desc: 'Plantée aujourd\'hui. Demain, des cristaux auront poussé dans la maison.' },
  { id: 'transmut', fam: 'alch', name: 'Grand Œuvre', lvl: 5, cost: 5200, pts: 236, kind: 'persist', desc: 'Tout ce qu\'il touche devient or et verre. La chambre aussi.' },
  // Malédictions
  { id: 'murmure', fam: 'curse', name: 'Murmure', lvl: 1, cost: 0, pts: 12, kind: 'temp', desc: 'De petites voix lui parlent. Ses mots se brouillent pour la journée.' },
  { id: 'sceau', fam: 'curse', name: 'Sceau de lune', lvl: 2, cost: 190, pts: 25, kind: 'delayed', desc: 'Une marque sur son front. Elle s\'allumera dans deux jours.' },
  { id: 'reflets', fam: 'curse', name: 'Malédiction des reflets', lvl: 3, cost: 650, pts: 65, kind: 'temp', desc: 'Deux reflets sortent de nulle part et l\'imitent avec un temps de retard.' },
  { id: 'malefice', fam: 'curse', name: 'Grand Maléfice', lvl: 5, cost: 6400, pts: 258, kind: 'persist', desc: 'Les murs ouvrent les yeux. Une couronne sombre flotte au-dessus de lui.' },
  // Ombres
  { id: 'ombre', fam: 'shadow', name: 'Ombre vivante', lvl: 2, cost: 140, pts: 23, kind: 'temp', desc: 'Son ombre se détache et part jouer toute seule.' },
  { id: 'nuee', fam: 'shadow', name: 'Nuée d\'ombres', lvl: 3, cost: 700, pts: 70, kind: 'temp', desc: 'Des dizaines de petites ombres tournoient autour de lui.' },
  { id: 'eclipse', fam: 'shadow', name: 'Éclipse', lvl: 4, cost: 2100, pts: 126, kind: 'temp', desc: 'Toutes les lumières s\'éteignent. Il ne reste que ses yeux.' },
  { id: 'avaleur', fam: 'shadow', name: 'Avaleur d\'étoiles', lvl: 6, cost: 16000, pts: 510, kind: 'persist', desc: 'Les étoiles du ciel disparaissent, une à une. Elles ne reviennent pas.' },
  // Distorsion temporelle
  { id: 'ralenti', fam: 'time', name: 'Ralenti', lvl: 3, cost: 560, pts: 60, kind: 'temp', desc: 'Le temps s\'étire. Chaque geste dure une éternité.' },
  { id: 'boucle', fam: 'time', name: 'Boucle', lvl: 4, cost: 2300, pts: 134, kind: 'temp', desc: 'Il revit les mêmes secondes, encore et encore.' },
  { id: 'arret', fam: 'time', name: 'Arrêt du temps', lvl: 5, cost: 7000, pts: 274, kind: 'temp', desc: 'Tout se fige. Les couleurs s\'inversent. Lui seul te regarde.' },
  // Transformations magiques
  { id: 'cornes', fam: 'morph', name: 'Cornes de lune', lvl: 2, cost: 220, pts: 28, kind: 'persist', desc: 'Deux petites cornes nacrées lui poussent sur la tête.' },
  { id: 'oeil', fam: 'morph', name: 'Troisième œil', lvl: 3, cost: 800, pts: 75, kind: 'persist', desc: 'Un œil s\'ouvre sur son front. Il ne se ferme jamais vraiment.' },
  { id: 'ailes', fam: 'morph', name: 'Ailes de phalène', lvl: 4, cost: 2600, pts: 143, kind: 'persist', desc: 'Des ailes poudrées, couvertes de motifs qui ressemblent à des yeux.' },
  { id: 'queues', fam: 'morph', name: 'Queues d\'étoiles', lvl: 5, cost: 7800, pts: 289, kind: 'persist', desc: 'Sa queue se dédouble et s\'emplit d\'étoiles.' },
  // Gravité
  { id: 'levitation', fam: 'grav', name: 'Lévitation', lvl: 2, cost: 120, pts: 22, kind: 'temp', desc: 'Il décolle doucement et tourne sur lui-même.' },
  { id: 'pluie', fam: 'grav', name: 'Pluie inversée', lvl: 4, cost: 2400, pts: 139, kind: 'temp', desc: 'Les meubles tombent… vers le plafond.' },
  { id: 'effondrement', fam: 'grav', name: 'Effondrement', lvl: 6, cost: 18000, pts: 561, kind: 'instant', desc: 'La pièce entière se met à tourner autour de lui, comme autour d\'un trou noir.' },
  // Fragmentation
  { id: 'felure', fam: 'frag', name: 'Fêlure', lvl: 4, cost: 1900, pts: 122, kind: 'persist', desc: 'Des fissures lumineuses courent sur son pelage.' },
  { id: 'eclats', fam: 'frag', name: 'Éclats', lvl: 5, cost: 6000, pts: 266, kind: 'temp', desc: 'Il vole en éclats… et se reforme. Presque pareil.' },
  { id: 'dispersion', fam: 'frag', name: 'Dispersion', lvl: 6, cost: 21000, pts: 646, kind: 'temp', desc: 'Il se sépare en esprits de lumière qui hésitent à revenir.' },
];
export const powerById = (id) => POWERS.find((p) => p.id === id);
/** Cadence générale : multiplie tous les gains (réglage d'équilibrage). */
export const PACE = 0.7;
/** Améliorations : 3 niveaux de puissance par pouvoir. */
export const MAX_UP = 3;
export const upCost = (p, up) => Math.round(Math.max(40, p.cost) * (1.6 + up * 1.1));
export const powerPts = (p, up) => Math.max(1, Math.round(p.pts * (1 + up * 0.4) * PACE));

/** Combinaisons : deux pouvoirs utilisés le même jour (dans n'importe quel ordre). */
export const COMBOS = [
  { a: 'potion', b: 'bulles', id: 'prisme', name: 'Bulles prismatiques' },
  { a: 'murmure', b: 'ombre', id: 'bavarde', name: 'Ombre bavarde' },
  { a: 'levitation', b: 'bulles', id: 'aquarium', name: 'Aquarium céleste' },
  { a: 'cornes', b: 'sceau', id: 'couronne', name: 'Couronne lunaire' },
  { a: 'ralenti', b: 'eclats', id: 'fige', name: 'Explosion figée' },
  { a: 'eclipse', b: 'oeil', id: 'regard', name: 'Regard dans le noir' },
  { a: 'boucle', b: 'murmure', id: 'echo', name: 'Écho sans fin' },
  { a: 'pluie', b: 'levitation', id: 'apesanteur', name: 'Apesanteur totale' },
  { a: 'reflets', b: 'nuee', id: 'armee', name: 'Armée de reflets' },
  { a: 'felure', b: 'potion', id: 'vitrail', name: 'Vitrail' },
  { a: 'arret', b: 'effondrement', id: 'singularite', name: 'Singularité' },
  { a: 'transmut', b: 'cristal', id: 'palais', name: 'Palais de verre' },
  { a: 'avaleur', b: 'ailes', id: 'minuit', name: 'Phalène de minuit' },
  { a: 'dispersion', b: 'queues', id: 'constellation', name: 'Constellation vivante' },
];
export function comboFor(a, b) { return COMBOS.find((c) => (c.a === a && c.b === b) || (c.a === b && c.b === a)); }

export const ROOMS = [
  { id: 'chambre', name: 'Chambre', lvl: 1 },
  { id: 'jeux', name: 'Salle de jeux', lvl: 2 },
  { id: 'serre', name: 'Jardin d\'hiver', lvl: 4 },
];

/** Charges de pouvoir par journée (« énergie occulte »). */
export const chargesFor = (lvl) => 5 + (lvl >= 3 ? 1 : 0) + (lvl >= 5 ? 1 : 0) + (lvl >= 6 ? 1 : 0);

/** Palier 7 : esprits lumineux. rate = points par seconde (revenu passif). */
export const SPIRITS = {
  joie: { name: 'Joie', color: '#ffd84d', rate: 6, trait: 'Bondit partout, ne tient pas en place.' },
  peur: { name: 'Peur', color: '#6fb6ff', rate: 6, trait: 'Tremble et fuit ton doigt.' },
  colere: { name: 'Colère', color: '#ff5a5a', rate: 6, trait: 'Vibre, fonce, rebondit sur les murs.' },
  tendresse: { name: 'Tendresse', color: '#ff9fd0', rate: 6, trait: 'Suit les autres esprits de près.' },
  memoire: { name: 'Mémoire', color: '#a98bff', rate: 6, trait: 'Tourne lentement et se souvient de tout.' },
  lumiere: { name: 'Lumière', color: '#fff4c2', rate: 22, trait: 'Éclaire la pièce autour d\'elle.', tier: 2 },
  tempete: { name: 'Tempête', color: '#8fa3c8', rate: 22, trait: 'Crépite de petits éclairs.', tier: 2 },
  nostalgie: { name: 'Nostalgie', color: '#d6b8ff', rate: 22, trait: 'Rejoue des sons du premier jour.', tier: 2 },
  frisson: { name: 'Frisson', color: '#8ef0c8', rate: 22, trait: 'Fait trembler tout ce qui l\'entoure.', tier: 2 },
  rancune: { name: 'Rancune', color: '#b0305a', rate: 22, trait: 'Grossit quand on l\'ignore.', tier: 2 },
  equilibre: { name: 'Équilibre', color: '#bfe8ff', rate: 70, trait: 'Calme et tempête à la fois.', tier: 3 },
  pardon: { name: 'Pardon', color: '#ffc2a8', rate: 70, trait: 'Ses couleurs adoucissent la pièce.', tier: 3 },
  chimere: { name: 'Chimère', color: '#c8c8d8', rate: 12, trait: 'Une fusion ratée. Elle a l\'air perdue.', tier: 2 },
  coeur: { name: 'Cœur originel', color: '#ffffff', rate: 260, trait: 'Tout ce qu\'il était, réuni.', tier: 4 },
};
export const FUSIONS = [
  ['joie', 'tendresse', 'lumiere'], ['peur', 'colere', 'tempete'], ['memoire', 'tendresse', 'nostalgie'], ['joie', 'peur', 'frisson'], ['colere', 'memoire', 'rancune'],
  ['lumiere', 'tempete', 'equilibre'], ['nostalgie', 'rancune', 'pardon'], ['frisson', 'lumiere', 'equilibre'], ['equilibre', 'pardon', 'coeur'],
];
export function fuse(a, b) { const f = FUSIONS.find(([x, y]) => (x === a && y === b) || (x === b && y === a)); return f ? f[2] : 'chimere'; }
/** Transmutation d'un esprit de base vers le suivant (cycle). */
export const TRANSMUTE = { joie: 'tendresse', tendresse: 'memoire', memoire: 'peur', peur: 'colere', colere: 'joie', chimere: 'joie' };
export const TRANSMUTE_COST = 400;
