// Moteur 3D : rendu Three.js, caméra, passe d'effets (distorsions) et particules.
import * as THREE from './vendor/three.module.min.js';
import { clamp, rand, TAU, damp } from './util.js';

export { THREE };
const lerpN = (a, b, t) => a + (b - a) * t; const clampN = (v) => Math.max(0, Math.min(1, v));

// ---------- Passe d'effets plein écran : ondulation, aberration, désaturation, inversion, teinte, grain, glitch ----------
const POST_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const POST_FS = `
precision highp float; varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uTime, uWave, uChroma, uDesat, uInvert, uVignette, uGrain, uGlitch, uTintAmt, uZoom, uFlash;
uniform vec3 uTint, uFlashColor; uniform vec2 uRes;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = vUv; vec2 c = uv - 0.5;
  uv = 0.5 + c * (1.0 - uZoom * (0.6 + 0.4 * length(c)));
  uv.x += sin(uv.y * 18.0 + uTime * 3.0) * 0.006 * uWave + sin(uv.y * 5.0 - uTime * 1.3) * 0.004 * uWave;
  uv.y += cos(uv.x * 14.0 + uTime * 2.2) * 0.004 * uWave;
  if (uGlitch > 0.0) { float band = floor(uv.y * 24.0 + floor(uTime * 14.0)); float g = step(1.0 - uGlitch * 0.35, hash(vec2(band, floor(uTime * 20.0)))); uv.x += g * (hash(vec2(band, 3.1)) - 0.5) * 0.12 * uGlitch; }
  float ca = uChroma * 0.006 * (0.4 + length(c) * 1.6);
  vec3 col; col.r = texture2D(tDiffuse, uv + c * ca).r; col.g = texture2D(tDiffuse, uv).g; col.b = texture2D(tDiffuse, uv - c * ca).b;
  float l = dot(col, vec3(0.299, 0.587, 0.114)); col = mix(col, vec3(l), uDesat);
  col = mix(col, col * uTint * 1.6, uTintAmt);
  col = mix(col, 1.0 - col, uInvert);
  col += (hash(uv * uRes + uTime) - 0.5) * uGrain;
  float v = smoothstep(0.85, 0.25, length(c * vec2(1.0, 1.15))); col *= mix(1.0, v, uVignette);
  col = mix(col, uFlashColor, uFlash);
  gl_FragColor = vec4(col, 1.0);
}`;

