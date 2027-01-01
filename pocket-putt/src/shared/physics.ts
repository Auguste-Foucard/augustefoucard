/**
 * Physique déterministe, partagée par le client, le serveur et les bots.
 *
 * Règles à respecter pour que tous les appareils calculent EXACTEMENT la même trajectoire :
 *  - pas fixe (120 Hz), aucun lien avec le framerate ;
 *  - uniquement + - * / et Math.sqrt/floor/abs/min/max (identiques sur tous les moteurs JS).
 *    Math.sin, Math.cos, Math.pow ou Math.hypot sont interdits ici.
 *  - une seule balle est frappée à la fois (tour par tour) ; celles qu'elle percute font partie du même calcul,
 *    donc un tir est entièrement calculable au départ, à partir de la position des balles posées.
 */
import { inPoly, inShape, sizeOf, type Course, type Force, type Mover, type Shape, type Surface } from './course.ts';

export const HZ = 120;
export const DT = 1 / HZ;
export const BALL_R = 7;
export const HOLE_R = 12;
export const MAX_TICKS = HZ * 12;
export const WATER_TICKS = 150;
/** Une balle encore entraînée par une zone à flèches a droit à ce temps en plus : elle ne s'arrête jamais dedans. */
const EXTRA = HZ * 12;
const CELL = 30;
const VCAP = 3200;

/**
 * Freinage : `a` constant, `k` proportionnel à la vitesse. Sur la pelouse, c'est surtout `k` qui compte : la balle glisse, garde son élan et s'éteint en douceur.
 * `speedOf` est calée sur ces valeurs : si elles changent, il faut la recaler pour garder les mêmes distances.
 * `tape` (scotch) retient presque tout, mais un tir y reste toujours possible : la balle avance d'une cinquantaine d'unités au moins.
 */
export const FRICTION: Record<Exclude<Surface, 'water'>, { a: number; k: number }> = {
  grass: { a: 21, k: 1.12 }, sand: { a: 330, k: 4.6 }, ice: { a: 9, k: 0.22 }, mud: { a: 105, k: 3 }, snow: { a: 200, k: 3.4 }, tape: { a: 500, k: 8 },
};
/** Sur l'eau : une balle qui flotte ralentit vite ; repartie de l'eau, elle roule comme sur la pelouse jusqu'à la terre ferme. */
const AFLOAT = { a: 110, k: 2.3 };
/** Répulsion : portée de l'onde, puis du champ qui reste autour de la balle. */
export const WAVE_R = 88, FIELD_R = 50;
/**
 * Élan : une balle rapide perd moins de vitesse en roulant. Sous GLIDE[0] (environ 40 % de force) le freinage est celui d'avant, les petits tirs gardent donc leur contrôle ;
 * il baisse ensuite peu à peu, jusqu'à GLIDE[2] de moins au-dessus de GLIDE[1].
 */
const GLIDE = [300, 900, 0.2];
export const drag = (k: number, v: number) => (v <= GLIDE[0] ? k : k * (1 - GLIDE[2] * Math.min(1, (v - GLIDE[0]) / (GLIDE[1] - GLIDE[0]))));
/** Rebond : gain sur une touche légère, perte par unité de vitesse d'impact. */
export const SOFT = 0.045, HARD = 0.00006;
/** Part de vitesse gardée le long d'un mur : la balle y glisse au lieu d'accrocher. */
const SKIM = 0.997;
export const BOUNCE = { wood: 0.88, rubber: 1.14, stone: 0.74, candy: 0.93, rail: 0.84, spring: 1 };
/**
 * Ressort rond : il renvoie plus vite que la balle n'est arrivée (`gain`), et jamais moins que `kick`, même touché du bout des doigts.
 * `fade` et `use` : ce que l'élan minimum et le gain perdent à chaque touche suivante. La série s'éteint donc toujours.
 */
export const RESSORT = { kick: 620, fade: 38, gain: 1.2, use: 0.035, low: 0.85 };
/** Catapulte : rayon de la plaque, vitesse horizontale du vol (u/s) et part d'élan gardée à l'arrivée. */
export const PAD_R = 17; const FLY = 400, KEEP = 0.55;
export const flight = (p: { a: readonly number[]; b: readonly number[] }) => { const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1]; return Math.max(48, Math.round((Math.sqrt(dx * dx + dy * dy) / FLY) * HZ)); };

/** Caractéristiques effectives d'une balle pendant une manche. */
export interface Params { vmax: number; brake: number; bounce: number; resist: number; capture: number; grip: number; aim: number; /** Précision : pourcentage de force jusqu'auquel la balle part exactement où l'on vise ; absent = tir toujours exact */ sure?: number; /** Confusion : demi-angle ajouté à tous les tirs (rad) */ wob?: number;
  /** Atouts passifs de la balle, en part de 1 ; absents = aucun effet. `keep` : vitesse gardée au rebond ; `firm` : poussée adverse absorbée au repos ; `dyn` : accélérateurs ; `near` : trou plus accueillant sur un petit tir ; `port` : élan à la sortie d'un portail ; `soft` : recul absorbé quand elle percute, et choc des obstacles mobiles ; `flex` : dispersion en moins au-delà de la Précision */
  keep?: number; firm?: number; dyn?: number; near?: number; port?: number; soft?: number; flex?: number }
/**
 * Vitesse de départ (u/s) d'un tir à `n` % de force. Sur l'herbe, la distance suit à peu près la puissance 1,7 du pourcentage : 10 % effleure la balle, 30 % se dose sans crainte,
 * 60 % couvre une bonne distance, et la pleine puissance arrive entre 100 et 130 %. Un même pourcentage donne le même tir avec toutes les balles : la Force ne fixe que le maximum.
 * C'est la seule conversion du jeu : la physique reçoit une vitesse et ne l'amplifie plus.
 */
export const speedOf = (n: number) => 1.09 * n * (3.562 + 0.10462 * n - 0.0003745 * n * n);
/** L'inverse : le pourcentage qui correspond à une vitesse. */
export function forceOf(v: number): number { let lo = 0, hi = 150; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (speedOf(m) < v) lo = m; else hi = m; } return hi; }
/** Demi-angle maximal (rad) `e` points de force au-dessus de la Précision : nul au seuil, puis de plus en plus ouvert, sans marche. */
export const fan = (e: number) => (e <= 0 ? 0 : (Math.min(14, e * (0.04 + 0.004 * e)) * Math.PI) / 180);
/** Demi-angle de la zone de tir pour une puissance p (0 à 1). Jusqu'à sa Précision, un joueur tire exactement où il vise ; la vitesse, elle, n'en dépend jamais. */
export const spread = (P: Params, p: number) => (P.sure === undefined ? 0 : fan(forceOf(p * P.vmax) - P.sure) * (1 - (P.flex ?? 0)) + (P.wob ?? 0));
/** Sous Confusion : la Précision fond, et même le tir le plus doux n'est plus exact. La vitesse de la balle, elle, ne change pas. */
export const dazed = (P: Params): Params => ({ ...P, sure: (P.sure ?? 0) * 0.55, wob: 0.075 });
/** Composante d'un tir : au 1/64, valeur exacte en binaire. Un tout petit tir garde ainsi sa direction, identique partout. */
export const grain = (v: number) => Math.trunc(v * 64) / 64;
export const MODS = { boost: 1, protect: 2, bounce: 4, assist: 8, shield: 16, oil: 64, repel: 128, float: 256, kill: 512, ghost: 1024, heavy: 2048,
  soft: 4096, feather: 8192, thaw: 16384, terrain: 32768, micro: 65536, spinL: 1 << 17, spinR: 1 << 18, mini: 1 << 19, magnet: 1 << 20, big: 1 << 21, tide: 1 << 22, swap: 1 << 23 } as const;
