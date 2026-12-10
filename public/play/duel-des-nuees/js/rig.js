// Squelette articulé procédural : articulations, pièces modelées, contours, ressorts secondaires, visage.
import * as THREE from './three.js';
import { outlineMat, toon, makeFx } from './materials.js';
import { Spring, damp, clamp } from './util.js';

export class Rig {
  constructor({ outline = 0x2a2140, outlineWidth = 2.1 } = {}) {
    this.root = new THREE.Group();      // position + orientation du combattant
    this.body = new THREE.Group();      // squash & stretch (pivot aux pieds)
    this.root.add(this.body);
    this.joints = {};
    this.rest = {};
    this.restPos = {};
    this.cur = {};
    this.secondaries = [];
    this.meshes = [];
    this.outlineColor = outline;
    this.outlineWidth = outlineWidth;
    this.fx = makeFx();
    this.mats = new Map();
    this.squash = new Spring(260, 15, 0);
    this.lean = { x: 0, z: 0 };
    this.face = null;
    this.trail = null;          // {a, b} : repères pour la traînée d'arme
    this.markers = {};
    this.time = Math.random() * 10;
    this.hipsY = 0;
    this.spinX = 0; this.spinZ = 0; this.spinY = 0;
  }

  /** Matériau toon partagé par couleur pour ce personnage (flash commun). */
  mat(color, opts = {}) {
    const key = color + JSON.stringify(opts, (k, v) => (v && v.isTexture ? v.uuid : v));
    if (!this.mats.has(key)) this.mats.set(key, toon(color, { ...opts, fx: this.fx }));
    return this.mats.get(key);
  }

  joint(name, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const j = new THREE.Group();
    j.name = name;
    j.position.set(x, y, z);
    j.rotation.set(rx, ry, rz);
    const p = typeof parent === 'string' ? this.joints[parent] : parent || this.body;
    p.add(j);
    this.joints[name] = j;
    this.rest[name] = [rx, ry, rz];
    this.restPos[name] = [x, y, z];
    this.cur[name] = [0, 0, 0];
    return j;
  }

  /**
   * Ajoute une pièce modelée à une articulation.
   * o: { p:[x,y,z], r:[x,y,z], s:[x,y,z]|number, outline:bool|color, shadow:bool, ow: width }
   */
  part(parent, geo, material, o = {}) {
    const mesh = new THREE.Mesh(geo, material);
    if (o.p) mesh.position.set(...o.p);
    if (o.r) mesh.rotation.set(...o.r);
    if (o.s != null) Array.isArray(o.s) ? mesh.scale.set(...o.s) : mesh.scale.setScalar(o.s);
    mesh.castShadow = o.shadow !== false;
    mesh.receiveShadow = false;
    const p = typeof parent === 'string' ? this.joints[parent] : parent;
    p.add(mesh);
    if (o.outline !== false) {
      const om = new THREE.Mesh(geo, outlineMat(typeof o.outline === 'number' ? o.outline : this.outlineColor, o.ow || this.outlineWidth));
      om.castShadow = false;
      om.raycast = () => {};
      mesh.add(om);
    }
    this.meshes.push(mesh);
    return mesh;
  }

  marker(name, parent, x, y, z) {
    const m = new THREE.Object3D();
    m.position.set(x, y, z);
    (typeof parent === 'string' ? this.joints[parent] : parent).add(m);
    this.markers[name] = m;
    return m;
  }

  /**
   * Chaîne secondaire (cheveux, cape, jupe...) animée par ressorts.
   * names: articulations de la chaîne, gain: réaction à l'accélération, wind: souffle ambiant.
   */
  chain(names, { gain = 0.05, stiff = 90, damping = 9, wind = 0.05, axis = 1, side = 0, maxAngle = 1.1, gravity = 0, dir = 0 } = {}) {
    const segs = names.map((n, i) => ({
      name: n,
      sx: new Spring(stiff * Math.pow(0.82, i), damping * Math.pow(0.9, i)),
      sz: new Spring(stiff * Math.pow(0.82, i), damping * Math.pow(0.9, i)),
    }));
    const c = { segs, gain, wind, axis, side, maxAngle, gravity, cd: Math.cos(dir), sd: Math.sin(dir) };
    this.secondaries.push(c);
    return c;
  }

