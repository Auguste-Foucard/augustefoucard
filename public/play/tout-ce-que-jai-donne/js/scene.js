// La scène : les personnages, la lumière, les gestes et leurs retours, les mots, les aides discrètes.
import { clamp, lerp, damp, ease, TAU, hex, mixc, rgba, lighten, grey, dist } from './util.js';
import { glow } from './glow.js';
import { Particules, Filament, Voyage, beat } from './fx.js';
import { groundY } from './monde.js';
import { SCALE } from './audio/score.js';

const AUTO = /[?&]auto/.test(location.search);
export const OR = hex('#F3C078'), CREME = hex('#FFF0B0'), ROSE = hex('#C6A6B4'), LAV = hex('#8F86AA'), ARDOISE = hex('#A0AEC4');

export class Scene {
  constructor(core, monde, son) {
    this.core = core; this.W = monde; this.son = son;
    this.parts = new Particules(core);
    this.fils = []; this.voyages = []; this.effets = []; this.persos = [];
    this.lui = null; this.elle = null;
    this.feel = 1; this.feelT = 1;
    this.inter = null; this.lastProgress = 0; this.mots = []; this.anims = []; this.suivi = null; this.memo = {};
    this.layer = document.getElementById('mots');
    this.consigneEl = document.getElementById('consigne');
    core.handler = this;
  }
  get t() { return this.core.time; }
  progress() { this.lastProgress = this.core.time; if (this.inter) this.inter.progressed = true; }
  // la consigne : une phrase claire, en bas de l'écran, tant que le geste n'est pas accompli
  consigne(text) {
    const el = this.consigneEl; if (!el) return;
    if (!text) { el.classList.remove('on'); return; }
    if (el.textContent === text && el.classList.contains('on')) return;
    el.classList.remove('on');
    clearTimeout(this._cT);
    this._cT = setTimeout(() => { el.textContent = text; el.classList.add('on'); }, el.textContent ? 350 : 0);
  }
  ajoute(c) { this.persos.push(c); return c; }
  retire(c) { this.persos = this.persos.filter((x) => x !== c); }

