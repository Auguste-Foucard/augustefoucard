/**
 * Cadeaux de fête : un par compte, entre deux dates fixes (heure de Paris). Le serveur seul décide de la date et de la remise ; l'appareil ne fait que montrer.
 * Le coffre rejoint la réserve du joueur et s'ouvre comme les autres, avec ses chances habituelles.
 */
import { CHESTS, type Profile } from './progress.ts';
export interface Fete { id: string; /** du premier instant inclus au dernier exclu */ start: number; end: number; coins: number; gems: number; chest: number; title: string }
export const NOUVEL_AN: Fete = { id: 'an2027', start: Date.parse('2027-01-01T00:00:00+01:00'), end: Date.parse('2027-01-08T00:00:00+01:00'), coins: 2027, gems: 100, chest: CHESTS.length - 1, title: 'Survivant de 2026' };
export const feteTaken = (p: Profile, f = NOUVEL_AN) => !!p.fetes?.includes(f.id);
export const feteOpen = (p: Profile, now: number, f = NOUVEL_AN) => now >= f.start && now < f.end && !feteTaken(p, f);
/** Remet le cadeau, ou dit pourquoi non. */
export function takeFete(p: Profile, now: number, f = NOUVEL_AN): string | null {
  if (now < f.start) return 'Ce cadeau n’est pas encore disponible.'; if (feteTaken(p, f)) return 'Tu as déjà récupéré ce cadeau.'; if (now >= f.end) return 'Ce cadeau n’est plus disponible.';
  (p.fetes ??= []).push(f.id); p.coins += f.coins; p.gems += f.gems; p.chests.push(f.chest); if (!p.titles.includes(f.title)) p.titles.push(f.title); return null;
}
