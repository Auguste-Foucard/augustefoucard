// Le bac à sable : on attrape la créature du doigt, on la soulève, on la lance, elle rebondit partout.
// Ici vivent : les gestes (attraper, lancer, tapoter, pichenette, souffle), l'IA de la créature selon
// son humeur et son stade, les combos, les réactions en chaîne, les découvertes et les records.
import { THREE } from './engine.js';
import { TAU, clamp, damp, rand, pick, chance, lerp } from './util.js';
import { line } from './story.js';

export class Sandbox {
  constructor(G) {
    this.G = G; this.ptr = null; this.joy = 1; this.fear = 0; this.ai = { state: 'intro', t: 0, goal: 0, next: 0 }; this.combo = { n: 0, t: -9, best: 0 }; this.chain = { n: 0, t: -9 };
    this.air = 0; this.lastAct = -9; this.catches = 0; this.dizzy = 0; this.idleT = 0; this.pokes = []; this.sayT = 0; this.heldT = 0; this.hintT = 0; this.now = 0; this.knockT = 0;
  }
  /** (Re)construit les murs physiques sur le cadre visible. */
  setup() {
    const G = this.G, P = G.physics, b = G.engine.bounds; const L = Math.max(b.l, -6.6), R = Math.min(b.r, 6.6), T = Math.max(4, b.top);
    P.clearSegs('room'); P.seg(L - 12, 0, R + 12, 0, { kind: 'floor', group: 'room' }); P.seg(L, -1, L, 60, { kind: 'wall', group: 'room' }); P.seg(R, 60, R, -1, { kind: 'wall', group: 'room' }); P.seg(L - 1, T, R + 1, T, { kind: 'ceil', group: 'room' });
    this.box = { l: L, r: R, top: T }; for (const p of G.props.list) if (p.d.static) G.props.placeStatic(p, p.x, p.y);
  }
  say(key, force) { const G = this.G; if (!force && this.now < this.sayT) return; const t = line(key, G.stage); if (!t) return; this.sayT = this.now + 2.8; G.ui.say(t, 2.2); }