  // ---------- temps, mots ----------
  wait(s) { return new Promise((r) => setTimeout(r, s * 1000)); }
  say(text, { at = 'haut', dur = 3.4, wait = true, who = 'narr', delay = 0 } = {}) {
    return new Promise((res) => setTimeout(() => {
      const el = document.createElement('div');
      el.className = 'mot ' + who;
      let i = 0;
      text.split(/(\s+)/).forEach((w) => { if (!w) return; const m = document.createElement('span'); m.className = 'm'; for (const ch of w) { const s = document.createElement('span'); s.textContent = ch; s.style.animationDelay = (i++ * 0.04).toFixed(2) + 's'; m.appendChild(s); } el.appendChild(m); });
      this.layer.appendChild(el);
      const m = { el, at, born: this.t };
      this.mots.push(m); this.placeMot(m);
      const life = dur + text.length * 0.04;
      setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); this.mots = this.mots.filter((x) => x !== m); }, 1400); if (wait) res(); }, life * 1000);
      if (!wait) res();
    }, delay * 1000));
  }
  placeMot(m) {
    const C = this.core, el = m.el;
    let sx = C.W / 2, sy = C.H * 0.14;
    if (m.at === 'bas') sy = C.H * 0.86; else if (m.at === 'centre') sy = C.H * 0.45;
    else if (m.at && m.at.headPos) { const [x, y] = m.at.headPos(); [sx, sy] = C.toScreen(x, y - m.at.k * 0.42); }
    else if (Array.isArray(m.at)) [sx, sy] = C.toScreen(m.at[0], m.at[1]);
    const bw = el.offsetWidth || 0, bh = el.offsetHeight || 0;
    sx = clamp(sx, bw / 2 + 12, C.W - bw / 2 - 12); sy = clamp(sy, bh / 2 + 12, C.H - bh / 2 - 12);
    el.style.transform = `translate(${(sx - bw / 2) | 0}px, ${(sy - bh / 2) | 0}px)`;
  }
  clearMots() { for (const m of this.mots) m.el.remove(); this.mots = []; }
  // remet la scène à zéro entre deux chapitres
  reset() { this.consigne(null); this.clearMots(); this.persos = []; this.fils = []; this.voyages = []; this.effets = []; this.anims.forEach((a) => a.res()); this.anims = []; this.suivi = null; this.inter = null; this.lui = null; this.elle = null; this.parts.a = []; }

  // ---------- son, toucher ----------
  tone(i, vel = 0.08, o = {}) { const S = this.son; if (!S || !S.sfx) return; const m = SCALE[clamp(Math.round(i), 0, SCALE.length - 1)]; S.sfx.chime(m + 12, vel * (0.25 + 0.75 * this.feel), o); }
  arpege(from = 5, n = 4, vel = 0.1, step = 0.09) { for (let i = 0; i < n; i++) setTimeout(() => this.tone(from + i * 2, vel), i * step * 1000); }
  piano(midi, vel = 0.25) { const m = this.son && this.son.music; if (m) m.cue('note', { midi, vel: vel * (0.4 + 0.6 * this.feel), dur: 3 }); }
  haptic(ms = 8) { if (this.feel < 0.15 && ms < 20) return; this.son && this.son.haptic && this.son.haptic(Math.round(ms * (0.4 + 0.6 * this.feel))); }
  musique(state, { set = null, flag = null, fade = 3 } = {}) {
    const m = this.son && this.son.music; if (!m) return;
    if (set) m.set(set);
    if (state && (m.state !== state || !m.running)) { m.flags = {}; if (flag) m.flags[flag] = true; m.goTo(state, { at: 'bar', fade }); }
    else if (flag) m.flag(flag);
  }
  amb(mix, distance = 0) { const s = this.son && this.son.sfx; if (!s) return; s.ambience(Object.assign({ hush: 1 }, mix)); s.setDistance(distance, 2); }
  // éclosion : lumière, particules, son
  eclore(x, y, { c = OR, big = 1, son = true } = {}) {
    this.parts.burst(x, y, 22 * big * this.feel + 4, { c, speed: 140 * big, r: 5, life: 1.4, up: 40 });
    this.effets.push({ t: 0, d: 1.2, draw: (g, k) => { g.globalCompositeOperation = 'lighter'; glow(g, x, y, (80 + 260 * ease(k)) * big, c, 0.5 * (1 - k) * this.feel + 0.05); g.globalCompositeOperation = 'source-over'; } });
    if (son) this.arpege(6 + Math.round(Math.random() * 2), 3, 0.09);
    this.haptic(14 * big);
    this.W.pulse = Math.max(this.W.pulse, 0.35 * big * this.feel);
  }
  // une animation dans le temps : fn(k) de 0 à 1 ; renvoie une promesse
  anime(dur, fn, ease_ = ease) { return new Promise((res) => this.anims.push({ t: 0, dur, fn, ease: ease_, res })); }
  envoie(a, b, o) { const v = new Voyage(a, b, o); this.voyages.push(v); return v; }
  effet(d, draw) { const e = { t: 0, d, draw }; this.effets.push(e); return e; }

  // ---------- gestes ----------
  run(inter) {
    this.inter = inter; inter.S = this; this.progress(); inter.progressed = false; inter.t0 = this.t;
    if (inter.o.consigne) this.consigne(inter.o.consigne);
    return new Promise((res) => { inter._res = res; inter.start && inter.start(); if (AUTO && inter.auto) setTimeout(() => this.inter === inter && inter.auto(), 1600); });
  }
  finish(inter, v) { if (this.inter !== inter) return; this.inter = null; this.progress(); this.consigne(null); inter._res(v); }
  down(p, ps) {
    if (this.inter && this.inter.down) this.inter.down(p, ps);
    // une goutte de lumière là où l'on touche : on sent toujours que l'écran répond
    this.parts.burst(p.x, p.y, 3 * this.feel + 1, { c: lighten(this.W.c.accent, 0.3), speed: 40, r: 3, life: 0.8, up: 10 });
    this.effet(0.7, (g, k) => { g.globalAlpha = 0.35 * (1 - k) * (0.3 + 0.7 * this.feel); g.strokeStyle = rgba(CREME); g.lineWidth = 2 / this.core.k; g.beginPath(); g.arc(p.x, p.y, (12 + 50 * Math.sqrt(k)) / this.core.k * this.core.s, 0, TAU); g.stroke(); g.globalAlpha = 1; });
  }
  move(p, ps) { if (this.inter && this.inter.move) this.inter.move(p, ps); }
  up(p, ps) { if (this.inter && this.inter.up) this.inter.up(p, ps); }

  update(dt) {
    const t = this.t;
    this.feel = damp(this.feel, this.feelT, 1.2, dt);
    const others = (c) => (c === this.lui ? this.elle : this.lui);
    for (const c of this.persos) c.update(dt, t, others(c));
    this.parts.update(dt);
    for (const f of this.fils) f.update(dt, { resist: f.resist || 0, feel: this.feel });
    this.fils = this.fils.filter((f) => f.state !== 'done');
    for (const v of this.voyages) v.update(dt, this);
    this.voyages = this.voyages.filter((v) => v.t < (v.stopAt ?? 1) + 0.4);
    for (const e of this.effets) e.t += dt;
    this.effets = this.effets.filter((e) => e.t < e.d);
    for (const a of this.anims) { a.t += dt; a.fn(a.ease(Math.min(1, a.t / a.dur))); if (a.t >= a.dur) a.res(); }
    this.anims = this.anims.filter((a) => a.t < a.dur);
    if (this.suivi) this.suivi(dt);
    if (this.inter && this.inter.update) this.inter.update(dt);
    for (const m of this.mots) this.placeMot(m);
  }
  hintLevel() { if (!this.inter || this.inter.noHint) return 0; const idle = this.t - this.lastProgress; return idle > (this.inter.hintAfter || 9) ? (idle > (this.inter.hintAfter || 9) * 2 ? 2 : 1) : 0; }

  drawPersos(g) {
    const t = this.t, W = this.W;
    for (const c of [...this.persos].sort((a, b) => (a.z || 0) - (b.z || 0))) c.draw(g, t, W);
  }
  drawFx(g) {
    const W = this.W;
    for (const e of this.effets) e.draw(g, e.t / e.d);
    if (this.inter && this.inter.draw) this.inter.draw(g);
    for (const f of this.fils) f.draw(g, W, this.feel);
    for (const v of this.voyages) v.draw(g, W);
    this.parts.draw(g, W);
    const lv = this.hintLevel();
    if (lv && this.inter) (this.inter.hint ? this.inter.hint(g, lv) : hintCoeur(this, g, lv));
    // le doigt fantôme : il montre le geste tout de suite, tant qu'on ne l'a pas encore fait, puis revient si l'on hésite
    const I = this.inter;
    if (I && I.chemin && !this.core.holding && !I.noDemo) {
      const idle = this.t - this.lastProgress, since = this.t - (I.t0 || 0);
      if ((!I.progressed && since > 1.1) || idle > (I.hintAfter || 6)) { const c = I.chemin(); if (c) doigt(this, g, c, I); }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
}

// un doigt de lumière qui mime le geste attendu : appuyer, glisser le long du chemin, relâcher
function doigt(S, g, c, I) {
  const k = S.core.k, R = 17 / k;
  g.globalCompositeOperation = 'source-over';
  if (c.tap) {
    const [x, y] = c.tap; let u = (S.t * 0.8) % 1, press = u < 0.18 ? u / 0.18 : u < 0.3 ? 1 - (u - 0.18) / 0.12 : 0;
    if (c.press != null) { press = c.press; u = c.press > 0.95 ? 0.2 : 0; }
    g.globalAlpha = 0.85; g.fillStyle = 'rgba(255,248,230,0.9)';
    g.beginPath(); g.arc(x, y - R * 1.2 * (1 - press), R * (1 - press * 0.15), 0, TAU); g.fill();
    if (u > 0.18) { const v = (u - 0.18) / 0.82; g.globalAlpha = 0.7 * (1 - v); g.strokeStyle = 'rgba(255,240,176,1)'; g.lineWidth = 3 / k; g.beginPath(); g.arc(x, y, R + 70 / k * v, 0, TAU); g.stroke(); }
    g.globalAlpha = 1; return;
  }
  const pts = c.pts || c; if (!pts || pts.length < 2) return;
  const segs = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); segs.push(d); L += d; }
  const T = 1.2 + Math.min(3.2, L / 420), u = ((S.t - (I.t0 || 0)) % T) / T;
  const a0 = 0.16, a1 = 0.82; // appui — glissé — relâché
  const m = u < a0 ? 0 : u > a1 ? 1 : ease((u - a0) / (a1 - a0));
  const at = (q) => { let r = q * L; for (let i = 0; i < segs.length; i++) { if (r <= segs[i] || i === segs.length - 1) { const f = segs[i] ? Math.min(1, r / segs[i]) : 0; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; } r -= segs[i]; } return pts[pts.length - 1]; };
  const fade = u < 0.06 ? u / 0.06 : u > 0.9 ? 1 - (u - 0.9) / 0.1 : 1;
  // la trace
  g.globalAlpha = 0.5 * fade; g.strokeStyle = 'rgba(255,240,176,1)'; g.lineWidth = 4 / k; g.lineCap = 'round'; g.setLineDash([2 / k, 12 / k]);
  g.beginPath(); for (let q = 0; q <= m + 1e-6; q += 0.02) { const [x, y] = at(Math.min(q, m)); q ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]);
  // la cible : un anneau qui attend
  const [ex, ey] = pts[pts.length - 1]; g.globalAlpha = 0.35 * fade; g.lineWidth = 2 / k; g.beginPath(); g.arc(ex, ey, R * 1.6, 0, TAU); g.stroke();
  // le doigt
  const [x, y] = at(m), pressed = u > a0 * 0.6 && u < a1 + 0.04;
  g.globalCompositeOperation = 'lighter'; glow(g, x, y, R * 3.2, CREME, 0.35 * fade); g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 0.92 * fade; g.fillStyle = 'rgba(255,250,236,1)';
  g.beginPath(); g.arc(x, y - (pressed ? 0 : R * 0.9), pressed ? R * 0.9 : R, 0, TAU); g.fill();
  g.globalAlpha = 0.6 * fade; g.strokeStyle = 'rgba(120,100,150,1)'; g.lineWidth = 2 / k; g.stroke();
  g.globalAlpha = 1;
}