/** Effet latéral : les deux sens possibles. */ export const SPIN = MODS.spinL | MODS.spinR;
/** Réglages des cartes : tout ce qui s'équilibre est ici, et les descriptions montrées aux joueurs les reprennent. */
export const TUNE = {
  /** Amortisseur : part de rebond gardée contre un mur */ soft: 0.6,
  /** Poids plume : freinage ajouté, et masse */ feather: { a: 42, k: 1.55, im: 1.7 },
  /** Tout-terrain : part du ralentissement gardée */ terrain: 0.5,
  /** Effet latéral : rayon de la courbe */ spin: 820,
  /** Miniature, Colosse : rayon de la balle, et inverse de la masse */ mini: { r: 4.5, im: 1.6 }, big: { r: 10.5, im: 0.45 },
  /** Aimant : portée depuis le bord de la balle, attirance la plus faible et la plus forte */ magnet: { far: 36, lo: 40, hi: 200 },
  /** Frein à main : durée (ticks) et part de vitesse gardée */ brake: { n: 18, keep: 0.3 },
  /** Saut : durée (ticks), et prolongation s'il reste un obstacle dessous */ hop: { n: 46, more: 40 }, /** petit obstacle : longueur d'une barre, rayon d'un plot */ low: { bar: 96, bump: 22 },
  /** Rafale : vitesse ajoutée sur le côté */ gust: 85, /** Boomerang : part de vitesse gardée */ back: 0.75, /** Surcharge : part de la vitesse maximale ajoutée */ over: 0.36,
  /** Miroir : part du choc encaissée, part renvoyée */ mirror: { take: 0.45, give: 0.55 },
  /** Raz-de-marée : portée, élan au bord et au centre */ tide: { r: 130, lo: 130, hi: 330 },
  /** Piège collant, Verglas, Singularité, Éclipse : rayons */ glue: { r: 24, a: 620, k: 10 }, frost: 34, sing: { r: 92, lo: 70, hi: 520, n: 264 }, calm: 78,
} as const;
/** Ce qui se déclenche pendant que la balle roule : tick, effet, sens (-1 gauche, 1 droite). */
export type ActKind = 'frein' | 'saut' | 'rafale' | 'boomerang' | 'surcharge';
export type Act = [t: number, k: ActKind, v?: number];
/** Zone posée sur le terrain par une carte. `n` : tirs restants avant qu'elle disparaisse. */
export interface Area { id: number; k: 'verglas' | 'piege' | 'singularite' | 'eclipse'; x: number; y: number; r: number; /** joueur qui l'a posée */ s: number; /** tirs restants */ n: number; /** tours de table restants */ l?: number }
const within = (z: Area, x: number, y: number) => (x - z.x) * (x - z.x) + (y - z.y) * (y - z.y) < z.r * z.r;
/** Sous une Éclipse, les surfaces spéciales sont neutres. */
const calm = (zs: readonly Area[], x: number, y: number) => { for (const z of zs) if (z.k === 'eclipse' && within(z, x, y)) return true; return false; };
/** Sol réel sous ce point, zones posées comprises. L'eau et le vide restent toujours ce qu'ils sont. */
export function soil(c: Course, zs: readonly Area[], x: number, y: number): Surface {
  const s = surfaceAt(c, x, y); if (!zs.length || s === 'water') return s; if (calm(zs, x, y)) return 'grass';
  for (const z of zs) if (z.k === 'verglas' && within(z, x, y)) return 'ice'; return s;
}
/** dx, dy : multiples de 1/64, norme ≤ 1000 (= pleine puissance). */
export interface Shot { tick: number; dx: number; dy: number; mods: number; anchor?: number; /** cartes jouées pendant que la balle roule, dans l'ordre */ acts?: Act[] }
export type EvKind = 'wall' | 'rubber' | 'stone' | 'candy' | 'spring' | 'leap' | 'land' | 'mover' | 'sand' | 'mud' | 'snow' | 'ice' | 'tape' | 'splash' | 'boost' | 'portal' | 'lip' | 'hole' | 'anchor' | 'hit' | 'float' | 'wave' | 'repel' | 'kill' | 'back' | 'frein' | 'saut' | 'rafale' | 'boomerang' | 'surcharge' | 'piege' | 'miroir' | 'contre' | 'garde' | 'tide' | 'attire' | 'swap';
export interface SimEvent { k: EvKind; t: number; x: number; y: number; v: number; /** balle concernée, si ce n'est pas celle du tireur */ b?: number }
export interface SimResult {
  x: number; y: number; /** tick où tout est immobile */ end: number; /** tick où la balle du tireur s'arrête ou entre */ at: number;
  holed: boolean; water: boolean; bounces: number; stopped: boolean;
  /** plus petite distance au trou pendant le tir : information pure, sans effet sur la trajectoire */ miss: number;
  path: number[]; events: SimEvent[]; /** la balle du tireur, arrêtée puis reprise par un obstacle, roule encore */ vx?: number; vy?: number;
  /** ce que deviennent les autres balles */ others: OtherRes[]; /** pièges déclenchés pendant ce tir (numéros) */ used?: number[];
}

interface Cap { ax: number; ay: number; bx: number; by: number; r: number; e: number; k: EvKind; /** petit obstacle : un Saut passe par-dessus */ low?: boolean }
export interface Compiled { c: Course; /** dimensions, et nombre de cases */ w: number; h: number; gx: number; gy: number; caps: Cap[]; grid: Int16Array[]; /** zones à flèches présentes dans chaque case */ flows: Force[][]; /** un trou, parfois deux */ holes: [number, number][]; /** sorties des zones à flèches, calculées au premier blocage */ out?: Float64Array }

const cache = new WeakMap<Course, Compiled>();
export function compile(c: Course): Compiled {
  const hit = cache.get(c);
  if (hit) return hit;
  const caps: Cap[] = [], [W, H] = sizeOf(c), GX = Math.ceil(W / CELL), GY = Math.ceil(H / CELL);
  const add = (a: readonly number[], b: readonly number[], r: number, m: keyof typeof BOUNCE, low = false) =>
    caps.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], r, e: BOUNCE[m], k: m === 'wood' || m === 'rail' ? 'wall' : m, ...(low ? { low } : {}) });
  c.outline.forEach((p, i) => add(p, c.outline[(i + 1) % c.outline.length], 0, c.edge ?? 'wood'));
  c.solids?.forEach((s) => s.p.forEach((p, i) => add(p, s.p[(i + 1) % s.p.length], 0, s.m ?? 'wood')));
  c.bars?.forEach((b) => add(b.a, b.b, b.r ?? 5, b.m ?? 'wood', (b.a[0] - b.b[0]) ** 2 + (b.a[1] - b.b[1]) ** 2 <= TUNE.low.bar ** 2));
  c.bumps?.forEach((b) => add([b.x, b.y], [b.x, b.y], b.r, b.m === 'rubber' ? 'spring' : b.m ?? 'wood', b.r <= TUNE.low.bump));
  const grid: Int16Array[] = [];
  for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
    const cx = (gx + 0.5) * CELL, cy = (gy + 0.5) * CELL, l: number[] = [];
    caps.forEach((k, i) => { if (Math.sqrt(segDist2(cx, cy, k)) < k.r + BALL_R + CELL * 0.71 + 5) l.push(i); });
    grid.push(Int16Array.from(l));
  }
  const flows: Force[][] = [], ext = (s: Shape) => ('rect' in s ? [s.rect[0], s.rect[1], s.rect[0] + s.rect[2], s.rect[1] + s.rect[3]] : 'circle' in s ? [s.circle[0] - s.circle[2], s.circle[1] - s.circle[2], s.circle[0] + s.circle[2], s.circle[1] + s.circle[2]] : [Math.min(...s.poly.map((p) => p[0])), Math.min(...s.poly.map((p) => p[1])), Math.max(...s.poly.map((p) => p[0])), Math.max(...s.poly.map((p) => p[1]))]);
  const L = (c.forces ?? []).map((f) => [f, ext(f)] as const); for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) flows.push(L.filter(([, e]) => e[0] <= (gx + 1) * CELL + 1 && e[2] >= gx * CELL - 1 && e[1] <= (gy + 1) * CELL + 1 && e[3] >= gy * CELL - 1).map(([f]) => f));
  const out = { c, w: W, h: H, gx: GX, gy: GY, caps, grid, flows, holes: c.hole2 ? [c.hole, c.hole2] : [c.hole] };
  cache.set(c, out);
  return out;
}
export function segDist2(x: number, y: number, s: { ax: number; ay: number; bx: number; by: number }): number {
  const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey;
  let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0;
  u = u < 0 ? 0 : u > 1 ? 1 : u;
  const dx = x - s.ax - ex * u, dy = y - s.ay - ey * u;
  return dx * dx + dy * dy;
}

/** sin(2π·u), polynomial et déterministe (erreur < 1e-6). */
export function sinT(u: number): number {
  u -= Math.floor(u);
  let s = 1;
  if (u >= 0.5) { u -= 0.5; s = -1; }
  if (u > 0.25) u = 0.5 - u;
  const x = u * 6.283185307179586, y = x * x;
  return s * x * (1 + y * (-1 / 6 + y * (1 / 120 + y * (-1 / 5040 + y * (1 / 362880 - y / 39916800)))));
}

export interface MCap { ax: number; ay: number; bx: number; by: number; r: number }
/** Position des obstacles mobiles à un instant donné (en ticks, éventuellement fractionnaire pour le rendu). */
export function moverCaps(m: Mover, tick: number): MCap[] {
  const s = tick * DT;
  if (m.k === 'spin') {
    const out: MCap[] = [], base = s / m.period + (m.phase ?? 0);
    for (let i = 0; i < m.arms; i++) {
      const u = base + i / m.arms, cx = sinT(u + 0.25) * m.len, cy = sinT(u) * m.len;
      out.push({ ax: m.c[0], ay: m.c[1], bx: m.c[0] + cx, by: m.c[1] + cy, r: m.r });
    }
    return out;
  }
  if (m.k === 'gate') return gateOpen(m, tick) ? [{ ax: m.a[0], ay: m.a[1], bx: m.a[0], by: m.a[1], r: m.r }, { ax: m.b[0], ay: m.b[1], bx: m.b[0], by: m.b[1], r: m.r }] : [{ ax: m.a[0], ay: m.a[1], bx: m.b[0], by: m.b[1], r: m.r }]; // ouverte, il reste ses deux poteaux
  let u = s / m.period + (m.phase ?? 0);
  u -= Math.floor(u);
  const t = u < 0.5 ? 2 * u : 2 - 2 * u, q = t * t * (3 - 2 * t), ox = m.move[0] * q, oy = m.move[1] * q;
  return [{ ax: m.a[0] + ox, ay: m.a[1] + oy, bx: m.b[0] + ox, by: m.b[1] + oy, r: m.r }];
}
export function gateOpen(m: Extract<Mover, { k: 'gate' }>, tick: number): boolean {
  const u = (tick * DT) / m.period + (m.phase ?? 0);
  return (u - Math.floor(u)) * m.period < m.open;
}
export function pulseOn(p: [number, number] | undefined, tick: number): boolean {
  if (!p) return true;
  const u = (tick * DT) / p[0];
  return (u - Math.floor(u)) * p[0] < p[1];
}
/** Zone à flèches sous ce point, s'il y en a une. Une balle n'y est jamais au repos. */
export function flowAt(c: Course, x: number, y: number): Force | null { if (c.forces) for (const f of flowsAt(compile(c), x, y)) if (inShape(f, x, y)) return f; return null; }
const flowsAt = (cc: Compiled, x: number, y: number) => cc.flows[(y < 0 ? 0 : y >= cc.h ? cc.gy - 1 : Math.floor(y / CELL)) * cc.gx + (x < 0 ? 0 : x >= cc.w ? cc.gx - 1 : Math.floor(x / CELL))];
/** Vitesse d'entraînement d'un courant (u/s), dans le sens des flèches : il y amène toute balle lente. */
const drift = (f: Force) => (f.k === 'belt' ? 80 + 1.35 * f.f : 175);
/** Puissance des flèches : multiplie la poussée écrite dans chaque terrain. */
const GUST = 1.45;
/** Un courant prend la balle progressivement : pleine force au bout de ces quelques ticks (1/12 s), jamais d'à-coup à l'entrée. */
const EASE = 10;
const E = 6;
/**
 * Sorties des zones à flèches : coût pour quitter la zone depuis chaque case, en contournant murs et obstacles fixes.
 * Ne sert qu'à une balle coincée contre un obstacle ; de préférence vers l'aval, et jamais vers l'eau s'il existe une autre issue.
 */
