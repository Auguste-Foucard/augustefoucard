// Dessin des dés : des personnages. Couleur, coiffe et visage disent la famille ; la rangée de
// symboles sous le visage dit le niveau. Le corps est mis en cache, le visage est dessiné en direct.
import { DICE } from '../data/dice.js';

const TAU = Math.PI * 2;
// Niveau : une rangée de symboles sous le visage.
const ROW = { 1: 0.085, 2: 0.08, 3: 0.075, 4: 0.066, 5: 0.058, 6: 0.052 };

export function roundRect(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }

// Symboles, dessinés dans un cercle de rayon r centré sur l'origine.
const SYMBOLS = {
  impact(c, r) { c.beginPath(); c.arc(0, 0, r * 0.82, 0, TAU); c.fill(); },
  rafale(c, r) {
    c.lineWidth = r * 0.42; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    for (const x of [-0.55, 0.15]) { c.moveTo(x * r, -r * 0.6); c.lineTo((x + 0.5) * r, 0); c.lineTo(x * r, r * 0.6); }
    c.stroke();
  },
  givre(c, r) {
    c.lineWidth = r * 0.34; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + Math.PI / 2; c.moveTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); c.lineTo(-Math.cos(a) * r * 0.85, -Math.sin(a) * r * 0.85); }
    c.stroke();
  },
  detonation(c, r) {
    c.lineJoin = 'round'; c.lineWidth = r * 0.16; c.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, q = i % 2 ? r * 0.5 : r * 0.95; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    c.closePath(); c.fill(); c.stroke();
  },
  venin(c, r) {
    c.beginPath(); c.moveTo(0, -r); c.bezierCurveTo(r * 0.35, -r * 0.4, r * 0.75, 0, r * 0.75, r * 0.3);
    c.arc(0, r * 0.25, r * 0.75, 0.06, Math.PI - 0.06); c.bezierCurveTo(-r * 0.75, 0, -r * 0.35, -r * 0.4, 0, -r); c.fill();
  },
  resonance(c, r) {
    c.lineWidth = r * 0.26; c.beginPath(); c.arc(0, 0, r * 0.8, 0, TAU); c.stroke();
    c.beginPath(); c.arc(0, 0, r * 0.32, 0, TAU); c.fill();
  },
  extraction(c, r) {
    c.lineJoin = 'round'; c.lineWidth = r * 0.2; c.beginPath();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6; c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); }
    c.closePath(); c.fill(); c.stroke();
  },
  arc(c, r) {
    c.lineJoin = 'round'; c.lineWidth = r * 0.14; c.beginPath();
    for (const [x, y] of [[0.25, -1], [-0.6, 0.15], [-0.05, 0.15], [-0.25, 1], [0.6, -0.2], [0.05, -0.2]]) c.lineTo(x * r, y * r);
    c.closePath(); c.fill(); c.stroke();
  },
  orbite(c, r) {
    c.beginPath(); c.arc(0, 0, r * 0.4, 0, TAU); c.fill();
    c.lineWidth = r * 0.2; c.beginPath(); c.arc(0, 0, r * 0.82, 0.1, TAU - 1.3); c.stroke();
    c.beginPath(); c.arc(Math.cos(-0.6) * r * 0.82, Math.sin(-0.6) * r * 0.82, r * 0.27, 0, TAU); c.fill();
  },
  gravite(c, r) {
    c.lineWidth = r * 0.27; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 1.6, q = r * (0.08 + 0.82 * t); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    c.stroke();
  },
  prisme(c, r) {
    c.lineJoin = 'round'; c.lineWidth = r * 0.24; c.beginPath();
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85 + r * 0.14); }
    c.closePath(); c.fill(); c.stroke();
  },
  eclipse(c, r) {
    c.beginPath(); c.arc(0, 0, r * 0.88, 0.5, TAU - 0.9); c.arc(r * 0.42, -r * 0.16, r * 0.68, TAU - 1.35, 0.95, true); c.closePath(); c.fill();
  },
};

export function drawSymbol(c, family, x, y, r, color = '#fff') {
  c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = color; SYMBOLS[family](c, r); c.restore();
}

