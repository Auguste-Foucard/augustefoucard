/**
 * Environnements : des habits pour les parcours. Un parcours habillé garde les mêmes murs, les mêmes zones et le même identifiant ;
 * seuls changent les couleurs, la matière des bordures, le décor autour et l'ambiance. Rien ici n'est connu du serveur ni de la physique.
 */
import type { Course } from '../shared/course.ts';

export type BiomeId = 'japon' | 'volcanique' | 'lagon' | 'automne' | 'antique' | 'nuit' | 'enchantee' | 'celeste' | 'arabie';
export type Tile = 'bambou' | 'basalte' | 'corail' | 'rondin' | 'marbre' | 'nuit' | 'mousse' | 'nacre' | 'gres';
export type Mood = 'petales' | 'braises' | 'feuilles' | 'olives' | 'lucioles' | 'etoiles' | 'nuages' | 'flocons' | 'papillons' | 'houle' | 'vertes' | 'sable';
interface Biome { pal: Record<string, string | string[]>; tile: Tile; mood: Mood[] }

export const BIOMES: Record<BiomeId, Biome> = {
  japon: { tile: 'bambou', mood: ['petales'], pal: { bg: '#a9c98a', bg2: '#9cbf7e', g1: '#8fce72', g2: '#81c266', edge: '#b98d4a', edgeTop: '#dcb96e', edgeDark: '#6b4a22', solid: '#9aa39a', solidTop: '#c3cbc0', solidDark: '#5f6a61', liquid: '#5cc0c8', liquid2: '#2f93a8', shallow: '#9be3dc', foam: '#e2fbf4', sand: '#ece5d2', sand2: '#cfc5ab', props: ['cerisier', 'lanterne', 'cerisier', 'galets', 'bambous', 'galets'] } },
  volcanique: { tile: 'basalte', mood: ['braises'], pal: { bg: '#4d3a3c', bg2: '#41302f', g1: '#a3b260', g2: '#96a555', edge: '#5b4d53', edgeTop: '#85747b', edgeDark: '#2b2125', solid: '#5b4d53', solidTop: '#7b6a70', solidDark: '#2f2529', liquid: '#f4702c', liquid2: '#cf3b1a', shallow: '#ffb03c', foam: '#ffe07a', sand: '#cbbab4', sand2: '#a5928b', props: ['cratere', 'darkrock', 'souche', 'coulee', 'darkrock'] } },
  lagon: { tile: 'corail', mood: ['houle'], pal: { bg: '#49c5cf', bg2: '#3fb8c6', g1: '#8bd968', g2: '#7ccc5c', edge: '#f0dcae', edgeTop: '#fff3d3', edgeDark: '#b08a55', solid: '#ef8f76', solidTop: '#ffb9a2', solidDark: '#a94f41', liquid: '#37bfd6', liquid2: '#1b93c2', shallow: '#92ecdf', foam: '#f2fffb', sand: '#fbe7b0', sand2: '#e6c987', props: ['cocotier', 'coraux', 'ilot', 'coraux'] } },
  automne: { tile: 'rondin', mood: ['feuilles'], pal: { bg: '#b8763b', bg2: '#ab6a33', g1: '#b9bf58', g2: '#acb24d', edge: '#7d4e2b', edgeTop: '#a87042', edgeDark: '#472a17', solid: '#7d4e2b', solidTop: '#a86a3c', solidDark: '#472a17', liquid: '#5aa9b5', liquid2: '#37808f', shallow: '#93d0cf', foam: '#e0f4ee', sand: '#eccf90', sand2: '#cfae6a', props: ['erable', 'citrouille', 'erableor', 'tas', 'erable', 'champignon'] } },
  antique: { tile: 'marbre', mood: ['olives'], pal: { bg: '#d9c08c', bg2: '#ceb37c', g1: '#a5c56a', g2: '#99ba5f', edge: '#d8cbb2', edgeTop: '#f3ead7', edgeDark: '#8c7c62', solid: '#cdbfa5', solidTop: '#efe6d2', solidDark: '#857659', liquid: '#4fb3cf', liquid2: '#2f8bb2', shallow: '#9bdde0', foam: '#effcf8', sand: '#f0d59a', sand2: '#d5b36f', props: ['colonne', 'olivier', 'amphore', 'olivier', 'debris'] } },
  nuit: { tile: 'nuit', mood: ['etoiles'], pal: { bg: '#1d2b52', bg2: '#182446', g1: '#4aa384', g2: '#419678', edge: '#3a4c86', edgeTop: '#5f76bd', edgeDark: '#141d3c', solid: '#46589a', solidTop: '#7f95dc', solidDark: '#1b2650', liquid: '#2e6cb8', liquid2: '#1c4688', shallow: '#5fa8de', foam: '#c4e6ff', sand: '#d6c493', sand2: '#b19c69', props: ['lampadaire', 'sapinnuit', 'buissonnuit', 'sapinnuit'] } },
  enchantee: { tile: 'mousse', mood: ['lucioles'], pal: { bg: '#2f5a5b', bg2: '#274d50', g1: '#66bf86', g2: '#59b17a', edge: '#6f5a8c', edgeTop: '#9a80bd', edgeDark: '#35284c', solid: '#6f5a8c', solidTop: '#a78dcc', solidDark: '#38294f', liquid: '#5b8fe0', liquid2: '#4a5fc0', shallow: '#8fd3f0', foam: '#e6e4ff', sand: '#d9c7e0', sand2: '#b7a0c4', props: ['champigeant', 'arbremagique', 'cristal', 'arbremagique', 'fougere'] } },
  celeste: { tile: 'nacre', mood: ['nuages'], pal: { bg: '#86cdf2', bg2: '#97d6f6', g1: '#a0dc74', g2: '#92d067', edge: '#e8e2f4', edgeTop: '#ffffff', edgeDark: '#8d86b8', solid: '#dcd6ee', solidTop: '#ffffff', solidDark: '#8d86b8', liquid: '#58b7ee', liquid2: '#3d93da', shallow: '#a9e6fb', foam: '#ffffff', sand: '#fbe9bd', sand2: '#e5c98a', props: ['nuage', 'ilotvolant', 'nuage', 'nuage'] } },
  arabie: { tile: 'gres', mood: ['sable'], pal: { bg: '#eebb67', bg2: '#e0a655', g1: '#8fce6a', g2: '#82c25d', edge: '#cf9150', edgeTop: '#eebd7a', edgeDark: '#85502a', solid: '#cf9150', solidTop: '#f3cd90', solidDark: '#7d4a26', liquid: '#3fa9dc', liquid2: '#2b8cc4', shallow: '#86d6f0', foam: '#e4f8ff', sand: '#f7dc9c', sand2: '#e2bd72', props: [] } },
};
/** Terrains qui vivent toujours dans les Dunes d'Arabie : la série de terrains10.ts et les anciens terrains de dunes et d'oasis. Les autres peuvent y passer au hasard. */
const DUNES = new Set('a-oasis a-dunes a-palais a-caravanes a-cite a-labyrinthe dunes l-dunes oasis losange canyon delta estuaire coup-de-frein trois-allees grande-roue boomerang cible4 cible8 cible23 cible25 cible26 cible32 cible33'.split(' '));
export const dansLesDunes = (id: string) => DUNES.has(id.replace(/~m$/, ''));
const ALL = Object.keys(BIOMES) as BiomeId[];
const skins = new Map<string, Course>(), worn = new WeakMap<Course, BiomeId>();
export const biomeOf = (c: Course): BiomeId | undefined => worn.get(c);

