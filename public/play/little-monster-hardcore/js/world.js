// La chambre : meubles arrondis, couleurs chaudes, lumière douce. Elle reste kawaii quoi qu'il arrive :
// seuls le ciel derrière la fenêtre (jour → nuit étoilée) et le dessin d'enfant accroché au mur suivent les stades.
import { THREE } from './engine.js';
import { TAU, clamp, lerp } from './util.js';

export function roundBox(w, h, d, r = 0.12, seg = 3) {
  const s = new THREE.Shape(); const x = -w / 2 + r, y = -h / 2 + r, W = w - 2 * r, H = h - 2 * r;
  s.moveTo(x, y - r); s.lineTo(x + W, y - r); s.quadraticCurveTo(x + W + r, y - r, x + W + r, y); s.lineTo(x + W + r, y + H); s.quadraticCurveTo(x + W + r, y + H + r, x + W, y + H + r); s.lineTo(x, y + H + r); s.quadraticCurveTo(x - r, y + H + r, x - r, y + H); s.lineTo(x - r, y); s.quadraticCurveTo(x - r, y - r, x, y - r);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98, bevelSegments: seg, curveSegments: 6 }); g.translate(0, 0, -(d - 2 * r) / 2); g.computeVertexNormals(); return g;
}
export function canvasTex(w, h, fn, repeat) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); } return t; }

const SKY = [ // haut, bas, soleil/lune
  ['#7fd0ff', '#fff0f7', 'sun'], ['#8fc8ff', '#ffe3c2', 'sun'], ['#ffb36b', '#ffd6ea', 'sunset'], ['#b48cff', '#ff9fc8', 'sunset'], ['#3a2a7a', '#9a6ad0', 'moon'], ['#24185a', '#6a3aa0', 'moon'],
];

