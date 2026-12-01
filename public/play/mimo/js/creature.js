// Mimo : peluche 3D kawaii, toujours la même (jaune crème, grands yeux, joues roses). Ce qui évolue, c'est son
// attitude : posture (oreilles, tête, dos), regard, expressions, démarche. Physique 2D : bosses élastiques au point
// d'impact, squash & stretch, oreilles et queue à ressorts. Le visage est peint dans un canvas, redessiné seulement
// quand il change (économie de batterie sur iPhone).
import { THREE } from './engine.js';
import { TAU, clamp, damp, rand, hex, Spring } from './util.js';

const C = { fur: '#ffe6a8', belly: '#fff4dc', inner: '#ff9ec4', iris: [91, 75, 214] };
const toC = (h) => new THREE.Color(h); // (Three convertit déjà les couleurs hexadécimales)
export const EXPR = { eyeOpen: 1, happy: 0, pupil: 1, smile: 0.45, mouth: 0, brow: 0, blush: 0.6, tears: 0, sweat: 0, cat: 1, squint: 0 };

const U = { uImp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) }, uImpD: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0.5)) } };
function dentable(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform vec4 uImp[4]; uniform vec4 uImpD[4];\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp0 = modelMatrix * vec4(transformed, 1.0); vec3 off = vec3(0.0);
      for (int i = 0; i < 4; i++) { float d = distance(wp0.xyz, uImp[i].xyz); off += uImpD[i].xyz * uImp[i].w * exp(-d * d / (uImpD[i].w * uImpD[i].w)); }
      transformed += (inverse(modelMatrix) * vec4(off, 0.0)).xyz;`);
  };
  mat.customProgramCacheKey = () => 'dent'; return mat;
}
const MOBILE = /iPhone|iPad|Android/i.test(navigator.userAgent);
function furMat(color) { return dentable(MOBILE ? new THREE.MeshStandardMaterial({ color, roughness: 0.9 }) : new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new THREE.Color(1, 0.95, 0.92) })); }
function canvas(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

export class Creature {
  /** opts.foam : la version « mannequin en mousse » du punching-ball (mousse mate, couleurs plus pâles, couture). */
  constructor(scene, opts = {}) {
    this.root = new THREE.Group(); scene.add(this.root); this.foam = !!opts.foam;
    const foamM = (c) => dentable(new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
    this.mats = this.foam ? { fur: foamM(toC('#fff0c4')), belly: foamM(toC('#ffffff')), inner: foamM(toC('#ffb3cf')) } : { fur: furMat(toC(C.fur)), belly: furMat(toC(C.belly)), inner: dentable(new THREE.MeshStandardMaterial({ color: toC(C.inner), roughness: 0.7 })) };
    this.e = { ...EXPR }; this.target = { ...EXPR }; this.react = null; this.reactT = 0;
    this.squash = new Spring(0, 220, 10); this.impSq = new Spring(0, 260, 9); this.impAng = 0; this.earL = new Spring(0, 70, 5); this.earR = new Spring(0, 70, 5); this.tailS = new Spring(0, 40, 4);
    this.size = 0.85; this.sizeT = 0.85; this.facing = 0; this.walk = 0; this.breath = 0; this.wag = 0; this.blinkT = 2; this.blink = 0; this.arm = 0; this.cover = 0; this.shiver = 0; this.held = false;
    this.lookAt = new THREE.Vector2(); this.lookCur = new THREE.Vector2(); this.vPrev = new THREE.Vector2(); this.dents = []; this.t = 0;
    this.sleep = 0; this.sleepT = 0; this.sit = 0; this.sitT = 0; this.tired = 0; this.droop = 0; this.droopT = 0; this.cheer = 0; this.throwArm = 0;
    this.build();
    this.faceCanvas = document.createElement('canvas'); this.faceCanvas.width = 512; this.faceCanvas.height = 358; this.fg = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceMat.map = this.faceTex; this.faceMat.emissiveMap = this.faceTex; this.faceTimer = 0; this.faceKey = '';
  }
  build() {
    const m = this.mats;
    this.stretchA = new THREE.Group(); this.root.add(this.stretchA); this.stretchS = new THREE.Group(); this.stretchA.add(this.stretchS); this.stretchB = new THREE.Group(); this.stretchS.add(this.stretchB);
    this.roll = new THREE.Group(); this.stretchB.add(this.roll); this.scaleG = new THREE.Group(); this.roll.add(this.scaleG);
    const M = this.full = new THREE.Group(); M.position.y = -1.05; this.scaleG.add(M); this.pivot = new THREE.Group(); M.add(this.pivot); this.spin = new THREE.Group(); this.pivot.add(this.spin);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 36, 24), m.fur); body.scale.set(1, 0.92, 0.9); body.position.y = 0.6; body.castShadow = true; this.spin.add(body); this.body = body;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18), m.belly); belly.scale.set(0.82, 0.78, 0.5); belly.position.set(0, 0.55, 0.32); this.spin.add(belly);
    this.headPivot = new THREE.Group(); this.headPivot.position.y = 1.08; this.spin.add(this.headPivot);
    const hg = new THREE.SphereGeometry(1, 56, 40); const p = hg.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const cheek = Math.exp(-((y + 0.25) ** 2) / 0.08) * 0.08; x *= 1 + cheek; z *= 1 + cheek * 0.5; if (y < -0.5) y = -0.5 + (y + 0.5) * 0.7; p.setXYZ(i, x, y, z); }
    hg.computeVertexNormals(); const head = new THREE.Mesh(hg, m.fur); head.scale.set(1.12, 0.94, 0.98); head.position.y = 0.62; head.castShadow = true; this.headPivot.add(head); this.head = head;
    const fw = 1.95, th0 = 0.78, thL = 1.32; const fgeo = new THREE.SphereGeometry(1.004, 64, 40, Math.PI / 2 - fw / 2, fw, th0, thL); const fp = fgeo.attributes.position;
    for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i); const r = Math.hypot(x, y, z); const nx = x / r, ny = y / r, nz = z / r; const cheek = Math.exp(-((ny + 0.25) ** 2) / 0.08) * 0.08; let Y = ny * 1.004; if (Y < -0.5) Y = -0.5 + (Y + 0.5) * 0.7; fp.setXYZ(i, nx * 1.004 * (1 + cheek), Y, nz * 1.004 * (1 + cheek * 0.5)); }
    fgeo.computeVertexNormals();
    this.faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    this.faceMesh = new THREE.Mesh(fgeo, this.faceMat); this.faceMesh.renderOrder = 2; head.add(this.faceMesh);
    const tuft = new THREE.Group(); head.add(tuft); tuft.position.set(0, 0.95, 0.05);
    for (const [a, s] of [[-0.35, 0.8], [0, 1], [0.38, 0.75]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 0.34 * s, 10), m.fur); c.position.set(a * 0.25, 0.1 * s, 0); c.rotation.z = -a * 1.2; c.rotation.x = -0.2; tuft.add(c); }
    for (const sd of [-1, 1]) { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m.fur); ch.position.set(sd * 1.0, -0.28, 0.3); ch.scale.set(0.8, 0.7, 0.8); head.add(ch); }
    const ruff = new THREE.Group(); this.spin.add(ruff); ruff.position.y = 1.0;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), i % 2 ? m.fur : m.belly); b.position.set(Math.sin(a) * 0.5, -0.02 + Math.cos(a * 2) * 0.02, Math.cos(a) * 0.45); ruff.add(b); }
    this.ears = []; for (const sd of [-1, 1]) { const ep = new THREE.Group(); ep.position.set(sd * 0.62, 1.38, -0.05); this.headPivot.add(ep); const e = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), m.fur); e.scale.set(0.85, 1.25, 0.42); e.position.y = 0.26; e.castShadow = true; ep.add(e); const inn = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), m.inner); inn.scale.set(0.75, 1.15, 0.3); inn.position.set(0, 0.25, 0.08); ep.add(inn); ep.rotation.z = -sd * 0.35; this.ears.push({ g: ep, sd }); }
    this.arms = []; for (const sd of [-1, 1]) { const ap = new THREE.Group(); ap.position.set(sd * 0.52, 0.78, 0.12); this.spin.add(ap); const a = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), m.fur); a.scale.set(0.85, 1.35, 0.9); a.position.y = -0.18; a.castShadow = true; ap.add(a); const paw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), m.inner); paw.position.set(0, -0.36, 0.1); paw.scale.set(1, 0.6, 0.6); ap.add(paw); this.arms.push({ g: ap, sd }); }
    this.feet = []; for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), m.belly); f.scale.set(1, 0.55, 1.3); f.position.set(sd * 0.3, 0.08, 0.15); f.castShadow = true; this.spin.add(f); this.feet.push({ m: f, sd }); }
    this.tail = { root: new THREE.Group(), segs: [] }; this.tail.root.position.set(0, 0.42, -0.5); this.spin.add(this.tail.root); this.tail.root.rotation.x = -0.9; let parent = this.tail.root;
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0.16 : 0, i ? -0.06 : 0); parent.add(g); const s = new THREE.Mesh(new THREE.SphereGeometry(0.13 - i * 0.008, 12, 8), m.fur); s.position.y = 0.08; g.add(s); this.tail.segs.push(g); parent = g; }
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), m.inner); tip.position.y = 0.2; parent.add(tip);
    if (this.foam) { const seam = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.012, 6, 48), new THREE.MeshStandardMaterial({ color: 0xff9fc4, roughness: 1 })); seam.rotation.x = Math.PI / 2; seam.position.y = 0.6; seam.scale.set(1, 0.9, 1); this.spin.add(seam); }
    this.shadowM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: canvas(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(60,20,70,0.4)'); gr.addColorStop(1, 'rgba(60,20,70,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false }));
    this.shadowM.rotation.x = -Math.PI / 2; this.shadowM.renderOrder = 1;
  }
  radius() { return 1.05 * this.size; }
  kick(a) { this.squash.kick(a); }
  express(e, sec = 1.4) { this.react = { ...e }; this.reactT = sec; }
  impact(px, py, pz, nx, ny, power) {
    const p = clamp(power / 20, 0.05, 1.4); this.impAng = Math.atan2(ny, nx) - Math.PI / 2; this.impSq.kick(9 * p);
    const L = Math.hypot(nx, ny) || 1; this.dents.push({ p: new THREE.Vector3(px, py, pz), dir: new THREE.Vector3(nx / L, ny / L, -0.4).normalize().multiplyScalar(0.5), a: p * 0.6 * this.size, t: 0, r: 0.45 + p * 0.2 });
    if (this.dents.length > 4) this.dents.shift(); this.earL.kick(5 * p); this.earR.kick(-5 * p); this.tailS.kick(4 * p);
  }
  headWorld() { const r = this.radius(); return new THREE.Vector3(this.root.position.x, this.root.position.y + r * (1.55 - this.sleep * 0.8 - this.droop * 0.1), this.root.position.z + 0.3); }

  update(dt, t, b, z = 0) {
    this.t = t; const e = this.e;
    this.size = damp(this.size, this.sizeT, 6, dt); this.scaleG.scale.setScalar(this.size);
    if (b) {
      this.root.position.set(b.x, b.y, z); this.roll.rotation.z = b.angle; this.held = b.held;
      const sp = Math.hypot(b.vx, b.vy); const flying = !b.ground || b.held; const s = flying ? clamp(sp / 40, 0, 0.22) : 0; const ang = Math.atan2(b.vy, b.vx) - Math.PI / 2;
      this.impSq.step(dt); const si = this.impSq.v * 0.045; this.squash.step(dt); const sq = this.squash.v * 0.05;
      const useImp = Math.abs(si) > Math.abs(s); const A = useImp ? this.impAng : ang; const k = useImp ? -si : s;
      this.stretchA.rotation.z = A; this.stretchB.rotation.z = -A; this.stretchS.scale.set(1 - k * 0.55 + sq * 0.5, 1 + k - sq, 1 - k * 0.55 + sq * 0.5);
      const ax = (b.vx - this.vPrev.x) / Math.max(dt, 1e-3), ay = (b.vy - this.vPrev.y) / Math.max(dt, 1e-3); this.vPrev.set(b.vx, b.vy);
      const sw = clamp(-ax * 0.004, -0.6, 0.6) + clamp(-ay * 0.002, -0.4, 0.4); this.earL.t = -sw + (b.held ? 0.5 : 0); this.earR.t = sw - (b.held ? 0.5 : 0);
      if (b.ground && !b.held && Math.abs(b.vx) > 0.3) { this.walk += dt * Math.abs(b.vx) * 5; this.facing = damp(this.facing, Math.sign(b.vx) * 0.6, 8, dt); } else this.facing = damp(this.facing, 0, 4, dt);
      this.shadowM.position.set(b.x, 0.015, z); const hgt = Math.max(0, b.y - this.radius()); const k2 = clamp(1 - hgt * 0.12, 0.25, 1); this.shadowM.scale.setScalar(this.radius() * 1.3 * k2 + 0.01); this.shadowM.material.opacity = k2;
    }
    this.earL.step(dt); this.earR.step(dt); this.wag += dt * (3 + 5 * (1 - this.droop)) * (1 - this.sleep); this.tailS.t = Math.sin(this.wag) * 0.35 * (1 - this.droop * 0.7); this.tailS.step(dt); this.breath += dt * 2.2 * (1 - this.sleep * 0.5);
    this.sleep = damp(this.sleep, this.sleepT, 3, dt); this.sit = damp(this.sit, this.sitT, 5, dt); this.droop = damp(this.droop, this.droopT, 1.5, dt); this.cheer = Math.max(0, this.cheer - dt); this.throwArm = Math.max(0, this.throwArm - dt * 2.5);
    // Posture : oreilles tombantes et tête basse quand il a peur ou qu'il est fatigué
    const low = Math.max(this.droop, this.tired * 0.6);
    for (const er of this.ears) { const s = er.sd < 0 ? this.earL.v : this.earR.v; er.g.rotation.z = -er.sd * (0.35 + low * 0.9) + s; er.g.rotation.x = low * 0.4; }
    this.tail.segs.forEach((g, i) => { g.rotation.z = (this.tailS.v + Math.sin(this.wag * 0.5 + i * 0.7) * 0.08) * (0.6 + i * 0.25); });
    this.spin.rotation.y = this.facing; const br = Math.sin(this.breath) * (0.02 + this.sleep * 0.03);
    this.pivot.scale.set(1 - br * 0.5 + this.sit * 0.06, 1 + br - this.sit * 0.12 - low * 0.04, 1 - br * 0.5); this.pivot.rotation.z = -this.sleep * 1.25; this.pivot.position.set(-this.sleep * 0.85, 0, 0); this.pivot.rotation.x = low * 0.12;
    const cheering = this.cheer > 0 ? 1 : 0; this.arm = damp(this.arm, this.react?.arm ?? (this.held || cheering ? 1 : 0), 8, dt); this.cover = damp(this.cover, this.react?.cover ?? this.sleep * 0.6, 8, dt);
    for (const a of this.arms) { const thr = a.sd > 0 ? Math.sin(this.throwArm * Math.PI) * 2.6 : 0; a.g.rotation.z = a.sd * (0.15 + this.arm * 2.3 + thr) + (this.held || cheering ? Math.sin(t * 16 + a.sd) * 0.25 : 0); a.g.rotation.x = -this.cover * 2.1 + Math.sin(this.walk + (a.sd > 0 ? 0 : Math.PI)) * 0.4 * (this.walk ? 1 : 0); }
    for (const f of this.feet) { f.m.position.y = 0.08 + (this.held ? Math.sin(t * 14 + f.sd) * 0.08 : Math.max(0, Math.sin(this.walk + (f.sd > 0 ? Math.PI : 0))) * 0.1); f.m.position.z = 0.15 + this.sit * 0.25; }
    this.lookCur.x = damp(this.lookCur.x, this.lookAt.x, 6, dt); this.lookCur.y = damp(this.lookCur.y, this.lookAt.y - low * 0.4, 6, dt);
    this.headPivot.position.y = 1.08 - this.sit * 0.12 - low * 0.06; this.headPivot.rotation.set(-this.lookCur.y * 0.12 + low * 0.18, this.lookCur.x * 0.35, Math.sin(t * 0.9) * 0.03 + this.tired * Math.sin(t * 0.7) * 0.08);
    this.spin.position.x = this.shiver ? Math.sin(t * 60) * 0.025 * this.shiver : 0;
    for (let i = 0; i < 4; i++) { const d = this.dents[i]; const v = U.uImp.value[i], w = U.uImpD.value[i]; if (!d) { v.w = 0; continue; } d.t += dt; const a = d.a * Math.exp(-d.t * 5) * Math.cos(d.t * 22); v.set(d.p.x, d.p.y, d.p.z, a); w.set(d.dir.x, d.dir.y, d.dir.z, d.r); }
    this.dents = this.dents.filter((d) => d.t < 1.4);
    const tgt = { ...this.target }; if (this.react) { Object.assign(tgt, this.react); this.reactT -= dt; if (this.reactT <= 0) this.react = null; }
    for (const k in EXPR) e[k] = damp(e[k], tgt[k] ?? EXPR[k], 10, dt);
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = rand(2, 5); } this.blink = Math.max(0, this.blink - dt * (this.tired > 0.5 ? 3 : 7));
    this.faceTimer -= dt; if (this.faceTimer <= 0) { this.faceTimer = 1 / 20; this.drawFace(); }
  }

  // ---------- Visage ----------
  drawFace() {
    const e = this.e; const q = (v) => Math.round(v * 20); const key = [q(e.eyeOpen * (1 - this.blink)), q(e.happy), q(e.pupil), q(e.smile), q(e.mouth), q(e.brow), q(e.blush), q(e.tears), q(e.sweat), q(e.squint), q(this.lookCur.x), q(this.lookCur.y), q(this.tired), this.sleep > 0.5 ? 1 : 0, e.sweat > 0.05 ? Math.round(this.t * 6) : 0].join(',');
    if (key === this.faceKey) return; this.faceKey = key;
    const g = this.fg, W = this.faceCanvas.width, H = this.faceCanvas.height, t = this.t; g.clearRect(0, 0, W, H);
    const cx = W / 2, ey = H * 0.47, ex = W * 0.165, ew = W * 0.092, eh = H * 0.155 * (1 + (e.eyeOpen - 1) * 0.4); const lx = this.lookCur.x * ew * 0.35, ly = -this.lookCur.y * eh * 0.2;
    if (e.blush > 0.02) for (const s of [-1, 1]) { const gx = cx + s * W * 0.27, gy = H * 0.66; const gr = g.createRadialGradient(gx, gy, 0, gx, gy, W * 0.08); gr.addColorStop(0, `rgba(255,120,160,${0.6 * e.blush})`); gr.addColorStop(1, 'rgba(255,120,160,0)'); g.fillStyle = gr; g.fillRect(gx - W * 0.1, gy - W * 0.1, W * 0.2, W * 0.2); }
    if (this.tired > 0.05) for (const s of [-1, 1]) { g.fillStyle = `rgba(150,120,170,${0.35 * this.tired})`; g.beginPath(); g.ellipse(cx + s * ex, ey + eh * 1.05, ew * 0.95, eh * 0.26, 0, 0, Math.PI); g.fill(); }
    const open = this.sleep > 0.5 ? 0 : clamp(e.eyeOpen * (1 - this.blink) * (1 - this.tired * 0.3), 0, 1.3);
    for (const s of [-1, 1]) this.eye(g, cx + s * ex, ey, ew, eh, open, s, lx, ly);
    if (Math.abs(e.brow) > 0.05) { g.strokeStyle = `rgba(60,30,70,${clamp(Math.abs(e.brow)) * 0.8})`; g.lineWidth = 7; g.lineCap = 'round'; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * ex, ey - eh - 22); g.rotate(-e.brow * 0.4 * s); g.beginPath(); g.moveTo(-ew * 0.6, 0); g.quadraticCurveTo(0, -8, ew * 0.6, 0); g.stroke(); g.restore(); } }
    this.mouth(g, cx + lx * 0.3, H * 0.69);
    if (e.tears > 0.05) for (const s of [-1, 1]) { g.fillStyle = `rgba(150,210,255,${0.85 * e.tears})`; const tx = cx + s * (ex - ew * 0.3), ty = ey + eh * 0.7; g.beginPath(); g.moveTo(tx - 7, ty); g.quadraticCurveTo(tx + 12 * s, ty + 40, tx, ty + 64 * e.tears); g.lineTo(tx + 7, ty); g.fill(); }
    if (e.sweat > 0.05) { g.fillStyle = `rgba(170,220,255,${e.sweat})`; const sx = cx + W * 0.36, sy = H * 0.25 + (t * 40) % 40; g.beginPath(); g.moveTo(sx, sy - 18); g.quadraticCurveTo(sx + 13, sy + 3, sx, sy + 8); g.quadraticCurveTo(sx - 13, sy + 3, sx, sy - 18); g.fill(); }
    this.faceTex.needsUpdate = true;
  }
  eye(g, x, y, ew, eh, open, side, lx, ly) {
    const e = this.e;
    if ((e.happy > 0.5 && open > 0.08) || open < 0.08) { g.strokeStyle = '#2b1d3a'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); if (e.happy > 0.5 && open >= 0.08) { g.moveTo(x - ew, y + 10); g.quadraticCurveTo(x, y - eh * 0.9, x + ew, y + 10); } else { g.moveTo(x - ew * 0.9, y); g.quadraticCurveTo(x, y + eh * 0.5, x + ew * 0.9, y); } g.stroke(); return; }
    const oh = eh * Math.min(open, 1.25);
    g.save(); g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.clip();
    g.fillStyle = '#fffafc'; g.fillRect(x - ew, y - oh, ew * 2, oh * 2);
    const ir = ew * 0.86; const ig = g.createLinearGradient(0, y - ir * 1.1, 0, y + ir * 1.1); ig.addColorStop(0, '#1d1230'); ig.addColorStop(0.55, `rgb(${C.iris.join(',')})`); ig.addColorStop(1, '#bfe6ff');
    g.fillStyle = ig; g.beginPath(); g.ellipse(x + lx, y + ly, ir, ir * 1.15, 0, 0, TAU); g.fill();
    const pr = ir * 0.5 * e.pupil; g.fillStyle = '#0b0512'; g.beginPath(); g.ellipse(x + lx, y + ly, pr, pr * 1.12, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.97)'; g.beginPath(); g.ellipse(x - ew * 0.32 + lx * 0.3, y - eh * 0.36, ew * 0.3, ew * 0.34, -0.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + ew * 0.3 + lx * 0.3, y + eh * 0.34, ew * 0.13, 0, TAU); g.fill();
    const sad = e.brow < 0 ? -e.brow : 0, angry = e.brow > 0 ? e.brow : 0; const squint = e.squint + angry * 0.3;
    if (squint > 0.02 || sad > 0.02 || open < 0.98) { g.fillStyle = this.foam ? '#fff0c4' : C.fur; const lidY = y - oh + oh * 2 * clamp(1 - open, 0, 1) + oh * 0.5 * squint; const tilt = side * (sad * oh * 0.5 - angry * oh * 0.45);
      g.beginPath(); g.moveTo(x - ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, lidY + tilt); g.lineTo(x - ew * 1.2, lidY - tilt); g.closePath(); g.fill(); }
    g.restore();
    g.strokeStyle = 'rgba(43,29,58,0.7)'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.stroke();
    g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + side * ew * 0.86, y - oh * 0.5); g.lineTo(x + side * ew * 1.18, y - oh * 0.78); g.stroke();
  }
  mouth(g, x, y) {
    const e = this.e; const open = clamp(e.mouth); const w = 22 + Math.max(0, e.smile) * 10; const cv = e.smile * 17;
    g.strokeStyle = '#3a2038'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
    if (open < 0.08) {
      if (e.cat > 0.5 && e.smile > 0.1) { g.beginPath(); g.moveTo(x - w, y - 3); g.quadraticCurveTo(x - w * 0.5, y + 13, x, y); g.quadraticCurveTo(x + w * 0.5, y + 13, x + w, y - 3); g.stroke(); }
      else { g.beginPath(); g.moveTo(x - w, y - cv * 0.3); g.quadraticCurveTo(x, y + cv, x + w, y - cv * 0.3); g.stroke(); }
      return;
    }
    const h = (32 + open * 24) * open; g.fillStyle = '#7a2a4e'; g.beginPath(); g.moveTo(x - w, y - cv * 0.25); g.quadraticCurveTo(x, y + cv * 0.4, x + w, y - cv * 0.25); g.quadraticCurveTo(x + w * 0.8, y + h, x, y + h + cv * 0.2); g.quadraticCurveTo(x - w * 0.8, y + h, x - w, y - cv * 0.25); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = '#ff8fae'; g.beginPath(); g.ellipse(x, y + h * 0.95, w * 0.6, h * 0.45, 0, 0, TAU); g.fill(); g.restore();
  }
}
