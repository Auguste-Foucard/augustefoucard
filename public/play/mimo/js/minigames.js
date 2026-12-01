// Mini-jeux de la salle de sport, avec du vrai matériel : sac de frappe au bout de sa chaîne (Boxe),
// balle de baseball lancée par Mimo (Baseball), ballon que Mimo te renvoie (Basketball).
import { THREE } from './engine.js';
import { Body, anchor } from './physics.js';
import { roundBox, canvasTex } from './world.js';
import { ballMesh } from './props.js';
import { GAMES } from './data.js';
import { TAU, clamp, damp, rand, pick, lerp, fmt } from './util.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
function glove(color = '#ff4d6d') { const g = new THREE.Group(); const m = std(color, { roughness: 0.3 }); const fist = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), m); fist.scale.set(1.15, 1, 1); g.add(fist); const th = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), m); th.position.set(0.1, 0.3, 0.25); g.add(th);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 20), std('#ffffff')); cuff.rotation.z = Math.PI / 2; cuff.position.x = -0.52; g.add(cuff); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.6, 12), std('#ffd6c2')); arm.rotation.z = Math.PI / 2; arm.position.x = -1.5; g.add(arm); g.traverse((o) => { o.castShadow = true; }); return g; }


class Mini {
  constructor(G, id) { this.G = G; this.id = id; this.cfg = GAMES[id]; this.score = 0; this.t = 0; this.over = false; this.group = new THREE.Group(); G.engine.scene.add(this.group); this.ready = 1.1; this.room = G.rooms.sport; this.ox = this.room.ox; this.first = (G.s.plays[id] || 0) <= 1; }
  get cb() { return this.G.cb; }
  pts(n, x, y, label) { this.score += n; this.G.ui.pop(`+${fmt(n)}`, this.G.engine.toScreen(new THREE.Vector3(x, y, 0.3)), label); }
  finish(extra = {}) { if (this.over) return; this.over = true; this.G.endMini({ id: this.id, score: Math.round(this.score), ...extra }); }
  /** Mimo se tient à sa place (et regarde l'action). */
  park(x, look = 0) { const b = this.cb; b.walk = Math.abs(x - b.x) > 0.15 ? Math.sign(x - b.x) * 1.4 : 0; this.G.creature.lookAt.set(look, 0.2); }
  dispose() { this.G.engine.scene.remove(this.group); }
  down() {} move() {} up() {} onImpact() {}
}

