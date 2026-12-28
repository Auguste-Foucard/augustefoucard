/** Moteur de match : règles, manches, points et bots. Ne dépend ni du réseau ni de l'horloge (l'heure est fournie). */
import { baseId, course, COURSES } from './courses.ts';
import { compile, HZ, simulate, MODS, type Params, type Shot, type SimResult } from './physics.ts';
import { distAt, nav, think, type BotCfg, type Rng } from './ai.ts';
import { POWERS, type PowerId } from './data.ts';

export type Mode = 'duel' | 'duo' | 'ffa' | 'solo';
/** Fenêtre de latence acceptée, en ticks. Un hébergement par requêtes HTTP l'élargit (voir server/edge.ts). */
export const NET = { grace: 48, late: 42 };
export interface Slot {
  uid: string | null; name: string; avatar: string; ball: string; lvl: number; trail: string; victory?: string; team: number;
  bot?: BotCfg; P: Params; powers: PowerId[];
  /** classement contre les bots, pour qu'un bot relais joue au niveau du joueur */ rk?: number;
  /** heure de déconnexion d'un humain */ away?: number;
  /** un bot joue temporairement à sa place */ relay?: boolean;
  /** a quitté volontairement */ left?: boolean;
}
export interface BallState { x: number; y: number; rest: number; shots: number; pen: number; fin: number | null; uses: number[]; prev: [number, number] | null; seg: { x: number; y: number; shot: Shot } | null; bounces: number; used: number }
export interface Rank { s: number; t: number | null; pts: number; shots: number; pen: number }
export interface RoundRes { course: string; order: Rank[]; teams: number[]; win: number }
export interface Match {
  id: string; room: string; mode: Mode; kind: 'friendly' | 'ranked' | 'training' | 'daily' | 'tour'; std: boolean; bo: number;
  slots: Slot[]; courses: string[]; round: number; phase: 'count' | 'play' | 'between' | 'done'; t0: number; until: number;
  balls: BallState[]; wins: number[]; results: RoundRes[]; winner: number; tour?: string;
}
export const COUNTDOWN = 4000, BETWEEN = 6500, CATCHUP = 20, EARLY = 8, RELAY_AFTER = 15000;

/** Tirage pendant un événement : `mix` = [part des classiques décorés, part des parcours exclusifs], le reste est inchangé. */
export interface EventPool { id: string; courses: string[]; mix: [number, number]; only: boolean }
export function pickCourses(n: number, first: string | null, rnd: Rng, ev?: EventPool | null): string[] {
  const out: string[] = first ? [first] : [], seen = () => out.map(baseId), any = (l: string[]) => { const free = l.filter((id) => !seen().includes(id)); return free[Math.floor(rnd() * free.length)]; }, classic = COURSES.map((c) => c.id);
  while (out.length < n) {
    const r = rnd();
    if (ev && (ev.only || r < ev.mix[1])) out.push(any(ev.courses)); else out.push(any(classic) + (ev && r < ev.mix[0] + ev.mix[1] ? '~' + ev.id : ''));
  }
  return out;
}
type Emit = (msg: Record<string, unknown>) => void;

export class Runner {
  m: Match; rnd: Rng; emit: Emit;
  private brains = new Map<number, Generator<void, { shot: Shot; expected: number }>>();
  private plans = new Map<number, Shot>();
  constructor(m: Match, rnd: Rng, emit: Emit) { this.m = m; this.rnd = rnd; this.emit = emit; }

  get course() { return course(this.m.courses[this.m.round]); }
  tick(now: number) { return Math.floor(((now - this.m.t0) * HZ) / 1000); }
  private ms(tick: number) { return this.m.t0 + (tick * 1000) / HZ; }
  isBot(i: number) { const s = this.m.slots[i]; return !!s.bot || !!s.relay; }

  startRound(now: number, round: number) {
    const m = this.m; m.round = round; m.phase = 'count'; m.t0 = now + COUNTDOWN; m.until = m.t0;
    const c = this.course;
    m.balls = m.slots.map((s) => ({ x: c.start[0], y: c.start[1], rest: 0, shots: 0, pen: 0, fin: null, uses: s.powers.map((p) => POWERS[p].uses), prev: null, seg: null, bounces: 0, used: 0 }));
    this.brains.clear(); this.plans.clear();
    this.emit({ t: 'match', m });
  }

