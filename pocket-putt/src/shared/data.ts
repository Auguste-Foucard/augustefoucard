/** Données de jeu : caractéristiques, balles, pouvoirs. Ajouter une ligne suffit pour ajouter du contenu. */
import { MODS, speedOf, SPIN, TUNE, type ActKind, type Params } from './physics.ts';
export { forceOf, speedOf } from './physics.ts';

/** Les deux caractéristiques du jeu. Une valeur = entraînement du joueur + bonus de sa balle. */
export const STATS = ['pow', 'pre'] as const;
export type Stat = (typeof STATS)[number];
export type StatLevels = Record<Stat, number>;
export const STAT_INFO: Record<Stat, { name: string; desc: string; /** valeur au départ, et à la fin de l'entraînement */ base: number; max: number }> = {
  pow: { name: 'Force', desc: 'Le pourcentage maximal de tes tirs.', base: 60, max: 120 },
  pre: { name: 'Précision', desc: 'Jusqu’à ce pourcentage, la balle part exactement où tu vises.', base: 30, max: 100 },
};
/** Nombre d'améliorations par caractéristique. */
export const MAX_STAT = 20;
/** Plafonds du jeu, balle comprise. Aucune amélioration ni aucun bonus permanent ne les dépasse, pour personne. */
export const CAP: StatLevels = { pow: 130, pre: 110 };
export const statCost = (n: number) => Math.round((60 + 32 * n + 8 * n * n) / 10) * 10;
/** Valeur d'une caractéristique après `n` améliorations. */
export const statVal = (s: Stat, n: number) => Math.round(STAT_INFO[s].base + ((STAT_INFO[s].max - STAT_INFO[s].base) * Math.max(0, Math.min(MAX_STAT, n))) / MAX_STAT);

/** Atouts passifs des balles, en pourcentage. Fixés balle par balle, jamais tirés au sort ; ils progressent avec le niveau de la balle, jusqu'à `cap`. Les mêmes pour un joueur et pour un adversaire virtuel. */
export type Trait = 'aimant' | 'nomade' | 'ancrage' | 'dynamo' | 'polaire' | 'inertie' | 'petit' | 'portail' | 'amorti' | 'souple';
export type Passives = Partial<Record<Trait, number>>;
export const TRAITS: Record<Trait, { name: string; /** ce que mesure le pourcentage */ of: string; desc: string; cap: number }> = {
  aimant: { name: 'Aimant', of: 'Vitesse acceptée par le trou', desc: 'Le trou garde une balle un peu trop rapide.', cap: 22 },
  nomade: { name: 'Nomade', of: 'Résistance au sable, à la boue et à la neige', desc: 'Les terrains lourds la freinent moins.', cap: 45 },
  ancrage: { name: 'Ancrage', of: 'Résistance aux poussées adverses', desc: 'Une balle adverse la déplace moins.', cap: 45 },
  dynamo: { name: 'Dynamo', of: 'Efficacité des accélérateurs', desc: 'Les bandes d’accélération la lancent plus fort.', cap: 32 },
  polaire: { name: 'Polaire', of: 'Contrôle sur la glace', desc: 'La glace la fait moins glisser.', cap: 55 },
  inertie: { name: 'Inertie', of: 'Vitesse gardée contre un mur', desc: 'Elle repart plus vive quand elle tape un mur.', cap: 20 },
  petit: { name: 'Petit jeu', of: 'Tolérance du trou sur un petit tir', desc: 'Jusqu’à 40 % de force, le trou pardonne davantage.', cap: 30 },
  portail: { name: 'Portail', of: 'Élan à la sortie d’un téléporteur', desc: 'Elle ressort plus vite qu’elle n’est entrée.', cap: 38 },
  amorti: { name: 'Amortisseur', of: 'Amortissement des collisions', desc: 'Elle perd moins d’élan en heurtant une balle et recule moins devant un obstacle.', cap: 36 },
  souple: { name: 'Souplesse', of: 'Dispersion en moins des tirs puissants', desc: 'Au-delà de ta Précision, le trait s’ouvre moins.', cap: 38 },
};
export const TRAIT_IDS = Object.keys(TRAITS) as Trait[];
/** Traduit Force, Précision et atouts en grandeurs physiques. Joueurs et adversaires virtuels passent tous par ici. */
export function params(v: StatLevels, a: Passives = {}): Params {
  const f = Math.max(0, Math.min(CAP.pow, v.pow)), q = Math.max(0, Math.min(CAP.pre, v.pre)), k = (t: Trait) => Math.max(0, Math.min(TRAITS[t].cap, a[t] ?? 0)) / 100;
  const P: Params = { vmax: speedOf(f), sure: q, aim: q / 3.5, capture: 385 * (1 + k('aimant')), brake: 1, bounce: 0.044, resist: 0.856 * (1 - k('nomade')), grip: 1 + k('polaire') };
  for (const [t, n] of [['inertie', 'keep'], ['ancrage', 'firm'], ['dynamo', 'dyn'], ['petit', 'near'], ['portail', 'port'], ['amorti', 'soft'], ['souple', 'flex']] as const) if (k(t)) P[n] = k(t);
  return P;
}
/** Valeurs identiques pour tous : défi du jour, matchs classés entre vrais joueurs, option « Identiques ». */
export const STD: StatLevels = { pow: 90, pre: 70 };
export const STANDARD: Params = params(STD);

