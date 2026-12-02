// Mini-jeux physiques de MIMO. L'accessoire est une mascotte en mousse inanimée à l'image de Mimo (le vrai Mimo
// reste dans sa chambre, jamais deux à l'écran). Contrôle direct, aucune trajectoire affichée, sons et vibrations doux.
import { THREE } from './engine.js';
import { Physics, Body } from './physics.js';
import { rbox, mesh, tex } from './room.js';
import { GAMES } from './data.js';
import { audio } from './audio.js';
import { clamp, damp, lerp, rand, pick, ease, fmt, TAU } from './util.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const STEEL = () => new THREE.MeshStandardMaterial({ color: '#d6dce6', roughness: 0.3, metalness: 0.6 });

/** Décors : salle de sport, terrain, piste, table de flipper — chauds, arrondis, lisibles. */
function gym(g, x0, w = 12, mats = [x0 - 2.7, x0 + 2.7]) {
  const floorT = tex(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f3c88e' : '#eebd80'; c.fillRect(0, i * 32, 256, 32); } c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 5; c.strokeRect(20, 20, 216, 216); }, [w / 4, 2]);
  floorT.repeat.set(w / 4, 6); const f = mesh(new THREE.PlaneGeometry(w + 30, 26), M('#ffffff', { map: floorT, roughness: 0.5 }), x0, 0, 8.5, g, false); f.rotation.x = -Math.PI / 2;
  const wallT = tex(128, 128, (c) => { c.fillStyle = '#bfe6ff'; c.fillRect(0, 0, 128, 128); c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(0, 60, 128, 10); }, [w / 3, 3]);
  wallT.repeat.set((w + 30) / 3, 3); mesh(new THREE.PlaneGeometry(w + 30, 14), M('#ffffff', { map: wallT, roughness: 0.9 }), x0, 7, -4.5, g, false);
  mesh(rbox(w + 30, 0.3, 0.15, 0.06), M('#7fb8ff'), x0, 0.15, -4.42, g, false);
  const ban = mesh(new THREE.PlaneGeometry(3.2, 0.9), new THREE.MeshBasicMaterial({ map: tex(512, 140, (c) => { c.fillStyle = '#ff7aa2'; c.beginPath(); c.roundRect(0, 0, 512, 140, 40); c.fill(); c.fillStyle = '#fff'; c.font = '900 70px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MIMO GYM', 256, 74); }), transparent: true }), x0, 5.6, -4.4, g, false); ban.castShadow = false;
  mats.forEach((mx, i) => mesh(rbox(0.5, 4.2, 1.6, 0.2), M('#ff9fc8', { roughness: 0.9 }), mx + (i ? 0.25 : -0.25), 2.1, -0.2, g)); // tapis de protection : ce sont les murs, visibles
}
function field(g, x0, len = 400) {
  const grass = tex(256, 64, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#8fe08a' : '#7fd47a'; c.fillRect(i * 32, 0, 32, 64); } }, [len / 8, 1]);
  grass.repeat.set(len / 8, 1); const f = mesh(new THREE.PlaneGeometry(len, 60), M('#ffffff', { map: grass, roughness: 0.9 }), x0 + len / 2 - 20, 0, 7, g, false); f.rotation.x = -Math.PI / 2;
  const sky = mesh(new THREE.PlaneGeometry(len + 100, 60), new THREE.MeshBasicMaterial({ map: tex(4, 256, (c) => { const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#5fb8ff'); gr.addColorStop(0.7, '#cfeeff'); gr.addColorStop(1, '#fff0f6'); c.fillStyle = gr; c.fillRect(0, 0, 4, 256); }), fog: false }), x0 + len / 2, 22, -24, g, false);
  for (let i = 0; i < len / 30; i++) { const h = mesh(new THREE.SphereGeometry(rand(7, 12), 18, 10), M(i % 2 ? '#9fe39a' : '#86d98a', { roughness: 1 }), x0 - 10 + i * 30 + rand(10), 0, -20, g, false); h.scale.y = 0.35; }
  for (let i = 0; i < len / 14; i++) { const cl = new THREE.Group(); for (let j = 0; j < 3; j++) mesh(new THREE.SphereGeometry(rand(0.7, 1.2), 12, 8), M('#ffffff', { roughness: 1 }), j * 0.9, Math.sin(j) * 0.3, 0, cl, false); cl.position.set(x0 + i * 14 + rand(6), rand(7, 12), rand(-16, -10)); g.add(cl); }
  for (let m = 10; m < len * 1.4; m += 10) { const x = x0 + m / 1.4; mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), M('#ffffff'), x, 0.8, -2.4, g, false);
    const s = mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ map: tex(128, 64, (c) => { c.fillStyle = m % 50 ? '#ffd36b' : '#ff7aa2'; c.beginPath(); c.roundRect(0, 0, 128, 64, 18); c.fill(); c.fillStyle = '#4a2a3e'; c.font = '900 34px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(`${m} m`, 64, 44); }), transparent: true }), x, 1.8, -2.38, g, false); s.castShadow = false; }
}

/** Gants de boxe (frappes) et batte. */
function glove(color) { const g = new THREE.Group(); const m = M(color, { roughness: 0.35 }); const f = new THREE.Mesh(new THREE.SphereGeometry(0.34, 22, 16), m); f.scale.set(1.15, 1, 1); g.add(f); const th = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), m); th.position.set(0.1, 0.25, 0.2); g.add(th); const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 18), M('#ffffff')); cuff.rotation.z = Math.PI / 2; cuff.position.x = -0.42; g.add(cuff); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.6, 12), M('#ffd6c2')); arm.rotation.z = Math.PI / 2; arm.position.x = -1.35; g.add(arm); g.traverse((o) => (o.castShadow = true)); return g; }
function bat() { const prof = [[0, 0], [0.11, 0], [0.12, 0.04], [0.06, 0.1], [0.055, 0.7], [0.07, 1.05], [0.11, 1.45], [0.14, 1.85], [0.14, 2.05], [0.11, 2.15], [0, 2.18]].map(([x, y]) => new THREE.Vector2(x, y)); const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 24), M('#e0a860', { roughness: 0.5 }))); const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.5, 14), M('#ff6fae', { roughness: 0.8 })); grip.position.y = 0.38; g.add(grip); g.position.y = -0.3; const p = new THREE.Group(); p.add(g); p.traverse((o) => (o.castShadow = true)); return p; }
function pinMesh() { const prof = [[0, 0], [0.07, 0], [0.1, 0.08], [0.11, 0.2], [0.08, 0.34], [0.045, 0.42], [0.06, 0.52], [0.055, 0.58], [0, 0.61]].map(([x, y]) => new THREE.Vector2(x, y)); const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 16), M('#ffffff', { roughness: 0.25 }))); return g; }

