/**
 * Bots. Ils passent par le même simulateur, les mêmes tirs et les mêmes caractéristiques que les humains :
 * ils imaginent des tirs, les simulent, évaluent où la balle finirait, puis tirent avec une main plus ou moins sûre.
 */
import { ACT, BOT_ELO, type PowerId } from './data.ts';
import { teeClamp, teeSpots } from './tee.ts';
import { inPoly, sizeOf, type Course } from './course.ts';
import { BALL_R, compile, drag, FRICTION, forceOf, HZ, MODS, SPIN, SHORT, type Act, type Area, type SimOpts, segDist2, seized, simulate, spread, surfaceAt, type Compiled, type Other, type Params, type Shot, type SimResult } from './physics.ts';

/** Un adversaire est à portée du trou : au premier rentré, il faut tenter sa chance. */
export const CLOSE = 150;
const C = 12, INF = 1e9;
export interface Nav { d: Float32Array; nx: number; ny: number }
const navs = new WeakMap<Course, Nav>();

/** Distance restante jusqu'au trou, en contournant les murs (Dijkstra sur grille). */
export function nav(c: Course): Nav {
  const hit = navs.get(c);
  if (hit) return hit;
  const cc = compile(c), [NX, NY] = sizeOf(c).map((q) => Math.ceil(q / C)), cost = new Float32Array(NX * NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) {
    const px = (x + 0.5) * C, py = (y + 0.5) * C, i = y * NX + x;
    let k = 1;
    if (!inPoly(c.outline, px, py) || c.solids?.some((s) => inPoly(s.p, px, py))) k = 0;
    else {
      const s = surfaceAt(c, px, py);
      if (s === 'water' || cc.caps.some((q) => segDist2(px, py, q) < (q.r + BALL_R - 2) ** 2)) k = 0;
      else if (s === 'sand') k = 2.6; else if (s === 'mud') k = 1.8; else if (s === 'snow') k = 2.3; else if (s === 'tape') k = 5;
      // Une porte souvent fermée « coûte » le temps d'attente moyen.
      if (k) for (const m of c.movers ?? []) if (m.k === 'gate' && segDist2(px, py, { ax: m.a[0], ay: m.a[1], bx: m.b[0], by: m.b[1] }) < 144) k += (1 - m.open / m.period) * 22;
    }
    cost[i] = k;
  }
  const d = new Float32Array(NX * NY).fill(INF), done = new Uint8Array(NX * NY);
  const cell = (x: number, y: number) => Math.min(NY - 1, Math.max(0, Math.floor(y / C))) * NX + Math.min(NX - 1, Math.max(0, Math.floor(x / C)));
  const near = (p: readonly number[]) => {
    let best = cell(p[0], p[1]), bd = INF;
    if (cost[best]) return best;
    for (let i = 0; i < cost.length; i++) if (cost[i]) { const q = (((i % NX) + 0.5) * C - p[0]) ** 2 + ((Math.floor(i / NX) + 0.5) * C - p[1]) ** 2; if (q < bd) { bd = q; best = i; } }
    return best;
  };
  const links = [...(c.pads ?? []).map((p) => [near(p.a), near(p.b), 20]), ...(c.portals ?? []).flatMap((p) => [[near(p.a), near(p.b), 30], ...(p.twoWay ? [[near(p.b), near(p.a), 30]] : [])])];
  d[near(c.target ?? c.hole)] = 0; if (c.hole2) d[near(c.hole2)] = 0;
  for (;;) {
    let u = -1, m = INF;
    for (let i = 0; i < d.length; i++) if (!done[i] && d[i] < m) { m = d[i]; u = i; }
    if (u < 0) break;
    done[u] = 1;
    const ux = u % NX, uy = Math.floor(u / NX);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const x = ux + ox, y = uy + oy;
      if ((!ox && !oy) || x < 0 || y < 0 || x >= NX || y >= NY) continue;
      const v = y * NX + x;
      if (!cost[v] || (ox && oy && (!cost[uy * NX + x] || !cost[y * NX + ux]))) continue;
      const nd = m + C * (ox && oy ? 1.414 : 1) * (cost[u] + cost[v]) * 0.5;
      if (nd < d[v]) d[v] = nd;
    }
    for (const [a, b, k] of links) if (b === u && m + k < d[a]) d[a] = m + k;
  }
  // Cases inaccessibles (contre un mur) : on reprend la meilleure voisine.
  const out = d.slice();
  for (let pass = 0; pass < 2; pass++) { const src = out.slice(); for (let i = 0; i < d.length; i++) if (src[i] >= INF) {
    let m = INF; const ix = i % NX, iy = Math.floor(i / NX);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const x = ix + ox, y = iy + oy; if (x >= 0 && y >= 0 && x < NX && y < NY) m = Math.min(m, src[y * NX + x]); }
    if (m < INF) out[i] = m + 14;
  } }
  const n = { d: out, nx: NX, ny: NY };
  navs.set(c, n);
  return n;
}
/** Distance interpolée en un point. */
export function distAt(n: Nav, x: number, y: number): number {
  const NX = n.nx, NY = n.ny;
  const gx = Math.max(0, Math.min(NX - 1.001, x / C - 0.5)), gy = Math.max(0, Math.min(NY - 1.001, y / C - 0.5));
  const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy;
  let s = 0, w = 0;
  for (const [ox, oy, k] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const v = n.d[(iy + oy) * NX + ix + ox];
    if (v < INF && k > 0) { s += v * k; w += k; }
  }
  return w > 0.01 ? s / w : 900;
}

/** `r` : classement du bot, sur la même échelle que celui des joueurs. `diff` (0 à 4) sert aux récompenses et aux anciens matchs. */
export interface BotCfg { diff: number; profile: number; r?: number; /** adversaire virtuel (rivals.ts) */ id?: string }
/**
 * Ses tirs partent dans la même zone de dispersion que ceux d'un joueur ayant sa Force et sa Précision (voir Runner.scatter).
 * Le reste n'est que du jugement : combien de tirs il imagine, jusqu'où il suit les rebonds, s'il pense au tir d'après, sa lecture de l'angle et son dosage.
 * Tout est interpolé selon son classement : chaque point compte. Les courbes sont réglées pour que 200 points d'écart donnent environ 70 % de victoires, comme le prévoit l'Elo (docs/BOTS.md).
 * Le temps de réaction est le même pour tous : un bon bot n'est jamais avantagé par des réflexes inhumains.
 */