// =============================== BOXE ===============================
export class Boxe extends Mini {
  constructor(G) {
    super(G, 'boxe'); const r = this.room; const E = G.engine;
    this.ax = this.ox + r.bagX; this.ay = r.anchorY; this.combo = 0; this.lastHit = -9; this.gauge = 0; this.cool = 0; this.supers = 0; this.hits = 0; this.best = 0; this.counters = 0;
    this.A = anchor(this.ax, this.ay); this.bag = G.physics.add(new Body({ x: this.ax, y: this.ay - 2.6, r: 0.6, m: 8, bounce: 0.1, friction: 0.5, kind: 'bag', drag: 0.25 })); this.bag.ghost = true;
    this.rope = G.physics.joint(this.A, this.bag, 2.6, { tag: 'boxe', rope: true, damp: 0.02 });
    this.gloves = [-1, 1].map((sd) => { const g = glove(sd < 0 ? '#ff4d6d' : '#4d8dff'); g.scale.set(-sd, 1, 1); this.group.add(g); return { g, sd, t: 1 }; });
    this.mimoX = this.ax + 2.2 > this.G.sandbox.box.r - 0.9 ? this.ax - 1.6 : this.ax + 2.2; const cb = this.cb; cb.x = this.mimoX; cb.y = cb.r + 0.05; cb.vx = cb.vy = 0;
    G.creature.express({ happy: 1, smile: 1.2 }, 1.5);
  }
  down(sx, sy) { if (this.ready > 0 || this.over) return; const w = this.G.engine.toWorld(sx, sy); this.p0 = { x: w.x, y: w.y, sx, sy }; }
  up(sx, sy) {
    if (!this.p0 || this.over) { this.p0 = null; return; } const p0 = this.p0; this.p0 = null; const w = this.G.engine.toWorld(sx ?? p0.sx, sy ?? p0.sy); const dx = w.x - p0.x, dy = w.y - p0.y; const L = Math.hypot(dx, dy); const bag = this.bag;
    if (L > 0.6) this.punch(dy > Math.abs(dx) ? 'upper' : 'hook', dy > Math.abs(dx) ? (p0.x < bag.x ? -1 : 1) : -Math.sign(dx)); else this.punch('jab', w.x < bag.x ? -1 : 1);
  }
  punch(type, side) { if (this.cool > 0) return; this.cool = 0.08; const gl = this.gloves[side < 0 ? 0 : 1]; gl.t = 0; gl.type = type; gl.hit = false; this.G.audio.play('swing'); if (this.gauge >= 1) { gl.type = 'super'; this.gauge = 0; this.supers++; this.G.slowmo(0.2, 0.4); this.G.audio.play('super'); } }
  connect(gl) {
    const G = this.G, bag = this.bag, s = G.s; const dir = -gl.sd; const type = gl.type; const now = this.t; const reach = Math.abs(bag.x - (this.ax + gl.sd * 0.2)) < 1.4;
    if (!reach) { G.audio.play('whoosh'); this.combo = 0; return; }
    if (now - this.lastHit < 0.6) this.combo++; else this.combo = 1; this.lastHit = now; this.hits++; this.best = Math.max(this.best, this.combo);
    const counter = bag.vx * dir < -1.2; // il revient vers ton poing
    const mult = Math.min(5, 1 + (this.combo - 1) * 0.15) * (counter ? 2 : 1); const pw = { jab: 1, hook: 1.5, upper: 1.7, super: 5 }[type]; const worn = (s.bagHp ?? 100) < 25 ? 0.7 : 1;
    bag.vx += dir * 2.6 * pw; bag.vy += type === 'upper' ? 2.5 * pw : 0.3;
    G.audio.play('punch', { k: Math.min(1, pw / 3) }); G.engine.shake(type === 'super' ? 8 : 1.5 + pw); G.haptic(type === 'super' ? 'strong' : 'soft');
    const hx = bag.x - dir * 0.6, hy = bag.y + 0.1; if (type === 'super') G.ui.word('K.O. !', G.engine.toScreen(new THREE.Vector3(hx, hy + 0.5, 0.4)), 0.9, '#ff4d6d'); else if (counter) { this.counters++; G.ui.word('CONTRE !', G.engine.toScreen(new THREE.Vector3(hx, hy + 0.5, 0.4)), 0.5, '#4d8dff'); G.discover('contre', 'Contre parfait'); }
    G.engine.particles.burst(new THREE.Vector3(hx, hy, 0.5), 1, { shape: 'ring', color: 0xffffff, speed: 0, life: 0.25, size: 0.5 + pw * 0.2, grow: 2, alpha: 0.6 });
    s.bagHp = Math.max(0, (s.bagHp ?? 100) - 0.12 * pw); if (this.hits % 8 === 0) this.room.setWear(1 - s.bagHp / 100); if (s.bagHp < 25 && Math.random() < 0.3) G.engine.particles.burst(new THREE.Vector3(bag.x, bag.y - 0.5, 0.4), 2, { shape: 'dot', color: 0xe8d8a8, speed: 0.6, g: 10, life: 0.6, size: 0.06, additive: false });
    const pts = Math.round(5 * mult * pw * worn); this.pts(pts, hx, hy + 0.9, this.combo >= 3 ? `Combo ×${this.combo}` : counter ? 'Contre' : null); this.gauge = Math.min(1, this.gauge + (type === 'jab' ? 0.06 : 0.1));
    if (this.combo >= 4) { G.creature.cheer = 1.2; G.creature.express({ happy: 1, smile: 1.4, mouth: 0.7 }, 1); }
    if (this.combo >= 3) G.ui.combo(this.combo, mult);
  }
  update(dt, t) {
    this.t += dt; const G = this.G, bag = this.bag, r = this.room; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) { this.go = true; this.t = 0; } } this.cool -= dt;
    const ang = Math.atan2(bag.x - this.ax, -(bag.y - this.ay)); r.bag.position.set(bag.x - this.ox, bag.y, 0); r.bag.rotation.z = ang; r.chainTo(bag.x - this.ox - Math.sin(ang) * 0.75, bag.y + Math.cos(ang) * 0.75);
    for (const gl of this.gloves) {
      gl.t = Math.min(1, gl.t + dt / (gl.type === 'super' ? 0.45 : 0.2)); const out = gl.t < 0.45 ? Math.sin((gl.t / 0.45) * Math.PI / 2) : 1 - (gl.t - 0.45) / 0.55; const sd = gl.sd;
      const Bd = G.engine.bounds; const rest = new THREE.Vector3(this.ox + (sd < 0 ? Bd.l - 1.3 : Bd.r + 1.3), bag.y - 0.4, 0.7), hit = new THREE.Vector3(bag.x + sd * 0.95, bag.y + (gl.type === 'upper' ? -0.3 : 0.15), 0.5); gl.g.position.copy(rest.lerp(hit, out));
      gl.g.rotation.z = gl.type === 'upper' ? sd * 0.9 * out : 0; gl.g.scale.set(-sd, 1, 1).multiplyScalar(gl.type === 'super' ? 1 + out * 0.8 : 1);
      if (!gl.hit && gl.t >= 0.42 && gl.t < 1) { gl.hit = true; this.connect(gl); }
    }
    this.park(this.mimoX, clamp((bag.x - this.cb.x) / 2, -1, 1));
    G.ui.hud({ time: Math.max(0, this.cfg.dur - (this.go ? this.t : 0)), score: this.score, gauge: this.gauge, hint: this.first && this.hits < 3 ? 'Tape pour frapper · frappe quand le sac revient vers toi' : '' });
    if (this.go && this.t >= this.cfg.dur) { G.audio.play('whistle'); this.finish({ combo: this.best, supers: this.supers, counters: this.counters }); }
  }
  dispose() { super.dispose(); const G = this.G; G.physics.remove(this.bag); G.physics.clearJoints('boxe'); this.room.setWear(1 - (G.s.bagHp ?? 100) / 100); this.room.restBag(); }
}