function exits(cc: Compiled): Float64Array {
  if (cc.out) return cc.out; const c = cc.c, EX = cc.w / E, EY = cc.h / E, d = new Float64Array(EX * EY).fill(1e9), kind = new Uint8Array(EX * EY), q: number[] = [];
  for (let j = 0; j < EY; j++) for (let i = 0; i < EX; i++) {
    const x = (i + 0.5) * E, y = (j + 0.5) * E; if (!c.forces!.some((f) => inShape(f, x, y) || inShape(f, x - 15, y) || inShape(f, x + 15, y) || inShape(f, x, y - 15) || inShape(f, x, y + 15))) continue;
    if (!inPoly(c.outline, x, y) || c.solids?.some((p) => inPoly(p.p, x, y)) || cc.caps.some((k) => segDist2(x, y, k) < (k.r + BALL_R) * (k.r + BALL_R))) continue;
    const n = j * EX + i; kind[n] = 1; if (flowAt(c, x, y)) continue; let up = false; for (const f of c.forces!) if (inShape(f, x + f.dir[0] * 15, y + f.dir[1] * 15)) up = true;
    d[n] = surfaceAt(c, x, y) === 'water' ? 4000 : up ? 60 : 0; q.push(n);
  }
  while (q.length) { const n = q.shift()!, i = n % EX, j = (n - i) / EX; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = i + a, Y = j + b, m = Y * EX + X; if (X < 0 || Y < 0 || X >= EX || Y >= EY || !kind[m]) continue; const w = d[n] + (a && b ? 1.42 : 1); if (w < d[m] - 1e-6) { d[m] = w; q.push(m); } } }
  return (cc.out = d);
}
export function surfaceAt(c: Course, x: number, y: number): Surface {
  const g = c.grounds;
  if (g) for (let i = g.length - 1; i >= 0; i--) if (inShape(g[i], x, y)) return g[i].s;
  return 'grass';
}

/** Bouche de téléporteur sous ce point : 2·j + 1 pour l'entrée du j-ième, 2·j + 2 pour sa sortie, 0 s'il n'y en a pas. */
function portalAt(c: Course, x: number, y: number): number { if (c.portals) for (let j = 0; j < c.portals.length; j++) { const p = c.portals[j], r = (p.r ?? 13) - 1; for (let e = 0; e < 2; e++) { const q = e ? p.b : p.a; if ((x - q[0]) * (x - q[0]) + (y - q[1]) * (y - q[1]) < r * r) return 2 * j + 1 + e; } } return 0; }
export interface SimOpts { record?: boolean; maxTicks?: number; maxBounces?: number; /** autres balles posées sur le terrain : elles peuvent être percutées */ others?: Other[]; /** équipe du tireur */ t?: number; /** où revient sa balle si elle coule, quand elle part de l'eau */ home?: readonly [number, number]; /** zones posées par des cartes */ areas?: readonly Area[] }
/** Une autre balle immobile. `k` l'identifie (numéro du joueur), `P` sont les caractéristiques de son propriétaire. */
export interface Other { k: number; x: number; y: number; P: Params; /** équipe */ t?: number; /** son champ de Répulsion est actif */ rep?: boolean; /** Invincible : Assassin ne peut rien contre elle */ inv?: boolean; /** Ancrée : aucune balle ne la déplace */ anc?: boolean; /** Colosse */ big?: boolean; /** Miroir */ mir?: boolean; /** Contre-sort */ ctr?: boolean; /** Bouclier : Assassin ne peut rien contre elle */ gar?: boolean; /** encore en mouvement, poussée par un obstacle */ vx?: number; vy?: number }
export interface OtherRes { k: number; x: number; y: number; /** touchée pendant ce tir */ hit: boolean; holed: boolean; /** poussée dans l'eau ou dans le vide ; x et y sont alors l'endroit qu'elle occupait */ water: boolean; /** éliminée par Assassin */ killed?: boolean; /** son Miroir, son Contre-sort a servi */ mir?: boolean; ctr?: boolean; /** tick où elle s'immobilise */ at: number; path: number[]; /** encore poussée par un obstacle quand le tir se termine : son élan */ vx?: number; vy?: number }
/** Choc entre deux balles de même masse. */
export const HIT_E = 0.95;

/** Balle `q` tombée à l'eau ou dans le vide pendant le tir de `i` : un adversaire s'est-il arrêté à la place où elle devait revenir ? `foe` dit si la balle k est son adversaire. */
export const takers = (r: SimResult, q: OtherRes, i: number, foe: (k: number) => boolean): number[] => (q.water ? [{ k: i, x: r.x, y: r.y, holed: r.holed, killed: false }, ...r.others].filter((z) => z.k !== q.k && !z.holed && !z.killed && foe(z.k) && (z.x - q.x) ** 2 + (z.y - q.y) ** 2 < 4 * BALL_R * BALL_R).map((z) => z.k) : []);
export const seized = (r: SimResult, q: OtherRes, i: number, foe: (k: number) => boolean) => takers(r, q, i, foe).length > 0;
interface Body {
  k: number; P: Params; x: number; y: number; vx: number; vy: number; px: number; py: number; ox: number; oy: number;
  on: boolean; dead: boolean; holed: boolean; water: boolean; hit: boolean; at: number;
  mods: number; cap: number; anchor: number; /** bouche de téléporteur sous la balle, ou qu’elle vient de prendre */ gate: number; /** dernier mur touché : sa normale, et temps restant */ wx: number; wy: number; wt: number; strong: boolean; onBoost: boolean; lip: boolean; last: Surface;
  /** heurtée au repos par un obstacle mobile : ce mouvement ne dépend d'aucun tir et ne fait attendre personne */ nudge: boolean; /** obstacles qui peuvent atteindre sa place (-1 : à recalculer) */ risk: number; /** chocs d'obstacle depuis qu'elle était posée */ knocks: number; /** où elle était */ nx: number; ny: number; /** tombée à l'eau ainsi poussée : tick de son retour, à (ox, oy) */ back: number; /** ticks de glisse restants vers un endroit tranquille */ glide: number;
  /** zones à flèches : ticks passés dedans, dernier point franchi et depuis quand, sortie forcée, ne touche plus les autres balles ; `inn` : ticks depuis l'entrée */ inn: number; flow: number; rx: number; ry: number; rt: number; esc: boolean; thru: boolean;
  /** catapulte : ticks de vol restants, plaque utilisée ; `kicks` : touches de bumper */ air: number; pad: number; kicks: number;
  /** équipe ; champ de Répulsion ; ticks passés dans un champ adverse ; Assassin : éliminée, ou déjà servi ; partie de l'eau : 1 doit rejoindre la terre, 2 flotte */ t?: number; rep: boolean; inv: boolean; gar?: boolean; /** ancrée jusqu'à son prochain tir */ anc: boolean; stuck?: Area; fld: number; killed: boolean; wade: number; /** inverse de la masse, pour les chocs */ im: number;
  /** rayon ; Miroir et Contre-sort : 1 actif, 2 servi ; Saut et Frein à main : ticks restants ; sortie d'une Éclipse */ r: number; mir: number; ctr: number; hop: number; lift: number; brake: number; wake: boolean; /** temps passé dans une Singularité */ pull: number;
  miss2: number; bounces: number; hits: number; path: number[]; /** Échange : départ du tir */ from?: [number, number];
}
type Ev = ((b: Body, k: EvKind, t: number, x: number, y: number, v: number) => void) | null;
const NONE: Mover[] = [];
const other = (q: Other, c: Course): Body => { const b = body(q.k, q.x, q.y, q.P, 0, c); b.t = q.t; if (q.inv) b.inv = true; if (q.gar) b.gar = true; if (q.rep) { b.rep = true; b.im = 0; } if (q.big) { b.r = TUNE.big.r; if (b.im) b.im = TUNE.big.im; } if (q.mir) b.mir = 1; if (q.ctr) b.ctr = 1; if (q.anc) { b.anc = true; b.im = 0; } if (q.vx || q.vy) { b.vx = q.vx ?? 0; b.vy = q.vy ?? 0; b.on = b.nudge = true; b.knocks = 1; } return b; };
const body = (k: number, x: number, y: number, P: Params, mods: number, c: Course): Body => ({
  k, P, x, y, vx: 0, vy: 0, px: x, py: y, ox: x, oy: y, on: false, dead: false, holed: false, water: false, hit: false, at: 0,
  mods, cap: P.capture * (mods & MODS.assist ? 1.55 : 1), anchor: Infinity, gate: portalAt(c, x, y), wx: 0, wy: 0, wt: 0, strong: !!(mods & MODS.bounce), onBoost: false, lip: false, last: surfaceAt(c, x, y), nudge: false, risk: -1, knocks: 0, nx: x, ny: y, back: 0, glide: 0, inn: 0, flow: 0, rx: x, ry: y, rt: 0, esc: false, thru: false, air: 0, pad: -1, kicks: 0, rep: false, inv: false, anc: false, fld: 0, killed: false, wade: surfaceAt(c, x, y) === 'water' ? 2 : 0, im: 1, r: BALL_R, mir: 0, ctr: 0, hop: 0, lift: 0, brake: 0, wake: false, pull: 0, miss2: 1e9, bounces: 0, hits: 0, path: [],
});

