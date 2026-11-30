// Mini-jeux d'arcade. La créature est élastique : punching-ball sur ressort (Boxe), balle de baseball
// (Baseball), ballon de basket (Basketball). Score → points, records, et chaque partie la transforme un peu.
import { THREE } from './engine.js';
import { roundBox, canvasTex } from './world.js';
import { GAMES } from './data.js';
import { TAU, clamp, damp, rand, pick, lerp, fmt } from './util.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
function glove(color = '#ff4d6d') { const g = new THREE.Group(); const m = std(color, { roughness: 0.3 }); const fist = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), m); fist.scale.set(1.15, 1, 1); g.add(fist); const th = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), m); th.position.set(0.1, 0.3, 0.25); g.add(th);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.4, 20), std('#ffffff')); cuff.rotation.z = Math.PI / 2; cuff.position.x = -0.52; g.add(cuff); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.6, 12), std('#ffd6c2')); arm.rotation.z = Math.PI / 2; arm.position.x = -1.5; g.add(arm); g.traverse((o) => { o.castShadow = true; }); return g; }

class Mini {
  constructor(G, id) { this.G = G; this.id = id; this.cfg = GAMES[id]; this.score = 0; this.t = 0; this.over = false; this.group = new THREE.Group(); G.engine.scene.add(this.group); this.ready = 1.1; }
  get cb() { return this.G.cb; }
  pts(n, x, y, label) { this.score += n; this.G.ui.pop(`+${fmt(n)}`, this.G.engine.toScreen(new THREE.Vector3(x, y, 0.3)), label); }
  finish(extra = {}) { if (this.over) return; this.over = true; this.G.endMini({ id: this.id, score: Math.round(this.score), ...extra }); }
  dispose() { this.G.engine.scene.remove(this.group); }
  down() {} move() {} up() {} onImpact() {}
}

