// La chambre de Mimo : une seule pièce chaleureuse, mobilier arrondi, textures douces. À gauche l'espace de repos
// (lit, table de nuit, lampe), au centre le tapis et la grande fenêtre, à droite le coin des machines.
// Le temps qui passe se voit : ciel, lumière, lampe la nuit, plante qui pousse, dessins de Mimo au mur.
import { THREE, ROOM } from './engine.js';
import { clamp, lerp, TAU } from './util.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o });
export function tex(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
/** Boîte aux arêtes arrondies (mobilier « mousse »). */
export function rbox(w, h, d, r = 0.08) {
  r = Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001); const s = new THREE.Shape(); const x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r); s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return g;
}
export function mesh(geo, mat, x = 0, y = 0, z = 0, parent, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent?.add(m); return m; }

const SKY = [ // fraction de journée (0 = 7 h) → [haut, bas]
  [0, '#ffc8a8', '#ffe9c8'], [0.06, '#8fd4ff', '#e8f6ff'], [0.42, '#7fcaff', '#dff3ff'], [0.5, '#ffa07a', '#ffd6b0'], [0.555, '#6a5acd', '#c79ad8'], [0.6, '#2a2f6a', '#5a4a8a'], [0.96, '#2a2f6a', '#5a4a8a'], [1, '#ffc8a8', '#ffe9c8'],
];
const BACKZ = -4.4;

