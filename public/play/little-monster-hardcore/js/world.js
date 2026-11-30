// Les trois pièces (Chambre, Salle de jeux, Jardin d'hiver) : meubles arrondis, objets interactifs,
// lumière, ciel et étoiles, et leur désagrégation au fil des paliers.
import { THREE } from './engine.js';
import { TAU, clamp, lerp, rand, pick, hex, mix, ramp } from './util.js';

// ---------- Fabrique de formes arrondies ----------
function roundBox(w, h, d, r = 0.12, seg = 3) {
  const s = new THREE.Shape(); const x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r); s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: seg, curveSegments: 6 }); g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return g;
}
function canvasTex(w, h, fn, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }

// Motifs de papier peint (blanc → teinté par la couleur du matériau).
const PATTERNS = {
  stars: (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(0,0,0,0.09)'; const st = (x, y, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, rr = i % 2 ? r * 0.35 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); }; st(64, 64, 26); st(192, 192, 26); st(192, 64, 11); st(64, 192, 11); },
  dots: (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(0,0,0,0.08)'; for (const [x, y] of [[64, 64], [192, 192], [192, 64], [64, 192]]) { g.beginPath(); g.arc(x, y, x === y ? 22 : 12, 0, TAU); g.fill(); } },
  leaves: (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(0,60,20,0.1)'; for (const [x, y, a] of [[60, 70, 0.6], [190, 180, -0.6], [190, 60, 2.2], [60, 190, -2]]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, 34, 14, 0, 0, TAU); g.fill(); g.restore(); } },
  eyes: (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); for (const [x, y, r] of [[64, 64, 26], [192, 192, 26], [192, 64, 14], [64, 192, 14]]) { g.fillStyle = 'rgba(255,255,255,1)'; g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.8, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(x, y, r * 0.55, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,40,140,0.6)'; g.beginPath(); g.ellipse(x, y, r * 0.15, r * 0.45, 0, 0, TAU); g.fill(); } },
};
const ROOMDEF = {
  chambre: { wall: '#ffc8d6', wall2: '#ffd9a8', floor: 'wood', floorC: '#f3b77e', pattern: 'stars', light: '#ffe8cf' },
  jeux: { wall: '#c8b6ff', wall2: '#b6e3ff', floor: 'check', floorC: '#ffffff', pattern: 'dots', light: '#f2ecff' },
  serre: { wall: '#bff0d0', wall2: '#ffe7a8', floor: 'terracotta', floorC: '#f5a37a', pattern: 'leaves', light: '#f0ffe8' },
};
const DARK = [new THREE.Color('#2a1640'), new THREE.Color('#120a1e')];

export class World {
  constructor(engine) {
    this.engine = engine; this.scene = engine.scene; this.rooms = {}; this.current = null; this.props = []; this.anoms = []; this.tinted = []; this.floating = []; this.lv = 0; this.t = 0;
    this.scene.background = new THREE.Color('#ffd9e6'); this.scene.fog = new THREE.Fog('#ffd9e6', 18, 40);
    // Lumières
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffe6f0, 1.9); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.3); this.sun.position.set(3.5, 8, 6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); const sc = this.sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 7; sc.bottom = -3; sc.near = 1; sc.far = 25; this.sun.shadow.bias = -0.0005; this.sun.shadow.radius = 4; this.scene.add(this.sun);
    this.fill = new THREE.DirectionalLight(0xc8d8ff, 0.5); this.fill.position.set(-5, 3, 4); this.scene.add(this.fill);
    this.lamp = new THREE.PointLight(0xffc98a, 0, 7, 1.6); this.scene.add(this.lamp);
    this.base = { hemi: 1.9, sun: 2.3 }; this.blackout = 0; this.flickT = 0; this.flick = 0; this.skyT = 0;
    // Silhouette qui guette au bord de la pièce (événements d'effroi)
    const shc = document.createElement('canvas'); shc.width = 128; shc.height = 256; const shg = shc.getContext('2d'); shg.fillStyle = '#05020a'; shg.beginPath(); shg.ellipse(64, 70, 34, 42, 0, 0, TAU); shg.fill(); shg.beginPath(); shg.moveTo(30, 100); shg.quadraticCurveTo(64, 120, 98, 100); shg.lineTo(118, 256); shg.lineTo(10, 256); shg.closePath(); shg.fill();
    shg.fillStyle = '#fff'; shg.beginPath(); shg.ellipse(50, 66, 8, 12, 0, 0, TAU); shg.ellipse(78, 66, 8, 12, 0, 0, TAU); shg.fill(); shg.fillStyle = '#ff2d7a'; shg.beginPath(); shg.arc(51, 68, 3, 0, TAU); shg.arc(79, 68, 3, 0, TAU); shg.fill();
    this.shadowFig = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(shc), transparent: true, opacity: 0, depthWrite: false })); this.shadowFig.scale.set(1.5, 3, 1); this.shadowFig.visible = false; this.scene.add(this.shadowFig);
    // Champ d'étoiles (derrière les murs : visible par la fenêtre, puis partout quand les murs s'en vont)
    const n = 600; const pos = new Float32Array(n * 3); this.starData = [];
    for (let i = 0; i < n; i++) { const a = rand(-1.3, 1.3), b = rand(-0.2, 1.1); const r = rand(26, 34); pos[i * 3] = Math.sin(a) * r; pos[i * 3 + 1] = b * r * 0.7; pos[i * 3 + 2] = -Math.cos(a) * r * 0.6 - 6; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false })); this.stars.renderOrder = -1; this.scene.add(this.stars); this.starCount = n;
    for (const id of Object.keys(ROOMDEF)) this.rooms[id] = this.buildRoom(id);
  }

  mat(color, o = {}) { const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.55, metalness: o.metal ?? 0, ...o.extra }); m.userData.base = new THREE.Color(color); this.tinted.push(m); return m; }
  mesh(geo, mat, x, y, z, parent, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }

  buildRoom(id) {
    const def = ROOMDEF[id]; const g = new THREE.Group(); g.visible = false; this.scene.add(g); const R = { id, group: g, props: [], def, spots: [] };
    // Sol
    const ftex = id === 'jeux' ? canvasTex(256, 256, (c, w) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#c9b8ff' : '#fff4fb'; c.fillRect(x * 64, y * 64, 64, 64); } }, [6, 5])
      : id === 'serre' ? canvasTex(256, 256, (c) => { c.fillStyle = '#f2a57c'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#ffd9c2'; c.lineWidth = 6; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, 256); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(256, i * 64); c.stroke(); } }, [6, 5])
      : canvasTex(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6c08e' : '#f0b47f'; c.fillRect(0, i * 32, 256, 32); c.fillStyle = 'rgba(120,60,20,0.18)'; c.fillRect(0, i * 32 + 30, 256, 2); c.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); } }, [4, 4]);
    const floorM = this.mat(0xffffff, { rough: 0.7, extra: { map: ftex } }); const floor = this.mesh(new THREE.PlaneGeometry(16, 12), floorM, 0, 0, -1, g, false); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    // Murs en tuiles (InstancedMesh) : ils se détachent un à un à l'Effondrement.
    const wtex = canvasTex(256, 256, PATTERNS[def.pattern]); R.wallTex = wtex; R.wallMat = this.mat(def.wall, { rough: 0.85, extra: { map: wtex } });
    const tile = new THREE.BoxGeometry(1, 1, 0.2); const tiles = []; const win = { x0: -1.3, x1: 1.3, y0: 2.3, y1: 4.9 };
    for (let y = 0; y < 8; y++) for (let x = -7; x < 7; x++) { const cx = x + 0.5, cy = y + 0.5; if (id !== 'serre' && cx > win.x0 && cx < win.x1 && cy > win.y0 && cy < win.y1) continue; if (id === 'serre' && cy > 1.5 && cy < 6 && Math.abs(cx) < 4 && (Math.abs(cx) % 2 < 1.2)) continue; tiles.push({ p: new THREE.Vector3(cx, cy, -5), r: new THREE.Euler() }); }
    for (const sd of [-1, 1]) for (let y = 0; y < 8; y++) for (let z = -5; z < 4; z++) tiles.push({ p: new THREE.Vector3(sd * 7, y + 0.5, z + 0.5), r: new THREE.Euler(0, Math.PI / 2, 0) });
    const im = new THREE.InstancedMesh(tile, R.wallMat, tiles.length); im.receiveShadow = true; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    tiles.forEach((t, i) => { t.home = t.p.clone(); t.drift = new THREE.Vector3(rand(-1, 1), rand(-0.3, 1), rand(-2, -0.5)).normalize(); t.spin = new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)); t.order = Math.random(); m4.compose(t.p, q.setFromEuler(t.r), one); im.setMatrixAt(i, m4); });
    g.add(im); R.tiles = tiles; R.im = im;
    // Plinthe
    const trimM = this.mat('#ffffff', { rough: 0.4 }); this.mesh(new THREE.BoxGeometry(14, 0.3, 0.12), trimM, 0, 0.15, -4.85, g, false);
    // Fenêtre (ciel animé derrière)
    R.skyCanvas = document.createElement('canvas'); R.skyCanvas.width = 256; R.skyCanvas.height = 256; R.skyTex = new THREE.CanvasTexture(R.skyCanvas); R.skyTex.colorSpace = THREE.SRGBColorSpace;
    const skyM = new THREE.MeshBasicMaterial({ map: R.skyTex, transparent: true }); const frameM = this.mat(id === 'jeux' ? '#7fb8ff' : id === 'serre' ? '#ffffff' : '#6fa8ff', { rough: 0.35 });
    const winDefs = id === 'serre' ? [[-3, 3.6, 1.4, 4.4], [-1, 3.6, 1.4, 4.4], [1, 3.6, 1.4, 4.4], [3, 3.6, 1.4, 4.4]] : [[0, 3.6, 2.6, 2.6]];
    R.windows = [];
    for (const [x, y, w, h] of winDefs) { const sky = this.mesh(new THREE.PlaneGeometry(w, h), skyM, x, y, -5.25, g, false); sky.renderOrder = 0; R.windows.push(sky);
      const fr = new THREE.Group(); fr.position.set(x, y, -4.9); g.add(fr); const t = 0.16;
      for (const [fx, fy, fw, fh] of [[0, h / 2, w + t, t], [0, -h / 2, w + t, t], [-w / 2, 0, t, h], [w / 2, 0, t, h], [0, 0, t * 0.6, h], [0, 0, w, t * 0.6]]) this.mesh(roundBox(fw, fh, 0.2, 0.06), frameM, fx, fy, 0, fr);
      if (id === 'chambre') this.mesh(roundBox(w + 0.6, 0.18, 0.5, 0.08), frameM, 0, -h / 2 - 0.08, 0.2, fr); }
    // Lumière d'ambiance au plafond (suspension)
    if (id === 'chambre') this.buildChambre(R); else if (id === 'jeux') this.buildJeux(R); else this.buildSerre(R);
    // Tapis
    const rugT = canvasTex(256, 256, (c) => { const cols = id === 'serre' ? ['#9fe0b6', '#d6f5e0', '#9fe0b6', '#ffffff'] : id === 'jeux' ? ['#ffd36b', '#fff1c2', '#ffd36b', '#fff9e6'] : ['#ff9fd0', '#ffd6ea', '#ff9fd0', '#fff0f7']; cols.forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(128, 128, 126 - i * 30, 0, TAU); c.fill(); }); });
    const rug = this.mesh(new THREE.CircleGeometry(1.9, 48), this.mat(0xffffff, { rough: 0.9, extra: { map: rugT, transparent: true } }), 0, 0.015, 0.2, g, false); rug.rotation.x = -Math.PI / 2; rug.scale.y = 0.75;
    // Cristaux (Graine de cristal), créés au besoin
    R.crystals = new THREE.Group(); g.add(R.crystals);
    R.floaters = new THREE.Group(); g.add(R.floaters);
    return R;
  }
  /** Ajoute un objet interactif. tap(prop) est appelé quand on le touche. */
  prop(R, name, x, y, z, build, tap) { const g = new THREE.Group(); g.position.set(x, y, z); R.group.add(g); build(g); g.userData = { name, tap, base: g.position.clone(), squash: 0 }; g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.prop = g; } }); R.props.push(g); R.spots.push(new THREE.Vector3(x, y + 1.2, z)); return g; }

  buildChambre(R) {
    const M = (c, o) => this.mat(c, o);
    // Lit (cadre arrondi, matelas, couverture, oreiller)
    this.prop(R, 'Lit', -2.6, 0, -3.3, (g) => { this.mesh(roundBox(2.4, 0.6, 3, 0.2), M('#ffb36b'), 0, 0.45, 0, g); this.mesh(roundBox(2.5, 1.5, 0.25, 0.12), M('#ffb36b'), 0, 0.95, -1.45, g); this.mesh(roundBox(2.2, 0.35, 2.8, 0.17), M('#ffffff'), 0, 0.85, 0, g); this.mesh(roundBox(2.3, 0.28, 1.8, 0.14), M('#6f9cff'), 0, 1.02, 0.45, g); this.mesh(roundBox(1.2, 0.3, 0.6, 0.15), M('#ffe1f0'), 0, 1.15, -0.95, g); for (const sx of [-1, 1]) this.mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.3, 12), M('#e08a4a'), sx * 1.05, 0.15, 1.3, g); }, 'bed');
    // Table de chevet et lampe
    this.prop(R, 'Lampe', 2.6, 0, -3.5, (g) => { this.mesh(roundBox(1.1, 0.9, 0.9, 0.14), M('#ffbf6b'), 0, 0.5, 0, g); this.mesh(roundBox(0.95, 0.12, 0.1, 0.04), M('#ffe7b8'), 0, 0.55, 0.45, g); this.mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.5, 12), M('#ffffff'), 0, 1.2, 0, g); const sh = this.mesh(new THREE.CylinderGeometry(0.3, 0.45, 0.45, 20, 1, true), M('#ff8fb8', { extra: { side: THREE.DoubleSide } }), 0, 1.6, 0, g); sh.userData.shade = true; const bulb = this.mesh(new THREE.SphereGeometry(0.14, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffd98a, emissiveIntensity: 1.4 }), 0, 1.5, 0, g, false); R.bulb = bulb; }, 'lamp');
    // Boîte à musique sur l'étagère, cadre, plante
    this.mesh(roundBox(2.2, 0.14, 0.5, 0.06), M('#ffffff'), 2.6, 2.6, -4.7, R.group);
    this.prop(R, 'Boîte à musique', 2.2, 2.68, -4.65, (g) => { this.mesh(roundBox(0.5, 0.36, 0.36, 0.06), M('#ff9fd0'), 0, 0.18, 0, g); this.mesh(roundBox(0.54, 0.1, 0.4, 0.04), M('#ffd6ea'), 0, 0.4, 0, g); this.mesh(new THREE.SphereGeometry(0.08, 10, 8), M('#ffd36b'), 0, 0.5, 0, g); }, 'musicbox');
    this.prop(R, 'Peluche', 3.0, 2.68, -4.6, (g) => { const b = M('#9fd8ff'); this.mesh(new THREE.SphereGeometry(0.2, 16, 12), b, 0, 0.2, 0, g); this.mesh(new THREE.SphereGeometry(0.16, 16, 12), b, 0, 0.48, 0, g); for (const s of [-1, 1]) this.mesh(new THREE.SphereGeometry(0.06, 10, 8), b, s * 0.12, 0.62, 0, g); }, 'plush');
    const frame = this.mesh(roundBox(1.1, 1.3, 0.1, 0.06), M('#ffd36b'), -2.6, 3.6, -4.8, R.group); const art = this.mesh(new THREE.PlaneGeometry(0.85, 1.05), new THREE.MeshStandardMaterial({ map: canvasTex(128, 160, (c) => { c.fillStyle = '#fff8ec'; c.fillRect(0, 0, 128, 160); c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(90, 40, 18, 0, TAU); c.fill(); c.fillStyle = '#ffd89c'; c.beginPath(); c.arc(56, 104, 30, 0, TAU); c.fill(); c.fillStyle = '#2b1d3a'; c.fillRect(44, 98, 5, 7); c.fillRect(64, 98, 5, 7); c.strokeStyle = '#7fcf9a'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 146); c.lineTo(128, 146); c.stroke(); }) }), -2.6, 3.6, -4.66, R.group, false); R.art = art; R.frame = frame;
    this.prop(R, 'Plante', 4.3, 0, -2.6, (g) => { this.mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.7, 20), M('#ff9f7a'), 0, 0.35, 0, g); for (let i = 0; i < 7; i++) { const l = this.mesh(new THREE.SphereGeometry(0.28, 12, 8), M('#5fce8a'), Math.cos(i) * 0.25, 1.0 + (i % 3) * 0.25, Math.sin(i) * 0.25, g); l.scale.set(0.6, 1.3, 0.35); l.rotation.z = Math.cos(i) * 0.6; } }, 'plant');
    this.prop(R, 'Coffre à jouets', -4.2, 0, -1.6, (g) => { this.mesh(roundBox(1.3, 0.9, 0.9, 0.14), M('#7fd8c3'), 0, 0.45, 0, g); this.mesh(roundBox(1.4, 0.2, 1.0, 0.1), M('#ffd36b'), 0, 0.95, 0, g); }, 'chest');
    // Suspension
    const pend = new THREE.Group(); pend.position.set(0, 7.4, -1); R.group.add(pend); this.mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.2, 4), M('#ffffff'), 0, -0.6, 0, pend, false); this.mesh(new THREE.ConeGeometry(0.55, 0.5, 24, 1, true), M('#6fa8ff', { extra: { side: THREE.DoubleSide } }), 0, -1.35, 0, pend, false); R.pendant = pend;
  }
  buildJeux(R) {
    const M = (c, o) => this.mat(c, o); const cols = ['#ff7aa2', '#ffd36b', '#7fd8ff', '#9fe39a', '#c9a8ff'];
    this.prop(R, 'Tour de cubes', -2.4, 0, -3, (g) => { for (let i = 0; i < 5; i++) { const b = this.mesh(roundBox(0.7, 0.7, 0.7, 0.12), M(cols[i]), Math.sin(i * 2) * 0.08, 0.35 + i * 0.7, 0, g); b.rotation.y = i * 0.35; b.userData.block = i; } }, 'blocks');
    this.prop(R, 'Cheval à bascule', 2.5, 0, -3, (g) => { const rk = new THREE.Group(); g.add(rk); rk.name = 'rock'; const arc = this.mesh(new THREE.TorusGeometry(1.1, 0.08, 8, 30, Math.PI * 0.7), M('#ff9f6b'), 0, 1.15, 0, rk); arc.rotation.z = Math.PI + Math.PI * 0.15; this.mesh(roundBox(1.4, 0.55, 0.5, 0.2), M('#fff1c2'), 0, 0.85, 0, rk); this.mesh(roundBox(0.5, 0.8, 0.45, 0.2), M('#fff1c2'), 0.6, 1.4, 0, rk); this.mesh(roundBox(0.3, 0.5, 0.48, 0.1), M('#ff7aa2'), 0.45, 1.55, 0, rk); for (const s of [-1, 1]) this.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 8), M('#ff9f6b'), s * 0.45, 0.45, 0, rk); }, 'horse');
    this.prop(R, 'Ballon', -1.6, 0.45, -1.2, (g) => { const b = this.mesh(new THREE.SphereGeometry(0.45, 28, 20), M('#ff7aa2', { rough: 0.35 }), 0, 0, 0, g); const st = this.mesh(new THREE.TorusGeometry(0.45, 0.06, 8, 32), M('#ffffff'), 0, 0, 0, g); st.rotation.y = Math.PI / 2; }, 'ball');
    this.prop(R, 'Xylophone', 1.9, 0, -1.5, (g) => { this.mesh(roundBox(1.6, 0.2, 0.8, 0.08), M('#ffffff'), 0, 0.3, 0, g); cols.forEach((c, i) => this.mesh(roundBox(0.24, 0.1, 0.7 - i * 0.08, 0.04), M(c), -0.6 + i * 0.3, 0.45, 0, g)); }, 'xylo');
    this.prop(R, 'Toupie', 4.2, 0, -2.2, (g) => { const t = new THREE.Group(); t.name = 'top'; g.add(t); this.mesh(new THREE.ConeGeometry(0.4, 0.5, 20), M('#c9a8ff'), 0, 0.3, 0, t).rotation.x = Math.PI; this.mesh(new THREE.SphereGeometry(0.4, 20, 10, 0, TAU, 0, Math.PI / 2), M('#ffd36b'), 0, 0.55, 0, t); this.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), M('#ffffff'), 0, 0.85, 0, t); }, 'top');
    // Guirlande de fanions
    for (let i = 0; i < 11; i++) { const k = i / 10; const f = this.mesh(new THREE.ConeGeometry(0.22, 0.45, 3), M(cols[i % 5]), lerp(-5, 5, k), 6.2 - Math.sin(k * Math.PI) * 0.6, -4.7, R.group, false); f.rotation.z = Math.PI; }
  }
  buildSerre(R) {
    const M = (c, o) => this.mat(c, o);
    this.prop(R, 'Fontaine', 2.4, 0, -2.8, (g) => { this.mesh(new THREE.CylinderGeometry(1, 1.1, 0.5, 28), M('#e8f4ff'), 0, 0.25, 0, g); const w = this.mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 28), new THREE.MeshStandardMaterial({ color: 0x8fd8ff, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 }), 0, 0.5, 0, g, false); w.name = 'water'; this.mesh(new THREE.CylinderGeometry(0.12, 0.18, 1, 12), M('#e8f4ff'), 0, 0.9, 0, g); this.mesh(new THREE.SphereGeometry(0.35, 18, 10, 0, TAU, 0, Math.PI / 2), M('#e8f4ff'), 0, 1.35, 0, g).rotation.x = Math.PI; }, 'fountain');
    const flower = (g, col) => { this.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), M('#5fce8a'), 0, 0.4, 0, g); for (let i = 0; i < 6; i++) { const p = this.mesh(new THREE.SphereGeometry(0.13, 10, 8), M(col), Math.cos((i / 6) * TAU) * 0.15, 0.85, Math.sin((i / 6) * TAU) * 0.15, g); p.scale.set(1, 0.5, 1); } this.mesh(new THREE.SphereGeometry(0.09, 10, 8), M('#ffd36b'), 0, 0.88, 0, g); };
    this.prop(R, 'Fleurs', -2.4, 0, -2.6, (g) => { this.mesh(roundBox(1.8, 0.5, 0.8, 0.12), M('#ff9f7a'), 0, 0.25, 0, g); ['#ff7aa2', '#c9a8ff', '#ffd36b', '#7fd8ff'].forEach((c, i) => { const f = new THREE.Group(); f.position.set(-0.6 + i * 0.4, 0.4, 0); g.add(f); flower(f, c); }); }, 'flowers');
    this.prop(R, 'Grande plante', -4.3, 0, -3.4, (g) => { this.mesh(new THREE.CylinderGeometry(0.55, 0.42, 0.9, 20), M('#7fd8ff'), 0, 0.45, 0, g); for (let i = 0; i < 9; i++) { const l = this.mesh(new THREE.SphereGeometry(0.45, 12, 8), M('#3fbf6a'), Math.cos(i * 1.3) * 0.3, 1.4 + (i % 4) * 0.35, Math.sin(i * 1.3) * 0.3, g); l.scale.set(0.5, 1.5, 0.25); l.rotation.z = Math.cos(i * 1.3) * 0.7; l.rotation.x = Math.sin(i * 1.3) * 0.5; } }, 'bigplant');
    this.prop(R, 'Lanterne', 4.2, 0, -1.6, (g) => { this.mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8), M('#ffffff'), 0, 0.8, 0, g); const l = this.mesh(roundBox(0.5, 0.6, 0.5, 0.12), new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffc96b, emissiveIntensity: 0.8 }), 0, 1.9, 0, g); l.name = 'lantern'; }, 'lantern');
    this.prop(R, 'Banc', -1.4, 0, -4.1, (g) => { this.mesh(roundBox(2, 0.18, 0.7, 0.08), M('#ffffff'), 0, 0.6, 0, g); this.mesh(roundBox(2, 0.6, 0.12, 0.06), M('#ffffff'), 0, 1.0, -0.3, g); for (const s of [-1, 1]) this.mesh(roundBox(0.12, 0.6, 0.6, 0.04), M('#ffffff'), s * 0.85, 0.3, 0, g); }, 'bench');
  }

  show(id) { for (const k in this.rooms) this.rooms[k].group.visible = k === id; this.current = this.rooms[id]; this.props = this.current.props; this.lamp.position.set(id === 'chambre' ? 2.6 : 4.2, id === 'chambre' ? 1.6 : 1.9, id === 'chambre' ? -3.5 : -1.6); this.lampOn = id !== 'jeux'; this.drawSky(true); }

  /** Palier (0..6) : couleurs, lumière, brouillard, ciel, désagrégation. */
  setLevel(lv, s) {
    this.lv = lv; this.s = s; const k = clamp(lv / 6); const purple = clamp((lv - 1.5) / 3); const black = clamp((lv - 4) / 2.2);
    for (const m of this.tinted) { const c = m.userData.base.clone(); const hsl = {}; c.getHSL(hsl); c.setHSL(lerp(hsl.h, 0.76, purple * 0.5), hsl.s * (1 - purple * 0.35), hsl.l * (1 - purple * 0.25)); c.lerp(DARK[0], black * 0.75); if (s?.gilded) c.lerp(new THREE.Color('#ffcf5a'), 0.45); m.color.copy(c); if (s?.gilded) { m.metalness = 0.6; m.roughness = 0.25; } }
    const bg = new THREE.Color('#ffd9e6').lerp(new THREE.Color('#8f86d6'), purple * 0.6).lerp(new THREE.Color('#0a0614'), black); this.scene.background = bg; this.scene.fog.color.copy(bg);
    this.base.hemi = lerp(1.9, 0.7, k); this.hemi.color.set('#ffffff').lerp(new THREE.Color('#b8a6ff'), purple); this.hemi.groundColor.set('#ffe6f0').lerp(new THREE.Color('#2a1640'), black);
    this.base.sun = lerp(2.3, 0.9, k); this.sun.color.set('#ffffff').lerp(new THREE.Color('#c8a8ff'), purple).lerp(new THREE.Color('#ff6aa8'), black * 0.5);
    for (const R of Object.values(this.rooms)) { const evil = (s?.wallEyes || lv > 5.2); const tex = evil ? (R.eyeTex ||= canvasTex(256, 256, PATTERNS.eyes)) : R.wallTex; if (R.wallMat.map !== tex) { R.wallMat.map = tex; R.wallMat.needsUpdate = true; } }
    this.starsVisible = Math.max(0, this.starCount - (s?.starsGone || 0) * 40); this.stars.geometry.setDrawRange(0, this.starsVisible);
    this.engine.fxBase.wave = clamp((lv - 3) * 0.35, 0, 1.2); this.engine.fxBase.chroma = clamp((lv - 2.5) * 0.4, 0, 1.6); this.engine.fxBase.grain = clamp((lv - 3.5) * 0.03, 0, 0.09); this.engine.fxBase.desat = clamp((lv - 2) * 0.06, 0, 0.25); this.engine.fxBase.vignette = 0.3 + k * 0.45; this.engine.fxBase.glitch = lv > 5.5 ? 0.03 : 0;
    this.drawSky(true); this.syncCrystals(s);
  }
  drawSky(force) {
    const R = this.current; if (!R) return; const lv = this.lv; const g = R.skyCanvas.getContext('2d'); const W = 256, H = 256;
    const top = mix(hex('#7fd0ff'), hex('#2a1a5a'), clamp((lv - 1) / 3)); const bot = mix(hex('#fff0f7'), hex('#ff6aa8'), clamp((lv - 2) / 3)); const v = clamp((lv - 4.5) / 1.2);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgb(${mix(top, [5, 2, 12], v).map((x) => x | 0)})`); gr.addColorStop(1, `rgb(${mix(bot, [20, 6, 30], v).map((x) => x | 0)})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (lv < 4.5) { // jardin vu par la fenêtre (collines, arbres, maisonnette)
      g.fillStyle = `rgb(${mix(hex('#8fe08a'), hex('#4a3a7a'), clamp((lv - 2) / 2.5)).map((x) => x | 0)})`; g.beginPath(); g.moveTo(0, 200); g.quadraticCurveTo(80, 150, 160, 190); g.quadraticCurveTo(220, 170, 256, 185); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
      g.fillStyle = `rgba(255,255,255,${0.9 - lv * 0.2})`; for (const [x, y] of [[50, 60], [170, 90]]) { for (const [a, b, r] of [[0, 0, 22], [22, -8, 18], [40, 2, 16], [-18, 4, 14]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, TAU); g.fill(); } }
      if (lv < 2.5) { g.fillStyle = '#fff4b0'; g.beginPath(); g.arc(205, 45, 20, 0, TAU); g.fill(); }
      else { g.fillStyle = '#ffe9f0'; g.beginPath(); g.arc(205, 45, 20, 0, TAU); g.fill(); g.fillStyle = '#d2386c'; g.beginPath(); g.ellipse(205, 45, 5, 14, 0, 0, TAU); g.fill(); }
    } else { for (let i = 0; i < 60 - (this.s?.starsGone || 0) * 6; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.9})`; g.fillRect((i * 97) % 256, (i * 53) % 256, 2, 2); } }
    if (lv >= 2.6) { const n = Math.min(16, Math.floor((lv - 2.4) * 4)); const tt = this.t; for (let i = 0; i < n; i++) { const x = 22 + ((i * 83) % 212), y = 40 + ((i * 47) % 150); const o = Math.sin(tt * 0.6 + i * 1.9) > -0.25 ? 1 : 0.06; g.fillStyle = `rgba(255,255,255,${0.88 * o})`; g.beginPath(); g.ellipse(x, y, 8, 4.5 * o + 0.5, 0, 0, TAU); g.fill(); g.fillStyle = '#d2186c'; g.beginPath(); g.arc(x + Math.sin(tt + i) * 2.5, y, 2.4, 0, TAU); g.fill(); } }
    R.skyTex.needsUpdate = true;
    for (const w of R.windows) w.material.opacity = lv > 5.6 ? 1 - clamp((lv - 5.6) * 2) * 0.8 : 1;
  }
  syncCrystals(s) {
    if (!s) return; for (const R of Object.values(this.rooms)) { const want = Math.min(10, s.crystals || 0); while (R.crystals.children.length < want) { const i = R.crystals.children.length; const cl = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ color: pick([0x9fe8ff, 0xd6b8ff, 0xffb8e0]), roughness: 0.05, transmission: 0.6, thickness: 0.4, emissive: 0x6a3aff, emissiveIntensity: 0.25 });
      for (let j = 0; j < 4; j++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(rand(0.18, 0.35), 0), mat); c.scale.y = rand(2, 3.2); c.position.set(rand(-0.25, 0.25), 0.3, rand(-0.25, 0.25)); c.rotation.set(rand(-0.4, 0.4), rand(TAU), rand(-0.4, 0.4)); c.castShadow = true; cl.add(c); }
      const side = i % 2 ? 1 : -1; cl.position.set(side * rand(2.8, 4.6), 0, rand(-4.2, -2.2) + (i > 5 ? 1.6 : 0)); cl.scale.setScalar(0.001); cl.userData.grow = 0; R.crystals.add(cl); } }
  }

  tapProp(prop, fx, audio) {
    const u = prop.userData; u.squash = 1; const t = this.t; const p = prop.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1, 0));
    switch (u.tap) {
      case 'lamp': this.lampOn = !this.lampOn; audio.play('click'); fx.burst(p.clone().setY(1.6), 10, { shape: 'sparkle', color: 0xffe0a0, speed: 1.4, life: 0.8, size: 0.25 }); break;
      case 'bed': audio.play('boing'); fx.burst(p.clone().setY(1.4), 8, { shape: 'star', color: [0xfff1a8, 0xffffff], speed: 2, life: 0.9, size: 0.25 }); break;
      case 'musicbox': audio.play('musicbox'); for (let i = 0; i < 6; i++) setTimeout(() => fx.burst(p.clone().setY(3.3), 1, { shape: 'note', color: [0xff8fb8, 0x9fd8ff, 0xffd36b], speed: 0.6, up: 1, life: 1.6, size: 0.35, additive: false }), i * 180); break;
      case 'ball': u.bounce = 1.6; audio.play('boing'); break;
      case 'blocks': u.topple = 1; audio.play('blocks'); break;
      case 'horse': u.rock = 1.4; audio.play('creak'); break;
      case 'xylo': audio.play('xylo'); fx.burst(p.clone().setY(1), 6, { shape: 'note', color: [0xff7aa2, 0xffd36b, 0x7fd8ff], speed: 1, up: 1.2, life: 1.2, size: 0.3, additive: false }); break;
      case 'top': u.spin = 12; audio.play('whirr'); break;
      case 'fountain': audio.play('splash'); fx.burst(p.clone().setY(1.6), 30, { shape: 'dot', color: [0x9fe0ff, 0xffffff], speed: 2.6, up: 3, g: 7, drag: 0.6, life: 1.2, size: 0.16 }); break;
      case 'flowers': audio.play('bloom'); fx.burst(p.clone().setY(1.3), 14, { shape: 'heart', color: [0xff9fd0, 0xffd36b, 0xc9a8ff], speed: 1.4, up: 0.8, life: 1.4, size: 0.22, additive: false }); break;
      case 'lantern': audio.play('chime'); fx.burst(p.clone().setY(2), 16, { shape: 'sparkle', color: 0xffd98a, speed: 1.5, life: 1.2, size: 0.25 }); break;
      default: audio.play('pop'); fx.burst(p, 8, { shape: 'sparkle', color: 0xffffff, speed: 1.4, life: 0.8, size: 0.22 });
    }
  }

  // ---------- Anomalies (orbes à absorber) ----------
  spawnAnomaly() {
    const R = this.current; const sp = pick(R.spots).clone().add(new THREE.Vector3(rand(-0.6, 0.6), rand(0.2, 1.2), rand(0, 0.6)));
    const g = new THREE.Group(); g.position.copy(sp); R.group.add(g);
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ color: 0x1a0a2a, emissive: 0xb06cff, emissiveIntensity: 1.6, roughness: 0.2 })); g.add(core);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xc080ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, map: this.haloTex ||= canvasTex(64, 64, (c) => { const gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); }) })); halo.scale.setScalar(1.1); g.add(halo);
    const gold = Math.random() < 0.12; if (gold) { core.material.emissive.set(0xffd84d); core.material.color.set(0x4a3400); halo.material.color.set(0xffd84d); }
    const a = { g, core, halo, t: 0, life: rand(11, 16), gold, room: R.id, seed: rand(TAU) }; this.anoms.push(a); return a;
  }
  flicker(sec = 0.7) { this.flickT = sec; }
  showShadow(dur = 1.4, side = 0) {
    const f = this.shadowFig; const x = side || (Math.random() < 0.5 ? -4.4 : 4.4); f.position.set(x, 1.5, -3.6); f.scale.set(1.5 * (x > 0 ? -1 : 1), 3, 1); f.visible = true; f.material.opacity = 0;
    f.material.opacity = 0.95; setTimeout(() => (f.material.opacity = 0.0), dur * 1000); setTimeout(() => (f.visible = false), dur * 1000 + 300);
  }
  removeAnomaly(a) { a.g.parent?.remove(a.g); this.anoms = this.anoms.filter((x) => x !== a); }

  update(dt, t, creaturePos) {
    this.t = t; const R = this.current; if (!R) return;
    if (this.flickT > 0) { this.flickT -= dt; this.flick = Math.random() < 0.5 ? 0.9 : 0.05; } else this.flick = 0;
    const dim = (1 - this.blackout) * (1 - this.flick);
    if (!this.eclipse) { this.hemi.intensity = this.base.hemi * dim; this.sun.intensity = this.base.sun * dim; this.fill.intensity = 0.5 * dim; }
    if (this.lv >= 2.6) { this.skyT -= dt; if (this.skyT <= 0) { this.skyT = 0.45; this.drawSky(); } }
    // Lampe
    const lampI = this.lampOn ? (R.id === 'chambre' ? 2.2 : 1.6) * (this.lv > 2.5 && Math.sin(t * 13) > 0.93 ? 0.2 : 1) : 0; this.lamp.intensity = lerp(this.lamp.intensity, lampI * dim, 0.3);
    if (R.bulb) R.bulb.material.emissiveIntensity = this.lampOn ? 1.4 : 0.1;
    // Objets : squash, rebonds, bascule…
    for (const p of R.props) { const u = p.userData;
      if (u.squash > 0) { u.squash = Math.max(0, u.squash - dt * 3); const s = Math.sin(u.squash * Math.PI * 3) * u.squash * 0.18; p.scale.set(1 + s, 1 - s, 1 + s); }
      if (u.bounce > 0) { u.bounce -= dt; p.position.y = u.base.y + Math.abs(Math.sin(u.bounce * 6)) * u.bounce * 1.2; p.rotation.x += dt * 6; }
      if (u.rock > 0) { u.rock = Math.max(0, u.rock - dt * 0.6); const rk = p.getObjectByName('rock'); if (rk) rk.rotation.z = Math.sin(t * 6) * 0.3 * u.rock; }
      if (u.spin > 0) { u.spin = Math.max(0, u.spin - dt * 3); const tp = p.getObjectByName('top'); if (tp) { tp.rotation.y += u.spin * dt; tp.rotation.z = Math.sin(t * 9) * 0.05 * (1 + (12 - u.spin) * 0.05); } }
      if (u.topple > 0) { u.topple = Math.max(0, u.topple - dt * 0.7); p.children.forEach((b, i) => { if (b.userData.block === undefined) return; const k = Math.sin(Math.min(1, (1 - u.topple) * 2) * Math.PI); b.position.x = Math.sin(i * 2) * 0.08 + k * (i * 0.25) * (i % 2 ? 1 : -1); b.rotation.z = k * i * 0.25; }); }
      if (u.tap === 'fountain') { const w = p.getObjectByName('water'); if (w) w.position.y = 0.5 + Math.sin(t * 3) * 0.015; }
      if (u.tap === 'plant' || u.tap === 'bigplant' || u.tap === 'flowers') p.rotation.z = Math.sin(t * 1.3 + u.base.x) * 0.02 + (this.lv > 3 ? Math.sin(t * 2.5) * 0.03 : 0);
      // Gravité capricieuse aux paliers élevés : les objets flottent un peu
      if (this.lv > 4 && u.bounce <= 0 && u.tap !== 'bed' && u.tap !== 'fountain') p.position.y = u.base.y + Math.max(0, Math.sin(t * 0.7 + u.base.x) * 0.25 + (this.lv - 4) * 0.15) * (this.gravOff ? 3 : 1);
    }
    if (R.pendant) R.pendant.rotation.z = Math.sin(t * 0.8) * 0.05 * (1 + this.lv);
    if (R.frame) R.frame.rotation.z = R.art.rotation.z = this.lv > 2 ? Math.min(0.25, (this.lv - 2) * 0.06) : 0;
    // Cristaux qui poussent
    for (const c of R.crystals.children) { c.userData.grow = Math.min(1, c.userData.grow + dt * 0.4); const k = c.userData.grow; c.scale.setScalar(k < 1 ? Math.max(0.001, 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2) : 1 + Math.sin(t * 2 + c.position.x) * 0.02); }
    // Désagrégation des murs (Effondrement → Néant)
    const crumble = clamp((this.lv - 4.8) / 1.4) * (this.s?.crumbleBoost ? 1.2 : 1); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), e = new THREE.Euler(); let dirty = false;
    if (crumble > 0 || R.wasCrumbled) { R.wasCrumbled = crumble > 0; R.tiles.forEach((tl, i) => { const gone = tl.order < crumble * 0.85; const k = gone ? clamp((crumble * 0.85 - tl.order) * 6) : 0; const d = k * (3 + tl.order * 6) + (gone ? Math.sin(t * 0.5 + i) * 0.15 : 0);
      const p = tl.home.clone().addScaledVector(tl.drift, d); e.set(tl.r.x + tl.spin.x * k * 2 + (gone ? t * 0.1 * tl.spin.x : 0), tl.r.y + tl.spin.y * k * 2, tl.r.z + tl.spin.z * k * 2); m4.compose(p, q.setFromEuler(e), one.clone().multiplyScalar(1 - k * 0.3)); R.im.setMatrixAt(i, m4); dirty = true; }); if (dirty) R.im.instanceMatrix.needsUpdate = true; }
    this.stars.rotation.y = Math.sin(t * 0.02) * 0.05;
    // Anomalies : pulsation
    for (const a of this.anoms) { a.t += dt; const k = Math.min(1, a.t * 2.5); a.g.scale.setScalar(k * (1 + Math.sin(t * 5 + a.seed) * 0.1)); a.core.rotation.x += dt * 1.3; a.core.rotation.y += dt * 1.7; a.g.position.y += Math.sin(t * 2 + a.seed) * dt * 0.1; a.halo.material.opacity = 0.5 + Math.sin(t * 4 + a.seed) * 0.25; a.g.visible = a.room === R.id && (a.life > 3.5 || Math.sin(t * 22) > 0); a.life -= dt; if (a.life <= 0) a.expired = true; }
    for (const a of this.anoms.filter((x) => x.expired)) { this.engine.particles.burst(a.g.getWorldPosition(new THREE.Vector3()), 8, { shape: 'dot', color: 0x6b3aa8, speed: 1, life: 0.5, size: 0.15 }); this.removeAnomaly(a); }
  }
}
export { roundBox, canvasTex };
