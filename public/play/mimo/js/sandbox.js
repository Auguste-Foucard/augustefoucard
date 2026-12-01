// Gestes et comportement de Mimo, dans toutes les pièces : attraper, lancer, tapoter, souffle, rattraper au vol ;
// jeu de la balle (il va la chercher et te la rapporte) ; IA selon sa confiance, l'heure et la pièce.
import { THREE } from './engine.js';
import { TAU, clamp, damp, rand, chance, lerp } from './util.js';
import { line } from './story.js';
import { moodOf } from './data.js';

export class Sandbox {
  constructor(G) {
    this.G = G; this.ptr = null; this.ai = { state: 'intro', t: 0, goal: 0 }; this.combo = { n: 0, t: -9 }; this.air = 0; this.lastAct = -9; this.catches = 0; this.dizzy = 0; this.idleT = 0; this.pokes = []; this.sayT = 0; this.heldT = 0; this.now = 0; this.knockT = 25; this.box = { l: -2.6, r: 2.6, top: 8 }; this.fetch = null;
  }
  setup(ox = 0) {
    const G = this.G, P = G.physics, b = G.engine.bounds; const L = ox + Math.max(b.l, -6.6), R = ox + Math.min(b.r, 6.6), T = Math.max(4, b.top);
    P.clearSegs('room'); P.seg(L - 12, 0, R + 12, 0, { kind: 'floor', group: 'room' }); P.seg(L, -1, L, 60, { kind: 'wall', group: 'room' }); P.seg(R, 60, R, -1, { kind: 'wall', group: 'room' }); P.seg(L - 1, T, R + 1, T, { kind: 'ceil', group: 'room' });
    this.box = { l: L, r: R, top: T, ox }; G.days?.place();
  }
  say(key, force) { const G = this.G; if (!force && (this.now < this.sayT || Math.random() < 0.65)) return; const t = line(key, moodOf(G.s.trust).id); if (!t) return; this.sayT = this.now + 9; G.days.say(t, 2.2); }

