/**
 * Tutoriel : une vraie mini-partie, jouée seulement sur ce téléphone. Deux gestes à faire (poser la balle, tirer), puis les règles en trois lignes.
 * Rien n'est envoyé au serveur : ni statistiques, ni classement, ni récompenses.
 */
import { course } from '../shared/courses.ts';
import type { Match, Seg, Slot } from '../shared/match.ts';
import { compile, forceOf, simulate } from '../shared/physics.ts';
import { travel, type Game } from './game.ts';
import * as clk from './clock.ts';

/** Son sol ramène la balle vers le trou : le premier tir a toutes les chances de rentrer. */
const FIELD = 'cuvette', TRIES = 4;
const HAND = '<svg viewBox="0 0 48 60" aria-hidden="true"><path d="M17 5c3.600 0 5.500 2.600 5.500 6v14.500c1-1.200 2.300-1.700 3.700-1.500 1.900.200 3.200 1.400 3.600 3 1.100-.9 2.400-1.200 3.800-.8 1.700.4 2.800 1.600 3.100 3.100 1-.5 2.200-.6 3.300-.1 1.900.8 2.700 2.500 2.600 4.700l-.5 10c-.4 7.600-5 12.100-12.600 12.100h-4.700c-4.900 0-8.200-1.800-11-5.900L5.200 38.600c-1.500-2.300-1.300-4.700.5-6.100 1.900-1.500 4.200-1 5.800.8V11c0-3.400 1.900-6 5.500-6z" fill="#fff" stroke="#0b1f4d" stroke-width="3" stroke-linejoin="round"/></svg>';
const TEXT = { pose: ['Pose ta balle', 'Touche le damier'], vise: ['Tire en arrière', 'Glisse ton doigt n’importe où, puis lâche'], lache: ['Lâche pour tirer !', 'Plus tu tires loin, plus c’est fort'], encore: ['Presque !', 'Tire encore, elle repart d’où elle est'], roule: ['', ''], bravo: ['Dans le trou !', ''] } as const;
type Step = keyof typeof TEXT;

export class Tuto {
  private g: Game; private id = 'tuto' + performance.now(); private el = document.createElement('div'); private step: Step | '' = ''; private since = 0; private over = 0; private end: () => void;
  constructor(g: Game, me: Slot, end: () => void) {
    this.g = g; this.end = end; clk.setSpeed(1); const c = course(FIELD); this.el.id = 'tuto'; this.el.innerHTML = `<div class="hand">${HAND}</div><div class="say" role="status"></div><button class="pass" data-a="tutoend">Passer</button>`; document.body.append(this.el);
    const m = { id: this.id, room: '', mode: 'duel', kind: 'daily' /* décor d'origine, clair, pour tout le monde */, std: false, bo: 1, v: 4, slots: [{ ...me, team: 0, powers: [] }], courses: [FIELD], round: 0, phase: 'play', results: [], wins: [0], winner: -1, film: [], t0: clk.now(), until: 0, turn: { i: 0, at: 0, end: 1e9 },
      balls: [{ x: c.start[0], y: c.start[1], rest: 0, shots: 0, pen: 0, fin: null, uses: [], prev: null, seg: null, bounces: 0, used: 0, place: true, out: true }] } as unknown as Match;
    g.setMatch(m, me.uid!); g.local = (seg) => this.shoot(seg); g.beat = () => this.tick();
  }
  /** Le tutoriel s'efface dès qu'une vraie partie prend l'écran. */
  get on() { return this.g.m?.id === this.id; }
  private shoot(seg: Seg) {
    const m = this.g.m!, r = simulate(compile(this.g.c), seg.x, seg.y, seg.shot, m.slots[0].P, { others: [], t: 0, home: seg.h }), b = { ...m.balls[0] };
    Object.assign(b, { shots: b.shots + 1, seg, x: r.x, y: r.y, rest: r.end, fin: r.holed ? r.at : null }); delete b.place; delete b.out; this.g.onShot({ s: 0, seg, balls: [b], turn: m.turn });
  }
  private say(s: Step) { if (this.step === s) return; this.step = s; this.since = clk.now(); const [a, b] = TEXT[s], e = this.el.querySelector<HTMLElement>('.say')!; e.hidden = !a; e.innerHTML = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }
  private hand(x: number, y: number, a: number, down: boolean) { const h = this.el.querySelector<HTMLElement>('.hand')!; h.style.opacity = String(a); h.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${down ? 0.88 : 1})`; h.classList.toggle('down', down); }
  /** À chaque image : la bonne consigne, et la main qui montre le geste pendant que la vraie visée apparaît. */
  private tick() {
    if (!this.on) return this.stop(); const g = this.g, b = g.m!.balls[0], v = g.v, demo = g.aim?.id === -7;
    if (this.over) { if (clk.now() > this.over) { this.over = Infinity; this.end(); } return; }
    if (b.shots && g.still && (b.fin !== null || b.shots >= TRIES)) { if (b.fin !== null) this.say('bravo'); this.over = clk.now() + (b.fin !== null ? 1500 : 300); return; }
    if (!g.canShoot()) { this.hand(0, 0, 0, false); if (g.sent || !g.still) this.say('roule'); return; }
    if (g.waiting) { this.say('pose'); const u = ((clk.now() - this.since) / 1300) % 1; this.hand(g.c.start[0] * v.s + v.ox, g.c.start[1] * v.s + v.oy + 14 * Math.max(0, 1 - u * 3), 1, u > 0.3 && u < 0.6); return; }
    if (g.aim && !demo) { this.say(g.aim.ok ? 'lache' : b.shots ? 'encore' : 'vise'); this.hand(0, 0, 0, false); return; }
    this.say(b.shots ? 'encore' : 'vise');
    // Démonstration : le doigt recule, le trait grandit en même temps.
    const w = (clk.now() - this.since) / 2600, u = w % 1, h = g.c.hole, L = Math.hypot(h[0] - b.x, h[1] - b.y) || 1, dx = (h[0] - b.x) / L, dy = (h[1] - b.y) / L, x0 = v.w / 2, y0 = v.h * 0.5, top = g.span(y0), f = forceOf(g.m!.slots[0].P.vmax), p = Math.max(0.3, Math.min(0.7, 0.2 + L / 640));
    const k = Math.max(0, Math.min(1, (u - 0.16) / 0.42)), e = k * k * (3 - 2 * k), on = u > 0.1 && u < 0.78, far = 18 + (travel(f * p * e) / travel(f)) * (top - 18), a = Math.min(1, u * 12, (0.94 - u) * 10);
    this.hand(x0 - dx * (on && e ? far : u >= 0.78 ? far : 0), y0 - dy * (on && e ? far : u >= 0.78 ? far : 0), Math.max(0, a), on);
    g.aim = on && e > 0.03 ? { id: -7, x: x0, y: y0, dx, dy, p: p * e, ok: true, max: top, dead: 18, far: true } : null;
  }
  stop() { if (this.g.local) { this.g.local = null; this.g.beat = null; if (this.g.aim?.id === -7) this.g.aim = null; } this.el.remove(); this.over = Infinity; }
}
