// Équipements fantastiques : chacun a sa mécanique animée, ses sons et sa fonction.
//  chaise (transformations), anomalies (orbes à éclater, tourne hors connexion), distorsion (capsule temporelle),
//  gravgen (bulle d'apesanteur), portail (deux anneaux reliés), synthe (éclats magiques, points hors connexion).
import { THREE } from './engine.js';
import { roundBox, canvasTex } from './world.js';
import { MACHINES, FEATURES, OFFLINE_CAP_H, byId } from './data.js';
import { TAU, clamp, damp, rand, pick, lerp } from './util.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o });
const glowM = (c, k = 1) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.3 });
function gear(r, teeth, mat) { const s = new THREE.Shape(); for (let i = 0; i <= teeth * 2; i++) { const a = (i / (teeth * 2)) * TAU; const rr = i % 2 ? r : r * 0.82; s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } const h = new THREE.Path(); h.absarc(0, 0, r * 0.3, 0, TAU, true); s.holes.push(h); return new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }), mat); }
const swirlTex = () => canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#d6b8ff'); g.addColorStop(1, 'rgba(120,80,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 5; for (let k = 0; k < 3; k++) { c.beginPath(); for (let i = 0; i < 60; i++) { const a = i * 0.18 + k * 2.1, r = i * 0.95; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.stroke(); } });

const BUILD = {
  chaise(u) {
    const g = new THREE.Group(); const pink = std('#ff9fd0'), white = std('#ffffff'), gold = std('#ffd36b', { metalness: 0.4, roughness: 0.3 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.18, 24), std('#c9a8ff')); base.position.y = 0.09; g.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.35, 10), white); post.position.y = 0.35; g.add(post);
    const seat = new THREE.Group(); seat.position.y = 0.55; g.add(seat); seat.add(new THREE.Mesh(roundBox(1.0, 0.2, 0.8, 0.09), pink)); const back = new THREE.Mesh(roundBox(1.0, 1.1, 0.18, 0.09), pink); back.position.set(0, 0.6, -0.35); seat.add(back);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), glowM(0xffd36b, 0.8)); star.position.set(0, 0.75, -0.24); seat.add(star);
    const arm = new THREE.Group(); arm.position.set(0, 1.55, -0.35); g.add(arm); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), gold); rod.rotation.x = Math.PI / 2; rod.position.z = 0.3; arm.add(rod);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 14, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xd6f0ff, transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide })); hood.position.z = 0.6; arm.add(hood);
    const bulbs = []; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), glowM(0xff9fd0, 0.3)); const a = (i / 6) * TAU; b.position.set(Math.cos(a) * 0.55, 0.02, 0.6 + Math.sin(a) * 0.55); arm.add(b); bulbs.push(b); }
    const gr = gear(0.28, 9, gold); gr.position.set(0.56, 0.4, -0.1); gr.rotation.y = Math.PI / 2; g.add(gr);
    Object.assign(u, { seat, arm, hood, bulbs, gear: gr, star }); return g;
  },
  anomalies(u) {
    const g = new THREE.Group(); const body = std('#7fd8c3'), trim = std('#ffffff'), gold = std('#ffd36b', { metalness: 0.4, roughness: 0.3 });
    g.add(new THREE.Mesh(roundBox(1.0, 0.8, 0.5, 0.14), body));
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.55, 20), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.05 })); tank.position.set(-0.22, 0.62, 0.05); g.add(tank);
    const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.4, 20), glowM(0xc9a8ff, 0.6)); liquid.position.set(-0.22, 0.56, 0.05); g.add(liquid);
    const pistons = [0, 1].map((i) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 10), trim); p.position.set(0.12 + i * 0.2, 0.5, 0.05); g.add(p); const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), gold); cap.position.y = 0.18; p.add(cap); return p; });
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.16, 20), trim); dial.position.set(0.25, 0.05, 0.26); g.add(dial); const needle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.13, 0.01), std('#ff4d6d')); needle.position.set(0.25, 0.05, 0.27); needle.geometry.translate(0, 0.06, 0); g.add(needle);
    const gr = gear(0.2, 8, gold); gr.position.set(-0.25, 0.02, 0.26); g.add(gr);
    Object.assign(u, { liquid, pistons, needle, gear: gr }); return g;
  },
  distorsion(u) {
    const g = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.25, 28), std('#9fb8ff')); base.position.y = 0.12; g.add(base);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 28, 18, 0, TAU, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); dome.position.y = 0.25; dome.scale.y = 1.6; g.add(dome);
    const rings = [0, 1, 2].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.035, 8, 40), glowM([0xff9fd0, 0x9fd8ff, 0xc9a8ff][i], 0.5)); r.rotation.x = Math.PI / 2; r.position.y = 0.4 + i * 0.45; g.add(r); return r; });
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), glowM(0xffd36b, 0.9)); top.position.y = 1.55; g.add(top);
    Object.assign(u, { rings, dome, top }); return g;
  },
  gravgen(u) {
    const g = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.22, 24), std('#c9a8ff')); g.add(disc); const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 8), std('#ffffff')); rod.position.y = 0.7; g.add(rod);
    const rings = [0, 1].map((i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.42 + i * 0.18, 0.03, 8, 36), glowM(i ? 0x9fd8ff : 0xff9fd0, 0.6)); r.position.y = -0.25 - i * 0.12; g.add(r); return r; });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xd6c8ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); cone.position.y = -1.8; g.add(cone);
    Object.assign(u, { rings, cone }); return g;
  },
  portail(u) {
    const tex = swirlTex(); const make = () => { const p = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.09, 12, 40), glowM(0xb48cff, 0.6)); p.add(ring); const sw = new THREE.Mesh(new THREE.CircleGeometry(0.58, 32), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); sw.position.z = 0.01; p.add(sw); for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), glowM(0xffd36b, 1)); const a = (i / 8) * TAU; s.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.08); ring.add(s); } return { g: p, ring, sw }; };
    const a = make(), b = make(); const g = new THREE.Group(); g.add(a.g); g.add(b.g); Object.assign(u, { a, b }); return g;
  },
  synthe(u) {
    const g = new THREE.Group(); const base = new THREE.Mesh(roundBox(1.0, 0.6, 0.7, 0.14), std('#ffd36b')); base.position.y = 0.3; g.add(base);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.12, 0.35, 18, 1, true), std('#ffffff', { side: THREE.DoubleSide })); funnel.position.set(-0.2, 0.78, 0); g.add(funnel);
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), new THREE.MeshStandardMaterial({ color: 0xc9a8ff, emissive: 0xb48cff, emissiveIntensity: 0.7, roughness: 0.1, flatShading: true })); crystal.position.set(0.25, 0.95, 0); crystal.scale.y = 1.4; g.add(crystal);
    const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.12, 0.3, 10), std('#ffffff')); holder.position.set(0.25, 0.7, 0); g.add(holder);
    const belt = new THREE.Mesh(roundBox(0.9, 0.08, 0.5, 0.03), std('#7a6a9a')); belt.position.set(0, 0.62, 0.1); g.add(belt); const gr = gear(0.18, 8, std('#ff9fd0')); gr.position.set(0.3, 0.32, 0.36); g.add(gr);
    Object.assign(u, { crystal, gear: gr, belt }); return g;
  },
};