export function faceFill(c, family, s) {
  const f = DICE[family];
  if (f.rainbow) {
    const g = c.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
    ['#F58E9C', '#F6B673', '#8FD3A0', '#7FB2F2', '#B592EC'].forEach((k, i) => g.addColorStop(i / 4, k));
    return g;
  }
  const g = c.createLinearGradient(-s * 0.2, -s / 2, s * 0.2, s / 2);
  g.addColorStop(0, f.light); g.addColorStop(1, f.color);
  return g;
}


const line = (c, w, col, pts, close) => { c.lineWidth = w; c.strokeStyle = col; c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (p.length === 4 ? c.quadraticCurveTo(...p) : c[i ? 'lineTo' : 'moveTo'](...p))); if (close) c.closePath(); c.stroke(); };
const disc = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const shape = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => (p.length === 4 ? c.quadraticCurveTo(...p) : c[i ? 'lineTo' : 'moveTo'](...p))); c.closePath(); c.fill(); };

// Coiffes, en fractions de la taille du dé (haut du dé : y = -0.5). « back » passe derrière le corps.
const HATS = {
  impact: { // Bandeau de bagarreur, nœud au vent.
    back(c) { shape(c, '#B93F45', [[0.44, -0.27], [0.66, -0.44], [0.62, -0.26], [0.7, -0.14]]); },
    front(c) { c.fillStyle = '#C9484C'; c.fillRect(-0.5, -0.35, 1, 0.13); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(-0.5, -0.35, 1, 0.035); },
  },
  rafale: { // Lunettes d'aviateur relevées et mèches couchées par la vitesse.
    back(c) { for (const y of [-0.52, -0.4, -0.28]) line(c, 0.07, '#2AA3B5', [[-0.42, y + 0.06], [-0.62, y]]); },
    front(c) { c.fillStyle = '#23808E'; c.fillRect(-0.5, -0.4, 1, 0.07); for (const x of [-0.17, 0.17]) { disc(c, x, -0.37, 0.135, '#1F6F7C'); disc(c, x, -0.37, 0.09, '#D9FAFF'); disc(c, x - 0.03, -0.4, 0.03, '#fff'); } },
  },
  givre: { // Bonnet à pompon.
    back(c) { disc(c, 0, -0.67, 0.12, '#fff'); },
    front(c) { shape(c, '#4470CC', [[-0.4, -0.38], [-0.36, -0.64, 0, -0.62], [0.36, -0.64, 0.4, -0.38]]); c.fillStyle = '#F4F8FF'; c.beginPath(); c.roundRect(-0.47, -0.43, 0.94, 0.14, 0.07); c.fill(); },
  },
  detonation: { // Mèche allumée.
    back(c) { line(c, 0.06, '#8A6A4A', [[0, -0.45], [0.03, -0.66, 0.16, -0.62]]); drawSymbol(c, 'detonation', 0.19, -0.63, 0.13, '#F7C948'); disc(c, 0.19, -0.63, 0.05, '#fff'); },
    front(c) { c.fillStyle = '#C96F2A'; c.beginPath(); c.roundRect(-0.13, -0.55, 0.26, 0.11, 0.04); c.fill(); },
  },
  venin: { // Deux feuilles.
    back(c) { shape(c, '#3F9A62', [[0, -0.45], [-0.06, -0.74, -0.32, -0.68], [-0.28, -0.46, 0, -0.45]]); shape(c, '#6FCB8E', [[0, -0.45], [0.06, -0.8, 0.3, -0.72], [0.28, -0.46, 0, -0.45]]); },
    front() {},
  },
  resonance: { // Casque de musique.
    back(c) { c.lineWidth = 0.09; c.strokeStyle = '#3F4257'; c.beginPath(); c.arc(0, -0.16, 0.52, Math.PI, 0); c.stroke(); },
    front(c) { c.fillStyle = '#3F4257'; c.beginPath(); c.roundRect(-0.6, -0.24, 0.17, 0.34, 0.08); c.roundRect(0.43, -0.24, 0.17, 0.34, 0.08); c.fill(); },
  },
  extraction: { // Casque de mineur et sa lampe.
    back() {},
    front(c) { shape(c, '#F2C545', [[-0.43, -0.33], [-0.42, -0.68, 0, -0.67], [0.42, -0.68, 0.43, -0.33]]); c.fillStyle = '#D9A52B'; c.beginPath(); c.roundRect(-0.54, -0.38, 1.08, 0.08, 0.04); c.fill(); disc(c, 0, -0.48, 0.115, '#8D6A1F'); disc(c, 0, -0.48, 0.08, '#FFFBE0'); },
  },
  arc: { // Coiffure électrique.
    back(c) { shape(c, '#6E45C4', [[-0.42, -0.36], [-0.54, -0.68], [-0.25, -0.53], [-0.13, -0.78], [0.05, -0.54], [0.27, -0.76], [0.26, -0.5], [0.56, -0.62], [0.42, -0.36]]); },
    front() {},
  },
  orbite: { // Antennes.
    back(c) { line(c, 0.05, '#B9558A', [[-0.16, -0.45], [-0.18, -0.62, -0.28, -0.66]]); line(c, 0.05, '#B9558A', [[0.16, -0.45], [0.18, -0.62, 0.28, -0.66]]); disc(c, -0.29, -0.67, 0.085, '#FFD3E8'); disc(c, 0.29, -0.67, 0.085, '#FFD3E8'); },
    front() {},
  },
  gravite: { // Petites cornes d'ogre.
    back(c) { shape(c, '#EFE8D8', [[-0.4, -0.36], [-0.56, -0.55, -0.4, -0.72], [-0.36, -0.55, -0.14, -0.46]]); shape(c, '#EFE8D8', [[0.4, -0.36], [0.56, -0.55, 0.4, -0.72], [0.36, -0.55, 0.14, -0.46]]); },
    front() {},
  },
  prisme: { // Corne de licorne et crinière.
    back(c) { ['#F58E9C', '#F6B673', '#8FD3A0', '#7FB2F2'].forEach((k, i) => disc(c, -0.48 + i * 0.05, 0.12 - i * 0.18, 0.12, k)); shape(c, '#FFE9A8', [[-0.1, -0.44], [0.04, -0.82], [0.14, -0.44]]); line(c, 0.03, '#E3B766', [[-0.04, -0.56], [0.1, -0.53]]); line(c, 0.03, '#E3B766', [[0, -0.67], [0.08, -0.65]]); },
    front() {},
  },
  eclipse: { // Bonnet de nuit.
    back(c) { shape(c, '#2F3296', [[-0.36, -0.42], [-0.2, -0.8, 0.34, -0.66], [0.62, -0.52, 0.56, -0.28], [0.42, -0.44, 0.3, -0.42]]); disc(c, 0.56, -0.25, 0.085, '#FFE9A8'); },
    front(c) { c.fillStyle = '#E8E8FA'; c.beginPath(); c.roundRect(-0.44, -0.47, 0.86, 0.12, 0.06); c.fill(); },
  },
};

