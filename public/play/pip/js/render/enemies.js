// Ennemis : formes géométriques vivantes. Le remplissage de leur corps est leur barre de vie.
const TAU = Math.PI * 2;
const INK = '#565B70', PALE = '#C3C5D0';

function poly(c, n, r, rot = 0, round = 0.28) {
  const p = Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; });
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n], z = p[(i + n - 1) % n];
    c[i ? 'lineTo' : 'moveTo'](a[0] + (z[0] - a[0]) * round, a[1] + (z[1] - a[1]) * round);
    c.quadraticCurveTo(a[0], a[1], a[0] + (b[0] - a[0]) * round, a[1] + (b[1] - a[1]) * round);
  }
  c.closePath();
}
const box = (c, r, q) => { c.beginPath(); c.roundRect(-r, -r, r * 2, r * 2, q); };

// Silhouettes, orientées vers la droite quand « turn » est vrai.
const SHAPES = {
  standard: { path: (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, ink: '#5F6B9A' },
  sauteur: { path: (c, r) => { c.beginPath(); c.roundRect(-r * 0.82, -r * 1.05, r * 1.64, r * 2, r * 0.8); }, ink: '#5E9A62', ears: true },
  bebe: { path: (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, ink: '#C97BA0', tuft: true },
  voleur: { path: (c, r) => { c.beginPath(); c.moveTo(-r, r * 0.95); c.quadraticCurveTo(-r * 1.15, -r * 1.1, 0, -r * 1.15); c.quadraticCurveTo(r * 1.15, -r * 1.1, r, r * 0.95); c.closePath(); }, ink: '#3F4257', mask: true },
  reine: { path: (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, ink: '#A84E7E', crown: true },
  farceur: { path: (c, r) => { c.beginPath(); c.roundRect(-r * 0.92, -r * 0.92, r * 1.84, r * 1.84, r * 0.7); }, ink: '#2F8F8A', jester: true },
  rapide: { turn: true, path: (c, r) => { c.beginPath(); c.moveTo(r * 1.35, 0); c.quadraticCurveTo(r * 0.5, -r * 1.05, -r * 0.75, -r * 0.8); c.quadraticCurveTo(-r * 0.3, 0, -r * 0.75, r * 0.8); c.quadraticCurveTo(r * 0.5, r * 1.05, r * 1.35, 0); c.closePath(); }, ink: '#C2703D' },
  tank: { path: (c, r) => box(c, r * 0.95, r * 0.36), ink: '#7A5A4B', heavy: true },
  blinde: { path: (c, r) => poly(c, 6, r * 1.1, 0, 0.18), ink: '#66707F', plate: true },
  diviseur: { path: (c, r) => poly(c, 3, r * 1.3, Math.PI / 2 + Math.PI, 0.3), ink: '#7A5F86', seams: true },
  eclat: { path: (c, r) => poly(c, 3, r * 1.25, -Math.PI / 2, 0.3), ink: '#7A5F86' },
  regenerateur: { path: (c, r) => { c.beginPath(); for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU, q = r * (0.98 + 0.14 * Math.cos(a * 5)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); }, ink: '#3F9078', cross: true },
  spectre: { path: (c, r) => { c.beginPath(); c.arc(0, -r * 0.15, r * 0.95, Math.PI, 0); c.lineTo(r * 0.95, r * 0.9); for (let i = 0; i < 3; i++) { const x = r * (0.95 - (i + 0.5) * 0.633); c.quadraticCurveTo(x + r * 0.16, r * 0.5, x, r * 0.62); c.quadraticCurveTo(x - r * 0.16, r * 0.74, x - r * 0.316, r * 0.9); } c.closePath(); }, ink: '#7C86AE', alpha: 0.72 },
  protecteur: { path: (c, r) => poly(c, 5, r * 1.1, -Math.PI / 2, 0.22), ink: '#4B6C93', ring: true },
  colosse: { path: (c, r) => box(c, r * 0.95, r * 0.45), ink: '#454960' },
  titan: { path: (c, r) => poly(c, 8, r * 1.05, Math.PI / 8, 0.2), ink: '#3D4157' },
  fragment: { path: (c, r) => poly(c, 4, r * 1.22, 0, 0.16), ink: '#6B4F7A', cracks: true },
  morceau: { path: (c, r) => poly(c, 4, r * 1.15, 0, 0.18), ink: '#6B4F7A' },
  silence: { path: (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, ink: '#2E3145', mute: true },
  anomalie: { path: (c, r) => { c.beginPath(); c.arc(0, 0, r, 0, TAU); }, ink: '#5A4A86' },
};
const PHASE = {
  direct: { path: SHAPES.tank.path, ink: '#A3534F' },
  effet: { path: SHAPES.standard.path, ink: '#3F7F93' },
  faille: { path: (c, r) => poly(c, 7, r * 1.08, 0, 0.08), ink: '#C79A3A' },
};

// Oreilles, couronne, bonnet de bouffon… devant ou derrière le corps.
function extras(c, s, r, t, back, ox = 0, oy = 0) {
  if (back) {
    if (s.ears) for (const k of [-1, 1]) { c.fillStyle = s.ink; c.save(); c.translate(k * r * 0.36, -r * 0.85); c.rotate(k * (0.18 + Math.sin(t * 8) * 0.12)); c.beginPath(); c.ellipse(0, -r * 0.45, r * 0.2, r * 0.6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,200,210,.7)'; c.beginPath(); c.ellipse(0, -r * 0.42, r * 0.09, r * 0.38, 0, 0, TAU); c.fill(); c.restore(); }
    if (s.jester) for (const [k, col] of [[-1, '#E58A3C'], [1, '#8E5BC0']]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, -r * 0.8); c.quadraticCurveTo(k * r * 0.5, -r * 1.7, k * r * 1.15, -r * (1.15 + 0.08 * Math.sin(t * 6))); c.quadraticCurveTo(k * r * 0.9, -r * 0.9, k * r * 0.85, -r * 0.55); c.closePath(); c.fill(); c.fillStyle = '#FADF7E'; c.beginPath(); c.arc(k * r * 1.17, -r * 1.08, r * 0.15, 0, TAU); c.fill(); }
    if (s.crown) { c.fillStyle = '#F2C545'; c.beginPath(); [[-0.55, -0.7], [-0.68, -1.4], [-0.3, -1.1], [0, -1.55], [0.3, -1.1], [0.68, -1.4], [0.55, -0.7]].forEach(([x, y]) => c.lineTo(x * r, y * r)); c.closePath(); c.fill(); }
    if (s.tuft) { c.strokeStyle = s.ink; c.lineWidth = r * 0.16; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -r * 0.9); c.quadraticCurveTo(r * 0.1, -r * 1.4, r * 0.4, -r * 1.3); c.stroke(); }
  } else {
    if (s.mask) { c.strokeStyle = '#E5484D'; c.lineWidth = r * 0.3; c.beginPath(); c.moveTo(-r * 0.86, r * 0.42); c.quadraticCurveTo(0, r * 0.72, r * 0.86, r * 0.42); c.stroke(); c.fillStyle = '#D9B076'; c.beginPath(); c.arc(-r * 0.95, -r * 0.35, r * 0.5, 0, TAU); c.fill(); c.fillStyle = '#A97F45'; c.fillRect(-r * 1.05, -r * 0.98, r * 0.24, r * 0.2); }
  }
}
export function drawEnemy(c, e, x, y, { hp = 1, t = 0, angle = 0, r = e.def.r, scale = 1, ghost = 1 } = {}) {
  let s = SHAPES[e.type];
  if (e.def.phases) s = PHASE[e.def.phases.list[e.phase || 0]];
  const walk = Math.sin(t * (e.def.boss ? 5 : 8 + e.def.speed * 0.03));
  const sq = 1 + walk * 0.055;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= ghost;
  // Ombre au sol.
  c.fillStyle = 'rgba(70,60,45,.13)'; c.beginPath(); c.ellipse(0, r * 0.95 * scale, r * 0.85 * scale, r * 0.28 * scale, 0, 0, TAU); c.fill();
  c.translate(0, -Math.abs(walk) * r * 0.09);
  c.scale(scale / sq, scale * sq);
  if (s.alpha === undefined) { // Petits pieds qui trottinent.
    c.fillStyle = '#34374B'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * r * 0.42 + walk * k * r * 0.12, r * 0.98 - Math.max(0, walk * k) * r * 0.22, r * 0.27, r * 0.16, 0, 0, TAU); c.fill(); }
  }
  extras(c, s, r, t, true);
  const cos = Math.cos(angle), left = cos < -0.3;
  c.save();
  if (s.turn) c.rotate(angle);
  if (s.alpha) c.globalAlpha *= s.alpha;
  s.path(c, r);
  c.fillStyle = PALE; c.fill();
  // Vie restante : le corps se vide de haut en bas.
  c.save(); c.clip();
  if (s.turn) c.rotate(-angle);
  const h = r * 1.35, top = h - Math.max(0, Math.min(1, hp)) * h * 2;
  c.fillStyle = s.ink || INK; c.fillRect(-r * 1.6, top, r * 3.2, h * 2 + 4);
  if (hp < 0.995) { c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(-r * 1.6, top - 0.6, r * 3.2, 1.2); }
  if (e.poison?.length) { c.fillStyle = `rgba(93,184,127,${0.2 + e.poison.length * 0.05})`; c.fillRect(-r * 2, -r * 2, r * 4, r * 4); }
  if (e.slow > 0) { c.fillStyle = 'rgba(140,185,255,.42)'; c.fillRect(-r * 2, -r * 2, r * 4, r * 4); }
  if (e.flash > 0) { c.fillStyle = `rgba(255,255,255,${0.55 * e.flash})`; c.fillRect(-r * 2, -r * 2, r * 4, r * 4); }
  if (s.seams || s.cracks) { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = r * 0.1; c.beginPath(); for (let i = 0; i < (s.cracks ? 4 : 3); i++) { const a = Math.PI / 2 + (i / (s.cracks ? 4 : 3)) * TAU + (s.cracks ? Math.PI / 4 : 0); c.moveTo(0, r * 0.12); c.lineTo(Math.cos(a) * r * 1.4, r * 0.12 + Math.sin(a) * r * 1.4); } c.stroke(); }
  c.restore();
  if (s.plate) { c.strokeStyle = '#EDEFF3'; c.lineWidth = r * 0.2; poly(c, 6, r * 0.98, 0, 0.18); c.stroke(); c.strokeStyle = '#8D97A6'; c.lineWidth = r * 0.12; poly(c, 6, r * 1.14, 0, 0.18); c.stroke(); }
  if (s.ring) { c.strokeStyle = 'rgba(140,175,220,.9)'; c.lineWidth = r * 0.13; c.beginPath(); c.arc(0, 0, r * 1.38, t * 1.5, t * 1.5 + 1.4); c.moveTo(Math.cos(t * 1.5 + Math.PI) * r * 1.38, Math.sin(t * 1.5 + Math.PI) * r * 1.38); c.arc(0, 0, r * 1.38, t * 1.5 + Math.PI, t * 1.5 + Math.PI + 1.4); c.stroke(); }
  c.restore();
  if (s.cross) { c.fillStyle = 'rgba(255,255,255,.85)'; const q = r * (0.2 + 0.03 * walk); c.beginPath(); c.roundRect(-q * 0.4, r * 0.32, q * 0.8, q * 2, 1); c.roundRect(-q, r * 0.32 + q * 0.6, q * 2, q * 0.8, 1); c.fill(); }

  // Yeux : ils regardent dans le sens de la marche et clignent.
  const blink = (t * 0.45) % 1 > 0.95 ? 0.15 : 1, er = r * (e.def.boss ? 0.22 : 0.29);
  const ox = cos * r * 0.22, oy = Math.sin(angle) * r * 0.18 - r * 0.1;
  for (const k of [-1, 1]) {
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(ox + k * r * 0.33, oy, er, er * 1.12 * blink, 0, 0, TAU); c.fill();
    if (blink === 1) { c.fillStyle = '#23263A'; c.beginPath(); c.arc(ox + k * r * 0.33 + cos * er * 0.35, oy + Math.sin(angle) * er * 0.35, er * 0.52, 0, TAU); c.fill(); }
  }
  if (e.def.boss) { // Sourcils décidés.
    c.strokeStyle = '#fff'; c.lineWidth = r * 0.08; c.lineCap = 'round'; c.beginPath();
    for (const k of [-1, 1]) { c.moveTo(ox + k * r * 0.55, oy - r * 0.4); c.lineTo(ox + k * r * 0.18, oy - r * 0.27); }
    c.stroke();
  }
  extras(c, s, r, t, false, ox, oy);
  // Bouche : contente, puis inquiète quand la vie baisse.
  if (!s.mute && !s.mask) {
    const my = oy + r * 0.42, mw = r * 0.2;
    c.strokeStyle = '#fff'; c.lineWidth = Math.max(0.9, r * 0.09); c.lineCap = 'round'; c.beginPath(); c.moveTo(ox - mw, my);
    c.quadraticCurveTo(ox, my + (hp < 0.4 ? -1 : 1) * r * 0.2, ox + mw, my); c.stroke();
    if (hp < 0.4) { c.fillStyle = '#BFE8FF'; c.beginPath(); c.ellipse(ox + r * 0.78, oy - r * 0.2 + ((t * 2) % 1) * r * 0.4, r * 0.09, r * 0.15, 0, 0, TAU); c.fill(); }
  }
  if (s.mute) { c.strokeStyle = '#fff'; c.lineWidth = r * 0.09; c.beginPath(); c.moveTo(ox - r * 0.28, oy + r * 0.52); c.lineTo(ox + r * 0.28, oy + r * 0.52); c.stroke(); }
  if (e.shield > 0) {
    c.fillStyle = 'rgba(150,190,240,.22)'; c.strokeStyle = 'rgba(110,160,225,.85)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(0, 0, r * 1.45, 0, TAU); c.fill(); c.stroke();
  }
  c.restore();
  return left;
}