// =============================== BASEBALL ===============================
const FX = 2000; // terrain en plein air, loin des pièces
function makeBat(gold) {
  const prof = [[0, 0], [0.11, 0], [0.12, 0.04], [0.06, 0.1], [0.055, 0.7], [0.07, 1.05], [0.11, 1.45], [0.14, 1.85], [0.14, 2.05], [0.11, 2.15], [0, 2.18]].map(([x, y]) => new THREE.Vector2(x, y));
  const wood = std(gold ? '#ffcf4d' : '#e0a860', { roughness: gold ? 0.25 : 0.55, metalness: gold ? 0.6 : 0 }); const bat = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), wood); bat.castShadow = true;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.5, 16), std('#ff6fae', { roughness: 0.8 })); grip.position.y = 0.38; const g = new THREE.Group(); g.add(bat); g.add(grip);
  for (const y of [0.22, 0.5]) { const hand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), std('#ffffff', { roughness: 0.7 })); hand.scale.set(1, 0.8, 1); hand.position.set(0, y, 0.06); g.add(hand); }
  g.position.y = -0.3; const pivot = new THREE.Group(); pivot.add(g); return pivot;
}
export class Baseball extends Mini {
  constructor(G) {
    super(G, 'baseball'); this.pitch = 0; this.phase = 'wait'; this.total = 0; this.best = 0; this.mult = 1; this.charge = 0; this.charging = false; this.swingT = 1; this.restT = 0; this.results = [];
    const g = this.group; const W = 700; const E = G.engine;
    const grass = canvasTex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#8fe08a' : '#7fd47a'; c.fillRect(i * 32, 0, 32, 64); } }, [W / 8, 1]);
    const field = new THREE.Mesh(new THREE.PlaneGeometry(W, 40), std(0xffffff, { map: grass, roughness: 0.9 })); field.rotation.x = -Math.PI / 2; field.position.set(FX + W / 2 - 40, 0, -10); field.receiveShadow = true; g.add(field);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(W + 200, 90), new THREE.MeshBasicMaterial({ map: canvasTex(4, 256, (c) => { const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#4fb4ff'); gr.addColorStop(0.7, '#bfe6ff'); gr.addColorStop(1, '#fff0f7'); c.fillStyle = gr; c.fillRect(0, 0, 4, 256); }), fog: false })); sky.position.set(FX + W / 2, 30, -30); g.add(sky);
    for (let i = 0; i < 12; i++) { const hill = new THREE.Mesh(new THREE.SphereGeometry(rand(8, 14), 20, 12), std(i % 2 ? '#9fe39a' : '#86d98a', { roughness: 1 })); hill.scale.y = 0.35; hill.position.set(FX - 20 + i * 60 + rand(20), 0, -24); g.add(hill); }
    const dirt = new THREE.Mesh(new THREE.CircleGeometry(3, 32), std('#e8b07a', { roughness: 1 })); dirt.rotation.x = -Math.PI / 2; dirt.scale.y = 0.5; dirt.position.set(FX, 0.01, -0.5); g.add(dirt);
    const plate = new THREE.Mesh(new THREE.CircleGeometry(0.4, 5), std('#ffffff')); plate.rotation.x = -Math.PI / 2; plate.position.set(FX - 0.2, 0.02, 0.2); g.add(plate);
    for (let m = 25; m < 600; m += 25) { const x = FX + m / 1.5; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2, 8), std('#ffffff')); post.position.set(x, 1, -2.5); g.add(post);
      const sign = new THREE.Mesh(roundBox(1.4, 0.7, 0.1, 0.06), std(0xffffff, { map: canvasTex(128, 64, (c) => { c.fillStyle = m % 100 ? '#ffd36b' : '#ff7aa2'; c.fillRect(0, 0, 128, 64); c.fillStyle = '#4a2a5e'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText(`${m} m`, 64, 46); }) })); sign.position.set(x, 2.2, -2.5); g.add(sign); }
    for (let i = 0; i < 40; i++) { const cl = new THREE.Group(); for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(rand(0.8, 1.4), 12, 10), std('#ffffff', { roughness: 1 })); s.position.set(j * 1.1, Math.sin(j * 2) * 0.3, 0); cl.add(s); } cl.position.set(FX + i * 16 + rand(8), rand(9, 18), rand(-22, -14)); g.add(cl); }
    const stands = canvasTex(256, 64, (c) => { c.fillStyle = '#ffe3ef'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#ffc4dc'; c.fillRect(0, 20, 256, 4); c.fillRect(0, 40, 256, 4); const cols = ['#ff7aa2', '#ffd36b', '#7fd8ff', '#9fe39a', '#c9a8ff']; for (let i = 0; i < 64; i++) { c.fillStyle = cols[i % 5]; c.beginPath(); c.arc((i * 37) % 256, 20 + (i % 3) * 16, 7, 0, TAU); c.fill(); } }, [W / 20, 1]);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(W, 4), std(0xffffff, { map: stands })); st.position.set(FX + W / 2 - 40, 2, -9); g.add(st);
    // Tableau d'affichage géant (record) et nuages bas : le ciel n'est jamais vide
    const board = new THREE.Mesh(roundBox(5, 2.6, 0.3, 0.12), std('#ff9fd0')); board.position.set(FX + 2, 6.4, -8.5); g.add(board); const face = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.2), new THREE.MeshBasicMaterial({ map: canvasTex(256, 128, (c) => { c.fillStyle = '#5a3a72'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#ffd36b'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText('RECORD', 128, 46); c.fillStyle = '#fff'; c.font = 'bold 46px sans-serif'; c.fillText(`${G.s.rec.bbDist || 0} m`, 128, 102); }) })); face.position.set(FX + 2, 6.4, -8.25); g.add(face);
    for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5, 8), std('#ffffff')); leg.position.set(FX + 2 + sd * 2, 2.5, -8.6); g.add(leg); }
    for (let i = 0; i < 6; i++) { const cl = new THREE.Group(); for (let j = 0; j < 3; j++) { const sph = new THREE.Mesh(new THREE.SphereGeometry(rand(0.6, 0.9), 12, 10), std('#ffffff', { roughness: 1 })); sph.position.set(j * 0.8, Math.sin(j * 2) * 0.2, 0); cl.add(sph); } cl.position.set(FX - 4 + i * 3.2, rand(8.5, 11), -6); g.add(cl); }
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.18, 24), std('#e8b07a', { roughness: 1 })); mound.position.set(FX + 2.5, 0.09, -0.3); g.add(mound);
    this.bat = makeBat(false); this.bat.scale.setScalar(1.25); this.bat.position.set(FX - 1.6, 1.25, 0.5); g.add(this.bat); this.theta = 0.6;
    this.swoosh = new THREE.Mesh(new THREE.RingGeometry(0.6, 2.2, 24, 1, -Math.PI / 2 - 0.6, 2.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.swoosh.position.copy(this.bat.position); g.add(this.swoosh);
    this.zone = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.4, depthWrite: false })); this.zone.position.set(FX - 0.1, 1.25, 0.4); g.add(this.zone);
    this.items = []; let x = FX + 22; while (x < FX + 380) { const k = pick(['ring', 'balloon', 'balloon', 'honey']); x += rand(12, 24); this.addItem(k, x); }
    const P = G.physics; P.clearSegs('room'); P.seg(FX - 30, 0, FX + 800, 0, { kind: 'floor', group: 'bb', friction: 0.5, bounce: 0.8 }); P.seg(FX - 3.2, -1, FX - 3.2, 30, { kind: 'wall', group: 'bb' });
    this.ballM = ballMesh(0.24, 'baseball'); g.add(this.ballM); this.ball = P.add(new Body({ x: FX + 4, y: 1.6, r: 0.24, m: 0.15, bounce: 0.42, friction: 0.5, kind: 'baseball', grav: 0, drag: 0.02, maxV: 60 }));
    const cb = this.cb; cb.x = FX + 2.6; cb.y = cb.r + 0.2; cb.vx = cb.vy = 0; cb.ghost = true; this.camX = this.baseCam(); G.engine.follow = { off: new THREE.Vector3(this.camX, 0, 0) };
    G.world.setIndoor(FX); G.engine.scene.background = new THREE.Color('#9fd8ff'); G.engine.scene.fog.color.set('#bfe6ff'); G.engine.scene.fog.near = 40; G.engine.scene.fog.far = 140;
    this.nextPitch(1.4);
  }
  baseCam() { return FX + 0.5 + Math.max(0, 6 - this.G.engine.bounds.w) * 0.1; } /* entre le batteur et Mimo, le lanceur */
  addItem(k, x) {
    const g = this.group; const it = { k, x, y: 0, done: false };
    if (k === 'ring') { it.y = rand(2.5, 7); const m = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 12, 32), std('#ffd36b')); m.position.set(x, it.y, 0); m.rotation.y = 0.5; g.add(m); it.m = m; }
    if (k === 'balloon') { it.y = rand(2, 6); const m = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), std(pick(['#ff7aa2', '#7fd8ff', '#9fe39a', '#c9a8ff']), { roughness: 0.2 })); b.scale.y = 1.15; m.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2, 4), std('#ffffff')); s.position.y = -1.6; m.add(s); m.position.set(x, it.y, 0); g.add(m); it.m = m; }
    if (k === 'honey') { const m = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), std('#9fd07a', { roughness: 1 })); m.rotation.x = -Math.PI / 2; m.scale.y = 0.45; m.position.set(x, 0.02, 0); g.add(m); it.m = m; it.k = 'grass'; }
    this.items.push(it);
  }
  nextPitch(delay = 0.8) { const b = this.ball; this.pitch++; this.phase = 'wait'; this.mult = 1; this.restT = 0; this.waitT = delay; b.grav = 0; b.vx = b.vy = 0; b.av = 0; this.charge = 0; this.charging = false; for (const it of this.items) { it.done = false; if (it.m) it.m.visible = true; } }
  down() { if (this.over || this.swingT < 1) return; if (this.phase === 'pitch' || this.phase === 'wait') { this.charging = true; this.G.audio.play('charge', { dur: 0.6 }); } }
  up() { if (!this.charging) return; this.charging = false; if (this.phase === 'pitch' || this.phase === 'wait') { this.swingT = 0; this.swingPow = 0.35 + this.charge * 0.65; this.contact = false; this.G.audio.play('swing'); this.from = this.theta; } }
  update(dt, t) {
    this.t += dt; const G = this.G, b = this.ball, E = G.engine, c = G.creature, cb = this.cb;
    if (this.charging) this.charge = Math.min(1, this.charge + dt * 1.6); else if (this.swingT >= 1) this.charge = Math.max(0, this.charge - dt * 3);
    if (this.swingT < 1) { this.swingT = Math.min(1, this.swingT + dt / 0.15); const k = 1 - Math.pow(1 - this.swingT, 3); this.theta = lerp(this.from, -2.5, k); this.swoosh.material.opacity = 0.35 * Math.sin(this.swingT * Math.PI); if (!this.contact && this.theta < -Math.PI / 2 && this.phase === 'pitch') { this.contact = true; this.tryHit(); } }
    else { const target = this.charging ? 0.6 + this.charge * 0.75 : 0.6; this.theta = damp(this.theta, target, this.charging ? 10 : 5, dt); this.swoosh.material.opacity = 0; }
    this.bat.rotation.z = this.theta + (this.charging ? Math.sin(t * 40) * 0.03 * this.charge : 0);
    const near = this.phase === 'pitch' && b.x < FX + 1.6; this.zone.material.opacity = near ? 0.55 + Math.sin(t * 20) * 0.3 : 0.25;
    // Mimo lanceur : il tient la balle, s'élance, lance
    cb.x = FX + 2.6; cb.vx = 0; c.lookAt.set(-1, 0); c.facing = -0.6;
    if (this.phase === 'wait') { this.waitT -= dt; b.x = cb.x - 0.7; b.y = cb.y + 0.35; b.vx = b.vy = 0; if (this.waitT < 0.45 && !this.wound) { this.wound = true; c.throwArm = 1; G.audio.play('whoosh'); } if (this.waitT <= 0) { this.wound = false; this.phase = 'pitch'; b.grav = 0.45; b.vx = -(4.6 + this.pitch * 0.6) * rand(0.95, 1.06); const t = (b.x - (FX - 0.1)) / -b.vx; b.vy = (1.3 - b.y + 0.5 * 22 * b.grav * t * t) / t; b.av = 6; } }
    if (this.phase === 'pitch' && b.x < FX - 2.6) { this.phase = 'missed'; G.audio.play('deny'); this.results.push(0); c.express({ smile: 0.2, brow: -0.3 }, 1); G.tw.at(1, () => this.afterPitch()); }
    if (this.phase === 'fly' || this.phase === 'rest') this.fly(dt);
    this.ballM.position.set(b.x, b.y, 0); this.ballM.rotation.z = b.angle;
    const live = this.phase === 'fly' || this.phase === 'rest'; const tx = live ? b.x + E.bounds.w * 0.1 : this.baseCam(); this.camX = live ? damp(this.camX, tx, 9, dt) : damp(this.camX, tx, 4, dt);
    E.follow.off.set(this.camX, Math.max(0, b.y - E.bounds.top * 0.7), this.phase === 'fly' ? Math.min(6, b.speed * 0.1) : 0); G.world.setIndoor(this.camX);
    G.ui.hud({ time: null, label: `Lancer ${Math.min(this.pitch, this.cfg.pitches)}/${this.cfg.pitches}`, score: this.total + (live ? this.dist() * this.mult * 10 : 0), gauge: this.charge, dist: live ? `${this.dist()} m${this.mult > 1 ? ` · ×${String(this.mult).replace('.', ',')}` : ''}` : '', hint: this.first && this.pitch === 1 && !live ? 'Maintiens pour armer · relâche quand la balle arrive sur le cercle' : '' });
  }
  dist() { return Math.max(0, Math.round((this.ball.x - FX) * 1.5)); }
  tryHit() {
    const G = this.G, b = this.ball, E = G.engine; const sx = FX - 0.1; const win = 1.2; const dx = b.x - sx, dy = b.y - 1.25; if (Math.abs(dx) > win || Math.abs(dy) > 1.0) return;
    const q = clamp(1 - Math.abs(dx) / win); const perfect = q > 0.8; const v = (16 + 26 * this.swingPow) * (0.45 + 0.55 * q); const ang = (30 + clamp(-dy, -1, 1) * 10 + rand(-3, 3)) * Math.PI / 180;
    b.vx = Math.cos(ang) * v; b.vy = Math.sin(ang) * v; b.grav = 1; b.av = -v * 1.5; this.phase = 'fly'; G.audio.play('smack', { k: q }); E.shake(3 + q * 4); G.haptic('strong');
    if (perfect) { G.ui.word('PARFAIT !', E.toScreen(new THREE.Vector3(b.x, b.y + 0.6, 0.4)), 0.8, '#ff7aa2'); G.slowmo(0.25, 0.4); G.audio.play('crowd', { k: 1 }); }
    G.creature.cheer = 2; G.creature.express({ happy: 1, smile: 1.4, mouth: 0.8 }, 2);
  }
  fly(dt) {
    const G = this.G, b = this.ball, E = G.engine;
    for (const it of this.items) { if (it.done) continue; const dx = b.x - it.x;
      if (it.k === 'ring' && Math.abs(dx) < 0.5 && Math.abs(b.y - it.y) < 1.1) { it.done = true; this.mult += 0.5; G.audio.play('chime'); it.m.visible = false; }
      if (it.k === 'balloon' && Math.hypot(dx, b.y - it.y) < 0.75) { it.done = true; this.mult += 0.25; b.vy = Math.max(b.vy, 6); G.audio.play('pop'); it.m.visible = false; }
      if (it.k === 'grass' && Math.abs(dx) < 1.7 && b.y < 0.4) { b.vx *= Math.exp(-dt * 4); } }
    if (b.ground) { b.vx *= Math.exp(-dt * (Math.abs(b.vx) > 3 ? 0.3 : 1)); if (Math.abs(b.vx) < 0.3) b.vx = 0; }
    if (this.phase === 'fly' && b.ground && b.speed < 0.35) { this.restT += dt; if (this.restT > 0.6) this.land(); } else this.restT = 0;
    if (b.x > FX + 790 && this.phase === 'fly') this.land();
  }
  land() { const G = this.G; this.phase = 'rest'; const d = this.dist(); const sc = Math.round(d * this.mult * 10); this.total += sc; this.results.push(d); const rec = d > (G.s.rec.bbDist || 0); if (rec) G.s.rec.bbDist = d; G.ui.banner(`${d} m`, `${fmt(sc)}${rec ? ' · record !' : ''}`); G.audio.play(rec ? 'perfect' : 'coin'); this.best = Math.max(this.best, d); G.tw.at(1.8, () => this.afterPitch()); }
  afterPitch() { if (this.over) return; if (this.pitch >= this.cfg.pitches) { this.score = this.total; this.finish({ best: this.best }); return; } this.phase = 'back'; this.G.tw.at(0.9, () => this.nextPitch(1.2)); }
  onImpact(a, b, s) { if ((a === this.ball || b === this.ball) && s > 3) this.G.audio.play('thump', { k: Math.min(1, s / 15) }); }
  dispose() { super.dispose(); const G = this.G; G.physics.remove(this.ball); G.physics.clearSegs('bb'); this.cb.ghost = false; }
}

