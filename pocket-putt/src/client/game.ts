/** Vue de match : visée tactile, prédiction locale, lissage des autres joueurs, tableau de marque. */
import { course } from '../shared/courses.ts';
import { H, W, type Course } from '../shared/course.ts';
import { BALL_R, compile, HZ, simulate, spread, type Shot, type SimResult } from '../shared/physics.ts';
import { teeClamp, teeEdge } from '../shared/tee.ts';
import { POWERS, QUICK } from '../shared/data.ts';
import { TRAILS } from '../shared/progress.ts';
import type { Match, Seg } from '../shared/match.ts';
import { ballOf, drawBall, paintStatic, Scene, type View } from './render.ts';
import { avatar, icon } from './icons.ts';
import { buzz, prefs, sfx } from './audio.ts';
import { net } from './net.ts';

export const TEAM = ['#2f86d6', '#e23f45', '#f0a21f', '#3f9d5a'];
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Trajet d'une balle pendant le tir en cours. */
interface Track { path: number[]; at: number; holed: boolean; water: boolean; gone: boolean; hit: boolean; x: number; y: number }
/** Visée affichée : direction (unitaire) et puissance de 0 à 1. */
interface Aim { dx: number; dy: number; p: number }
interface Ghost { tr: Track | null; x: number; y: number; roll: number; sunk: number; puff: boolean; trail: [number, number][]; /** écart d'affichage qui se résorbe quand le serveur confirme un tir */ ox: number; oy: number; /** vitesse affichée (unités/s) et direction */ v: number; a: number; say?: { t: number; text: string } }
/** Tir affiché : une seule balle est frappée à la fois, les autres suivent si elles sont percutées. */
interface Play { s: number; seg: Seg; r: SimResult; view: number; ev: number; /** mon tir, pas encore confirmé : la dispersion est tirée par le serveur */ pend?: boolean }
/** Distance au centre de la cible, à l'échelle d'une vraie balle. */
export const cm = (d: number) => (d >= 9e3 ? 'pas joué' : (d * 0.3).toFixed(1).replace('.', ',') + ' cm');
/** Ce qui arrête le trait plein de la visée : un choc, une sortie de portail ou le bord du trou. */
const STOPS = ['wall', 'stone', 'rubber', 'candy', 'mover', 'hit', 'portal', 'lip'];
const $ = (s: string) => document.querySelector(s) as HTMLElement;

