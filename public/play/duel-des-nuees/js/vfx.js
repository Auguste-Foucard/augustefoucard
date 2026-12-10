// Effets visuels : particules, traînées d'armes, ondes de choc, impacts, zones au sol, projectiles.
import * as THREE from './three.js';
import { sharedUniforms, canvasTexture, toon, outlineMat } from './materials.js';
import { ELEMENT } from './config.js';
import { rand, clamp, lerp, easeOut, easeOutBack, TAU } from './util.js';
import * as G from './geo.js';
import { drawSnowflake } from './characters/common.js';

/* ---------- Atlas de particules (4 × 2) ---------- */
function makeAtlas() {
  return canvasTexture(512, 256, (g) => {
    const cell = 128;
    const at = (i, fn) => { g.save(); g.translate((i % 4) * cell + cell / 2, Math.floor(i / 4) * cell + cell / 2); fn(); g.restore(); };
    // 0 : point doux
    at(0, () => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 60); r.addColorStop(0, '#fff'); r.addColorStop(0.3, 'rgba(255,255,255,0.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(-64, -64, 128, 128); });
    // 1 : étincelle à 4 branches
    at(1, () => {
      const r = g.createRadialGradient(0, 0, 0, 0, 0, 22); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill();
      g.fillStyle = '#fff';
      g.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const rr = i % 2 ? 9 : 58; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      g.closePath(); g.fill();
    });
    // 2 : flocon
    at(2, () => { drawSnowflake(g, 0, 0, 50, '#fff', 9); });
    // 3 : flammèche
    at(3, () => {
      const r = g.createRadialGradient(0, 18, 4, 0, 10, 52); r.addColorStop(0, '#fff'); r.addColorStop(0.5, 'rgba(255,255,255,0.7)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.beginPath(); g.moveTo(0, -58); g.bezierCurveTo(30, -10, 44, 30, 0, 52); g.bezierCurveTo(-44, 30, -30, -10, 0, -58); g.fill();
    });
    // 4 : éclat (losange)
    at(4, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -56); g.lineTo(20, 0); g.lineTo(0, 56); g.lineTo(-20, 0); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-2, -40, 4, 80); });
    // 5 : anneau
    at(5, () => { g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.stroke(); });
    // 6 : pétale / feuille
    at(6, () => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 22, 52, 0.4, 0, TAU); g.fill(); });
    // 7 : fumée douce
    at(7, () => {
      for (let i = 0; i < 6; i++) {
        const x = Math.cos(i) * 22, y = Math.sin(i * 1.7) * 18;
        const r = g.createRadialGradient(x, y, 0, x, y, 40); r.addColorStop(0, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.beginPath(); g.arc(x, y, 40, 0, TAU); g.fill();
      }
    });
  });
}

const PVERT = /* glsl */ `
attribute float aSize; attribute float aAlpha; attribute float aRot; attribute float aFrame; attribute vec3 aColor;
varying float vAlpha; varying float vRot; varying float vFrame; varying vec3 vColor;
uniform float uScale;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uScale;
  vAlpha = aAlpha; vRot = aRot; vFrame = aFrame; vColor = aColor;
}`;
const PFRAG = /* glsl */ `
uniform sampler2D uAtlas;
varying float vAlpha; varying float vRot; varying float vFrame; varying vec3 vColor;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float c = cos(vRot), s = sin(vRot);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y) + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
  float fx = mod(vFrame, 4.0), fy = floor(vFrame / 4.0);
  vec2 uv = vec2((fx + p.x) / 4.0, 1.0 - (fy + p.y) / 2.0);
  vec4 t = texture2D(uAtlas, uv);
  float a = t.a * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * t.rgb, a);
}`;

class Particles {
  constructor(scene, atlas, cap, additive) {
    this.cap = cap; this.n = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(cap * 3);
    this.col = new Float32Array(cap * 3);
    this.size = new Float32Array(cap);
    this.alpha = new Float32Array(cap);
    this.rot = new Float32Array(cap);
    this.frame = new Float32Array(cap);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aRot', new THREE.BufferAttribute(this.rot, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aFrame', new THREE.BufferAttribute(this.frame, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo = g;
    this.uniforms = { uAtlas: { value: atlas }, uScale: { value: 40 } };
    this.mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: PVERT, fragmentShader: PFRAG, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 6 : 5;
    scene.add(this.points);
    this.p = []; // données de simulation
  }
  spawn(o) {
    if (this.p.length >= this.cap) this.p.shift();
    this.p.push({
      x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0,
      life: 0, max: o.life || 0.6, s0: o.size || 0.3, s1: o.size1 != null ? o.size1 : (o.size || 0.3) * 0.2,
      c: o.color instanceof THREE.Color ? o.color : new THREE.Color(o.color != null ? o.color : 0xffffff),
      c1: o.color1 != null ? new THREE.Color(o.color1) : null,
      a: o.alpha != null ? o.alpha : 1, rot: o.rot != null ? o.rot : rand(0, TAU), rv: o.spin != null ? o.spin : rand(-3, 3),
      drag: o.drag != null ? o.drag : 2, grav: o.grav || 0, frame: o.frame || 0, fadeIn: o.fadeIn || 0,
    });
  }
  update(dt) {
    const arr = this.p;
    let w = 0;
    const tmp = new THREE.Color();
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      p.life += dt;
      if (p.life >= p.max) continue;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.rot += p.rv * dt;
      const k = p.life / p.max;
      this.pos[w * 3] = p.x; this.pos[w * 3 + 1] = p.y; this.pos[w * 3 + 2] = p.z;
      const c = p.c1 ? tmp.copy(p.c).lerp(p.c1, k) : p.c;
      this.col[w * 3] = c.r; this.col[w * 3 + 1] = c.g; this.col[w * 3 + 2] = c.b;
      this.size[w] = lerp(p.s0, p.s1, k);
      const fin = p.fadeIn ? clamp(p.life / p.fadeIn, 0, 1) : 1;
      this.alpha[w] = p.a * fin * (1 - k * k);
      this.rot[w] = p.rot; this.frame[w] = p.frame;
      arr[w] = p; w++;
    }
    arr.length = w;
    this.geo.setDrawRange(0, w);
    for (const k of ['position', 'aColor', 'aSize', 'aAlpha', 'aRot', 'aFrame']) this.geo.attributes[k].needsUpdate = true;
  }
  clear() { this.p.length = 0; this.geo.setDrawRange(0, 0); }
}