function paint(c, family, level, s, locked) {
  const r = s * 0.27, body = (col, dy, h) => { c.fillStyle = col; roundRect(c, -s / 2, -s / 2 + dy, s, h, r); c.fill(); };
  const hat = (k) => { c.save(); c.scale(s, s); HATS[family][k](c); c.restore(); };
  if (!locked) hat('back');
  // Petits pieds.
  c.fillStyle = locked ? '#CFC9BD' : 'rgba(45,40,60,.55)';
  c.beginPath(); c.ellipse(-s * 0.2, s * 0.5, s * 0.12, s * 0.065, 0, 0, TAU); c.ellipse(s * 0.2, s * 0.5, s * 0.12, s * 0.065, 0, 0, TAU); c.fill();
  c.save(); c.shadowColor = 'rgba(70,60,45,.24)'; c.shadowBlur = s * 0.14; c.shadowOffsetY = s * 0.07; body(locked ? '#DAD6CD' : DICE[family].color, 0, s); c.restore();
  if (!locked) { c.save(); roundRect(c, -s / 2, -s / 2, s, s, r); c.clip(); c.fillStyle = 'rgba(30,25,40,.14)'; c.fillRect(-s / 2, 0, s, s / 2); c.restore(); }
  body(locked ? '#E9E5DD' : faceFill(c, family, s), 0, s * 0.95);
  c.save(); roundRect(c, -s / 2, -s / 2, s, s * 0.95, r); c.clip();
  if (!locked) hat('front');
  c.restore();
  if (!locked && ['givre', 'extraction', 'resonance', 'eclipse', 'rafale'].includes(family)) hat('front');
  if (locked) return drawSymbol(c, family, 0, 0, s * 0.24, '#C6C0B4');
  const q = ROW[level], step = q * 2.3;
  for (let i = 0; i < level; i++) drawSymbol(c, family, (i - (level - 1) / 2) * step * s, s * 0.32, q * s, '#fff');
}