const AT = [800, 1100, 1250, 1420, 1620, 1850, 2100, 2400, 3000];
const CURVES = {
  /** tirs imaginés avant de choisir : il cherche une bonne idée, jamais la meilleure possible */ sims: [20, 60, 100, 140, 185, 230, 290, 370, 460],
  /** erreur d'angle sur un tir direct (rad), dispersion de son équipement comprise. Elle ne disparaît jamais. */ ang: [0.060, 0.050, 0.042, 0.035, 0.029, 0.0235, 0.0185, 0.0142, 0.0095],
  /** erreur de dosage (part) */ pow: [0.24, 0.185, 0.155, 0.128, 0.106, 0.088, 0.071, 0.055, 0.04],
  /** vraies fautes, visibles : personne n'en est à l'abri, même tout en haut */ blunder: [0.28, 0.23, 0.2, 0.17, 0.135, 0.11, 0.09, 0.072, 0.052],
  /** essais de chaque idée avec sa propre main */ robust: [0, 1, 2, 4, 5, 7, 9, 12, 14],
  /** positions d'arrivée dont il étudie le tir suivant */ look: [0, 0, 0, 1, 3, 4, 5, 6, 7],
  /** positions de départ qu'il compare avant de poser sa balle */ spots: [2, 3, 4, 5, 5, 5, 5, 5, 5],
  /** patience devant un obstacle mobile (s) */ wait: [0, 0, 0.4, 0.7, 1, 1.2, 1.4, 1.5, 1.6],
};
type Skill = Record<keyof typeof CURVES, number>;
export const ratingOf = (c: BotCfg) => c.r ?? BOT_ELO[c.diff] ?? BOT_ELO[1];
export function skillOf(r: number): Skill {
  r = Math.max(AT[0], Math.min(AT[AT.length - 1], r)); let i = 0; while (i < AT.length - 2 && r >= AT[i + 1]) i++;
  const f = (r - AT[i]) / (AT[i + 1] - AT[i]), out = {} as Skill;
  for (const k of Object.keys(CURVES) as (keyof Skill)[]) { const [p, q] = [CURVES[k][i], CURVES[k][i + 1]]; out[k] = k === 'ang' || k === 'pow' ? p * (q / p) ** f : p + (q - p) * f; }
  return out;
}
const REACT: [number, number] = [1.3, 3.1];
/** Au tour par tour, seul compte le nombre de tirs : la durée ne fait que départager deux idées équivalentes. */
const TIME = 0.08;
/** Rebonds qu'il sait préparer : aucun pour un débutant, un, puis deux ; un expert en tente parfois un troisième. Au-delà, ce n'est que de la chance. */
export const plannedBounces = (r: number, lucky = 1) => (r < 1100 ? 0 : r < 1500 ? 1 : r < 2000 || lucky > 0.25 ? 2 : 3);
/**
 * Six caractères, sans lien avec le classement : ils changent les choix, pas le niveau.
 * `risk` : crainte de l'eau ; `bounce` : goût des bandes ; `turn` : erreur ajoutée par rebond ; `robust` : prudence ; `atk` : envie de gêner les autres ; `card` : exigence avant de jouer une carte ; `dare` : goût du trou tenté de loin ; `near`, `far` : main de près et de loin.
 */
const STYLE = [
  { risk: 1.9, bounce: -0.25, turn: 1, robust: 3, atk: 0.7, card: 0.8, dare: -0.2, near: 0.95, far: 1 },
  { risk: 0.8, bounce: 0, turn: 1, robust: 0, atk: 2, card: 0.7, dare: 0.1, near: 1, far: 1 },
  { risk: 1, bounce: 0.35, turn: 0.6, robust: 0, atk: 1, card: 0.8, dare: 0, near: 1.05, far: 1 },
  { risk: 1.1, bounce: 0, turn: 1, robust: 1, atk: 1.2, card: 0.35, dare: 0, near: 1, far: 1 },
  { risk: 0.35, bounce: 0.1, turn: 0.9, robust: -2, atk: 1, card: 0.7, dare: 0.5, near: 1.05, far: 0.97 },
  { risk: 1.1, bounce: -0.1, turn: 1, robust: 1, atk: 0.9, card: 0.8, dare: -0.1, near: 0.68, far: 1.15 },
];
export const STYLES = ['Le prudent', 'L’agressif', 'Le technicien', 'Le stratège', 'L’audacieux', 'Le précis'];
/** Caractère d'un adversaire virtuel : toujours le même, tiré de son identité et jamais de ses points. */
export const styleOf = (c: BotCfg) => { if (!c.id) return c.profile % 6; let h = 5381; for (const q of c.id) h = (Math.imul(h, 33) ^ q.charCodeAt(0)) >>> 0; return (h ^ (h >>> 7)) % 6; };
export interface BotView {
  c: Course; x: number; y: number; /** premier tick où la balle est jouable */ from: number;
  P: Params; cfg: BotCfg; /** son équipe */ t?: number; /** il joue en équipe (2v2, 3v3) */ squad?: boolean; /** masque des pouvoirs « prochain tir » disponibles */ mods: number;
  /** un adversaire est tout près du trou : le bot accepte plus de risque */ behind: boolean;
  /** autres balles posées, visibles de tous : elles peuvent gêner, ou être chassées */ others?: (Other & { foe: boolean; /** Bouclier : prendre sa place coûte la vie */ gar?: boolean })[];
  /** départage : centre de la cible. Le bot cherche alors à s'y arrêter au plus près. */ target?: [number, number];
  /** sa balle est à poser : zone de départ, et balles déjà présentes */ place?: { taken: [number, number][] };
  /** mode Mort : une balle adverse poussée dans l'eau repart de la zone de départ si sa place est prise */ mort?: boolean;
  /** son dernier essai de la manche : une balle est déjà rentrée, il faut rentrer la sienne maintenant */ last?: boolean;
  /** en équipe : un équipier a déjà rentré sa balle, et ces adversaires (`k`) peuvent encore répondre. Rentrer la sienne n'apporte plus rien, il faut les gêner. */
  guard?: number[];
  /** pouvoirs déjà sur sa balle (Colosse) et zones posées sur le terrain : il les voit comme tout le monde */ own?: number; areas?: readonly Area[];
  /** tirs de suite tombés à l'eau depuis cet endroit : il se méfie de plus en plus et change d'idée */ wet?: number;
  /** forme du jour, tirée au sort au début de la rencontre et sans lien avec le joueur d'en face : sa main tremble un peu plus (> 1) ou un peu moins */ form?: number;
  /** simple comparaison de positions : réflexion abrégée */ brief?: boolean;
}
export type Rng = () => number;
const gauss = (r: Rng) => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) * 1.41; };