  // ---------- Gestes ----------
  down(sx, sy) {
    const G = this.G; const w = G.engine.toWorld(sx, sy); this.ptr = { sx, sy, x: w.x, y: w.y, t0: this.now, path: [[w.x, w.y, this.now]], moved: 0, body: null };
    if (G.room.down?.(w, sx, sy)) { if (this.ptr) this.ptr.room = true; return; }
    const b0 = G.cb; if (moodOf(G.s.trust).id !== 'joueur' && G.s.mem.throws > 20 && !b0.held && !G.days.asleep && Math.hypot(b0.x - w.x, b0.y - w.y) < 2.2) { G.creature.express({ eyeOpen: 1.3, pupil: 0.6, brow: -0.6, cover: 0.5 }, 0.6); G.creature.kick(-4); }
    const b = G.physics.pick(w.x, w.y, 0.5, (o) => !o.ghost && !o.fixed && o.kind !== 'chip');
    if (!b) return;
    this.ptr.body = b; this.ptr.off = [b.x - w.x, b.y - w.y]; b.held = true; b.holdK = b.m > 10 ? 10 : 22; b.tx = b.x; b.ty = b.y; G.haptic('tick'); if (b.prop) b.prop.idle = 0;
    if (b === G.cb) { const wasFlying = !b.ground && b.speed > 5 && this.air > 0.15; G.creature.kick(-6); G.audio.play('touch'); this.heldT = 0; this.dropFetch();
      if (wasFlying) { this.catches++; G.addPts(2, b.x, b.y + 1, 'Rattrapé'); G.discover('rattrape', 'Rattrapé au vol'); G.days.note('catch'); G.trust(+1); }
      G.creature.express(moodOf(G.s.trust).id === 'joueur' ? { happy: 1, smile: 1.2, mouth: 0.4 } : { eyeOpen: 1.2, pupil: 0.7, brow: -0.5, mouth: 0.3 }, 0.8); this.say('held'); }
    else if (b.prop?.kind === 'ballon' && this.fetch?.carry) this.dropFetch();
  }
  move(sx, sy) {
    const p = this.ptr; if (!p) return; const G = this.G; const w = G.engine.toWorld(sx, sy); p.moved += Math.hypot(w.x - p.x, w.y - p.y); p.x = w.x; p.y = w.y; p.path.push([w.x, w.y, this.now]); while (p.path.length > 2 && this.now - p.path[0][2] > 0.09) p.path.shift();
    if (p.body) { p.body.tx = w.x + p.off[0] * 0.5; p.body.ty = Math.max(w.y + p.off[1] * 0.5, p.body.r * 0.5); G.room.held?.(p.body, { x: p.body.tx, y: p.body.ty }); }
  }
  fingerV(p) { const a = p.path[0], b = p.path[p.path.length - 1]; const dt = Math.max(0.016, b[2] - a[2]); return [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt]; }
  up() {
    const p = this.ptr; if (!p) return; this.ptr = null; const G = this.G; this.lastAct = this.now; if (p.room) { G.room.up?.(); return; } const dur = this.now - p.t0; const [vx, vy] = this.fingerV(p); const quick = dur < 0.25 && p.moved < 0.3;
    if (p.body) {
      const b = p.body; b.held = false; if (quick) { this.tapBody(b, p); return; }
      const k = b.m > 10 ? 0.25 : 0.55; b.vx = lerp(b.vx, vx, k); b.vy = lerp(b.vy, vy, k); const sp = Math.hypot(b.vx, b.vy); if (sp > b.maxV) { b.vx *= b.maxV / sp; b.vy *= b.maxV / sp; }
      b.av = -b.vx * rand(0.6, 1.4) / Math.max(0.3, b.r) * 0.3;
      if (b === G.cb && sp > 7) { this.launched('throw'); G.days.note('throw'); } else if (b === G.cb) { G.creature.kick(5); this.flying = 'drop'; }
      if (b.prop?.kind === 'ballon' && sp > 4) this.startFetch(b);
      if (sp > 7) G.audio.play('throw');
      return;
    }
    if (quick) this.puff(p.x, p.y);
  }
  tapBody(b, p) {
    const G = this.G, c = G.creature;
    if (b !== G.cb) { b.vy += 4 / Math.max(1, b.m * 0.5); b.av += rand(-6, 6); G.audio.play('pop'); return; }
    if (G.days.asleep) { G.days.wake(); return; }
    b.vy += 4; c.kick(-9); c.impact(p.x, p.y, 0.5, b.x - p.x, b.y - p.y, 5); this.idleT = 0; G.days.note('poke'); G.trust(+0.6);
    this.pokes.push(this.now); this.pokes = this.pokes.filter((t) => this.now - t < 2.2);
    const mood = moodOf(G.s.trust).id; if (mood === 'joueur' || mood === 'calme') { c.express({ happy: 1, smile: 1.3, mouth: 0.5, blush: 1 }, 0.9); G.audio.voice('happy', 2); G.engine.particles.burst(c.headWorld(), 2, { shape: 'heart', color: [0xff9fd0, 0xff7aa2], speed: 1.2, up: 1.2, life: 0.9, size: 0.22, additive: false }); }
    else { c.express({ eyeOpen: 1.2, pupil: 0.7, brow: -0.6, mouth: 0.3 }, 0.8); G.audio.play('touch'); }
    G.addPts(1); this.say('poke');
    if (this.pokes.length >= 5) { this.pokes = []; G.discover('chatouille', 'Chatouilles'); G.audio.giggle(0, 0.1); c.express({ happy: 1, smile: 1.6, mouth: 0.9, blush: 1.2 }, 1.6); }
    G.haptic('soft');
  }
  puff(x, y) {
    const G = this.G; let hit = 0; for (const b of G.physics.bodies) { if (b.held || b.ghost) continue; const dx = b.x - x, dy = b.y - y; const d = Math.hypot(dx, dy); if (d < 1.6 && d > 0.01) { const f = (6 * (1 - d / 1.6)) / Math.max(1, b.m * 0.4); b.vx += (dx / d) * f; b.vy += (dy / d) * f + 1; hit++; if (b === G.cb) { G.creature.kick(4); this.idleT = 0; this.flying = 'puff'; if (G.days.asleep) G.days.wake(); } } }
    G.engine.particles.burst(new THREE.Vector3(x, y, 0.2), 1, { shape: 'ring', color: 0xffffff, speed: 0, life: 0.35, size: 0.45, grow: 2.5, alpha: 0.5 }); G.audio.play(hit ? 'whoosh' : 'tap'); G.haptic('tick');
  }
  launched(kind) { const G = this.G; this.flying = kind; this.lastAct = this.now; this.idleT = 0; G.discover('lancer', 'Premier vol'); const mood = moodOf(G.s.trust).id; G.creature.express(mood === 'joueur' ? { happy: 1, smile: 1.4, mouth: 1, blush: 1 } : { eyeOpen: 1.3, pupil: 0.6, brow: -0.8, mouth: 0.8 }, 1.2); G.audio.voice(mood === 'joueur' ? 'happy' : 'scared', 2); this.say('thrown'); }
  /** Un choc fort fait perdre un peu de confiance (moins s'il joue, plus s'il a déjà peur). */
  hurt(s) { const G = this.G; const k = clamp((s - 8) / 20); if (k <= 0) return; if (k > 0.55) this.dizzy = 0.6 + k; G.trust(-k * (moodOf(G.s.trust).id === 'joueur' ? 1.2 : 2.5)); G.days.note('hit'); }