// =============================== BASKETBALL ===============================
export class Basket extends Mini {
  constructor(G) {
    super(G, 'basket'); const r = this.room; this.streak = 0; this.baskets = 0; this.phase = 'aim'; this.aim = null; this.shotT = 0; this.rim = false; this.bestStreak = 0; this.netK = 0; this.shake = 0;
    this.hx = this.ox + r.hoopX; this.hy = r.hoopY; this.hw = 0.82;
    const P = G.physics; this.segs = [P.seg(this.hx - this.hw, this.hy, this.hx - this.hw, this.hy, { kind: 'rim', group: 'bk', bounce: 0.5, r: 0.07 }), P.seg(this.hx + this.hw, this.hy, this.hx + this.hw, this.hy, { kind: 'rim', group: 'bk', bounce: 0.5, r: 0.07 }), P.seg(this.hx + 0.95, this.hy - 0.3, this.hx + 0.95, this.hy + 1.6, { kind: 'board', group: 'bk', bounce: 0.6, r: 0.06 })];
    this.ballM = ballMesh(0.38, 'basket'); this.group.add(this.ballM); this.ball = P.add(new Body({ x: 0, y: 1, r: 0.38, m: 0.6, bounce: 0.68, friction: 0.6, kind: 'basket', drag: 0.03 }));
    const cb = this.cb; cb.ghost = true; this.mimoX = this.G.sandbox.box.l + 0.9; this.mimoZ = -1.7; /* en retrait : il ne cache pas le ballon */ cb.x = this.mimoX; this.respawn(true);
  }
  respawn(now) { const G = this.G, b = this.ball, box = G.sandbox.box; this.phase = 'aim'; this.rim = false; this.wasScored = false; this.spot = rand(box.l + 1.4, Math.max(box.l + 1.5, this.hx - 2.6)); b.x = this.spot; b.y = b.r + 0.02; b.vx = b.vy = b.av = 0; b.grav = 1; }
  /** Mimo ramasse la balle et te la renvoie en cloche. */
  giveBack() { const G = this.G, b = this.ball, box = G.sandbox.box; this.phase = 'return'; this.spot = rand(box.l + 1.4, Math.max(box.l + 1.5, this.hx - 2.6)); const cb = this.cb; b.x = cb.x + 0.3; b.y = cb.y + 0.7; const T = 0.8; b.vx = (this.spot - b.x) / T; b.vy = (b.r + 0.02 - b.y) / T + 11 * T; b.av = 4; G.creature.throwArm = 1; G.audio.play('whoosh'); this.retT = T; }
  down(sx, sy) { if (this.ready > 0 || this.over || this.phase !== 'aim') return; const w = this.G.engine.toWorld(sx, sy); this.aim = { x0: w.x, y0: w.y, x: w.x, y: w.y, step: 0 }; this.G.audio.play('tick'); }
  move(sx, sy) { if (!this.aim) return; const w = this.G.engine.toWorld(sx, sy); this.aim.x = w.x; this.aim.y = w.y; const [, , L] = this.shotV(); const step = Math.floor(L / 4); if (step !== this.aim.step) { this.aim.step = step; this.G.audio.play('tickc', { k: Math.min(1, L / 22) }); this.G.haptic('tick'); } }
  shotV() { const a = this.aim; let vx = (a.x0 - a.x) * 6.5, vy = (a.y0 - a.y) * 6.5; const L = Math.hypot(vx, vy); if (L > 22) { vx *= 22 / L; vy *= 22 / L; } return [vx, vy, Math.min(L, 22)]; }
  up() { if (!this.aim || this.over) { this.aim = null; return; } const [vx, vy, L] = this.shotV(); this.aim = null; if (L < 3) return; const b = this.ball; b.vx = vx; b.vy = vy; b.av = -vx * 1.2; this.phase = 'shot'; this.shotT = 0; this.rim = false; this.prevY = b.y; this.G.audio.play('throw'); }
  update(dt, t) {
    this.t += dt; const G = this.G, b = this.ball, r = this.room; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) { this.go = true; this.t = 0; } }
    this.netK = Math.max(0, this.netK - dt * 1.6); this.shake = Math.max(0, this.shake - dt * 3);
    for (const { st, a } of r.strands) { st.scale.y = 1 + Math.sin(this.netK * 12) * this.netK * 0.5; st.rotation.y = Math.sin(this.netK * 18 + a) * this.netK * 0.3; }
    r.ringG.rotation.z = Math.sin(t * 40) * this.shake * 0.05;
    let sq = 1; if (this.phase === 'aim') { b.x = this.spot; b.vx = 0; if (this.aim) sq = 1 - clamp(this.shotV()[2] / 22) * 0.18; }
    this.ballM.position.set(b.x, b.y - (1 - sq) * b.r, 0); this.ballM.rotation.z = b.angle; this.ballM.scale.set(2 - sq, sq, 2 - sq);
    if (this.phase === 'shot') { this.shotT += dt; const inX = Math.abs(b.x - this.hx) < this.hw - 0.12; if (this.prevY >= this.hy && b.y < this.hy && inX && b.vy < 0) this.scored(); this.prevY = b.y;
      if (this.wasScored ? this.shotT - this.scoredAt > 1.0 : (b.ground && this.shotT > 1.6) || this.shotT > 3.5) { if (!this.wasScored) { this.streak = 0; G.audio.play('deny'); } this.giveBack(); } }
    if (this.phase === 'return') { this.retT -= dt; if (this.retT <= 0 || (b.ground && Math.abs(b.x - this.spot) < 0.4)) this.respawn(); }
    this.park(this.mimoX, clamp((b.x - this.cb.x) / 3, -1, 1));
    const mult = this.multNow(); G.ui.hud({ time: Math.max(0, this.cfg.dur - (this.go ? this.t : 0)), score: this.score, streak: this.streak >= 2 ? `Série ×${String(mult).replace('.', ',')}` : '', hint: this.first && this.baskets === 0 && this.phase === 'aim' ? 'Tire vers l\'arrière, relâche : à toi de trouver l\'angle et la force' : '' });
    if (this.go && this.t >= this.cfg.dur && this.phase !== 'shot') { G.audio.play('whistle'); this.finish({ baskets: this.baskets, streak: this.bestStreak }); }
  }
  multNow() { return Math.min(5, 1 + Math.max(0, this.streak - 1) * 0.5); }
  scored() {
    const G = this.G, E = G.engine; if (this.wasScored) return; this.wasScored = true; this.scoredAt = this.shotT; this.streak++; this.baskets++; this.bestStreak = Math.max(this.bestStreak, this.streak);
    const far = this.hx - this.spot > 5.5; const swish = !this.rim; const pts = Math.round((100 + (far ? 50 : 0)) * (swish ? 1.5 : 1) * this.multNow());
    this.pts(pts, this.hx, this.hy + 1.2, [swish ? 'Sans toucher' : 'Panier', far ? 'de loin' : '', this.streak >= 2 ? `série ×${this.streak}` : ''].filter(Boolean).join(' · ')); this.netK = 1;
    G.audio.play(swish ? 'swish' : 'coin'); G.haptic('strong'); E.shake(2); if (swish) G.ui.word('SWISH !', E.toScreen(new THREE.Vector3(this.hx, this.hy + 0.6, 0)), 0.6, '#4d8dff');
    G.creature.cheer = 1.5; G.creature.express({ happy: 1, smile: 1.4, mouth: 0.8 }, 1.4);
  }
  onImpact(a, b, s, px, py, nx, ny, seg) { if (a !== this.ball && b !== this.ball) return; if (seg?.kind === 'rim') { this.rim = true; this.shake = Math.min(1, s / 10); this.G.audio.play('rim'); } else if (seg?.kind === 'board') this.G.audio.play('board'); else if (s > 3) this.G.audio.play('dribble', { k: Math.min(1, s / 12) }); }
  dispose() { super.dispose(); const G = this.G; G.physics.remove(this.ball); G.physics.clearSegs('bk'); this.cb.ghost = false; }
}

export const MINIS = { boxe: Boxe, baseball: Baseball, basket: Basket };
