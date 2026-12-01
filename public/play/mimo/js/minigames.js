// Jeux d'arcade de MIMO. Mimo y devient une mascotte élastique : punching-ball en mousse (Boxe), ballon (Basketball),
// balle (Baseball), boule (Bowling), ballon de foot (Football). Contrôle direct, aucune trajectoire affichée,
// physique cartoon : déformations élastiques, inertie, rebonds, ralentis ponctuels, sons et vibrations.
import { THREE } from './engine.js';
import { roundBox, canvasTex } from './world.js';
import { makeBat, makeMachine, makePin, makeGoal, makeTarget } from './gear.js';
import { GAMES } from './data.js';
import { TAU, clamp, damp, rand, pick, lerp, fmt } from './util.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
const FX = 2000; // terrain de baseball
const KX = 2600; // terrain de football
const BX = 3200; // piste de bowling

function glove(color = '#ff4d6d') { const g = new THREE.Group(); const m = std(color, { roughness: 0.3 }); const fist = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), m); fist.scale.set(1.15, 1, 1); g.add(fist); const th = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), m); th.position.set(0.1, 0.26, 0.22); g.add(th);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 20), std('#ffffff')); cuff.rotation.z = Math.PI / 2; cuff.position.x = -0.45; g.add(cuff); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.6, 12), std('#ffd6c2')); arm.rotation.z = Math.PI / 2; arm.position.x = -1.4; g.add(arm); g.traverse((o) => { o.castShadow = true; }); return g; }

