// La créature 3D : pelage doux (sheen), visage peint en direct sur une calotte (expressions très riches),
// oreilles et queue à ressorts, squash & stretch, transformations persistantes.
import { THREE } from './engine.js';
import { TAU, clamp, lerp, damp, rand, noise, hex, mix, ramp, Spring } from './util.js';

const C = (h) => new THREE.Color(h);
// Couleurs du pelage par palier (Innocence → Néant).
const FUR = ['#ffe6a8', '#f3c9e8', '#c7b6ee', '#9d8fe0', '#7a5bc4', '#4a3690', '#30245e'].map(hex);
const BELLY = ['#fff4dc', '#fdeef7', '#ece4ff', '#d4cbf4', '#b49be0', '#7a62b8', '#4f3c8a'].map(hex);
const INNER = ['#ff9ec4', '#ff9fd8', '#c98cf0', '#b06ae0', '#e0479a', '#ff2d8c', '#ff3da8'].map(hex);
const IRIS = ['#5b4bd6', '#5a54c8', '#4e5aa8', '#3d4f8c', '#d23c6c', '#ff3d8b', '#ffe14d'].map(hex);
const toC = (a) => new THREE.Color(a[0] / 255, a[1] / 255, a[2] / 255).convertSRGBToLinear();

export const EXPR = { eyeOpen: 1, happy: 0, pupil: 1, smile: 0.45, mouth: 0, brow: 0, blush: 0.6, tears: 0, sweat: 0, cat: 1, squint: 0, look: 0 };

function furMat(color) { return new THREE.MeshPhysicalMaterial({ color, roughness: 0.85, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new THREE.Color(1, 0.95, 0.92), emissive: 0x000000 }); }

export class Creature {
  constructor(scene) {
    this.root = new THREE.Group(); scene.add(this.root);
    this.mats = { fur: furMat(0xffd89c), belly: furMat(0xfff4dc), inner: new THREE.MeshStandardMaterial({ color: 0xff9ec4, roughness: 0.7 }), dark: new THREE.MeshStandardMaterial({ color: 0x3a2a4a, roughness: 0.5 }), limb: new THREE.MeshStandardMaterial({ color: 0x2a1a44, roughness: 0.6 }) };
    this.e = { ...EXPR }; this.target = { ...EXPR }; this.react = null; this.reactT = 0;
    this.squash = new Spring(0, 220, 10); this.earL = new Spring(0, 70, 5); this.earR = new Spring(0, 70, 5); this.tailS = new Spring(0, 40, 4); this.tilt = new Spring(0, 90, 8);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.y = 0; this.vy = 0; this.grounded = true; this.facing = 0; this.spinY = 0; this.float = 0; this.scale = 1; this.alpha = 1;
    this.lookAt = new THREE.Vector2(0, 0); this.lookCur = new THREE.Vector2(); this.blinkT = 2; this.blink = 0; this.breath = 0; this.wag = 0; this.walk = 0; this.armUp = 0; this.armWave = 0; this.cover = 0; this.shiver = 0; this.slump = 0;
    this.horror = 0; this.horrorBoost = 0; this.approach = 0; this.stare = 0; this.tiltSnap = 0; this.twitch = 0; this.twitchD = 0; this.twitchT = 2; this.stretch = 0; this.jaw = 0; this.faceGlow = 0; this.baseEmis = 0.12; this.hh = 0;
    this.lv = 0; this.hue = 0; this.features = new Set(); this.grow = {}; this.cracks = 0; this.sigil = 0; this.glow = 0; this.glowColor = new THREE.Color(1, 0.9, 0.6);
    this.build();
    this.faceCanvas = document.createElement('canvas'); this.faceCanvas.width = 640; this.faceCanvas.height = 448; this.fg = this.faceCanvas.getContext('2d');
    this.faceTex = new THREE.CanvasTexture(this.faceCanvas); this.faceTex.colorSpace = THREE.SRGBColorSpace; this.faceTex.anisotropy = 4; this.faceMesh.material.map = this.faceTex; this.faceMesh.material.emissiveMap = this.faceTex;
    this.faceTimer = 0; this.t = 0;
  }