/** Force (%) jusqu'à laquelle un tir est un petit tir. */
export const SHORT = 40;
/** Calcule un tir complet, du départ jusqu'à l'arrêt de toutes les balles touchées. */
export function simulate(cc: Compiled, sx: number, sy: number, shot: Shot, P: Params, o: SimOpts = {}): SimResult {
  const c = cc.c, rec = !!o.record, lim = o.maxTicks ?? MAX_TICKS, mods = shot.mods | 0, all = c.movers ?? NONE;
  const events: SimEvent[] = [], ev: Ev = rec ? (b, k, t, x, y, v) => { events.push(b.k < 0 ? { k, t, x, y, v } : { k, t, x, y, v, b: b.k }); } : null;
  const me = body(-1, sx, sy, P, mods, c), vm = (P.vmax * (mods & MODS.boost ? 1.25 : 1)) / 1000;
  if (P.near && forceOf(vm * Math.sqrt(shot.dx * shot.dx + shot.dy * shot.dy)) <= SHORT) me.cap *= 1 + P.near;
  me.vx = shot.dx * vm; me.vy = shot.dy * vm; me.on = true; if (shot.anchor !== undefined) me.anchor = shot.anchor;
  me.t = o.t; if (me.wade) me.wade = 1; if (mods & MODS.ghost) me.thru = true; if (mods & MODS.heavy) me.im = 0.3;
  if (mods & MODS.feather) me.im *= TUNE.feather.im; if (mods & MODS.mini) { me.r = TUNE.mini.r; me.im *= TUNE.mini.im; } else if (mods & MODS.big) { me.r = TUNE.big.r; me.im *= TUNE.big.im; }
  if (mods & MODS.swap) me.from = [sx, sy];
  // Raz-de-marée : sa balle ne bouge pas, l'onde part d'elle.
  const zs = o.areas ?? NOZ, acts = shot.acts, tide = !!(mods & MODS.tide); let next = 0, glue = zs.some((z) => z.k === 'piege'); const used: number[] = []; if (tide) { me.on = false; me.at = shot.tick; }
  const bodies = [me]; if (o.others) for (const q of o.others) bodies.push(other(q, c));
  const many = bodies.length > 1; if (rec) for (const b of bodies) { b.path.push(b.x, b.y); }
  let end = -1, stopped = true;
  for (let n = 0; ; n++) {
    if (n >= lim && (lim !== MAX_TICKS || n >= lim + EXTRA || !bodies.some((b) => b.on && (b.air || flowAt(c, b.x, b.y))))) { if (lim === MAX_TICKS) end = shot.tick + n; break; }
    const tick = shot.tick + n; let live = false; if (tide && !n) surge(bodies, tick, c, ev);
    if (acts) while (next < acts.length && acts[next][0] <= tick && me.on && !me.air) act(me, acts[next++], tick, ev);
    if (many) field(bodies, cc, tick, ev);
    for (const b of bodies) if (b.on) { step(cc, b, tick, b.k < 0 && mods & MODS.shield && !b.nudge ? NONE : all, ev, zs); if (b.on && !b.nudge) live = true; }
    if (all.length) { strike(cc, bodies, tick, ev); for (const b of bodies) if (b.water && tick < b.at + WATER_TICKS) live = true; } // les obstacles ne s'arrêtent pas : le terrain vit jusqu'à la fin de la chute
    if (!me.on && !me.dead && many && mods & (MODS.repel | MODS.ghost) && !me.killed && burst(bodies, tick, c, ev)) live = true;
    if (glue) for (const z of zs) if (z.k === 'piege') { const q = bodies.find((b) => b.on && !b.nudge && !b.air && !b.hop && within(z, b.x, b.y)); if (q && !used.includes(z.id)) { used.push(z.id); q.stuck = z; ev?.(q, 'piege', tick, z.x, z.y, Math.sqrt(q.vx * q.vx + q.vy * q.vy)); } }
    if (me.r < BALL_R && !me.on && !me.dead) { grow(cc, me, bodies); }
    if (many && (live || bodies.some((b) => b.on)) && collide(bodies, tick, c, ev)) live = true;
    if (rec) for (const b of bodies) { b.path.push(b.x, b.y); }
    if (o.maxBounces !== undefined && me.bounces + me.hits > o.maxBounces) { end = tick; stopped = false; break; }
    if (!live) { end = tick; break; }
  }
  if (end < 0) { end = shot.tick + lim; stopped = false; }
  for (const b of bodies) if (b.on && !b.nudge) b.at = end; else if (b.back) { b.x = b.ox; b.y = b.oy; }
  const mine = me.water ? { x: o.home?.[0] ?? sx, y: o.home?.[1] ?? sy } : me; if (bodies.some((b) => b.water)) end = Math.max(end, ...bodies.filter((b) => b.water).map((b) => b.at + WATER_TICKS));
  const others: OtherRes[] = [];
  for (let i = 1; i < bodies.length; i++) {
    const b = bodies[i]; others.push({ k: b.k, x: b.water ? b.ox : b.x, y: b.water ? b.oy : b.y, hit: b.hit, holed: b.holed, water: b.water, ...(b.killed ? { killed: true } : {}), ...(b.mir > 1 ? { mir: true } : {}), ...(b.ctr > 1 ? { ctr: true } : {}), at: b.at, path: b.path, ...rolling(b) });
  }
  return { x: mine.x, y: mine.y, end, at: me.at, holed: me.holed, water: me.water, bounces: me.bounces, stopped, miss: Math.sqrt(me.miss2), path: me.path, events, others, ...(used.length ? { used } : {}), ...rolling(me) };
}
const NOZ: readonly Area[] = [];
/** Une carte jouée en roulant agit sur la balle. Jamais sur une balle arrêtée : le serveur l'a déjà refusée. */
function act(b: Body, [, k, v = 1]: Act, tick: number, ev: Ev) {
  const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy); if (sp < 1) return; ev?.(b, k, tick, b.x, b.y, k === 'saut' ? TUNE.hop.n : sp); const ux = b.vx / sp, uy = b.vy / sp;
  if (k === 'frein') b.brake = TUNE.brake.n; else if (k === 'saut') b.hop = TUNE.hop.n;
  else if (k === 'rafale') { const g = v < 0 ? -TUNE.gust : TUNE.gust; b.vx -= uy * g; b.vy += ux * g; } // à droite de sa course, à l'écran
  else if (k === 'boomerang') { b.vx *= -TUNE.back; b.vy *= -TUNE.back; b.wt = 0; b.strong = false; }
  else { const top = Math.max(sp, b.P.vmax), w = Math.min(top, sp + b.P.vmax * TUNE.over); b.vx = ux * w; b.vy = uy * w; }
}
/** Raz-de-marée : les balles adverses proches sont repoussées, de moins en moins fort avec la distance. */
function surge(bodies: Body[], tick: number, c: Course, ev: Ev) {
  const me = bodies[0], T = TUNE.tide; ev?.(me, 'tide', tick, me.x, me.y, T.r);
  for (const b of bodies) if (b !== me && !b.dead && b.t !== me.t && b.im > 0) {
    const dx = b.x - me.x, dy = b.y - me.y, d = Math.sqrt(dx * dx + dy * dy); if (d >= T.r || !d) continue; if (b.ctr === 1) { b.ctr = 2; ev?.(b, 'contre', tick, b.x, b.y, 0); continue; }
    const v = (T.lo + (T.hi - T.lo) * (1 - d / T.r)) * (b.r > BALL_R ? 0.6 : 1); b.vx = (dx / d) * v; b.vy = (dy / d) * v; b.on = b.hit = true; b.nudge = false; b.last = surfaceAt(c, b.x, b.y);
  }
}
/** Miniature : arrêtée, la balle reprend sa taille. S'il lui manque de la place, elle se décale juste ce qu'il faut. */
function grow(cc: Compiled, b: Body, bodies: Body[]) {
  b.r = BALL_R; const free = (x: number, y: number) => bodies.every((q) => q === b || q.dead || (q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) >= (b.r + q.r) * (b.r + q.r)); if (open(cc, b.x, b.y) && free(b.x, b.y)) return;
  const q = nearest(cc, b.x, b.y, 0.5, 0.5, 30, (x, y) => free(x, y) && surfaceAt(cc.c, x, y) !== 'water') ?? nearest(cc, b.x, b.y, 0.5, 0.5, 30, () => true); if (q) [b.x, b.y] = q;
}

