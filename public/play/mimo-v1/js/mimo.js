// Mimo : mascotte artificielle animée, faite de mousse, de tissu et de petites pièces mécaniques (rivets en laiton,
// clé de remontage, cœur mécanique). Toujours la même silhouette et le même visage, quel que soit son état :
// neuf, usé (tissu passé, bouloches, fils), déformé (forme écrasée ou comprimée, bosses), démonté (oreilles, bras,
// clé retirés), fragmenté (mousse arrachée, cœur mécanique visible sous sa plaque de visage), recyclé (refait en
// mousse recyclée mouchetée). Chaque état change le modèle 3D et sa physique (rayon, masse, rebond, roulement).
import { THREE } from './engine.js';
import { TAU, clamp, damp, rand, Spring } from './util.js';

export const EXPR = { eyeOpen: 1, happy: 0, pupil: 1, smile: 0.5, mouth: 0, brow: 0, blush: 0.6, tears: 0, sweat: 0, squint: 0, star: 0 };
export const PARTS = ['earL', 'earR', 'armL', 'armR', 'key'];
export const PART_NAME = { earL: 'oreille gauche', earR: 'oreille droite', armL: 'bras gauche', armR: 'bras droit', key: 'clé de remontage' };

// Bosses dynamiques (impacts) : déplacement des sommets dans le shader, quatre à la fois
const U = { uImp: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, -99, 0, 0)) }, uImpD: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0.5)) } };
function dentable(mat) {
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = 'uniform vec4 uImp[4]; uniform vec4 uImpD[4];\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 wp0 = modelMatrix * vec4(transformed, 1.0); vec3 off = vec3(0.0);
    for (int i = 0; i < 4; i++) { float d = distance(wp0.xyz, uImp[i].xyz); off += uImpD[i].xyz * uImp[i].w * exp(-d * d / (uImpD[i].w * uImpD[i].w)); }
    transformed += (inverse(modelMatrix) * vec4(off, 0.0)).xyz;`); };
  mat.customProgramCacheKey = () => 'dent'; return mat;
}
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
const brass = () => new THREE.MeshStandardMaterial({ color: '#e8b04a', roughness: 0.3, metalness: 0.75 });
const steel = () => new THREE.MeshStandardMaterial({ color: '#c8d0dc', roughness: 0.35, metalness: 0.7 });

/** Texture du tissu selon l'usure (0 à 1), les pièces cousues et la mousse recyclée. */
function fabricTex(wear, patches, recycled, seed = 7, blood = 0) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); let a = seed; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const base = recycled ? '#f6dca0' : `rgb(${Math.round(255 - wear * 22)},${Math.round(222 - wear * 28)},${Math.round(150 - wear * 18)})`; g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(255,255,255,0.18)'; for (let y = 0; y < 256; y += 4) for (let x = (y / 4) % 2 ? 0 : 2; x < 256; x += 4) g.fillRect(x, y, 1, 1); // trame
  if (recycled) { const cols = ['#ff9fc8', '#7fc8ff', '#9fe39a', '#ffb07a', '#c9a8ff', '#ffffff']; for (let i = 0; i < 420; i++) { g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(r() * 256, r() * 256, 1.5 + r() * 3, 1 + r() * 2, r() * TAU, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  if (wear > 0.15) { g.fillStyle = `rgba(255,255,255,${0.25 + wear * 0.3})`; for (let i = 0; i < wear * 260; i++) { g.beginPath(); g.arc(r() * 256, r() * 256, 1 + r() * 2.2, 0, TAU); g.fill(); } } // bouloches
  if (wear > 0.3) { g.fillStyle = `rgba(150,110,60,${(wear - 0.3) * 0.25})`; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 22, 6 + r() * 14, r() * TAU, 0, TAU); g.fill(); } } // taches passées
  if (wear > 0.45) { g.strokeStyle = '#d8b878'; g.lineWidth = 1.5; for (let i = 0; i < (wear - 0.45) * 30; i++) { let x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 20; y += r() * 14; g.lineTo(x, y); } g.stroke(); } } // fils qui dépassent
  for (let i = 0; i < patches; i++) { const x = 30 + ((i * 97) % 190), y = 40 + ((i * 61) % 170), w = 34 + (i % 3) * 8; g.fillStyle = ['#ff9fc8', '#7fc8ff', '#9fe39a', '#ffd36b'][i % 4]; g.fillRect(x, y, w, w * 0.8); g.strokeStyle = '#ffffff'; g.setLineDash([4, 3]); g.lineWidth = 2; g.strokeRect(x + 3, y + 3, w - 6, w * 0.8 - 6); g.setLineDash([]); }
  g.strokeStyle = 'rgba(200,150,80,0.5)'; g.setLineDash([5, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke(); g.setLineDash([]); // couture
  if (blood > 0.02) { for (let i = 0; i < Math.ceil(blood * 22); i++) { const x = r() * 256, y = r() * 220, rad = 6 + r() * 16 * blood; g.fillStyle = `rgba(${130 + r() * 60 | 0},0,16,${0.55 + r() * 0.35})`; g.beginPath(); g.ellipse(x, y, rad, rad * (0.6 + r() * 0.5), r() * TAU, 0, TAU); g.fill(); g.fillRect(x - 2, y, 4, rad * (1 + r() * 2)); g.beginPath(); g.arc(x, y + rad * 2.4, 3.5, 0, TAU); g.fill(); } } // sang
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const foamTex = () => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff3c4'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f4dc98'; for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 0, TAU); g.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

export class Mimo {
  /** opts.mascot : mascotte en mousse inanimée (mini-jeux) — même silhouette, tissu plus pâle, regard fixe. */
  constructor(scene, opts = {}) {
    this.root = new THREE.Group(); scene.add(this.root); this.mascot = !!opts.mascot;
    this.e = { ...EXPR }; this.target = { ...EXPR }; this.react = null; this.reactT = 0; this.t = 0;
    this.squash = new Spring(0, 220, 11); this.impSq = new Spring(0, 260, 9); this.impAng = 0; this.earL = new Spring(0, 70, 5); this.earR = new Spring(0, 70, 5);
    this.size = 1; this.facing = 0; this.walk = 0; this.walkAmt = 0; this.breath = 0; this.blinkT = 2; this.blink = 0; this.lookAt = new THREE.Vector2(); this.lookCur = new THREE.Vector2(); this.vPrev = new THREE.Vector2();
    this.sleep = 0; this.sleepT = 0; this.sit = 0; this.sitT = 0; this.arm = 0; this.wave = 0; this.cover = 0; this.shiver = 0; this.held = false; this.override = null; this.dents = [];
    this.st = { wear: 0, flat: 0, squeeze: 0, dents: [], parts: {}, foam: 1, recycled: false, patches: 0, blood: 0 }; this.stKey = '';
    this.build(); this.face = document.createElement('canvas'); this.face.width = 512; this.face.height = 360; this.fg = this.face.getContext('2d'); this.faceT = new THREE.CanvasTexture(this.face); this.faceT.colorSpace = THREE.SRGBColorSpace; this.faceMat.map = this.faceT; this.faceKey = ''; this.faceTimer = 0;
  }
  build() {
    const MOB = /iPhone|iPad|Android/i.test(navigator.userAgent); this.fabric = dentable(std('#ffffff', { roughness: 0.9 })); void MOB; /* tissu mat et chaud */ this.inner = dentable(std('#ffb3cf', { roughness: 0.8 })); this.foamM = std('#ffffff', { map: foamTex(), roughness: 1 }); this.metal = steel(); this.brass = brass();
    this.sA = new THREE.Group(); this.root.add(this.sA); this.sS = new THREE.Group(); this.sA.add(this.sS); this.sB = new THREE.Group(); this.sS.add(this.sB);
    this.roll = new THREE.Group(); this.sB.add(this.roll); this.lift = new THREE.Group(); this.roll.add(this.lift); this.scaleG = new THREE.Group(); this.lift.add(this.scaleG); this.pivot = new THREE.Group(); this.scaleG.add(this.pivot); this.spin = new THREE.Group(); this.pivot.add(this.spin);
    // Tête-corps : une grosse tête ronde en tissu rembourré, un petit corps
    const hg = new THREE.SphereGeometry(0.62, 48, 32); hg.userData.base = hg.attributes.position.array.slice(); this.headG = hg;
    this.head = new THREE.Mesh(hg, this.fabric); this.head.scale.set(1.12, 0.96, 1); this.head.position.y = 0.2; this.head.castShadow = true; this.spin.add(this.head);
    const bg = new THREE.SphereGeometry(0.36, 32, 20); bg.userData.base = bg.attributes.position.array.slice(); this.bodyG = bg; this.body = new THREE.Mesh(bg, this.fabric); this.body.scale.set(1, 0.9, 0.95); this.body.position.y = -0.42; this.body.castShadow = true; this.spin.add(this.body);
    // Visage peint (sur une calotte avant de la tête) et sa plaque de tissu (visible quand la mousse est arrachée)
    const fw = 1.9, fgeo = new THREE.SphereGeometry(0.625, 48, 32, Math.PI / 2 - fw / 2, fw, 0.75, 1.3); fgeo.userData.base = fgeo.attributes.position.array.slice(); this.faceG = fgeo;
    this.faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.1, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    this.faceMesh = new THREE.Mesh(fgeo, this.faceMat); this.faceMesh.renderOrder = 2; this.head.add(this.faceMesh);
    const pg = new THREE.SphereGeometry(0.6, 40, 24, Math.PI / 2 - 1.05, 2.1, 0.7, 1.4); this.plate = new THREE.Mesh(pg, this.fabric); this.plate.visible = false; this.plate.castShadow = true; this.head.add(this.plate);
    this.joues = []; for (const sd of [-1, 1]) { const ch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), this.fabric); ch.position.set(sd * 0.42, -0.2, 0.38); ch.scale.set(1, 0.75, 0.7); this.head.add(ch); this.joues.push(ch); }
    // Oreilles en tissu, fixées par des rivets en laiton
    this.parts = {};
    for (const [id, sd] of [['earL', -1], ['earR', 1]]) { const ep = new THREE.Group(); ep.position.set(sd * 0.36, 0.5, -0.02); this.head.add(ep); const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.36, 8, 16), this.fabric); e.position.y = 0.3; e.scale.z = 0.55; e.castShadow = true; ep.add(e);
      const inn = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.26, 6, 12), this.inner); inn.position.set(0, 0.3, 0.07); inn.scale.z = 0.3; ep.add(inn); const riv = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), this.brass); riv.position.set(0, 0.06, 0.08); ep.add(riv);
      ep.rotation.z = -sd * 0.28; this.parts[id] = { g: ep, sd, home: ep.position.clone() }; }
    // Bras
    for (const [id, sd] of [['armL', -1], ['armR', 1]]) { const ap = new THREE.Group(); ap.position.set(sd * 0.33, -0.32, 0.05); this.spin.add(ap); const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.2, 6, 12), this.fabric); a.position.y = -0.14; a.castShadow = true; ap.add(a);
      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), this.inner); paw.position.set(0, -0.27, 0.05); paw.scale.set(1, 0.7, 0.7); ap.add(paw); const riv = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), this.brass); riv.position.set(sd * 0.03, 0, 0.08); ap.add(riv); this.parts[id] = { g: ap, sd }; }
    // Clé de remontage dans le dos (elle tourne doucement)
    const kp = new THREE.Group(); kp.position.set(0, -0.36, -0.36); this.spin.add(kp); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), this.brass); stem.rotation.x = Math.PI / 2; stem.position.z = -0.08; kp.add(stem);
    this.keyBow = new THREE.Group(); this.keyBow.position.z = -0.2; kp.add(this.keyBow); for (const sd of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.028, 8, 20), this.brass); loop.position.x = sd * 0.1; this.keyBow.add(loop); } this.parts.key = { g: kp, sd: 0 };
    // Pieds en mousse blanche
    this.feet = []; for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 10), std('#fff6e6', { roughness: 1 })); f.scale.set(1, 0.6, 1.35); f.position.set(sd * 0.18, -0.72, 0.06); f.castShadow = true; this.spin.add(f); this.feet.push({ m: f, sd }); }
    // Trous de rivets et petits ressorts visibles quand une pièce est démontée
    this.holes = {}; for (const id of PARTS) { const h = new THREE.Group(); const hole = new THREE.Mesh(new THREE.CircleGeometry(0.06, 14), std('#6a4a2a', { roughness: 1 })); h.add(hole); const pts = []; for (let i = 0; i <= 30; i++) { const a = i / 30; pts.push(new THREE.Vector3(Math.cos(a * TAU * 3) * 0.03, a * 0.12, Math.sin(a * TAU * 3) * 0.03)); } const sp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 5), this.metal); sp.rotation.x = Math.PI / 2; h.add(sp); h.visible = false; this.holes[id] = h; }
    this.head.add(this.holes.earL); this.holes.earL.position.set(-0.36, 0.5, 0.06); this.head.add(this.holes.earR); this.holes.earR.position.set(0.36, 0.5, 0.06); this.spin.add(this.holes.armL); this.holes.armL.position.set(-0.36, -0.32, 0.12); this.spin.add(this.holes.armR); this.holes.armR.position.set(0.36, -0.32, 0.12); this.spin.add(this.holes.key); this.holes.key.position.set(0, -0.36, -0.33);
    // Cœur mécanique (visible quand la mousse est arrachée) et touffes de mousse restantes
    this.core = new THREE.Group(); this.core.visible = false; this.spin.add(this.core); this.core.position.y = 0.05;
    const coreS = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), std('#5a5f72', { roughness: 0.5, metalness: 0.4 })); this.core.add(coreS);
    for (let i = 0; i < 3; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 8, 36), this.metal); ring.rotation.set(i === 0 ? Math.PI / 2 : 0, i === 2 ? Math.PI / 2 : 0, 0); this.core.add(ring); }
    this.gears = []; for (const [x, y, r] of [[0.15, 0.12, 0.12], [-0.14, -0.04, 0.09], [0.02, -0.18, 0.08]]) { const gear = new THREE.Group(); const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.04, 16), this.brass); disc.rotation.x = Math.PI / 2; gear.add(disc); for (let k = 0; k < 8; k++) { const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.04), this.brass); const a = (k * TAU) / 8; tooth.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); tooth.rotation.z = a; gear.add(tooth); } gear.position.set(x, y, 0.3); this.core.add(gear); this.gears.push(gear); }
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 10), this.metal); spine.position.y = -0.42; this.core.add(spine);
    this.tufts = []; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; const tf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), this.foamM); tf.position.set(Math.cos(a) * 0.4, 0.22 + Math.sin(a) * 0.38, -0.05 + Math.sin(a * 2) * 0.1); tf.scale.setScalar(0.8 + (i % 3) * 0.2); tf.castShadow = true; this.spin.add(tf); tf.visible = false; this.tufts.push(tf); }
    // Petite couverture étoilée, posée sur lui quand il dort
    const bt = document.createElement('canvas'); bt.width = bt.height = 128; const bg2 = bt.getContext('2d'); bg2.fillStyle = '#8fb4ff'; bg2.fillRect(0, 0, 128, 128); bg2.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) { const x = (i * 37) % 128, y = (i * 53) % 128; bg2.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 2.5 : 6; bg2.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } bg2.fill(); }
    const btx = new THREE.CanvasTexture(bt); btx.colorSpace = THREE.SRGBColorSpace; this.blanket = new THREE.Mesh(new THREE.SphereGeometry(0.75, 28, 14, 0, TAU, 0, Math.PI / 2), std('#ffffff', { map: btx, roughness: 1, side: THREE.DoubleSide })); this.blanket.scale.set(1.25, 0.55, 0.95); this.blanket.castShadow = true; this.blanket.visible = false; this.root.add(this.blanket);
    // Ombre douce au sol
    const sc = document.createElement('canvas'); sc.width = sc.height = 64; const sg = sc.getContext('2d'); const gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(120,50,30,0.35)'); gr.addColorStop(1, 'rgba(120,50,30,0)'); sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64);
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })); this.shadow.rotation.x = -Math.PI / 2; this.shadow.renderOrder = 1; this.root.parent.add(this.shadow);
  }

  /** Rayon physique selon l'état (écrasé = plus bas, fragmenté = plus petit). */
  radius() { const s = this.st; if (s.foam < 1) return 0.56 * this.size; return 0.8 * this.size * (1 - s.flat * 0.22) * (s.recycled ? 0.94 : 1); }
  /** Comportement physique selon les matériaux. */
  phys() { const s = this.st; const def = clamp(s.flat + s.squeeze); const missing = PARTS.filter((p) => s.parts[p] === false).length; const frag = s.foam < 1;
    return { r: this.radius(), m: frag ? 0.55 : s.recycled ? 1.25 : 1 - missing * 0.05, bounce: frag ? 0.55 : clamp(0.45 - s.wear * 0.12 - def * 0.25 - (s.recycled ? 0.1 : 0), 0.12, 0.5), roll: 0.15 + def * 2.2 + (s.recycled ? 0.3 : 0), walk: (frag ? 0.75 : 1) * (1 - def * 0.35) * (s.parts.key === false ? 0.85 : 1) }; }
  /** Applique l'état matériel persistant au modèle (seulement quand il change). */
  setState(st) {
    this.st = { ...this.st, ...st, parts: { ...this.st.parts, ...(st.parts || {}) } }; const s = this.st; const frag = s.foam < 1;
    const bl = this.gore === false ? 0 : s.blood || 0; const key = [Math.round(s.wear * 10), s.patches, s.recycled ? 1 : 0, Math.round(bl * 12)].join(','); if (key !== this.stKey) { this.stKey = key; this.fabric.map?.dispose(); this.fabric.map = fabricTex(s.wear, s.patches, s.recycled, 7, bl); this.fabric.needsUpdate = true; }
    this.fabric.flatShading = !!s.recycled; this.fabric.needsUpdate = true;
    this.deform(this.headG, 0.62); this.deform(this.faceG, 0.625); this.deform(this.bodyG, 0.36, 0.6);
    for (const id of PARTS) { const on = s.parts[id] !== false; this.parts[id].g.visible = on && !frag; this.holes[id].visible = !on && !frag; }
    this.head.material = frag ? this.foamM : this.fabric; this.head.visible = !frag; this.body.visible = !frag; this.joues.forEach((j) => (j.visible = !frag)); this.plate.visible = frag; this.core.visible = frag;
    if (frag) { this.faceMesh.parent !== this.plate && (this.plate.add(this.faceMesh), this.faceMesh.scale.setScalar(0.96)); this.plate.parent !== this.spin && this.spin.add(this.plate); this.plate.position.set(0, 0.16, 0.05); this.plate.scale.set(0.98, 0.95, 0.95); }
    else if (this.faceMesh.parent !== this.head) { this.head.add(this.faceMesh); this.faceMesh.scale.setScalar(1); }
    const nt = frag ? Math.round(s.foam * 7) : 0; this.tufts.forEach((t, i) => (t.visible = i < nt));
  }
  /** Déformation persistante des sommets : aplati (presse), comprimé en bloc (compression), bosses. */
  deform(geo, R, k = 1) {
    const s = this.st, base = geo.userData.base, p = geo.attributes.position, a = p.array; const fl = s.flat * k, sq = s.squeeze * k; const dents = s.dents || [];
    for (let i = 0; i < a.length; i += 3) { let x = base[i] / R, y = base[i + 1] / R, z = base[i + 2] / R;
      if (sq > 0) { const m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) || 1; const bx = x / m * 0.82, by = y / m * 0.82, bz = z / m * 0.82; x += (bx - x) * sq * 0.7; y += (by - y) * sq * 0.7; z += (bz - z) * sq * 0.7; x *= 1 - sq * 0.3; y *= 1 + sq * 0.18; }
      y *= 1 - fl * 0.62; x *= 1 + fl * 0.4; z *= 1 + fl * 0.3;
      for (const d of dents) { const L = Math.hypot(x, y, z) || 1; const dot = (x * d[0] + y * d[1] + z * d[2]) / L; if (dot > 0.6) { const f = d[3] * Math.pow((dot - 0.6) / 0.4, 2); x -= d[0] * f; y -= d[1] * f; z -= d[2] * f; } }
      a[i] = x * R; a[i + 1] = y * R; a[i + 2] = z * R; }
    p.needsUpdate = true; geo.computeVertexNormals();
  }
  /** Position monde d'une pièce (pour les bras de la machine de démontage et pour créer l'objet détaché). */
  partWorld(id) { const v = new THREE.Vector3(); (this.parts[id].g.children[0] || this.parts[id].g).getWorldPosition(v); return v; }
  /** Copie visuelle d'une pièce, pour en faire un objet physique dans la chambre. */
  partClone(id) { const g = this.parts[id].g.clone(true); g.visible = true; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.traverse((o) => { if (o.isMesh) { o.castShadow = true; if (o.material === this.fabric) o.material = new THREE.MeshStandardMaterial({ map: this.fabric.map, roughness: 0.9 }); } }); g.scale.setScalar(this.size); return g; }
  kick(a) { this.squash.kick(a); }
  express(e, sec = 1.4) { this.react = { ...e }; this.reactT = sec; }
  impact(px, py, pz, nx, ny, power) {
    const p = clamp(power / 18, 0.05, 1.4); this.impAng = Math.atan2(ny, nx) - Math.PI / 2; this.impSq.kick(9 * p); const L = Math.hypot(nx, ny) || 1;
    this.dents.push({ p: new THREE.Vector3(px, py, pz), dir: new THREE.Vector3(nx / L, ny / L, -0.3).normalize().multiplyScalar(0.45), a: p * 0.55 * this.size, t: 0, r: 0.4 + p * 0.2 }); if (this.dents.length > 4) this.dents.shift();
    this.earL.kick(5 * p); this.earR.kick(-5 * p);
  }
  headWorld() { const v = new THREE.Vector3(); this.root.getWorldPosition(v); v.y += (this.st.foam < 1 ? 0.75 : 1.45 - this.st.flat * 0.5) * this.size; return v; }

  update(dt, t, b) {
    this.t = t; const e = this.e; this.scaleG.scale.setScalar(this.size);
    if (b) {
      this.root.position.set(b.x, b.y, 0); this.roll.rotation.z = b.angle; this.held = b.held;
      const sp = Math.hypot(b.vx, b.vy); const fly = (!b.ground || b.held) && !b.locked; const s = fly ? clamp(sp / 36, 0, 0.2) : 0; const ang = Math.atan2(b.vy, b.vx) - Math.PI / 2;
      this.impSq.step(dt); const si = this.impSq.v * 0.045; this.squash.step(dt); const sq = this.squash.v * 0.05; const useImp = Math.abs(si) > Math.abs(s); const A = useImp ? this.impAng : ang; const k = useImp ? -si : s;
      const ov = this.override; // une machine impose sa forme (rouleaux, presse, compression)
      this.sA.rotation.z = ov ? 0 : A; this.sB.rotation.z = ov ? 0 : -A; this.sS.scale.set(ov ? ov.sx : 1 - k * 0.5 + sq * 0.5, ov ? ov.sy : 1 + k - sq, ov ? ov.sz ?? 1 : 1 - k * 0.5 + sq * 0.5);
      const ax = (b.vx - this.vPrev.x) / Math.max(dt, 1e-3); this.vPrev.set(b.vx, b.vy); const sw = clamp(-ax * 0.004, -0.6, 0.6); this.earL.t = -sw + (b.held ? 0.6 : 0); this.earR.t = sw - (b.held ? 0.6 : 0);
      const walking = b.ground && !b.held && Math.abs(b.walk || 0) > 0.1; this.walkAmt = damp(this.walkAmt, walking ? 1 : 0, 10, dt); if (walking) { this.walk += dt * Math.abs(b.walk) * 6.5; this.facing = damp(this.facing, Math.sign(b.walk) * 0.55, 8, dt); } else this.facing = damp(this.facing, this.faceDir ?? 0, 4, dt);
      const r = this.radius(); this.shadow.position.set(b.x, 0.012, 0.05); const hgt = Math.max(0, b.y - r); const k2 = clamp(1 - hgt * 0.15, 0.2, 1); this.shadow.scale.setScalar(r * 1.25 * k2 + 0.01); this.shadow.material.opacity = k2;
      this.lift.position.y = 0.81 * this.size - r + Math.abs(Math.sin(this.walk)) * 0.07 * this.walkAmt; // pieds au sol, petit rebond de marche
    }
    this.earL.step(dt); this.earR.step(dt); this.breath += dt * 2.2 * (1 - this.sleep * 0.5);
    this.sleep = damp(this.sleep, this.sleepT, 3, dt); this.blanket.visible = this.sleep > 0.25; if (this.blanket.visible) { const k = Math.min(1, (this.sleep - 0.25) / 0.5); this.blanket.position.set(0.05, -0.55 + Math.sin(this.breath) * 0.02, 0.05); this.blanket.scale.set(1.25 * k, 0.55 * k + Math.sin(this.breath) * 0.02, 0.95 * k); } this.sit = damp(this.sit, this.sitT, 5, dt); this.wave = Math.max(0, this.wave - dt);
    for (const id of ['earL', 'earR']) { const p = this.parts[id]; const s = id === 'earL' ? this.earL.v : this.earR.v; p.g.rotation.z = -p.sd * (0.28 + this.sleep * 0.5) + s; p.g.rotation.x = this.sleep * 0.3; }
    this.spin.rotation.y = this.facing; const br = Math.sin(this.breath) * (0.02 + this.sleep * 0.025);
    this.pivot.scale.set(1 - br * 0.5 + this.sit * 0.05, 1 + br - this.sit * 0.1, 1 - br * 0.5); this.pivot.rotation.z = -this.sleep * 1.3; this.pivot.position.set(-this.sleep * 0.5, -this.sleep * 0.2, 0);
    const armUp = this.react?.arm ?? (this.held ? 1 : 0); this.arm = damp(this.arm, armUp, 8, dt); this.cover = damp(this.cover, this.react?.cover ?? 0, 8, dt);
    for (const id of ['armL', 'armR']) { const p = this.parts[id]; const wv = p.sd > 0 && this.wave > 0 ? Math.sin(this.t * 14) * 0.5 + 1.8 : 0; p.g.rotation.z = p.sd * (0.12 + this.arm * 2.1 + wv) + (this.held ? Math.sin(t * 15 + p.sd) * 0.25 : 0) + Math.sin(this.walk + (p.sd > 0 ? 0 : Math.PI)) * 0.35 * this.walkAmt; p.g.rotation.x = -this.cover * 2; }
    for (const f of this.feet) { f.m.position.y = -0.72 + (this.held ? Math.sin(t * 14 + f.sd) * 0.06 : Math.max(0, Math.sin(this.walk + (f.sd > 0 ? Math.PI : 0))) * 0.09 * this.walkAmt); f.m.position.z = 0.06 + this.sit * 0.2; }
    this.keyBow.rotation.z += dt * (this.sleep > 0.5 ? 0.4 : 1.6); this.gears.forEach((g, i) => (g.rotation.z += dt * (i % 2 ? -2 : 2.6)));
    if (this.mascot) { this.lookAt.set(0, 0); this.blinkT = 9; }
    this.lookCur.x = damp(this.lookCur.x, this.lookAt.x, 7, dt); this.lookCur.y = damp(this.lookCur.y, this.lookAt.y, 7, dt);
    this.head.rotation.set(-this.lookCur.y * 0.12, this.lookCur.x * 0.3, Math.sin(t * 0.9) * 0.03); this.spin.position.x = this.shiver ? Math.sin(t * 60) * 0.02 * this.shiver : 0;
    for (let i = 0; i < 4; i++) { const d = this.dents[i]; const v = U.uImp.value[i], w = U.uImpD.value[i]; if (!d) { v.w = 0; continue; } d.t += dt; const a = d.a * Math.exp(-d.t * 5) * Math.cos(d.t * 20); v.set(d.p.x, d.p.y, d.p.z, a); w.set(d.dir.x, d.dir.y, d.dir.z, d.r); } this.dents = this.dents.filter((d) => d.t < 1.4);
    const tgt = { ...this.target }; if (this.react) { Object.assign(tgt, this.react); this.reactT -= dt; if (this.reactT <= 0) this.react = null; } for (const k in EXPR) e[k] = damp(e[k], tgt[k] ?? EXPR[k], 10, dt);
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = rand(2, 5); } this.blink = Math.max(0, this.blink - dt * 7);
    this.faceTimer -= dt; if (this.faceTimer <= 0) { this.faceTimer = 1 / 24; this.drawFace(); }
  }

  // ---------- Visage : grands yeux-lentilles cerclés de métal, bouche, joues ----------
  drawFace() {
    const e = this.e; const q = (v) => Math.round(v * 20); const key = [q(e.eyeOpen * (1 - this.blink)), q(e.happy), q(e.pupil), q(e.smile), q(e.mouth), q(e.brow), q(e.blush), q(e.tears), q(e.sweat), q(e.squint), q(e.star), q(this.lookCur.x), q(this.lookCur.y), this.sleep > 0.5 ? 1 : 0].join(',');
    if (key === this.faceKey) return; this.faceKey = key; const g = this.fg, W = this.face.width, H = this.face.height; g.clearRect(0, 0, W, H);
    const cx = W / 2, ey = H * 0.47, ex = W * 0.18, ew = W * 0.118, eh = H * 0.2 * (1 + (e.eyeOpen - 1) * 0.4); const lx = this.lookCur.x * ew * 0.35, ly = -this.lookCur.y * eh * 0.2;
    if (e.blush > 0.02) for (const s of [-1, 1]) { const gx = cx + s * W * 0.29, gy = H * 0.67; const gr = g.createRadialGradient(gx, gy, 0, gx, gy, W * 0.08); gr.addColorStop(0, `rgba(255,110,150,${0.6 * e.blush})`); gr.addColorStop(1, 'rgba(255,110,150,0)'); g.fillStyle = gr; g.fillRect(gx - W * 0.1, gy - W * 0.1, W * 0.2, W * 0.2); }
    const open = this.sleep > 0.5 ? 0 : clamp(e.eyeOpen * (1 - this.blink), 0, 1.3);
    for (const s of [-1, 1]) this.eye(g, cx + s * ex, ey, ew, eh, open, s, lx, ly);
    if (Math.abs(e.brow) > 0.05) { g.strokeStyle = `rgba(70,40,40,${clamp(Math.abs(e.brow)) * 0.8})`; g.lineWidth = 7; g.lineCap = 'round'; for (const s of [-1, 1]) { g.save(); g.translate(cx + s * ex, ey - eh - 24); g.rotate(-e.brow * 0.4 * s); g.beginPath(); g.moveTo(-ew * 0.6, 0); g.quadraticCurveTo(0, -8, ew * 0.6, 0); g.stroke(); g.restore(); } }
    this.mouth(g, cx + lx * 0.3, H * 0.7);
    if (e.tears > 0.05) for (const s of [-1, 1]) { g.fillStyle = `rgba(140,205,255,${0.85 * e.tears})`; const tx = cx + s * (ex - ew * 0.3), ty = ey + eh * 0.75; g.beginPath(); g.moveTo(tx - 7, ty); g.quadraticCurveTo(tx + 12 * s, ty + 40, tx, ty + 58 * e.tears); g.lineTo(tx + 7, ty); g.fill(); }
    if (e.sweat > 0.05) { g.fillStyle = `rgba(160,215,255,${e.sweat})`; const sx = cx + W * 0.37, sy = H * 0.24; g.beginPath(); g.moveTo(sx, sy - 18); g.quadraticCurveTo(sx + 13, sy + 3, sx, sy + 8); g.quadraticCurveTo(sx - 13, sy + 3, sx, sy - 18); g.fill(); }
    this.faceT.needsUpdate = true;
  }
  eye(g, x, y, ew, eh, open, side, lx, ly) {
    const e = this.e;
    g.strokeStyle = 'rgba(180,170,190,0.9)'; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, ew + 9, eh + 9, 0, 0, TAU); g.stroke(); // bague de lentille (le côté mécanique)
    if ((e.happy > 0.5 && open > 0.08) || open < 0.08) { g.strokeStyle = '#2b1d3a'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); if (e.happy > 0.5 && open >= 0.08) { g.moveTo(x - ew, y + 12); g.quadraticCurveTo(x, y - eh * 0.9, x + ew, y + 12); } else { g.moveTo(x - ew * 0.9, y); g.quadraticCurveTo(x, y + eh * 0.5, x + ew * 0.9, y); } g.stroke(); return; }
    const oh = eh * Math.min(open, 1.25); g.save(); g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.clip(); g.fillStyle = '#fffafc'; g.fillRect(x - ew, y - oh, ew * 2, oh * 2);
    const ir = ew * 0.88; const ig = g.createLinearGradient(0, y - ir * 1.1, 0, y + ir * 1.1); ig.addColorStop(0, '#2a1640'); ig.addColorStop(0.55, '#6a4ad8'); ig.addColorStop(1, '#ffd6f4'); g.fillStyle = ig; g.beginPath(); g.ellipse(x + lx, y + ly, ir, ir * 1.15, 0, 0, TAU); g.fill();
    if (e.star > 0.5) { g.fillStyle = '#fff6a8'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? ir * 0.22 : ir * 0.55; g.lineTo(x + lx + Math.cos(a) * rr, y + ly + Math.sin(a) * rr); } g.fill(); }
    else { const pr = ir * 0.5 * e.pupil; g.fillStyle = '#0d0618'; g.beginPath(); g.ellipse(x + lx, y + ly, pr, pr * 1.1, 0, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.97)'; g.beginPath(); g.ellipse(x - ew * 0.32 + lx * 0.3, y - eh * 0.36, ew * 0.3, ew * 0.34, -0.5, 0, TAU); g.fill(); g.beginPath(); g.arc(x + ew * 0.3 + lx * 0.3, y + eh * 0.34, ew * 0.13, 0, TAU); g.fill();
    const sad = e.brow < 0 ? -e.brow : 0; const squint = e.squint; if (squint > 0.02 || sad > 0.02 || open < 0.98) { g.fillStyle = '#ffeab0'; const lidY = y - oh + oh * 2 * clamp(1 - open, 0, 1) + oh * 0.5 * squint; const tilt = side * sad * oh * 0.5; g.beginPath(); g.moveTo(x - ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, y - oh * 1.3); g.lineTo(x + ew * 1.2, lidY + tilt); g.lineTo(x - ew * 1.2, lidY - tilt); g.closePath(); g.fill(); }
    g.restore(); g.strokeStyle = 'rgba(43,29,58,0.75)'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, ew, oh, 0, 0, TAU); g.stroke();
    g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + side * ew * 0.86, y - oh * 0.5); g.lineTo(x + side * ew * 1.18, y - oh * 0.8); g.stroke();
  }
  mouth(g, x, y) {
    const e = this.e; const open = clamp(e.mouth); const w = 22 + Math.max(0, e.smile) * 10; const cv = e.smile * 17; g.strokeStyle = '#3a2038'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
    if (open < 0.08) { if (e.smile > 0.1) { g.beginPath(); g.moveTo(x - w, y - 3); g.quadraticCurveTo(x - w * 0.5, y + 13, x, y); g.quadraticCurveTo(x + w * 0.5, y + 13, x + w, y - 3); g.stroke(); } else { g.beginPath(); g.moveTo(x - w, y - cv * 0.3); g.quadraticCurveTo(x, y + cv, x + w, y - cv * 0.3); g.stroke(); } return; }
    const h = (30 + open * 24) * open; g.fillStyle = '#7a2a4e'; g.beginPath(); g.moveTo(x - w, y - cv * 0.25); g.quadraticCurveTo(x, y + cv * 0.4, x + w, y - cv * 0.25); g.quadraticCurveTo(x + w * 0.8, y + h, x, y + h + cv * 0.2); g.quadraticCurveTo(x - w * 0.8, y + h, x - w, y - cv * 0.25); g.closePath(); g.fill(); g.stroke();
    g.save(); g.clip(); g.fillStyle = '#ff8fae'; g.beginPath(); g.ellipse(x, y + h * 0.95, w * 0.6, h * 0.45, 0, 0, TAU); g.fill(); g.restore();
  }
}