  // ---------- Jeu de la balle ----------
  startFetch(ball) { const G = this.G; if (G.room.id !== 'chambre' || G.days.asleep || G.cb.held || G.s.trust < 35 || G.days.walkTo != null) return; this.fetch = { ball, carry: false, t: 0, home: (this.box.l + this.box.r) / 2 }; G.creature.express({ eyeOpen: 1.2, happy: 0, mouth: 0.3 }, 0.6); }
  dropFetch() { const f = this.fetch; if (!f) return; if (f.carry) { const b = f.ball; b.ghost = false; b.grav = 1; b.held = false; if (b.prop) b.prop.carried = false; } this.fetch = null; }
  runFetch(dt) {
    const G = this.G, f = this.fetch, b = G.cb, ball = f.ball, c = G.creature; f.t += dt; if (f.t > 14 || !G.props.list.some((p) => p.body === ball)) { this.dropFetch(); return true; }
    if (!f.carry) { if (ball.speed > 2 && !ball.ground) { c.lookAt.set(clamp((ball.x - b.x) / 3, -1, 1), clamp((ball.y - b.y) / 3, -1, 1)); b.walk = 0; return true; } const dx = ball.x - b.x; b.walk = Math.abs(dx) > b.r + 0.2 ? Math.sign(dx) * 2.4 : 0; c.lookAt.set(Math.sign(dx) * 0.6, -0.4);
      if (Math.abs(dx) <= b.r + 0.35 && b.ground) { f.carry = true; ball.ghost = true; ball.grav = 0; ball.prop.carried = true; G.audio.play('pop'); c.express({ happy: 1, smile: 1.3 }, 1); } return true; }
    ball.x = b.x + 0.1; ball.y = b.y + b.r * 0.9; ball.vx = ball.vy = 0; ball.prop.mesh.position.set(ball.x, ball.y, 0.6);
    const dx = f.home - b.x; b.walk = Math.abs(dx) > 0.3 ? Math.sign(dx) * 2 : 0; c.lookAt.set(0, 0.2);
    if (Math.abs(dx) <= 0.3) { this.dropFetch(); ball.vx = 0; ball.vy = 2; ball.x = b.x + b.r + 0.35; c.express({ happy: 1, smile: 1.5, mouth: 0.6, arm: 1 }, 1.5); G.audio.voice('happy', 2); G.addPts(3, b.x, b.y + 1.2, null); G.days.note('fetch'); G.trust(+1.2); G.discover('fetch', 'Il rapporte la balle'); }
    return true;
  }

  // ---------- Chocs ----------
  onImpact(a, b, s, px, py, nx, ny, seg) {
    const G = this.G, cb = G.cb; G.room.onImpact?.(a, b, s, px, py, nx, ny, seg);
    const withC = a === cb || b === cb; if (!withC) { if (s > 3 && (a.kind === 'ballon' || b?.kind === 'ballon')) G.audio.play('bounce', { f: 300 + rand(120) }); return; }
    let cx, cy, ix, iy; if (seg) { cx = cb.x - nx * cb.r; cy = cb.y - ny * cb.r; ix = nx; iy = ny; } else if (a === cb) { cx = cb.x + nx * cb.r; cy = cb.y + ny * cb.r; ix = -nx; iy = -ny; } else { cx = cb.x - nx * cb.r; cy = cb.y - ny * cb.r; ix = nx; iy = ny; }
    G.creature.impact(cx, cy, 0.45, ix, iy, s);
    if (s < 5 || !this.flying) { if (s > 2.5) G.audio.play('thump', { k: clamp(s / 15) }); return; }
    G.hitFX(cx, cy, -ix, -iy, s);
    if (cb.held) return;
    if (s > 6) { if (this.now - this.combo.t < 1.5) this.combo.n++; else this.combo.n = 1; this.combo.t = this.now; }
    const mult = Math.min(4, 1 + (Math.max(1, this.combo.n) - 1) * 0.5); const pts = Math.min(8, Math.round(Math.max(0, s - 6) * 0.25 * mult)); if (pts > 0) G.addPts(pts, cx, cy + 0.4, null);
    if (this.combo.n >= 3) G.ui.combo(this.combo.n, mult);
    G.record('impact', Math.round(s * 3.6), (v) => `Choc record : ${v} km/h`); if (seg?.kind === 'ceil') G.discover('plafond', 'Jusqu\'au plafond');
    this.hurt(s); if (s > 12) G.audio.voice(moodOf(G.s.trust).id === 'joueur' ? 'surprised' : 'hurt', 1);
  }

