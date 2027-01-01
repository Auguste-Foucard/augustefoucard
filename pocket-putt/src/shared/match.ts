/**
 * Moteur de match : règles, manches, points et bots. Ne dépend ni du réseau ni de l'horloge (l'heure est fournie).
 *  - « solo » (entraînement seul, défi du jour) : contre la montre.
 *  - tous les autres modes : tour par tour, à nombre de tirs égal. Dès qu'une balle est rentrée à son n-ième tir, ceux qui n'ont pas encore
 *    joué leur n-ième tir le jouent, puis la manche est jugée : commencer ne donne donc aucun avantage. En équipe, tous les coéquipiers comptent.
 *    Même nombre de tirs : manche nulle, aucun point. À égalité après deux manches, la troisième et dernière est un tie-break : un tir chacun sur la cible.
 */
import { baseId, course, COURSES, TARGETS } from './courses.ts'; import { TARGET_R } from './course.ts';
import { lengthOf } from './pars.ts';
import { inPoly, sizeOf, type Course } from './course.ts';
import { dazed, BALL_R, compile, HZ, segDist2, seized, simulate, grain, spread, surfaceAt, MODS, World, type Other, type Params, type Shot, type SimResult } from './physics.ts';
import { teeClamp, teeOk, teesOf } from './tee.ts';
import { CLOSE, distAt, nav, think, type BotCfg, type Memo, type Plan, type Rng } from './ai.ts';
import { POWERS, type PowerId, type StatLevels } from './data.ts';
import { hands, type SemId } from './semaine.ts';

export type Mode = 'duel' | 'duo' | 'trio' | 'ffa' | 'solo';
/** Joueurs par équipe dans les modes à deux équipes ; ailleurs, chacun joue pour soi. */
export const TEAM: Partial<Record<string, number>> = { duo: 2, trio: 3 };
export const teamOf = (mode: string, i: number) => (TEAM[mode] ? Math.floor(i / TEAM[mode]!) : i);
/** Fenêtre de latence acceptée, en ticks. Un hébergement par requêtes HTTP l'élargit (voir server/edge.ts). */
export const NET = { grace: 48, late: 42 };
/** Un résultat récent, vu du joueur : 1 gagné, 0 perdu ; score pour, score contre. */
export type Recent = [number, number, number];
export interface Slot {
  uid: string | null; name: string; avatar: string; /** version de sa photo de profil */ ph?: number; ball: string; lvl: number; victory?: string; team: number;
  bot?: BotCfg; P: Params; /** Force et Précision, balle comprise */ st?: StatLevels; powers: PowerId[]; /** cartes en réserve au début de la rencontre, pour chacun des deux atouts (absent = illimité : entraînement) */ have?: number[];

  /** présentation avant le match : niveau, titre, classement affiché, cinq derniers résultats (le plus récent d'abord) */ pl?: number; title?: string; gr?: number; /** victoires classées d'affilée, à partir de deux */ ws?: number; rec?: Recent[]; /** prestige, visuel seulement */ pres?: number;
  /** heure de déconnexion d'un humain */ away?: number;
  /** un bot joue temporairement à sa place */ relay?: boolean;
  /** a quitté volontairement */ left?: boolean;
}
export type Mark = [k: number, x: number, y: number, marks?: number, vx?: number, vy?: number];
/** Un tir et la position des autres balles à cet instant : de quoi le rejouer à l'identique. */
export interface Seg { x: number; y: number; shot: Shot; /** joueur, x, y, marques, puis son élan si un obstacle mobile la poussait à cet instant */ o?: Mark[]; /** partie de l'eau : où elle revient si elle coule */ h?: [number, number] }
/** Les autres balles d'un tir, prêtes pour le simulateur : le quatrième nombre d'une position signale un champ de Répulsion (1), une balle invincible (2), ou les deux (3). */
export const marks = (b: Pick<BallState, 'rep' | 'inv' | 'anc'>) => (b.rep ? 1 : 0) + (b.inv ? 2 : 0) + (b.anc ? 4 : 0);
/** Réglages de visée d'un joueur : les siens, ou ceux d'un joueur sous Confusion. */
export const aimP = (P: Params, b?: Pick<BallState, 'daze'>): Params => (b?.daze ? dazed(P) : P);
export const aside = (slots: readonly { P: Params; team: number }[], g: Seg): Other[] => (g.o ?? []).map(([k, x, y, r, vx, vy]) => ({ k, x, y, ...(vx || vy ? { vx, vy } : {}), P: slots[k].P, t: slots[k].team, ...(r && r & 1 ? { rep: true } : {}), ...(r && r & 2 ? { inv: true } : {}), ...(r && r & 4 ? { anc: true } : {}) }));
/** Une balle posée, telle que le tir la trouve. */
export const mark = (k: number, q: Pick<BallState, 'x' | 'y' | 'vx' | 'vy' | 'rep' | 'inv' | 'anc'>): Mark => (q.vx || q.vy ? [k, q.x, q.y, marks(q), q.vx, q.vy] : marks(q) ? [k, q.x, q.y, marks(q)] : [k, q.x, q.y]);
/** Balles sur le terrain entre deux tirs, avec les obstacles qui tournent. `m.w` : tick de ces positions. */
export const worldOf = (m: Pick<Match, 'balls' | 'slots' | 'turn' | 'tb' | 'w'>, c: Course): World => new World(compile(c), aside(m.slots, { x: 0, y: 0, shot: { tick: 0, dx: 0, dy: 0, mods: 0 }, o: m.balls.flatMap((q, k): Mark[] => (q.out || q.place || q.fin !== null ? [] : [mark(k, q)])) }), m.w ?? 0, !!m.tb);
/** Message de la partie, lu par ses joueurs et ses spectateurs. `team` : équipe du joueur, absente pour un spectateur. */
export interface Talk { id: number; uid: string; name: string; team?: number; ts: number; txt: string }
export interface BallState { x: number; y: number; /** élan, si un obstacle mobile la poussait à l'instant `w` de la partie */ vx?: number; vy?: number; rest: number; shots: number; pen: number; fin: number | null; uses: number[]; /** cartes restantes en réserve, d'une manche à l'autre */ left?: number[]; /** ancrée : immobile jusqu'à son prochain tir */ anc?: number; /** tirs de suite tombés à l'eau du même endroit */ wetn?: number; /** champ de Répulsion actif, jusqu'à son prochain tir */ rep?: 1; /** Invincible, jusqu'à la fin de la manche */ inv?: 1; /** sous Confusion : son prochain tir part de travers */ daze?: 1; /** dernier endroit au sec, quand elle flotte */ land?: [number, number]; prev: [number, number] | null; seg: Seg | null; bounces: number; used: number; /** à poser dans la zone de départ avant de tirer */ place?: boolean; /** pas sur le terrain : au départ, ou après une élimination */ out?: boolean; /** tours passés sans jouer */ idle?: number; /** tie-break : distance au centre de l'endroit où elle est tombée à l'eau */ wet?: number }
export interface Rank { s: number; t: number | null; pts: number; shots: number; pen: number; /** départage : distance au centre */ d?: number }
/** Un atout utilisé : une carte de moins, pour la manche et pour la réserve. */ const spend = (b: BallState, k: number) => { b.uses[k]--; b.used++; if (b.left) b.left[k]--; };
/** Distances de tie-break sans mesure possible. */ export const NOT_PLAYED = 1e4, IN_WATER = 9e3;
/** Temps laissé pour lire les distances d'un tie-break, avant l'Elo, les récompenses et l'écran de fin. */ export const VERDICT = 4600;
export interface RoundRes { course: string; order: Rank[]; teams: number[]; /** équipe gagnante, -1 si égalité */ win: number; tie?: boolean; /** départage de cette manche, et non de la rencontre */ dec?: boolean; /** Survie : camp éliminé à la fin de cette manche */ out?: number }
/** À qui de jouer : `i` = numéro du joueur (-1 = manche finie), à partir du tick `at`, au plus tard au tick `end`. */
export interface Turn { i: number; at: number; end: number }
export interface Match {
  /** tirs déjà joués, pour le replay : gardé par le serveur, jamais envoyé aux joueurs */ film?: import('./film.ts').Take[];
  /** tick des positions de `balls` : ensuite, seuls les obstacles mobiles les déplacent, et chacun le calcule */ w?: number;
  id: string; room: string; mode: Mode; kind: 'friendly' | 'ranked' | 'training' | 'daily' | 'tour'; std: boolean; /** nombre de manches normales avant le départage */ bo: number;
  slots: Slot[]; courses: string[]; round: number; phase: 'count' | 'play' | 'between' | 'done'; t0: number; until: number;
  balls: BallState[]; /** tour par tour : parcours gagnés par équipe */ wins: number[]; results: RoundRes[]; winner: number; tour?: string; /** match de Ligue 2v2 */ lig?: boolean; /** événement de la semaine : change la règle */ sem?: SemId; /** Survie : camps éliminés, dans l'ordre */ gone?: number[]; /** tour du tableau : tous ses matchs ont les mêmes parcours et le même décor */ leg?: number; /** compétition contre des adversaires virtuels : compte pour les couronnes */ comp?: boolean; /** spectateurs, ajouté par le serveur à l'envoi */ eyes?: number; /** leurs portraits */ crowd?: Record<string, unknown>[]; /** conversation de la partie, ajoutée par le serveur à l'envoi */ talk?: Talk[]; /** mode Mort : pousser un adversaire dans l'eau ou dans le vide et prendre sa place le renvoie au départ */ mort?: boolean;
  /** entraînement et défi : tick du premier tir, d'où part le chrono */ s0?: number; /** 4 = même nombre de tirs pour tous ; avant = partie commencée avec d'anciennes règles */ v?: number; turn?: Turn; first?: number; /** équipes au tie-break */ tb?: number[]; /** manches de suite où personne n'a joué */ idle?: number; tie?: RoundRes; /** rang final de chaque équipe, 0 = première */ place?: number[]; /** joueurs prêts avant la fin de la présentation */ go?: string[];
}
export const COUNTDOWN = 600, BETWEEN = 4200, EARLY = 8, RELAY_AFTER = 15000;
/** Présentation des adversaires, puis départ dès que tout le monde est prêt, sans décompte (ms). */
export const INTRO = 8000, READY = 500;
/** Tour par tour : durée d'un tour, tour d'un joueur inactif, pause entre deux tours (ticks), tirs au maximum par parcours, temps garanti pour viser après avoir posé sa balle. */
/** Tie-break : tirs permis si aucune balle n'atteint la cible. */ export const TIE_SHOTS = 10;
/** Balle arrêtée sur la cible du tie-break, même si elle n'en touche que le bord : dès la première, chacun termine le même tour et le plus proche gagne. */
export const scored = (c: Course, b: BallState) => !!c.target && b.prev !== null && !b.place && !b.out && b.wet === undefined && (b.x - c.target[0]) ** 2 + (b.y - c.target[1]) ** 2 <= (TARGET_R + BALL_R) ** 2;
/** Tirs permis : davantage sur un grand terrain. */ export const maxShots = (c: Course) => (c.size ? BIG_SHOTS : MAX_SHOTS);
export const TURN = 20 * HZ, TURN_IDLE = 8 * HZ, PAUSE = 54, MAX_SHOTS = 10, /** chacun pour soi : tirs de plus, au maximum, après la première balle rentrée */ EXTRA = 4, BIG_SHOTS = 14, AFTER_PLACE = 15 * HZ, PLACING = 10 * HZ;
/**
 * Une rencontre : trois manches au plus. Deux manches classiques sur deux parcours différents ; même nombre de tirs : manche nulle, aucun point, mais elle compte.
 * En tête après ces deux manches : gagné. À égalité (1-1 comme 0-0) : tie-break entre les joueurs en tête. Il désigne toujours un gagnant : jamais de quatrième terrain.
 */
