/** Où une carte peut être posée : la même règle pour l'aperçu du joueur, les adversaires virtuels et le serveur, qui a le dernier mot. */
import { AREA, PORTAL, type PowerId } from './data.ts';
import { inPoly, type Course } from './course.ts';
import { BALL_R, clearOf, compile, flowAt, open, sees, surfaceAt, type Area } from './physics.ts';
import { teesOf } from './tee.ts';

/** Zones posées en même temps, au plus. */
export const MOST = 6;
export interface Ground { /** balle de celui qui joue, et son rayon */ x: number; y: number; r?: number; /** autres balles posées */ balls: readonly { x: number; y: number; r?: number }[]; areas: readonly Area[]; tick: number }
/** Pourquoi cette carte ne peut pas aller là ; null si elle peut. */
export function spotErr(c: Course, id: PowerId, x: number, y: number, g: Ground): string | null {
  if (!Number.isFinite(x + y)) return 'Touche un endroit du terrain.';
  if (!inPoly(c.outline, x, y) || c.solids?.some((s) => inPoly(s.p, x, y))) return 'Hors du terrain.';
  const holes = c.target ? [c.target] : c.hole2 ? [c.hole, c.hole2] : [c.hole], near = (d: number) => holes.some((h) => (h[0] - x) ** 2 + (h[1] - y) ** 2 < d * d), dry = surfaceAt(c, x, y) !== 'water';
  if (id === 'portail') {
    const r = g.r ?? BALL_R; if ((x - g.x) ** 2 + (y - g.y) ** 2 > PORTAL.far ** 2) return 'Trop loin.'; if (near(PORTAL.hole)) return 'Trop près du trou.'; if (!dry) return 'Pas dans l’eau.'; if (flowAt(c, x, y)) return 'Pas sur des flèches.';
    if (c.portals?.some((p) => [p.a, p.b].some((q) => (q[0] - x) ** 2 + (q[1] - y) ** 2 < 24 ** 2)) || c.pads?.some((p) => (p.a[0] - x) ** 2 + (p.a[1] - y) ** 2 < 26 ** 2)) return 'Pas la place ici.';
    if (!open(compile(c), x, y, r) || !clearOf(c.movers ?? [], g.tick, x, y, r)) return 'Pas la place ici.'; if (g.balls.some((b) => (b.x - x) ** 2 + (b.y - y) ** 2 < (r + (b.r ?? BALL_R) + 1) ** 2)) return 'Une balle est déjà là.';
    return sees(compile(c), g.x, g.y, x, y) ? null : 'Un mur bloque le passage.';
  }
  const a = AREA[id]; if (!a) return 'Cette carte ne se pose pas.'; if (near(a.hole)) return 'Trop près du trou.'; if (g.areas.length >= MOST) return 'Le terrain est déjà couvert de pouvoirs.';
  if (id === 'eclipse') return null;
  if (!dry) return 'Seulement sur la terre ferme.'; if (teesOf(c).some(([X, Y, w, h]) => x > X - a.r && y > Y - a.r && x < X + w + a.r && y < Y + h + a.r)) return 'Trop près de la zone de départ.';
  return id !== 'singularite' && g.balls.concat([g]).some((b) => (b.x - x) ** 2 + (b.y - y) ** 2 < (a.r + (b.r ?? BALL_R)) ** 2) ? 'Trop près d’une balle.' : null;
}