  // ------------------------------------------------------------ actions
  /** Tir demandé par un joueur. Le tick annoncé est accepté dans une petite fenêtre de latence, sinon recalé. */
  shoot(i: number, dx: number, dy: number, claim: number, powers: number[], now: number): string | null {
    const m = this.m, b = m.balls[i];
    if (m.phase === 'count' && now >= m.t0) m.phase = 'play';
    if (m.phase !== 'play') return 'La manche n’a pas commencé.';
    if (b.fin !== null) return 'Tu as déjà terminé.';
    dx = Math.trunc(dx); dy = Math.trunc(dy);
    const l = dx * dx + dy * dy, nt = this.tick(now);
    if (!Number.isFinite(l) || !Number.isFinite(claim) || l > 1e6 || l < 100) return 'Tir invalide.';
    const tick = Math.max(b.rest, Math.min(nt + EARLY, Math.max(nt - NET.late, Math.trunc(claim))));
    if (b.rest > nt + EARLY) return 'La balle roule encore.';
    let mods = 0;
    for (const p of new Set(powers)) { const id = m.slots[i].powers[p]; if (!id || POWERS[id].when !== 'next' || b.uses[p] <= 0) continue; b.uses[p]--; b.used++; mods |= POWERS[id].mod; }
    this.launch(i, { tick, dx, dy, mods });
    return null;
  }
  private launch(i: number, shot: Shot) {
    const b = this.m.balls[i]; b.prev = [b.x, b.y]; b.seg = { x: b.x, y: b.y, shot }; b.shots++;
    this.apply(i);
  }
  private apply(i: number) {
    const m = this.m, b = m.balls[i], g = b.seg!, r = simulate(compile(this.course), g.x, g.y, g.shot, m.slots[i].P);
    b.x = r.x; b.y = r.y; b.rest = r.end; b.fin = r.holed ? r.end : null; b.bounces += r.bounces; if (r.water) b.pen++;
    this.brains.delete(i); this.plans.delete(i);
    this.emit({ t: 'shot', s: i, seg: g, uses: b.uses, shots: b.shots, pen: b.pen, end: [r.x, r.y, r.end, r.holed] });
  }
  power(i: number, slot: number, claim: number, now: number): string | null {
    const m = this.m, b = m.balls[i], id = m.slots[i].powers[slot], nt = this.tick(now);
    if (m.phase !== 'play' || !id || b.uses[slot] <= 0) return 'Pouvoir indisponible.';
    if (POWERS[id].when === 'fly') {
      const at = Math.min(nt + EARLY, Math.max(nt - NET.late, Math.trunc(claim)));
      if (!b.seg || !Number.isFinite(at) || at <= b.seg.shot.tick || at >= b.rest || b.seg.shot.anchor !== undefined) return 'La balle est déjà arrêtée.';
      const before = this.replay(i); b.uses[slot]--; b.used++;
      if (before.water) b.pen--;
      b.bounces -= before.bounces; b.x = b.seg.x; b.y = b.seg.y; b.seg.shot = { ...b.seg.shot, anchor: at };
      this.apply(i); return null;
    }
    if (POWERS[id].when === 'now') {
      if (b.fin !== null || !b.prev || b.rest > nt + EARLY) return 'Aucun tir à annuler.';
      b.uses[slot]--; b.used++; [b.x, b.y] = b.prev; b.prev = null; b.seg = null; b.rest = nt + HZ;
      this.brains.delete(i); this.plans.delete(i);
      this.emit({ t: 'ball', s: i, b }); return null;
    }
    return 'Ce pouvoir s’active avec le prochain tir.';
  }
  /** Tirs déjà décidés par les bots, pour reprendre un match dans un autre processus. */
  get decided(): [number, Shot][] { return [...this.plans]; }
  set decided(l: [number, Shot][]) { this.plans = new Map(l); }
  private replay(i: number): SimResult { const g = this.m.balls[i].seg!; return simulate(compile(this.course), g.x, g.y, g.shot, this.m.slots[i].P); }