class Mini {
  constructor(G, id) {
    this.G = G; this.id = id; this.cfg = GAMES[id]; this.score = 0; this.t = 0; this.over = false; this.ready = 0.25; this.go = false; this.path = []; this.first = !(G.s.rec || {})[id];
    this.g = new THREE.Group(); G.E.scene.add(this.g); this.P = new Physics(); this.m = G.mascotFor(); this.mb = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, ground: true, held: false, locked: false, walk: 0 };
    // Lumière propre au mini-jeu : toujours claire et chaude, quelle que soit l'heure dans la chambre
    this.g.add(new THREE.HemisphereLight('#fff4e6', '#ffc2a8', 1.6)); const sun = this.sun = new THREE.DirectionalLight('#fff3dc', 1.9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -3, near: 0.5, far: 40 }); sun.shadow.camera.updateProjectionMatrix(); this.g.add(sun); this.g.add(sun.target); const fill = new THREE.DirectionalLight('#fff0e0', 0.45); fill.position.set(0, 3, 12); this.g.add(fill);
  }
  light(x, y = 2, z = 0) { this.sun.position.set(x + 4, y + 9, z + 6); this.sun.target.position.set(x, y - 1.5, z); }
  /** Mètres par pixel dans le plan du jeu (la caméra d'un mini-jeu n'est pas celle de la chambre). */
  mpp() { const E = this.G.E; const a = E.toWorld(0, E.h / 2), b = E.toWorld(E.w, E.h / 2); return (b.x - a.x) / E.w; }
  cam(o) { this.G.E.override = o; this.cx = o.look.x; this.light(o.look.x, o.look.y); }
  pts(n, x, y, label) { n = Math.round(n); this.score += n; this.G.ui.pop(`+${fmt(n)}`, this.G.E.toScreen(new THREE.Vector3(x, y, 0.3)), label); }
  track(sx, sy) { const t = performance.now() / 1000; this.path.push([sx, sy, t]); while (this.path.length > 2 && t - this.path[0][2] > 0.1) this.path.shift(); }
  fingerV() { const p = this.path; if (p.length < 2) return [0, 0]; const a = p[0], b = p[p.length - 1]; const dt = Math.max(0.016, b[2] - a[2]); return [(b[0] - a[0]) / dt, (b[1] - a[1]) / dt]; }
  tickReady(dt) { this.t += dt; if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) { this.go = true; this.t = 0; } } }
  finish(extra = {}) { if (this.over) return; this.over = true; this.G.endMini({ id: this.id, score: Math.round(this.score), ...extra }); }
  dispose() { this.G.E.scene.remove(this.g); }
  down() {} move() {} up() {}
}

// =================================================================== PUNCHING-BALL
class Punch extends Mini {
  constructor(G) {
    super(G, 'punch'); const X = this.X = 3000; gym(this.g, X); this.th = 0; this.w = 0; this.L = 1.3; this.combo = 0; this.best = 0; this.hits = 0; this.counters = 0; this.lastHit = -9;
    const st = new THREE.Group(); st.position.set(X, 0, 0); this.g.add(st); mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.2, 28), M('#ff6b6b', { roughness: 0.5 }), 0, 0.1, 0, st);
    this.spring = new THREE.Group(); this.spring.position.y = 0.2; st.add(this.spring); const pts = []; for (let i = 0; i <= 100; i++) { const a = i / 100; pts.push(new THREE.Vector3(Math.cos(a * TAU * 6) * 0.12, a * 0.55, Math.sin(a * TAU * 6) * 0.12)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 0.022, 6), STEEL(), 0, 0, 0, this.spring); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 10), STEEL(), 0, 0.85, 0, this.spring);
    this.m.size = 0.78; this.gloves = [-1, 1].map((sd) => { const gl = glove(sd < 0 ? '#ff4d6d' : '#4d8dff'); gl.scale.set(-sd, 1, 1); this.g.add(gl); return { g: gl, sd, t: 1, x: 0, y: 0 }; });
    this.cam(G.E.frame(X, 1.75, 4.6, 4.4));
  }
  center() { return { x: this.X + Math.sin(this.th) * this.L, y: 0.2 + Math.cos(this.th) * this.L }; }
  down(sx, sy) { this.path = []; this.track(sx, sy); if (this.ready > 0 || this.over) return; const w = this.G.E.toWorld(sx, sy); this.p = { x: w.x, y: w.y, t: this.t, fired: false, lx: w.x, ly: w.y }; }
  move(sx, sy) {
    this.track(sx, sy); const p = this.p; if (!p || p.fired) return; const E = this.G.E, w = E.toWorld(sx, sy), c = this.center(), R = this.m.radius() * 1.05; const [vsx, vsy] = this.fingerV(); const k = this.mpp(); const vx = vsx * k, vy = -vsy * k; const sp = Math.hypot(vx, vy);
    const ex = w.x - p.lx, ey = w.y - p.ly; const L2 = ex * ex + ey * ey || 1e-6; const tt = clamp(((c.x - p.lx) * ex + (c.y - p.ly) * ey) / L2); const qx = p.lx + ex * tt, qy = p.ly + ey * tt;
    if (sp > 3.5 && Math.hypot(qx - c.x, qy - c.y) < R) { p.fired = true; this.punch(qx, qy, vx, vy, sp); } p.lx = w.x; p.ly = w.y;
  }
  up() { const p = this.p; this.p = null; if (!p || p.fired || this.ready > 0 || this.over) return; const c = this.center(); if (Math.hypot(p.x - c.x, p.y - c.y) < this.m.radius() * 1.25 && this.t - p.t < 0.45) this.punch(p.x, p.y, (Math.sign(c.x - p.x) || 1) * 7, 0, 7, 'jab'); }
  punch(x, y, vx, vy, sp, forced) {
    const G = this.G, c = this.center(), R = this.m.radius(); const type = forced || (vy > Math.abs(vx) * 1.1 ? 'upper' : 'hook'); const k = clamp(sp / 14, 0.35, 1.5); const dir = type === 'upper' ? (Math.sign(c.x - x) || 1) * 0.4 : Math.sign(vx) || 1;
    let nx = x - c.x, ny = y - c.y; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; const px = c.x + nx * R, py = c.y + ny * R; const counter = this.w * dir < -1.2; const head = py > c.y + R * 0.25;
    if (this.t - this.lastHit < 1.0) this.combo++; else this.combo = 1; this.lastHit = this.t; this.best = Math.max(this.best, this.combo); this.hits++; if (counter) this.counters++;
    const mult = Math.min(4, 1 + (this.combo - 1) * 0.2) * (counter ? 2 : 1) * (head ? 1.3 : 1); this.pts({ jab: 6, hook: 9, upper: 11 }[type] * (0.6 + 0.6 * k) * mult, px, py + 0.5, counter ? 'Contre' : this.combo >= 3 ? `Combo ×${this.combo}` : null);
    this.w += dir * k * (type === 'upper' ? 2.5 : 5.5); this.m.impact(px, py, 0.45, -nx, -ny, 8 + k * 14); this.m.kick(type === 'upper' ? 10 * k : -7 * k);
    audio.play('punch', { k: clamp(k / 1.3) }); G.haptic(k > 1 ? 'strong' : 'soft'); G.E.shake(0.6 + k * 1.2); G.E.debris.burst(px, py, 0.6, Math.round(1 + k * 2), { colors: ['#fff3c4', '#ffffff'], speed: 1.5 + k * 2, up: 1, size: 0.6, life: 0.8 });
    const gl = this.gloves[dir > 0 ? 0 : 1]; gl.t = 0.3; gl.x = px; gl.y = py; gl.type = type;
  }
  update(dt, t) {
    this.tickReady(dt); const G = this.G; for (let i = 0; i < 2; i++) { const h = dt / 2; this.w += (-60 * this.th - 3.2 * this.w) * h; this.th += this.w * h; if (Math.abs(this.th) > 1.15) { this.th = Math.sign(this.th) * 1.15; this.w *= -0.4; } }
    const c = this.center(), b = this.mb; b.vx = (c.x - b.x) / Math.max(dt, 1e-3); b.vy = (c.y - b.y) / Math.max(dt, 1e-3); b.x = c.x; b.y = c.y; b.angle = -this.th; this.spring.rotation.z = -this.th; this.m.update(dt, t, b);
    const vw = 4.6; for (const gl of this.gloves) { gl.t = Math.min(1, gl.t + dt / 0.24); const out = gl.t < 0.45 ? Math.sin((gl.t / 0.45) * Math.PI / 2) : 1 - (gl.t - 0.45) / 0.55; const rest = new THREE.Vector3(this.X + gl.sd * (vw / 2 + 1.4), c.y - 0.4, 0.7); const hit = new THREE.Vector3(gl.x + gl.sd * 0.2, gl.y, 0.6); gl.g.position.copy(rest.lerp(hit, gl.t < 1 ? out : 0)); gl.g.rotation.z = gl.type === 'upper' ? gl.sd * 0.9 * out : 0; }
    G.ui.miniHud({ time: Math.max(0, this.cfg.dur - (this.go ? this.t : 0)), score: this.score, sub: this.combo >= 2 ? `Combo ×${this.combo}` : '', hint: this.first && this.hits < 3 ? 'Tape la mascotte, ou glisse le doigt à travers pour un crochet' : '' });
    if (this.go && this.t >= this.cfg.dur) { audio.play('whistle'); this.finish({ combo: this.best, counters: this.counters }); }
  }
}