/* ---------- Rubans (traînées d'arme, sillages) ---------- */
const RVERT = /* glsl */ `
attribute float aT; attribute float aSide; varying float vT; varying float vSide;
void main(){ vT = aT; vSide = aSide; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const RFRAG = /* glsl */ `
uniform vec3 uColor; uniform vec3 uCore; uniform float uAlpha; varying float vT; varying float vSide;
void main(){
  float edge = smoothstep(0.0, 0.35, vSide) ;
  float a = pow(vT, 1.6) * uAlpha * (0.35 + 0.65 * edge);
  vec3 c = mix(uColor, uCore, smoothstep(0.55, 1.0, vSide) * vT);
  gl_FragColor = vec4(c, a);
}`;

class Ribbon {
  constructor(scene, max = 48, color = 0xffffff, core = 0xffffff) {
    this.max = max;
    this.samples = [];
    const g = new THREE.BufferGeometry();
    this.posArr = new Float32Array(max * 2 * 3);
    this.tArr = new Float32Array(max * 2);
    this.sArr = new Float32Array(max * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.posArr, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aT', new THREE.BufferAttribute(this.tArr, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSide', new THREE.BufferAttribute(this.sArr, 1).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    for (let i = 0; i < max - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    this.geo = g;
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uCore: { value: new THREE.Color(core) }, uAlpha: { value: 1 } },
      vertexShader: RVERT, fragmentShader: RFRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
    scene.add(this.mesh);
    this.on = false;
    this.life = 0.16; // durée de vie d'un échantillon (s)
  }
  push(a, b, now) {
    const last = this.samples[this.samples.length - 1];
    if (last) {
      // Sous-échantillonnage lissé pour les mouvements rapides
      const steps = Math.min(4, Math.ceil(a.distanceTo(last.a) / 0.12));
      for (let i = 1; i < steps; i++) {
        const k = i / steps;
        this.samples.push({ a: last.a.clone().lerp(a, k), b: last.b.clone().lerp(b, k), t: lerp(last.t, now, k) });
      }
    }
    this.samples.push({ a: a.clone(), b: b.clone(), t: now });
    while (this.samples.length > this.max) this.samples.shift();
  }
  update(now) {
    while (this.samples.length && now - this.samples[0].t > this.life) this.samples.shift();
    const n = this.samples.length;
    for (let i = 0; i < this.max; i++) {
      const s = this.samples[Math.min(i, n - 1)];
      const k = n > 1 ? 1 - (now - (s ? s.t : now)) / this.life : 0;
      if (s) {
        this.posArr.set([s.a.x, s.a.y, s.a.z], i * 6);
        this.posArr.set([s.b.x, s.b.y, s.b.z], i * 6 + 3);
      }
      this.tArr[i * 2] = this.tArr[i * 2 + 1] = i < n ? clamp(k, 0, 1) : 0;
      this.sArr[i * 2] = 0; this.sArr[i * 2 + 1] = 1;
    }
    this.geo.setDrawRange(0, Math.max(0, (n - 1) * 6));
    this.geo.attributes.position.needsUpdate = this.geo.attributes.aT.needsUpdate = true;
    this.geo.attributes.aSide.needsUpdate = true;
  }
  dispose(scene) { scene.remove(this.mesh); this.geo.dispose(); this.mat.dispose(); }
}

/* ---------- Textures procédurales ---------- */
function frostTexture() {
  return canvasTexture(512, 512, (g, w) => {
    const c = w / 2;
    const r = g.createRadialGradient(c, c, 0, c, c, c);
    r.addColorStop(0, 'rgba(225,248,255,0.85)'); r.addColorStop(0.75, 'rgba(190,232,255,0.75)'); r.addColorStop(0.93, 'rgba(240,252,255,0.95)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
    // Craquelures cristallines
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const a = rand(0, TAU), r0 = rand(20, c * 0.5);
      let x = c + Math.cos(a) * r0, y = c + Math.sin(a) * r0;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { const aa = a + rand(-0.6, 0.6); x += Math.cos(aa) * rand(20, 50); y += Math.sin(aa) * rand(20, 50); g.lineTo(x, y); }
      g.stroke();
    }
    g.globalAlpha = 0.55;
    drawSnowflake(g, c, c, c * 0.42, '#ffffff', 10);
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 6;
    g.beginPath(); g.arc(c, c, c * 0.92, 0, TAU); g.stroke();
  });
}
function sigilTexture() {
  return canvasTexture(512, 512, (g, w) => {
    const c = w / 2;
    g.strokeStyle = '#fff'; g.lineCap = 'round';
    g.lineWidth = 8; g.beginPath(); g.arc(c, c, c - 10, 0, TAU); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(c, c, c - 34, 0, TAU); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.arc(c, c, c * 0.45, 0, TAU); g.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU;
      g.save(); g.translate(c + Math.cos(a) * (c - 22), c + Math.sin(a) * (c - 22)); g.rotate(a);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -6); g.lineTo(5, 0); g.lineTo(0, 6); g.lineTo(-5, 0); g.fill(); g.restore();
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      g.lineWidth = 4; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.45, c + Math.sin(a) * c * 0.45); g.lineTo(c + Math.cos(a + Math.PI / 3) * c * 0.45, c + Math.sin(a + Math.PI / 3) * c * 0.45); g.stroke();
      g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.45, c + Math.sin(a) * c * 0.45); g.lineTo(c + Math.cos(a) * (c - 34), c + Math.sin(a) * (c - 34)); g.stroke();
    }
  });
}
function crackTexture() {
  return canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    g.strokeStyle = 'rgba(40,30,60,0.75)'; g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      let a = (i / 9) * TAU + rand(-0.2, 0.2), x = c, y = c;
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { a += rand(-0.4, 0.4); const l = rand(12, 26); x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x, y); g.lineWidth = 6 - k; }
      g.stroke();
    }
  });
}
function starburstTexture() {
  return canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    const r = g.createRadialGradient(c, c, 0, c, c, c); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.7)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
    g.fillStyle = '#fff';
    g.beginPath();
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * TAU; const rr = i % 2 ? 22 : (i % 4 ? 90 : 124);
      g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr);
    }
    g.closePath(); g.fill();
  });
}
function ringTexture() {
  return canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    const r = g.createRadialGradient(c, c, c * 0.55, c, c, c);
    r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.7, 'rgba(255,255,255,0.35)'); r.addColorStop(0.9, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
}
function speedLinesTexture() {
  return canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    g.fillStyle = '#fff';
    for (let i = 0; i < 28; i++) {
      const a = rand(0, TAU), r0 = rand(40, 70), r1 = rand(100, 128), wd = rand(0.015, 0.04);
      g.beginPath();
      g.moveTo(c + Math.cos(a - wd) * r1, c + Math.sin(a - wd) * r1);
      g.lineTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
      g.lineTo(c + Math.cos(a + wd) * r1, c + Math.sin(a + wd) * r1);
      g.fill();
    }
  });
}
function shadowTexture() {
  return canvasTexture(128, 128, (g, w) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(40,24,70,0.55)'); r.addColorStop(0.6, 'rgba(40,24,70,0.3)'); r.addColorStop(1, 'rgba(40,24,70,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
}
function lavaPoolTexture() {
  return canvasTexture(256, 256, (g, w) => {
    const c = w / 2;
    const r = g.createRadialGradient(c, c, 0, c, c, c);
    r.addColorStop(0, 'rgba(255,240,170,0.95)'); r.addColorStop(0.4, 'rgba(255,150,60,0.85)'); r.addColorStop(0.8, 'rgba(220,60,30,0.6)'); r.addColorStop(1, 'rgba(120,20,20,0)');
    g.fillStyle = r; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
  });
}

const elementColors = (el, f) => {
  if (f && f.vfxColor) return f.vfxColor();
  return ELEMENT[el] || { main: 0xffffff, light: 0xffffff, dark: 0xcccccc };
};

/* ---------- Gestionnaire ---------- */
export class VFX {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.atlas = makeAtlas();
    this.add = new Particles(scene, this.atlas, 2200, true);
    this.norm = new Particles(scene, this.atlas, 900, false);
    this.anims = [];
    this.trails = new Map();
    this.bodyTrails = [];
    this.tex = {
      frost: frostTexture(), sigil: sigilTexture(), crack: crackTexture(), star: starburstTexture(), ring: ringTexture(),
      speed: speedLinesTexture(), shadow: shadowTexture(), lava: lavaPoolTexture(),
    };
    this.now = 0;
    this.v = new THREE.Vector3();
    this.v2 = new THREE.Vector3();
    this.shadows = new Map();
  }

  setScale(pxPerUnit) { this.add.uniforms.uScale.value = pxPerUnit; this.norm.uniforms.uScale.value = pxPerUnit; }

  anim(obj, dur, update, dispose) {
    const a = { obj, t: 0, dur, update, dispose };
    this.anims.push(a);
    if (obj && !obj.parent) this.scene.add(obj);
    return a;
  }

  update(dt, fighters) {
    this.now += dt;
    this.add.update(dt); this.norm.update(dt);
    for (const a of this.anims) {
      a.t += dt;
      const k = a.dur > 0 ? Math.min(1, a.t / a.dur) : 0;
      if (a.update) a.update(k, a.t, dt);
      if (a.dur > 0 && a.t >= a.dur) a.done = true;
    }
    this.anims = this.anims.filter((a) => {
      if (a.done || a.kill) {
        if (a.obj) this.scene.remove(a.obj);
        if (a.dispose) a.dispose();
        return false;
      }
      return true;
    });
    // Traînées d'armes
    for (const [f, r] of this.trails) {
      if (r.on && f.rig.trail && f.visible) {
        f.rig.trail.a.getWorldPosition(this.v);
        f.rig.trail.b.getWorldPosition(this.v2);
        r.push(this.v, this.v2, this.now);
      }
      r.update(this.now);
    }
    for (const bt of this.bodyTrails) {
      if (bt.ttl > 0 && bt.f.visible) {
        const p = bt.f.rig.root.position;
        this.v.set(p.x, p.y + 0.25, p.z); this.v2.set(p.x, p.y + 1.05 * bt.h, p.z);
        bt.r.push(this.v, this.v2, this.now);
      }
      bt.ttl -= dt;
      bt.r.update(this.now);
    }
    this.bodyTrails = this.bodyTrails.filter((bt) => {
      if (bt.ttl < -0.4) { bt.r.dispose(this.scene); return false; }
      return true;
    });
    // Ombres de contact
    if (fighters) for (const f of fighters) this.updateShadow(f);
  }

  clearTransient() {
    this.add.clear(); this.norm.clear();
    for (const a of this.anims) { if (a.obj) this.scene.remove(a.obj); if (a.dispose) a.dispose(); }
    this.anims = [];
    for (const [, r] of this.trails) r.dispose(this.scene);
    this.trails.clear();
    for (const bt of this.bodyTrails) bt.r.dispose(this.scene);
    this.bodyTrails = [];
    for (const [, s] of this.shadows) this.scene.remove(s);
    this.shadows.clear();
  }

  updateShadow(f) {
    let s = this.shadows.get(f);
    if (!s) {
      s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex.shadow, transparent: true, depthWrite: false }));
      s.rotation.x = -Math.PI / 2; s.renderOrder = 1;
      this.scene.add(s); this.shadows.set(f, s);
    }
    const p = f.rig.root.position;
    const over = f.w.insideArena(p.x, p.z, -0.2);
    s.visible = f.visible && over && p.y > -0.3;
    const h = Math.max(0, p.y);
    const sc = (f.radius * 2.6) * (1 / (1 + h * 0.35));
    s.scale.set(sc, sc, 1);
    s.position.set(p.x, 0.015, p.z);
    s.material.opacity = 1 / (1 + h * 0.6);
  }

  /* ---------- Briques ---------- */
  burst(x, y, z, o) {
    const n = o.n || 10;
    const sys = o.additive === false ? this.norm : this.add;
    for (let i = 0; i < n; i++) {
      let dx = rand(-1, 1), dy = rand(o.upMin != null ? o.upMin : -0.3, 1), dz = rand(-1, 1);
      if (o.dir) { dx = o.dir.x + rand(-o.spread, o.spread); dz = o.dir.z + rand(-o.spread, o.spread); dy = (o.dir.y || 0) + rand(-o.spread, o.spread) * 0.6 + rand(0, 0.5); }
      const l = Math.hypot(dx, dy, dz) || 1;
      const sp = rand(o.speed * 0.4, o.speed);
      sys.spawn({
        x: x + rand(-o.jitter || 0, o.jitter || 0), y: y + rand(-(o.jitter || 0), o.jitter || 0) * 0.5, z: z + rand(-o.jitter || 0, o.jitter || 0),
        vx: (dx / l) * sp, vy: (dy / l) * sp, vz: (dz / l) * sp,
        life: rand(o.life * 0.6, o.life), size: rand(o.size * 0.6, o.size), size1: o.size1, color: Array.isArray(o.color) ? o.color[i % o.color.length] : o.color,
        color1: o.color1, frame: Array.isArray(o.frame) ? o.frame[i % o.frame.length] : o.frame, drag: o.drag, grav: o.grav, alpha: o.alpha, spin: o.spin,
      });
    }
  }

  billboard(tex, x, y, z, { size = 1, color = 0xffffff, dur = 0.2, grow = 1.6, additive = true, rot = rand(0, TAU), opacity = 1, order = 8 } = {}) {
    const m = new THREE.SpriteMaterial({ map: tex, color, transparent: true, depthWrite: false, depthTest: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: rot, opacity });
    const s = new THREE.Sprite(m);
    s.position.set(x, y, z); s.renderOrder = order;
    s.scale.setScalar(size * 0.3);
    return this.anim(s, dur, (k) => {
      const e = easeOut(k);
      s.scale.setScalar(size * (0.3 + e * grow));
      m.opacity = opacity * (1 - k * k);
    }, () => m.dispose());
  }

  groundRing(x, z, { r = 1.5, color = 0xffffff, dur = 0.35, width = 1, y = 0.03, opacity = 1 } = {}) {
    const m = new THREE.MeshBasicMaterial({ map: this.tex.ring, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y, z); mesh.renderOrder = 4;
    return this.anim(mesh, dur, (k) => {
      const s = r * (0.15 + easeOut(k) * 0.85) * width;
      mesh.scale.set(s, s, 1);
      m.opacity = opacity * (1 - k);
    }, () => { m.dispose(); mesh.geometry.dispose(); });
  }

  decal(tex, x, z, { r = 1, color = 0xffffff, dur = 1, additive = false, opacity = 1, y = 0.02, spin = 0, grow = 0.15 } = {}) {
    const m = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, depthWrite: false, opacity, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, polygonOffset: true, polygonOffsetFactor: -1 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = rand(0, TAU); mesh.position.set(x, y, z); mesh.renderOrder = 3;
    return this.anim(mesh, dur, (k, t) => {
      const s = r * (1 + grow * easeOut(k));
      mesh.scale.set(s, s, 1);
      mesh.rotation.z += spin * 0.016;
      m.opacity = opacity * Math.min(1, (1 - k) * 4);
    }, () => { m.dispose(); mesh.geometry.dispose(); });
  }

  /** Cristaux de glace (ou rochers) qui jaillissent du sol puis s'enfoncent. */
  spikes(x, z, { n = 6, r = 1, color = 0xcdeeff, emissive = 0x58bfff, dur = 0.9, h = 0.7, flat = true, kind = 'crystal' } = {}) {
    const g = new THREE.Group();
    const mat = toon(color, { emissive, emissiveIntensity: 0.45, rim: 1.2, flat });
    const om = outlineMat(0x24305c, 1.6);
    const items = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rand(-0.3, 0.3);
      const rr = r * rand(0.75, 1.1);
      const geo = kind === 'rock' ? G.ico(0) : G.crystal(5, 1, 0.28, 0.4);
      const m = new THREE.Mesh(geo, mat);
      m.add(new THREE.Mesh(geo, om));
      const hh = h * rand(0.6, 1.25);
      m.position.set(x + Math.cos(a) * rr, 0, z + Math.sin(a) * rr);
      m.rotation.set(Math.sin(a) * 0.5, rand(0, TAU), -Math.cos(a) * 0.5);
      m.scale.set(hh * 0.7, 0.01, hh * 0.7);
      g.add(m);
      items.push({ m, hh, delay: rand(0, 0.08) });
    }
    return this.anim(g, dur, (k, t) => {
      for (const it of items) {
        const kk = clamp((t - it.delay) / 0.14, 0, 1);
        const out = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
        it.m.scale.y = Math.max(0.01, easeOutBack(kk) * it.hh * out);
        it.m.position.y = -0.05;
      }
    }, () => mat.dispose());
  }

  /* ---------- Effets de compétences ---------- */
  weaponTrail(f, on) {
    let r = this.trails.get(f);
    if (!r) {
      const c = elementColors(f.def.element, f);
      r = new Ribbon(this.scene, 56, c.main, c.light);
      r.life = 0.14;
      this.trails.set(f, r);
    }
    r.on = on;
  }

  bodyTrail(f, dur = 0.3, h = 1, colorOverride = null) {
    const c = elementColors(f.def.element, f);
    const r = new Ribbon(this.scene, 40, colorOverride || c.main, c.light);
    r.life = 0.22; r.mat.uniforms.uAlpha.value = 0.65;
    this.bodyTrails.push({ f, r, ttl: dur, h });
  }

  dashBurst(f) {
    const c = elementColors(f.def.element, f);
    const p = f.pos;
    this.burst(p.x, 0.3, p.z, { n: 10, speed: 3, life: 0.45, size: 0.5, size1: 0.9, color: 0xf4ecff, frame: 7, additive: false, drag: 4, alpha: 0.6 });
    this.burst(p.x, 0.6, p.z, { n: 12, speed: 4, life: 0.4, size: 0.22, color: [c.main, c.light], frame: [1, f.def.element === 'ice' ? 2 : f.def.element === 'fire' ? 3 : 6], drag: 3 });
    this.bodyTrail(f, f.kit.dash.params.frames / 60, 1);
  }

  dust(x, z, s = 1) {
    this.burst(x, 0.15, z, { n: Math.round(6 + 8 * s), speed: 2.6 * s, life: 0.5, size: 0.45 * s, size1: 0.9 * s, color: 0xefe6f5, frame: 7, additive: false, drag: 4, alpha: 0.7, upMin: 0 });
  }

  impact(t, el, s, h, a) {
    const c = elementColors(el, a);
    const p = t.pos;
    const x = p.x - h.dirX * 0.15, y = p.y + 0.75, z = p.z - h.dirZ * 0.15;
    this.billboard(this.tex.star, x, y, z, { size: 0.6 + s * 0.65, color: 0xffffff, dur: 0.09 + s * 0.04, grow: 1.3, opacity: 0.9 });
    this.billboard(this.tex.star, x, y, z, { size: 0.8 + s * 0.9, color: c.main, dur: 0.15 + s * 0.05, grow: 1.5, opacity: 0.75 });
    this.billboard(this.tex.ring, x, y, z, { size: 0.5 + s * 0.55, color: c.light, dur: 0.2, grow: 1.9, opacity: 0.65 });
    if (s > 0.7) this.billboard(this.tex.speed, x, y, z, { size: 2 + s * 1.4, color: 0xffffff, dur: 0.18, grow: 0.5, opacity: 0.38 });
    this.burst(x, y, z, { n: Math.round(8 + s * 14), speed: 6 + s * 7, life: 0.35 + s * 0.15, size: 0.16 + s * 0.12, color: [0xffffff, c.light], frame: 1, drag: 5, dir: { x: h.dirX, y: 0.4, z: h.dirZ }, spread: 0.9 });
    const fr = el === 'ice' ? [2, 4] : el === 'fire' ? [3, 0] : el === 'nature' ? [6, 0] : [0];
    this.burst(x, y, z, { n: Math.round(6 + s * 10), speed: 3 + s * 5, life: 0.5 + s * 0.3, size: 0.22 + s * 0.15, color: [c.main, c.light, c.dark], frame: fr, drag: 3, grav: el === 'fire' ? -2 : 4, dir: { x: h.dirX, y: 0.6, z: h.dirZ }, spread: 1.2 });
    if (s > 0.9 && t.pos.y < 0.5) this.groundRing(p.x, p.z, { r: 1.3 + s, color: c.light, dur: 0.35 });
  }

  launchTrail(t, el, s) {
    this.bodyTrail(t, 0.35 + s * 0.5, 0.8, 0xffffff);
  }

  chargeSpark(f, el, c) {
    const col = elementColors(el, f);
    const p = f.rig.markers.impact || f.rig.root;
    p.getWorldPosition(this.v);
    for (let i = 0; i < 3 + c * 4; i++) {
      const a = rand(0, TAU), r = rand(0.4, 0.9);
      this.add.spawn({ x: this.v.x + Math.cos(a) * r, y: this.v.y + rand(-0.3, 0.4), z: this.v.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 3, vy: 0.4, vz: -Math.sin(a) * r * 3, life: 0.3, size: 0.18 + c * 0.12, color: i % 2 ? col.light : col.main, frame: el === 'ice' ? 2 : el === 'fire' ? 3 : 1, drag: 1 });
    }
  }

  groundSmash(x, z, el, s = 1) {
    const c = ELEMENT[el] || ELEMENT.ice;
    this.groundRing(x, z, { r: 1.8 * s, color: c.light, dur: 0.4 });
    this.groundRing(x, z, { r: 2.6 * s, color: c.main, dur: 0.55, opacity: 0.7 });
    this.decal(this.tex.crack, x, z, { r: 1.1 * s, dur: 1.6, opacity: 0.9 });
    this.dust(x, z, 1.1 * s);
    if (el === 'ice') this.spikes(x, z, { n: Math.round(5 + s * 3), r: 0.9 * s, h: 0.65 * s });
    else if (el === 'fire') this.spikes(x, z, { n: 6, r: 0.9 * s, h: 0.45 * s, color: 0x6b4a46, emissive: 0xff5a1f, kind: 'rock', flat: true });
    else this.spikes(x, z, { n: 5, r: 0.8 * s, h: 0.4 * s, color: 0x9a7a5a, emissive: 0x000000, kind: 'rock' });
    const fr = el === 'ice' ? [2, 4, 1] : el === 'fire' ? [3, 1] : [6, 1];
    this.burst(x, 0.3, z, { n: 18, speed: 6 * s, life: 0.7, size: 0.25, color: [c.main, c.light], frame: fr, drag: 2.5, grav: 6, upMin: 0.3 });
  }

  shockwave(x, z, el, radius, dur) {
    const c = ELEMENT[el] || ELEMENT.ice;
    const ring = this.groundRing(x, z, { r: radius * 1.05, color: c.light, dur: dur * 1.25, opacity: 1 });
    this.groundRing(x, z, { r: radius * 0.85, color: c.main, dur: dur * 1.5, opacity: 0.8 });
    this.billboard(this.tex.star, x, 1, z, { size: 3, color: c.light, dur: 0.3, grow: 1.5 });
    // Couronne de cristaux qui suit le front de l'onde
    for (let i = 0; i < 3; i++) {
      setTimeout(() => {
        const rr = radius * (0.3 + i * 0.3);
        if (el === 'ice') this.spikes(x, z, { n: 8 + i * 5, r: rr, h: 0.7 + i * 0.15, dur: 0.9 });
        else this.spikes(x, z, { n: 8 + i * 4, r: rr, h: 0.5, kind: 'rock', color: el === 'fire' ? 0x6b4a46 : 0x9a7a5a, emissive: el === 'fire' ? 0xff5a1f : 0x000000, dur: 0.9 });
      }, (dur * 1000 * (i + 1)) / 3);
    }
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      this.add.spawn({ x: x + Math.cos(a) * 0.5, y: 0.3, z: z + Math.sin(a) * 0.5, vx: Math.cos(a) * radius / dur * 0.9, vy: rand(0.5, 2), vz: Math.sin(a) * radius / dur * 0.9, life: dur * 1.2, size: 0.35, color: i % 2 ? c.light : c.main, frame: el === 'ice' ? 2 : el === 'fire' ? 3 : 6, drag: 0.5 });
    }
    return ring;
  }

  ultSigil(f, el, dur) {
    const c = elementColors(el, f);
    const p = f.pos;
    const m = new THREE.MeshBasicMaterial({ map: this.tex.sigil, color: c.main, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(p.x, 0.04, p.z); mesh.renderOrder = 4;
    this.anim(mesh, dur + 0.5, (k, t) => {
      const kk = Math.min(1, t / dur);
      const s = 0.6 + easeOutBack(Math.min(1, kk * 1.6)) * 2.2;
      mesh.scale.set(s, s, 1);
      mesh.rotation.z = t * 1.2;
      m.opacity = t < dur ? 0.25 + kk * 0.7 : Math.max(0, 1 - (t - dur) * 3);
      if (Math.random() < 0.6) {
        const a = rand(0, TAU), r = rand(0.3, s);
        this.add.spawn({ x: p.x + Math.cos(a) * r, y: 0.05, z: p.z + Math.sin(a) * r, vy: rand(1, 3), life: 0.6, size: 0.22, color: c.light, frame: el === 'ice' ? 2 : el === 'fire' ? 3 : 6, drag: 1 });
      }
    }, () => { m.dispose(); mesh.geometry.dispose(); });
    // Colonne de lumière
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 4, 20, 1, true), new THREE.MeshBasicMaterial({ color: c.light, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    col.position.set(p.x, 2, p.z); col.renderOrder = 6;
    this.anim(col, dur + 0.3, (k, t) => {
      const kk = Math.min(1, t / dur);
      col.material.opacity = t < dur ? kk * 0.22 : Math.max(0, 0.22 - (t - dur) * 1.2);
      col.scale.set(1 - kk * 0.5, 1, 1 - kk * 0.5);
    }, () => { col.material.dispose(); col.geometry.dispose(); });
  }

  telegraph(f, m) {
    const tg = m.def.telegraph ? m.def.telegraph(f, m) : null;
    if (!tg) return;
    const c = elementColors(f.def.element, f);
    const mat = new THREE.MeshBasicMaterial({ map: this.tex.ring, color: c.main, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    mesh.rotation.x = -Math.PI / 2; mesh.renderOrder = 4;
    this.anim(mesh, tg.dur, (k, t) => {
      const pos = tg.at ? tg.at() : tg;
      mesh.position.set(pos.x, 0.035, pos.z);
      const s = tg.r * (0.9 + Math.sin(t * 20) * 0.04);
      mesh.scale.set(s, s, 1);
      mat.opacity = Math.min(1, k * 3) * 0.7 * (f.move === m ? 1 : 0);
    }, () => { mat.dispose(); mesh.geometry.dispose(); });
  }

  iceBlockPreview(f, d) {
    const c = elementColors('ice', f);
    const mat = toon(0xdff6ff, { emissive: c.main, emissiveIntensity: 0.4, rim: 1.3, transparent: true, opacity: 0.85 });
    const mesh = new THREE.Mesh(G.roundBox(0.62, 0.62, 0.62, 0.1, 2), mat);
    mesh.add(new THREE.Mesh(mesh.geometry, outlineMat(0x24305c, 2)));
    mesh.position.set(f.pos.x + d.x * 0.9, 0.4, f.pos.z + d.z * 0.9);
    const a = this.anim(mesh, 0, (k, t) => {
      const s = easeOutBack(Math.min(1, t / 0.18));
      mesh.scale.setScalar(Math.max(0.01, s));
      mesh.rotation.y = t * 2;
    }, () => mat.dispose());
    this.burst(mesh.position.x, 0.4, mesh.position.z, { n: 10, speed: 2, life: 0.4, size: 0.2, color: [c.light, c.main], frame: 2, drag: 2 });
    return { remove: () => { a.kill = true; } };
  }

  /* ---------- Projectiles ---------- */
  projectile(p) {
    const owner = p.owner;
    const c = elementColors(owner.def.element, owner);
    const group = new THREE.Group();
    let mats = [];
    if (p.kind === 'iceBlock') {
      const mat = toon(0xdff6ff, { emissive: c.main, emissiveIntensity: 0.45, rim: 1.4 });
      const m = new THREE.Mesh(G.roundBox(0.66, 0.66, 0.66, 0.11, 2), mat);
      m.add(new THREE.Mesh(m.geometry, outlineMat(0x24305c, 2.2)));
      m.castShadow = true;
      group.add(m);
      const inner = new THREE.Mesh(G.starPrism(6, 0.2, 0.08, 0.04, 0.01), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      inner.position.z = 0.34; m.add(inner);
      mats.push(mat);
    } else if (p.kind === 'fireball') {
      const core = new THREE.Mesh(G.sphere(16), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }));
      core.scale.setScalar(0.26);
      const shell = new THREE.Mesh(G.sphere(16), new THREE.MeshBasicMaterial({ color: c.main, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
      shell.scale.setScalar(0.42);
      group.add(core, shell);
      const glowS = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex.star, color: c.main, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
      glowS.scale.setScalar(1.6); group.add(glowS);
      mats.push(core.material, shell.material, glowS.material);
    } else {
      const m = new THREE.Mesh(G.sphere(12), new THREE.MeshBasicMaterial({ color: c.light }));
      m.scale.setScalar(p.radius); group.add(m); mats.push(m.material);
    }
    group.position.set(p.x, p.y, p.z);
    const self = this;
    const a = this.anim(group, 0, (k, t) => {
      group.position.set(p.x, p.y, p.z);
      if (p.kind === 'iceBlock') {
        group.rotation.x += 0.18; group.rotation.y += 0.07;
        if (Math.random() < 0.7) self.add.spawn({ x: p.x + rand(-0.2, 0.2), y: p.y + rand(-0.2, 0.2), z: p.z + rand(-0.2, 0.2), life: 0.4, size: 0.2, color: c.light, frame: 2, drag: 2, vy: 0.3 });
      } else if (p.kind === 'fireball') {
        group.children[1].scale.setScalar(0.42 + Math.sin(t * 40) * 0.04);
        for (let i = 0; i < 2; i++) self.add.spawn({ x: p.x + rand(-0.15, 0.15), y: p.y + rand(-0.15, 0.15), z: p.z + rand(-0.15, 0.15), vy: rand(0.5, 1.5), life: 0.45, size: 0.4, size1: 0.05, color: 0xffd27a, color1: c.dark, frame: 3, drag: 2 });
        if (Math.random() < 0.3) self.norm.spawn({ x: p.x, y: p.y, z: p.z, vy: 0.8, life: 0.7, size: 0.35, size1: 0.7, color: 0x5a4a5a, frame: 7, alpha: 0.35, drag: 1 });
      }
    }, () => mats.forEach((m) => m.dispose()));
    return {
      end(impact) {
        a.kill = true;
        if (p.kind === 'iceBlock') {
          self.burst(p.x, p.y, p.z, { n: 18, speed: 6, life: 0.6, size: 0.28, color: [0xffffff, c.light, c.main], frame: [4, 2], drag: 2, grav: 9 });
          self.burst(p.x, p.y, p.z, { n: 6, speed: 2, life: 0.6, size: 0.6, size1: 1.1, color: 0xeaf7ff, frame: 7, additive: false, alpha: 0.6, drag: 3 });
          self.billboard(self.tex.star, p.x, p.y, p.z, { size: 1.2, color: c.light, dur: 0.15 });
        } else if (p.kind === 'fireball') {
          self.billboard(self.tex.star, p.x, p.y, p.z, { size: 1.8, color: c.main, dur: 0.2 });
          self.burst(p.x, p.y, p.z, { n: 20, speed: 5, life: 0.5, size: 0.4, size1: 0.05, color: [0xfff0a0, c.main], color1: c.dark, frame: 3, drag: 3, grav: -2 });
          self.burst(p.x, p.y, p.z, { n: 6, speed: 1.5, life: 0.9, size: 0.6, size1: 1.2, color: 0x4a3a4a, frame: 7, additive: false, alpha: 0.4, drag: 2, grav: -1 });
        }
      },
      dispose() { a.kill = true; },
      retint(nf) { /* le projectile renvoyé garde sa forme ; un éclat signale le changement de camp */ self.billboard(self.tex.ring, p.x, p.y, p.z, { size: 1.2, color: 0xffffff, dur: 0.2 }); },
    };
  }

  /* ---------- Zones ---------- */
  zone(z) {
    const self = this;
    if (z.kind === 'ice') {
      const c = elementColors('ice', z.owner);
      const m = new THREE.MeshBasicMaterial({ map: this.tex.frost, color: c.light, transparent: true, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -1 - (z.small ? 0 : 1) });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
      mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = rand(0, TAU);
      mesh.position.set(z.x, z.small ? 0.018 : z.big ? 0.022 : 0.026, z.z); mesh.renderOrder = 2;
      const a = this.anim(mesh, 0, (k, t) => {
        const life = z.life / 60, left = life - z.t / 60;
        const grow = z.big ? Math.min(1, t / 0.7) : Math.min(1, t / 0.22);
        const s = z.radius * (z.big ? easeOut(grow) : easeOutBack(grow));
        mesh.scale.set(Math.max(0.01, s), Math.max(0.01, s), 1);
        m.opacity = (z.small ? 0.5 : 0.85) * Math.min(1, left / 0.4);
        if (!z.small && Math.random() < (z.big ? 0.5 : 0.15)) {
          const aa = rand(0, TAU), r = rand(0, s);
          self.add.spawn({ x: z.x + Math.cos(aa) * r, y: 0.08, z: z.z + Math.sin(aa) * r, vy: 0.4, life: 0.7, size: 0.18, color: 0xffffff, frame: 1, drag: 1, spin: 0 });
        }
      }, () => { m.dispose(); mesh.geometry.dispose(); });
      if (!z.small) self.burst(z.x, 0.2, z.z, { n: z.big ? 30 : 14, speed: z.big ? 6 : 3.5, life: 0.6, size: 0.25, color: [c.light, c.main, 0xffffff], frame: [2, 1], drag: 3, upMin: 0 });
      return { end() { a.kill = true; }, dispose() { a.kill = true; } };
    }
    if (z.kind === 'fire') {
      const c = elementColors('fire', z.owner);
      const m = new THREE.MeshBasicMaterial({ map: this.tex.lava, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
      mesh.rotation.x = -Math.PI / 2; mesh.position.set(z.x, 0.03, z.z); mesh.renderOrder = 3;
      const a = this.anim(mesh, 0, (k, t) => {
        const left = (z.life - z.t) / 60;
        const s = z.radius * easeOutBack(Math.min(1, t / 0.2)) * (1 + Math.sin(t * 12) * 0.03);
        mesh.scale.set(Math.max(0.01, s), Math.max(0.01, s), 1);
        m.opacity = 0.85 * Math.min(1, left / 0.3);
        if (Math.random() < 0.6) {
          const aa = rand(0, TAU), r = rand(0, s * 0.8);
          self.add.spawn({ x: z.x + Math.cos(aa) * r, y: 0.1, z: z.z + Math.sin(aa) * r, vy: rand(1, 2.5), life: 0.5, size: 0.35, size1: 0.05, color: 0xffd27a, color1: c.dark, frame: 3, drag: 1 });
        }
      }, () => { m.dispose(); mesh.geometry.dispose(); });
      return { end() { a.kill = true; }, dispose() { a.kill = true; } };
    }
    if (z.kind === 'custom' && z.makeFx) return z.makeFx(z, this);
    return { end() {}, dispose() {} };
  }


  /* ---------- Feu & nature ---------- */
  fistBurst(f, side = 'R', s = 1) {
    const m = f.rig.markers['fist' + side];
    if (!m) return;
    m.getWorldPosition(this.v);
    const c = elementColors('fire', f);
    this.billboard(this.tex.star, this.v.x, this.v.y, this.v.z, { size: 0.9 * s, color: c.main, dur: 0.16 });
    this.burst(this.v.x, this.v.y, this.v.z, { n: Math.round(10 * s), speed: 4 * s, life: 0.45, size: 0.35, size1: 0.04, color: [c.light, c.main], color1: c.dark, frame: 3, drag: 3, grav: -2 });
  }

  geyserWarn(x, z, r, dur, f) {
    const c = elementColors('fire', f);
    const m = new THREE.MeshBasicMaterial({ map: this.tex.crack, color: c.main, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, 0.04, z); mesh.renderOrder = 4;
    const ring = new THREE.MeshBasicMaterial({ map: this.tex.ring, color: c.dark, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
    const rm = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ring);
    rm.rotation.x = -Math.PI / 2; rm.position.set(x, 0.045, z); rm.renderOrder = 4;
    mesh.add(rm); rm.position.set(0, 0, 0.005); rm.rotation.set(0, 0, 0);
    this.anim(mesh, dur, (k, t) => {
      const s = r * (0.6 + easeOut(Math.min(1, k * 2)) * 0.4);
      mesh.scale.set(s, s, 1);
      m.opacity = 0.4 + k * 0.6 + Math.sin(t * 30) * 0.15 * k;
      ring.opacity = 0.5 + Math.sin(t * 25) * 0.3;
      if (Math.random() < 0.5) this.add.spawn({ x: x + rand(-r, r) * 0.6, y: 0.05, z: z + rand(-r, r) * 0.6, vy: rand(0.5, 2), life: 0.4, size: 0.2, size1: 0.02, color: c.light, color1: c.dark, frame: 3, drag: 1 });
    }, () => { m.dispose(); ring.dispose(); mesh.geometry.dispose(); rm.geometry.dispose(); });
  }

  geyser(x, z, r, f, big = false) {
    const c = elementColors('fire', f);
    const h = big ? 3.4 : 2.6;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.8, h, 18, 1, true), new THREE.MeshBasicMaterial({ color: c.main, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    col.position.set(x, h / 2, z); col.renderOrder = 7;
    this.anim(col, 0.55, (k) => {
      const e = easeOut(Math.min(1, k * 3));
      col.scale.set(1 - k * 0.6, Math.max(0.01, e), 1 - k * 0.6);
      col.position.y = (h * e) / 2;
      col.material.opacity = 0.85 * (1 - k);
    }, () => { col.material.dispose(); col.geometry.dispose(); });
    this.billboard(this.tex.star, x, 0.6, z, { size: r * 2.2, color: c.light, dur: 0.22 });
    this.burst(x, 0.3, z, { n: big ? 40 : 24, speed: big ? 9 : 7, life: 0.8, size: 0.45, size1: 0.05, color: [0xfff0a0, c.main, c.light], color1: c.dark, frame: 3, drag: 1.5, grav: 4, dir: { x: 0, y: 1, z: 0 }, spread: 0.5 });
    this.burst(x, 0.5, z, { n: 10, speed: 2, life: 1.2, size: 0.7, size1: 1.4, color: 0x4a3a4a, frame: 7, additive: false, alpha: 0.35, drag: 1.5, grav: -1.5 });
    this.spikes(x, z, { n: 5, r: r * 0.8, h: 0.45, kind: 'rock', color: 0x5a3a3a, emissive: 0xff5a1f, dur: 1.0 });
    this.decal(this.tex.crack, x, z, { r: r * 1.1, dur: 1.6, opacity: 0.8 });
  }

  parryFlash(f) {
    const c = elementColors('nature', f);
    const m = f.rig.markers.shieldFront;
    if (m) m.getWorldPosition(this.v); else this.v.set(f.pos.x, f.pos.y + 0.7, f.pos.z);
    this.billboard(this.tex.star, this.v.x, this.v.y, this.v.z, { size: 2.2, color: 0xffffff, dur: 0.22, grow: 1.2 });
    this.billboard(this.tex.ring, this.v.x, this.v.y, this.v.z, { size: 1.6, color: c.light, dur: 0.3, grow: 2.4 });
    this.burst(this.v.x, this.v.y, this.v.z, { n: 22, speed: 7, life: 0.45, size: 0.2, color: [0xffffff, c.light, 0xfff0b0], frame: 1, drag: 4 });
  }

  /** Entraînement : secteur translucide montrant la portée d'un coup. */
  hitboxArc(x, z, yaw, range, arcDeg) {
    const a = (arcDeg * Math.PI) / 180;
    const geo = new THREE.CircleGeometry(range, 32, -a / 2, a);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff3a6a, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
    // Le secteur est construit autour de +X dans le plan XY : on le couche au sol puis on l'oriente
    m.rotation.order = 'YXZ';
    m.rotation.set(-Math.PI / 2, yaw - Math.PI / 2, 0);
    m.position.set(x, 0.06, z); m.renderOrder = 9;
    this.anim(m, 0.3, (k) => { m.material.opacity = 0.4 * (1 - k); }, () => { m.material.dispose(); geo.dispose(); });
  }

  /* ---------- KO, réapparition ---------- */
  koBlast(f) {
    const c = elementColors(f.opp ? f.opp.def.element : 'ice', f.opp);
    const p = f.pos;
    const x = p.x, z = p.z;
    // Colonne de lumière qui jaillit du vide
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.4, 14, 24, 1, true), new THREE.MeshBasicMaterial({ color: c.light, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    col.position.set(x, 1, z); col.renderOrder = 9;
    this.anim(col, 0.9, (k) => {
      col.scale.set(1 + k * 1.5, 1, 1 + k * 1.5);
      col.material.opacity = 0.9 * (1 - k);
      col.position.y = 1 + k * 2;
    }, () => { col.material.dispose(); col.geometry.dispose(); });
    this.billboard(this.tex.star, x, 2.2, z, { size: 5, color: 0xffffff, dur: 0.35, grow: 1.3, order: 10 });
    this.billboard(this.tex.star, x, 2.2, z, { size: 7, color: c.main, dur: 0.55, grow: 1.4, order: 10 });
    this.billboard(this.tex.ring, x, 2.2, z, { size: 4, color: c.light, dur: 0.6, grow: 2.5, order: 10 });
    this.billboard(this.tex.speed, x, 2.2, z, { size: 9, color: 0xffffff, dur: 0.4, grow: 0.4, opacity: 0.7, order: 10 });
    this.burst(x, 1.5, z, { n: 60, speed: 12, life: 1.2, size: 0.4, color: [0xffffff, c.light, c.main, 0xffe7a8], frame: [1, 0, 1], drag: 1.6, grav: 3, upMin: 0.2 });
  }

  respawn(f) {
    const c = elementColors(f.def.element, f);
    const p = f.pos;
    this.groundRing(p.x, p.z, { r: 1.6, color: c.light, dur: 0.8 });
    // Colonne de lumière qui accompagne la descente
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: c.light, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.set(p.x, 3, p.z); beam.renderOrder = 6;
    this.anim(beam, 1.0, (k) => { beam.material.opacity = 0.35 * Math.sin(Math.PI * Math.min(1, k * 1.2)); beam.scale.set(1 - k * 0.6, 1, 1 - k * 0.6); }, () => { beam.material.dispose(); beam.geometry.dispose(); });
    this.burst(p.x, 1.2, p.z, { n: 26, speed: 3, life: 1, size: 0.25, color: [0xffffff, c.light, c.main], frame: [1, 0], drag: 1.5, grav: -1 });
  }

  comboBreak(f) {
    const p = f.pos;
    const m = new THREE.Mesh(G.sphere(20), new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.set(p.x, p.y + 0.8, p.z);
    this.anim(m, 0.45, (k) => { m.scale.setScalar(0.6 + easeOut(k) * 1.1); m.material.opacity = 0.55 * (1 - k); }, () => m.material.dispose());
    this.burst(p.x, p.y + 0.8, p.z, { n: 20, speed: 5, life: 0.5, size: 0.22, color: [0xffffff, 0xffe6a0], frame: 1, drag: 4 });
  }

  burnPuff(f) {
    const p = f.pos;
    this.burst(p.x, p.y + 0.6, p.z, { n: 4, speed: 1.5, life: 0.5, size: 0.35, size1: 0.05, color: 0xffc46a, color1: 0xd63b1f, frame: 3, drag: 1, grav: -3, upMin: 0.3 });
  }
}