export class Room {
  constructor(engine) {
    this.E = engine; const g = this.g = new THREE.Group(); engine.scene.add(g); this.days = 0;
    // Sol : parquet miel, lattes arrondies
    const floorT = tex(512, 512, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#f3b56f', '#eeaa62', '#f6bd7a', '#efb068'][i % 4]; c.fillRect(0, i * 64, 512, 64); c.fillStyle = 'rgba(160,90,30,0.18)'; c.fillRect(0, i * 64 + 61, 512, 3); const off = (i * 173) % 512; c.fillRect(off, i * 64, 3, 64); c.fillRect((off + 256) % 512, i * 64, 3, 64); } c.fillStyle = 'rgba(255,255,255,0.08)'; for (let i = 0; i < 40; i++) c.fillRect((i * 97) % 512, (i * 61) % 512, 40, 2); }, [7, 2.2]);
    const floor = mesh(new THREE.PlaneGeometry(32, 9), M('#ffffff', { map: floorT, roughness: 0.55 }), 2.3, 0, -0.5, g, false); floor.rotation.x = -Math.PI / 2;
    // Mur du fond : pêche, petites étoiles et pastilles
    const wallT = tex(256, 256, (c) => { c.fillStyle = '#ffb98f'; c.fillRect(0, 0, 256, 256); const star = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, rr = i % 2 ? r * 0.35 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); };
      star(48, 48, 12, '#ffe6c8'); star(176, 112, 9, '#ffdcc0'); star(96, 192, 10, '#ffe6c8'); star(224, 224, 7, '#ffd2b4'); c.fillStyle = '#ffcaa6'; for (const [x, y] of [[140, 30], [20, 150], [200, 40], [60, 110], [150, 220]]) { c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); } }, [7, 4]);
    this.wallM = M('#ffffff', { map: wallT, roughness: 0.95 }); mesh(new THREE.PlaneGeometry(22, 14), this.wallM, 2.3, 7, BACKZ, g, false);
    for (const sd of [-1, 1]) { const w = mesh(new THREE.PlaneGeometry(9, 14), this.wallM, (sd < 0 ? ROOM.L : ROOM.R) + sd * 0.5, 7, -0.2, g, false); w.rotation.y = -sd * Math.PI / 2; }
    mesh(rbox(22, 0.32, 0.16, 0.06), M('#fff1e2'), 2.3, 0.16, BACKZ + 0.08, g, false);
    // Corniche et plafond : le plafond physique correspond exactement à cette moulure visible
    this.ceilG = new THREE.Group(); g.add(this.ceilG); mesh(rbox(22, 0.36, 0.5, 0.14), M('#fff1e2'), 2.3, 0, BACKZ + 0.25, this.ceilG); const ceil = mesh(new THREE.PlaneGeometry(22, 9), M('#ffe6d2', { roughness: 1, emissive: '#ffd8c0', emissiveIntensity: 0.5 }), 2.3, 0.17, -0.2, this.ceilG, false); ceil.rotation.x = Math.PI / 2;
    for (const x of [-4.5, 3.5, 9]) { const lamp = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 6), M('#ffffff'), 0, -0.3, 0, lamp, false); mesh(new THREE.SphereGeometry(0.34, 24, 12, 0, TAU, 0, Math.PI / 2), M('#ffd36b', { side: THREE.DoubleSide }), 0, -0.6, 0, lamp, false); lamp.position.set(x, 0, -1.6); this.ceilG.add(lamp); }
    // Grande fenêtre arrondie avec le jardin
    this.skyC = document.createElement('canvas'); this.skyC.width = 256; this.skyC.height = 256; this.skyT = new THREE.CanvasTexture(this.skyC); this.skyT.colorSpace = THREE.SRGBColorSpace;
    const win = new THREE.Group(); g.add(win); win.position.set(-3.3, 3.1, BACKZ + 0.02);
    const arch = new THREE.Shape(); arch.moveTo(-1.15, -1.25); arch.lineTo(1.15, -1.25); arch.lineTo(1.15, 0.45); arch.absarc(0, 0.45, 1.15, 0, Math.PI, false); arch.lineTo(-1.15, -1.25);
    mesh(new THREE.ShapeGeometry(arch, 24), new THREE.MeshBasicMaterial({ map: this.skyT }), 0, 0, 0.01, win, false);
    const fr = new THREE.Shape(); fr.moveTo(-1.38, -1.45); fr.lineTo(1.38, -1.45); fr.lineTo(1.38, 0.45); fr.absarc(0, 0.45, 1.38, 0, Math.PI, false); fr.lineTo(-1.38, -1.45); fr.holes.push(arch);
    mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 24 }), M('#5aa8ff', { roughness: 0.5 }), 0, 0, -0.02, win);
    mesh(rbox(0.1, 2.6, 0.1, 0.04), M('#5aa8ff', { roughness: 0.5 }), 0, -0.1, 0.12, win); mesh(rbox(2.3, 0.1, 0.1, 0.04), M('#5aa8ff', { roughness: 0.5 }), 0, -0.2, 0.12, win);
    mesh(rbox(3.0, 0.16, 0.5, 0.07), M('#5aa8ff', { roughness: 0.5 }), 0, -1.5, 0.2, win);
    // Tapis en forme de fleur (moelleux, deux épaisseurs)
    const flower = (R, n, k) => { const s = new THREE.Shape(); for (let i = 0; i <= n * 16; i++) { const a = (i / (n * 16)) * TAU; const r = R * (1 + k * Math.pow(Math.abs(Math.cos((a * n) / 2)), 0.6)); const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); } return s; };
    const rugG = new THREE.Group(); rugG.position.set(-3.3, 0.01, -0.4); rugG.scale.z = 0.62; g.add(rugG);
    const r1 = mesh(new THREE.ExtrudeGeometry(flower(1.45, 6, 0.18), { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2 }), M('#ffa8cc', { roughness: 1 }), 0, 0, 0, rugG, false); r1.rotation.x = -Math.PI / 2;
    const r2 = mesh(new THREE.CylinderGeometry(0.85, 0.88, 0.07, 40), M('#fff0f6', { roughness: 1 }), 0, 0.03, 0, rugG, false); const r3 = mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.09, 32), M('#ffd36b', { roughness: 1 }), 0, 0.035, 0, rugG, false);
    // Rideaux à plis de part et d'autre de la fenêtre, avec leur tringle
    const curtain = M('#c9b4ff', { roughness: 1 }); mesh(new THREE.CylinderGeometry(0.04, 0.04, 4.4, 10), M('#ffffff'), -3.3, 4.85, BACKZ + 0.35, g).rotation.z = Math.PI / 2;
    for (const sd of [-1, 1]) { const cg = new THREE.Group(); cg.position.set(-3.3 + sd * 1.75, 3.15, BACKZ + 0.32); g.add(cg); for (let i = 0; i < 4; i++) { const pl = mesh(new THREE.CapsuleGeometry(0.11, 3.1, 6, 12), curtain, (i - 1.5) * 0.17 * -sd, 0, Math.sin(i * 1.7) * 0.05, cg); pl.scale.z = 0.7; }
      const tie = mesh(new THREE.TorusGeometry(0.28, 0.05, 8, 20), M('#ff9fc8'), 0, -0.55, 0.06, cg); tie.scale.set(1, 0.5, 1); tie.rotation.x = 0.3; }
    // Coffre à jouets étoilé et ballon
    const chest = new THREE.Group(); chest.position.set(-2.45, 0, -3.7); g.add(chest); mesh(rbox(1.0, 0.62, 0.6, 0.12), M('#7fc8ff'), 0, 0.31, 0, chest); mesh(rbox(1.08, 0.14, 0.66, 0.06), M('#5aa8ff'), 0, 0.66, 0, chest);
    mesh(new THREE.CircleGeometry(0.12, 5), M('#ffd36b', { side: THREE.DoubleSide }), 0, 0.36, 0.31, chest, false); mesh(new THREE.SphereGeometry(0.17, 18, 12), M('#ff6f9e', { roughness: 0.4 }), 0.25, 0.9, 0, chest); mesh(rbox(0.22, 0.3, 0.2, 0.06), M('#ffe08a'), -0.25, 0.86, 0, chest);
    // Espace de repos : lit arrondi, couverture, oreiller, table de nuit et lampe
    const bed = this.bed = new THREE.Group(); g.add(bed); bed.position.set(-6.45, 0, -0.9);
    const wood = M('#ffb36b', { roughness: 0.6 }); mesh(rbox(2.9, 0.5, 2.4, 0.18), wood, 0, 0.35, 0, bed); mesh(rbox(0.26, 1.7, 2.5, 0.12), wood, -1.42, 0.85, 0, bed); mesh(rbox(0.22, 1.05, 2.5, 0.1), wood, 1.42, 0.55, 0, bed);
    for (const z of [-1.05, 1.05]) for (const x of [-1.25, 1.25]) mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 12), wood, x, 0.1, z, bed);
    mesh(rbox(2.7, 0.3, 2.3, 0.14), M('#fff4fa', { roughness: 1 }), 0, 0.72, 0, bed); this.blanket = mesh(rbox(1.7, 0.22, 2.35, 0.1), M('#7fa8ff', { roughness: 1 }), 0.45, 0.86, 0.02, bed);
    mesh(rbox(0.8, 0.3, 1.3, 0.14), M('#ffffff', { roughness: 1 }), -0.85, 0.98, -0.2, bed);
    const ns = new THREE.Group(); g.add(ns); ns.position.set(-4.55, 0, -3.3); mesh(rbox(0.9, 0.8, 0.7, 0.12), M('#ffd08a'), 0, 0.45, 0, ns); mesh(rbox(0.6, 0.16, 0.06, 0.05), M('#ffb36b'), 0, 0.5, 0.36, ns);
    mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.45, 12), M('#ffffff'), 0, 1.07, 0, ns); this.shade = mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.34, 20, 1, true), M('#ff9fc8', { side: THREE.DoubleSide, emissive: '#ff9f70', emissiveIntensity: 0 }), 0, 1.4, 0, ns);
    this.lampL = new THREE.PointLight('#ffc48a', 0, 7, 1.6); this.lampL.position.set(-4.55, 1.5, -2.8); g.add(this.lampL);
    // Plante qui pousse avec les jours, étagère, petits cadres (dessins de Mimo)
    this.plant = new THREE.Group(); g.add(this.plant); this.plant.position.set(-1.6, 0, -3.6); mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.5, 20), M('#ff7aa2'), 0, 0.25, 0, this.plant);
    this.leaves = []; for (let i = 0; i < 7; i++) { const l = mesh(new THREE.SphereGeometry(0.22, 12, 8), M(i % 2 ? '#6fd08a' : '#56bf74'), 0, 0, 0, this.plant); l.scale.set(0.6, 1.4, 0.4); this.leaves.push(l); }
    const shelf = new THREE.Group(); g.add(shelf); shelf.position.set(-6.4, 3.4, BACKZ + 0.25); mesh(rbox(1.8, 0.12, 0.4, 0.05), M('#ffb36b'), 0, 0, 0, shelf);
    mesh(new THREE.SphereGeometry(0.16, 16, 12), M('#7fd8ff'), -0.55, 0.18, 0, shelf); mesh(rbox(0.3, 0.42, 0.2, 0.05), M('#ffd36b'), 0, 0.27, 0, shelf); mesh(rbox(0.26, 0.3, 0.2, 0.05), M('#9fe39a'), 0.4, 0.21, 0, shelf);
    this.frames = []; for (let i = 0; i < 6; i++) { const f = new THREE.Group(); f.position.set(-7.2 + (i % 3) * 0.75 + 0.1, 5.0 + Math.floor(i / 3) * 0.85, BACKZ + 0.04); mesh(rbox(0.6, 0.6, 0.05, 0.05), M('#ffffff'), 0, 0, 0, f, false); const pic = mesh(new THREE.PlaneGeometry(0.48, 0.48), new THREE.MeshBasicMaterial({ map: drawing(i) }), 0, 0, 0.03, f, false); pic.userData.k = i; f.visible = false; g.add(f); this.frames.push(f); }
    // Coin des machines : panneau mignon
    const sign = mesh(new THREE.PlaneGeometry(2.4, 0.75), new THREE.MeshBasicMaterial({ map: tex(256, 80, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, 0, 256, 80, 26); c.fill(); c.save(); c.beginPath(); c.roundRect(6, 6, 244, 68, 22); c.clip(); c.fillStyle = '#7fc8ff'; c.fillRect(0, 0, 256, 80); c.fillStyle = '#fff'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Atelier de Mimo', 128, 42); c.restore(); }), transparent: true }), 5.6, 5.2, BACKZ + 0.06, g, false);
    sign.castShadow = false;
    // Lumières : ciel chaud, soleil doux avec ombres, contre-jour léger
    this.hemi = new THREE.HemisphereLight('#fff1e0', '#ffb98f', 1.5); g.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff2dc', 2.0); this.sun.castShadow = true; this.sun.shadow.mapSize.set(engine.mobile ? 1024 : 2048, engine.mobile ? 1024 : 2048); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02; this.sun.shadow.radius = 4;
    const sc = this.sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -3; sc.near = 1; sc.far = 40; g.add(this.sun); g.add(this.sun.target);
    this.rim = new THREE.DirectionalLight('#ffd6f0', 0.5); this.rim.position.set(4, 6, -6); g.add(this.rim);
    this.fill = new THREE.DirectionalLight('#fff0e0', 0.35); this.fill.position.set(0, 3, 12); g.add(this.fill); g.add(this.fill.target); // douce lumière de face : personnage lumineux, façon jouet
    // Guirlande de petites ampoules sous la moulure (elles s'allument le soir)
    this.bulbs = []; const cols = ['#ff7aa2', '#ffd36b', '#7fd8ff', '#9fe39a', '#c9a8ff']; const wire = []; for (let i = 0; i <= 60; i++) { const x = ROOM.L + 0.4 + ((ROOM.R - ROOM.L - 0.8) * i) / 60; const sag = Math.pow(Math.sin(((x - ROOM.L) / 2.4) * Math.PI), 2) * 0.28; wire.push(new THREE.Vector3(x, -0.42 - sag, BACKZ + 0.35)); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire), 200, 0.012, 4), M('#ffffff'), 0, 0, 0, this.ceilG, false); for (let i = 2; i < 60; i += 3) { const p = wire[i]; const bm = new THREE.MeshStandardMaterial({ color: cols[i % 5], emissive: cols[i % 5], emissiveIntensity: 0.15, roughness: 0.3 }); const b = mesh(new THREE.SphereGeometry(0.07, 12, 8), bm, p.x, p.y - 0.08, p.z, this.ceilG, false); b.scale.y = 1.3; this.bulbs.push(bm); }
    // Taches de sang au sol (persistantes) et gyrophare rouge quand une machine tourne
    const splat = tex(128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.fillStyle = '#8a0010'; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; const r = 34 + Math.sin(i * 2.7) * 10 + (i % 5 === 0 ? 16 : 0); c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.fill(); for (let i = 0; i < 7; i++) { const a = i * 0.9; c.beginPath(); c.arc(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 50, 4 + (i % 3) * 3, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,90,100,0.35)'; c.beginPath(); c.ellipse(52, 52, 14, 8, -0.6, 0, TAU); c.fill(); });
    this.stainM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: splat, transparent: true, depthWrite: false, roughness: 0.2, polygonOffset: true, polygonOffsetFactor: -3 }), 90); this.stainM.count = 0; this.stainM.renderOrder = 1; this.stainM.frustumCulled = false; g.add(this.stainM); this.stainN = 0; this.stainO = new THREE.Object3D();
    this.alarm = new THREE.PointLight('#ff1020', 0, 14, 1.4); this.alarm.position.set(4, 4.5, 1.5); g.add(this.alarm); this.alarmK = 0;
    this.setCeiling(6.2); this.setTime(0.2); this.setDays(0);
  }
  addStain(x, z, s) { const i = this.stainN % 90; this.stainN++; const o = this.stainO; o.position.set(x, 0.013 + (i % 7) * 0.0004, clamp(z, -3.8, 2.4)); o.rotation.set(-Math.PI / 2, 0, (i * 2.39) % TAU); o.scale.setScalar(0.25 + s * 0.35); o.updateMatrix(); this.stainM.setMatrixAt(i, o.matrix); this.stainM.count = Math.min(90, this.stainN); this.stainM.instanceMatrix.needsUpdate = true; }
  clearStains() { this.stainN = 0; this.stainM.count = 0; }
  /** Gyrophare : la chambre vire au rouge et clignote pendant qu'une machine travaille. */
  alarmTick(dt, on, t, x) { this.alarmK += ((on ? 1 : 0) - this.alarmK) * Math.min(1, dt * 4); this.alarm.position.x = x; this.alarm.intensity = this.alarmK * (8 + Math.sin(t * 9) * 6); this.hemi.intensity = (this.hemiBase ?? this.hemi.intensity) * (1 - this.alarmK * 0.45); if (this.alarmK < 0.01) this.hemiBase = this.hemi.intensity; }
  setCeiling(y) { this.ceilY = y; this.ceilG.position.y = y; }
  /** Physique de la pièce : sol, murs, plafond (la moulure), lit. */
  colliders(P) {
    for (const s of this.segs || []) P.removeSeg(s); const y = this.ceilY;
    this.segs = [P.seg(ROOM.L - 2, 0, ROOM.R + 2, 0, { kind: 'floor' }), P.seg(ROOM.L, -1, ROOM.L, y + 2, { kind: 'wall' }), P.seg(ROOM.R, y + 2, ROOM.R, -1, { kind: 'wall' }), P.seg(ROOM.L - 1, y - 0.2, ROOM.R + 1, y - 0.2, { kind: 'ceil', r: 0.05 }),
      P.seg(-7.75, 1.0, -5.1, 1.0, { kind: 'bed', r: 0.05, bounce: 0.5, friction: 1.4 }), P.seg(-7.75, 1.6, -7.75, 0, { kind: 'wall' })];
    return this.segs;
  }
  /** Le soleil suit la caméra (ombres nettes là où on regarde). */
  follow(x) { this.sun.position.set(x - 3, 10, 7); this.sun.target.position.set(x, 0, -1); this.sun.target.updateMatrixWorld(); this.fill.position.set(x, 3, 12); this.fill.target.position.set(x, 1, 0); this.fill.target.updateMatrixWorld(); }
  setTime(f) {
    this.f = f; let a = SKY[0], b = SKY[SKY.length - 1]; for (let i = 0; i < SKY.length - 1; i++) if (f >= SKY[i][0] && f <= SKY[i + 1][0]) { a = SKY[i]; b = SKY[i + 1]; break; }
    const k = (f - a[0]) / Math.max(1e-6, b[0] - a[0]); const top = new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k), bot = new THREE.Color(a[2]).lerp(new THREE.Color(b[2]), k);
    const night = clamp((f - 0.53) / 0.06) * clamp((1 - f) / 0.04); this.night = night; const g = this.skyC.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, `#${top.getHexString()}`); gr.addColorStop(1, `#${bot.getHexString()}`); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    if (night > 0.3) { g.fillStyle = `rgba(255,255,255,${night})`; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc((i * 83) % 256, (i * 47) % 150, i % 4 ? 1.2 : 2, 0, TAU); g.fill(); } g.fillStyle = '#fff6c8'; g.beginPath(); g.arc(190, 60, 20, 0, TAU); g.fill(); g.fillStyle = `#${top.getHexString()}`; g.beginPath(); g.arc(200, 52, 18, 0, TAU); g.fill(); }
    else { const sy = 60 + Math.abs(f - 0.25) * 220; g.fillStyle = '#fff3a8'; g.beginPath(); g.arc(70, sy, 22, 0, TAU); g.fill(); }
    g.fillStyle = night > 0.5 ? '#3f6a5a' : '#7fd48a'; g.beginPath(); g.ellipse(70, 250, 150, 70, 0, 0, TAU); g.fill(); g.fillStyle = night > 0.5 ? '#355a4c' : '#6cc47a'; g.beginPath(); g.ellipse(220, 260, 120, 80, 0, 0, TAU); g.fill();
    g.fillStyle = night > 0.5 ? '#2d4a40' : '#4fae66'; for (const x of [40, 120, 210]) { g.beginPath(); g.arc(x, 185, 22, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.85)'; if (night < 0.5) { for (const [x, y] of [[150, 40], [170, 34], [188, 42]]) { g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); } }
    this.skyT.needsUpdate = true;
    const dusk = clamp(1 - Math.abs(f - 0.51) / 0.05); this.sun.intensity = lerp(2.0, 0.35, night) ; this.sun.color.set('#fff2dc').lerp(new THREE.Color('#ffb07a'), dusk * 0.6).lerp(new THREE.Color('#8f8cff'), night * 0.6);
    this.hemi.intensity = lerp(1.5, 0.75, night); this.hemi.color.set('#fff1e0').lerp(new THREE.Color('#b8a8ff'), night * 0.6); this.lampL.intensity = night * 9; this.shade.material.emissiveIntensity = night * 0.9; for (const b of this.bulbs || []) b.emissiveIntensity = 0.15 + night * 1.6; if (this.fill) this.fill.intensity = lerp(0.35, 0.18, night);
    this.E.scene.background.set('#ffd7bf').lerp(new THREE.Color('#4a3a6a'), night * 0.8);
  }
  /** Les jours passent : la plante grandit, un nouveau dessin de Mimo apparaît au mur tous les deux jours. */
  setDays(n) { this.days = n; const k = clamp(n / 12); this.leaves.forEach((l, i) => { const a = (i / 7) * TAU; const h = 0.55 + k * 0.9 * (0.6 + (i % 3) * 0.2); l.position.set(Math.cos(a) * 0.18 * (0.6 + k), h, Math.sin(a) * 0.12); l.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); l.scale.set(0.6 + k * 0.3, 1.2 + k * 0.8, 0.4); });
    this.frames.forEach((f, i) => (f.visible = i < Math.floor(n / 2))); }
}