  // ---------- Boucle ----------
  update(dt, t) {
    const G = this.G, b = G.cb, c = G.creature; this.now = t; const mood = moodOf(G.s.trust).id;
    if (!b.ground && !b.held) this.air += dt;
    else { if (this.air > 1.1 && this.flying) { const a = Math.round(this.air * 10) / 10; G.addPts(Math.round(a * 3), b.x, b.y + 1, a >= 1.8 ? `Vol plané ${String(a).replace('.', ',')} s` : null); G.days.note('air', a); G.record('air', a, (v) => `Record de vol : ${String(v).replace('.', ',')} s`); } if (b.ground && b.speed < 2) { this.catches = 0; this.flying = null; } this.air = 0; }
    if (t - this.combo.t > 1.5) { if (this.combo.n >= 3) G.record('combo', this.combo.n, (v) => `Record de combo : ×${v}`); this.combo.n = 0; }
    // Posture et visage de fond : sa confiance se lit sur lui, pas dans une jauge
    c.droopT = { joueur: 0, calme: 0.15, prudent: 0.5, craintif: 0.9 }[mood];
    const j = { joueur: 0.9, calme: 0.55, prudent: 0.25, craintif: 0.05 }[mood], f = { joueur: 0, calme: 0.1, prudent: 0.4, craintif: 0.75 }[mood];
    Object.assign(c.target, { happy: j > 0.8 ? 1 : 0, smile: j * 1.1 - f * 0.5, eyeOpen: 1 + f * 0.15, pupil: 1 - f * 0.2, brow: -f * 0.6, blush: 0.3 + j * 0.6, sweat: f > 0.7 && this.ptr ? 1 : 0, tears: 0, mouth: 0, cat: j > 0.5 ? 1 : 0 });
    c.shiver = f > 0.7 && this.ptr && !b.held ? 0.4 : 0;
    if (!this.lookHold || t > this.lookHold) { const look = this.ptr ? [clamp((this.ptr.x - b.x) / 3, -1, 1), clamp((this.ptr.y - b.y - 1) / 3, -1, 1)] : [Math.sin(t * 0.3) * 0.2, 0]; c.lookAt.set(f > 0.6 && this.ptr ? -look[0] * 0.5 : look[0], f > 0.6 ? -0.4 : look[1]); }
    if (b.held) { this.heldT += dt; b.walk = 0; c.sitT = 0; return; }
    this.idleT += dt; this.ai.t -= dt;
    if (!b.ground) { b.walk = 0; return; }
    if (b.groundT > 0.2 && b.speed < 2.5) { b.av = 0; const q = Math.round(b.angle / TAU) * TAU; b.angle = damp(b.angle, q, 6, dt); }
    if (this.dizzy > 0) { this.dizzy -= dt; b.walk = 0; c.express({ eyeOpen: 0.6, squint: 0.4, mouth: 0.3 }, 0.2); return; }
    if (G.days.asleep) { b.walk = 0; return; }
    if (G.days.walkTo != null) { const dx = G.days.walkTo - b.x; b.walk = Math.abs(dx) > 0.2 ? Math.sign(dx) * 1.1 : 0; if (Math.abs(dx) <= 0.2) { b.walk = 0; G.days.walkTo = null; } return; }
    if (this.fetch && this.runFetch(dt)) return;
    this.brain(dt, t, mood);
  }
  /** IA : joueur (il vient, sautille, réclame), calme (il flâne, s'assoit, regarde la fenêtre), prudent (il garde ses distances), craintif (il se cache). */
  brain(dt, t, mood) {
    const G = this.G, b = G.cb, c = G.creature, ai = this.ai, box = this.box; const h = G.days.hour; const room = G.room.id;
    const pace = (h < 11 ? 1.1 : h >= 19 ? 0.75 : 1) * (1 - G.s.mem.debt * 0.12) * (mood === 'craintif' ? 0.8 : 1);
    if (ai.state === 'intro') return;
    let lo = box.l + 0.9, hi = box.r - 0.9; if (room === 'atelier') hi = Math.min(hi, (box.l + box.r) / 2 - 0.6); // à l'atelier, il regarde de loin
    if (ai.t <= 0) {
      ai.t = rand(1.8, 3.6); const p = this.ptr; const r = Math.random(); ai.idle = null;
      if (mood === 'craintif') { ai.state = 'hide'; ai.goal = b.x < (box.l + box.r) / 2 ? box.l + b.r + 0.1 : Math.min(hi, box.r - b.r - 0.1); ai.t = rand(3, 5); }
      else if (mood === 'prudent' && p && Math.abs(p.x - b.x) < 2.5) { ai.state = 'flee'; ai.goal = clamp(p.x < b.x ? b.x + 1.5 : b.x - 1.5, lo, hi); }
      else if (r < 0.2) { ai.state = 'idle'; ai.idle = room === 'chambre' ? 'window' : 'watch'; ai.goal = b.x; ai.t = rand(3, 5); }
      else if (r < 0.32) { ai.state = 'idle'; ai.idle = 'stare'; ai.goal = b.x; ai.t = rand(2.5, 4); }
      else if (r < 0.45) { ai.state = 'idle'; ai.idle = 'sit'; ai.goal = b.x; ai.t = rand(3, 6); }
      else if (mood === 'joueur') { ai.state = 'seek'; ai.goal = clamp(p ? p.x : (box.l + box.r) / 2, lo, hi); }
      else { ai.state = 'wander'; ai.goal = rand(lo, hi); ai.t = rand(2.5, 5); }
    }
    const dx = ai.goal - b.x; const far = Math.abs(dx) > 0.25; const dir = Math.sign(dx);
    const speed = { joueur: 2.2, calme: 1.6, prudent: 1.4, craintif: 1.8 }[mood] * (ai.state === 'flee' ? 1.5 : 1) * pace; b.walk = far ? dir * speed : 0;
    c.sitT = ai.idle === 'sit' ? 1 : 0;
    if (ai.idle === 'window') { c.lookAt.set(clamp(-(b.x - box.ox) / 3, -1, 1), 0.8); this.lookHold = t + 0.3; }
    if (ai.idle === 'watch') { const tgt = room === 'usine' ? 0.4 : room === 'atelier' ? 0.8 : 0; c.lookAt.set(tgt, 0.3); this.lookHold = t + 0.3; }
    if (ai.idle === 'stare') { c.lookAt.set(0, 0); this.lookHold = t + 0.3; }
    if (ai.state === 'hide' && !far) c.express({ eyeOpen: 0.5, brow: -0.6, cover: 1 }, 0.3);
    if (ai.state === 'seek' && !far && mood === 'joueur') { if (b.groundT > 1 && chance(dt * 0.9 * pace)) { b.vy = 5; c.kick(-7); c.express({ happy: 1, smile: 1.3, mouth: 0.6, arm: 1 }, 0.6); G.audio.voice('happy', 1); } if (room === 'chambre' && this.idleT > 18 && t > this.knockT) { this.knockT = t + 50; this.knock(); } }
    if (h >= 19 && h < 22 && chance(dt * 0.05)) { c.express({ mouth: 1, squint: 0.8, arm: 1 }, 1.4); G.audio.play('yawn'); }
  }
  knock() {
    const G = this.G, E = G.engine; const h = G.creature.headWorld(); E.punchPos.copy(h).add(new THREE.Vector3(0, 0, 3.2)); E.punchLook.copy(h);
    G.tw.run(1.6, (k) => { E.punch = Math.sin(k * Math.PI) * 0.5; }); G.creature.express({ eyeOpen: 1.2, smile: 0.6, mouth: 0.5, arm: 1 }, 1.6);
    for (let i = 0; i < 3; i++) G.tw.at(0.45 + i * 0.22, () => { G.audio.knock(0.2, 1); E.shake(1.5); G.haptic('tick'); G.creature.kick(-5); });
    G.tw.at(0.4, () => this.say('ask', true));
  }
  intro() {
    const G = this.G, b = G.cb, c = G.creature; this.ai.state = 'intro'; b.x = 0.3; b.y = this.box.top - 1; b.vx = 0; b.vy = -2;
    c.express({ eyeOpen: 1.3, mouth: 0.6, brow: 0.2 }, 1.2);
    G.tw.at(1.4, () => { c.express({ happy: 1, smile: 1.4, mouth: 0.6, blush: 1.2, arm: 1 }, 1.6); G.audio.voice('happy', 3); this.say('hello', true); });
    G.tw.at(2.2, () => { b.vy = 6; c.kick(-8); });
    G.tw.at(3.4, () => { this.ai.state = 'seek'; this.ai.t = 0; if (!G.s.disc.lancer) G.ui.hint('Attrape Mimo du doigt, soulève-le, lance-le.', 'hand'); });
  }
}
