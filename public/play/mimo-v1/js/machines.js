// Les huit machines de l'atelier de Mimo. Chacune : un mécanisme visible, un gros bouton rond (ou un entonnoir),
// une animation propre, un effet réel sur les matériaux de Mimo (tissu, mousse, rivets, cœur mécanique).
import { THREE } from './engine.js';
import { rbox, mesh, tex } from './room.js';
import { PARTS, PART_NAME } from './mimo.js';
import { UPGRADES, recRate } from './data.js';
import { clamp, lerp, rand, ease, easeInOut, TAU } from './util.js';
import { line } from './story.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
const METAL = () => new THREE.MeshStandardMaterial({ color: '#d6dce6', roughness: 0.3, metalness: 0.6 });
// Palette « atelier de cauchemar » : acier sombre, rouille, rouge sang, bandes de danger. La chambre, elle, reste mignonne.
const PAL = { mint: '#3f4f4a', sky: '#3a4a5e', lilac: '#4a3f58', coral: '#7a2e2a', butter: '#9a7420', pink: '#5e2a36', peach: '#6a5040', blue: '#2a3448' };
const TERROR = { happy: 0, eyeOpen: 1.45, pupil: 0.4, tears: 1, mouth: 1, brow: -1, sweat: 1, smile: -0.6 };
const SOB = { happy: 0, eyeOpen: 0.8, pupil: 0.7, tears: 1, mouth: 0.35, brow: -0.9, smile: -0.5, sweat: 0.4 };
const hazardTex = tex(64, 64, (c) => { c.fillStyle = '#ffcc1a'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#1a1a1a'; for (let i = -64; i < 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 16, 0); c.lineTo(i + 16 - 64, 64); c.lineTo(i - 64, 64); c.fill(); } }, [3, 1]);
const STEEL = () => new THREE.MeshStandardMaterial({ color: '#c8ccd4', roughness: 0.25, metalness: 0.85 });

class Machine {
  constructor(G, def) {
    this.G = G; this.def = def; this.id = def.id; this.x = def.x; this.g = new THREE.Group(); this.g.position.x = this.x; G.E.scene.add(this.g); this.busy = false; this.autoT = 0; this.segs = []; this.runT = 0;
    this.build(); this.sign(); this.g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); this.refresh();
  }
  /** Petite enseigne au nom de la machine, au-dessus d'elle : on comprend tout de suite ce qu'elle fait. */
  sign() {
    const label = { rouleaux: 'ROULEAUX', presse: 'PRESSE', convoyeur: 'CONVOYEUR', compression: 'COMPRESSION', couseuse: 'COUTURE', demontage: 'DÉMONTAGE', effilocheuse: 'EFFILOCHEUSE', recycleur: 'RECYCLEUR' }[this.id];
    const col = { rouleaux: PAL.sky, presse: PAL.lilac, convoyeur: PAL.blue, compression: PAL.mint, couseuse: PAL.pink, demontage: PAL.butter, effilocheuse: PAL.coral, recycleur: PAL.mint }[this.id];
    const w = Math.max(1.3, label.length * 0.12 + 0.4); const t = tex(256, 64, (c) => { c.fillStyle = '#1a1a1a'; c.beginPath(); c.roundRect(0, 0, 256, 64, 14); c.fill(); c.fillStyle = '#ffcc1a'; c.beginPath(); c.roundRect(5, 5, 246, 54, 10); c.fill(); c.fillStyle = '#c40e22'; c.beginPath(); c.arc(32, 32, 18, 0, TAU); c.fill(); c.fillStyle = '#1a1a1a'; c.font = `900 ${label.length > 10 ? 24 : 28}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, 146, 34); });
    const sg = new THREE.Group(); const board = mesh(rbox(w, 0.38, 0.08, 0.12), M('#ffffff', { roughness: 0.6 }), 0, 0, 0, sg); board.castShadow = false; const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.96, 0.34), new THREE.MeshBasicMaterial({ map: t, transparent: true })); face.position.z = 0.05; sg.add(face);
    sg.position.set(this.signPos?.[0] ?? 0, this.signPos?.[1] ?? 3.85, this.signPos?.[2] ?? -1.0); this.g.add(sg);
    if (this.signPos?.[1] === undefined || this.signPos[1] > 3) { const band = mesh(new THREE.PlaneGeometry(0.5, 0.26), new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.7 }), this.signPos?.[0] ?? 0, 0.35, (this.signPos?.[2] ?? -1.0) + 0.29, this.g, false); band.castShadow = false; }
  }
  get owned() { return !!this.G.s.owned[this.id]; }
  get lv() { return this.G.s.lv[this.id] || 1; }
  get mb() { return this.G.mb; }
  /** Gros bouton rond monté sur un pilier, toujours au-dessus de la tête de Mimo. */
  button(parent, x, y, z, color = '#ff5a7a') { const b = new THREE.Group(); b.position.set(x, y, z); parent.add(b); mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.1, 24), M('#ffffff'), 0, 0, 0, b).rotation.x = Math.PI / 2;
    this.btnCap = mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.12, 24), M(color, { roughness: 0.3, emissive: color, emissiveIntensity: 0.15 }), 0, 0, 0.07, b); this.btnCap.rotation.x = Math.PI / 2;
    this.lamp = mesh(new THREE.SphereGeometry(0.05, 12, 8), M('#9fe39a', { emissive: '#3fbf5a', emissiveIntensity: 0.2 }), 0.3, 0.12, 0.02, b); this.btn = b; return b; }
  pressFx() { if (!this.btnCap) return; this.btnCap.position.z = 0.02; this.G.tw.at(0.15, () => (this.btnCap.position.z = 0.07)); this.G.audio.play('click'); this.G.haptic('tick'); }
  btnWorld() { const v = new THREE.Vector3(); this.btn?.getWorldPosition(v); return v; }
  refresh() { this.g.visible = this.owned; this.clearSegs(); if (this.owned) this.colliders(this.G.P); this.applyGore(); }
  clearSegs() { for (const s of this.segs) this.G.P.removeSeg(s); this.segs = []; }
  colliders() {}
  /** Mimo est-il posé dans la zone de travail ? */
  mimoIn(dx = 0.5, yMax = 1.4, base = 0) { const b = this.mb; return !b.held && !b.locked && Math.abs(b.x - this.x) < dx && b.y < base + b.r + yMax * 0.3 + 0.3 && b.y > base - 0.2 && this.G.mimoFree(); }
  capture() { const b = this.mb; b.locked = true; b.vx = b.vy = b.av = 0; this.G.ai.busy = this.id; this.G.mimo.sleepT = 0; this.busy = true; this.setLamp(true); this.G.terror(this.id); }
  release(vx = 0, vy = 0) { const b = this.mb; b.locked = false; b.vx = vx; b.vy = vy; this.G.mimo.override = null; this.G.ai.busy = null; this.busy = false; this.setLamp(false); this.G.ai.t = 0; this.G.afterPain(this.id); this.stain(0.18); }
  /** Du sang gicle de Mimo (si l'option est active) ; la machine se tache peu à peu. */
  bleed(n, x, y, o = {}) { this.G.bleed(x, y, o.z ?? 0.45, n, o); }
  stain(k) { const s = this.G.s; s.mbl = s.mbl || {}; s.mbl[this.id] = Math.min(1, (s.mbl[this.id] || 0) + (this.G.gore ? k : 0)); this.applyGore(); }
  applyGore() { const k = (this.G.s.mbl?.[this.id] || 0) * (this.G.gore ? 1 : 0); for (const m of this.goreMats || []) { m.userData.base = m.userData.base || m.color.clone(); m.color.copy(m.userData.base).lerp(new THREE.Color('#6a0410'), k * 0.75); } }
  setLamp(on) { if (this.lamp) { this.lamp.material.color.set(on ? '#ff1a2a' : '#ff6a3a'); this.lamp.material.emissive.set(on ? '#ff0010' : '#a02010'); this.lamp.material.emissiveIntensity = on ? 1.4 : 0.35; } }
  /** Toucher le bouton. */
  press() { if (this.busy) return; this.pressFx(); if (this.canRun()) this.run(); else this.empty(); }
  canRun() { return this.mimoIn(); }
  empty() { this.G.audio.play('beep'); this.wiggle = 0.4; this.G.machineHelp(this.id); }
  /** Zone de dépôt (repère lumineux affiché pendant qu'on tient Mimo). */
  zone() { return { x: this.x, y: this.G.beltY + 0.03 }; }
  auto() { return false; }
  update(dt, t) {
    if (!this.owned) return; if (this.lamp && this.busy) this.lamp.material.emissiveIntensity = Math.sin(t * 18) > 0 ? 2 : 0.2; this.wiggle = Math.max(0, (this.wiggle || 0) - dt); if (this.wiggle) this.g.rotation.z = Math.sin(t * 50) * 0.01 * this.wiggle;
    if (this.auto() && !this.busy && this.canRun()) { this.autoT += dt; if (this.autoT > 0.8) { this.autoT = 0; this.run(); } } else this.autoT = 0;
    this.tick(dt, t);
  }
  tick() {}
  pts(n, label) { const b = this.mb; this.G.addPts(n, new THREE.Vector3(b.x, b.y + 1.2, 0.4), label); }
}

// ---------------------------------------------------------------- 1. ROULEAUX MÉCANIQUES
class Rouleaux extends Machine {
  build() {
    const g = this.g; const frame = M(PAL.sky); this.rolls = [];
    for (const sd of [-1, 1]) { const r = new THREE.Group(); r.position.set(sd * 0.43, 1.5, 0); g.add(r); mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.5, 28), M(PAL.butter, { roughness: 0.9 }), 0, 0, 0, r).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; for (let k = 0; k < 5; k++) { const sp = mesh(new THREE.ConeGeometry(0.05, 0.16, 6), STEEL(), Math.cos(a) * 0.42, Math.sin(a) * 0.42, -0.6 + k * 0.3, r); sp.rotation.z = a - Math.PI / 2; } } this.rolls.push(r); }
    this.goreMats = this.rolls.map((r) => r.children[0].material);
    for (const z of [-0.85, 0.85]) { mesh(rbox(1.7, 0.3, 0.14, 0.08), frame, 0, 1.5, z, g); for (const sd of [-1, 1]) mesh(rbox(0.16, 1.5, 0.14, 0.06), frame, sd * 0.85, 0.75, z, g); }
    for (const sd of [-1, 1]) { const f = mesh(rbox(1.0, 0.1, 1.6, 0.05), M(PAL.mint), sd * 0.62, 2.3, 0, g); f.rotation.z = sd * 0.62; }
    mesh(rbox(1.3, 0.5, 1.3, 0.16), M(PAL.sky), 0, 0.25, -0.15, g); const chute = mesh(rbox(0.9, 0.08, 1.1, 0.04), M(PAL.mint), 0.6, 0.5, 0, g); chute.rotation.z = -0.5;
    const sign = mesh(new THREE.PlaneGeometry(0.9, 0.34), new THREE.MeshBasicMaterial({ transparent: true, map: tex(128, 48, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, 0, 128, 48, 16); c.fill(); c.fillStyle = '#4a8dff'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('ENTRÉE ↓', 64, 32); }) }), 0, 2.95, 0.2, g, false); sign.castShadow = false;
  }
  get signPos() { return [0, 3.4, -0.9]; }
  colliders(P) { const x = this.x; for (const sd of [-1, 1]) this.segs.push(P.seg(x + sd * 1.05, 2.75, x + sd * 0.3, 1.95, { kind: 'funnel', r: 0.05, bounce: 0.2, friction: 0.6 })); }
  canRun() { const b = this.mb; return !b.held && !b.locked && Math.abs(b.x - this.x) < 0.55 && b.y > 1.7 && b.y < 4 && b.speed < 3; }
  zone() { return { x: this.x, y: 2.15 }; }
  auto() { return true; }
  run() {
    const G = this.G, b = this.mb, m = G.mimo; this.capture(); G.audio.play('motor', { dur: 1.6 }); G.say(line('beg', G), 1.6); m.express(SOB, 2.4);
    const y0 = b.y, x0 = b.x; this.spin = 1;
    G.tw.run(1.5, (k) => { b.x = lerp(x0, this.x, Math.min(1, k * 3)); b.y = lerp(y0, 0.45, easeInOut(k)); const mid = clamp(1 - Math.abs(b.y - 1.5) / 0.9); m.override = { sx: 1 - mid * 0.55, sy: 1 + mid * 0.28 }; if (Math.random() < 0.3) G.E.debris.burst(this.x, 1.5, 0.3, 1, { kind: 'cloth', colors: ['#fff0c4', '#ffe0a0'], speed: 2, up: 1, size: 0.6 }); if (mid > 0.5) { G.E.shake(0.6); if (Math.random() < 0.35) this.bleed(2, this.x + (Math.random() < 0.5 ? -0.45 : 0.45), 1.5, { vx: (Math.random() - 0.5) * 6, up: 1, speed: 3 }); } },
      () => { const gain = this.lv >= 2 ? 20 : 10; G.wearMimo({ wear: 0.07 }); this.pts(gain, 'Rouleaux'); this.spin = 0; b.x = this.x + 0.75; b.y = b.r; this.release(2.2, 1.5); m.kick(8); m.express(SOB, 2.4); G.audio.play('squish', { k: 0.6 }); G.discover('rouleaux', 'Premier passage aux rouleaux', 10); });
    // Les petits objets posés dans l'entonnoir passent aussi
  }
  tick(dt) {
    const s = (this.spin ? 16 : 0.6) * dt; this.rolls[0].rotation.z -= s; this.rolls[1].rotation.z += s;
    for (const o of this.G.loose) { const b = o.body; if (!b.held && Math.abs(b.x - this.x) < 0.4 && b.y > 1.6 && b.y < 2.6 && b.speed < 1.5) { b.x = this.x + 0.7; b.y = 0.5; b.vx = 2; b.vy = 0; this.G.audio.play('tick'); } }
  }
}
const pick2 = (a) => a[(Math.random() * a.length) | 0];

// ---------------------------------------------------------------- 2. PRESSE À MOUSSE
class Presse extends Machine {
  build() {
    const g = this.g; const col = M(PAL.lilac); mesh(rbox(0.5, 3.4, 0.45, 0.14), col, 0, 1.7, -0.95, g); mesh(rbox(0.5, 0.45, 1.3, 0.16), col, 0, 3.25, -0.4, g);
    this.ram = new THREE.Group(); g.add(this.ram); mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.4, 16), METAL(), 0, 0.7, 0, this.ram); this.plate = mesh(rbox(1.35, 0.2, 1.1, 0.08), M(PAL.pink, { roughness: 0.8 }), 0, 0, 0, this.ram);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const sp = mesh(new THREE.ConeGeometry(0.06, 0.2, 6), STEEL(), -0.45 + i * 0.3, -0.18, -0.3 + j * 0.3, this.ram); sp.rotation.x = Math.PI; } this.ram.position.set(0, 2.75, 0); this.ramY = 2.75; this.goreMats = [this.plate.material];
    mesh(rbox(1.5, 0.08, 1.2, 0.04), M(PAL.lilac), 0, 0.04, 0, g); this.button(g, 0, 2.3, -0.7);
  }
  canRun() { return this.mimoIn(0.5, 1.4, this.G.beltY); }
  auto() { return this.lv >= 2; }
  run() {
    const G = this.G, b = this.mb, m = G.mimo; this.capture(); G.audio.play('hiss'); const x0 = b.x; m.express(TERROR, 2.5); const deep = this.lv >= 3; const sy = deep ? 0.38 : 0.48; const top = b.r * 2 + G.beltY;
    G.tw.run(0.55, (k) => { b.x = lerp(x0, this.x, k); this.ramY = lerp(2.75, Math.max(top * sy + 0.1 + G.beltY, 0.6), ease(k)); const c = clamp((top + 0.1 - this.ramY) / (top * (1 - sy))); m.override = { sx: 1 + c * (1 - sy) * 0.8, sy: 1 - c * (1 - sy), sz: 1 + c * 0.3 }; },
      () => { G.audio.play('thump', { k: 0.8 }); G.E.shake(3); G.haptic('strong'); this.bleed(10, b.x - 0.6, 0.45, { vx: -4, up: 1.5 }); this.bleed(10, b.x + 0.6, 0.45, { vx: 4, up: 1.5 }); G.E.debris.burst(b.x, 0.4, 0.4, 10, { colors: ['#fff3c4', '#ffe6a8'], speed: 3, up: 1 }); G.wearMimo({ flat: deep ? 0.18 : 0.12, wear: 0.02, dent: [0, 1, 0, 0.12] }); this.pts(deep ? 30 : 15, 'Presse');
        G.tw.at(0.4, () => { G.audio.play('hiss'); G.tw.run(0.6, (k) => { this.ramY = lerp(this.ramY, 2.75, ease(k)); const r0 = m.override; if (r0) m.override = { sx: lerp(r0.sx, 1, k), sy: lerp(r0.sy, 1, k), sz: lerp(r0.sz || 1, 1, k) }; }, () => { this.ramY = 2.75; this.release(0, 2); m.kick(10); m.express(SOB, 2.4); G.say(line('hurt', G), 1.6); G.discover('presse', 'Première pression', 15); }); }); });
  }
  tick() { this.ram.position.y = this.ramY; this.ram.children[0].scale.y = Math.max(0.2, (3.4 - this.ramY) / 1.4); this.ram.children[0].position.y = (3.25 - this.ramY) / 2; }
}

// ---------------------------------------------------------------- 3. CONVOYEUR INDUSTRIEL
class Convoyeur extends Machine {
  zone() { return null; }
  build() {
    const g = this.g; this.L = 1.75; this.R = 12.55; const len = this.R - this.L; const cx = (this.L + this.R) / 2 - this.x;
    this.beltT = tex(256, 32, (c) => { c.fillStyle = '#4a4a5e'; c.fillRect(0, 0, 256, 32); c.fillStyle = '#ffb86b'; for (let i = 0; i < 16; i++) c.fillRect(i * 16, 0, 6, 32); }, [len * 2, 1]);
    mesh(rbox(len, 0.15, 1.5, 0.07), M('#4a4a5e', { roughness: 0.8 }), cx, 0.075, 0, g, false); const top = mesh(new THREE.PlaneGeometry(len - 0.1, 1.4), M('#ffffff', { map: this.beltT, roughness: 0.8 }), cx, 0.155, 0, g, false); top.rotation.x = -Math.PI / 2; for (const sd of [-1, 1]) mesh(rbox(len + 0.1, 0.18, 0.12, 0.05), M(PAL.blue), cx, 0.1, sd * 0.8, g);
    for (let i = 0; i <= 6; i++) mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.6, 12), METAL(), this.L - this.x + (i * len) / 6, 0.08, 0, g).rotation.x = Math.PI / 2;
    const box = new THREE.Group(); box.position.set(this.L - this.x + 0.25, 0, -1.25); g.add(box); mesh(rbox(0.55, 1.9, 0.4, 0.12), M(PAL.blue), 0, 0.95, 0, box); this.button(box, 0, 1.6, 0.22, '#ffb020');
    this.arrow = mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: this.arrowTex(1), transparent: true }), 0, 1.15, 0.21, box);
  }
  get signPos() { return [this.L - this.x + 0.25, 2.25, -1.25]; }
  arrowTex(d) { return tex(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(32, 32, 30, 0, TAU); c.fill(); c.fillStyle = d === 0 ? '#ff5a7a' : '#2fae8a'; if (d === 0) c.fillRect(20, 20, 24, 24); else { c.beginPath(); c.moveTo(32 + d * 18, 32); c.lineTo(32 - d * 10, 16); c.lineTo(32 - d * 10, 48); c.fill(); } }); }
  colliders(P) { this.seg = P.seg(this.L, 0.16, this.R, 0.16, { kind: 'belt', friction: 1.2 }); this.segs.push(this.seg); }
  get dir() { return this.G.s.belt ?? 1; }
  press() { this.pressFx(); const s = this.G.s; s.belt = s.belt === 1 ? 0 : s.belt === 0 ? -1 : 1; this.arrow.material.map = this.arrowTex(s.belt); this.arrow.material.needsUpdate = true; this.G.audio.play(s.belt ? 'motor' : 'clunk', { dur: 0.5 }); this.G.dirty = true; }
  refresh() { super.refresh(); if (this.arrow) { this.arrow.material.map = this.arrowTex(this.dir); this.arrow.material.needsUpdate = true; } }
  tick(dt) {
    const G = this.G; let v = this.dir * (this.lv >= 2 ? 2.2 : 1.1);
    if (this.lv >= 3 && v) { for (const m of G.machines) if (m !== this && m.owned && (m.busy || (m.auto() && m.canRun() && m.id !== 'rouleaux'))) { v = 0; break; } }
    else if (v) { for (const m of G.machines) if (m.busy && m.id !== 'rouleaux') { v = 0; break; } }
    if (this.seg) this.seg.surf = v; this.beltT.offset.x -= v * dt * 0.29; this.on = v !== 0;
  }
}

// ---------------------------------------------------------------- 4. MACHINE DE COMPRESSION
class Compression extends Machine {
  build() {
    const g = this.g; const col = M(PAL.mint); mesh(rbox(0.5, 3.5, 0.45, 0.14), col, 0, 1.75, -0.95, g); mesh(rbox(2.3, 0.4, 0.5, 0.16), col, 0, 3.3, -0.75, g);
    this.plates = []; for (const sd of [-1, 1]) { const p = new THREE.Group(); g.add(p); mesh(rbox(0.2, 1.7, 1.2, 0.08), M(PAL.coral, { roughness: 0.8 }), 0, 0, 0, p); mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 10), METAL(), sd * 0.5, 0.4, -0.4, p).rotation.z = Math.PI / 2; p.position.set(sd * 1.0, 2.6, 0); this.plates.push({ p, sd }); }
    this.py = 2.6; this.px = 1.0; this.button(g, 0, 2.3, -0.7); this.goreMats = this.plates.map(({ p }) => p.children[0].material);
  }
  canRun() { return this.mimoIn(0.45, 1.4, this.G.beltY); }
  auto() { return this.lv >= 2; }
  run() {
    const G = this.G, b = this.mb, m = G.mimo; this.capture(); const x0 = b.x; G.audio.play('servo'); m.express(TERROR, 2.5); const strong = this.lv >= 3;
    G.tw.run(0.5, (k) => { b.x = lerp(x0, this.x, k); this.py = lerp(2.6, 0.95 + G.beltY, ease(k)); }, () => {
      G.audio.play('hiss'); G.tw.run(0.6, (k) => { this.px = lerp(1.0, strong ? 0.4 : 0.48, ease(k)); const c = clamp((1.0 - this.px) / 0.55); m.override = { sx: 1 - c * 0.5, sy: 1 + c * 0.2, sz: 1 + c * 0.15 }; }, () => {
        G.audio.play('thump', { k: 0.6 }); G.E.shake(2.5); G.haptic('strong'); this.bleed(14, b.x, b.y + 0.7, { up: 5, speed: 3 }); G.E.debris.burst(b.x, b.y + 0.6, 0.5, 6, { colors: ['#fff3c4'], speed: 2, up: 2 }); G.wearMimo({ squeeze: strong ? 0.2 : 0.14, wear: 0.02, dent: [Math.sign(rand(-1, 1)) || 1, 0, 0, 0.1] }); this.pts(strong ? 50 : 25, 'Compression');
        G.tw.at(0.35, () => G.tw.run(0.5, (k) => { this.px = lerp(this.px, 1.0, ease(k)); this.py = k > 0.5 ? lerp(0.95 + G.beltY, 2.6, ease((k - 0.5) * 2)) : this.py; const o = m.override; if (o) m.override = { sx: lerp(o.sx, 1, k), sy: lerp(o.sy, 1, k), sz: lerp(o.sz || 1, 1, k) }; }, () => { this.release(0, 2.5); m.kick(-8); m.express(SOB, 2.4); G.say(line('hurt', G), 1.6); G.discover('compression', 'Mimo en bloc', 15); })); }); });
  }
  tick() { for (const { p, sd } of this.plates) p.position.set(sd * this.px, this.py, 0); }
}

// ---------------------------------------------------------------- 5. MACHINE À COUDRE
class Couseuse extends Machine {
  build() {
    const g = this.g; const col = M(PAL.pink); mesh(rbox(0.5, 1.7, 0.6, 0.18), col, 0, 0.85, -0.95, g); mesh(rbox(1.6, 0.42, 0.6, 0.2), col, 0.45, 2.05, -0.55, g);
    this.needle = mesh(new THREE.CylinderGeometry(0.025, 0.008, 0.6, 8), STEEL(), 0.95, 1.65, 0.05, g); this.goreMats = [this.needle.material]; mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 20), M(PAL.butter), 0.1, 2.38, -0.55, g);
    this.spool = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 16), M('#ff6fae'), -0.1, 2.38, -0.55, g); mesh(new THREE.CylinderGeometry(0.75, 0.8, 0.1, 32), M('#fff0f6', { roughness: 1 }), 0, 0.05, 0, g).scale.z = 0.7;
    this.basket = new THREE.Group(); this.basket.position.set(-1.05, 0, 0.35); g.add(this.basket); mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.34, 20, 1, true), M(PAL.peach, { side: THREE.DoubleSide, roughness: 1 }), 0, 0.17, 0, this.basket); mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 20), M(PAL.peach), 0, 0.01, 0, this.basket);
    this.inBasket = new THREE.Group(); this.basket.add(this.inBasket); this.button(g, -0.15, 1.45, -0.62);
  }
  get signPos() { return [0.3, 2.65, -0.9]; }
  canRun() { return this.mimoIn(0.6, 1.4, 0); }
  zone() { return { x: this.x, y: 0.03 }; }
  stored() { return (this.G.s.basket || []).filter((id) => this.G.s.mimo.parts[id] === false); }
  run() {
    const G = this.G, b = this.mb, m = G.mimo, s = G.s; const parts = this.stored(); const torn = s.mimo.wear > 0.12 && s.mimo.foam >= 1;
    if (!parts.length && !torn) { this.empty(); G.say('Je suis déjà tout beau !', 1.6); return; }
    this.capture(); const x0 = b.x; G.audio.play('sew', { dur: 1.8 }); m.express(SOB, 2.4); this.sewing = 1;
    G.tw.run(1.8, (k) => { b.x = lerp(x0, this.x + 0.2, Math.min(1, k * 4)); if (Math.random() < 0.08) this.bleed(1, this.x + 0.95, 1.4, { up: 0.5, speed: 1 }); if (Math.random() < 0.15) G.E.debris.burst(this.x + 0.95, 1.4, 0.2, 1, { kind: 'cloth', colors: ['#ff9fc8', '#ffffff'], speed: 1, up: 0.5, size: 0.5 }); }, () => {
      this.sewing = 0; const ch = {}; if (parts.length) { ch.parts = {}; for (const id of parts) ch.parts[id] = true; s.basket = (s.basket || []).filter((id) => !parts.includes(id)); this.fillBasket(); }
      if (torn) { ch.wear = -(this.lv >= 2 ? 0.4 : 0.25); ch.patch = 1; } G.wearMimo(ch); this.pts(8 + parts.length * 6, 'Couture'); this.release(-1.5, 2); m.wave = 1.5; m.express(SOB, 2.4);
      G.say(parts.length ? `Merci ! Mon ${PART_NAME[parts[0]]} est revenu${parts[0].startsWith('arm') ? '' : parts[0] === 'key' ? 'e' : 'e'} !`.replace('revenue', parts[0].startsWith('ear') ? 'revenue' : 'revenu') : 'Une jolie pièce toute neuve !', 2); G.discover('couture', 'Première couture', 15); });
  }
  /** Le panier garde les pièces détachées qu'on y dépose. */
  fillBasket() { this.inBasket.clear(); (this.G.s.basket || []).slice(0, 5).forEach((id, i) => { const c = this.G.mimo.partClone(id); c.scale.multiplyScalar(0.55); c.position.set(-0.12 + i * 0.07, 0.2 + i * 0.03, 0); c.rotation.z = 1.2 + i * 0.4; this.inBasket.add(c); }); }
  refresh() { super.refresh(); if (this.owned) this.fillBasket(); }
  tick(dt, t) {
    this.needle.position.y = 1.65 - (this.sewing ? Math.abs(Math.sin(t * 22)) * 0.2 : 0); this.spool.rotation.y += dt * (this.sewing ? 12 : 0);
    const G = this.G; const bx = this.x - 1.05; for (const o of [...G.loose]) { if (o.kind !== 'part' || o.body.held) continue; if (Math.abs(o.body.x - bx) < 0.4 && o.body.y < 0.8) { G.s.basket = [...new Set([...(G.s.basket || []), o.id])]; G.removeLoose(o); this.fillBasket(); G.audio.play('pop'); G.say('Dans le panier, pour plus tard !', 1.4); G.dirty = true; } }
  }
}

// ---------------------------------------------------------------- 6. MACHINE DE DÉMONTAGE
class Demontage extends Machine {
  build() {
    const g = this.g; const col = M(PAL.butter); mesh(rbox(0.5, 3.6, 0.45, 0.14), col, 0, 1.8, -0.95, g); mesh(rbox(2.0, 0.36, 0.5, 0.16), col, 0, 3.45, -0.75, g);
    this.arms = []; for (const sd of [-1, 1]) { const sh = new THREE.Vector3(sd * 0.75, 3.3, -0.5); const link = mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 10), METAL(), 0, 0, 0, g); const tip = new THREE.Group(); g.add(tip);
      mesh(new THREE.SphereGeometry(0.1, 12, 8), M(PAL.blue), 0, 0, 0, tip); const drv = mesh(new THREE.CylinderGeometry(0.025, 0.01, 0.3, 8), METAL(), 0, -0.18, 0, tip); const hd = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), M('#ff6b6b'), 0, 0.02, 0, tip); const saw = new THREE.Group(); saw.position.set(0, -0.36, 0); tip.add(saw); mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20), STEEL(), 0, 0, 0, saw).rotation.x = Math.PI / 2; for (let k = 0; k < 12; k++) { const tt = mesh(new THREE.ConeGeometry(0.025, 0.06, 4), STEEL(), Math.cos((k / 12) * TAU) * 0.15, Math.sin((k / 12) * TAU) * 0.15, 0, saw); tt.rotation.z = (k / 12) * TAU - Math.PI / 2; }
      const home = new THREE.Vector3(sd * 0.9, 2.6, 0.2); tip.position.copy(home); this.arms.push({ sd, sh, link, tip, drv: saw, home, target: home.clone(), spin: 0 }); }
    this.button(g, 0, 2.3, -0.7);
  }
  canRun() { return this.mimoIn(0.5, 1.4, this.G.beltY); }
  run() {
    const G = this.G, b = this.mb, m = G.mimo; const left = PARTS.filter((p) => G.s.mimo.parts[p] !== false); if (!left.length || G.s.mimo.foam < 1) { this.empty(); G.say('Il n\'y a plus rien à dévisser !', 1.6); return; }
    this.capture(); const x0 = b.x; G.audio.play('servo'); m.express(TERROR, 2.5);
    const todo = left.sort(() => Math.random() - 0.5).slice(0, this.lv >= 2 ? 2 : 1);
    G.tw.run(0.35, (k) => { b.x = lerp(x0, this.x, k); }, () => {
      todo.forEach((id, i) => { const arm = this.arms[(m.parts[id].sd || (i ? 1 : -1)) > 0 ? 1 : 0]; const w = m.partWorld(id); arm.target.set(w.x - this.x, w.y, 0.3); arm.goal = id; });
      G.tw.at(0.5, () => { for (const a of this.arms) if (a.goal) a.spin = 1; G.audio.play('screw', { dur: 0.9 }); });
      G.tw.at(1.45, () => { for (const a of this.arms) { if (!a.goal) continue; const id = a.goal; a.goal = null; a.spin = 0; const w = m.partWorld(id); G.wearMimo({ parts: { [id]: false } }); G.spawnPart(id, w.x, w.y, rand(-1, 1) * 2 + (id.endsWith('R') ? 2 : id.endsWith('L') ? -2 : 0), 3.5); G.audio.play('pop'); this.bleed(12, w.x, w.y, { vx: id.endsWith('R') ? 3 : id.endsWith('L') ? -3 : 0, up: 3 }); G.E.debris.burst(w.x, w.y, 0.3, 4, { kind: 'cloth', colors: ['#fff0c4', '#ffe6a8'], speed: 2 }); this.pts(25, 'Démontage'); }
        for (const a of this.arms) a.target.copy(a.home); m.kick(6); m.express(TERROR, 2.5); G.tw.at(0.7, () => { this.release(0, 2); m.express(SOB, 2.4); G.say(line('hurt', G), 1.8); G.discover('demontage', 'Première pièce démontée', 20); }); });
    });
  }
  tick(dt) {
    for (const a of this.arms) { a.tip.position.lerp(a.target, 1 - Math.exp(-dt * 8)); const sh = a.sh, p = a.tip.position; const mid = sh.clone().add(p).multiplyScalar(0.5); a.link.position.copy(mid); a.link.scale.y = sh.distanceTo(p); a.link.lookAt(mid.clone().add(new THREE.Vector3().subVectors(p, sh))); a.link.rotateX(Math.PI / 2); a.drv.rotation.z += dt * (a.spin ? 40 : 0.4); }
  }
}

// ---------------------------------------------------------------- 7. EFFILOCHEUSE
class Effilocheuse extends Machine {
  build() {
    const g = this.g; const col = M(PAL.coral); mesh(rbox(0.5, 3.6, 0.45, 0.14), col, 0, 1.8, -0.95, g);
    this.hood = new THREE.Group(); g.add(this.hood); const dome = mesh(new THREE.SphereGeometry(1.0, 32, 16, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d8dde6', roughness: 0.1, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }), 0, 0, 0, this.hood); dome.scale.y = 1.15; dome.castShadow = false;
    mesh(new THREE.TorusGeometry(1.0, 0.07, 10, 40), col, 0, 0, 0, this.hood).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.4, 16), col, 0, 1.25, 0, this.hood);
    this.combs = []; for (const sd of [-1, 1]) { const c = new THREE.Group(); c.position.set(sd * 0.82, 0.55, 0); this.hood.add(c); mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 16), M(PAL.butter), 0, 0, 0, c); for (let i = 0; i < 10; i++) { const tooth = mesh(new THREE.ConeGeometry(0.045, 0.22, 6), STEEL(), 0, -0.4 + (i % 5) * 0.2, 0, c); const a = (i / 10) * TAU; tooth.position.x = Math.cos(a) * 0.17; tooth.position.z = Math.sin(a) * 0.17; tooth.rotation.z = -Math.PI / 2 * Math.sign(Math.cos(a) || 1); } this.combs.push(c); }
    this.hy = 3.0; this.hood.position.set(0, 3.0, 0); this.button(g, 0, 2.3, -0.7); this.goreMats = [dome.material, ...this.combs.map((c) => c.children[0].material)];
  }
  get signPos() { return [0, 4.55, -1.0]; }
  canRun() { return this.mimoIn(0.5, 1.4, this.G.beltY); }
  run() {
    const G = this.G, b = this.mb, m = G.mimo; if (G.s.mimo.foam <= 0.01) { this.empty(); G.say('Il ne me reste plus de mousse à peigner…', 1.8); return; }
    this.capture(); const x0 = b.x; G.audio.play('servo'); m.express(TERROR, 2.5);
    G.tw.run(0.6, (k) => { b.x = lerp(x0, this.x, k); this.hy = lerp(3.0, G.beltY + 0.02, ease(k)); }, () => {
      this.spin = 1; G.audio.play('comb', { dur: 1.6 }); const first = G.s.mimo.foam >= 1; const take = this.lv >= 2 ? 0.5 : 0.34;
      G.tw.run(1.6, (k) => { G.E.shake(0.8); if (Math.random() < 0.45) this.bleed(3, this.x + rand(-0.3, 0.3), 2.5, { up: 4, speed: 2.5 }); if (Math.random() < 0.5) G.E.debris.burst(this.x, 2.4, 0.2, 2, { colors: ['#fff3c4', '#ffe6a8', '#f6dc98'], speed: 2.5, up: 3, size: 1.2 }); if (Math.random() < 0.2) G.E.debris.burst(this.x, 1.6, 0.4, 1, { kind: 'cloth', colors: ['#ffeab0'], speed: 2, up: 2 }); m.override = { sx: 1 + Math.sin(k * 40) * 0.05, sy: 1 - Math.sin(k * 37) * 0.05 }; }, () => {
        this.spin = 0; if (first) for (const id of PARTS) if (G.s.mimo.parts[id] !== false) { const w = m.partWorld(id); G.spawnPart(id, w.x, w.y, rand(-2, 2), 3); G.wearMimo({ parts: { [id]: false } }); }
        G.wearMimo({ foam: -take }); for (let i = 0; i < (this.lv >= 2 ? 4 : 3); i++) G.spawnChunk(i % 3 === 2 ? 'cloth' : 'foam', this.x + 0.9, 1.2 + i * 0.25, 1.5 + rand(1), 2 + rand(1));
        this.pts(this.lv >= 2 ? 60 : 40, 'Effilochage'); G.audio.play('thump', { k: 0.4 });
        G.tw.run(0.6, (k) => { this.hy = lerp(G.beltY + 0.02, 3.0, ease(k)); }, () => { this.release(0, 2.5); m.override = null; m.kick(8); m.express(SOB, 2.4); G.say(line('hurt', G), 2.2); G.discover('fragment', 'Cœur mécanique à découvert', 25); });
      });
    });
  }
  tick(dt) { this.hood.position.y = this.hy; for (const c of this.combs) c.rotation.y += dt * (this.spin ? 25 : 0.5); }
}

// ---------------------------------------------------------------- 8. RECYCLEUR DE MATÉRIAUX
class Recycleur extends Machine {
  build() {
    const g = this.g; const col = M(PAL.mint); mesh(rbox(1.0, 2.2, 1.6, 0.2), col, 0.05, 1.1, -0.55, g); mesh(rbox(1.2, 0.2, 1.7, 0.08), M(PAL.blue), 0.05, 2.25, -0.5, g);
    const hop = mesh(new THREE.CylinderGeometry(0.75, 0.45, 0.7, 4, 1, true), M(PAL.blue, { side: THREE.DoubleSide }), 0.05, 2.6, -0.1, g); hop.rotation.y = Math.PI / 4; this.goreMats = [hop.material];
    for (let k = 0; k < 2; k++) { const gr = new THREE.Group(); gr.position.set(-0.2 + k * 0.5, 2.35, -0.1); g.add(gr); this.grind = (this.grind || []).concat(gr); mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 10), STEEL(), 0, 0, 0, gr).rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const t2 = mesh(new THREE.ConeGeometry(0.04, 0.12, 4), STEEL(), Math.cos((i / 6) * TAU) * 0.18, Math.sin((i / 6) * TAU) * 0.18, 0, gr); t2.rotation.z = (i / 6) * TAU - Math.PI / 2; } }
    this.screen = mesh(new THREE.PlaneGeometry(0.62, 0.4), new THREE.MeshBasicMaterial({ map: this.screenTex(0) }), 0.05, 1.55, 0.27, g); this.gearR = mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 16), M(PAL.butter, { roughness: 0.4, metalness: 0.4 }), 0.05, 0.85, 0.27, g);
    mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 24), M('#ffffff'), 0.05, 0.4, 0.27, g).rotation.x = Math.PI / 2; this.button(g, -0.45, 2.0, 0.3, '#2fae8a'); this.convT = 0; this.shown = -1;
  }
  get signPos() { return [0.05, 3.25, -0.4]; }
  screenTex(n) { return tex(128, 80, (c) => { c.fillStyle = '#2b3a4a'; c.fillRect(0, 0, 128, 80); c.fillStyle = '#9fe39a'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.fillText('MATIÈRE', 64, 26); c.font = 'bold 34px sans-serif'; c.fillText(String(n), 64, 64); }); }
  /** Bouton : reformer Mimo s'il est fragmenté et posé devant, sinon rien à faire. */
  canRun() { const b = this.mb; return !b.held && !b.locked && b.x > this.x - 1.3 && b.y < b.r + 1 && this.G.mimoFree(); }
  zone() { return { x: this.x - 0.75, y: this.G.beltY + 0.03 }; }
  run() {
    const G = this.G, b = this.mb, m = G.mimo, s = G.s; if (s.mimo.foam >= 1) { this.empty(); G.say('Je suis encore tout entier !', 1.6); b.vx = -2.5; b.vy = 3; return; }
    if ((s.stock || 0) < 4) { this.empty(); G.say(`Il faut 4 matières pour me refaire. Il y en a ${s.stock || 0}.`, 2.2); return; }
    s.stock -= 4; this.capture(); const x0 = b.x, y0 = b.y; G.audio.play('motor', { dur: 2.4 }); m.express({ eyeOpen: 1.2, happy: 1, smile: 1.2 }, 3);
    G.tw.run(0.6, (k) => { b.x = lerp(x0, this.x, k); b.y = lerp(y0, 2.8, ease(k)); m.override = { sx: 1 - k * 0.6, sy: 1 - k * 0.6 }; }, () => {
      G.mimo.root.visible = false; this.rumble = 1; this.bleed(16, this.x, 3.0, { up: 5, speed: 3, z: 0 }); G.audio.play('screech');
      G.tw.at(1.6, () => { this.rumble = 0; G.wearMimo({ reform: true }); G.mimo.root.visible = true; b.x = this.x - 1.05; b.y = 1.3; m.override = null; this.release(-2.5, 4); m.kick(-12); m.express(SOB, 2.4); G.audio.play('chime'); G.E.debris.burst(b.x, b.y, 0.4, 18, { colors: ['#ff9fc8', '#7fc8ff', '#9fe39a', '#ffb07a', '#ffffff'], speed: 4, up: 3 }); G.say('Me revoilà ! En mousse recyclée, et de toutes les couleurs.', 2.6); G.discover('recycle', 'Mimo refait en matière recyclée', 40); this.pts(30, 'Recyclage'); });
    });
  }
  tick(dt, t) {
    const G = this.G, s = G.s; this.gearR.rotation.z += dt * (s.stock ? 4 : 0.5); for (const [i, gr] of (this.grind || []).entries()) gr.rotation.z += dt * (this.rumble ? 30 : s.stock ? 4 : 0.6) * (i ? -1 : 1); if (this.rumble) this.g.position.x = this.x + Math.sin(t * 60) * 0.02; else this.g.position.x = this.x;
    for (const o of [...G.loose]) { const b = o.body; if (b.held) continue; if (b.x > this.x - 0.55 && b.y < 3.4 && (b.y < 1.2 || Math.abs(b.x - this.x) < 0.6)) { s.stock = (s.stock || 0) + 1; G.removeLoose(o); G.audio.play('gulp'); G.E.debris.burst(this.x, 2.6, -0.1, 3, { colors: ['#9fe39a', '#ffffff'], speed: 1.5, up: 2 }); G.dirty = true; } }
    const r = recRate(this.lv); if (s.stock > 0) { this.convT += dt; if (this.convT >= r.sec) { this.convT = 0; s.stock--; G.addPts(r.pts, new THREE.Vector3(this.x, 2.9, 0), 'Recyclé'); G.audio.play('ding'); G.dirty = true; } }
    if (r.passive) { this.pas = (this.pas || 0) + (r.passive / 60) * dt; if (this.pas >= 1) { const n = Math.floor(this.pas); this.pas -= n; G.addPts(n, null); } }
    if (this.shown !== s.stock) { this.shown = s.stock; this.screen.material.map = this.screenTex(s.stock || 0); this.screen.material.needsUpdate = true; }
  }
}

export const MACHINES = { rouleaux: Rouleaux, presse: Presse, convoyeur: Convoyeur, compression: Compression, couseuse: Couseuse, demontage: Demontage, effilocheuse: Effilocheuse, recycleur: Recycleur };
export { UPGRADES };
