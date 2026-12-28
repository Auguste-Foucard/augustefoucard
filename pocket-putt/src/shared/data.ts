/** Données de jeu : caractéristiques, balles, pouvoirs. Ajouter une ligne suffit pour ajouter du contenu. */
import type { Params } from './physics.ts';

/** Les deux caractéristiques du jeu. Une valeur = entraînement du joueur + bonus de sa balle. */
export const STATS = ['pow', 'pre'] as const;
export type Stat = (typeof STATS)[number];
export type StatLevels = Record<Stat, number>;
export const STAT_INFO: Record<Stat, { name: string; desc: string; /** valeur au départ, et à la fin de l'entraînement */ base: number; max: number }> = {
  pow: { name: 'Force', desc: 'Des tirs plus puissants : plus loin, avec plus de rebonds.', base: 60, max: 120 },
  pre: { name: 'Précision', desc: 'La zone de tir se resserre : la balle part où tu vises.', base: 30, max: 100 },
};
/** Nombre d'améliorations par caractéristique, et valeur la plus haute possible, balle comprise (pour les jauges). */
export const MAX_STAT = 20, TOP_STAT = 160;
export const statCost = (n: number) => Math.round((60 + 32 * n + 8 * n * n) / 10) * 10;
/** Valeur d'une caractéristique après `n` améliorations. */
export const statVal = (s: Stat, n: number) => Math.round(STAT_INFO[s].base + ((STAT_INFO[s].max - STAT_INFO[s].base) * Math.max(0, Math.min(MAX_STAT, n))) / MAX_STAT);

/** Traduit Force et Précision en grandeurs physiques. Joueurs et adversaires virtuels passent tous par ici. */
export function params(v: StatLevels, special?: string): Params {
  const f = Math.max(0, Math.min(200, v.pow)), q = Math.max(0, Math.min(140, v.pre)), u = (140 - q) / 110;
  return { vmax: 200 + 8 * f, dev: ((0.25 + 5.75 * u * u) * Math.PI) / 180, aim: q / 3.5, capture: 385, brake: 1, bounce: 0.044, resist: 0.856, grip: special === 'ice' ? 1.7 : 1 };
}
/** Valeurs identiques pour tous : défi du jour, matchs classés entre vrais joueurs, option « Identiques ». */
export const STD: StatLevels = { pow: 90, pre: 70 };
export const STANDARD: Params = params(STD);