  // ---------- Gestes ----------
  down(sx, sy) {
    const G = this.G; const w = G.engine.toWorld(sx, sy); this.ptr = { sx, sy, x: w.x, y: w.y, x0: w.x, y0: w.y, t0: this.now, path: [[w.x, w.y, this.now]], moved: 0, body: null, stat: null };
    const b = G.physics.pick(w.x, w.y, 0.55, (o) => !o.ghost);
    if (b) {
      this.ptr.body = b; this.ptr.off = [b.x - w.x, b.y - w.y]; b.held = true; b.holdK = G.has('main') ? 30 : 22; b.tx = b.x; b.ty = b.y; G.haptic('tick');
      if (b === G.cb) { const wasFlying = !b.ground && b.speed > 5 && this.air > 0.15; G.creature.kick(-6); G.audio.play('touch'); this.heldT = 0;
        if (wasFlying) { this.catches++; G.addPts(4, b.x, b.y + 1, 'Rattrapé'); G.discover('rattrape', 'Rattrapé au vol'); this.say('catch'); if (this.catches >= 3) G.discover('jongle', 'Jongleur'); }
        G.creature.express(G.stage === 1 ? { happy: 1, smile: 1.2, mouth: 0.4 } : { eyeOpen: 1.3, pupil: 0.55, brow: -0.8, mouth: 0.5, sweat: 1 }, 0.8); this.say('held'); }
      else if (b.prop?.part) G.discover('piece', 'Pièce détachée');
      return;
    }
    const st = G.props.pickStatic(w.x, w.y); if (st) { this.ptr.stat = st; return; }
  }
  move(sx, sy) {
    const p = this.ptr; if (!p) return; const G = this.G; const w = G.engine.toWorld(sx, sy); p.moved += Math.hypot(w.x - p.x, w.y - p.y); p.x = w.x; p.y = w.y; p.sx = sx; p.sy = sy; p.path.push([w.x, w.y, this.now]); while (p.path.length > 2 && this.now - p.path[0][2] > 0.09) p.path.shift();
    if (p.body) { p.body.tx = w.x + p.off[0] * 0.5; p.body.ty = Math.max(w.y + p.off[1] * 0.5, p.body.r * 0.5); }
    else if (p.stat && p.moved > 0.25) { G.props.placeStatic(p.stat, w.x, w.y); p.stat.sq = 0.3; G.dirty = true; }
  }
  fingerV(p = this.ptr) { const a = p.path[0], b = p.path[p.path.length - 1]; const dt = Math.max(0.016, b[2] - a[2]); return [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt]; }
  up() {
    const p = this.ptr; if (!p) return; this.ptr = null; const G = this.G; this.lastAct = this.now; const dur = this.now - p.t0; const [vx, vy] = this.fingerV(p); const quick = dur < 0.25 && p.moved < 0.3;
    if (p.body) {
      const b = p.body; b.held = false;
      if (quick) { this.tapBody(b, p); return; }
      const pw = G.has('main') ? 1.35 : 1; b.vx = lerp(b.vx, vx, 0.55) * pw; b.vy = lerp(b.vy, vy, 0.55) * pw; const sp = Math.hypot(b.vx, b.vy); if (sp > b.maxV) { b.vx *= b.maxV / sp; b.vy *= b.maxV / sp; }
      b.av = -b.vx * rand(0.6, 1.4) / Math.max(0.3, b.r) * 0.3;
      if (b === G.cb && sp > 7) this.launched('throw'); else if (b === G.cb) { G.creature.kick(5); this.flying = 'drop'; }
      if (sp > 7) G.audio.play('throw');
      return;
    }
    if (p.stat) { if (p.moved < 0.3) G.props.tap(p.stat); else G.save(); return; }
    // Geste dans le vide : pichenette (glissé rapide sur lui) ou souffle (tape)
    const speed = Math.hypot(vx, vy); const b = G.cb;
    if (p.moved > 0.5 && speed > 7 && !b.held) {
      const a = p.path[0]; const ex = p.x - a[0], ey = p.y - a[1]; const L2 = ex * ex + ey * ey || 1; const t = clamp(((b.x - a[0]) * ex + (b.y - a[1]) * ey) / L2); const d = Math.hypot(a[0] + ex * t - b.x, a[1] + ey * t - b.y);
      if (d < b.r + 0.35) { const k = Math.min(1.4, speed / 18); b.vx += vx * 0.5 * k; b.vy += vy * 0.5 * k + 3; b.av += -vx * 0.6; G.creature.impact(b.x - Math.sign(vx) * b.r, b.y, 0.4, Math.sign(vx), 0, speed * 0.8); G.hitFX(b.x, b.y, -Math.sign(vx), 0, speed * 0.7, { word: 'PIF !' }); this.hurt(speed * 0.7); this.launched('slap'); G.discover('pichenette', 'Pichenette'); return; }
    }
    if (quick) this.puff(p.x, p.y);
  }
  /** Tapoter un corps : la créature réagit (rire, sursaut), les objets sautillent. */
  tapBody(b, p) {
    const G = this.G; const c = G.creature;
    if (b !== G.cb) { b.vy += 5; b.av += rand(-6, 6); b.prop && (b.prop.sq = 1); G.audio.play('pop'); return; }
    b.vy += 4.5; c.kick(-9); c.impact(p.x, p.y, 0.5, b.x - p.x, b.y - p.y, 6); this.idleT = 0;
    this.pokes.push(this.now); this.pokes = this.pokes.filter((t) => this.now - t < 2.2);
    if (G.stage === 1) { this.joy = Math.min(1, this.joy + 0.06); c.express({ happy: 1, smile: 1.3, mouth: 0.5, blush: 1 }, 0.9); G.audio.voice('happy', 2); G.engine.particles.burst(c.headWorld(), 4, { shape: 'heart', color: [0xff9fd0, 0xff7aa2], speed: 1.4, up: 1.2, life: 1, size: 0.25, additive: false }); }
    else { this.fear = Math.min(1, this.fear + 0.04); c.express({ eyeOpen: 1.3, pupil: 0.5, brow: -1, mouth: 0.4, sweat: 1 }, 0.8); G.audio.play('touch'); }
    G.addPts(1, b.x, b.y + b.r, null); this.say('poke');
    if (this.pokes.length >= 5) { this.pokes = []; G.discover('chatouille', G.stage === 1 ? 'Chatouilles' : 'Il tremble'); if (G.stage === 1) { G.audio.giggle(0, 0.1); c.express({ happy: 1, smile: 1.6, mouth: 0.9, blush: 1.2, tears: 0.4 }, 1.6); } }
    G.haptic('soft');
  }
  /** Taper dans le vide : petite onde de souffle qui pousse ce qui est proche. */
  puff(x, y) {
    const G = this.G; let hit = 0; for (const b of G.physics.bodies) { if (b.held) continue; const dx = b.x - x, dy = b.y - y; const d = Math.hypot(dx, dy); if (d < 1.8 && d > 0.01) { const f = 7 * (1 - d / 1.8); b.vx += (dx / d) * f; b.vy += (dy / d) * f + 1.5; hit++; if (b === G.cb) { G.creature.kick(4); this.idleT = 0; this.flying = 'puff'; } } }
    G.engine.particles.burst(new THREE.Vector3(x, y, 0.2), 1, { shape: 'ring', color: 0xffffff, speed: 0, life: 0.4, size: 0.5, grow: 3, alpha: 0.7 }); G.engine.particles.burst(new THREE.Vector3(x, y, 0.2), 6, { shape: 'sparkle', color: [0xffffff, 0xffe0f0], speed: 2.4, life: 0.5, size: 0.16 });
    G.audio.play(hit ? 'whoosh' : 'tap'); G.haptic('tick');
  }
  /** La créature décolle (lancer, canon, pichenette…) : on suit le vol. */
  launched(kind) { const G = this.G; this.flying = kind; this.lastAct = this.now; this.idleT = 0; G.discover('lancer', 'Premier vol'); const st = G.stage; G.creature.express(st === 1 ? { happy: 1, smile: 1.4, mouth: 1, blush: 1 } : st <= 3 ? { eyeOpen: 1.35, pupil: 0.45, brow: -1, mouth: 1, tears: 1 } : { eyeOpen: 1.2, mouth: 0.8 }, 1.2); if (st === 1) G.audio.voice('happy', 3); else if (st <= 4) G.audio.voice('scared', 2); this.say('thrown'); }
  /** Douleur, peur, trauma. */
  hurt(s) {
    const G = this.G; const k = clamp((s - 6) / 22); if (k <= 0) return; const st = G.stage;
    this.fear = Math.min(1, this.fear + k * (st === 1 ? 0.18 : 0.4)); this.joy = Math.max(0, this.joy - k * (st === 1 ? 0.1 : 0.35));
    if (k > 0.55) this.dizzy = 0.8 + k * 1.2;
    G.addTrauma((s - 6) * 0.12 * (G.fx.geant > 0 ? 2 : 1));
  }

