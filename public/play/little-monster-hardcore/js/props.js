// Objets physiques de la chambre : jouets à lancer, appareils à toucher, potions à glisser sur lui,
// morceaux détachés de la créature (stade 4+). Chaque objet = un corps physique + un modèle 3D arrondi.
import { THREE } from './engine.js';
import { Body } from './physics.js';
import { roundBox, canvasTex } from './world.js';
import { Creature } from './creature.js';
import { TAU, clamp, damp, rand } from './util.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...o });
function shadowed(g) { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; }

/** Modèles 3D (centrés sur le corps physique). */
const BUILD = {
  balle() { const g = new THREE.Group(); const t = canvasTex(256, 128, (c) => { c.fillStyle = '#ff7aa2'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#ffd36b'; c.fillRect(0, 44, 256, 40); c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(16 + i * 32, 64, 8, 0, TAU); c.fill(); } }); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 20), std(0xffffff, { map: t, roughness: 0.3 }))); return g; },
  cube() { const g = new THREE.Group(); const face = canvasTex(128, 128, (c) => { c.fillStyle = '#9fd8ff'; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.setLineDash([6, 6]); c.lineWidth = 4; c.strokeRect(10, 10, 108, 108); c.setLineDash([]); c.fillStyle = '#2b1d3a'; c.beginPath(); c.arc(46, 56, 7, 0, TAU); c.arc(82, 56, 7, 0, TAU); c.fill(); c.strokeStyle = '#2b1d3a'; c.lineWidth = 5; c.beginPath(); c.arc(64, 70, 12, 0.3, Math.PI - 0.3); c.stroke(); });
    const m = new THREE.Mesh(roundBox(0.72, 0.72, 0.72, 0.16), std(0xffffff, { map: face, roughness: 0.8 })); g.add(m); return g; },
  trampoline() { const g = new THREE.Group(); const fr = std('#7fd8ff'); const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 32), std('#ff7aa2', { roughness: 0.6 })); pad.scale.z = 0.55; pad.position.y = 0.52; g.add(pad); g.userData.pad = pad;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 10, 36), fr); ring.rotation.x = Math.PI / 2; ring.scale.y = 0.55; ring.position.y = 0.55; g.add(ring);
    for (const [x, z] of [[-0.75, 0.3], [0.75, 0.3], [-0.75, -0.3], [0.75, -0.3]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 8), fr); l.position.set(x, 0.27, z); g.add(l); } return g; },
  ventilo() { const g = new THREE.Group(); const w = std('#ffffff'); const b = new THREE.Mesh(roundBox(0.8, 0.18, 0.6, 0.08), std('#9fe39a')); b.position.y = 0.09; g.add(b); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), w); p.position.y = 0.6; g.add(p);
    const head = new THREE.Group(); head.position.y = 1.15; g.add(head); const cage = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.04, 8, 30), std('#9fe39a')); cage.rotation.y = Math.PI / 2; head.add(cage);
    const blades = new THREE.Group(); head.add(blades); for (let i = 0; i < 4; i++) { const bl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), std('#ffd36b')); bl.scale.set(0.2, 1, 0.55); bl.position.y = 0.22; const piv = new THREE.Group(); piv.rotation.x = (i / 4) * TAU; piv.add(bl); blades.add(piv); }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), std('#ff7aa2')); head.add(hub); g.userData.blades = blades; g.userData.head = head; return g; },
  canon() { const g = new THREE.Group(); const barrel = new THREE.Group(); barrel.position.y = 0.55; g.add(barrel); const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 1.2, 24), std('#ff7aa2')); tube.rotation.z = -Math.PI / 2; tube.position.x = 0.35; barrel.add(tube);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 10, 24), std('#ffd36b')); rim.rotation.y = Math.PI / 2; rim.position.x = 0.95; barrel.add(rim); barrel.rotation.z = 0.75; g.userData.barrel = barrel;
    for (const z of [-0.4, 0.4]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 20), std('#7fb8ff')); wh.rotation.x = Math.PI / 2; wh.position.set(0, 0.34, z); g.add(wh); } return g; },
  aimant() { const g = new THREE.Group(); const red = std('#ff4d6d', { roughness: 0.3 }); const arc = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 12, 24, Math.PI), red); arc.rotation.z = Math.PI; g.add(arc);
    for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 14), red); leg.position.set(sd * 0.34, 0.15, 0); g.add(leg); const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.14, 14), std('#e8e8f4', { metalness: 0.5, roughness: 0.25 })); tip.position.set(sd * 0.34, 0.36, 0); g.add(tip); } g.rotation.z = Math.PI; return g; },
  gravite() { const g = new THREE.Group(); const plate = new THREE.Mesh(roundBox(0.7, 1.0, 0.14, 0.08), std('#c9a8ff')); g.add(plate); const lever = new THREE.Group(); lever.position.z = 0.08; g.add(lever);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 8), std('#ffffff')); st.position.y = 0.2; lever.add(st); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), std('#ff7aa2')); knob.position.y = 0.42; lever.add(knob); lever.rotation.z = 0.5; g.userData.lever = lever; return g; },
  potion(color) { const g = new THREE.Group(); const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.45 }); // pas de « transmission » : instable sur iPhone const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), glass); g.add(b);
    const liq = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 14, 0, TAU, Math.PI * 0.35, Math.PI * 0.65), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6, roughness: 0.2 })); g.add(liq);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 12), glass); neck.position.y = 0.24; g.add(neck); const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.1, 12), std('#d9a066')); cork.position.y = 0.34; g.add(cork); return g; },
};
/** Réglages des corps. static = objet posé (on le déplace le long du sol, on le touche pour l'activer). */
const DEF = {
  balle: { r: 0.32, m: 0.35, bounce: 0.74, friction: 0.3, toy: true },
  cube: { r: 0.42, m: 2.2, bounce: 0.18, friction: 0.9, toy: true },
  trampoline: { static: true, w: 1.9, h: 0.6, pickR: 1.0, toy: true },
  ventilo: { static: true, w: 0.9, h: 1.6, pickR: 0.85, toy: true },
  canon: { static: true, w: 1.2, h: 1.1, pickR: 0.85, toy: true },
  aimant: { static: true, free: true, w: 0.9, h: 0.9, pickR: 0.6, toy: true },
  gravite: { static: true, wall: true, w: 0.8, h: 1.0, pickR: 0.6, toy: true },
  potion: { r: 0.24, m: 0.3, bounce: 0.3, friction: 0.5 },
  part: { r: 0.26, m: 0.35, bounce: 0.55, friction: 0.5 },
  frag: { r: 0.2, m: 0.25, bounce: 0.5, friction: 0.4 },
  orb: { r: 0.3, m: 0.2, bounce: 0.6, friction: 0.2 },
};

