// Palier 7 — Néant : la créature n'est plus qu'un groupe d'esprits lumineux. Chacun a sa couleur,
// sa personnalité, son animation et un revenu passif. On les déplace, on les fusionne, on les transmute.
import { THREE } from './engine.js';
import { TAU, clamp, lerp, rand, pick, damp } from './util.js';
import { SPIRITS, fuse, TRANSMUTE } from './data.js';

const FT = new Map();
/** Visage d'un esprit selon son humeur : calme, cri, pleurs ou regard fixe. Les textures sont mises en cache. */
function faceTex(kind, mood = 'calm') {
  const key = kind + mood; if (FT.has(key)) return FT.get(key);
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#2b1d3a'; g.strokeStyle = '#2b1d3a'; g.lineCap = 'round';
  const eye = (x, y, r, sq = 1) => { g.fillStyle = '#2b1d3a'; g.beginPath(); g.ellipse(x, y, r, r * 1.3 * sq, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.5, r * 0.35, 0, TAU); g.fill(); };
  if (mood === 'stare') { for (const x of [42, 86]) { g.fillStyle = '#05020a'; g.beginPath(); g.arc(x, 62, 17, 0, TAU); g.fill(); g.fillStyle = '#ff2d7a'; g.beginPath(); g.arc(x, 62, 4, 0, TAU); g.fill(); } g.lineWidth = 4; g.beginPath(); g.moveTo(36, 96); g.quadraticCurveTo(64, 112, 92, 96); g.stroke(); }
  else if (mood === 'scream') { eye(42, 56, 12); eye(86, 56, 12); g.lineWidth = 5; g.beginPath(); g.moveTo(26, 34); g.lineTo(52, 40); g.moveTo(102, 34); g.lineTo(76, 40); g.stroke(); g.fillStyle = '#1a0612'; g.beginPath(); g.ellipse(64, 98, 15, 22, 0, 0, TAU); g.fill(); }
  else if (mood === 'cry') { eye(44, 62, 9, 0.7); eye(84, 62, 9, 0.7); g.lineWidth = 4; g.beginPath(); g.moveTo(52, 98); g.quadraticCurveTo(64, 86, 76, 98); g.stroke(); g.fillStyle = 'rgba(120,200,255,0.85)'; for (const x of [40, 88]) { g.beginPath(); g.moveTo(x - 4, 74); g.quadraticCurveTo(x, 110, x + 2, 120); g.lineTo(x + 6, 74); g.fill(); } }
  else {
    const sq = kind === 'colere' ? 0.6 : kind === 'memoire' ? 0.5 : 1; eye(44, 62, 9, sq); eye(84, 62, 9, sq); g.lineWidth = 5; g.beginPath();
    if (kind === 'peur') { g.moveTo(52, 92); g.quadraticCurveTo(64, 84, 76, 92); } else if (kind === 'colere') { g.moveTo(52, 90); g.lineTo(76, 90); g.moveTo(32, 44); g.lineTo(54, 52); g.moveTo(96, 44); g.lineTo(74, 52); } else { g.moveTo(52, 86); g.quadraticCurveTo(64, 98, 76, 86); }
    g.stroke(); if (kind === 'peur') { g.beginPath(); g.moveTo(32, 46); g.lineTo(52, 40); g.moveTo(96, 46); g.lineTo(76, 40); g.stroke(); }
    if (kind === 'tendresse' || kind === 'lumiere' || kind === 'pardon' || kind === 'coeur') { g.fillStyle = 'rgba(255,110,150,0.6)'; g.beginPath(); g.ellipse(32, 80, 9, 6, 0, 0, TAU); g.ellipse(96, 80, 9, 6, 0, 0, TAU); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; FT.set(key, t); return t;
}
let haloT = null;
function halo() { if (haloT) return haloT; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); haloT = new THREE.CanvasTexture(c); return haloT; }

export class Spirits {
  constructor(G) { this.G = G; this.list = []; this.group = new THREE.Group(); G.engine.scene.add(this.group); this.drag = null; this.selected = null; this.active = false; this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.9); }
  make(kind, x = 0, z = 0) {
    const d = SPIRITS[kind]; const tier = d.tier || 1; const r = 0.32 * (1 + (tier - 1) * 0.28); const col = new THREE.Color(d.color);
    const g = new THREE.Group(); g.position.set(x, 0.9, z); this.group.add(g);
    const body = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.3 })); g.add(body);
    const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: col, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.setScalar(r * 5); g.add(h);
    const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: faceTex(kind), transparent: true, depthTest: false })); face.scale.setScalar(r * 1.7); face.position.z = r * 0.6; face.renderOrder = 30; g.add(face);
    const sp = { kind, g, body, halo: h, face, r, vel: new THREE.Vector3(), t: rand(10), home: new THREE.Vector3(x, 0, z), bob: 0, born: 0 };
    this.list.push(sp); return sp;
  }
  /** Tous les esprits crient, pleurent ou te fixent pendant quelques secondes. */
  setMood(mood, sec) { for (const sp of this.list) { sp.mood = mood; sp.moodT = sec + rand(0, 0.6); sp.face.material.map = faceTex(sp.kind, mood); sp.face.material.needsUpdate = true; } }
  remove(sp) { this.group.remove(sp.g); this.list = this.list.filter((x) => x !== sp); if (this.selected === sp) this.selected = null; }
  /** La grande fragmentation : la créature éclate en cinq esprits. */
  burstFrom(pos) {
    const kinds = ['joie', 'peur', 'colere', 'tendresse', 'memoire'];
    kinds.forEach((k, i) => { const sp = this.make(k, pos.x, pos.z); sp.g.position.y = pos.y; const a = (i / 5) * TAU; sp.vel.set(Math.cos(a) * 4, 3, Math.sin(a) * 2.5); sp.born = 1; });
    this.active = true; this.save();
  }
  restore(saved) { for (const o of saved) this.make(o.kind, o.x, o.z); this.active = saved.length > 0; }
  save() { this.G.s.spirits = this.list.map((s) => ({ kind: s.kind, x: +s.g.position.x.toFixed(2), z: +s.g.position.z.toFixed(2) })); }
  rate() { return this.list.reduce((a, s) => a + SPIRITS[s.kind].rate, 0); }

  pick(ray) { const hits = ray.intersectObjects(this.list.map((s) => s.body), false); return hits.length ? this.list.find((s) => s.body === hits[0].object) : null; }
  floorPoint(ray) { const p = new THREE.Vector3(); return ray.ray.intersectPlane(this.plane, p) ? p : null; }
  startDrag(sp) { this.drag = sp; this.select(sp); sp.dragging = true; this.G.audio.play('spirit'); sp.mood = 'scream'; sp.moodT = 0.9; sp.face.material.map = faceTex(sp.kind, 'scream'); }
  moveDrag(ray) { if (!this.drag) return; const p = this.floorPoint(ray); if (p) { p.x = clamp(p.x, -4.5, 4.5); p.z = clamp(p.z, -3.5, 2.5); this.drag.target = p; } }
  endDrag() {
    const a = this.drag; if (!a) return; this.drag = null; a.dragging = false; a.target = null;
    const b = this.list.find((s) => s !== a && s.g.position.distanceTo(a.g.position) < (a.r + s.r) * 1.6);
    if (b) this.fuse(a, b); this.save();
  }
  select(sp) { this.selected = sp; this.G.ui.spiritInfo(sp ? { kind: sp.kind, ...SPIRITS[sp.kind] } : null); }

  fuse(a, b) {
    const G = this.G; const kind = fuse(a.kind, b.kind); const mid = a.g.position.clone().lerp(b.g.position, 0.5); const { TW, engine, audio } = G;
    a.locked = b.locked = true; audio.play('fuse');
    TW.run(0.6, (q) => { const th = q * TAU * 2; const r = (1 - q) * 0.6; a.g.position.set(mid.x + Math.cos(th) * r, mid.y + q * 0.5, mid.z + Math.sin(th) * r); b.g.position.set(mid.x - Math.cos(th) * r, mid.y + q * 0.5, mid.z - Math.sin(th) * r); });
    TW.at(0.6, () => {
      this.remove(a); this.remove(b); const n = this.make(kind, mid.x, mid.z); n.g.position.y = mid.y + 0.5; n.born = 1; engine.flash(new THREE.Color(SPIRITS[kind].color), 0.5); engine.shake(8);
      engine.particles.burst(n.g.position, 60, { shape: pick(['sparkle', 'star']), color: [SPIRITS[a.kind].color, SPIRITS[b.kind].color, SPIRITS[kind].color].map((c) => new THREE.Color(c).getHex()), speed: 5, life: 1.4, size: 0.3 });
      G.game.onFusion(kind, a.kind, b.kind, n.g.position); this.select(n); this.save();
    });
  }
  transmute(sp) { const next = TRANSMUTE[sp.kind]; if (!next) return false; const p = sp.g.position.clone(); this.remove(sp); const n = this.make(next, p.x, p.z); n.born = 1; n.g.position.y = p.y; this.select(n); this.G.audio.play('reflet'); this.G.engine.particles.burst(p, 40, { shape: 'sparkle', color: new THREE.Color(SPIRITS[next].color).getHex(), speed: 3, life: 1 }); this.save(); return true; }

  update(dt, t, pointer) {
    if (!this.list.length) return; const G = this.G;
    for (const s of this.list) {
      s.t += dt; const p = s.g.position; s.born = Math.max(0, s.born - dt);
      if (s.moodT > 0) { s.moodT -= dt; if (s.moodT <= 0) { s.mood = 'calm'; s.face.material.map = faceTex(s.kind); s.face.material.needsUpdate = true; } if (s.mood === 'scream') p.x += Math.sin(s.t * 70) * 0.012; if (s.mood === 'stare') s.g.lookAt?.(0, 0, 0); }
      if (s.locked) continue;
      if (s.dragging && s.target) { p.x = damp(p.x, s.target.x, 18, dt); p.z = damp(p.z, s.target.z, 18, dt); p.y = damp(p.y, 1.6, 10, dt); s.body.scale.setScalar(1.15); continue; }
      s.body.scale.setScalar(damp(s.body.scale.x, 1, 8, dt));
      const v = s.vel; const k = s.kind; let ty = 0.9 + Math.sin(s.t * 2) * 0.12;
      // Personnalités
      if (k === 'joie') { if (Math.random() < dt * 0.8) v.set(rand(-2, 2), 0, rand(-1.5, 1.5)); ty = 0.7 + Math.abs(Math.sin(s.t * 5)) * 1.1; }
      else if (k === 'peur') { if (pointer) { const d = new THREE.Vector3(p.x - pointer.x, 0, p.z - pointer.z); if (d.length() < 2.2) v.addScaledVector(d.normalize(), dt * 14); } p.x += Math.sin(s.t * 60) * 0.006; }
      else if (k === 'colere') { if (Math.random() < dt * 1.2) v.set(rand(-6, 6), 0, rand(-4, 4)); p.y += Math.sin(s.t * 40) * 0.01; }
      else if (k === 'tendresse') { const other = this.list.filter((o) => o !== s).sort((a, b) => a.g.position.distanceTo(p) - b.g.position.distanceTo(p))[0]; if (other) { const d = other.g.position.clone().sub(p); d.y = 0; if (d.length() > 1.1) v.addScaledVector(d.normalize(), dt * 4); } }
      else if (k === 'memoire') { const a = s.t * 0.4; v.x = damp(v.x, -Math.sin(a) * 1.2, 2, dt); v.z = damp(v.z, Math.cos(a) * 0.8, 2, dt); }
      else { v.x += Math.sin(s.t * 0.7) * dt * 0.6; v.z += Math.cos(s.t * 0.5) * dt * 0.4; if (k === 'tempete' && Math.random() < dt * 1.5) { G.engine.particles.burst(p, 6, { shape: 'shard', color: 0xbfe6ff, speed: 3, life: 0.4, size: 0.15 }); G.audio.play('crack'); } if ((k === 'lumiere' || k === 'coeur' || k === 'pardon') && Math.random() < dt * 6) G.engine.particles.burst(p, 1, { shape: 'sparkle', color: new THREE.Color(SPIRITS[k].color).getHex(), speed: 0.6, life: 1, size: 0.2 }); }
      v.multiplyScalar(Math.exp(-dt * 1.6)); p.addScaledVector(v, dt);
      if (Math.abs(p.x) > 4.5) { p.x = Math.sign(p.x) * 4.5; v.x *= -0.8; } if (p.z < -3.5 || p.z > 2.5) { p.z = clamp(p.z, -3.5, 2.5); v.z *= -0.8; }
      if (s.born > 0) { p.y += s.vel.y * dt; s.vel.y -= 6 * dt; } else p.y = damp(p.y, ty, 5, dt);
      s.halo.material.opacity = 0.6 + Math.sin(s.t * 3) * 0.2 + (this.selected === s ? 0.3 : 0); s.halo.scale.setScalar(s.r * (5 + (this.selected === s ? 1.5 : 0) + Math.sin(s.t * 3) * 0.3));
      // Ils se repoussent doucement
      for (const o of this.list) { if (o === s) continue; const d = p.clone().sub(o.g.position); d.y = 0; const L = d.length(); if (L > 0 && L < (s.r + o.r) * 1.2 && !this.drag) v.addScaledVector(d.normalize(), dt * 3); }
    }
  }
}