// aide discrète : le cœur appelle doucement, puis une lueur fantôme montre le chemin (sans le faire à votre place)
export function hintCoeur(S, g, lv, target = null) {
  if (!S.lui) return;
  const [x, y] = S.lui.heartPos(), t = S.t, k = (t * 0.7) % 1;
  g.globalCompositeOperation = 'lighter';
  g.globalAlpha = 0.5 * (1 - k); g.strokeStyle = rgba(CREME); g.lineWidth = 2;
  g.beginPath(); g.arc(x, y, 20 + 60 * k, 0, TAU); g.stroke();
  if (lv > 1 && target) {
    const u = ease((t * 0.45) % 1), tx = lerp(x, target[0], u), ty = lerp(y, target[1], u) - Math.sin(Math.PI * u) * 60;
    glow(g, tx, ty, 26, CREME, 0.35 * Math.sin(Math.PI * u));
  }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}

// ======================================================================== les gestes
export class Geste {
  constructor(o = {}) { this.o = o; }
  done(v) { this.S.finish(this, v); }
}

// ---------- DONNER : tirer la lumière de son cœur et la poser quelque part ----------
export class Donner extends Geste {
  start() { this.fil = null; this.count = 0; }
  get from() { return this.o.from || this.S.lui; }
  cibles() { const c = this.o.cibles; return typeof c === 'function' ? c() : c || []; }
  down(p) {
    const [hx, hy] = this.from.heartPos();
    if (this.fil && this.fil.state === 'pull') return;
    const near = dist(p.x, p.y, hx, hy) < (this.o.prise || 110) || dist(p.x, p.y, this.from.x, this.from.y - 90) < 100;
    if (!near && !this.o.partout) return;
    this.fil = new Filament(this.S, () => this.from.heartPos(), { c: this.o.c || this.from.heart.c, width: this.o.width ?? 1 });
    this.fil.resist = this.o.resist || 0;
    this.fil.target = [p.x, p.y];
    this.S.fils.push(this.fil);
    this.from.pulseNow(0.8); this.S.tone(5, 0.06); this.S.haptic(6);
    if (this.S.son && this.S.son.sfx && this.S.feel > 0.3) this.S.son.sfx.swell(0.025 * this.S.feel, 1.2);
    this.S.progress();
  }
  move(p) {
    if (!this.fil || this.fil.state !== 'pull') return;
    this.fil.target = [p.x, p.y];
    const [hx, hy] = this.from.heartPos(), dx = p.x - hx, dy = p.y - hy, L = Math.hypot(dx, dy) || 1;
    const h = this.from.heart; h.sx = (dx / L) * Math.min(1, L / 260); h.sy = (dy / L) * Math.min(1, L / 260); h.stretchK = Math.min(1, L / 300);
    // le bras suit la lumière
    const sd = dx >= 0 ? 1 : -1, a = Math.atan2(dx, dy);
    this.from.armOverride = sd > 0 ? [-0.16, clamp(a, -0.2, 2.8)] : [clamp(a, -2.8, 0.2), 0.16];
    if (this.o.peindre) this.o.peindre(this.fil.tip, this.fil, p);
    if (L > 40) this.S.progress();
  }
  up(p) {
    if (!this.fil || this.fil.state !== 'pull') return;
    this.from.armOverride = null;
    const tip = this.fil.tip;
    let best = null, bd = 1e9;
    for (const c of this.cibles()) { const d = dist(tip[0], tip[1], c.x, c.y); if (d < (c.r || 60) + 50 && d < bd) { bd = d; best = c; } }
    if (!best && this.o.libre) { const ok = this.o.libre === true || this.o.libre(tip); if (ok) best = { x: tip[0], y: tip[1], libre: true }; }
    if (best) {
      const fil = this.fil; this.fil = null;
      fil.send([best.x, best.y], (pos) => this.arrive(best, pos));
      this.S.tone(7, 0.07); this.S.haptic(10);
    } else { this.fil.release(); this.fil = null; this.S.tone(3, 0.04); this.S.haptic(4); if (this.o.rate) this.o.rate(); }
  }
  async arrive(c, pos) {
    this.count++;
    const r = this.o.don ? await this.o.don(c, pos, this.count) : null;
    if (!this.o.fini && !this.o.peindre) return this.done(c);
    if (this.o.fini && this.o.fini()) this.done(c);
  }
  update() { if (this.o.fini && this.o.fini() && !(this.fil && this.fil.state === 'pull')) { this.from.armOverride = null; if (this.fil) this.fil.release(); this.done(null); } }
  hint(g, lv) { hintCoeur(this.S, g, 1); }
  chemin() {
    if (this.fil && this.fil.state === 'pull') return null;
    const h = this.from.heartPos(), c = this.cibles()[0];
    if (c) return [h, [c.x, c.y]];
    if (this.o.peindre && this.S.elle) { const e = this.S.elle, y = groundY(e.x) - 30; return [h, [e.x - 260, y], [e.x - 120, y - 30], [e.x, y + 6], [e.x + 130, y - 30], [e.x + 260, y]]; }
    if (this.o.libre) return [h, [h[0] + 200, h[1] - 330]];
    return null;
  }
  auto() {
    const c = this.cibles()[0] || (this.o.libre ? { x: this.from.x + 200, y: this.from.y - 200, libre: true } : null);
    const go = (cc) => { const f = new Filament(this.S, () => this.from.heartPos(), { c: this.from.heart.c }); this.S.fils.push(f); f.send([cc.x, cc.y], (pos) => this.arrive(cc, pos)); };
    if (this.o.fini) { const loop = () => { if (this.S.inter !== this) return; const cc = this.cibles()[0] || { x: this.from.x + (Math.random() - 0.3) * 500, y: groundY(this.from.x) - Math.random() * 300, libre: true }; if (this.o.peindre) this.o.peindre([cc.x, cc.y], null, cc); go(cc); setTimeout(loop, 500); }; loop(); }
    else if (c) go(c);
  }
}

// ---------- APPROCHER : faire avancer le personnage en glissant ----------
export class Approcher extends Geste {
  start() { this.drag = false; this.tries = 0; this.moved = 0; this.hintAfter = 6; }
  get qui() { return this.o.qui || this.S.lui; }
  down(p) { this.drag = true; this.px = p.x; this.tries++; }
  move(p) {
    if (!this.drag) return;
    const dx = p.x - this.px; this.px = p.x;
    const c = this.qui, v = this.o.vers;
    const dir = Math.sign(v.x - c.x) || 1;
    c.tx = clamp(c.tx + dx * 1.1, this.o.min ?? -1e9, this.o.max ?? 1e9);
    c.speed = 220;
    if (dx * dir > 0) { this.moved += Math.abs(dx); this.S.progress(); if (this.o.fuite) { v.tx += dx * this.o.fuite; v.speed = 160; } }
    if (this.o.onMove) this.o.onMove(Math.abs(c.x - v.x));
  }
  up() { this.drag = false; }
  update() {
    const c = this.qui, v = this.o.vers, d = Math.abs(c.x - v.x);
    if (this.o.fini ? this.o.fini(this) : d < (this.o.seuil || 180)) { c.tx = c.x; this.done(); }
  }
  hint(g, lv) {
    const c = this.qui, [x, y] = c.heartPos(), t = this.S.t, dir = Math.sign(this.o.vers.x - c.x) || 1, u = (t * 0.6) % 1;
    g.globalCompositeOperation = 'lighter'; glow(g, x + dir * (40 + 120 * ease(u)), y + 40, 22, CREME, 0.45 * Math.sin(Math.PI * u)); g.globalCompositeOperation = 'source-over';
  }
  chemin() { const c = this.qui, [x, y] = c.heartPos(), dir = Math.sign(this.o.vers.x - c.x) || 1; return [[x, y + 30], [x + dir * 320, y + 30]]; }
  auto() { this.qui.tx = this.o.vers.x - Math.sign(this.o.vers.x - this.qui.x) * ((this.o.seuil || 180) - 20); this.moved = 9999; this.tries = 9; }
}