// Visage. mood : idle | fire | happy | sleep | scared | dizzy ; look : direction du regard.
const FACES = {
  impact: { eye: 1, brow: 0.05, mouth: 'smirk' }, rafale: { eye: 1.1, mouth: 'grin' }, givre: { eye: 0.92, mouth: 'wave' }, detonation: { eye: 1.15, mouth: 'grin' },
  venin: { eye: 1.05, mouth: 'tongue' }, resonance: { eye: 0.95, mouth: 'smile' }, extraction: { eye: 0.92, mouth: 'teeth' }, arc: { eye: 1.2, mouth: 'o', odd: 1 },
  orbite: { eye: 1.08, mouth: 'smile', lid: 0.25 }, gravite: { eye: 0.95, mouth: 'fangs', brow: 0.04 }, prisme: { eye: 1.1, mouth: 'smile', lash: 1 }, eclipse: { eye: 1.05, mouth: 'flat', lid: 0.42 },
};
export function drawFace(c, family, s, { look = 0.6, gaze = 1, mood = 'idle', t = 0, seed = 0, trait = null } = {}) {
  const f = FACES[family], ink = '#25273A';
  c.save(); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
  const lx = Math.cos(look) * 0.035 * gaze, ly = Math.sin(look) * 0.035 * gaze, y = -0.075, gap = 0.17;
  const blink = mood !== 'sleep' && (t * 0.31 + seed * 0.37) % 1 > 0.965;
  c.fillStyle = trait === 'timide' ? 'rgba(255,90,120,.6)' : 'rgba(255,120,140,.38)';
  c.beginPath(); c.ellipse(-0.33, y + 0.13, 0.075, 0.05, 0, 0, TAU); c.ellipse(0.33, y + 0.13, 0.075, 0.05, 0, 0, TAU); c.fill();
  for (const k of [-1, 1]) {
    const x = k * gap, r = 0.125 * f.eye * (f.odd && k > 0 ? 0.78 : 1) * (mood === 'scared' ? 1.18 : 1);
    if (mood === 'sleep' || blink) { line(c, 0.045, ink, [[x - r * 0.8, y], [x, y + r * 0.7, x + r * 0.8, y]]); continue; }
    if (mood === 'happy') { line(c, 0.055, ink, [[x - r * 0.8, y + r * 0.3], [x, y - r * 0.9, x + r * 0.8, y + r * 0.3]]); continue; }
    if (mood === 'dizzy') { line(c, 0.045, ink, [[x - r * 0.6, y - r * 0.6], [x + r * 0.6, y + r * 0.6]]); line(c, 0.045, ink, [[x + r * 0.6, y - r * 0.6], [x - r * 0.6, y + r * 0.6]]); continue; }
    c.save(); c.beginPath(); c.ellipse(x, y, r, r * 1.12, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.clip();
    const p = r * (mood === 'scared' ? 0.36 : 0.6); disc(c, x + lx * f.eye, y + ly * f.eye, p, ink); disc(c, x + lx - p * 0.35, y + ly - p * 0.4, p * 0.36, '#fff');
    if (f.lid || mood === 'fire') { c.fillStyle = DICE[family]?.color || '#FFFAEF'; c.fillRect(x - r, y - r * 1.2, r * 2, r * 2.4 * Math.max(f.lid || 0, mood === 'fire' ? 0.22 : 0)); }
    c.restore();
    if (f.lash) for (const a of [0.2, 0.55]) line(c, 0.025, ink, [[x + k * r * Math.cos(a), y - r * Math.sin(a)], [x + k * r * 1.45 * Math.cos(a), y - r * 1.5 * Math.sin(a)]]);
    if (f.brow || mood === 'fire') line(c, f.brow || 0.035, ink, [[x + k * r * 0.9, y - r * 1.45], [x - k * r * 0.7, y - r * 0.95]]);
  }
  const m = y + 0.185, mouth = mood === 'happy' ? 'open' : mood === 'fire' ? 'shout' : mood === 'scared' || mood === 'dizzy' ? 'wave' : mood === 'sleep' ? 'dot' : trait === 'gourmand' ? 'tongue' : f.mouth;
  const w = 0.03;
  if (mouth === 'smile') line(c, w, ink, [[-0.07, m - 0.01], [0, m + 0.07, 0.07, m - 0.01]]);
  if (mouth === 'smirk') line(c, w, ink, [[-0.06, m + 0.02], [0.03, m + 0.04, 0.08, m - 0.02]]);
  if (mouth === 'flat') line(c, w, ink, [[-0.045, m + 0.01], [0.045, m + 0.01]]);
  if (mouth === 'wave') line(c, w, ink, [[-0.08, m + 0.02], [-0.04, m - 0.03, 0, m + 0.015], [0.04, m + 0.05, 0.08, m]]);
  if (mouth === 'dot' || mouth === 'o') disc(c, 0, m + 0.015, mouth === 'o' ? 0.04 : 0.025, ink);
  if (mouth === 'shout') { c.fillStyle = '#6B2038'; c.beginPath(); c.ellipse(0, m + 0.02, 0.06, 0.055, 0, 0, TAU); c.fill(); }
  if (['open', 'grin', 'teeth', 'fangs', 'tongue'].includes(mouth)) {
    const mw = mouth === 'open' ? 0.1 : 0.085;
    c.save(); c.beginPath(); c.moveTo(-mw, m - 0.025); c.quadraticCurveTo(0, m - 0.005, mw, m - 0.025); c.quadraticCurveTo(mw * 0.8, m + 0.09, 0, m + 0.09); c.quadraticCurveTo(-mw * 0.8, m + 0.09, -mw, m - 0.025); c.closePath(); c.fillStyle = '#6B2038'; c.fill(); c.clip();
    if (mouth === 'grin') { c.fillStyle = '#fff'; c.fillRect(-0.1, m - 0.03, 0.2, 0.045); }
    if (mouth === 'teeth') { c.fillStyle = '#fff'; c.fillRect(-0.042, m - 0.03, 0.038, 0.06); c.fillRect(0.004, m - 0.03, 0.038, 0.06); }
    if (mouth === 'fangs') { shape(c, '#fff', [[-0.065, m - 0.03], [-0.02, m - 0.03], [-0.042, m + 0.035]]); shape(c, '#fff', [[0.02, m - 0.03], [0.065, m - 0.03], [0.042, m + 0.035]]); }
    if (mouth === 'open') disc(c, 0, m + 0.09, 0.05, '#F07A93');
    c.restore();
    if (mouth === 'tongue') { c.fillStyle = '#F07A93'; c.beginPath(); c.roundRect(-0.005, m + 0.03, 0.065, 0.085, 0.032); c.fill(); }
  }
  drawTrait(c, trait, y, m, ink, t);
  c.restore();
}
// Chaque caractère se voit : moustache, lunettes, nœud papillon…
function drawTrait(c, trait, y, m, ink, t) {
  if (trait === 'costaud') { shape(c, '#5A3B2E', [[0, m - 0.05], [0.12, m - 0.09, 0.19, m + 0.01], [0.08, m + 0.035, 0, m - 0.005], [-0.08, m + 0.035, -0.19, m + 0.01], [-0.12, m - 0.09, 0, m - 0.05]]); }
  if (trait === 'curieux') { c.lineWidth = 0.035; c.strokeStyle = ink; for (const k of [-1, 1]) { c.beginPath(); c.arc(k * 0.17, y, 0.155, 0, TAU); c.stroke(); } line(c, 0.035, ink, [[-0.02, y], [0.02, y]]); }
  if (trait === 'nerveux') { const d = (t * 0.8) % 1; c.globalAlpha = 1 - d * 0.6; shape(c, '#BFE8FF', [[0.4, y - 0.2 + d * 0.1], [0.46, y - 0.08 + d * 0.1, 0.4, y - 0.06 + d * 0.1], [0.34, y - 0.08 + d * 0.1, 0.4, y - 0.2 + d * 0.1]]); c.globalAlpha = 1; }
  if (trait === 'chanceux') { for (let i = 0; i < 4; i++) disc(c, 0.42 + Math.cos(i * 1.57 + 0.78) * 0.06, -0.4 + Math.sin(i * 1.57 + 0.78) * 0.06, 0.06, i % 2 ? '#4FAF73' : '#3F9A62'); }
  if (trait === 'teigneux') { c.save(); c.translate(0.3, y - 0.17); c.rotate(-0.6); c.fillStyle = '#F6DDBE'; c.beginPath(); c.roundRect(-0.11, -0.04, 0.22, 0.08, 0.04); c.fill(); c.fillStyle = '#D9B48A'; c.fillRect(-0.03, -0.04, 0.06, 0.08); c.restore(); }
  if (trait === 'copain') { shape(c, '#E5484D', [[0, 0.21], [-0.14, 0.15], [-0.14, 0.27]]); shape(c, '#E5484D', [[0, 0.21], [0.14, 0.15], [0.14, 0.27]]); disc(c, 0, 0.21, 0.035, '#fff'); }
  if (trait === 'etoile') { c.save(); c.translate(0.42, -0.42); c.rotate(Math.sin(t * 2) * 0.25); c.fillStyle = '#FFD23F'; c.strokeStyle = '#fff'; c.lineWidth = 0.05; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, q = i % 2 ? 0.075 : 0.16; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); c.restore(); }
}