export class Game {
  bg = $('#bg') as unknown as HTMLCanvasElement; fg = $('#fg') as unknown as HTMLCanvasElement; g = this.fg.getContext('2d')!; hud = $('#hud');
  v: View = { s: 1, ox: 0, oy: 0, w: 1, h: 1 }; dpr = 1; c: Course = course('potager'); scene = new Scene(this.c);
  m: Match | null = null; /** balle en cours de placement : écart entre le doigt et la balle */ put: { id: number; ox: number; oy: number } | null = null; private placing = false; /** dernière position pas encore montrée aux amis */ private owe = false; private elim: { x: number; y: number; t: number; c: string } | null = null; me = -1; gh: Ghost[] = []; play: Play | null = null; uid = ''; overlay = false;
  aim: { id: number; x: number; y: number; dx: number; dy: number; p: number; ok: boolean; max: number; /** geste retenu, plus lent que le doigt quand on affine */ vx: number; vy: number; lx: number; ly: number; lt: number } | null = null; armed = new Set<number>(); sent = false;
  private last = 0; private begun = false; private hudKey = ''; fps = 60;
  /** appelé quand le terrain est prêt : la présentation s'efface */ intro: () => void = () => {}; private told = '';
  /** visée d'un autre joueur, reçue en direct */ private far: { s: number; x: number; y: number; tx: number; ty: number; mods: number; t: number } | null = null; private sentAim = { t: 0, x: 0, y: 0, m: 0, on: false };
  /** visée d'un adversaire virtuel : son tir est décidé, il l'ajuste jusqu'au moment de frapper */ private bot: { s: number; shot: Shot; from: number; side: number } | null = null;
  private pvKey = ''; private pv: SimResult | null = null; /** les deux bords de la zone de tir */ private rim: number[][] = []; private rings: { x: number; y: number; t: number; p: number }[] = [];
  constructor() {
    addEventListener('resize', () => this.layout()); visualViewport?.addEventListener('resize', () => this.layout());
    const f = this.fg;
    f.addEventListener('pointerdown', (e) => this.down(e)); f.addEventListener('pointermove', (e) => this.move(e)); f.addEventListener('pointerup', (e) => this.up(e)); f.addEventListener('pointercancel', () => (this.aim = null)); f.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const t of ['touchstart', 'touchmove']) f.addEventListener(t, (e) => e.preventDefault(), { passive: false });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') this.aim = null; });
    requestAnimationFrame((t) => this.frame(t));
  }
  tick() { return this.m ? ((net.now() - this.m.t0) * HZ) / 1000 : (performance.now() * HZ) / 1000; }
  show(id: string) { this.c = course(id); this.scene = new Scene(this.c); this.layout(); }
  layout() {
    if (!this.m) return;
    const w = innerWidth, h = innerHeight, cs = getComputedStyle(document.documentElement), st = parseFloat(cs.getPropertyValue('--st')) || 0, sb = parseFloat(cs.getPropertyValue('--sb')) || 0;
    const top = this.m ? st + (this.m.turn ? 88 : 62) : 0, bot = this.m ? sb + 62 : 0, s = this.m ? Math.min((w - 4) / (W - 14), (h - top - bot) / (H - 10)) : Math.max(w / W, h / H) * 1.02;
    this.v = { s, ox: (w - W * s) / 2, oy: top + (h - top - bot - H * s) / 2, w, h };
    const d = devicePixelRatio || 1, k = Math.min(d, 2.5); this.dpr = Math.min(d, 2);
    this.bg.width = w * k; this.bg.height = h * k; this.fg.width = w * this.dpr; this.fg.height = h * this.dpr;
    paintStatic(this.bg.getContext('2d')!, this.c, this.v, k); document.documentElement.style.setProperty('--edge', getComputedStyle(this.bg).backgroundColor);
  }

  // ------------------------------------------------------------ messages du serveur
  setMatch(m: Match, uid: string) {
    const same = this.m && this.m.id === m.id && this.m.round === m.round && this.m.t0 === m.t0; this.m = m; this.uid = uid; this.me = m.slots.findIndex((s) => s.uid === uid); this.aim = this.put = null; this.placing = false; this.far = this.bot = null; net.live(m.turn && m.phase !== 'done' && m.slots.filter((s) => s.uid && !s.left).length > 1 ? m.id : null);
    if (!same) { this.armed.clear(); this.begun = false; this.scene.parts = []; }
    this.show(m.courses[m.round]); document.body.classList.add('playing'); this.hud.hidden = false; this.sent = false;
    this.play = null; this.told = '';
    this.gh = m.balls.map((b) => ({ tr: null, x: b.x, y: b.y, roll: 0, sunk: 0, puff: false, trail: [], ox: 0, oy: 0, v: 0, a: 0 }));
    const i = m.balls.findIndex((b) => b.seg); if (i >= 0) { const p = this.start(i, m.balls[i].seg!, this.tick()); p.ev = p.r.events.filter((e) => e.t < p.view).length; m.balls.forEach((b, k) => { if (b.fin !== null && b.fin < p.view) this.gh[k].sunk = 1; if (b.out && p.view > p.r.end) this.gh[k].puff = true; }); }
    this.hudKey = ''; this.drawHud();
  }
  /** Prépare l'affichage d'un tir : même calcul que le serveur, balles percutées comprises. */
  private start(s: number, seg: Seg, view: number): Play {
    const m = this.m!, r = simulate(compile(this.c), seg.x, seg.y, seg.shot, m.slots[s].P, { record: true, others: (seg.o ?? []).map(([k, x, y]) => ({ k, x, y, P: m.slots[k].P })) });
    for (const g of this.gh) g.tr = null; const set = (k: number, t: Track) => { const g = this.gh[k]; g.tr = t; g.puff = false; g.sunk = 0; if (t.path) g.trail = g.trail.slice(-4); };
    set(s, { path: r.path, at: r.at, holed: r.holed, water: r.water, gone: false, hit: true, x: r.x, y: r.y }); for (const o of r.others) set(o.k, o);
    return (this.play = { s, seg, r, view, ev: 0 });
  }
  /** Le tir affiché est-il fini, balles immobiles ? */
  get still() { return !this.play || this.play.view >= this.play.r.end; }
  onShot(q: any) {
    const m = this.m; if (!m) return; const old = this.play, seg: Seg = q.seg, a = old?.seg.shot, b = seg.shot, same = !!old && old.s === q.s && a!.tick === b.tick && a!.dx === b.dx && a!.dy === b.dy && a!.mods === b.mods;
    m.balls = q.balls; m.turn = q.turn; this.far = this.bot = null; if (q.s === this.me) this.sent = false;
    if (old?.pend && old.s === q.s) return this.confirm(old, seg);
    const p = this.start(q.s, seg, same ? old!.view : q.s === this.me && old?.s === q.s ? this.tick() : b.tick); if (same) p.ev = old!.ev;
    this.verify(p, q.s, q); this.drawHud();
  }
  /** Le serveur donne la direction réelle, dans la zone affichée. La balle est déjà partie : elle rejoint sa vraie trajectoire en douceur. */
  private confirm(old: Play, seg: Seg) {
    const at = this.gh.map((g) => [g.x, g.y]), p = this.start(old.s, seg, seg.shot.tick + Math.max(0, old.view - old.seg.shot.tick)); p.ev = p.r.events.filter((e) => e.t <= p.view).length;
    this.gh.forEach((g, k) => { const t = g.tr; if (!t) return; const i = Math.min(t.path.length / 2 - 1, Math.max(0, Math.round(p.view - seg.shot.tick))), ox = at[k][0] - t.path[i * 2], oy = at[k][1] - t.path[i * 2 + 1]; if (Math.hypot(ox, oy) < 90) { g.ox = ox; g.oy = oy; } });
    this.verify(p, old.s, seg); this.drawHud();
  }
  private verify(p: Play, s: number, q: unknown) {
    const m = this.m!, bad = [[p.r.x, p.r.y], ...p.r.others.map((o) => [o.x, o.y])].some(([x, y], k) => { const o = p.r.others[k - 1], w = m.balls[o ? o.k : s]; return !o?.gone && (x !== w.x || y !== w.y); });
    if (bad) { (window as any).__desync = ((window as any).__desync ?? 0) + 1; console.warn('désynchronisation', q); }
  }
  onBall(q: any) { const m = this.m; if (!m) return; m.balls[q.s] = q.b; const g = this.gh[q.s]; g.tr = null; g.x = q.b.x; g.y = q.b.y; g.trail = []; if (q.s === this.me) { this.sent = false; this.play = null; for (const o of this.gh) o.tr = null; } this.drawHud(); }
  /** Une balle vient d'être posée dans la zone de départ. */
  onPlaced(q: any) { const m = this.m; if (!m) return; const b = m.balls[q.s]; Object.assign(b, { x: q.x, y: q.y, prev: null }); delete b.place; delete b.out; m.turn = q.turn; const g = this.gh[q.s]; if (Math.hypot(g.x - q.x, g.y - q.y) < 90) { g.ox = g.x - q.x; g.oy = g.y - q.y; } g.tr = null; g.trail = []; this.scene.burst(q.x, q.y, 6, '#ffffff', 50, 1.8, 0.3); sfx('click'); if (q.s === this.me) { this.placing = false; this.put = null; } this.drawHud(); }
  onSkip(q: any) { const m = this.m; if (!m) return; m.balls = q.balls; m.turn = q.turn; if (q.s === this.me) { this.aim = null; this.sent = false; this.flash('Temps écoulé'); sfx('error'); } this.drawHud(); }
  onSlot(q: any) { const s = this.m?.slots[q.s]; if (!s) return; s.away = q.away ?? undefined; s.relay = q.relay; s.left = q.left; this.drawHud(); }
  onSay(q: any) { const m = this.m; if (!m) return; const i = q.s ?? m.slots.findIndex((s) => s.uid === q.uid); if (i >= 0) setTimeout(() => { if (this.m === m) { this.gh[i].say = { text: QUICK[q.i], t: performance.now() }; sfx('say'); } }, q.at ? Math.max(0, ((q.at - this.tick()) * 1000) / HZ) + 500 : 0); }
  onLive(q: any) {
    const m = this.m, d = q.d; if (!m?.turn || q.s === this.me || q.s !== m.turn.i || !m.slots[q.s]?.uid) return; if (!Array.isArray(d) || d.length !== 3 || !d.every(Number.isFinite)) { this.far = null; return; }
    if (d[2] === -1) { const b = m.balls[q.s]; if (b.place) [b.x, b.y] = teeClamp(this.c, d[0], d[1], this.taken(q.s)); return; } // il place sa balle
    let [x, y] = d; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const f = this.far; this.far = f && f.s === q.s ? { ...f, tx: x, ty: y, mods: d[2] & 63, t: performance.now() } : { s: q.s, x, y, tx: x, ty: y, mods: d[2] & 63, t: performance.now() };
  }
  onBotAim(q: any) { const m = this.m; if (m?.turn && m.slots[q.s] && q.shot) this.bot = { s: q.s, shot: q.shot, from: Math.max(this.tick(), m.turn.at) + 20, side: q.shot.dx & 1 ? 1 : -1 }; }
  /** Envoie ma visée aux autres, au plus huit fois par seconde et seulement quand elle change. */
  private share() {
    const m = this.m!, a = this.aim, o = this.sentAim, t = performance.now(); if (!m.turn || m.slots.filter((s) => s.uid && !s.left && !s.away).length < 2) return;
    if (!a?.ok) { if (o.on) { o.on = false; net.aim(this.me, null); } return; }
    const x = Math.round(a.dx * a.p * 1000) / 1000, y = Math.round(a.dy * a.p * 1000) / 1000, k = this.shotFor().mods; if (t - o.t < 125 || (o.on && x === o.x && y === o.y && k === o.m && t - o.t < 1500)) return;
    Object.assign(o, { t, x, y, m: k, on: true }); net.aim(this.me, [x, y, k]);
  }
  /** Mes amis voient ma balle bouger pendant que je la place. */
  private sharePlace(now = false) { const m = this.m!, b = m.balls[this.me], t = performance.now(); this.owe = false; if (!now && t - this.sentAim.t < 125) { this.owe = true; return; } if (!m.turn || m.slots.filter((s) => s.uid && !s.left && !s.away).length < 2) return; this.sentAim.t = t; net.aim(this.me, [b.x, b.y, -1]); }
  close() { net.live(null); this.far = this.bot = null; this.m = null; this.aim = null; document.body.classList.remove('playing'); this.hud.hidden = true; }

  // ------------------------------------------------------------ visée
  private mine() { const m = this.m; if (!m || this.me < 0 || this.overlay || (m.phase as string) === 'between' || m.phase === 'done') return false; const b = m.balls[this.me], t = this.tick(); return b.fin === null && !this.sent && this.still && (m.turn ? m.turn.i === this.me && t >= m.turn.at - 1 : t >= b.rest - 1); }
  /** Ma balle est-elle à poser ? Tant que ce n'est pas validé, on ne peut pas tirer. */
  canPlace() { return !this.placing && this.mine() && !!this.m!.balls[this.me].place; }
  canShoot() { return this.mine() && !this.m!.balls[this.me].place; }
  private taken(s = this.me) { return this.field(s).map(([, x, y]): [number, number] => [x, y]); }
  async confirmPlace() {
    if (!this.canPlace()) return; const m = this.m!, b = m.balls[this.me], [x, y] = teeClamp(this.c, b.x, b.y, this.taken()); this.placing = true; this.put = null; b.x = x; b.y = y; this.drawHud(); buzz(12);
    const r = await net.ask('place', { x, y }); if (this.m !== m) return; if (r.error) { this.placing = false; this.flash(r.error); this.drawHud(); }
  }
  /** Autres balles sur le terrain. Au départage, elles ne se touchent pas. */
  private field(s = this.me): [number, number, number][] { const m = this.m!; return m.turn && !m.tb ? m.balls.flatMap((b, k): [number, number, number][] => (k !== s && !b.out && b.fin === null ? [[k, b.x, b.y]] : [])) : []; }
  private down(e: PointerEvent) {
    e.preventDefault(); if (this.aim) { this.aim = null; return; }
    if (this.canPlace()) { const b = this.m!.balls[this.me]; try { this.fg.setPointerCapture(e.pointerId); } catch { /* pointeur synthétique */ } const wx = (e.clientX - this.v.ox) / this.v.s, wy = (e.clientY - this.v.oy) / this.v.s; [b.x, b.y] = teeClamp(this.c, b.x, b.y, this.taken()); this.put = { id: e.pointerId, ox: b.x - wx, oy: b.y - wy }; return; }
    if (this.placing) return; if (!this.canShoot()) { if (this.m?.phase === 'play' && this.m.turn && this.m.turn.i >= 0 && this.m.turn.i !== this.me && this.me >= 0) { const e = document.querySelector('#turn'); e?.classList.remove('no'); void (e as HTMLElement)?.offsetWidth; e?.classList.add('no'); } return; } const b = this.m!.balls[this.me], bx = b.x * this.v.s + this.v.ox, by = b.y * this.v.s + this.v.oy;
    if (!prefs.anywhere && Math.hypot(e.clientX - bx, e.clientY - by) > 52) return;
    $('#flash').classList.remove('on'); try { this.fg.setPointerCapture(e.pointerId); } catch { /* pointeur synthétique */ } this.aim = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, p: 0, ok: false, max: Math.max(110, Math.min(215, innerWidth * 0.52, innerHeight * 0.34, innerHeight - e.clientY - 10)), vx: 0, vy: 0, lx: e.clientX, ly: e.clientY, lt: e.timeStamp };
  }
  private move(e: PointerEvent) {
    const q = this.put; if (q && q.id === e.pointerId) { if (!this.canPlace()) { this.put = null; return; } const b = this.m!.balls[this.me], [x, y] = teeClamp(this.c, (e.clientX - this.v.ox) / this.v.s + q.ox, (e.clientY - this.v.oy) / this.v.s + q.oy, this.taken()); if (x !== b.x || y !== b.y) { b.x = x; b.y = y; this.sharePlace(); } return; }
    const a = this.aim; if (!a || a.id !== e.pointerId) return; const ev = e.getCoalescedEvents?.().at(-1) ?? e, mx = a.lx - ev.clientX, my = a.ly - ev.clientY, v = Math.hypot(mx, my) / Math.max(1, ev.timeStamp - a.lt), fine = a.ok ? Math.max(0.35, Math.min(1, 0.35 + (v - 0.03) / 0.25)) : 1; a.lx = ev.clientX; a.ly = ev.clientY; a.lt = ev.timeStamp;
    // Geste lent : la visée avance trois fois moins vite que le doigt, pour choisir l'angle et la force au plus juste.
    a.vx += mx * fine; a.vy += my * fine; if (Math.hypot(a.x - ev.clientX, a.y - ev.clientY) < 12) { a.vx = a.x - ev.clientX; a.vy = a.y - ev.clientY; } const x = a.vx, y = a.vy, l = Math.hypot(x, y), dead = 12, was = Math.round(a.p * 10);
    a.ok = l > dead; if (!a.ok) { a.p = 0; return; } const u = Math.min(1, (l - dead) / (a.max - dead)), t = u * (0.55 + 0.45 * u); // départ doux pour doser les petits tirs, puis la force monte de plus en plus vite
    a.p = Math.max(0.01, t); a.dx = x / l; a.dy = y / l;
    if (Math.round(a.p * 10) !== was) { sfx('aim', a.p); buzz(a.p === 1 ? 14 : 4); }
  }
  private shotFor(): Shot { const a = this.aim!; let dx = Math.trunc(a.dx * a.p * 1000), dy = Math.trunc(a.dy * a.p * 1000), mods = 0; for (const k of this.armed) mods |= POWERS[this.m!.slots[this.me].powers[k]].mod; return { tick: Math.floor(this.tick()), dx, dy, mods }; }
  private up(e: PointerEvent) {
    if (this.put?.id === e.pointerId) { this.put = null; this.sharePlace(true); return; }
    const a = this.aim; if (!a || a.id !== e.pointerId) return; this.move(e); if (!a.ok || !this.canShoot()) { this.aim = null; return; }
    if (this.tick() < 0) { this.aim = null; this.flash('Attends le départ !'); return; }
    const m = this.m!, b = m.balls[this.me], shot = this.shotFor(); shot.tick = Math.max(shot.tick, m.turn ? m.turn.at : b.rest); this.aim = null;
    if (!net.up) { this.flash('Reconnexion…'); return; }
    // Prédiction : la balle part tout de suite. Le serveur recalcule le même tir et fait autorité.
    this.start(this.me, { x: b.x, y: b.y, shot, o: this.field() }, this.tick()).pend = true; this.sent = true;
    net.send('shoot', { dx: shot.dx, dy: shot.dy, tick: shot.tick, pw: [...this.armed] }); this.armed.clear(); sfx('shot', a.p); buzz(14); this.scene.burst(b.x, b.y, 7, '#ffffff', 70, 2); this.drawHud();
    setTimeout(() => { if (this.sent && this.m === m) void net.ask('sync').then((r) => { if (this.sent && r.match) this.setMatch(r.match, this.uid); }); }, 2500);
  }
  usePower(k: number) {
    const m = this.m; if (!m || this.me < 0) return; const id = m.slots[this.me].powers[k], b = m.balls[this.me]; if (!id || b.uses[k] <= 0 || b.fin !== null || this.sent) return; const w = POWERS[id].when;
    if (w === 'next') { if (this.armed.has(k)) this.armed.delete(k); else this.armed.add(k); sfx('power'); }
    else void net.ask('power', { slot: k, tick: Math.floor(this.tick()) }).then((r) => { if (r.error) { this.flash(r.error); sfx('error'); } else sfx(w === 'fly' ? 'anchor' : 'power'); });
    buzz(8); this.drawHud();
  }
  flash(t: string) { const e = $('#flash'); e.textContent = t; e.classList.toggle('long', t.length > 9); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

  // ------------------------------------------------------------ boucle d'affichage
  private frame(t: number) {
    requestAnimationFrame((n) => this.frame(n)); const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016); this.last = t; if (document.hidden) return; this.fps += (1 / dt - this.fps) * 0.05;
    const g = this.g, v = this.v, time = t / 1000, k = this.dpr; let tick = this.tick(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.fg.width, this.fg.height); g.setTransform(v.s * k, 0, 0, v.s * k, v.ox * k, v.oy * k);
    const m = this.m; if (!m) return; const p = this.play, now = tick;
    if (p) {
      if (p.pend) {
        // En attendant le serveur, la balle suit la direction visée ; si le réseau est lent, elle ralentit plutôt que de trop s'avancer.
        const e = Math.max(0, tick - p.seg.shot.tick), w = e < 36 ? e : 36 + 50 * (1 - Math.exp((36 - e) / 50)), stop = p.r.events.find((q) => q.k === 'hole' || q.k === 'splash')?.t ?? p.r.end; p.view = Math.max(p.view, Math.min(p.seg.shot.tick + w, stop - 3));
      } else { const lag = tick - p.view, d = dt * HZ; p.view = lag > 360 ? tick : Math.min(tick, p.view + d * (lag > d + 3 ? 1.22 : 1)); }
      while (p.ev < p.r.events.length && p.r.events[p.ev].t <= p.view) this.event(p.r.events[p.ev++], p.s);
      // Pendant le tir d'un autre, les obstacles sont montrés à l'instant du tir : ce que la balle touche est bien là où on le voit.
      if (p.view < p.r.end) tick = p.view;
    }
    this.scene.under(g, tick, time);
    const items = this.gh.map((q, i) => ({ q, i, ...this.advance(q, i, dt) })), [hx, hy] = this.c.hole, near = items.some((o) => o.vis && Math.hypot(o.x - hx, o.y - hy) < 46);
    if (this.aim && !this.canShoot()) this.aim = null; this.tee(g, time); this.aims(g, time, dt);
    items.sort((a, b) => Number(a.i === this.me) - Number(b.i === this.me));
    this.rings = this.rings.filter((r) => { const u = (performance.now() - r.t) / 260; if (u >= 1) return false; g.globalAlpha = (1 - u) * 0.85; g.strokeStyle = '#fff'; g.lineWidth = 3 * (1 - u) + 0.6; g.beginPath(); g.arc(r.x, r.y, 5 + u * (12 + 22 * r.p), 0, 7); g.stroke(); g.globalAlpha = 1; return true; });
    for (const o of items) if (o.vis) this.drawOne(g, o, time);
    if (this.elim) this.skull(g);
    this.scene.over(g, tick, time, near || !!this.aim); this.scene.particles(g, dt);
    for (const o of items) if (o.q.say && performance.now() - o.q.say.t < 2600) this.bubble(g, o.x, o.y - 24, o.q.say.text, TEAM[m.slots[o.i].team]);
    this.clock(now);
  }
  /** Zone de départ : visible tant que la balle du joueur en cours n'est pas posée. */
  private tee(g: CanvasRenderingContext2D, time: number) {
    if (this.owe) { if (this.canPlace()) this.sharePlace(); else this.owe = false; }
    const m = this.m!, t = m.turn, i = t ? t.i : this.me; if (i < 0 || !m.balls[i]?.place || !this.still || m.phase === 'between' || m.phase === 'done') return; const [cx, cy] = this.c.start, e = teeEdge(this.c), mine = i === this.me, col = mine ? '#fff' : TEAM[m.slots[i].team], u = 0.5 + 0.5 * Math.sin(time * 4);
    g.beginPath(); e.forEach((r, k) => { const a = (k / e.length) * Math.PI * 2, x = cx + Math.cos(a) * (r + BALL_R), y = cy + Math.sin(a) * (r + BALL_R); if (k) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath();
    g.fillStyle = mine ? `rgba(255,255,255,${0.2 + 0.1 * u})` : 'rgba(255,255,255,.14)'; g.fill(); g.lineJoin = 'round'; g.strokeStyle = 'rgba(11,42,99,.45)'; g.lineWidth = 4; g.stroke(); g.setLineDash([7, 5]); g.lineDashOffset = -time * 14; g.strokeStyle = col; g.lineWidth = 2.2; g.stroke(); g.setLineDash([]);
    if (mine && this.canPlace()) { const b = m.balls[i]; [b.x, b.y] = teeClamp(this.c, b.x, b.y, this.taken()); const d = 17 + 3 * u; g.fillStyle = '#fff'; g.strokeStyle = '#0b2a63'; g.lineWidth = 1.2; for (let k = 0; k < 4; k++) { g.save(); g.translate(b.x, b.y); g.rotate((k * Math.PI) / 2); g.beginPath(); g.moveTo(d + 6, 0); g.lineTo(d, -4.5); g.lineTo(d, 4.5); g.closePath(); g.fill(); g.stroke(); g.restore(); } }
  }
  private advance(q: Ghost, i: number, dt: number) {
    const m = this.m!, b = m.balls[i], p = this.play, t = q.tr, mine = m.turn?.i === i && this.still && m.phase === 'play' && this.tick() >= m.turn.at - 6; let x = b.x, y = b.y, vis = b.fin === null && (!b.out || mine);
    if (t && p) {
      const n = t.path.length / 2 - 1, f = Math.max(0, p.view - p.seg.shot.tick), k = Math.min(n, Math.floor(f)), k2 = Math.min(n, k + 1), u = f - Math.floor(f), ax = t.path[k * 2], ay = t.path[k * 2 + 1], bx = t.path[k2 * 2], by = t.path[k2 * 2 + 1], jump = Math.hypot(bx - ax, by - ay) > 26, end = p.view >= p.r.end;
      x = jump ? bx : ax + (bx - ax) * u; y = jump ? by : ay + (by - ay) * u; vis = true; if (Math.hypot(x - q.x, y - q.y) < 60) q.roll += Math.hypot(x - q.x, y - q.y) / BALL_R / 2;
      if (p.view >= t.at) { if (t.holed) { q.sunk = Math.min(1, q.sunk + dt * 5); vis = q.sunk < 1; } else if (t.water) { vis = p.view >= p.r.end - 12; if (vis) { x = t.x; y = t.y; } } }
      if (t.gone && p.view >= p.r.end - 6) { if (!q.puff) { q.puff = true; this.scene.burst(x, y, 26, ['#ffffff', '#dff1ff', TEAM[m.slots[i].team]], 120, 4, 0.7); sfx('poof'); buzz(18); if (m.mort && m.slots[i].team !== m.slots[p.s].team) { this.elim = { x, y, t: performance.now(), c: TEAM[m.slots[i].team] }; sfx('mort'); buzz(60); this.scene.burst(x, y, 30, ['#ff3b30', '#ffb02e', '#2b2a33'], 210, 4.5, 0.9, 60); if (i === this.me) this.flash('Éliminé !'); } else this.gh[p.s].say = { t: performance.now(), text: 'Place prise !' }; } vis = false; }
      if (end && (t.gone || t.water)) { x = b.x; y = b.y; if (t.gone) vis = mine; }
    }
    if (q.ox || q.oy) { const k = Math.exp(-dt * 14); q.ox *= k; q.oy *= k; if (Math.abs(q.ox) + Math.abs(q.oy) < 0.15) q.ox = q.oy = 0; x += q.ox; y += q.oy; }
    const tr = TRAILS[m.slots[i].trail], step = Math.hypot(x - q.x, y - q.y); if (step > 60) q.trail = []; else if (tr?.colors.length && vis && step > 0.5) q.trail.push([x, y]); if (q.trail.length > 22 || (q.trail.length && step < 0.2)) q.trail.shift();
    const sp = step > 60 || dt <= 0 ? 0 : step / dt; q.v += (sp - q.v) * 0.5; if (step > 0.2 && step < 60) q.a = Math.atan2(y - q.y, x - q.x); q.x = x; q.y = y; return { x, y, vis };
  }
  private event(e: { k: string; x: number; y: number; v: number; b?: number }, i: number) {
    const far = i === this.me ? 1 : 0.6; if (e.b !== undefined) i = e.b; const p = Math.min(1, e.v / 700), s = this.scene, vol = this.c.theme === 'volcan'; sfx(e.k, p, far);
    if (p > 0.12 && ['wall', 'stone', 'mover', 'rubber', 'candy', 'hit'].includes(e.k)) { this.rings.push({ x: e.x, y: e.y, t: performance.now(), p }); if (this.rings.length > 12) this.rings.shift(); }
    if (e.k === 'wall' || e.k === 'stone' || e.k === 'mover') s.burst(e.x, e.y, Math.round(3 + p * 6), '#fff6dc', 60 + 90 * p, 1.8, 0.35); else if (e.k === 'rubber') s.burst(e.x, e.y, 10, ['#e23f45', '#fff'], 120, 2.4, 0.4); else if (e.k === 'sand') s.burst(e.x, e.y, 12, '#f3dd98', 70, 2.2, 0.5); else if (e.k === 'snow') s.burst(e.x, e.y, 14, ['#fff', '#cfe3f0'], 80, 2.6, 0.55); else if (e.k === 'candy') s.burst(e.x, e.y, 9, ['#e6464c', '#fff'], 100, 2.1, 0.4); else if (e.k === 'mud') s.burst(e.x, e.y, 9, '#7b5b39', 60, 2.4, 0.5);
    else if (e.k === 'hit') { s.burst(e.x, e.y, Math.round(8 + p * 12), ['#ffe27a', '#ffffff', '#ff8f24'], 90 + 140 * p, 2.6, 0.4); if (i === this.me || this.play?.r.others.some((o) => o.hit && o.k === this.me)) buzz(20); }
    else if (e.k === 'splash') s.burst(e.x, e.y, 22, vol ? ['#ffd05a', '#f0642c'] : this.c.theme === 'iles' ? '#fff' : ['#bfe9fb', '#fff', '#3fa9dc'], 110, 3, 0.7, 60); else if (e.k === 'portal') s.burst(e.x, e.y, 12, ['#7a4fd0', '#f09a2c'], 90, 2.4); else if (e.k === 'land') s.burst(e.x, e.y, 8, '#d8f5b0', 70, 2); else if (e.k === 'anchor') s.burst(e.x, e.y, 14, '#2f6f8f', 80, 2.4);
    else if (e.k === 'hole') { s.burst(e.x, e.y, 34, ['#f7c948', '#e23f45', '#3fa9dc', '#fff', '#5cb257'], 190, 3.2, 0.95, 90); if (i === this.me) buzz(30); }
    if (i === this.me && p > 0.45 && ['wall', 'stone', 'rubber', 'candy', 'mover'].includes(e.k)) buzz(6);
  }
  private drawOne(g: CanvasRenderingContext2D, o: { q: Ghost; i: number; x: number; y: number }, time: number) {
    const m = this.m!, s = m.slots[o.i], c = TEAM[s.team], r = BALL_R * (1 - o.q.sunk * 0.6), mine = o.i === this.me, aiming = m.turn?.i === o.i && this.still && (this.far?.s === o.i || this.bot?.s === o.i); // son nom gênerait le pourcentage
    const tc = TRAILS[s.trail]?.colors ?? []; o.q.trail.forEach(([x, y], k) => { g.globalAlpha = (k / o.q.trail.length) * 0.7; g.fillStyle = tc[k % tc.length]; g.beginPath(); g.arc(x, y, 1.5 + (k / o.q.trail.length) * 4, 0, 7); g.fill(); }); g.globalAlpha = 1;
    g.fillStyle = 'rgba(25,25,45,.3)'; g.beginPath(); g.ellipse(o.x + 2, o.y + 4, r * 0.95, r * 0.7, 0, 0, 7); g.fill();
    if (!mine) g.globalAlpha = 0.86; g.lineWidth = 2.4; g.strokeStyle = c; g.beginPath(); g.arc(o.x, o.y, r + 2.4, 0, 7); g.stroke(); // Une balle rapide s'étire un peu dans le sens de sa course.
    const st = Math.max(0, Math.min(0.2, (o.q.v - 160) / 3200)); if (st) { g.save(); g.translate(o.x, o.y); g.rotate(o.q.a); g.scale(1 + st, 1 - st * 0.6); g.rotate(-o.q.a); drawBall(g, ballOf(s.ball), 0, 0, r, o.q.roll); g.restore(); } else drawBall(g, ballOf(s.ball), o.x, o.y, r, o.q.roll); g.globalAlpha = 1;
    if (m.turn ? m.turn.i === o.i && this.still && m.phase === 'play' && this.tick() >= m.turn.at && !this.aim && !this.sent : mine && this.canShoot() && !this.aim) { const u = (time * 0.9) % 1; g.strokeStyle = mine ? '#fff' : c; g.globalAlpha = 1 - u; g.lineWidth = 2.5; g.beginPath(); g.arc(o.x, o.y, 11 + u * 13, 0, 7); g.stroke(); g.globalAlpha = 1; }
    if (this.c.target && m.balls[o.i].shots && this.still) { const [tx, ty] = this.c.target, t = cm(Math.hypot(o.x - tx, o.y - ty)); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.6; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(o.x, o.y); g.lineTo(tx, ty); g.stroke(); g.setLineDash([]); g.font = 'italic 900 15px Kanit, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 4.5; g.strokeStyle = '#0b2a63'; g.strokeText(t, o.x, o.y + 25); g.fillStyle = '#ffe27a'; g.fillText(t, o.x, o.y + 25); }
    if (!mine && !aiming) { g.font = '700 9.500px Nunito Variable, sans-serif'; g.textAlign = 'center'; const t = s.name; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineJoin = 'round'; g.strokeText(t, o.x, o.y - 13); g.fillStyle = c; g.fillText(t, o.x, o.y - 13); }
  }
  /** Trait de visée d'un joueur : trajet exact jusqu'au premier rebond ou jusqu'à l'arrêt, puis un aperçu plus court après le rebond. */
  private drawAim(g: CanvasRenderingContext2D, time: number, i: number, a: Aim, s: Shot) {
    const m = this.m!, b = m.balls[i], P = m.slots[i].P, prism = s.mods & 32 ? 3 : 1, mine = i === this.me, hue = a.p < 0.5 ? '#5cd06a' : a.p < 0.82 ? '#ffc93c' : '#ff5a4a', line = mine ? '#fff' : TEAM[m.slots[i].team], key = [i, s.dx, s.dy, s.mods, this.c.movers ? s.tick >> 3 : 0, b.x, b.y].join();
    if (key !== this.pvKey) { this.pvKey = key; this.pv = simulate(compile(this.c), b.x, b.y, s, P, { record: true, maxTicks: HZ * 9, others: this.field(i).map(([k, x, y]) => ({ k, x, y, P: m.slots[k].P })) });
      // Les bords de la zone : les deux tirs les plus déviés possibles, calculés avec la vraie physique jusqu'à leur premier choc.
      const w = spread(P, a.p), o2 = this.field(i).map(([k, x, y]) => ({ k, x, y, P: m.slots[k].P })); this.rim = w < 0.0006 ? [] : [-w, w].map((d) => { const c = Math.cos(d), n = Math.sin(d), r = simulate(compile(this.c), b.x, b.y, { ...s, dx: Math.trunc(s.dx * c - s.dy * n), dy: Math.trunc(s.dx * n + s.dy * c) }, P, { record: true, maxTicks: HZ * 5, maxBounces: 0, others: o2 }), e = r.events.find((q) => STOPS.includes(q.k)); return r.path.slice(0, 2 * (e ? Math.max(2, e.t - s.tick + 1) : r.path.length)); });
    }
    const pv = this.pv!, p = pv.path, n = p.length / 2, turn = pv.events.filter((e) => STOPS.includes(e.k)), k1 = Math.min(n - 1, turn.length ? Math.max(1, turn[0].t - s.tick) : n - 1), after = Math.round((14 + P.aim * 2.2) * prism), kEnd = Math.min(n - 1, k1 + (k1 < n - 1 ? after : 0));
    const trace = (from: number, to: number) => { g.beginPath(); g.moveTo(p[from * 2], p[from * 2 + 1]); for (let k = from + 1; k <= to; k++) { const x = p[k * 2], y = p[k * 2 + 1]; if (Math.hypot(x - p[k * 2 - 2], y - p[k * 2 - 1]) > 26) g.moveTo(x, y); else g.lineTo(x, y); } };
    g.lineCap = 'round'; g.lineJoin = 'round';
    // Zone de tir : la balle partira quelque part là-dedans. Elle s'ouvre avec la force et se resserre avec la précision.
    if (this.rim.length) {
      const [A, B] = this.rim, side = (q: number[], back: boolean) => { const l = q.length / 2; for (let k = 0; k < l; k += 2) { const j = back ? l - 1 - k : k; g.lineTo(q[j * 2], q[j * 2 + 1]); } if (!back) g.lineTo(q[l * 2 - 2], q[l * 2 - 1]); };
      g.beginPath(); g.moveTo(b.x, b.y); side(A, false); g.lineTo(p[k1 * 2], p[k1 * 2 + 1]); side(B, true); g.closePath(); g.globalAlpha = 0.24; g.fillStyle = hue; g.fill(); g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 0.8; g.strokeStyle = hue; g.lineWidth = 1.1; for (const q of this.rim) { g.beginPath(); g.moveTo(b.x, b.y); side(q, false); g.stroke(); } g.globalAlpha = 1;
    }
    trace(0, k1); g.strokeStyle = 'rgba(11,42,99,.6)'; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = line; g.lineWidth = 1.5; g.stroke();
    if (kEnd > k1) { trace(k1, kEnd); g.globalAlpha = 0.75; g.setLineDash([5, 4]); g.lineWidth = 1.3; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    // Là où la balle s'arrête, si rien ne la dévie avant.
    if (k1 === n - 1 && !pv.holed) { g.strokeStyle = line; g.lineWidth = 1.5; g.beginPath(); g.arc(pv.x, pv.y, BALL_R, 0, 7); g.stroke(); g.fillStyle = line; g.beginPath(); g.arc(pv.x, pv.y, 1.6, 0, 7); g.fill(); }
    // Choc prévu : où les deux balles se touchent, et vers où part l'autre.
    const hit = turn[0]?.k === 'hit' ? turn[0] : null, o = pv.others.find((q) => q.hit); if (hit && o) {
      g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.globalAlpha = 0.9; g.beginPath(); g.arc(p[k1 * 2], p[k1 * 2 + 1], BALL_R, 0, 7); g.stroke(); const q = this.field(i).find(([k]) => k === o.k)!, at = Math.min(o.path.length / 2 - 1, k1 + 12), ex = o.path[at * 2] - q[1], ey = o.path[at * 2 + 1] - q[2], l = Math.hypot(ex, ey) || 1, L = Math.max(18, Math.min(52, l * 1.5)); g.strokeStyle = TEAM[m.slots[o.k].team]; g.lineWidth = 2.4; const X = q[1] + (ex / l) * (L + 9), Y = q[2] + (ey / l) * (L + 9); g.beginPath(); g.moveTo(q[1] + (ex / l) * 11, q[2] + (ey / l) * 11); g.lineTo(X, Y); for (const w of [2.5, -2.5]) { const a2 = Math.atan2(ey, ex) + w; g.moveTo(X, Y); g.lineTo(X + Math.cos(a2) * 7, Y + Math.sin(a2) * 7); } g.stroke(); g.globalAlpha = 1;
    }
    // Élastique tiré derrière la balle : longueur et couleur = puissance.
    const L = 14 + a.p * 50, ex = b.x - a.dx * L, ey = b.y - a.dy * L; g.strokeStyle = 'rgba(30,25,45,.35)'; g.lineWidth = 6; g.beginPath(); g.moveTo(b.x - a.dx * 11, b.y - a.dy * 11 + 2); g.lineTo(ex, ey + 2); g.stroke(); g.strokeStyle = hue; g.lineWidth = 3.6; g.beginPath(); g.moveTo(b.x - a.dx * 11, b.y - a.dy * 11); g.lineTo(ex, ey); g.stroke(); g.fillStyle = hue; g.beginPath(); g.arc(ex, ey, 4, 0, 7); g.fill();
    g.strokeStyle = hue; g.lineWidth = 2.4; g.beginPath(); g.arc(b.x, b.y, 14, -1.57, -1.57 + a.p * 6.283); g.stroke();
    // Flèche de direction : elle s'allonge avec la puissance.
    const A = 20 + a.p * 62, hx = b.x + a.dx * A, hy = b.y + a.dy * A, w = 5 + a.p * 3; g.beginPath(); g.moveTo(b.x + a.dx * 12, b.y + a.dy * 12); g.lineTo(hx - a.dx * w, hy - a.dy * w); g.strokeStyle = '#0b2a63'; g.lineWidth = 6.4; g.stroke(); g.strokeStyle = hue; g.lineWidth = 3.8; g.stroke();
    g.beginPath(); g.moveTo(hx + a.dx * w, hy + a.dy * w); g.lineTo(hx - a.dx * w - a.dy * w, hy - a.dy * w + a.dx * w); g.lineTo(hx - a.dx * w + a.dy * w, hy - a.dy * w - a.dx * w); g.closePath(); g.lineWidth = 2.6; g.strokeStyle = '#0b2a63'; g.stroke(); g.fillStyle = hue; g.fill();
    this.percent(g, b.x, b.y, a.dx, a.dy, a.p, hue);
  }
  /** Pourcentage de la force maximale de la balle, écrit sur le terrain, à côté de la balle et jamais sous la flèche. */
  private percent(g: CanvasRenderingContext2D, bx: number, by: number, dx: number, dy: number, p: number, hue: string) {
    const side = bx + dy * 34 > W - 30 || (dx * (bx > W / 2 ? 1 : -1) < 0 && bx - dy * 34 > 30 && dy > 0) ? -1 : 1; let x = bx + dy * 34 * side, y = by - dx * 34 * side; x = Math.max(30, Math.min(W - 30, x)); y = Math.max(20, Math.min(H - 14, y));
    g.font = 'italic 900 22px Kanit, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#0b2a63'; const t = Math.round(p * 100) + ' %'; g.strokeText(t, x, y); g.fillStyle = hue; g.fillText(t, x, y); g.textBaseline = 'alphabetic';
  }
  /** Visée à montrer cette image : la mienne, celle d'un autre joueur ou celle d'un adversaire virtuel. */
  private aims(g: CanvasRenderingContext2D, time: number, dt: number) {
    const m = this.m!, tick = this.tick(), t = m.turn; if (this.me >= 0) this.share();
    if (this.aim?.ok) this.drawAim(g, time, this.me, this.aim, this.shotFor()); else if (this.aim) { const b = m.balls[this.me]; this.percent(g, b.x, b.y, 0, -1, 0, '#5cd06a'); }
    else if (this.far && t?.i === this.far.s && this.still && m.phase === 'play' && performance.now() - this.far.t < 4000) {
      const f = this.far, k = Math.min(1, dt * 13); f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; const p = Math.hypot(f.x, f.y); if (p > 0.02) { this.drawAim(g, time, f.s, { dx: f.x / p, dy: f.y / p, p: Math.min(1, p) }, { tick: Math.floor(tick), dx: Math.trunc(f.x * 1000), dy: Math.trunc(f.y * 1000), mods: f.mods }); }
    } else if (this.bot && t?.i === this.bot.s && this.still && m.phase === 'play') {
      const q = this.bot, h = q.shot, end = h.tick - 10, l = Math.hypot(h.dx, h.dy) || 1; if (tick < q.from) { /* il regarde le terrain */ } else if (tick < h.tick + 2 * HZ) {
        const u = Math.min(1, (tick - q.from) / Math.max(30, end - q.from)), w = (1 - u) ** 2, ang = Math.atan2(h.dy, h.dx) + q.side * (0.5 * w + 0.05 * Math.sin(u * 11) * (1 - u)), p = Math.max(0.03, (l / 1000) * Math.min(1, u * 1.9) * (1 + 0.12 * Math.sin(u * 8) * (1 - u))), P = Math.min(1, p), dx = Math.cos(ang), dy = Math.sin(ang); this.drawAim(g, time, q.s, { dx, dy, p: P }, u >= 1 ? { ...h, tick: Math.max(h.tick, Math.floor(tick)) } : { tick: Math.floor(tick), dx: Math.trunc(dx * P * 1000), dy: Math.trunc(dy * P * 1000), mods: h.mods });
      }
    }
  }
  /** Élimination : une onde, puis une tête de mort qui s'envole. */
  private skull(g: CanvasRenderingContext2D) {
    const e = this.elim!, u = (performance.now() - e.t) / 1300; if (u >= 1) { this.elim = null; return; } const k = Math.min(1, u * 5), s = 1.25 * (k < 1 ? k * (1.7 - 0.7 * k) : 1), x = e.x, y = e.y - 34 * u;
    if (u < 0.45) { g.globalAlpha = 1 - u / 0.45; g.strokeStyle = '#ff3b30'; g.lineWidth = 7 * (1 - u); g.beginPath(); g.arc(e.x, e.y, 10 + u * 130, 0, 7); g.stroke(); }
    g.globalAlpha = Math.min(1, (1 - u) * 2.4); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#fff'; g.strokeStyle = '#1b1c2b'; g.lineWidth = 2.4; g.lineJoin = 'round'; g.beginPath(); g.arc(0, -3, 12, 2.5, 0.64); g.lineTo(7, 12); g.lineTo(-7, 12); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#1b1c2b'; for (const d of [-4.8, 4.8]) { g.beginPath(); g.arc(d, -2, 3.4, 0, 7); g.fill(); } g.beginPath(); g.moveTo(0, 2); g.lineTo(-2, 5.5); g.lineTo(2, 5.5); g.fill(); g.lineWidth = 1.5; g.beginPath(); for (const d of [-3, 0, 3]) { g.moveTo(d, 8.5); g.lineTo(d, 12); } g.stroke(); g.restore(); g.globalAlpha = 1;
  }
  private bubble(g: CanvasRenderingContext2D, x: number, y: number, t: string, c: string) { g.font = '800 12px Nunito Variable, sans-serif'; const w = g.measureText(t).width + 18; x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x)); y = Math.max(24, y); g.fillStyle = 'rgba(30,25,45,.25)'; g.beginPath(); g.roundRect(x - w / 2, y - 16, w, 25, 9); g.fill(); g.fillStyle = '#fffaf0'; g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - w / 2, y - 19, w, 25, 9); g.fill(); g.stroke(); g.fillStyle = '#2b2a33'; g.textAlign = 'center'; g.fillText(t, x, y - 2); }
  // ------------------------------------------------------------ tableau de marque
  private clock(tick: number) {
    const m = this.m!, el = $('#clock'); if (m.phase === 'between' || m.phase === 'done') return;
    if (tick < -40) { if (!m.turn) el.textContent = '0:00'; return; }
    if (!this.begun) { this.begun = true; this.intro(); if (tick < 90 && m.tb) { this.flash('Départage !'); sfx('go'); } if (m.phase === 'count') m.phase = 'play'; this.drawHud(); }
    if (!m.turn) {
      if (m.balls[Math.max(0, this.me)].place) el.textContent = '0:00'; else { const end = this.c.limit * HZ, left = (end - tick) / HZ, s = left < 15 ? Math.max(0, left) : tick / HZ, txt = left < 15 ? Math.ceil(s) + ' s' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`; if (el.textContent !== txt) { el.textContent = txt; el.classList.toggle('hot', left < 15); } }
    } else {
      const t = m.turn, on = t.i >= 0 && this.still && tick >= t.at, left = Math.max(0, Math.ceil((t.end - tick) / HZ)), bar = document.querySelector<HTMLElement>('#turn i');
      if (on && this.told !== t.i + ':' + t.at) { this.told = t.i + ':' + t.at; if (t.i === this.me) { if (tick > 90 && !m.balls[this.me].place) this.flash('À toi !'); sfx('turn'); buzz(12); } this.drawHud(); }
      if (on && bar) { bar.style.width = Math.max(0, (100 * (t.end - tick)) / (t.end - t.at)) + '%'; bar.parentElement!.classList.toggle('hot', left <= 5); const e = document.querySelector('#turn em')!; const x = left <= 10 ? String(left) : ''; if (e.textContent !== x) { e.textContent = x; if (x && left <= 5 && t.i === this.me) sfx('count'); } }
    }
    const k = m.balls.map((b, i) => (this.holed(i) ? 1 : 0)).join('') + (this.still ? 'r' : 'm') + (this.canPlace() ? 'p' : '') + (m.turn ? 0 : tick >= m.balls[Math.max(0, this.me)].rest); if (k !== this.hudKey) { this.hudKey = k; this.drawHud(); }
  }
  /** La balle est-elle visiblement dans le trou ? On n'annonce rien avant que le joueur l'ait vu. */
  private holed(i: number) { const b = this.m!.balls[i], p = this.play; return b.fin !== null && (!p || !this.gh[i].tr || p.view >= b.fin); }
  drawHud() {
    const m = this.m; if (!m) return; const t = m.turn, tot = (k: number) => m.wins[k], now = t && m.phase === 'play' && this.still ? t.i : t && !this.still ? this.play!.s : -1;
    const chip = (i: number) => { const s = m.slots[i], b = m.balls[i], fin = this.holed(i), n = b.shots + (b.shots > 1 ? ' tirs' : ' tir'), st = s.left ? 'parti' : s.away ? 'hors ligne' : m.tb ? (m.tb.includes(s.team) ? (b.shots ? 'a joué' : 'un tir') : '') : fin ? 'rentrée en ' + b.shots : n; return `<div class="chip${i === this.me ? ' mine' : ''}${fin ? ' fin' : ''}${now === i ? ' now' : ''}" style="--c:${TEAM[s.team]}">${avatar(s.avatar, TEAM[s.team])}<div><b>${esc(s.name)}</b><small>${st}</small></div>${m.mode === 'ffa' && m.bo > 1 ? `<i>${tot(s.team)}</i>` : ''}</div>`; };
    const idx = m.slots.map((_, i) => i), L = m.mode === 'duo' ? idx.filter((i) => m.slots[i].team === 0) : idx.filter((i) => i % 2 === 0), R = idx.filter((i) => !L.includes(i)), who = t && t.i >= 0 && m.phase === 'play' ? m.slots[t.i] : null;
    const place = m.tb ? 'Au plus près' : m.bo > 1 ? `Parcours ${m.round + 1}/${m.bo}` : 'Premier au trou', mid = !t ? `<div id="clock"></div><small>${esc(this.c.name)}</small>` : m.mode === 'ffa' || m.bo < 2 || m.tb ? `<small class="one">${esc(place)}</small><div id="clock" hidden></div>` : `<div class="tot"><b style="--c:${TEAM[0]}">${tot(0)}</b><b style="--c:${TEAM[1]}">${tot(1)}</b></div><small>${esc(place)}</small><div id="clock" hidden></div>`;
    const pill = !t ? (m.balls[this.me]?.place ? '<div id="turn" class="me"><span>Placez votre balle</span><em></em><i hidden></i></div>' : '') : who && this.still ? `<div id="turn" class="${t!.i === this.me ? 'me' : ''}" style="--c:${TEAM[who.team]}"><span>${t!.i === this.me ? (m.balls[this.me].place ? 'Placez votre balle' : 'À toi de jouer') : `Au tour de ${esc(who.name)}`}</span><em></em><i></i></div>` : '';
    $('#hudtop').innerHTML = `<div class="side">${L.map(chip).join('')}</div><div class="mid">${mid}</div><div class="side r">${R.map(chip).join('')}</div>${pill}`;
    $('#place').hidden = !(this.canPlace() || (this.placing && !!m.balls[this.me]?.place)); ($('#place') as HTMLButtonElement).disabled = this.placing;
    const me = m.slots[this.me], b = m.balls[this.me]; $('#powers').innerHTML = me && !m.tb && !b.place ? me.powers.map((p, k) => `<button class="pw${this.armed.has(k) ? ' on' : ''}" data-pw="${k}" style="--c:${POWERS[p].color}" ${b.uses[k] > 0 && b.fin === null ? '' : 'disabled'} aria-label="${POWERS[p].name}">${icon(p)}<em>${b.uses[k]}</em><span>${POWERS[p].name.split(' ')[0]}</span></button>`).join('') : ''; if (!t) this.clockNow();
  }
  private clockNow() { const e = $('#clock'); if (!e.textContent) e.textContent = '0:00'; }
}
