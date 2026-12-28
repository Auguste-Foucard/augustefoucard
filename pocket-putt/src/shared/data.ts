/** Données de jeu : caractéristiques, balles, pouvoirs. Ajouter une ligne suffit pour ajouter du contenu. */
import type { Params } from './physics.ts';

export const STATS = ['pow', 'pre', 'con', 'bra', 'bou', 'res'] as const;
export type Stat = (typeof STATS)[number];
export const STAT_INFO: Record<Stat, { name: string; desc: string }> = {
  pow: { name: 'Puissance', desc: 'Vitesse maximale du tir' },
  pre: { name: 'Précision', desc: 'Longueur du trait de visée après un rebond' },
  con: { name: 'Contrôle', desc: 'Dosage des petits tirs, et trou qui pardonne les arrivées rapides' },
  bra: { name: 'Freinage', desc: 'La balle se stabilise plus vite en fin de course' },
  bou: { name: 'Rebond', desc: 'Énergie conservée contre les bordures' },
  res: { name: 'Résistance', desc: 'Le sable et la boue freinent moins' },
};
export const MAX_STAT = 20;
/** Niveau imposé à tous en mode standardisé. */
export const STD_LEVEL = 8;
export const statCost = (lvl: number) => Math.round((60 + 34 * lvl + 7.5 * lvl * lvl) / 10) * 10;

