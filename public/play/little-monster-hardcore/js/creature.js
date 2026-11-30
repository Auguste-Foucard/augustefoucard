// La créature 3D, pilotée par la physique 2D. Elle garde toujours son identité kawaii : grands yeux brillants,
// joues roses, silhouette ronde. Ce qui change avec les six stades : la silhouette, la matière, la démarche,
// les expressions et la façon de communiquer.
//  1 peluche · 2 un œil plus grand, une oreille tombante · 3 fissures de lumière · 4 tête flottante, morceaux en orbite
//  5 gelée douce (tête intacte, corps fondu) · 6 éponge vivante entourée d'éclats magiques.
import { THREE } from './engine.js';
import { TAU, clamp, damp, rand, noise, hex, ramp, Spring } from './util.js';

const FUR = ['#ffe6a8', '#f7c6e4', '#dcc4f7', '#c7b3f2', '#bcd2ff', '#e9c9f2'].map(hex);
const BELLY = ['#fff4dc', '#fde9f4', '#f1e8ff', '#e8defa', '#e6f0ff', '#fbeefa'].map(hex);
const INNER = ['#ff9ec4', '#ff9fd8', '#e7a0f5', '#ff9fd8', '#9fd0ff', '#ffa8d8'].map(hex);
const IRIS = ['#5b4bd6', '#6a54c8', '#7a5ad8', '#8a5ae0', '#4a7ae8', '#b45ae0'].map(hex);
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
/** Fissures lumineuses (émission douce, rose pâle). */
function crackTex() { return canvas(512, 256, (g, W, H) => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 6; g.lineCap = 'round'; let a = 7; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let k = 0; k < 12; k++) { let x = r() * W, y = H * (0.2 + r() * 0.6); g.lineWidth = 2 + r() * 2.5; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 6; j++) { x += (r() - 0.5) * 60; y += (r() - 0.5) * 44; g.lineTo(x, y); if (r() < 0.3) { g.stroke(); g.beginPath(); g.moveTo(x, y); g.lineWidth *= 0.6; } } g.stroke(); } }); }
/** Éponge pastel : pores doux, reflets. */
function spongeTex() { return canvas(512, 256, (g, W, H) => { g.fillStyle = '#f2d6f2'; g.fillRect(0, 0, W, H); let a = 3; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < 460; i++) { const x = r() * W, y = r() * H, s = 2 + r() * 10; g.fillStyle = `rgba(${190 + r() * 40},${120 + r() * 40},${200 + r() * 40},${0.45 + r() * 0.35})`; g.beginPath(); g.ellipse(x, y, s, s * (0.6 + r() * 0.6), r() * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.ellipse(x - s * 0.3, y - s * 0.3, s * 0.35, s * 0.2, 0, 0, TAU); g.fill(); } }); }

export class Creature {
  constructor(scene) {
    this.root = new THREE.Group(); scene.add(this.root);
    this.mats = { fur: furMat(0xffe6a8), belly: furMat(0xfff4dc), inner: dentable(new THREE.MeshStandardMaterial({ color: 0xff9ec4, roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0 })), thread: new THREE.MeshBasicMaterial({ color: 0xffa0d8, transparent: true, opacity: 0.8 }),
      jelly: dentable(new THREE.MeshPhysicalMaterial({ color: 0xbcd2ff, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new THREE.Color(1, 0.8, 1), transparent: true, opacity: 0.82, emissive: 0x6a7aff, emissiveIntensity: 0.15 })),
      glow: new THREE.MeshStandardMaterial({ color: 0xfff6c8, emissive: 0xffd36b, emissiveIntensity: 1.2, roughness: 0.3 }) };
    this.cracks = crackTex(); this.mats.fur.emissiveMap = this.cracks; this.mats.belly.emissiveMap = this.cracks;
    this.e = { ...EXPR }; this.target = { ...EXPR }; this.react = null; this.reactT = 0;
    this.squash = new Spring(0, 220, 10); this.impSq = new Spring(0, 260, 9); this.impAng = 0; this.earL = new Spring(0, 70, 5); this.earR = new Spring(0, 70, 5); this.tailS = new Spring(0, 40, 4); this.pullS = new Spring(0, 160, 7);
    this.stage = 1; this.form = 'full'; this.size = 0.85; this.sizeT = 0.85; this.facing = 0; this.walk = 0; this.breath = 0; this.wag = 0; this.blinkT = 2; this.blink = 0; this.arm = 0; this.cover = 0; this.shiver = 0; this.held = false;
    this.lookAt = new THREE.Vector2(); this.lookCur = new THREE.Vector2(); this.vPrev = new THREE.Vector2(); this.faceGlow = 0; this.asym = 0; this.dents = []; this.t = 0;
    this.sleep = 0; this.sleepT = 0; this.sit = 0; this.sitT = 0; this.tired = 0; this.pull = null; this.features = [];
    this.build();
    this.faceCanvas = document.createElement('canvas'); this.faceCanvas.width = 640; this.faceCanvas.height = 448; this.fg = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceTex.anisotropy = 4; this.faceMat.map = this.faceTex; this.faceMat.emissiveMap = this.faceTex; this.faceTimer = 0;
    this.setStage(1, false);
  }