/** Ciel, herbe, collines, nuages : le décor extérieur commun au baseball et au football. */
function outdoor(g, x0, W, opt = {}) {
  const grass = canvasTex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#8fe08a' : '#7fd47a'; c.fillRect(i * 32, 0, 32, 64); } }, [W / 8, opt.deep ? 6 : 1]);
  const field = new THREE.Mesh(new THREE.PlaneGeometry(W, opt.deep ? 60 : 40), std(0xffffff, { map: grass, roughness: 0.9 })); field.rotation.x = -Math.PI / 2; if (opt.deep) field.rotation.z = Math.PI / 2; field.position.set(x0 + (opt.deep ? 0 : W / 2 - 40), 0, opt.deep ? -10 : -10); field.receiveShadow = true; g.add(field);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(W + 200, 90), new THREE.MeshBasicMaterial({ map: canvasTex(4, 256, (c) => { const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#4fb4ff'); gr.addColorStop(0.7, '#bfe6ff'); gr.addColorStop(1, '#fff0f7'); c.fillStyle = gr; c.fillRect(0, 0, 4, 256); }), fog: false })); sky.position.set(x0 + (opt.deep ? 0 : W / 2), 30, opt.deep ? -45 : -30); g.add(sky);
  const n = opt.deep ? 6 : 12; for (let i = 0; i < n; i++) { const hill = new THREE.Mesh(new THREE.SphereGeometry(rand(8, 14), 20, 12), std(i % 2 ? '#9fe39a' : '#86d98a', { roughness: 1 })); hill.scale.y = 0.35; hill.position.set(opt.deep ? x0 - 30 + i * 12 : x0 - 20 + i * 60 + rand(20), 0, opt.deep ? -36 : -24); g.add(hill); }
  for (let i = 0; i < (opt.deep ? 10 : 40); i++) { const cl = new THREE.Group(); for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(rand(0.8, 1.4), 12, 10), std('#ffffff', { roughness: 1 })); s.position.set(j * 1.1, Math.sin(j * 2) * 0.3, 0); cl.add(s); } cl.position.set(opt.deep ? x0 - 25 + i * 5 + rand(3) : x0 + i * 16 + rand(8), rand(9, 18), opt.deep ? rand(-40, -32) : rand(-22, -14)); g.add(cl); }
}
const standsTex = (W) => canvasTex(256, 64, (c) => { c.fillStyle = '#ffe3ef'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#ffc4dc'; c.fillRect(0, 20, 256, 4); c.fillRect(0, 40, 256, 4); const cols = ['#ff7aa2', '#ffd36b', '#7fd8ff', '#9fe39a', '#ffb07a']; for (let i = 0; i < 64; i++) { c.fillStyle = cols[i % 5]; c.beginPath(); c.arc((i * 37) % 256, 20 + (i % 3) * 16, 7, 0, TAU); c.fill(); } }, [W / 20, 1]);

/** Bowling et football : vue de derrière, angle plus large (sur iPhone en portrait, la piste et la cage restent entières). */
function wideFov(E, land = 46) { const f = E.h > E.w ? 62 : land; if (E.camera.fov !== f) { E.camera.fov = f; E.camera.updateProjectionMatrix(); } }

class Mini {
  constructor(G, id) { this.G = G; this.id = id; this.cfg = GAMES[id]; this.score = 0; this.t = 0; this.over = false; this.group = new THREE.Group(); G.engine.scene.add(this.group); this.ready = 1.1; this.room = G.rooms.sport; this.ox = this.room.ox; this.first = (G.s.plays[id] || 0) <= 1; this.mimoZ = 0; this.path = []; }
  get cb() { return this.G.cb; }
  get c() { return this.G.creature; }
  /** Mimo devient la mascotte du jeu : taille, élasticité, visage ravi. */
  mascot(size, o = {}) { const c = this.c, b = this.cb; c.size = c.sizeT = size; b.r = c.radius(); Object.assign(b, { m: 1, bounce: 0.55, friction: 0.5, drag: 0.05, walk: 0, held: false, ghost: false, grav: 1, angle: 0, av: 0, maxV: 60, vx: 0, vy: 0 }, o); c.sitT = 0; c.droopT = 0; c.sleepT = 0; c.tired = 0; Object.assign(c.target, { happy: 1, smile: 1.2, eyeOpen: 1.05, blush: 0.9, brow: 0, tears: 0, sweat: 0, mouth: 0, pupil: 1, cat: 1 }); c.lookAt.set(0, 0); }
  /** Réaction cartoon au choc : jamais de blessure, juste « ouf ! » ou « wiii ! ». */
  squeal(s) { const c = this.c; if (s > 12) { c.express({ happy: 0, eyeOpen: 1.35, mouth: 1, smile: 0.5, pupil: 0.8 }, 0.45); this.G.audio.voice('surprised', 1); } else if (s > 5) c.express({ happy: 1, smile: 1.6, mouth: 0.7 }, 0.5); }
  dentAt(px, py, nx, ny, s, z = 0.45) { this.c.impact(px, py, z, nx, ny, s); }
  pts(n, x, y, label, z = 0.3) { n = Math.round(n); this.score += n; this.G.ui.pop(`+${fmt(n)}`, this.G.engine.toScreen(new THREE.Vector3(x, y, z)), label); }
  finish(extra = {}) { if (this.over) return; this.over = true; this.G.endMini({ id: this.id, score: Math.round(this.score), ...extra }); }
  track(sx, sy) { const t = performance.now() / 1000; this.path.push([sx, sy, t]); while (this.path.length > 2 && t - this.path[0][2] > 0.1) this.path.shift(); }
  /** Vitesse du doigt à l'écran (px/s) sur les 100 dernières millisecondes. */
  fingerV() { const p = this.path; if (p.length < 2) return [0, 0]; const a = p[0], b = p[p.length - 1]; const dt = Math.max(0.016, b[2] - a[2]); return [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt]; }
  dispose() { this.G.engine.scene.remove(this.group); }
  down() {} move() {} up() {} onImpact() {}
}

// =============================== BOXE ===============================
// Le punching-ball est un Mimo en mousse monté sur ressort. Taper = direct ; glisser à travers = crochet ;
// glisser vers le haut = uppercut. La vitesse du doigt donne la force ; frapper quand il revient vers toi = contre.
export class Boxe extends Mini {
  constructor(G) {
    super(G, 'boxe'); const r = this.room; this.foam = r.foamMimo(); this.foam.root.visible = this.foam.shadowM.visible = true; r.th = 0; r.w = 0;
    // Pendant la partie, le punching-ball passe au centre et grandit un peu : c'est lui la vedette
    r.bagX = (r.L0 + r.R0) / 2 - 0.6; r.standG.position.x = r.bagX; this.foam.size = this.foam.sizeT = 0.74;
    this.combo = 0; this.lastHit = -9; this.hits = 0; this.best = 0; this.counters = 0; this.supers = 0; this.heat = 0;
    this.gloves = [-1, 1].map((sd) => { const g = glove(sd < 0 ? '#ff4d6d' : '#4d8dff'); g.scale.set(-sd, 1, 1); this.group.add(g); return { g, sd, t: 1, x: 0, y: 0 }; });
    // Le vrai Mimo regarde depuis le banc et encourage
    const cb = this.cb; cb.ghost = true; cb.grav = 0; cb.vx = cb.vy = 0; this.c.size = this.c.sizeT = 0.7; cb.r = this.c.radius(); r.bench.position.x = r.R0 - 0.55; cb.x = this.ox + r.bench.position.x; cb.y = 0.6 + cb.r * 0.75; this.mimoZ = r.bench.position.z + 0.1; this.c.sitT = 1;
  }
  center() { return this.room.foamPos(); }
  down(sx, sy) { this.path = []; this.track(sx, sy); if (this.ready > 0 || this.over) return; const w = this.G.engine.toWorld(sx, sy); this.p = { x: w.x, y: w.y, t: this.t, fired: false, lx: w.x, ly: w.y }; }
  move(sx, sy) {
    this.track(sx, sy); const p = this.p; if (!p || p.fired || this.ready > 0) return; const w = this.G.engine.toWorld(sx, sy); const c = this.center(), R = this.foam.radius() * 1.05;
    const [vsx, vsy] = this.fingerV(); const k = this.G.engine.Hfull / this.G.engine.h; const vx = vsx * k, vy = -vsy * k; const sp = Math.hypot(vx, vy);
    // Le doigt traverse le punching-ball assez vite : coup de poing
    const ex = w.x - p.lx, ey = w.y - p.ly; const L2 = ex * ex + ey * ey || 1e-6; const tt = clamp(((c.x - p.lx) * ex + (c.y - p.ly) * ey) / L2); const qx = p.lx + ex * tt, qy = p.ly + ey * tt;
    if (sp > 4 && Math.hypot(qx - c.x, qy - c.y) < R) { p.fired = true; this.punch(qx, qy, vx, vy, sp); }
    p.lx = w.x; p.ly = w.y;
  }
  up() { const p = this.p; this.p = null; if (!p || p.fired || this.ready > 0 || this.over) return; const c = this.center(); if (Math.hypot(p.x - c.x, p.y - c.y) < this.foam.radius() * 1.2 && this.t - p.t < 0.4) { const d = Math.sign(c.x - p.x) || 1; this.punch(p.x, p.y, d * 7, 0, 7, 'jab'); } }
  punch(x, y, vx, vy, sp, forced) {
    const G = this.G, r = this.room, f = this.foam; const c = this.center(); const R = f.radius();
    const type = forced || (vy > Math.abs(vx) * 1.1 ? 'upper' : 'hook'); const k = clamp(sp / 14, 0.35, 1.5); const dir = type === 'upper' ? (Math.sign(c.x - x) || 1) * 0.4 : Math.sign(vx) || 1;
    let nx = x - c.x, ny = y - c.y; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; const px = c.x + nx * R, py = c.y + ny * R;
    const counter = r.w * dir < -1.2; const head = py > c.y + R * 0.25; const superP = this.heat >= 1;
    if (this.t - this.lastHit < 1.0) this.combo++; else this.combo = 1; this.lastHit = this.t; this.best = Math.max(this.best, this.combo); this.hits++;
    const mult = Math.min(4, 1 + (this.combo - 1) * 0.2) * (counter ? (G.lv('sac') >= 2 ? 3 : 2) : 1) * (head ? 1.3 : 1) * (superP ? 3 : 1);
    const base = { jab: 6, hook: 9, upper: 11 }[type]; const pts = base * (0.6 + 0.6 * k) * mult;
    // Physique : impulsion angulaire, écrasement de la mousse au point d'impact
    r.w += dir * k * (type === 'upper' ? 2.5 : 5.5) * (superP ? 2 : 1); f.impact(px, py, 0.45, -nx, -ny, 8 + k * 14 * (superP ? 1.8 : 1)); f.kick(type === 'upper' ? 10 * k : -7 * k); f.express(k > 1 || superP ? { happy: 0, eyeOpen: 1.35, mouth: 1, smile: 0.4 } : { happy: 1, smile: 1.5, mouth: 0.6 }, 0.4);
    G.audio.play('foam', { k: clamp(k / 1.3) }); G.haptic(k > 1 || superP ? 'strong' : 'soft'); G.engine.shake(1 + k * 2 + (superP ? 4 : 0));
    G.engine.particles.burst(new THREE.Vector3(px, py, 0.6), Math.round(2 + k * 3), { shape: k > 1 ? 'star' : 'dot', color: [0xffffff, 0xffe8a0], speed: 2 + k * 3, dir: [dir, 0.3, 0.4], spread: 0.8, g: 6, life: 0.4, size: 0.12 + k * 0.06, additive: false });
    if (k > 1.15 || superP) { G.hitstop = Math.max(G.hitstop, 0.05); }
    const gl = this.gloves[dir > 0 ? 0 : 1]; gl.t = 0.3; gl.x = px; gl.y = py; gl.type = type;
    this.pts(pts, px, py + 0.5, [superP ? 'Super coup' : '', counter ? 'Contre' : '', head ? 'Tête' : '', { jab: 'Direct', hook: 'Crochet', upper: 'Uppercut' }[type]].filter(Boolean).slice(0, 2).join(' · '));
    if (counter) { this.counters++; G.discover('contre', 'Premier contre'); }
    if (superP) { this.heat = 0; this.supers++; G.slowmo(0.25, 0.35); G.ui.word('SUPER !', G.engine.toScreen(new THREE.Vector3(px, py + 0.6, 0.5)), 0.8, '#ff6fae'); } else this.heat = Math.min(1, this.heat + 0.1 * (counter ? 2 : 1));
    if (this.combo >= 3) G.ui.combo(this.combo, Math.min(4, 1 + (this.combo - 1) * 0.2));
    if (this.combo >= 4) { this.c.cheer = 1.2; this.c.express({ happy: 1, smile: 1.5, mouth: 0.8 }, 1); }
  }
  update(dt, t) {
    this.t += dt; const G = this.G, r = this.room; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) { this.go = true; this.t = 0; } }
    r.swingFoam(dt, t); const c = this.center();
    for (const gl of this.gloves) { gl.t = Math.min(1, gl.t + dt / 0.22); const out = gl.t < 0.45 ? Math.sin((gl.t / 0.45) * Math.PI / 2) : 1 - (gl.t - 0.45) / 0.55; const sd = gl.sd; const Bd = G.engine.bounds;
      const rest = new THREE.Vector3(this.ox + (sd < 0 ? Bd.l - 1.3 : Bd.r + 1.3), c.y - 0.4, 0.7), hit = new THREE.Vector3(gl.x + sd * 0.2, gl.y, 0.6); gl.g.position.copy(rest.lerp(hit, gl.t < 1 ? out : 0)); gl.g.rotation.z = gl.type === 'upper' ? sd * 0.9 * out : 0; }
    this.c.lookAt.set(clamp((c.x - this.cb.x) / 3, -1, 1), 0.3); this.c.sitT = 1;
    G.ui.hud({ time: Math.max(0, this.cfg.dur - (this.go ? this.t : 0)), score: this.score, gauge: this.heat, streak: this.combo >= 2 ? `Combo ×${this.combo}` : '', hint: this.first && this.hits < 3 ? 'Tape le punching-ball, ou glisse le doigt à travers pour un crochet' : '' });
    if (this.go && this.t >= this.cfg.dur) { G.audio.play('whistle'); this.finish({ combo: this.best, supers: this.supers, counters: this.counters }); }
  }
  dispose() { super.dispose(); const r = this.room; r.th = 0; r.w = 0; this.c.sitT = 0; this.foam.size = this.foam.sizeT = 0.6; r.refresh(); }
}

// =============================== BASKETBALL ===============================
// Mimo est le ballon. On l'attrape, on le lance. Aucune trajectoire affichée : à toi de trouver l'angle et la force.
export class Basket extends Mini {
  constructor(G) {
    super(G, 'basket'); const r = this.room; this.streak = 0; this.baskets = 0; this.bestStreak = 0; this.phase = 'ready'; this.netK = 0; this.shake = 0; this.shots = 0;
    this.hx0 = this.ox + r.hoopX; this.hx = this.hx0; this.hy = r.hoopY; this.hw = 0.82; this.mobile = G.lv('panier') >= 2;
    const P = G.physics; this.segs = [P.seg(0, 0, 0, 0, { kind: 'rim', group: 'bk', bounce: 0.5, r: 0.07 }), P.seg(0, 0, 0, 0, { kind: 'rim', group: 'bk', bounce: 0.5, r: 0.07 }), P.seg(0, 0, 0, 0, { kind: 'board', group: 'bk', bounce: 0.6, r: 0.06 })]; this.placeHoop();
    this.mascot(0.42, { bounce: 0.62, friction: 0.6, drag: 0.03, m: 0.6 }); this.line = this.hx0 - 2.1; this.respawn(true);
  }
  placeHoop() { const [a, b, bd] = this.segs, x = this.hx, y = this.hy; a.ax = a.bx = x - this.hw; a.ay = a.by = y; b.ax = b.bx = x + this.hw; b.ay = b.by = y; bd.ax = bd.bx = x + 0.95; bd.ay = y - 0.3; bd.by = y + 1.6; this.room.hoopG.position.x = x - this.ox; }
  spot() { const box = this.G.sandbox.box; return rand(box.l + 0.8, Math.max(box.l + 0.9, this.line - 0.5)); }
  respawn(now) { const b = this.cb; this.phase = 'ready'; this.rim = false; this.scored = false; if (now) { b.x = this.spot(); b.y = b.r + 0.02; b.vx = b.vy = 0; } }
  /** Mimo revient tout seul en sautillant vers la zone de tir. */
  hopBack() { const b = this.cb; this.phase = 'return'; const tx = this.spot(); const T = 0.85; b.vx = (tx - b.x) / T; b.vy = (b.r + 0.05 - b.y) / T + 11 * T; b.av = -b.vx * 2; this.retT = T + 0.3; this.c.express({ happy: 1, smile: 1.4, mouth: 0.5 }, 0.8); this.G.audio.play('boing'); }
  down(sx, sy) { this.path = []; this.track(sx, sy); if (this.ready > 0 || this.over) return; const b = this.cb, w = this.G.engine.toWorld(sx, sy); if (!['ready', 'loose'].includes(this.phase) || Math.hypot(b.x - w.x, b.y - w.y) > b.r + 0.6 || b.x > this.line + 0.4) return;
    this.phase = 'hold'; b.held = true; b.holdK = 26; b.tx = b.x; b.ty = b.y; this.off = [b.x - w.x, b.y - w.y]; this.c.kick(-6); this.G.audio.play('touch'); this.G.haptic('tick'); this.c.express({ happy: 1, smile: 1.4, mouth: 0.5 }, 0.6); }
  move(sx, sy) { this.track(sx, sy); if (this.phase !== 'hold') return; const b = this.cb, w = this.G.engine.toWorld(sx, sy); b.tx = Math.min(w.x + this.off[0] * 0.5, this.line); b.ty = Math.max(w.y + this.off[1] * 0.5, b.r * 0.7); }
  up() {
    if (this.phase !== 'hold') return; const b = this.cb, E = this.G.engine; b.held = false; const [vsx, vsy] = this.fingerV(); const k = E.Hfull / E.h; let vx = vsx * k, vy = -vsy * k; const sp = Math.hypot(vx, vy); if (sp > 21) { vx *= 21 / sp; vy *= 21 / sp; }
    this._spot = b.x; if (sp < 3) { this.phase = 'loose'; return; } b.vx = vx; b.vy = vy; b.av = -vx * 1.5; this.phase = 'shot'; this.shotT = 0; this.rim = false; this.scored = false; this.prevY = b.y; this.shots++; this.G.audio.play('throw'); this.c.express({ happy: 1, smile: 1.6, mouth: 1 }, 1); this.G.audio.voice('happy', 1);
  }
  update(dt, t) {
    this.t += dt; const G = this.G, b = this.cb, r = this.room; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) { this.go = true; this.t = 0; } }
    if (this.mobile) { this.hx = this.hx0 - 0.9 + Math.sin(t * 0.7) * 0.9; this.placeHoop(); }
    this.netK = Math.max(0, this.netK - dt * 1.6); this.shake = Math.max(0, this.shake - dt * 3);
    for (const { st, a } of r.strands) { st.scale.y = 1 + Math.sin(this.netK * 12) * this.netK * 0.5; st.rotation.y = Math.sin(this.netK * 18 + a) * this.netK * 0.3; } r.ringG.rotation.z = Math.sin(t * 40) * this.shake * 0.05;
    if (this.phase === 'shot') { this.shotT += dt; const inX = Math.abs(b.x - this.hx) < this.hw - 0.15; if (this.prevY >= this.hy && b.y < this.hy && inX && b.vy < 0) this.score1(); this.prevY = b.y;
      if (this.scored ? this.shotT - this.scoredAt > 1.0 : (b.ground && this.shotT > 1.2) || this.shotT > 4) { if (!this.scored) { this.streak = 0; G.audio.play('deny'); } this.hopBack(); } }
    if (this.phase === 'loose' && b.ground && b.x > this.line + 0.3) this.hopBack();
    if (this.phase === 'return') { this.retT -= dt; if (this.retT <= 0 && b.ground) this.respawn(); }
    this.c.lookAt.set(this.phase === 'hold' ? 0.8 : 0, this.phase === 'hold' ? 0.5 : 0);
    const mult = this.multNow(); G.ui.hud({ time: Math.max(0, this.cfg.dur - (this.go ? this.t : 0)), score: this.score, streak: this.streak >= 2 ? `Série ×${String(mult).replace('.', ',')}` : '', hint: this.first && this.baskets === 0 && this.shots < 3 ? 'Attrape Mimo et lance-le dans le panier' : '' });
    if (this.go && this.t >= this.cfg.dur && this.phase !== 'shot') { G.audio.play('whistle'); this.finish({ baskets: this.baskets, streak: this.bestStreak }); }
  }
  multNow() { return Math.min(4, 1 + Math.max(0, this.streak - 1) * 0.5); }
  score1() {
    const G = this.G, E = G.engine; if (this.scored) return; this.scored = true; this.scoredAt = this.shotT; this.streak++; this.baskets++; this.bestStreak = Math.max(this.bestStreak, this.streak);
    const far = this.hx - this.lastSpot > 4.5; const swish = !this.rim; const pts = (100 + (far ? 50 : 0)) * (swish ? 1.5 : 1) * this.multNow() * (this.mobile ? 2 : 1);
    this.pts(pts, this.hx, this.hy + 1.2, [swish ? 'Sans toucher' : 'Panier', far ? 'de loin' : '', this.streak >= 2 ? `série ×${this.streak}` : ''].filter(Boolean).join(' · ')); this.netK = 1; this.cb.vy *= 0.5; this.cb.vx *= 0.3;
    G.audio.play(swish ? 'swish' : 'coin'); G.haptic('strong'); E.shake(2); if (swish) { G.ui.word('SWISH !', E.toScreen(new THREE.Vector3(this.hx, this.hy + 0.6, 0)), 0.6, '#4d8dff'); G.slowmo(0.35, 0.3); }
    this.c.express({ happy: 1, smile: 1.6, mouth: 0.9, blush: 1.2 }, 1.4); G.discover('panier', 'Premier panier');
  }
  onImpact(a, b, s, px, py, nx, ny, seg) {
    const cb = this.cb; if (a !== cb && b !== cb) return; const sg = a === cb ? 1 : -1; this.dentAt(px, py, -nx * sg, -ny * sg, s * 1.3); this.squeal(s);
    if (seg?.kind === 'rim') { this.rim = true; this.shake = Math.min(1, s / 10); this.G.audio.play('rim'); this.G.haptic('tick'); } else if (seg?.kind === 'board') this.G.audio.play('board'); else if (s > 3) this.G.audio.play('dribble', { k: Math.min(1, s / 12) });
  }
  dispose() { super.dispose(); const G = this.G; G.physics.clearSegs('bk'); this.room.hoopG.position.x = this.room.hoopX; }
  get lastSpot() { return this._spot ?? this.cb.x; }
}

