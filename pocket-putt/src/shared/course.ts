/** Format des parcours : uniquement des données. Le moteur, le rendu et les bots lisent tous ce même format. */
export const W = 360;
export const H = 600;
/** Largeur et hauteur d'un parcours : les grands terrains déclarent les leurs, multiples de 60. */
export const sizeOf = (c: Course): V => c.size ?? [W, H];
export type V = [number, number];
/** `rail` : paroi lisse qui guide la balle au lieu de la renvoyer, pour les murs courbes. `spring` : bumper qui relance même une balle lente. */
export type Mat = 'wood' | 'rubber' | 'stone' | 'candy' | 'rail' | 'spring';
export type Surface = 'grass' | 'sand' | 'ice' | 'mud' | 'snow' | 'tape' | 'water';
export type Theme = 'jardin' | 'plage' | 'foret' | 'desert' | 'montagne' | 'neige' | 'iles' | 'chateau' | 'volcan' | 'usine';
export type Shape = { rect: [number, number, number, number] } | { circle: [number, number, number] } | { poly: V[] };

/** Surface au sol. La dernière déclarée l'emporte : un « grass » posé sur de l'eau fait un pont. */
export type Ground = Shape & { s: Surface; /** habillage uniquement */ look?: 'planks' };
/** Force : pente, ventilateur, accélérateur ou tapis. `dir` est normalisé, `f` en u/s² (ou u/s pour un tapis). */
export type Force = Shape & { k: 'slope' | 'wind' | 'boost' | 'belt'; dir: V; f: number; /** période et durée active, en s */ pulse?: [number, number] };
/** Habillages : purement visuels, ils ne changent jamais la physique. */
export type SolidLook = 'gift' | 'house' | 'stall';
export type BumpLook = 'gift' | 'xtree' | 'ornament' | 'snowman';
export type MoverLook = 'snowball' | 'gift' | 'candy' | 'garland';
export type Solid = { p: V[]; m?: Mat; look?: SolidLook };
/** Barrière : segment épais. */
export type Bar = { a: V; b: V; r?: number; m?: Mat };
export type Bump = { x: number; y: number; r: number; m?: Mat; look?: BumpLook };
export type Portal = { a: V; b: V; r?: number; twoWay?: boolean; };
/** Catapulte : la balle qui passe sur la plaque `a` s'envole par-dessus tout et retombe toujours en `b`, en gardant une partie de son élan. */
export type Pad = { a: V; b: V; r?: number };
export type Mover = { look?: MoverLook } & (
  | { k: 'slide'; a: V; b: V; r: number; move: V; period: number; phase?: number }
  | { k: 'spin'; c: V; len: number; r: number; arms: number; period: number; phase?: number }
  | { k: 'gate'; a: V; b: V; r: number; period: number; open: number; phase?: number });

/** Rayon de la cible du tie-break, tel qu'il est dessiné. */ export const TARGET_R = 102;
export interface Course {
  id: string; name: string; theme: Theme; diff: 1 | 2 | 3 | 4 | 5; tip: string;
  /** Temps limite en secondes. */
  limit: number;
  outline: V[]; edge?: Mat; /** grand terrain : dimensions propres, multiples de 60, ramenées au format de l'écran par serrer() */ size?: V;
  start: V; hole: V; /** zone de départ [x, y, largeur, hauteur], où le centre de la balle peut être posé (voir tee.ts) */ tee?: [number, number, number, number]; /** second trou et seconde zone de départ, au choix du joueur */ hole2?: V; tee2?: [number, number, number, number]; /** départage : pas de trou, une cible dont voici le centre */ target?: V; /** terrain de tie-break */ tie?: boolean;
  grounds?: Ground[]; forces?: Force[]; solids?: Solid[]; bars?: Bar[]; bumps?: Bump[];
  portals?: Portal[]; movers?: Mover[]; pads?: Pad[]; /** gardé, mais plus tiré au sort */ rest?: boolean; /** retiré du jeu : plus jouable, seuls son nom et ses records restent */ old?: boolean;
  /** Murs en brique rouge : visuel seulement. */
  brick?: boolean;
  /** Couleurs et décor propres à ce parcours (complètent celles du thème). */
  pal?: Record<string, string | string[]>;
  /** Décor d'événement posé autour d'un parcours classique : visuel seulement. */
  deco?: { props: string[]; lights: string[]; dust?: string };
}