export const ROUNDS = 2;

/** Tirage pendant un événement : `mix` = [part des classiques décorés, part des parcours exclusifs], le reste est inchangé. */
export interface EventPool { id: string; courses: string[]; mix: [number, number]; only: boolean }
/** Place offerte par un parcours : gazon libre, et longueur de sa zone de départ. Calculée une fois. */
const ROOM = new Map<string, boolean>();
/** Assez vaste pour six balles : personne ne bouche le passage et chacun a sa place au départ. */
export function vaste(id: string): boolean {
  let v = ROOM.get(id); if (v !== undefined) return v; const c = course(id), cc = compile(c), [w, h] = sizeOf(c); let n = 0;
  for (let y = 10; y < h; y += 20) for (let x = 10; x < w; x += 20) if (inPoly(c.outline, x, y) && surfaceAt(c, x, y) !== 'water' && cc.caps.every((s) => segDist2(x, y, s) > (s.r + 22) ** 2)) n++;
  v = n >= 180 && teesOf(c).reduce((a, t) => a + t[2] * t[3], 0) >= 6200; ROOM.set(id, v); return v;
}
/** Part (%) des parcours courts (1 à 2 tirs), intermédiaires (3 à 5), longs (5 à 7) et experts (8 à 10), selon le nombre de tirs mesuré dans pars.ts. */
export const MIX = [30, 50, 14, 6];
/** Sur deux manches, un seul long voyage. Pour garder les parts ci-dessus, la chance d'en tirer un tant qu'il n'y en a pas eu est relevée : q + (1 − q)q = 2 × 20 %. */
const LONG = 1 - Math.sqrt(1 - (2 * (MIX[2] + MIX[3])) / 100);
/** `crowd` : nombre de balles. À partir de cinq, seuls les terrains vastes sont tirés. */
export function pickCourses(n: number, first: string | null, rnd: Rng, ev?: EventPool | null, crowd = 2): string[] {
  const out: string[] = first ? [first] : [], any = (l: string[]) => { const seen = out.map(baseId), free = l.filter((id) => !seen.includes(id)); return free[Math.floor(rnd() * free.length)]; };
  const ranks: string[][] = [[], [], [], []]; for (const c of COURSES) if (!c.rest && (c.size || crowd < 5 || vaste(c.id))) ranks[lengthOf(c.id)].push(c.id);
  // Les grands terrains ne se décorent pas : les autres le sont un peu plus souvent, pour que la part voulue de parcours décorés soit tenue.
  const plain = ranks.reduce((a, l, k) => a + (MIX[k] / 100) * (l.filter((id) => !course(id).size).length / l.length), 0), dress = ev ? ev.mix[0] / (1 - ev.mix[1]) / plain : 0;
  while (out.length < n) {
    const r = rnd(); if (ev && (ev.only || r < ev.mix[1])) { out.push(any(ev.courses)); continue; }
    const once = out.some((id) => lengthOf(baseId(id)) > 1), q = rnd(), long = once ? 0 : n > 1 ? LONG : (MIX[2] + MIX[3]) / 100, k = q < long ? (q < (long * MIX[3]) / (MIX[2] + MIX[3]) ? 3 : 2) : (q - long) / (1 - long) < MIX[0] / (MIX[0] + MIX[1]) ? 0 : 1, id = any(ranks[k]);
    out.push(id + (ev && !course(id).size && rnd() < dress ? '~' + ev.id : ''));
  }
  return out;
}
const INF = 1e9;
/** Au départage par équipes, une balle hors de la cible ne compte pas plus que cette distance : un raté ne condamne pas les deux autres. */
const FAR = 260;
/** Chacun pour soi, hors événement : chaque manche se joue jusqu'à la dernière place. */
export const podium = (m: Pick<Match, 'mode' | 'sem'>) => m.mode === 'ffa' && !m.sem;
/** Places d'une manche, dans l'ordre du résultat : 0 = première. Même nombre de tirs pour rentrer, même place. */
export function spots(r: Pick<RoundRes, 'order'>): number[] { return r.order.map((x, i) => (x.t === null ? i : r.order.findIndex((o) => o.t !== null && o.shots === x.shots))); }
/** Place que ce joueur prendrait en rentrant sa balle à son prochain tir, dès qu'une balle est rentrée : 1 = première. 0 : tout reste ouvert. */
export function stake(m: Match, i: number): number { if (!podium(m) || m.tb || i < 0) return 0; const l = m.balls.filter((b) => b.fin !== null); return l.length ? 1 + l.filter((b) => b.shots <= m.balls[i].shots).length : 0; }
/** Places de Survie : le gagnant, ceux encore en vie, puis les éliminés, le dernier parti d'abord. */
export function ranks(m: Pick<Match, 'wins' | 'gone'>, w: number): number[] { const g = m.gone ?? [], l = [w, ...m.wins.flatMap((_, k) => (k === w || g.includes(k) ? [] : [k])), ...g.filter((k) => k !== w).reverse()]; return m.wins.map((_, k) => l.indexOf(k)); }
type Emit = (msg: Record<string, unknown>) => void;

