// Rendu Three.js : lumière chaude, ombres douces, caméra qui cadre la chambre (le sol juste au-dessus des boutons)
// et glisse latéralement dans la pièce. Particules de mousse et de tissu en vrais petits volumes.
import * as THREE from './vendor/three.module.min.js';
import { clamp, damp, rand, TAU } from './util.js';

export { THREE };
export const ROOM = { L: -8, R: 12.6 };

export class Engine {
  constructor(canvas) {
    this.mobile = /iPhone|iPad|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#ffd7bf');
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
    this.camX = 0; this.camTX = 0; this.insTop = 0; this.insBot = 0; this.shakeA = 0; this.view = { l: -2.4, r: 2.4, top: 6, w: 4.8 };
    this.quality = this.mobile ? 0.85 : 1; this.dprMax = Math.min(window.devicePixelRatio || 1, 2); this.ft = []; this.motion = true;
    this.debris = new Debris(this.scene);
  }
  resize(w, h) { this.w = w; this.h = h; this.renderer.setPixelRatio(Math.max(1, this.dprMax * this.quality)); this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.fit(); }
  setInsets(top, bot) { if (Math.abs(top - this.insTop) < 1 && Math.abs(bot - this.insBot) < 1) return; this.insTop = top; this.insBot = bot; if (this.w) this.fit(); }
  /** Cadrage : largeur visible confortable (portrait 4,8 m), sol posé juste au-dessus des boutons du bas. */
  fit() {
    const w = this.w, h = this.h, cam = this.camera; const portrait = h > w; cam.fov = portrait ? 40 : 32; cam.updateProjectionMatrix();
    let W = portrait ? 3.7 : clamp(6.2 * (w / h), 6.5, 12); const tanH = Math.tan((cam.fov * Math.PI) / 360) * (w / h); let yc = 2.2; const floorPx = h - this.insBot - h * (portrait ? 0.1 : 0.08);
    // On élargit le cadre tant que la hauteur visible ne montre pas au moins 5,9 m : le plafond (et sa moulure) reste toujours à l'écran
    for (let pass = 0; pass < 6; pass++) { this.dist = W / 2 / tanH; for (let i = 0; i < 4; i++) { this.place(0, yc); const p = this.toScreen(new THREE.Vector3(0, 0, 0)); yc -= ((p.y - floorPx) / h) * (W * h / w) * 0.9; }
      this.place(0, yc); const top = this.toWorld(w / 2, this.insTop + 4).y; const need = h < 500 ? 5.0 : 5.9; if (top >= need) break; W *= Math.min(1.6, (need / Math.max(1, top)) * 1.03); }
    this.yc = yc; this.place(this.camX, yc);
    const L = this.toWorld(0, h / 2), R = this.toWorld(w, h / 2), T = this.toWorld(w / 2, this.insTop + 4); this.view = { l: L.x - this.camX, r: R.x - this.camX, top: T.y, w: R.x - L.x };
    this.onFit?.();
  }
  place(x, yc) { const cam = this.camera; cam.position.set(x, yc + this.dist * 0.3, this.dist); cam.lookAt(x, yc, -0.5); cam.updateMatrixWorld(true); }
  /** Bornes de la caméra : la pièce ne sort jamais du cadre. */
  /** Cadre un rectangle du plan z = 0 (largeur w, centre cx, cy) pour un mini-jeu ; renvoie la caméra à utiliser. */
  frame(cx, cy, w, h, tilt = 0.12) { const fov = this.h > this.w ? 40 : 34; const tv = Math.tan((fov * Math.PI) / 360); const asp = this.w / this.h; const d = Math.max(w / 2 / (tv * asp), h / 2 / tv); return { fov, pos: { x: cx, y: cy + d * tilt, z: d }, look: { x: cx, y: cy, z: 0 } }; }
  clampX(x) { const half = this.view.w / 2; const lo = ROOM.L + half - 0.2, hi = ROOM.R - half + 0.2; return lo > hi ? 0 : clamp(x, lo, hi); }
  toWorld(sx, sy, z = 0) { const cam = this.camera; const v = new THREE.Vector3((sx / this.w) * 2 - 1, -(sy / this.h) * 2 + 1, 0.5).unproject(cam); const dir = v.sub(cam.position).normalize(); const k = (z - cam.position.z) / dir.z; return cam.position.clone().addScaledVector(dir, k); }
  toScreen(v) { const p = v.clone().project(this.camera); return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h, z: p.z }; }
  shake(a) { if (this.motion) this.shakeA = Math.max(this.shakeA, a); }
  adapt(dt) {
    this.ft.push(dt); if (this.ft.length < 120) return; const avg = this.ft.reduce((a, b) => a + b, 0) / this.ft.length; this.ft = []; const q = this.quality;
    if (avg > 1 / 42 && q > 0.55) this.quality -= 0.12; else if (avg < 1 / 57 && q < (this.mobile ? 0.9 : 1)) this.quality = Math.min(this.mobile ? 0.9 : 1, q + 0.04);
    if (q !== this.quality) { this.renderer.setPixelRatio(Math.max(1, this.dprMax * this.quality)); this.renderer.setSize(this.w, this.h, false); this.renderer.shadowMap.enabled = this.quality > 0.6; }
  }
  render(dt) {
    this.camX = damp(this.camX, this.clampX(this.camTX), 6, dt); this.shakeA *= Math.exp(-dt * 9); const s = this.shakeA * 0.012;
    const o = this.override; // un mini-jeu pilote sa propre caméra
    if (o) { const cam = this.camera; if (o.fov && cam.fov !== o.fov) { cam.fov = o.fov; cam.updateProjectionMatrix(); } cam.position.set(o.pos.x + (Math.random() - 0.5) * s, o.pos.y + (Math.random() - 0.5) * s, o.pos.z); cam.lookAt(o.look.x, o.look.y, o.look.z); cam.updateMatrixWorld(true); }
    else this.place(this.camX + (Math.random() - 0.5) * s, this.yc + (Math.random() - 0.5) * s);
    this.debris.update(dt); this.renderer.render(this.scene, this.camera);
  }
}