/** `up`, `coins` : éclats et pièces pour passer aux niveaux 2 à 5. `dup` : éclats donnés par un doublon. Le prix d'achat, lui, est propre à chaque balle : voir PRICE. */
export const RARITIES = [
  { name: 'Commune', color: '#7f9cb8', up: [0, 5, 12, 25, 50], coins: [0, 60, 160, 400, 900], dup: 5 },
  { name: 'Rare', color: '#2f8fe8', up: [0, 10, 25, 50, 100], coins: [0, 180, 450, 1000, 2200], dup: 12 },
  { name: 'Épique', color: '#b04be0', up: [0, 20, 45, 90, 180], coins: [0, 320, 800, 1700, 3600], dup: 35 },
  { name: 'Légendaire', color: '#f2a516', up: [0, 35, 80, 160, 300], coins: [0, 600, 1500, 3000, 6000], dup: 90 },
  { name: 'Mythique', color: '#8a2bff', up: [0, 60, 140, 280, 500], coins: [0, 1000, 2500, 5000, 9000], dup: 220 },
  { name: 'Ancestrale', color: '#e8472a', up: [0, 100, 220, 420, 750], coins: [0, 1800, 4500, 9000, 16000], dup: 500 },
  /** Hors catalogue : ni coffre, ni boutique. Une seule balle, à une seule personne. */
  { name: 'Unique', color: '#e9c46a', up: [0, 100, 220, 420, 750], coins: [0, 1800, 4500, 9000, 16000], dup: 0 },
];
export const EPIC = 2, LEGEND = 3, MYTHIC = 4, ANCIENT = 5, UNIQUE = 6;
/** Élément d'une balle ancestrale : il décide de son aura et de son apparition. */
export const ELEMENT: Record<string, 'nuit' | 'glace' | 'feu'> = { neant: 'nuit', funeste: 'nuit', glacier: 'glace', blizzard: 'glace', lave: 'feu', phenix: 'feu' };
export const BALL_MAX = 5;
export type Pattern = 'bauble' | 'snow' | 'ginger' | 'deer' | 'santa' | 'gold' | 'gift' | 'plain' | 'img' | 'saison';
/** `img` : case de l'illustration dans les planches. */
export interface Ball { id: string; name: string; rar: number; c1: string; c2: string; pat: Pattern; st: Partial<StatLevels>; /** atouts passifs au niveau 1, en % */ at?: Passives; desc: string; img?: number; /** jamais dans les coffres ni la boutique : seulement offerte, et comptée nulle part comme manquante */ solo?: boolean; /** apparence d'événement, sans aucun bonus */ skin?: boolean }
/** Apparence d'événement, aux effets simples ; celles des saisons ont les leurs, comme les autres balles. */
export const bare = (b: Ball) => !!b.skin && b.pat !== 'saison';
const b = (id: string, name: string, rar: number, img: number, c1: string, c2: string, st: Partial<StatLevels>, desc: string, at: Passives = {}): Ball => ({ id, name, rar, pat: img < 0 ? 'plain' : 'img', img: img < 0 ? undefined : img, c1, c2, st, desc, at });
/** Bonus au niveau 1 de la balle ; chaque niveau suivant ajoute 25 %. Chaque balle a son rôle : c1 est sa couleur dominante, c2 celle de ses effets. */
export const BALLS: Ball[] = [
  b('atlas', 'Atlas', 0, -1, '#fffaf0', '#d9cfb8', { pow: 3, pre: 3 }, 'La compagne des débuts.'),
  b('marine', 'Marine', 0, 0, '#dfe6f5', '#1c2f63', { pow: 4, pre: 4 }, 'Régulière par tous les temps.'),
  b('cerise', 'Berlingot', 0, 1, '#d5152f', '#ffffff', { pow: 7, pre: 3 }, 'Un bonbon qui file droit.'),
  b('citron', 'Citron vert', 0, 3, '#f5cf00', '#2f8a10', { pow: 9 }, 'Vive, acidulée, pressée.'),
  b('coquille', 'Sakura', 0, 7, '#f7a8cf', '#d3225f', { pre: 9 }, 'Légère, elle tombe où tu veux.'),
  b('noisette', 'Crépuscule', 0, 13, '#f0592c', '#ffc93c', { pre: 6, pow: 2 }, 'Née sur la plage, à l’aise dans le sable.', { nomade: 8 }),
  b('boussole', 'Rose des vents', 1, 2, '#17171c', '#e9dcc0', { pre: 14, pow: 2 }, 'Elle montre toujours la voie.'),
  b('sillage', 'Éclair', 1, 4, '#0f8f86', '#eafffb', { pow: 9, pre: 7 }, 'Rapide et franche.'),
  b('brume', 'Clair de lune', 1, 5, '#0d1f55', '#f3cf6a', { pre: 13, pow: 4 }, 'Elle veille sur tes longs tirs.'),
  b('quartz', 'Saphir', 1, 6, '#0a52d6', '#4fd2ff', { pow: 13, pre: 4 }, 'Taillée pour aller loin.'),
  b('comete', 'Tigre', 1, 9, '#f57a10', '#1d1712', { pow: 16 }, 'Puissance pure.'),
  b('flocon', 'Flocon', 1, 12, '#cfe6fb', '#1c6ee0', { pre: 9, pow: 5 }, 'Imperturbable sur la glace.', { polaire: 14 }),
  b('vinyle', 'Vinyle', 1, 34, '#15151a', '#ff4a4a', { pow: 14, pre: 3 }, 'Elle garde le tempo.'),
  b('origami', 'Cocotte', 1, 33, '#efe5d2', '#234fa8', { pre: 13, pow: 3 }, 'Pliée au millimètre.'),
  b('fougere', 'Ambre', 1, 31, '#d98409', '#ffd257', { pow: 9, pre: 9 }, 'Des millions d’années de patience.'),
  b('pixel', 'Pixel', 1, 39, '#c21fa0', '#22e6ff', { pow: 14, pre: 2 }, 'Sortie tout droit d’une borne d’arcade.'),
  b('lagon', 'Cobra', 2, 10, '#0b5a33', '#f0c95a', { pre: 18, pow: 5 }, 'Elle fixe le trou et ne le lâche plus.'),
  b('braise', 'Magma', 2, 15, '#2a1a1c', '#ff5a1f', { pow: 18, pre: 5 }, 'Forgée dans le cratère.'),
  b('givre', 'Aile de cristal', 2, 18, '#4a6fe6', '#7ff0ff', { pre: 13, pow: 8 }, 'Elle vole sur la glace.', { polaire: 18 }),
  b('orage', 'Orbite', 2, 14, '#3a1277', '#c89bff', { pow: 21, pre: 3 }, 'Elle tourne autour du trou, puis elle plonge.'),
  b('rouage', 'Pirate', 2, 8, '#131217', '#f4efe6', { pow: 11, pre: 12 }, 'Aucun point faible.'),
  b('kintsugi', 'Porcelaine', 2, 26, '#d9dae2', '#ffd257', { pre: 14, pow: 9 }, 'Réparée à l’or, plus belle qu’avant.'),
  b('circuit', 'Circuit', 2, 29, '#0a0f12', '#22f0e0', { pow: 15, pre: 8 }, 'Branche-la sur un accélérateur.', { dynamo: 12 }),
  b('meduse', 'Méduse', 2, 30, '#0b4f86', '#ff8df0', { pre: 17, pow: 7 }, 'Elle dérive, légère, jusqu’au trou.'),
  b('lotus', 'Lotus', 2, 32, '#0f4a34', '#ff9cc7', { pre: 19, pow: 3 }, 'Le calme avant le trou.', { aimant: 6 }),
  b('illusion', 'Illusion', 2, 36, '#f4f4f4', '#17171c', { pow: 13, pre: 10 }, 'Où va-t-elle ? Trop tard.'),
  b('encre', 'Encre', 2, 38, '#101014', '#f4f2ec', { pow: 18, pre: 6 }, 'Un seul coup de pinceau.'),
  b('couronne', 'Couronne', 3, 11, '#a3101f', '#ffd257', { pow: 15, pre: 15 }, 'Pour celles et ceux qui règnent.'),
  b('aurore', 'Œil du destin', 3, 16, '#3c0f80', '#ffc83a', { pre: 23, pow: 9 }, 'Il voit déjà le trou.'),
  b('titan', 'Titan', 3, 17, '#15130f', '#f2b632', { pow: 25, pre: 5 }, 'Un colosse d’or et d’ébène. Bon courage pour le bouger.', { ancrage: 20 }),
  b('eclipse', 'Constellation', 3, 19, '#0d0b14', '#b26bff', { pow: 18, pre: 15 }, 'Les étoiles tracent sa route.'),
  b('horloge', 'Horlogère', 3, 27, '#0f4a48', '#ffd257', { pre: 23, pow: 7 }, 'Toujours à l’heure, toujours au centre.'),
  b('vitrail', 'Vitrail', 3, 28, '#2a6fe0', '#ffe14a', { pow: 20, pre: 10 }, 'Chaque bande allume une couleur.', { inertie: 7 }),
  b('opale', 'Opale', 3, 35, '#c9c2ff', '#9ff0ff', { pre: 17, pow: 14 }, 'La glace lui va comme un miroir.', { polaire: 22 }),
  b('boreale', 'Nuit polaire', 3, 37, '#12206e', '#2affa0', { pow: 15, pre: 18 }, 'Le ciel du nord la guide jusqu’au trou.'),
  b('trounoir', 'Trou noir', 4, 20, '#12081f', '#a63dff', { pre: 19, pow: 17 }, 'Tout finit par y tomber.', { aimant: 10 }),
  b('foudre', 'Couronne de foudre', 4, 21, '#3a0d78', '#c777ff', { pow: 21, pre: 16 }, 'Le tonnerre la propulse.', { dynamo: 17 }),
  b('totale', 'Éclipse totale', 4, 22, '#0d0816', '#b04bff', { pre: 21, pow: 18 }, 'Le jour s’éteint sur son passage.'),
  b('dragon', 'Dragon astral', 4, 23, '#1a0b33', '#b99bff', { pow: 29, pre: 11 }, 'Un souffle, et tout le terrain tremble.'),
  b('polaire', 'Étoile polaire', 4, 24, '#2c0b63', '#ffc83a', { pre: 29, pow: 11 }, 'Impossible de se perdre.'),
  b('infini', 'Infini', 4, 25, '#160a26', '#ffbf3a', { pow: 20, pre: 19 }, 'Aucun terrain, aucune limite.'),
  // Ancestrales : trois collections, ténèbres, glace et feu.
  b('neant', 'Obsidienne', 5, 40, '#0b0813', '#a24dff', { pow: 22, pre: 22 }, 'Taillée dans la nuit. Le trou l’appelle.', { aimant: 11 }),
  b('funeste', 'Fumée noire', 5, 41, '#140a20', '#8a2bff', { pow: 30, pre: 14 }, 'On la voit passer. On ne la voit pas arriver.', { inertie: 9, portail: 14 }),
  b('glacier', 'Cœur de glacier', 5, 42, '#2f86e0', '#a7e8ff', { pre: 28, pow: 16 }, 'Un cristal plus vieux que la mer.', { polaire: 27, ancrage: 18 }),
  b('blizzard', 'Blizzard', 5, 43, '#bfe6ff', '#7fe0ff', { pre: 26, pow: 18 }, 'La tempête tient dans une main.', { polaire: 24, dynamo: 12 }),
  b('lave', 'Cœur de lave', 5, 44, '#2c1815', '#ff5a14', { pow: 32, pre: 12 }, 'Elle bat encore.', { inertie: 10, amorti: 12 }),
  b('phenix', 'Phénix', 5, 45, '#e8330a', '#ffc23a', { pow: 26, pre: 18 }, 'Elle renaît de chaque bunker.', { nomade: 22, souple: 12 }),
  // Collections de la 3.3, dessinées par le propriétaire du jeu. Légendaires, mythiques, puis ancestrales : une famille à part, chacune dans son propre univers.
  b('ruche', 'Ruche', 3, 46, '#17120a', '#ffb01f', { pow: 21, pre: 12 }, 'Tout un essaim la pousse.'),
  b('carillon', 'Carillon', 3, 47, '#0f4a3c', '#ffd257', { pre: 24, pow: 9 }, 'Le trou sonne avant même qu’elle arrive.'),
  b('koi', 'Koï', 3, 48, '#f3ece0', '#e8402a', { pre: 20, pow: 13 }, 'Elle glisse comme dans l’eau d’un bassin.'),
  b('monarque', 'Papillon', 3, 49, '#1c1008', '#ff9d1c', { pow: 16, pre: 14 }, 'Un battement d’ailes, et tout bascule.'),
  b('magnetite', 'Magnétite', 3, 50, '#1a1d26', '#ff4a3c', { pow: 24, pre: 6 }, 'Pôle nord, pôle sud, plein trou.', { aimant: 8 }),
  b('mycelium', 'Mycélium', 3, 51, '#1f3a1c', '#ff8fd0', { pow: 12, pre: 18 }, 'Son réseau passe sous le sable et la boue.', { nomade: 18 }),
  b('genese', 'Genèse', 4, 52, '#3a1f8c', '#ffb52e', { pow: 18, pre: 19 }, 'Le code de la vie, dans une balle.'),
  b('cartographe', 'Cartographe', 4, 53, '#12382c', '#e9dcb0', { pre: 20, pow: 14 }, 'Elle connaît déjà tous les chemins.', { nomade: 22 }),
  b('miroir', 'Miroir', 4, 54, '#8fa6bf', '#dff1ff', { pow: 17, pre: 17 }, 'Chaque bande lui renvoie son élan.', { inertie: 10 }),
  b('recif', 'Récif', 4, 55, '#0f8fa0', '#ff6a5e', { pow: 22, pre: 16 }, 'Le courant travaille pour elle.'),
  b('songe', 'Songe', 4, 56, '#6a3fc0', '#ffd98a', { pre: 20, pow: 19 }, 'Elle flotte entre deux mondes.'),
  b('marionnette', 'Marionnette', 4, 57, '#8f1420', '#ffd257', { pre: 22, pow: 17 }, 'Quelqu’un, là-haut, tire les ficelles.'),
  b('arbre', 'Arbre-Monde', 5, 58, '#0d3a22', '#ffe27a', { pre: 26, pow: 18 }, 'Ses racines tiennent tous les terrains ensemble.', { nomade: 20, ancrage: 22 }),
  b('leviathan', 'Léviathan', 5, 59, '#0a2f5c', '#35ccf2', { pow: 28, pre: 16 }, 'Ce qui dort au fond vient de se réveiller.', { ancrage: 20, polaire: 16, amorti: 12 }),
  b('sphinx', 'Sphinx', 5, 60, '#16246e', '#ffc23a', { pre: 29, pow: 15 }, 'Elle connaît la réponse. C’est le trou.', { petit: 15, aimant: 6 }),
  b('forge', 'Forge des Dieux', 5, 61, '#15110d', '#ff9d1c', { pow: 30, pre: 15 }, 'Trois coups de marteau ont suffi à la créer.', { amorti: 18, inertie: 8 }),
  b('architecte', 'Paradoxe', 5, 62, '#1c1a52', '#cbb8ff', { pow: 22, pre: 22 }, 'Elle dessine des chemins qui n’existent pas.', { portail: 19, inertie: 7 }),
  b('roi', 'Roi de l’Échiquier', 5, 63, '#14110c', '#ffd257', { pow: 24, pre: 20 }, 'Échec, et trou.', { ancrage: 22, petit: 10 }),
  // Balles de la 5.24 : l'atelier, puis Foot & Cultures. Dessinées par le propriétaire du jeu.
  b('donut', 'Donut Pop', 1, 87, '#ffd21f', '#ff6fae', { pow: 11, pre: 5 }, 'Un donut, une planche de skate, zéro sérieux.', { souple: 9 }),
  b('buteur', 'Le Buteur', 2, 82, '#f4f6f8', '#37b54a', { pow: 15, pre: 7 }, 'Dans la surface, il ne tremble jamais.', { petit: 9 }),
  b('fennec', 'Fennec', 2, 84, '#0f8a4a', '#e0263a', { pre: 12, pow: 10 }, 'Le petit renard des dunes. Le sable, c’est chez lui.', { nomade: 14 }),
  b('monarch', 'Monarque', 3, 65, '#1c0f26', '#ff9a1c', { pre: 19, pow: 11 }, 'Un battement d’ailes au-dessus du trou.', { petit: 11 }),
  b('ariane', 'Fil d’Ariane', 3, 66, '#14243f', '#ffd257', { pre: 24, pow: 6 }, 'Le fil d’or connaît la sortie.', { aimant: 7 }),
  b('porcelaine', 'Kintsugi', 3, 73, '#f2efe8', '#ffc94a', { pre: 17, pow: 13 }, 'Chaque choc la rend plus belle.', { amorti: 14 }),
  b('grues', 'Origami', 3, 74, '#fff4e0', '#e8473a', { pre: 21, pow: 9 }, 'Mille grues, un seul vœu.', { souple: 13 }),
  b('mirage', 'Mirage', 3, 75, '#8f7bff', '#7ff0ff', { pow: 18, pre: 12 }, 'Tu la vois ici. Elle est déjà là-bas.', { portail: 14 }),
  b('onze', 'Onze d’or', 3, 83, '#f2b632', '#fff0a8', { pow: 21, pre: 9 }, 'Toute une saison dans un seul tir.', { dynamo: 13 }),
  b('zellige', 'Zellige', 3, 85, '#1f5fb8', '#21b7b0', { pre: 18, pow: 12 }, 'Chaque carreau renvoie la lumière, chaque bande renvoie la balle.', { inertie: 7 }),
  b('sables', 'Rose des sables', 3, 86, '#d08a52', '#ffcf8a', { pow: 16, pre: 14 }, 'Le désert l’a sculptée. Il ne la retient pas.', { nomade: 19 }),
  b('bulle', 'Bulle de rêve', 4, 67, '#c9a6ff', '#8effd2', { pre: 22, pow: 14 }, 'Rien ne la fait éclater.', { amorti: 17 }),
  b('koiceleste', 'Koi céleste', 4, 68, '#122a6b', '#ff7a5a', { pre: 20, pow: 16 }, 'Elle nage entre les étoiles gelées.', { polaire: 25 }),
  b('marees', 'Lune des marées', 4, 69, '#10306e', '#dff1ff', { pow: 23, pre: 13 }, 'La marée monte. Personne ne la repousse.', { ancrage: 22 }),
  b('astrale', 'Horloge astrale', 4, 76, '#13224f', '#ffd257', { pre: 25, pow: 11 }, 'Même les grands tirs tombent à l’heure.', { souple: 16 }),
  b('aurora', 'Aurore boréale', 4, 77, '#0d1f4f', '#3dffb0', { pow: 19, pre: 17 }, 'Elle entre dans une lumière et sort d’une autre.', { portail: 18 }),
  b('ames', 'Lanterne des âmes', 4, 78, '#2a1430', '#ffb13a', { pre: 26, pow: 10 }, 'Une petite flamme suffit à trouver le trou.', { petit: 14 }),
  b('comores', 'Perle des Comores', 4, 88, '#1f9e5a', '#36d6d0', { pow: 21, pre: 15 }, 'Quatre îles, quatre étoiles, un seul élan.', { inertie: 9 }),
  b('jardin', 'Le Jardin suspendu', 5, 70, '#2f7a3a', '#ffb0d0', { pre: 25, pow: 19 }, 'Il pousse là où elle passe.', { nomade: 18, souple: 14 }),
  b('epure', 'L’Architecte', 5, 71, '#12306b', '#9fd8ff', { pre: 30, pow: 14 }, 'Tout est calculé, même l’impossible.', { souple: 19 }),
  b('ombres', 'Théâtre d’ombres', 5, 72, '#2a0f2c', '#ffc94a', { pow: 23, pre: 21 }, 'Elle sort côté cour, elle revient côté jardin.', { portail: 16, amorti: 14 }),
  b('rosace', 'Rosace éternelle', 5, 79, '#3a2a8c', '#ff6fae', { pre: 23, pow: 21 }, 'Toutes les couleurs de la lumière.', { inertie: 7, petit: 9, souple: 9 }),
  b('singularite', 'Singularité', 5, 80, '#0a0618', '#b05cff', { pow: 29, pre: 15 }, 'Même la lumière renonce.', { aimant: 10, dynamo: 13 }),
  b('mondes', 'Atlas des mondes', 5, 81, '#7a4a1c', '#ffd98a', { pow: 21, pre: 23 }, 'Tous les terrains y sont déjà dessinés.', { nomade: 16, polaire: 16, portail: 12 }),
  { ...b('reine', 'La Reine ♡', UNIQUE, 64, '#efe0c4', '#ffd257', { pre: 32, pow: 14 }, 'Reine de l’Échiquier, édition unique. Il n’en existe qu’une, offerte par Auguste.', { aimant: 12 }), solo: true },
];
/** Prix d'achat de chaque balle, en diamants : sa valeur dépend de ses atouts et de ses animations. Moins elle coûte, plus elle sort des coffres parmi ses semblables. */
export const PRICE: Record<string, number> = {
  marine: 8, cerise: 10, citron: 10, coquille: 12, noisette: 14,
  boussole: 24, sillage: 26, brume: 28, comete: 28, fougere: 30, pixel: 30, vinyle: 32, origami: 34, quartz: 36, flocon: 40, donut: 45,
  lagon: 65, braise: 95, orage: 70, encre: 75, rouage: 80, kintsugi: 80, illusion: 85, meduse: 90, givre: 100, circuit: 105, buteur: 110, lotus: 115, fennec: 120,
  eclipse: 180, monarque: 190, couronne: 200, horloge: 215, boreale: 230, aurore: 240, ruche: 255, koi: 270, carillon: 285, mycelium: 310, opale: 330, vitrail: 350, titan: 380, magnetite: 420,
  zellige: 460, sables: 490, monarch: 550, ariane: 600, porcelaine: 650, onze: 720, grues: 800, mirage: 950,
  infini: 750, totale: 780, songe: 820, recif: 850, polaire: 880, marionnette: 900, genese: 920, dragon: 960, cartographe: 1000, miroir: 1050, foudre: 1100, trounoir: 1150,
  astrale: 1200, bulle: 1250, koiceleste: 1350, marees: 1450, aurora: 1500, comores: 1650, ames: 1800,
  neant: 2200, funeste: 2300, blizzard: 2350, lave: 2400, glacier: 2450, phenix: 2600, rosace: 2500, architecte: 2700, sphinx: 2750, forge: 2800, roi: 2900, arbre: 3000, leviathan: 3200, singularite: 3300, jardin: 3500, epure: 3700, ombres: 3900, mondes: 4200,
};
/** Zéro : pas à vendre. */
export const priceOf = (id: string) => PRICE[id] ?? 0;
/** Collections thématiques ; une balle peut n'appartenir à aucune. */
export const THEMES: Record<string, { name: string; ids: string[] }> = {
  foot: { name: 'Football', ids: ['buteur', 'onze'] },
  pays: { name: 'Pays', ids: ['fennec', 'comores', 'zellige', 'sables', 'boreale'] },
  cultures: { name: 'Cultures', ids: ['coquille', 'origami', 'kintsugi', 'lotus', 'koi', 'koiceleste', 'porcelaine', 'grues', 'ames', 'ombres', 'marionnette', 'ariane', 'sphinx', 'zellige', 'rosace', 'jardin'] },
  humour: { name: 'Humour', ids: ['donut', 'cerise', 'citron', 'pixel', 'rouage', 'illusion', 'architecte'] },
  objets: { name: 'Objets', ids: ['vinyle', 'boussole', 'horloge', 'carillon', 'circuit', 'vitrail', 'miroir', 'cartographe', 'astrale', 'epure', 'mondes', 'roi'] },
};
/** Balles que tout le monde peut réunir. */
export const COMMON_SET = BALLS.filter((x) => !x.solo);
export const BALL = new Map(BALLS.map((x) => [x.id, x]));
/** Anciennes balles remplacées par une balle de la nouvelle collection, toujours de valeur égale ou supérieure. */
export const MOVED: Record<string, string> = { galet: 'coquille', sabot: 'citron', menthe: 'noisette', trefle: 'marine', brique: 'sillage', pollen: 'boussole', reglisse: 'comete', ambre: 'brume', mousse: 'quartz' };
export const ballOf = (id: string): Ball => BALL.get(id) ?? BALL.get(MOVED[id]) ?? BALL.get('atlas')!;
/** Atouts d'une balle à ce niveau, plafonds compris : +25 % de leur valeur de départ par niveau. */
export function passives(id: string, lvl: number): Passives {
  const o: Passives = {}, k = 1 + 0.25 * (lvl - 1); for (const [t, v] of Object.entries(ballOf(id).at ?? {})) o[t as Trait] = Math.min(TRAITS[t as Trait].cap, Math.round(v * k * 10) / 10); return o;
}
export function ballBonus(id: string, lvl: number): Partial<StatLevels> {
  const o: Partial<StatLevels> = {}, k = 1 + 0.25 * (lvl - 1);
  for (const [s, v] of Object.entries(ballOf(id).st)) o[s as Stat] = Math.round(v * k);
  return o;
}
/** Force et Précision d'un joueur : ses améliorations, plus sa balle. */
export function statsOf(up: StatLevels, ball: string, lvl: number): StatLevels {
  const bonus = ballBonus(ball, lvl), of = (s: Stat) => Math.min(CAP[s], statVal(s, up[s]) + (bonus[s] ?? 0)); return { pow: of('pow'), pre: of('pre') };
}
export const playerParams = (up: StatLevels, ball: string, lvl: number): Params => params(statsOf(up, ball, lvl), passives(ball, lvl));