/** Estimation du temps restant (s) après un tir. */
function value(n: Nav, cc: Compiled, r: SimResult, from: number, risk: number, sees: boolean): number {
  const t = (TIME * (r.end - from)) / HZ;
  if (r.holed) return t;
  let v = t + (r.water ? 1.2 * risk : 0);
  const d = distAt(n, r.x, r.y);
  v += 1.7 + d / 170;
  if (!r.water && sees && d < 260 && !cc.holes.some((q) => clear(cc, r.x, r.y, q[0], q[1]))) v += 0.55;
  if (sees) { const s = surfaceAt(cc.c, r.x, r.y); if (s === 'sand' || s === 'mud' || s === 'snow') v += 0.5; else if (s === 'tape') v += 1.1; }
  if (!r.stopped) v += 2;
  return v;
}
/** Part des occasions où un adversaire virtuel pense à pousser la balle d'un équipier dans le trou. Réglé pour qu'il le fasse vraiment une fois sur cinq. */
const HELP = 0.5;
export function clear(cc: Compiled, x0: number, y0: number, x1: number, y1: number): boolean {
  const l = Math.sqrt((x1 - x0) ** 2 + (y1 - y0) ** 2), n = Math.ceil(l / 6);
  for (let i = 1; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    for (const q of cc.caps) if (segDist2(x, y, q) < (q.r + BALL_R - 0.5) ** 2) return false;
    if (surfaceAt(cc.c, x, y) === 'water') return false;
  }
  return true;
}
/** Vitesse initiale nécessaire pour parcourir d sur l'herbe. */
const ROLL: number[] = [];
/** Distance parcourue sur l'herbe par une balle lancée à cette vitesse, avec le vrai freinage de la physique (table par pas de 10 u/s). */
function rollOf(v: number): number {
  const { a, k } = FRICTION.grass; if (!ROLL.length) { let d = 0; ROLL.push(0); for (let u = 5; u < 3300; u += 10) ROLL.push((d += (u * 10) / (a + drag(k, u) * u))); }
  const i = Math.min(ROLL.length - 2, Math.floor(v / 10)); return ROLL[i] + (ROLL[i + 1] - ROLL[i]) * (v / 10 - i);
}
function speedFor(d: number, P: Params): number {
  let lo = 0, hi = P.vmax;
  for (let i = 0; i < 14; i++) { const v = (lo + hi) / 2; if (rollOf(v) < d) lo = v; else hi = v; }
  return hi;
}
interface Cand { a: number; p: number; w: number; s: number; mods: number; r: SimResult; /** score de recherche : une trajectoire qui frôle le trou mérite d'être affinée */ q: number }

/** Tir décidé. `sit` : ses gestes de placement, [x, y, tick], dans l'ordre ; `at` : la place retenue ; `aim` : début de la visée. */
export interface Plan { shot: Shot; expected: number; at?: [number, number]; sit?: [number, number, number][]; aim?: number }
/**
 * Rythme d'un adversaire virtuel : certains posent leur balle et tirent vite, d'autres hésitent, corrigent leur place ou leur visée.
 * Propre à chacun, et sans lien avec son niveau : personne n'est avantagé.
 */
export const paceOf = (c: BotCfg) => { let h = 7; for (const q of c.id ?? 'x' + c.profile) h = (h * 31 + q.charCodeAt(0)) >>> 0; const base = [1.15, 0.85, 1.05, 1.2, 0.72, 1.1][styleOf(c)]; return { tempo: base * (0.8 + ((h % 41) / 40) * 0.45), doubt: Math.min(0.75, [0.55, 0.2, 0.45, 0.5, 0.12, 0.4][styleOf(c)] + ((h >> 6) % 20) / 100) }; };
/** Générateur : rend la main après chaque petit lot de simulations, pour ne jamais bloquer le serveur. */
/** Réflexion en cours, sauvegardée d'une requête à l'autre : un processus coupé reprend ici au lieu de tout recommencer.
 *  `spots`, `k`, `b`, `at` : positions de départ, déjà comparées ou choisie. `n`, `c` : tirs déjà imaginés, et les meilleurs (angle, force, attente, atouts). */