// ---------- ACCORDER : toucher son cœur quand la lumière d'elle arrive ----------
// Elle envoie des ondes ; toucher au moment où l'onde l'atteint accorde les deux battements.
export class Accorder extends Geste {
  start() { this.ondes = []; this.next = 0.6; this.sync = 0; this.taps = 0; this.good = 0; this.auto_ = false; this.hintAfter = 6; }
  get a() { return this.S.lui; } get b() { return this.S.elle; }
  update(dt) {
    const S = this.S, [ax, ay] = this.a.heartPos(), [bx, by] = this.b.heartPos(), D = dist(ax, ay, bx, by);
    this.next -= dt;
    const per = this.b.heart.period * 1.3;
    if (this.next <= 0) { this.next = per; this.ondes.push({ t: 0, dur: Math.max(0.9, D / 260) }); this.b.pulseNow(1); S.tone(9, 0.035); }
    for (const o of this.ondes) o.t += dt;
    this.ondes = this.ondes.filter((o) => o.t < o.dur + 0.5);
    if (this.good >= 4 || this.taps >= 12) { if (!this.syncing) { this.syncing = true; this.done(); } }
  }
  down(p) {
    const S = this.S; this.taps++;
    this.a.pulseNow(1);
    const hit = this.ondes.find((o) => Math.abs(o.t - o.dur) < 0.3 && !o.used);
    const [ax, ay] = this.a.heartPos(), [bx, by] = this.b.heartPos();
    if (hit) {
      hit.used = true; this.good++;
      S.tone(6 + this.good, 0.1); S.haptic(16); this.b.set({ smile: 0.6 + this.good * 0.1 }); if (this.good >= 2) this.b.laugh(0.8);
      // une petite forme de lumière part vers elle : leur première conversation
      S.envoie([ax, ay - 10], [bx, by - 10], { c: OR, arc: -90 - Math.random() * 60, dur: 1.1, onArrive: () => { this.b.pulseNow(1); S.parts.burst(bx, by, 6, { c: CREME, speed: 60, r: 3 }); } });
      S.W.pulse = 0.3; S.progress();
    } else {
      S.tone(2, 0.04); S.haptic(5);
      S.envoie([ax, ay - 10], [bx, by - 10], { c: ARDOISE, arc: -60, dur: 1.2, stopAt: 0.45, fade: 0.6 });
    }
  }
  draw(g) {
    const [ax, ay] = this.a.heartPos(), [bx, by] = this.b.heartPos();
    g.globalCompositeOperation = 'lighter';
    for (const o of this.ondes) {
      const u = clamp(o.t / o.dur), x = lerp(bx, ax, u), y = lerp(by, ay, u) - Math.sin(Math.PI * u) * 40;
      const near = 1 - Math.min(1, Math.abs(o.t - o.dur) / 0.3);
      glow(g, x, y, 30 + near * 30, mixc(ROSE, CREME, near), 0.5 * (o.t < o.dur ? 1 : 1 - (o.t - o.dur) / 0.5));
    }
    // l'anneau de son cœur à lui : il s'illumine quand c'est le moment
    const nearest = this.ondes.reduce((m, o) => Math.min(m, Math.abs(o.t - o.dur)), 9), k = 1 - Math.min(1, nearest / 0.35);
    g.globalAlpha = 0.25 + 0.6 * k; g.strokeStyle = rgba(mixc(ARDOISE, CREME, k)); g.lineWidth = 2.5;
    g.beginPath(); g.arc(ax, ay, 26 + 8 * k, 0, TAU); g.stroke();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  hint(g, lv) { hintCoeur(this.S, g, 1); }
  chemin() { const o = this.ondes.find((w) => !w.used && Math.abs(w.t - w.dur) < 0.45); if (!o) return null; return { tap: this.a.heartPos(), press: clamp(1 - Math.abs(o.t - o.dur) / 0.3) }; }
  auto() { this.good = 9; }
}

// ---------- RELIER : dessiner une constellation, étoile après étoile ----------
export class Relier extends Geste {
  start() { this.fil = null; this.chain = []; this.hintAfter = 6; }
  get stars() { return this.o.etoiles; }
  down(p) {
    const from = this.chain.length ? this.chain[this.chain.length - 1] : null;
    const [hx, hy] = this.S.lui.heartPos();
    if (!from && dist(p.x, p.y, hx, hy) > 120 && !this.stars.some((s) => dist(p.x, p.y, s.x, s.y) < 60)) return;
    const o = from ? () => [from.x, from.y] : () => this.S.lui.heartPos();
    this.fil = new Filament(this.S, o, { c: OR, width: 0.8 }); this.fil.target = [p.x, p.y]; this.S.fils.push(this.fil);
    this.S.progress();
  }
  move(p) {
    if (!this.fil) return;
    this.fil.target = [p.x, p.y];
    for (const s of this.stars) {
      if (this.chain.includes(s) || dist(this.fil.tip[0], this.fil.tip[1], s.x, s.y) > 46) continue;
      const prev = this.chain[this.chain.length - 1];
      this.chain.push(s); s.light();
      if (prev) this.S.W.liens.push({ a: prev, b: s, t: 0 });
      this.S.tone(5 + this.chain.length, 0.11); this.S.haptic(12); this.S.parts.burst(s.x, s.y, 10, { c: CREME, speed: 80, r: 3 });
      this.S.progress();
      // le filament repart de cette étoile
      this.fil.release(); this.fil = new Filament(this.S, () => [s.x, s.y], { c: OR, width: 0.8 }); this.fil.target = [p.x, p.y]; this.S.fils.push(this.fil);
      if (this.chain.length === this.stars.length) { this.fil.release(); this.fil = null; this.done(); return; }
    }
  }
  up() { if (this.fil) { this.fil.release(); this.fil = null; } }
  hint(g, lv) { if (!this.chain.length) hintCoeur(this.S, g, 1); }
  chemin() {
    if (this.fil) return null;
    const last = this.chain[this.chain.length - 1], from = last ? [last.x, last.y] : this.S.lui.heartPos();
    return [from, ...this.stars.filter((x) => !this.chain.includes(x)).slice(0, 3).map((s) => [s.x, s.y])];
  }
  auto() { let prev = null; for (const s of this.stars) { s.light(); if (prev) this.S.W.liens.push({ a: prev, b: s, t: 0 }); prev = s; } this.done(); }
}

// ---------- RASSEMBLER : cueillir des éclats de lumière avec le filament, puis les poser ----------
export class Rassembler extends Geste {
  start() {
    const [cx, cy] = this.o.centre;
    this.eclats = Array.from({ length: this.o.n || 7 }, (_, i) => ({ x: cx + Math.cos(i * 1.9) * (180 + i * 22), y: cy - 120 - Math.sin(i * 1.3) * 90, ph: i, pris: false }));
    this.fil = null; this.hintAfter = 6;
  }
  down(p) { const [hx, hy] = this.S.lui.heartPos(); if (dist(p.x, p.y, hx, hy) > 130) return; this.fil = new Filament(this.S, () => this.S.lui.heartPos(), { c: OR }); this.fil.target = [p.x, p.y]; this.S.fils.push(this.fil); this.S.progress(); }
  move(p) {
    if (!this.fil) return; this.fil.target = [p.x, p.y];
    for (const e of this.eclats) if (!e.pris && dist(this.fil.tip[0], this.fil.tip[1], e.x, e.y) < 50) { e.pris = true; e.k = this.eclats.filter((x) => x.pris).length; this.S.tone(4 + e.k, 0.09); this.S.haptic(8); this.S.progress(); }
  }
  up() {
    if (!this.fil) return;
    const [cx, cy] = this.o.centre, n = this.eclats.filter((e) => e.pris).length;
    if (n === this.eclats.length && dist(this.fil.tip[0], this.fil.tip[1], cx, cy) < 160) { this.fil.send([cx, cy], () => this.done()); this.fil = null; this.posé = true; }
    else { this.fil.release(); this.fil = null; }
  }
  update(dt) {
    const t = this.S.t;
    this.eclats.forEach((e, i) => {
      if (e.pris) {
        const tgt = this.fil ? this.fil.at(1 - e.k * 0.08) : this.posé ? this.o.centre : this.S.lui.heartPos();
        e.x = damp(e.x, tgt[0] + Math.cos(t * 3 + i) * 10, 8, dt); e.y = damp(e.y, tgt[1] + Math.sin(t * 3 + i) * 10, 8, dt);
      } else { e.x += Math.cos(t * 0.6 + e.ph) * 12 * dt; e.y += Math.sin(t * 0.8 + e.ph * 2) * 10 * dt; }
    });
  }
  draw(g) { g.globalCompositeOperation = 'lighter'; for (const e of this.eclats) { glow(g, e.x, e.y, 32, OR, 0.5); glow(g, e.x, e.y, 7, CREME, 0.95); } g.globalCompositeOperation = 'source-over'; }
  hint(g, lv) { hintCoeur(this.S, g, 1); }
  chemin() {
    if (this.fil) return null;
    const pts = [this.S.lui.heartPos()], rest = this.eclats.filter((e) => !e.pris);
    while (rest.length) { const [px, py] = pts[pts.length - 1]; rest.sort((a, b) => dist(px, py, a.x, a.y) - dist(px, py, b.x, b.y)); const e = rest.shift(); pts.push([e.x, e.y]); }
    pts.push(this.o.centre); return pts;
  }
  auto() { this.eclats.forEach((e) => (e.pris = true)); this.done(); }
}

// ---------- NOUER : tracer une boucle autour d'un point ----------
export class Nouer extends Geste {
  start() { this.acc = 0; this.last = null; this.trail = []; this.hintAfter = 6; }
  down(p) { this.last = Math.atan2(p.y - this.o.centre[1], p.x - this.o.centre[0]); this.trail = [[p.x, p.y]]; }
  move(p) {
    if (this.last === null) return;
    const [cx, cy] = this.o.centre, a = Math.atan2(p.y - cy, p.x - cx);
    let d = a - this.last; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    if (dist(p.x, p.y, cx, cy) < 240) { this.acc += Math.abs(d); if (Math.floor(this.acc / 0.8) !== Math.floor((this.acc - Math.abs(d)) / 0.8)) { this.S.tone(4 + Math.floor(this.acc / 0.8), 0.06); this.S.haptic(4); } }
    this.last = a; this.trail.push([p.x, p.y]); if (this.trail.length > 60) this.trail.shift();
    this.o.onP && this.o.onP(clamp(this.acc / (TAU * 0.9)));
    this.S.progress();
    if (this.acc > TAU * 0.9) this.done();
  }
  up() { this.last = null; }
  draw(g) {
    if (this.trail.length < 2) return;
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(OR, 0.5); g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); this.trail.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.globalCompositeOperation = 'source-over';
  }
  hint(g, lv) {
    const [cx, cy] = this.o.centre, a = this.S.t * 2.2;
    g.globalCompositeOperation = 'lighter'; glow(g, cx + Math.cos(a) * 110, cy + Math.sin(a) * 70, 20, CREME, 0.5); g.globalCompositeOperation = 'source-over';
  }
  chemin() { if (this.last !== null) return null; const [cx, cy] = this.o.centre; return Array.from({ length: 33 }, (_, i) => { const a = -Math.PI / 2 + (i / 32) * TAU; return [cx + Math.cos(a) * 130, cy + Math.sin(a) * 85]; }); }
  auto() { this.o.onP && this.o.onP(1); this.done(); }
}

