/** Données de jeu : caractéristiques, balles, pouvoirs. Ajouter une ligne suffit pour ajouter du contenu. */
import type { Params } from './physics.ts';
import { speedOf } from './physics.ts';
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

export type PowerId = 'huile' | 'ancrage' | 'impulsion' | 'protection' | 'prisme' | 'rebond' | 'retour' | 'assistance' | 'bouclier' | 'repulsion' | 'incoulable' | 'assassin' | 'fantome' | 'belier' | 'echange' | 'invincible' | 'confusion';
/**
 * Atouts : des cartes à trouver dans les coffres, en nombre limité. Chaque utilisation en match en dépense une.
 * rar : plus une carte change vraiment un tir, plus elle est rare (Huile gagne le plus de trous en un, Bouclier ne sert que sur les terrains à obstacles mobiles).
 * when : « fly » se déclenche en mouvement, « next » s'applique au prochain tir, « now » agit tout de suite à l'arrêt.
 * lvl : niveau à partir duquel un adversaire virtuel peut avoir la carte. C'était aussi le niveau de déblocage avant les cartes.
 */
export const POWERS: Record<PowerId, { name: string; desc: string; uses: number; when: 'fly' | 'next' | 'now'; mod: number; rar: number; /** prix d'une utilisation, en pièces */ price: number; lvl: number; color: string; /** n'a de sens que face à d'autres balles */ vs?: true }> = {
  ancrage: { name: 'Ancrage', desc: 'Pendant que ta balle roule : elle s’arrête net et devient immobile. Aucune balle ne peut plus la déplacer jusqu’à ton prochain tir. Assassin peut encore l’éliminer.', uses: 1, when: 'fly', mod: 0, rar: 2, price: 800, lvl: 1, color: '#1f8a9c' },
  prisme: { name: 'Prisme', desc: 'Prochain tir : montre la suite de la course, rebonds compris.', uses: 1, when: 'next', mod: 32, rar: 4, price: 2000, lvl: 1, color: '#a1479f' },
  protection: { name: 'Protection', desc: 'Prochain tir : le sable, la boue et la neige se comportent comme la pelouse.', uses: 1, when: 'next', mod: 2, rar: 0, price: 100, lvl: 5, color: '#b98a34' },
  impulsion: { name: 'Impulsion', desc: 'Prochain tir : +25 % de vitesse maximale.', uses: 1, when: 'next', mod: 1, rar: 1, price: 400, lvl: 3, color: '#e0561f' },
  huile: { name: 'Huile', desc: 'Prochain tir : scotch, sable, boue, glace et flèches ne changent plus rien à ta balle.', uses: 1, when: 'next', mod: 64, rar: 2, price: 700, lvl: 7, color: '#d99a12' },
  rebond: { name: 'Rebond renforcé', desc: 'Prochain tir : le premier rebond renvoie la balle plus vite qu’elle n’arrive.', uses: 1, when: 'next', mod: 4, rar: 0, price: 120, lvl: 12, color: '#d63a72' },
  assistance: { name: 'Assistance', desc: 'Prochain tir : le trou accepte une balle 55 % plus rapide.', uses: 1, when: 'next', mod: 8, rar: 2, price: 700, lvl: 8, color: '#2f9a4e' },
  retour: { name: 'Retour', desc: 'À ton tour : ta balle revient d’où elle est partie au tir précédent.', uses: 1, when: 'now', mod: 0, rar: 1, price: 400, lvl: 16, color: '#5458c4' },
  bouclier: { name: 'Bouclier', desc: 'Prochain tir : la balle traverse les obstacles mobiles.', uses: 1, when: 'next', mod: 16, rar: 0, price: 120, lvl: 20, color: '#7a36c9' },
  repulsion: { name: 'Répulsion', desc: 'Prochain tir : à l’arrêt, une onde repousse les adversaires proches. Un champ protège ensuite ta balle jusqu’à ton tour suivant.', uses: 1, when: 'next', mod: 128, rar: 2, price: 750, lvl: 9, color: '#2f7fe0', vs: true },
  incoulable: { name: 'Incoulable', desc: 'Prochain tir : ta balle flotte au lieu de couler. Le tir d’après part de l’eau pour rejoindre la terre ferme.', uses: 1, when: 'next', mod: 256, rar: 2, price: 600, lvl: 10, color: '#17a3b8' },
  assassin: { name: 'Assassin', desc: 'Prochain tir : le premier adversaire touché retourne dans la zone de départ. Ses tirs restent comptés.', uses: 1, when: 'next', mod: 512, rar: 3, price: 1500, lvl: 14, color: '#4b2a86', vs: true },
  fantome: { name: 'Fantôme', desc: 'Prochain tir : ta balle traverse toutes les autres balles, et même un champ de Répulsion.', uses: 1, when: 'next', mod: 1024, rar: 1, price: 350, lvl: 6, color: '#6f86a8', vs: true },
  belier: { name: 'Bélier', desc: 'Prochain tir : ta balle pèse trois fois plus lourd. Elle propulse les autres sans presque dévier.', uses: 1, when: 'next', mod: 2048, rar: 0, price: 180, lvl: 4, color: '#a5532a', vs: true },
  echange: { name: 'Échange', desc: 'À ton tour : ta balle et celle de l’adversaire le plus proche échangent leur place.', uses: 1, when: 'now', mod: 0, rar: 3, price: 1000, lvl: 18, color: '#c23a9a', vs: true },
  invincible: { name: 'Invincible', desc: 'À ton tour : jusqu’à la fin de la manche, plus rien ne t’élimine. Ni Assassin, ni une poussée. Et l’eau ne te coûte plus de pénalité.', uses: 1, when: 'now', mod: 0, rar: 3, price: 1300, lvl: 16, color: '#d9950f', vs: true },
  confusion: { name: 'Confusion', desc: 'À ton tour : le prochain tir de chaque adversaire part de travers. Même un pro perd en précision.', uses: 1, when: 'now', mod: 0, rar: 3, price: 1200, lvl: 12, color: '#8a35d6', vs: true },
};
/** Réserve de cartes, de Commune à Mythique : maximum gardé (une réserve déjà plus grande n'est jamais rognée), et cartes trouvées d'un coup dans un coffre. */
export const CARD_CAP = [20, 12, 6, 4, 3], CARD_PACK = [3, 2, 1, 1, 1];
/** Cartes précieuses (Légendaire, Mythique) : une seule équipée à la fois, et une seule utilisation par partie, quel que soit le nombre de manches. */
export const PRECIOUS = 3;
export const precious = (id: PowerId) => POWERS[id].rar >= PRECIOUS;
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
