/**
 * Événements saisonniers. Un événement est un paquet de données : dates, parcours, balles, missions, récompenses, décor.
 * Les dates font foi côté serveur. Un nouvel événement peut être envoyé au serveur (voir README) sans reconstruire le jeu,
 * tant qu'il réutilise les surfaces, habillages et animations déjà connus du moteur.
 */
import { earn } from './titres.ts';
import { apprete } from './couloirs.ts';
import { addCourse, addDecorated, baseId, COURSES, course } from './courses.ts';
import { inPoly, type Course } from './course.ts';
import { surfaceAt } from './physics.ts';
import { distAt, nav } from './ai.ts';
import { BALL, type Ball } from './data.ts';
import type { EventPool, Match } from './match.ts';
import { ACH, AVATARS, grant, setAch, VICTORIES, type Gains, type Profile } from './progress.ts';
import { NOEL } from './events/noel2026.ts';

export interface Reward { ball?: string; avatar?: string; title?: string; victory?: string; coins?: number; gems?: number }
export type EvKey = 'evwin' | 'duowin' | 'hio' | 'evtour' | 'evballs';
export interface EventDef {
  id: string; name: string; intro: string; start: number; end: number;
  /** Part des classiques décorés, part des parcours exclusifs dans un tirage normal. */ mix: [number, number];
  courses: Course[]; balls: Ball[]; avatars: Record<string, [string, string]>;
  victories: typeof VICTORIES; deco: NonNullable<Course['deco']>; music?: 'noel'; flakes?: boolean; tour: string;
  track: { pts: number; r: Reward }[]; missions: { id: string; name: string; key: EvKey; goal: number; r: Reward }[];
}
/** Terrains d'événement tels qu'ils sont écrits, avant préparation. */
export const EVENTS_BRUTS: Course[] = [];
export const EVENTS = new Map<string, EventDef>();
export const EV_AVATARS: Record<string, [string, string]> = {};
export function register(e: EventDef) {
  EVENTS.set(e.id, e); EVENTS_BRUTS.push(...e.courses); e.courses = e.courses.map(apprete); e.courses.forEach(addCourse); addDecorated(e.id, e.deco);
  for (const b of e.balls) BALL.set(b.id, { ...b, st: {}, skin: true });
  if (e.balls.length) ACH['col_' + e.id] = setAch(e.name, `Réunis les ${e.balls.length} balles de l’événement`, e.balls.map((b) => b.id), 1000, 25);
  Object.assign(VICTORIES, e.victories); Object.assign(EV_AVATARS, e.avatars);
}
register(NOEL);
export const BUILTIN = new Set([NOEL.id]);

export const activeEvent = (now: number): EventDef | null => [...EVENTS.values()].find((e) => now >= e.start && now < e.end) ?? null;
export const pastEvents = (now: number): EventDef[] => [...EVENTS.values()].filter((e) => now >= e.end).sort((a, b) => b.end - a.end);
export const ownerOf = (id: string): EventDef | null => [...EVENTS.values()].find((e) => e.courses.some((c) => c.id === baseId(id))) ?? null;
/** Un parcours d'événement est ouvert partout pendant l'événement, puis seulement à l'entraînement. */
export function courseOpen(id: string, now: number, training: boolean): boolean {
  if (COURSES.some((c) => c.id === id)) return true; const e = ownerOf(id); return !!e && e.courses.some((c) => c.id === id) && now >= e.start && (now < e.end || training);
}
export function poolAt(now: number, only: boolean): EventPool | null { const e = activeEvent(now); return e && { id: e.id, courses: e.courses.map((c) => c.id), mix: e.mix, only }; }