export class Props {
  constructor(G) { this.G = G; this.list = []; this.gravT = 0; }
  get dynamic() { return this.list.filter((p) => p.body); }
  find(id) { return this.list.find((p) => p.id === id); }
  /** Pose un objet de la boutique dans la chambre. */
  spawn(id, x, y, o = {}) {
    const G = this.G, d = DEF[o.kind || id]; const mesh = shadowed(o.mesh || BUILD[o.kind === 'potion' ? 'potion' : id](o.color)); G.engine.scene.add(mesh);
    const p = { id, kind: o.kind || id, mesh, d, on: false, t: 0, sq: 0, x, y, face: 1, potion: o.potion, idle: 0, orbitT: 0 };
    if (!d.static) { p.body = G.physics.add(new Body({ x, y, r: d.r, m: d.m, bounce: d.bounce, friction: d.friction, kind: p.kind, vx: o.vx || 0, vy: o.vy || 0, av: o.av || 0 })); p.body.prop = p; }
    else this.placeStatic(p, x, y);
    this.list.push(p); return p;
  }
  remove(p) { if (!p) return; this.G.engine.scene.remove(p.mesh); if (p.body) this.G.physics.remove(p.body); if (p.seg) this.G.physics.segs = this.G.physics.segs.filter((s) => s !== p.seg); this.list = this.list.filter((x) => x !== p); }
  clear(filter = () => true) { for (const p of [...this.list]) if (filter(p)) this.remove(p); }
  /** Les objets posés se repositionnent dans les bornes visibles (rotation d'écran, redimensionnement). */
  placeStatic(p, x, y) {
    const b = this.G.engine.bounds; const m = p.d.w / 2 + 0.1; const L = Math.max(b.l, -6.6), R = Math.min(b.r, 6.6); x = clamp(x, L + m, R - m);
    if (p.d.wall) { x = L + 0.02; y = clamp(y ?? 2.6, 1.2, b.top - 1); p.mesh.rotation.y = Math.PI / 2; p.mesh.position.set(x + 0.08, y, 0); }
    else if (p.d.free) { y = clamp(y ?? 3.5, 0.8, b.top - 0.8); p.mesh.position.set(x, y, 0); }
    else { y = 0; p.mesh.position.set(x, 0, 0); }
    p.x = x; p.y = y; p.face = x < (L + R) / 2 ? 1 : -1; if (!p.d.wall && !p.d.free) p.mesh.rotation.y = p.face > 0 ? 0 : Math.PI;
    if (p.kind === 'trampoline') { if (p.seg) this.G.physics.segs = this.G.physics.segs.filter((s) => s !== p.seg); p.seg = this.G.physics.seg(x - 0.95, 0.6, x + 0.95, 0.6, { kind: 'tramp', bounce: 1.0, minOut: 14, group: 'props', prop: p }); }
  }
  /** Contact du doigt avec un objet posé (zone généreuse). */
  pickStatic(wx, wy) { let best = null, bd = 1e9; for (const p of this.list) { if (!p.d.static) continue; const cy = p.d.free || p.d.wall ? p.y : p.d.h / 2; const d = Math.hypot(wx - p.x, (wy - cy) * 0.8); if (d < p.d.pickR + 0.3 && d < bd) { bd = d; best = p; } } return best; }
  /** Toucher un appareil : il s'active. */
  tap(p) {
    const G = this.G; p.sq = 1; p.idle = 0; G.haptic('soft');
    if (p.kind === 'ventilo') { p.on = !p.on; G.audio.play(p.on ? 'whirr' : 'click'); G.discover('ventilo', 'Tempête dans la chambre'); }
    else if (p.kind === 'aimant') { p.on = !p.on; G.audio.play(p.on ? 'charge' : 'click'); G.discover('aimant', 'Attraction irrésistible'); }
    else if (p.kind === 'canon') this.fire(p);
    else if (p.kind === 'gravite') { if (this.gravT > 0) return; this.gravT = 6; G.physics.g = 22; G.audio.play('grav'); G.engine.shake(6); G.engine.flash(0xc9a8ff, 0.3); G.discover('gravite', 'Gravité inversée'); for (const b of G.physics.bodies) if (!b.held) b.vy += 4; }
    else if (p.kind === 'trampoline') { G.audio.play('boing'); }
  }
  fire(p) {
    const G = this.G; const dir = new THREE.Vector2(Math.cos(0.75) * p.face, Math.sin(0.75)); const mx = p.x + dir.x * 1.1, my = 0.55 + dir.y * 1.1; let n = 0;
    for (const b of G.physics.bodies) { if (b.held) continue; const d = Math.hypot(b.x - p.x, b.y - 0.6); if (d < 1.9) { if (b.prop) b.prop.orbitT = 3; b.vx = dir.x * 27; b.vy = dir.y * 27; b.av = rand(-10, 10); n++; if (b === G.cb) G.sandbox.launched('canon'); } }
    G.audio.play('boom'); G.engine.shake(10); G.engine.flash(0xfff1c2, 0.25); G.haptic('strong'); p.recoil = 1;
    G.engine.particles.burst(new THREE.Vector3(mx, my, 0), 24, { shape: 'star', color: [0xff7aa2, 0xffd36b, 0x7fd8ff, 0x9fe39a, 0xc9a8ff], speed: 9, dir: [dir.x, dir.y, 0], spread: 0.5, g: 6, drag: 1.2, life: 1.4, size: 0.3, additive: false });
    G.sandbox.lastAct = G.sandbox.now; if (n) G.discover('canon', 'Boulet de canon vivant');
  }
  /** Forces des appareils (ventilateur, aimant). */
  forces(b, h) {
    const pr = b.prop; if (pr && (pr.kind === 'part' || pr.kind === 'frag') && !b.held && pr.orbitT <= 0 && !this.G.mini) { const cb = this.G.cb; const a = pr.slot + this.G.time * (pr.kind === 'part' ? 0.6 : 0.9); const R = cb.r + 0.7 + (pr.kind === 'frag' ? 0.35 : 0); const tx = cb.x + Math.cos(a) * R, ty = Math.max(0.4, cb.y + 0.3 + Math.sin(a) * R * 0.75); b.grav = 0; b.vx += ((tx - b.x) * 9 - b.vx * 3) * h; b.vy += ((ty - b.y) * 9 - b.vy * 3) * h; b.soft = true; } else if (pr) { b.grav = 1; b.soft = false; }
    for (const p of this.list) {
      if (!p.on) continue;
      if (p.kind === 'ventilo') { const dx = (b.x - p.x) * p.face; if (dx > 0 && dx < 7 && Math.abs(b.y - 1.15) < 1.5) b.vx += p.face * (34 * (1 - dx / 7)) * h / b.m * 0.6; }
      if (p.kind === 'aimant' && b.kind !== 'potion') { const dx = p.x - b.x, dy = p.y - b.y; const d = Math.hypot(dx, dy) || 1; if (d < 6) { const f = (60 / (d * d + 1.5)) * h; b.vx += (dx / d) * f; b.vy += (dy / d) * f; } }
    }
  }
  update(dt, t) {
    const G = this.G; if (this.gravT > 0) { this.gravT -= dt; if (this.gravT <= 0) { G.physics.g = -22; G.audio.play('whoosh'); } }
    for (const p of this.list) {
      p.t += dt; p.idle += dt; p.orbitT -= dt; if (p.body && (p.body.held || p.body.speed > 4)) p.idle = 0; p.sq = Math.max(0, p.sq - dt * 3); const s = Math.sin(p.sq * Math.PI * 3) * p.sq * 0.2;
      if (p.body) { const b = p.body; let ang = b.angle; if (p.kind === 'cube' && b.ground && b.speed < 1.5) { const q = Math.round(b.angle / (Math.PI / 2)) * (Math.PI / 2); b.angle = damp(b.angle, q, 8, dt); b.av *= 0.8; ang = b.angle; }
        p.mesh.position.set(b.x, b.y, 0); p.mesh.rotation.z = ang; const st = clamp(b.speed / 40, 0, 0.2) * (b.ground ? 0 : 1); p.mesh.scale.set(1 + s - st * 0.5, 1 - s + st, 1 + s); }
      else p.mesh.scale.set(1 + s, 1 - s, 1 + s);
      if (p.kind === 'ventilo') { p.spin = damp(p.spin || 0, p.on ? 28 : 0, 3, dt); p.mesh.userData.blades.rotation.x += p.spin * dt; if (p.on && Math.random() < dt * 20) G.engine.particles.burst(new THREE.Vector3(p.x + p.face * 0.6, 1.15 + rand(-0.6, 0.6), 0), 1, { shape: 'dot', color: 0xffffff, speed: 0.1, dir: [p.face, 0, 0], spread: 0, life: 0.8, size: 0.08, alpha: 0.5, update: (q, d) => { q.x += p.face * 6 * d; } }); }
      if (p.kind === 'aimant') { p.mesh.position.y = p.y + Math.sin(t * 2) * 0.05; if (p.on && Math.random() < dt * 14) G.engine.particles.burst(new THREE.Vector3(p.x, p.y - 0.2, 0), 1, { shape: 'ring', color: 0xff4d6d, speed: 0.2, life: 0.6, size: 0.5, grow: 2, alpha: 0.5 }); }
      if (p.kind === 'canon') { p.recoil = Math.max(0, (p.recoil || 0) - dt * 4); p.mesh.userData.barrel.position.x = -p.recoil * 0.25; }
      if (p.kind === 'gravite') p.mesh.userData.lever.rotation.z = damp(p.mesh.userData.lever.rotation.z, this.gravT > 0 ? -0.5 : 0.5, 10, dt);
      if (p.kind === 'trampoline') { p.pad = Math.max(0, (p.pad || 0) - dt * 2.5); p.mesh.userData.pad.position.y = 0.52 - Math.sin(p.pad * 12) * p.pad * 0.22; }
      if (p.kind === 'potion') { if (Math.random() < dt * 6) G.engine.particles.burst(p.mesh.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 1, { shape: 'bubble', color: p.potion.color, speed: 0.3, up: 0.6, life: 0.9, size: 0.12, additive: false }); }
    }
  }
  /** Éclat magique (synthétiseur) : petit cristal lumineux qui orbite, à lancer sur lui. */
  spawnFrag(x, y, rainbow) {
    const col = rainbow ? [0xff9fd0, 0xffd36b, 0x9fe39a, 0x7fd8ff, 0xc9a8ff][(Math.random() * 5) | 0] : 0xc9a8ff; const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.7, roughness: 0.15, flatShading: true })); m.scale.y = 1.5; g.add(m);
    const p = this.spawn('frag', x, y, { kind: 'frag', mesh: g, vy: 3 }); p.slot = Math.random() * TAU; p.orbitT = 1.5; p.rainbow = rainbow; return p;
  }
  /** Morceaux détachés (stade 4+) : oreilles, pattes, queue, saisissables. Ils flottent en orbite autour de lui. */
  spawnParts(from, burst) {
    const G = this.G; const m = G.creature.mats; const list = [['ear', Creature.earMesh(m), 0.2, 1.4], ['ear', Creature.earMesh(m), -0.2, 1.4], ['arm', Creature.armMesh(m), 0.5, 0.6], ['arm', Creature.armMesh(m), -0.5, 0.6], ['tail', Creature.tailMesh(m), 0, 0.2]];
    list.forEach(([k, mesh, ox, oy], i) => { const inner = mesh; inner.position.y = k === 'arm' ? 0.2 : k === 'tail' ? -0.3 : -0.3; const g = new THREE.Group(); g.add(inner); g.scale.setScalar(G.creature.size);
      const box = G.sandbox.box; const x = from ? from.x + ox : i < 3 ? box.l + 0.35 + i * 0.6 : box.r - 0.35 - (i - 3) * 0.6, y = from ? from.y + oy * 0.5 : 0.3;
      const p = this.spawn('part', x, y, { kind: 'part', mesh: g, vx: burst ? ox * 14 + rand(-3, 3) : 0, vy: burst ? rand(7, 13) : 0, av: burst ? rand(-12, 12) : 0 }); p.part = k; p.slot = (i / list.length) * TAU; p.orbitT = burst ? 2.5 : 0; });
  }
}