  // ---------- Chocs ----------
  onImpact(a, b, s, px, py, nx, ny, seg) {
    const G = this.G, cb = G.cb; const now = this.now;
    if (seg?.kind === 'tramp') { seg.prop.pad = 1; G.audio.play('boing'); if (a === cb) { G.discover('trampo', 'Super rebond'); G.engine.particles.burst(new THREE.Vector3(px, py + 0.1, 0.3), 10, { shape: 'star', color: [0xffd36b, 0xff7aa2, 0xffffff], speed: 4, dir: [0, 1, 0], spread: 0.8, g: 5, life: 0.8, size: 0.25, additive: false }); this.launched('tramp'); } return; }
    const withC = a === cb || b === cb;
    if (!seg && s > 4 && now - this.lastAct < 3.5) { if (now - this.chain.t < 1.3) this.chain.n++; else this.chain.n = 1; this.chain.t = now; if (this.chain.n >= 3) { G.addPts(this.chain.n * this.chain.n * 2, px, py + 0.6, `Réaction en chaîne ×${this.chain.n}`); G.audio.play('chain', { n: this.chain.n }); if (this.chain.n === 3) G.discover('chaine', 'Réaction en chaîne'); } }
    if (!withC) { // choc entre objets : son et petites étincelles
      if (s > 3) { const k = clamp(s / 25); G.audio.play('bounce', { f: 180 + rand(160) + (a.kind === 'balle' ? 200 : 0) }); G.engine.particles.burst(new THREE.Vector3(px, py, 0.3), 3 + k * 8, { shape: 'sparkle', color: [0xffffff, 0xffe0a0], speed: 2 + k * 4, life: 0.4, size: 0.14 }); if (s > 12) G.engine.shake(2 + k * 4); }
      return;
    }
    // Contact sur la créature : point et direction vers l'intérieur
    let cx, cy, ix, iy; if (seg) { cx = cb.x - nx * cb.r; cy = cb.y - ny * cb.r; ix = nx; iy = ny; } else if (a === cb) { cx = cb.x + nx * cb.r; cy = cb.y + ny * cb.r; ix = -nx; iy = -ny; } else { cx = cb.x - nx * cb.r; cy = cb.y - ny * cb.r; ix = nx; iy = ny; }
    G.creature.impact(cx, cy, 0.45, ix, iy, s);
    if (s < 4.5 || !this.flying) { if (s > 2.5) G.audio.play('bounce', { f: 140 + rand(40) }); return; }
    const surf = seg?.kind || 'body'; G.hitFX(cx, cy, -ix, -iy, s, { surface: surf });
    if (cb.held) return;
    // Combo : chocs rapprochés
    if (s > 6) { if (now - this.combo.t < 1.5) this.combo.n++; else this.combo.n = 1; this.combo.t = now; }
    const cap = G.has('combo') ? 10 : 5; const mult = Math.min(cap, 1 + (Math.max(1, this.combo.n) - 1) * 0.5);
    const pts = Math.round(Math.max(0, s - 5) * 0.7 * mult * (G.fx.geant > 0 ? 2 : 1)); if (pts > 0) G.addPts(pts, cx, cy + 0.4, null);
    if (this.combo.n >= 2) G.ui.combo(this.combo.n, mult);
    if (this.combo.n >= 5) G.discover('combo5', 'Combo ×5');
    G.record('impact', Math.round(s * 3.6), (v) => `Choc record : ${v} km/h`);
    if (surf === 'wall' && s > 12) G.discover('mur', 'Contre le mur');
    if (surf === 'ceil') G.discover('plafond', 'Jusqu\'au plafond');
    this.hurt(s); if (s > 10) { this.say('thrown'); G.audio.voice(G.stage === 1 ? 'surprised' : 'hurt', 1); }
  }

