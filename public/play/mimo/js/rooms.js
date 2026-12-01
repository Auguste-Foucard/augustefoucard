// Les trois espaces qui s'ajoutent à la chambre : la salle de sport, l'atelier et l'usine.
// Chacun est propre et lisible : un sol, deux ou trois équipements, rien de décoratif à acheter.
// Coordonnées : chaque pièce est un groupe décalé en x (ox) ; la physique travaille en coordonnées du monde.
import { THREE } from './engine.js';
import { Body, anchor } from './physics.js';
import { roundBox, canvasTex } from './world.js';
import { factoryRate } from './data.js';
import { Creature } from './creature.js';
import { makeBat, makeMachine, makePin, makeGoal } from './gear.js';
import { TAU, clamp, damp, rand, lerp } from './util.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
const metal = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.55 });
function mesh(geo, mat, x, y, z, parent, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }

/** Murs, sol, plinthe : une coque de pièce propre. */
function shell(g, o) {
  const floor = mesh(new THREE.PlaneGeometry(30, 24), std(0xffffff, { map: canvasTex(256, 256, o.floor, [6, 5]), roughness: 0.8 }), 0, 0, -1, g, false); floor.rotation.x = -Math.PI / 2;
  const wallM = std(0xffffff, { map: canvasTex(256, 256, o.wall, [7, 8]), roughness: 0.9 }); mesh(new THREE.PlaneGeometry(16, 16), wallM, 0, 8, -5, g, false);
  for (const sd of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(12, 16), wallM, sd * 7.5, 8, 1, g, false); w.rotation.y = -sd * Math.PI / 2; }
  mesh(new THREE.BoxGeometry(16, 0.3, 0.12), std(o.trim || '#ffffff'), 0, 0.15, -4.92, g, false);
  return { wallM };
}
const sign = (text, bg, fg, w = 256, h = 96) => canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `bold ${Math.round(h * 0.42)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h / 2 + 2); });

class Room {
  constructor(G, def) { this.G = G; this.def = def; this.id = def.id; this.ox = def.x; this.group = new THREE.Group(); this.group.position.x = this.ox; this.group.visible = false; G.engine.scene.add(this.group); this.build(); }
  get box() { return this.G.sandbox.box; }
  enter() { this.group.visible = true; this.refresh(); }
  exit() { this.group.visible = false; this.teardown(); }
  build() {} refresh() {} teardown() {} update() {} down() { return false; } move() {} up() { return false; } onImpact() {} held() {}
}

// =============================== SALLE DE SPORT ===============================
// Présentoir du matériel acheté. Toucher un équipement lance sa partie. Le punching-ball est un Mimo en mousse
// monté sur ressort : on peut aussi lui lancer Mimo dessus pour le faire osciller.
export class Sport extends Room {
  build() {
    const g = this.group;
    shell(g, { floor: (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f3c88e' : '#eebd80'; c.fillRect(0, i * 32, 256, 32); } c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 5; c.strokeRect(20, 20, 216, 216); },
      wall: (c, w) => { c.fillStyle = '#bfe6ff'; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(0, 120, w, 16); }, trim: '#7fb8ff' });
    const banner = mesh(new THREE.PlaneGeometry(4, 1.1), new THREE.MeshStandardMaterial({ map: sign('MIMO GYM', '#ff7aa2', '#ffffff', 512, 140) }), 0, 6.4, -4.95, g, false); banner.receiveShadow = false;
    this.bench = new THREE.Group(); g.add(this.bench); mesh(roundBox(1.8, 0.3, 0.7, 0.12), std('#7fb8ff'), 0, 0.45, 0, this.bench); for (const x of [-0.7, 0.7]) mesh(roundBox(0.16, 0.42, 0.5, 0.05), std('#ffffff'), x, 0.21, 0, this.bench); this.bench.position.set(0.3, 0, -4.1);
    // Punching-ball : socle lesté, ressort, tige ; le Mimo en mousse est créé à la première visite
    this.standG = new THREE.Group(); g.add(this.standG); mesh(new THREE.CylinderGeometry(0.5, 0.58, 0.18, 28), std('#ff6b6b', { roughness: 0.5 }), 0, 0.09, 0, this.standG);
    this.springG = new THREE.Group(); this.standG.add(this.springG); const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120; pts.push(new THREE.Vector3(Math.cos(a * TAU * 6) * 0.12, a * 0.55, Math.sin(a * TAU * 6) * 0.12)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.022, 6), metal(0xd8dce6), 0, 0, 0, this.springG); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 10), metal(0xb8bcc8), 0, 0.85, 0, this.springG); this.springG.position.y = 0.16;
    this.th = 0; this.w = 0; this.L = 1.25;
    // Panier
    this.hoopG = new THREE.Group(); g.add(this.hoopG);
    mesh(roundBox(0.16, 1.9, 2.2, 0.06), std('#ffffff'), 0.95, 0.65, -0.3, this.hoopG); mesh(roundBox(0.18, 0.7, 0.9, 0.04), std('#ff7aa2'), 0.9, 0.35, -0.3, this.hoopG);
    mesh(new THREE.CylinderGeometry(0.1, 0.1, 10, 10), metal(0x7fb8ff), 1.15, -5, -0.6, this.hoopG);
    this.ringG = new THREE.Group(); this.hoopG.add(this.ringG); const ring = mesh(new THREE.TorusGeometry(0.82, 0.06, 10, 36), metal(0xff6a2a), 0, 0, 0, this.ringG); ring.rotation.x = Math.PI / 2; ring.scale.y = 0.55; this.ring = ring;
    this.net = new THREE.Group(); this.ringG.add(this.net); const netM = std('#ffffff', { roughness: 0.9 }); this.strands = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 4), netM); st.geometry.translate(0, -0.5, 0); st.position.set(Math.cos(a) * 0.82, 0, Math.sin(a) * 0.45); st.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); this.net.add(st); this.strands.push({ st, a }); }
    for (let k = 1; k <= 2; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.82 * (1 - k * 0.17), 0.012, 4, 24), netM); r.rotation.x = Math.PI / 2; r.scale.y = 0.55; r.position.y = -k * 0.32; this.net.add(r); }
    // Baseball : batte sur son râtelier et machine à lancer
    this.bbG = new THREE.Group(); g.add(this.bbG); mesh(roundBox(0.9, 0.12, 0.3, 0.04), std('#c98a4a'), -0.6, 1.0, 0, this.bbG); const bat = makeBat(false); bat.scale.setScalar(0.55); bat.position.set(-0.6, 0.55, 0.12); bat.rotation.z = 0.08; this.bbG.add(bat);
    const mach = makeMachine(); mach.scale.setScalar(0.8); mach.position.set(0.4, 0, 0); this.bbG.add(mach);
    // Bowling : petit triangle de quilles sur un tapis
    this.pinG = new THREE.Group(); g.add(this.pinG); mesh(roundBox(1.3, 0.04, 1.2, 0.02), std('#e8c08a'), 0, 0.02, -0.15, this.pinG, false);
    for (let k = 0; k < 4; k++) for (let i = 0; i <= k; i++) { const p = makePin(); p.scale.setScalar(0.85); p.position.set((i - k / 2) * 0.28, 0.04, -k * 0.24 + 0.2); this.pinG.add(p); }
    // Football : une cage
    this.goalG = makeGoal(1.9, 1.2, 0.6); g.add(this.goalG);
  }
  /** Le Mimo en mousse (un vrai modèle de Mimo, version mousse) : créé une fois, partagé avec le jeu de boxe. */
  foamMimo() {
    if (!this.foam) { const f = new Creature(this.G.engine.scene, { foam: true }); f.size = f.sizeT = 0.6; f.root.visible = false; f.shadowM.visible = false; this.G.engine.scene.add(f.shadowM); Object.assign(f.target, { happy: 1, smile: 1.2, blush: 0.5 }); this.foam = f; this.fb = { x: 0, y: 0, vx: 0, vy: 0, angle: 0, ground: true, held: false }; }
    return this.foam;
  }
  layout() { const b = this.G.engine.bounds; const L = Math.max(b.l, -6.6), R = Math.min(b.r, 6.6); this.bagX = L + 1.15; this.hoopX = R - 1.3; this.hoopY = clamp(b.top * 0.58, 3.6, 6.2); this.L0 = L; this.R0 = R; }
  refresh() {
    const s = this.G.s; this.layout(); const L = this.L0, R = this.R0;
    this.standG.visible = !!s.owned.sac; this.standG.position.set(this.bagX, 0, 0); if (s.owned.sac) { this.foamMimo(); this.foam.root.visible = this.foam.shadowM.visible = this.group.visible; }
    this.hoopG.visible = !!s.owned.panier; this.hoopG.position.set(this.hoopX, this.hoopY, 0);
    this.bbG.visible = !!s.owned.batte; this.bbG.position.set(R - 0.2, 0, -4.4);
    this.pinG.visible = !!s.owned.quilles; this.pinG.position.set(L + 0.4, 0, -3.6);
    this.goalG.visible = !!s.owned.cage; this.goalG.position.set(clamp((L + R) / 2 - 0.9, L + 1.4, R - 1.4), 0, -4.7);
    this.bench.position.x = clamp((L + R) / 2 + 1.2, L + 1, R - 1);
  }
  exit() { super.exit(); if (this.foam && !this.G.mini) { this.foam.root.visible = false; this.foam.shadowM.visible = false; } }
  /** Position du Mimo en mousse au bout de son ressort (angle th, 0 = droit). */
  foamPos() { return { x: this.ox + this.bagX + Math.sin(this.th) * this.L, y: 0.2 + Math.cos(this.th) * this.L }; }
  stations() {
    const s = this.G.s, ox = this.ox, V = (x, y, z) => new THREE.Vector3(x, y, z); const L = [];
    if (s.owned.sac) { const p = this.foamPos(); L.push({ game: 'boxe', p: V(p.x, p.y, 0), r: 0.8 }); }
    if (s.owned.panier) L.push({ game: 'basket', p: V(ox + this.hoopX + 0.4, this.hoopY, 0), r: 1 });
    if (s.owned.batte) L.push({ game: 'baseball', p: V(ox + this.bbG.position.x - 0.1, 0.8, this.bbG.position.z), r: 0.8 });
    if (s.owned.quilles) L.push({ game: 'bowling', p: V(ox + this.pinG.position.x, 0.4, this.pinG.position.z), r: 0.8 });
    if (s.owned.cage) L.push({ game: 'foot', p: V(ox + this.goalG.position.x, 0.6, this.goalG.position.z), r: 0.9 });
    return L;
  }
  /** Toucher un équipement lance sa partie (sauf si on attrape Mimo). */
  down(w, sx, sy) {
    const G = this.G, E = G.engine; if (Math.hypot(G.cb.x - w.x, G.cb.y - w.y) < G.cb.r + 0.4) return false;
    let best = null, bd = 1e9; for (const st of this.stations()) { const p = E.toScreen(st.p); const R = Math.max(46, (E.toScreen(st.p.clone().add(new THREE.Vector3(st.r, 0, 0))).x - p.x)); const d = Math.hypot(p.x - sx, p.y - sy); if (d < R && d < bd) { bd = d; best = st; } }
    if (!best) return false; G.audio.play('tap'); G.haptic('tick'); G.startMini(best.game); return true;
  }
  /** Le punching-ball : ressort amorti ; Mimo lancé dessus le fait osciller. */
  swingFoam(dt, t) {
    const G = this.G; if (!this.foam || !this.standG.visible) return; const K = (G.lv('sac') >= 2 ? 90 : 60), C = 3.2;
    for (let i = 0; i < 2; i++) { const h = dt / 2; this.w += (-K * this.th - C * this.w) * h; this.th += this.w * h; if (Math.abs(this.th) > 1.15) { this.th = Math.sign(this.th) * 1.15; this.w *= -0.4; } }
    const p = this.foamPos(), fb = this.fb; fb.vx = (p.x - fb.x) / Math.max(dt, 1e-3); fb.vy = (p.y - fb.y) / Math.max(dt, 1e-3); fb.x = p.x; fb.y = p.y; fb.angle = -this.th;
    this.springG.rotation.z = -this.th; this.foam.update(dt, t, fb, 0); this.foam.shadowM.position.set(p.x, 0.015, 0);
    if (!G.mini) { const b = G.cb, r = this.foam.radius(); const dx = b.x - p.x, dy = b.y - p.y; const d = Math.hypot(dx, dy); if (d < r + b.r && d > 0.01) { const nx = dx / d, ny = dy / d; const rv = b.vx * nx + b.vy * ny; b.x = p.x + nx * (r + b.r); b.y = p.y + ny * (r + b.r); if (rv < 0) { b.vx -= 1.6 * rv * nx; b.vy -= 1.6 * rv * ny; this.w += (-rv * -nx) * 0.9; this.foam.impact(p.x + nx * r, p.y + ny * r, 0.4, -nx, -ny, -rv * 1.5); if (-rv > 3) { G.audio.play('foam', { k: Math.min(1, -rv / 14) }); G.discover('mousse', 'Rebond sur le punching-ball'); } } } }
  }
  update(dt, t) { this.swingFoam(dt, t); for (const { st, a } of this.strands) st.rotation.y = Math.sin(t * 2 + a) * 0.04; }
}

// =============================== ATELIER ===============================
// Mannequin de test en bois : 7 pièces articulées (bassin, buste, tête, bras, jambes), posé sur un support.
const DUMMY = [
  { id: 'bassin', r: 0.27, m: 5, x: 0, y: 1.25, w: [0.62, 0.42] },
  { id: 'buste', r: 0.3, m: 6, x: 0, y: 1.75, w: [0.7, 0.62], parent: 'bassin' },
  { id: 'tete', r: 0.25, m: 2, x: 0, y: 2.3, parent: 'buste' },
  { id: 'brasG', r: 0.15, m: 1.4, x: -0.44, y: 1.55, len: 0.62, parent: 'buste' },
  { id: 'brasD', r: 0.15, m: 1.4, x: 0.44, y: 1.55, len: 0.62, parent: 'buste' },
  { id: 'jambeG', r: 0.17, m: 2.2, x: -0.17, y: 0.72, len: 0.72, parent: 'bassin' },
  { id: 'jambeD', r: 0.17, m: 2.2, x: 0.17, y: 0.72, len: 0.72, parent: 'bassin' },
];
function woodTex(hp, seed) { return canvasTex(128, 64, (c) => { c.fillStyle = '#f0cf9a'; c.fillRect(0, 0, 128, 64); c.strokeStyle = 'rgba(160,100,40,0.25)'; c.lineWidth = 2; for (let i = 0; i < 7; i++) { c.beginPath(); const y = 6 + i * 9; c.moveTo(0, y); c.bezierCurveTo(40, y + 4, 80, y - 4, 128, y + 2); c.stroke(); }
  const k = 1 - hp / 100; if (k > 0.1) { let a = seed; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; c.strokeStyle = '#5a3418'; c.lineCap = 'round'; for (let i = 0; i < Math.ceil(k * 7); i++) { let x = r() * 128, y = r() * 64; c.lineWidth = 1.5 + k * 2; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 22; c.lineTo(x, y); } c.stroke(); } }
  if (k > 0.05) { c.fillStyle = `rgba(90,52,24,${k * 0.35})`; for (let i = 0; i < Math.ceil(k * 6); i++) { c.beginPath(); c.arc((i * 47 + seed) % 128, (i * 29 + seed) % 64, 3 + k * 5, 0, TAU); c.fill(); } } }); }

export class Atelier extends Room {
  build() {
    const g = this.group;
    shell(g, { floor: (c) => { c.fillStyle = '#d8d2c8'; c.fillRect(0, 0, 256, 256); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % 256, (i * 53) % 256, 6, 6); c.strokeStyle = 'rgba(0,0,0,0.08)'; c.lineWidth = 2; c.strokeRect(0, 0, 256, 256); },
      wall: (c, w) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffe2c4' : '#ffd8b4'; c.fillRect(i * 32, 0, 32, w); } }, trim: '#c98a4a' });
    // Panneau à outils et établi
    const peg = mesh(roundBox(2.6, 1.8, 0.08, 0.04), std('#f6e6c8', { map: canvasTex(128, 72, (c) => { c.fillStyle = '#f6e6c8'; c.fillRect(0, 0, 128, 72); c.fillStyle = '#d8c29a'; for (let x = 6; x < 128; x += 10) for (let y = 6; y < 72; y += 10) c.fillRect(x, y, 2, 2); c.fillStyle = '#7a8aa0'; c.fillRect(14, 14, 6, 40); c.fillRect(10, 12, 14, 8); c.fillRect(40, 20, 30, 6); c.fillRect(66, 14, 6, 18); c.fillStyle = '#ff7aa2'; c.fillRect(88, 16, 8, 36); c.fillRect(84, 14, 16, 6); }) }), -1.2, 5.4, -4.9, g, false);
    mesh(roundBox(3.4, 0.22, 1.1, 0.06), std('#c98a4a'), 0, 1.3, -4.3, g); for (const x of [-1.5, 1.5]) mesh(roundBox(0.16, 1.2, 0.9, 0.04), std('#a86a3a'), x, 0.6, -4.3, g);
    mesh(new THREE.PlaneGeometry(4, 1), new THREE.MeshStandardMaterial({ map: sign('ATELIER', '#ffd36b', '#4a2a5e', 512, 128) }), 0, 7.4, -4.95, g, false);
    this.perch = new THREE.Group(); g.add(this.perch); mesh(roundBox(2.0, 0.16, 1.0, 0.05), std('#c98a4a'), 0, 0, 0, this.perch); for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), std('#a86a3a'), sd * 0.8, -0.3, -0.35, this.perch); this.perch.position.set(1.4, 3.3, -4.4);
    // Support du mannequin
    this.stand = new THREE.Group(); g.add(this.stand); mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.12, 24), metal(0x8a96a8), 0, 0.06, 0, this.stand); mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 10), metal(0xb8bcc8), 0, 0.62, -0.25, this.stand);
    // Pièces du mannequin (maillages ; les corps sont créés à l'entrée)
    this.parts = DUMMY.map((d, i) => { const mat = std(0xffffff, { map: woodTex(100, i * 991 + 7), roughness: 0.75 }); let geo;
      if (d.id === 'tete') geo = new THREE.SphereGeometry(d.r, 20, 14); else if (d.w) geo = roundBox(d.w[0], d.w[1], 0.42, 0.14); else geo = new THREE.CapsuleGeometry(d.r * 0.9, d.len - d.r * 1.8, 6, 12);
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m);
      if (d.id === 'tete') { const dec = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(32, 32, 30, 0, TAU); c.fill(); c.fillStyle = '#2b2b3a'; c.beginPath(); c.moveTo(32, 32); c.arc(32, 32, 30, 0, Math.PI / 2); c.fill(); c.beginPath(); c.moveTo(32, 32); c.arc(32, 32, 30, Math.PI, Math.PI * 1.5); c.fill(); }) })); dec.position.set(0, 0.05, d.r * 0.98); m.add(dec); }
      if (d.id === 'buste') { const dec = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(32, 32, 30, 0, TAU); c.fill(); c.fillStyle = '#2b2b3a'; c.beginPath(); c.moveTo(32, 32); c.arc(32, 32, 30, 0, Math.PI / 2); c.fill(); c.beginPath(); c.moveTo(32, 32); c.arc(32, 32, 30, Math.PI, Math.PI * 1.5); c.fill(); }) })); dec.position.set(0, 0.08, 0.22); m.add(dec); }
      return { d, mesh: m, mat, hp: 100, flat: 0, sq: 0, body: null, gone: false, seed: i * 991 + 7 }; });
    // Marteau (visible pendant la frappe)
    this.hammer = new THREE.Group(); g.add(this.hammer); mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 10), std('#c98a4a'), 0, 0.45, 0, this.hammer); const hd = mesh(roundBox(0.34, 0.16, 0.16, 0.04), metal(0x9aa4b8), 0, 0.92, 0, this.hammer); hd.rotation.z = 0; this.hammer.visible = false; this.hamT = 1;
    // Presse hydraulique
    this.press = new THREE.Group(); g.add(this.press); const fr = metal(0x5a8adf); for (const sd of [-1, 1]) mesh(roundBox(0.18, 3.1, 0.4, 0.05), fr, sd * 0.68, 1.55, 0, this.press); mesh(roundBox(1.6, 0.3, 0.5, 0.08), fr, 0, 3.15, 0, this.press); mesh(roundBox(1.4, 0.16, 0.6, 0.05), metal(0x8a96a8), 0, 0.08, 0, this.press);
    this.ramG = new THREE.Group(); this.press.add(this.ramG); mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 12), metal(0xd8dce6), 0, 0.95, 0, this.ramG); this.ramPlate = mesh(roundBox(1.15, 0.22, 0.55, 0.05), metal(0x6a7488), 0, 0, 0, this.ramG);
    this.btn = mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.1, 18), std('#ff3d3d', { roughness: 0.3 }), 0.68, 1.4, 0.26, this.press); this.btn.rotation.x = Math.PI / 2; mesh(roundBox(0.34, 0.34, 0.1, 0.04), std('#ffd36b'), 0.68, 1.4, 0.2, this.press);
    this.ramY = 2.75; this.ramState = 'up'; this.CH = 2.3;
    // Boule de démolition
    this.crane = new THREE.Group(); g.add(this.crane); mesh(roundBox(2.2, 0.26, 0.4, 0.06), std('#ffd36b'), 0, 0, 0, this.crane); mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 10), metal(0x5a5a6a), 0, -0.18, 0, this.crane);
    this.ballM = mesh(new THREE.SphereGeometry(0.42, 24, 16), metal(0x4a4e5a), 0, 0, 0, g); this.links = []; for (let i = 0; i < 14; i++) { const l = mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12), metal(0x8a8e9a), 0, 0, 0, g, false); l.rotation.y = i % 2 ? Math.PI / 2 : 0; this.links.push(l); }
  }
  layout() { const b = this.G.engine.bounds; const L = Math.max(b.l, -6.6), R = Math.min(b.r, 6.6); this.dx = clamp((L + R) / 2 + 0.25, L + 1.8, R - 2); this.px = R - 0.95; this.wx = Math.max(L + 0.7, this.dx - 1.3); this.wy = Math.min(b.top - 0.5, 4.0); }
  refresh() {
    const s = this.G.s; this.layout(); this.stand.position.x = this.dx; this.stand.visible = !!s.owned.mannequin; this.press.visible = !!s.owned.presse; this.press.position.x = this.px; this.crane.visible = this.ballM.visible = !!s.owned.boule; this.links.forEach((l) => (l.visible = !!s.owned.boule)); this.crane.position.set(this.wx, this.wy + 0.15, -0.1);
    for (const p of this.parts) p.mesh.visible = !!s.owned.mannequin && !p.gone; this.setupPhysics();
  }
  /** Corps physiques : mannequin articulé sur son support, presse, boule au bout de sa chaîne. */
  setupPhysics() {
    const G = this.G, P = G.physics, s = G.s, ox = this.ox; this.teardown();
    if (s.owned.mannequin) {
      const saved = s.dummy.parts; const by = {};
      for (const p of this.parts) { const st = saved?.[p.d.id]; p.hp = st ? st.hp : 100; p.flat = st ? st.flat : 0; p.gone = st ? st.gone : false; p.mesh.visible = !p.gone; this.paint(p); if (p.gone) continue;
        p.body = P.add(new Body({ x: ox + this.dx + p.d.x, y: p.d.y, r: p.d.r * (1 - p.flat * 0.5), m: p.d.m, bounce: 0.15, friction: 0.8, kind: 'dummy', group: 'dummy', drag: 0.4 })); p.body.part = p; by[p.d.id] = p; }
      this.pins = [];
      for (const p of this.parts) { if (!p.body || !p.d.parent) continue; const q = by[p.d.parent]; if (!q) continue; const len = Math.hypot(p.d.x - q.d.x, p.d.y - q.d.y); p.joint = P.joint(q.body, p.body, len, { tag: 'dummy', k: 0.9, damp: 0.35 });
        // Haubans : bras tenus aussi par le bassin, jambes et tête aussi par le buste (posture stable, mais souple)
        const other = p.d.parent === 'buste' ? by.bassin : by.buste; if (other && p.d.id !== 'buste') p.brace = P.joint(other.body, p.body, Math.hypot(p.d.x - other.d.x, p.d.y - other.d.y), { tag: 'dummy', k: p.d.id.startsWith('jambe') ? 0.95 : 0.7, damp: 0.3 }); }
      const free = s.dummy.fallen; if (!free) { for (const id of ['bassin', 'buste', 'tete']) if (by[id]) this.pins.push(P.joint(anchor(ox + this.dx + by[id].d.x, by[id].d.y), by[id].body, 0, { tag: 'dummy', k: id === 'bassin' ? 1 : id === 'buste' ? 0.5 : 0.25, damp: 0.5 })); }
    }
    if (s.owned.presse) { this.ramSeg = P.seg(ox + this.px - 0.55, this.ramY - 0.11, ox + this.px + 0.55, this.ramY - 0.11, { kind: 'ram', group: 'atelier', bounce: 0 }); P.seg(ox + this.px - 0.7, 0.16, ox + this.px + 0.7, 0.16, { kind: 'floor', group: 'atelier' }); }
    if (s.owned.boule) { this.wa = anchor(ox + this.wx, this.wy); this.ball = P.add(new Body({ x: ox + this.wx, y: this.wy - this.CH, r: 0.42, m: 30, bounce: 0.1, friction: 0.6, kind: 'wrecking', drag: 0.03 })); this.chainJ = P.joint(this.wa, this.ball, this.CH, { tag: 'boule', k: 1, damp: 0.02 }); }
  }
  teardown() { const P = this.G.physics; for (const p of this.parts) if (p.body) { P.remove(p.body); p.body = null; } if (this.ball) { P.remove(this.ball); this.ball = null; } P.clearJoints('dummy'); P.clearJoints('boule'); P.clearSegs('atelier'); this.ramSeg = null; }
  saveDummy() { const s = this.G.s; s.dummy.parts = {}; for (const p of this.parts) s.dummy.parts[p.d.id] = { hp: Math.round(p.hp), flat: Math.round(p.flat * 100) / 100, gone: p.gone }; this.G.dirty = true; }
  paint(p) { p.mat.map = woodTex(p.hp, p.seed); p.mat.needsUpdate = true; p.mat.color.set(0xffffff).lerp(new THREE.Color('#c89a6a'), (1 - p.hp / 100) * 0.4); }
  /** Dégâts sur une pièce : marques, fissures, articulation qui lâche, rupture en copeaux. */
  damage(p, dmg, nx = 0, ny = 1, src) {
    const G = this.G; if (!p.body || p.gone || dmg <= 0.5) return; const before = p.hp; p.hp = Math.max(0, p.hp - dmg); this.lastDmg = G.time; const rec = G.lv('mannequin') >= 3 ? 3 : 1; if (dmg > 5) G.addPts(Math.max(1, Math.round(dmg / 9)) * rec, p.body.x, p.body.y + 0.4, null, true); p.sq = Math.min(1, p.sq + dmg / 25); G.record('force', Math.round(dmg), (v) => `Choc le plus violent : ${v}`);
    if (Math.floor(before / 15) !== Math.floor(p.hp / 15)) this.paint(p);
    if (dmg > 28 || (p.hp < 45 && dmg > 12)) { if (p.joint && !p.joint.broken) { p.joint.broken = true; if (p.brace) p.brace.broken = true; G.audio.play('snap'); G.discover('demonte', 'Membre démonté'); G.days.note('detach'); } if (['bassin', 'buste'].includes(p.d.id) && this.pins.some((j) => !j.broken) && dmg > 20) { for (const j of this.pins) j.broken = true; G.s.dummy.fallen = true; G.discover('chute', 'Mannequin à terre'); } }
    if (p.hp <= 0) { const b = p.body; for (let i = 0; i < 6; i++) G.props.chip(b.x + rand(-0.15, 0.15), b.y + rand(-0.15, 0.15), b.vx * 0.3 + rand(-3, 3), b.vy * 0.3 + rand(1, 5)); G.physics.remove(b); p.body = null; p.gone = true; p.mesh.visible = false; G.audio.play('splinter'); G.discover('rupture', 'Pièce en morceaux'); G.days.note('break'); G.s.mem.broken++; G.addPts(6 * rec, b.x, b.y + 0.5, rec > 1 ? 'Recyclé ×3' : null, true); }
    this.saveDummy();
  }
  intact() { return this.parts.every((p) => !p.gone && p.hp > 90 && !p.flat) && !this.G.s.dummy.fallen; }
  rebuild() { const s = this.G.s; s.dummy = { parts: null, built: (s.dummy.built || 0) + 1, fallen: false }; this.G.props.clear((p) => p.kind === 'chip'); this.setupPhysics(); this.G.audio.play('build'); for (const p of this.parts) p.mesh.visible = !!s.owned.mannequin; }

  // ---------- Gestes : marteau, bouton de la presse, boule à tirer ----------
  down(w) {
    const G = this.G, s = G.s; const lx = w.x - this.ox;
    if (s.owned.presse && Math.hypot(lx - (this.px + 0.68), w.y - 1.4) < 0.45) { this.pressCycle(); return true; }
    if (G.tool === 'marteau' && s.owned.marteau) {
      const cb = G.cb; if (Math.hypot(cb.x - w.x, cb.y - w.y) < cb.r + 0.2) { G.creature.express({ eyeOpen: 1.3, brow: -0.8, mouth: 0.4, cover: 1 }, 1); cb.vx += Math.sign(cb.x - w.x || 1) * 3; cb.vy += 3; G.days.say('Pas moi !', 1.6); G.audio.play('whoosh'); return true; }
      let best = null, bd = 0.7; for (const p of this.parts) if (p.body) { const d = Math.hypot(p.body.x - w.x, p.body.y - w.y) - p.body.r; if (d < bd) { bd = d; best = p; } }
      this.swing(w.x, w.y, best); return true;
    }
    return false;
  }
  swing(x, y, p) { this.hamT = 0; this.hamTarget = { x: x - this.ox, y, p }; this.hammer.visible = true; this.G.audio.play('swing'); }
  pressCycle() { if (this.ramState !== 'up') return; this.ramState = 'down'; this.G.audio.play('hiss'); this.btn.position.z = 0.2; this.G.tw.at(0.2, () => (this.btn.position.z = 0.26)); this.G.discover('presse', 'Première pression'); }
  held(b, w) { if (b === this.ball && this.wa) { const L = this.CH, box = this.box; let dx = w.x - this.wa.x, dy = Math.min(-0.3, w.y - this.wa.y); const d = Math.hypot(dx, dy) || 1; dx = (dx / d) * L; dy = (dy / d) * L; const lim = box.l + b.r + 0.02 - this.wa.x, limR = box.r - b.r - 0.02 - this.wa.x; if (dx < lim || dx > limR) { dx = clamp(dx, lim, limR); dy = -Math.sqrt(Math.max(0, L * L - dx * dx)); } b.tx = this.wa.x + dx; b.ty = this.wa.y + dy; } } // la chaîne reste tendue : la boule suit l'arc, sans sortir de la pièce
  onImpact(a, b, s, px, py, nx, ny, seg) {
    const pa = a.part, pb = b?.part; if (!pa && !pb) { if ((a.kind === 'wrecking' || b?.kind === 'wrecking') && s > 3) { this.G.audio.play('clang', { k: Math.min(1, s / 12) }); this.G.engine.shake(Math.min(8, s)); } return; }
    for (const [p, other, sign] of [[pa, b, 1], [pb, a, -1]]) { if (!p) continue; const om = other ? (other.kind === 'wrecking' ? 30 : other.kind === 'dummy' ? 0 : other.m) : (seg?.kind === 'ram' ? 0 : 6); if (!om) continue;
      const dmg = Math.max(0, s - (om >= 20 ? 1.5 : 4)) * Math.min(om, 30) * 0.42; if (dmg > 1) { this.damage(p, dmg, nx * sign, ny * sign); this.G.audio.play(other?.kind === 'wrecking' ? 'clang' : 'knock', { k: Math.min(1, dmg / 40) }); if (dmg > 10) { this.G.engine.shake(Math.min(8, dmg / 6)); this.G.hitFX(px, py, nx, ny, s, { noWord: true, dust: true }); this.G.creature.express({ eyeOpen: 1.3, mouth: 0.4, cover: dmg > 30 ? 1 : 0 }, 0.9); this.G.creature.kick(-4); } if (other?.kind === 'wrecking') this.G.discover('boule', 'Coup de boule de démolition'); } }
  }
  /** Améliorations : remontage automatique (mannequin niv. 2), bras-marteau automatique (marteau niv. 2). */
  automate(dt) {
    const G = this.G, s = G.s; if (!s.owned.mannequin) return;
    if (G.lv('mannequin') >= 2 && G.time - (this.lastDmg || 0) > 3) { const broken = this.parts.filter((p) => p.gone || p.joint?.broken).length; if (broken >= 3 || s.dummy.fallen) { this.rebuild(); G.ui.toast('Établi de remontage : mannequin remis à neuf', 'dummy'); this.lastDmg = G.time; } }
    if (G.lv('marteau') >= 2 && this.hamT >= 1) { this.autoT = (this.autoT ?? 2) - dt; if (this.autoT <= 0) { this.autoT = 2.4; const list = this.parts.filter((p) => p.body); if (list.length) { const p = list[(Math.random() * list.length) | 0]; this.swing(p.body.x, p.body.y, p); } } }
  }
  update(dt, t) {
    const G = this.G, b = G.cb; this.automate(dt);
    // Pièces : position, orientation (le long du membre), écrasement, petite déformation au choc
    const byId = Object.fromEntries(this.parts.map((p) => [p.d.id, p]));
    const tilt = (q) => (q?.body ? q.body.tilt || 0 : 0);
    if (byId.bassin.body && byId.buste.body) { const t0 = Math.atan2(-(byId.buste.body.x - byId.bassin.body.x), byId.buste.body.y - byId.bassin.body.y); byId.bassin.body.tilt = byId.buste.body.tilt = t0; }
    for (const p of this.parts) { if (!p.body) continue; const bd = p.body; p.sq = Math.max(0, p.sq - dt * 4); const par = p.d.parent ? byId[p.d.parent] : null; let ang = bd.angle;
      const attached = par?.body && p.joint && !p.joint.broken;
      if (p.d.id === 'bassin' || p.d.id === 'buste') ang = byId.buste.body && byId.bassin.body && !(byId.buste.joint?.broken) ? tilt(p) : bd.angle;
      else if (attached) { const t0 = tilt(par); const off = p.d.len ? [Math.sign(p.d.x) * (p.d.id.startsWith('bras') ? 0.33 : 0.17), p.d.id.startsWith('bras') ? 0.12 : -0.15] : [0, 0]; const c = Math.cos(t0), sn = Math.sin(t0);
        const axp = par.body.x + off[0] * c - off[1] * sn, ayp = par.body.y + off[0] * sn + off[1] * c; ang = Math.atan2(-(bd.x - axp), bd.y - ayp); }
      if (attached || p.d.id === 'bassin' || p.d.id === 'buste') bd.angle = ang;
      p.mesh.position.set(bd.x - this.ox, bd.y, 0); p.mesh.rotation.z = ang; const sq = Math.sin(p.sq * 12) * p.sq * 0.12; p.mesh.scale.set((1 + p.flat * 0.5) * (1 + sq), (1 - p.flat * 0.6) * (1 - sq), 1 + p.flat * 0.3); }
    // Marteau : élan, frappe, retour
    if (this.hamT < 1) { const h = this.hamTarget; this.hamT = Math.min(1, this.hamT + dt / 0.32); const k = this.hamT; const up = k < 0.45 ? k / 0.45 : 1; const strike = k < 0.45 ? 0 : Math.min(1, (k - 0.45) / 0.12);
      this.hammer.position.set(h.x + 0.55, h.y - 0.55, 0.4); this.hammer.rotation.z = lerp(0.2, 1.6, up) - strike * 2.2;
      if (!h.hit && strike >= 1) { h.hit = true; if (h.p?.body) { const pb = h.p.body; pb.vx += -2.5 / pb.m * 4; pb.vy -= 1; this.damage(h.p, rand(11, 16)); G.audio.play('knock', { k: 0.8 }); G.engine.shake(2); G.haptic('soft'); G.engine.particles.burst(new THREE.Vector3(h.x + this.ox, h.y, 0.3), 4, { shape: 'dot', color: 0xe8c08a, speed: 2.5, g: 9, life: 0.5, size: 0.08, additive: false }); G.days.note('hammer'); G.discover('marteau', 'Premier coup de marteau'); } else G.audio.play('whoosh'); }
      if (k >= 1) this.hammer.visible = false; }
    // Presse : descend lentement, écrase ce qui est dessous, s'arrête si Mimo est là
    if (this.ramSeg) { const lo = 0.16; let minY = lo + 0.25; const under = [];
      for (const p of this.parts) if (p.body && Math.abs(p.body.x - (this.ox + this.px)) < 0.62 && p.body.y < this.ramY) { under.push(p); minY = Math.max(minY, lo + p.body.r * 2); }
      const mimoUnder = Math.abs(b.x - (this.ox + this.px)) < 0.8 && b.y < this.ramY + 0.5;
      if (this.ramState === 'down') { if (mimoUnder) { this.ramState = 'upA'; G.creature.express({ eyeOpen: 1.35, mouth: 0.6, cover: 1 }, 1.2); G.days.say('Ouf…', 1.5); G.audio.play('beep'); G.discover('securite', 'Sécurité : la presse s\'arrête pour Mimo'); }
        else if (this.ramY > minY + 0.02) { this.ramY = Math.max(minY, this.ramY - dt * 0.9); if (Math.random() < dt * 6) G.audio.play('creak2'); }
        else if (under.length) { for (const p of under) { p.flat = Math.min(0.85, p.flat + dt * 0.7); p.body.r = p.d.r * (1 - p.flat * 0.55); this.damage(p, 30 * dt); if (p.flat >= 0.85 && !p.squashed) { p.squashed = true; G.audio.play('crunch'); G.discover('aplati', 'Pièce aplatie'); G.days.note('press'); } } if (under.every((p) => p.flat >= 0.85 || !p.body)) this.ramState = 'hold'; }
        else { this.ramState = 'hold'; G.audio.play('thunk'); } }
      if (this.ramState === 'hold') { this.holdT = (this.holdT || 0) + dt; if (this.holdT > 0.6) { this.holdT = 0; this.ramState = 'upA'; G.audio.play('hiss'); } }
      if (this.ramState === 'upA') { this.ramY = Math.min(2.75, this.ramY + dt * 1.4); if (this.ramY >= 2.75) this.ramState = 'up'; }
      this.ramSeg.ay = this.ramSeg.by = this.ramY - 0.11; this.ramG.position.y = this.ramY; this.ramG.children[0].scale.y = 1; this.ramG.children[0].position.y = (3.0 - this.ramY) / 2 + 0.1; this.ramG.children[0].scale.y = Math.max(0.1, (3.0 - this.ramY) / 1.6); }
    // Boule et chaîne
    if (this.ball) { const bl = this.ball; this.ballM.position.set(bl.x - this.ox, bl.y, 0); const ax = this.wa.x - this.ox, ay = this.wa.y; this.links.forEach((l, i) => { const k = (i + 0.5) / this.links.length; l.position.set(lerp(ax, bl.x - this.ox, k), lerp(ay, bl.y, k), 0); l.rotation.z = Math.atan2(bl.x - this.wa.x, -(bl.y - ay)); });
      if (bl.speed > 6 && Math.random() < dt * 3) G.audio.play('chain'); }
  }
}

// =============================== USINE ===============================
export class Usine extends Room {
  build() {
    const g = this.group;
    shell(g, { floor: (c) => { c.fillStyle = '#c8ccd4'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(0,0,0,0.08)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, 256); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(256, i * 64); c.stroke(); } },
      wall: (c, w) => { c.fillStyle = '#d6e6f2'; c.fillRect(0, 0, w, w); c.fillStyle = '#b8cce0'; for (let i = 0; i < 4; i++) c.fillRect(0, i * 64, w, 3); c.fillStyle = '#9fb4c8'; for (let x = 8; x < w; x += 32) for (let y = 10; y < w; y += 64) { c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill(); } }, trim: '#ffd36b' });
    mesh(new THREE.PlaneGeometry(4.4, 1), new THREE.MeshStandardMaterial({ map: sign('MIMO & CIE', '#5a8adf', '#ffffff', 512, 116) }), 0, 6.8, -4.95, g, false);
    // Bandes de sécurité au sol
    const haz = canvasTex(128, 16, (c) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#2b2b3a' : '#ffd36b'; c.beginPath(); c.moveTo(i * 8, 0); c.lineTo(i * 8 + 8, 0); c.lineTo(i * 8, 16); c.lineTo(i * 8 - 8, 16); c.fill(); } }, [6, 1]);
    const strip = mesh(new THREE.PlaneGeometry(14, 0.25), std(0xffffff, { map: haz }), 0, 0.012, -1.2, g, false); strip.rotation.x = -Math.PI / 2;
    // Tableau de production
    this.boardC = document.createElement('canvas'); this.boardC.width = 256; this.boardC.height = 96; this.boardT = new THREE.CanvasTexture(this.boardC); this.boardT.colorSpace = THREE.SRGBColorSpace;
    mesh(roundBox(2.3, 0.9, 0.1, 0.05), std('#2b2b3a'), -1.0, 5.3, -4.88, g, false); mesh(new THREE.PlaneGeometry(2.1, 0.8), new THREE.MeshBasicMaterial({ map: this.boardT }), -1.0, 5.3, -4.82, g, false);
    // Ligne : distributeur, tapis, bac
    this.line = new THREE.Group(); g.add(this.line);
    this.beltTex = canvasTex(128, 32, (c) => { c.fillStyle = '#3a3a48'; c.fillRect(0, 0, 128, 32); c.fillStyle = '#4c4c5c'; for (let x = 0; x < 128; x += 16) c.fillRect(x, 0, 6, 32); }, [8, 1]);
    this.beltM = mesh(new THREE.BoxGeometry(1, 0.16, 0.9), new THREE.MeshStandardMaterial({ map: this.beltTex, roughness: 0.8 }), 0, 1.12, 0, this.line);
    this.legs = [0, 1, 2].map(() => mesh(new THREE.BoxGeometry(0.12, 1.05, 0.7), metal(0x8a96a8), 0, 0.52, 0, this.line));
    this.rollers = [0, 1].map(() => { const r = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.95, 12), metal(0xb8bcc8), 0, 1.12, 0, this.line); r.rotation.x = Math.PI / 2; return r; });
    this.hopper = new THREE.Group(); this.line.add(this.hopper); mesh(new THREE.CylinderGeometry(0.55, 0.22, 0.7, 4, 1, true), metal(0x5a8adf), 0, 0, 0, this.hopper).rotation.y = Math.PI / 4; mesh(roundBox(0.9, 0.6, 0.9, 0.06), metal(0x5a8adf), 0, 0.6, 0, this.hopper); this.lamp = mesh(new THREE.SphereGeometry(0.08, 10, 8), std('#9fe39a', { emissive: 0x2fae6a, emissiveIntensity: 0.8 }), 0.35, 0.8, 0.46, this.hopper);
    this.bin = new THREE.Group(); this.line.add(this.bin); const binM = std('#ff9f4a'); mesh(roundBox(1.0, 0.1, 0.9, 0.04), binM, 0, 0.05, 0, this.bin); for (const sd of [-1, 1]) mesh(roundBox(0.08, 0.65, 0.9, 0.03), binM, sd * 0.5, 0.32, 0, this.bin); mesh(roundBox(1.0, 0.65, 0.08, 0.03), binM, 0, 0.32, -0.42, this.bin);
    // Presse automatique (au-dessus du tapis)
    this.ap = new THREE.Group(); g.add(this.ap); const af = metal(0xff7aa2); for (const sd of [-1, 1]) mesh(roundBox(0.14, 1.6, 0.4, 0.04), af, sd * 0.5, 2.0, -0.1, this.ap); mesh(roundBox(1.2, 0.3, 0.6, 0.06), af, 0, 2.85, -0.1, this.ap);
    this.apRam = mesh(roundBox(0.5, 0.18, 0.5, 0.04), metal(0xd8dce6), 0, 2.3, 0, this.ap); this.apRod = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 10), metal(0xb8bcc8), 0, 2.55, 0, this.ap); this.apLight = mesh(new THREE.SphereGeometry(0.09, 10, 8), std('#9fe39a', { emissive: 0x2fae6a, emissiveIntensity: 1 }), 0.45, 3.05, 0.2, this.ap);
    // Bras de tri (amélioration)
    this.sorter = new THREE.Group(); g.add(this.sorter); mesh(roundBox(0.18, 1.0, 0.18, 0.05), metal(0x7fd8c3), 0, 0.5, -0.5, this.sorter); this.sorterArm = new THREE.Group(); this.sorterArm.position.set(0, 1.0, -0.5); this.sorter.add(this.sorterArm); mesh(roundBox(0.7, 0.12, 0.12, 0.04), metal(0x7fd8c3), 0.35, 0.35, 0.45, this.sorterArm); this.sorterT = 1;
    this.perch = new THREE.Group(); g.add(this.perch); mesh(roundBox(2.0, 0.14, 1.0, 0.04), metal(0x8a96a8), 0, 0, 0, this.perch); for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), metal(0xffd36b), sd * 0.95, 0.3, 0.45, this.perch); mesh(new THREE.BoxGeometry(1.96, 0.05, 0.05), metal(0xffd36b), 0, 0.6, 0.45, this.perch); this.perch.position.set(1.6, 3.4, -4.3);
    this.blocks = []; this.spawnT = 2; this.apT = 0; this.jam = false; this.pending = 0; this.rate = 0;
  }
  layout() { const b = this.G.engine.bounds; const L = Math.max(b.l, -6.6), R = Math.min(b.r, 6.6); this.bL = L + 0.35; this.binX = R - 0.62; this.bR = this.binX - 0.15; this.apX = (this.bL + this.bR) / 2 + 0.2; this.sortX = this.bL + 0.9; }
  refresh() {
    const s = this.G.s; this.layout(); this.line.visible = !!s.owned.convoyeur; this.ap.visible = !!s.owned.presse_auto; this.sorter.visible = !!s.owned.convoyeur && (s.mlv.convoyeur || 1) >= 3;
    const w = this.bR - this.bL; this.beltM.scale.x = w; this.beltM.position.x = (this.bL + this.bR) / 2; this.beltTex.repeat.set(w * 2, 1); this.legs.forEach((l, i) => (l.position.x = this.bL + 0.3 + i * (w - 0.6) / 2)); this.rollers[0].position.x = this.bL; this.rollers[1].position.x = this.bR;
    this.hopper.position.set(this.bL + 0.3, 3.0, 0); this.bin.position.set(this.binX, 0, 0); this.perch.position.x = Math.min(1.8, this.binX - 0.6); this.ap.position.x = this.apX; this.sorter.position.x = this.sortX; this.setupPhysics(); this.drawBoard();
  }
  speed() { return 1.1 * ((this.G.s.mlv.convoyeur || 1) >= 2 ? 1.5 : 1); }
  setupPhysics() {
    const G = this.G, P = G.physics, s = G.s, ox = this.ox; this.teardown(); if (!s.owned.convoyeur) return;
    this.belt = P.seg(ox + this.bL - 0.1, 1.2, ox + this.bR + 0.05, 1.2, { kind: 'belt', group: 'usine', surf: this.speed(), friction: 1.2, bounce: 0 });
    P.seg(ox + this.bL - 0.15, 1.2, ox + this.bL - 0.15, 1.9, { kind: 'wall', group: 'usine' });
    P.seg(ox + this.binX - 0.5, 0.1, ox + this.binX + 0.5, 0.1, { kind: 'floor', group: 'usine' }); P.seg(ox + this.binX - 0.52, 0.1, ox + this.binX - 0.52, 0.6, { kind: 'wall', group: 'usine' });
  }
  teardown() { for (const k of this.blocks) this.G.physics.remove(k.body), this.group.remove(k.mesh); this.blocks = []; this.G.physics.clearSegs('usine'); this.belt = null; }
  blockMesh(kind) {
    if (kind === 'product') { const g = new THREE.Group(); const can = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 20), metal(0x5a8adf)); g.add(can); const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.22, 20, 1, true), new THREE.MeshStandardMaterial({ map: sign('MIMO', '#ffd36b', '#4a2a5e', 128, 48) })); g.add(lab); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g; }
    const def = kind === 'bad'; const m = new THREE.Mesh(roundBox(0.46, 0.46, 0.46, 0.06), std(0xffffff, { map: canvasTex(64, 64, (c) => { c.fillStyle = def ? '#c8a070' : '#e8c08a'; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(120,70,20,0.35)'; c.fillRect(0, 28, 64, 8); if (def) { c.strokeStyle = '#e0303a'; c.lineWidth = 7; c.beginPath(); c.moveTo(14, 14); c.lineTo(50, 50); c.moveTo(50, 14); c.lineTo(14, 50); c.stroke(); } }), roughness: 0.85 })); m.castShadow = true; if (def) m.scale.set(1, 0.88, 1); return m;
  }
  spawnBlock() {
    const G = this.G, s = G.s; if (this.blocks.length >= 9) return; const bad = Math.random() < 0.15; const kind = bad ? 'bad' : 'raw';
    const body = G.physics.add(new Body({ x: this.ox + this.bL + 0.3, y: 2.4, r: 0.25, m: 1.2, bounce: 0.05, friction: 0.9, kind: 'block', drag: 0.2 })); const mesh = this.blockMesh(kind); this.group.add(mesh);
    const k = { body, mesh, kind, t: 0, value: 1 }; body.block = k; this.blocks.push(k); G.audio.play('drop2'); this.lamp.material.emissiveIntensity = 2; G.tw.at(0.2, () => (this.lamp.material.emissiveIntensity = 0.8));
  }
  removeBlock(k) { this.G.physics.remove(k.body); this.group.remove(k.mesh); this.blocks = this.blocks.filter((x) => x !== k); }
  stamp(k) {
    const G = this.G, s = G.s; this.apT = 0.5; G.audio.play('stamp'); G.engine.shake(1.5); G.haptic('tick');
    if (k.kind === 'bad') { this.jam = true; this.belt.surf = 0; G.audio.play('jam'); G.ui.toast('La presse est bloquée par un bloc défectueux : touche-la pour la débloquer.', 'warn'); G.discover('bourrage', 'Bourrage'); return; }
    this.group.remove(k.mesh); k.mesh = this.blockMesh('product'); this.group.add(k.mesh); k.kind = 'product'; k.value = 3 * ((s.mlv.presse_auto || 1) >= 3 ? 2 : 1); G.discover('produit', 'Premier produit');
  }
  down(w) {
    const G = this.G; const lx = w.x - this.ox;
    if (this.jam && this.ap.visible && Math.abs(lx - this.apX) < 0.75 && Math.abs(w.y - 2.3) < 1.2) { this.jam = false; this.belt.surf = this.speed(); const k = this.blocks.find((q) => q.kind === 'bad' && Math.abs(q.body.x - this.ox - this.apX) < 0.5); if (k) { k.body.vy = 5; k.body.vx = -2; k.body.y += 0.2; } G.audio.play('clunk'); G.days.note('unjam'); return true; }
    return false;
  }
  onImpact(a, b, s) { if ((a.kind === 'block' || b?.kind === 'block') && s > 3) this.G.audio.play('box', { k: Math.min(1, s / 10) }); }
  drawBoard() { const g = this.boardC.getContext('2d'); g.fillStyle = '#1e2430'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#9fe39a'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; const s = this.G.s; const r = factoryRate(s); g.fillText(`EXPÉDIÉS ${s.factory.shipped}`, 128, 38); g.fillStyle = '#ffd36b'; g.fillText(s.owned.convoyeur ? `≈ ${Math.round(r.perMin * r.value * (1 - r.loss))} pièces/min` : 'LIGNE À INSTALLER', 128, 72); this.boardT.needsUpdate = true; }
  update(dt, t) {
    const G = this.G, s = G.s; if (!s.owned.convoyeur) return; const ox = this.ox; const lv = s.mlv.convoyeur || 1, lp = s.mlv.presse_auto || 1;
    if (!this.jam) this.beltTex.offset.x -= dt * this.speed() * 2; this.rollers.forEach((r) => (r.rotation.y += this.jam ? 0 : dt * this.speed() * 8));
    // Distributeur
    this.spawnT -= dt; if (this.spawnT <= 0 && !this.jam) { this.spawnT = 60 / (8 * (lv >= 2 ? 1.5 : 1)); this.spawnBlock(); }
    // Presse automatique : frappe quand un bloc passe dessous (jamais quand Mimo est sur le tapis à cet endroit)
    this.apT = Math.max(0, this.apT - dt); const cad = lp >= 2 ? 1.25 : 2; this.apCool = (this.apCool || 0) - dt;
    if (s.owned.presse_auto && !this.jam) { const mimo = Math.abs(G.cb.x - ox - this.apX) < 0.7 && G.cb.y < 2.6; this.apLight.material.color.set(mimo ? '#ff3d3d' : '#9fe39a'); this.apLight.material.emissive.set(mimo ? 0xb02020 : 0x2fae6a);
      if (mimo && !this.mimoNoted) { this.mimoNoted = true; G.discover('tapis', 'Mimo fait du tapis roulant'); G.creature.express({ happy: 1, smile: 1.3, mouth: 0.5 }, 1.5); }
      if (!mimo) for (const k of this.blocks) if (k.kind !== 'product' && this.apCool <= 0 && Math.abs(k.body.x - ox - this.apX) < 0.12 && k.body.y < 1.8) { this.apCool = cad; this.stamp(k); break; } }
    if (this.jam) { this.apLight.material.color.set('#ff3d3d'); this.apLight.material.emissiveIntensity = Math.sin(t * 10) > 0 ? 2 : 0.3; }
    const ramK = this.apT > 0 ? Math.sin((1 - this.apT / 0.5) * Math.PI) : 0; this.apRam.position.y = 2.3 - ramK * 0.62; this.apRod.position.y = 2.55 - ramK * 0.31; this.apRod.scale.y = 1 + ramK;
    // Tri automatique (niveau 3)
    this.sorterT = Math.min(1, this.sorterT + dt / 0.5); this.sorterArm.rotation.y = Math.sin(this.sorterT * Math.PI) * -1.2;
    if (lv >= 3) for (const k of this.blocks) if (k.kind === 'bad' && !k.sorted && Math.abs(k.body.x - ox - this.sortX) < 0.2 && k.body.y < 1.8) { k.sorted = true; this.sorterT = 0; k.body.vy = 4; k.body.vx = -3.5; G.audio.play('clunk'); }
    // Blocs : position, vente dans le bac, rejet au sol (contrôle qualité)
    for (const k of [...this.blocks]) { const b = k.body; k.t += dt; k.mesh.position.set(b.x - ox, b.y, 0); k.mesh.rotation.z = b.angle;
      const inBin = Math.abs(b.x - ox - this.binX) < 0.52 && b.y < 0.75;
      if (inBin) { this.removeBlock(k); if (k.kind === 'bad') { G.audio.play('bzzt'); G.days.say(G.cb.y < 3 ? 'Oh non, celle-là était abîmée…' : '', 1.5); } else { const v = k.value; s.factory.shipped++; s.factory.earned += v; G.addPts(v, b.x, 1.4, null, true); G.audio.play('ding', { k: v > 1 ? 1 : 0.4 }); G.days.note('ship', v); } this.drawBoard(); continue; }
      if (b.y < 0.5 && b.ground && b.x - ox < this.binX - 0.55) { if (k.kind === 'bad' && !k.rejected) { k.rejected = true; G.addPts(2, b.x, 1, 'Rejeté', true); G.days.note('qc'); G.discover('qc', 'Contrôle qualité'); } k.floorT = (k.floorT || 0) + dt; if (k.floorT > 8) this.removeBlock(k); }
      if (k.t > 90) this.removeBlock(k); }
  }
}
