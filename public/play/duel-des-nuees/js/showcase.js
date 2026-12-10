// Vitrine 3D : personnages sur socles (sélection), rotation à la souris ou au doigt, démonstration des pouvoirs,
// et portraits générés à partir des vrais modèles 3D.
import * as THREE from './three.js';
import { sharedUniforms, toon, outlineMat, canvasTexture } from './materials.js';
import { VFX } from './vfx.js';
import { World } from './world.js';
import { Fighter } from './fighter.js';
import { damp, dampAngle, clamp, TAU } from './util.js';
import * as G from './geo.js';

const camStub = { shake() {}, focusOn() {}, project() { return { x: 0, y: 0 }; } };
const none = () => ({ mx: 0, mz: 0, sx: 0, sy: 0, pressed: {}, held: {} });

function makeLights(scene) {
  scene.add(new THREE.HemisphereLight(0xe4ddff, 0x8f6f9f, 1.05));
  const key = new THREE.DirectionalLight(0xfff0dc, 1.8);
  key.position.set(-3, 6, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -2, near: 0.5, far: 20 });
  key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfd0ff, 1.2);
  rim.position.set(3, 4, -6);
  scene.add(rim);
  return key;
}

/** Estrade de présentation : grande dalle ronde peinte, liseré doré, sur un nuage. */
function dais() {
  const g = new THREE.Group();
  const top = canvasTexture(512, 512, (c) => {
    const r = c.createRadialGradient(256, 256, 20, 256, 256, 256);
    r.addColorStop(0, '#f7eee6'); r.addColorStop(0.7, '#e6d6d0'); r.addColorStop(1, '#cdb8bb');
    c.fillStyle = r; c.fillRect(0, 0, 512, 512);
    // Dalles concentriques
    c.strokeStyle = 'rgba(150,120,145,0.35)'; c.lineWidth = 3;
    for (const R of [90, 160, 225]) { c.beginPath(); c.arc(256, 256, R, 0, TAU); c.stroke(); }
    for (let ring = 0; ring < 3; ring++) {
      const R0 = [0, 90, 160][ring], R1 = [90, 160, 225][ring], n = [0, 12, 18][ring];
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + ring; c.beginPath(); c.moveTo(256 + Math.cos(a) * R0, 256 + Math.sin(a) * R0); c.lineTo(256 + Math.cos(a) * R1, 256 + Math.sin(a) * R1); c.stroke(); }
    }
    // Rosace centrale discrète
    c.fillStyle = 'rgba(255,246,230,0.55)';
    for (let i = 0; i < 8; i++) { c.save(); c.translate(256, 256); c.rotate((i / 8) * TAU); c.beginPath(); c.ellipse(0, -48, 12, 38, 0, 0, TAU); c.fill(); c.restore(); }
  });
  const body = new THREE.Mesh(G.cyl(4.2, 3.9, 0.5, 64), [toon(0xd8c6c4, { rim: 0.3 }), toon(0xffffff, { map: top, rim: 0.15 }), toon(0xb8a0a8)]);
  body.position.y = -0.25; body.receiveShadow = true;
  body.add(new THREE.Mesh(body.geometry, outlineMat(0x4a3656, 2.2)));
  const trim = new THREE.Mesh(G.torus(4.2, 0.06, 96, 8), toon(0xf2c46b, { rim: 0.8, emissive: 0x8a5a20, emissiveIntensity: 0.2 }));
  trim.rotation.x = Math.PI / 2; trim.position.y = -0.01;
  g.add(body, trim);
  // Nuages sous l'estrade
  const cm = toon(0xfdf6ff, { rim: 0.5 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU, b = new THREE.Mesh(G.sphere(16), cm);
    b.position.set(Math.cos(a) * 3.8, -0.75 + Math.sin(i * 3.1) * 0.12, Math.sin(a) * 3.8);
    b.scale.set(1.3, 0.7, 1.1).multiplyScalar(0.9 + (i % 3) * 0.2);
    g.add(b);
  }
  return g;
}