  /**
   * Applique une pose (offsets par articulation) avec un lissage dont la vitesse dépend de l'action.
   * pose: { joint: [x,y,z], hy: décalage du bassin }
   */
  applyPose(pose, sharp, dt) {
    for (const name in this.joints) {
      const tgt = pose[name];
      const c = this.cur[name];
      const k = sharp;
      if (tgt) {
        c[0] = damp(c[0], tgt[0] || 0, k, dt);
        c[1] = damp(c[1], tgt[1] || 0, k, dt);
        c[2] = damp(c[2], tgt[2] || 0, k, dt);
      } else {
        c[0] = damp(c[0], 0, k, dt);
        c[1] = damp(c[1], 0, k, dt);
        c[2] = damp(c[2], 0, k, dt);
      }
    }
    this.hipsY = damp(this.hipsY, pose.hy || 0, sharp, dt);
  }

  /** Met à jour les ressorts secondaires. acc: accélération locale {x, z}, yawRate. */
  updateSecondary(dt, acc, yawRate, t) {
    for (const c of this.secondaries) {
      let px = 0, pz = 0;
      const az = acc.z * c.cd + acc.x * c.sd, ax = acc.x * c.cd - acc.z * c.sd;
      c.segs.forEach((s, i) => {
        const wind = Math.sin(t * 2.1 + i * 0.8 + c.side * 1.7) * c.wind + Math.sin(t * 3.3 + i * 1.3) * c.wind * 0.4;
        const tx = clamp(az * c.gain * c.axis + px * 0.55 + wind + c.gravity, -c.maxAngle, c.maxAngle);
        const tz = clamp(-ax * c.gain + yawRate * c.gain * 0.35 + pz * 0.55 + wind * 0.4 * c.side, -c.maxAngle, c.maxAngle);
        s.sx.target = tx; s.sz.target = tz;
        s.sx.step(dt); s.sz.step(dt);
        px = s.sx.x; pz = s.sz.x;
      });
    }
  }

  /** Écrit les rotations finales dans le graphe de scène. */
  commit() {
    for (const name in this.joints) {
      const j = this.joints[name], r = this.rest[name], c = this.cur[name];
      j.rotation.set(r[0] + c[0], r[1] + c[1], r[2] + c[2]);
    }
    for (const c of this.secondaries) {
      for (const s of c.segs) {
        const j = this.joints[s.name];
        j.rotation.x += s.sx.x;
        j.rotation.z += s.sz.x;
      }
    }
    if (this.joints.hips) this.joints.hips.position.y = this.restPos.hips[1] + this.hipsY;
    const sq = clamp(this.squash.x, -0.45, 0.6);
    const sy = 1 + sq, sxz = 1 / Math.sqrt(Math.max(sy, 0.3));
    this.body.scale.set(sxz, sy, sxz);
    this.body.rotation.set(this.spinX, this.spinY, this.spinZ);
  }

  setVisible(v) { this.root.visible = v; }
}

/**
 * Visage peint sur une calotte sphérique devant la tête (yeux expressifs, bouche, sourcils).
 * painter(g, w, h, expr) dessine une expression.
 */
export class Face {
  constructor(headMesh, radius, painter, { phiLen = 2.0, thetaStart = 0.95, thetaLen = 1.35, size = 256, yaw = 0 } = {}) {
    this.painter = painter;
    this.size = size;
    this.textures = new Map();
    const geo = new THREE.SphereGeometry(radius * 1.004, 32, 20, Math.PI / 2 - phiLen / 2 + yaw, phiLen, thetaStart, thetaLen);
    this.mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.renderOrder = 2;
    headMesh.add(this.mesh);
    this.expr = 'neutral';
    this.hold = 0;
    this.blinkT = 2 + Math.random() * 3;
    this.blinking = 0;
    this.look = 0;
    this.set('neutral');
  }
  tex(expr) {
    if (!this.textures.has(expr)) {
      const c = document.createElement('canvas');
      c.width = c.height = this.size;
      const g = c.getContext('2d');
      this.painter(g, this.size, this.size, expr);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      this.textures.set(expr, t);
    }
    return this.textures.get(expr);
  }
  set(expr, hold = 0) {
    if (hold) this.hold = hold;
    this.expr = expr;
  }
  /** Prépare toutes les expressions à l'avance (évite les saccades en combat). */
  warm(list) { list.forEach((e) => this.tex(e)); }
  update(dt, base) {
    if (this.hold > 0) this.hold -= dt; else this.expr = base;
    this.blinkT -= dt;
    if (this.blinkT <= 0) { this.blinking = 0.13; this.blinkT = 1.8 + Math.random() * 3.6; }
    let e = this.expr;
    if (this.blinking > 0) {
      this.blinking -= dt;
      if (e === 'neutral' || e === 'focus' || e === 'happy' || e === 'smug') e = 'blink';
    }
    const t = this.tex(e);
    if (this.mat.map !== t) { const first = !this.mat.map; this.mat.map = t; if (first) this.mat.needsUpdate = true; }
  }
}