export function inShape(s: Shape, x: number, y: number): boolean {
  if ('rect' in s) { const r = s.rect; return x >= r[0] && y >= r[1] && x <= r[0] + r[2] && y <= r[1] + r[3]; }
  if ('circle' in s) { const c = s.circle, dx = x - c[0], dy = y - c[1]; return dx * dx + dy * dy <= c[2] * c[2]; }
  return inPoly(s.poly, x, y);
}
export function inPoly(p: V[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], b = p[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

/** Format commun : tout parcours tient dans cette boîte, celle des parcours standards. La balle, le trou et les distances ont donc la même taille à l'écran partout. */
export const ROOM: V = [312, 552];
/** Zones de départ redessinées après mise au format : assez grandes pour y choisir sa place, même à six. */
const TEE: Record<string, [number, number, number, number]> = {};
/**
 * Ramène un grand terrain au format commun. Seul son dessin change : la balle, le trou, la force et la physique restent ceux de tous les parcours.
 * Largeur et hauteur se règlent séparément, pour garder les couloirs aussi larges que possible ; les cercles du sol deviennent alors des ovales.
 */
export function serrer(c: Course): Course {
  const X = c.outline.map((p) => p[0]), Y = c.outline.map((p) => p[1]), x0 = Math.min(...X), y0 = Math.min(...Y), bw = Math.max(...X) - x0, bh = Math.max(...Y) - y0; if (bw <= 320 && bh <= 560) return c;
  const kx = Math.min(1, ROOM[0] / bw), ky = Math.min(1, ROOM[1] / bh), k = Math.sqrt(kx * ky), ox = 24 + (ROOM[0] - bw * kx) / 2, oy = 24 + (ROOM[1] - bh * ky) / 2, n = (q: number) => Math.round(q * 10) / 10;
  const v = (p: V): V => [n((p[0] - x0) * kx + ox), n((p[1] - y0) * ky + oy)], d = (p: V): V => [n(p[0] * kx), n(p[1] * ky)], z = (r: [number, number, number, number]): [number, number, number, number] => [...v([r[0], r[1]]), n(r[2] * kx), n(r[3] * ky)];
  const sh = <T extends Shape>(s: T): T => { if ('rect' in s) return { ...s, rect: z(s.rect) }; if ('poly' in s) return { ...s, poly: s.poly.map(v) }; const { circle: [x, y, r], ...o } = s as { circle: [number, number, number] }; return { ...o, poly: Array.from({ length: 28 }, (_, i) => v([x + r * Math.cos((i * Math.PI) / 14), y + r * Math.sin((i * Math.PI) / 14)])) } as unknown as T; };
  const r = (q: number) => Math.max(4, n(q * k)), dir = (p: V): V => { const a = p[0] * kx, b = p[1] * ky, l = Math.sqrt(a * a + b * b); return [a / l, b / l]; };
  return { ...c, ...(c.size ? { size: [W, H] as V } : {}), outline: c.outline.map(v), start: v(c.start).map(Math.round) as V, hole: v(c.hole), ...(c.target ? { target: v(c.target) } : {}), ...(c.tee ? { tee: TEE[c.id] ?? z(c.tee) } : {}), ...(c.tee2 ? { tee2: z(c.tee2) } : {}), ...(c.hole2 ? { hole2: v(c.hole2) } : {}),
    grounds: c.grounds?.map(sh), forces: c.forces?.map((f) => ({ ...sh(f), dir: dir(f.dir) })), solids: c.solids?.map((s) => ({ ...s, p: s.p.map(v) })), bars: c.bars?.map((b) => ({ ...b, a: v(b.a), b: v(b.b), r: r(b.r ?? 5) })), bumps: c.bumps?.map((b) => { const [x, y] = v([b.x, b.y]); return { ...b, x, y, r: Math.max(Math.min(b.r, 10), n(b.r * k)) }; }),
    pads: c.pads?.map((p) => ({ ...p, a: v(p.a), b: v(p.b) })), portals: c.portals?.map((p) => ({ ...p, a: v(p.a), b: v(p.b), r: Math.max(12, n((p.r ?? 13) * k)) })),
    movers: c.movers?.map((m) => (m.k === 'spin' ? { ...m, c: v(m.c), len: n(m.len * k), r: r(m.r) } : m.k === 'slide' ? { ...m, a: v(m.a), b: v(m.b), move: d(m.move), r: r(m.r) } : { ...m, a: v(m.a), b: v(m.b), r: r(m.r) })) };
}

/** Version miroir (utilisée par le défi quotidien un jour sur deux). */
export function mirror(c: Course): Course {
  const W = sizeOf(c)[0], v = (p: V): V => [W - p[0], p[1]];
  const d = (p: V): V => [-p[0], p[1]];
  const sh = <T extends Shape>(s: T): T => ('rect' in s ? { ...s, rect: [W - s.rect[0] - s.rect[2], s.rect[1], s.rect[2], s.rect[3]] }
    : 'circle' in s ? { ...s, circle: [W - s.circle[0], s.circle[1], s.circle[2]] } : { ...s, poly: (s as { poly: V[] }).poly.map(v) }) as T;
  const z = (r: [number, number, number, number]): [number, number, number, number] => [W - r[0] - r[2], r[1], r[2], r[3]];
  return {
    ...c, id: c.id + '~m', name: c.name + ' (miroir)', outline: c.outline.map(v), start: v(c.start), hole: v(c.hole), ...(c.tee ? { tee: z(c.tee) } : {}), ...(c.tee2 ? { tee2: z(c.tee2) } : {}), ...(c.hole2 ? { hole2: v(c.hole2) } : {}),
    grounds: c.grounds?.map(sh), forces: c.forces?.map((f) => ({ ...sh(f), dir: d(f.dir) })),
    solids: c.solids?.map((s) => ({ ...s, p: s.p.map(v) })), bars: c.bars?.map((b) => ({ ...b, a: v(b.a), b: v(b.b) })),
    bumps: c.bumps?.map((b) => ({ ...b, x: W - b.x })),
    pads: c.pads?.map((p) => ({ ...p, a: v(p.a), b: v(p.b) })),
    portals: c.portals?.map((p) => ({ ...p, a: v(p.a), b: v(p.b) })),
    movers: c.movers?.map((m) => m.k === 'spin' ? { ...m, c: v(m.c), period: -m.period, phase: -(m.phase ?? 0) + (m.arms % 2 ? 0.5 : 0) }
      : m.k === 'slide' ? { ...m, a: v(m.a), b: v(m.b), move: d(m.move) } : { ...m, a: v(m.a), b: v(m.b) }),
  };
}