export class Engine {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
    this.insTop = 0; this.insBot = 0; this.follow = null; this.bounds = { l: -3, r: 3, top: 8, w: 6 }; this.punch = 0; this.punchPos = new THREE.Vector3(); this.punchLook = new THREE.Vector3(); this.camBase = new THREE.Vector3(0, 3.6, 9.4); this.camLook = new THREE.Vector3(0, 1.35, 0); this.camOff = new THREE.Vector3(); this.shakeA = 0; this.roll = 0; this.fovKick = 0;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.UnsignedByteType }); // 8 bits : compatible partout (Safari iOS)
    this.rt.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this.post = new THREE.ShaderMaterial({ vertexShader: POST_VS, fragmentShader: POST_FS, depthTest: false, depthWrite: false, uniforms: {
      tDiffuse: { value: this.rt.texture }, uTime: { value: 0 }, uWave: { value: 0 }, uChroma: { value: 0 }, uDesat: { value: 0 }, uInvert: { value: 0 }, uVignette: { value: 0.35 },
      uGrain: { value: 0 }, uGlitch: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uTintAmt: { value: 0 }, uZoom: { value: 0 }, uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color(1, 1, 1) }, uRes: { value: new THREE.Vector2(1, 1) } } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post); this.postScene = new THREE.Scene(); this.postScene.add(this.quad); this.postCam = new THREE.Camera();
    // Valeurs « de base » (palier) + valeurs temporaires (pouvoirs), recombinées chaque image.
    this.fxBase = { wave: 0, chroma: 0, desat: 0, grain: 0, vignette: 0.35, glitch: 0 };
    this.fx = { wave: 0, chroma: 0, desat: 0, invert: 0, grain: 0, glitch: 0, tintAmt: 0, zoom: 0, flash: 0 };
    this.mobile = /iPhone|iPad|Android/i.test(navigator.userAgent); this.quality = this.mobile ? 0.8 : 1; this.dprMax = Math.min(window.devicePixelRatio || 1, 2); this.frameTimes = []; // iPhone : un peu moins de pixels, beaucoup plus fluide
    this.particles = new Particles(this.scene);
  }
  resize(w, h) {
    this.w = w; this.h = h; const dpr = Math.max(1, this.dprMax * this.quality);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false);
    this.rt.setSize(Math.round(w * dpr), Math.round(h * dpr)); this.post.uniforms.uRes.value.set(w * dpr, h * dpr);
    this.camera.aspect = w / h; this.particles.h = h * dpr * 1.52;
    this.fit();
  }
  /** Zone libre entre le HUD du haut et les boutons du bas. Le plan de jeu (z = 0) est cadré pour que le sol
   *  tombe juste au-dessus des boutons et que la largeur visible reste confortable sur téléphone comme sur ordinateur. */
  setInsets(top, bottom) { if (Math.abs(top - this.insTop) < 1 && Math.abs(bottom - this.insBot) < 1) return; this.insTop = top; this.insBot = bottom; if (this.w) this.fit(); }
  fit() {
    const w = this.w, h = this.h, top = this.insTop, bot = this.insBot; const portrait = h > w; const cam = this.camera; const fol = this.follow; this.follow = null; cam.fov = portrait ? 40 : 34; cam.clearViewOffset();
    const tan = Math.tan((cam.fov / 2) * Math.PI / 180); const F = Math.max(160, h - top - bot);
    const Hfull = Math.max((this.wantW || 5.2) * h / w, (this.wantH || (h < 520 ? 5.4 : 7)) * h / F); const d = Hfull / (2 * tan); this.dist = d; this.Hfull = Hfull;
    // Le sol (y = 0) doit apparaître à la ligne h - bot : on ajuste la hauteur de la caméra par itérations.
    let yc = (h / 2 - (h - bot - 4)) * -Hfull / h; const tilt = 0.1;
    for (let i = 0; i < 3; i++) { this.camBase.set(0, yc + d * tilt, d); this.camLook.set(0, yc, 0); this.applyCam(); const p = this.toScreen(new THREE.Vector3(0, 0, 0)); yc -= (p.y - (h - bot - 4)) * Hfull / h; }
    this.camBase.set(0, yc + d * tilt, d); this.camLook.set(0, yc, 0); this.applyCam();
    // Bornes du plan visible (pour les murs physiques)
    const L = this.toWorld(0, h / 2), R = this.toWorld(w, h / 2), T = this.toWorld(w / 2, top + 6); this.bounds = { l: L.x, r: R.x, top: T.y, w: R.x - L.x };
    this.follow = fol; this.onFit?.();
  }
  applyCam() { const cam = this.camera; const f = this.follow; cam.position.copy(this.camBase); if (f) cam.position.add(f.off); cam.lookAt(f ? this.camLook.clone().add(f.off) : this.camLook); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
  /** Point du plan de jeu (z = 0) sous un point de l'écran. */
  toWorld(sx, sy, z = 0) {
    const cam = this.camera; const v = new THREE.Vector3((sx / this.w) * 2 - 1, -(sy / this.h) * 2 + 1, 0.5).unproject(cam); const dir = v.sub(cam.position).normalize();
    const k = (z - cam.position.z) / dir.z; return cam.position.clone().addScaledVector(dir, k);
  }
  shake(a) { if (this.motion !== false) this.shakeA = Math.max(this.shakeA, a); }
  flash(color = 0xffffff, a = 0.6) { this.post.uniforms.uFlashColor.value.set(color); this.fx.flash = Math.max(this.fx.flash, a); }
  /** Qualité adaptative : on baisse la résolution si le téléphone peine (objectif 60 i/s). */
  adapt(dt) {
    this.frameTimes.push(dt); if (this.frameTimes.length < 90) return; const avg = this.frameTimes.reduce((a, b) => a + b, 0) / this.frameTimes.length; this.frameTimes = [];
    const q = this.quality; const top = this.mobile ? 0.85 : 1; if (avg > 1 / 45 && this.quality > 0.5) this.quality -= 0.15; else if (avg < 1 / 58 && this.quality < top) this.quality = Math.min(top, this.quality + 0.05);
    if (q !== this.quality) { this.renderer.shadowMap.enabled = this.quality > 0.6; const dpr = Math.max(1, this.dprMax * this.quality); this.renderer.setPixelRatio(dpr); this.renderer.setSize(this.w, this.h, false); this.rt.setSize(Math.round(this.w * dpr), Math.round(this.h * dpr)); this.post.uniforms.uRes.value.set(this.w * dpr, this.h * dpr); }
  }
  render(dt, t) {
    const cam = this.camera; this.shakeA *= Math.exp(-dt * 7); if (!Number.isFinite(this.shakeA)) this.shakeA = 0; if (!Number.isFinite(this.punch)) this.punch = 0;
    if (this.follow && !Number.isFinite(this.follow.off.x + this.follow.off.y + this.follow.off.z)) this.follow.off.set(0, 0, 0); if (!Number.isFinite(this.punchPos.x + this.punchPos.y + this.punchPos.z + this.punchLook.x + this.punchLook.y)) { this.punch = 0; this.punchPos.set(0, 0, 0); this.punchLook.set(0, 0, 0); }
    const sh = this.shakeA * 0.03; this.camOff.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, 0);
    const fo = this.follow?.off; cam.position.copy(this.camBase).add(this.camOff); let look = this.camLook; if (fo) { cam.position.add(fo); look = look.clone().add(fo); }
    if (this.punch > 0.001) { cam.position.lerp(this.punchPos, this.punch); look = this.camLook.clone().lerp(this.punchLook, this.punch); }
    cam.lookAt(look); cam.rotateZ(this.roll);
    if (this.fovKick) { cam.fov += this.fovKick; cam.updateProjectionMatrix(); cam.fov -= this.fovKick; }
    this.particles.update(dt, cam);
    const u = this.post.uniforms; const b = this.fxBase, f = this.fx; u.uTime.value = t;
    u.uWave.value = b.wave + f.wave; u.uChroma.value = b.chroma + f.chroma; u.uDesat.value = clamp(b.desat + f.desat); u.uInvert.value = clamp(f.invert); u.uGrain.value = b.grain + f.grain;
    u.uGlitch.value = clamp(b.glitch + f.glitch); u.uVignette.value = b.vignette; u.uTintAmt.value = f.tintAmt; u.uZoom.value = f.zoom; u.uFlash.value = clamp(f.flash);
    f.flash = Math.max(0, f.flash - dt * 1.8);
    this.renderer.setRenderTarget(this.rt); this.renderer.render(this.scene, cam);
    this.renderer.setRenderTarget(null); this.renderer.render(this.postScene, this.postCam);
    if (this.fovKick) { cam.updateProjectionMatrix(); }
  }
  /** Coordonnées écran d'un point 3D (pour bulles et compteurs). */
  toScreen(v) { const p = v.clone().project(this.camera); return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h, z: p.z }; }
}