export class Runner {
  m: Match; rnd: Rng; emit: Emit;
  private brains = new Map<number, Generator<void, Plan>>();
  private plans = new Map<number, Shot>();
  private memos = new Map<number, Memo>();
  constructor(m: Match, rnd: Rng, emit: Emit) {
    this.m = m; this.rnd = rnd; this.emit = emit;
    // Partie commencée avec les anciennes règles (tout le monde en même temps) : elle reprend du début, au tour par tour.
    if (this.turns && m.v === 3) m.v = 4; // seule la façon de juger la manche change : elle continue
    if (this.turns && m.bo > ROUNDS) m.bo = ROUNDS; // ancien format en trois manches classiques
    if (this.turns && m.v !== 4 && m.phase !== 'done') { m.v = 4; m.mort = true; delete m.tb; delete m.tie; m.results = []; m.wins = m.wins.map(() => 0); m.winner = -1; if (m.balls.length) { m.phase = 'between'; m.until = 0; m.round = -1; } }
  }

  get turns() { return this.m.mode !== 'solo'; }
  get course() { return course(this.m.courses[this.m.round]); }
  /** Fin d'un parcours en solitaire : tant que la balle n'est pas partie, rien ne presse. */
  private get limit() { const m = this.m; return (m.s0 ?? (m.balls[0]?.place ? 600 * HZ : 0)) + this.course.limit * HZ; }
  tick(now: number) { return Math.floor(((now - this.m.t0) * HZ) / 1000); }
  private ms(tick: number) { return this.m.t0 + (tick * 1000) / HZ; }
  isBot(i: number) { const s = this.m.slots[i]; return !!s.bot || !!s.relay; }

  startRound(now: number, round: number) {
    const m = this.m; m.round = round; m.phase = 'count'; m.t0 = now + (!this.turns ? COUNTDOWN : round ? READY : INTRO); m.until = m.t0;
    const c = this.course;
    m.balls = m.slots.map((s, i) => { const left = m.balls[i]?.left ?? s.have; return { x: c.start[0], y: c.start[1], rest: 0, shots: 0, pen: 0, fin: null, uses: s.powers.map((p, k) => Math.min(POWERS[p].uses, left?.[k] ?? 9)), ...(left ? { left: [...left] } : {}), prev: null, seg: null, bounces: 0, used: 0, place: true, ...(this.turns ? { out: true } : {}) }; });
    if (m.sem === 'chaos') { const h = hands(m.slots.length, this.rnd); m.slots.forEach((s, i) => { s.powers = h[i]; m.balls[i].uses = h[i].map(() => 1); }); }
    if (m.sem === 'precision') m.tb = m.wins.map((_, k) => k);
    m.w = 0; this.forget();
    if (this.turns) { if (!round) { m.first ??= Math.floor(this.rnd() * m.slots.length); m.go = []; } m.turn = { i: this.order()[0], at: 0, end: TURN + PLACING }; } else delete m.s0;
    this.emit({ t: 'match', m });
  }
  private forget() { this.brains.clear(); this.plans.clear(); this.memos.clear(); }

  // ------------------------------------------------------------ tours
  /** Ordre de jeu : une équipe après l'autre ; celui qui commence change à chaque parcours. */
  order(): number[] {
    const m = this.m, by: number[][] = []; m.slots.forEach((s, i) => { if ((!m.tb || m.tb.includes(s.team)) && !m.gone?.includes(s.team)) (by[s.team] ??= []).push(i); });
    const t = by.filter((l) => l), out: number[] = []; for (let k = 0; t.some((l) => l[k] !== undefined); k++) for (const l of t) if (l[k] !== undefined) out.push(l[k]);
    const f = ((m.first ?? 0) + this.played) % out.length; return [...out.slice(f), ...out.slice(0, f)];
  }
  /** Manches classiques terminées, tie-break exclu. */
  get played() { return this.m.results.filter((r) => !r.tie || r.dec).length; }
  /** Tirs permis : autant que la première balle rentrée, pour que chacun ait eu le même nombre d'essais. */
  cap(): number { const m = this.m; if (m.tb) return Math.min(TIE_SHOTS, ...m.balls.filter((b) => scored(this.course, b)).map((b) => b.shots)); const l = m.balls.filter((b) => b.fin !== null).map((b) => Math.max(1, b.shots)), top = maxShots(this.course);
    // Chacun pour soi : la première place se joue au même nombre de tirs, puis on continue pour les suivantes. Le dernier en jeu s'arrête dès qu'il ne peut plus rattraper personne.
    if (podium(m) && l.length) return m.balls.length - l.length > 1 ? Math.min(top, Math.min(...l) + EXTRA) : Math.min(top, Math.max(...l));
    return Math.min(top, ...l); }
  /** Meilleure balle rentrée d'une équipe, en tirs de son propriétaire : peu importe qui l'a poussée. Infinity si aucune. */
  private low(k: number): number { const m = this.m; return Math.min(...m.balls.map((b, i) => (b.fin !== null && m.slots[i].team === k ? Math.max(1, b.shots) : Infinity))); }
  /** 2v2 et 3v3 : dès que chaque équipe a rentré une balle en autant de tirs, la manche est à égalité et s'arrête là. */
  private even(): boolean { const m = this.m; return this.turns && !m.tb && (m.mode === 'duo' || m.mode === 'trio') && m.wins.every((_, k) => this.low(k) < Infinity && this.low(k) === this.low(0)); }
  private pass(i: number, at: number) {
    const m = this.m, o = this.order(), cap = this.cap(), p = o.indexOf(i); let n = -1;
    if (!this.even()) for (let k = 1; k <= o.length && n < 0; k++) { const q = o[(p + k) % o.length], b = m.balls[q]; if (b.fin === null && b.shots < cap) n = q; }
    m.turn = { i: n, at, end: n < 0 ? at : at + (m.balls[n].idle ? TURN_IDLE : m.balls[n].place ? TURN + PLACING : TURN) }; if (n >= 0) m.turn.end += this.settles(n, at); if (n >= 0) m.balls[n].rest = at; this.forget();
  }
  // ------------------------------------------------------------ obstacles mobiles
  /** Copie du terrain, avancée jusqu'à ce tick. */
  private world(tick = 0): World { const w = worldOf(this.m, this.course); w.run(tick); return w; }
  /** Reporte dans la partie ce que les obstacles mobiles ont fait aux balles jusqu'à ce tick. */
  private sync(tick: number) {
    const m = this.m; m.w ??= tick; if (tick <= m.w) return; if (this.course.movers) { const w = this.world(tick); for (const q of w.bodies) this.settle(m.balls[q.k], w, q); } m.w = tick;
  }
  private settle(b: BallState, w: World, q: World['bodies'][number]) { const s = w.state(q); b.x = s.x; b.y = s.y; delete b.vx; delete b.vy; if (s.vx || s.vy) { b.vx = s.vx; b.vy = s.vy; } if (q.holed && b.fin === null) { b.fin = q.at; b.shots = Math.max(1, b.shots); delete b.rep; delete b.anc; } }
  /** Temps rendu à un joueur dont la balle est encore poussée quand son tour commence (3 s au plus). */
  private settles(i: number, at: number): number { if (!this.course.movers) return 0; const w = this.world(at), q = w.of(i); if (!q?.on) return 0; w.run(at + 3 * HZ, null, () => !q.on); return w.tick - at; }
  private fell: { key: string; at: number } | null = null;
  /** Prochain tick où un obstacle fait tomber une balle dans le trou, avant la fin du tour. */
  private falls(): number {
    const m = this.m; if (!this.course.movers || m.tb) return Infinity; const key = [m.round, m.w, m.turn?.at, m.turn?.end, ...m.balls.map((b) => [b.x, b.y, b.fin, b.out, b.place])].join(); if (this.fell?.key === key) return this.fell.at;
    const w = this.world(), end = (m.turn ? m.turn.end + NET.late : this.limit) + NET.grace, at = w.run(end, null, () => w.bodies.some((b) => b.holed)) ? w.tick : Infinity; this.fell = { key, at }; return at;
  }
  /** Un joueur est prêt : quand tous le sont, on n'attend plus la fin de la présentation. */
  go(uid: string, now: number) {
    const m = this.m; if (m.phase !== 'count' || m.round || !this.turns || !m.go || m.go.includes(uid)) return; m.go.push(uid);
    if (m.slots.every((s) => !s.uid || s.away || s.left || m.go!.includes(s.uid)) && m.t0 - now > READY) { m.t0 = m.until = now + READY; this.forget(); }
    this.emit({ t: 'go', t0: m.t0, go: m.go });
  }