/** Champ de Répulsion d'une balle posée : il ralentit puis renvoie les balles adverses. Tout près du trou il s'efface, pour qu'une balle bien visée puisse toujours y tomber. */
function field(bodies: Body[], cc: Compiled, tick: number, ev: Ev) {
  for (const f of bodies) if (f.rep && !f.dead && !f.on) for (const b of bodies) if (b !== f && b.on && b.t !== f.t && !b.air && !b.thru) {
    const dx = b.x - f.x, dy = b.y - f.y, d2 = dx * dx + dy * dy; if (d2 >= FIELD_R * FIELD_R || d2 === 0 || b.fld > 2 * HZ) continue;
    if (cc.holes.some((h) => (b.x - h[0]) * (b.x - h[0]) + (b.y - h[1]) * (b.y - h[1]) < (HOLE_R + 9) * (HOLE_R + 9))) continue;
    const d = Math.sqrt(d2), a = (300 + 5200 * (1 - d / FIELD_R)) * DT; if (!b.fld) ev?.(b, 'repel', tick, b.x, b.y, Math.sqrt(b.vx * b.vx + b.vy * b.vy)); b.fld++; if (!b.nudge) b.hit = true; b.vx += (dx / d) * a; b.vy += (dy / d) * a;
  }
}
/** Le tir se termine : l'onde de Répulsion repousse les adversaires autour, et une balle fantôme redevient solide sans rester sur une autre. */
function burst(bodies: Body[], tick: number, c: Course, ev: Ev): boolean {
  const me = bodies[0], wave = !!(me.mods & MODS.repel), ghost = !!(me.mods & MODS.ghost); let woke = false; me.mods &= ~(MODS.repel | MODS.ghost); if (ghost) me.thru = false;
  for (const b of bodies) if (b !== me && !b.dead && !b.air) {
    const dx = b.x - me.x, dy = b.y - me.y, d = Math.sqrt(dx * dx + dy * dy), over = ghost && d < me.r + b.r, push = wave && b.t !== me.t && d < WAVE_R && b.im > 0; if (!over && !push) continue;
    if (b.anc) { const nx = d ? dx / d : 0, ny = d ? dy / d : 1; me.vx -= nx * 70; me.vy -= ny * 70; me.on = true; woke = true; continue; } // une balle ancrée ne cède pas sa place
    const v = push ? 150 + 270 * (1 - d / WAVE_R) : 70, nx = d ? dx / d : 0, ny = d ? dy / d : 1; b.vx += nx * v; b.vy += ny * v; b.hit = true;
    if (!b.on) { b.on = true; b.last = surfaceAt(c, b.x, b.y); } b.nudge = false; woke = true;
  }
  if (wave) { me.rep = true; me.im = 0; ev?.(me, 'wave', tick, me.x, me.y, 0); } return woke;
}

/** Part du choc qu'une balle encaisse : posée et poussée par un adversaire, son Ancrage en absorbe ; quand c'est elle qui percute, son Amortisseur limite le recul. */
const give = (b: Body, by: Body) => (!b.on ? (b.t !== by.t ? 1 - (b.P.firm ?? 0) : 1) : !by.on ? 1 - (b.P.soft ?? 0) : 1);
/** Chocs entre balles pendant un tick. Le point de contact est retrouvé sur le trajet : à pleine vitesse, rien n'est traversé. */
function collide(bodies: Body[], tick: number, c: Course, ev: Ev): boolean {
  let woke = false;
  for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i], b = bodies[j]; if ((!a.on && !b.on) || a.dead || b.dead || a.thru || b.thru || a.air || b.air || a.hop || b.hop) continue; const R = a.r + b.r;
    const px = a.px - b.px, py = a.py - b.py, qx = a.x - b.x, qy = a.y - b.y, dx = qx - px, dy = qy - py, C = px * px + py * py - R * R; let nx = qx, ny = qy;
    if (C > 0) {
      const A = dx * dx + dy * dy, B = px * dx + py * dy; if (B >= 0) continue; const D = B * B - A * C; if (D < 0) continue; const u = (-B - Math.sqrt(D)) / A; if (u > 1) continue;
      a.x = a.px + (a.x - a.px) * u; a.y = a.py + (a.y - a.py) * u; b.x = b.px + (b.x - b.px) * u; b.y = b.py + (b.y - b.py) * u; nx = px + dx * u; ny = py + dy * u;
    }
    const d = Math.sqrt(nx * nx + ny * ny); if (d === 0) continue; nx /= d; ny /= d;
    const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (vn >= 0 || !(a.im + b.im)) continue;
    const shot = (a.on && !a.nudge) || (b.on && !b.nudge); // poussées par un obstacle, elles se heurtent aussi, mais seul un tir fait attendre la suite de la partie
    // Assassin : le premier adversaire touché disparaît, la balle poursuit sa route.
    if (a.mods & MODS.kill && a.t !== b.t && (b.inv || b.gar || b.ctr === 1) && shot) { a.mods &= ~MODS.kill; if (b.gar && !b.inv) ev?.(b, 'garde', tick, b.x, b.y, 0); else if (!b.inv) { b.ctr = 2; ev?.(b, 'contre', tick, b.x, b.y, 0); } } // Invincible, Bouclier ou Contre-sort : un simple choc
    else if (a.mods & MODS.kill && a.t !== b.t && shot) { a.mods &= ~MODS.kill; b.killed = b.hit = b.dead = true; b.on = false; b.at = tick; b.vx = b.vy = 0; a.hits++; ev?.(b, 'kill', tick, b.x, b.y, -vn); continue; }
    // Échange : au contact, sa balle prend la place de l'adversaire, qui part là où elle était au début du tir. Une seule fois.
    else if (a.mods & MODS.swap && a.t !== b.t && shot && a.on) {
      a.mods &= ~MODS.swap; const [sx, sy] = a.from!;
      if (b.ctr === 1 && !b.inv) { b.ctr = 2; ev?.(b, 'contre', tick, b.x, b.y, 0); }
      else if (!b.inv && !b.anc && surfaceAt(c, sx, sy) !== 'water' && surfaceAt(c, b.x, b.y) !== 'water' && bodies.every((q) => q === a || q === b || q.dead || (q.x - sx) * (q.x - sx) + (q.y - sy) * (q.y - sy) >= (b.r + q.r) * (b.r + q.r))) {
        ev?.(a, 'swap', tick, a.x, a.y, -vn); a.x = b.x; a.y = b.y; b.x = sx; b.y = sy; ev?.(b, 'swap', tick, sx, sy, 0);
        for (const q of [a, b]) { q.px = q.nx = q.x; q.py = q.ny = q.y; q.vx = q.vy = 0; q.on = q.nudge = false; q.at = tick; q.hit = true; q.hits++; q.risk = -1; q.last = surfaceAt(c, q.x, q.y); } continue;
      }
    }
    const J = ((1 + HIT_E) / (a.im + b.im)) * vn;
    let ka = J * a.im * give(a, b), kb = J * b.im * give(b, a);
    // Miroir : la balle adverse reprend une partie du choc qu'elle donne. Une seule fois.
    if (shot && i === 0 && b.mir === 1 && a.t !== b.t && a.on && !a.nudge) { b.mir = 2; kb *= TUNE.mirror.take; ka *= 1 + TUNE.mirror.give; ev?.(b, 'miroir', tick, b.x, b.y, -vn); }
    a.vx -= ka * nx; a.vy -= ka * ny; b.vx += kb * nx; b.vy += kb * ny; if (shot) { a.hits++; b.hits++; a.hit = b.hit = true; }
    for (const q of [a, b]) if (q.im || q.on) { if (!q.on) { q.on = true; q.last = surfaceAt(c, q.x, q.y); if (!shot) { q.nx = q.x; q.ny = q.y; } } q.glide = 0; q.nudge = !shot; if (shot) woke = true; }
    if (vn < -6) ev?.(a, 'hit', tick, a.x, a.y, -vn);
  }
  return woke;
}