/** Les environnements qui vont à un parcours : ni les parcours de fête, ni un sol de glace ou de neige sous le soleil. */
export function fits(c: Course): BiomeId[] {
  if (c.deco || c.id.includes('~') && !c.id.endsWith('~m') || c.id[0] === 'x') return [];
  if (dansLesDunes(c.id)) return ['arabie'];
  if (c.theme === 'iles') return ['lagon', 'celeste'];
  if (c.theme === 'neige' || c.grounds?.some((s) => s.s === 'ice' || s.s === 'snow')) return ['nuit', 'celeste', 'enchantee'];
  return ALL.filter((b) => !(b === 'volcanique' && c.theme === 'volcan'));
}
export function skin(c: Course, b?: BiomeId): Course {
  if (!b || !fits(c).includes(b)) return c;
  const k = c.id + '/' + b; let o = skins.get(k);
  if (!o) { const { brick: _b, pal: _p, ...rest } = c; o = { ...rest, theme: c.theme === 'iles' ? 'iles' : 'plage', pal: c.theme === 'iles' ? { ...BIOMES[b].pal, bg2: BIOMES[b].pal.bg, liquid2: BIOMES[b].pal.bg } : BIOMES[b].pal } as Course; skins.set(k, o); worn.set(o, b); }
  return o;
}
/** Musique d'une rencontre : si sa première manche se joue dans les Dunes d'Arabie, l'un des deux morceaux du désert (0 ou 1, une chance sur deux, le même pour tous), jusqu'à la fin. Sinon -1. */
export const airDuDesert = (id: string, premier: BiomeId | undefined) => (premier === 'arabie' ? (hash('air' + id) >>> 5) & 1 : -1);
/** L'habit de naissance d'un parcours, hors de toute rencontre : vignette, entraînement, défi du jour. */
export const natif = (c: Course): Course => (dansLesDunes(c.id) ? skin(c, 'arabie') : c);
export const hash = (s: string) => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x5f356495); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); return (h ^ (h >>> 13)) >>> 0; };
/**
 * L'environnement d'une manche, tiré des parcours et des joueurs de la rencontre : tout le monde voit le même, le ralenti aussi.
 * Deux manches sur trois sont habillées, jamais deux fois pareil ; seuls les terrains des Dunes d'Arabie y restent toujours.
 */
export function pickBiome(seed: string, round: number, courses: Course[]): BiomeId | undefined {
  const used: BiomeId[] = []; let b: BiomeId | undefined;
  for (let i = 0; i <= round && i < courses.length; i++) {
    const l = fits(courses[i]).filter((x) => !used.includes(x)), h = hash(`${seed}/${i}`); b = dansLesDunes(courses[i].id) ? 'arabie' : l.length && h % 3 ? l[(h >>> 8) % l.length] : undefined; if (b) used.push(b);
  }
  return b;
}
