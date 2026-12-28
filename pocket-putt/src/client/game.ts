/** Vue de match : visée tactile, prédiction locale, lissage des autres joueurs, tableau de marque. */
import { course } from '../shared/courses.ts';
import { H, W, type Course } from '../shared/course.ts';
import { BALL_R, compile, HZ, simulate, type Shot, type SimResult } from '../shared/physics.ts';
import { think, type BotView } from '../shared/ai.ts';
import { DIFFS, POWERS, QUICK, STANDARD } from '../shared/data.ts';
import { TRAILS } from '../shared/progress.ts';
import type { Match } from '../shared/match.ts';
import { ballOf, drawBall, paintStatic, Scene, type View } from './render.ts';
import { avatar, icon } from './icons.ts';
import { buzz, prefs, sfx } from './audio.ts';
import { net } from './net.ts';

export const TEAM = ['#2f86d6', '#e23f45', '#f0a21f', '#3f9d5a'];
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
interface Ghost { r: SimResult | null; shot: Shot | null; view: number; ev: number; x: number; y: number; roll: number; sunk: number; trail: [number, number][]; say?: { i: number; t: number } }
const $ = (s: string) => document.querySelector(s) as HTMLElement;

export class Game {
  bg = $('#bg') as unknown as HTMLCanvasElement; fg = $('#fg') as unknown as HTMLCanvasElement; g = this.fg.getContext('2d')!; hud = $('#hud');
  v: View = { s: 1, ox: 0, oy: 0, w: 1, h: 1 }; dpr = 1; c: Course = course('potager'); scene = new Scene(this.c);
  m: Match | null = null; me = -1; gh: Ghost[] = []; uid = ''; overlay = false;
  aim: { id: number; x: number; y: number; dx: number; dy: number; p: number; ok: boolean; max: number } | null = null; armed = new Set<number>(); sent = false;
  private last = 0; private lastCount = 9; private hudKey = ''; fps = 60; private demo: { x: number; y: number; r: SimResult | null; t0: number; g: ReturnType<typeof think> | null; shot: Shot | null } | null = null;
  private pvKey = ''; private pv: SimResult | null = null;
  constructor() {
    addEventListener('resize', () => this.layout()); visualViewport?.addEventListener('resize', () => this.layout());
    const f = this.fg;
    f.addEventListener('pointerdown', (e) => this.down(e)); f.addEventListener('pointermove', (e) => this.move(e)); f.addEventListener('pointerup', (e) => this.up(e)); f.addEventListener('pointercancel', () => (this.aim = null)); f.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const t of ['touchstart', 'touchmove']) f.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.aim = null; });
    this.show('potager'); this.demo = { x: this.c.start[0], y: this.c.start[1], r: null, t0: 0, g: null, shot: null }; requestAnimationFrame((t) => this.frame(t));
  }
  tick() { return this.m ? ((net.now() - this.m.t0) * HZ) / 1000 : (performance.now() * HZ) / 1000; }
  show(id: string) { this.c = course(id); this.scene = new Scene(this.c); this.layout(); }
  layout() {
    const w = innerWidth, h = innerHeight, cs = getComputedStyle(document.documentElement), st = parseFloat(cs.getPropertyValue('--st')) || 0, sb = parseFloat(cs.getPropertyValue('--sb')) || 0;
    const top = this.m ? st + 62 : 0, bot = this.m ? sb + 62 : 0, s = this.m ? Math.min((w - 4) / (W - 14), (h - top - bot) / (H - 10)) : Math.max(w / W, h / H) * 1.02;
    this.v = { s, ox: (w - W * s) / 2, oy: top + (h - top - bot - H * s) / 2, w, h };
    const d = devicePixelRatio || 1, k = Math.min(d, 2.5); this.dpr = Math.min(d, 2);
    this.bg.width = w * k; this.bg.height = h * k; this.fg.width = w * this.dpr; this.fg.height = h * this.dpr;
    paintStatic(this.bg.getContext('2d')!, this.c, this.v, k); document.documentElement.style.setProperty('--edge', getComputedStyle(this.bg).backgroundColor);
  }

  // ------------------------------------------------------------ messages du serveur
  setMatch(m: Match, uid: string) {
    this.demo = null; const same = this.m && this.m.id === m.id && this.m.round === m.round && this.m.t0 === m.t0; this.m = m; this.uid = uid; this.me = m.slots.findIndex((s) => s.uid === uid); this.aim = null;
    if (!same) { this.armed.clear(); this.lastCount = 9; this.scene.parts = []; }
    this.show(m.courses[m.round]); document.body.classList.add('playing'); this.hud.hidden = false; this.sent = false;
    const now = this.tick();
    this.gh = m.balls.map((b, i) => { const g: Ghost = { r: null, shot: null, view: now, ev: 0, x: b.x, y: b.y, roll: 0, sunk: 0, trail: [] }; if (b.seg) { g.shot = b.seg.shot; g.r = simulate(compile(this.c), b.seg.x, b.seg.y, b.seg.shot, m.slots[i].P, { record: true }); g.ev = g.r.events.filter((e) => e.t < now).length; if (b.fin !== null && b.fin < now) g.sunk = 1; } return g; });
    this.hudKey = ''; this.drawHud();
  }
  onShot(q: any) {
    const m = this.m; if (!m) return; const b = m.balls[q.s], g = this.gh[q.s], sh: Shot = q.seg.shot; b.seg = q.seg; b.uses = q.uses; b.shots = q.shots; b.pen = q.pen; [b.x, b.y, b.rest] = q.end; b.fin = q.end[3] ? q.end[2] : null; if (q.s === this.me) this.sent = false;
    const old = g.shot, sameShot = old && old.dx === sh.dx && old.dy === sh.dy && old.tick === sh.tick && old.mods === sh.mods, r = simulate(compile(this.c), q.seg.x, q.seg.y, sh, m.slots[q.s].P, { record: true });
    if (Math.abs(r.x - q.end[0]) + Math.abs(r.y - q.end[1]) > 0 || r.end !== q.end[2]) { (window as any).__desync = ((window as any).__desync ?? 0) + 1; console.warn('désynchronisation', r.x, r.y, r.end, q.end); }
    if (!sameShot) { g.ev = 0; g.view = q.s === this.me && old ? this.tick() : sh.tick; g.trail = []; } g.r = r; g.shot = sh; this.drawHud();
  }
  onBall(q: any) { const m = this.m; if (!m) return; m.balls[q.s] = q.b; const g = this.gh[q.s]; g.r = null; g.shot = null; g.x = q.b.x; g.y = q.b.y; g.trail = []; if (q.s === this.me) this.sent = false; this.drawHud(); }
  onSlot(q: any) { const s = this.m?.slots[q.s]; if (!s) return; s.away = q.away ?? undefined; s.relay = q.relay; s.left = q.left; this.drawHud(); }
  onSay(q: any) { if (!this.m) return; const i = this.m.slots.findIndex((s) => s.uid === q.uid); if (i >= 0) { this.gh[i].say = { i: q.i, t: performance.now() }; sfx('say'); } }
  close() { this.m = null; this.aim = null; document.body.classList.remove('playing'); this.hud.hidden = true; this.demo = { x: this.c.start[0], y: this.c.start[1], r: null, t0: 0, g: null, shot: null }; this.layout(); }

  // ------------------------------------------------------------ visée
  canShoot() { const m = this.m; if (!m || this.me < 0 || this.overlay || (m.phase as string) === 'between' || m.phase === 'done') return false; const b = m.balls[this.me]; return b.fin === null && !this.sent && this.tick() >= b.rest - 1; }
  private down(e: PointerEvent) {
    e.preventDefault(); if (this.aim) { this.aim = null; return; } if (!this.canShoot()) return; const b = this.m!.balls[this.me], bx = b.x * this.v.s + this.v.ox, by = b.y * this.v.s + this.v.oy;
    if (!prefs.anywhere && Math.hypot(e.clientX - bx, e.clientY - by) > 52) return;
    try { this.fg.setPointerCapture(e.pointerId); } catch { /* pointeur synthétique */ } this.aim = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, p: 0, ok: false, max: Math.min(150, innerWidth * 0.36, innerHeight * 0.24) };
  }
  private move(e: PointerEvent) {
    const a = this.aim; if (!a || a.id !== e.pointerId) return; const ev = e.getCoalescedEvents?.().at(-1) ?? e, x = a.x - ev.clientX, y = a.y - ev.clientY, l = Math.hypot(x, y), dead = 12, was = Math.round(a.p * 10);
    a.ok = l > dead; if (!a.ok) { a.p = 0; return; } const u = Math.min(1, (l - dead) / (a.max - dead)), con = this.m!.slots[this.me].P.capture; a.p = Math.max(0.03, u ** (1.12 + (con - 330) / 700)); a.dx = x / l; a.dy = y / l;
    if (Math.round(a.p * 10) !== was) { sfx('aim', a.p); if (a.p === 1) buzz(8); }
  }
  private shotFor(): Shot { const a = this.aim!; let dx = Math.trunc(a.dx * a.p * 1000), dy = Math.trunc(a.dy * a.p * 1000), mods = 0; for (const k of this.armed) mods |= POWERS[this.m!.slots[this.me].powers[k]].mod; return { tick: Math.floor(this.tick()), dx, dy, mods }; }
  private up(e: PointerEvent) {
    const a = this.aim; if (!a || a.id !== e.pointerId) return; this.move(e); if (!a.ok || !this.canShoot()) { this.aim = null; return; }
    if (this.tick() < 0) { this.aim = null; this.flash('Attends le départ !'); return; }
    const m = this.m!, b = m.balls[this.me], shot = this.shotFor(); shot.tick = Math.max(shot.tick, b.rest); this.aim = null;
    if (!net.up) { this.flash('Reconnexion…'); return; }
    // Prédiction : la balle part tout de suite. Le serveur recalcule le même tir et fait autorité.
    const g = this.gh[this.me]; g.r = simulate(compile(this.c), b.x, b.y, shot, m.slots[this.me].P, { record: true }); g.shot = shot; g.ev = 0; g.view = this.tick(); g.trail = []; this.sent = true;
    net.send('shoot', { dx: shot.dx, dy: shot.dy, tick: shot.tick, pw: [...this.armed] }); this.armed.clear(); sfx('shot', a.p); buzz(14); this.scene.burst(b.x, b.y, 7, '#ffffff', 70, 2); this.drawHud();
    setTimeout(() => { if (this.sent && this.m === m) void net.ask('sync').then((r) => { if (this.sent && r.match) this.setMatch(r.match, this.uid); }); }, 2500);
  }
  usePower(k: number) {
    const m = this.m; if (!m || this.me < 0) return; const id = m.slots[this.me].powers[k], b = m.balls[this.me]; if (!id || b.uses[k] <= 0 || b.fin !== null) return; const w = POWERS[id].when;
    if (w === 'next') { if (this.armed.has(k)) this.armed.delete(k); else this.armed.add(k); sfx('power'); }
    else void net.ask('power', { slot: k, tick: Math.floor(this.tick()) }).then((r) => { if (r.error) { this.flash(r.error); sfx('error'); } else sfx(w === 'fly' ? 'anchor' : 'power'); });
    buzz(8); this.drawHud();
  }
  flash(t: string) { const e = $('#flash'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

  // ------------------------------------------------------------ boucle d'affichage
  private frame(t: number) {
    requestAnimationFrame((n) => this.frame(n)); const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016); this.last = t; if (document.hidden) return; this.fps += (1 / dt - this.fps) * 0.05;
    const g = this.g, v = this.v, time = t / 1000, tick = this.tick(), k = this.dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.fg.width, this.fg.height); g.setTransform(v.s * k, 0, 0, v.s * k, v.ox * k, v.oy * k);
    this.scene.under(g, tick, time);
    if (this.demo) { this.runDemo(g, tick, time, dt); return; }
    const m = this.m; if (!m) return;
    const items = this.gh.map((q, i) => ({ q, i, ...this.advance(q, i, tick, dt) })), [hx, hy] = this.c.hole, near = items.some((o) => o.vis && Math.hypot(o.x - hx, o.y - hy) < 46);
    if (this.aim?.ok && this.canShoot()) this.drawAim(g, time);
    items.sort((a, b) => Number(a.i === this.me) - Number(b.i === this.me));
    const air = items.filter((o) => o.vis && o.air > 0), ground = items.filter((o) => o.vis && o.air === 0); for (const o of ground) this.drawOne(g, o, time);
    this.scene.over(g, tick, time, near || !!this.aim); for (const o of air) this.drawOne(g, o, time); this.scene.particles(g, dt);
    for (const o of items) if (o.q.say && performance.now() - o.q.say.t < 2600) this.bubble(g, o.x, o.y - 24, QUICK[o.q.say.i], TEAM[m.slots[o.i].team]);
    this.clock(tick);
  }
  private advance(q: Ghost, i: number, tick: number, dt: number) {
    const m = this.m!, b = m.balls[i]; let x = b.x, y = b.y, air = 0, vis = b.fin === null || !q.r; const far = i === this.me ? 1 : 0.4;
    if (q.r && q.shot) {
      if (i === this.me) q.view = tick; else { const lag = tick - q.view, d = dt * HZ; q.view = lag > 240 ? tick : Math.min(tick, q.view + d * (lag > d + 3 ? 1.7 : 1)); }
      const r = q.r, n = r.path.length / 2 - 1, f = Math.max(0, q.view - q.shot.tick), k = Math.min(n, Math.floor(f)), k2 = Math.min(n, k + 1), u = f - Math.floor(f), ax = r.path[k * 2], ay = r.path[k * 2 + 1], bx = r.path[k2 * 2], by = r.path[k2 * 2 + 1], jump = Math.hypot(bx - ax, by - ay) > 26;
      x = jump ? bx : ax + (bx - ax) * u; y = jump ? by : ay + (by - ay) * u; air = r.air[k] ?? 0; vis = true; q.roll += Math.hypot(x - q.x, y - q.y) / BALL_R / 2;
      while (q.ev < r.events.length && r.events[q.ev].t <= q.view) this.event(r.events[q.ev++], i, far);
      if (f >= n) { if (r.holed) { q.sunk = Math.min(1, q.sunk + dt * 5); vis = q.sunk < 1; } else if (r.water) { const back = q.view >= r.end - 12; vis = back; if (back) { x = r.x; y = r.y; } } else { x = r.x; y = r.y; } }
    }
    const tr = TRAILS[m.slots[i].trail]; if (tr?.colors.length && vis && Math.hypot(x - q.x, y - q.y) > 0.5) q.trail.push([x, y]); if (q.trail.length > 22 || (q.trail.length && Math.hypot(x - q.x, y - q.y) < 0.2)) q.trail.shift();
    q.x = x; q.y = y; return { x, y, air, vis };
  }
  private event(e: { k: string; x: number; y: number; v: number }, i: number, far: number) {
    const p = Math.min(1, e.v / 700), s = this.scene, vol = this.c.theme === 'volcan'; sfx(e.k, p, far);
    if (e.k === 'wall' || e.k === 'stone' || e.k === 'mover') s.burst(e.x, e.y, Math.round(3 + p * 6), '#fff6dc', 60 + 90 * p, 1.8, 0.35); else if (e.k === 'rubber') s.burst(e.x, e.y, 10, ['#e23f45', '#fff'], 120, 2.4, 0.4); else if (e.k === 'sand') s.burst(e.x, e.y, 12, '#f3dd98', 70, 2.2, 0.5); else if (e.k === 'mud') s.burst(e.x, e.y, 9, '#7b5b39', 60, 2.4, 0.5);
    else if (e.k === 'splash') s.burst(e.x, e.y, 22, vol ? ['#ffd05a', '#f0642c'] : this.c.theme === 'iles' ? '#fff' : ['#bfe9fb', '#fff', '#3fa9dc'], 110, 3, 0.7, 60); else if (e.k === 'portal') s.burst(e.x, e.y, 12, ['#7a4fd0', '#f09a2c'], 90, 2.4); else if (e.k === 'land') s.burst(e.x, e.y, 8, '#d8f5b0', 70, 2); else if (e.k === 'anchor') s.burst(e.x, e.y, 14, '#2f6f8f', 80, 2.4);
    else if (e.k === 'hole') { s.burst(e.x, e.y, 34, ['#f7c948', '#e23f45', '#3fa9dc', '#fff', '#5cb257'], 190, 3.2, 0.95, 90); if (i === this.me) buzz(30); }
    if (i === this.me && p > 0.45 && ['wall', 'stone', 'rubber', 'mover'].includes(e.k)) buzz(6);
  }
  private drawOne(g: CanvasRenderingContext2D, o: { q: Ghost; i: number; x: number; y: number; air: number }, time: number) {
    const m = this.m!, s = m.slots[o.i], c = TEAM[s.team], lift = o.air ? Math.sin(Math.min(1, o.air / 24) * 1.57) * 13 : 0, r = BALL_R * (1 + lift / 34) * (1 - o.q.sunk * 0.6), mine = o.i === this.me;
    const tc = TRAILS[s.trail]?.colors ?? []; o.q.trail.forEach(([x, y], k) => { g.globalAlpha = (k / o.q.trail.length) * 0.7; g.fillStyle = tc[k % tc.length]; g.beginPath(); g.arc(x, y, 1.5 + (k / o.q.trail.length) * 4, 0, 7); g.fill(); }); g.globalAlpha = 1;
    g.fillStyle = 'rgba(25,25,45,.3)'; g.beginPath(); g.ellipse(o.x + 2 + lift * 0.5, o.y + 4 + lift, r * 0.95, r * 0.7, 0, 0, 7); g.fill();
    if (!mine) g.globalAlpha = 0.86; g.lineWidth = 2.4; g.strokeStyle = c; g.beginPath(); g.arc(o.x, o.y - lift, r + 2.4, 0, 7); g.stroke(); drawBall(g, ballOf(s.ball), o.x, o.y - lift, r, o.q.roll); g.globalAlpha = 1;
    if (mine && this.canShoot() && !this.aim) { const u = (time * 0.9) % 1; g.strokeStyle = '#fff'; g.globalAlpha = 1 - u; g.lineWidth = 2.5; g.beginPath(); g.arc(o.x, o.y, 11 + u * 13, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (!mine && !lift) { g.font = '700 9.500px Nunito Variable, sans-serif'; g.textAlign = 'center'; const t = s.name; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineJoin = 'round'; g.strokeText(t, o.x, o.y - 13); g.fillStyle = c; g.fillText(t, o.x, o.y - 13); }
  }
  private drawAim(g: CanvasRenderingContext2D, time: number) {
    const a = this.aim!, m = this.m!, b = m.balls[this.me], P = m.slots[this.me].P, s = this.shotFor(), prism = s.mods & 32 ? 3 : 1, hue = a.p < 0.5 ? '#5cd06a' : a.p < 0.82 ? '#ffc93c' : '#ff5a4a', key = [s.dx, s.dy, s.mods, this.c.movers ? s.tick >> 3 : 0, b.x].join();
    if (key !== this.pvKey) { this.pvKey = key; this.pv = simulate(compile(this.c), b.x, b.y, s, P, { record: true, maxTicks: Math.round((20 + P.aim * 1.7) * prism), maxBounces: prism > 1 ? 4 : 1 }); }
    const p = this.pv!.path, tot = p.length / 2; let acc = 0, dots = 0; g.fillStyle = '#fff';
    for (let i = 1; i < tot; i++) { acc += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); if (acc > 11) { acc = 0; dots++; const u = i / tot; g.globalAlpha = 0.95 * (1 - u * 0.75); g.beginPath(); g.arc(p[i * 2], p[i * 2 + 1], 3.1 * (1 - u * 0.5), 0, 7); g.fill(); } } g.globalAlpha = 1;
    // Élastique tiré derrière la balle : longueur et couleur = puissance.
    const L = 16 + a.p * 46, ex = b.x - a.dx * L, ey = b.y - a.dy * L; g.lineCap = 'round'; g.strokeStyle = 'rgba(30,25,45,.35)'; g.lineWidth = 9; g.beginPath(); g.moveTo(b.x - a.dx * 11, b.y - a.dy * 11 + 2); g.lineTo(ex, ey + 2); g.stroke(); g.strokeStyle = hue; g.lineWidth = 6; g.beginPath(); g.moveTo(b.x - a.dx * 11, b.y - a.dy * 11); g.lineTo(ex, ey); g.stroke();
    g.strokeStyle = hue; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, 14 + Math.sin(time * 9), -1.57, -1.57 + a.p * 6.283); g.stroke();
    const px = Math.max(24, Math.min(W - 24, b.x + (b.x > W / 2 ? -42 : 42))), py = Math.max(24, b.y - 26); g.font = '19px "Lilita One", sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = '#2b2a33'; const label = Math.round(a.p * 100) + ' %'; g.strokeText(label, px, py); g.fillStyle = hue; g.fillText(label, px, py);
  }
  private bubble(g: CanvasRenderingContext2D, x: number, y: number, t: string, c: string) { g.font = '800 12px Nunito Variable, sans-serif'; const w = g.measureText(t).width + 18; x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x)); y = Math.max(24, y); g.fillStyle = 'rgba(30,25,45,.25)'; g.beginPath(); g.roundRect(x - w / 2, y - 16, w, 25, 9); g.fill(); g.fillStyle = '#fffaf0'; g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - w / 2, y - 19, w, 25, 9); g.fill(); g.stroke(); g.fillStyle = '#2b2a33'; g.textAlign = 'center'; g.fillText(t, x, y - 2); }
  /** Écran d'accueil : la balle joue toute seule sur le parcours en arrière-plan (simple décor, aucun faux joueur). */
  private runDemo(g: CanvasRenderingContext2D, tick: number, time: number, dt: number) {
    const d = this.demo!, P = STANDARD; let x = d.x, y = d.y, vis = true;
    if (d.r && d.shot) { const k = Math.floor(tick - d.shot.tick), n = d.r.path.length / 2 - 1, i = Math.max(0, Math.min(n, k)); x = d.r.path[i * 2]; y = d.r.path[i * 2 + 1]; vis = k <= n || !(d.r.holed || d.r.water); if (k > n + (d.r.holed ? 150 : 60)) { [d.x, d.y] = d.r.holed ? this.c.start : [d.r.x, d.r.y]; if (d.r.holed) this.scene.burst(this.c.hole[0], this.c.hole[1], 0, '#fff'); d.r = null; } }
    else { d.g ??= think({ c: this.c, x: d.x, y: d.y, from: Math.floor(tick) + 60, P, cfg: { diff: 3, profile: 1 }, mods: 0, behind: false } as BotView, Math.random); for (let i = 0; i < 3 && d.g; i++) { const s = d.g.next(); if (s.done) { d.shot = { ...s.value.shot, tick: Math.max(s.value.shot.tick, Math.floor(tick)) }; d.r = simulate(compile(this.c), d.x, d.y, d.shot, P, { record: true }); d.g = null; } } }
    if (vis) { g.fillStyle = 'rgba(25,25,45,.3)'; g.beginPath(); g.ellipse(x + 2, y + 4, 6.500, 5, 0, 0, 7); g.fill(); drawBall(g, ballOf('atlas'), x, y, BALL_R, 0); } this.scene.over(g, tick, time, false); this.scene.particles(g, dt);
  }

  // ------------------------------------------------------------ tableau de marque
  private clock(tick: number) {
    const m = this.m!, el = $('#clock'); if (m.phase === 'between' || m.phase === 'done') return;
    if (tick < 0) { const n = Math.ceil(-tick / HZ); el.textContent = '0:00'; if (n !== this.lastCount && n <= 3) { this.lastCount = n; this.flash(String(n)); sfx('count'); } return; }
    if (this.lastCount !== 0) { this.lastCount = 0; if (tick < 90) { this.flash('Partez !'); sfx('go'); } if (m.phase === 'count') m.phase = 'play'; }
    const fins = m.balls.filter((b) => b.fin !== null && b.fin <= tick).map((b) => b.fin!), end = fins.length && m.mode !== 'duel' && m.mode !== 'solo' ? Math.min(this.c.limit * HZ, Math.min(...fins) + 20 * HZ) : this.c.limit * HZ, late = fins.length > 0 && m.mode !== 'duel' && m.mode !== 'solo', left = (end - tick) / HZ, s = late || left < 15 ? Math.max(0, left) : tick / HZ;
    const txt = late || left < 15 ? Math.ceil(s) + ' s' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; if (el.textContent !== txt) { el.textContent = txt; el.classList.toggle('hot', late || left < 15); }
    const k = m.balls.map((b) => (b.fin !== null && b.fin <= tick ? 1 : 0)).join('') + (tick >= m.balls[Math.max(0, this.me)].rest ? 'r' : 'm'); if (k !== this.hudKey) { this.hudKey = k; this.drawHud(); }
  }
  drawHud() {
    const m = this.m; if (!m) return; const tick = this.tick(), order = m.balls.map((b, i) => ({ i, f: b.fin })).filter((x) => x.f !== null && x.f! <= tick).sort((a, b) => a.f! - b.f!).map((x) => x.i);
    const chip = (i: number) => { const s = m.slots[i], b = m.balls[i], pos = order.indexOf(i), st = s.left ? 'parti' : s.relay ? 'relais bot' : s.away ? 'hors ligne' : pos >= 0 ? (b.fin! / HZ).toFixed(1) + ' s' : b.shots + (b.shots > 1 ? ' tirs' : ' tir'); return `<div class="chip${i === this.me ? ' mine' : ''}${pos >= 0 ? ' fin' : ''}" style="--c:${TEAM[s.team]}">${avatar(s.avatar, TEAM[s.team])}<div><b>${esc(s.name)}</b><small>${s.bot ? DIFFS[s.bot.diff].slice(0, 6) + '. · ' : ''}${st}</small></div>${pos >= 0 ? `<i>${pos + 1}</i>` : ''}</div>`; };
    const idx = m.slots.map((_, i) => i), L = m.mode === 'duo' ? idx.filter((i) => m.slots[i].team === 0) : idx.filter((i) => i % 2 === 0), R = idx.filter((i) => !L.includes(i)), score = m.mode === 'ffa' || m.mode === 'solo' ? (m.bo > 1 ? `Manche ${m.round + 1}/${m.bo}` : '') : m.bo > 1 ? `<span style="color:${TEAM[0]}">${m.wins[0]}</span> – <span style="color:${TEAM[1]}">${m.wins[1]}</span>` : '';
    $('#hudtop').innerHTML = `<div class="side">${L.map(chip).join('')}</div><div class="mid"><div id="clock"></div><small>${score || esc(this.c.name)}</small></div><div class="side r">${R.map(chip).join('')}</div>`;
    const me = m.slots[this.me], b = m.balls[this.me]; $('#powers').innerHTML = me ? me.powers.map((p, k) => `<button class="pw${this.armed.has(k) ? ' on' : ''}" data-pw="${k}" style="--c:${POWERS[p].color}" ${b.uses[k] > 0 && b.fin === null ? '' : 'disabled'} aria-label="${POWERS[p].name}">${icon(p)}<em>${b.uses[k]}</em><span>${POWERS[p].name.split(' ')[0]}</span></button>`).join('') : ''; this.clockNow();
  }
  private clockNow() { const e = $('#clock'); if (!e.textContent) e.textContent = '0:00'; }
}