/** Morceaux de mousse (petits volumes arrondis) et bouts de tissu : gravité, rebond au sol, disparition douce. */
class Debris {
  constructor(scene) {
    this.max = 140; this.p = []; const foam = new THREE.IcosahedronGeometry(0.06, 1); const cloth = new THREE.PlaneGeometry(0.12, 0.09);
    this.foam = new THREE.InstancedMesh(foam, new THREE.MeshStandardMaterial({ roughness: 1 }), this.max); this.cloth = new THREE.InstancedMesh(cloth, new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), this.max);
    this.blood = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 0.1 }), this.max);
    for (const m of [this.foam, this.cloth, this.blood]) { m.count = 0; m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
    this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  burst(x, y, z, n, o = {}) {
    for (let i = 0; i < n; i++) { if (this.p.length >= this.max * 2) this.p.shift(); const a = rand(TAU), sp = rand(0.6, 1) * (o.speed ?? 3);
      this.p.push({ k: o.kind || 'foam', x: x + rand(-0.1, 0.1), y: y + rand(-0.1, 0.1), z: z + rand(-0.15, 0.15), vx: Math.cos(a) * sp + (o.vx || 0), vy: Math.abs(Math.sin(a)) * sp * 0.9 + (o.up ?? 1.5), vz: rand(-1, 1) * sp * 0.4, r: rand(TAU), vr: rand(-8, 8), s: rand(0.6, 1.3) * (o.size ?? 1), life: rand(1.8, 3) * (o.life ?? 1), t: 0, col: o.colors ? o.colors[(Math.random() * o.colors.length) | 0] : '#fff3c4' }); }
  }
  update(dt) {
    let nf = 0, nc = 0, nb = 0; const keep = [];
    for (const q of this.p) {
      q.t += dt; if (q.t >= q.life) continue; keep.push(q); q.vy -= 9 * dt * (q.k === 'cloth' ? 0.5 : 1); const d = q.k === 'cloth' ? Math.exp(-dt * 2.5) : Math.exp(-dt * 0.6); q.vx *= d; q.vz *= d; if (q.k === 'cloth') q.vy *= Math.exp(-dt * 1.5);
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt; if (q.k === 'blood' && q.y < 0.03) { this.onSplat?.(q.x, q.z, q.s); keep.pop(); continue; } if (q.y < 0.03) { q.y = 0.03; q.vy = -q.vy * 0.3; q.vx *= 0.6; q.vz *= 0.6; q.vr *= 0.5; }
      const k = Math.min(1, (q.life - q.t) / 0.5); this.o.position.set(q.x, q.y, q.z); this.o.rotation.set(q.r, q.r * 0.7, q.r * 0.3); this.o.scale.setScalar(q.s * k); this.o.updateMatrix();
      if (q.k === 'blood') { const sp = Math.hypot(q.vx, q.vy) * 0.12; this.o.scale.set(q.s * (1 - sp * 0.3), q.s * (1 + sp), q.s * (1 - sp * 0.3)); this.o.updateMatrix(); }
      const m = q.k === 'cloth' ? this.cloth : q.k === 'blood' ? this.blood : this.foam; const i = q.k === 'cloth' ? nc++ : q.k === 'blood' ? nb++ : nf++; if (i >= this.max) continue; m.setMatrixAt(i, this.o.matrix); m.setColorAt(i, this.c.set(q.col));
    }
    this.p = keep; this.foam.count = Math.min(nf, this.max); this.cloth.count = Math.min(nc, this.max); this.blood.count = Math.min(nb, this.max);
    for (const m of [this.foam, this.cloth, this.blood]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
}