export class Machines {
  constructor(G) { this.G = G; this.list = []; this.orbs = []; }
  find(id) { return this.list.find((m) => m.id === id); }
  lv(id) { return this.G.s.mlv[id] || 1; }
  floorCount() { return this.list.filter((m) => MACHINES[m.id].place === 'floor').length; }
  spawn(id) {
    if (this.find(id)) return this.find(id); const G = this.G; const u = {}; const mesh = BUILD[id](u); mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); G.engine.scene.add(mesh);
    const m = { id, mesh, u, t: 0, on: false, busy: 0, timer: rand(8, 15), cool: 0, x: 0, y: 0, idle: 0 }; this.list.push(m); this.place(m, G.s.pos['m_' + id]?.[0]); return m;
  }
  remove(m) { if (!m) return; this.G.engine.scene.remove(m.mesh); this.list = this.list.filter((x) => x !== m); }
  /** Position : au sol sur les côtés (le centre reste dégagé), au mur, au plafond, ou sur les deux murs. */
  place(m, x) {
    const box = this.G.sandbox.box; const def = MACHINES[m.id]; const mid = (box.l + box.r) / 2;
    if (def.place === 'floor') { const taken = this.list.filter((o) => o !== m && MACHINES[o.id].place === 'floor').map((o) => o.x); const cands = [box.l + 0.85, box.r - 0.85, box.l + 2.3, box.r - 2.3].filter((c) => Math.abs(c - mid) > 1.3);
      let px = x ?? cands.find((c) => !taken.some((t) => Math.abs(t - c) < 1.2)) ?? cands[0]; px = clamp(px, box.l + def.w / 2, box.r - def.w / 2); m.x = px; m.y = 0; m.mesh.position.set(px, 0, -0.2); m.mesh.rotation.y = px < mid ? 0.25 : -0.25; }
    if (def.place === 'wall') { m.x = box.r - 0.75; m.y = Math.min(box.top - 1.4, 5.2); m.mesh.position.set(m.x, m.y, -0.5); }
    if (def.place === 'ceil') { m.x = mid; m.y = box.top - 0.4; m.mesh.position.set(m.x, m.y, -0.2); }
    if (def.place === 'walls') { const y = Math.min(2.6, box.top - 2); m.u.a.g.position.set(box.l + 0.35, y, 0); m.u.b.g.position.set(box.r - 0.35, y, 0); m.u.a.g.rotation.y = 0.5; m.u.b.g.rotation.y = -0.5; m.ya = y; m.x = mid; m.y = y; }
  }
  placeAll() { for (const m of this.list) this.place(m, MACHINES[m.id].place === 'floor' ? m.x : undefined); }
  pick(wx, wy) { for (const m of this.list) { const def = MACHINES[m.id]; if (def.place === 'walls') continue; const cy = def.place === 'floor' ? 0.8 : m.y; if (Math.hypot(wx - m.x, (wy - cy) * 0.8) < 0.95) return m; } return null; }
  near(m, b) { return Math.abs(b.x - m.x) < 1.25 && b.y < 2.6; }

  /** Toucher une machine : l'activer. Les expériences majeures coûtent une énergie. */
  tap(m) {
    const G = this.G, b = G.cb, lv = this.lv(m.id); m.idle = 0; G.haptic('soft');
    if (m.busy > 0) return;
    if (m.id === 'chaise' || m.id === 'distorsion') {
      if (!this.near(m, b) || b.held) { G.ui.toast(m.id === 'chaise' ? 'Pose-le sur la chaise, puis touche-la.' : 'Pose-le dans la capsule, puis touche-la.', 'hand'); G.audio.play('deny'); return; }
      if (!G.spend(1)) return; m.busy = m.id === 'chaise' ? 2.6 : 3.2; m.t = 0; G.sandbox.flying = null; b.vx = b.vy = 0; G.audio.play('machine'); G.useMachine(m.id); return;
    }
    if (m.id === 'gravgen') { m.on = !m.on; G.audio.play(m.on ? 'grav' : 'click'); if (m.on) G.discover('gravgen', 'Bulle d\'apesanteur'); if (lv >= 3 && !m.on) this.shock(m); return; }
    if (m.id === 'anomalies') { m.timer = Math.min(m.timer, 0.5); G.audio.play('piston'); return; }
    if (m.id === 'synthe') { m.timer = Math.min(m.timer, 1); G.audio.play('gear'); }
  }
  shock(m) { const G = this.G; for (const b of G.physics.bodies) { const dx = b.x - m.x, dy = b.y - (m.y - 2.5); const d = Math.hypot(dx, dy) || 1; if (d < 4) { b.vx += (dx / d) * 14; b.vy += (dy / d) * 10; if (b === G.cb) G.sandbox.launched('onde'); } } G.engine.shake(8); G.audio.play('boom'); G.engine.particles.burst(new THREE.Vector3(m.x, m.y - 2.5, 0.3), 1, { shape: 'ring', color: 0xc9a8ff, speed: 0, life: 0.5, size: 1, grow: 6, alpha: 0.8 }); }
  /** Forces : bulle d'apesanteur. */
  forces(b, h) {
    const g = this.find('gravgen'); if (!g || !g.on) return; const lv = this.lv('gravgen'); const cy = g.y - 2.4, R = 1.9 + lv * 0.35; const dx = b.x - g.x, dy = b.y - cy; const d = Math.hypot(dx, dy);
    if (d < R) { b.vy += 23 * h * (b.grav || 1) + (-dy * 2 - b.vy * 1.2) * h; if (lv >= 2) { b.vx += (-dy / (d || 1)) * 9 * h; b.vy += (dx / (d || 1)) * 9 * h; } if (b === this.G.cb) this.G.discover('apesanteur_cb', 'Il flotte'); }
  }
  update(dt, t) {
    const G = this.G, b = G.cb, E = G.engine;
    for (const m of this.list) {
      m.t += dt; m.cool -= dt; const u = m.u; const lv = this.lv(m.id); const busy = m.busy > 0; if (busy) m.busy -= dt;
      if (m.id === 'chaise') { const k = busy ? 1 : 0; u.arm.rotation.x = damp(u.arm.rotation.x, busy ? 0.55 : -0.3, 6, dt); u.seat.rotation.y = busy ? u.seat.rotation.y + dt * 9 * Math.min(1, m.t) : damp(u.seat.rotation.y, 0, 4, dt); u.gear.rotation.z += dt * (busy ? 9 : 0.4); u.star.rotation.y += dt * 2;
        u.bulbs.forEach((bl, i) => { bl.material.emissiveIntensity = busy ? (Math.sin(t * 18 + i) > 0 ? 1.6 : 0.2) : 0.3; });
        if (busy) { b.held = true; b.holdK = 30; b.tx = m.x; b.ty = 0.75 + b.r; if (Math.random() < dt * 30) E.particles.burst(new THREE.Vector3(m.x + rand(-0.6, 0.6), rand(0.6, 2.2), 0.4), 1, { shape: 'sparkle', color: [0xff9fd0, 0xffd36b, 0x9fd8ff], speed: 1, life: 0.6, size: 0.2 }); if (m.busy <= 0) { b.held = false; G.chairDone(lv); } } }
      if (m.id === 'anomalies') { const tPh = t * (busy ? 9 : 3); u.pistons.forEach((p, i) => { p.position.y = 0.5 + Math.max(0, Math.sin(tPh + i * Math.PI)) * 0.12; }); u.gear.rotation.z -= dt * 1.5; u.liquid.scale.y = 0.9 + Math.sin(t * 3) * 0.1; u.needle.rotation.z = -1.2 + clamp(1 - m.timer / 75) * 2.4;
        m.timer -= dt; if (m.timer <= 0) { m.timer = [75, 55, 40][lv - 1]; if (G.props.list.filter((p) => p.kind === 'orb').length < 3) { this.emitOrb(m, lv >= 2 && Math.random() < 0.25); } } }
      if (m.id === 'distorsion') { u.rings.forEach((r, i) => { r.rotation.z += dt * (busy ? 6 : 0.4) * (i % 2 ? -1 : 1); r.position.y = 0.4 + i * 0.45 + (busy ? Math.sin(t * 8 + i) * 0.1 : 0); }); u.top.material.emissiveIntensity = busy ? 1.5 + Math.sin(t * 20) : 0.9;
        if (busy) { b.held = true; b.holdK = 12; b.tx = m.x + Math.sin(t * 7) * 0.15; b.ty = 1.25 + Math.sin(t * 3) * 0.2; G.creature.sizeT = 0.85 * (1 + Math.sin(t * 11) * 0.15); E.fx.wave = 1.2; E.fx.chroma = 1.5;
          if (lv >= 2 && Math.random() < dt * 8) E.particles.burst(new THREE.Vector3(b.x + rand(-0.4, 0.4), b.y, 0.2), 1, { shape: 'dot', color: 0xc9a8ff, speed: 0.4, life: 0.7, size: 0.9, alpha: 0.25 });
          if (m.busy <= 0) { b.held = false; E.fx.wave = 0; E.fx.chroma = 0; G.creature.sizeT = 0.85; if (lv >= 3) { b.vy = 14; b.vx = rand(-6, 6); G.sandbox.launched('distorsion'); } G.distortDone(lv); } } }
      if (m.id === 'gravgen') { u.rings.forEach((r, i) => { r.rotation.z += dt * (m.on ? 4 : 0.3) * (i ? -1 : 1); r.rotation.x = Math.sin(t * 1.5 + i) * 0.2; }); u.cone.material.opacity = damp(u.cone.material.opacity, m.on ? 0.14 : 0, 4, dt); u.cone.scale.setScalar(1 + (lv - 1) * 0.18);
        if (m.on && Math.random() < dt * 6) E.particles.burst(new THREE.Vector3(m.x + rand(-1.4, 1.4), m.y - rand(1, 3.4), 0.3), 1, { shape: 'sparkle', color: 0xd6c8ff, speed: 0.2, up: 0.6, life: 1, size: 0.15 }); }
      if (m.id === 'portail') { for (const r of [u.a, u.b]) { r.sw.rotation.z -= dt * 3; r.ring.rotation.z += dt * 0.6; } this.teleport(m, lv); }
      if (m.id === 'synthe') { u.crystal.rotation.y += dt * (2 + (m.timer < 3 ? 10 : 0)); u.crystal.position.y = 0.95 + Math.sin(t * 2) * 0.05; u.gear.rotation.z += dt * 2; m.timer -= dt;
        if (m.timer <= 0) { m.timer = [60, 45, 32][lv - 1]; if (G.props.list.filter((p) => p.kind === 'frag').length < 4) { const p = G.props.spawnFrag(m.x + 0.25, 1.2, lv >= 3); p.boom = lv >= 2; G.audio.play('crystal'); E.particles.burst(new THREE.Vector3(m.x + 0.25, 1.1, 0.3), 8, { shape: 'sparkle', color: 0xc9a8ff, speed: 2, life: 0.6, size: 0.2 }); G.discover('synthe', 'Premier éclat magique'); } } }
    }
    for (const p of G.props.list) if (p.kind === 'orb') { p.mesh.children[1] && (p.mesh.children[1].material.opacity = 0.45 + Math.sin(t * 5 + p.t) * 0.2); if (p.t > 50) { G.props.remove(p); } }
  }
  emitOrb(m, gold) {
    const G = this.G; const g = new THREE.Group(); const col = gold ? 0xffd36b : [0xc9a8ff, 0x9fd8ff, 0xff9fd0][(Math.random() * 3) | 0];
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 1.3, roughness: 0.2 })));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, depthWrite: false })));
    const p = G.props.spawn('orb', m.x - 0.2, m.y + 0.6, { kind: 'orb', mesh: g, vy: 2, vx: rand(-2, -0.5) }); p.body.grav = -0.04; p.body.drag = 0.6; p.gold = gold; p.body.ghost = true;
    G.audio.play('piston'); G.audio.play('anomaly'); G.discover('anomalie1', 'Première anomalie'); return p;
  }
  /** Éclater une anomalie : des points, et en chaîne au niveau 3. */
  popOrb(p, chain = 0) {
    const G = this.G; if (!p || p.popped) return; p.popped = true; const pos = p.mesh.position.clone(); const v = p.gold ? 30 : 10; G.props.remove(p); G.addPts(v, pos.x, pos.y + 0.4, p.gold ? 'Anomalie dorée' : null, true);
    G.engine.particles.burst(pos, 14, { shape: 'sparkle', color: p.gold ? [0xffd36b, 0xffffff] : [0xc9a8ff, 0xffffff], speed: 3, life: 0.6, size: 0.22 }); G.audio.play('pop'); G.haptic('soft'); G.events.note('anomaly');
    if (this.lv('anomalies') >= 3 && chain < 4) for (const o of G.props.list.filter((q) => q.kind === 'orb')) if (o.mesh.position.distanceTo(pos) < 3) G.tw.at(0.12, () => this.popOrb(o, chain + 1));
  }
  teleport(m, lv) {
    const G = this.G; const pa = m.u.a.g.position, pb = m.u.b.g.position;
    for (const b of G.physics.bodies) { if (b.held || (b.portT || 0) > G.time) continue; for (const [from, to, dir] of [[pa, pb, -1], [pb, pa, 1]]) { if (Math.hypot(b.x - from.x, b.y - from.y) < 0.55) { b.x = to.x + dir * (b.r + 0.4); b.y = to.y; const sp = (lv >= 3 ? 1.3 : 1); b.vx = dir * Math.max(4, Math.abs(b.vx)) * sp; b.vy *= sp; b.portT = G.time + 0.8; G.audio.play('portal'); G.engine.particles.burst(new THREE.Vector3(to.x, to.y, 0.3), 10, { shape: 'sparkle', color: [0xb48cff, 0xffffff], speed: 3, life: 0.5, size: 0.2 }); if (b === G.cb) { G.discover('portail', 'À travers le portail'); G.sandbox.launched('portail'); } break; } } }
  }
  /** Production hors connexion (machines posées), plafonnée. */
  offline(sec) {
    const G = this.G; const h = Math.min(OFFLINE_CAP_H, sec / 3600); const res = { pts: 0, orbs: 0, frags: 0, events: [] }; if (h < 0.05) return res;
    for (const id of Object.keys(G.s.placed)) { if (!G.s.placed[id] || !MACHINES[id]) continue; const lv = this.lv(id); const def = MACHINES[id];
      if (def.rate) res.pts += Math.round(def.rate[lv - 1] * h);
      if (id === 'anomalies') { res.orbs = Math.min(3, Math.floor(h * 2)); if (h > 1) res.events.push('La machine à anomalies a bourdonné toute seule.'); }
      if (id === 'synthe') { res.frags = Math.min(3, Math.floor(h * 1.5)); }
      if (id === 'portail' && h > 0.5) res.events.push(pick(['Quelque chose est passé par le portail.', 'Le portail est resté ouvert un moment.', 'Il a regardé dans le portail longtemps.']));
      if (id === 'chaise' && h > 2) res.events.push('La chaise a tourné toute seule, une fois.');
      if (id === 'distorsion' && h > 2) res.events.push('La capsule a vibré pendant la nuit.'); }
    return res;
  }
}
export function upgradeCost(id, lv) { const d = MACHINES[id]; return lv >= 3 ? null : d.up[lv - 1]; }
export function featurePool(lv, have) { const max = lv >= 2 ? 2 : 0; return FEATURES.filter((f) => f.rare <= max && !have.includes(f.id)); }
export { byId };