export type PowerId = 'huile' | 'ancrage' | 'impulsion' | 'protection' | 'prisme' | 'rebond' | 'retour' | 'assistance' | 'bouclier' | 'repulsion' | 'incoulable' | 'assassin' | 'fantome' | 'belier' | 'echange' | 'invincible' | 'confusion'
  | 'amortisseur' | 'plume' | 'degel' | 'toutterrain' | 'frein' | 'microtir' | 'effet' | 'saut' | 'verglas' | 'miniature' | 'rafale' | 'aimant' | 'piege' | 'boomerang' | 'colosse' | 'surcharge' | 'miroir' | 'chronos' | 'portail' | 'raz' | 'contresort' | 'singularite' | 'eclipse';
/**
 * Une carte d'atout, décrite une seule fois : collection, coffres, parties, annonces, bots et serveur lisent tous cette définition.
 * when : « fly » se déclenche pendant que la balle roule, « next » s'engage avant de tirer, pour le tir de ce tour, « now » agit tout de suite, à son tour et balle arrêtée.
 * Une activation refusée ne consomme jamais la carte. Les forces et les durées se règlent dans TUNE (physics.ts).
 */
export interface Power {
  name: string; /** effet, tel qu'il est vraiment appliqué */ desc: string; /** combien de temps */ dur: string; /** quand la jouer */ cond: string; /** ce qu'elle ne fait pas */ lim: string; /** ce que lit celui qui la subit ou la voit jouer */ say: string;
  uses: number; when: 'fly' | 'next' | 'now'; mod: number; /** à choisir avant d'activer : un sens, ou un endroit du terrain */ pick?: 'side' | 'spot';
  rar: number; /** prix d'une utilisation, en pièces */ price: number; /** niveau à partir duquel un adversaire virtuel peut avoir la carte */ lvl: number; color: string; /** n'a de sens que face à d'autres balles */ vs?: true;
  /** ne se joue pas tant que cette autre carte agit sur la balle */ not?: PowerId;
}
const M = MODS, PC = (v: number) => Math.round(v * 100), ROLL = 'Pendant que ta balle roule.', AIM = 'À ton tour, avant de tirer.', SHOT = 'Un seul tir : celui que tu prépares.', HERE = 'À ton tour, balle arrêtée, avant de tirer.', ONCE = 'Immédiat, une seule fois.';
export const POWERS: Record<PowerId, Power> = {
  // ------------------------------------------------------------ Communes
  protection: { name: 'Protection', desc: 'Le sable, la boue et la neige se comportent comme la pelouse.', dur: SHOT, cond: AIM, lim: 'Sans effet sur la glace, le scotch et les flèches.', say: 'Le sable, la boue et la neige ne la ralentissent plus.', uses: 1, when: 'next', mod: M.protect, rar: 0, price: 100, lvl: 5, color: '#b98a34' },
  rebond: { name: 'Rebond renforcé', desc: 'La première fois que ta balle tape un mur, elle repart plus vite qu’elle n’arrive.', dur: 'Un seul tir, un seul mur.', cond: AIM, lim: 'Sans effet sur un mur à peine frôlé.', say: 'Le premier mur la renvoie plus vite.', uses: 1, when: 'next', mod: M.bounce, rar: 0, price: 120, lvl: 12, color: '#d63a72' },
  bouclier: { name: 'Bouclier', desc: 'Assassin ne peut plus t’éliminer. Si un adversaire te pousse à l’eau et prend ta place, c’est lui qui est éliminé. Ton tir de ce tour traverse aussi les obstacles mobiles.', dur: 'Tout de suite, et pendant le tour de tous les autres, jusqu’au début de ton prochain tour.', cond: AIM, lim: 'Ta balle peut toujours être poussée.', say: 'Assassin ne peut rien contre lui, et qui prend sa place est éliminé.', uses: 1, when: 'now', mod: M.shield, rar: 0, price: 120, lvl: 20, color: '#7a36c9' },
  belier: { name: 'Bélier', desc: 'Ta balle pèse trois fois plus lourd. Elle propulse les autres sans presque dévier.', dur: SHOT, cond: AIM, lim: 'Une balle sous Ancrage ne bouge pas.', say: 'Sa balle pèse trois fois plus lourd.', uses: 1, when: 'next', mod: M.heavy, rar: 0, price: 180, lvl: 4, color: '#a5532a', vs: true },
  amortisseur: { name: 'Amortisseur', desc: `Contre un mur, ta balle repart avec ${PC(1 - TUNE.soft)} % de vitesse en moins.`, dur: SHOT, cond: AIM, lim: 'Sans effet sur les bumpers, les obstacles mobiles et les autres balles.', say: 'Les murs la renvoient bien moins fort.', uses: 1, when: 'next', mod: M.soft, rar: 0, price: 110, lvl: 3, color: '#4d8f6b' },
  plume: { name: 'Poids plume', desc: 'Ta balle a moins d’élan : elle s’arrête bien plus tôt, pile où tu l’as dosée. Une erreur de force coûte moins cher.', dur: SHOT, cond: AIM, lim: 'Elle va moins loin, et pousse moins fort les autres balles.', say: 'Sa balle a moins d’élan et s’arrête plus tôt.', uses: 1, when: 'next', mod: M.feather, rar: 0, price: 110, lvl: 2, color: '#5b9bd1' },
  degel: { name: 'Dégel', desc: 'La glace se comporte comme la pelouse, Verglas compris.', dur: SHOT, cond: AIM, lim: 'Seule ta balle en profite : la glace reste pour les autres.', say: 'La glace ne la fait plus glisser.', uses: 1, when: 'next', mod: M.thaw, rar: 0, price: 100, lvl: 6, color: '#d9642f' },
  toutterrain: { name: 'Tout-terrain', desc: `Le sable, la boue, la neige et le scotch ralentissent ta balle deux fois moins.`, dur: SHOT, cond: AIM, lim: 'Protection annule tout le ralentissement, mais pas celui du scotch.', say: 'Le terrain la ralentit deux fois moins.', uses: 1, when: 'next', mod: M.terrain, rar: 0, price: 120, lvl: 4, color: '#7d6b3a' },
  frein: { name: 'Frein à main', desc: `Ta balle freine d’un coup et ne garde que ${PC(TUNE.brake.keep)} % de sa vitesse. Elle finit ensuite de rouler normalement.`, dur: ONCE, cond: ROLL, lim: 'Elle ne reste pas immobile sur des flèches : elles continuent de la pousser.', say: 'Sa balle freine d’un coup.', uses: 1, when: 'fly', mod: 0, rar: 0, price: 150, lvl: 5, color: '#c8372f' },
  microtir: { name: 'Micro-tir', desc: 'Jusqu’à 40 % de force, ton doigt dose deux fois plus finement.', dur: SHOT, cond: AIM, lim: 'Ta force maximale ne change pas.', say: 'Ses petits tirs sont dosés plus finement.', uses: 1, when: 'next', mod: M.micro, rar: 0, price: 100, lvl: 2, color: '#3f7f8c' },
  // ------------------------------------------------------------ Rares
  impulsion: { name: 'Impulsion', desc: 'Ta vitesse maximale augmente de 25 %.', dur: SHOT, cond: AIM, lim: 'À pourcentage égal, tout le tir est plus fort : vise moins haut pour un petit tir.', say: 'Son tir peut aller 25 % plus vite.', uses: 1, when: 'next', mod: M.boost, rar: 1, price: 400, lvl: 3, color: '#e0561f' },
  retour: { name: 'Retour', desc: 'Ta balle revient d’où elle est partie au tir précédent.', dur: ONCE, cond: HERE, lim: 'Le tir annulé reste compté.', say: 'Sa balle revient à sa place d’avant.', uses: 1, when: 'now', mod: 0, rar: 1, price: 400, lvl: 16, color: '#5458c4' },
  fantome: { name: 'Fantôme', desc: 'Ta balle traverse toutes les autres balles, et même un champ de Répulsion.', dur: SHOT, cond: AIM, lim: 'Elle redevient solide à l’arrêt : si elle est sur une autre balle, les deux s’écartent.', say: 'Elle traverse les autres balles.', uses: 1, when: 'next', mod: M.ghost, rar: 1, price: 350, lvl: 6, color: '#6f86a8', vs: true },
  effet: { name: 'Effet latéral', desc: 'Ta balle suit une légère courbe, du côté que tu choisis. La ligne de visée la montre.', dur: 'Un seul tir, jusqu’au premier mur ou à la première balle touchée.', cond: 'À ton tour, avant de tirer : choisis le côté.', lim: 'La courbe est toujours la même, quelle que soit ta force.', say: 'Sa balle suit une courbe.', uses: 1, when: 'next', mod: SPIN, pick: 'side', rar: 1, price: 350, lvl: 8, color: '#2f9fc4' },
  saut: { name: 'Saut', desc: 'Ta balle décolle un instant : elle passe au-dessus des petites barres, des plots, des autres balles et du sol.', dur: 'Moins d’une demi-seconde en l’air.', cond: ROLL, lim: 'Ni les grands murs, ni les bords, ni l’eau, ni le vide. Elle peut aussi passer au-dessus du trou.', say: 'Sa balle saute par-dessus les petits obstacles.', uses: 1, when: 'fly', mod: 0, rar: 1, price: 400, lvl: 10, color: '#3aa655' },
  verglas: { name: 'Verglas', desc: 'Tu poses une petite plaque de glace. Toutes les balles y glissent.', dur: 'Deux tours de table, jusqu’au début de ton deuxième tour suivant.', cond: 'À ton tour : touche l’endroit, puis confirme.', lim: 'Sur la terre ferme, loin du trou, de la zone de départ et des balles.', say: 'Une plaque de glace apparaît sur le terrain.', uses: 1, when: 'now', mod: 0, pick: 'spot', rar: 1, price: 300, lvl: 9, color: '#4bb4dc' },
  miniature: { name: 'Miniature', desc: 'Ta balle rapetisse d’un tiers : elle se faufile là où les autres ne passent pas.', dur: 'Un seul tir. Elle reprend sa taille à l’arrêt.', cond: AIM, lim: 'Plus légère, elle pousse moins fort. Impossible sous Colosse.', say: 'Sa balle rapetisse et se faufile partout.', uses: 1, when: 'next', mod: M.mini, rar: 1, price: 350, lvl: 7, color: '#8c5fc9', not: 'colosse' },
  rafale: { name: 'Rafale', desc: 'Un coup de vent pousse ta balle sur le côté que tu choisis.', dur: ONCE, cond: 'Pendant que ta balle roule : choisis le côté.', lim: 'La poussée est légère : lente, la balle dévie beaucoup, rapide, presque pas.', say: 'Un coup de vent pousse sa balle de côté.', uses: 1, when: 'fly', mod: 0, pick: 'side', rar: 1, price: 350, lvl: 11, color: '#3f9d9a' },
  aimant: { name: 'Aimant', desc: 'Ta balle est doucement attirée par le mur le plus proche et le longe.', dur: SHOT, cond: AIM, lim: 'Seulement tout près d’un mur. Sans effet dans l’eau et sur les flèches. Elle ne traverse rien.', say: 'Sa balle est attirée par les murs.', uses: 1, when: 'next', mod: M.magnet, rar: 1, price: 300, lvl: 9, color: '#d2454f' },
  // ------------------------------------------------------------ Épiques
  ancrage: { name: 'Ancrage', desc: 'Ta balle s’arrête net et devient immobile. Aucune balle ne peut plus la déplacer.', dur: 'Jusqu’à ton prochain tir.', cond: ROLL, lim: 'Assassin peut encore l’éliminer. Sur des flèches, elle ne s’arrête qu’à la sortie.', say: 'Sa balle résiste aux déplacements.', uses: 1, when: 'fly', mod: 0, rar: 2, price: 800, lvl: 1, color: '#1f8a9c' },
  huile: { name: 'Huile', desc: 'Scotch, sable, boue, neige, glace et flèches ne changent plus rien à ta balle.', dur: SHOT, cond: AIM, lim: 'Si elle s’arrête sur des flèches, elles la reprennent.', say: 'Le terrain ne change plus rien à sa balle.', uses: 1, when: 'next', mod: M.oil, rar: 2, price: 700, lvl: 7, color: '#d99a12' },
  assistance: { name: 'Assistance', desc: 'Le trou accepte une balle 55 % plus rapide.', dur: SHOT, cond: AIM, lim: 'Il faut toujours passer sur le trou.', say: 'Le trou accepte sa balle même rapide.', uses: 1, when: 'next', mod: M.assist, rar: 2, price: 700, lvl: 8, color: '#2f9a4e' },
  repulsion: { name: 'Répulsion', desc: 'Quand ta balle s’arrête, une onde repousse les adversaires proches, puis un champ protège ta balle.', dur: 'Ce tir, puis le tour de tous les autres, jusqu’au début de ton prochain tour.', cond: AIM, lim: 'Rien si ta balle rentre ou tombe à l’eau. Tes équipiers ne sont pas repoussés.', say: 'Un champ repousse les balles adverses.', uses: 1, when: 'next', mod: M.repel, rar: 2, price: 750, lvl: 9, color: '#2f7fe0', vs: true },
  incoulable: { name: 'Incoulable', desc: 'Ta balle flotte au lieu de couler. Le tir d’après part de l’eau pour rejoindre la terre ferme.', dur: SHOT, cond: AIM, lim: 'Si le tir suivant n’atteint pas la terre ferme, elle coule.', say: 'Sa balle flotte au lieu de couler.', uses: 1, when: 'next', mod: M.float, rar: 2, price: 600, lvl: 10, color: '#17a3b8' },
  piege: { name: 'Piège collant', desc: 'Tu poses une zone collante. La prochaine balle qui y roule est fortement ralentie, puis le piège disparaît.', dur: 'Deux tours de table, ou dès qu’il a servi.', cond: 'À ton tour : touche l’endroit, puis confirme.', lim: 'Tout le monde le voit, et il prend aussi ta balle. Loin du trou, de la zone de départ et des balles.', say: 'Un piège collant attend la prochaine balle.', uses: 1, when: 'now', mod: 0, pick: 'spot', rar: 2, price: 650, lvl: 12, color: '#c77d17', vs: true },
  boomerang: { name: 'Boomerang', desc: `Ta balle fait demi-tour et garde ${PC(TUNE.back)} % de sa vitesse.`, dur: ONCE, cond: ROLL, lim: 'Elle repart exactement d’où elle vient : gare à l’eau derrière elle.', say: 'Sa balle fait demi-tour.', uses: 1, when: 'fly', mod: 0, rar: 2, price: 700, lvl: 13, color: '#b0562b' },
  colosse: { name: 'Colosse', desc: 'Ta balle grossit de moitié et pèse plus de deux fois plus lourd : dure à déplacer, elle pousse mieux les autres.', dur: 'Tout de suite, et pendant le tour de tous les autres, jusqu’au début de ton prochain tour.', cond: 'À ton tour, balle posée, avant de tirer.', lim: 'Refusée, et gardée, s’il n’y a pas la place. Elle passe moins bien dans les passages étroits.', say: 'Sa balle devient énorme et très lourde.', uses: 1, when: 'now', mod: 0, rar: 2, price: 700, lvl: 11, color: '#7b4a2c', vs: true },
  surcharge: { name: 'Surcharge', desc: 'Ta balle reçoit une seconde impulsion dans le sens où elle roule.', dur: ONCE, cond: ROLL, lim: 'Un tiers de ta force maximale environ, sans jamais la dépasser.', say: 'Sa balle accélère d’un coup.', uses: 1, when: 'fly', mod: 0, rar: 2, price: 750, lvl: 10, color: '#e2461c' },
  miroir: { name: 'Miroir', desc: 'La prochaine balle adverse qui percute la tienne reprend une partie du choc : tu bouges moitié moins, elle repart plus fort.', dur: 'Tout de suite, et jusqu’au début de ton prochain tour, ou dès qu’il a servi.', cond: 'À ton tour, balle posée, avant de tirer.', lim: 'Seulement quand c’est elle qui te percute, pas l’inverse.', say: 'Qui percute sa balle reçoit une partie du choc.', uses: 1, when: 'now', mod: 0, rar: 2, price: 650, lvl: 14, color: '#5a86b8', vs: true },
  // ------------------------------------------------------------ Légendaires
  assassin: { name: 'Assassin', desc: 'Il se prépare pendant ce tour, et tout le monde le voit. À ton prochain tour, le premier adversaire que tu touches retourne dans la zone de départ. Ses tirs restent comptés.', dur: 'Le tir de ton prochain tour seulement, un seul adversaire.', cond: 'À ton tour, avant de tirer : il sera prêt au tour suivant.', lim: 'Bouclier, Invincible et Contre-sort l’arrêtent. Perdu si la manche se termine avant.', say: 'Il sera prêt à son prochain tour : éloigne-toi ou protège-toi.', uses: 1, when: 'now', mod: M.kill, rar: 3, price: 1500, lvl: 14, color: '#4b2a86', vs: true },
  echange: { name: 'Échange', desc: 'Touche une balle adverse : tu prends sa place, et elle part là où était la tienne avant le tir.', dur: 'Un seul tir, un seul adversaire.', cond: AIM, lim: 'Sans contact, rien ne se passe. Ancrage, Invincible et Contre-sort l’arrêtent.', say: 'S’il touche une balle adverse, il prend sa place.', uses: 1, when: 'next', mod: M.swap, rar: 3, price: 1000, lvl: 18, color: '#c23a9a', vs: true },
  invincible: { name: 'Invincible', desc: 'Plus rien ne t’élimine, ni Assassin, ni Échange, ni une poussée. L’eau ne te coûte plus de pénalité.', dur: 'Tout de suite, et jusqu’à la fin de la manche.', cond: AIM, lim: 'Ta balle peut toujours être poussée.', say: 'Plus rien ne peut éliminer sa balle.', uses: 1, when: 'now', mod: 0, rar: 3, price: 1300, lvl: 16, color: '#d9950f', vs: true },
  confusion: { name: 'Confusion', desc: 'Le prochain tir de chaque adversaire part de travers. Même un pro perd en précision.', dur: 'Leur prochain tir.', cond: AIM, lim: 'Leur force ne change pas. Un Contre-sort l’annule.', say: 'Le prochain tir de ses adversaires part de travers.', uses: 1, when: 'now', mod: 0, rar: 3, price: 1200, lvl: 12, color: '#8a35d6', vs: true },
  chronos: { name: 'Chronos', desc: 'Tu as 5 secondes de plus pour préparer ce tir.', dur: 'Ce tour seulement.', cond: AIM, lim: 'Les obstacles mobiles continuent de tourner.', say: 'Il gagne 5 secondes pour viser.', uses: 1, when: 'now', mod: 0, rar: 3, price: 1000, lvl: 13, color: '#3b62c9', vs: true },
  portail: { name: 'Portail', desc: 'Ta balle se téléporte tout près, à l’endroit que tu choisis. Tu tires ensuite de là.', dur: ONCE, cond: 'À ton tour, balle arrêtée : touche l’endroit, puis confirme.', lim: 'Dans le cercle, sans mur entre les deux, loin du trou, de l’eau, des flèches et des balles.', say: 'Sa balle se téléporte un peu plus loin.', uses: 1, when: 'now', mod: 0, pick: 'spot', rar: 3, price: 1400, lvl: 17, color: '#6a4fd8' },
  raz: { name: 'Raz-de-marée', desc: 'Une onde part de ta balle et repousse les balles adverses proches, d’autant plus fort qu’elles sont près. Tu tires ensuite.', dur: ONCE, cond: HERE, lim: 'Tes équipiers et les balles ancrées ne bougent pas. Un Contre-sort l’annule.', say: 'Une onde repousse les balles autour de la sienne.', uses: 1, when: 'now', mod: M.tide, rar: 3, price: 1300, lvl: 15, color: '#1f79c9', vs: true },
  contresort: { name: 'Contre-sort', desc: 'Annule le prochain pouvoir qu’un adversaire dirige contre toi : Assassin, Échange, Confusion ou Raz-de-marée.', dur: 'Tout de suite, et jusqu’à la fin de la manche, ou dès qu’il a servi.', cond: AIM, lim: 'N’empêche ni les chocs, ni l’eau, ni les pièges, ni tes erreurs.', say: 'Le prochain pouvoir lancé contre lui sera annulé.', uses: 1, when: 'now', mod: 0, rar: 3, price: 1100, lvl: 15, color: '#1f9b7a', vs: true },
  // ------------------------------------------------------------ Mythique
  prisme: { name: 'Prisme', desc: 'Ta ligne de visée montre toute la suite de la course, murs compris.', dur: SHOT, cond: AIM, lim: 'Elle montre le centre de ta zone de tir : un tir trop fort peut s’en écarter.', say: 'Il voit toute la course de sa balle.', uses: 1, when: 'next', mod: 32, rar: 4, price: 2000, lvl: 1, color: '#a1479f' },
  // ------------------------------------------------------------ Ancestrales
  singularite: { name: 'Singularité', desc: 'Tu ouvres une anomalie qui dévie et attire toutes les balles qui roulent près d’elle, la tienne aussi.', dur: 'Un tour de table, jusqu’au début de ton prochain tour.', cond: 'À ton tour : touche l’endroit, puis confirme.', lim: 'Elle ne bouge pas une balle arrêtée et ne retient jamais une balle plus de deux secondes. Loin du trou et de la zone de départ.', say: 'Une anomalie attire les balles qui passent près d’elle.', uses: 1, when: 'now', mod: 0, pick: 'spot', rar: 5, price: 3500, lvl: 22, color: '#5b2bb5' },
  eclipse: { name: 'Éclipse', desc: 'Tu plonges une zone dans l’ombre : flèches, glace, sable, boue, neige et scotch y deviennent de la pelouse, pour tout le monde.', dur: 'Un tour de table, jusqu’au début de ton prochain tour.', cond: 'À ton tour : touche l’endroit, puis confirme.', lim: 'L’eau, le vide, les murs et le trou ne changent pas. Une balle qui s’arrête sur des flèches est reprise par elles.', say: 'Dans l’ombre, le terrain redevient de la pelouse.', uses: 1, when: 'now', mod: 0, pick: 'spot', rar: 5, price: 3000, lvl: 22, color: '#3a2a78' },
};
/** Réserve de cartes, de Commune à Ancestrale : maximum gardé (une réserve déjà plus grande n'est jamais rognée), et cartes trouvées d'un coup dans un coffre. */
export const CARD_CAP = [20, 12, 6, 4, 3, 2], CARD_PACK = [3, 2, 1, 1, 1, 1];
/** Cartes précieuses (Légendaire et plus) : une seule équipée à la fois, et une seule utilisation par partie, quel que soit le nombre de manches. */
export const PRECIOUS = 3;
/** Couleur d'une carte selon sa rareté. Les Ancestrales ont la nuit pour elles ; les balles gardent leur couleur. */
export const cardTint = (id: PowerId) => (POWERS[id].rar === 5 ? CARD_NIGHT : RARITIES[POWERS[id].rar].color);
export const CARD_NIGHT = '#45208f';
export const precious = (id: PowerId) => (POWERS[id]?.rar ?? 0) >= PRECIOUS;
/** Carte jouée en roulant : ce que le moteur en fait. */ export const ACT: Partial<Record<PowerId, ActKind>> = { frein: 'frein', saut: 'saut', rafale: 'rafale', boomerang: 'boomerang', surcharge: 'surcharge' };
/** Zone posée : ce que la carte laisse sur le terrain, et sa durée en tours de table. */
export const AREA: Partial<Record<PowerId, { r: number; laps: number; /** distance minimale au trou */ hole: number }>> = { verglas: { r: TUNE.frost, laps: 2, hole: 54 }, piege: { r: TUNE.glue.r, laps: 2, hole: 62 }, singularite: { r: TUNE.sing.r, laps: 1, hole: 110 }, eclipse: { r: TUNE.calm, laps: 1, hole: 0 } };
/** Portail : portée, et distance minimale au trou. */ export const PORTAL = { far: 115, hole: 60 };
/** Chronos : secondes offertes. */ export const CHRONOS = 5;
export const POWER_IDS = Object.keys(POWERS) as PowerId[];