  // ------------------------------------------------------------ actions
  /** Tir demandé par un joueur. Le tick annoncé est accepté dans une petite fenêtre de latence, sinon recalé. */
  shoot(i: number, dx: number, dy: number, claim: number, powers: number[], now: number, at?: [number, number]): string | null {
    const m = this.m, b = m.balls[i];
    if (m.phase === 'count' && now >= m.t0) m.phase = 'play';
    if (m.phase !== 'play') return 'La manche n’a pas commencé.';
    if (b.fin !== null) return 'Tu as déjà terminé.';
    if (this.turns && m.turn!.i !== i) return 'Ce n’est pas ton tour.';
    if (b.place) { if (!at) return 'Place d’abord ta balle.'; at = [Math.round(at[0]), Math.round(at[1])]; if (!Number.isFinite(at[0] + at[1]) || !teeOk(this.course, at[0], at[1], this.taken(i))) return 'Reste dans la zone de départ.'; }
    dx = grain(dx); dy = grain(dy);
    const l = dx * dx + dy * dy, nt = this.tick(now);
    if (!Number.isFinite(l) || !Number.isFinite(claim) || l > 1e6 || l < 1) return 'Tir invalide.';
    const tick = Math.max(b.rest, m.w ?? 0, Math.min(nt + EARLY, Math.max(nt - NET.late, Math.trunc(claim))));
    if (b.rest > nt + EARLY) return 'La balle roule encore.';
    this.sync(tick); if (b.fin !== null) return 'Ta balle est déjà rentrée.'; if (b.place) { if (!teeOk(this.course, at![0], at![1], this.taken(i))) at = teeClamp(this.course, at![0], at![1], this.taken(i)); this.put(i, ...at!); if (!this.turns) m.s0 = tick; } // tirer confirme la position choisie
    let mods = 0;
    if (!m.tb) for (const p of new Set(powers)) { const id = m.slots[i].powers[p]; if (!id || (POWERS[id].vs && !this.turns) || POWERS[id].when !== 'next' || b.uses[p] <= 0) continue; spend(b, p); mods |= POWERS[id].mod; }
    this.launch(i, { tick, dx, dy, mods });
    return null;
  }
  /** Balles posées, que l'on ne peut pas recouvrir en plaçant la sienne. Au départage, elles ne se gênent pas. */
  private taken(i: number): [number, number][] { return this.turns && !this.m.tb ? this.m.balls.flatMap((q, k): [number, number][] => (k !== i && !q.out && q.fin === null ? [[q.x, q.y]] : [])) : []; }
  /** Pose la balle dans la zone de départ. Le chrono d'un parcours en solitaire ne part qu'à ce moment. */
  place(i: number, x: number, y: number, now: number): string | null {
    const m = this.m, b = m.balls[i], nt = this.tick(now); if (m.phase === 'count' && now >= m.t0) m.phase = 'play';
    if (m.phase !== 'play' || !b?.place) return 'Ta balle est déjà posée.'; if (this.turns && (m.turn!.i !== i || nt < m.turn!.at - EARLY)) return 'Ce n’est pas ton tour.';
    x = Math.round(x); y = Math.round(y); if (!Number.isFinite(x + y) || !teeOk(this.course, x, y, this.taken(i))) return 'Reste dans la zone de départ.';
    this.sync(nt); this.put(i, x, y); if (this.turns) m.turn!.end = Math.max(m.turn!.end, nt + AFTER_PLACE); else { m.t0 = m.until = now; b.rest = 0; m.w = 0; this.emit({ t: 'match', m }); return null; }
    this.emit({ t: 'placed', s: i, x, y, turn: m.turn, balls: m.balls, w: m.w }); return null;
  }
  private put(i: number, x: number, y: number) { const b = this.m.balls[i]; b.x = x; b.y = y; b.prev = null; delete b.place; delete b.out; }
  /** Autres balles sur le terrain, telles qu'elles étaient au moment du tir. */
  private around(g: Seg): Other[] { return aside(this.m.slots, g); }
  /**
   * Dispersion : la balle part dans la zone affichée, plus souvent près du centre que des bords. Même règle pour tous.
   * Le tirage est fait ici, au moment du tir : personne ne peut le connaître à l'avance.
   */
  private scatter(s: Shot, P: Params): Shot {
    const l = Math.sqrt(s.dx * s.dx + s.dy * s.dy), a = (this.rnd() + this.rnd() - 1) * spread(P, Math.min(1, l / 1000)); if (!a) return s;
    const c = Math.cos(a), n = Math.sin(a); return { ...s, dx: grain(s.dx * c - s.dy * n), dy: grain(s.dx * n + s.dy * c) };
  }
  private launch(i: number, aimed: Shot) {
    this.sync(aimed.tick); const m = this.m, b = m.balls[i]; delete b.vx; delete b.vy; const shot = this.scatter(aimed, aimP(m.slots[i].P, b)); delete b.daze; b.prev = [b.x, b.y]; b.shots++; delete b.idle; delete b.out; delete b.rep;
    if (surfaceAt(this.course, b.x, b.y) !== 'water') b.land = [b.x, b.y];
    if (this.turns) for (const o of m.balls) o.seg = null;
    // Au départage, chacun a sa chance : les balles ne se touchent pas.
    b.seg = { x: b.x, y: b.y, shot, ...(b.land && (b.land[0] !== b.x || b.land[1] !== b.y) ? { h: b.land } : {}), ...(this.turns && !m.tb ? { o: m.balls.flatMap((q, k): Mark[] => (k !== i && !q.out && !q.place && q.fin === null ? [mark(k, q)] : [])) } : {}) };
    const g = b.seg; (m.film ??= []).push([m.round, i, g.x, g.y, shot.tick, shot.dx, shot.dy, shot.mods, g.o ?? [], ...(g.h ? [g.h] : [])] as never);
    const r = this.apply(i); if (this.turns) this.chat(i, r);
  }
  private apply(i: number): SimResult {
    const m = this.m, b = m.balls[i], r = this.replay(i);
    b.x = r.x; b.y = r.y; b.rest = r.end; b.fin = r.holed ? r.at : null; b.bounces += r.bounces; if (r.water && !b.inv) b.pen++; const wet = r.water ? (b.wetn ?? 0) + 1 : 0; if (wet) b.wetn = wet; else delete b.wetn;
    if (m.tb) { const e = r.water ? this.replay(i, true).events.find((q) => q.k === 'splash') : null, [cx, cy] = this.course.target!; if (r.water) b.wet = e ? Math.sqrt((e.x - cx) ** 2 + (e.y - cy) ** 2) : NOT_PLAYED; else delete b.wet; }
    if (b.seg!.shot.mods & MODS.repel && !r.holed && !r.water) b.rep = 1; else delete b.rep;
    if (b.seg!.shot.anchor !== undefined && !r.holed && !r.water) b.anc = 1; else delete b.anc; // ancrée jusqu'à son prochain tir
    const back: number[] = [];
    // Coulée en repartant de l'eau, elle revient au dernier endroit sec ; si la place est prise, dans la zone de départ.
    if (r.water && b.seg!.h && r.others.some((q) => !q.water && !q.holed && !q.killed && (q.x - b.x) ** 2 + (q.y - b.y) ** 2 < 4 * BALL_R * BALL_R)) { b.out = b.place = true; back.push(i); }
    const push = (o: BallState, q: { vx?: number; vy?: number }) => { delete o.vx; delete o.vy; if (q.vx || q.vy) { o.vx = q.vx; o.vy = q.vy; } }; push(b, r); m.w = r.end;
    for (const q of r.others) { const o = m.balls[q.k]; o.x = q.x; o.y = q.y; push(o, q); }
    for (const q of r.others) {
      const o = m.balls[q.k]; if (q.holed) o.fin = q.at; if (q.holed || q.water || q.killed) { delete o.rep; delete o.anc; }
      if (q.killed) { o.out = o.place = true; back.push(q.k); continue; } // Assassin : retour à la zone de départ, sans toucher à son nombre de tirs
      if (!q.water) continue; // poussée mais toujours sur le terrain : elle jouera de sa nouvelle position
      // Tombée dans l'eau ou dans le vide, elle revient où elle était. Éliminée seulement si un adversaire a pris sa place : elle recommence de la zone de départ, ses tirs restent comptés.
      if (m.mort && !o.inv && seized(r, q, i, (k) => m.slots[k].team !== m.slots[q.k].team)) { o.out = o.place = true; back.push(q.k); }
      // Place prise par un équipier, balle invincible ou mode Mort coupé : elle rejouera de l'endroit de son tir précédent.
      else if (m.balls.some((z, k) => k !== q.k && !z.out && z.fin === null && (z.x - q.x) ** 2 + (z.y - q.y) ** 2 < 4 * BALL_R * BALL_R)) { o.out = true; [o.x, o.y] = o.prev ?? this.course.start; }
    }
    for (const k of back) [m.balls[k].x, m.balls[k].y] = teeClamp(this.course, ...this.course.start, this.taken(k)); // là où il y a de la place
    if (this.turns) this.pass(i, r.end + PAUSE); else this.forget();
    this.emit({ t: 'shot', s: i, seg: b.seg, balls: m.balls, turn: m.turn, w: m.w, ...(this.turns ? {} : { s0: m.s0 }) }); return r;
  }
  power(i: number, slot: number, claim: number, now: number): string | null {
    const m = this.m, b = m.balls[i], id = m.slots[i].powers[slot], nt = this.tick(now);
    if (m.phase !== 'play' || !id || b.uses[slot] <= 0) return 'Atout indisponible.'; if (m.tb) return 'Pas de carte au tie-break.';
    if (POWERS[id].when === 'fly') {
      const at = Math.min(nt + EARLY, Math.max(nt - NET.late, Math.trunc(claim))), before = b.seg && this.replay(i);
      if (!b.seg || !before || !Number.isFinite(at) || at <= b.seg.shot.tick || at >= before.at || b.seg.shot.anchor !== undefined) return 'La balle est déjà arrêtée.';
      spend(b, slot);
      if (before.water && !b.inv) b.pen--;
      for (const [k, x, y, f, vx, vy] of b.seg.o ?? []) { const o = m.balls[k]; o.x = x; o.y = y; delete o.vx; delete o.vy; if (vx || vy) { o.vx = vx; o.vy = vy; } o.fin = null; delete o.out; delete o.place; if (f && f & 1) o.rep = 1; if (f && f & 4) o.anc = 1; }
      b.bounces -= before.bounces; b.x = b.seg.x; b.y = b.seg.y; b.seg.shot = { ...b.seg.shot, anchor: at };
      this.apply(i); return null;
    }
    if (POWERS[id].when === 'now') {
      this.sync(nt); if (b.fin !== null) return 'Ta balle est déjà rentrée.';
      if (this.turns && m.turn!.i !== i) return 'Attends ton tour.';
      if (id === 'echange') {
        const k = this.nearest(i); if (m.tb || b.fin !== null || b.place || b.out || b.rest > nt + EARLY) return 'Tire d’abord une fois.'; if (k < 0) return 'Aucun adversaire sur le terrain.';
        const o = m.balls[k]; spend(b, slot); [b.x, b.y, o.x, o.y] = [o.x, o.y, b.x, b.y]; [b.vx, b.vy, o.vx, o.vy] = [o.vx, o.vy, b.vx, b.vy]; for (const q of [b, o]) if (!q.vx && !q.vy) { delete q.vx; delete q.vy; } [b.land, o.land] = [o.land, b.land]; for (const q of m.balls) q.seg = null; delete b.wetn; delete o.wetn;
        this.forget(); this.emit({ t: 'swap', s: i, o: k, balls: m.balls, w: m.w }); return null;
      }
      if (id === 'invincible' || id === 'confusion') {
        const foes = m.balls.filter((o, k) => m.slots[k].team !== m.slots[i].team && o.fin === null && !o.daze);
        if (m.tb || b.fin !== null || b.rest > nt + EARLY) return 'Pas maintenant.'; if (id === 'invincible' ? b.inv : !foes.length) return id === 'invincible' ? 'Tu es déjà invincible.' : 'Ils sont déjà tous sous Confusion.';
        spend(b, slot); if (id === 'invincible') b.inv = 1; else for (const o of foes) o.daze = 1;
        this.emit({ t: 'cast', s: i, id, balls: m.balls, w: m.w }); return null;
      }
      if (b.fin !== null || !b.prev || b.place || b.rest > nt + EARLY || (b.x === b.prev[0] && b.y === b.prev[1])) return 'Aucun tir à annuler.';
      spend(b, slot); [b.x, b.y] = b.prev; delete b.vx; delete b.vy; b.seg = null; if (this.turns) delete b.out; else { b.prev = null; b.rest = nt + HZ; }
      this.forget();
      this.emit({ t: 'ball', s: i, id, b, balls: m.balls, w: m.w }); return null;
    }
    return 'Cet atout s’active avec le prochain tir.';
  }
  /** Adversaire posé le plus proche, -1 s'il n'y en a pas. */
  private nearest(i: number): number { const m = this.m, b = m.balls[i]; let k = -1, d = Infinity; m.balls.forEach((o, j) => { const e = (o.x - b.x) ** 2 + (o.y - b.y) ** 2; if (j !== i && !o.out && !o.place && !o.anc && o.fin === null && m.slots[j].team !== m.slots[i].team && e < d) { d = e; k = j; } }); return k; }
  /** De temps en temps, un bot réagit avec les mêmes messages rapides que les joueurs. */
  private chat(i: number, r: SimResult) {
    const m = this.m, bots = m.slots.flatMap((s, k) => (s.bot ? [k] : [])), other = bots.find((k) => k !== i && m.slots[k].team !== m.slots[i].team), victim = r.others.find((q) => q.water && m.slots[q.k].bot); if (!m.slots.some((s) => s.uid)) return;
    const say = (s: number | undefined, q: number, p: number) => { if (s !== undefined && this.rnd() < p) this.emit({ t: 'say', s, i: q, at: r.end }); };
    if (victim) say(victim.k, 7, 0.5); else if (r.holed && m.balls[i].shots <= 2) say(other, r.bounces > 2 ? 1 : 0, 0.4); else if (r.water && bots.includes(i)) say(i, 7, 0.4);
  }
  /** Tirs déjà décidés par les bots, pour reprendre un match dans un autre processus. */
  get decided(): [number, Shot][] { return [...this.plans]; }
  set decided(l: [number, Shot][]) { this.plans = new Map(l); }
  /** Réflexions inachevées, pour les poursuivre dans un autre processus. */
  get musing(): [number, Memo][] { return [...this.memos]; }
  set musing(l: [number, Memo][]) { this.memos = new Map(l); }
  private replay(i: number, record = false): SimResult { const g = this.m.balls[i].seg!; return simulate(compile(this.course), g.x, g.y, g.shot, this.m.slots[i].P, { record, others: this.around(g), t: this.m.slots[i].team, home: g.h }); }