  build() {
    const m = this.mats;
    this.stretchA = new THREE.Group(); this.root.add(this.stretchA); this.stretchS = new THREE.Group(); this.stretchA.add(this.stretchS); this.stretchB = new THREE.Group(); this.stretchS.add(this.stretchB);
    this.roll = new THREE.Group(); this.stretchB.add(this.roll); this.scaleG = new THREE.Group(); this.roll.add(this.scaleG);
    // ---- Peluche (stades 1 à 5) ----
    const M = this.full = new THREE.Group(); M.position.y = -1.05; this.scaleG.add(M); this.pivot = new THREE.Group(); M.add(this.pivot); this.spin = new THREE.Group(); this.pivot.add(this.spin);
    this.bodyG = new THREE.Group(); this.spin.add(this.bodyG);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 40, 28), m.fur); body.scale.set(1, 0.92, 0.9); body.position.y = 0.6; body.castShadow = true; this.bodyG.add(body); this.body = body;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), m.belly); belly.scale.set(0.82, 0.78, 0.5); belly.position.set(0, 0.55, 0.32); this.bodyG.add(belly);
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
    this.ruff = new THREE.Group(); this.bodyG.add(this.ruff); this.ruff.position.y = 1.0;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), i % 2 ? m.fur : m.belly); b.position.set(Math.sin(a) * 0.5, -0.02 + Math.cos(a * 2) * 0.02, Math.cos(a) * 0.45); this.ruff.add(b); }
    this.ears = []; for (const sd of [-1, 1]) { const ep = new THREE.Group(); ep.position.set(sd * 0.62, 1.38, -0.05); this.headPivot.add(ep); ep.add(Creature.earMesh(m)); ep.rotation.z = -sd * 0.35; this.ears.push({ g: ep, sd }); }
    this.arms = []; for (const sd of [-1, 1]) { const ap = new THREE.Group(); ap.position.set(sd * 0.52, 0.78, 0.12); this.bodyG.add(ap); ap.add(Creature.armMesh(m)); this.arms.push({ g: ap, sd }); }
    this.feet = []; for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), m.belly); f.scale.set(1, 0.55, 1.3); f.position.set(sd * 0.3, 0.08, 0.15); f.castShadow = true; this.bodyG.add(f); this.feet.push({ m: f, sd }); }
    this.tail = { root: new THREE.Group(), segs: [] }; this.tail.root.position.set(0, 0.42, -0.5); this.bodyG.add(this.tail.root); this.tail.root.rotation.x = -0.9; let parent = this.tail.root;
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0.16 : 0, i ? -0.06 : 0); parent.add(g); const s = new THREE.Mesh(new THREE.SphereGeometry(0.13 - i * 0.008, 14, 10), m.fur); s.position.y = 0.08; g.add(s); this.tail.segs.push(g); parent = g; }
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), m.inner); tip.position.y = 0.2; parent.add(tip);
    // Fils lumineux qui retiennent la tête (stade 4)
    this.threads = new THREE.Group(); this.spin.add(this.threads); for (let i = 0; i < 5; i++) { const th = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), m.thread); th.position.set((i - 2) * 0.14, 1.1, 0.1 - Math.abs(i - 2) * 0.05); this.threads.add(th); } this.threads.visible = false;
    // Gelée (stade 5) : le corps fond en une flaque douce, la tête reste
    this.jelly = new THREE.Group(); this.spin.add(this.jelly); const jb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 40, 24), m.jelly); jb.scale.set(1.25, 0.62, 1.05); jb.position.y = 0.42; jb.castShadow = true; this.jelly.add(jb); this.jellyMesh = jb;
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.16 + (i % 3) * 0.05, 16, 10), m.jelly); const a = (i / 6) * TAU; d.position.set(Math.cos(a) * 0.95, 0.12, Math.sin(a) * 0.7); d.scale.y = 0.6; this.jelly.add(d); } this.jelly.visible = false;
    // ---- Éponge (stade 6) ----
    const st = spongeTex(); this.spongeMat = dentable(new THREE.MeshStandardMaterial({ map: st, bumpMap: st, bumpScale: 2.5, roughness: 0.95, color: 0xffffff }));
    this.sponge = new THREE.Group(); this.scaleG.add(this.sponge); const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 5), this.spongeMat); sm.scale.set(1.08, 0.95, 1); sm.castShadow = true; this.sponge.add(sm); this.spongeMesh = sm;
    const sf = new THREE.Mesh(fgeo, this.faceMat); sf.scale.set(0.76, 0.7, 0.74); sf.position.y = 0.04; sf.renderOrder = 2; this.sponge.add(sf); this.sponge.visible = false;
    for (const sd of [-1, 1]) { const nub = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 10), this.spongeMat); nub.position.set(sd * 0.48, 0.62, -0.05); nub.scale.set(0.8, 1.2, 0.6); this.sponge.add(nub); }
    // ---- Forme balle (baseball) ----
    this.ball = new THREE.Group(); this.scaleG.add(this.ball); const bm = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), m.fur); bm.castShadow = true; this.ball.add(bm); this.ballMesh = bm;
    const bf = new THREE.Mesh(fgeo, this.faceMat); bf.renderOrder = 2; this.ball.add(bf);
    this.ballEars = new THREE.Group(); this.ball.add(this.ballEars); for (const sd of [-1, 1]) { const e = Creature.earMesh(m); e.scale.setScalar(0.7); e.position.set(sd * 0.55, 0.62, -0.05); e.rotation.z = -sd * 0.5; this.ballEars.add(e); } this.ball.visible = false; this.ball.scale.setScalar(0.575);
    // Transformations fantastiques (chaise) : accrochées à la tête
    this.featG = new THREE.Group(); this.headPivot.add(this.featG); this.featS = new THREE.Group(); this.sponge.add(this.featS);
    // Ombre de contact
    this.shadowM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: canvas(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(60,20,70,0.4)'); gr.addColorStop(1, 'rgba(60,20,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false }));
    this.shadowM.rotation.x = -Math.PI / 2; this.shadowM.renderOrder = 1;
  }
  static earMesh(m) { const g = new THREE.Group(); const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), m.fur); e.scale.set(0.85, 1.25, 0.42); e.position.y = 0.26; e.castShadow = true; g.add(e); const inn = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), m.inner); inn.scale.set(0.75, 1.15, 0.3); inn.position.set(0, 0.25, 0.08); g.add(inn); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), m.inner); tip.position.set(0, 0.6, -0.01); tip.scale.set(0.9, 0.7, 0.5); g.add(tip); return g; }
  static armMesh(m) { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), m.fur); a.scale.set(0.85, 1.35, 0.9); a.position.y = -0.18; a.castShadow = true; g.add(a); const paw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), m.inner); paw.position.set(0, -0.36, 0.1); paw.scale.set(1, 0.6, 0.6); g.add(paw); return g; }
  static tailMesh(m) { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.13 - i * 0.008, 14, 10), m.fur); s.position.y = i * 0.15; g.add(s); } const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), m.inner); tip.position.y = 0.66; g.add(tip); return g; }

  radius() { const s = this.size; if (this.form === 'ball') return 0.5 * s * 1.15; if (this.stage >= 6) return 0.72 * s; if (this.stage === 5) return 0.92 * s; return 1.05 * s; }
  setStage(n) {
    this.stage = n; const k = n - 1; const m = this.mats;
    m.fur.color.copy(toC(FUR[k])); m.belly.color.copy(toC(BELLY[k])); m.inner.color.copy(toC(INNER[k]));
    const glowC = n >= 3 ? 0xffc8f0 : 0x000000; m.fur.emissive.set(glowC); m.fur.emissiveIntensity = n === 3 ? 0.8 : n >= 4 ? 0.55 : 0; m.belly.emissive.copy(m.fur.emissive); m.belly.emissiveIntensity = m.fur.emissiveIntensity * 0.6;
    m.inner.emissive.copy(m.inner.color); m.inner.emissiveIntensity = n >= 4 ? 0.4 : 0;
    this.asym = n === 2 ? 1 : n >= 3 ? 0.5 : 0; U.uLump.value = [0, 0, 0.02, 0.03, 0.06, 0.08][k];
    const limbs = n <= 3; for (const e of this.ears) e.g.visible = limbs; for (const a of this.arms) a.g.visible = limbs; this.tail.root.visible = limbs; this.threads.visible = n === 4; this.ballEars.visible = limbs;
    for (const c of this.bodyG.children) if (c !== this.tail.root) c.visible = n <= 4; this.jelly.visible = n === 5;
    if (n <= 3) for (const a of this.arms) a.g.visible = true;
    this.updateForm(); this.setFeatures(this.features);
  }
  setForm(f) { this.form = f; this.updateForm(); }
  updateForm() { const n = this.stage; const ball = this.form === 'ball'; this.full.visible = !ball && n <= 5; this.sponge.visible = !ball && n >= 6; this.ball.visible = ball; this.ballMesh.material = n >= 6 ? this.spongeMat : this.mats.fur; }
  /** Transformations fantastiques persistantes (chaise) : petites choses magiques, jamais démoniaques. */
  setFeatures(list) {
    this.features = list || []; const m = this.mats; for (const g of [this.featG, this.featS]) while (g.children.length) g.remove(g.children[0]);
    const on = (id) => this.features.includes(id); const tgt = this.stage >= 6 ? this.featS : this.featG; const y0 = this.stage >= 6 ? 0.55 : 1.5; const sc = this.stage >= 6 ? 0.7 : 1;
    const add = (mesh, x, y, z) => { mesh.position.set(x * sc, y0 + (y - 1.5) * sc, z * sc); mesh.scale.multiplyScalar(sc); tgt.add(mesh); return mesh; };
    if (on('antenne')) { const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), m.inner); st.position.y = 0.25; g.add(st); const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), m.glow); s.position.y = 0.55; g.add(s); g.rotation.z = 0.25; add(g, -0.25, 1.55, 0); this.antenna = s; }
    if (on('aureole')) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 36), m.glow); h.rotation.x = Math.PI / 2 - 0.25; add(h, 0, 1.95, 0); this.halo = h; } else this.halo = null;
    if (on('corne')) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0xc8f0ff, emissive: 0x9fd8ff, emissiveIntensity: 0.6, roughness: 0.1, flatShading: true })); c.rotation.x = -0.3; add(c, 0, 1.62, 0.55); }
    if (on('couronne')) { const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; const pe = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshStandardMaterial({ color: [0xff9fd0, 0xffd36b, 0x9fd8ff, 0xc9f7d8][i % 4], roughness: 0.5 })); pe.scale.set(0.7, 1.3, 0.7); pe.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.38); g.add(pe); } add(g, 0, 1.62, 0); }
    if (on('ailes')) { const wm = new THREE.MeshStandardMaterial({ color: 0xffd6f4, emissive: 0xff9fe0, emissiveIntensity: 0.3, transparent: true, opacity: 0.75, side: THREE.DoubleSide }); this.wings = [-1, 1].map((sd) => { const g = new THREE.Group(); for (const [y, s] of [[0.15, 1], [-0.2, 0.7]]) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.35 * s, 20), wm); w.position.set(sd * 0.3 * s, y, 0); w.scale.y = 0.75; g.add(w); } g.position.set(sd * 0.25, this.stage >= 6 ? 0.1 : -0.55, -0.55); (this.stage >= 6 ? this.featS : this.featG).add(g); return { g, sd }; }); } else this.wings = null;
    if (on('queues')) { const g = new THREE.Group(); for (const sd of [-1, 1]) { const t = Creature.tailMesh(m); t.scale.setScalar(0.8); t.position.x = sd * 0.25; t.rotation.z = sd * 0.6; g.add(t); } add(g, 0, 0.4, -0.7).rotation.x = -0.8; }
    this.faceFeat = { taches: on('taches'), oeil: on('oeil') };
  }

  // ---------- Réactions ----------
  kick(a) { this.squash.kick(a); }
  express(e, sec = 1.4) { this.react = { ...e }; this.reactT = sec; }
  impact(px, py, pz, nx, ny, power) {
    const p = clamp(power / 20, 0.05, 1.6); this.impAng = Math.atan2(ny, nx) - Math.PI / 2; this.impSq.kick(10 * p);
    const L = Math.hypot(nx, ny) || 1; const d = { p: new THREE.Vector3(px, py, pz), dir: new THREE.Vector3(nx / L, ny / L, -0.4).normalize().multiplyScalar(0.55), a: p * (this.stage >= 5 ? 1.1 : 0.75) * this.size, t: 0, r: 0.45 + p * 0.25 };
    this.dents.push(d); if (this.dents.length > 4) this.dents.shift(); this.earL.kick(6 * p); this.earR.kick(-6 * p); this.tailS.kick(5 * p);
  }
  headWorld() { const r = this.radius(); const lie = this.sleep * 0.8; return new THREE.Vector3(this.root.position.x, this.root.position.y + (this.form === 'ball' || this.stage >= 6 ? r * 1.1 : r * (1.55 - lie)), this.root.position.z + 0.3); }

  update(dt, t, b, z = 0) {
    this.t = t; U.uTime.value = t; const e = this.e;
    this.size = damp(this.size, this.sizeT, 6, dt); this.scaleG.scale.setScalar(this.size);
    if (b) {
      this.root.position.set(b.x, b.y, z); this.roll.rotation.z = b.angle; this.held = b.held;
      const sp = Math.hypot(b.vx, b.vy); const flying = !b.ground || b.held; const s = flying ? clamp(sp / 34, 0, 0.32) : 0; const ang = Math.atan2(b.vy, b.vx) - Math.PI / 2;
      this.impSq.step(dt); const si = this.impSq.v * 0.05; this.squash.step(dt); const sq = this.squash.v * 0.06;
      // Étirement élastique de tout le corps (lance-pierre du basket), puis rebond quand on lâche
      this.pullS.t = this.pull ? this.pull.k : 0; this.pullS.step(dt); if (this.pull) this.pullAng = this.pull.ang;
      const pk = this.pullS.v; let A, k;
      if (Math.abs(pk) > 0.02) { A = this.pullAng ?? 0; k = pk; } else { const useImp = Math.abs(si) > Math.abs(s); A = useImp ? this.impAng : ang; k = useImp ? -si : s; }
      this.stretchA.rotation.z = A; this.stretchB.rotation.z = -A; this.stretchS.scale.set(1 - k * 0.55 + sq * 0.5, 1 + k - sq, 1 - k * 0.55 + sq * 0.5);
      const ax = (b.vx - this.vPrev.x) / Math.max(dt, 1e-3), ay = (b.vy - this.vPrev.y) / Math.max(dt, 1e-3); this.vPrev.set(b.vx, b.vy);
      const sw = clamp(-ax * 0.004, -0.6, 0.6) + clamp(-ay * 0.002, -0.4, 0.4); this.earL.t = -sw + (b.held ? 0.5 : 0); this.earR.t = sw - (b.held ? 0.5 : 0);
      if (b.ground && !b.held && Math.abs(b.vx) > 0.3) { this.walk += dt * Math.abs(b.vx) * 5; this.facing = damp(this.facing, Math.sign(b.vx) * 0.6, 8, dt); } else this.facing = damp(this.facing, 0, 4, dt);
      this.shadowM.position.set(b.x, 0.015, z); const hgt = Math.max(0, b.y - this.radius()); const k2 = clamp(1 - hgt * 0.12, 0.25, 1); this.shadowM.scale.setScalar(this.radius() * 1.3 * k2 + 0.01); this.shadowM.material.opacity = k2;
    }
    this.earL.step(dt); this.earR.step(dt); this.wag += dt * (3 + (this.stage < 3 ? 5 : 1)) * (1 - this.sleep); this.tailS.t = Math.sin(this.wag) * 0.35; this.tailS.step(dt); this.breath += dt * (2 + this.stage * 0.3) * (1 - this.sleep * 0.5);
    // Sommeil (couché sur le côté) et position assise
    this.sleep = damp(this.sleep, this.sleepT, 3, dt); this.sit = damp(this.sit, this.sitT, 5, dt);
    for (const er of this.ears) { const s = er.sd < 0 ? this.earL.v : this.earR.v; const droop = this.stage === 2 && er.sd > 0 ? 0.7 : 0; er.g.rotation.z = -er.sd * (0.35 + (this.stage >= 2 ? 0.2 : 0) + this.tired * 0.4 + droop) + s; }
    this.tail.segs.forEach((g, i) => { g.rotation.z = (this.tailS.v + Math.sin(this.wag * 0.5 + i * 0.7) * 0.08) * (0.6 + i * 0.25); });
    this.spin.rotation.y = this.facing; const br = Math.sin(this.breath) * (0.02 + this.sleep * 0.03);
    this.pivot.scale.set(1 - br * 0.5 + this.sit * 0.06, 1 + br - this.sit * 0.12, 1 - br * 0.5); this.pivot.rotation.z = -this.sleep * 1.25; this.pivot.position.set(-this.sleep * 0.85, 0, 0);
    if (this.stage >= 6) { this.sponge.rotation.z = -this.sleep * 0.4; }
    this.arm = damp(this.arm, this.react?.arm ?? (this.held ? 1 : 0), 8, dt); this.cover = damp(this.cover, this.react?.cover ?? this.sleep * 0.6, 8, dt);
    for (const a of this.arms) { a.g.rotation.z = a.sd * (0.15 + this.arm * 2.3) + (this.held ? Math.sin(t * 16 + a.sd) * 0.25 : 0); a.g.rotation.x = -this.cover * 2.1 + Math.sin(this.walk + (a.sd > 0 ? 0 : Math.PI)) * 0.4 * (this.walk ? 1 : 0); }
    for (const f of this.feet) { f.m.position.y = 0.08 + (this.held ? Math.sin(t * 14 + f.sd) * 0.08 : Math.max(0, Math.sin(this.walk + (f.sd > 0 ? Math.PI : 0))) * 0.1); f.m.position.z = 0.15 + this.sit * 0.25; }
    this.lookCur.x = damp(this.lookCur.x, this.lookAt.x, 6, dt); this.lookCur.y = damp(this.lookCur.y, this.lookAt.y, 6, dt);
    const fl = this.stage === 4 ? 0.28 + Math.sin(t * 1.7) * 0.05 : 0; const sink = this.stage === 5 ? -0.42 + Math.sin(t * 2.2) * 0.03 : 0; this.headPivot.position.y = 1.08 + fl + sink - this.sit * 0.12;
    this.headPivot.rotation.set(-this.lookCur.y * 0.12 + this.tired * 0.12, this.lookCur.x * 0.35, Math.sin(t * 0.9) * 0.03 + (this.stage >= 2 && this.stage <= 4 && Math.sin(t * 5.3) > 0.992 ? 0.18 : 0) + this.tired * Math.sin(t * 0.7) * 0.08);
    if (this.stage === 4) this.threads.children.forEach((th, i) => { th.scale.y = 0.3 + fl; th.position.y = 1.02 + (0.3 + fl) / 2; th.rotation.z = Math.sin(t * 2 + i) * 0.1; });
    if (this.stage === 5) { this.jelly.scale.set(1 + Math.sin(t * 3.1) * 0.04, 1 + Math.sin(t * 2.3 + 1) * 0.06, 1); }
    this.spin.position.x = this.shiver ? Math.sin(t * 70) * 0.03 * this.shiver : 0;
    if (this.stage >= 6) this.sponge.scale.set(1 + Math.sin(t * 1.9) * 0.04, 1 + Math.sin(t * 1.3) * 0.05 - this.sleep * 0.1, 1);
    if (this.halo) this.halo.position.y += Math.sin(t * 2) * 0.0008; if (this.antenna) this.antenna.rotation.y += dt * 2; if (this.wings) for (const w of this.wings) w.g.rotation.y = w.sd * (0.4 + Math.sin(t * (this.held ? 22 : 5)) * 0.35);
    for (let i = 0; i < 4; i++) { const d = this.dents[i]; const v = U.uImp.value[i], w = U.uImpD.value[i]; if (!d) { v.w = 0; continue; } d.t += dt; const a = d.a * Math.exp(-d.t * 5) * Math.cos(d.t * 22); v.set(d.p.x, d.p.y, d.p.z, a); w.set(d.dir.x, d.dir.y, d.dir.z, d.r); }
    this.dents = this.dents.filter((d) => d.t < 1.4);
    const tgt = { ...this.target }; if (this.react) { Object.assign(tgt, this.react); this.reactT -= dt; if (this.reactT <= 0) this.react = null; }
    for (const k in EXPR) e[k] = damp(e[k], tgt[k] ?? EXPR[k], 10, dt);
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = rand(2, 5) * (this.stage >= 5 ? 1.6 : 1); } this.blink = Math.max(0, this.blink - dt * (this.tired > 0.5 ? 3 : 7));
    this.faceMat.emissiveIntensity = 0.12 + this.faceGlow + (this.stage >= 5 ? 0.25 : 0);
    this.faceTimer -= dt; if (this.faceTimer <= 0) { this.faceTimer = 1 / 24; this.drawFace(); }
  }

  // ---------- Visage : toujours de grands yeux brillants ----------
  drawFace() {
    const g = this.fg, W = this.faceCanvas.width, H = this.faceCanvas.height, e = this.e, t = this.t, n = this.stage; g.clearRect(0, 0, W, H);
    const cx = W / 2, ey = H * 0.47, ex = W * 0.165, ew = W * 0.092, eh = H * 0.155 * (1 + (e.eyeOpen - 1) * 0.4);
    const iris = ramp(IRIS, n - 1); const lx = this.lookCur.x * ew * 0.35, ly = -this.lookCur.y * eh * 0.2; const wob = n === 5 ? Math.sin(t * 3) * 4 : 0;
    if (e.blush > 0.02) for (const s of [-1, 1]) { const gx = cx + s * W * 0.27, gy = H * 0.66; const gr = g.createRadialGradient(gx, gy, 0, gx, gy, W * 0.08); gr.addColorStop(0, `rgba(255,120,160,${0.6 * e.blush})`); gr.addColorStop(1, 'rgba(255,120,160,0)'); g.fillStyle = gr; g.fillRect(gx - W * 0.1, gy - W * 0.1, W * 0.2, W * 0.2); }
    if (this.faceFeat?.taches) { g.fillStyle = 'rgba(255,240,160,0.9)'; for (const [x, y, r] of [[-0.3, 0.6, 7], [-0.25, 0.66, 5], [0.3, 0.6, 7], [0.25, 0.66, 5], [-0.08, 0.28, 5], [0.1, 0.26, 4]]) { g.beginPath(); g.arc(cx + x * W, y * H, r, 0, TAU); g.fill(); } }
    if (this.tired > 0.05) for (const s of [-1, 1]) { g.fillStyle = `rgba(150,110,190,${0.45 * this.tired})`; g.beginPath(); g.ellipse(cx + s * ex, ey + eh * 1.05, ew * 0.95, eh * 0.28, 0, 0, Math.PI); g.fill(); }
    const sleeping = this.sleep > 0.5; const open = sleeping ? 0 : clamp(e.eyeOpen * (1 - this.blink) * (1 - this.tired * 0.3), 0, 1.3);
    for (const s of [-1, 1]) { const big = s < 0 ? 1 + this.asym * 0.22 : 1 - this.asym * 0.05; this.eye(g, cx + s * ex, ey + (s < 0 ? wob : -wob), ew * big, eh * big, open, s, iris, lx, ly); }
    if (this.faceFeat?.oeil) this.eye(g, cx, H * 0.2, ew * 0.55, eh * 0.5, sleeping ? 0 : clamp(Math.sin(t * 0.7) * 3 + 1.5, 0.05, 1), 1, iris, lx * 0.5, ly);
    if (Math.abs(e.brow) > 0.05) { g.strokeStyle = `rgba(60,30,70,${clamp(Math.abs(e.brow)) * 0.8})`; g.lineWidth = 8; g.lineCap = 'round'; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * ex, ey - eh - 26); g.rotate(-e.brow * 0.4 * s); g.beginPath(); g.moveTo(-ew * 0.6, 0); g.quadraticCurveTo(0, -10, ew * 0.6, 0); g.stroke(); g.restore(); } }
    this.mouth(g, cx + lx * 0.3, H * 0.69);
    if (e.tears > 0.05) for (const s of [-1, 1]) { g.fillStyle = `rgba(150,210,255,${0.85 * e.tears})`; const tx = cx + s * (ex - ew * 0.3), ty = ey + eh * 0.7; g.beginPath(); g.moveTo(tx - 8, ty); g.quadraticCurveTo(tx + 14 * s, ty + 50, tx, ty + 80 * e.tears); g.lineTo(tx + 8, ty); g.fill(); }
    if (e.sweat > 0.05) { g.fillStyle = `rgba(170,220,255,${e.sweat})`; const sx = cx + W * 0.36, sy = H * 0.25 + (t * 40) % 40; g.beginPath(); g.moveTo(sx, sy - 22); g.quadraticCurveTo(sx + 16, sy + 4, sx, sy + 10); g.quadraticCurveTo(sx - 16, sy + 4, sx, sy - 22); g.fill(); }
    if (n === 3 || n === 4) { g.strokeStyle = `rgba(255,190,240,${0.6 + 0.3 * Math.sin(t * 2)})`; g.shadowColor = '#ffb0f0'; g.shadowBlur = 12; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); [[0.86, 0.18], [0.81, 0.33], [0.86, 0.46]].forEach(([a, b], i) => (i ? g.lineTo(a * W, b * H) : g.moveTo(a * W, b * H))); g.stroke(); g.shadowBlur = 0; }
    this.faceTex.needsUpdate = true;
  }
  eye(g, x, y, ew, eh, open, side, iris, lx, ly) {
    const e = this.e; const n = this.stage;
    if ((e.happy > 0.5 && open > 0.08) || open < 0.08) { g.strokeStyle = '#2b1d3a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); if (e.happy > 0.5 && open >= 0.08) { g.moveTo(x - ew, y + 12); g.quadraticCurveTo(x, y - eh * 0.9, x + ew, y + 12); } else { g.moveTo(x - ew * 0.9, y); g.quadraticCurveTo(x, y + eh * 0.5, x + ew * 0.9, y); } g.stroke(); return; }
    const oh = eh * Math.min(open, 1.25);
    g.save(); g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.clip();
    g.fillStyle = '#fffafc'; g.fillRect(x - ew, y - oh, ew * 2, oh * 2);
    const ir = ew * 0.86; const ig = g.createLinearGradient(0, y - ir * 1.1, 0, y + ir * 1.1); ig.addColorStop(0, '#1d1230'); ig.addColorStop(0.55, `rgb(${iris[0] | 0},${iris[1] | 0},${iris[2] | 0})`); ig.addColorStop(1, n >= 5 ? '#ffd6f8' : '#bfe6ff');
    g.fillStyle = ig; g.beginPath(); g.ellipse(x + lx, y + ly, ir, ir * 1.15, 0, 0, TAU); g.fill();
    const pr = ir * 0.5 * e.pupil; g.fillStyle = '#0b0512'; g.beginPath(); g.ellipse(x + lx, y + ly, pr, pr * 1.12, 0, 0, TAU); g.fill();
    if (n >= 4) { g.strokeStyle = `rgba(255,200,250,${0.55 + 0.3 * Math.sin(this.t * 3)})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x + lx, y + ly, ir * 0.7, ir * 0.8, 0, 0, TAU); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.97)'; g.beginPath(); g.ellipse(x - ew * 0.32 + lx * 0.3, y - eh * 0.36, ew * 0.3, ew * 0.34, -0.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + ew * 0.3 + lx * 0.3, y + eh * 0.34, ew * 0.13, 0, TAU); g.fill();
    if (n >= 3) { g.fillStyle = 'rgba(255,240,170,0.95)'; const sx = x + ew * 0.05 + lx * 0.4, sy = y - eh * 0.05; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 3 : 9; g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); } g.fill(); }
    const sad = e.brow < 0 ? -e.brow : 0, angry = e.brow > 0 ? e.brow : 0; const squint = e.squint + angry * 0.3;
    if (squint > 0.02 || sad > 0.02 || open < 0.98) { g.fillStyle = this.furCss(); const lidY = y - oh + oh * 2 * clamp(1 - open, 0, 1) + oh * 0.5 * squint; const tilt = side * (sad * oh * 0.5 - angry * oh * 0.45);
      g.beginPath(); g.moveTo(x - ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, lidY + tilt); g.lineTo(x - ew * 1.2, lidY - tilt); g.closePath(); g.fill(); }
    g.restore();
    g.strokeStyle = 'rgba(43,29,58,0.7)'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.stroke();
    if (n <= 2) { g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + side * ew * 0.86, y - oh * 0.5); g.lineTo(x + side * ew * 1.18, y - oh * 0.78); g.stroke(); }
  }
  mouth(g, x, y) {
    const e = this.e; const n = this.stage; const small = n >= 5 ? 0.6 : 1; const open = clamp(e.mouth); const w = (26 + Math.max(0, e.smile) * 12) * small; const cv = e.smile * 20 * small;
    g.strokeStyle = '#3a2038'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
    if (open < 0.08) {
      if (e.cat > 0.5 && e.smile > 0.1) { g.beginPath(); g.moveTo(x - w, y - 4); g.quadraticCurveTo(x - w * 0.5, y + 16, x, y); g.quadraticCurveTo(x + w * 0.5, y + 16, x + w, y - 4); g.stroke(); }
      else { g.beginPath(); g.moveTo(x - w, y - cv * 0.3); g.quadraticCurveTo(x, y + cv, x + w, y - cv * 0.3); g.stroke(); }
      return;
    }
    const h = (40 + open * 30) * open * small; g.fillStyle = '#7a2a4e'; g.beginPath(); g.moveTo(x - w, y - cv * 0.25); g.quadraticCurveTo(x, y + cv * 0.4, x + w, y - cv * 0.25); g.quadraticCurveTo(x + w * 0.8, y + h, x, y + h + cv * 0.2); g.quadraticCurveTo(x - w * 0.8, y + h, x - w, y - cv * 0.25); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = '#ff8fae'; g.beginPath(); g.ellipse(x, y + h * 0.95, w * 0.6, h * 0.45, 0, 0, TAU); g.fill(); g.restore();
  }
  furCss() { const c = this.mats.fur.color.clone().convertLinearToSRGB(); return `rgb(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0})`; }
}