export interface Memo { key: string; spots?: [number, number][]; k?: number; b?: number; at?: [number, number]; n?: number; c?: [number, number, number, number][] }
/** Ticks de physique qu'un bot peut imaginer pour un tir, et pour comparer une position de départ. Seuls les très longs roulements des meilleurs l'atteignent. */
const EFFORT = 260_000, GLANCE = 38_000;
export function* think(v: BotView, rnd: Rng, memo?: Memo): Generator<void, Plan> {
  if (v.place) {
    // Il compare plusieurs positions de départ en imaginant quelques tirs depuis chacune, garde la meilleure, puis réfléchit vraiment.
    const spots = teeSpots(v.c, Math.round(skillOf(ratingOf(v.cfg)).spots), rnd, v.place.taken); let at = memo?.at ?? spots[0], b = memo?.b ?? INF; if (memo?.spots) spots.splice(0, spots.length, ...memo.spots); else if (memo) memo.spots = [...spots];
    if (spots.length > 1) for (let k = memo?.k ?? 0; k < spots.length; k++) { const [x, y] = spots[k], r = yield* think({ ...v, place: undefined, x, y, mods: 0, brief: true }, rnd); if (r.expected < b) { b = r.expected; at = [x, y]; } if (memo) { memo.k = k + 1; memo.b = b; memo.at = at; } }
    // Il regarde le terrain, pose sa balle, et parfois se ravise avant de viser.
    const { tempo, doubt } = paceOf(v.cfg), sit: [number, number, number][] = []; let t = v.from + Math.round((0.35 + rnd() * 1.25) * tempo * HZ);
    if (rnd() < doubt) { const other = spots.length > 1 && rnd() < 0.5 ? spots[1 + Math.floor(rnd() * (spots.length - 1))] : teeClamp(v.c, at[0] + (rnd() - 0.5) * 46, at[1] + (rnd() - 0.5) * 26, v.place.taken); if (Math.hypot(other[0] - at[0], other[1] - at[1]) > 7) { sit.push([other[0], other[1], t]); t += Math.round((0.5 + rnd() * 0.8) * tempo * HZ); } }
    sit.push([at[0], at[1], t]); return { ...(yield* think({ ...v, place: undefined, x: at[0], y: at[1], from: t }, rnd, memo)), at, sit };
  }
  const lv = ratingOf(v.cfg), sk = skillOf(lv), st = STYLE[styleOf(v.cfg)], cc = compile(v.c), n = nav(v.c), goal = v.target;
  yield;
  const pace = paceOf(v.cfg), look = Math.round((0.25 + rnd() * 0.75) * pace.tempo * HZ), mull = rnd() < 0.12 + pace.doubt * 0.45 ? 0.8 + rnd() * 2.2 : 0, delay = look + Math.round((mull + Math.max(0.8, (REACT[0] + rnd() * (REACT[1] - REACT[0])) * pace.tempo * 0.82 + (rnd() < pace.doubt * 0.6 ? 0.9 : 0))) * HZ), t0 = v.from + delay;
  const wet = Math.min(4, v.wet ?? 0), risk = st.risk * (v.behind && !wet ? 0.5 : 1) + 1.3 * wet, sees = lv >= 1220, sims = Math.round(v.brief ? Math.max(24, sk.sims * 0.22) : sk.sims), maxB = plannedBounces(lv, rnd()), form = v.form ?? 1;
  // Deux trous : il vise celui qu'il voit, sinon le plus proche.
  const far = (q: readonly number[]) => Math.hypot(q[0] - v.x, q[1] - v.y) + (clear(cc, v.x, v.y, q[0], q[1]) ? 0 : 400), [tx, ty] = goal ?? (cc.holes.length > 1 && far(cc.holes[1]) < far(cc.holes[0]) ? cc.holes[1] : cc.holes[0]), hx = tx - v.x, hy = ty - v.y, hd = Math.sqrt(hx * hx + hy * hy), ha = Math.atan2(hy, hx);
  const cur = goal ? hd : distAt(n, v.x, v.y), cands: Cand[] = [];
  const aim = (a: number, p: number, tick: number, mods: number): Shot => {
    p = Math.max(0.04, Math.min(1, p));
    let dx = Math.round(Math.cos(a) * p * 1000), dy = Math.round(Math.sin(a) * p * 1000);
    while (dx * dx + dy * dy > 1e6) { dx -= Math.sign(dx); dy -= Math.sign(dy); }
    return { tick, dx, dy, mods };
  };
  const mk = (a: number, p: number, w: number, mods: number) => aim(a, p, t0 + Math.round(w * HZ), mods);
  /** Après les rebonds qu'il prépare, il devine encore à peu près où la balle s'arrêtera, sans jamais compter sur un trou rentré ainsi. */
  const vague = lv < 1000 ? 1 : lv < 1300 ? 2 : 4;
  let ticks = 0; const most = v.brief ? GLANCE : EFFORT;
  const run = (a: number, p: number, w: number, mods: number) => { const s = mk(a, p, w, mods | (v.own ?? 0)), o: SimOpts = { others: v.others, t: v.t, ...(v.areas ? { areas: v.areas } : {}) }; let r = simulate(cc, v.x, v.y, s, v.P, { maxBounces: maxB + vague, ...o }); if (r.holed && r.bounces > maxB) r = simulate(cc, v.x, v.y, s, v.P, { maxBounces: maxB, ...o }); ticks += r.end - s.tick; return r; };
  /** Effet du tir sur les autres balles : écarter un adversaire du trou est utile, l'y pousser ne l'est pas. Un partenaire, c'est l'inverse. */
  const atk = sees ? 0.2 + 0.5 * Math.min(1, (lv - 1220) / 500) + (v.squad ? 0.35 * Math.max(0, Math.min(1, (lv - 1720) / 500)) : 0) : 0;
  const dStart = v.others?.length ? distAt(n, v.c.start[0], v.c.start[1]) : 0;
  /** Un adversaire coulé revient à sa place, sauf si l'un des nôtres s'y est arrêté. */
  const ousted = (r: SimResult, q: SimResult['others'][number]) => { const t = (k: number) => v.others!.find((z) => z.k === k)?.t; return !!v.mort && seized(r, q, -1, (k) => k === -1 || t(k) !== t(q.k)); };
  /** Une balle poussée dans le trou est rentrée, avec les tirs de son propriétaire : un cadeau pour son camp. On évite d'y envoyer un adversaire. Pour un équipier, l'idée ne vient qu'une fois sur quelques-unes (HELP), et jamais si sa propre balle rentre : le choix, tiré de la position, reste le même si la réflexion est interrompue. */
  const kind = ((Math.round(v.x * 16) * 73856093) ^ (Math.round(v.y * 16) * 19349663)) >>> 0, helps = (kind % 1000) / 1000 < HELP;
  const gift = (r: SimResult) => { let s = 0; if (!goal && lv >= 700) for (const q of r.others) if (q.holed) s += v.others!.find((z) => z.k === q.k)!.foe ? 4 : helps && !r.holed ? -2.5 : 0; return s; };
  const table = (r: SimResult) => { let s = 0; if (atk) for (const q of r.others) if (q.hit) { const o = v.others!.find((z) => z.k === q.k)!, d0 = distAt(n, o.x, o.y); s += (o.foe ? 1 : -1) * (q.killed ? -Math.max(0.6, (dStart - d0) / 170 + 1) : q.water ? (o.foe && ousted(r, q) ? (o.gar ? Math.max(0.6, (dStart - distAt(n, r.x, r.y)) / 170 + 1) : -Math.max(0.6, (dStart - d0) / 170 + 1)) : 0) : q.holed ? 0 : (d0 - distAt(n, q.x, q.y)) / 170); } return s * atk * st.atk + gift(r); };
  /** Départage : seule compte la distance finale au centre de la cible (en contournant les murs s'il ne la voit pas), le temps n'a aucune valeur. */
  const near = (r: SimResult) => (r.water || !r.stopped ? 50 : 0) + (clear(cc, r.x, r.y, tx, ty) ? Math.sqrt((r.x - tx) ** 2 + (r.y - ty) ** 2) : 40 + distAt(n, r.x, r.y)) / 20;
  // Défendre l'avance : pousser les adversaires qui peuvent encore répondre (dans l'eau si possible, jamais dans le trou), ou poser sa balle entre eux et le trou. Un débutant n'y pense pas.
  const foes = v.guard?.length && lv >= 1300 && !v.brief && !goal ? (v.others ?? []).filter((o) => v.guard!.includes(o.k)) : [], guard = foes.length > 0;
  const hinder = (r: SimResult) => {
    let s = 3 + (r.water ? 0.3 : 0);
    for (const o of foes) {
      const q = r.others.find((z) => z.k === o.k), x = q?.x ?? o.x, y = q?.y ?? o.y; if (q?.holed) { s += 4; continue; } if (q?.water && ousted(r, q)) { s += o.gar ? 2 : -2; continue; }
      const d = distAt(n, x, y); s -= Math.min(2, d / 260); if (d > 420 || r.holed || r.water || !clear(cc, x, y, tx, ty)) continue;
      if (segDist2(r.x, r.y, { ax: x, ay: y, bx: tx, by: ty }) < (2 * BALL_R) ** 2 && Math.hypot(r.x - x, r.y - y) > 2 * BALL_R) s -= 0.9;
    }
    return s;
  };
  /** Son caractère : goût des bandes, du trou tenté de loin. À résultat comparable seulement. */
  const taste = (r: SimResult) => (r.water ? 0 : -st.bounce * Math.min(2, r.bounces)) - (r.holed && hd > 140 ? st.dare : 0);
  /** Son jeu d'équipe : ne pas s'arrêter sur la route d'un équipier vers le trou, et plutôt sur celle d'un adversaire. */
  const block = (r: SimResult) => { if (!v.squad || !sees || r.holed || r.water) return 0; let s = 0; for (const o of v.others ?? []) { const q = r.others.find((z) => z.k === o.k), x = q?.x ?? o.x, y = q?.y ?? o.y, l = Math.hypot(tx - x, ty - y); if (q?.holed || q?.water || l > 340 || Math.hypot(r.x - x, r.y - y) < 2 * BALL_R || Math.hypot(r.x - tx, r.y - ty) > l) continue; if (segDist2(r.x, r.y, { ax: x, ay: y, bx: tx, by: ty }) < (2 * BALL_R) ** 2) s += o.foe ? -0.3 : 0.55; } return s; };
  const score = (r: SimResult, w: number) => (guard ? hinder(r) : goal ? near(r) : v.last ? final(r) : TIME * w + value(n, cc, r, t0 + w * HZ, risk, sees) + table(r) + block(r) + taste(r) + 0.15 * Math.max(0, r.bounces - maxB));
  /** Dernier essai : rentrer passe avant tout ; à défaut, finir près du trou, car la distance départage les équipes. */
  const final = (r: SimResult) => (r.holed ? 0 : 3 + (r.water ? 0.4 : 0) + distAt(n, r.x, r.y) / 400) + (table(r) - gift(r)) * 0.4 + gift(r);
  const evalAt = (a: number, p: number, w: number, mods: number) => score(run(a, p, w, mods), w);
  let used = 0;
  /** Huile disponible, et assez de surfaces spéciales pour qu'elle vaille la peine d'y penser. */
  const slick = !goal && lv >= 1150 && !!(v.mods & MODS.oil) && (!!v.c.forces?.length || !!v.c.grounds?.some((g) => g.s !== 'grass' && g.s !== 'water')), oilCost = 0.75 * st.card;
  const test = (a: number, p: number, w: number, mods = 0) => { p = Math.max(0.05, Math.min(1, p)); used++; const r = run(a, p, w, mods), s = score(r, w) + (mods & (MODS.oil | MODS.kill | MODS.swap) ? oilCost : 0); cands.push({ a, p, w, s, mods, r, q: s - (sees && !goal && !guard && !r.holed && r.miss < 70 ? 1.3 * (1 - r.miss / 70) : 0) }); };
  // Il n'attend que s'il y a une raison d'attendre : un obstacle mobile ou une force intermittente.
  const timed = !goal && (!!v.c.movers?.length || !!v.c.forces?.some((f) => f.pulse)), wait = () => (timed && sk.wait && rnd() < 0.6 ? rnd() * sk.wait : 0);
  /** Note l'avancement tous les 60 tirs ; à la reprise, seules les meilleures idées sont rejouées. */
  const note = () => { if (memo && used - (memo.n ?? 0) >= 60) { memo.n = used; memo.c = [...cands].sort((a, b) => a.q - b.q).slice(0, 24).map((c) => [c.a, c.p, c.w, c.mods]); } };
  const back = memo?.c ? memo.n! : 0; if (back) { for (const c of memo!.c!) test(...c); yield; used = back; }
  // 1. Tir direct vers le but, dosé.
  const base = speedFor(hd, v.P) / v.P.vmax;
  if (!back && (goal || clear(cc, v.x, v.y, tx, ty))) { for (const k of goal ? [0.92, 1, 1.08] : [1.0, 1.12, 1.25]) { test(ha, base * k, 0); if (slick) test(ha, base * k, 0, MODS.oil); } yield; }
  // 2. Vers le point le plus lointain visible sur le chemin du trou.
  if (!back && (!goal || !clear(cc, v.x, v.y, tx, ty))) {
    const [wx, wy] = waypoint(cc, n, v.x, v.y);
    if (wx !== v.x || wy !== v.y) {
      const a = Math.atan2(wy - v.y, wx - v.x), p = speedFor(Math.sqrt((wx - v.x) ** 2 + (wy - v.y) ** 2), v.P) / v.P.vmax;
      for (const k of [0.85, 1, 1.2]) for (const o of [-0.06, 0, 0.06]) { test(a + o, p * k, 0); if (slick && !o) test(a, p * k, 0, MODS.oil); if (used % 3 === 0) yield; }
    }
  }
  // 2 bis. Jeu de billard en équipe : à partir d'un bon niveau, il vise exprès les autres balles, pour chasser un adversaire bien placé ou pousser un équipier vers le trou.
  // Seul, il le fait aussi quand un adversaire est posé devant l'eau : le pousser en prenant sa place l'élimine.
  const wetPast = (x: number, y: number, ux: number, uy: number, reach: number) => { for (let d = 14; d < reach; d += 9) { const X = x + ux * d, Y = y + uy * d; if (!inPoly(v.c.outline, X, Y)) return false; if (surfaceAt(v.c, X, Y) === 'water') return true; } return false; };
  const push = (o: { x: number; y: number }, x = v.x, y = v.y) => { const l = Math.hypot(o.x - x, o.y - y) || 1; return l < 420 && wetPast(o.x, o.y, (o.x - x) / l, (o.y - y) / l, 130); };
  const hunt = !!v.mort && lv >= 1450;
  if ((v.squad ? lv >= 1350 : hunt && v.others?.some((o) => o.foe && push(o))) && !goal && !v.brief && !back && v.others?.length) {
    const depth = Math.min(1, (lv - 1350) / 700), plans = v.others.map((o) => ({ o, d0: distAt(n, o.x, o.y) })).filter(({ o, d0 }) => (o.foe ? (v.squad && d0 < 90 + 240 * depth) || (hunt && push(o)) : d0 > 25) && clear(cc, v.x, v.y, o.x, o.y)).sort((a, b) => a.d0 - b.d0).slice(0, 1 + Math.round(2 * depth));
    for (const { o } of plans) {
      // Équipier : le point de choc qui l'envoie vers le trou. Adversaire : plein centre, puis les deux côtés.
      const l = Math.hypot(tx - o.x, ty - o.y) || 1, ux = (tx - o.x) / l, uy = (ty - o.y) / l, pts = o.foe ? [[0, 0], [uy * 0.9, -ux * 0.9], [-uy * 0.9, ux * 0.9]] : [[-ux * 1.9, -uy * 1.9], [-ux * 1.5, -uy * 1.5]];
      for (const [px, py] of pts) { const X = o.x + px * BALL_R - v.x, Y = o.y + py * BALL_R - v.y, a = Math.atan2(Y, X), p = speedFor(Math.hypot(X, Y), v.P) / v.P.vmax; for (const k of o.foe ? [1.5, 2.3] : [1.25, 1.6]) test(a, p * k, 0); yield; }
    }
  }
  // Assassin ou Échange en main : il vise les adversaires mieux placés que lui, s'il a une ligne de tir.
  const blade = v.mods & MODS.swap || v.mods & MODS.kill, hunts = !!blade && !goal && !v.brief && lv >= 1200;
  if (hunts && !back) for (const o of (v.others ?? []).filter((o) => o.foe && clear(cc, v.x, v.y, o.x, o.y)).sort((a, b) => distAt(n, a.x, a.y) - distAt(n, b.x, b.y)).slice(0, 2)) { const l = Math.hypot(o.x - v.x, o.y - v.y) || 1, a = Math.atan2(o.y - v.y, o.x - v.x), p = speedFor(l, v.P) / v.P.vmax; for (const k of [1.15, 1.6, 2.2]) for (const e of [0, BALL_R / l, -BALL_R / l]) test(a + e, p * k, 0, blade); yield; }
  // 2 ter. Il protège l'avance de son équipe : choc sur l'adversaire le plus menaçant, ou balle posée sur sa route.
  if (guard && !back) for (const o of [...foes].sort((a, b) => distAt(n, a.x, a.y) - distAt(n, b.x, b.y)).slice(0, 3)) {
    const l = Math.hypot(o.x - v.x, o.y - v.y) || 1, a = Math.atan2(o.y - v.y, o.x - v.x), p = speedFor(l, v.P) / v.P.vmax; for (const k of [1.5, 2.3]) for (const e of [0, BALL_R / l, -BALL_R / l]) test(a + e, p * k, 0); yield;
    for (const t of [0.4, 0.65, 0.85]) { const X = o.x + (tx - o.x) * t - v.x, Y = o.y + (ty - o.y) * t - v.y; test(Math.atan2(Y, X), speedFor(Math.hypot(X, Y), v.P) / v.P.vmax, 0); } yield;
  }
  // 3. Exploration : tout le cercle. C'est là qu'il découvre bandes, raccourcis et portails.
  const explore = Math.floor(sims * 0.55), rays = Math.max(10, Math.floor(explore / 3)), off = rnd();
  for (let i = 0; used < explore; i++) {
    const a = ((i + off) / rays) * Math.PI * 2 + (rnd() - 0.5) * 0.1;
    test(a, i < rays && !goal ? 1 : 0.2 + rnd() * 0.8, wait(), slick && i % 3 === 2 ? MODS.oil : 0);
    note(); if (used % 3 === 0) yield;
  }
  // Sur un grand terrain, ou après un plongeon, il met de côté quelques plans au sec vraiment différents : l'affinage ne garderait que des copies d'une seule idée, et il s'entêterait sur un raccourci que sa main ne tient pas.
  const plans: Cand[] = []; if (sees && !goal && (v.c.size || wet)) for (const c of [...cands].sort((a, b) => a.q - b.q)) { if (!c.r.water && c.r.stopped && plans.every((q) => Math.abs(Math.atan2(Math.sin(q.a - c.a), Math.cos(q.a - c.a))) > 0.28)) plans.push(c); if (plans.length > 5) break; }
  // 4. Raffinement des meilleures idées, de plus en plus fin.
  let sig = Math.max(0.008, 0.12 * 0.985 ** Math.max(0, back - explore));
  while (used < sims && ticks < most) {
    cands.sort((a, b) => a.q - b.q);
    if (cands.length > 120) cands.length = 120;
    const c = cands[Math.floor(rnd() * rnd() * Math.min(10, cands.length))];
    test(c.a + gauss(rnd) * sig, c.p * (1 + gauss(rnd) * sig), Math.max(0, c.w + (c.w ? gauss(rnd) * sig : 0)), c.mods);
    sig = Math.max(0.008, sig * 0.985); note();
    if (used % 3 === 0) yield;
  }
  cands.sort((a, b) => a.s - b.s);
  // Son classement fixe sa précision totale : mieux équipé, il doit moins à sa main, et inversement. Deux bots de même classement se valent donc.
  const reach = Math.min(1, hd / 320), touch = (st.near + (st.far - st.near) * reach) * form;
  const hand = (p: number) => { const g = 0.41 * spread(v.P, p); return Math.sqrt(Math.max((0.35 * sk.ang) ** 2, sk.ang ** 2 - g ** 2)); }, close = Math.min(1, 0.35 + cur / 260);
  /** Terrain à lire en plus de la distance : sable, glace, neige, pentes ou courants sur la route. Il s'y trompe davantage. */
  const rough = (c: Cand) => { let k = 0; for (let i = 1; i <= 5; i++) { const x = v.x + ((c.r.x - v.x) * i) / 5, y = v.y + ((c.r.y - v.y) * i) / 5, q = surfaceAt(v.c, x, y); if (q !== 'grass' && q !== 'water') k++; else if (v.c.forces?.some((f) => 'rect' in f && f.rect && x > f.rect[0] && x < f.rect[0] + f.rect[2] && y > f.rect[1] && y < f.rect[1] + f.rect[3])) k++; } return k / 5; };
  /** Ampleur de ses erreurs sur ce tir : son niveau, sa forme, la distance, et surtout ce que le tir a de difficile. Chaque rebond prévu multiplie l'incertitude. */
  const errs = (c: Cand): [number, number] => { const b = Math.min(4, c.r.bounces), g = rough(c); return [hand(c.p) * close * touch * (1 + 0.45 * st.turn * b), sk.pow * touch * (0.6 + 0.4 * reach) * (1 + 0.25 * st.turn * b + 0.7 * g)]; };
  // 5. Anticipation : d'où il arriverait, quel serait son meilleur tir suivant ? Une approche bien placée vaut mieux qu'une approche proche.
  const picked: Cand[] = [], keep = Math.min(12, Math.max(1, Math.round(2 + sk.robust * (v.brief ? 0.4 : 1))));
  // Parmi les tirs qui rentrent, il garde d'abord ceux dont les voisins rentrent aussi, pas les plus violents.
  const cup = sees && !goal && !guard;
  if (cup) for (const c of cands) { let h = 0, m = 0; if (c.r.holed) for (const o of cands) if (Math.abs(o.a - c.a) < 0.02 && Math.abs(o.p - c.p) < 0.06) { if (o.r.holed) h++; else m++; } c.q = c.s - (h ? 0.8 * (h / (h + m + 2)) : 0); }
  if (cup) cands.sort((a, b) => a.q - b.q);
  for (const c of cands) { if (picked.every((q) => Math.abs(q.a - c.a) > 0.025 || Math.abs(q.p - c.p) > 0.04)) picked.push(c); if (picked.length >= keep) break; }
  for (const c of plans) if (picked.every((q) => Math.abs(Math.atan2(Math.sin(q.a - c.a), Math.cos(q.a - c.a))) > 0.28)) picked.push(c);
  // Le même tir en plus doux rentre-t-il aussi ? Trop appuyée, une balle saute par-dessus le trou à la moindre erreur.
  if (cup) {
    const soft: Cand[] = [], n0 = cands.length;
    for (const c of picked.filter((q) => q.r.holed).slice(0, 2)) for (const k of [0.88, 0.76, 0.64]) test(c.a, c.p * k, c.w, c.mods);
    for (const c of cands.slice(n0)) if (c.r.holed) soft.push(c);
    if (soft.length) { picked.length = Math.max(Math.min(picked.length, 2), Math.min(picked.length, keep - soft.length)); picked.push(...soft); yield; }
  }
  const next = (r: SimResult): number => {
    const from = r.end + Math.round(1.4 * HZ), far = distAt(n, r.x, r.y) / 330; let m = INF; // plus il est loin, moins le tir suivant est sûr
    const go = (a: number, p: number) => { const q = simulate(cc, r.x, r.y, aim(a, p, from, 0), v.P, { maxBounces: maxB + 1 }); m = Math.min(m, 1.7 + far + value(n, cc, q, from, risk, true)); };
    if (clear(cc, r.x, r.y, tx, ty)) { const d = Math.sqrt((tx - r.x) ** 2 + (ty - r.y) ** 2), p = speedFor(d, v.P) / v.P.vmax, a = Math.atan2(ty - r.y, tx - r.x); go(a, p * 1.08); go(a, p * 1.25); if (m < 2 + far) return m; }
    const [wx, wy] = waypoint(cc, n, r.x, r.y); if (wx !== r.x || wy !== r.y) go(Math.atan2(wy - r.y, wx - r.x), speedFor(Math.sqrt((wx - r.x) ** 2 + (wy - r.y) ** 2), v.P) / v.P.vmax);
    for (let i = 0, o = rnd(); i < 14; i++) go(((i + o) / 14) * Math.PI * 2, i % 2 ? 1 : 0.6);
    return m;
  };
  if (!goal && !guard && !v.brief && !v.last) for (const c of picked.slice(0, Math.round(sk.look))) if (!c.r.holed && c.r.stopped) { c.s = (TIME * (c.r.end - t0)) / HZ + (c.r.water ? 1.2 * risk : 0) + table(c.r) + next(c.r); yield; }
  // 5 bis. À haut niveau, il regarde aussi ce que les adversaires pourront faire ensuite : ne pas s'arrêter là où l'on peut le pousser à l'eau, et couvrir ses équipiers.
  if (hunt && lv >= 1600 && !v.brief && !goal && !guard && !v.last && v.others?.length) {
    const care = Math.min(1, (lv - 1500) / 600) * (v.behind ? 0.4 : 1), foes = v.others.filter((o) => o.foe), mates = v.others.filter((o) => !o.foe);
    for (const c of picked) if (!c.r.holed) {
      const now = (o: { k: number; x: number; y: number }) => { const q = c.r.others.find((z) => z.k === o.k); return q ? (q.water || q.holed ? null : { x: q.x, y: q.y }) : { x: o.x, y: o.y }; }, f = foes.map(now).filter((o) => o !== null), me = { x: c.r.x, y: c.r.y };
      const threat = (p: { x: number; y: number }) => (f.some((q) => push(p, q.x, q.y) && clear(cc, q.x, q.y, p.x, p.y)) ? 1 : 0);
      c.s += care * 0.45 * threat(me); for (const m of mates) { const p = now(m); if (p) c.s += care * 0.25 * threat(p); }
    }
    yield;
  }
  // 6. Il préfère un tir qui reste bon partout dans sa zone de dispersion.
  picked.sort((a, b) => a.s - b.s); let best = picked[0], sure = best.s;
  const rob = Math.max(0, Math.round(sk.robust ? sk.robust * (v.brief ? 0.4 : 1) + st.robust : 0)) + 3 * wet + (v.c.size && sees ? 3 : 0);
  if (rob) {
    let bs = INF;
    for (const c of picked) {
      let s = c.s; const [sa, sp] = errs(c);
      for (let i = 0; i < rob; i++) { s += evalAt(c.a + gauss(rnd) * sa + (rnd() + rnd() - 1) * spread(v.P, c.p), c.p * (1 + gauss(rnd) * sp), c.w, c.mods) + (c.mods ? oilCost : 0); if (i % 3 === 2) yield; }
      s = s / (rob + 1) + gauss(rnd) * 0.1; // deux idées qui se valent : il ne sait pas toujours laquelle est la bonne
      if (s < bs) { bs = s; best = c; sure = s; }
    }
  }
  // 7. Un pouvoir n'est dépensé que s'il change vraiment le résultat.
  let mods = best.mods;
  if (v.mods && !mods && !goal && lv >= 1200) {
    const need = st.card, s0 = evalAt(best.a, best.p, best.w, 0); let b = s0 - need;
    for (const m of [MODS.boost, MODS.protect, MODS.bounce, MODS.assist, MODS.shield, MODS.soft, MODS.thaw, MODS.terrain, MODS.mini, MODS.magnet, ...(v.others?.length ? [MODS.ghost, MODS.heavy, MODS.kill, MODS.swap] : [])]) if (v.mods & m) { const s = evalAt(best.a, best.p, best.w, m); if (s < b) { mods = m; b = s; } }
    // Effet latéral : il compense la courbe en visant à côté. Poids plume : il appuie davantage.
    if (v.mods & SPIN) for (const m of [MODS.spinL, MODS.spinR]) for (const d of [0.1, 0.2, 0.3]) { const a = best.a + (m === MODS.spinL ? d : -d), s = evalAt(a, best.p, best.w, m); if (s < b) { mods = m; b = s; best = { ...best, a }; } }
    if (v.mods & MODS.feather) for (const k of [1.25, 1.45, 1.7]) { const q = Math.min(1, best.p * k), s = evalAt(best.a, q, best.w, MODS.feather); if (s < b + 0.15) { mods = MODS.feather; b = s; best = { ...best, p: q }; } }
    if (!mods && v.mods & MODS.micro && hd < 130 && hd > 45 && forceOf(best.p * v.P.vmax) <= SHORT && rnd() < 0.5) mods = MODS.micro;
    // Incoulable : il essaie son tir avec sa propre dispersion ; s'il finit trop souvent à l'eau, il s'assure.
    if (!mods && v.mods & MODS.float) { let w = 0; const [sa, sp] = errs(best); for (let i = 0; i < 9; i++) if (run(best.a + gauss(rnd) * sa + (rnd() + rnd() - 1) * spread(v.P, best.p), best.p * (1 + gauss(rnd) * sp), best.w, 0).water) w++; if (w >= 3 - Math.min(1, wet)) mods = MODS.float; }
    // Répulsion : bien placé près du trou, ou entouré d'adversaires à repousser.
    if (!mods && v.mods & MODS.repel && !v.last) { const r = run(best.a, best.p, best.w, MODS.repel), foe = (v.others ?? []).filter((o) => o.foe); if (foe.length && !r.holed && !r.water && (table(r) < -0.35 || (distAt(n, r.x, r.y) < 170 && foe.some((o) => distAt(n, o.x, o.y) < 420)))) mods = MODS.repel; }
    yield;
  }
  // 8. Sa main. Erreur d'angle et de dosage, selon son niveau, sa forme et la difficulté du tir. La dispersion s'ajoute au moment du tir, comme pour tout le monde, et plus rien ne corrige la balle ensuite.
  // Vraie faute : angle mal lu ou force mal dosée, assez pour manquer un tir abordable. Très rare sur un tir tout fait, plus fréquente sur un tir difficile, jamais impossible.
  const [sa, sp0] = errs(best), sp = mods & MODS.micro ? sp0 * 0.5 : sp0, ease = goal ? 0.8 : Math.min(1.25, 0.15 + hd / 190 + 0.2 * Math.min(2, best.r.bounces)), miss = rnd() < sk.blunder * form * ease, side = rnd() < 0.5 ? -1 : 1, angle = rnd() < 0.5, big = 0.6 + 0.4 * reach;
  const ea = miss && angle ? side * (0.04 + 0.05 * rnd()) * big : 0, ep = miss && !angle ? side * (0.14 + 0.14 * rnd()) : 0;
  return { aim: v.from + look, shot: mk(best.a + gauss(rnd) * sa + ea, best.p * (1 + gauss(rnd) * sp + ep), best.w, mods), expected: sure };
}
/** Cartes à jouer en roulant. Il regarde où part vraiment sa balle, puis réagit, ni plus tôt ni plus juste qu'un joueur : au moins 0,4 s, et jamais au tick près. */
export function reflex(c: Course, g: { x: number; y: number; shot: Shot }, P: Params, o: SimOpts, ids: PowerId[], cfg: BotCfg, left: number, rnd: Rng): { id: PowerId; shot: Shot } | null {
  const lv = ratingOf(cfg); if (lv < 950 || rnd() < 0.6 - Math.min(0.25, (lv - 950) / 5000)) return null; const cc = compile(c), n = nav(c), go = (shot: Shot) => simulate(cc, g.x, g.y, shot, P, o), r0 = go(g.shot); if (r0.holed) return null;
  const cost = (r: SimResult) => (r.holed ? -400 : (r.water ? 260 : 0) + Math.min(1e4, distAt(n, r.x, r.y))), T0 = g.shot.tick, len = r0.at - T0, first = Math.round(0.4 * HZ); if (len < first + 12) return null;
  const mk = (id: PowerId, t: number, v: number): Shot => { const k = ACT[id]; return k ? { ...g.shot, acts: [v ? [t, k, v] : [t, k]] as Act[] } : { ...g.shot, anchor: t }; };
  let best: { id: PowerId; t: number; v: number } | null = null, low = cost(r0) - (left < 1 ? 30 : 110), slip = Math.max(12, 32 - (lv - 950) / 80); // sa main tremble de 0,1 à 0,27 s
  // Il sait qu'il n'appuiera pas au tick près : une idée ne vaut que si elle marche aussi un peu trop tôt ou un peu trop tard.
  const edge = (t: number) => Math.max(T0 + first, Math.min(T0 + len - 3, t));
  for (const id of ids) for (let j = 0; j < 6; j++) for (const v of id === 'rafale' ? [-1, 1] : [0]) { const t = T0 + first + Math.round(((len - first) * (j + 0.5)) / 6), s = (cost(go(mk(id, edge(Math.round(t - slip * 0.7)), v))) + cost(go(mk(id, edge(Math.round(t + slip * 0.7)), v)))) / 2; if (s < low) { low = s; best = { id, t, v }; } }
  if (!best) return null; const late = Math.round((rnd() + rnd() - 1) * slip), t = edge(best.t + late); return { id: best.id, shot: mk(best.id, t, best.v) };
}
/** Point le plus lointain visible en suivant le chemin du trou. */
function waypoint(cc: Compiled, n: Nav, x0: number, y0: number): [number, number] {
  let gx = x0, gy = y0, wx = x0, wy = y0;
  for (let i = 0; i < 70; i++) {
    let bx = gx, by = gy, bd = distAt(n, gx, gy);
    for (let k = 0; k < 8; k++) { const ang = (k * Math.PI) / 4, x = gx + Math.cos(ang) * C, y = gy + Math.sin(ang) * C, d = distAt(n, x, y); if (d < bd) { bd = d; bx = x; by = y; } }
    if (bx === gx && by === gy) break;
    gx = bx; gy = by;
    if (clear(cc, x0, y0, gx, gy)) { wx = gx; wy = gy; }
  }
  return [wx, wy];
}
