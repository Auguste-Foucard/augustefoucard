/**
 * Événement de la semaine : sept jeux en rotation, du lundi au dimanche soir (heure de Paris). Un seul à la fois, à un seul endroit de l'accueil.
 * Il change la règle d'une partie, jamais la progression. Aucun effet sur le classement, sauf la Coupe royale, qui est un vrai tournoi.
 */
import { CAP, POWERS, precious, speedOf, type PowerId } from './data.ts';
import { grant, weekOf, type Gains, type Profile } from './progress.ts';
import { earn } from './titres.ts';
import type { Slot } from './match.ts';

export type SemId = 'puissance' | 'murs' | 'chaos' | 'puriste' | 'precision' | 'survie' | 'coupe';
export interface Semaine { id: SemId; name: string; /** nom court, sous le dessin de l'accueil */ tag: string; icon: string; /** la règle, en une phrase */ rule: string; more?: string; title: string }
export const SEMAINES: Semaine[] = [
  { id: 'puissance', name: 'Pleine puissance', tag: 'Puissance', icon: 'spark', rule: `Tout le monde joue avec la Force maximale : ${CAP.pow} %.`, more: 'Ta Précision et l’atout de ta balle restent les tiens.', title: 'Force de la nature' },
  { id: 'murs', name: 'Maître des rebonds', tag: 'Rebonds', icon: 'flag', rule: 'Que des terrains techniques, où il faut jouer contre les murs.', title: 'Architecte des angles' },
  { id: 'chaos', name: 'Chaos', tag: 'Chaos', icon: 'wbag', rule: 'À chaque manche, deux cartes tirées au sort pour chacun, de même rareté des deux côtés.', more: 'Elles sont offertes : ta réserve ne bouge pas.', title: 'Agent du chaos' },
  { id: 'puriste', name: 'Puriste', tag: 'Puriste', icon: 'duel', rule: 'Aucune carte, pour personne. Juste ta balle et le terrain.', title: 'Sans artifice' },
  { id: 'precision', name: 'Précision absolue', tag: 'Précision', icon: 'target', rule: 'Pas de trou : arrête ta balle au plus près du centre de la cible. Deux manches gagnantes.', title: 'Œil de faucon' },
  { id: 'survie', name: 'Survie', tag: 'Survie', icon: 'ffa', rule: 'Quatre joueurs. Le dernier de chaque manche est éliminé, puis les deux derniers s’affrontent sur une cible.', more: 'À égalité de tirs, celui qui a rentré la balle de plus loin reste en vie.', title: 'Dernier survivant' },
  { id: 'coupe', name: 'Coupe royale', tag: 'Coupe', icon: 'crown', rule: 'Un tournoi à huit, élimination directe. Trois matchs pour la couronne.', more: 'Les matchs comptent pour ton classement, comme en tournoi.', title: 'Tête couronnée' },
];
export const SEM = new Map(SEMAINES.map((s) => [s.id, s]));
/** Semaine du 28 décembre 2026 : la première de la rotation. */
const FIRST = 2974;
export const semOf = (now: number): Semaine => SEMAINES[(((weekOf(now) - FIRST) % SEMAINES.length) + SEMAINES.length) % SEMAINES.length];
/** Lundi suivant, à minuit. */
export const semEnd = (now: number) => ((weekOf(now) + 1) * 7 - 3) * 864e5 - 3600e3;
/** Nombre de joueurs d'une partie de l'événement. */
export const semMode = (id: SemId): 'duel' | 'ffa' | 'tour' => (id === 'survie' ? 'ffa' : id === 'coupe' ? 'tour' : 'duel');
/** Terrains de Maître des rebonds. */
export const MURS = 'chevrons crochet croix escalier kaleido miroirs passe-muraille plinko pierrier reculons ressorts ricochet scie zigzag yinyang carambole boomerang trois-coups accordeon arcade enclume flipper grappe l-ricochet paravent pingpong rebond-dor tilt vague trois-allees lune-dargent'.split(' ');

/** Réglages d'un joueur pour l'événement, les mêmes pour un adversaire virtuel. */
export function semSlot(id: SemId, s: Slot): Slot {
  if (id === 'puissance') return { ...s, ...(s.st ? { st: { ...s.st, pow: CAP.pow } } : {}), P: { ...s.P, vmax: speedOf(CAP.pow) } };
  return id === 'chaos' || id === 'puriste' ? { ...s, powers: [] } : s;
}
const DECK: PowerId[] = ['impulsion', 'protection', 'huile', 'assistance', 'bouclier', 'rebond', 'repulsion', 'incoulable', 'assassin', 'fantome', 'belier', 'echange', 'invincible', 'confusion'];
/** Chaos : deux cartes par joueur, au plus une précieuse. Les raretés sont tirées une seule fois, pour tout le monde. */
export function hands(n: number, rnd: () => number): PowerId[][] {
  const any = <T>(l: T[]) => l[Math.floor(rnd() * l.length)], a = any(DECK), b = any(DECK.filter((c) => c !== a && !(precious(a) && precious(c)) && DECK.some((d) => d !== c && POWERS[d].rar === POWERS[c].rar))), like = (c: PowerId, not?: PowerId) => { const l = DECK.filter((d) => d !== not && POWERS[d].rar === POWERS[c].rar); return any(l.length ? l : [c]); };
  return Array.from({ length: n }, () => { const x = like(a); return [x, like(b, x)]; });
}

// ------------------------------------------------------------ récompenses
export interface SemState { w: number; pts: number; n: number; won: number; got: number }
/** Étapes de la semaine. La dernière donne le titre exclusif de l'événement. */
export const SEM_TRACK: { pts: number; coins?: number; gems?: number; chest?: number; title?: true }[] = [{ pts: 3, coins: 200 }, { pts: 9, chest: 2 }, { pts: 18, coins: 400, gems: 10 }, { pts: 30, chest: 3, title: true }];
export const semState = (p: Pick<Profile, 'sem'>, now: number): SemState => (p.sem && p.sem.w === weekOf(now) ? p.sem : { w: weekOf(now), pts: 0, n: 0, won: 0, got: 0 });
/** Une partie jouée vaut 1 point, une victoire 2 de plus, une deuxième place à Survie 1 de plus. */
export const semPoints = (won: boolean, second = false) => 1 + (won ? 2 : second ? 1 : 0);
/** Ajoute des points ; chaque étape atteinte est donnée aussitôt, une seule fois. Une nouvelle semaine repart de zéro, sans rien reprendre. */
export function semAdvance(p: Profile, g: Gains, now: number, pts: number, won: boolean, n = 1) {
  const s = (p.sem = { ...semState(p, now) }), e = semOf(now); s.pts += pts; s.n += n; if (won) s.won++; g.sem = (g.sem ?? 0) + pts;
  while (s.got < SEM_TRACK.length && s.pts >= SEM_TRACK[s.got].pts) { const r = SEM_TRACK[s.got++]; grant(p, g, { coins: r.coins, gems: r.gems, chest: r.chest }); if (r.title && earn(p, e.title)) g.unlocks.push('Titre exclusif'); }
}