// =================================================================== BASKET
class Basket extends Mini {
  constructor(G) {
    super(G, 'basket'); const X = this.X = 3100; gym(this.g, X, 14, [X - 2.75, X + 2.65]); this.hx = X + 1.4; this.hy = 3.7; this.line = X - 0.4; this.streak = 0; this.baskets = 0; this.bestStreak = 0; this.phase = 'ready'; this.shots = 0; this.netK = 0;
    const hoop = new THREE.Group(); hoop.position.set(this.hx, this.hy, 0); this.g.add(hoop); mesh(rbox(0.16, 1.9, 2.0, 0.06), M('#ffffff'), 0.95, 0.65, -0.3, hoop); mesh(rbox(0.18, 0.7, 0.9, 0.04), M('#ff7aa2'), 0.9, 0.35, -0.3, hoop);
    mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.9, 10), STEEL(), 1.15, -1.75, -0.6, hoop); mesh(new THREE.CylinderGeometry(0.35, 0.4, 0.12, 20), M('#ff7aa2'), 1.15, -3.72, -0.6, hoop); const ring = mesh(new THREE.TorusGeometry(0.82, 0.06, 10, 36), M('#ff6a2a', { metalness: 0.4, roughness: 0.35 }), 0, 0, 0, hoop); ring.rotation.x = Math.PI / 2; ring.scale.y = 0.55; this.ring = ring;
    this.strands = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 4), M('#ffffff', { roughness: 0.9 })); st.geometry.translate(0, -0.5, 0); st.position.set(Math.cos(a) * 0.82, 0, Math.sin(a) * 0.45); st.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); hoop.add(st); this.strands.push({ st, a }); }
    const P = this.P; P.seg(X - 7, 0, X + 7, 0, { kind: 'floor' }); P.seg(X - 2.75, -1, X - 2.75, 20, { kind: 'wall' }); P.seg(X + 2.65, 20, X + 2.65, -1, { kind: 'wall' });
    P.seg(this.hx - 0.82, this.hy, this.hx - 0.82, this.hy, { kind: 'rim', r: 0.07, bounce: 0.5 }); P.seg(this.hx + 0.82, this.hy, this.hx + 0.82, this.hy, { kind: 'rim', r: 0.07, bounce: 0.5 }); P.seg(this.hx + 0.95, this.hy - 0.3, this.hx + 0.95, this.hy + 1.6, { kind: 'board', r: 0.06, bounce: 0.6 });
    this.m.size = 0.5; this.ball = P.add(new Body({ x: X - 1.6, y: 0.5, r: this.m.radius(), m: 0.6, bounce: 0.62, friction: 0.6, drag: 0.03, roll: 0.1 })); P.onImpact = (a, c, s, px, py, nx, ny, seg) => this.impact(s, px, py, nx, ny, seg);
    this.respawn(); this.cam(G.E.frame(X - 0.05, 3.1, 6.0, 7.2));
  }
  spot() { return rand(this.X - 2.1, this.line - 0.4); }
  respawn() { const b = this.ball; this.phase = 'ready'; this.rim = false; this.scored = false; b.x = this.spot(); b.y = b.r + 0.02; b.vx = b.vy = 0; }
  hopBack() { const b = this.ball; this.phase = 'return'; const tx = this.spot(); const T = 0.85; b.vx = (tx - b.x) / T; b.vy = (b.r + 0.05 - b.y) / T + 10 * T; this.retT = T + 0.3; audio.play('hop'); }
  down(sx, sy) { this.path = []; this.track(sx, sy); if (this.ready > 0 || this.over) return; const b = this.ball, w = this.G.E.toWorld(sx, sy); if (!['ready', 'loose'].includes(this.phase) || Math.hypot(b.x - w.x, b.y - w.y) > b.r + 0.6 || b.x > this.line + 0.4) return; this.phase = 'hold'; b.held = true; b.holdK = 26; b.tx = b.x; b.ty = b.y; this.off = [b.x - w.x, b.y - w.y]; this.m.kick(-6); audio.play('touch'); this.G.haptic('tick'); }
  move(sx, sy) { this.track(sx, sy); if (this.phase !== 'hold') return; const b = this.ball, w = this.G.E.toWorld(sx, sy); b.tx = clamp(w.x + this.off[0] * 0.5, this.X - 2.7 + b.r, this.line); b.ty = clamp(w.y + this.off[1] * 0.5, b.r * 0.7, 4.6); }
  up() { if (this.phase !== 'hold') return; const b = this.ball, E = this.G.E; b.held = false; const [vsx, vsy] = this.fingerV(); const k = this.mpp(); let vx = vsx * k, vy = -vsy * k; const sp = Math.hypot(vx, vy); if (sp > 14) { vx *= 14 / sp; vy *= 14 / sp; } this.from = b.x;
    if (sp < 3) { this.phase = 'loose'; return; } b.vx = vx; b.vy = vy; b.av = -vx * 1.5; this.phase = 'shot'; this.shotT = 0; this.rim = false; this.scored = false; this.prevY = b.y; this.shots++; audio.play('whoosh'); }
  impact(s, px, py, nx, ny, seg) { this.m.impact(px, py, 0.4, -nx, -ny, s * 1.3); if (seg?.kind === 'rim') { this.rim = true; audio.play('rim'); this.G.haptic('tick'); } else if (seg?.kind === 'board') audio.play('clunk'); else if (s > 3) audio.play('squish', { k: Math.min(1, s / 12) }); }
  update(dt, t) {
    this.tickReady(dt); const G = this.G, b = this.ball; this.P.step(Math.min(dt, 1 / 30)); this.netK = Math.max(0, this.netK - dt * 1.6);
    for (const { st, a } of this.strands) { st.scale.y = 1 + Math.sin(this.netK * 12) * this.netK * 0.5; st.rotation.y = Math.sin(this.netK * 18 + a) * this.netK * 0.3; }
    if (this.phase === 'shot') { this.shotT += dt; if (this.prevY >= this.hy && b.y < this.hy && Math.abs(b.x - this.hx) < 0.67 && b.vy < 0) this.score1(); this.prevY = b.y; if (this.scored ? this.shotT - this.scoredAt > 1 : (b.ground && this.shotT > 1.2) || this.shotT > 4) { if (!this.scored) this.streak = 0; this.hopBack(); } }
    if (this.phase === 'loose' && b.ground && b.x > this.line + 0.3) this.hopBack(); if (this.phase === 'return') { this.retT -= dt; if (this.retT <= 0 && b.ground) this.respawn(); }
    this.m.update(dt, t, b); G.ui.miniHud({ time: Math.max(0, this.cfg.dur - (this.go ? this.t : 0)), score: this.score, sub: this.streak >= 2 ? `Série ×${this.streak}` : '', hint: this.first && this.shots < 2 ? 'Attrape la mascotte et lance-la dans le panier' : '' });
    if (this.go && this.t >= this.cfg.dur && this.phase !== 'shot') { audio.play('whistle'); this.finish({ baskets: this.baskets, streak: this.bestStreak }); }
  }
  score1() { if (this.scored) return; const G = this.G; this.scored = true; this.scoredAt = this.shotT; this.streak++; this.baskets++; this.bestStreak = Math.max(this.bestStreak, this.streak); const swish = !this.rim, far = this.hx - this.from > 4;
    this.pts((100 + (far ? 50 : 0)) * (swish ? 1.5 : 1) * Math.min(4, 1 + (this.streak - 1) * 0.5), this.hx, this.hy + 1.1, swish ? 'Sans toucher' : 'Panier'); this.netK = 1; this.ball.vx *= 0.3; this.ball.vy *= 0.5; audio.play(swish ? 'swish' : 'ding'); G.haptic('strong'); }
}