export type StatLevels = Record<Stat, number>;
export function params(l: Partial<StatLevels>, special?: string): Params {
  const v = (s: Stat) => Math.max(1, Math.min(26, l[s] ?? STD_LEVEL));
  return {
    vmax: 870 + 8.5 * v('pow'), aim: v('pre'), capture: 330 + 7 * v('con'), brake: 1 + 0.035 * v('bra'),
    bounce: 0.0055 * v('bou'), resist: 1 - 0.018 * v('res'), grip: special === 'ice' ? 1.7 : 1,
  };
}
export const STANDARD: Params = params({});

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
  b('atlas', 'Atlas', 0, 'plain', '#fffaf0', '#d9cfb8', { pow: 0.5, con: 0.5 }, 'Équilibrée. La compagne des débuts.'),
  b('galet', 'Galet', 0, 'dots', '#9aa7ad', '#6f7d84', { con: 1.5 }, 'Spécialiste des petits tirs.'),
  b('noisette', 'Noisette', 0, 'half', '#b9743c', '#f1d8a6', { bra: 1.5 }, 'Elle s’arrête où tu veux.'),
  b('cerise', 'Cerise', 0, 'plain', '#e0433f', '#ffb3a4', { pow: 1.5 }, 'Petite, mais elle fuse.'),
  b('citron', 'Citron', 0, 'stripe', '#f6d23b', '#fff6c4', { bou: 1.5 }, 'Vive contre les bandes.'),
  b('menthe', 'Menthe', 0, 'swirl', '#5cc6a0', '#e8fff5', { pre: 1.5 }, 'Une ligne de visée plus claire.'),
  b('sabot', 'Sabot', 0, 'ring', '#8a5a3b', '#e3bd8b', { res: 1.5 }, 'À l’aise dans le sable.'),
  b('marine', 'Marine', 0, 'stripe', '#2d5aa0', '#f5f7ff', { pow: 0.5, bra: 0.8 }, 'Sage et régulière.'),
  b('sillage', 'Sillage', 1, 'swirl', '#3ea0d6', '#d9f3ff', { con: 1.4, pre: 1 }, 'Les tirs modérés deviennent limpides.'),
  b('coquille', 'Coquille', 1, 'facet', '#f7c7b4', '#fff1e8', { res: 1.4, bra: 1 }, 'Née sur la plage.'),
  b('trefle', 'Trèfle', 1, 'star', '#3b9b52', '#d6f5b8', { bou: 1.2, con: 1.2 }, 'Un peu de chance n’a jamais nui.'),
  b('brique', 'Brique', 1, 'half', '#c1573b', '#7c3324', { pow: 1.4, res: 1 }, 'Rien ne la détourne.'),
  b('pollen', 'Pollen', 1, 'dots', '#f2b632', '#7a4a12', { pre: 1.4, bra: 1 }, 'Précise comme une abeille.'),
  b('brume', 'Brume', 1, 'ring', '#a9b8cf', '#ffffff', { bra: 1.4, con: 1 }, 'Se pose sans bruit.'),
  b('reglisse', 'Réglisse', 1, 'stripe', '#3a3440', '#e88fb4', { bou: 1.6, pow: 0.8 }, 'Nerveuse dans les angles.'),
  b('comete', 'Comète', 2, 'swirl', '#f0703a', '#ffe08a', { pow: 2.6, bou: 0.8 }, 'Puissance pure.'),
  b('quartz', 'Quartz', 2, 'facet', '#e79ac8', '#fdeaf6', { bou: 2.8, pre: 0.6 }, 'Reine des rebonds.'),
  b('flocon', 'Flocon', 2, 'star', '#8fd6f2', '#ffffff', { con: 1.2, bra: 1.2 }, 'Adhère à la glace.', 'ice'),
  b('ambre', 'Ambre', 2, 'half', '#e59a2f', '#ffe5a8', { con: 2, res: 1.4 }, 'Patiente, elle traverse tout.'),
  b('mousse', 'Mousse', 2, 'dots', '#6f9c3d', '#dcedaa', { res: 2.4, bra: 1 }, 'La boue ? Un tapis.'),
  b('boussole', 'Boussole', 2, 'ring', '#c8423b', '#fff4df', { pre: 3 }, 'Montre toujours la voie.'),
  b('orage', 'Orage', 3, 'swirl', '#4a4f8c', '#ffe45c', { pow: 2.4, bou: 2 }, 'Gronde de bande en bande.'),
  b('lagon', 'Lagon', 3, 'half', '#1fa5a0', '#c7fff2', { con: 2.4, pre: 2 }, 'La maîtrise au bout du doigt.'),
  b('braise', 'Braise', 3, 'facet', '#d93a2b', '#ffb347', { pow: 2.8, res: 1.6 }, 'Forgée près du cratère.'),
  b('givre', 'Givre', 3, 'star', '#b8e4ff', '#5b8fd0', { bra: 2.2, bou: 1.4 }, 'Glisse sans jamais se perdre.', 'ice'),
  b('rouage', 'Rouage', 3, 'ring', '#b08a4a', '#4f4a44', { bra: 2.2, bou: 2.2 }, 'Mécanique de précision.'),
  b('eclipse', 'Éclipse', 4, 'half', '#2a2438', '#f7c948', { pow: 2.4, pre: 2, bou: 1.4 }, 'Le jour et la nuit.'),
  b('aurore', 'Aurore', 4, 'swirl', '#6fd3a8', '#c79af0', { con: 2.4, bra: 1.8, pre: 1.6 }, 'Chaque tir est une évidence.', 'ice'),
  b('couronne', 'Couronne', 4, 'star', '#e8b22e', '#8c1f3b', { pow: 1.6, con: 1.6, bou: 1.4, bra: 1.2 }, 'Pour celles et ceux qui règnent.'),
  b('titan', 'Titan', 4, 'facet', '#7d8790', '#e8eef2', { res: 2.6, pow: 2, bou: 1.2 }, 'Inarrêtable.'),
];
export const BALL = new Map(BALLS.map((x) => [x.id, x]));
export function ballBonus(id: string, lvl: number): Partial<StatLevels> {
  const o: Partial<StatLevels> = {}, k = 1 + 0.25 * (lvl - 1);
  for (const [s, v] of Object.entries(BALL.get(id)?.st ?? {})) o[s as Stat] = Math.round(v * k * 10) / 10;
  return o;
}
export function playerParams(stats: StatLevels, ball: string, lvl: number): Params {
  const bonus = ballBonus(ball, lvl), l = {} as StatLevels;
  for (const s of STATS) l[s] = stats[s] + (bonus[s] ?? 0);
  return params(l, BALL.get(ball)?.special);
}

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
export const PROFILES = ['Prudent', 'Agressif', 'Rapide', 'Technique', 'Opportuniste'] as const;
export const BOT_ELO = [800, 1000, 1200, 1450, 1700];
/** Classement d'un bot choisi à la main : le milieu de chaque ligue. */
export const GRADE_ELO = [950, 1160, 1285, 1425, 1590, 1780, 2000];
/** Niveau 0 à 5 équivalent, pour les récompenses. */
export const diffOf = (r: number) => { const t = [...BOT_ELO, 2050]; if (r <= t[0]) return 0; for (let i = 1; i < t.length; i++) if (r < t[i]) return Math.round((i - 1 + (r - t[i - 1]) / (t[i] - t[i - 1])) * 10) / 10; return 5; };