  presence(uid: string, online: boolean, now: number) {
    this.m.slots.forEach((s, i) => {
      if (s.uid !== uid || s.left) return;
      if (online) { delete s.away; if (s.relay) { s.relay = false; this.brains.delete(i); this.plans.delete(i); } }
      else s.away ??= now;
      this.emit({ t: 'slot', s: i, away: s.away ?? null, relay: !!s.relay, left: !!s.left });
    });
  }
  leave(uid: string) { this.m.slots.forEach((s, i) => { if (s.uid === uid) { s.left = true; s.relay = true; this.emit({ t: 'slot', s: i, away: null, relay: true, left: true }); } }); }

  // ------------------------------------------------------------ bots
  /** Avance la réflexion des bots. Renvoie true s'il reste du travail. */
  work(over: () => boolean, now: number): boolean {
    const m = this.m;
    if (m.phase !== 'count' && m.phase !== 'play') return false;
    let busy = false;
    for (let i = 0; i < m.slots.length; i++) {
      if (!this.isBot(i) || this.plans.has(i) || m.balls[i].fin !== null) continue;
      let g = this.brains.get(i);
      if (!g) {
        const s = m.slots[i], b = m.balls[i];
        let mods = 0; if (s.bot) s.powers.forEach((p, k) => { if (b.uses[k] > 0 && POWERS[p].when === 'next') mods |= POWERS[p].mod; });
        g = think({ c: this.course, x: b.x, y: b.y, from: Math.max(b.rest, this.tick(now)), P: s.P, cfg: s.bot ?? { diff: 1, profile: 0, r: s.rk }, mods: mods & ~32, behind: m.balls.some((o, k) => m.slots[k].team !== s.team && o.fin !== null) }, this.rnd);
        this.brains.set(i, g);
      }
      while (!over()) { const r = g.next(); if (r.done) { this.brains.delete(i); this.plans.set(i, r.value.shot); break; } }
      if (!this.plans.has(i)) busy = true;
      if (over()) return true;
    }
    return busy;
  }