// =================================================================== BASEBALL
class Baseball extends Mini {
  constructor(G) {
    super(G, 'baseball'); const X = this.X = 4000; field(this.g, X); this.pitch = 0; this.total = 0; this.best = 0; this.phase = 'wait'; this.bounces = 0; this.restT = 0;
    const dirt = mesh(new THREE.CircleGeometry(2.6, 32), M('#e8b07a', { roughness: 1 }), X, 0.01, -0.4, this.g, false); dirt.rotation.x = -Math.PI / 2; dirt.scale.y = 0.5;
    mesh(rbox(0.3, 2.4, 6, 0.1), M('#ff9fc8'), X - 3.3, 1.2, -1, this.g); // filet de fond : un mur visible
    this.pv = { x: X - 1.0, y: 0.5 }; this.BL = 1.45; this.a = 2.6; this.target = 2.6; this.omega = 0; this.grab = false; this.bat = bat(); this.bat.scale.setScalar(0.72); this.bat.position.set(this.pv.x, this.pv.y, 0.15); this.g.add(this.bat);
    this.zone = mesh(new THREE.RingGeometry(0.36, 0.43, 32), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.35, depthWrite: false }), this.pv.x, this.pv.y + 1.15, 0.05, this.g, false);
    this.mach = new THREE.Group(); this.mach.position.set(X + 3.3, 0, -0.2); this.g.add(this.mach); mesh(rbox(0.9, 0.7, 0.7, 0.12), M('#4a8dff'), 0, 0.55, 0, this.mach); this.wheels = [-1, 1].map((sd) => { const w = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 18), M('#2b2b3a'), -0.25, 0.95, sd * 0.17, this.mach); w.rotation.x = Math.PI / 2; return w; });
    const P = this.P; P.seg(X - 30, 0, X + 2000, 0, { kind: 'floor', friction: 0.35, bounce: 0.9 }); P.seg(X - 3.15, -1, X - 3.15, 30, { kind: 'wall' }); P.onImpact = (a, c, s, px, py, nx, ny, seg) => this.impact(s, px, py, nx, ny, seg);
    this.m.size = 0.38; this.ball = P.add(new Body({ x: X + 3, y: 1.3, r: this.m.radius(), m: 0.4, bounce: 0.6, friction: 0.4, drag: 0.02, grav: 0, maxV: 60, roll: 0.05 })); this.camX = X + 0.9; this.next(1.4);
  }
  next(delay) { const b = this.ball; this.pitch++; this.phase = 'wait'; this.bounces = 0; this.restT = 0; this.waitT = delay; b.grav = 0; b.vx = b.vy = 0; b.ghost = true; }
  down(sx) { this.grab = true; this.aim(sx); } move(sx) { if (this.grab) this.aim(sx); } up() { this.grab = false; this.follow = 0.3; }
  /** La batte suit la position horizontale du doigt : à gauche en garde, à droite frappe terminée. */
  aim(sx) { const a = clamp(3.0 - (sx / this.G.E.w) * 3.7, -0.5, 3.05); this.target = a < this.target - 0.05 ? Math.max(-0.5, a - 0.25) : a; }
  impact(s, px, py, nx, ny, seg) { this.m.impact(px, py, 0.4, -nx, -ny, s * 1.2); if (this.phase === 'fly' && seg?.kind === 'floor' && s > 3) { this.bounces++; audio.play('squish', { k: Math.min(1, s / 15) }); this.G.haptic('tick'); this.G.ui.pop(`Rebond ${this.bounces}`, this.G.E.toScreen(new THREE.Vector3(this.ball.x, this.ball.y + 0.8, 0.3))); } }
  update(dt, t) {
    this.t += dt; const G = this.G, b = this.ball; const prev = this.a; this.follow = Math.max(0, (this.follow || 0) - dt); const act = this.grab || this.follow > 0; const tgt = act ? this.target : 2.6; const mw = act ? 34 : 5; this.a += clamp(tgt - this.a, -mw * dt, mw * dt); this.omega = dt > 0 ? (this.a - prev) / dt : 0; this.bat.rotation.z = this.a - Math.PI / 2;
    if (this.phase === 'pitch') this.contact(prev, this.a); for (const w of this.wheels) w.rotation.y += dt * 18; this.zone.material.opacity = this.phase === 'pitch' ? 0.5 + Math.sin(t * 18) * 0.25 : 0.2;
    if (this.phase === 'wait') { this.waitT -= dt; b.x = this.X + 2.9; b.y = 1.3; if (this.waitT <= 0) { this.phase = 'pitch'; b.ghost = false; b.grav = 0.45; b.vx = -(5.4 + this.pitch * 0.8) * rand(0.95, 1.05); const T = (b.x - this.pv.x) / -b.vx; b.vy = (this.pv.y + 1.15 - b.y + 0.5 * 20 * b.grav * T * T) / T; audio.play('clunk'); G.E.shake(0.8); } }
    if (this.phase === 'pitch' && b.x < this.pv.x - 1.6) { this.phase = 'miss'; audio.play('deny'); G.tw.at(1.1, () => this.after()); }
    this.P.step(Math.min(dt, 1 / 30)); if (this.phase === 'fly') { b.av = -Math.hypot(b.vx, b.vy) * 1.5; if (b.ground && b.speed < 0.45) { this.restT += dt; if (this.restT > 0.5) this.land(); } else this.restT = 0; }
    this.m.update(dt, t, b); const live = this.phase === 'fly' || this.phase === 'rest'; const tx = live ? b.x + 1.2 : this.X + 0.9; this.camX = damp(this.camX, Math.max(this.X + 0.9, tx), live ? 8 : 4, dt);
    this.camH = damp(this.camH || 5.8, live ? Math.max(5.8, b.y + 3) : 5.8, 3, dt); this.cam(G.E.frame(this.camX, this.camH / 2 - 0.4, 6.4, this.camH));
    G.ui.miniHud({ label: `Lancer ${Math.min(this.pitch, this.cfg.pitches)}/${this.cfg.pitches}`, score: this.total + (live ? this.live() : 0), sub: live ? `${this.dist()} m${this.bounces ? ` · ${this.bounces} rebond${this.bounces > 1 ? 's' : ''}` : ''}` : '', hint: this.first && this.pitch === 1 && !live ? 'Glisse le doigt de gauche à droite au moment où la mascotte arrive' : '' });
  }
  contact(a0, a1) {
    const G = this.G, b = this.ball; const dx = b.x - this.pv.x, dy = b.y - this.pv.y, d = Math.hypot(dx, dy); if (d < 0.3 || d > this.BL + b.r) return; const ang = Math.atan2(dy, dx), tol = b.r / d; if (ang < Math.min(a0, a1) - tol || ang > Math.max(a0, a1) + tol) return;
    const w = this.omega, rc = clamp(d, 0.3, this.BL); const ux = -Math.sin(ang) * w * rc, uy = Math.cos(ang) * w * rc; const sg = Math.sign(w) || 1, nx = -Math.sin(ang) * sg, ny = Math.cos(ang) * sg; const vn = (b.vx - ux) * nx + (b.vy - uy) * ny; if (vn >= 0) return;
    let vx = b.vx - 1.6 * vn * nx, vy = b.vy - 1.6 * vn * ny; const sweet = clamp(1 - Math.abs(rc - 1.15) / 0.8); vx *= 0.65 + 0.35 * sweet; vy *= 0.65 + 0.35 * sweet; const sp = Math.hypot(vx, vy); if (sp > 46) { vx *= 46 / sp; vy *= 46 / sp; }
    b.vx = vx; b.vy = vy; b.grav = 0.7; b.x += nx * 0.12; b.y += ny * 0.12; this.phase = vx > 2 ? 'fly' : 'pitch'; const q = clamp(Math.hypot(vx, vy) / 34); this.m.impact(b.x - nx * b.r, b.y - ny * b.r, 0.4, nx, ny, 10 + q * 20); this.m.kick(-10 * q);
    audio.play('smack', { k: q }); G.E.shake(1 + q * 3); G.haptic('strong'); G.hitstop = 0.03 + q * 0.04;
  }
  dist() { return Math.max(0, Math.round((this.ball.x - this.X) * 1.4)); }
  live() { return this.dist() * 10 + this.bounces * 15; }
  land() { const G = this.G; this.phase = 'rest'; const d = this.dist(), sc = this.live(); this.total += sc; this.score = this.total; this.best = Math.max(this.best, d); G.ui.banner(`${d} m`, `${this.bounces} rebond${this.bounces > 1 ? 's' : ''} · +${fmt(sc)}`); audio.play('ding'); G.tw.at(1.6, () => this.after()); }
  after() { if (this.over) return; if (this.pitch >= this.cfg.pitches) { this.score = this.total; this.finish({ best: this.best }); return; } this.G.tw.at(0.5, () => this.next(1.0)); }
}