/** Petits dessins de Mimo (soleil, toi et lui, fleur, maison, cœur, étoile). */
function drawing(i) {
  return tex(64, 64, (c) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 64, 64); c.lineWidth = 3; c.lineCap = 'round';
    if (i === 0) { c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(32, 32, 12, 0, TAU); c.fill(); c.strokeStyle = '#ffb020'; for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8; c.beginPath(); c.moveTo(32 + Math.cos(a) * 16, 32 + Math.sin(a) * 16); c.lineTo(32 + Math.cos(a) * 24, 32 + Math.sin(a) * 24); c.stroke(); } }
    if (i === 1) { c.fillStyle = '#ffe6a8'; c.beginPath(); c.arc(22, 36, 10, 0, TAU); c.fill(); c.fillStyle = '#ffb3cf'; c.fillRect(16, 20, 4, 9); c.fillRect(25, 20, 4, 9); c.strokeStyle = '#7fa8ff'; c.beginPath(); c.arc(44, 30, 6, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(44, 36); c.lineTo(44, 50); c.stroke(); c.fillStyle = '#ff6fae'; c.font = 'bold 14px sans-serif'; c.fillText('♥', 28, 18); }
    if (i === 2) { c.strokeStyle = '#56bf74'; c.beginPath(); c.moveTo(32, 56); c.lineTo(32, 30); c.stroke(); c.fillStyle = '#ff7aa2'; for (let k = 0; k < 5; k++) { const a = (k * TAU) / 5; c.beginPath(); c.arc(32 + Math.cos(a) * 8, 24 + Math.sin(a) * 8, 6, 0, TAU); c.fill(); } c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(32, 24, 5, 0, TAU); c.fill(); }
    if (i === 3) { c.fillStyle = '#ffb36b'; c.fillRect(18, 30, 28, 22); c.fillStyle = '#ff6b6b'; c.beginPath(); c.moveTo(14, 32); c.lineTo(32, 14); c.lineTo(50, 32); c.fill(); c.fillStyle = '#7fd8ff'; c.fillRect(26, 38, 10, 14); }
    if (i === 4) { c.fillStyle = '#ff6fae'; c.beginPath(); c.moveTo(32, 50); c.bezierCurveTo(6, 30, 18, 8, 32, 22); c.bezierCurveTo(46, 8, 58, 30, 32, 50); c.fill(); }
    if (i === 5) { c.fillStyle = '#7fc8ff'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 9 : 22; c.lineTo(32 + Math.cos(a) * r, 34 + Math.sin(a) * r); } c.fill(); }
  });
}