// =============================== BOXE ===============================
export class Boxe extends Mini {
  constructor(G) {
    super(G, 'boxe'); const E = G.engine; const b = E.bounds;
    this.ax = 0; this.ay = 2.6; this.combo = 0; this.lastHit = -9; this.gauge = 0; this.side = 1; this.cool = 0; this.supers = 0; this.hits = 0; this.best = 0;
    // Ring : poteaux et cordes, socle à ressort
    const L = Math.max(b.l, -6.4) + 0.3, R = Math.min(b.r, 6.4) - 0.3; const ropeC = ['#ff4d6d', '#ffffff', '#4d8dff'];
    for (const x of [L, R]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 12), std('#ffd36b')); p.position.set(x, 1.3, -1.6); this.group.add(p); }
    ropeC.forEach((c, i) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, R - L, 8), std(c)); r.rotation.z = Math.PI / 2; r.position.set((L + R) / 2, 0.9 + i * 0.6, -1.6); this.group.add(r); });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 0.3, 28), std('#7fd8ff')); base.position.set(this.ax, 0.15, 0); base.castShadow = true; this.group.add(base);
    const pts = []; for (let i = 0; i <= 80; i++) { const a = i * 0.6; pts.push(new THREE.Vector3(Math.cos(a) * 0.28, i / 80, Math.sin(a) * 0.28)); }
    this.coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.045, 6), std('#e8e8f4', { metalness: 0.6, roughness: 0.25 })); this.coil.castShadow = true; this.group.add(this.coil);
    this.gloves = [-1, 1].map((sd) => { const g = glove(sd < 0 ? '#ff4d6d' : '#4d8dff'); g.scale.set(sd, 1, 1); this.group.add(g); return { g, sd, t: 1, x: 0, y: 0, power: 1 }; });
    const cb = this.cb; cb.x = this.ax; cb.y = this.ay; cb.vx = cb.vy = 0; cb.grav = 0; cb.walk = 0; cb.angle = 0;
    this.force = (o, h) => { if (o !== cb) return; o.vx += (-(o.x - this.ax) * 70 - o.vx * 3.2) * h; o.vy += (-(o.y - this.ay) * 70 - o.vy * 3.2) * h; o.av += (-o.angle * 30 - o.av * 2) * h; };
    G.physics.forces.push(this.force); G.creature.express({ eyeOpen: 1.2, brow: -0.6 }, 1);
  }
  down(sx, sy) { if (this.ready > 0 || this.over) return; const w = this.G.engine.toWorld(sx, sy); this.p0 = { x: w.x, y: w.y, sx, sy, t: this.t }; }
  up(sx, sy) {
    if (this.over) { this.p0 = null; return; }
    if (!this.p0 || this.over) return; const p0 = this.p0; this.p0 = null; const w = this.G.engine.toWorld(sx ?? p0.sx, sy ?? p0.sy); const dx = w.x - p0.x, dy = w.y - p0.y; const L = Math.hypot(dx, dy);
    if (L > 0.6) this.punch(dy > Math.abs(dx) ? 'upper' : 'hook', dy > Math.abs(dx) ? (p0.x < this.cb.x ? -1 : 1) : -Math.sign(dx)); // glissé : crochet / uppercut
    else this.punch('jab', w.x < this.cb.x ? -1 : 1);
  }
  punch(type, side) {
    if (this.cool > 0) return; this.cool = 0.07; const G = this.G; const gl = this.gloves[side < 0 ? 0 : 1]; gl.t = 0; gl.type = type; gl.hit = false; G.audio.play('swing');
    if (this.gauge >= 1) { gl.type = 'super'; this.gauge = 0; this.supers++; G.slowmo(0.15, 0.5); G.audio.play('super'); }
  }
  connect(gl) {
    const G = this.G, cb = this.cb, c = G.creature; const dir = -gl.sd; const type = gl.type; const now = this.t;
    if (now - this.lastHit < 0.55) this.combo++; else this.combo = 1; this.lastHit = now; this.hits++; this.best = Math.max(this.best, this.combo);
    const mult = Math.min(5, 1 + (this.combo - 1) * 0.15); const pw = { jab: 1, hook: 1.5, upper: 1.8, super: 8 }[type];
    cb.vx += dir * 9 * pw * (type === 'upper' ? 0.4 : 1); cb.vy += type === 'upper' ? 11 * pw : 1.5; cb.av += dir * -6 * pw;
    const s = 9 + 6 * pw; const cx = cb.x - dir * cb.r, cy = cb.y + (type === 'upper' ? -cb.r * 0.6 : 0.2);
    c.impact(cx, cy, 0.6, dir, type === 'upper' ? 0.6 : 0, s * (type === 'super' ? 1.5 : 1)); c.express({ eyeOpen: 0.1, squint: 1, mouth: 0.9, brow: -1, tears: G.stage >= 2 ? 1 : 0.3 }, 0.5);
    G.hitFX(cx, cy, -dir, 0, s, { word: type === 'super' ? 'K.O. !' : type === 'upper' ? 'UPPERCUT !' : undefined, noSlow: true, shake: type === 'super' ? 2 : 0.5 });
    if (G.has('gants') && (type === 'hook' || type === 'upper')) { G.engine.particles.burst(new THREE.Vector3(cx, cy, 0.5), 1, { shape: 'ring', color: 0xffd36b, speed: 0, life: 0.45, size: 0.8, grow: 4, alpha: 0.9 }); this.pts(Math.round(4 * mult), cx, cy + 1.3, 'Onde de choc'); G.engine.shake(4); }
    G.audio.play('punch', { k: Math.min(1, pw / 3) }); if (Math.random() < 0.4) G.audio.voice(G.stage === 1 ? 'surprised' : 'scared', 1);
    const pts = Math.round(5 * mult * pw); this.pts(pts, cx, cy + 0.8, this.combo >= 3 ? `Combo ×${this.combo}` : null); this.gauge = Math.min(1, this.gauge + (type === 'jab' ? 0.06 : 0.1));
    if (type === 'super') { const E = G.engine; E.punchPos.set(cb.x, cb.y + 0.5, 6); E.punchLook.set(cb.x, cb.y, 0); G.tw.run(0.9, (k) => { E.punch = Math.sin(k * Math.PI) * 0.5; }); E.flash(0xffffff, 0.5); this.pts(Math.round(150 * mult), cb.x, cb.y + 1.6, 'SUPER COUP'); }
    if (this.combo >= 3) G.ui.combo(this.combo, mult);
  }
  update(dt, t) {
    this.t += dt; const G = this.G, cb = this.cb; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) this.go = true; } this.cool -= dt;
    // Ressort : du socle jusque sous la créature
    const bx = this.ax, by = 0.3; const tx = cb.x, ty = cb.y - cb.r * 0.9; const L = Math.max(0.1, Math.hypot(tx - bx, ty - by)); this.coil.position.set(bx, by, 0); this.coil.scale.set(1, L, 1); this.coil.rotation.z = -Math.atan2(tx - bx, ty - by);
    for (const gl of this.gloves) { // animation : élan → impact → retour
      gl.t = Math.min(1, gl.t + dt / (gl.type === 'super' ? 0.5 : 0.2)); const out = gl.t < 0.45 ? Math.sin((gl.t / 0.45) * Math.PI / 2) : 1 - (gl.t - 0.45) / 0.55; const sd = gl.sd;
      const rest = new THREE.Vector3(this.ax + sd * (G.engine.bounds.w / 2 + 2.6), this.ay + 0.4, 0.6), hit = new THREE.Vector3(cb.x + sd * (cb.r + 0.3), cb.y + (gl.type === 'upper' ? -0.2 : 0.45), 0.45); const p = rest.lerp(hit, out); gl.g.position.copy(p);
      gl.g.rotation.z = gl.type === 'upper' ? -sd * 0.9 * out : 0; gl.g.scale.set(sd, 1, 1).multiplyScalar(gl.type === 'super' ? 1 + out * 1.2 : 1);
      if (!gl.hit && gl.t >= 0.42 && gl.t < 1) { gl.hit = true; this.connect(gl); }
    }
    G.ui.hud({ time: Math.max(0, this.cfg.dur - this.t * (this.go ? 1 : 0)), score: this.score, gauge: this.gauge, hint: this.hits < 3 && (G.s.plays.boxe || 0) <= 1 ? 'Tape pour frapper · glisse pour un crochet' : '' });
    if (this.go && !this.started) { this.started = true; this.t = 0; }
    if (this.started && this.t >= this.cfg.dur) { G.audio.play('whistle'); this.finish({ combo: this.best, supers: this.supers }); }
  }
  dispose() { super.dispose(); const G = this.G; G.physics.forces = G.physics.forces.filter((f) => f !== this.force); this.cb.grav = 1; }
}