// =============================== BASEBALL ===============================
// La machine lance Mimo. Tu tiens la batte : elle suit ton doigt (gauche = garde, droite = frappe). Balaye de gauche à droite
// au bon moment. La vitesse de la batte au point de contact donne l'envol ; les rebonds comptent aussi.
export class Baseball extends Mini {
  constructor(G) {
    super(G, 'baseball'); this.pitch = 0; this.phase = 'wait'; this.total = 0; this.best = 0; this.bounces = 0; this.restT = 0; this.results = []; this.alu = G.lv('batte') >= 2;
    const g = this.group; const W = 700; const E = G.engine; outdoor(g, FX, W);
    const dirt = new THREE.Mesh(new THREE.CircleGeometry(3, 32), std('#e8b07a', { roughness: 1 })); dirt.rotation.x = -Math.PI / 2; dirt.scale.y = 0.5; dirt.position.set(FX, 0.01, -0.5); g.add(dirt);
    const plate = new THREE.Mesh(new THREE.CircleGeometry(0.4, 5), std('#ffffff')); plate.rotation.x = -Math.PI / 2; plate.position.set(FX - 0.6, 0.02, 0.2); g.add(plate);
    for (let m = 25; m < 600; m += 25) { const x = FX + m / 1.5; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2, 8), std('#ffffff')); post.position.set(x, 1, -2.5); g.add(post);
      const sign = new THREE.Mesh(roundBox(1.4, 0.7, 0.1, 0.06), std(0xffffff, { map: canvasTex(128, 64, (c) => { c.fillStyle = m % 100 ? '#ffd36b' : '#ff7aa2'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#4a2a5e'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText(`${m} m`, 64, 46); }) })); sign.position.set(x, 2.2, -2.5); g.add(sign); }
    const st = new THREE.Mesh(new THREE.PlaneGeometry(W, 4), std(0xffffff, { map: standsTex(W) })); st.position.set(FX + W / 2 - 40, 2, -9); g.add(st);
    const board = new THREE.Mesh(roundBox(5, 2.6, 0.3, 0.12), std('#ff9fd0')); board.position.set(FX + 2, 6.4, -8.5); g.add(board); const face = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), new THREE.MeshBasicMaterial({ map: canvasTex(256, 128, (c) => { c.fillStyle = '#5a3a72'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#ffd36b'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('RECORD', 128, 46); c.fillStyle = '#fff'; c.font = 'bold 46px sans-serif'; c.fillText(`${G.s.rec.bbDist || 0} m`, 128, 102); }) })); face.position.set(FX + 2, 6.4, -8.25); g.add(face);
    for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5, 8), std('#ffffff')); leg.position.set(FX + 2 + sd * 2, 2.5, -8.6); g.add(leg); }
    this.items = []; let x = FX + 18; while (x < FX + 380) { x += rand(14, 26); this.addBalloon(x); }
    // Batteur : pivot dans les mains, longueur utile 1,45
    this.pv = { x: FX - 1.0, y: 0.5 }; this.BL = 1.45; this.a = 2.6; this.target = 2.6; this.omega = 0; this.grab = false;
    this.bat = makeBat(this.alu); this.bat.scale.setScalar(0.72); this.bat.position.set(this.pv.x, this.pv.y, 0.15); g.add(this.bat);
    this.swoosh = new THREE.Mesh(new THREE.RingGeometry(0.5, 1.55, 24, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.swoosh.position.set(this.pv.x, this.pv.y, 0.1); g.add(this.swoosh);
    this.zone = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.45, 32), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.35, depthWrite: false })); this.zone.position.set(this.pv.x, this.pv.y + 1.15, 0.05); g.add(this.zone);
    this.machine = makeMachine(); this.machine.position.set(FX + 3.4, 0, -0.2); this.machine.rotation.y = 0; g.add(this.machine);
    const P = G.physics; P.clearSegs('room'); P.seg(FX - 30, 0, FX + 800, 0, { kind: 'floor', group: 'bb', friction: 0.35, bounce: 0.9 }); P.seg(FX - 3.2, -1, FX - 3.2, 30, { kind: 'wall', group: 'bb' });
    this.mascot(0.3, { bounce: 0.6, friction: 0.4, drag: 0.02, m: 0.4, grav: 0 }); this.camX = this.baseCam(); E.follow = { off: new THREE.Vector3(this.camX, 0, 0) };
    G.world.setIndoor(FX); E.scene.background = new THREE.Color('#9fd8ff'); E.scene.fog.color.set('#bfe6ff'); E.scene.fog.near = 40; E.scene.fog.far = 140;
    this.nextPitch(1.4);
  }
  baseCam() { return FX + 0.9 + Math.max(0, 6 - this.G.engine.bounds.w) * 0.1; }
  addBalloon(x) { const it = { k: 'balloon', x, y: rand(2, 6), done: false }; const m = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), std(pick(['#ff7aa2', '#7fd8ff', '#9fe39a', '#ffb07a']), { roughness: 0.2 })); b.scale.y = 1.15; m.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2, 4), std('#ffffff')); s.position.y = -1.6; m.add(s); m.position.set(x, it.y, 0); this.group.add(m); it.m = m; this.items.push(it); }
  mouth() { return { x: this.machine.position.x - 0.35, y: 0.95 }; }
  nextPitch(delay = 0.8) { const b = this.cb; this.pitch++; this.phase = 'wait'; this.bounces = 0; this.restT = 0; this.waitT = delay; b.grav = 0; b.vx = b.vy = 0; b.av = 0; b.ghost = true; for (const it of this.items) { it.done = false; it.m.visible = true; } this.c.express({ happy: 1, smile: 1.3 }, 1); }
  down(sx, sy) { this.grab = true; this.aimAt(sx, sy); this.G.audio.play('tick'); }
  move(sx, sy) { if (this.grab) this.aimAt(sx, sy); }
  up() { this.grab = false; this.follow = 0.3; } // accompagnement : la batte termine son geste
  /** La batte suit la position horizontale du doigt : à gauche, en garde ; à droite, frappe terminée (jouable d'une main). */
  aimAt(sx) { const a = clamp(3.0 - (sx / this.G.engine.w) * 3.7, -0.5, 3.05); if (a < this.target - 0.05) this.target = Math.max(-0.5, a - 0.25); else this.target = a; } // un geste vers l'avant est prolongé un peu (élan)
  update(dt, t) {
    this.t += dt; const G = this.G, b = this.cb, E = G.engine, c = this.c;
    // Batte : suit le doigt (vitesse angulaire limitée), revient en garde quand on lâche
    const prev = this.a; this.follow = Math.max(0, (this.follow || 0) - dt); const act = this.grab || this.follow > 0; const tgt = act ? this.target : 2.6; const maxW = act ? 34 : 5; const da = clamp(tgt - this.a, -maxW * dt, maxW * dt); this.a += da; this.omega = dt > 0 ? (this.a - prev) / dt : 0;
    this.bat.rotation.z = this.a - Math.PI / 2; this.swoosh.material.opacity = clamp((Math.abs(this.omega) - 8) / 30) * 0.35; this.swoosh.rotation.z = this.a - Math.PI / 2;
    if (this.phase === 'pitch') this.contact(prev, this.a);
    const near = this.phase === 'pitch' && b.x < this.pv.x + 2; this.zone.material.opacity = near ? 0.5 + Math.sin(t * 20) * 0.25 : 0.2;
    const w1 = this.machine.userData.w1, w2 = this.machine.userData.w2; w1.rotation.y += dt * 20; w2.rotation.y -= dt * 20;
    if (this.phase === 'wait') { this.waitT -= dt; const m = this.mouth(); b.x = m.x + 0.4; b.y = m.y + 0.35; b.vx = b.vy = 0; c.lookAt.set(-1, 0); if (this.waitT < 0.5 && !this.wound) { this.wound = true; G.audio.play('whirr'); c.express({ eyeOpen: 1.3, mouth: 0.6, happy: 0 }, 0.6); }
      if (this.waitT <= 0) { this.wound = false; this.phase = 'pitch'; b.ghost = false; b.grav = 0.45; b.x = m.x; b.y = m.y; const tx = this.pv.x, ty = this.pv.y + 1.15; b.vx = -(5.6 + this.pitch * 0.8) * rand(0.95, 1.06); const T = (b.x - tx) / -b.vx; b.vy = (ty - b.y + 0.5 * 22 * b.grav * T * T) / T; b.av = 8; G.audio.play('clunk'); E.shake(1.5); c.express({ happy: 1, smile: 1.6, mouth: 1 }, 1); } }
    if (this.phase === 'pitch' && b.x < this.pv.x - 1.6) { this.phase = 'missed'; G.audio.play('deny'); this.results.push(0); c.express({ smile: 0.4, eyeOpen: 0.8 }, 1); G.tw.at(1.1, () => this.afterPitch()); }
    if (this.phase === 'fly' || this.phase === 'rest') this.fly(dt);
    if (this.phase === 'fly' && !b.ground) b.av = -Math.hypot(b.vx, b.vy) * 1.5;
    const live = this.phase === 'fly' || this.phase === 'rest'; const tx = live ? b.x + E.bounds.w * 0.1 : this.baseCam(); this.camX = damp(this.camX, tx, live ? 9 : 4, dt);
    E.follow.off.set(this.camX, Math.max(0, b.y - E.bounds.top * 0.7), this.phase === 'fly' ? Math.min(6, b.speed * 0.1) : 0); G.world.setIndoor(this.camX);
    G.ui.hud({ time: null, label: `Lancer ${Math.min(this.pitch, this.cfg.pitches)}/${this.cfg.pitches}`, score: this.total + (live ? this.live() : 0), dist: live ? `${this.dist()} m${this.bounces ? ` · ${this.bounces} rebond${this.bounces > 1 ? 's' : ''}` : ''}` : '', hint: this.first && this.pitch === 1 && !live ? 'Glisse le doigt de gauche à droite au moment où Mimo arrive' : '' });
  }
  /** Contact batte-Mimo : test balayé entre l'angle précédent et l'angle actuel de la batte. */
  contact(a0, a1) {
    const G = this.G, b = this.cb, E = G.engine; const dx = b.x - this.pv.x, dy = b.y - this.pv.y; const d = Math.hypot(dx, dy); if (d < 0.3 || d > this.BL + b.r) return;
    const ang = Math.atan2(dy, dx); const tol = b.r / d; const lo = Math.min(a0, a1) - tol, hi = Math.max(a0, a1) + tol; if (ang < lo || ang > hi) return;
    const w = this.omega; const rc = clamp(d, 0.3, this.BL); const ux = -Math.sin(ang) * w * rc, uy = Math.cos(ang) * w * rc; const sg = Math.sign(w) || 1; const nx = -Math.sin(ang) * sg, ny = Math.cos(ang) * sg;
    const rvx = b.vx - ux, rvy = b.vy - uy; const vn = rvx * nx + rvy * ny; if (vn >= 0) return;
    const e = 0.6; let vx = b.vx - (1 + e) * vn * nx, vy = b.vy - (1 + e) * vn * ny; const sweet = clamp(1 - Math.abs(rc - 1.15) / 0.8); const k = (0.65 + 0.35 * sweet) * (this.alu ? 1.25 : 1); vx *= k; vy *= k; const sp = Math.hypot(vx, vy); if (sp > 48) { vx *= 48 / sp; vy *= 48 / sp; }
    b.x = this.pv.x + Math.cos(ang) * d + nx * 0.12; b.y = this.pv.y + Math.sin(ang) * d + ny * 0.12; b.vx = vx; b.vy = vy; b.grav = 0.7; this.phase = vx > 2 ? 'fly' : 'pitch'; this.hitSp = Math.hypot(vx, vy);
    const q = clamp(this.hitSp / 34); this.dentAt(b.x - nx * b.r, b.y - ny * b.r, nx, ny, 10 + q * 20); this.c.kick(-10 * q);
    G.audio.play('smack', { k: q }); E.shake(2 + q * 5); G.haptic('strong'); G.hitstop = 0.03 + q * 0.04;
    if (this.phase === 'fly') { this.c.express({ happy: 1, smile: 1.6, mouth: 1, blush: 1.2 }, 2.5); G.audio.voice('happy', 2); if (sweet > 0.8 && q > 0.6) { G.ui.word('PARFAIT !', E.toScreen(new THREE.Vector3(b.x, b.y + 0.6, 0.4)), 0.8, '#ff6fae'); G.slowmo(0.25, 0.35); G.audio.play('crowd', { k: 1 }); } G.discover('homerun', 'Mimo s\'envole'); }
  }
  live() { return this.dist() * 10 + this.bounces * (this.alu ? 25 : 15); }
  fly(dt) {
    const G = this.G, b = this.cb;
    for (const it of this.items) { if (it.done) continue; if (Math.hypot(b.x - it.x, b.y - it.y) < 0.55 + b.r) { it.done = true; b.vy = Math.max(b.vy, 7); this.bounces++; G.audio.play('pop'); it.m.visible = false; this.c.express({ happy: 1, smile: 1.6, mouth: 1 }, 0.8); } }
    if (this.phase === 'fly' && b.ground && b.speed < 0.45) { this.restT += dt; if (this.restT > 0.5) this.land(); } else this.restT = 0;
    if (b.x > FX + 790 && this.phase === 'fly') this.land();
  }
  onImpact(a, b, s, px, py, nx, ny, seg) {
    const cb = this.cb; if (a !== cb && b !== cb) return; const sg = a === cb ? 1 : -1; this.dentAt(px, py, -nx * sg, -ny * sg, s * 1.2); this.squeal(s);
    if (this.phase === 'fly' && seg?.kind === 'floor' && s > 3) { this.bounces++; this.G.audio.play('boing', { k: Math.min(1, s / 15) }); this.G.haptic('tick'); this.G.ui.pop(`Rebond ${this.bounces}`, this.G.engine.toScreen(new THREE.Vector3(cb.x, cb.y + 0.8, 0.3))); }
    else if (s > 3) this.G.audio.play('thump', { k: Math.min(1, s / 15) });
  }
  dist() { return Math.max(0, Math.round((this.cb.x - FX) * 1.5)); }
  land() { const G = this.G; this.phase = 'rest'; const d = this.dist(); const sc = this.live(); this.total += sc; this.score = this.total; this.results.push(d); const rec = d > (G.s.rec.bbDist || 0); if (rec) G.s.rec.bbDist = d; G.ui.banner(`${d} m`, `${this.bounces} rebond${this.bounces > 1 ? 's' : ''} · ${fmt(sc)}${rec ? ' · record !' : ''}`); G.audio.play(rec ? 'perfect' : 'coin'); this.best = Math.max(this.best, d); this.c.express({ squint: 0.6, happy: 1, smile: 1.2 }, 1.5); G.tw.at(1.8, () => this.afterPitch()); }
  afterPitch() { if (this.over) return; if (this.pitch >= this.cfg.pitches) { this.score = this.total; this.finish({ best: this.best }); return; } this.phase = 'back'; this.G.tw.at(0.6, () => this.nextPitch(1.1)); }
}

