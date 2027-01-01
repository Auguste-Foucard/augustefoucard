/**
 * Ligue 2v2 : quatre équipes de deux, chacune rencontre les trois autres. Elle prend la place des tournois cinq minutes sur dix,
 * à heure fixe et pour tout le monde en même temps. Une Ligue commencée va toujours jusqu'au bout.
 */
export const LIG_MS = 3e5, LIG_TEAMS = 4;
export const ligOpen = (now: number) => Math.floor(now / LIG_MS) % 2 === 1;
/** Prochain changement : fermeture si elle est ouverte, ouverture sinon. */
export const ligTurn = (now: number) => (Math.floor(now / LIG_MS) + 1) * LIG_MS;
/** Rencontres de chaque journée. */
export const LIG_PLAN: [number, number][][] = [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]]];
export interface LigPair { a: number; b: number; win: number; score: string; /** gagnée au tie-break : le perdant marque un point */ tb?: boolean }
export interface LigRow { e: number; pts: number; n: number; w: number; diff: number; won: number }
/** Classement : points (3 la victoire, 1 la défaite au tie-break), puis écart de manches, manches gagnées, confrontation directe, et enfin le classement le plus bas des deux équipes. */
export function ligTable(stages: LigPair[][], elo: (e: number) => number): LigRow[] {
  const rows = Array.from({ length: LIG_TEAMS }, (_, e): LigRow => ({ e, pts: 0, n: 0, w: 0, diff: 0, won: 0 })), all = stages.flat().filter((p) => p.win >= 0);
  for (const p of all) { const [x, y] = p.score.split(' – ').map(Number); [p.a, p.b].forEach((e, k) => { const r = rows[e], me = k ? y : x, foe = k ? x : y; r.n++; r.diff += me - foe; r.won += me; if (p.win === k) { r.w++; r.pts += 3; } else if (p.tb) r.pts++; }); }
  const duel = (a: number, b: number) => { const p = all.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a)); return p ? ((p.win ? p.b : p.a) === a ? -1 : 1) : 0; };
  return rows.sort((a, b) => b.pts - a.pts || b.diff - a.diff || b.won - a.won || duel(a.e, b.e) || elo(a.e) - elo(b.e) || a.e - b.e);
}
/** Récompenses de la 1re à la 4e place, en plus de celles de chaque match. Pas de balle : elle reste le prix des tournois. */
export const LIG_PRIZE: { xp: number; coins: number; gems: number; chest?: number }[] = [{ xp: 90, coins: 250, gems: 5, chest: 3 }, { xp: 60, coins: 110, gems: 0, chest: 1 }, { xp: 35, coins: 60, gems: 0 }, { xp: 20, coins: 30, gems: 0 }];

const ETAPES = ['Finale', 'Demi-finale', 'Quart de finale', 'Huitième de finale'];
/** Nom de l'étape en cours : « Quart de finale », « Journée 2 sur 3 ». `of` : équipes engagées, `leg` : tours déjà passés. Vide si on ne la connaît pas. */
export const etape = (m: { lig?: boolean; leg?: number; of?: number }): string => (m.leg === undefined ? '' : m.lig ? `Journée ${m.leg + 1} sur ${LIG_PLAN.length}` : m.of ? ETAPES[Math.log2(m.of) - 1 - m.leg] ?? '' : '');