  presence(uid: string, online: boolean, now: number) {
    this.m.slots.forEach((s, i) => {
      if (s.uid !== uid || s.left) return;
      if (online) { delete s.away; if (s.relay) { s.relay = false; this.brains.delete(i); this.plans.delete(i); this.memos.delete(i); } }
      else s.away ??= now;
      this.emit({ t: 'slot', s: i, away: s.away ?? null, relay: !!s.relay, left: !!s.left });
    });
  }
  leave(uid: string) { this.m.slots.forEach((s, i) => { if (s.uid === uid) { s.left = true; s.relay = true; this.emit({ t: 'slot', s: i, away: null, relay: true, left: true }); } }); }

  // ------------------------------------------------------------ bots
  private ready(i: number) { return Math.max(this.m.turn!.at, this.m.balls[i].rest); }
  /** Carte immédiate qu'un bot veut jouer à ce tour, -1 sinon. Le hasard est fixé par le tour : la réponse ne change pas d'un passage à l'autre. */
  private wish(i: number): number {
    const m = this.m, s = m.slots[i], b = m.balls[i], t = m.turn; if (!s.bot || !t || t.i !== i || m.tb || b.fin !== null) return -1;
    const want = (id: PowerId, p: number) => { const k = s.powers.indexOf(id); if (k < 0 || b.uses[k] <= 0) return -1; let h = 7; for (const c of m.id + m.round + ':' + t.at + id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return (Math.imul(h ^ (h >>> 15), 0x9e3779b1) >>> 0) / 2 ** 32 < p ? k : -1; };
    // Échange : seulement si l'adversaire le plus proche est nettement mieux placé, et pas à tous les coups.
    if (!b.place && !b.out) { const near = this.nearest(i), k = near < 0 ? -1 : want('echange', 0.7), n = nav(this.course); if (k >= 0 && distAt(n, b.x, b.y) - distAt(n, m.balls[near].x, m.balls[near].y) > 190) return k; }
    // Invincible et Confusion : dès qu'ils peuvent servir, mais pas à tous les coups.
    if (m.balls.some((o, k) => m.slots[k].team !== s.team && o.fin === null && !o.daze)) { const k = want('confusion', 0.4); if (k >= 0) return k; }
    return b.inv ? -1 : want('invincible', 0.3);
  }
  /** Avance la réflexion des bots. Renvoie true s'il reste du travail. */
  work(over: () => boolean, now: number): boolean {
    const m = this.m;
    if (m.phase !== 'count' && m.phase !== 'play') return false;
    let busy = false;
    for (let i = 0; i < m.slots.length; i++) {
      if (!this.isBot(i) || this.plans.has(i) || m.balls[i].fin !== null || (m.turn && m.turn.i !== i)) continue;
      let g = this.brains.get(i);
      if (!g) {
        const s = m.slots[i], b = m.balls[i];
        let mods = 0; if (s.bot) s.powers.forEach((p, k) => { if (b.uses[k] > 0 && POWERS[p].when === 'next') mods |= POWERS[p].mod; });
        // Une carte qui agit tout de suite se joue au vrai début de son tour, balles arrêtées, et avant de viser : jusque-là, il attend.
        let w = this.wish(i); if (w >= 0 && this.tick(now) < this.ready(i)) continue;
        for (let n = 0; w >= 0 && n < 2; n++, w = this.wish(i)) if (this.power(i, w, this.tick(now), now)) break;
        // Il voit l'obstacle venir, comme un joueur : il vise depuis l'endroit où sa balle sera tranquille.
        const quiet = this.quiet(i, Math.max(b.rest, this.tick(now))), at = (k: number) => { const q = quiet?.w.of(k); return q ? quiet!.w.state(q) : m.balls[k]; }, me = b.place ? b : at(i);
        const others = m.tb ? [] : m.balls.flatMap((q, k) => (k !== i && !q.out && !q.place && q.fin === null ? [{ k, x: at(k).x, y: at(k).y, ...(at(k).vx || at(k).vy ? { vx: at(k).vx, vy: at(k).vy } : {}), P: m.slots[k].P, t: m.slots[k].team, ...(q.rep ? { rep: true } : {}), ...(q.inv ? { inv: true } : {}), ...(q.anc ? { anc: true } : {}), foe: m.slots[k].team !== s.team }] : []));
        const cap = this.cap(), guard = this.turns && !m.tb && m.balls.some((o, k) => k !== i && o.fin !== null && m.slots[k].team === s.team) ? m.balls.flatMap((o, k) => (m.slots[k].team !== s.team && o.fin === null && !o.out && o.shots < cap ? [k] : [])) : [];
        const key = [m.round, m.turn?.at ?? 0, m.tb ? 1 : 0, b.shots, me.x, me.y, b.place ? 1 : 0].join(); let memo = this.memos.get(i); if (memo?.key !== key) this.memos.set(i, (memo = { key }));
        g = think({ ...(guard.length ? { guard } : {}), t: s.team, squad: m.slots.filter((o) => o.team === s.team).length > 1, c: this.course, x: me.x, y: me.y, others, target: this.course.target, from: (quiet?.at ?? Math.max(b.rest, this.tick(now))) + (b.place && !m.turn ? HZ : 0), ...(b.place ? { place: { taken: this.taken(i) } } : {}), mort: !!m.mort, P: aimP(s.P, b), ...(b.wetn ? { wet: b.wetn } : {}), cfg: s.bot ?? { diff: 1, profile: 0, r: s.gr }, form: formOf(m.id, i), last: !m.tb && b.shots + 1 >= cap, mods: mods & ~32, behind: !m.tb && m.balls.some((o, k) => m.slots[k].team !== s.team && !o.out && distAt(nav(this.course), o.x, o.y) < CLOSE) }, this.rnd, memo);
        this.brains.set(i, g);
      }
      while (!over()) { const r = g.next(); if (r.done) { this.brains.delete(i); this.memos.delete(i); if (m.balls[i].place) { const [x, y] = r.value.at ?? teeClamp(this.course, ...this.course.start, this.taken(i)); this.sync(this.tick(now)); this.put(i, x, y); this.emit({ t: 'placed', s: i, x, y, turn: m.turn, sit: r.value.sit, balls: m.balls, w: m.w }); } if (m.turn) r.value.shot.tick = Math.min(r.value.shot.tick, Math.max(m.turn.end - 1, this.tick(now))); /* même temps de jeu que les joueurs */ this.dodge(i, r.value.shot, this.tick(now)); this.plans.set(i, r.value.shot); if (this.turns) this.emit({ t: 'aim', s: i, shot: r.value.shot, from: r.value.aim }); break; } }
      if (!this.plans.has(i)) busy = true;
      if (over()) return true;
    }
    return busy;
  }

  /** Premier moment, à partir de `from`, où la balle de ce bot reste immobile assez longtemps pour viser, et le terrain à cet instant. */
  private quiet(i: number, from: number): { at: number; w: World } | null {
    const m = this.m; if (!this.course.movers || m.balls[i].place || m.balls[i].out) return null; const last = m.turn ? m.turn.end - 4 * HZ : from + 12 * HZ;
    for (let at = from; ; ) { const w = this.world(at), q = w.of(i); if (!q) return null; if (q.on || q.back) w.run(Math.max(at, last), null, () => !q.on && !q.back); at = w.tick; const t = this.world(at), z = t.of(i)!; const hit = t.run(at + 3 * HZ, null, () => z.on || !!z.back || z.dead); if (!hit || at >= last) return { at, w: this.world(at) }; at = t.tick; }
  }
  /** Un obstacle va toucher sa balle avant qu'il ne tire : il joue juste avant. */
  private dodge(i: number, shot: Shot, now: number) {
    if (!this.course.movers || this.m.balls[i].place) return; const from = Math.max(now, this.m.w ?? 0, this.m.balls[i].rest, this.m.turn?.at ?? 0), w = this.world(from), q = w.of(i); if (!q || q.on || q.back || shot.tick <= from) return; const x = q.x, y = q.y;
    if (w.run(shot.tick, null, () => q.x !== x || q.y !== y || q.on)) shot.tick = Math.max(from, w.tick - 2);
  }

  // ------------------------------------------------------------ temps
  /** Applique tout ce qui est échu à l'instant `now`. */
  advance(now: number) {
    const m = this.m;
    if (m.phase === 'done') return;
    if (m.phase === 'count' && now >= m.t0) m.phase = 'play';
    for (const [i, s] of m.slots.entries()) if (s.uid && s.away && !s.relay && now - s.away > RELAY_AFTER) { s.relay = true; this.emit({ t: 'slot', s: i, away: s.away, relay: true, left: false }); }
    if (m.phase === 'play') {
      const nt = this.tick(now); m.w ??= nt;
      for (let at = this.falls(); at <= nt && m.phase === 'play'; at = this.falls()) {
        // Un obstacle a poussé une balle dans le trou : elle est rentrée, sans tir de plus. Celui qui jouait passe la main s'il n'a plus rien à jouer.
        this.sync(at); const t = m.turn, b = t && t.i >= 0 ? m.balls[t.i] : null; if (b && (b.fin !== null || b.shots >= this.cap() || this.even())) this.pass(t!.i, at + PAUSE); else this.forget();
        this.emit({ t: 'world', balls: m.balls, turn: m.turn, w: m.w });
      }
      for (const [i, shot] of [...this.plans]) if (shot.tick <= nt) {
        const b = m.balls[i];
        if (nt - shot.tick > NET.late) shot.tick = nt;
        m.slots[i].powers.forEach((p, k) => { if (shot.mods & POWERS[p].mod & ~32) spend(b, k); });
        this.launch(i, shot);
      }
      const t = m.turn;
      if (t && t.i >= 0 && !this.isBot(t.i) && nt >= t.end + NET.late) {
        // Temps écoulé : le tour est passé et compte comme un tir, sinon attendre serait un avantage.
        const b = m.balls[t.i], s = t.i; b.shots++; delete b.rep; delete b.daze; b.idle = (b.idle ?? 0) + 1; this.sync(nt); this.pass(s, nt + 12); this.emit({ t: 'skip', s, balls: m.balls, turn: m.turn, w: m.w });
      }
      if (t ? m.turn!.i < 0 && nt >= m.turn!.at + NET.grace - PAUSE : nt >= this.limit + NET.grace || m.balls.every((b) => b.fin !== null && b.fin + NET.grace <= nt)) { if (m.tb) this.endTie(now); else this.endRound(now); }
    } else if (m.phase === 'between' && now >= m.until) {
      if (m.winner >= 0) { m.phase = 'done'; this.emit({ t: 'done' }); } else this.startRound(now, m.round + 1);
    }
  }
  nextWake(now: number): number {
    const m = this.m, w: number[] = [], t = m.turn;
    if (m.phase === 'done') return Infinity;
    if (m.phase === 'count') w.push(m.t0);
    if (m.phase === 'between') w.push(m.until);
    if (m.phase === 'play') {
      for (const s of this.plans.values()) w.push(this.ms(s.tick)); const f = this.falls(); if (f < Infinity) w.push(this.ms(f) + 1);
      if (t) { if (t.i < 0) w.push(this.ms(t.at + NET.grace - PAUSE)); else if (!this.isBot(t.i)) w.push(this.ms(t.end + NET.late)); else if (!this.plans.has(t.i) && !this.brains.has(t.i) && this.wish(t.i) >= 0) w.push(this.ms(this.ready(t.i))); }
      else { w.push(this.ms(this.limit + NET.grace)); if (m.balls.every((b) => b.fin !== null)) w.push(this.ms(Math.max(...m.balls.map((b) => b.fin!)) + NET.grace)); }
    }
    for (const s of m.slots) if (s.uid && s.away && !s.relay) w.push(s.away + RELAY_AFTER + 1);
    return Math.max(now + 1, Math.min(...w));
  }
  private endRound(now: number) {
    this.sync(this.tick(now)); const m = this.m, teams = m.wins.length; delete m.tie; const n = nav(this.course), far = m.balls.map((b) => (b.fin !== null ? -1 : distAt(n, b.x, b.y)));
    const rows: Rank[] = m.balls.map((b, s) => ({ s, t: b.fin !== null ? (b.fin - (m.s0 ?? 0)) / HZ : null, pts: b.fin !== null ? 1 : 0, shots: b.shots, pen: b.pen }));
    // Les balles rentrées, en moins de tirs d'abord, puis les autres selon la distance qu'il leur restait.
    rows.sort((a, b) => (a.t === null ? INF : a.shots) - (b.t === null ? INF : b.shots) || far[a.s] - far[b.s]);
    const tp = Array<number>(teams).fill(0); for (const r of rows) tp[m.slots[r.s].team] += r.shots;
    const res: RoundRes = { course: m.courses[m.round], order: rows, teams: tp, win: -1 }; m.results.push(res);
    if (!this.turns) { if (rows[0].t !== null) { res.win = m.slots[rows[0].s].team; m.wins[res.win]++; } if (m.results.length >= m.bo) this.over(Math.max(0, res.win)); this.close(res, now); return; }
    // La balle rentrée en le moins de tirs de chaque camp décide : autant de tirs, manche nulle. Un tir ne compte que pour son auteur, une balle rentrée que pour son propriétaire. Sans aucune balle rentrée, c'est le total des distances restantes.
    const sc = m.wins.map((_, k) => { const b = this.low(k); return b < Infinity ? [0, b] : [1, rows.reduce((a, r) => a + (m.slots[r.s].team === k ? Math.max(0, far[r.s]) : 0), 0)]; });
    const cmp = (a: number[], b: number[]) => a[0] - b[0] || a[1] - b[1], best = sc.reduce((a, b) => (cmp(b, a) < 0 ? b : a)), top = sc.flatMap((x, k) => (cmp(x, best) === 0 ? [k] : []));
    m.idle = m.balls.some((b) => b.prev || b.fin !== null) ? 0 : (m.idle ?? 0) + 1;
    if (top.length === 1) { res.win = top[0]; m.wins[top[0]]++; }
    if (m.sem === 'survie' && m.idle < ROUNDS) { this.cut(res, far); this.close(res, now); return; }
    if (m.idle >= ROUNDS) this.over(top[Math.floor(this.rnd() * top.length)]); else this.next(); // plus personne ne joue : la partie abandonnée s'arrête
    this.close(res, now);
  }
  /** Après une manche classique : la rencontre est gagnée, continue, ou se joue au tie-break : jamais plus de deux manches classiques. */
  private next() {
    const m = this.m, most = Math.max(...m.wins), first = m.wins.flatMap((w, k) => (w === most ? [k] : [])), left = m.bo - this.played; delete m.tb;
    if (first.length === 1 && (left <= 0 || m.wins.every((w, k) => k === first[0] || w + left < most))) this.over(first[0]); else if (left <= 0) this.shootout(first);
  }
  /** Survie : le dernier de la manche s'en va. Dans l'ordre : balle rentrée, tirs, distance qui restait ; à égalité de tirs, le plus long coup gagnant reste en vie, puis le moins de chutes à l'eau. */
  private cut(res: RoundRes, far: number[]) {
    const m = this.m, gone = (m.gone ??= []), [hx, hy] = this.course.hole, long = (s: number) => { const b = m.balls[s]; return b.prev ? -Math.sqrt((b.prev[0] - hx) ** 2 + (b.prev[1] - hy) ** 2) : 0; };
    res.order = res.order.filter((r) => !gone.includes(m.slots[r.s].team)); const key = (r: Rank) => [r.t === null ? 1 : 0, r.t === null ? 0 : r.shots, Math.max(0, far[r.s]), r.t === null ? 0 : long(r.s), r.pen, r.s], keys = new Map(res.order.map((r) => [r.s, key(r)]));
    res.order.sort((a, b) => { const x = keys.get(a.s)!, y = keys.get(b.s)!; for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return x[k] - y[k]; return 0; });
    if (res.win < 0) { res.win = m.slots[res.order[0].s].team; m.wins[res.win]++; } gone.push((res.out = m.slots[res.order.at(-1)!.s].team));
    const left = m.wins.flatMap((_, k) => (gone.includes(k) ? [] : [k])); if (left.length === 2) this.shootout(left);
  }
  private shootout(teams: number[]) { const m = this.m; m.tb = teams; m.courses.splice(m.round + 1, 0, TARGETS[m.tour ? [...m.tour + m.leg].reduce((a, c) => a + c.charCodeAt(0), 0) % TARGETS.length : Math.floor(this.rnd() * TARGETS.length)]); }
  /**
   * Verdict du tie-break, calculé ici (donc côté serveur) sur les positions finales du moteur, une fois tous les tirs joués et toutes les balles arrêtées.
   * On joue tour par tour. Dès qu'une balle s'arrête sur la cible, chacun termine le même tour, puis le plus près du centre l'emporte ; en équipe, c'est la moyenne des coéquipiers. Distance exacte du centre de la balle au centre de la cible.
   * Dernier tir à l'eau : derrière toute balle restée sur le terrain, départagée par l'endroit où elle est tombée. Tir non joué (NOT_PLAYED) : derrière tout le monde.
   * Il y a toujours un gagnant : l'égalité parfaite se règle sur les deux manches déjà jouées, jamais sur un terrain de plus.
   */
  private endTie(now: number) {
    const m = this.m, [cx, cy] = this.course.target!, rows: Rank[] = this.order().map((s) => { const b = m.balls[s]; return { s, t: null, pts: 0, shots: b.shots, pen: b.pen, d: b.out || b.place || !b.prev ? NOT_PLAYED : b.wet !== undefined ? IN_WATER + Math.min(NOT_PLAYED - IN_WATER - 1, b.wet) : Math.sqrt((b.x - cx) ** 2 + (b.y - cy) ** 2) }; });
    rows.sort((a, b) => a.d! - b.d!); const mine = (k: number) => rows.filter((r) => m.slots[r.s].team === k), near = m.tb!.map((k) => { const l = mine(k); return l.reduce((a, r) => a + (l.length > 1 ? Math.min(FAR, r.d!) : r.d!), 0) / l.length; });
    const old = m.results.filter((r) => !r.tie), sum = (k: number, f: (r: Rank) => number) => old.reduce((a, r) => a + r.order.reduce((q, o) => q + (m.slots[o.s].team === k ? f(o) : 0), 0), 0), last = (k: number) => old.at(-1)?.order.findIndex((o) => m.slots[o.s].team === k) ?? 0;
    // Dans l'ordre : moyenne au centre, meilleure balle, somme exacte, puis balles rentrées, tirs et chutes dans les manches classiques, et rang de la dernière.
    const keys = m.tb!.map((k, j) => [near[j], mine(k)[0].d!, mine(k).reduce((a, r) => a + r.d!, 0), -sum(k, (o) => o.pts), sum(k, (o) => o.shots), sum(k, (o) => o.pen), last(k)]), cmp = (a: number[], b: number[]) => { for (let q = 0; q < a.length; q++) if (a[q] !== b[q]) return a[q] - b[q]; return 0; };
    const won = m.tb![keys.reduce((a, x, j) => (cmp(x, keys[a]) < 0 ? j : a), 0)], aim = m.sem === 'precision', res: RoundRes = { course: m.courses[m.round], order: rows, teams: m.wins.map((_, k) => near[m.tb!.indexOf(k)] ?? -1), win: won, tie: true, ...(aim ? { dec: true } : {}) }; m.wins[won]++; if (aim) m.results.push(res); else m.tie = res; m.idle = m.balls.some((b) => b.prev) ? 0 : (m.idle ?? 0) + 1; if (!aim || m.wins[won] > 1 || m.idle >= ROUNDS) this.over(won);
    this.close(res, now);
  }
  private over(w: number) { const m = this.m; m.winner = w; const last = m.results.at(-1)!.order.map((r) => m.slots[r.s].team), rank = [w, ...[...new Set(last)].filter((k) => k !== w).sort((a, b) => m.wins[b] - m.wins[a] || last.indexOf(a) - last.indexOf(b))]; m.place = m.wins.map((_, k) => rank.indexOf(k)); if (m.gone?.length) m.place = ranks(m, w); else if (podium(m)) m.place = this.stand(w); }
  /** Classement final du chacun pour soi : le vainqueur, le tie-break s'il a eu lieu, les manches gagnées, puis la somme des places, le total des tirs et la dernière manche. */
  private stand(w: number): number[] {
    const m = this.m, team = (r: Rank) => m.slots[r.s].team, tie = m.tie?.order.map(team) ?? [], n = m.wins.map(() => ({ at: 0, shots: 0, last: 0 }));
    for (const r of m.results) { const at = spots(r); r.order.forEach((x, i) => { const q = n[team(x)]; q.at += at[i]; q.shots += x.shots; q.last = i; }); }
    const key = (k: number) => [k === w ? 0 : 1, tie.includes(k) ? tie.indexOf(k) : 9, -m.wins[k], n[k].at, n[k].shots, n[k].last], l = m.wins.map((_, k) => k).sort((a, b) => { const x = key(a), y = key(b), i = x.findIndex((v, j) => v !== y[j]); return i < 0 ? 0 : x[i] - y[i]; });
    return m.wins.map((_, k) => l.indexOf(k));
  }
  private close(res: RoundRes, now: number) {
    const m = this.m; m.phase = 'between'; m.until = now + (m.winner >= 0 ? (res.tie ? VERDICT : 1700) : BETWEEN);
    this.emit({ t: 'round', res, wins: m.wins, winner: m.winner, until: m.until, tb: m.tb });
  }
}
export function newMatch(o: Pick<Match, 'id' | 'room' | 'mode' | 'kind' | 'std' | 'bo' | 'slots' | 'courses'> & { tour?: string; leg?: number; comp?: boolean; mort?: boolean; lig?: boolean; sem?: SemId }): Match {
  const teams = Math.max(...o.slots.map((s) => s.team)) + 1;
  return { ...o, round: 0, phase: 'count', t0: 0, until: 0, balls: [], wins: Array<number>(teams).fill(0), results: [], winner: -1, v: 4 };
}
/** Joue réellement un match sans spectateur (bots de tournoi) en temps virtuel. Rend la main régulièrement.
 *  `clock` garde l'heure virtuelle et les tirs déjà décidés : avec le match, cela suffit pour reprendre plus tard, même dans un autre processus. */
export interface Clock { now: number; plans?: [number, Shot][]; muse?: [number, Memo][] }
/** Forme du jour d'un adversaire virtuel : tirée de la seule rencontre, jamais des résultats du joueur. Main 20 % plus sûre à 30 % moins sûre. */
export const formOf = (id: string, i: number) => { let h = 2166136261 ^ (i * 7919); for (const q of id) h = Math.imul(h ^ q.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return 0.8 + 0.25 * (((h >>> 0) % 1000) / 999 + (((h >>> 0) / 1000 | 0) % 1000) / 999); };
export function* playOut(m: Match, rnd: Rng, clock: Clock = { now: 0 }): Generator<void, Match> {
  const r = new Runner(m, rnd, () => {});
  if (!clock.now) { clock.now = 1; r.startRound(1, 0); }
  if (clock.plans) r.decided = clock.plans; if (clock.muse) r.musing = clock.muse;
  while (m.phase !== 'done') { let k = 0; while (r.work(() => k++ > 0, clock.now)) { clock.plans = r.decided; clock.muse = r.musing; yield; k = 0; } clock.now = r.nextWake(clock.now); r.advance(clock.now); clock.plans = r.decided; clock.muse = r.musing; }
  return m;
}
export { MODS };