// =============================== BOWLING ===============================
// Vue derrière la piste. Mimo, roulé en boule, part de l'endroit où tu poses le doigt ; glisse vers le haut :
// la direction du geste donne l'angle, sa vitesse la puissance. Trois manches de deux lancers.
export class Bowling extends Mini {
  constructor(G) {
    super(G, 'bowling'); const g = this.group; const E = G.engine; this.wax = G.lv('quilles') >= 2; this.frame = 1; this.roll = 1; this.phase = 'aim'; this.strikes = 0; this.spares = 0; this.knocked = 0;
    const lane = canvasTex(128, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f2c98e' : '#ecc086'; c.fillRect(i * 16, 0, 16, 256); } c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(0, 0, 128, 256); for (let i = 0; i < 5; i++) { c.fillStyle = '#ff7aa2'; c.beginPath(); c.moveTo(24 + i * 20, 70); c.lineTo(30 + i * 20, 84); c.lineTo(18 + i * 20, 84); c.fill(); } }, [1, 3]);
    const L = 16; this.LW = 0.82; this.PZ = -11.2; this.END = -12.6;
    const plank = new THREE.Mesh(new THREE.PlaneGeometry(this.LW * 2, L), std(0xffffff, { map: lane, roughness: 0.25, metalness: 0.05 })); plank.rotation.x = -Math.PI / 2; plank.position.set(BX, 0, -L / 2 + 2); plank.receiveShadow = true; g.add(plank);
    for (const sd of [-1, 1]) { const gut = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, L, 12, 1, true, Math.PI / 2, Math.PI), std('#b8bcc8', { roughness: 0.3, metalness: 0.4, side: THREE.DoubleSide })); gut.rotation.x = Math.PI / 2; gut.rotation.y = Math.PI; gut.position.set(BX + sd * (this.LW + 0.17), 0.02, -L / 2 + 2); g.add(gut);
      const wall = new THREE.Mesh(roundBox(0.12, 0.35, L, 0.04), std('#4a8dff')); wall.position.set(BX + sd * (this.LW + 0.4), 0.17, -L / 2 + 2); g.add(wall); }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 40), std('#5a3a72', { roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.position.set(BX, -0.02, -8); g.add(floor);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), std('#2b1d3a', { roughness: 1 })); back.position.set(BX, 3, this.END - 0.8); g.add(back);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (c) => { c.fillStyle = '#ff7aa2'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#fff'; c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MIMO BOWL', 256, 68); }) })); sign.position.set(BX, 3.2, this.END - 0.7); g.add(sign);
    for (const sd of [-1, 1]) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(30, 6), std(sd < 0 ? '#ffd9e6' : '#bfe6ff', { roughness: 1 })); wl.rotation.y = -sd * Math.PI / 2; wl.position.set(BX + sd * 3.5, 3, -8); g.add(wl); }
    for (let i = 0; i < 6; i++) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffd36b : 0xff9fd0 })); lamp.position.set(BX + (i % 2 ? 1.6 : -1.6), 2.6, -1 - i * 2.2); g.add(lamp); }
    this.pins = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= k; i++) { const m = makePin(); g.add(m); this.pins.push({ m, x0: (i - k / 2) * 0.3, z0: this.PZ - k * 0.27 }); } this.rack(true);
    this.mascot(0.3, { ghost: true, grav: 0 }); this.mx = 0; this.mz = 0; this.vx = 0; this.vz = 0; this.spin = 0; this.place();
    E.punch = 1; E.scene.background = new THREE.Color('#2b1d3a'); E.scene.fog.color.set('#2b1d3a'); E.scene.fog.near = 25; E.scene.fog.far = 60; G.world.setIndoor(BX); this.camZ = 4.4; this.cam(0, true);
  }
  rack(all) { for (const p of this.pins) { if (all) { p.gone = false; p.down = false; } if (p.gone) { p.m.visible = false; continue; } p.x = p.x0; p.z = p.z0; p.vx = p.vz = 0; p.down = false; p.fall = 0; p.ax = 0; p.az = 1; p.y = 0; p.m.visible = true; p.m.position.set(BX + p.x, 0, p.z); p.m.rotation.set(0, 0, 0); } }
  standing() { return this.pins.filter((p) => !p.gone && !p.down); }
  place() { const b = this.cb, r = b.r; b.x = BX + this.mx; b.y = r + (this.gutter ? -0.12 : 0); b.vx = b.vy = 0; this.mimoZ = this.mz; }
  cam(dt, snap) { const E = this.G.engine; wideFov(E); const z = clamp(this.mz + 4.4, this.END + 5.2, 4.4); this.camZ = snap ? z : damp(this.camZ, z, 4, dt); const low = clamp((4.4 - this.camZ) / 10); E.punchPos.set(BX + this.mx * 0.25, 2.6 - low * 0.6, this.camZ); E.punchLook.set(BX + this.mx * 0.1, 0, this.camZ - 6.5); }
  down(sx, sy) { this.path = []; this.track(sx, sy); if (this.ready > 0 || this.over || this.phase !== 'aim') return; this.aiming = true; this.setLane(sx); }
  setLane(sx) { this.mx = clamp(((sx / this.G.engine.w) - 0.5) * 2.2, -0.55, 0.55); this.place(); }
  move(sx, sy) { this.track(sx, sy); if (!this.aiming) return; const p = this.path; if (p.length > 1 && Math.abs(p[p.length - 1][1] - p[0][1]) < 12) this.setLane(sx); }
  up() {
    if (!this.aiming) return; this.aiming = false; const [vsx, vsy] = this.fingerV(); const H = this.G.engine.h; if (-vsy < H * 0.5) { if (this.first) this.G.ui.hint('Glisse vers le haut pour lancer Mimo', 'hand'); return; } this.G.ui.hint(null);
    const sp = clamp(-vsy / H * 3.2, 4.5, 13) * (this.wax ? 1.12 : 1); const ang = clamp(Math.atan2(vsx, -vsy), -0.22, 0.22); this.vx = Math.sin(ang) * sp; this.vz = -Math.cos(ang) * sp; this.phase = 'roll'; this.rollT = 0; this.hitAny = false; this.gutter = false;
    this.G.audio.play('roll', { k: sp / 13 }); this.c.express({ happy: 1, smile: 1.6, mouth: 1, cover: 1 }, 6); this.G.audio.voice('happy', 1); this.G.haptic('soft');
  }
  /** Simulation vue de dessus : Mimo et les quilles sont des disques ; une quille poussée assez fort tombe. */
  sim(h) {
    const R = this.cb.r, PR = 0.1, e = this.wax ? 0.85 : 0.7; const fr = Math.exp(-h * (this.wax ? 0.05 : 0.09));
    if (this.phase === 'roll') { this.vx *= fr; this.vz *= fr; this.mx += this.vx * h; this.mz += this.vz * h; this.spin += Math.hypot(this.vx, this.vz) / R * h;
      if (!this.gutter && Math.abs(this.mx) > this.LW - R * 0.3) { this.gutter = true; this.mx = Math.sign(this.mx) * (this.LW + 0.12); this.vx = 0; this.G.audio.play('thump', { k: 0.4 }); this.c.express({ eyeOpen: 1.3, mouth: 0.6, happy: 0, cover: 1 }, 2); }
      if (this.gutter) this.mx = Math.sign(this.mx) * (this.LW + 0.12); }
    const list = this.pins.filter((p) => !p.gone);
    if (this.phase === 'roll' && !this.gutter) for (const p of list) { const dx = p.x - this.mx, dz = p.z - this.mz; const d = Math.hypot(dx, dz); if (d < R + PR && d > 1e-4) { const nx = dx / d, nz = dz / d; const rv = (p.vx - this.vx) * nx + (p.vz - this.vz) * nz; if (rv < 0) { const mb = 4, mp = 1; const j = (-(1 + e) * rv) / (1 / mb + 1 / mp); this.vx -= (j / mb) * nx; this.vz -= (j / mb) * nz; p.vx += (j / mp) * nx + rand(-0.25, 0.25) * j; p.vz += (j / mp) * nz; this.knock(p, Math.abs(rv)); } p.x = this.mx + nx * (R + PR); p.z = this.mz + nz * (R + PR); } }
    for (let i = 0; i < list.length; i++) { const a = list[i]; for (let j = i + 1; j < list.length; j++) { const b = list[j]; const dx = b.x - a.x, dz = b.z - a.z; const d = Math.hypot(dx, dz); const rr = PR * 2 * (a.down || b.down ? 1.6 : 1); if (d < rr && d > 1e-4) { const nx = dx / d, nz = dz / d; const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv < 0) { const jj = (-(1 + e) * rv) / 2 * rand(0.75, 1.15); a.vx -= jj * nx; a.vz -= jj * nz; b.vx += jj * nx; b.vz += jj * nz; this.knock(a, -rv); this.knock(b, -rv); } const pen = (rr - d) / 2; a.x -= nx * pen; a.z -= nz * pen; b.x += nx * pen; b.z += nz * pen; } } }
    for (const p of list) { p.vx *= Math.exp(-h * 2.2); p.vz *= Math.exp(-h * 2.2); p.x += p.vx * h; p.z += p.vz * h; if (Math.abs(p.x) > this.LW + 0.3) { p.x = Math.sign(p.x) * (this.LW + 0.3); p.vx *= -0.3; this.knock(p, 1); } if (p.z < this.END) { p.gone = true; p.down = true; p.m.visible = false; } }
  }
  knock(p, s) { if (p.down || s < 0.35) return; p.down = true; p.fall = 0; const l = Math.hypot(p.vx, p.vz) || 1; p.ax = p.vx / l; p.az = p.vz / l; this.G.audio.play('pins', { k: Math.min(1, s / 6) }); if (!this.hitAny) { this.hitAny = true; this.G.engine.shake(3); this.G.haptic('strong'); } }
  update(dt, t) {
    this.t += dt; const G = this.G, c = this.c; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) { this.go = true; this.t = 0; } }
    const n = 4; for (let i = 0; i < n; i++) this.sim(dt / n);
    for (const p of this.pins) { if (p.gone) continue; if (p.down) p.fall = Math.min(1, p.fall + dt * 5); const a = (p.fall * Math.PI) / 2; p.m.position.set(BX + p.x, 0, p.z); p.m.rotation.set(p.az * a, 0, -p.ax * a); }
    if (this.phase === 'roll') { this.rollT += dt; this.place(); c.roll.rotation.x = -this.spin; c.express({ cover: 1, happy: 1, smile: 1.5 }, 0.3);
      if (this.mz < this.END - 0.3 || (Math.hypot(this.vx, this.vz) < 0.3 && this.rollT > 1) || this.rollT > 8) { this.phase = 'settle'; this.settleT = 1.4; this.mimoZ = this.END - 2; } }
    if (this.phase === 'settle') { this.settleT -= dt; if (this.settleT <= 0) this.count(); }
    this.cam(dt); G.engine.punch = 1;
    const st = this.standing().length; G.ui.hud({ time: null, label: `Manche ${Math.min(this.frame, this.cfg.frames)}/${this.cfg.frames} · lancer ${this.roll}`, score: this.score, streak: this.phase === 'aim' ? `${st} quille${st > 1 ? 's' : ''} debout` : '', hint: this.first && this.frame === 1 && this.roll === 1 && this.phase === 'aim' ? 'Pose le doigt pour placer Mimo, puis glisse vers le haut' : '' });
  }
  count() {
    const G = this.G; const was = this.rollStart ?? 10; const now = this.standing().length; const down = was - now; this.knocked += down; let bonus = 0, label = '';
    if (this.roll === 1 && now === 0) { bonus = 30; label = 'STRIKE !'; this.strikes++; G.discover('strike', 'Premier strike'); } else if (this.roll === 2 && now === 0) { bonus = 15; label = 'SPARE !'; this.spares++; }
    const pts = down * 10 + bonus; if (pts) this.pts(pts, BX, 0.8, label || `${down} quille${down > 1 ? 's' : ''}`, this.PZ);
    if (label) { G.ui.banner(label, `+${pts}`, 'event'); G.audio.play('crowd', { k: 1 }); G.slowmo(0.4, 0.4); } else G.audio.play(down ? 'coin' : 'deny');
    for (const p of this.pins) if (p.down) { p.gone = true; p.m.visible = false; }
    const next = () => { this.mx = 0; this.mz = 0; this.vx = this.vz = 0; this.gutter = false; this.spin = 0; this.c.roll.rotation.x = 0; this.place(); this.phase = 'aim'; this.rollStart = this.standing().length; this.cam(0, true); };
    if (this.roll === 1 && now > 0) { this.roll = 2; this.phase = 'wait'; G.tw.at(1.2, next); return; }
    if (this.frame >= this.cfg.frames) { this.phase = 'done'; G.tw.at(1.5, () => this.finish({ strikes: this.strikes, spares: this.spares, pins: this.knocked })); return; }
    this.frame++; this.roll = 1; this.phase = 'wait'; G.tw.at(1.4, () => { this.rack(true); next(); });
  }
  dispose() { super.dispose(); this.c.roll.rotation.x = 0; }
}