/** Emplacement d'un champion : anneau doré incrusté et halo à sa couleur. */
function pedestal(color) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(G.torus(1.0, 0.035, 48, 6), toon(0xf2c46b, { rim: 0.8, emissive: 0x8a5a20, emissiveIntensity: 0.25 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.0;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = 0.012;
  g.add(ring, glow);
  g.userData.glow = glow;
  return g;
}

export class Showcase {
  constructor(canvas, audio) {
    this.canvas = canvas;
    this.audio = audio;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    makeLights(this.scene);
    this.cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
    this.cam.position.set(0, 2.5, 10.2);
    this.look = new THREE.Vector3(0, 1.15, 0);
    this.vfx = new VFX(this.scene, this.cam);
    this.world = new World({ scene: this.scene, vfx: this.vfx, audio, camera: camStub });
    this.world.training.noCooldown = true;
    this.world.match.mode = 'showcase';
    this.slots = [null, null];
    this.peds = [pedestal(0x8fd8ff), pedestal(0xff9a6a)];
    this.homeX = [-1.45, 1.45];
    this.peds.forEach((p, i) => { p.position.x = this.homeX[i]; this.scene.add(p); });
    this.scene.add(dais());
    // Ombre de contact au sol
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.single = false;
    this.drag = null;
    this.t = 0;
    this.bindDrag();
  }

  bindDrag() {
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => {
      const r = c.getBoundingClientRect();
      const side = this.single ? 0 : (e.clientX - r.left < r.width / 2 ? 0 : 1);
      if (!this.slots[side]) return;
      this.drag = { id: e.pointerId, x: e.clientX, side };
      c.setPointerCapture(e.pointerId);
      c.classList.add('dragging');
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.drag || this.drag.id !== e.pointerId) return;
      const s = this.slots[this.drag.side];
      const dx = e.clientX - this.drag.x; this.drag.x = e.clientX;
      s.spin += dx * 0.012; s.spinV = dx * 0.012 * 60; s.lastDrag = this.t;
    });
    const up = (e) => { if (this.drag && this.drag.id === e.pointerId) { this.drag = null; c.classList.remove('dragging'); } };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(10, r.width), h = Math.max(10, r.height);
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
  }

  /** Place (ou remplace) le personnage d'un socle. */
  set(side, def, skin) {
    const cur = this.slots[side];
    if (cur && cur.def === def && cur.skin === skin) return;
    if (cur) this.remove(side);
    const f = new Fighter(this.world, def, { slot: side, skin });
    f.opp = null;
    const baseYaw = this.single ? 0.25 : side === 0 ? 0.45 : -0.45;
    f.place(this.homeX[side], 0, baseYaw);
    this.world.fighters.push(f);
    this.slots[side] = { f, def, skin, baseYaw, spin: cur && cur.def === def ? cur.spin : 0, spinV: 0, lastDrag: -10, demo: null, inp: none() };
    f.setState('intro'); f.animT = 0;
    this.peds[side].userData.glow.material.color.set(def.accent);
    this.vfx.burst(this.homeX[side], 0.8, 0, { n: 26, speed: 3, life: 0.8, size: 0.22, color: [0xffffff, new THREE.Color(def.accent).getHex()], frame: [1, 0], drag: 2, grav: -1 });
  }

  remove(side) {
    const s = this.slots[side]; if (!s) return;
    this.world.fighters = this.world.fighters.filter((f) => f !== s.f);
    s.f.dispose();
    this.slots[side] = null;
  }

  setSingle(v) {
    this.single = v;
    this.homeX = v ? [0, 99] : [-1.45, 1.45];
    this.peds[0].position.x = this.homeX[0];
    this.peds[1].visible = !v;
    if (v) this.remove(1);
    const s = this.slots[0]; if (s) { s.f.place(this.homeX[0], 0, 0.25); s.baseYaw = 0.25; }
  }

  /** Démonstration d'une compétence par le personnage d'un socle. */
  demo(side, key) {
    const s = this.slots[side]; if (!s) return;
    const f = s.f;
    if (f.state !== 'idle' && f.state !== 'move' && f.state !== 'intro') return;
    if (f.state === 'intro') f.setState('idle');
    s.spin = 0;
    // Les pouvoirs sont lancés vers l'extérieur, jamais vers l'autre socle
    const out = this.single ? 0.9 : side === 0 ? -1 : 1;
    f.yaw = f.visYaw = Math.atan2(out, 0.55);
    f.ult = 100;
    s.demo = { key, t: 0, out };
  }

  update(dt) {
    this.t += dt;
    this.resize();
    const steps = Math.min(4, Math.round(dt * 60) || 1);
    for (let n = 0; n < steps; n++) {
      const inputs = [];
      for (const f of this.world.fighters) {
        const s = this.slots.find((x) => x && x.f === f);
        inputs.push(s ? this.inputFor(s) : none());
      }
      this.world.step(inputs);
      for (const s of this.slots) if (s && s.f.pos.y < -3) { s.f.place(this.homeX[this.slots.indexOf(s)], 0, s.baseYaw); s.f.setState('idle'); }
    }
    this.vfx.update(dt, this.world.fighters);
    for (const s of this.slots) {
      if (!s) continue;
      const f = s.f;
      if (f.state === 'intro' && f.stateT > 70) f.setState('idle');
      // Rotation libre (inertie douce), retour lent vers la pose de présentation
      if (!s.demo && !s.walk && (f.state === 'idle' || f.state === 'intro')) {
        if (!this.drag || this.slots[this.drag.side] !== s) { s.spin += s.spinV * dt; s.spinV = damp(s.spinV, 0, 4, dt); }
        if (this.t - s.lastDrag > 4) s.spin = damp(s.spin, Math.round(s.spin / TAU) * TAU, 1.2, dt);
        f.yaw = f.visYaw = s.baseYaw + s.spin;
        f.rig.root.rotation.y = f.visYaw;
      }
      f.animate(dt, 1);
    }
    this.peds.forEach((p, i) => { p.userData.glow.material.opacity = 0.14 + Math.sin(this.t * 2 + i) * 0.05; });
    this.vfx.setScale(this.h * this.dpr / (2 * Math.tan((this.cam.fov * Math.PI) / 360) * this.cam.position.distanceTo(this.look)));
    this.cam.lookAt(this.look);
  }

  inputFor(s) {
    const o = none(), f = s.f;
    if (s.demo) {
      const d = s.demo; d.t++;
      if (d.t === 2) { o.pressed[d.key] = true; o.held[d.key] = true; if (d.key === 'dash') { o.mx = d.out * 0.6; o.mz = 0.35; } }
      else if (d.t < 50 && d.key === 's3' && f.def.id === 'queen') o.held.s3 = true;
      if (d.t > 8 && (f.state === 'idle' || f.state === 'move')) { s.demo = null; s.walk = 1; }
      if (d.t > 400) s.demo = null;
      return o;
    }
    if (s.walk) {
      // Retour au socle en marchant (jamais de glissement)
      const hx = this.homeX[this.slots.indexOf(s)] - f.pos.x, hz = -f.pos.z, l = Math.hypot(hx, hz);
      if (l > 0.12 && s.walk < 240) { o.mx = (hx / l) * Math.min(1, l * 1.5 + 0.25); o.mz = (hz / l) * Math.min(1, l * 1.5 + 0.25); s.walk++; }
      else { s.walk = 0; s.spin = 0; f.place(this.homeX[this.slots.indexOf(s)], 0, f.yaw); s.spin = f.yaw - s.baseYaw; s.lastDrag = this.t - 2.5; }
    }
    return o;
  }

  render() {
    const res = sharedUniforms.uResolution.value.clone(), pr = sharedUniforms.uPixelRatio.value;
    sharedUniforms.uResolution.value.set(this.w * this.dpr, this.h * this.dpr);
    sharedUniforms.uPixelRatio.value = this.dpr;
    this.renderer.render(this.scene, this.cam);
    sharedUniforms.uResolution.value.copy(res); sharedUniforms.uPixelRatio.value = pr;
  }

  /** Portrait (buste) rendu depuis le vrai modèle 3D : renvoie une image PNG. */
  portrait(def, skin, size = 192) {
    const scene = new THREE.Scene();
    makeLights(scene);
    const w = new World({ scene, vfx: this.vfx, audio: this.audio, camera: camStub });
    const f = new Fighter(w, def, { slot: 0, skin });
    f.place(0, 0, 0.32);
    f.setState('idle');
    for (let i = 0; i < 40; i++) f.animate(1 / 60, 1);
    if (f.rig.face) { f.rig.face.blinkT = 99; f.rig.face.blinking = 0; f.rig.face.set(def.portraitExpr || 'smug', 10); }
    f.animate(1 / 60, 1);
    const head = new THREE.Vector3();
    (f.rig.joints.head || f.rig.root).getWorldPosition(head);
    const cam = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
    cam.position.set(head.x + 0.35, head.y + 0.45, head.z + 3.6);
    cam.lookAt(head.x, head.y + 0.22 + (def.portraitLift || 0), head.z);
    const r = this.renderer;
    const prevSize = new THREE.Vector2(); r.getSize(prevSize);
    const prevDpr = r.getPixelRatio();
    r.setPixelRatio(1); r.setSize(size, size, false);
    const res = sharedUniforms.uResolution.value.clone(), pr = sharedUniforms.uPixelRatio.value;
    sharedUniforms.uResolution.value.set(size, size); sharedUniforms.uPixelRatio.value = 1;
    r.setClearColor(0x000000, 0);
    r.render(scene, cam);
    const url = this.canvas.toDataURL('image/png');
    sharedUniforms.uResolution.value.copy(res); sharedUniforms.uPixelRatio.value = pr;
    r.setPixelRatio(prevDpr); r.setSize(prevSize.x || 10, prevSize.y || 10, false);
    this.w = 0; // force un redimensionnement au prochain rendu
    scene.remove(f.rig.root);
    return url;
  }
}