  // ---------- Boucle ----------
  update(dt, t) {
    const G = this.G, b = G.cb, c = G.creature; this.now = t; const st = G.stage; const box = this.box;
    // Garde-fous : rien ne sort de la pièce, même à pleine vitesse
    for (const o of G.physics.bodies) { if (o.x < box.l + o.r * 0.5) { o.x = box.l + o.r; o.vx = Math.abs(o.vx) * 0.5; } if (o.x > box.r - o.r * 0.5) { o.x = box.r - o.r; o.vx = -Math.abs(o.vx) * 0.5; } if (o.y < o.r * 0.5) { o.y = o.r; o.vy = Math.abs(o.vy) * 0.5; } if (o.y > box.top + 2) { o.y = box.top - o.r; o.vy = -2; } }
    // Vol : traînée lumineuse + temps en l'air
    if (!b.ground && !b.held) { this.air += dt; const sp = b.speed; if (sp > 13) G.trail(b, sp); }
    else { if (this.air > 1.1 && this.flying) { const a = Math.round(this.air * 10) / 10; G.addPts(Math.round(a * 8), b.x, b.y + 1, `Vol plané ${String(a).replace('.', ',')} s`); if (a >= 2) G.discover('vol2', 'Vol plané'); G.record('air', a, (v) => `Record de vol : ${String(v).replace('.', ',')} s`); } if (b.ground && b.speed < 2) { this.catches = 0; this.flying = null; } this.air = 0; }
    if (this.combo.n >= 3 && t - this.combo.t > 1.5) { G.record('combo', this.combo.n, (v) => `Record de combo : ×${v}`); this.combo.n = 0; } else if (t - this.combo.t > 1.5) this.combo.n = 0;
    // Potions : elles agissent au contact
    for (const p of G.props.list) if (p.kind === 'potion' && !p.used && Math.hypot(p.body.x - b.x, p.body.y - b.y) < p.body.r + b.r + 0.05) { p.used = true; G.applyPotion(p); }
    // Humeur : la peur redescend vers le niveau du stade, la joie aussi
    const baseFear = [0, 0.3, 0.5, 0.7, 0.8, 0.5][st - 1], baseJoy = [0.85, 0.35, 0.15, 0.05, 0, 0][st - 1];
    this.fear = damp(this.fear, baseFear, 0.25, dt); this.joy = damp(this.joy, baseJoy, 0.15, dt);
    // Expression de fond
    const tg = c.target; const f = this.fear, j = this.joy; Object.assign(tg, { happy: j > 0.6 && f < 0.3 ? 1 : 0, smile: j * 1.1 - f * 0.6, eyeOpen: 1 + f * 0.25, pupil: 1 - f * 0.35, brow: -f * 0.8, blush: j * 0.8, sweat: f > 0.6 ? 1 : 0, tears: st >= 2 && f > 0.5 ? (f - 0.5) * 2 : 0, mouth: 0, cat: j > 0.5 ? 1 : 0 });
    c.shiver = f > 0.65 && !b.held ? (f - 0.65) * 3 : 0;
    // Regard : le doigt, sinon la caméra
    const look = this.ptr ? [clamp((this.ptr.x - b.x) / 3, -1, 1), clamp((this.ptr.y - b.y - 1) / 3, -1, 1)] : [Math.sin(t * 0.3) * 0.2, 0]; c.lookAt.set(f > 0.7 && this.ptr ? -look[0] : look[0], look[1]);
    if (b.held) { this.heldT += dt; b.walk = 0; if (st >= 6 && this.heldT > 1.4) { G.discover('essorage', 'Essorage'); if (Math.random() < dt * 20) G.engine.particles.burst(new THREE.Vector3(b.x, b.y - b.r, 0.2), 1, { shape: 'dot', color: 0xc9a3b4, speed: 0.4, g: 9, life: 0.8, size: 0.12, additive: false }); } return; }
    this.idleT += dt; this.ai.t -= dt;
    if (!b.ground) { b.walk = 0; return; }
    // Se relève après avoir roulé
    if (b.groundT > 0.2 && b.speed < 2.5) { b.av = 0; const q = Math.round(b.angle / TAU) * TAU; b.angle = damp(b.angle, q, 6, dt); }
    if (this.dizzy > 0) { this.dizzy -= dt; b.walk = 0; c.express({ eyeOpen: 0.6, squint: 0.4, mouth: 0.3 }, 0.2); if (Math.random() < dt * 8) G.engine.particles.burst(c.headWorld().add(new THREE.Vector3(Math.cos(t * 6) * 0.5, 0.3, Math.sin(t * 6) * 0.3)), 1, { shape: 'star', color: 0xffe066, speed: 0.2, life: 0.5, size: 0.2, additive: false }); return; }
    this.brain(dt, t);
  }
  /** IA : chercher le contact (stade 1), hésiter, fuir le doigt, se cacher, ramper, palpiter. */
  brain(dt, t) {
    const G = this.G, b = G.cb, c = G.creature, ai = this.ai, st = G.stage, box = this.box; const f = this.fear, j = this.joy;
    if (st >= 6) { b.walk = 0; if (ai.t <= 0) { ai.t = rand(3.5, 7); b.vy = rand(2, 4); b.vx = rand(-1.5, 1.5); c.kick(-8); G.audio.play('squish', { k: 0.2 }); } return; }
    if (ai.state === 'intro') return; // la séquence d'arrivée pilote elle-même
    if (ai.t <= 0) { // nouvelle décision
      ai.t = rand(1.2, 3); const p = this.ptr;
      if (f > 0.55 && p && Math.abs(p.x - b.x) < 3) { ai.state = 'flee'; ai.goal = p.x < b.x ? box.r - 1 : box.l + 1; }
      else if (f > 0.62) { ai.state = 'hide'; ai.goal = b.x < (box.l + box.r) / 2 ? box.l + b.r + 0.1 : box.r - b.r - 0.1; ai.t = rand(3, 5); }
      else if (j > 0.55) { ai.state = 'seek'; ai.goal = p ? p.x : clamp(0, box.l + 1, box.r - 1); }
      else { ai.state = 'wander'; ai.goal = rand(box.l + 1, box.r - 1); ai.t = rand(2.5, 5); }
    }
    const dx = ai.goal - b.x; const far = Math.abs(dx) > 0.25; const dir = Math.sign(dx);
    const speed = [2.3, 1.8, 1.4, 0, 0.7][st - 1] * (ai.state === 'flee' ? 1.8 : 1);
    if (st === 4) { b.walk = 0; if (far && b.groundT > 0.45) { b.vy = 4.2; b.vx = dir * 2.4; c.kick(-6); G.audio.play('squish', { k: 0.15 }); } } // sans pattes : il sautille
    else if (st === 5) { b.walk = far ? dir * speed * (0.6 + 0.4 * Math.sin(t * 5)) : 0; }
    else b.walk = far ? dir * speed : 0;
    if (ai.state === 'hide' && !far) { c.express({ eyeOpen: 0.3, brow: -1, mouth: 0, tears: st >= 2 ? 1 : 0, cover: 1 }, 0.3); }
    if (ai.state === 'seek' && !far && st <= 2) { // il réclame : petits sauts, bras levés, puis il toque à l'écran
      if (b.groundT > 0.9 && chance(dt * 1.2)) { b.vy = 5.5; c.kick(-7); c.express({ happy: 1, smile: 1.3, mouth: 0.6, arm: 1 }, 0.6); G.audio.voice('happy', 1); }
      if (this.idleT > 9 && t > this.knockT) { this.knockT = t + 14; this.knock(); }
    }
  }
  /** Il vient taper contre l'écran pour qu'on joue avec lui. */
  knock() {
    const G = this.G, b = G.cb, E = G.engine; const h = G.creature.headWorld(); E.punchPos.copy(h).add(new THREE.Vector3(0, 0, 3.2)); E.punchLook.copy(h);
    G.tw.run(1.6, (k) => { E.punch = Math.sin(k * Math.PI) * 0.55; }); G.creature.express({ eyeOpen: 1.2, happy: 0, smile: 0.6, mouth: 0.5, arm: 1 }, 1.6);
    for (let i = 0; i < 3; i++) G.tw.at(0.45 + i * 0.22, () => { G.audio.knock(0.22, 1); E.shake(3); G.haptic('tick'); G.creature.kick(-5); });
    G.tw.at(0.4, () => this.say('ask', true));
  }
  /** Arrivée (première partie, moins d'une minute) : il tombe du plafond, se relève, vient vers toi, te salue. */
  intro() {
    const G = this.G, b = G.cb, c = G.creature; this.ai.state = 'intro'; b.x = 0.3; b.y = this.box.top - 1; b.vx = 0; b.vy = -2;
    c.express({ eyeOpen: 1.3, mouth: 0.6, brow: 0.2 }, 1.2);
    G.tw.at(1.4, () => { c.express({ happy: 1, smile: 1.4, mouth: 0.6, blush: 1.2, arm: 1 }, 1.6); G.audio.voice('happy', 3); G.engine.particles.burst(c.headWorld(), 8, { shape: 'heart', color: [0xff9fd0, 0xff7aa2, 0xffd36b], speed: 1.8, up: 1.3, life: 1.3, size: 0.3, additive: false }); this.say('hello', true); });
    G.tw.at(2.2, () => { b.vy = 6; c.kick(-8); });
    G.tw.at(3.4, () => { this.ai.state = 'seek'; this.ai.t = 0; if (!G.s.disc.lancer) G.ui.hint('Attrape-le du doigt, soulève-le, lance-le.', 'hand'); });
  }
}