// =================================================================== BOWLING
class Bowling extends Mini {
  constructor(G) {
    super(G, 'bowling'); const X = this.X = 5000, g = this.g; this.frame = 1; this.roll = 1; this.phase = 'aim'; this.strikes = 0; this.spares = 0; this.knocked = 0; this.LW = 0.82; this.PZ = -11.2; this.END = -12.6;
    const lane = tex(128, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f2c98e' : '#ecc086'; c.fillRect(i * 16, 0, 16, 256); } for (let i = 0; i < 5; i++) { c.fillStyle = '#ff7aa2'; c.beginPath(); c.moveTo(24 + i * 20, 70); c.lineTo(30 + i * 20, 84); c.lineTo(18 + i * 20, 84); c.fill(); } }, [1, 3]);
    const pl = mesh(new THREE.PlaneGeometry(this.LW * 2, 16), M('#ffffff', { map: lane, roughness: 0.2 }), X, 0, -6, g, false); pl.rotation.x = -Math.PI / 2;
    for (const sd of [-1, 1]) { mesh(rbox(0.12, 0.35, 16, 0.04), M('#4a8dff'), X + sd * (this.LW + 0.4), 0.17, -6, g); const gut = mesh(new THREE.PlaneGeometry(0.34, 16), M('#c8ccd6', { metalness: 0.4, roughness: 0.3 }), X + sd * (this.LW + 0.17), -0.04, -6, g, false); gut.rotation.x = -Math.PI / 2; }
    const fl = mesh(new THREE.PlaneGeometry(30, 40), M('#ffb98f', { roughness: 0.9 }), X, -0.05, -8, g, false); fl.rotation.x = -Math.PI / 2;
    mesh(new THREE.PlaneGeometry(14, 7), M('#ffd7bf', { roughness: 1 }), X, 3.4, this.END - 0.8, g, false); const sg = mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: tex(512, 128, (c) => { c.fillStyle = '#ff7aa2'; c.beginPath(); c.roundRect(0, 0, 512, 128, 40); c.fill(); c.fillStyle = '#fff'; c.font = '900 64px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('MIMO BOWL', 256, 68); }), transparent: true }), X, 3.0, this.END - 0.7, g, false); sg.castShadow = false;
    for (const sd of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(30, 7), M(sd < 0 ? '#ffd9e6' : '#bfe6ff', { roughness: 1 }), X + sd * 3.5, 3.4, -8, g, false); w.rotation.y = -sd * Math.PI / 2; }
    this.pins = []; for (let k = 0; k < 4; k++) for (let i = 0; i <= k; i++) { const m = pinMesh(); for (const y of [0.4, 0.44]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 16), M('#ff4d6d')); r.rotation.x = Math.PI / 2; r.position.y = y; m.add(r); } m.traverse((o) => (o.castShadow = true)); g.add(m); this.pins.push({ m, x0: (i - k / 2) * 0.3, z0: this.PZ - k * 0.27 }); }
    this.rack(); this.m.size = 0.36; this.mx = 0; this.mz = 0; this.vx = 0; this.vz = 0; this.spin = 0; this.camZ = 4.4; this.camera(0, true);
  }
  rack() { for (const p of this.pins) { p.gone = false; p.down = false; p.x = p.x0; p.z = p.z0; p.vx = p.vz = 0; p.fall = 0; p.ax = 0; p.az = 1; p.m.visible = true; p.m.position.set(this.X + p.x, 0, p.z); p.m.rotation.set(0, 0, 0); } }
  standing() { return this.pins.filter((p) => !p.gone && !p.down); }
  camera(dt, snap) { const E = this.G.E; const z = clamp(this.mz + 4.4, this.END + 6.6, 4.4); this.camZ = snap ? z : damp(this.camZ, z, 4, dt); const low = clamp((4.4 - this.camZ) / 10); this.G.E.override = { fov: E.h > E.w ? 62 : 46, pos: { x: this.X + this.mx * 0.25, y: 2.6 - low * 0.6, z: this.camZ }, look: { x: this.X + this.mx * 0.1, y: 0, z: this.camZ - 6.5 } }; this.cx = this.X; }
  down(sx, sy) { this.path = []; this.track(sx, sy); if (this.ready > 0 || this.over || this.phase !== 'aim') return; this.aiming = true; this.mx = clamp(((sx / this.G.E.w) - 0.5) * 2.2, -0.55, 0.55); audio.play('tap'); }
  move(sx, sy) { this.track(sx, sy); if (!this.aiming) return; const p = this.path; if (p.length > 1 && Math.abs(p[p.length - 1][1] - p[0][1]) < 12) this.mx = clamp(((sx / this.G.E.w) - 0.5) * 2.2, -0.55, 0.55); }
  up() {
    if (!this.aiming) return; this.aiming = false; const [vsx, vsy] = this.fingerV(); const H = this.G.E.h; if (-vsy < H * 0.5) { this.G.ui.miniHint('Glisse vers le haut pour lancer'); return; }
    const sp = clamp(-vsy / H * 3.2, 4.5, 13); const ang = clamp(Math.atan2(vsx, -vsy), -0.22, 0.22); this.vx = Math.sin(ang) * sp; this.vz = -Math.cos(ang) * sp; this.phase = 'roll'; this.rollT = 0; this.hitAny = false; this.gutter = false; this.rollStart = this.rollStart ?? 10; audio.play('roll', { k: sp / 13 }); this.G.haptic('soft');
  }
  sim(h) {
    const R = this.m.radius(), PR = 0.1, e = 0.7; const fr = Math.exp(-h * 0.08);
    if (this.phase === 'roll') { this.vx *= fr; this.vz *= fr; this.mx += this.vx * h; this.mz += this.vz * h; this.spin += Math.hypot(this.vx, this.vz) / R * h; if (!this.gutter && Math.abs(this.mx) > this.LW - R * 0.3) { this.gutter = true; this.vx = 0; audio.play('clunk'); } if (this.gutter) this.mx = Math.sign(this.mx) * (this.LW + 0.12); }
    const list = this.pins.filter((p) => !p.gone);
    if (this.phase === 'roll' && !this.gutter) for (const p of list) { const dx = p.x - this.mx, dz = p.z - this.mz, d = Math.hypot(dx, dz); if (d < R + PR && d > 1e-4) { const nx = dx / d, nz = dz / d; const rv = (p.vx - this.vx) * nx + (p.vz - this.vz) * nz; if (rv < 0) { const j = (-(1 + e) * rv) / (1 / 4 + 1); this.vx -= (j / 4) * nx; this.vz -= (j / 4) * nz; p.vx += j * nx + rand(-0.25, 0.25) * j; p.vz += j * nz; this.knock(p, -rv); } p.x = this.mx + nx * (R + PR); p.z = this.mz + nz * (R + PR); } }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], c = list[j]; const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz), rr = PR * 2 * (a.down || c.down ? 1.6 : 1); if (d < rr && d > 1e-4) { const nx = dx / d, nz = dz / d; const rv = (c.vx - a.vx) * nx + (c.vz - a.vz) * nz; if (rv < 0) { const jj = ((-(1 + e) * rv) / 2) * rand(0.75, 1.15); a.vx -= jj * nx; a.vz -= jj * nz; c.vx += jj * nx; c.vz += jj * nz; this.knock(a, -rv); this.knock(c, -rv); } const pen = (rr - d) / 2; a.x -= nx * pen; a.z -= nz * pen; c.x += nx * pen; c.z += nz * pen; } }
    for (const p of list) { p.vx *= Math.exp(-h * 2.2); p.vz *= Math.exp(-h * 2.2); p.x += p.vx * h; p.z += p.vz * h; if (Math.abs(p.x) > this.LW + 0.3) { p.x = Math.sign(p.x) * (this.LW + 0.3); p.vx *= -0.3; this.knock(p, 1); } if (p.z < this.END) { p.gone = true; p.down = true; p.m.visible = false; } }
  }
  knock(p, s) { if (p.down || s < 0.35) return; p.down = true; p.fall = 0; const l = Math.hypot(p.vx, p.vz) || 1; p.ax = p.vx / l; p.az = p.vz / l; audio.play('pins', { k: Math.min(1, s / 6) }); if (!this.hitAny) { this.hitAny = true; this.G.haptic('strong'); this.G.E.shake(1.2); } }
  update(dt, t) {
    this.tickReady(dt); for (let i = 0; i < 4; i++) this.sim(dt / 4);
    for (const p of this.pins) { if (p.gone) continue; if (p.down) p.fall = Math.min(1, p.fall + dt * 5); const a = (p.fall * Math.PI) / 2; p.m.position.set(this.X + p.x, 0, p.z); p.m.rotation.set(p.az * a, 0, -p.ax * a); }
    const b = this.mb, R = this.m.radius(); b.x = this.X + this.mx; b.y = R - (this.gutter ? 0.12 : 0); this.m.update(dt, t, b); this.m.root.position.z = this.mz; this.m.shadow.position.z = this.mz; this.m.roll.rotation.x = -this.spin; this.m.express({ cover: this.phase === 'roll' ? 1 : 0 }, 0.2);
    if (this.phase === 'roll') { this.rollT += dt; if (this.mz < this.END - 0.3 || (Math.hypot(this.vx, this.vz) < 0.3 && this.rollT > 1) || this.rollT > 8) { this.phase = 'settle'; this.settleT = 1.4; } }
    if (this.phase === 'settle') { this.settleT -= dt; if (this.settleT <= 0) this.count(); } this.camera(dt);
    const st = this.standing().length; this.G.ui.miniHud({ label: `Manche ${Math.min(this.frame, this.cfg.frames)}/${this.cfg.frames} · lancer ${this.roll}`, score: this.score, sub: this.phase === 'aim' ? `${st} quille${st > 1 ? 's' : ''} debout` : '', hint: this.first && this.frame === 1 && this.roll === 1 && this.phase === 'aim' ? 'Pose le doigt pour placer la mascotte, puis glisse vers le haut' : '' });
  }
  count() {
    const G = this.G; const was = this.rollStart ?? 10, now = this.standing().length, down = was - now; this.knocked += down; let bonus = 0, label = '';
    if (this.roll === 1 && now === 0) { bonus = 30; label = 'STRIKE !'; this.strikes++; } else if (this.roll === 2 && now === 0) { bonus = 15; label = 'SPARE !'; this.spares++; }
    if (down * 10 + bonus) this.pts(down * 10 + bonus, this.X, 0.8, label || `${down} quille${down > 1 ? 's' : ''}`); if (label) { G.ui.banner(label, `+${down * 10 + bonus}`); audio.play('chime'); } else audio.play(down ? 'ding' : 'deny');
    for (const p of this.pins) if (p.down) { p.gone = true; p.m.visible = false; }
    const next = () => { this.mx = 0; this.mz = 0; this.vx = this.vz = 0; this.gutter = false; this.spin = 0; this.m.roll.rotation.x = 0; this.phase = 'aim'; this.rollStart = this.standing().length; this.camera(0, true); };
    if (this.roll === 1 && now > 0) { this.roll = 2; this.phase = 'wait'; G.tw.at(1.1, next); return; }
    if (this.frame >= this.cfg.frames) { this.phase = 'done'; G.tw.at(1.4, () => this.finish({ strikes: this.strikes, spares: this.spares, pins: this.knocked })); return; }
    this.frame++; this.roll = 1; this.phase = 'wait'; G.tw.at(1.3, () => { this.rack(); next(); });
  }
  dispose() { super.dispose(); this.m.roll.rotation.x = 0; this.m.root.position.z = 0; }
}