// ---------- Particules (deux systèmes : additif pour la lumière, normal pour les formes) ----------
function atlas() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); const S = 128;
  const cell = (i, fn) => { g.save(); g.translate((i % 4) * S + S / 2, Math.floor(i / 4) * S + S / 2); fn(); g.restore(); };
  cell(0, () => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 60); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(-64, -64, 128, 128); });
  cell(1, () => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 54; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); });
  cell(2, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 40); g.bezierCurveTo(-70, -10, -34, -62, 0, -26); g.bezierCurveTo(34, -62, 70, -10, 0, 40); g.fill(); });
  cell(3, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -60); g.quadraticCurveTo(0, 0, 60, 0); g.quadraticCurveTo(0, 0, 0, 60); g.quadraticCurveTo(0, 0, -60, 0); g.quadraticCurveTo(0, 0, 0, -60); g.fill(); });
  cell(4, () => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -56); g.lineTo(34, -6); g.lineTo(12, 54); g.lineTo(-30, 18); g.lineTo(-26, -24); g.closePath(); g.fill(); });
  cell(5, () => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.stroke(); });
  cell(6, () => { g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 50, 0, TAU); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-18, -20, 12, 8, -0.6, 0, TAU); g.fill(); });
  cell(7, () => { g.fillStyle = '#fff'; g.font = 'bold 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♪', 0, 4); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}
export const SHAPE = { dot: 0, star: 1, heart: 2, sparkle: 3, shard: 4, ring: 5, bubble: 6, note: 7 };
const PVS = `attribute float size; attribute float alpha; attribute float shape; attribute float rot; attribute vec3 col; varying vec3 vCol; varying float vA; varying float vShape; varying float vRot;
uniform float uScale; void main(){ vCol = col; vA = alpha; vShape = shape; vRot = rot; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * uScale / -mv.z; gl_Position = projectionMatrix * mv; }`;
const PFS = `uniform sampler2D uTex; varying vec3 vCol; varying float vA; varying float vShape; varying float vRot;
void main(){ vec2 p = gl_PointCoord - 0.5; float c = cos(vRot), s = sin(vRot); p = vec2(c*p.x - s*p.y, s*p.x + c*p.y) + 0.5; if (p.x<0.0||p.y<0.0||p.x>1.0||p.y>1.0) discard;
 vec2 uv = vec2((mod(vShape, 4.0) + p.x) / 4.0, 1.0 - (floor(vShape / 4.0) + p.y) / 2.0); vec4 t = texture2D(uTex, uv); if (t.a * vA < 0.01) discard; gl_FragColor = vec4(vCol * t.rgb, t.a * vA); }`;