/** Élan d'une balle encore poussée par un obstacle. */
const rolling = (b: Body) => (b.on && b.nudge ? { vx: b.vx, vy: b.vy } : {});
/** Contact entre une balle et un obstacle mobile : normale, enfoncement, vitesse de l'obstacle au point touché. La forme testée est exactement celle qui est dessinée. */
function touch(m: Mover, s: MCap, at: number, x: number, y: number, rad = BALL_R): { nx: number; ny: number; deep: number; vx: number; vy: number } | null {
  const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey; let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0; u = u < 0 ? 0 : u > 1 ? 1 : u;
  const px = s.ax + ex * u, py = s.ay + ey * u, dx = x - px, dy = y - py, R = s.r + rad, d2 = dx * dx + dy * dy; if (d2 >= R * R) return null;
  const d = Math.sqrt(d2), L = Math.sqrt(l) || 1, nx = d ? dx / d : -ey / L, ny = d ? dy / d : l ? ex / L : 1; let vx = 0, vy = 0;
  if (m.k === 'spin') { const w = 6.283185307179586 / m.period; vx = -(py - m.c[1]) * w; vy = (px - m.c[0]) * w; }
  else if (m.k === 'slide') { const q = moverCaps(m, at + 0.5)[0]; vx = (q.ax - s.ax) * 2 * HZ; vy = (q.ay - s.ay) * 2 * HZ; }
  return { nx, ny, deep: R - d, vx, vy };
}
/** Obstacles mobiles dont le passage peut toucher une balle posée ici, un bit chacun. */
function reach(movers: Mover[], x: number, y: number, rad = BALL_R): number {
  let g = 0; movers.forEach((m, i) => {
    if (m.k === 'spin') { const R = m.len + m.r + rad + 1, dx = x - m.c[0], dy = y - m.c[1]; if (dx * dx + dy * dy < R * R) g |= 1 << i; return; }
    const R = m.r + rad + 1, [ox, oy] = m.k === 'slide' ? m.move : [0, 0], d = (a: readonly number[], b: readonly number[]) => segDist2(x, y, { ax: a[0], ay: a[1], bx: b[0], by: b[1] }), A = [m.a[0] + ox, m.a[1] + oy], B = [m.b[0] + ox, m.b[1] + oy];
    if (Math.min(d(m.a, m.b), d(A, B), d(m.a, A), d(m.b, B)) < R * R || (m.k === 'slide' && inPoly([m.a, m.b, B, A] as [number, number][], x, y))) g |= 1 << i;
  }); return g;
}
/** Une balle tiendrait-elle ici sans toucher un mur ? */
export function open(cc: Compiled, x: number, y: number, rad = BALL_R): boolean {
  if (!(x > 0 && y > 0 && x < cc.w && y < cc.h) || !inPoly(cc.c.outline, x, y) || cc.c.solids?.some((p) => inPoly(p.p, x, y))) return false;
  for (const i of cc.grid[Math.floor(y / CELL) * cc.gx + Math.floor(x / CELL)]) { const k = cc.caps[i], R = k.r + rad - 0.01; if (segDist2(x, y, k) < R * R) return false; } return true;
}
/** Point le plus proche qui convient, cherché en cercles de plus en plus larges ; de préférence sans mur entre les deux. */
function nearest(cc: Compiled, x: number, y: number, from: number, step: number, far: number, ok: (x: number, y: number) => boolean, rad = BALL_R): [number, number] | null {
  for (const sight of [true, false]) for (let d = from; d <= far; d += step) for (let i = 0; i < 32; i++) {
    const X = x + sinT(i / 32 + 0.25) * d, Y = y + sinT(i / 32) * d; if (!open(cc, X, Y, rad) || !ok(X, Y)) continue;
    if (sight && !sees(cc, x, y, X, Y)) continue;
    return [X, Y];
  } return null;
}
/** Aucun mur entre ces deux points. */
export function sees(cc: Compiled, x: number, y: number, X: number, Y: number): boolean {
  const d = Math.sqrt((X - x) * (X - x) + (Y - y) * (Y - y)); for (let k = 1; k * 5 < d; k++) { const u = (k * 5) / d, a = x + (X - x) * u, b = y + (Y - y) * u; if (!inPoly(cc.c.outline, a, b) || cc.caps.some((q) => segDist2(a, b, q) < q.r * q.r + 1)) return false; } return true;
}
/** Place pour une balle de ce rayon, ici ou à deux pas : sinon rien. */
export const room = (cc: Compiled, x: number, y: number, rad: number, far: number, ok: (x: number, y: number) => boolean = () => true): [number, number] | null => (open(cc, x, y, rad) && ok(x, y) ? [x, y] : nearest(cc, x, y, 0.5, 0.5, far, ok, rad));
export const clearOf = (movers: Mover[], tick: number, x: number, y: number, rad = BALL_R) => { for (const m of movers) for (const s of moverCaps(m, tick)) { const R = s.r + rad - 0.01; if (segDist2(x, y, s) < R * R) return false; } return true; };
/** Prise entre un obstacle mobile et un mur : elle s'échappe par l'ouverture la plus proche, au lieu d'être traversée ou coincée. */
function squeezed(cc: Compiled, movers: Mover[], x: number, y: number, tick: number, rad = BALL_R): [number, number, number, number] | null {
  if (!reach(movers, x, y, rad)) return null; const deep = movers.some((m) => moverCaps(m, tick).some((s) => { const R = s.r + rad - 0.4; return segDist2(x, y, s) < R * R; })), wall = !open(cc, x, y, rad) && cc.grid[Math.max(0, Math.min(cc.gy - 1, Math.floor(y / CELL))) * cc.gx + Math.max(0, Math.min(cc.gx - 1, Math.floor(x / CELL)))].some((i) => { const k = cc.caps[i], R = k.r + rad - 0.4; return segDist2(x, y, k) < R * R; });
  if (!deep && !(wall && !clearOf(movers, tick, x, y, rad))) return null; const q = nearest(cc, x, y, 0.5, 0.5, 40, (a, b) => clearOf(movers, tick, a, b, rad), rad); if (!q) return null;
  const l = Math.sqrt((q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y)) || 1; return [q[0], q[1], (q[0] - x) / l, (q[1] - y) / l];
}
/** Endroit tranquille le plus proche : au sec, hors de portée de tout obstacle mobile, d'une zone à flèches et des autres balles. */
const haven = (cc: Compiled, x: number, y: number, near: Body[], self: Body): [number, number] =>
  nearest(cc, x, y, 0, 5, 420, (a, b) => !reach(cc.c.movers ?? NONE, a, b, self.r) && surfaceAt(cc.c, a, b) !== 'water' && !flowAt(cc.c, a, b) && !portalAt(cc.c, a, b) && !cc.holes.some((h) => (h[0] - a) * (h[0] - a) + (h[1] - b) * (h[1] - b) < 26 * 26) && near.every((q) => q === self || q.dead || (q.x - a) * (q.x - a) + (q.y - b) * (q.y - b) > (q.r + self.r) * (q.r + self.r) + 4), self.r) ?? [x, y];