// ---------- VOYAGER : glisser le long de l'horizon pour découvrir de nouveaux paysages ----------
export class Voyager extends Geste {
  start() { this.drag = false; this.dist = 0; this.hintAfter = 6; }
  down(p) { this.drag = true; this.px = p.sx; }
  move(p) {
    if (!this.drag) return;
    const dx = (this.px - p.sx) / this.S.core.k; this.px = p.sx;
    if (dx <= 0) return;
    this.dist += dx; const C = this.S.core; C.camT.x += dx; C.cam.x += dx * 0.5;
    this.o.onMove && this.o.onMove(this.dist); this.S.progress();
    if (Math.random() < 0.2) this.S.tone(4 + Math.floor((this.dist / 160) % 8), 0.05);
  }
  up() { this.drag = false; }
  update() { if (this.dist >= this.o.longueur) this.done(); }
  hint(g, lv) { const C = this.S.core, v = C.view(), u = (this.S.t * 0.5) % 1, x = lerp(v.x1 - v.w * 0.2, v.x0 + v.w * 0.35, ease(u)); g.globalCompositeOperation = 'lighter'; glow(g, x, 600, 26, CREME, 0.5 * Math.sin(Math.PI * u)); g.globalCompositeOperation = 'source-over'; }
  chemin() { if (this.drag) return null; const v = this.S.core.view(), y = v.y0 + v.h * 0.62; return [[v.x1 - v.w * 0.15, y], [v.x0 + v.w * 0.3, y]]; }
  auto() { const step = () => { if (this.S.inter !== this) return; this.dist += 120; this.S.core.camT.x += 120; this.o.onMove && this.o.onMove(this.dist); setTimeout(step, 120); }; step(); }
}