export const RARITIES = [
  { name: 'Commune', color: '#8fa39a', cards: [1, 4, 10, 24, 60], coins: [0, 60, 160, 400, 900] },
  { name: 'Peu commune', color: '#3f9d5a', cards: [1, 3, 8, 18, 44], coins: [0, 100, 260, 620, 1400] },
  { name: 'Rare', color: '#2f7fc1', cards: [1, 3, 6, 13, 30], coins: [0, 180, 450, 1000, 2200] },
  { name: 'Épique', color: '#a1479f', cards: [1, 2, 5, 10, 20], coins: [0, 320, 800, 1700, 3600] },
  { name: 'Légendaire', color: '#d98a1c', cards: [1, 2, 4, 7, 12], coins: [0, 600, 1500, 3000, 6000] },
];
export const BALL_MAX = 5;
export type Pattern = 'bauble' | 'snow' | 'ginger' | 'deer' | 'santa' | 'gold' | 'gift' | 'plain' | 'stripe' | 'half' | 'dots' | 'ring' | 'star' | 'swirl' | 'facet';
export interface Ball { id: string; name: string; rar: number; c1: string; c2: string; pat: Pattern; st: Partial<StatLevels>; special?: 'ice'; desc: string; /** apparence d'événement, sans aucun bonus */ skin?: boolean }
const b = (id: string, name: string, rar: number, pat: Pattern, c1: string, c2: string, st: Partial<StatLevels>, desc: string, special?: 'ice'): Ball => ({ id, name, rar, pat, c1, c2, st, desc, special });
/** Bonus au niveau 1 de la balle ; chaque niveau suivant ajoute 25 %. */
export const BALLS: Ball[] = [
  b('atlas', 'Atlas', 0, 'plain', '#fffaf0', '#d9cfb8', {}, 'La référence. La compagne des débuts.'),
  b('galet', 'Galet', 0, 'dots', '#9aa7ad', '#6f7d84', { pre: 5, pow: 1 }, 'Spécialiste des petits tirs.'),
  b('noisette', 'Noisette', 0, 'half', '#b9743c', '#f1d8a6', { pre: 4, pow: 2 }, 'Sage, elle va où tu veux.'),
  b('cerise', 'Cerise', 0, 'plain', '#e0433f', '#ffb3a4', { pow: 8 }, 'Petite, mais elle fuse.'),
  b('citron', 'Citron', 0, 'stripe', '#f6d23b', '#fff6c4', { pow: 6, pre: 1 }, 'Vive et acidulée.'),
  b('menthe', 'Menthe', 0, 'swirl', '#5cc6a0', '#e8fff5', { pre: 6 }, 'Fraîche et nette.'),
  b('sabot', 'Sabot', 0, 'ring', '#8a5a3b', '#e3bd8b', { pow: 5, pre: 2 }, 'Du bois dont on fait les gagnants.'),
  b('marine', 'Marine', 0, 'stripe', '#2d5aa0', '#f5f7ff', { pow: 3, pre: 3 }, 'Sage et régulière.'),
  b('sillage', 'Sillage', 1, 'swirl', '#3ea0d6', '#d9f3ff', { pre: 8, pow: 1 }, 'Elle trace droit.'),
  b('coquille', 'Coquille', 1, 'facet', '#f7c7b4', '#fff1e8', { pow: 5, pre: 4 }, 'Née sur la plage.'),
  b('trefle', 'Trèfle', 1, 'star', '#3b9b52', '#d6f5b8', { pow: 4, pre: 5 }, 'Un peu de chance n’a jamais nui.'),
  b('brique', 'Brique', 1, 'half', '#c1573b', '#7c3324', { pow: 11 }, 'Rien ne la détourne.'),
  b('pollen', 'Pollen', 1, 'dots', '#f2b632', '#7a4a12', { pre: 9 }, 'Précise comme une abeille.'),
  b('brume', 'Brume', 1, 'ring', '#a9b8cf', '#ffffff', { pre: 7, pow: 3 }, 'Se pose sans bruit.'),
  b('reglisse', 'Réglisse', 1, 'stripe', '#3a3440', '#e88fb4', { pow: 9, pre: 2 }, 'Nerveuse, mais franche.'),
  b('comete', 'Comète', 2, 'swirl', '#f0703a', '#ffe08a', { pow: 16 }, 'Puissance pure.'),
  b('quartz', 'Quartz', 2, 'facet', '#e79ac8', '#fdeaf6', { pow: 11, pre: 4 }, 'Taillée pour les bandes.'),
  b('flocon', 'Flocon', 2, 'star', '#8fd6f2', '#ffffff', { pre: 7, pow: 4 }, 'Adhère à la glace.', 'ice'),
  b('ambre', 'Ambre', 2, 'half', '#e59a2f', '#ffe5a8', { pre: 9, pow: 5 }, 'Patiente et sûre.'),
  b('mousse', 'Mousse', 2, 'dots', '#6f9c3d', '#dcedaa', { pow: 9, pre: 5 }, 'Douce au toucher, dure au choc.'),
  b('boussole', 'Boussole', 2, 'ring', '#c8423b', '#fff4df', { pre: 13 }, 'Montre toujours la voie.'),
  b('orage', 'Orage', 3, 'swirl', '#4a4f8c', '#ffe45c', { pow: 19, pre: 2 }, 'Gronde de bande en bande.'),
  b('lagon', 'Lagon', 3, 'half', '#1fa5a0', '#c7fff2', { pre: 16, pow: 3 }, 'La maîtrise au bout du doigt.'),
  b('braise', 'Braise', 3, 'facet', '#d93a2b', '#ffb347', { pow: 16, pre: 5 }, 'Forgée près du cratère.'),
  b('givre', 'Givre', 3, 'star', '#b8e4ff', '#5b8fd0', { pre: 11, pow: 6 }, 'Glisse sans jamais se perdre.', 'ice'),
  b('rouage', 'Rouage', 3, 'ring', '#b08a4a', '#4f4a44', { pow: 10, pre: 10 }, 'Mécanique de précision.'),
  b('eclipse', 'Éclipse', 4, 'half', '#2a2438', '#f7c948', { pow: 17, pre: 12 }, 'Le jour et la nuit.'),
  b('aurore', 'Aurore', 4, 'swirl', '#6fd3a8', '#c79af0', { pre: 19, pow: 6 }, 'Chaque tir est une évidence.', 'ice'),
  b('couronne', 'Couronne', 4, 'star', '#e8b22e', '#8c1f3b', { pow: 14, pre: 14 }, 'Pour celles et ceux qui règnent.'),
  b('titan', 'Titan', 4, 'facet', '#7d8790', '#e8eef2', { pow: 25, pre: 4 }, 'Inarrêtable.'),
];
export const BALL = new Map(BALLS.map((x) => [x.id, x]));
export function ballBonus(id: string, lvl: number): Partial<StatLevels> {
  const o: Partial<StatLevels> = {}, k = 1 + 0.25 * (lvl - 1);
  for (const [s, v] of Object.entries(BALL.get(id)?.st ?? {})) o[s as Stat] = Math.round(v * k);
  return o;
}
/** Force et Précision d'un joueur : ses améliorations, plus sa balle. */
export function statsOf(up: StatLevels, ball: string, lvl: number): StatLevels {
  const bonus = ballBonus(ball, lvl); return { pow: statVal('pow', up.pow) + (bonus.pow ?? 0), pre: statVal('pre', up.pre) + (bonus.pre ?? 0) };
}
export const playerParams = (up: StatLevels, ball: string, lvl: number): Params => params(statsOf(up, ball, lvl), BALL.get(ball)?.special);

