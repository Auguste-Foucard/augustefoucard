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
export const CAP: StatLevels = { pow: 150, pre: 130 };
export const statCost = (n: number) => Math.round((60 + 32 * n + 8 * n * n) / 10) * 10;
/** Valeur d'une caractéristique après `n` améliorations. */
export const statVal = (s: Stat, n: number) => Math.round(STAT_INFO[s].base + ((STAT_INFO[s].max - STAT_INFO[s].base) * Math.max(0, Math.min(MAX_STAT, n))) / MAX_STAT);

/** Atout d'une balle : un avantage de terrain, en plus de sa Force et de sa Précision. Le même pour un joueur et pour un adversaire virtuel. */
export type Trait = 'ice' | 'bande' | 'sable' | 'trou';
export const TRAITS: Record<Trait, { name: string; desc: string }> = {
  ice: { name: 'Adhère à la glace', desc: 'La glace la ralentit presque comme la pelouse.' },
  bande: { name: 'Bandes vives', desc: 'Elle garde plus de vitesse à chaque rebond.' },
  sable: { name: 'Tout-terrain', desc: 'Sable, boue et neige la freinent beaucoup moins.' },
  trou: { name: 'Aimantée', desc: 'Le trou accepte une balle 12 % plus rapide.' },
};
/** Traduit Force et Précision en grandeurs physiques. Joueurs et adversaires virtuels passent tous par ici. */
export function params(v: StatLevels, special?: Trait): Params {
  const f = Math.max(0, Math.min(CAP.pow, v.pow)), q = Math.max(0, Math.min(CAP.pre, v.pre));
  return { vmax: speedOf(f), sure: q, aim: q / 3.5, capture: special === 'trou' ? 431 : 385, brake: 1, bounce: special === 'bande' ? 0.1 : 0.044, resist: special === 'sable' ? 0.55 : 0.856, grip: special === 'ice' ? 1.7 : 1 };
}
/** Valeurs identiques pour tous : défi du jour, matchs classés entre vrais joueurs, option « Identiques ». */
export const STD: StatLevels = { pow: 90, pre: 70 };
export const STANDARD: Params = params(STD);

