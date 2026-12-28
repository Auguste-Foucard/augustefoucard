// Dessin des dés. L'idée visuelle de PIP : les points du dé sont le symbole de la famille,
// leur nombre est le niveau. Une seule lecture donne donc la famille et la puissance.
import { DICE } from '../data/dice.js';

const TAU = Math.PI * 2;
const G = 0.25;
const PIPS = {
  1: [[0, 0, 1]],
  2: [[-G, G, 0.6], [G, -G, 0.6]],
  3: [[-0.27, 0.27, 0.5], [0, 0, 0.5], [0.27, -0.27, 0.5]],
  4: [[-G, -G, 0.52], [G, -G, 0.52], [-G, G, 0.52], [G, G, 0.52]],
  5: [[-0.28, -0.28, 0.44], [0.28, -0.28, 0.44], [0, 0, 0.44], [-0.28, 0.28, 0.44], [0.28, 0.28, 0.44]],
  6: [[-0.23, -0.29, 0.42], [0.23, -0.29, 0.42], [-0.23, 0, 0.42], [0.23, 0, 0.42], [-0.23, 0.29, 0.42], [0.23, 0.29, 0.42]],
};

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

function paint(c, family, level, s, locked) {
  const r = s * 0.27;
  // Ombre douce, tranche, face, puis reflet en haut.
  c.save(); c.shadowColor = 'rgba(70,60,45,.24)'; c.shadowBlur = s * 0.16; c.shadowOffsetY = s * 0.08;
  c.fillStyle = locked ? '#DAD6CD' : DICE[family].color; roundRect(c, -s / 2, -s / 2, s, s, r); c.fill(); c.restore();
  if (!locked) { c.save(); roundRect(c, -s / 2, -s / 2, s, s, r); c.clip(); c.fillStyle = 'rgba(30,25,40,.14)'; c.fillRect(-s / 2, 0, s, s / 2); c.restore(); }
  c.fillStyle = locked ? '#E9E5DD' : faceFill(c, family, s);
  roundRect(c, -s / 2, -s / 2, s, s * 0.94, r); c.fill();
  c.save(); roundRect(c, -s / 2, -s / 2, s, s * 0.94, r); c.clip();
  const hi = c.createLinearGradient(0, -s / 2, 0, -s * 0.1);
  hi.addColorStop(0, 'rgba(255,255,255,.34)'); hi.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = hi; c.fillRect(-s / 2, -s / 2, s, s * 0.4); c.restore();
  for (const [x, y, k] of PIPS[level]) drawSymbol(c, family, x * s, y * s - s * 0.03, s * 0.27 * k, locked ? '#C6C0B4' : '#fff');
}

const cache = new Map();
// Image prête à l'emploi ; le dé occupe size, avec une marge de 25 % pour l'ombre.
export function dieSprite(family, level, size, dpr, locked = false) {
  const px = Math.round(size * dpr), key = `${family}|${level}|${px}|${locked}`;
  let cv = cache.get(key);
  if (!cv) {
    if (cache.size > 260) cache.clear();
    cv = document.createElement('canvas');
    cv.width = cv.height = Math.ceil(px * 1.5);
    const c = cv.getContext('2d');
    c.translate(cv.width / 2, cv.height / 2);
    paint(c, family, level, px, locked);
    cache.set(key, cv);
  }
  return cv;
}
