/**
 * Recherche de joueurs : une seule file par mode, tenue par le serveur, donc commune à tous les appareils.
 * Les vrais joueurs passent toujours d'abord. L'écart de classement accepté grandit vite, puis ne compte plus ; les adversaires virtuels
 * ne prennent que les places encore libres à la fin du temps de recherche.
 */
export type QMode = 'duel' | 'duo' | 'trio' | 'ffa' | 'tour' | 'tour2' | 'lig' | 'sem' | 'sem4';
/** Un joueur seul, une équipe, ou tout un salon de tournoi. */
export interface QEntry { mode: QMode; uids: string[]; ts: number; room: string | null; /** parcours d'événement demandé */ ev?: { course: string | null }; /** tournoi : taille voulue */ size?: number; /** tournoi à deux : équipes déjà complètes */ duos?: number; /** autres joueurs déjà trouvés, tel qu'affiché */ o?: number; /** qui ils sont, groupés par équipe */ l?: string[][]; /** tournoi : amis connectés qu'on vient d'inviter, et jusqu'à quand leur garder la place */ inv?: string[]; hold?: number }
export const QMODES: QMode[] = ['duel', 'duo', 'trio', 'ffa', 'tour', 'tour2', 'lig', 'sem', 'sem4'];
/** Temps de recherche avant les adversaires virtuels : 3 s si un autre joueur est libre ; 2,5 s s'ils sont tous en partie ou s'il n'y a personne. */
export const SEARCH = 3000, ALONE = 2500 / 3000, EMPTY = 2500 / 3000;
/** Tournoi : le temps d'inviter un ami connecté, puis celui de lui laisser répondre, sans jamais dépasser une minute de recherche. */
export const AMIS = 2, HOLD = 16000, HOLD_MAX = 60000;
/** Écart de classement accepté après `ms` de recherche ; sans limite au bout de deux secondes : un vrai joueur, même éloigné, vaut mieux qu'un virtuel. */
export const reach = (ms: number) => (ms >= 2000 ? Infinity : 150 + ms * 0.4);
const TEAMSIZE: Partial<Record<QMode, number>> = { duel: 1, duo: 2, trio: 3, sem: 1 }, four = (m: QMode) => m === 'ffa' || m === 'sem4', isTour = (m: QMode) => m === 'tour' || m === 'tour2' || m === 'lig';
const sizeOf = (l: QEntry[]) => (l[0].mode === 'lig' ? 4 : l[0].mode === 'tour2' ? 8 : Math.max(...l.map((e) => e.size ?? 8)));
const count = (l: QEntry[]) => l.reduce((a, e) => a + e.uids.length, 0), mean = (l: number[]) => l.reduce((a, x) => a + x, 0) / Math.max(1, l.length);
/** Places d'une partie formée par ce groupe. */
export const seatsOf = (l: QEntry[]) => (four(l[0].mode) ? 4 : isTour(l[0].mode) ? sizeOf(l) * (l[0].mode === 'tour' ? 1 : 2) : 2 * TEAMSIZE[l[0].mode]!);
/** Toutes les façons de répartir des groupes en deux camps, sans séparer personne ; le premier groupe reste du premier côté. */
function* camps(l: QEntry[], n: number): Generator<[QEntry[], QEntry[]]> { for (let k = 0; k < 1 << (l.length - 1); k++) { const a = [l[0]], b: QEntry[] = []; l.slice(1).forEach((e, i) => ((k >> i) & 1 ? a : b).push(e)); if (count(a) <= n && count(b) <= n) yield [a, b]; } }
function fits(l: QEntry[]): boolean {
  const m = l[0].mode; if (count(l) > seatsOf(l)) return false; if (four(m) || m === 'tour') return true;
  if (isTour(m)) { const d = l.reduce((a, e) => a + (e.duos ?? 0), 0); return d + Math.ceil((count(l) - 2 * d) / 2) <= sizeOf(l); }
  return !camps(l, TEAMSIZE[m]!).next().done;
}
/** Le plus grand groupe de vrais joueurs autour de `e`, les plus proches d'abord avec une part de hasard. */
export function gather(e: QEntry, queue: QEntry[], now: number, rating: (u: string) => number, rnd: () => number): QEntry[] {
  const r0 = mean(e.uids.map(rating)), near = queue.filter((x) => x !== e && x.mode === e.mode).map((x) => ({ x, d: isTour(e.mode) ? 0 : Math.abs(mean(x.uids.map(rating)) - r0) }))
    .filter((c) => c.d <= reach(now - Math.min(e.ts, c.x.ts)) + rnd() * 120).map((c) => ({ x: c.x, s: c.d + rnd() * 250 })).sort((a, b) => a.s - b.s).map((c) => c.x);
  let best = [e]; for (let k = 0; k < Math.max(1, Math.min(8, near.length)); k++) { const g = [e]; for (const x of [near[k], ...near.filter((_, i) => i !== k)]) if (x && fits([...g, x])) g.push(x); if (count(g) > count(best)) best = g; if (count(best) === seatsOf(best)) break; }
  return best;
}
/** Prochaine partie à lancer dans ce mode, ou rien s'il faut encore attendre. `wait` : temps de recherche avant les adversaires virtuels. */
export function next(queue: QEntry[], now: number, wait: number, rating: (u: string) => number, rnd: () => number): QEntry[] | null {
  const l = [...queue].sort((a, b) => a.ts - b.ts);
  for (const e of l) { const g = gather(e, l, now, rating, rnd); if (count(g) === seatsOf(g)) return g; }
  return l[0] && now - l[0].ts >= wait ? gather(l[0], l, now, rating, rnd) : null;
}
/** Deux camps équilibrés : en nombre de vrais joueurs d'abord, en classement ensuite. Deux joueurs seuls sont tantôt ensemble, tantôt face à face. */
export function split(g: QEntry[], rating: (u: string) => number, rnd: () => number): [string[], string[]] {
  const n = TEAMSIZE[g[0].mode]!, ids = (l: QEntry[]) => l.flatMap((e) => e.uids), pair = n > 1 && g.length === 2 && count(g) === 2 && rnd() < 0.5; let best: [string[], string[]] = [ids([g[0]]), []], top = Infinity;
  for (const [x, y] of camps(g, n)) { const a = ids(x), b = ids(y), s = (pair ? -1 : 1) * Math.abs(a.length - b.length) * 1e5 + (b.length ? Math.abs(mean(a.map(rating)) - mean(b.map(rating))) : 0) + rnd() * 150; if (s < top) { top = s; best = [a, b]; } }
  return best;
}
/** Équipes d'un tournoi à deux : celles qui existent restent ensemble, puis les joueurs seuls sont réunis, de salons différents d'abord. `max` : équipes au plus. */
export function crews(rooms: string[][][], max: number): string[][] {
  const full = rooms.flatMap((r) => r.filter((t) => t.length > 1)), solo = rooms.flatMap((r, k) => r.filter((t) => t.length === 1).map((t) => ({ u: t[0], k }))), out: string[][] = [...full];
  while (solo.length) { const a = solo.shift()!, i = solo.findIndex((b) => b.k !== a.k); out.push(i < 0 ? [a.u] : [a.u, solo.splice(i, 1)[0].u]); }
  while (out.length > max) { const l = out.filter((t) => t.length === 1); if (l.length < 2) break; out.splice(out.indexOf(l[1]), 1); l[0].push(l[1][0]); }
  return out;
}