const cache = new Map();
export const PAD = 2; // la coiffe et l'ombre débordent : l'image fait deux fois la taille du dé
export function dieSprite(family, level, size, dpr, locked = false) {
  const px = Math.round(size * dpr), key = `${family}|${level}|${px}|${locked}`;
  let cv = cache.get(key);
  if (!cv) {
    if (cache.size > 260) cache.clear();
    cv = document.createElement('canvas');
    cv.width = cv.height = Math.ceil(px * PAD);
    const c = cv.getContext('2d');
    c.translate(cv.width / 2, cv.height / 2);
    paint(c, family, level, px, locked);
    cache.set(key, cv);
  }
  return cv;
}
// Pip : le petit dé qui dort au bout du chemin, et que tout le monde protège.
export function drawPip(c, x, y, s, { t = 0, mood = 'sleep' } = {}) {
  c.save(); c.translate(x, y); if (mood === 'scared') c.translate(Math.sin(t * 60) * 0.8, 0); if (mood === 'happy') c.translate(0, -Math.abs(Math.sin(t * 9)) * s * 0.18);
  const b = mood === 'sleep' ? 1 + Math.sin(t * 2) * 0.03 : 1; c.scale(s / b, s * b);
  c.fillStyle = 'rgba(70,60,45,.16)'; c.beginPath(); c.ellipse(0, 0.5, 0.52, 0.12, 0, 0, TAU); c.fill();
  c.fillStyle = '#E8D9BE'; c.beginPath(); c.roundRect(-0.5, -0.5, 1, 1, 0.3); c.fill();
  c.fillStyle = '#FFFAEF'; c.beginPath(); c.roundRect(-0.5, -0.5, 1, 0.94, 0.3); c.fill();
  c.lineWidth = 0.05; c.strokeStyle = '#D9C7A6'; c.beginPath(); c.roundRect(-0.5, -0.5, 1, 1, 0.3); c.stroke();
  line(c, 0.06, '#8FBF7F', [[0, -0.48], [0.02, -0.66, 0.1, -0.7]]); shape(c, '#8FBF7F', [[0.06, -0.66], [0.2, -0.86, 0.32, -0.7], [0.2, -0.6, 0.06, -0.66]]);
  FACES.pip ||= { eye: 1.15, mouth: 'smile' };
  c.scale(1.12, 1.12); drawFace(c, 'pip', 1, { mood, t, look: Math.PI });
  c.restore();
}