export class World {
  constructor(engine) {
    this.engine = engine; this.scene = engine.scene; this.t = 0; this.stage = 1; this.anim = [];
    this.scene.background = new THREE.Color('#ffd9e6'); this.scene.fog = new THREE.Fog('#ffd9e6', 30, 60);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffe6f0, 1.9); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.2); this.sun.position.set(4, 12, 9); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 12; sc.bottom = -3; sc.near = 1; sc.far = 40; this.sun.shadow.bias = -0.0005; this.sun.shadow.radius = 4; this.scene.add(this.sun);
    this.fill = new THREE.DirectionalLight(0xc8d8ff, 0.55); this.fill.position.set(-6, 4, 6); this.scene.add(this.fill);
    this.lamp = new THREE.PointLight(0xffc98a, 0, 9, 1.4); this.lamp.position.set(4.2, 2.2, -3.2); this.scene.add(this.lamp);
    this.room = new THREE.Group(); this.scene.add(this.room); this.build();
  }
  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.55, metalness: 0, ...o.extra }); }
  mesh(geo, mat, x, y, z, parent = this.room, shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; }

  build() {
    const M = (c, o) => this.mat(c, o); const g = this.room;
    // Sol en parquet clair + tapis rond
    const ftex = canvasTex(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f6c08e' : '#f0b47f'; c.fillRect(0, i * 32, 256, 32); c.fillStyle = 'rgba(120,60,20,0.16)'; c.fillRect(0, i * 32 + 30, 256, 2); c.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); } }, [7, 6]);
    const floor = this.mesh(new THREE.PlaneGeometry(30, 24), M(0xffffff, { rough: 0.7, extra: { map: ftex } }), 0, 0, -1, g, false); floor.rotation.x = -Math.PI / 2;
    const rugT = canvasTex(256, 256, (c) => { ['#ff9fd0', '#ffd6ea', '#ff9fd0', '#fff0f7'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(128, 128, 126 - i * 30, 0, TAU); c.fill(); }); });
    const rug = this.mesh(new THREE.CircleGeometry(2.6, 48), M(0xffffff, { rough: 0.9, extra: { map: rugT, transparent: true } }), 0, 0.012, -1.2, g, false); rug.rotation.x = -Math.PI / 2; rug.scale.y = 0.6;
    // Murs : papier peint étoilé + soubassement rayé + plinthe. Très hauts pour le cadrage vertical du téléphone.
    const wp = canvasTex(256, 256, (c, w) => { c.fillStyle = '#ffc8d6'; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(255,255,255,0.55)'; const st = (x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); }; st(64, 64, 22); st(192, 192, 22); c.fillStyle = 'rgba(255,240,180,0.6)'; c.beginPath(); c.arc(192, 64, 8, 0, TAU); c.arc(64, 192, 8, 0, TAU); c.fill(); }, [7, 8]);
    const ws = canvasTex(128, 128, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffe7b8' : '#fff4dc'; c.fillRect(i * 16, 0, 16, 128); } }, [12, 1]);
    const wpGlow = canvasTex(256, 256, (c, w) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, w); c.fillStyle = '#fff8c8'; const st = (x, y, r) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.fill(); }; st(64, 64, 22); st(192, 192, 22); }, [7, 8]);
    const wallM = M(0xffffff, { rough: 0.85, extra: { map: wp, emissiveMap: wpGlow, emissive: 0xfff2b0, emissiveIntensity: 0 } }); this.wallM = wallM; const wsM = M(0xffffff, { rough: 0.8, extra: { map: ws } });
    this.mesh(new THREE.PlaneGeometry(16, 16), wallM, 0, 8, -5, g, false); this.mesh(new THREE.PlaneGeometry(16, 2.2), wsM, 0, 1.1, -4.98, g, false);
    for (const sd of [-1, 1]) { const w = this.mesh(new THREE.PlaneGeometry(12, 16), wallM, sd * 7.5, 8, 1, g, false); w.rotation.y = -sd * Math.PI / 2; const b = this.mesh(new THREE.PlaneGeometry(12, 2.2), wsM, sd * 7.48, 1.1, 1, g, false); b.rotation.y = -sd * Math.PI / 2; }
    const trimM = M('#ffffff', { rough: 0.4 }); this.mesh(new THREE.BoxGeometry(16, 0.18, 0.1), trimM, 0, 2.2, -4.94, g, false); this.mesh(new THREE.BoxGeometry(16, 0.3, 0.12), trimM, 0, 0.15, -4.92, g, false);
    // Fenêtre (ciel animé)
    this.skyCanvas = document.createElement('canvas'); this.skyCanvas.width = 256; this.skyCanvas.height = 256; this.skyTex = new THREE.CanvasTexture(this.skyCanvas); this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.mesh(new THREE.PlaneGeometry(3, 3.2), new THREE.MeshBasicMaterial({ map: this.skyTex }), 0, 4.4, -4.97, g, false);
    const fr = new THREE.Group(); fr.position.set(0, 4.4, -4.9); g.add(fr); const frameM = M('#6fa8ff', { rough: 0.35 }); const t = 0.18;
    for (const [fx, fy, fw, fh] of [[0, 1.6, 3.2, t], [0, -1.6, 3.2, t], [-1.5, 0, t, 3.2], [1.5, 0, t, 3.2], [0, 0, t * 0.6, 3.2], [0, 0.3, 3, t * 0.6]]) this.mesh(roundBox(fw, fh, 0.22, 0.07), frameM, fx, fy, 0, fr);
    this.mesh(roundBox(3.7, 0.2, 0.55, 0.08), frameM, 0, -1.72, 0.22, fr);
    for (const sd of [-1, 1]) { const cu = this.mesh(roundBox(0.7, 3.8, 0.12, 0.05), M('#ffffff', { rough: 0.9 }), sd * 2.05, 0.1, 0.18, fr); cu.rotation.z = sd * 0.04; const tie = this.mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 16), M('#ff7aa2'), sd * 2.05, -0.5, 0.26, fr); tie.scale.y = 0.6; }
    // Lit
    const bed = new THREE.Group(); bed.position.set(-4.6, 0, -3.4); g.add(bed);
    this.mesh(roundBox(3, 0.6, 2.6, 0.2), M('#ffb36b'), 0, 0.45, 0, bed); this.mesh(roundBox(0.25, 1.9, 2.7, 0.12), M('#ffb36b'), -1.45, 1.0, 0, bed); this.mesh(roundBox(2.8, 0.35, 2.4, 0.17), M('#ffffff'), 0, 0.85, 0, bed);
    this.mesh(roundBox(1.9, 0.28, 2.45, 0.14), M('#6f9cff'), 0.45, 1.02, 0, bed); this.mesh(roundBox(0.7, 0.32, 1.3, 0.16), M('#ffe1f0'), -1, 1.12, 0, bed);
    // Table de nuit + lampe
    const nt = new THREE.Group(); nt.position.set(4.2, 0, -3.6); g.add(nt);
    this.mesh(roundBox(1.2, 1.0, 1, 0.16), M('#ffbf6b'), 0, 0.5, 0, nt); this.mesh(roundBox(1, 0.12, 0.1, 0.04), M('#ffe7b8'), 0, 0.6, 0.5, nt); this.mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.6, 12), M('#ffffff'), 0, 1.3, 0, nt);
    this.mesh(new THREE.CylinderGeometry(0.34, 0.5, 0.5, 20, 1, true), M('#ff8fb8', { extra: { side: THREE.DoubleSide } }), 0, 1.8, 0, nt);
    this.bulb = this.mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffc96b, emissiveIntensity: 0.2 }), 0, 1.62, 0, nt, false);
    // Étagères : boîte à musique, peluches, livres
    const shelf = (x, y, w) => this.mesh(roundBox(w, 0.14, 0.55, 0.06), M('#ffffff'), x, y, -4.72);
    shelf(4.4, 3.2, 2.4); shelf(-4.4, 5.6, 2.6); shelf(4.2, 7.4, 2.2);
    this.mesh(roundBox(0.5, 0.36, 0.36, 0.06), M('#ff9fd0'), 3.8, 3.45, -4.65); this.mesh(roundBox(0.54, 0.1, 0.4, 0.04), M('#ffd6ea'), 3.8, 3.68, -4.65);
    const plush = (x, y, col, s = 1) => { const b = M(col); const p = new THREE.Group(); p.position.set(x, y, -4.6); p.scale.setScalar(s); g.add(p); this.mesh(new THREE.SphereGeometry(0.22, 16, 12), b, 0, 0.22, 0, p); this.mesh(new THREE.SphereGeometry(0.18, 16, 12), b, 0, 0.52, 0, p); for (const sd of [-1, 1]) this.mesh(new THREE.SphereGeometry(0.07, 10, 8), b, sd * 0.13, 0.67, 0, p); return p; };
    plush(4.8, 3.27, '#9fd8ff'); plush(-3.8, 5.67, '#c9f7d8', 1.2); plush(3.6, 7.47, '#ffd36b');
    ['#ff7aa2', '#7fd8ff', '#ffd36b', '#9fe39a', '#c9a8ff'].forEach((c, i) => { const b = this.mesh(roundBox(0.18, 0.7 - (i % 2) * 0.12, 0.5, 0.04), M(c), -5.3 + i * 0.22, 6.0 - (i % 2) * 0.06, -4.65); b.rotation.z = i === 4 ? -0.25 : 0; });
    ['#ff9f6b', '#7fb8ff', '#ffe08a'].forEach((c, i) => this.mesh(roundBox(0.2, 0.6, 0.45, 0.04), M(c), 4.7 + i * 0.24, 7.78, -4.65));
    // Dessin d'enfant du monstre (il change avec les stades)
    this.drawing = document.createElement('canvas'); this.drawing.width = 192; this.drawing.height = 240; this.drawTex = new THREE.CanvasTexture(this.drawing); this.drawTex.colorSpace = THREE.SRGBColorSpace;
    this.mesh(roundBox(1.5, 1.8, 0.1, 0.06), M('#ffd36b'), -3.4, 3.4, -4.88); this.mesh(new THREE.PlaneGeometry(1.25, 1.55), new THREE.MeshStandardMaterial({ map: this.drawTex, roughness: 0.9 }), -3.4, 3.4, -4.82, g, false);
    const poster = canvasTex(160, 160, (c) => { c.fillStyle = '#fff8ec'; c.fillRect(0, 0, 160, 160); c.fillStyle = '#9fe39a'; c.beginPath(); c.arc(80, 170, 90, 0, TAU); c.fill(); c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(110, 50, 22, 0, TAU); c.fill(); c.fillStyle = '#ff9fd0'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(30 + i * 20, 100 + Math.sin(i) * 6, 7, 0, TAU); c.fill(); } });
    this.mesh(roundBox(1.4, 1.4, 0.08, 0.05), M('#7fd8c3'), 2.6, 9.4, -4.9); this.mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshStandardMaterial({ map: poster }), 2.6, 9.4, -4.84, g, false);
    // Horloge
    const ck = new THREE.Group(); ck.position.set(-1.6, 8.8, -4.85); g.add(ck); this.mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 32), M('#7fb8ff'), 0, 0, 0, ck).rotation.x = Math.PI / 2;
    this.mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.13, 32), M('#ffffff'), 0, 0, 0.01, ck).rotation.x = Math.PI / 2;
    this.hands = [0, 1].map((i) => { const h = new THREE.Group(); h.position.z = 0.09; ck.add(h); this.mesh(roundBox(0.06, i ? 0.36 : 0.26, 0.03, 0.01), M('#4a2a5e'), 0, i ? 0.16 : 0.11, 0, h, false); return h; });
    // Guirlande de fanions + mobile étoilé + suspension
    const cols = ['#ff7aa2', '#ffd36b', '#7fd8ff', '#9fe39a', '#c9a8ff'];
    this.fairy = []; for (let i = 0; i < 22; i++) { const k = i / 21; const b = this.mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: [0xffd36b, 0xff9fd0, 0x9fd8ff][i % 3], emissiveIntensity: 0.1 }), lerp(-6.8, 6.8, k), 11.5 - Math.sin(k * Math.PI) * 1.0, -4.7, g, false); this.fairy.push(b); }
    for (let i = 0; i < 15; i++) { const k = i / 14; const f = this.mesh(new THREE.ConeGeometry(0.24, 0.5, 3), M(cols[i % 5]), lerp(-6.5, 6.5, k), 11.2 - Math.sin(k * Math.PI) * 0.9, -4.75, g, false); f.rotation.z = Math.PI; }
    const mob = new THREE.Group(); mob.position.set(-1, 12.6, -2); g.add(mob); this.mobile = mob; this.mesh(new THREE.TorusGeometry(0.9, 0.04, 6, 30), M('#ffffff'), 0, 0, 0, mob, false).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; const sh = new THREE.Shape(); for (let j = 0; j < 10; j++) { const b = -Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? 0.1 : 0.24; sh.lineTo(Math.cos(b) * r, Math.sin(b) * r); } const st = this.mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), M(cols[i]), Math.cos(a) * 0.9, -0.9 - (i % 2) * 0.4, Math.sin(a) * 0.9, mob, false); this.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9 + (i % 2) * 0.4, 4), M('#ffffff'), Math.cos(a) * 0.9, -0.45 - (i % 2) * 0.2, Math.sin(a) * 0.9, mob, false); st.userData.spin = i; }
    // Plante et coffre à jouets
    const pl = new THREE.Group(); pl.position.set(6.2, 0, -2.4); g.add(pl); this.mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.7, 20), M('#ff9f7a'), 0, 0.35, 0, pl);
    for (let i = 0; i < 7; i++) { const l = this.mesh(new THREE.SphereGeometry(0.3, 12, 8), M('#5fce8a'), Math.cos(i) * 0.25, 1.0 + (i % 3) * 0.28, Math.sin(i) * 0.25, pl); l.scale.set(0.6, 1.3, 0.35); l.rotation.z = Math.cos(i) * 0.6; } this.plant = pl;
    const ch = new THREE.Group(); ch.position.set(-6.1, 0, -1.2); g.add(ch); this.mesh(roundBox(1.4, 0.9, 1.1, 0.14), M('#7fd8c3'), 0, 0.45, 0, ch); this.mesh(roundBox(1.5, 0.2, 1.2, 0.1), M('#ffd36b'), 0, 0.95, 0, ch);
    this.drawSky(); this.drawDrawing();
  }

  /** Stade : seuls le dessin et une teinte du ciel nocturne changent. La chambre reste chaleureuse. */
  setStage(n) { this.stage = n; this.drawSky(); this.drawDrawing(); }
  /** Heure (f : 0 = 6 h, 1 = 6 h le lendemain) : soleil qui se lève et se couche, lampe, guirlande, étoiles qui brillent. */
  setTime(f) {
    this.f = f; const h = (6 + f * 24) % 24; const day = clamp(Math.sin(((h - 6) / 14.5) * Math.PI), 0, 1); const dusk = clamp(1 - Math.abs(h - 19.5) / 2.2) + clamp(1 - Math.abs(h - 6.5) / 1.6) * 0.6; const night = h >= 20.5 || h < 5.5 ? 1 : h >= 19.5 ? (h - 19.5) : h < 6.5 ? 6.5 - h : 0;
    this.night = clamp(night); const ang = ((h - 6) / 14.5) * Math.PI; this.sun.position.set(Math.cos(ang) * -10, 4 + Math.sin(ang) * 9, 9);
    this.sun.intensity = 0.95 + day * 1.3; this.sun.color.set('#ffffff').lerp(new THREE.Color('#ffb07a'), clamp(dusk)).lerp(new THREE.Color('#ffd8f4'), this.night * 0.6);
    this.hemi.intensity = 1.6 + day * 0.35; this.hemi.color.set('#ffffff').lerp(new THREE.Color('#ffd6c8'), clamp(dusk) * 0.6).lerp(new THREE.Color('#ffe0f4'), this.night * 0.5); this.hemi.groundColor.set('#ffe6f0').lerp(new THREE.Color('#e0c8ff'), this.night * 0.5);
    const bg = new THREE.Color('#ffd9e6').lerp(new THREE.Color('#ffc4a0'), clamp(dusk) * 0.4).lerp(new THREE.Color('#b8a0e8'), this.night * 0.5); this.scene.background = bg; this.scene.fog.color.copy(bg);
    this.lampOn = h >= 18.5 || h < 6.5; this.wallM.emissiveIntensity = this.night * 0.55; for (const b of this.fairy) b.material.emissiveIntensity = 0.1 + this.night * 1.6;
    this.skyKey = Math.round(f * 96);
  }
  drawSky() {
    const g = this.skyCanvas.getContext('2d'); const W = 256, H = 256; const t = this.t; const h = (6 + (this.f ?? 0.2) * 24) % 24; const n = this.night ?? 0; const dusk = clamp(1 - Math.abs(h - 19.5) / 2.2) + clamp(1 - Math.abs(h - 6.5) / 1.6);
    const top = new THREE.Color('#7fd0ff').lerp(new THREE.Color('#ff9f7a'), clamp(dusk) * 0.7).lerp(new THREE.Color(this.stage >= 5 ? '#2a1a6a' : '#24306a'), n); const bot = new THREE.Color('#fff0f7').lerp(new THREE.Color('#ffd08a'), clamp(dusk)).lerp(new THREE.Color(this.stage >= 5 ? '#7a3aa8' : '#5a5aa8'), n);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(1, '#' + bot.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (n > 0.3) { for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(255,255,255,${(0.3 + 0.6 * Math.abs(Math.sin(t * 0.8 + i))) * n})`; g.fillRect((i * 97) % 256, (i * 53) % 170, 2, 2); } const wink = this.wink > 0 ? Math.abs(Math.sin(this.wink * 6)) : 1; g.fillStyle = '#fff6d8'; g.beginPath(); g.ellipse(190, 60, 26, 26 * wink, 0, 0, TAU); g.fill(); if (wink > 0.5) { g.fillStyle = '#' + top.getHexString(); g.beginPath(); g.arc(202, 52, 22, 0, TAU); g.fill(); } }
    if (n < 0.8) { const sunY = 200 - clamp(Math.sin(((h - 6) / 14.5) * Math.PI)) * 160; g.fillStyle = dusk > 0.3 ? '#ffd08a' : '#fff4b0'; g.globalAlpha = 1 - n; g.beginPath(); g.arc(70, sunY, 22, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; for (const [x, y] of [[50 + Math.sin(t * 0.05) * 20, 60], [150 + Math.sin(t * 0.04 + 2) * 20, 100]]) for (const [a, b, r] of [[0, 0, 22], [22, -8, 18], [40, 2, 16], [-18, 4, 14]]) { g.beginPath(); g.arc(x + a, y + b, r, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    g.fillStyle = n > 0.5 ? '#4a4a8a' : '#8fe08a'; g.beginPath(); g.moveTo(0, 210); g.quadraticCurveTo(80, 165, 160, 200); g.quadraticCurveTo(220, 182, 256, 195); g.lineTo(256, 256); g.lineTo(0, 256); g.fill();
    g.fillStyle = n > 0.5 ? '#ffe08a' : '#ffffff'; g.fillRect(40, 196, 26, 20); g.fillStyle = '#ff7aa2'; g.beginPath(); g.moveTo(36, 198); g.lineTo(53, 182); g.lineTo(70, 198); g.fill();
    this.skyTex.needsUpdate = true;
  }
  /** Dessin d'enfant de la créature : il se gâte un peu à chaque stade (traits rayés, larmes, gribouillis). */
  drawDrawing() {
    const g = this.drawing.getContext('2d'); const W = 192, H = 240, n = this.stage; g.fillStyle = '#fffdf6'; g.fillRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
    g.fillStyle = '#9fe39a'; g.fillRect(0, 200, W, 40); g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(160, 34, 18, 0, TAU); g.fill();
    const col = ['#ffd36b', '#ff9fd0', '#c9a8ff', '#a58fdc', '#7a4aa8', '#c9a3b4'][n - 1]; g.lineWidth = 5; g.strokeStyle = '#4a2a5e'; g.fillStyle = col;
    if (n <= 4) { g.beginPath(); g.ellipse(96, 150, 48, 44, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.ellipse(96, 96, 52, 42, 0, 0, TAU); g.fill(); g.stroke(); if (n < 4) for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(96 + sd * 40, 54, 12, 24, sd * 0.4, 0, TAU); g.fill(); g.stroke(); } }
    else if (n === 5) { g.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU, r = 50 + Math.sin(i * 2.7) * 10; g.lineTo(96 + Math.cos(a) * r, 140 + Math.sin(a) * r * 0.8); } g.fill(); g.stroke(); }
    else { g.strokeStyle = '#4a2a5e'; g.lineWidth = 3; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(60 + Math.random() * 72, 110 + Math.random() * 70); g.lineTo(60 + Math.random() * 72, 110 + Math.random() * 70); g.stroke(); } }
    const ey = n === 5 ? 132 : 92; g.fillStyle = '#2b1d3a'; for (const sd of [-1, 1]) { g.beginPath(); g.arc(96 + sd * 20, ey, n === 2 && sd < 0 ? 10 : 7, 0, TAU); g.fill(); }
    g.lineWidth = 4; g.beginPath(); if (n <= 1) g.arc(96, ey + 14, 12, 0.2, Math.PI - 0.2); else { g.moveTo(84, ey + 22); g.lineTo(108, ey + 20); } g.stroke();
    if (n >= 3) { g.strokeStyle = '#ff3da8'; g.lineWidth = 3; g.beginPath(); g.moveTo(70, 70); g.lineTo(84, 100); g.lineTo(76, 130); g.stroke(); }
    if (n >= 2) { g.fillStyle = '#7fc8ff'; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(96 + sd * 20, ey + 18, 3, 8, 0, 0, TAU); g.fill(); } }
    g.fillStyle = '#ff7aa2'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText(n <= 2 ? 'MON AMI ♥' : n <= 4 ? 'MON AMI' : 'TOUJOURS ♥', 96, 228);
    if (n >= 4) { g.fillStyle = '#ffd36b'; for (const [x, y] of [[40, 70], [150, 80], [36, 150], [158, 160]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 4 : 10; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); } }
    this.drawTex.needsUpdate = true;
  }

  update(dt, t) {
    this.t = t; const d = new Date(); const hh = (6 + (this.f ?? 0) * 24) % 24; this.hands[0].rotation.z = -((hh % 12) / 12) * TAU; this.hands[1].rotation.z = -((hh % 1)) * TAU;
    this.mobile.rotation.y += dt * 0.25; this.plant.rotation.z = Math.sin(t * 1.3) * 0.02; if (this.wink > 0) this.wink -= dt;
    this.lamp.intensity = lerp(this.lamp.intensity, this.lampOn ? 2.6 : 0, 0.05); this.bulb.material.emissiveIntensity = this.lampOn ? 1.5 : 0.2;
    this.skyT = (this.skyT || 0) - dt; if (this.skyT <= 0) { this.skyT = 0.4; this.drawSky(); }
  }
}
