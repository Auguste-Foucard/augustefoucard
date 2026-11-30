// La créature 3D, pilotée par la physique 2D.
// · six stades persistants, chacun avec son modèle : peluche (1-3), peluche démontée (4), masse instable (5), résidu spongieux (6) ;
// · bosses élastiques : chaque choc creuse le corps à l'endroit touché, puis la matière rebondit (shader de déformation) ;
// · squash & stretch dans l'axe de la vitesse, roulis, oreilles et queue à ressorts, visage peint en direct.
import { THREE } from './engine.js';
import { TAU, clamp, lerp, damp, rand, noise, hex, mix, ramp, Spring } from './util.js';

const FUR = ['#ffe6a8', '#f3c3e2', '#c9b2ee', '#a58fdc', '#6b3f9a', '#c9a3b4'].map(hex);
const BELLY = ['#fff4dc', '#fde9f4', '#ece2ff', '#d6caf3', '#8d62b8', '#e3c8cf'].map(hex);
const INNER = ['#ff9ec4', '#ff9fd8', '#d08cf0', '#ff6ab4', '#ff3da8', '#ff7fae'].map(hex);
const IRIS = ['#5b4bd6', '#6a54c8', '#7a4aa8', '#c23c7c', '#ff3d8b', '#ff3d8b'].map(hex);
const toC = (a) => new THREE.Color(a[0] / 255, a[1] / 255, a[2] / 255).convertSRGBToLinear();
export const EXPR = { eyeOpen: 1, happy: 0, pupil: 1, smile: 0.45, mouth: 0, brow: 0, blush: 0.6, tears: 0, sweat: 0, cat: 1, squint: 0 };