// =============================== BASEBALL ===============================
const FX = 1000; // le terrain est loin de la chambre, dans le même monde
/** Une vraie batte en bois : pommeau, manche fin, grip, tonneau arrondi. */
function makeBat(gold) {
  const prof = [[0, 0], [0.11, 0], [0.12, 0.04], [0.06, 0.1], [0.055, 0.7], [0.07, 1.05], [0.11, 1.45], [0.14, 1.85], [0.14, 2.05], [0.11, 2.15], [0, 2.18]].map(([x, y]) => new THREE.Vector2(x, y));
  const wood = std(gold ? '#ffcf4d' : '#e0a860', { roughness: gold ? 0.25 : 0.55, metalness: gold ? 0.6 : 0 }); const bat = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), wood); bat.castShadow = true;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.5, 16), std('#ff6fae', { roughness: 0.8 })); grip.position.y = 0.38; const g = new THREE.Group(); g.add(bat); g.add(grip);
  for (const y of [0.22, 0.5]) { const hand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), std('#ffffff', { roughness: 0.7 })); hand.scale.set(1, 0.8, 1); hand.position.set(0, y, 0.06); g.add(hand); }
  g.position.y = -0.3; const pivot = new THREE.Group(); pivot.add(g); return pivot;
}
export class Baseball extends Mini {
  constructor(G) {
    super(G, 'baseball'); this.pitch = 0; this.phase = 'wait'; this.total = 0; this.best = 0; this.mult = 1; this.charge = 0; this.charging = false; this.swingT = 1; this.restT = 0; this.results = []; this.ret = 0;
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
    // Machine à lancer, visible à droite
    const mach = new THREE.Group(); mach.position.set(FX + 4.4, 0, -0.4); g.add(mach); const box = new THREE.Mesh(roundBox(1.0, 1.0, 0.9, 0.18), std('#ff9fd0')); box.position.y = 0.5; mach.add(box); const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.9, 18), std('#7fb8ff')); tube.rotation.z = Math.PI / 2 - 0.25; tube.position.set(-0.45, 1.15, 0); mach.add(tube); this.machine = mach;
    // Batte + zone de frappe
    this.bat = makeBat(G.has('batte')); this.bat.scale.setScalar(1.25); this.bat.position.set(FX - 1.6, 1.25, 0.5); g.add(this.bat); this.theta = 0.6;
    this.swoosh = new THREE.Mesh(new THREE.RingGeometry(0.6, 2.2, 24, 1, -Math.PI / 2 - 0.6, 2.4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); this.swoosh.position.copy(this.bat.position); g.add(this.swoosh);
    this.zone = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 32), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.4, depthWrite: false })); this.zone.position.set(FX - 0.1, 1.25, 0.4); g.add(this.zone);
    this.items = []; let x = FX + 22; while (x < FX + 380) { const k = pick(['ring', 'ring', 'tramp', 'balloon', 'balloon', 'honey']); x += rand(10, 22); this.addItem(k, x); }
    const P = G.physics; P.clearSegs('room'); P.seg(FX - 30, 0, FX + 800, 0, { kind: 'floor', group: 'bb', friction: 0.35, bounce: 0.9 }); P.seg(FX - 3.2, -1, FX - 3.2, 30, { kind: 'wall', group: 'bb' });
    for (const it of this.items) if (it.k === 'tramp') P.seg(it.x - 1, 0.55, it.x + 1, 0.55, { kind: 'tramp', group: 'bb', bounce: 0.9, minOut: 13 });
    G.creature.setForm('ball'); const cb = this.cb; cb.r = G.creature.radius(); cb.bounce = 0.5; cb.walk = 0; cb.grav = 0; cb.x = FX + 3.8; cb.y = 1.3; cb.vx = cb.vy = 0;
    this.camX = this.baseCam(); E.follow = { off: new THREE.Vector3(this.camX, 0, 0) };
    E.scene.background = new THREE.Color('#9fd8ff'); E.scene.fog.color.set('#bfe6ff'); E.scene.fog.near = 40; E.scene.fog.far = 140; this.first = (G.s.plays.baseball || 0) <= 1;
    this.nextPitch(1.4);
  }
  baseCam() { return FX - 1.6 + this.G.engine.bounds.w * 0.2; } // la batte à 30 % de l'écran
  addItem(k, x) {
    const g = this.group; const it = { k, x, y: 0, done: false };
    if (k === 'ring') { it.y = rand(2.5, 7); const m = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 12, 32), std('#ffd36b', { emissive: 0xffb020, emissiveIntensity: 0.5 })); m.position.set(x, it.y, 0); m.rotation.y = 0.5; g.add(m); it.m = m; }
    if (k === 'tramp') { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.2, 24), std('#ff7aa2')); m.scale.z = 0.5; m.position.set(x, 0.45, 0); g.add(m); const fr = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.08, 8, 30), std('#7fd8ff')); fr.rotation.x = Math.PI / 2; fr.scale.y = 0.5; fr.position.set(x, 0.55, 0); g.add(fr); it.m = m; }
    if (k === 'balloon') { it.y = rand(2, 6); const m = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 16), std(pick(['#ff7aa2', '#7fd8ff', '#9fe39a', '#c9a8ff']), { roughness: 0.2 })); b.scale.y = 1.15; m.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 2, 4), std('#ffffff')); s.position.y = -1.6; m.add(s); m.position.set(x, it.y, 0); g.add(m); it.m = m; }
    if (k === 'honey') { const m = new THREE.Mesh(new THREE.CircleGeometry(1.8, 24), std('#ffbf3d', { roughness: 0.1, emissive: 0x6a3a00, emissiveIntensity: 0.2 })); m.rotation.x = -Math.PI / 2; m.scale.y = 0.45; m.position.set(x, 0.02, 0); g.add(m); it.m = m; }
    this.items.push(it);
  }
  nextPitch(delay = 0.8) {
    const G = this.G, cb = this.cb; this.pitch++; this.phase = 'wait'; this.mult = 1; this.cloud = false; this.restT = 0; this.waitT = delay; cb.x = FX + 3.8; cb.y = 1.3; cb.vx = cb.vy = 0; cb.grav = 0; cb.held = false; cb.av = 0; this.charge = 0; this.charging = false;
    for (const it of this.items) { it.done = false; if (it.m) it.m.visible = true; }
  }
  down() { if (this.over || this.swingT < 1) return; if (this.phase === 'pitch' || this.phase === 'wait') { this.charging = true; this.G.audio.play('charge', { dur: 0.6 }); } }
  up() { if (!this.charging) return; this.charging = false; if (this.phase === 'pitch' || this.phase === 'wait') { this.swingT = 0; this.swingPow = 0.35 + this.charge * 0.65; this.contact = false; this.G.audio.play('swing'); this.from = this.theta; } }
  update(dt, t) {
    this.t += dt; const G = this.G, cb = this.cb, E = G.engine;
    if (this.charging) this.charge = Math.min(1, this.charge + dt * 1.6); else if (this.swingT >= 1) this.charge = Math.max(0, this.charge - dt * 3);
    // Batte : anticipation (elle recule et tremble en chargeant), frappe très rapide, accompagnement, retour
    if (this.swingT < 1) { this.swingT = Math.min(1, this.swingT + dt / 0.15); const k = 1 - Math.pow(1 - this.swingT, 3); this.theta = lerp(this.from, -2.5, k); this.swoosh.material.opacity = 0.35 * Math.sin(this.swingT * Math.PI); if (!this.contact && this.theta < -Math.PI / 2 && this.phase === 'pitch') { this.contact = true; this.tryHit(); } }
    else { const target = this.charging ? 0.6 + this.charge * 0.75 : 0.6; this.theta = damp(this.theta, target, this.charging ? 10 : 5, dt); this.swoosh.material.opacity = 0; }
    this.bat.rotation.z = this.theta + (this.charging ? Math.sin(t * 40) * 0.03 * this.charge : 0); this.bat.position.x = FX - 1.6 - (this.charging ? this.charge * 0.15 : 0);
    const near = this.phase === 'pitch' && cb.x < FX + 1.6; this.zone.material.opacity = near ? 0.55 + Math.sin(t * 20) * 0.3 : 0.25; this.zone.scale.setScalar(near ? 1.15 : 1);
    if (this.phase === 'wait') { this.waitT -= dt; cb.x = FX + 3.8; cb.y = 1.3 + Math.sin(t * 6) * 0.05; if (this.waitT <= 0) { this.phase = 'pitch'; cb.grav = 0.5; cb.vx = -(6.5 + this.pitch * 0.9) * rand(0.95, 1.08); cb.vy = 2.6; cb.av = 6; G.audio.play('boom'); E.particles.burst(new THREE.Vector3(FX + 3.9, 1.3, 0), 6, { shape: 'dot', color: 0xffffff, speed: 2, life: 0.5, size: 0.2, alpha: 0.6 }); } }
    if (this.phase === 'pitch' && cb.x < FX - 2.6) { this.phase = 'missed'; G.ui.word('RATÉ !', E.toScreen(new THREE.Vector3(FX - 1, 2, 0)), 0.6, '#ff4d6d'); G.audio.play('deny'); this.results.push(0); G.tw.at(1, () => this.afterPitch()); }
    if (this.phase === 'fly' || this.phase === 'rest') this.fly(dt, t);
    if (this.phase === 'back') { this.ret += dt; }
    const tx = this.phase === 'fly' || this.phase === 'rest' ? cb.x + E.bounds.w * 0.1 : this.baseCam(); this.camX = this.phase === 'back' ? damp(this.camX, tx, 4, dt) : this.phase === 'fly' ? damp(this.camX, tx, 9, dt) : tx; const top = E.bounds.top * 0.7;
    E.follow.off.set(this.camX, Math.max(0, cb.y - top), this.phase === 'fly' ? Math.min(6, cb.speed * 0.1) : 0); const sun = G.world.sun; sun.position.set(this.camX + 4, 12, 9); sun.target.position.set(this.camX, 0, 0); sun.target.updateMatrixWorld();
    const live = this.phase === 'fly' || this.phase === 'rest';
    G.ui.hud({ time: null, label: `Lancer ${Math.min(this.pitch, this.cfg.pitches)}/${this.cfg.pitches}`, score: this.total + (live ? this.dist() * this.mult * 10 : 0), gauge: this.charge, dist: live ? `${this.dist()} m${this.mult > 1 ? ` · ×${String(this.mult).replace('.', ',')}` : ''}` : '', hint: this.first && this.pitch === 1 && !live ? 'Maintiens pour armer · relâche quand il arrive sur le cercle' : '' });
  }
  dist() { return Math.max(0, Math.round((this.cb.x - FX) * 1.5)); }
  tryHit() {
    const G = this.G, cb = this.cb, E = G.engine; const sx = FX - 0.1; const win = 1.3; const dx = cb.x - sx, dy = cb.y - 1.25;
    if (Math.abs(dx) > win || Math.abs(dy) > 1.0) return;
    const q = clamp(1 - Math.abs(dx) / win); const perfect = q > 0.8; const v = (15 + 25 * this.swingPow) * (0.45 + 0.55 * q); const ang = (30 + clamp(-dy, -1, 1) * 10 + rand(-3, 3)) * Math.PI / 180;
    cb.vx = Math.cos(ang) * v; cb.vy = Math.sin(ang) * v; cb.grav = 1; cb.av = -v * 0.8; cb.maxV = 60; this.phase = 'fly'; this.cloud = perfect && G.has('batte');
    G.creature.impact(cb.x - cb.r, cb.y, 0.5, 1, 0, v); G.hitFX(cb.x - cb.r * 0.5, cb.y, -1, 0, v, { word: perfect ? 'PARFAIT !' : undefined, noSlow: !perfect }); G.audio.play('smack', { k: q }); if (perfect) { G.slowmo(0.2, 0.45); G.audio.play('crowd', { k: 1 }); E.flash(0xfff1c2, 0.3); }
    G.creature.express({ eyeOpen: 0.1, squint: 1, mouth: 1, tears: 0.6 }, 1.5); G.addTrauma(v * 0.04);
  }
  fly(dt) {
    const G = this.G, cb = this.cb, E = G.engine; if (cb.speed > 12) G.trail(cb, cb.speed);
    if (this.cloud && cb.vy < 0 && cb.y < 4 && cb.y > 2) { this.cloud = false; cb.vy = 11; cb.vx *= 1.1; G.ui.word('REBOND NUAGE', E.toScreen(new THREE.Vector3(cb.x, cb.y + 1, 0)), 0.5, '#4d8dff'); G.audio.play('boing'); E.particles.burst(new THREE.Vector3(cb.x, cb.y - 0.5, 0), 16, { shape: 'dot', color: 0xffffff, speed: 3, life: 0.6, size: 0.4, additive: false }); }
    for (const it of this.items) { if (it.done) continue; const dx = cb.x - it.x;
      if (it.k === 'ring' && Math.abs(dx) < 0.5 && Math.abs(cb.y - it.y) < 1.1) { it.done = true; this.mult += 0.5; cb.vx *= 1.2; cb.vy = Math.max(cb.vy, 4); G.audio.play('chime'); E.particles.burst(it.m.position, 14, { shape: 'star', color: [0xffd36b, 0xffffff], speed: 5, life: 0.8, size: 0.3 }); it.m.visible = false; }
      if (it.k === 'balloon' && Math.hypot(dx, cb.y - it.y) < cb.r + 0.6) { it.done = true; this.mult += 0.25; cb.vy = Math.max(cb.vy, 10); G.audio.play('pop'); E.particles.burst(it.m.position, 12, { shape: 'dot', color: [0xff7aa2, 0xffffff], speed: 5, life: 0.6, size: 0.2 }); it.m.visible = false; }
      if (it.k === 'honey' && Math.abs(dx) < 1.7 && cb.y < cb.r + 0.4) { cb.vx *= Math.exp(-dt * 6); if (!it.done) { it.done = true; G.audio.play('squish', { k: 0.6 }); } }
    }
    // Roulement plus long sur l'herbe, puis arrêt net quand il est presque immobile
    if (cb.ground) { cb.vx *= Math.exp(-dt * (Math.abs(cb.vx) > 3 ? 0.25 : 0.9)); if (Math.abs(cb.vx) < 0.35 && Math.abs(cb.vy) < 0.5) { cb.vx = 0; cb.av *= 0.8; } }
    if (this.phase === 'fly' && cb.ground && cb.speed < 0.4) { this.restT += dt; if (this.restT > 0.7) this.land(); } else this.restT = 0;
    if (cb.x > FX + 790 && this.phase === 'fly') this.land();
  }
  land() {
    const G = this.G; this.phase = 'rest'; const d = this.dist(); const sc = Math.round(d * this.mult * 10); this.total += sc; this.results.push(d); const rec = d > (G.s.rec.bbDist || 0);
    if (rec) G.s.rec.bbDist = d; G.ui.banner(`${d} m`, `${this.mult > 1 ? `×${String(this.mult).replace('.', ',')} · ` : ''}${fmt(sc)}${rec ? ' · record !' : ''}`); G.audio.play(rec ? 'perfect' : 'coin');
    this.best = Math.max(this.best, d); G.tw.at(1.8, () => this.afterPitch());
  }
  afterPitch() { if (this.over) return; if (this.pitch >= this.cfg.pitches) { this.score = this.total; this.finish({ best: this.best }); return; } this.phase = 'back'; this.ret = 0; this.cb.vx = this.cb.vy = 0; this.G.tw.at(0.9, () => this.nextPitch(0.9)); }
  onImpact(a, b, s, px, py, nx, ny, seg) { const G = this.G; if (a !== this.cb && b !== this.cb) return; G.creature.impact(this.cb.x - nx * this.cb.r, this.cb.y - ny * this.cb.r, 0.5, nx, ny, s); if (s > 6) { G.hitFX(px, py, -nx, -ny, s * 0.7, { noSlow: true, noStop: true, shake: 0.4 }); if (seg?.kind === 'tramp') G.audio.play('boing'); } }
  dispose() { super.dispose(); const G = this.G; G.engine.follow = null; G.creature.setForm('full'); this.cb.maxV = 42; this.cb.grav = 1; G.physics.clearSegs('bb'); }
}

