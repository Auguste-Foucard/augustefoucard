// Le bac à sable : on attrape la créature du doigt, on la soulève, on la lance, elle rebondit partout.
// Gestes (attraper, lancer, tapoter, pichenette, souffle), IA selon l'humeur, le stade, l'heure et la mémoire,
// combos, réactions en chaîne, découvertes et records.
import { THREE } from './engine.js';
import { TAU, clamp, damp, rand, chance, lerp } from './util.js';
import { line } from './story.js';

export class Sandbox {
  constructor(G) {
    this.G = G; this.ptr = null; this.joy = 1; this.fear = 0; this.ai = { state: 'intro', t: 0, goal: 0 }; this.combo = { n: 0, t: -9 }; this.chain = { n: 0, t: -9 };
    this.air = 0; this.lastAct = -9; this.catches = 0; this.dizzy = 0; this.idleT = 0; this.pokes = []; this.sayT = 0; this.heldT = 0; this.now = 0; this.knockT = 20; this.box = { l: -2.6, r: 2.6, top: 8 };
  }
  setup() {
    const G = this.G, P = G.physics, b = G.engine.bounds; const L = Math.max(b.l, -6.6), R = Math.min(b.r, 6.6), T = Math.max(4, b.top);
    P.clearSegs('room'); P.seg(L - 12, 0, R + 12, 0, { kind: 'floor', group: 'room' }); P.seg(L, -1, L, 60, { kind: 'wall', group: 'room' }); P.seg(R, 60, R, -1, { kind: 'wall', group: 'room' }); P.seg(L - 1, T, R + 1, T, { kind: 'ceil', group: 'room' });
    this.box = { l: L, r: R, top: T }; for (const p of G.props.list) if (p.d.static) G.props.placeStatic(p, p.x, p.y); G.machines?.placeAll(); G.days?.place();
  }
  /** Réactions parlées : rares (le corps et le regard parlent d'abord). */
  say(key, force) { const G = this.G; if (!force && (this.now < this.sayT || Math.random() < 0.6)) return; const t = line(key, G.stage); if (!t) return; this.sayT = this.now + 8; G.days.say(t, 2.2); }