// ---------- Shader de déformation partagé (bosses de choc + matière grumeleuse) ----------
const U = { uImp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) }, uImpD: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0.5)) }, uLump: { value: 0 }, uTime: { value: 0 } };
function dentable(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform vec4 uImp[4]; uniform vec4 uImpD[4]; uniform float uLump; uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp0 = modelMatrix * vec4(transformed, 1.0); vec3 wn = normalize(mat3(modelMatrix) * objectNormal); vec3 off = vec3(0.0);
      for (int i = 0; i < 4; i++) { float d = distance(wp0.xyz, uImp[i].xyz); off += uImpD[i].xyz * uImp[i].w * exp(-d * d / (uImpD[i].w * uImpD[i].w)); }
      off += wn * uLump * (sin(wp0.x * 6.3 + uTime * 1.7) * sin(wp0.y * 5.1 - uTime * 1.3) * sin(wp0.z * 7.7 + uTime));
      transformed += (inverse(modelMatrix) * vec4(off, 0.0)).xyz;`);
  };
  mat.customProgramCacheKey = () => 'dent'; return mat;
}
function furMat(color) { return dentable(new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new THREE.Color(1, 0.95, 0.92), emissive: 0xffffff, emissiveIntensity: 0 })); }
function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
/** Fissures lumineuses (texture d'émission enroulée autour des sphères). */
function crackTex() { return canvas(512, 256, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 6; g.lineCap = 'round'; let a = 7; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let k = 0; k < 16; k++) { let x = r() * W, y = H * (0.2 + r() * 0.6); g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (r() - 0.5) * 70; y += (r() - 0.5) * 50; g.lineTo(x, y); if (r() < 0.3) { g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineWidth *= 0.6; } } g.stroke(); } }); }
/** Matière spongieuse (stade 6) : pores irréguliers. */
function spongeTex() { return canvas(512, 256, (g, W, H) => { g.fillStyle = '#e8c3cf'; g.fillRect(0, 0, W, H); let a = 3; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < 520; i++) { const x = r() * W, y = r() * H, s = 2 + r() * 11; g.fillStyle = `rgba(${120 + r() * 40},${50 + r() * 30},${80 + r() * 30},${0.55 + r() * 0.4})`; g.beginPath(); g.ellipse(x, y, s, s * (0.6 + r() * 0.6), r() * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,240,245,0.35)'; g.beginPath(); g.ellipse(x - s * 0.3, y - s * 0.3, s * 0.35, s * 0.2, 0, 0, TAU); g.fill(); } }); }

export class Creature {
  constructor(scene) {
    this.root = new THREE.Group(); scene.add(this.root);
    this.mats = { fur: furMat(0xffe6a8), belly: furMat(0xfff4dc), inner: dentable(new THREE.MeshStandardMaterial({ color: 0xff9ec4, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0 })), thread: new THREE.MeshBasicMaterial({ color: 0xff6ab4 }) };
    this.cracks = crackTex(); this.mats.fur.emissiveMap = this.cracks; this.mats.belly.emissiveMap = this.cracks;
    this.e = { ...EXPR }; this.target = { ...EXPR }; this.react = null; this.reactT = 0;
    this.squash = new Spring(0, 220, 10); this.impSq = new Spring(0, 260, 9); this.impAng = 0; this.earL = new Spring(0, 70, 5); this.earR = new Spring(0, 70, 5); this.tailS = new Spring(0, 40, 4);
    this.stage = 1; this.form = 'full'; this.size = 0.85; this.sizeT = 0.85; this.facing = 0; this.walk = 0; this.breath = 0; this.wag = 0; this.blinkT = 2; this.blink = 0; this.arm = 0; this.cover = 0; this.shiver = 0; this.held = false;
    this.lookAt = new THREE.Vector2(); this.lookCur = new THREE.Vector2(); this.vPrev = new THREE.Vector2(); this.faceGlow = 0; this.asym = 0; this.hh = 0; this.jaw = 0; this.dents = []; this.t = 0; this.glow = 0; this.glowColor = new THREE.Color(1, 0.9, 0.6);
    this.build();
    this.faceCanvas = document.createElement('canvas'); this.faceCanvas.width = 640; this.faceCanvas.height = 448; this.fg = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceTex.anisotropy = 4; this.faceMat.map = this.faceTex; this.faceMat.emissiveMap = this.faceTex; this.faceTimer = 0;
    this.setStage(1, false);
  }

  build() {
    const m = this.mats;
    // Hiérarchie : root (centre physique) → étirement orienté (vitesse/choc) → roulis → modèles
    this.stretchA = new THREE.Group(); this.root.add(this.stretchA); this.stretchS = new THREE.Group(); this.stretchA.add(this.stretchS); this.stretchB = new THREE.Group(); this.stretchS.add(this.stretchB);
    this.roll = new THREE.Group(); this.stretchB.add(this.roll); this.scaleG = new THREE.Group(); this.roll.add(this.scaleG);
    // ---- Modèle peluche (stades 1 à 4) ----
    const M = this.full = new THREE.Group(); M.position.y = -1.05; this.scaleG.add(M); this.pivot = new THREE.Group(); M.add(this.pivot); this.spin = new THREE.Group(); this.pivot.add(this.spin);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 40, 28), m.fur); body.scale.set(1, 0.92, 0.9); body.position.y = 0.6; body.castShadow = true; this.spin.add(body); this.body = body;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), m.belly); belly.scale.set(0.82, 0.78, 0.5); belly.position.set(0, 0.55, 0.32); this.spin.add(belly);
    this.headPivot = new THREE.Group(); this.headPivot.position.y = 1.08; this.spin.add(this.headPivot);
    const hg = new THREE.SphereGeometry(1, 64, 48); const p = hg.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const cheek = Math.exp(-((y + 0.25) ** 2) / 0.08) * 0.08; x *= 1 + cheek; z *= 1 + cheek * 0.5; if (y < -0.5) y = -0.5 + (y + 0.5) * 0.7; p.setXYZ(i, x, y, z); }
    hg.computeVertexNormals(); const head = new THREE.Mesh(hg, m.fur); head.scale.set(1.12, 0.94, 0.98); head.position.y = 0.62; head.castShadow = true; this.headPivot.add(head); this.head = head;
    const fw = 1.95, th0 = 0.78, thL = 1.32; const fgeo = new THREE.SphereGeometry(1.004, 72, 48, Math.PI / 2 - fw / 2, fw, th0, thL); const fp = fgeo.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i); const r = Math.hypot(x, y, z); const nx = x / r, ny = y / r, nz = z / r; const cheek = Math.exp(-((ny + 0.25) ** 2) / 0.08) * 0.08; let Y = ny * 1.004; if (Y < -0.5) Y = -0.5 + (Y + 0.5) * 0.7; fp.setXYZ(i, nx * 1.004 * (1 + cheek), Y, nz * 1.004 * (1 + cheek * 0.5)); }
    fgeo.computeVertexNormals(); this.faceGeo = fgeo;
    this.faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    this.faceMesh = new THREE.Mesh(fgeo, this.faceMat); this.faceMesh.renderOrder = 2; head.add(this.faceMesh);
    this.tuft = new THREE.Group(); head.add(this.tuft); this.tuft.position.set(0, 0.95, 0.05);
    for (const [a, s] of [[-0.35, 0.8], [0, 1], [0.38, 0.75]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 0.34 * s, 12), m.fur); c.position.set(a * 0.25, 0.1 * s, 0); c.rotation.z = -a * 1.2; c.rotation.x = -0.2; this.tuft.add(c); }
    for (const sd of [-1, 1]) { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), m.fur); ch.position.set(sd * 1.0, -0.28, 0.3); ch.scale.set(0.8, 0.7, 0.8); head.add(ch); }
    this.ruff = new THREE.Group(); this.spin.add(this.ruff); this.ruff.position.y = 1.0;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), i % 2 ? m.fur : m.belly); b.position.set(Math.sin(a) * 0.5, -0.02 + Math.cos(a * 2) * 0.02, Math.cos(a) * 0.45); this.ruff.add(b); }
    // Pièces détachables (stade 4) : oreilles, bras, queue
    this.ears = []; for (const sd of [-1, 1]) { const ep = new THREE.Group(); ep.position.set(sd * 0.62, 1.38, -0.05); this.headPivot.add(ep); ep.add(Creature.earMesh(m)); ep.rotation.z = -sd * 0.35; this.ears.push({ g: ep, sd }); }
    this.arms = []; for (const sd of [-1, 1]) { const ap = new THREE.Group(); ap.position.set(sd * 0.52, 0.78, 0.12); this.spin.add(ap); ap.add(Creature.armMesh(m)); this.arms.push({ g: ap, sd }); }
    this.feet = []; for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), m.belly); f.scale.set(1, 0.55, 1.3); f.position.set(sd * 0.3, 0.08, 0.15); f.castShadow = true; this.spin.add(f); this.feet.push({ m: f, sd }); }
    this.tail = { root: new THREE.Group(), segs: [] }; this.tail.root.position.set(0, 0.42, -0.5); this.spin.add(this.tail.root); this.tail.root.rotation.x = -0.9; let parent = this.tail.root;
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0.16 : 0, i ? -0.06 : 0); parent.add(g); const s = new THREE.Mesh(new THREE.SphereGeometry(0.13 - i * 0.008, 14, 10), m.fur); s.position.y = 0.08; g.add(s); this.tail.segs.push(g); parent = g; }
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), m.inner); tip.position.y = 0.2; parent.add(tip);
    // Fils lumineux qui retiennent la tête (stade 4)
    this.threads = new THREE.Group(); this.spin.add(this.threads); for (let i = 0; i < 5; i++) { const th = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), m.thread); th.position.set((i - 2) * 0.14, 1.1, 0.1 - Math.abs(i - 2) * 0.05); this.threads.add(th); } this.threads.visible = false;
    // ---- Masse instable (stade 5) : boule grumeleuse avec son visage dedans ----
    const mass = this.mass = new THREE.Group(); this.scaleG.add(mass); const mg = new THREE.IcosahedronGeometry(0.78, 5); this.massMesh = new THREE.Mesh(mg, m.fur); this.massMesh.castShadow = true; mass.add(this.massMesh);
    const mf = new THREE.Mesh(fgeo, this.faceMat); mf.scale.setScalar(0.79); mf.position.set(0, 0.05, 0); mf.renderOrder = 2; mass.add(mf); this.massFace = mf; mass.visible = false;
    for (let i = 0; i < 5; i++) { const lump = new THREE.Mesh(new THREE.SphereGeometry(0.22 + (i % 2) * 0.08, 16, 12), m.fur); const a = i * 1.3; lump.position.set(Math.cos(a) * 0.6, Math.sin(a * 1.7) * 0.45, -0.2 + Math.sin(a) * 0.3); mass.add(lump); }
    // ---- Résidu spongieux (stade 6) ----
    const st = spongeTex(); this.spongeMat = dentable(new THREE.MeshStandardMaterial({ map: st, bumpMap: st, bumpScale: 2.5, roughness: 0.95, color: 0xffffff }));
    this.sponge = new THREE.Group(); this.scaleG.add(this.sponge); const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.64, 5), this.spongeMat); sm.castShadow = true; this.sponge.add(sm); this.spongeMesh = sm;
    const sf = new THREE.Mesh(fgeo, this.faceMat); sf.scale.setScalar(0.65); sf.renderOrder = 2; this.sponge.add(sf); this.sponge.visible = false;
    // ---- Forme balle (mini-jeux) ----
    this.ball = new THREE.Group(); this.scaleG.add(this.ball); const bm = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), m.fur); bm.castShadow = true; this.ball.add(bm); this.ballMesh = bm;
    const bf = new THREE.Mesh(fgeo, this.faceMat); bf.scale.setScalar(1.0); bf.renderOrder = 2; this.ball.add(bf);
    this.ballEars = new THREE.Group(); this.ball.add(this.ballEars); for (const sd of [-1, 1]) { const e = Creature.earMesh(m); e.scale.setScalar(0.7); e.position.set(sd * 0.55, 0.62, -0.05); e.rotation.z = -sd * 0.5; this.ballEars.add(e); } this.ball.visible = false; this.ball.scale.setScalar(0.575);
    // Ombre de contact
    this.shadowM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: canvas(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(60,20,70,0.4)'); gr.addColorStop(1, 'rgba(60,20,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }));
    this.shadowM.rotation.x = -Math.PI / 2; this.shadowM.renderOrder = 1;
  }
  static earMesh(m) { const g = new THREE.Group(); const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), m.fur); e.scale.set(0.85, 1.25, 0.42); e.position.y = 0.26; e.castShadow = true; g.add(e); const inn = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), m.inner); inn.scale.set(0.75, 1.15, 0.3); inn.position.set(0, 0.25, 0.08); g.add(inn); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), m.inner); tip.position.set(0, 0.6, -0.01); tip.scale.set(0.9, 0.7, 0.5); g.add(tip); return g; }
  static armMesh(m) { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), m.fur); a.scale.set(0.85, 1.35, 0.9); a.position.y = -0.18; a.castShadow = true; g.add(a); const paw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), m.inner); paw.position.set(0, -0.36, 0.1); paw.scale.set(1, 0.6, 0.6); g.add(paw); return g; }
  static tailMesh(m) { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.13 - i * 0.008, 14, 10), m.fur); s.position.y = i * 0.15; g.add(s); } const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), m.inner); tip.position.y = 0.66; g.add(tip); return g; }

  /** Rayon physique selon la forme et le stade. */
  radius() { const s = this.size; if (this.form === 'ball') return 0.5 * s * 1.15; if (this.stage >= 6) return 0.62 * s; if (this.stage === 5) return 0.8 * s; return 1.05 * s; }
  /** Change de stade : couleurs, modèle, pièces détachées, matière. */
  setStage(n, anim) {
    this.stage = n; const k = n - 1; const m = this.mats;
    m.fur.color.copy(toC(FUR[k])); m.belly.color.copy(toC(BELLY[k])); m.inner.color.copy(toC(INNER[k]));
    m.fur.emissive.set(n >= 3 ? (n >= 5 ? 0xff3da8 : 0xff8ad8) : 0x000000); m.fur.emissiveIntensity = n >= 3 ? (n >= 5 ? 1.4 : 0.9) : 0; m.belly.emissive.copy(m.fur.emissive); m.belly.emissiveIntensity = m.fur.emissiveIntensity * 0.7;
    m.inner.emissive.copy(m.inner.color); m.inner.emissiveIntensity = n >= 4 ? 0.5 : 0; m.thread.color.set(n >= 5 ? 0xff3da8 : 0xffa0d8);
    this.asym = n === 2 ? 1 : n >= 3 ? 0.6 : 0; this.hh = [0, 0.22, 0.5, 0.72, 0.92, 1][k];
    U.uLump.value = [0, 0, 0.035, 0.05, 0.12, 0.16][k];
    const detached = n >= 4; for (const e of this.ears) e.g.visible = !detached; for (const a of this.arms) a.g.visible = !detached; this.tail.root.visible = !detached; this.threads.visible = n === 4; this.ballEars.visible = !detached;
    this.updateForm();
  }
  setForm(f) { this.form = f; this.updateForm(); }
  updateForm() { const n = this.stage; const ball = this.form === 'ball'; this.full.visible = !ball && n <= 4; this.mass.visible = !ball && n === 5; this.sponge.visible = !ball && n >= 6; this.ball.visible = ball; this.ballMesh.material = n >= 6 ? this.spongeMat : this.mats.fur; }

  // ---------- Réactions ----------
  kick(a) { this.squash.kick(a); }
  express(e, sec = 1.4) { this.react = { ...e }; this.reactT = sec; }
  /** Choc : bosse élastique au point touché (monde), écrasement dans l'axe du choc. */
  impact(px, py, pz, nx, ny, power) {
    const p = clamp(power / 20, 0.05, 1.6); this.impAng = Math.atan2(ny, nx) - Math.PI / 2; this.impSq.kick(10 * p);
    const d = { p: new THREE.Vector3(px, py, pz), dir: new THREE.Vector3(nx, ny, -0.4).normalize().multiplyScalar(0.55), a: p * (this.stage >= 5 ? 1.2 : 0.75) * this.size, t: 0, r: 0.45 + p * 0.25 };
    this.dents.push(d); if (this.dents.length > 4) this.dents.shift(); this.earL.kick(6 * p); this.earR.kick(-6 * p); this.tailS.kick(5 * p);
  }
  hitTest(ray) { const list = this.form === 'ball' ? [this.ballMesh] : this.stage >= 6 ? [this.spongeMesh] : this.stage === 5 ? [this.massMesh] : [this.head, this.body]; return ray.intersectObjects(list, false)[0] || null; }
  headWorld() { const r = this.radius(); return new THREE.Vector3(this.root.position.x, this.root.position.y + (this.form === 'ball' || this.stage >= 5 ? r * 1.1 : r * 1.55), this.root.position.z + 0.3); }

  /** Met à jour depuis un corps physique : position, roulis, étirement selon la vitesse. */
  update(dt, t, b, z = 0) {
    this.t = t; U.uTime.value = t; const e = this.e;
    this.size = damp(this.size, this.sizeT, 6, dt); this.scaleG.scale.setScalar(this.size);
    if (b) {
      this.root.position.set(b.x, b.y, z); this.roll.rotation.z = b.angle; this.held = b.held;
      const sp = Math.hypot(b.vx, b.vy); const flying = !b.ground || b.held; const s = flying ? clamp(sp / 34, 0, 0.32) : 0; const ang = Math.atan2(b.vy, b.vx) - Math.PI / 2;
      this.impSq.step(dt); const si = this.impSq.v * 0.05; this.squash.step(dt); const sq = this.squash.v * 0.06;
      const useImp = Math.abs(si) > Math.abs(s); const A = useImp ? this.impAng : ang; const k = useImp ? -si : s;
      this.stretchA.rotation.z = A; this.stretchB.rotation.z = -A; this.stretchS.scale.set(1 - k * 0.55 + sq * 0.5, 1 + k - sq, 1 - k * 0.55 + sq * 0.5);
      // Mouvement secondaire : accélération → oreilles et queue
      const ax = (b.vx - this.vPrev.x) / Math.max(dt, 1e-3), ay = (b.vy - this.vPrev.y) / Math.max(dt, 1e-3); this.vPrev.set(b.vx, b.vy);
      const sw = clamp(-ax * 0.004, -0.6, 0.6) + clamp(-ay * 0.002, -0.4, 0.4); this.earL.t = -sw + (b.held ? 0.5 : 0); this.earR.t = sw - (b.held ? 0.5 : 0);
      if (b.ground && !b.held && Math.abs(b.vx) > 0.3) { this.walk += dt * Math.abs(b.vx) * 5; this.facing = damp(this.facing, Math.sign(b.vx) * 0.6, 8, dt); } else this.facing = damp(this.facing, 0, 4, dt);
      // Ombre au sol
      this.shadowM.position.set(b.x, 0.015, z); const hgt = Math.max(0, b.y - this.radius()); const k2 = clamp(1 - hgt * 0.12, 0.25, 1); this.shadowM.scale.setScalar(this.radius() * 1.3 * k2 + 0.01); this.shadowM.material.opacity = k2;
    }
    this.earL.step(dt); this.earR.step(dt); this.wag += dt * (3 + (this.stage < 3 ? 5 : 1)); this.tailS.t = Math.sin(this.wag) * 0.35; this.tailS.step(dt); this.breath += dt * (2 + this.stage * 0.5);
    for (const er of this.ears) { const s = er.sd < 0 ? this.earL.v : this.earR.v; er.g.rotation.z = -er.sd * (0.35 + (this.stage >= 2 ? 0.35 : 0)) + s; }
    this.tail.segs.forEach((g, i) => { g.rotation.z = (this.tailS.v + Math.sin(this.wag * 0.5 + i * 0.7) * 0.08) * (0.6 + i * 0.25); });
    this.spin.rotation.y = this.facing; const br = Math.sin(this.breath) * 0.02; this.pivot.scale.set(1 - br * 0.5, 1 + br, 1 - br * 0.5);
    // Bras : levés quand on le tient (joie au début, panique ensuite), cache-yeux
    this.arm = damp(this.arm, this.react?.arm ?? (this.held ? 1 : 0), 8, dt); this.cover = damp(this.cover, this.react?.cover ?? 0, 8, dt);
    for (const a of this.arms) { a.g.rotation.z = a.sd * (0.15 + this.arm * 2.3) + (this.held ? Math.sin(t * 16 + a.sd) * 0.25 : 0); a.g.rotation.x = -this.cover * 2.1 + Math.sin(this.walk + (a.sd > 0 ? 0 : Math.PI)) * 0.4 * (this.walk ? 1 : 0); }
    for (const f of this.feet) f.m.position.y = 0.08 + (this.held ? Math.sin(t * 14 + f.sd) * 0.08 : Math.max(0, Math.sin(this.walk + (f.sd > 0 ? Math.PI : 0))) * 0.1);
    // Tête : suit le regard ; au stade 4 elle flotte au-dessus du corps, retenue par des fils
    this.lookCur.x = damp(this.lookCur.x, this.lookAt.x, 6, dt); this.lookCur.y = damp(this.lookCur.y, this.lookAt.y, 6, dt);
    const fl = this.stage === 4 ? 0.28 + Math.sin(t * 1.7) * 0.05 : 0; this.headPivot.position.y = 1.08 + fl; this.headPivot.rotation.set(-this.lookCur.y * 0.12, this.lookCur.x * 0.35, Math.sin(t * 0.9) * 0.03 + (this.stage >= 2 && Math.sin(t * 7.3) > 0.985 ? 0.25 : 0));
    if (this.stage === 4) this.threads.children.forEach((th, i) => { th.scale.y = 0.3 + fl; th.position.y = 1.02 + (0.3 + fl) / 2; th.rotation.z = Math.sin(t * 2 + i) * 0.1; });
    this.spin.position.x = this.shiver ? Math.sin(t * 70) * 0.03 * this.shiver : 0;
    // Masse et résidu : matière vivante
    if (this.stage === 5) { this.mass.rotation.y = Math.sin(t * 0.7) * 0.4; this.mass.scale.set(1 + Math.sin(t * 3.1) * 0.05, 1 + Math.sin(t * 2.3 + 1) * 0.06, 1); }
    if (this.stage >= 6) { this.sponge.scale.set(1 + Math.sin(t * 1.9) * 0.04, 1 + Math.sin(t * 1.3) * 0.05, 1); }
    // Bosses : rebond amorti
    for (let i = 0; i < 4; i++) { const d = this.dents[i]; const v = U.uImp.value[i], w = U.uImpD.value[i]; if (!d) { v.w = 0; continue; } d.t += dt; const a = d.a * Math.exp(-d.t * 5) * Math.cos(d.t * 22); v.set(d.p.x, d.p.y, d.p.z, a); w.set(d.dir.x, d.dir.y, d.dir.z, d.r); }
    this.dents = this.dents.filter((d) => d.t < 1.4);
    // Expressions et visage
    const tgt = { ...this.target }; if (this.react) { Object.assign(tgt, this.react); this.reactT -= dt; if (this.reactT <= 0) this.react = null; }
    for (const k in EXPR) e[k] = damp(e[k], tgt[k] ?? EXPR[k], 10, dt);
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = this.stage >= 5 ? rand(5, 9) : rand(2, 5); } this.blink = Math.max(0, this.blink - dt * 7);
    this.faceMat.emissiveIntensity = 0.12 + this.faceGlow + (this.stage >= 5 ? 0.5 : 0); this.glow = Math.max(0, this.glow - dt);
    this.faceTimer -= dt; if (this.faceTimer <= 0) { this.faceTimer = 1 / 30; this.drawFace(); }
  }

  // ---------- Visage (canvas → texture) ----------
  drawFace() {
    const g = this.fg, W = this.faceCanvas.width, H = this.faceCanvas.height, e = this.e, t = this.t, n = this.stage; const hh = this.hh; g.clearRect(0, 0, W, H);
    const lv = (n - 1) * 1.1; const cx = W / 2, ey = H * 0.47, ex = W * 0.165, ew = W * 0.088 * (1 + hh * 0.18), eh = H * 0.15 * (1 + (e.eyeOpen - 1) * 0.4) * (1 + hh * 0.2);
    const iris = ramp(IRIS, n - 1); const lx = this.lookCur.x * ew * 0.35, ly = -this.lookCur.y * eh * 0.2;
    if (n >= 6) { // Résidu : un seul œil s'ouvre parfois dans la matière
      const o = clamp(Math.sin(t * 0.45) * 3 - 1.6) * (1 - this.blink); if (o > 0.02) this.eye(g, cx + Math.sin(t * 0.3) * 60, ey, ew * 0.8, eh * 0.8, o, 1, iris, lx, ly, 1);
      this.faceTex.needsUpdate = true; return;
    }
    if (e.blush > 0.02 && n < 5) for (const s of [-1, 1]) { const gx = cx + s * W * 0.27, gy = H * 0.66; const gr = g.createRadialGradient(gx, gy, 0, gx, gy, W * 0.08); gr.addColorStop(0, `rgba(255,120,160,${0.6 * e.blush})`); gr.addColorStop(1, 'rgba(255,120,160,0)'); g.fillStyle = gr; g.fillRect(gx - W * 0.1, gy - W * 0.1, W * 0.2, W * 0.2); }
    const open = clamp(e.eyeOpen * (1 - this.blink), 0, 1.3);
    for (const s of [-1, 1]) { const big = s < 0 ? 1 + this.asym * 0.28 : 1 - this.asym * 0.08; const jx = n === 5 ? noise(t * 2 + s) * 26 : 0, jy = n === 5 ? noise(t * 1.7 + s * 3) * 20 : 0; this.eye(g, cx + s * ex + jx, ey + jy, ew * big, eh * big, open, s, iris, lx, ly, hh); }
    if (hh > 0.5) { const k = clamp((hh - 0.5) / 0.2); [[0, -1], [1, 1]].forEach(([i, s]) => this.mini(g, cx + s * ex * 1.52, ey - eh * 1.85, ew * 0.52 * k, k, t + i * 2.1, lx)); if (hh > 0.8) [[2, -1], [3, 1]].forEach(([i, s]) => this.mini(g, cx + s * ex * 1.66, ey + eh * 1.55, ew * 0.42, 1, t + i * 1.7, lx)); }
    if (Math.abs(e.brow) > 0.05) { g.strokeStyle = `rgba(60,30,70,${clamp(Math.abs(e.brow))})`; g.lineWidth = 9; g.lineCap = 'round'; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * ex, ey - eh - 26); g.rotate(-e.brow * 0.45 * s); g.beginPath(); g.moveTo(-ew * 0.7, 0); g.quadraticCurveTo(0, -10, ew * 0.7, 0); g.stroke(); g.restore(); } }
    this.mouth(g, cx + lx * 0.3, H * 0.69, hh, lv);
    if (e.tears > 0.05) for (const s of [-1, 1]) { g.fillStyle = `rgba(150,210,255,${0.85 * e.tears})`; const tx = cx + s * (ex - ew * 0.3), ty = ey + eh * 0.7; g.beginPath(); g.moveTo(tx - 8, ty); g.quadraticCurveTo(tx + 14 * s, ty + 50, tx, ty + 90 * e.tears); g.lineTo(tx + 8, ty); g.fill(); }
    if (e.sweat > 0.05) { g.fillStyle = `rgba(170,220,255,${e.sweat})`; const sx = cx + W * 0.36, sy = H * 0.25 + (t * 40) % 40; g.beginPath(); g.moveTo(sx, sy - 22); g.quadraticCurveTo(sx + 16, sy + 4, sx, sy + 10); g.quadraticCurveTo(sx - 16, sy + 4, sx, sy - 22); g.fill(); }
    if (hh > 0.45) { const ink = clamp((hh - 0.45) / 0.35); g.fillStyle = `rgba(10,4,16,${0.94 * ink})`; for (const s of [-1, 1]) { const x = cx + s * ex, y0 = ey + eh * 0.85; const L = Math.min(H - y0 - 26, (50 + ink * 150) * (0.88 + 0.12 * Math.sin(t * 0.9 + s))); g.beginPath(); g.moveTo(x - 9, y0); g.quadraticCurveTo(x - 14 + Math.sin(t * 1.7) * 4, y0 + L * 0.5, x, y0 + L); g.quadraticCurveTo(x + 14, y0 + L * 0.5, x + 9, y0); g.fill(); } }
    if (n >= 3 && n < 5) { g.strokeStyle = `rgba(255,90,190,${0.55 + 0.3 * Math.sin(t * 2)})`; g.shadowColor = '#ff3da8'; g.shadowBlur = 14; g.lineWidth = 5; g.lineCap = 'round';
      for (const pts of [[[0.08, 0.1], [0.14, 0.3], [0.1, 0.45], [0.18, 0.62]], [[0.92, 0.2], [0.85, 0.36], [0.9, 0.5]], [[0.3, 0.02], [0.33, 0.14], [0.27, 0.22]]].slice(0, n - 1)) { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a * W, b * H) : g.moveTo(a * W, b * H))); g.stroke(); } g.shadowBlur = 0; }
    if (n >= 4 && noise(t * 3) > 0.5) { g.globalAlpha = 0.3; g.drawImage(this.faceCanvas, noise(t * 5) * 34, noise(t * 4) * 8); g.globalAlpha = 1; }
    this.faceTex.needsUpdate = true;
  }
  mini(g, x, y, r, k, ph, lx) { const o = clamp(Math.sin(ph * 0.8) * 4 + 1.5, 0.05, 1) * k; g.fillStyle = '#fff8fb'; g.beginPath(); g.ellipse(x, y, r * 1.3, r * 0.9 * o + 0.5, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,20,50,0.7)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#0b0512'; g.beginPath(); g.ellipse(x + lx * 0.3, y, r * 0.58, r * 0.78 * o + 0.4, 0, 0, TAU); g.fill(); g.fillStyle = '#ff3d8b'; g.beginPath(); g.arc(x + lx * 0.3, y, r * 0.2, 0, TAU); g.fill(); }
  eye(g, x, y, ew, eh, open, side, iris, lx, ly, hh = 0) {
    const e = this.e; const bl = clamp((hh - 0.5) / 0.3); const lv = (this.stage - 1) * 1.1;
    if ((e.happy > 0.5 && bl < 0.5) || open < 0.08) { g.strokeStyle = '#2b1d3a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); if (e.happy > 0.5 && open >= 0.08) { g.moveTo(x - ew, y + 12); g.quadraticCurveTo(x, y - eh * 0.9, x + ew, y + 12); } else { g.moveTo(x - ew * 0.9, y); g.quadraticCurveTo(x, y + eh * 0.5, x + ew * 0.9, y); } g.stroke(); return; }
    const oh = eh * Math.min(open, 1.25);
    g.save(); g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.clip();
    const sc = mix([255, 250, 252], [8, 3, 14], bl); g.fillStyle = `rgb(${sc[0] | 0},${sc[1] | 0},${sc[2] | 0})`; g.fillRect(x - ew, y - oh, ew * 2, oh * 2);
    const ir = ew * (0.86 - bl * 0.34); const ig = g.createLinearGradient(0, y - ir * 1.1, 0, y + ir * 1.1); ig.addColorStop(0, '#1d1230'); ig.addColorStop(0.5, `rgb(${iris[0] | 0},${iris[1] | 0},${iris[2] | 0})`); ig.addColorStop(1, lv > 4 ? '#ffe9a0' : '#bfe6ff');
    g.fillStyle = ig; g.beginPath(); g.ellipse(x + lx, y + ly, ir, ir * 1.15, 0, 0, TAU); g.fill();
    const slit = clamp((lv - 3.8) * 0.6, 0, 0.82) * (1 - bl); const pr = ir * (0.5 + hh * 0.3 - bl * 0.38) * e.pupil; g.fillStyle = '#0b0512'; g.beginPath(); g.ellipse(x + lx, y + ly, pr * (1 - slit), pr * 1.12, 0, 0, TAU); g.fill();
    if (bl > 0.3) { g.strokeStyle = `rgba(255,61,150,${0.75 * bl})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x + lx, y + ly, ir * 0.95, ir * 1.1, 0, 0, TAU); g.stroke(); }
    if (bl < 0.7) { g.fillStyle = 'rgba(255,255,255,0.97)'; g.beginPath(); g.ellipse(x - ew * 0.32 + lx * 0.3, y - eh * 0.36, ew * 0.3, ew * 0.34, -0.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + ew * 0.3 + lx * 0.3, y + eh * 0.34, ew * 0.13, 0, TAU); g.fill(); }
    else { g.fillStyle = 'rgba(255,245,160,0.95)'; g.beginPath(); g.arc(x + lx * 0.6 - ew * 0.12, y - eh * 0.25, ew * 0.07, 0, TAU); g.fill(); }
    const sad = e.brow < 0 ? -e.brow : 0, angry = e.brow > 0 ? e.brow : 0; const squint = e.squint + angry * 0.3;
    if (squint > 0.02 || sad > 0.02 || open < 0.98) { g.fillStyle = this.furCss(); const lidY = y - oh + oh * 2 * clamp(1 - open, 0, 1) + oh * 0.5 * squint; const tilt = side * (sad * oh * 0.55 - angry * oh * 0.5);
      g.beginPath(); g.moveTo(x - ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, lidY + tilt); g.lineTo(x - ew * 1.2, lidY - tilt); g.closePath(); g.fill(); }
    g.restore();
    g.strokeStyle = 'rgba(43,29,58,0.7)'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.stroke();
    if (this.stage < 3) { g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + side * ew * 0.86, y - oh * 0.5); g.lineTo(x + side * ew * 1.18, y - oh * 0.78); g.stroke(); }
  }
  mouth(g, x, y, hh, lv) {
    const e = this.e; const grin = clamp((hh - 0.3) / 0.5); const open = clamp(e.mouth + grin * 0.55 + this.jaw); const w = 30 + Math.max(0, e.smile) * 12 + (e.smile > 1 ? (e.smile - 1) * 70 : 0) + grin * 95; const cv = e.smile * 22 + grin * 46;
    g.strokeStyle = '#3a2038'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
    if (open < 0.08) {
      if (e.cat > 0.5 && e.smile > 0.1) { g.beginPath(); g.moveTo(x - w, y - 4); g.quadraticCurveTo(x - w * 0.5, y + 16, x, y); g.quadraticCurveTo(x + w * 0.5, y + 16, x + w, y - 4); g.stroke(); }
      else { g.beginPath(); g.moveTo(x - w, y - cv * 0.3); g.quadraticCurveTo(x, y + cv, x + w, y - cv * 0.3); g.stroke(); }
      return;
    }
    const h = (52 + grin * 46 + this.jaw * 60) * open; g.fillStyle = grin > 0.3 ? '#16030f' : '#5a1f3e'; g.beginPath(); g.moveTo(x - w, y - cv * 0.25); g.quadraticCurveTo(x, y + cv * 0.4, x + w, y - cv * 0.25); g.quadraticCurveTo(x + w * 0.8, y + h, x, y + h + cv * 0.2); g.quadraticCurveTo(x - w * 0.8, y + h, x - w, y - cv * 0.25); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = lv > 4 ? '#8a1f4a' : '#ff8fae'; g.beginPath(); g.ellipse(x, y + h * 0.95, w * 0.6, h * 0.45, 0, 0, TAU); g.fill(); g.restore();
    if (grin > 0.15) { const n = 10; g.fillStyle = '#fffaf2'; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const px = (1 - u) * (1 - u) * (x - w) + 2 * (1 - u) * u * x + u * u * (x + w), py = (1 - u) * (1 - u) * (y - cv * 0.25) + 2 * (1 - u) * u * (y + cv * 0.4) + u * u * (y - cv * 0.25); const tw = (w * 2 / n) * 0.42, th = 12 + grin * 16; g.beginPath(); g.moveTo(px - tw, py); g.lineTo(px + tw, py); g.lineTo(px, py + th); g.fill(); if (open > 0.3) { const bx = x - w * 0.82 + u * w * 1.64, by = y + h * (0.78 + 0.2 * Math.sin(u * Math.PI)); g.beginPath(); g.moveTo(bx - tw, by); g.lineTo(bx + tw, by); g.lineTo(bx, by - th * 0.9); g.fill(); } } }
  }
  furCss() { const c = this.mats.fur.color.clone().convertLinearToSRGB(); return `rgb(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0})`; }
}