// ---------- CADRER : tracer un cadre autour d'eux, relâcher pour garder le souvenir ----------
export class Cadrer extends Geste {
  start() { this.a = null; this.b = null; this.hintAfter = 6; }
  down(p) { this.a = [p.x, p.y]; this.b = [p.x, p.y]; this.S.tone(3, 0.05); }
  move(p) { if (this.a) { this.b = [p.x, p.y]; this.S.progress(); } }
  rect() { return this.a ? { x0: Math.min(this.a[0], this.b[0]), y0: Math.min(this.a[1], this.b[1]), x1: Math.max(this.a[0], this.b[0]), y1: Math.max(this.a[1], this.b[1]) } : null; }
  ok(r) { return r && this.o.sujets.every((c) => { const [x, y] = c.heartPos(); return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1; }); }
  up() { const r = this.rect(); this.a = null; if (this.ok(r)) this.done(r); else if (r) this.S.tone(2, 0.04); }
  draw(g) {
    const r = this.rect(); if (!r) return;
    const ok = this.ok(r), L = Math.min(40, (r.x1 - r.x0) * 0.25);
    g.strokeStyle = rgba(ok ? OR : CREME, ok ? 0.95 : 0.6); g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath();
    for (const [x, y, sx, sy] of [[r.x0, r.y0, 1, 1], [r.x1, r.y0, -1, 1], [r.x0, r.y1, 1, -1], [r.x1, r.y1, -1, -1]]) { g.moveTo(x + sx * L, y); g.lineTo(x, y); g.lineTo(x, y + sy * L); }
    g.stroke();
    if (ok) { g.globalCompositeOperation = 'lighter'; g.fillStyle = rgba(OR, 0.06); g.fillRect(r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0); g.globalCompositeOperation = 'source-over'; }
  }
  hint(g, lv) {
    const xs = this.o.sujets.map((c) => c.x), x0 = Math.min(...xs) - 120, x1 = Math.max(...xs) + 120, y0 = this.o.sujets[0].y - 240, y1 = this.o.sujets[0].y + 20;
    const u = ease((this.S.t * 0.5) % 1);
    g.strokeStyle = rgba(CREME, 0.35 * Math.sin(Math.PI * u)); g.lineWidth = 2; g.setLineDash([8, 10]);
    g.strokeRect(x0, y0, (x1 - x0) * u, (y1 - y0) * u); g.setLineDash([]);
  }
  chemin() { if (this.a) return null; const xs = this.o.sujets.map((c) => c.x), y = this.o.sujets[0].y; return [[Math.min(...xs) - 120, y - 250], [Math.max(...xs) + 120, y + 25]]; }
  auto() { const xs = this.o.sujets.map((c) => c.x); this.done({ x0: Math.min(...xs) - 140, x1: Math.max(...xs) + 140, y0: this.o.sujets[0].y - 260, y1: this.o.sujets[0].y + 30 }); }
}

