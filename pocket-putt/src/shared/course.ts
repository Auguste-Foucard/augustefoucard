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
export type Portal = { a: V; b: V; r?: number; twoWay?: boolean; /** oriente la sortie */ out?: V };
/** Catapulte : la balle qui passe sur la plaque `a` s'envole par-dessus tout et retombe toujours en `b`, en gardant une partie de son élan. */
export type Pad = { a: V; b: V; r?: number };
export type Mover = { look?: MoverLook } & (
  | { k: 'slide'; a: V; b: V; r: number; move: V; period: number; phase?: number }
  | { k: 'spin'; c: V; len: number; r: number; arms: number; period: number; phase?: number }
  | { k: 'gate'; a: V; b: V; r: number; period: number; open: number; phase?: number });

export interface Course {
  id: string; name: string; theme: Theme; diff: 1 | 2 | 3 | 4 | 5; tip: string;
  /** Temps limite en secondes. */
  limit: number;
  outline: V[]; edge?: Mat; /** grand terrain : dimensions propres, multiples de 60 ; la caméra suit la balle */ size?: V;
  /** grand terrain : chemin principal, que la caméra regarde devant la balle */ guide?: V[];
  start: V; hole: V; /** zone de départ [x, y, largeur, hauteur], où le centre de la balle peut être posé (voir tee.ts) */ tee?: [number, number, number, number]; /** second trou et seconde zone de départ, au choix du joueur */ hole2?: V; tee2?: [number, number, number, number]; /** départage : pas de trou, une cible dont voici le centre */ target?: V;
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

/** Version miroir (utilisée par le défi quotidien un jour sur deux). */
export function mirror(c: Course): Course {
  const W = sizeOf(c)[0], v = (p: V): V => [W - p[0], p[1]];
  const d = (p: V): V => [-p[0], p[1]];
  const sh = <T extends Shape>(s: T): T => ('rect' in s ? { ...s, rect: [W - s.rect[0] - s.rect[2], s.rect[1], s.rect[2], s.rect[3]] }
    : 'circle' in s ? { ...s, circle: [W - s.circle[0], s.circle[1], s.circle[2]] } : { ...s, poly: (s as { poly: V[] }).poly.map(v) }) as T;
  const z = (r: [number, number, number, number]): [number, number, number, number] => [W - r[0] - r[2], r[1], r[2], r[3]];
  return {
    ...c, ...(c.guide ? { guide: c.guide.map(v) } : {}), id: c.id + '~m', name: c.name + ' (miroir)', outline: c.outline.map(v), start: v(c.start), hole: v(c.hole), ...(c.tee ? { tee: z(c.tee) } : {}), ...(c.tee2 ? { tee2: z(c.tee2) } : {}), ...(c.hole2 ? { hole2: v(c.hole2) } : {}),
    grounds: c.grounds?.map(sh), forces: c.forces?.map((f) => ({ ...sh(f), dir: d(f.dir) })),
    solids: c.solids?.map((s) => ({ ...s, p: s.p.map(v) })), bars: c.bars?.map((b) => ({ ...b, a: v(b.a), b: v(b.b) })),
    bumps: c.bumps?.map((b) => ({ ...b, x: W - b.x })),
    pads: c.pads?.map((p) => ({ ...p, a: v(p.a), b: v(p.b) })),
    portals: c.portals?.map((p) => ({ ...p, a: v(p.a), b: v(p.b), out: p.out && d(p.out) })),
    movers: c.movers?.map((m) => m.k === 'spin' ? { ...m, c: v(m.c), period: -m.period, phase: -(m.phase ?? 0) + (m.arms % 2 ? 0.5 : 0) }
      : m.k === 'slide' ? { ...m, a: v(m.a), b: v(m.b), move: d(m.move) } : { ...m, a: v(m.a), b: v(m.b) }),
  };
}