/** Nombre de chocs d'obstacle avant qu'une balle soit écartée pour de bon : une manche ne peut pas s'éterniser. */
const KNOCKS = 6;
/** Les obstacles mobiles percutent aussi les balles posées. L'élan donné est celui de l'obstacle au point de contact, avec le même rebond que pour une balle qui roule. */
function strike(cc: Compiled, bodies: Body[], tick: number, ev: Ev) {
  const movers = cc.c.movers ?? NONE;
  for (const b of bodies) {
    if (b.back) { if (b.back < 0) { [b.ox, b.oy] = haven(cc, b.nx, b.ny, bodies, b); b.back = tick + WATER_TICKS; } if (tick >= b.back) { b.back = 0; b.x = b.px = b.ox; b.y = b.py = b.oy; b.dead = b.nudge = false; b.risk = -1; b.knocks = 0; b.gate = 0; b.last = surfaceAt(cc.c, b.x, b.y); ev?.(b, 'back', tick, b.x, b.y, 0); } continue; }
    if (b.on || b.dead) continue; b.px = b.x; b.py = b.y; if (b.risk < 0) { b.risk = reach(movers, b.x, b.y, b.r); b.nudge = false; } if (!b.risk) continue;
    let { x, y } = b, vx = 0, vy = 0, hard = 0;
    movers.forEach((m, j) => { if (b.risk & (1 << j)) for (const s of moverCaps(m, tick + 1)) {
      const q = touch(m, s, tick + 1, x, y, b.r); if (!q) continue; x += q.nx * q.deep; y += q.ny * q.deep;
      // Une porte qui se referme n'a pas de vitesse propre : elle écarte franchement la balle.
      const w = m.k === 'gate' ? 70 : q.vx * q.nx + q.vy * q.ny, v = Math.max(28, 1.75 * w); if (w > hard) hard = w; vx += q.nx * v; vy += q.ny * v;
    } });
    if (!vx && !vy) continue;
    // Le mur derrière elle renvoie l'élan au lieu de l'avaler.
    for (const i of cc.grid[Math.max(0, Math.min(cc.gy - 1, Math.floor(y / CELL))) * cc.gx + Math.max(0, Math.min(cc.gx - 1, Math.floor(x / CELL)))]) { const k = cc.caps[i], ex = k.bx - k.ax, ey = k.by - k.ay, l = ex * ex + ey * ey; let u = l ? ((x - k.ax) * ex + (y - k.ay) * ey) / l : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const dx = x - k.ax - ex * u, dy = y - k.ay - ey * u, d = Math.sqrt(dx * dx + dy * dy), R = k.r + b.r; if (d >= R || !d) continue; x += (dx / d) * (R - d); y += (dy / d) * (R - d); const vn = (vx * dx + vy * dy) / d; if (vn < 0) { vx -= (1.6 * vn * dx) / d; vy -= (1.6 * vn * dy) / d; } }
    const q = squeezed(cc, movers, x, y, tick + 1, b.r); if (q) { [x, y] = q; const v = Math.max(60, Math.sqrt(vx * vx + vy * vy)); vx = q[2] * v; vy = q[3] * v; }
    if (!b.knocks++) { b.nx = b.x; b.ny = b.y; } b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.on = b.nudge = true; b.risk = -1; b.gate = portalAt(cc.c, x, y); b.kicks = 0; b.flow = b.inn = 0; b.last = surfaceAt(cc.c, x, y);
    if (b.anc) { b.vx *= 0.45; b.vy *= 0.45; } // ancrée : elle ne cède que ce qu'il faut
    else if (b.P.soft) { b.vx *= 1 - b.P.soft; b.vy *= 1 - b.P.soft; }
    if (b.knocks > KNOCKS) { [b.ox, b.oy] = haven(cc, x, y, bodies, b); b.glide = Math.max(20, Math.ceil((Math.sqrt((b.ox - x) * (b.ox - x) + (b.oy - y) * (b.oy - y)) / 240) * HZ)); b.knocks = 0; }
    ev?.(b, 'mover', tick, x, y, Math.max(20, hard));
  }
}
/** Une balle tombe à l'eau. Poussée par un obstacle, ce n'est la faute de personne : elle revient d'elle-même au plus près, à l'abri. */
function sink(cc: Compiled, b: Body, x: number, y: number, tick: number) { if (b.nudge) b.back = -1; else b.water = true; halt(b, x, y, tick, true); }
function halt(b: Body, x: number, y: number, tick: number, dead: boolean) { b.x = x; b.y = y; b.vx = b.vy = 0; b.on = false; b.dead = dead; b.at = tick; }
/** Saut : un tick de moins en l'air. Au-dessus d'un petit obstacle, elle attend d'être passée pour se poser. */
function hop(cc: Compiled, b: Body, tick: number, ev: Ev) {
  if (b.hop > 1) { b.hop--; return; } const on = cc.caps.some((k) => k.low && segDist2(b.x, b.y, k) < (k.r + b.r) * (k.r + b.r));
  if (on && b.lift < TUNE.hop.more && b.vx * b.vx + b.vy * b.vy > 900) { b.lift++; return; } b.hop = 0; b.gate = portalAt(cc.c, b.x, b.y); ev?.(b, 'land', tick, b.x, b.y, 0);
}
/** Bordure solide la plus proche : direction, et distance depuis le bord de la balle. */
function edge(cc: Compiled, x: number, y: number, rad: number): [number, number, number] | null {
  const far: number = TUNE.magnet.far; let best = far, nx = 0, ny = 0; if (!(x > 0 && y > 0 && x < cc.w && y < cc.h)) return null;
  for (const s of cc.caps) { const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey; let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0; u = u < 0 ? 0 : u > 1 ? 1 : u; const dx = s.ax + ex * u - x, dy = s.ay + ey * u - y, d = Math.sqrt(dx * dx + dy * dy), e = d - s.r - rad; if (e > 0.5 && e < best && d) { best = e; nx = dx / d; ny = dy / d; } }
  return best < far ? [nx, ny, best] : null;
}
/** Avance une balle d'un tick. */
function step(cc: Compiled, b: Body, tick: number, movers: Mover[], ev: Ev, zs: readonly Area[] = NOZ) {
  const c = cc.c, P = b.P; let { x, y, vx, vy } = b; b.px = x; b.py = y; b.risk = -1;
  if (b.glide > 0) { b.x += (b.ox - x) / b.glide; b.y += (b.oy - y) / b.glide; if (!--b.glide) halt(b, b.ox, b.oy, tick, false); return; }
  // --- Vol au-dessus du terrain : rien ne touche la balle jusqu'à son point de chute.
  if (b.air > 0) {
    const p = c.pads![b.pad]; b.air--; const u = 1 - b.air / flight(p); b.x = p.a[0] + (p.b[0] - p.a[0]) * u; b.y = p.a[1] + (p.b[1] - p.a[1]) * u;
    if (!b.air) { b.last = surfaceAt(c, b.x, b.y); ev?.(b, 'land', tick, b.x, b.y, 0); }
    return;
  }
  // --- Forces et surfaces
  let fx = 0, fy = 0;
  if (b.wt > 0) b.wt--;
  let surf: Surface = zs.length && !b.wake ? soil(c, zs, x, y) : surfaceAt(c, x, y); if (b.hop > 0) hop(cc, b, tick, ev); const oil = !!(b.mods & MODS.oil) || b.hop > 0, still = !oil && zs.length > 0 && !b.wake && calm(zs, x, y);
  const wet = surf === 'water';
  if (wet) { if (!b.wade && !(b.mods & MODS.float)) { ev?.(b, 'splash', tick, x, y, 0); sink(cc, b, x, y, tick); return; } if (b.last !== 'water') ev?.(b, 'float', tick, x, y, Math.sqrt(vx * vx + vy * vy)); } else b.wade = 0;
  if (!wet && (oil || (surf === 'ice' && b.mods & MODS.thaw))) surf = 'grass'; // huilée ou en l'air : elle ne sent plus que de la pelouse
  if (surf !== b.last && surf !== 'grass' && surf !== 'water') ev?.(b, surf, tick, x, y, Math.sqrt(vx * vx + vy * vy));
  b.last = surf;
  let boost = false; const zone = oil || still ? null : flowAt(c, x, y), v0 = Math.sqrt(vx * vx + vy * vy);
  if (zone) {
    // Zone à flèches : la balle est entraînée sans relâche dans leur sens, et ne peut pas s'y arrêter.
    b.flow++; b.inn++; const rx = x - b.rx, ry = y - b.ry; if (b.flow === 1 || rx * rx + ry * ry > 324) { b.rx = x; b.ry = y; b.rt = 0; } else b.rt++;
    if (b.rt > 132 || b.flow > 720) b.esc = true; if (b.flow > 1200) b.thru = true;
    if (b.esc) { // coincée contre un obstacle : elle le contourne jusqu'à la sortie la plus proche
      const d = exits(cc), EX = cc.w / E, EY = cc.h / E, i = Math.floor(x / E), j = Math.floor(y / E), n0 = d[j * EX + i] ?? 1e9; let best = 1e9, tx = zone.dir[0], ty = zone.dir[1];
      for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const X = i + p, Y = j + q; if (X < 0 || Y < 0 || X >= EX || Y >= EY || (!p && !q && n0 > 0) || (n0 < 1e9 && (p * p > 1 || q * q > 1))) continue; const gx = (X + 0.5) * E - x, gy = (Y + 0.5) * E - y, l = Math.sqrt(gx * gx + gy * gy), w = d[Y * EX + X] + l / E; if (w < best) { best = w; tx = gx / l; ty = gy / l; } }
      vx += (tx * 90 - vx) * 0.2; vy += (ty * 90 - vy) * 0.2;
    } else {
      const fr = wet ? AFLOAT : FRICTION[surf as Exclude<Surface, 'water'>], ease = Math.min(1, b.inn / EASE), lat = 1.6 * Math.max(0, Math.min(1, (400 - v0) / 240)); // une balle vive traverse et dévie ; lente, elle s'aligne sur le courant
      let pris = false; // deux zones qui se recouvrent ne s'ajoutent pas : les flèches poussent partout pareil
      for (const f of flowsAt(cc, x, y)) if (inShape(f, x, y)) {
        if (f.k !== 'wind') { if (pris) continue; pris = true; }
        const [dx, dy] = f.dir, al = vx * dx + vy * dy, up = f.k === 'boost' ? 1 + (P.dyn ?? 0) : 1; let g = f.k !== 'belt' && pulseOn(f.pulse, tick) ? f.f * GUST * up : 0;
        if (al < 0) g += 80; else if (al < drift(f) * up) g += fr.a + fr.k * v0 + 240;
        let ax = (dx * g - (vx - al * dx) * lat) * ease, ay = (dy * g - (vy - al * dy) * lat) * ease;
        // Tout près d'un mur, il ne pousse plus dedans : la balle rebondit et file au lieu d'y rester plaquée. Un mur presque en face garde sa poussée, elle doit pouvoir le contourner.
        if (b.wt > 0 && dx * b.wx + dy * b.wy > -0.85) { const q = ax * b.wx + ay * b.wy; if (q < 0) { ax -= q * b.wx; ay -= q * b.wy; } }
        fx += ax; fy += ay; if (f.k === 'boost') boost = true;
      }
    }
  } else { b.inn = 0; b.esc = false; b.rt = 0; b.rx = x; b.ry = y; }
  if (b.k < 0 && !b.nudge && !wet) {
    if (b.mods & SPIN && !b.bounces && !b.hits) { const w = ((b.mods & MODS.spinL ? -1 : 1) * v0 * DT) / TUNE.spin, ax = vx, ay = vy; vx = ax - ay * w; vy = ay + ax * w; } // il courbe sa route jusqu'au premier choc
    if (b.mods & MODS.magnet && !zone && !b.hop && v0 > 5) { const q = edge(cc, x, y, b.r); if (q) { const g = TUNE.magnet, a = g.lo + (g.hi - g.lo) * (1 - q[2] / g.far), al = (q[0] * vx + q[1] * vy) / v0; fx += a * (q[0] - (al * vx) / v0); fy += a * (q[1] - (al * vy) / v0); } }
  }
  if (zs.length && !b.nudge && !wet) for (const z of zs) if (z.k === 'singularite' && b.pull < TUNE.sing.n && within(z, x, y)) { const g = TUNE.sing, dx = z.x - x, dy = z.y - y, d = Math.sqrt(dx * dx + dy * dy); if (!b.pull++) ev?.(b, 'attire', tick, x, y, v0); if (d > 9) { const a = g.lo + (g.hi - g.lo) * (1 - d / g.r); fx += (dx / d) * a; fy += (dy / d) * a; } }
  if (boost && !b.onBoost) ev?.(b, 'boost', tick, x, y, 0);
  b.onBoost = boost;
  vx += fx * DT; vy += fy * DT;
  let sp = Math.sqrt(vx * vx + vy * vy);
  if (b.brake > 0) { b.brake--; vx *= 0.93530; vy *= 0.93530; sp *= 0.93530; }
  if (sp > 0 && !b.esc && !b.hop) {
    const fr = !wet ? FRICTION[surf as Exclude<Surface, 'water'>] : b.wade === 1 ? FRICTION.grass : AFLOAT;
    let a = fr.a, k = fr.k;
    if (surf === 'sand' || surf === 'mud' || surf === 'snow') {
      const q = b.mods & MODS.protect ? 0 : b.mods & MODS.terrain ? P.resist * TUNE.terrain : P.resist;
      a = FRICTION.grass.a + (a - FRICTION.grass.a) * q; k = FRICTION.grass.k + (k - FRICTION.grass.k) * q;
    } else if (surf === 'ice') { a *= P.grip; k *= P.grip; } else if (surf === 'tape' && b.mods & MODS.terrain) { a = FRICTION.grass.a + (a - FRICTION.grass.a) * TUNE.terrain; k = FRICTION.grass.k + (k - FRICTION.grass.k) * TUNE.terrain; }
    if (b.mods & MODS.feather && !zone) { a += TUNE.feather.a; k *= TUNE.feather.k; }
    if (b.stuck) { if (!within(b.stuck, x, y)) b.stuck = undefined; else if (!zone) { a += TUNE.glue.a; k += TUNE.glue.k; } }
    if (sp < 230) a *= P.brake;
    if (tick >= b.anchor && !zone) { a += 900; k += 9; if (tick === b.anchor) ev?.(b, 'anchor', tick, x, y, sp); }
    let ns = sp - (a + drag(k, sp) * sp) * DT;
    if (ns < 0) ns = 0;
    if (ns > VCAP) ns = VCAP;
    vx *= ns / sp; vy *= ns / sp; sp = ns;
  }
  // Arrêt : immobile, hors de toute zone à flèches.
  if (sp < 5 && !zone && !b.hop) {
    if (still && flowAt(c, x, y)) { b.wake = true; b.last = surfaceAt(c, x, y); b.x = x; b.y = y; b.vx = b.vy = 0; return; } // sous l'Éclipse, une balle ne s'endort pas sur des flèches : elles la reprennent
    if (b.mods & MODS.oil && flowAt(c, x, y)) { b.mods &= ~MODS.oil; b.last = surfaceAt(c, x, y); b.x = x; b.y = y; b.vx = b.vy = 0; return; } // l'huile s'épuise quand la balle s'arrête : les flèches la reprennent
    // Repartie de l'eau sans avoir rejoint la terre ferme : la bulle a éclaté, elle coule.
    if (wet && b.wade === 1 && !(b.mods & MODS.float)) { ev?.(b, 'splash', tick, x, y, 0); sink(cc, b, x, y, tick); return; }
    halt(b, x, y, tick, false); return;
  }
  // --- Déplacement en sous-pas : jamais plus d'un demi-rayon à la fois, donc aucun mur traversé.
  const tv = Math.sqrt(vx * vx + vy * vy);
  const sub = Math.max(1, Math.ceil((tv * DT) / (b.r < BALL_R ? 2.2 : 3.4))), h = DT / sub;
  for (let i = 0; i < sub; i++) {
    x += vx * h; y += vy * h;
    const gx = x < 0 ? 0 : x >= cc.w ? cc.gx - 1 : Math.floor(x / CELL), gy = y < 0 ? 0 : y >= cc.h ? cc.gy - 1 : Math.floor(y / CELL);
    const cell = cc.grid[gy * cc.gx + gx];
    for (let j = 0; j < cell.length; j++) {
      const s = cc.caps[cell[j]]; if (b.hop && s.low) continue;
      const ex = s.bx - s.ax, ey = s.by - s.ay, l = ex * ex + ey * ey;
      let u = l ? ((x - s.ax) * ex + (y - s.ay) * ey) / l : 0;
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      const dx = x - s.ax - ex * u, dy = y - s.ay - ey * u, R = s.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 >= R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
      x += nx * (R - d); y += ny * (R - d);
      b.wx = nx; b.wy = ny; b.wt = 14;
      const vn = vx * nx + vy * ny;
      if (vn >= 0) continue;
      // Un choc violent rend un peu moins d'énergie qu'une touche légère.
      if (s.k === 'spring') { const k = Math.max(-vn * Math.max(RESSORT.low, RESSORT.gain - RESSORT.use * b.kicks), RESSORT.kick - RESSORT.fade * b.kicks); b.kicks++; vx += (k - vn) * nx; vy += (k - vn) * ny; b.bounces++; ev?.(b, 'spring', tick, x, y, k); continue; }
      let e = s.e >= 1 ? s.e : Math.min(0.97, (s.e + P.bounce + SOFT - HARD * -vn) * (1 + (P.keep ?? 0)));
      if (b.k < 0 && b.mods & MODS.soft) e *= TUNE.soft;
      if (b.strong && vn < -30) { e = 1.25; b.strong = false; }
      vx -= (1 + e) * vn * nx; vy -= (1 + e) * vn * ny;
      if (s.e < 1) { const tvn = vx * nx + vy * ny; vx = (vx - tvn * nx) * SKIM + tvn * nx; vy = (vy - tvn * ny) * SKIM + tvn * ny; }
      if (vn < -12) { b.bounces++; ev?.(b, s.k, tick, x, y, -vn); }
    }
    for (let j = 0; j < movers.length; j++) {
      const m = movers[j], at = tick + (i + 1) / sub;
      for (const s of moverCaps(m, at)) {
        const q = touch(m, s, at, x, y, b.r); if (!q) continue;
        x += q.nx * q.deep; y += q.ny * q.deep;
        const vn = (vx - q.vx) * q.nx + (vy - q.vy) * q.ny;
        if (vn >= 0) continue;
        vx -= 1.75 * vn * q.nx; vy -= 1.75 * vn * q.ny;
        if (vn < -12) { if (!b.nudge) b.bounces++; ev?.(b, 'mover', tick, x, y, -vn); }
      }
    }
    if (movers.length && i === sub - 1) { const q = squeezed(cc, movers, x, y, tick + 1, b.r); if (q) { [x, y] = q; if (vx * vx + vy * vy < 80 * 80) { vx = q[2] * 80; vy = q[3] * 80; } } }
    let [hx, hy] = cc.holes[0], dx = x - hx, dy = y - hy, d2 = dx * dx + dy * dy;
    if (cc.holes.length > 1) { const [X, Y] = cc.holes[1], e = x - X, f = y - Y, q = e * e + f * f; if (q < d2) { hx = X; hy = Y; dx = e; dy = f; d2 = q; } }
    if (d2 < b.miss2) b.miss2 = d2;
    if (d2 < HOLE_R * HOLE_R && !b.hop) {
      const d = Math.sqrt(d2), v = Math.sqrt(vx * vx + vy * vy);
      if (v < b.cap * (1.15 - (0.55 * d) / HOLE_R)) { x = hx; y = hy; ev?.(b, 'hole', tick, x, y, v); b.holed = true; halt(b, x, y, tick, true); return; }
      // Trop rapide : le bord du trou dévie la balle.
      if (d > 0) { vx -= (dx / d) * 3600 * h; vy -= (dy / d) * 3600 * h; }
      if (!b.lip) { b.lip = true; ev?.(b, 'lip', tick, x, y, v); }
    } else b.lip = false;
  }
  if (c.pads && !b.hop) { let on = -1; for (let j = 0; j < c.pads.length; j++) { const p = c.pads[j], R = p.r ?? PAD_R, dx = x - p.a[0], dy = y - p.a[1]; if (dx * dx + dy * dy < R * R) on = j; }
    if (on < 0) b.pad = -1; else if (b.pad !== on) { const p = c.pads[on], dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1], l = Math.sqrt(dx * dx + dy * dy), v = Math.max(125, Math.min(440, Math.sqrt(vx * vx + vy * vy) * KEEP)); b.pad = on; b.air = flight(p); b.x = p.a[0]; b.y = p.a[1]; b.vx = (dx / l) * v; b.vy = (dy / l) * v; ev?.(b, 'leap', tick, x, y, b.air); return; } }
  if (c.portals && !b.hop) {
    // Un téléporteur ne change que la place de la balle : vitesse, direction, élan et atouts sont intacts. Il ne la reprend qu'une fois qu'elle en est sortie.
    const q = portalAt(c, x, y);
    if (!q) b.gate = 0;
    else if (b.gate !== q) {
      const p = c.portals[(q - 1) >> 1], from = q & 1 ? p.a : p.b, to = q & 1 ? p.b : p.a;
      if (q & 1 || p.twoWay) { ev?.(b, 'portal', tick, x, y, 0); x += to[0] - from[0]; y += to[1] - from[1]; b.px = x; b.py = y; b.gate = q & 1 ? q + 1 : q - 1; if (P.port) { vx *= 1 + P.port; vy *= 1 + P.port; } ev?.(b, 'portal', tick, x, y, 1); } else b.gate = q;
    }
  }
  b.x = x; b.y = y; b.vx = vx; b.vy = vy;
  // Sécurité absolue : hors du terrain, la balle revient à son point de départ sans pénalité.
  if (!(x > -5 && y > -5 && x < cc.w + 5 && y < cc.h + 5)) { x = b.ox; y = b.oy; halt(b, x, y, tick, false); }
}

