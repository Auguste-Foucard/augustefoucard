// Maillages du matériel de sport, partagés par la salle de sport (présentoir) et les jeux d'arcade :
// batte, machine de lancer, quille, cage de foot, cible.
import { THREE } from './engine.js';
import { roundBox, canvasTex } from './world.js';
import { TAU } from './util.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const metal = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.55 });
const shadowed = (g) => { g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };

/** Batte : le pivot est dans les mains, la batte pointe vers +y. */
export function makeBat(gold) {
  const prof = [[0, 0], [0.11, 0], [0.12, 0.04], [0.06, 0.1], [0.055, 0.7], [0.07, 1.05], [0.11, 1.45], [0.14, 1.85], [0.14, 2.05], [0.11, 2.15], [0, 2.18]].map(([x, y]) => new THREE.Vector2(x, y));
  const wood = gold ? metal(0xd8dde6) : std('#e0a860', { roughness: 0.55 }); const bat = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), wood);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.5, 16), std('#ff6fae', { roughness: 0.8 })); grip.position.y = 0.38; const g = new THREE.Group(); g.add(bat); g.add(grip);
  for (const y of [0.22, 0.5]) { const hand = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), std('#ffffff', { roughness: 0.7 })); hand.scale.set(1, 0.8, 1); hand.position.set(0, y, 0.06); g.add(hand); }
  g.position.y = -0.3; const pivot = new THREE.Group(); pivot.add(g); return shadowed(pivot);
}

/** Machine à lancer : caisse, deux roues, goulotte. La bouche est en (0, 0.95, 0) côté -x. */
export function makeMachine() {
  const g = new THREE.Group(); const body = new THREE.Mesh(roundBox(0.9, 0.7, 0.7, 0.1), std('#4a8dff')); body.position.y = 0.55; g.add(body);
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 20), std('#2b2b3a')); w.rotation.x = Math.PI / 2; w.position.set(-0.25, 0.95, sd * 0.18); g.add(w); g.userData[sd < 0 ? 'w1' : 'w2'] = w; }
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.5, 16, 1, true), metal(0xb8bcc8)); chute.position.set(0.2, 1.15, 0); chute.rotation.z = -0.5; g.add(chute);
  for (const sd of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), metal(0x8a8e9a)); leg.position.set(sd * 0.3, 0.12, 0); g.add(leg); }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), std('#9fe39a', { emissive: 0x3fbf5a, emissiveIntensity: 0.6 })); lamp.position.set(0.3, 0.75, 0.36); g.add(lamp); g.userData.lamp = lamp;
  return shadowed(g);
}

/** Quille de bowling (hauteur 0,6). */
let pinGeo = null;
export function makePin() {
  if (!pinGeo) { const prof = [[0, 0], [0.07, 0], [0.1, 0.08], [0.11, 0.2], [0.08, 0.34], [0.045, 0.42], [0.06, 0.52], [0.055, 0.58], [0, 0.61]].map(([x, y]) => new THREE.Vector2(x, y)); pinGeo = new THREE.LatheGeometry(prof, 18); }
  const g = new THREE.Group(); const m = new THREE.Mesh(pinGeo, std('#ffffff', { roughness: 0.3 })); g.add(m);
  for (const y of [0.4, 0.44]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 16), std('#ff4d6d')); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
  return shadowed(g);
}

/** Cage de foot : poteaux, barre, filet. Ouverture w × h, filet en profondeur d (vers -z). */
export function makeGoal(w = 5, h = 2.2, d = 1.2) {
  const g = new THREE.Group(); const post = std('#ffffff', { roughness: 0.3 }); const r = Math.max(0.04, w * 0.012);
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), post); p.position.set(sd * w / 2, h / 2, 0); g.add(p); }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w + r * 2, 12), post); bar.rotation.z = Math.PI / 2; bar.position.set(0, h, 0); g.add(bar);
  const netTex = canvasTex(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; for (let i = 0; i <= 64; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(64, i); c.stroke(); } }, [w * 3, h * 3]);
  const netM = new THREE.MeshStandardMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: 1 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), netM); back.position.set(0, h / 2, -d); g.add(back); g.userData.net = back;
  for (const sd of [-1, 1]) { const side = new THREE.Mesh(new THREE.PlaneGeometry(d, h), netM.clone()); side.material.map = canvasTex(64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; for (let i = 0; i <= 64; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(64, i); c.stroke(); } }, [d * 3, h * 3]); side.rotation.y = Math.PI / 2; side.position.set(sd * w / 2, h / 2, -d / 2); g.add(side); }
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d), netM); top.rotation.x = Math.PI / 2; top.position.set(0, h, -d / 2); g.add(top);
  return shadowed(g);
}

/** Cible ronde (anneau + disque translucide) dont la valeur est écrite au centre. */
export function makeTarget(r, value, color) {
  const g = new THREE.Group(); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.12, 10, 40), std(color, { emissive: color, emissiveIntensity: 0.25 })); g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 32), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c) => { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(64, 64, 62, 0, TAU); c.fill(); c.fillStyle = color; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(value), 64, 68); }), transparent: true, depthWrite: false }));
  g.add(disc); return g;
}
