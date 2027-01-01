/** Lecteur de replays : le jeu lui-même, à qui l'on redonne les tirs un par un. Les temps de réflexion sont coupés ; toucher l'écran passe au tir suivant. Pause, x2 et x4 agissent sur l'horloge du terrain : balles, effets et enchaînements restent ensemble. */
import { HZ, MODS } from '../shared/physics.ts';
import { course } from '../shared/courses.ts';
import { teeClamp } from '../shared/tee.ts';
import { isWave, rerun, segOf, type Film } from '../shared/film.ts';
import { worldOf, type Match, type RoundRes } from '../shared/match.ts';
import type { Game } from './game.ts';
import * as clk from './clock.ts';

const LEAD = 0.75, REST = 0.45, HOLE = 1.7, OPEN = 1.9, SCORE = 2.6;
/** Ce que le lecteur annonce : résultat d'une manche (ou rien, pour l'effacer), puis la fin. */
export interface Show { round: (m: Match, r: RoundRes | null) => void; done: () => void }
/** Pouvoirs portés par une balle au moment du tir, d'après le film. */
const worn = (q: Match['balls'][number], f: number) => { if (f & 248) q.fx = { ...(f & 8 ? { col: 1 } : {}), ...(f & 16 ? { mir: 1 } : {}), ...(f & 32 ? { ctr: 1 as const } : {}), ...(f & 64 ? { gar: 1 as const } : {}), ...(f & 128 ? { pre: 1 as const } : {}) }; else delete q.fx; };
export class Replay {
  readonly f: Film; private g: Game; private k = -1; private due = Infinity; private todo: () => void = () => {}; private m!: Match; private show: Show; private mine = ''; /** dernière manche dont le résultat a été montré */ private told = -1;
  constructor(g: Game, f: Film, show: Show) { this.f = f; this.g = g; this.show = show; clk.setSpeed(1); this.mine = 'film' + performance.now(); g.nextShot = () => this.skip(); g.beat = () => { if (clk.now() >= this.due) { this.due = Infinity; this.todo(); } }; this.next(); }
  /** terrain à la fin du tir précédent : ce que les obstacles mobiles font ensuite s'en déduit */ private base: Match | null = null;
  /**
   * Ce que les obstacles mobiles ont fait aux balles posées avant le tick `to` : les moments où quelque chose bouge, [début, fin].
   * `null` : le terrain a changé autrement (balle posée, échange), on repart des positions du tir.
   */
  private moves(to: number, same: (k: number) => [number, number] | null): [number, number][] | null {
    const m = this.base; if (!m) return null; const w = worldOf(m, course(m.courses[m.round])), out: [number, number][] = [], had = w.bodies.map((b) => b.k); if (to <= w.tick) return null;
    while (w.tick < to) { w.run(w.tick + 1); if (w.moving) { const l = out.at(-1), t = w.tick; if (l && t - l[1] < HZ * 0.8) l[1] = t; else out.push([t, t]); } else if (!w.live) break; } w.run(to);
    for (const k of had) { const q = w.of(k)!, at = same(k), s = w.state(q); if (q.holed ? at : !at || Math.hypot(at[0] - s.x, at[1] - s.y) > 0.01) return null; } return out;
  }
  /** Se place à ce tick, puis laisse filer le temps jusqu'à `end`. */
  private leap(from: number, end: number, then: () => void) { const now = this.g.tick(); if (from > now + 4) { this.m.t0 = clk.now() - (from * 1000) / HZ; this.g.jump(); } this.after(Math.max(0, ((end - Math.max(from, now)) * 1000) / HZ), then); }
  /** Montre ces moments l'un après l'autre. */
  private watch(l: [number, number][], then: () => void) { const q = l.shift(); if (!q) return then(); if (!this.on) return; this.leap(q[0] - 0.4 * HZ, q[1] + 0.25 * HZ, () => this.watch(l, then)); }
  private after(ms: number, f: () => void) { this.todo = f; this.due = clk.now() + ms; }
  /** 0 : pause ; 1 : vitesse normale ; 2 ou 4 : avance rapide. */
  get rate() { return clk.speed(); }
  set rate(r: number) { clk.setSpeed(r); }
  /** Le lecteur s'efface dès qu'une vraie partie prend l'écran. */
  get on() { return this.g.m?.id === this.mine; }
  /** Résultats de chaque manche. Les replays d'avant la 5.3 ne gardaient que l'équipe gagnante. */
  private get res(): RoundRes[] { return this.f.rs?.length ? this.f.rs : this.f.res.map((win, i) => ({ course: this.f.courses[i], order: [], teams: [], win, ...(course(this.f.courses[i]).tie ? { tie: true } : {}) })); }
  private round(r: number) {
    this.base = null;
    const f = this.f, c = course(f.courses[r]), res = this.res.slice(0, r);
    const wins = f.wins.map((_, t) => res.filter((x) => x.win === t).length);
    this.m = { id: this.mine, room: '', mode: f.mode, kind: f.kind, std: false, bo: f.courses.length, v: 4, slots: f.slots.map((s) => ({ ...s, bot: undefined })), courses: f.courses, ...(f.look ? { look: f.look } : {}), ...(f.sem ? { sem: f.sem, gone: res.flatMap((x) => (x.out === undefined ? [] : [x.out])) } : {}), ...(f.tour ? { tour: f.tour, leg: f.leg } : {}), round: r, phase: 'play', results: res, wins, winner: -1, film: [], t0: clk.now(), until: 0, turn: { i: 0, at: 0, end: 1e9 }, ...(c.tie ? { tb: f.wins.map((_, t) => t) } : {}),
      balls: f.slots.map((s) => ({ x: c.start[0], y: c.start[1], rest: 0, shots: 0, pen: 0, fin: null, uses: s.powers.map(() => 1), prev: null, seg: null, bounces: 0, used: 0, place: true, out: true })) } as unknown as Match;
    this.g.setMatch(this.m, '');
  }
  private next() {
    if (this.k >= 0 && !this.on) return; const f = this.f, was = f.takes[this.k], t = f.takes[this.k + 1];
    // Manche finie : son résultat reste affiché un instant, puis le parcours suivant arrive.
    if (was && this.told !== was[0] && (!t || t[0] !== was[0])) { this.told = was[0]; const r = this.res[was[0]];
      // Dernière balle poussée dans le trou par un obstacle, après le dernier tir.
      const late = this.base && r?.order.find((o) => o.t !== null && this.base!.balls[o.s].fin === null); if (late) { const end = Math.round(late.t! * HZ); this.told = -1; this.base = null; this.leap(end - HZ, end + HZ, () => this.next()); return; }
      if (r?.order.length) { this.m.wins = this.m.wins.map((_, k) => this.res.slice(0, was[0] + 1).filter((x) => x.win === k).length); this.m.results = this.res.slice(0, was[0] + 1); this.g.drawHud(); this.show.round(this.m, r); this.after(SCORE * 1000, () => this.next()); return; } }
    this.k++; if (!t) return this.end(); const fresh = !was || was[0] !== t[0]; if (fresh) { if (was) this.show.round(this.m, null); this.round(t[0]); }
    const m = this.m, seg = segOf(t), s = t[1], b = m.balls[s] as Match['balls'][number] & { set?: boolean };
    // Positions exactes au moment du tir : la balle qui joue, puis toutes celles qui étaient sur le terrain.
    const at = (i: number, x: number, y: number) => { const q = m.balls[i]; q.x = x; q.y = y; delete q.place; delete q.out; delete q.vx; delete q.vy; const o = this.g.gh[i]; o.tr = null; o.x = x; o.y = y; };
    const lead = fresh ? OPEN : LEAD, to = seg.shot.tick, l = fresh || m.tb || !course(f.courses[t[0]]).movers ? null : this.moves(to, (k) => { if (k === s) return [seg.x, seg.y]; const o = seg.o?.find((z) => z[0] === k); return o ? [o[1], o[2]] : null; });
    if (l) { const a = to - lead * HZ; this.watch(l.filter((q) => q[0] < a - 0.4 * HZ).map((q): [number, number] => [q[0], Math.min(q[1], a)]), () => { delete b.rep; delete b.anc; for (const q of m.balls) q.seg = null; m.turn = { i: s, at: to, end: 1e9 }; if (b.place) at(s, seg.x, seg.y); this.leap(a, to, () => this.shoot()); this.g.preview(s, seg.shot); this.g.drawHud(); }); return; }
    m.balls.forEach((q, i) => { q.seg = null; if (q.fin !== null) return; const o = seg.o?.find((z) => z[0] === i); if (o) { at(i, o[1], o[2]); const f = o[3] ?? 0; if (f & 1) q.rep = 1; else delete q.rep; if (f & 2) q.inv = 1; else delete q.inv; if (f & 4) q.anc = 1; else delete q.anc; worn(q, f); } else if (i !== s && !m.tb) { q.out = q.place = true; } });
    at(s, seg.x, seg.y); delete b.rep; delete b.anc; if ((seg.f ?? 0) & 2) b.inv = 1; worn(b, seg.f ?? (seg.shot.mods & MODS.big ? 8 : 0)); if (seg.z) m.areas = seg.z; else delete m.areas; this.g.play = null; m.turn = { i: s, at: seg.shot.tick, end: 1e9 }; m.w = to; m.t0 = clk.now() - (seg.shot.tick * 1000) / HZ + lead * 1000; this.g.rebase(); this.g.jump(); if (!isWave(t)) this.g.preview(s, seg.shot); this.g.drawHud();
    this.after(lead * 1000, () => this.shoot());
  }
  private shoot() {
    if (!this.on) return; const f = this.f, t = f.takes[this.k], m = this.m, s = t[1], seg = segOf(t), r = rerun(f, t), c = course(f.courses[t[0]]), balls = m.balls.map((q) => ({ ...q })), b = balls[s];
    if (!isWave(t)) b.shots++; b.seg = seg; b.x = r.x; b.y = r.y; b.vx = r.vx; b.vy = r.vy; b.rest = r.end; b.fin = r.holed ? r.at : null; b.prev = [seg.x, seg.y]; if (r.water && m.tb) b.wet = 0; else delete b.wet; if (seg.shot.mods & 128 && !r.holed && !r.water) b.rep = 1; if (seg.shot.anchor !== undefined && !r.holed && !r.water) b.anc = 1;
    for (const q of r.others) { const o = balls[q.k]; o.x = q.x; o.y = q.y; o.vx = q.vx; o.vy = q.vy; if (q.holed) o.fin = q.at; if (o.fx && (q.mir || q.ctr)) worn(o, (q.mir ? 0 : o.fx.mir ? 16 : 0) + (q.ctr ? 0 : o.fx.ctr ? 32 : 0) + (o.fx.col ? 8 : 0) + (o.fx.gar ? 64 : 0) + (o.fx.pre ? 128 : 0)); if (q.killed || q.water) { delete o.rep; delete o.anc; delete o.fx; if (q.killed) { o.out = o.place = true; [o.x, o.y] = teeClamp(c, ...c.start); } } }
    this.base = { ...m, balls: balls.map((q) => ({ ...q })), w: r.end }; this.g.onShot({ s, seg, balls, turn: m.turn, w: r.end, areas: (seg.z ?? []).filter((z) => !r.used?.includes(z.id)) }); this.m = this.g.m!;
    const end = ((r.end - seg.shot.tick) / HZ + (r.holed || r.others.some((o) => o.holed) ? HOLE : REST)) * 1000; this.after(end, () => this.next());
  }
  /** Tir suivant, sans attendre. */
  skip() { if (!this.on || this.k > 1e8) return; if (!clk.speed()) clk.setSpeed(1); this.next(); }
  private end() { const on = this.on; this.stop(); if (on) this.show.done(); }
  stop() { this.due = Infinity; this.g.nextShot = this.g.beat = null; clk.setSpeed(1); this.k = 1e9; }
}