export const QUICK = ['Bien joué !', 'Beau rebond !', 'On peut le faire !', 'Attention !', 'Passe par la gauche', 'Passe par la droite', 'À toi de jouer', 'Oups…', 'Merci !', 'Encore une ?'];

export const DIFFS = ['Débutant', 'Intermédiaire', 'Avancé', 'Expert', 'Champion'] as const;
/**
 * Entraînement d'un adversaire virtuel selon son classement : les mêmes améliorations que celles qu'un joueur achète, réparties selon son style.
 * Les meilleurs ont donc une balle plus puissante et plus précise, jamais des règles différentes.
 */
export function botUp(r: number, profile: number): StatLevels {
  const u = Math.max(0, Math.min(1, (r - 850) / 1450)), t = 40 * u ** 0.85, k = [0.42, 0.64, 0.56, 0.36, 0.5][profile] ?? 0.5, a = Math.min(MAX_STAT, Math.round(t * k)); return { pow: a, pre: Math.min(MAX_STAT, Math.round(t - a)) };
}
export const PROFILES = ['Prudent', 'Agressif', 'Rapide', 'Technique', 'Opportuniste'] as const;
export const BOT_ELO = [800, 1000, 1200, 1450, 1700];
/** Niveaux proposés à l'entraînement : un par emblème. */
export const TRAIN_ELO = [1000, 1200, 1400, 1600, 1800, 2000, 2300];
/** Niveau 0 à 5 équivalent, pour les récompenses. */
export const diffOf = (r: number) => { const t = [...BOT_ELO, 2050]; if (r <= t[0]) return 0; for (let i = 1; i < t.length; i++) if (r < t[i]) return Math.round((i - 1 + (r - t[i - 1]) / (t[i] - t[i - 1])) * 10) / 10; return 5; };