export type PowerId = 'ancrage' | 'impulsion' | 'protection' | 'prisme' | 'rebond' | 'retour' | 'assistance' | 'bouclier';
/** when : « fly » se déclenche en mouvement, « next » s'applique au prochain tir, « now » agit tout de suite à l'arrêt. */
export const POWERS: Record<PowerId, { name: string; desc: string; uses: number; when: 'fly' | 'next' | 'now'; mod: number; level: number; color: string }> = {
  ancrage: { name: 'Ancrage', desc: 'Pendant que ta balle roule : freine très fort jusqu’à l’arrêt.', uses: 1, when: 'fly', mod: 0, level: 1, color: '#2f6f8f' },
  prisme: { name: 'Prisme', desc: 'Prochain tir : la trajectoire affichée est trois fois plus longue.', uses: 2, when: 'next', mod: 32, level: 1, color: '#a1479f' },
  impulsion: { name: 'Impulsion', desc: 'Prochain tir : +25 % de vitesse maximale.', uses: 1, when: 'next', mod: 1, level: 3, color: '#d9562b' },
  protection: { name: 'Protection', desc: 'Prochain tir : le sable et la boue se comportent comme la pelouse.', uses: 1, when: 'next', mod: 2, level: 5, color: '#b98a34' },
  assistance: { name: 'Assistance', desc: 'Prochain tir : le trou accepte une balle 55 % plus rapide.', uses: 1, when: 'next', mod: 8, level: 8, color: '#3f9d5a' },
  rebond: { name: 'Rebond renforcé', desc: 'Prochain tir : le premier rebond renvoie la balle plus vite qu’elle n’arrive.', uses: 1, when: 'next', mod: 4, level: 12, color: '#d64a7b' },
  retour: { name: 'Retour', desc: 'À ton tour : ta balle revient d’où elle est partie au tir précédent.', uses: 1, when: 'now', mod: 0, level: 16, color: '#6b6fb5' },
  bouclier: { name: 'Bouclier', desc: 'Prochain tir : la balle traverse les obstacles mobiles.', uses: 1, when: 'next', mod: 16, level: 20, color: '#4a8fd0' },
};
export const POWER_IDS = Object.keys(POWERS) as PowerId[];

export const QUICK = ['Bien joué !', 'Beau rebond !', 'On peut le faire !', 'Attention !', 'Passe par la gauche', 'Passe par la droite', 'À toi de jouer', 'Oups…', 'Merci !', 'Encore une ?'];

export const DIFFS = ['Débutant', 'Intermédiaire', 'Avancé', 'Expert', 'Champion'] as const;
/**
 * Entraînement d'un adversaire virtuel selon son classement : les mêmes améliorations que celles qu'un joueur achète, réparties selon son style.
 * Les meilleurs ont donc une balle plus puissante et plus précise, jamais des règles différentes.
 */
export function botUp(r: number, profile: number): StatLevels {
  const u = Math.max(0, Math.min(1, (r - 850) / 1150)), t = 40 * u ** 0.85, k = [0.42, 0.64, 0.56, 0.36, 0.5][profile] ?? 0.5, a = Math.min(MAX_STAT, Math.round(t * k)); return { pow: a, pre: Math.min(MAX_STAT, Math.round(t - a)) };
}
export const PROFILES = ['Prudent', 'Agressif', 'Rapide', 'Technique', 'Opportuniste'] as const;
export const BOT_ELO = [800, 1000, 1200, 1450, 1700];
/** Classement d'un bot choisi à la main : le milieu de chaque ligue. */
export const GRADE_ELO = [950, 1160, 1285, 1425, 1590, 1780, 2000];
/** Niveau 0 à 5 équivalent, pour les récompenses. */
export const diffOf = (r: number) => { const t = [...BOT_ELO, 2050]; if (r <= t[0]) return 0; for (let i = 1; i < t.length; i++) if (r < t[i]) return Math.round((i - 1 + (r - t[i - 1]) / (t[i] - t[i - 1])) * 10) / 10; return 5; };