  // ---------- Gestes ----------
  down(sx, sy) {
    const G = this.G; const w = G.engine.toWorld(sx, sy); this.ptr = { sx, sy, x: w.x, y: w.y, t0: this.now, path: [[w.x, w.y, this.now]], moved: 0, body: null, stat: null, mach: null };
    const orb = G.props.list.find((p) => p.kind === 'orb' && Math.hypot(p.body.x - w.x, p.body.y - w.y) < 0.6); if (orb) { G.machines.popOrb(orb); this.ptr = null; return; }
    // Mémoire : s'il a souvent été lancé, il sursaute quand le doigt approche
    const b0 = G.cb; if (G.stage >= 2 && G.s.mem.throws > 30 && !b0.held && Math.hypot(b0.x - w.x, b0.y - w.y) < 2.2 && !G.days.asleep) { G.creature.express({ eyeOpen: 1.3, pupil: 0.5, brow: -0.8, cover: 0.6 }, 0.6); G.creature.kick(-4); }
    const b = G.physics.pick(w.x, w.y, 0.55, (o) => !o.ghost);
    if (b) {
      this.ptr.body = b; this.ptr.off = [b.x - w.x, b.y - w.y]; b.held = true; b.holdK = 22; b.tx = b.x; b.ty = b.y; G.haptic('tick'); if (b.prop) { b.prop.idle = 0; b.prop.orbitT = 4; }
      if (b === G.cb) { const wasFlying = !b.ground && b.speed > 5 && this.air > 0.15; G.creature.kick(-6); G.audio.play('touch'); this.heldT = 0;
        if (wasFlying) { this.catches++; G.addPts(3, b.x, b.y + 1, 'Rattrapé'); G.discover('rattrape', 'Rattrapé au vol'); G.days.note('catch'); this.say('catch'); if (this.catches >= 3) G.discover('jongle', 'Jongleur'); }
        G.creature.express(G.stage === 1 ? { happy: 1, smile: 1.2, mouth: 0.4 } : { eyeOpen: 1.3, pupil: 0.55, brow: -0.8, mouth: 0.5, sweat: 1 }, 0.8); this.say('held'); }
      else if (b.prop?.part) G.discover('piece', 'Pièce détachée');
      else if (b.prop) G.days.note('toy', b.prop.id);
      return;
    }
    const m = G.machines.pick(w.x, w.y); if (m) { this.ptr.mach = m; return; }
    const st = G.props.pickStatic(w.x, w.y); if (st) { this.ptr.stat = st; return; }
  }
  move(sx, sy) {
    const p = this.ptr; if (!p) return; const G = this.G; const w = G.engine.toWorld(sx, sy); p.moved += Math.hypot(w.x - p.x, w.y - p.y); p.x = w.x; p.y = w.y; p.path.push([w.x, w.y, this.now]); while (p.path.length > 2 && this.now - p.path[0][2] > 0.09) p.path.shift();
    if (p.body) { p.body.tx = w.x + p.off[0] * 0.5; p.body.ty = Math.max(w.y + p.off[1] * 0.5, p.body.r * 0.5); if (p.moved > 0.3) p.still = this.now; }
    else if (p.stat && p.moved > 0.25) { G.props.placeStatic(p.stat, w.x, w.y); p.stat.sq = 0.3; p.stat.idle = 0; G.dirty = true; }
  }
  fingerV(p) { const a = p.path[0], b = p.path[p.path.length - 1]; const dt = Math.max(0.016, b[2] - a[2]); return [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt]; }
  up() {
    const p = this.ptr; if (!p) return; this.ptr = null; const G = this.G; this.lastAct = this.now; const dur = this.now - p.t0; const [vx, vy] = this.fingerV(p); const quick = dur < 0.25 && p.moved < 0.3;
    if (p.body) {
      const b = p.body; b.held = false;
      if (quick) { this.tapBody(b, p); return; }
      // Main de géant : serré une seconde sans bouger = lancer fusée
      const charged = G.has('main') && b === G.cb && this.now - (p.still ?? p.t0) > 0.9; const pw = charged ? 1.6 : 1;
      b.vx = lerp(b.vx, vx, 0.55) * pw; b.vy = lerp(b.vy, vy, 0.55) * pw; const sp = Math.hypot(b.vx, b.vy); if (sp > b.maxV) { b.vx *= b.maxV / sp; b.vy *= b.maxV / sp; }
      b.av = -b.vx * rand(0.6, 1.4) / Math.max(0.3, b.r) * 0.3; if (b.prop) b.prop.orbitT = 3;
      if (b === G.cb && sp > 7) { this.launched('throw'); G.days.note('throw'); if (charged) { G.discover('fusee', 'Lancer fusée'); G.audio.play('super'); } } else if (b === G.cb) { G.creature.kick(5); this.flying = 'drop'; }
      if (sp > 7) G.audio.play('throw');
      return;
    }
    if (p.mach) { if (p.moved < 0.3) G.machines.tap(p.mach); return; }
    if (p.stat) { if (p.moved < 0.3) G.props.tap(p.stat); else G.save(); return; }
    const speed = Math.hypot(vx, vy); const b = G.cb;
    if (p.moved > 0.5 && speed > 7 && !b.held) {
      const a = p.path[0]; const ex = p.x - a[0], ey = p.y - a[1]; const L2 = ex * ex + ey * ey || 1; const t = clamp(((b.x - a[0]) * ex + (b.y - a[1]) * ey) / L2); const d = Math.hypot(a[0] + ex * t - b.x, a[1] + ey * t - b.y);
      if (d < b.r + 0.35) { const k = Math.min(1.4, speed / 18); b.vx += vx * 0.5 * k; b.vy += vy * 0.5 * k + 3; b.av += -vx * 0.6; G.creature.impact(b.x - Math.sign(vx) * b.r, b.y, 0.4, Math.sign(vx), 0, speed * 0.8); G.hitFX(b.x, b.y, -Math.sign(vx), 0, speed * 0.7); this.hurt(speed * 0.7); this.launched('slap'); G.discover('pichenette', 'Pichenette'); return; }
    }
    if (quick) this.puff(p.x, p.y);
  }
  tapBody(b, p) {
    const G = this.G; const c = G.creature;
    if (b !== G.cb) { b.vy += 5; b.av += rand(-6, 6); b.prop && (b.prop.sq = 1); G.audio.play('pop'); return; }
    if (G.days.asleep) { G.days.wake(); return; }
    b.vy += 4.5; c.kick(-9); c.impact(p.x, p.y, 0.5, b.x - p.x, b.y - p.y, 6); this.idleT = 0; G.days.note('poke');
    this.pokes.push(this.now); this.pokes = this.pokes.filter((t) => this.now - t < 2.2);
    if (G.stage === 1 || (G.stage === 2 && this.joy > 0.5)) { this.joy = Math.min(1, this.joy + 0.06); c.express({ happy: 1, smile: 1.3, mouth: 0.5, blush: 1 }, 0.9); G.audio.voice('happy', 2); G.engine.particles.burst(c.headWorld(), 3, { shape: 'heart', color: [0xff9fd0, 0xff7aa2], speed: 1.4, up: 1.2, life: 1, size: 0.25, additive: false }); }
    else { this.fear = Math.min(1, this.fear + 0.04); c.express({ eyeOpen: 1.3, pupil: 0.5, brow: -1, mouth: 0.4, sweat: 1 }, 0.8); G.audio.play('touch'); }
    G.addPts(1); this.say('poke');
    if (this.pokes.length >= 5) { this.pokes = []; G.discover('chatouille', G.stage === 1 ? 'Chatouilles' : 'Il tremble'); if (G.stage <= 2) { G.audio.giggle(0, 0.1); c.express({ happy: 1, smile: 1.6, mouth: 0.9, blush: 1.2, tears: 0.4 }, 1.6); } }
    G.haptic('soft');
  }
  puff(x, y) {
    const G = this.G; let hit = 0; for (const b of G.physics.bodies) { if (b.held) continue; const dx = b.x - x, dy = b.y - y; const d = Math.hypot(dx, dy); if (d < 1.8 && d > 0.01) { const f = 7 * (1 - d / 1.8); b.vx += (dx / d) * f; b.vy += (dy / d) * f + 1.5; hit++; if (b === G.cb) { G.creature.kick(4); this.idleT = 0; this.flying = 'puff'; if (G.days.asleep) G.days.wake(); } } }
    G.engine.particles.burst(new THREE.Vector3(x, y, 0.2), 1, { shape: 'ring', color: 0xffffff, speed: 0, life: 0.4, size: 0.5, grow: 3, alpha: 0.6 });
    G.audio.play(hit ? 'whoosh' : 'tap'); G.haptic('tick');
  }
  launched(kind) { const G = this.G; this.flying = kind; this.lastAct = this.now; this.idleT = 0; G.discover('lancer', 'Premier vol'); const st = G.stage; G.creature.express(st === 1 ? { happy: 1, smile: 1.4, mouth: 1, blush: 1 } : st <= 4 ? { eyeOpen: 1.35, pupil: 0.45, brow: -1, mouth: 0.9, tears: 0.8 } : { eyeOpen: 1.2, mouth: 0.5 }, 1.2); if (st === 1) G.audio.voice('happy', 2); else if (st <= 4) G.audio.voice('scared', 1); this.say('thrown'); }
  hurt(s) {
    const G = this.G; const k = clamp((s - 6) / 22); if (k <= 0) return; const st = G.stage;
    this.fear = Math.min(1, this.fear + k * (st === 1 ? 0.18 : 0.4)); this.joy = Math.max(0, this.joy - k * (st === 1 ? 0.1 : 0.35));
    if (k > 0.55) this.dizzy = 0.8 + k * 1.2;
    G.addTrauma((s - 6) * 0.12 * (G.fx.geant > 0 ? 2 : 1)); G.days.note('hit');
  }

