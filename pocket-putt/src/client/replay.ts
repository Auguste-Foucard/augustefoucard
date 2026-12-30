/** Lecteur de replays : le jeu lui-même, à qui l'on redonne les tirs un par un. Les temps de réflexion sont coupés ; toucher l'écran passe au tir suivant. */
import { HZ } from '../shared/physics.ts';
import { course } from '../shared/courses.ts';
import { teeClamp } from '../shared/tee.ts';
import { rerun, segOf, type Film } from '../shared/film.ts';
import type { Match } from '../shared/match.ts';
import type { Game } from './game.ts';
import { net } from './net.ts';

const LEAD = 0.75, REST = 0.45, HOLE = 1.7, OPEN = 1.9;
export class Replay {
  private f: Film; private g: Game; private k = -1; private timer = 0; private m!: Match; private done: () => void; private mine = '';
  constructor(g: Game, f: Film, done: () => void) { this.f = f; this.g = g; this.done = done; this.mine = 'film' + performance.now(); g.nextShot = () => this.skip(); this.next(); }
  /** Le lecteur s'efface dès qu'une vraie partie prend l'écran. */
  get on() { return this.g.m?.id === this.mine; }
  private round(r: number) {
    const f = this.f, c = course(f.courses[r]), res = f.res.slice(0, r).map((win, i) => ({ course: f.courses[i], order: [], teams: [], win, ...(course(f.courses[i]).target ? { tie: true } : {}) }));
    const wins = f.wins.map((_, t) => res.filter((x) => x.win === t).length);
    this.m = { id: this.mine, room: '', mode: f.mode, kind: f.kind, std: false, bo: f.courses.length, v: 4, slots: f.slots.map((s) => ({ ...s, bot: undefined })), courses: f.courses, ...(f.look ? { look: f.look } : {}), ...(f.tour ? { tour: f.tour, leg: f.leg } : {}), round: r, phase: 'play', results: res, wins, winner: -1, film: [], t0: net.now(), until: 0, turn: { i: 0, at: 0, end: 1e9 }, ...(c.target ? { tb: f.wins.map((_, t) => t) } : {}),
      balls: f.slots.map((s) => ({ x: c.start[0], y: c.start[1], rest: 0, shots: 0, pen: 0, fin: null, uses: s.powers.map(() => 1), prev: null, seg: null, bounces: 0, used: 0, place: true, out: true })) } as unknown as Match;
    this.g.setMatch(this.m, '');
  }
  private next() {
    clearTimeout(this.timer); const f = this.f, t = f.takes[++this.k]; if (!t) return this.end(); if (this.k && !this.on) return;
    const fresh = !this.k || f.takes[this.k - 1][0] !== t[0]; if (fresh) this.round(t[0]);
    const m = this.m, seg = segOf(t), s = t[1], b = m.balls[s] as Match['balls'][number] & { set?: boolean };
    // Positions exactes au moment du tir : la balle qui joue, puis toutes celles qui étaient sur le terrain.
    const at = (i: number, x: number, y: number) => { const q = m.balls[i]; q.x = x; q.y = y; delete q.place; delete q.out; const o = this.g.gh[i]; o.tr = null; o.x = x; o.y = y; };
    m.balls.forEach((q, i) => { q.seg = null; if (q.fin !== null) return; const o = seg.o?.find((z) => z[0] === i); if (o) { at(i, o[1], o[2]); const f = o[3] ?? 0; if (f & 1) q.rep = 1; else delete q.rep; if (f & 2) q.inv = 1; else delete q.inv; if (f & 4) q.anc = 1; else delete q.anc; } else if (i !== s && !m.tb) { q.out = q.place = true; } });
    at(s, seg.x, seg.y); delete b.rep; delete b.anc; this.g.play = null; m.turn = { i: s, at: seg.shot.tick, end: 1e9 }; const lead = fresh ? OPEN : LEAD; m.t0 = net.now() - (seg.shot.tick * 1000) / HZ + lead * 1000; this.g.preview(s, seg.shot); this.g.drawHud();
    this.timer = window.setTimeout(() => this.shoot(), lead * 1000);
  }
  private shoot() {
    if (!this.on) return; const f = this.f, t = f.takes[this.k], m = this.m, s = t[1], seg = segOf(t), r = rerun(f, t), c = course(f.courses[t[0]]), balls = m.balls.map((q) => ({ ...q })), b = balls[s];
    b.shots++; b.seg = seg; b.x = r.x; b.y = r.y; b.rest = r.end; b.fin = r.holed ? r.at : null; if (seg.shot.mods & 128 && !r.holed && !r.water) b.rep = 1; if (seg.shot.anchor !== undefined && !r.holed && !r.water) b.anc = 1;
    for (const q of r.others) { const o = balls[q.k]; o.x = q.x; o.y = q.y; if (q.holed) o.fin = q.at; if (q.killed || q.water) { delete o.rep; delete o.anc; if (q.killed) { o.out = o.place = true; [o.x, o.y] = teeClamp(c, ...c.start); } } }
    this.g.onShot({ s, seg, balls, turn: m.turn }); this.m = this.g.m!;
    const end = ((r.end - seg.shot.tick) / HZ + (r.holed || r.others.some((o) => o.holed) ? HOLE : REST)) * 1000; this.timer = window.setTimeout(() => (this.on ? this.next() : 0), end);
  }
  /** Tir suivant, sans attendre. */
  skip() { if (this.on) this.next(); }
  private end() { const on = this.on; this.stop(); if (on) this.done(); }
  stop() { clearTimeout(this.timer); this.g.nextShot = null; this.k = 1e9; }
}