// =================================================================== FLIPPER
// Table verticale vue de face. Doigt à gauche : flipper gauche ; à droite : flipper droit (deux doigts possibles).
// Au départ, maintiens puis relâche pour tirer le lanceur. Bumpers, rampes, trois couloirs qui allument un multiplicateur.
class Flipper extends Mini {
  constructor(G) {
    super(G, 'flipper'); const X = this.X = 6000, g = this.g; this.multi = true; this.balls = this.cfg.balls; this.mult = 1; this.chain = 0; this.chainT = 0; this.lanes = [false, false, false]; this.charge = 0; this.charging = false; this.phase = 'plunge'; this.touch = new Map();
    // Table et cadre
    const tableT = tex(256, 512, (c) => { const gr = c.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#7fc8ff'); gr.addColorStop(1, '#ff9fc8'); c.fillStyle = gr; c.fillRect(0, 0, 256, 512); c.fillStyle = 'rgba(255,255,255,0.25)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.arc((i * 61) % 256, (i * 97) % 512, 4 + (i % 4) * 3, 0, TAU); c.fill(); } c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 6; c.beginPath(); c.arc(110, 150, 80, 0, TAU); c.stroke(); });
    mesh(new THREE.PlaneGeometry(4.6, 8.6), M('#ffffff', { map: tableT, roughness: 0.4 }), X, 4.2, -0.35, g, false);
    const rail = M('#ffffff', { roughness: 0.3 }); const P = this.P; P.g = -9;
    const wall = (ax, ay, bx, by, o = {}) => { P.seg(X + ax, ay, X + bx, by, { kind: 'wall', r: 0.06, bounce: 0.5, ...o }); const L = Math.hypot(bx - ax, by - ay); const s = P.segs[P.segs.length - 1]; const w = mesh(rbox(L + 0.12, 0.12, 0.5, 0.05), o.mat || rail, X + (ax + bx) / 2, (ay + by) / 2, -0.1, g); w.rotation.z = Math.atan2(by - ay, bx - ax); w.userData.seg = s; return w; };
    wall(-2.25, 1.7, -2.25, 7.4); wall(2.25, 0, 2.25, 7.4); wall(1.55, 0, 1.55, 6.2); // côtés, couloir du lanceur
    let prev = null; for (let i = 0; i <= 10; i++) { const a = Math.PI - (i / 10) * Math.PI; const p = [Math.cos(a) * 2.25, 7.4 + Math.sin(a) * 0.9]; if (prev) wall(prev[0], prev[1], p[0], p[1]); prev = p; } // dôme du haut
    wall(-2.25, 1.7, -1.42, 1.02); wall(1.55, 1.7, 0.82, 1.02); // couloirs de retour vers les flippers
    this.slings = [[-1.85, 2.75, -1.48, 1.85, 1], [1.25, 2.75, 0.88, 1.85, -1]].map(([ax, ay, bx, by, sd]) => { const m = wall(ax, ay, bx, by, { kind: 'sling', r: 0.07, bounce: 0.3, mat: M('#ffd36b', { emissive: '#ffb020', emissiveIntensity: 0.2 }) }); return { s: m.userData.seg, m, sd, flash: 0 }; });
    // Bumpers
    this.bumpers = [[-1.0, 5.6], [0.3, 5.9], [-0.35, 4.7]].map(([x, y]) => { const grp = new THREE.Group(); grp.position.set(X + x, y, 0); g.add(grp); mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.4, 24), M('#ff6f9e', { roughness: 0.3 }), 0, 0, -0.1, grp).rotation.x = Math.PI / 2; const cap = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.1, 24), M('#ffffff', { emissive: '#ffd36b', emissiveIntensity: 0.1 }), 0, 0, 0.12, grp); cap.rotation.x = Math.PI / 2; return { x: X + x, y, r: 0.34, cap, grp, flash: 0 }; });
    // Couloirs du haut (trois voyants)
    this.laneM = [-1.3, -0.3, 0.7].map((x) => { const l = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 16), M('#ffffff', { emissive: '#ff9fc8', emissiveIntensity: 0.05 }), X + x, 7.1, -0.25, g, false); l.rotation.x = Math.PI / 2; return { x: X + x, l }; });
    // Flippers
    this.flips = [{ px: -1.42, sd: 1 }, { px: 0.82, sd: -1 }].map((f) => { const grp = new THREE.Group(); grp.position.set(X + f.px, 1.02, 0); g.add(grp); const arm = mesh(rbox(0.88, 0.2, 0.35, 0.09), M('#4a8dff', { roughness: 0.3 }), f.sd * 0.4, 0, 0, grp); mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.4, 16), M('#ffffff'), 0, 0, 0, grp).rotation.x = Math.PI / 2; return { ...f, px: X + f.px, py: 1.02, L: 0.84, a: -0.5, w: 0, on: false, grp, arm }; });
    // Lanceur
    this.plunger = mesh(rbox(0.4, 0.5, 0.3, 0.08), M('#ff6f9e'), X + 1.9, 0.25, 0, g); this.m.size = 0.3;
    this.ball = P.add(new Body({ x: X + 1.9, y: 0.8, r: this.m.radius(), m: 0.3, bounce: 0.35, friction: 0.3, drag: 0.02, roll: 0.02, maxV: 18 })); P.seg(X + 1.55, 0.52, X + 2.25, 0.52, { kind: 'floor' });
    P.onImpact = (a, c, s, px, py, nx, ny, seg) => { if (s > 2) { audio.play('soft', { k: Math.min(1, s / 10) }); this.m.impact(px, py, 0.3, -nx, -ny, s); } };
    this.cam(G.E.frame(X, 4.15, 4.9, 8.9, 0.06));
  }
  setFlip(i, on) { const f = this.flips[i]; if (f.on !== on) { f.on = on; audio.play(on ? 'flip' : 'tap'); if (on) this.G.haptic('tick'); } }
  pdown(id, sx) { if (this.ready > 0 || this.over) return; if (this.phase === 'plunge') { this.charging = true; return; } const i = sx < this.G.E.w / 2 ? 0 : 1; this.touch.set(id, i); this.setFlip(i, true); }
  pup(id) { if (this.phase === 'plunge' && this.charging) { this.charging = false; this.launch(); return; } const i = this.touch.get(id); this.touch.delete(id); if (i !== undefined && ![...this.touch.values()].includes(i)) this.setFlip(i, false); }
  down(sx) { this.pdown('m', sx); } up() { this.pup('m'); }
  launch() { const b = this.ball; b.vy = 10 + this.charge * 5; b.vx = 0; this.phase = 'play'; this.charge = 0; audio.play('plunger'); this.G.haptic('soft'); }
  /** Flipper contre balle : capsule en rotation, vitesse de surface transmise. */
  flipHit(f, h) {
    const b = this.ball; const ca = Math.cos(f.a), sa = Math.sin(f.a); const tx = f.px + f.sd * ca * f.L, ty = f.py + sa * f.L; const ex = tx - f.px, ey = ty - f.py; const L2 = ex * ex + ey * ey; let t = ((b.x - f.px) * ex + (b.y - f.py) * ey) / L2; t = clamp(t);
    const qx = f.px + ex * t, qy = f.py + ey * t; let nx = b.x - qx, ny = b.y - qy; const d = Math.hypot(nx, ny), R = b.r + 0.1; if (d >= R || d < 1e-6) return; nx /= d; ny /= d; b.x = qx + nx * R; b.y = qy + ny * R;
    const r = t * f.L; const ux = -ny * 0 + (-(qy - f.py)) * f.w * f.sd, uy = (qx - f.px) * f.w * f.sd; const rvx = b.vx - ux, rvy = b.vy - uy; const vn = rvx * nx + rvy * ny; if (vn < 0) { b.vx -= 1.35 * vn * nx; b.vy -= 1.35 * vn * ny; if (Math.abs(f.w) > 3) { audio.play('smack', { k: 0.4 }); this.m.kick(-6); } } void r;
  }
  physics(dt) {
    const n = 6, h = dt / n; const b = this.ball;
    for (let k = 0; k < n; k++) {
      for (const f of this.flips) { const tgt = f.on ? 0.5 : -0.5; const prev = f.a; f.a = clamp(f.a + Math.sign(tgt - f.a) * Math.min(Math.abs(tgt - f.a), 30 * h), -0.5, 0.5); f.w = (f.a - prev) / h; }
      this.P.sub(h); for (const f of this.flips) this.flipHit(f, h);
      for (const bu of this.bumpers) { const dx = b.x - bu.x, dy = b.y - bu.y, d = Math.hypot(dx, dy); if (d < bu.r + b.r && d > 1e-4) { const nx = dx / d, ny = dy / d; b.x = bu.x + nx * (bu.r + b.r); b.y = bu.y + ny * (bu.r + b.r); b.vx = nx * 8; b.vy = ny * 8; bu.flash = 1; this.chain = this.chainT > 0 ? this.chain + 1 : 1; this.chainT = 1.5; this.pts(50 * this.mult * (1 + (this.chain - 1) * 0.5), bu.x, bu.y + 0.5, this.chain >= 3 ? `Chaîne ×${this.chain}` : null); audio.play('bump', { k: Math.min(1, this.chain / 5) }); this.G.haptic('soft'); this.m.kick(-8); } }
      for (const sl of this.slings) { const s = sl.s; const ex = s.bx - s.ax, ey = s.by - s.ay; const L2 = ex * ex + ey * ey; const tt = clamp(((b.x - s.ax) * ex + (b.y - s.ay) * ey) / L2); const qx = s.ax + ex * tt, qy = s.ay + ey * tt; if (Math.hypot(b.x - qx, b.y - qy) < b.r + 0.1 && tt > 0.15 && tt < 0.85 && !sl.cool) { const nx = -ey, ny = ex; const l = Math.hypot(nx, ny); const sg = Math.sign((b.x - qx) * nx + (b.y - qy) * ny) || 1; b.vx = (nx / l) * sg * 7; b.vy = (ny / l) * sg * 7 + 2; sl.flash = 1; sl.cool = 0.2; this.pts(10 * this.mult, qx, qy + 0.4); audio.play('bump', { k: 0.3 }); } }
    }
  }
  update(dt, t) {
    this.tickReady(dt); const b = this.ball, G = this.G; this.chainT -= dt; for (const sl of this.slings) { sl.cool = Math.max(0, (sl.cool || 0) - dt); sl.flash = Math.max(0, sl.flash - dt * 4); sl.m.material.emissiveIntensity = 0.2 + sl.flash; }
    if (this.phase === 'plunge') { b.x = this.X + 1.9; b.vx = 0; if (b.y < 0.85) { b.y = 0.85; b.vy = 0; } if (this.charging) this.charge = Math.min(1, this.charge + dt * 1.3); this.plunger.position.y = 0.25 - this.charge * 0.3; }
    else this.plunger.position.y = damp(this.plunger.position.y, 0.25, 10, dt);
    this.physics(dt);
    if (this.phase === 'play') { for (const [i, l] of this.laneM.entries()) if (!this.lanes[i] && Math.abs(b.y - 7.1) < 0.3 && Math.abs(b.x - l.x) < 0.3) { this.lanes[i] = true; l.l.material.emissiveIntensity = 1.2; audio.play('ding'); this.pts(100 * this.mult, l.x, 7.4); if (this.lanes.every(Boolean)) { this.mult++; this.lanes = [false, false, false]; G.tw.at(0.4, () => this.laneM.forEach((q) => (q.l.material.emissiveIntensity = 0.05))); G.ui.banner(`Multiplicateur ×${this.mult}`, ''); audio.play('chime'); } }
      if (b.y < -0.5) this.drain(); else if (b.x > this.X + 1.6 && b.y < 1.2 && b.speed < 0.6) this.phase = 'plunge'; }
    for (const bu of this.bumpers) { bu.flash = Math.max(0, bu.flash - dt * 4); bu.cap.material.emissiveIntensity = 0.1 + bu.flash * 1.4; bu.grp.scale.setScalar(1 + bu.flash * 0.12); }
    for (const f of this.flips) f.grp.rotation.z = f.sd * f.a;
    this.m.update(dt, t, b); this.m.express({ cover: 1 }, 0.2);
    G.ui.miniHud({ label: `Balle ${Math.min(this.cfg.balls - this.balls + 1, this.cfg.balls)}/${this.cfg.balls}`, score: this.score, sub: this.mult > 1 ? `×${this.mult}` : '', hint: this.first && this.phase === 'plunge' && this.balls === this.cfg.balls ? 'Maintiens puis relâche pour lancer. Ensuite : touche à gauche ou à droite' : '', gauge: this.phase === 'plunge' ? this.charge : null });
  }
  drain() { const G = this.G; this.balls--; audio.play('deny'); G.haptic('soft'); if (this.balls <= 0) { this.phase = 'over'; G.tw.at(0.8, () => this.finish({ mult: this.mult })); return; } this.phase = 'plunge'; const b = this.ball; b.x = this.X + 1.9; b.y = 0.85; b.vx = b.vy = 0; this.mult = Math.max(1, this.mult - 1); }
}

export const MINIS = { punch: Punch, basket: Basket, baseball: Baseball, bowling: Bowling, flipper: Flipper };