  build() {
    const m = this.mats; const R = this.root;
    this.pivot = new THREE.Group(); R.add(this.pivot); // squash depuis les pieds
    this.spin = new THREE.Group(); this.pivot.add(this.spin);
    // Corps
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 40, 28), m.fur); body.scale.set(1, 0.92, 0.9); body.position.y = 0.6; body.castShadow = true; this.spin.add(body); this.body = body;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), m.belly); belly.scale.set(0.82, 0.78, 0.5); belly.position.set(0, 0.55, 0.32); this.spin.add(belly);
    // Tête (déformée : joues rebondies, bas plus plat)
    this.headPivot = new THREE.Group(); this.headPivot.position.y = 1.08; this.spin.add(this.headPivot);
    const hg = new THREE.SphereGeometry(1, 64, 48); const p = hg.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const cheek = Math.exp(-((y + 0.25) ** 2) / 0.08) * 0.08; x *= 1 + cheek; z *= 1 + cheek * 0.5; if (y < -0.5) y = -0.5 + (y + 0.5) * 0.7; p.setXYZ(i, x, y, z); }
    hg.computeVertexNormals(); const head = new THREE.Mesh(hg, m.fur); head.scale.set(1.12, 0.94, 0.98); head.position.y = 0.62; head.castShadow = true; this.headPivot.add(head); this.head = head;
    // Visage peint (calotte ajustée sur la tête)
    const fw = 1.95, th0 = 0.78, thL = 1.32;
    const fgeo = new THREE.SphereGeometry(1.004, 72, 48, Math.PI / 2 - fw / 2, fw, th0, thL); const fp = fgeo.attributes.position;
    for (let i = 0; i < fp.count; i++) { let x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i); const r = Math.hypot(x, y, z); const nx = x / r, ny = y / r, nz = z / r; const cheek = Math.exp(-((ny + 0.25) ** 2) / 0.08) * 0.08; let X = nx * 1.004 * (1 + cheek), Y = ny * 1.004, Z = nz * 1.004 * (1 + cheek * 0.5); if (Y < -0.5) Y = -0.5 + (Y + 0.5) * 0.7; fp.setXYZ(i, X, Y, Z); }
    fgeo.computeVertexNormals();
    this.faceMesh = new THREE.Mesh(fgeo, new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.35, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
    this.faceMesh.renderOrder = 2; head.add(this.faceMesh);
    // Touffe de poils
    this.tuft = new THREE.Group(); head.add(this.tuft); this.tuft.position.set(0, 0.95, 0.05);
    for (const [a, s] of [[-0.35, 0.8], [0, 1], [0.38, 0.75]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.09 * s, 0.34 * s, 12), m.fur); c.position.set(a * 0.25, 0.1 * s, 0); c.rotation.z = -a * 1.2; c.rotation.x = -0.2; this.tuft.add(c); }
    // Joues et collerette de fourrure (volume doux)
    for (const sd of [-1, 1]) { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), m.fur); ch.position.set(sd * 1.0, -0.28, 0.3); ch.scale.set(0.8, 0.7, 0.8); head.add(ch); }
    this.ruff = new THREE.Group(); this.spin.add(this.ruff); this.ruff.position.y = 1.0;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; const b = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), i % 2 ? m.fur : m.belly); b.position.set(Math.sin(a) * 0.5, -0.02 + Math.cos(a * 2) * 0.02, Math.cos(a) * 0.45); this.ruff.add(b); }
    // Oreilles (petites, arrondies, à ressort)
    this.ears = [];
    for (const sd of [-1, 1]) {
      const ep = new THREE.Group(); ep.position.set(sd * 0.62, 1.38, -0.05); this.headPivot.add(ep);
      const eg = new THREE.SphereGeometry(0.3, 24, 18); const e = new THREE.Mesh(eg, m.fur); e.scale.set(0.85, 1.25, 0.42); e.position.y = 0.26; e.castShadow = true; ep.add(e);
      const inn = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), m.inner); inn.scale.set(0.75, 1.15, 0.3); inn.position.set(0, 0.25, 0.08); ep.add(inn);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), m.inner); tip.position.set(0, 0.6, -0.01); tip.scale.set(0.9, 0.7, 0.5); ep.add(tip);
      ep.rotation.z = -sd * 0.35; this.ears.push({ g: ep, sd });
    }
    // Bras et pieds
    this.arms = [];
    for (const sd of [-1, 1]) { const ap = new THREE.Group(); ap.position.set(sd * 0.52, 0.78, 0.12); this.spin.add(ap); const a = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), m.fur); a.scale.set(0.85, 1.35, 0.9); a.position.y = -0.18; a.castShadow = true; ap.add(a); const paw = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), m.inner); paw.position.set(0, -0.36, 0.1); paw.scale.set(1, 0.6, 0.6); ap.add(paw); this.arms.push({ g: ap, sd }); }
    this.feet = [];
    for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), m.belly); f.scale.set(1, 0.55, 1.3); f.position.set(sd * 0.3, 0.08, 0.15); f.castShadow = true; this.spin.add(f); this.feet.push({ m: f, sd }); }
    // Queue en chaîne (mouvement secondaire)
    this.tails = [this.makeTail(1)];
    // Cou qui s'allonge (palier 4+) et quatre bras supplémentaires (palier 5+)
    this.neck = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 1, 18), m.fur); this.neck.castShadow = true; this.neck.visible = false; this.spin.add(this.neck);
    this.limbs = [];
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1; const g = new THREE.Group(); g.position.set(side * 0.5, 0.95 - (i >> 1) * 0.3, -0.12 - (i >> 1) * 0.15); g.visible = false; this.spin.add(g); const segs = []; let parent = g;
      for (let j = 0; j < 3; j++) { const sg = new THREE.Group(); sg.position.y = j ? -0.52 : 0; parent.add(sg); const lm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08 - j * 0.017, 0.46, 6, 10), m.limb); lm.position.y = -0.25; lm.castShadow = true; sg.add(lm); segs.push(sg); parent = sg; }
      this.limbs.push({ g, segs, side, phase: i * 1.7 });
    }
    // Ombre de contact douce (disque)
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sg = sc.getContext('2d'); const gr = sg.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(40,10,50,0.42)'); gr.addColorStop(1, 'rgba(40,10,50,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.012; this.root.add(this.blob);
    // Halo (aura) derrière lui
    const hc = document.createElement('canvas'); hc.width = hc.height = 128; const hg2 = hc.getContext('2d'); const g2 = hg2.createRadialGradient(64, 64, 0, 64, 64, 64); g2.addColorStop(0, 'rgba(255,255,255,0.9)'); g2.addColorStop(0.4, 'rgba(255,255,255,0.3)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); hg2.fillStyle = g2; hg2.fillRect(0, 0, 128, 128);
    this.aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(hc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); this.aura.scale.set(5, 5, 1); this.aura.position.y = 1.4; this.root.add(this.aura);
  }
  makeTail(n) {
    const m = this.mats; const t = { segs: [], root: new THREE.Group(), n }; t.root.position.set(0, 0.42, -0.5); this.spin.add(t.root); let parent = t.root;
    for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0.16 : 0, i ? -0.06 : 0); parent.add(g); const s = new THREE.Mesh(new THREE.SphereGeometry(0.13 - i * 0.008, 14, 10), m.fur); s.position.y = 0.08; g.add(s); t.segs.push(g); parent = g; }
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), m.inner); tip.position.y = 0.2; parent.add(tip); t.tip = tip;
    t.root.rotation.x = -0.9; return t;
  }

  // ---------- Transformations persistantes ----------
  setFeatures(list, animate) {
    for (const id of list) if (!this.features.has(id)) { this.features.add(id); this.grow[id] = animate ? 0 : 1; this.addFeature(id); }
  }
  addFeature(id) {
    const m = this.mats;
    if (id === 'cornes') { this.horns = new THREE.Group(); this.head.add(this.horns); const mat = new THREE.MeshPhysicalMaterial({ color: 0xf6eeff, roughness: 0.2, iridescence: 1, iridescenceIOR: 1.5, clearcoat: 1 });
      for (const sd of [-1, 1]) { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(sd * 0.05, 0.35, -0.05), new THREE.Vector3(sd * 0.3, 0.5, -0.2)); const geo = new THREE.TubeGeometry(curve, 16, 0.07, 10); const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { /* effilé */ } const h = new THREE.Mesh(geo, mat); h.position.set(sd * 0.32, 0.78, 0.15); h.castShadow = true; const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mat); cap.position.copy(curve.getPoint(1)); h.add(cap); this.horns.add(h); } }
    if (id === 'ailes') { this.wings = new THREE.Group(); this.wings.position.set(0, 1.25, -0.5); this.spin.add(this.wings); const tex = wingTexture(); const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.08, roughness: 0.9, emissive: 0x6a2a8a, emissiveIntensity: 0.25, emissiveMap: tex });
      for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), mat); w.geometry.translate(0.8, 0.1, 0); const g = new THREE.Group(); g.add(w); g.scale.set(sd * 1.35, 1.35, 1.35); g.position.x = sd * 0.25; this.wings.add(g); } }
    if (id === 'queues') { this.tails.push(this.makeTail(2)); this.tails[1].root.position.x = 0.16; this.tails[0].root.position.x = -0.16; this.tails.forEach((t) => (t.tip.material = new THREE.MeshStandardMaterial({ color: 0xfff1a8, emissive: 0xffd84d, emissiveIntensity: 0.9 }))); }
    if (id === 'malefice') { this.crown = new THREE.Group(); this.crown.position.y = 2.25; this.headPivot.add(this.crown); const mat = new THREE.MeshStandardMaterial({ color: 0x1a0e2a, emissive: 0xff2d8c, emissiveIntensity: 0.5, roughness: 0.3 });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; const c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.38, 6), mat); c.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); this.crown.add(c); } const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 8, 40), mat); ring.rotation.x = Math.PI / 2; ring.position.y = -0.15; this.crown.add(ring); }
  }

  // ---------- Actions de base ----------
  kick(a) { this.squash.kick(a); }
  jump(v = 1) { if (!this.grounded) return; this.vy = 6 * v; this.grounded = false; this.kick(-5 * v); this.earL.kick(4 * v); this.earR.kick(-4 * v); this.tailS.kick(4 * v); }
  express(e, sec = 1.4) { this.react = { ...e }; this.reactT = sec; }
  headWorld() { const k = this.root.scale.x; return new THREE.Vector3(this.root.position.x, this.root.position.y + (2.6 + this.stretch) * k, this.root.position.z + 0.25 * k); }
  hit(ray) { return ray.intersectObjects([this.head, this.body], false).length > 0; }

  /** Couleurs : palier (0..6) + teinte de potion. */
  setLook(lv, hue) {
    this.lv = lv; this.hue = hue;
    const sh = (c) => { const col = toC(c); if (hue) { const hsl = {}; col.getHSL(hsl); col.setHSL((hsl.h + hue / 360) % 1, Math.min(1, hsl.s * 1.05), hsl.l); } return col; };
    this.mats.fur.color.copy(sh(ramp(FUR, lv))); this.mats.belly.color.copy(sh(ramp(BELLY, lv))); this.mats.inner.color.copy(toC(ramp(INNER, lv)));
    this.mats.fur.sheenColor.setRGB(1, lerp(0.95, 0.4, lv / 6), lerp(0.92, 0.9, lv / 6));
    const em = clamp((lv - 4) / 2); this.mats.inner.emissive.copy(this.mats.inner.color).multiplyScalar(em * 0.6); this.mats.fur.emissive.setRGB(0.12, 0.02, 0.2).multiplyScalar(em); this.mats.belly.emissive.setRGB(0.1, 0.02, 0.16).multiplyScalar(em);
    this.baseEmis = 0.12 + clamp((lv - 3.5) / 2.5) * 0.6; this.mats.limb.color.copy(this.mats.fur.color).multiplyScalar(0.45);
  }

  update(dt, t, mood) {
    this.t = t; const e = this.e;
    // Physique verticale (sauts) et flottement
    if (!this.grounded) { this.vy -= 22 * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.grounded = true; const imp = clamp(-this.vy / 6, 0.2, 1.4); this.kick(7 * imp); this.earL.kick(-5 * imp); this.earR.kick(5 * imp); this.tailS.kick(-3 * imp); this.vy = 0; this.landed = imp; } }
    // Déplacement au sol
    this.pos.addScaledVector(this.vel, dt); const sp = Math.hypot(this.vel.x, this.vel.z); if (sp > 0.05) { this.walk += dt * sp * 6; this.facing = damp(this.facing, Math.atan2(this.vel.x, this.vel.z), 8, dt); } else this.facing = damp(this.facing, 0, 4, dt);
    this.root.position.set(this.pos.x, this.y + this.float, this.pos.z + this.approach * 4.8);
    this.root.rotation.y = this.facing * 0.85 + this.spinY; this.root.scale.setScalar(this.scale * (1 + this.approach * 0.32));
    // Respiration, squash, mouvement secondaire
    this.breath += dt * (2 + (mood?.fear ?? 0) * 3); this.wag += dt * (3 + (mood?.joy ?? 0.5) * 6);
    this.squash.step(dt); const sq = this.squash.v * 0.06; const br = Math.sin(this.breath) * 0.018;
    this.pivot.scale.set(1 + sq * 0.6 - br * 0.5, 1 - sq + br, 1 + sq * 0.6 - br * 0.5);
    const sw = (sp * 0.06) + this.tilt.vel * 0.02 + (this.grounded ? 0 : this.vy * 0.02);
    this.earL.t = -sw; this.earR.t = sw; this.earL.step(dt); this.earR.step(dt); this.tailS.t = Math.sin(this.wag) * 0.35; this.tailS.step(dt);
    const droop = (mood?.droop ?? 0) + (this.react?.droop ?? 0);
    for (const er of this.ears) { const s = er.sd < 0 ? this.earL.v : this.earR.v; er.g.rotation.z = -er.sd * (0.35 + droop * 0.9) + s; er.g.rotation.x = -droop * 0.3 + Math.sin(t * 1.7 + er.sd) * 0.03; }
    for (const tl of this.tails) { const k = tl.n === 2 ? -1 : 1; tl.segs.forEach((g, i) => { g.rotation.z = (this.tailS.v * k + Math.sin(this.wag * 0.5 + i * 0.7) * 0.08) * (0.6 + i * 0.25); g.rotation.x = 0.25 + Math.sin(t * 1.3 + i) * 0.05; }); }
    // Horreur progressive : cou, membres, tics
    const hz = clamp(this.horror + this.horrorBoost); this.stretch = damp(this.stretch, clamp((hz - 0.45) / 0.55) * 0.9, 3, dt);
    const nh = 0.25 + this.stretch; this.neck.visible = this.stretch > 0.04; this.neck.scale.set(1, nh, 1); this.neck.position.y = 1.02 + nh / 2;
    this.twitchT -= dt; if (hz > 0.3 && this.twitchT <= 0) { this.twitch = rand(-0.22, 0.22); this.twitchD = 0.07; this.twitchT = rand(1.2, 4.5) / (0.4 + hz); }
    if (this.twitchD > 0) this.twitchD -= dt; else this.twitch = 0;
    const lk = clamp((hz - 0.62) / 0.15);
    for (const l of this.limbs) { l.g.visible = lk > 0.01; if (!l.g.visible) continue; l.g.scale.setScalar(lk); l.g.rotation.z = l.side * (0.55 + Math.sin(t * 0.7 + l.phase) * 0.25); l.segs.forEach((sg, j) => { sg.rotation.z = Math.sin(t * 1.6 + l.phase + j * 0.9) * 0.4 * (j ? 1 : 0.5) + l.side * 0.35 * (j ? 1 : 0); sg.rotation.x = Math.sin(t * 1.1 + l.phase * 2 + j) * 0.35; }); }
    // Tête : suit le regard, se penche
    this.lookCur.x = damp(this.lookCur.x, this.lookAt.x, 6, dt); this.lookCur.y = damp(this.lookCur.y, this.lookAt.y, 6, dt);
    this.tilt.t = this.lookCur.x * 0.12; this.tilt.step(dt);
    this.headPivot.rotation.set(-this.lookCur.y * 0.12 + this.slump * 0.25, this.lookCur.x * 0.35, this.tilt.v + Math.sin(t * 0.9) * 0.03 + this.twitch + this.tiltSnap);
    this.headPivot.position.y = 1.08 + this.stretch - this.slump * 0.08 + Math.sin(this.breath) * 0.012;
    // Bras : balancier en marchant, levés (joie), cache-yeux (peur)
    const wl = sp > 0.05 ? Math.sin(this.walk) * 0.5 : 0; this.armUp = damp(this.armUp, this.react?.arm ?? 0, 8, dt); this.cover = damp(this.cover, this.react?.cover ?? 0, 8, dt);
    for (const a of this.arms) { const wave = this.armWave > 0 && a.sd > 0 ? Math.sin(t * 14) * 0.4 : 0; a.g.rotation.z = a.sd * (0.15 + this.armUp * 2.2) + wave * a.sd; a.g.rotation.x = -wl * a.sd - this.cover * 2.1; }
    for (const f of this.feet) f.m.position.y = 0.08 + (sp > 0.05 && this.grounded ? Math.max(0, Math.sin(this.walk + (f.sd > 0 ? Math.PI : 0))) * 0.12 : 0);
    this.spin.position.x = this.shiver ? Math.sin(t * 70) * 0.02 * this.shiver : 0;
    // Transformations qui poussent
    for (const id in this.grow) this.grow[id] = Math.min(1, this.grow[id] + dt * 0.7);
    if (this.horns) this.horns.scale.setScalar(easeG(this.grow.cornes ?? 1));
    if (this.wings) { const k = easeG(this.grow.ailes ?? 1); this.wings.scale.setScalar(k); const fl = Math.sin(t * 3.2) * 0.35 + 0.2; this.wings.children.forEach((w, i) => (w.rotation.y = (i ? 1 : -1) * (0.15 - fl * 0.6))); }
    if (this.crown) { this.crown.rotation.y += dt * 0.6; this.crown.position.y = 2.25 + Math.sin(t * 1.5) * 0.05; }
    // Ombre, aura
    this.blob.scale.setScalar(clamp(1 - (this.y + this.float) * 0.15, 0.4, 1) * 1.1); this.blob.position.y = 0.012 - (this.y + this.float);
    this.glow = Math.max(0, this.glow - dt * 0.6); this.aura.material.opacity = Math.min(1, this.glow * 0.9 + clamp((this.lv - 4.5) / 2) * 0.35); this.aura.material.color.copy(this.glowColor);
    // Expressions lissées
    const tgt = { ...this.target }; if (this.react) { Object.assign(tgt, this.react); this.reactT -= dt; if (this.reactT <= 0) this.react = null; }
    for (const k in EXPR) e[k] = damp(e[k], tgt[k] ?? EXPR[k], 10, dt);
    this.blinkT -= dt; if (this.blinkT <= 0 && (this.stare > 0 || hz > 0.85)) this.blinkT = 0.6; else if (this.blinkT <= 0) { this.blink = 1; this.blinkT = this.lv > 5.5 ? rand(7, 12) : rand(2, 5); if (Math.random() < 0.2) this.blinkT = 0.22; }
    this.blink = Math.max(0, this.blink - dt * 7);
    this.faceMesh.material.emissiveIntensity = this.baseEmis + this.faceGlow + hz * 0.25;
    this.faceTimer -= dt; if (this.faceTimer <= 0) { this.faceTimer = 1 / 30; this.drawFace(); }
  }

  // ---------- Visage (canvas → texture) ----------
  drawFace() {
    const g = this.fg, W = this.faceCanvas.width, H = this.faceCanvas.height, e = this.e, lv = this.lv, t = this.t; const hh = this.hh = clamp(this.horror + this.horrorBoost); g.clearRect(0, 0, W, H);
    const cx = W / 2, ey = H * 0.47, ex = W * 0.165, ew = W * 0.088 * (1 + hh * 0.18), eh = H * 0.15 * (1 + (e.eyeOpen - 1) * 0.4) * (1 + hh * 0.2);
    const iris = ramp(IRIS, lv); const lx = this.lookCur.x * ew * 0.35, ly = -this.lookCur.y * eh * 0.2;
    if (e.blush > 0.02) for (const s of [-1, 1]) { const gx = cx + s * W * 0.27, gy = H * 0.66; const gr = g.createRadialGradient(gx, gy, 0, gx, gy, W * 0.08); gr.addColorStop(0, `rgba(255,120,160,${0.6 * e.blush})`); gr.addColorStop(1, 'rgba(255,120,160,0)'); g.fillStyle = gr; g.fillRect(gx - W * 0.1, gy - W * 0.1, W * 0.2, W * 0.2); }
    const open = clamp(e.eyeOpen * (1 - this.blink), 0, 1.3);
    for (const s of [-1, 1]) this.eye(g, cx + s * ex, ey, ew, eh, open, s, iris, lx, ly, hh);
    if (hh > 0.5) { const k = clamp((hh - 0.5) / 0.2); [[0, -1], [1, 1]].forEach(([i, s]) => this.mini(g, cx + s * ex * 1.52, ey - eh * 1.85, ew * 0.52 * k, k, t + i * 2.1, lx)); if (hh > 0.8) [[2, -1], [3, 1]].forEach(([i, s]) => this.mini(g, cx + s * ex * 1.66, ey + eh * 1.55, ew * 0.42, 1, t + i * 1.7, lx)); }
    if (Math.abs(e.brow) > 0.05) { g.strokeStyle = `rgba(60,30,70,${clamp(Math.abs(e.brow))})`; g.lineWidth = 9; g.lineCap = 'round'; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * ex, ey - eh - 26); g.rotate(-e.brow * 0.45 * s); g.beginPath(); g.moveTo(-ew * 0.7, 0); g.quadraticCurveTo(0, -10, ew * 0.7, 0); g.stroke(); g.restore(); } }
    this.mouth(g, cx + lx * 0.3, H * 0.69, hh);
    if (e.tears > 0.05) for (const s of [-1, 1]) { g.fillStyle = `rgba(150,210,255,${0.85 * e.tears})`; const tx = cx + s * (ex - ew * 0.3), ty = ey + eh * 0.7; g.beginPath(); g.moveTo(tx - 8, ty); g.quadraticCurveTo(tx + 14 * s, ty + 50, tx, ty + 90 * e.tears); g.lineTo(tx + 8, ty); g.fill(); }
    if (e.sweat > 0.05) { g.fillStyle = `rgba(170,220,255,${e.sweat})`; const sx = cx + W * 0.36, sy = H * 0.25 + (t * 40) % 40; g.beginPath(); g.moveTo(sx, sy - 22); g.quadraticCurveTo(sx + 16, sy + 4, sx, sy + 10); g.quadraticCurveTo(sx - 16, sy + 4, sx, sy - 22); g.fill(); }
    // Larmes d'encre : de plus en plus longues
    if (hh > 0.45) { const ink = clamp((hh - 0.45) / 0.35); g.fillStyle = `rgba(10,4,16,${0.94 * ink})`; for (const s of [-1, 1]) { const x = cx + s * ex, y0 = ey + eh * 0.85; const L = Math.min(H - y0 - 26, (50 + ink * 150) * (0.88 + 0.12 * Math.sin(t * 0.9 + s))); g.beginPath(); g.moveTo(x - 9, y0); g.quadraticCurveTo(x - 14 + Math.sin(t * 1.7) * 4, y0 + L * 0.5, x, y0 + L); g.quadraticCurveTo(x + 14, y0 + L * 0.5, x + 9, y0); g.fill(); const dy = ((t * 70 + s * 60) % 120) / 120; g.beginPath(); g.ellipse(x, y0 + L * (0.4 + dy * 0.6), 7 * (1 - dy * 0.5), 10 * (1 - dy * 0.4), 0, 0, TAU); g.fill(); } }
    if (this.features.has('oeil')) { const k = easeG(this.grow.oeil ?? 1); const o = (Math.abs(Math.sin(t * 0.37)) > 0.995 ? 0.1 : 1) * k; const x = cx, y = H * 0.17; g.fillStyle = '#fff8fb'; g.beginPath(); g.ellipse(x, y, ew * 0.42, eh * 0.5 * o, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = 'rgba(60,30,70,0.6)'; g.stroke(); g.fillStyle = '#ffd23d'; g.beginPath(); g.ellipse(x + lx * 0.4, y, ew * 0.24, eh * 0.34 * o, 0, 0, TAU); g.fill(); g.fillStyle = '#12061a'; g.beginPath(); g.ellipse(x + lx * 0.4, y, ew * 0.07, eh * 0.26 * o, 0, 0, TAU); g.fill(); }
    if (this.sigil > 0) { const a = this.sigil * (0.6 + 0.4 * Math.sin(t * 3)); g.strokeStyle = `rgba(190,140,255,${a})`; g.shadowColor = '#c080ff'; g.shadowBlur = 20; g.lineWidth = 7; const x = cx, y = H * (this.features.has('oeil') ? 0.06 : 0.16); g.beginPath(); g.arc(x, y + 6, 26, Math.PI * 0.15, Math.PI * 1.85); g.stroke(); g.beginPath(); g.arc(x + 12, y + 2, 22, Math.PI * 0.3, Math.PI * 1.7); g.stroke(); g.shadowBlur = 0; }
    if (this.cracks > 0) { g.strokeStyle = `rgba(255,90,190,${0.55 + 0.3 * Math.sin(t * 2)})`; g.shadowColor = '#ff3da8'; g.shadowBlur = 14; g.lineWidth = 5; g.lineCap = 'round';
      const paths = [[[0.08, 0.1], [0.14, 0.3], [0.1, 0.45], [0.18, 0.62]], [[0.92, 0.2], [0.85, 0.36], [0.9, 0.5]], [[0.5, 0.95], [0.46, 0.85], [0.53, 0.78]], [[0.3, 0.02], [0.33, 0.14], [0.27, 0.22]]];
      for (const pts of paths.slice(0, Math.min(4, this.cracks))) { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a * W, b * H) : g.moveTo(a * W, b * H))); g.stroke(); } g.shadowBlur = 0; }
    // Image fantôme : le visage se dédouble par instants
    if (hh > 0.6 && noise(t * 3) > 0.5) { g.globalAlpha = 0.32; g.drawImage(this.faceCanvas, noise(t * 5) * 34, noise(t * 4) * 8); g.globalAlpha = 1; }
    this.faceTex.needsUpdate = true;
  }
  mini(g, x, y, r, k, ph, lx) { const o = clamp(Math.sin(ph * 0.8) * 4 + 1.5, 0.05, 1) * k; g.fillStyle = '#fff8fb'; g.beginPath(); g.ellipse(x, y, r * 1.3, r * 0.9 * o + 0.5, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,20,50,0.7)'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#0b0512'; g.beginPath(); g.ellipse(x + lx * 0.3, y, r * 0.58, r * 0.78 * o + 0.4, 0, 0, TAU); g.fill(); g.fillStyle = '#ff3d8b'; g.beginPath(); g.arc(x + lx * 0.3, y, r * 0.2, 0, TAU); g.fill(); }
  eye(g, x, y, ew, eh, open, side, iris, lx, ly, hh = 0) {
    const e = this.e; const bl = clamp((hh - 0.5) / 0.3);
    if ((e.happy > 0.5 && bl < 0.5) || open < 0.08) { g.strokeStyle = '#2b1d3a'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); if (e.happy > 0.5 && open >= 0.08) { g.moveTo(x - ew, y + 12); g.quadraticCurveTo(x, y - eh * 0.9, x + ew, y + 12); } else { g.moveTo(x - ew * 0.9, y); g.quadraticCurveTo(x, y + eh * 0.5, x + ew * 0.9, y); } g.stroke(); return; }
    const oh = eh * Math.min(open, 1.25);
    g.save(); g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.clip();
    const sc = mix([255, 250, 252], [8, 3, 14], bl); g.fillStyle = `rgb(${sc[0] | 0},${sc[1] | 0},${sc[2] | 0})`; g.fillRect(x - ew, y - oh, ew * 2, oh * 2);
    const ir = ew * (0.86 - bl * 0.34); const ig = g.createLinearGradient(0, y - ir * 1.1, 0, y + ir * 1.1); ig.addColorStop(0, '#1d1230'); ig.addColorStop(0.5, `rgb(${iris[0] | 0},${iris[1] | 0},${iris[2] | 0})`); ig.addColorStop(1, this.lv > 4.5 ? '#ffe9a0' : '#bfe6ff');
    g.fillStyle = ig; g.beginPath(); g.ellipse(x + lx, y + ly, ir, ir * 1.15, 0, 0, TAU); g.fill();
    const slit = clamp((this.lv - 3.8) * 0.6, 0, 0.82) * (1 - bl); const pr = ir * (0.5 + hh * 0.3 - bl * 0.38) * e.pupil; g.fillStyle = '#0b0512'; g.beginPath(); g.ellipse(x + lx, y + ly, pr * (1 - slit), pr * 1.12, 0, 0, TAU); g.fill();
    if (bl > 0.3) { g.strokeStyle = `rgba(255,61,150,${0.75 * bl})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x + lx, y + ly, ir * 0.95, ir * 1.1, 0, 0, TAU); g.stroke(); }
    if (this.lv < 5.6 && bl < 0.7) { g.fillStyle = 'rgba(255,255,255,0.97)'; g.beginPath(); g.ellipse(x - ew * 0.32 + lx * 0.3, y - eh * 0.36, ew * 0.3, ew * 0.34, -0.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + ew * 0.3 + lx * 0.3, y + eh * 0.34, ew * 0.13, 0, TAU); g.fill(); }
    else { g.fillStyle = 'rgba(255,245,160,0.95)'; g.beginPath(); g.arc(x + lx * 0.6 - ew * 0.12, y - eh * 0.25, ew * 0.07, 0, TAU); g.fill(); }
    const sad = e.brow < 0 ? -e.brow : 0, angry = e.brow > 0 ? e.brow : 0; const squint = e.squint + angry * 0.3;
    if (squint > 0.02 || sad > 0.02 || open < 0.98) { g.fillStyle = this.furCss(); const lidY = y - oh + oh * 2 * clamp(1 - open, 0, 1) + oh * 0.5 * squint; const tilt = side * (sad * oh * 0.55 - angry * oh * 0.5);
      g.beginPath(); g.moveTo(x - ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, lidY + tilt); g.lineTo(x - ew * 1.2, lidY - tilt); g.closePath(); g.fill(); }
    g.restore();
    g.strokeStyle = 'rgba(43,29,58,0.7)'; g.lineWidth = 5; g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.stroke();
    if (this.lv < 3) { g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + side * ew * 0.86, y - oh * 0.5); g.lineTo(x + side * ew * 1.18, y - oh * 0.78); g.stroke(); }
  }
  mouth(g, x, y, hh = 0) {
    const e = this.e; const grin = clamp((hh - 0.3) / 0.5); const open = clamp(e.mouth + grin * 0.55 + this.jaw); const w = 30 + Math.max(0, e.smile) * 12 + (e.smile > 1 ? (e.smile - 1) * 70 : 0) + grin * 95; const cv = e.smile * 22 + grin * 46;
    g.strokeStyle = '#3a2038'; g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
    if (open < 0.08) {
      if (e.cat > 0.5 && e.smile > 0.1) { g.beginPath(); g.moveTo(x - w, y - 4); g.quadraticCurveTo(x - w * 0.5, y + 16, x, y); g.quadraticCurveTo(x + w * 0.5, y + 16, x + w, y - 4); g.stroke(); }
      else { g.beginPath(); g.moveTo(x - w, y - cv * 0.3); g.quadraticCurveTo(x, y + cv, x + w, y - cv * 0.3); g.stroke(); }
    } else {
      const h = (52 + grin * 46 + this.jaw * 60) * open; g.fillStyle = grin > 0.3 ? '#16030f' : '#5a1f3e'; g.beginPath(); g.moveTo(x - w, y - cv * 0.25); g.quadraticCurveTo(x, y + cv * 0.4, x + w, y - cv * 0.25); g.quadraticCurveTo(x + w * 0.8, y + h, x, y + h + cv * 0.2); g.quadraticCurveTo(x - w * 0.8, y + h, x - w, y - cv * 0.25); g.closePath(); g.fill(); g.stroke();
      g.save(); g.clip(); g.fillStyle = this.lv > 4.5 ? '#8a1f4a' : '#ff8fae'; g.beginPath(); g.ellipse(x, y + h * 0.95, w * 0.6, h * 0.45, 0, 0, TAU); g.fill(); g.restore();
      if (grin > 0.15) { // rangées de petites dents pointues, haut et bas
        const n = 10; g.fillStyle = '#fffaf2'; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const px = (1 - u) * (1 - u) * (x - w) + 2 * (1 - u) * u * x + u * u * (x + w), py = (1 - u) * (1 - u) * (y - cv * 0.25) + 2 * (1 - u) * u * (y + cv * 0.4) + u * u * (y - cv * 0.25); const tw = (w * 2 / n) * 0.42, th = 12 + grin * 16; g.beginPath(); g.moveTo(px - tw, py); g.lineTo(px + tw, py); g.lineTo(px, py + th); g.fill(); if (open > 0.3) { const bx = x - w * 0.82 + u * w * 1.64, by = y + h * (0.78 + 0.2 * Math.sin(u * Math.PI)) ; g.beginPath(); g.moveTo(bx - tw, by); g.lineTo(bx + tw, by); g.lineTo(bx, by - th * 0.9); g.fill(); } }
      }
    }
    if (this.lv > 3.6 && grin <= 0.15) { g.fillStyle = '#fffaf5'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * w * 0.5 - 7, y - 1); g.lineTo(x + s * w * 0.5 + 7, y - 1); g.lineTo(x + s * w * 0.5, y + 18); g.closePath(); g.fill(); } }
  }
  furCss() { const c = this.mats.fur.color.clone().convertLinearToSRGB(); return `rgb(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0})`; }
}
const easeG = (k) => { const c1 = 1.70158, c3 = c1 + 1; return k >= 1 ? 1 : 1 + c3 * (k - 1) ** 3 + c1 * (k - 1) ** 2; };
function wingTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#e8d2ff'); gr.addColorStop(0.6, '#9a70d8'); gr.addColorStop(1, '#4a2a7a'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(10, 128); g.bezierCurveTo(60, 10, 230, 0, 246, 70); g.bezierCurveTo(250, 120, 170, 130, 130, 132); g.bezierCurveTo(200, 150, 220, 230, 150, 246); g.bezierCurveTo(90, 250, 40, 190, 10, 128); g.fill();
  g.fillStyle = '#ffd84d'; g.beginPath(); g.arc(175, 65, 26, 0, TAU); g.fill(); g.fillStyle = '#2a1040'; g.beginPath(); g.arc(178, 66, 13, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(172, 60, 4, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(30 + Math.random() * 200, 30 + Math.random() * 200, Math.random() * 3, 0, TAU); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
