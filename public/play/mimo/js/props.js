// Objets physiques simples : le ballon de la chambre (Mimo va le chercher), et les débris de bois de l'atelier
// (ils disparaissent seuls au bout de quelques secondes : rien ne s'accumule).
import { THREE } from './engine.js';
import { Body } from './physics.js';
import { canvasTex } from './world.js';
import { TAU, clamp, rand } from './util.js';

export function ballMesh(r, kind) {
  const t = kind === 'basket' ? canvasTex(256, 128, (c) => { c.fillStyle = '#ff8a3d'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#3a1a08'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 64); c.lineTo(256, 64); for (const x of [64, 192]) { c.moveTo(x, 0); c.lineTo(x, 128); } c.moveTo(128, 0); c.bezierCurveTo(90, 40, 90, 88, 128, 128); c.moveTo(0, 0); c.bezierCurveTo(38, 40, 38, 88, 0, 128); c.stroke(); })
    : kind === 'baseball' ? canvasTex(256, 128, (c) => { c.fillStyle = '#fbf7ee'; c.fillRect(0, 0, 256, 128); c.strokeStyle = '#e0303a'; c.lineWidth = 3; for (const off of [40, 216]) { c.beginPath(); for (let y = 0; y <= 128; y += 4) c.lineTo(off + Math.sin(y / 20) * 18, y); c.stroke(); for (let y = 6; y < 128; y += 10) { c.beginPath(); c.moveTo(off + Math.sin(y / 20) * 18 - 6, y); c.lineTo(off + Math.sin(y / 20) * 18 + 6, y + 3); c.stroke(); } } })
      : canvasTex(256, 128, (c) => { c.fillStyle = '#ff7aa2'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#ffd36b'; c.fillRect(0, 44, 256, 40); c.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(16 + i * 32, 64, 8, 0, TAU); c.fill(); } });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'basket' ? 0.75 : 0.45 })); m.castShadow = true; return m;
}

export class Props {
  constructor(G) { this.G = G; this.list = []; }
  find(id) { return this.list.find((p) => p.id === id); }
  spawnBall(x, y) {
    const G = this.G; const mesh = ballMesh(0.3); G.engine.scene.add(mesh); const body = G.physics.add(new Body({ x, y, r: 0.3, m: 0.45, bounce: 0.55, friction: 0.4, kind: 'ballon' }));
    const p = { id: 'ballon', kind: 'ballon', mesh, body, idle: 0 }; body.prop = p; this.list.push(p); return p;
  }
  /** Débris (copeaux de bois) : petits, légers, ils s'effacent après 10 s. */
  chip(x, y, vx, vy, color = 0xe8c08a) {
    const G = this.G; if (this.list.filter((p) => p.kind === 'chip').length > 14) this.remove(this.list.find((p) => p.kind === 'chip'));
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(rand(0.1, 0.2), rand(0.05, 0.1), 0.12), new THREE.MeshStandardMaterial({ color, roughness: 0.9, transparent: true })); mesh.castShadow = true; G.engine.scene.add(mesh);
    const body = G.physics.add(new Body({ x, y, vx, vy, r: 0.08, m: 0.08, bounce: 0.2, friction: 0.9, kind: 'chip', av: rand(-12, 12) })); const p = { id: 'chip', kind: 'chip', mesh, body, life: 10 }; body.prop = p; this.list.push(p); return p;
  }
  remove(p) { if (!p) return; this.G.engine.scene.remove(p.mesh); if (p.body) this.G.physics.remove(p.body); this.list = this.list.filter((x) => x !== p); }
  clear(filter = () => true) { for (const p of [...this.list]) if (filter(p)) this.remove(p); }
  update(dt) {
    for (const p of [...this.list]) {
      const b = p.body; p.mesh.position.set(b.x, b.y, 0); p.mesh.rotation.z = b.angle; if (p.carried) continue;
      if (p.kind === 'chip') { p.life -= dt; if (p.life < 1.5) p.mesh.material.opacity = clamp(p.life / 1.5); if (p.life <= 0) this.remove(p); }
    }
  }
}