// =============================== FOOTBALL ===============================
// Mimo est le ballon. Glisse le doigt vers une cible de la cage et relâche dessus : la vitesse du geste donne la puissance.
export class Foot extends Mini {
  constructor(G) {
    super(G, 'foot'); const g = this.group, E = G.engine; this.shot = 0; this.phase = 'aim'; this.goals = 0; this.hitsT = 0; this.keeper = G.lv('cage') >= 2; this.GZ = -11; this.GW = 5; this.GH = 2.2;
    outdoor(g, KX, 80, { deep: true });
    const st = new THREE.Mesh(new THREE.PlaneGeometry(40, 4), std(0xffffff, { map: standsTex(40) })); st.position.set(KX, 2, -20); g.add(st);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(14, 0.08), std('#ffffff')); pitch.rotation.x = -Math.PI / 2; pitch.position.set(KX, 0.01, this.GZ + 4.2); g.add(pitch);
    const box = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.5, 32, 1, 0, Math.PI), std('#ffffff')); box.rotation.x = -Math.PI / 2; box.position.set(KX, 0.012, this.GZ + 4.2); g.add(box);
    this.goal = makeGoal(this.GW, this.GH, 1.3); this.goal.position.set(KX, 0, this.GZ); g.add(this.goal);
    this.targets = []; this.slots = [[-1.95, 1.75, 200, 0.42, '#ff4d6d'], [1.95, 1.75, 200, 0.42, '#ff4d6d'], [-1.9, 0.55, 100, 0.5, '#4d8dff'], [1.9, 0.55, 100, 0.5, '#4d8dff'], [0, 1.6, 50, 0.6, '#2fae8a']];
    if (this.keeper) { this.kp = new THREE.Group(); const body = new THREE.Mesh(roundBox(0.9, 1.5, 0.4, 0.2), std('#9fd8ff', { roughness: 1 })); body.position.y = 0.85; this.kp.add(body); for (const sd of [-1, 1]) { const gl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), std('#ffd36b')); gl.position.set(sd * 0.6, 1.4, 0.1); this.kp.add(gl); } const face = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 32, 30, 0, TAU); c.fill(); c.fillStyle = '#2b1d3a'; c.fillRect(20, 24, 6, 10); c.fillRect(38, 24, 6, 10); c.fillRect(24, 44, 16, 4); }) })); face.position.set(0, 1.25, 0.21); this.kp.add(face); this.kp.position.set(KX, 0, this.GZ + 0.5); g.add(this.kp); this.kx = 0; this.kvx = 1.2; }
    this.mascot(0.28, { ghost: true, grav: 0 }); this.newShot(true);
    E.punch = 1; E.scene.background = new THREE.Color('#9fd8ff'); E.scene.fog.color.set('#bfe6ff'); E.scene.fog.near = 40; E.scene.fog.far = 140; G.world.setIndoor(KX); this.camZ = 6; this.cam(0);
  }
  newShot(first) {
    this.shot++; this.phase = 'aim'; this.sx = rand(-0.7, 0.7); this.p = { x: KX + this.sx, y: this.cb.r, z: 0 }; this.v = { x: 0, y: 0, z: 0 }; this.spin = 0; this.inNet = false; this.done = false;
    for (const t of this.targets) this.group.remove(t.m); this.targets = []; const pickN = first ? [0, 3, 4] : [...this.slots.keys()].sort(() => Math.random() - 0.5).slice(0, 3);
    for (const i of pickN) { const [x, y, v, r, col] = this.slots[i]; const m = makeTarget(r, v, col); m.position.set(KX + x, y, this.GZ + 0.02); this.group.add(m); this.targets.push({ x: KX + x, y, v, r, m, hit: false }); }
    this.c.roll.rotation.set(0, 0, 0); this.sync();
  }
  sync() { const b = this.cb; b.x = this.p.x; b.y = this.p.y; b.vx = b.vy = 0; this.mimoZ = this.p.z; }
  cam(dt) { const E = this.G.engine; wideFov(E, 28); const z = this.phase === 'fly' ? clamp(this.p.z + 6, -2, 6) : 6; this.camZ = dt ? damp(this.camZ, z, 3, dt) : z; E.punchPos.set(KX + this.sx * 0.6, 1.9, this.camZ); E.punchLook.set(KX + this.sx * 0.2, 0.9, this.GZ); }
  down(sx, sy) { this.path = []; this.track(sx, sy); if (this.ready > 0 || this.over || this.phase !== 'aim') return; this.aiming = true; this.c.express({ eyeOpen: 1.2, happy: 0, mouth: 0.3 }, 0.6); }
  move(sx, sy) { this.track(sx, sy); }
  up(sx, sy) {
    if (!this.aiming) return; this.aiming = false; const E = this.G.engine; const [vsx, vsy] = this.fingerV(); const H = E.h; if (-vsy < H * 0.6) { if (this.first) this.G.ui.hint('Glisse vers une cible et relâche dessus', 'hand'); return; } this.G.ui.hint(null);
    const end = this.path[this.path.length - 1]; const aim = E.toWorld(end[0], end[1], this.GZ); const speed = Math.hypot(vsx, vsy) / H;
    const vz = -clamp(speed * 7, 10, 26); const T = (this.p.z - this.GZ) / -vz; const err = 0.08 + Math.max(0, speed - 3.2) * 0.25; const ax = aim.x + rand(-err, err), ay = Math.max(this.cb.r, aim.y + rand(-err, err)); const g = 14;
    this.v = { x: (ax - this.p.x) / T, y: (ay - this.p.y + 0.5 * g * T * T) / T, z: vz }; this.phase = 'fly'; this.flyT = 0; this.kick = Math.abs(vz);
    const G = this.G; G.audio.play('kick', { k: clamp(this.kick / 24) }); G.haptic('strong'); E.shake(2); this.dentAt(this.p.x, this.p.y - 0.2, 0, 1, 18, this.p.z + 0.3); this.c.kick(-10); this.c.express({ happy: 1, smile: 1.6, mouth: 1, blush: 1.2 }, 2); G.audio.voice('happy', 1);
    if (this.keeper) this.kReact = 0.18;
  }
  update(dt, t) {
    this.t += dt; const G = this.G, E = G.engine; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) { this.go = true; this.t = 0; } }
    if (this.keeper) { if (this.phase === 'fly' && this.kReact != null) { this.kReact -= dt; if (this.kReact <= 0) { const T = (this.p.z - this.GZ) / -this.v.z; const px = this.p.x + this.v.x * Math.max(0, T) - KX; this.kvx = clamp(px - this.kx, -1, 1) * 3.4; } } else if (this.phase === 'aim') { if (Math.abs(this.kx) > 1.6) this.kvx = -Math.sign(this.kx) * 1.2; } this.kx = clamp(this.kx + this.kvx * dt, -1.9, 1.9); this.kp.position.x = KX + this.kx; this.kp.rotation.z = -this.kvx * 0.05; }
    if (this.phase === 'fly') this.fly(dt);
    for (const tg of this.targets) { if (tg.hit) { tg.m.rotation.z += dt * 8; tg.m.scale.multiplyScalar(Math.exp(-dt * 6)); } else tg.m.rotation.z = Math.sin(t * 2 + tg.x) * 0.08; }
    this.goal.userData.net.position.z = -1.3 - (this.bulge || 0); this.bulge = Math.max(0, (this.bulge || 0) - dt * 1.2);
    this.cam(dt); E.punch = 1;
    G.ui.hud({ time: null, label: `Tir ${Math.min(this.shot, this.cfg.shots)}/${this.cfg.shots}`, score: this.score, streak: this.goals ? `${this.goals} but${this.goals > 1 ? 's' : ''}` : '', hint: this.first && this.shot === 1 && this.phase === 'aim' ? 'Glisse le doigt de Mimo vers une cible et relâche dessus' : '' });
  }
  fly(dt) {
    const G = this.G, p = this.p, v = this.v, r = this.cb.r; this.flyT += dt; const z0 = p.z;
    v.y -= 14 * dt; p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt; this.spin += dt * 14; this.c.roll.rotation.x = -this.spin;
    if (p.y < r) { p.y = r; if (v.y < -2) { v.y = -v.y * 0.5; G.audio.play('dribble', { k: 0.5 }); this.dentAt(p.x, 0, 0, -1, 8, p.z); } else v.y = 0; v.x *= 0.9; v.z *= 0.9; }
    // Gardien : bloc de mousse, le ballon rebondit
    if (this.keeper && !this.done && z0 > this.GZ + 0.7 && p.z <= this.GZ + 0.7) { const kx = KX + this.kx; if (Math.abs(p.x - kx) < 0.45 + r + 0.2 && p.y < 1.7 + r) { v.z = -v.z * 0.35; v.x += (p.x - kx) * 3; v.y = Math.abs(v.y) * 0.5 + 2; this.done = true; G.audio.play('foam', { k: 0.8 }); this.dentAt(p.x, p.y, p.z - r, 0, 0, 1, 16); G.ui.word('ARRÊT !', G.engine.toScreen(new THREE.Vector3(p.x, p.y + 0.6, p.z)), 0.6, '#4d8dff'); this.result(false); } }
    if (!this.done && z0 > this.GZ && p.z <= this.GZ) {
      const lx = p.x - KX, inside = Math.abs(lx) < this.GW / 2 - r * 0.6 && p.y < this.GH - r * 0.6; const post = !inside && ((Math.abs(Math.abs(lx) - this.GW / 2) < r + 0.06 && p.y < this.GH + r) || (Math.abs(p.y - this.GH) < r + 0.06 && Math.abs(lx) < this.GW / 2 + r));
      this.done = true;
      if (post) { v.z = -v.z * 0.45; v.x *= 0.6; G.audio.play('clang', { k: 0.8 }); G.engine.shake(3); this.dentAt(p.x, p.y, p.z - r, 0, 0, 1, 16); this.result(false, 'Poteau !'); }
      else if (inside) { let bonus = 0, tg = null; for (const t of this.targets) { if (!t.hit && Math.hypot(p.x - t.x, p.y - t.y) < t.r + r * 0.5) { tg = t; } } if (tg) { tg.hit = true; bonus = tg.v; } this.inNet = true; this.result(true, null, bonus, tg); }
      else this.result(false, 'À côté');
    }
    if (this.inNet && p.z < this.GZ - 1.1) { p.z = this.GZ - 1.1; v.z = 0; v.x *= 0.3; this.bulge = 0.35; this.dentAt(p.x, p.y, p.z - r, 0, 0, 1, 12); this.inNet = false; G.audio.play('net'); }
    this.sync(); if (this.flyT > 2.4 && this.phase === 'fly') { this.phase = 'wait'; G.tw.at(0.4, () => this.next()); }
  }
  result(goal, label, bonus = 0, tg) {
    const G = this.G, p = this.p;
    if (goal) { this.goals++; const pts = (30 + bonus) * (this.keeper ? 2 : 1); this.pts(pts, p.x, p.y + 0.6, bonus ? `Cible ${bonus}` : 'But', p.z); G.audio.play(bonus ? 'perfect' : 'coin'); G.audio.play('crowd', { k: bonus ? 1 : 0.5 }); G.haptic('strong'); G.engine.shake(bonus ? 4 : 2); G.discover('but', 'Premier but');
      if (tg) { G.engine.particles.burst(new THREE.Vector3(tg.x, tg.y, this.GZ + 0.1), 10, { shape: 'star', color: [0xffd36b, 0xffffff, 0xff9fd0], speed: 3, life: 0.6, size: 0.18, additive: false }); G.ui.word(bonus >= 200 ? 'LUCARNE !' : 'CIBLE !', G.engine.toScreen(new THREE.Vector3(tg.x, tg.y + 0.5, this.GZ)), 0.7, '#ff6fae'); G.slowmo(0.35, 0.35); } }
    else { if (label) G.ui.word(label, G.engine.toScreen(new THREE.Vector3(p.x, p.y + 0.5, p.z)), 0.5, '#4d8dff'); G.audio.play('deny'); }
  }
  next() { if (this.over) return; if (this.shot >= this.cfg.shots) { this.finish({ goals: this.goals }); return; } this.newShot(); }
  dispose() { super.dispose(); this.c.roll.rotation.x = 0; }
}

export const MINIS = { boxe: Boxe, basket: Basket, baseball: Baseball, bowling: Bowling, foot: Foot };