/**
 * Le terrain entre deux tirs : les obstacles mobiles tournent toujours et bousculent les balles posées. Même calcul chez tous les joueurs, les spectateurs, les replays et le serveur,
 * à partir des mêmes positions au même tick : il n'y a rien à échanger. `alone` : les balles ne se touchent pas (tie-break).
 */
export class World {
  tick: number; readonly bodies: Body[]; private cc: Compiled; private alone: boolean;
  constructor(cc: Compiled, balls: Other[], tick: number, alone = false) { this.cc = cc; this.tick = tick; this.alone = alone; this.bodies = balls.map((q) => other(q, cc.c)); }
  /** Une balle peut-elle encore bouger ? Sinon, inutile de calculer. */
  get live() { const l = this.cc.c.movers; if (!l) return false; return this.bodies.some((b) => { if (b.on || b.back) return true; if (b.dead) return false; if (b.risk < 0) b.risk = reach(l, b.x, b.y, b.r); return b.risk > 0; }); }
  get moving() { return this.bodies.some((b) => b.on || b.back); }
  of(k: number) { return this.bodies.find((b) => b.k === k); }
  /** Avance jusqu'à ce tick, ou s'arrête dès que `until` est vrai. */
  run(to: number, ev: ((e: SimEvent) => void) | null = null, until?: () => boolean): boolean {
    const { cc, bodies } = this, c = cc.c, all = c.movers ?? NONE, E: Ev = ev ? (b, k, t, x, y, v) => ev({ k, t, x, y, v, b: b.k }) : null;
    for (; this.tick < to; this.tick++) {
      if (!this.live) { this.tick = to; break; } const t = this.tick;
      for (const b of bodies) if (b.on) step(cc, b, t, all, E);
      strike(cc, bodies, t, E); if (!this.alone && bodies.length > 1 && bodies.some((b) => b.on)) collide(bodies, t, c, E);
      if (until?.()) { this.tick++; return true; }
    }
    return false;
  }
  /** État d'une balle, prêt à être transmis ou rejoué. */
  state(b: Body): { x: number; y: number; vx?: number; vy?: number } { return b.back ? { x: b.back < 0 ? b.nx : b.ox, y: b.back < 0 ? b.ny : b.oy } : { x: b.x, y: b.y, ...rolling(b) }; }
}