/** `up`, `coins` : éclats et pièces pour passer aux niveaux 2 à 5. `dup` : éclats donnés par un doublon. `gems` : prix d'achat direct, en diamants. */
export const RARITIES = [
  { name: 'Commune', color: '#7f9cb8', up: [0, 5, 12, 25, 50], coins: [0, 60, 160, 400, 900], dup: 5, gems: 10 },
  { name: 'Rare', color: '#2f8fe8', up: [0, 10, 25, 50, 100], coins: [0, 180, 450, 1000, 2200], dup: 12, gems: 30 },
  { name: 'Épique', color: '#b04be0', up: [0, 20, 45, 90, 180], coins: [0, 320, 800, 1700, 3600], dup: 35, gems: 80 },
  { name: 'Légendaire', color: '#f2a516', up: [0, 35, 80, 160, 300], coins: [0, 600, 1500, 3000, 6000], dup: 90, gems: 200 },
  { name: 'Mythique', color: '#8a2bff', up: [0, 60, 140, 280, 500], coins: [0, 1000, 2500, 5000, 9000], dup: 220, gems: 900 },
  { name: 'Ancestrale', color: '#e8472a', up: [0, 100, 220, 420, 750], coins: [0, 1800, 4500, 9000, 16000], dup: 500, gems: 3000 },
  /** Hors catalogue : ni coffre, ni boutique. Une seule balle, à une seule personne. */
  { name: 'Unique', color: '#e9c46a', up: [0, 100, 220, 420, 750], coins: [0, 1800, 4500, 9000, 16000], dup: 0, gems: 0 },
];
export const EPIC = 2, LEGEND = 3, MYTHIC = 4, ANCIENT = 5, UNIQUE = 6;
/** Élément d'une balle ancestrale : il décide de son aura et de son apparition. */
export const ELEMENT: Record<string, 'nuit' | 'glace' | 'feu'> = { neant: 'nuit', funeste: 'nuit', glacier: 'glace', blizzard: 'glace', lave: 'feu', phenix: 'feu' };
export const BALL_MAX = 5;
export type Pattern = 'bauble' | 'snow' | 'ginger' | 'deer' | 'santa' | 'gold' | 'gift' | 'plain' | 'img';
/** `img` : case de l'illustration dans les planches. */
export interface Ball { id: string; name: string; rar: number; c1: string; c2: string; pat: Pattern; st: Partial<StatLevels>; special?: Trait; desc: string; img?: number; /** jamais dans les coffres ni la boutique : seulement offerte, et comptée nulle part comme manquante */ solo?: boolean; /** apparence d'événement, sans aucun bonus */ skin?: boolean }
const b = (id: string, name: string, rar: number, img: number, c1: string, c2: string, st: Partial<StatLevels>, desc: string, special?: Trait): Ball => ({ id, name, rar, pat: img < 0 ? 'plain' : 'img', img: img < 0 ? undefined : img, c1, c2, st, desc, special });
/** Bonus au niveau 1 de la balle ; chaque niveau suivant ajoute 25 %. Chaque balle a son rôle : c1 est sa couleur dominante, c2 celle de ses effets. */
export const BALLS: Ball[] = [
  b('atlas', 'Atlas', 0, -1, '#fffaf0', '#d9cfb8', { pow: 3, pre: 3 }, 'La compagne des débuts.'),
  b('marine', 'Marine', 0, 0, '#dfe6f5', '#1c2f63', { pow: 4, pre: 4 }, 'Régulière par tous les temps.'),
  b('cerise', 'Berlingot', 0, 1, '#d5152f', '#ffffff', { pow: 6, pre: 2 }, 'Elle rebondit comme un bonbon.', 'bande'),
  b('citron', 'Citron vert', 0, 3, '#f5cf00', '#2f8a10', { pow: 9 }, 'Vive, acidulée, pressée.'),
  b('coquille', 'Sakura', 0, 7, '#f7a8cf', '#d3225f', { pre: 9 }, 'Légère, elle tombe où tu veux.'),
  b('noisette', 'Crépuscule', 0, 13, '#f0592c', '#ffc93c', { pre: 6, pow: 2 }, 'Née sur la plage, à l’aise dans le sable.', 'sable'),
  b('boussole', 'Rose des vents', 1, 2, '#17171c', '#e9dcc0', { pre: 14, pow: 2 }, 'Elle montre toujours la voie.'),
  b('sillage', 'Éclair', 1, 4, '#0f8f86', '#eafffb', { pow: 9, pre: 7 }, 'Rapide et franche.'),
  b('brume', 'Clair de lune', 1, 5, '#0d1f55', '#f3cf6a', { pre: 11, pow: 4 }, 'Rien ne l’arrête dans les dunes.', 'sable'),
  b('quartz', 'Saphir', 1, 6, '#0a52d6', '#4fd2ff', { pow: 11, pre: 4 }, 'Taillée pour jouer les bandes.', 'bande'),
  b('comete', 'Tigre', 1, 9, '#f57a10', '#1d1712', { pow: 16 }, 'Puissance pure.'),
  b('flocon', 'Flocon', 1, 12, '#cfe6fb', '#1c6ee0', { pre: 9, pow: 5 }, 'Imperturbable sur la glace.', 'ice'),
  b('vinyle', 'Vinyle', 1, 34, '#15151a', '#ff4a4a', { pow: 12, pre: 3 }, 'Elle garde le tempo, de bande en bande.', 'bande'),
  b('origami', 'Origami', 1, 33, '#efe5d2', '#234fa8', { pre: 13, pow: 3 }, 'Pliée au millimètre.'),
  b('fougere', 'Ambre', 1, 31, '#d98409', '#ffd257', { pow: 8, pre: 8 }, 'Des millions d’années dans le sable.', 'sable'),
  b('pixel', 'Pixel', 1, 39, '#c21fa0', '#22e6ff', { pow: 14, pre: 2 }, 'Sortie tout droit d’une borne d’arcade.'),
  b('lagon', 'Cobra', 2, 10, '#0b5a33', '#f0c95a', { pre: 16, pow: 5 }, 'Elle se glisse dans le trou.', 'trou'),
  b('braise', 'Magma', 2, 15, '#2a1a1c', '#ff5a1f', { pow: 18, pre: 5 }, 'Forgée dans le cratère.'),
  b('givre', 'Aile de cristal', 2, 18, '#4a6fe6', '#7ff0ff', { pre: 13, pow: 8 }, 'Elle vole sur la glace.', 'ice'),
  b('orage', 'Orbite', 2, 14, '#3a1277', '#c89bff', { pow: 19, pre: 3 }, 'De bande en bande, sans perdre son élan.', 'bande'),
  b('rouage', 'Pirate', 2, 8, '#131217', '#f4efe6', { pow: 11, pre: 12 }, 'Aucun point faible.'),
  b('kintsugi', 'Kintsugi', 2, 26, '#d9dae2', '#ffd257', { pre: 14, pow: 9 }, 'Réparée à l’or, plus belle qu’avant.'),
  b('circuit', 'Circuit', 2, 29, '#0a0f12', '#22f0e0', { pow: 15, pre: 8 }, 'Le courant passe à chaque rebond.', 'bande'),
  b('meduse', 'Méduse', 2, 30, '#0b4f86', '#ff8df0', { pre: 15, pow: 7 }, 'Elle dérive sur la glace comme dans l’eau.', 'ice'),
  b('lotus', 'Lotus', 2, 32, '#0f4a34', '#ff9cc7', { pre: 19, pow: 3 }, 'Le calme avant le trou.', 'trou'),
  b('illusion', 'Illusion', 2, 36, '#f4f4f4', '#17171c', { pow: 13, pre: 10 }, 'Où va-t-elle ? Trop tard.'),
  b('encre', 'Encre', 2, 38, '#101014', '#f4f2ec', { pow: 16, pre: 6 }, 'Un coup de pinceau sur tous les terrains.', 'sable'),
  b('couronne', 'Couronne', 3, 11, '#a3101f', '#ffd257', { pow: 15, pre: 15 }, 'Pour celles et ceux qui règnent.'),
  b('aurore', 'Œil du destin', 3, 16, '#3c0f80', '#ffc83a', { pre: 21, pow: 8 }, 'Il voit déjà le trou.', 'trou'),
  b('titan', 'Titan', 3, 17, '#15130f', '#f2b632', { pow: 25, pre: 5 }, 'Un colosse d’or et d’ébène.', 'bande'),
  b('eclipse', 'Constellation', 3, 19, '#0d0b14', '#b26bff', { pow: 17, pre: 13 }, 'Les étoiles tracent sa route.', 'sable'),
  b('horloge', 'Horlogère', 3, 27, '#0f4a48', '#ffd257', { pre: 23, pow: 7 }, 'Toujours à l’heure, toujours au centre.'),
  b('vitrail', 'Vitrail', 3, 28, '#2a6fe0', '#ffe14a', { pow: 20, pre: 10 }, 'Chaque bande allume une couleur.', 'bande'),
  b('opale', 'Opale', 3, 35, '#c9c2ff', '#9ff0ff', { pre: 17, pow: 14 }, 'La glace lui va comme un miroir.', 'ice'),
  b('boreale', 'Aurore boréale', 3, 37, '#12206e', '#2affa0', { pow: 14, pre: 17 }, 'Le ciel du nord la guide jusqu’au trou.', 'trou'),
  b('trounoir', 'Trou noir', 4, 20, '#12081f', '#a63dff', { pre: 19, pow: 17 }, 'Tout finit par y tomber.', 'trou'),
  b('foudre', 'Couronne de foudre', 4, 21, '#3a0d78', '#c777ff', { pow: 21, pre: 16 }, 'Le tonnerre lui obéit.', 'bande'),
  b('totale', 'Éclipse totale', 4, 22, '#0d0816', '#b04bff', { pre: 20, pow: 16 }, 'Le froid de l’espace ne lui fait rien.', 'ice'),
  b('dragon', 'Dragon astral', 4, 23, '#1a0b33', '#b99bff', { pow: 27, pre: 10 }, 'Un souffle, et la bande tremble.', 'bande'),
  b('polaire', 'Étoile polaire', 4, 24, '#2c0b63', '#ffc83a', { pre: 27, pow: 10 }, 'Impossible de se perdre.', 'trou'),
  b('infini', 'Infini', 4, 25, '#160a26', '#ffbf3a', { pow: 18, pre: 18 }, 'Aucun terrain, aucune limite.', 'sable'),
  // Ancestrales : trois collections, ténèbres, glace et feu.
  b('neant', 'Obsidienne', 5, 40, '#0b0813', '#a24dff', { pow: 22, pre: 22 }, 'Taillée dans la nuit. Le trou l’appelle.', 'trou'),
  b('funeste', 'Fumée noire', 5, 41, '#140a20', '#8a2bff', { pow: 30, pre: 14 }, 'On la voit passer. On ne la voit pas arriver.', 'bande'),
  b('glacier', 'Cœur de glacier', 5, 42, '#2f86e0', '#a7e8ff', { pre: 28, pow: 16 }, 'Un cristal plus vieux que la mer.', 'ice'),
  b('blizzard', 'Blizzard', 5, 43, '#bfe6ff', '#7fe0ff', { pre: 26, pow: 18 }, 'La tempête tient dans une main.', 'ice'),
  b('lave', 'Cœur de lave', 5, 44, '#2c1815', '#ff5a14', { pow: 32, pre: 12 }, 'Elle bat encore.', 'bande'),
  b('phenix', 'Phénix', 5, 45, '#e8330a', '#ffc23a', { pow: 26, pre: 18 }, 'Elle renaît de chaque bunker.', 'sable'),
  // Collections de la 3.3, dessinées par le propriétaire du jeu. Légendaires, mythiques, puis ancestrales : une famille à part, chacune dans son propre univers.
  b('ruche', 'Ruche', 3, 46, '#17120a', '#ffb01f', { pow: 19, pre: 11 }, 'Elle rebondit d’alvéole en alvéole.', 'bande'),
  b('carillon', 'Carillon', 3, 47, '#0f4a3c', '#ffd257', { pre: 22, pow: 8 }, 'Le trou sonne avant même qu’elle arrive.', 'trou'),
  b('koi', 'Koï', 3, 48, '#f3ece0', '#e8402a', { pre: 18, pow: 12 }, 'Elle glisse comme dans l’eau d’un bassin.', 'ice'),
  b('monarque', 'Monarque', 3, 49, '#1c1008', '#ff9d1c', { pow: 16, pre: 14 }, 'Un battement d’ailes, et tout bascule.'),
  b('magnetite', 'Magnétite', 3, 50, '#1a1d26', '#ff4a3c', { pow: 24, pre: 6 }, 'Pôle nord, pôle sud, plein trou.', 'trou'),
  b('mycelium', 'Mycélium', 3, 51, '#1f3a1c', '#ff8fd0', { pow: 12, pre: 18 }, 'Son réseau passe sous le sable et la boue.', 'sable'),
  b('genese', 'Genèse', 4, 52, '#3a1f8c', '#ffb52e', { pow: 18, pre: 19 }, 'Le code de la vie, dans une balle.'),
  b('cartographe', 'Cartographe', 4, 53, '#12382c', '#e9dcb0', { pre: 20, pow: 14 }, 'Elle connaît déjà tous les chemins.', 'sable'),
  b('miroir', 'Miroir', 4, 54, '#8fa6bf', '#dff1ff', { pow: 17, pre: 17 }, 'Chaque bande lui renvoie son élan.', 'bande'),
  b('recif', 'Récif', 4, 55, '#0f8fa0', '#ff6a5e', { pow: 20, pre: 15 }, 'Le courant travaille pour elle.', 'sable'),
  b('songe', 'Songe', 4, 56, '#6a3fc0', '#ffd98a', { pre: 18, pow: 18 }, 'Elle flotte, même sur la glace.', 'ice'),
  b('marionnette', 'Marionnette', 4, 57, '#8f1420', '#ffd257', { pre: 20, pow: 16 }, 'Quelqu’un, là-haut, tire les ficelles.', 'trou'),
  b('arbre', 'Arbre-Monde', 5, 58, '#0d3a22', '#ffe27a', { pre: 26, pow: 18 }, 'Ses racines tiennent tous les terrains ensemble.', 'sable'),
  b('leviathan', 'Léviathan', 5, 59, '#0a2f5c', '#35ccf2', { pow: 28, pre: 16 }, 'Ce qui dort au fond vient de se réveiller.', 'ice'),
  b('sphinx', 'Sphinx', 5, 60, '#16246e', '#ffc23a', { pre: 29, pow: 15 }, 'Elle connaît la réponse. C’est le trou.', 'trou'),
  b('forge', 'Forge des Dieux', 5, 61, '#15110d', '#ff9d1c', { pow: 30, pre: 15 }, 'Trois coups de marteau ont suffi à la créer.', 'bande'),
  b('architecte', 'Architecte', 5, 62, '#1c1a52', '#cbb8ff', { pow: 22, pre: 22 }, 'Elle dessine des chemins qui n’existent pas.', 'bande'),
  b('roi', 'Roi de l’Échiquier', 5, 63, '#14110c', '#ffd257', { pow: 24, pre: 20 }, 'Échec, et trou.', 'trou'),
  { ...b('reine', 'La Reine ♡', UNIQUE, 64, '#efe0c4', '#ffd257', { pre: 32, pow: 14 }, 'Reine de l’Échiquier, édition unique. Il n’en existe qu’une, offerte par Auguste.', 'trou'), solo: true },
];
/** Balles que tout le monde peut réunir. */
export const COMMON_SET = BALLS.filter((x) => !x.solo);
export const BALL = new Map(BALLS.map((x) => [x.id, x]));
/** Anciennes balles remplacées par une balle de la nouvelle collection, toujours de valeur égale ou supérieure. */
export const MOVED: Record<string, string> = { galet: 'coquille', sabot: 'citron', menthe: 'noisette', trefle: 'marine', brique: 'sillage', pollen: 'boussole', reglisse: 'comete', ambre: 'brume', mousse: 'quartz' };
export const ballOf = (id: string): Ball => BALL.get(id) ?? BALL.get(MOVED[id]) ?? BALL.get('atlas')!;
export function ballBonus(id: string, lvl: number): Partial<StatLevels> {
  const o: Partial<StatLevels> = {}, k = 1 + 0.25 * (lvl - 1);
  for (const [s, v] of Object.entries(ballOf(id).st)) o[s as Stat] = Math.round(v * k);
  return o;
}
/** Force et Précision d'un joueur : ses améliorations, plus sa balle. */
export function statsOf(up: StatLevels, ball: string, lvl: number): StatLevels {
  const bonus = ballBonus(ball, lvl), of = (s: Stat) => Math.min(CAP[s], statVal(s, up[s]) + (bonus[s] ?? 0)); return { pow: of('pow'), pre: of('pre') };
}
export const playerParams = (up: StatLevels, ball: string, lvl: number): Params => params(statsOf(up, ball, lvl), ballOf(ball).special);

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
