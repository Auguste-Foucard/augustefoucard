/**
 * Saisons de 30 jours. Rien n'est remis à zéro d'une saison à l'autre : ni les points, ni les balles, ni les achats.
 * Chaque saison a ses deux balles d'apparence (aucun bonus), son titre et sa médaille, gagnés selon le meilleur rang atteint pendant la saison.
 * Une balle, un titre ou une médaille passés ne reviennent jamais. Pour une nouvelle saison : une ligne ici, ses dessins dans client/saisons.ts.
 */
import { BALL, type Ball } from './data.ts';

export const SEASON_MS = 30 * 864e5, SEASON_0 = Date.UTC(2026, 11, 27, 23);
export const seasonOf = (now: number) => Math.max(1, Math.floor((now - SEASON_0) / SEASON_MS) + 1);
export const seasonEnd = (s: number) => SEASON_0 + s * SEASON_MS;

/** Records de la saison qui ouvrent la première balle, le titre et la seconde balle : émeraude, améthyste, rubis. */
export const BALL_A = 1200, TITLE_AT = 1400, BALL_B = 1600;
export interface Saison { name: string; title: string; /** couleurs de la médaille */ c: [string, string]; balls: [string, string] }
const s = (id: string, name: string, rar: number, c1: string, c2: string, desc: string): Ball => ({ id, name, rar, c1, c2, desc, pat: 'saison', st: {}, skin: true });
export const SAISON_BALLS: Ball[] = [
  s('s1a', 'Étincelle', 2, '#1a1f4a', '#ffd257', 'Une nuit d’hiver, et une seule étincelle suffit.'),
  s('s1b', 'Bouquet final', 4, '#120c33', '#ff6fae', 'Tout le ciel, en une seule balle.'),
  s('s2a', 'Confetti', 2, '#fff7ea', '#ff4f7b', 'Elle en sème partout, et personne ne balaie.'),
  s('s2b', 'Bal masqué', 4, '#4a1240', '#ffc94a', 'Personne ne sait qui l’a frappée.'),
  s('s3a', 'Cerf-volant', 2, '#5cc4f2', '#ff6a3c', 'Donne-lui un peu de fil.'),
  s('s3b', 'Œil du cyclone', 4, '#0f3a4c', '#8ff0ee', 'Au centre, tout est calme.'),
  s('s4a', 'Premier bourgeon', 2, '#8fd86a', '#ff8fc0', 'Le printemps commence sur ce gazon.'),
  s('s4b', 'Fleur de minuit', 4, '#1b1450', '#b98cff', 'Elle ne s’ouvre que lorsque tout le monde dort.'),
];
for (const b of SAISON_BALLS) BALL.set(b.id, b);
const SAISONS: Saison[] = [
  { name: 'Étincelles', title: 'Allumeur de mèches', c: ['#ffd257', '#1f2a6b'], balls: ['s1a', 's1b'] },
  { name: 'Carnaval', title: 'Roi du carnaval', c: ['#ff4f7b', '#5a1550'], balls: ['s2a', 's2b'] },
  { name: 'Grand vent', title: 'Dompteur de vents', c: ['#8ff0ee', '#135066'], balls: ['s3a', 's3b'] },
  { name: 'Éclosion', title: 'Pouce vert', c: ['#ff8fc0', '#2c6a35'], balls: ['s4a', 's4b'] },
];
/** Une saison sans thème prévu garde ses pièces, ses diamants, son coffre et sa médaille. */
export const saison = (n: number): Saison | undefined => SAISONS[n - 1];
export const isSeasonBall = (id: string) => /^s\d+[ab]$/.test(id);
export const seasonOfBall = (id: string) => Number(id.slice(1, -1));