  // ---------- Chocs ----------
  onImpact(a, b, s, px, py, nx, ny, seg) {
    const G = this.G, cb = G.cb; const now = this.now;
    if (seg?.kind === 'tramp') { seg.prop.pad = 1; seg.prop.idle = 0; G.audio.play('boing'); if (a === cb) { G.discover('trampo', 'Super rebond'); if (G.fx.rebond > 0) G.combine('super_ressort'); this.launched('tramp'); } return; }
    const withC = a === cb || b === cb; const other = a === cb ? b : a;
    if (withC && other?.prop?.kind === 'frag' && s > 3) { const fr = other.prop; G.addTrauma(3); G.addPts(3, cb.x, cb.y + 1, 'Éclat magique'); G.engine.particles.burst(new THREE.Vector3(px, py, 0.3), 10, { shape: 'sparkle', color: fr.rainbow ? [0xff9fd0, 0xffd36b, 0x9fe39a, 0x7fd8ff] : 0xc9a8ff, speed: 3, life: 0.6, size: 0.22 }); G.audio.play('crystal'); if (fr.boom) { G.props.remove(fr); G.engine.flash(0xc9a8ff, 0.15); } G.discover('eclat_lance', 'Éclat sur lui'); }
    if (!seg && s > 4 && now - this.lastAct < 3.5) { if (now - this.chain.t < 1.3) this.chain.n++; else this.chain.n = 1; this.chain.t = now; if (G.has('combo') && withC) this.combo.t = now; if (this.chain.n >= 3) { G.addPts(this.chain.n * 3, px, py + 0.6, this.chain.n >= 4 ? `Réaction en chaîne ×${this.chain.n}` : null); G.audio.play('chain', { n: this.chain.n }); if (this.chain.n === 3) G.discover('chaine', 'Réaction en chaîne'); } }
    if (other?.prop) other.prop.idle = 0;
    if (!withC) { if (s > 3) { G.audio.play('bounce', { f: 180 + rand(160) + (a.kind === 'balle' ? 200 : 0) }); if (s > 12) G.engine.shake(2); } return; }
    let cx, cy, ix, iy; if (seg) { cx = cb.x - nx * cb.r; cy = cb.y - ny * cb.r; ix = nx; iy = ny; } else if (a === cb) { cx = cb.x + nx * cb.r; cy = cb.y + ny * cb.r; ix = -nx; iy = -ny; } else { cx = cb.x - nx * cb.r; cy = cb.y - ny * cb.r; ix = nx; iy = ny; }
    G.creature.impact(cx, cy, 0.45, ix, iy, s);
    if (s < 4.5 || !this.flying) { if (s > 2.5) G.audio.play('bounce', { f: 140 + rand(40) }); return; }
    const surf = seg?.kind || 'body'; G.hitFX(cx, cy, -ix, -iy, s, { surface: surf });
    if (cb.held) return;
    const win = G.has('combo') ? 3 : 1.5; if (s > 6) { if (now - this.combo.t < win) this.combo.n++; else this.combo.n = 1; this.combo.t = now; }
    const mult = Math.min(5, 1 + (Math.max(1, this.combo.n) - 1) * 0.5);
    const pts = Math.min(15, Math.round(Math.max(0, s - 6) * 0.3 * mult * (G.fx.geant > 0 ? 2 : 1))); if (pts > 0) G.addPts(pts, cx, cy + 0.4, null);
    if (this.combo.n >= 3) G.ui.combo(this.combo.n, mult);
    if (this.combo.n >= 2) G.days.note('combo', this.combo.n);
    if (this.combo.n >= 5) G.discover('combo5', 'Combo ×5');
    G.record('impact', Math.round(s * 3.6), (v) => `Choc record : ${v} km/h`);
    if (surf === 'wall' && s > 12) G.discover('mur', 'Contre le mur');
    if (surf === 'ceil') G.discover('plafond', 'Jusqu\'au plafond');
    this.hurt(s); if (s > 12) G.audio.voice(G.stage === 1 ? 'surprised' : 'hurt', 1);
  }