  // ------------------------------------------------------------ temps
  /** Applique tout ce qui est échu à l'instant `now`. */
  advance(now: number) {
    const m = this.m;
    if (m.phase === 'done') return;
    if (m.phase === 'count' && now >= m.t0) m.phase = 'play';
    for (const [i, s] of m.slots.entries()) if (s.uid && s.away && !s.relay && now - s.away > RELAY_AFTER) { s.relay = true; this.emit({ t: 'slot', s: i, away: s.away, relay: true, left: false }); }
    if (m.phase === 'play') {
      const nt = this.tick(now);
      for (const [i, shot] of [...this.plans]) if (shot.tick <= nt) {
        const b = m.balls[i];
        if (nt - shot.tick > NET.late) shot.tick = nt;
        m.slots[i].powers.forEach((p, k) => { if (shot.mods & POWERS[p].mod & ~32) { b.uses[k]--; b.used++; } });
        this.launch(i, shot);
      }
      const dl = this.deadline();
      if (nt >= dl + NET.grace || m.balls.every((b) => b.fin !== null && b.fin + NET.grace <= nt)) this.endRound(now, dl);
    } else if (m.phase === 'between' && now >= m.until) {
      if (m.winner >= 0) { m.phase = 'done'; this.emit({ t: 'done' }); } else this.startRound(now, m.round + 1);
    }
  }
  deadline(): number {
    const m = this.m, fins = m.balls.filter((b) => b.fin !== null).map((b) => b.fin!), lim = this.course.limit * HZ;
    if (!fins.length || m.mode === 'solo') return lim;
    return Math.min(lim, Math.min(...fins) + (m.mode === 'duel' ? 0 : CATCHUP * HZ));
  }
  nextWake(now: number): number {
    const m = this.m, w: number[] = [];
    if (m.phase === 'done') return Infinity;
    if (m.phase === 'count') w.push(m.t0);
    if (m.phase === 'between') w.push(m.until);
    if (m.phase === 'play') { for (const s of this.plans.values()) w.push(this.ms(s.tick)); w.push(this.ms(this.deadline() + NET.grace)); if (m.balls.every((b) => b.fin !== null)) w.push(this.ms(Math.max(...m.balls.map((b) => b.fin!)) + NET.grace)); }
    for (const s of m.slots) if (s.uid && s.away && !s.relay) w.push(s.away + RELAY_AFTER + 1);
    return Math.max(now + 1, Math.min(...w));
  }
  private endRound(now: number, dl: number) {
    const m = this.m, c = this.course, n = nav(c), lim = c.limit, teams = Math.max(...m.slots.map((s) => s.team)) + 1;
    const rows = m.balls.map((b, s) => ({ s, t: b.fin !== null && b.fin <= dl ? b.fin / HZ : null, d: distAt(n, b.x, b.y), pts: 0, shots: b.shots, pen: b.pen }));
    rows.sort((a, b) => (a.t ?? 1e6 + a.d) - (b.t ?? 1e6 + b.d));
    rows.forEach((r, i) => { r.pts = m.mode === 'duel' ? (i === 0 ? 1 : 0) : r.t !== null ? Math.max(1, 4 - i) : 0; });
    const tp = Array<number>(teams).fill(0), tt = Array<number>(teams).fill(0);
    for (const r of rows) { tp[m.slots[r.s].team] += r.pts; tt[m.slots[r.s].team] += r.t ?? lim + r.d / 100; }
    let win = 0; for (let k = 1; k < teams; k++) if (tp[k] > tp[win] || (tp[k] === tp[win] && tt[k] < tt[win])) win = k;
    const res: RoundRes = { course: m.courses[m.round], order: rows.map(({ d: _d, ...r }) => r), teams: tp, win };
    m.results.push(res);
    if (m.mode === 'ffa') tp.forEach((p, k) => (m.wins[k] += p)); else m.wins[win]++;
    const need = Math.floor(m.bo / 2) + 1, over = m.mode === 'ffa' || m.mode === 'solo' ? m.results.length >= m.bo : m.wins.some((w) => w >= need);
    if (over) {
      let w = 0;
      const time = (t: number) => m.results.reduce((a, r) => a + r.order.filter((o) => m.slots[o.s].team === t).reduce((q, o) => q + (o.t ?? 200), 0), 0);
      for (let k = 1; k < teams; k++) if (m.wins[k] > m.wins[w] || (m.wins[k] === m.wins[w] && time(k) < time(w))) w = k;
      m.winner = w;
    }
    m.phase = 'between'; m.until = now + (over ? 3200 : BETWEEN);
    this.emit({ t: 'round', res, wins: m.wins, winner: m.winner, until: m.until });
  }
}
export function newMatch(o: Pick<Match, 'id' | 'room' | 'mode' | 'kind' | 'std' | 'bo' | 'slots' | 'courses'> & { tour?: string }): Match {
  const teams = Math.max(...o.slots.map((s) => s.team)) + 1;
  return { ...o, round: 0, phase: 'count', t0: 0, until: 0, balls: [], wins: Array<number>(teams).fill(0), results: [], winner: -1 };
}
/** Joue réellement un match sans spectateur (bots de tournoi) en temps virtuel. Rend la main régulièrement.
 *  `clock` garde l'heure virtuelle et les tirs déjà décidés : avec le match, cela suffit pour reprendre plus tard, même dans un autre processus. */
export interface Clock { now: number; plans?: [number, Shot][] }
export function* playOut(m: Match, rnd: Rng, clock: Clock = { now: 0 }): Generator<void, Match> {
  const r = new Runner(m, rnd, () => {});
  if (!clock.now) { clock.now = 1; r.startRound(1, 0); }
  if (clock.plans) r.decided = clock.plans;
  while (m.phase !== 'done') { let k = 0; while (r.work(() => k++ > 0, clock.now)) { clock.plans = r.decided; yield; k = 0; } clock.now = r.nextWake(clock.now); r.advance(clock.now); clock.plans = r.decided; }
  return m;
}
export { MODS };