// =============================== BASKETBALL ===============================
export class Basket extends Mini {
  constructor(G) {
    super(G, 'basket'); this.streak = 0; this.baskets = 0; this.phase = 'aim'; this.aim = null; this.shotT = 0; this.rim = false; this.special = null; this.bestStreak = 0; this.netK = 0; this.shake = 0;
    const box = G.sandbox.box; this.hx = box.r - 1.3; this.hy0 = clamp(box.top * 0.58, 3.6, 6.2); this.hy = this.hy0; this.hw = 0.82;
    const g = this.group; this.hoop = new THREE.Group(); g.add(this.hoop);
    const board = new THREE.Mesh(roundBox(0.16, 1.9, 2.2, 0.06), std('#ffffff')); board.position.set(0.95, 0.65, -0.3); this.hoop.add(board);
    const frame = new THREE.Mesh(roundBox(0.18, 0.7, 0.9, 0.04), std('#ff7aa2')); frame.position.set(0.9, 0.35, -0.3); this.hoop.add(frame);
    this.ringG = new THREE.Group(); this.hoop.add(this.ringG); this.ring = new THREE.Mesh(new THREE.TorusGeometry(this.hw, 0.07, 10, 36), std('#ff6a2a', { roughness: 0.3, emissive: 0x000000 })); this.ring.rotation.x = Math.PI / 2; this.ring.scale.y = 0.55; this.ringG.add(this.ring);
    // Filet : cordes souples qui ondulent, s'étirent quand la balle passe
    this.net = new THREE.Group(); this.ringG.add(this.net); const netM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }); this.strands = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 4), netM); st.geometry.translate(0, -0.5, 0); st.position.set(Math.cos(a) * this.hw, 0, Math.sin(a) * this.hw * 0.55); st.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); this.net.add(st); this.strands.push({ st, a }); }
    for (let k = 1; k <= 2; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(this.hw * (1 - k * 0.17), 0.012, 4, 24), netM); r.rotation.x = Math.PI / 2; r.scale.y = 0.55; r.position.y = -k * 0.32; this.net.add(r); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 10, 10), std('#7fb8ff')); pole.position.set(1.15, -5, -0.6); this.hoop.add(pole);
    const P = G.physics; this.segs = [P.seg(0, 0, 0, 0, { kind: 'rim', group: 'bk', bounce: 0.55, r: 0.07 }), P.seg(0, 0, 0, 0, { kind: 'rim', group: 'bk', bounce: 0.55, r: 0.07 }), P.seg(0, 0, 0, 0, { kind: 'board', group: 'bk', bounce: 0.65, r: 0.06 })];
    const c = G.creature; c.setForm('full'); c.sizeT = 0.5; c.size = 0.5; const cb = this.cb; cb.r = c.radius(); cb.bounce = 0.62; cb.walk = 0; this.first = (G.s.plays.basket || 0) <= 1; this.placeHoop(); this.respawn();
  }
  placeHoop() { const x = this.hx, y = this.hy; this.hoop.position.set(x, y, 0); const [a, b, c] = this.segs; a.ax = a.bx = x - this.hw; a.ay = a.by = y; b.ax = b.bx = x + this.hw; b.ay = b.by = y; c.ax = c.bx = x + 0.95; c.ay = y - 0.3; c.by = y + 1.6; }
  respawn() {
    const G = this.G, cb = this.cb, box = G.sandbox.box; this.phase = 'aim'; this.rim = false; this.wasScored = false; cb.x = rand(box.l + 0.8, Math.max(box.l + 1, this.hx - 2.6)); cb.y = cb.r + 0.02; cb.vx = cb.vy = 0; cb.av = 0; cb.angle = 0; this.fromX = cb.x;
    G.engine.particles.burst(new THREE.Vector3(cb.x, cb.y, 0.3), 8, { shape: 'sparkle', color: [0xffffff, 0xffd36b], speed: 2.5, life: 0.5, size: 0.2 });
    if (G.has('panier')) { this.special = this.baskets > 0 && this.baskets % 3 === 0 ? 'gold' : this.t > 18 ? 'move' : null; this.ring.material.color.set(this.special === 'gold' ? '#ffcf4d' : '#ff6a2a'); this.ring.material.emissive.set(this.special === 'gold' ? 0x8a6000 : 0x000000); }
  }
  down(sx, sy) { if (this.ready > 0 || this.over || this.phase !== 'aim') return; const w = this.G.engine.toWorld(sx, sy); this.aim = { x0: w.x, y0: w.y, x: w.x, y: w.y, step: 0 }; this.G.audio.play('tick'); }
  move(sx, sy) { if (!this.aim) return; const w = this.G.engine.toWorld(sx, sy); this.aim.x = w.x; this.aim.y = w.y; const [, , L] = this.shotV(); const step = Math.floor(L / 4); if (step !== this.aim.step) { this.aim.step = step; this.G.audio.play('tickc', { k: Math.min(1, L / 24) }); this.G.haptic('tick'); } }
  shotV() { const a = this.aim; let vx = (a.x0 - a.x) * 6.5, vy = (a.y0 - a.y) * 6.5; const L = Math.hypot(vx, vy); if (L > 24) { vx *= 24 / L; vy *= 24 / L; } return [vx, vy, Math.min(L, 24)]; }
  up() {
    if (!this.aim || this.over) { this.aim = null; return; } const [vx, vy, L] = this.shotV(); this.aim = null; this.G.creature.pull = null; if (L < 3) return;
    const G = this.G, cb = this.cb; cb.vx = vx; cb.vy = vy; cb.av = -vx * 1.2; this.phase = 'shot'; this.shotT = 0; this.rim = false; this.prevY = cb.y; G.audio.play('throw'); G.audio.play('boing'); G.creature.express({ eyeOpen: 1.3, mouth: 0.8, tears: G.stage >= 2 ? 0.6 : 0 }, 1.2);
  }
  update(dt, t) {
    this.t += dt; const G = this.G, cb = this.cb, E = G.engine, c = G.creature; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) { this.go = true; this.t = 0; } }
    if (this.special === 'move') { this.hy = this.hy0 + Math.sin(t * 1.6) * 1.1; this.placeHoop(); } else if (this.hy !== this.hy0) { this.hy = this.hy0; this.placeHoop(); }
    // Filet et arceau : ondulation, étirement, tremblement
    this.netK = Math.max(0, this.netK - dt * 1.6); this.shake = Math.max(0, this.shake - dt * 3);
    for (const { st, a } of this.strands) { st.scale.y = 1 + Math.sin(this.netK * 12) * this.netK * 0.5; st.rotation.y = Math.sin(t * 2 + a) * 0.05 + Math.sin(this.netK * 18 + a) * this.netK * 0.3; }
    this.ringG.rotation.z = Math.sin(t * 40) * this.shake * 0.05; this.ringG.position.y = -this.netK * 0.06;
    if (this.phase === 'aim') { cb.x = this.fromX; cb.vx = 0; c.lookAt.set(1, 0.6);
      if (this.aim) { const dx = this.aim.x - this.aim.x0, dy = this.aim.y - this.aim.y0; const L = Math.hypot(dx, dy); c.pull = { ang: Math.atan2(dy, dx) - Math.PI / 2, k: clamp(L / 3.5, 0, 0.7) }; c.express({ eyeOpen: 1.3, pupil: 0.6, brow: -0.6, mouth: 0.3 }, 0.2); } }
    if (this.phase === 'shot') {
      this.shotT += dt; if (this.streak >= 3 && cb.speed > 4) G.trail(cb, 30, [0xff6a2a, 0xffd36b, 0xff3d3d]);
      const inX = Math.abs(cb.x - this.hx) < this.hw - 0.1; if (this.prevY >= this.hy && cb.y < this.hy && inX && cb.vy < 0) this.scored(); this.prevY = cb.y;
      if (this.wasScored ? this.shotT - this.scoredAt > 1.1 : (cb.ground && this.shotT > 1.6) || this.shotT > 3.5) { if (!this.wasScored) { this.streak = 0; G.audio.play('deny'); } this.respawn(); }
    }
    const mult = this.multNow(); G.ui.hud({ time: Math.max(0, this.cfg.dur - (this.go ? this.t : 0)), score: this.score, streak: this.streak >= 2 ? `Série ×${String(mult).replace('.', ',')}${this.streak >= 3 ? ' · EN FEU' : ''}` : '', hint: this.first && this.baskets === 0 && this.phase === 'aim' ? 'Tire vers l\'arrière, relâche : à toi de trouver l\'angle et la force' : '' });
    if (this.go && this.t >= this.cfg.dur && this.phase !== 'shot') { G.audio.play('whistle'); this.finish({ baskets: this.baskets, streak: this.bestStreak }); }
  }
  multNow() { return Math.min(5, 1 + Math.max(0, this.streak - 1) * 0.5); }
  scored() {
    const G = this.G, E = G.engine; if (this.wasScored) return; this.wasScored = true; this.scoredAt = this.shotT; this.streak++; this.baskets++; this.bestStreak = Math.max(this.bestStreak, this.streak);
    const far = this.hx - this.fromX > 5.5; const swish = !this.rim; const sp = this.special === 'gold' ? 3 : this.special === 'move' ? 2 : 1; const pts = Math.round((100 + (far ? 50 : 0)) * (swish ? 1.5 : 1) * this.multNow() * sp);
    this.pts(pts, this.hx, this.hy + 1.2, [swish ? 'Sans toucher' : 'Panier', far ? 'de loin' : '', sp > 1 ? `×${sp}` : '', this.streak >= 2 ? `série ×${this.streak}` : ''].filter(Boolean).join(' · ')); this.netK = 1;
    G.audio.play(swish ? 'swish' : 'coin'); if (this.streak >= 3) G.audio.play('crowd', { k: Math.min(1, this.streak / 6) }); G.haptic('strong'); E.shake(3);
    E.particles.burst(new THREE.Vector3(this.hx, this.hy, 0.3), 16, { shape: this.streak >= 3 ? 'star' : 'sparkle', color: sp === 3 ? [0xffcf4d, 0xffffff] : [0xff7aa2, 0xffd36b, 0x7fd8ff], speed: 5, up: 2, g: 6, life: 0.9, size: 0.28, additive: false });
    if (swish) G.ui.word('SWISH !', E.toScreen(new THREE.Vector3(this.hx, this.hy + 0.6, 0)), 0.6, '#4d8dff'); G.creature.express({ eyeOpen: 0.1, squint: 1, mouth: 0.8 }, 0.8); G.addTrauma(0.6);
  }
  onImpact(a, b, s, px, py, nx, ny, seg) {
    const G = this.G, cb = this.cb; if (a !== cb && b !== cb) return; G.creature.impact(cb.x - nx * cb.r, cb.y - ny * cb.r, 0.5, nx, ny, s);
    if (seg?.kind === 'rim') { this.rim = true; this.shake = Math.min(1, s / 10); G.audio.play('rim'); } else if (seg?.kind === 'board') G.audio.play('board'); else if (s > 4) G.audio.play('thud', { k: clamp(s / 25), st: G.stage });
    if (s > 9) G.hitFX(px, py, -nx, -ny, s * 0.6, { noSlow: true, noStop: true, shake: 0.3 });
  }
  dispose() { super.dispose(); const G = this.G; G.physics.clearSegs('bk'); G.creature.setForm('full'); G.creature.pull = null; G.creature.sizeT = 0.85; }
}

export const MINIS = { boxe: Boxe, baseball: Baseball, basket: Basket };