  // ---------- Boucle ----------
  update(dt, t) {
    const G = this.G, b = G.cb, c = G.creature; this.now = t; const st = G.stage;
    if (!b.ground && !b.held) { this.air += dt; if (b.speed > 14) G.trail(b, b.speed); }
    else { if (this.air > 1.1 && this.flying) { const a = Math.round(this.air * 10) / 10; G.addPts(Math.round(a * 4), b.x, b.y + 1, a >= 1.8 ? `Vol plané ${String(a).replace('.', ',')} s` : null); if (a >= 2) G.discover('vol2', 'Vol plané'); G.days.note('air', a); G.record('air', a, (v) => `Record de vol : ${String(v).replace('.', ',')} s`); } if (b.ground && b.speed < 2) { this.catches = 0; this.flying = null; } this.air = 0; }
    if (t - this.combo.t > (G.has('combo') ? 3 : 1.5)) { if (this.combo.n >= 3) G.record('combo', this.combo.n, (v) => `Record de combo : ×${v}`); this.combo.n = 0; }
    for (const p of G.props.list) if (p.kind === 'potion' && !p.used && Math.hypot(p.body.x - b.x, p.body.y - b.y) < p.body.r + b.r + 0.05) { p.used = true; G.applyPotion(p); }
    // Humeur de fond : stade + mémoire (confiance, nuits blanches). Elle ne revient jamais à zéro.
    const mem = G.s.mem; const trust = clamp(0.5 + mem.pokes * 0.003 + mem.sleeps * 0.04 - mem.hits * 0.0015 - mem.deprived * 0.08, 0, 1);
    const baseFear = clamp([0, 0.25, 0.45, 0.6, 0.6, 0.4][st - 1] + mem.debt * 0.08 + (1 - trust) * 0.15), baseJoy = clamp([0.85, 0.4, 0.2, 0.1, 0.05, 0.1][st - 1] * (0.6 + trust * 0.6));
    this.fear = damp(this.fear, baseFear, 0.25, dt); this.joy = damp(this.joy, baseJoy, 0.15, dt);
    const tg = c.target; const f = this.fear, j = this.joy; Object.assign(tg, { happy: j > 0.6 && f < 0.3 ? 1 : 0, smile: j * 1.1 - f * 0.4, eyeOpen: 1 + f * 0.2, pupil: 1 - f * 0.25, brow: -f * 0.6, blush: 0.3 + j * 0.6, sweat: f > 0.7 ? 1 : 0, tears: st >= 2 && f > 0.6 ? (f - 0.6) * 1.5 : 0, mouth: 0, cat: j > 0.5 ? 1 : 0 });
    c.shiver = f > 0.7 && !b.held ? (f - 0.7) * 2 : 0;
    if (!this.lookHold || t > this.lookHold) { const look = this.ptr ? [clamp((this.ptr.x - b.x) / 3, -1, 1), clamp((this.ptr.y - b.y - 1) / 3, -1, 1)] : [Math.sin(t * 0.3) * 0.2, 0]; c.lookAt.set(f > 0.7 && this.ptr ? -look[0] : look[0], look[1]); }
    if (b.held) { this.heldT += dt; b.walk = 0; c.sitT = 0; if (st >= 6 && this.heldT > 1.4) { G.discover('essorage', 'Essorage'); if (Math.random() < dt * 10) G.engine.particles.burst(new THREE.Vector3(b.x, b.y - b.r, 0.2), 1, { shape: 'dot', color: 0xe0b8f0, speed: 0.4, g: 9, life: 0.8, size: 0.12, additive: false }); } return; }
    this.idleT += dt; this.ai.t -= dt;
    if (!b.ground) { b.walk = 0; return; }
    if (b.groundT > 0.2 && b.speed < 2.5) { b.av = 0; const q = Math.round(b.angle / TAU) * TAU; b.angle = damp(b.angle, q, 6, dt); }
    if (this.dizzy > 0) { this.dizzy -= dt; b.walk = 0; c.express({ eyeOpen: 0.6, squint: 0.4, mouth: 0.3 }, 0.2); if (Math.random() < dt * 5) G.engine.particles.burst(c.headWorld().add(new THREE.Vector3(Math.cos(t * 6) * 0.5, 0.3, Math.sin(t * 6) * 0.3)), 1, { shape: 'star', color: 0xffe066, speed: 0.2, life: 0.5, size: 0.2, additive: false }); return; }
    if (G.days.asleep || G.machines.list.some((m) => m.busy > 0)) { b.walk = 0; return; }
    if (G.days.walkTo != null) { const dx = G.days.walkTo - b.x; b.walk = Math.abs(dx) > 0.2 ? Math.sign(dx) * 1.1 * (st === 4 ? 0 : 1) : 0; if (st === 4 && Math.abs(dx) > 0.2 && b.groundT > 0.5) { b.vy = 3.6; b.vx = Math.sign(dx) * 1.8; } if (Math.abs(dx) <= 0.2) { b.walk = 0; if (!G.days.script) G.days.walkTo = null; } return; }
    this.brain(dt, t);
  }
  /** IA : chercher le contact, hésiter, fuir le doigt, se cacher, jouer, regarder la fenêtre, ramper, palpiter. */
  brain(dt, t) {
    const G = this.G, b = G.cb, c = G.creature, ai = this.ai, st = G.stage, box = this.box; const f = this.fear, j = this.joy; const h = G.days.hour;
    const pace = (h < 11 ? 1.15 : h >= 19 ? 0.7 : 1) * (1 - G.s.mem.debt * 0.12);
    if (st >= 6) { b.walk = 0; if (ai.t <= 0) { ai.t = rand(3.5, 7); const toward = this.ptr ? Math.sign(this.ptr.x - b.x) : rand(-1, 1); b.vy = rand(1.5, 3); b.vx = toward * rand(0.5, 1.5); c.kick(-8); G.audio.play('squish', { k: 0.2 }); } return; }
    if (ai.state === 'intro') return;
    if (ai.t <= 0) {
      ai.t = rand(1.5, 3.2); const p = this.ptr; const r = Math.random(); ai.idle = null;
      if (f > 0.55 && p && Math.abs(p.x - b.x) < 3) { ai.state = 'flee'; ai.goal = p.x < b.x ? box.r - 1 : box.l + 1; }
      else if (f > 0.65) { ai.state = 'hide'; const side = G.s.mem.hide || (b.x < (box.l + box.r) / 2 ? -1 : 1); G.s.mem.hide = side; ai.goal = side < 0 ? box.l + b.r + 0.1 : box.r - b.r - 0.1; ai.t = rand(3, 5); }
      else if (r < 0.18) { ai.state = 'idle'; ai.idle = 'window'; ai.goal = b.x; ai.t = rand(3, 5); }
      else if (r < 0.3) { ai.state = 'idle'; ai.idle = 'stare'; ai.goal = b.x; ai.t = rand(2.5, 4); }
      else if (r < 0.45) { const fav = G.props.list.find((p) => p.body && (p.kind === 'balle' || p.kind === 'cube')); if (fav && st <= 3) { ai.state = 'play'; ai.toy = fav; ai.goal = fav.body.x; } else { ai.state = 'idle'; ai.idle = 'sit'; ai.goal = b.x; ai.t = rand(3, 6); } }
      else if (j > 0.55) { ai.state = 'seek'; ai.goal = p ? p.x : (box.l + box.r) / 2; }
      else { ai.state = 'wander'; ai.goal = rand(box.l + 1, box.r - 1); ai.t = rand(2.5, 5); }
    }
    if (ai.state === 'play' && ai.toy?.body) ai.goal = ai.toy.body.x - Math.sign(ai.toy.body.x - b.x) * (b.r + 0.25);
    const dx = ai.goal - b.x; const far = Math.abs(dx) > 0.25; const dir = Math.sign(dx);
    const speed = [2.2, 1.6, 1.3, 0, 0.6][st - 1] * (ai.state === 'flee' ? 1.8 : 1) * pace;
    if (st === 4) { b.walk = 0; if (far && b.groundT > 0.5) { b.vy = 4; b.vx = dir * 2.2; c.kick(-6); } }
    else if (st === 5) b.walk = far ? dir * speed * (0.6 + 0.4 * Math.sin(t * 5)) : 0;
    else { b.walk = far ? dir * speed : 0; if (st === 3 && far && chance(dt * 0.25)) { b.walk = 0; b.vx = dir * 2; c.kick(6); c.express({ eyeOpen: 1.3, mouth: 0.4 }, 0.7); } } // il trébuche
    c.sitT = ai.idle === 'sit' ? 1 : 0;
    if (ai.idle === 'window') { c.lookAt.set(clamp(-b.x / 3, -1, 1), 0.8); this.lookHold = t + 0.3; }
    if (ai.idle === 'stare') { c.lookAt.set(0, 0); this.lookHold = t + 0.3; c.blinkT = Math.max(c.blinkT, 1); }
    if (ai.state === 'play' && !far && ai.toy?.body && b.groundT > 0.3 && chance(dt * 1.5)) { ai.toy.body.vx += dir * rand(3, 5) || rand(-4, 4); ai.toy.body.vy += 2; c.kick(-5); c.express({ happy: st === 1 ? 1 : 0, smile: 1, mouth: 0.4 }, 0.6); G.days.note('toy', ai.toy.id); }
    if (ai.state === 'hide' && !far) c.express({ eyeOpen: 0.4, brow: -0.8, mouth: 0, tears: st >= 2 ? 0.6 : 0, cover: 1 }, 0.3);
    if (ai.state === 'seek' && !far && st <= 2) {
      if (b.groundT > 0.9 && chance(dt * 1.0 * pace)) { b.vy = 5.5; c.kick(-7); c.express({ happy: 1, smile: 1.3, mouth: 0.6, arm: 1 }, 0.6); G.audio.voice('happy', 1); }
      if (this.idleT > 14 && t > this.knockT) { this.knockT = t + 40; this.knock(); }
    }
    if (h >= 19 && h < 22 && chance(dt * 0.06)) { c.express({ mouth: 1, squint: 0.8, arm: 1 }, 1.4); G.audio.play('yawn'); }
  }
  knock() {
    const G = this.G, E = G.engine; const h = G.creature.headWorld(); E.punchPos.copy(h).add(new THREE.Vector3(0, 0, 3.2)); E.punchLook.copy(h);
    G.tw.run(1.6, (k) => { E.punch = Math.sin(k * Math.PI) * 0.5; }); G.creature.express({ eyeOpen: 1.2, happy: 0, smile: 0.6, mouth: 0.5, arm: 1 }, 1.6);
    for (let i = 0; i < 3; i++) G.tw.at(0.45 + i * 0.22, () => { G.audio.knock(0.2, 1); E.shake(2); G.haptic('tick'); G.creature.kick(-5); });
    G.tw.at(0.4, () => this.say('ask', true));
  }
  intro() {
    const G = this.G, b = G.cb, c = G.creature; this.ai.state = 'intro'; b.x = 0.3; b.y = this.box.top - 1; b.vx = 0; b.vy = -2;
    c.express({ eyeOpen: 1.3, mouth: 0.6, brow: 0.2 }, 1.2);
    G.tw.at(1.4, () => { c.express({ happy: 1, smile: 1.4, mouth: 0.6, blush: 1.2, arm: 1 }, 1.6); G.audio.voice('happy', 3); G.engine.particles.burst(c.headWorld(), 6, { shape: 'heart', color: [0xff9fd0, 0xff7aa2, 0xffd36b], speed: 1.8, up: 1.3, life: 1.3, size: 0.3, additive: false }); this.say('hello', true); });
    G.tw.at(2.2, () => { b.vy = 6; c.kick(-8); });
    G.tw.at(3.4, () => { this.ai.state = 'seek'; this.ai.t = 0; if (!G.s.disc.lancer) G.ui.hint('Attrape-le du doigt, soulève-le, lance-le.', 'hand'); });
  }
}