// ------------------------------------------------------------ progression d'événement
export const evState = (p: Profile, id: string) => (p.ev[id] ??= { pts: 0, m: {}, got: [] });
/** Points d'un joueur pour un match : uniquement les manches jouées sur les parcours de l'événement. */
export function matchPoints(e: EventDef, m: Match, i: number): number {
  const s = m.slots[i], opp = m.slots.filter((o) => o.team !== s.team), bots = opp.filter((o) => o.bot), k = bots.length ? 0.5 + 0.15 * bots[0].bot!.diff : 1.3; let n = 0, any = false;
  for (const r of m.results) { if (!e.courses.some((c) => c.id === baseId(r.course))) continue; any = true; const o = r.order.find((q) => q.s === i); if (o?.t != null) n += 2 + (m.mode === 'duel' ? 4 * o.pts : o.pts) + (o.shots === 1 ? 5 : 0); }
  return any ? Math.max(1, Math.round((n + (m.winner === s.team ? 4 : 0)) * k)) : 0;
}
export const tourPoints = (place: number, diff: number) => Math.round((place === 1 ? 40 : place === 2 ? 22 : place <= 4 ? 12 : 5) * (0.5 + 0.15 * diff));
export function rewardLabel(r: Reward): string[] {
  const o: string[] = []; if (r.ball) o.push('Balle « ' + BALL.get(r.ball)!.name + ' »'); if (r.avatar) o.push('Avatar'); if (r.title) o.push('Titre secret'); if (r.victory) o.push('Victoire « ' + VICTORIES[r.victory].name + ' »');
  if (r.coins) o.push(r.coins + ' pièces'); if (r.gems) o.push(r.gems + ' diamants'); return o;
}
function give(p: Profile, g: Gains, r: Reward) {
  const add = (l: string[], v?: string) => { if (v && !l.includes(v)) l.push(v); };
  if (r.ball && !p.balls[r.ball]) p.balls[r.ball] = { lvl: 1 };
  add(p.avatars, r.avatar); if (r.title) earn(p, r.title); add(p.victories, r.victory); grant(p, g, { coins: r.coins, gems: r.gems }); g.unlocks.push(...rewardLabel({ ...r, coins: 0, gems: 0 }));
}
/** Ajoute des points et de l'avancée. Tout ce qui est gagné est donné aussitôt : rien ne se perd si l'événement se termine. */
export function advance(e: EventDef, p: Profile, g: Gains, pts: number, k: Partial<Record<EvKey, number>>) {
  const s = evState(p, e.id); s.pts += pts;
  for (const t of e.track) { const id = 't' + t.pts; if (s.pts >= t.pts && !s.got.includes(id)) { s.got.push(id); give(p, g, t.r); } }
  for (const m of e.missions) {
    s.m[m.id] = Math.min(m.goal, m.key === 'evballs' ? e.balls.filter((b) => p.balls[b.id]).length : (s.m[m.id] ?? 0) + (k[m.key] ?? 0));
    if (s.m[m.id] >= m.goal && !s.got.includes(m.id)) { s.got.push(m.id); g.ach.push(m.name); give(p, g, m.r); }
  }
}
export const isEventAvatar = (a: string) => !AVATARS.includes(a);

/** Contrôle un événement reçu par l'administration avant de l'accepter. Renvoie un message d'erreur ou null. */
export function checkEvent(e: EventDef): string | null {
  try {
    if (!/^[a-z0-9]{3,24}$/.test(e.id) || !e.name || !(e.end > e.start)) return 'Identifiant, nom ou dates invalides.';
    if (!Array.isArray(e.mix) || e.mix.length !== 2 || e.mix.some((x) => !(x >= 0)) || e.mix[0] + e.mix[1] > 1) return 'Répartition invalide.';
    if (e.courses.length < 3) return 'Il faut au moins trois parcours.';
    for (const l of [e.courses.map((c) => c.id), e.balls.map((b) => b.id)]) for (const id of l) if (!/^[a-z0-9]{2,24}$/.test(id)) return 'Identifiant invalide : ' + id;
    for (const c of e.courses) {
      if (COURSES.some((o) => o.id === c.id) || (ownerOf(c.id) && ownerOf(c.id)!.id !== e.id)) return 'Parcours déjà existant : ' + c.id;
      if (!inPoly(c.outline, ...c.start) || !inPoly(c.outline, ...c.hole) || surfaceAt(c, ...c.start) === 'water' || surfaceAt(c, ...c.hole) === 'water' || (c.hole2 && (!inPoly(c.outline, ...c.hole2) || surfaceAt(c, ...c.hole2) === 'water'))) return 'Départ ou trou mal placé : ' + c.id;
      if (!(distAt(nav(c), ...c.start) < 3000)) return 'Trou inaccessible : ' + c.id; if (!(c.limit >= 30 && c.limit <= 180)) return 'Temps limite invalide : ' + c.id;
    }
    for (const b of e.balls) if (BALL.has(b.id) && !(EVENTS.get(e.id)?.balls.some((o) => o.id === b.id))) return 'Balle déjà existante : ' + b.id;
    for (const r of [...e.track.map((t) => t.r), ...e.missions.map((m) => m.r)]) if ((r.ball && !e.balls.some((b) => b.id === r.ball)) || (r.avatar && !e.avatars[r.avatar]) || (r.victory && !e.victories[r.victory])) return 'Une récompense désigne un objet absent.';
    if (!e.deco?.props?.length || !e.deco.lights?.length) return 'Décor manquant.';
    return null;
  } catch { return 'Format de l’événement invalide.'; }
}
export { course };