// ---------- RAPPROCHER LES LUMIÈRES : deux lumières qu'on glisse l'une vers l'autre ----------
// mode 'unir' : elles s'attirent et s'accordent ; mode 'rompre' : elles se repoussent, et il faut les séparer.
export class Lumieres extends Geste {
  start() {
    const o = this.o;
    this.A = { x: o.a[0], y: o.a[1], vx: 0, vy: 0, c: o.ca || OR, ph: 0, per: 1.2, drag: null };
    this.B = { x: o.b[0], y: o.b[1], vx: 0, vy: 0, c: o.cb || hex('#FFD3A6'), ph: 0.4, per: 0.92, drag: null };
    this.d0 = dist(this.A.x, this.A.y, this.B.x, this.B.y); this.sep = 0; this.unis = 0; this.tries = 0; this.hintAfter = 6; this.lastVib = 0; this.stage = 1;
  }
  pick(p) { const da = dist(p.x, p.y, this.A.x, this.A.y), db = dist(p.x, p.y, this.B.x, this.B.y); const m = Math.min(da, db); if (m > 160) return null; return da < db ? this.A : this.B; }
  down(p) { const l = this.pick(p); if (!l) return; l.drag = p.id; l.ox = l.x - p.x; l.oy = l.y - p.y; l.tx = l.x; l.ty = l.y; this.tries++; this.S.haptic(6); this.S.progress(); }
  move(p) { for (const l of [this.A, this.B]) if (l.drag === p.id) { l.tx = p.x + l.ox; l.ty = p.y + l.oy; } }
  up(p) { for (const l of [this.A, this.B]) if (l.drag === p.id) { l.drag = null; if (this.o.mode === 'rompre' && this.sep < 0.3) this.versSeparer(); } }
  versSeparer() { if (this.stage === 2) return; this.stage = 2; this.progressed = false; this.t0 = this.S.t; this.S.consigne(this.o.consigne2 || 'Elles ne peuvent plus s’unir. Éloigne-les l’une de l’autre.'); }
  update(dt) {
    const S = this.S, A = this.A, B = this.B, o = this.o;
    const d = dist(A.x, A.y, B.x, B.y), dx = (B.x - A.x) / (d || 1), dy = (B.y - A.y) / (d || 1);
    const single = (A.drag != null) !== (B.drag != null);
    for (const [l, other, sgn] of [[A, B, 1], [B, A, -1]]) {
      if (l.drag != null) { l.x = damp(l.x, l.tx, 14, dt); l.y = damp(l.y, l.ty, 14, dt); continue; }
      let fx = 0, fy = 0;
      if (o.mode === 'unir') { const k = d < 260 ? (260 - d) * 2.2 : 0; fx += dx * k * sgn; fy += dy * k * sgn; }
      if (o.mode === 'rompre') {
        // elles se repoussent dès qu'on les rapproche…
        if (d < this.d0 * 0.95) { const k = (this.d0 - d) * 6; fx -= dx * k * sgn; fy -= dy * k * sgn; }
        // …et quand on en éloigne une, l'autre s'en va aussi, de l'autre côté
        const dr = other.drag != null ? other : null;
        if (dr && single) { const away = d - this.d0; if (away > 0) { fx -= dx * away * 1.6 * sgn; fy -= dy * away * 0.4 * sgn; } }
      }
      // retour doux vers la place d'origine (verticalement)
      fy += ((sgn > 0 ? o.a[1] : o.b[1]) - l.y) * 2;
      l.vx = (l.vx + fx * dt) * Math.exp(-3 * dt); l.vy = (l.vy + fy * dt) * Math.exp(-3 * dt);
      const vm = Math.hypot(l.vx, l.vy); if (vm > 1400) { l.vx *= 1400 / vm; l.vy *= 1400 / vm; }
      l.x += l.vx * dt; l.y += l.vy * dt;
      if (!Number.isFinite(l.x) || !Number.isFinite(l.y)) { l.x = sgn > 0 ? o.a[0] : o.b[0]; l.y = sgn > 0 ? o.a[1] : o.b[1]; l.vx = l.vy = 0; }
    }
    // battements : ils s'accordent en se rapprochant (unir), se désaccordent en s'éloignant (rompre)
    const close = clamp(1 - (d - 60) / 300);
    if (o.mode === 'unir') { B.per = lerp(0.92, A.per, close); this.unis = damp(this.unis, close > 0.85 ? 1 : 0, 1.5, dt); if (close > 0.5) B.ph = lerp(B.ph, A.ph, dt * close * 2); }
    else { this.sep = clamp((d - this.d0) / (o.distance || 700)); B.per = 0.92 + this.sep * 0.5; }
    A.ph += dt / A.per; B.ph += dt / B.per;
    o.onP && o.onP(o.mode === 'unir' ? this.unis : this.sep, d);
    if (o.mode === 'rompre' && this.sep > 0.05) {
      if (Math.random() < dt * 20 * this.sep) for (const l of [A, B]) S.parts.add(l.x + (Math.random() - 0.5) * 30, l.y, { vx: (Math.random() - 0.5) * 20, vy: 20 + Math.random() * 30, grav: 25, life: 2, r: 3, c: l.c, a: 0.6 * (1 - this.sep) + 0.1 });
      if (this.sep > this.lastVib + 0.2) { this.lastVib += 0.2; S.haptic(4); }
    }
    if (o.mode === 'unir' && this.unis > 0.95) this.done();
    if (o.mode === 'rompre' && this.sep >= 1) { S.haptic(30); this.done(); }
    if (o.mode === 'rompre' && this.stage === 1 && S.t - this.t0 > 12) this.versSeparer();
  }
  draw(g) {
    const t = this.S.t;
    g.globalCompositeOperation = 'lighter';
    for (const l of [this.A, this.B]) {
      const p = beat(l.ph), fade = this.o.mode === 'rompre' ? 1 - this.sep * 0.7 : 1;
      glow(g, l.x, l.y, 180 * (1 + p * 0.15), l.c, 0.18 * fade); glow(g, l.x, l.y, 60 * (1 + p * 0.3), l.c, 0.5 * fade); glow(g, l.x, l.y, 14 * (1 + p * 0.4), [255, 255, 245], fade);
    }
    // entre elles, un lien de lumière (unir) ou un fil qui se déchire (rompre)
    const d = dist(this.A.x, this.A.y, this.B.x, this.B.y);
    if (this.o.mode === 'unir' && d < 420) { const k = 1 - d / 420; g.strokeStyle = rgba(CREME, 0.4 * k); g.lineWidth = 3 + 6 * k; g.beginPath(); g.moveTo(this.A.x, this.A.y); g.quadraticCurveTo((this.A.x + this.B.x) / 2, (this.A.y + this.B.y) / 2 - 40, this.B.x, this.B.y); g.stroke(); }
    if (this.o.mode === 'rompre' && this.sep < 0.6) { const k = 1 - this.sep / 0.6; g.setLineDash([6, 14 + this.sep * 60]); g.strokeStyle = rgba(CREME, 0.3 * k); g.lineWidth = 2; g.beginPath(); g.moveTo(this.A.x, this.A.y); g.lineTo(this.B.x, this.B.y); g.stroke(); g.setLineDash([]); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  hint(g, lv) {
    // rompre : aucune aide avant longtemps, et jamais la solution d'emblée — seulement une respiration
    const l = this.A, u = (this.S.t * 0.4) % 1;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3 * (1 - u); g.strokeStyle = rgba(CREME); g.lineWidth = 2;
    g.beginPath(); g.arc(l.x, l.y, 30 + 80 * u, 0, TAU); g.stroke();
    if (this.o.mode === 'rompre' && lv > 1) { glow(g, l.x - 60 - 100 * ease(u), l.y, 18, CREME, 0.3 * Math.sin(Math.PI * u)); glow(g, this.B.x + 60 + 100 * ease(u), this.B.y, 18, CREME, 0.3 * Math.sin(Math.PI * u)); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  chemin() {
    if (this.A.drag != null || this.B.drag != null) return null;
    if (this.o.mode === 'unir') return [[this.A.x, this.A.y], [this.B.x - 40, this.B.y]];
    if (this.stage === 2) return [[this.A.x, this.A.y], [this.A.x - 380, this.A.y]];
    return [[this.A.x, this.A.y], [this.B.x - 50, this.B.y]];
  }
  auto() { if (this.o.mode === 'unir') { this.B.x = this.A.x + 60; this.unis = 1; this.done(); } else { this.sep = 1; this.o.onP && this.o.onP(1); this.done(); } }
}

// ---------- LÂCHER PRISE : les lumières de sa vie à elle ; plus on y touche, plus c'est le chaos ----------
export class Lacher extends Geste {
  start() {
    this.l = Array.from({ length: 7 }, (_, i) => this.nouvelle(i)); this.chaos = 0; this.calm = 0; this.touched = 0; this.noHint = false; this.hintAfter = 14;
  }
  nouvelle(i) { const cs = [hex('#9fd3c7'), hex('#f2d39b'), hex('#c9c0ff'), hex('#ffb3a1'), hex('#ffffff')]; return { a: Math.random() * TAU, r: 70 + Math.random() * 90, sp: 0.4 + Math.random() * 0.5, c: cs[i % cs.length], y: Math.random() * 60, j: 0 }; }
  get centre() { return this.S.elle.heartPos(); }
  down(p) { this.touch(p); }
  move(p) { this.touch(p); }
  touch(p) {
    const [cx, cy] = this.centre;
    for (const l of this.l) {
      const x = cx + Math.cos(l.a) * l.r, y = cy - 20 + Math.sin(l.a) * l.r * 0.5 - l.y;
      if (dist(p.x, p.y, x, y) < 50 && this.l.length < 60) {
        this.touched++; this.chaos = Math.min(1, this.chaos + 0.12);
        l.j = 1; this.l.push(this.nouvelle(this.l.length), this.nouvelle(this.l.length + 1));
        this.S.tone(Math.random() * 14, 0.05); this.S.haptic(5); this.S.parts.burst(x, y, 4, { c: l.c, speed: 140, r: 3 });
        this.S.elle.tx += (Math.random() - 0.3) * 30;
        break;
      }
    }
    this.calm = 0;
  }
  update(dt) {
    const S = this.S, holding = S.core.holding;
    if (!holding) { this.calm += dt; this.chaos = Math.max(0, this.chaos - dt * 0.12); }
    for (const l of this.l) { l.a += dt * l.sp * (1 + this.chaos * 3); l.r += Math.sin(S.t * 3 + l.a) * this.chaos * 40 * dt; l.j = Math.max(0, l.j - dt * 2); }
    if (!holding && this.calm > 1.5 && this.l.length > 7) this.l.splice(7 + Math.floor(Math.random() * (this.l.length - 7)), 1);
    this.o.onP && this.o.onP(this.chaos, this.calm);
    // la consigne évolue : retenir… s'affoler… et si l'on ne touchait plus à rien ?
    const since = S.t - this.t0;
    if (this.etape === undefined) this.etape = 0;
    if (this.etape === 0 && this.chaos > 0.45) { this.etape = 1; this.tE = S.t; S.consigne('Plus il les retient, plus elles s’affolent…'); }
    if (this.etape === 1 && S.t - this.tE > 5) { this.etape = 2; S.consigne('Et s’il ne touchait plus à rien ?'); }
    if (this.etape === 0 && since > 16 && this.touched > 0) { this.etape = 2; S.consigne('Et s’il ne touchait plus à rien ?'); }
    if (this.etape >= 1 && this.etape < 3 && !holding && this.calm > 2) { this.etape = 3; S.consigne('Laisse-les vivre. Juste un instant.'); }
    if (this.touched > 0 && this.calm > 5 && this.chaos < 0.15) this.done('lache');
    if (this.touched === 0 && this.calm > 11) this.done('jamais');
  }
  draw(g) {
    const [cx, cy] = this.centre, t = this.S.t;
    g.globalCompositeOperation = 'lighter';
    for (const l of this.l) {
      const sh = this.chaos * 30 * Math.sin(t * 17 + l.a * 5);
      const x = cx + Math.cos(l.a) * l.r + sh, y = cy - 20 + Math.sin(l.a) * l.r * 0.5 - l.y;
      glow(g, x, y, 26 + l.j * 30, l.c, 0.4 + 0.3 * this.chaos); glow(g, x, y, 5, [255, 255, 250], 0.9);
    }
    g.globalCompositeOperation = 'source-over';
  }
  // l'aide : seulement les mains de lui qui retombent doucement, et une respiration
  hint(g, lv) { this.S.lui.set({ pose: 'repos' }); if (lv > 1 && Math.random() < 0.01) this.S.son && this.S.son.sfx && this.S.son.sfx.breath(0.04); }
  auto() { this.touched = 1; this.calm = 9; this.chaos = 0; }
}

// ---------- ATTENDRE : on peut toucher son cœur autant qu'on veut ; aucune réponse ne se force ----------
export class Attendre extends Geste {
  start() { this.taps = 0; this.t0 = this.S.t; this.lastTap = this.S.t; this.noHint = true; }
  down(p) {
    const S = this.S, [hx, hy] = S.lui.heartPos();
    if (dist(p.x, p.y, hx, hy) > 160) return;
    this.taps++; this.lastTap = S.t;
    S.lui.pulseNow(0.7); S.tone(4 - Math.min(3, this.taps * 0.3), 0.05); S.haptic(4);
    S.envoie([hx, hy], () => S.elle.heartPos(), { c: ARDOISE, dur: 1.6, stopAt: 0.3 + Math.random() * 0.2, fade: 0.5, arc: -70 });
    this.o.onTap && this.o.onTap(this.taps);
  }
  update() {
    const S = this.S, el = S.t - this.t0, idle = S.t - this.lastTap;
    if ((el > 22 && idle > 5) || (this.taps > 14 && idle > 3) || el > 75) this.done(this.taps);
  }
  auto() { this.t0 -= 100; this.lastTap -= 100; }
}

// ---------- SOUVENIRS : toucher un lieu, le revoir un instant, garder ce qu'il en reste ----------
export class Souvenirs extends Geste {
  start() { this.vus = new Set(); this.libres = []; this.besoin = this.o.besoin || this.o.lieux.length; this.busy = false; this.hintAfter = 7; }
  down(p) {
    const S = this.S;
    // une petite lumière restée là : on la ramène à son cœur
    for (const l of this.libres) if (!l.pris && dist(p.x, p.y, l.x, l.y) < 70) { l.drag = p.id; S.haptic(6); return; }
    if (this.busy) return;
    for (const L of this.o.lieux) if (!this.vus.has(L) && dist(p.x, p.y, L.x, L.y) < (L.r || 110)) { this.joue(L); return; }
  }
  move(p) { for (const l of this.libres) if (l.drag === p.id) { l.x = damp(l.x, p.x, 20, 0.05); l.y = damp(l.y, p.y, 20, 0.05); } }
  up(p) {
    const S = this.S, [hx, hy] = S.lui.heartPos();
    for (const l of this.libres) if (l.drag === p.id) {
      l.drag = null;
      if (dist(l.x, l.y, hx, hy) < 140 || dist(p.x, p.y, l.x, l.y) < 20) this.prend(l);
    }
  }
  prend(l) {
    const S = this.S; l.pris = true;
    S.envoie([l.x, l.y], () => S.lui.heartPos(), { c: l.c, dur: 0.9, arc: -50, onArrive: () => {
      S.lui.coeur({ size: Math.min(1, S.lui.heart.sizeT + 0.11), bright: Math.min(1, S.lui.heart.brightT + 0.1) }); S.lui.pulseNow(1);
      S.say(l.mot, { at: S.lui, who: 'mot-don', dur: 2.6, wait: false }); S.tone(8, 0.09); S.haptic(10);
      this.o.pris && this.o.pris(l);
    } });
    const reste = this.besoin - this.libres.filter((x) => x.pris).length;
    if (reste > 0) S.consigne(reste === 1 ? 'Encore un souvenir. Touche un endroit qui brille.' : 'Touche un autre endroit qui brille.');
    S.progress();
  }
  async joue(L) {
    const S = this.S; this.busy = true; this.vus.add(L); S.progress();
    await S.lui.walkTo(L.x - 80, 120);
    await L.rejoue(S);
    const l = { x: L.x, y: L.y - 60, c: L.c || hex('#FFE6B0'), mot: L.mot, pris: false, drag: null, t: 0 };
    this.libres.push(l); this.busy = false; S.progress();
    S.consigne('Une petite lumière est restée là. Glisse-la jusqu’à son cœur.');
    if (this.libres.length === 1) { this.progressed = false; this.t0 = S.t; }
  }
  update(dt) {
    for (const l of this.libres) { l.t += dt; if (l.drag == null && !l.pris) l.y += Math.sin(this.S.t * 1.5 + l.x) * 6 * dt; }
    if (this.libres.filter((l) => l.pris).length >= this.besoin && !this.busy) this.done();
  }
  draw(g) {
    const t = this.S.t;
    g.globalCompositeOperation = 'lighter';
    for (const L of this.o.lieux) if (!this.vus.has(L)) { const k = 0.5 + 0.5 * Math.sin(t * 1.4 + L.x); glow(g, L.x, L.y, 60, hex('#d8d4e8'), 0.12 + 0.1 * k); }
    for (const l of this.libres) if (!l.pris) { glow(g, l.x, l.y, 40, l.c, 0.5 + 0.2 * Math.sin(t * 3)); glow(g, l.x, l.y, 8, [255, 255, 250], 1); }
    g.globalCompositeOperation = 'source-over';
  }
  hint(g, lv) {
    const l = this.libres.find((x) => !x.pris), L = this.o.lieux.find((x) => !this.vus.has(x));
    const t = this.S.t, u = (t * 0.6) % 1;
    g.globalCompositeOperation = 'lighter';
    if (l) { const [hx, hy] = this.S.lui.heartPos(); glow(g, lerp(l.x, hx, ease(u)), lerp(l.y, hy, ease(u)), 18, CREME, 0.4 * Math.sin(Math.PI * u)); }
    else if (L) { g.globalAlpha = 0.4 * (1 - u); g.strokeStyle = rgba(CREME); g.lineWidth = 2; g.beginPath(); g.arc(L.x, L.y, 30 + 60 * u, 0, TAU); g.stroke(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }
  chemin() {
    const l = this.libres.find((x) => !x.pris && x.drag == null);
    if (l) return [[l.x, l.y], this.S.lui.heartPos()];
    if (this.busy) return null;
    const [hx] = this.S.lui.heartPos(), L = this.o.lieux.filter((x) => !this.vus.has(x)).sort((a, b) => Math.abs(a.x - hx) - Math.abs(b.x - hx))[0];
    return L ? { tap: [L.x, L.y] } : null;
  }
  async auto() { for (const L of this.o.lieux) { if (this.vus.has(L)) continue; await this.joue(L); const l = this.libres[this.libres.length - 1]; this.prend(l); if (this.S.inter !== this) return; } }
}

// ---------- AVANCER : faire marcher le personnage dans sa propre direction ----------
export class Avancer extends Geste {
  start() { this.drag = false; this.hintAfter = 6; this.x0 = this.S.lui.x; }
  down(p) { this.drag = true; this.px = p.x; }
  move(p) { if (!this.drag) return; const dx = p.x - this.px; this.px = p.x; if (dx > 0) { this.S.lui.tx += dx * 1.1; this.S.lui.speed = 120; this.S.progress(); } }
  up() { this.drag = false; }
  update() { this.o.onP && this.o.onP(this.S.lui.x - this.x0); if (this.S.lui.x - this.x0 > this.o.longueur) this.done(); }
  hint(g) { const [x, y] = this.S.lui.heartPos(), u = (this.S.t * 0.6) % 1; g.globalCompositeOperation = 'lighter'; glow(g, x + 40 + 140 * ease(u), y + 40, 22, CREME, 0.45 * Math.sin(Math.PI * u)); g.globalCompositeOperation = 'source-over'; }
  chemin() { if (this.drag) return null; const [x, y] = this.S.lui.heartPos(); return [[x, y + 30], [x + 320, y + 30]]; }
  auto() { this.S.lui.tx = this.x0 + this.o.longueur + 40; }
}
