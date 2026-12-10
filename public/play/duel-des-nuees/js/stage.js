// Rendu : moteur WebGL, lumières, caméra orthographique inclinée qui cadre le duel, tremblements.
import * as THREE from './three.js';
import { sharedUniforms } from './materials.js';
import { ARENA } from './config.js';
import { damp, clamp, rand, lerp } from './util.js';

const _UP = new THREE.Vector3(0, 1, 0), _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3();

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xe2d0f2, 70, 190);
    this.quality = 1;
    this.maxDpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = this.maxDpr;

    // Lumières : clé chaude, ciel lavande, contre-jour bleuté
    const hemi = new THREE.HemisphereLight(0xdcd8ff, 0x9a7aa8, 1.0);
    this.scene.add(hemi);
    this.hemi = hemi;
    const key = new THREE.DirectionalLight(0xfff0dc, 1.75);
    key.position.set(-7, 14, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = -11; sc.right = 11; sc.top = 9; sc.bottom = -9; sc.near = 1; sc.far = 40;
    key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
    this.scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0xb7c7ff, 0.9);
    rim.position.set(6, 6, -10);
    this.scene.add(rim);
    this.rim = rim;
    this.key = key;

    // Caméra
    this.cam = new THREE.OrthographicCamera(-10, 10, 6, -6, 0.1, 600);
    this.elev = (38 * Math.PI) / 180;
    this.azim = (-14 * Math.PI) / 180;
    this.target = new THREE.Vector3(0, 0, 0.4);
    this.viewH = 12.5;
    this.goal = { target: new THREE.Vector3(0, 0, 0.4), viewH: 12.5 };
    this.trauma = 0; this.shakeT = 0;
    this.focus = null; this.focusT = 0; this.focusZoom = 0;
    this.mode = 'fight';
    this.orbit = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  setQuality(q) {
    this.quality = q;
    this.dpr = q >= 1 ? this.maxDpr : q >= 0.75 ? Math.min(this.maxDpr, 1.5) : 1;
    this.renderer.shadowMap.enabled = q >= 0.75;
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
    sharedUniforms.uResolution.value.set(w * this.dpr, h * this.dpr);
    sharedUniforms.uPixelRatio.value = this.dpr;
    this.w = w; this.h = h;
  }

  /** Vecteur direction caméra (depuis la cible). */
  dir() {
    const az = this.azim + this.orbit;
    return new THREE.Vector3(Math.sin(az) * Math.cos(this.elev), Math.sin(this.elev), Math.cos(az) * Math.cos(this.elev));
  }

  shake(a, d) { a *= this.shakeMul == null ? 1 : this.shakeMul; this.trauma = Math.min(1.2, this.trauma + a); this.shakeT = Math.max(this.shakeT, d); }

  focusOn(f, dur, zoom = 0.28) { this.focus = f; this.focusT = dur; this.focusZoom = zoom; }

  /** Cadrage du combat : toute l'arène reste lisible, on se rapproche quand les combattants sont proches. */
  frameFight(fighters) {
    // Repère de la caméra (droite / haut à l'écran)
    const d = this.dir();
    const fw = _f.copy(d).negate();
    const r = _r.crossVectors(fw, _UP).normalize();
    const u = _u.crossVectors(r, fw);
    const vis = fighters.filter((f) => f.visible);
    let mx = 0, mz = 0;
    for (const f of vis) { mx += f.rig.root.position.x; mz += f.rig.root.position.z; }
    if (vis.length) { mx /= vis.length; mz /= vis.length; }
    const c = _c.set(clamp(mx * 0.08, -0.5, 0.5), 0, clamp(mz * 0.06, -0.3, 0.3));
    let left = 0, right = 0, top = 0, bottom = 0;
    const acc = (x, y, z) => {
      _p.set(x - c.x, y - c.y, z - c.z);
      const px = _p.dot(r), py = _p.dot(u);
      left = Math.min(left, px); right = Math.max(right, px); bottom = Math.min(bottom, py); top = Math.max(top, py);
    };
    // Contour de l'arène (coins arrondis), du dessous de la dalle jusqu'à hauteur des têtes
    const hw = ARENA.hw, hd = ARENA.hd, rr = ARENA.r, k = rr * (1 - Math.SQRT1_2);
    const pts = [[hw, 0], [-hw, 0], [0, hd], [0, -hd], [hw - k, hd - k], [-hw + k, hd - k], [hw - k, -hd + k], [-hw + k, -hd + k]];
    for (const [x, z] of pts) { acc(x, -0.45, z); acc(x, 2.1, z); }
    const base = { left, right, top, bottom };
    // Combattants éjectés : on élargit (dans une limite raisonnable)
    for (const f of vis) {
      const p = f.rig.root.position;
      acc(p.x, Math.max(-4, p.y) - 0.3, p.z); acc(p.x, p.y + 2.6, p.z);
    }
    const lim = 3.5;
    left = Math.max(left, base.left - lim); right = Math.min(right, base.right + lim);
    top = Math.min(top, base.top + lim); bottom = Math.max(bottom, base.bottom - lim);
    const m = 0.35;
    const hudF = clamp(this.hudPx == null ? 0.1 : (this.hudPx / this.h) * 0.55, 0, 0.2), topF = 0.02;
    const halfW = Math.max(-left, right) + m;
    const H = Math.max((top - bottom + 2 * m) / (1 - hudF - topF), (2 * halfW) / this.aspect);
    // Le contenu est centré dans la zone libre au-dessus de l'interface
    const shift = (top + bottom) / 2 - ((hudF - topF) * H) / 2;
    const sx = (left + right) / 2;
    this.goal.target.copy(c).addScaledVector(u, shift).addScaledVector(r, sx * 0.5);
    this.goal.viewH = clamp(H, 7, 22);
  }

  update(dt) {
    let tx = this.goal.target.x, tz = this.goal.target.z, ty = this.goal.target.y, vh = this.goal.viewH;
    if (this.focus && this.focusT > 0) {
      this.focusT -= dt;
      const p = this.focus.rig.root.position;
      const k = 0.55;
      tx = lerp(tx, p.x, k); tz = lerp(tz, p.z, k); ty = lerp(ty, Math.max(-2, p.y * 0.5), k);
      vh = vh * (1 - this.focusZoom);
      if (this.focusT <= 0) this.focus = null;
    }
    const k = this.mode === 'fight' ? 3.2 : 2.2;
    this.target.x = damp(this.target.x, tx, k, dt);
    this.target.y = damp(this.target.y, ty, k, dt);
    this.target.z = damp(this.target.z, tz, k, dt);
    this.viewH = damp(this.viewH, vh, k * 0.8, dt);
    const d = this.dir();
    this.cam.position.copy(this.target).addScaledVector(d, 60);
    this.cam.lookAt(this.target);
    // Tremblement (traumatisme quadratique, bruit lisse)
    if (this.shakeT > 0 || this.trauma > 0) {
      this.shakeT -= dt;
      this.trauma = Math.max(0, this.trauma - dt * 2.2);
      const s = this.trauma * this.trauma * 0.35;
      const t = performance.now() / 1000;
      const ox = (Math.sin(t * 61) + Math.sin(t * 37) * 0.5) * s, oy = (Math.sin(t * 53 + 1) + Math.sin(t * 29) * 0.5) * s;
      this.cam.translateX(ox); this.cam.translateY(oy);
      this.cam.rotation.z += Math.sin(t * 41) * s * 0.02;
    }
    const hh = this.viewH / 2, hw = hh * this.aspect;
    this.cam.left = -hw; this.cam.right = hw; this.cam.top = hh; this.cam.bottom = -hh;
    this.cam.updateProjectionMatrix();
    // L'ombre suit la zone utile
    this.key.position.set(this.target.x - 7, 14, this.target.z + 9);
    this.key.target.position.copy(this.target);
  }

  pxPerUnit() { return (this.h * this.dpr) / this.viewH; }

  render() { this.renderer.render(this.scene, this.cam); }

  /** Projette un point monde en pixels écran (CSS). */
  project(v, out) {
    const p = v.clone().project(this.cam);
    out.x = (p.x * 0.5 + 0.5) * this.w;
    out.y = (-p.y * 0.5 + 0.5) * this.h;
    return out;
  }
}