class PSystem {
  constructor(scene, tex, additive, max = 700) {
    this.max = max; this.n = 0; this.p = [];
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.size = new Float32Array(max); this.alpha = new Float32Array(max); this.shape = new Float32Array(max); this.rot = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('col', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('shape', new THREE.BufferAttribute(this.shape, 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('rot', new THREE.BufferAttribute(this.rot, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uTex: { value: tex }, uScale: { value: 300 } } });
    this.points = new THREE.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = additive ? 20 : 19; scene.add(this.points); this.geo = g;
  }
  add(o) { if (this.p.length >= this.max) this.p.shift(); this.p.push(o); }
  update(dt, h) {
    this.mat.uniforms.uScale.value = h * 0.9;
    let i = 0;
    for (const q of this.p) {
      q.age += dt; if (q.age >= q.life) continue;
      if (q.update) q.update(q, dt); else { const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy = q.vy * d - q.g * dt; q.vz *= d; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt; }
      const k = q.age / q.life; const a = (k < 0.12 ? k / 0.12 : 1 - Math.max(0, (k - q.fade) / (1 - q.fade))) * q.a;
      this.pos[i * 3] = q.x; this.pos[i * 3 + 1] = q.y; this.pos[i * 3 + 2] = q.z; this.col[i * 3] = q.c.r; this.col[i * 3 + 1] = q.c.g; this.col[i * 3 + 2] = q.c.b;
      this.size[i] = q.s * (q.grow ? 1 + k * q.grow : 1) * (k < 0.1 ? 0.5 + k * 5 : 1); this.alpha[i] = Math.max(0, a); this.shape[i] = q.shape; this.rot[i] = q.r; i++;
    }
    this.p = this.p.filter((q) => q.age < q.life); this.n = i; this.geo.setDrawRange(0, i);
    for (const k of ['position', 'col', 'size', 'alpha', 'shape', 'rot']) this.geo.attributes[k].needsUpdate = true;
  }
}
export class Particles {
  constructor(scene) { const tex = atlas(); this.add = new PSystem(scene, tex, true, 360); this.norm = new PSystem(scene, tex, false, 220); this.h = 800; }
  /** Émet n particules autour de pos. o: { shape, color(s), speed, up, life, size, g, drag, spread, additive, dir } */
  burst(pos, n, o = {}) {
    if (!pos || !Number.isFinite(pos.x + pos.y + pos.z)) return;
    const sys = o.additive === false ? this.norm : this.add; const colors = Array.isArray(o.color) ? o.color : [o.color ?? 0xffffff];
    n = Math.max(1, Math.round(n * (this.density ?? 0.55)));
    for (let i = 0; i < n; i++) {
      const th = rand(TAU), ph = Math.acos(rand(-1, 1)); let dx = Math.sin(ph) * Math.cos(th), dy = Math.cos(ph), dz = Math.sin(ph) * Math.sin(th);
      if (o.dir) { dx = o.dir[0] + dx * (o.spread ?? 0.4); dy = o.dir[1] + dy * (o.spread ?? 0.4); dz = o.dir[2] + dz * (o.spread ?? 0.4); }
      if (o.flat) dy = Math.abs(dy) * 0.3;
      const sp = rand(o.speedMin ?? (o.speed ?? 3) * 0.3, o.speed ?? 3); const j = o.jitter ?? 0.1;
      sys.add({ x: pos.x + rand(-j, j), y: pos.y + rand(-j, j), z: pos.z + rand(-j, j), vx: dx * sp, vy: dy * sp + (o.up ?? 0), vz: dz * sp, age: 0, life: rand(o.lifeMin ?? (o.life ?? 1.2) * 0.6, o.life ?? 1.2), s: rand(o.sizeMin ?? (o.size ?? 0.3) * 0.5, o.size ?? 0.3),
        c: new THREE.Color(colors[(Math.random() * colors.length) | 0]), a: o.alpha ?? 1, g: o.g ?? 0, drag: o.drag ?? 1.5, shape: SHAPE[o.shape ?? 'sparkle'], r: rand(TAU), vr: o.spin ?? rand(-3, 3), fade: o.fade ?? 0.5, grow: o.grow || 0, update: o.update });
    }
  }
  emit(o) { (o.additive === false ? this.norm : this.add).add({ age: 0, a: 1, fade: 0.5, r: 0, vr: 0, drag: 1, g: 0, vx: 0, vy: 0, vz: 0, ...o, c: new THREE.Color(o.color ?? 0xffffff), shape: SHAPE[o.shape ?? 'dot'] }); }
  update(dt, cam) { const h = this.h; this.add.update(dt, h); this.norm.update(dt, h); }
}
