// Dessin vectoriel des objets (nourriture, cadeaux, jouets, objets étranges).
// Les mêmes fonctions servent dans la chambre, pendant les animations et pour les icônes de la boutique.
import { TAU } from './util.js';

const C = { line: 'rgba(120,70,90,0.35)' };
function blob(g, x, y, rx, ry, fill, stroke = C.line, lw = 1.5) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } }
function star(g, x, y, r, n = 5, inner = 0.5, rot = -Math.PI / 2) {
  g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, rr = i % 2 ? r * inner : r; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath();
}
function shine(g, x, y, r) { g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(x, y, r, r * 0.6, -0.6, 0, TAU); g.fill(); }

/** Dessine l'objet `id` centré en (x, y), taille s (≈ diamètre). t = temps (animations). */
export function drawItem(g, id, x, y, s, t = 0) {
  const u = s / 2; g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineCap = 'round';
  switch (id) {
    case 'biscuit': star(g, 0, 0, u * 0.95, 5, 0.55); g.fillStyle = '#f5c27a'; g.fill(); g.lineWidth = s * 0.04; g.strokeStyle = '#c98a4b'; g.stroke();
      for (const [a, b] of [[-0.2, -0.1], [0.2, 0.05], [0, 0.25]]) blob(g, a * u, b * u, u * 0.07, u * 0.07, '#ff8fb1', null); break;
    case 'lait': g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(-u * 0.42, -u * 0.35, u * 0.84, u * 1.25, u * 0.25); g.fill(); g.strokeStyle = '#b9c9e8'; g.lineWidth = s * 0.04; g.stroke();
      g.fillStyle = '#bfe3ff'; g.beginPath(); g.roundRect(-u * 0.3, -u * 0.8, u * 0.6, u * 0.5, u * 0.12); g.fill(); g.stroke();
      blob(g, -u * 0.1, u * 0.25, u * 0.2, u * 0.14, '#e8f3ff', null); blob(g, u * 0.12, u * 0.3, u * 0.16, u * 0.12, '#e8f3ff', null); break;
    case 'baie': blob(g, 0, u * 0.1, u * 0.75, u * 0.72, '#9b8cff', '#6a5bd6', s * 0.04); g.fillStyle = '#fff7c2'; star(g, u * 0.15, u * 0.05, u * 0.28, 4, 0.4); g.fill();
      g.fillStyle = '#7ad3a0'; g.beginPath(); g.ellipse(-u * 0.15, -u * 0.62, u * 0.3, u * 0.14, -0.5, 0, TAU); g.fill(); shine(g, -u * 0.3, -u * 0.15, u * 0.14); break;
    case 'gateau': { const cols = ['#ffb3c7', '#ffe08a', '#b6f0cf', '#a8d8ff', '#d6b8ff'];
      cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(-u * 0.8, u * 0.55 - i * u * 0.24, u * 1.6, u * 0.26); });
      g.strokeStyle = C.line; g.lineWidth = s * 0.03; g.strokeRect(-u * 0.8, -u * 0.67, u * 1.6, u * 1.48);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-u * 0.85, -u * 0.67); for (let i = 0; i <= 6; i++) g.quadraticCurveTo(-u * 0.85 + (i + 0.5) * u * 0.283, -u * 0.35, -u * 0.85 + (i + 1) * u * 0.283, -u * 0.67); g.lineTo(u * 0.85, -u * 0.8); g.lineTo(-u * 0.85, -u * 0.8); g.fill();
      g.fillStyle = '#ff7aa2'; g.fillRect(-u * 0.05, -u * 1.1, u * 0.1, u * 0.32); blob(g, 0, -u * 1.18, u * 0.08, u * 0.12, '#ffd36b', null); break; }
    case 'ruban': g.fillStyle = '#ff8fb8'; g.strokeStyle = '#d65f8c'; g.lineWidth = s * 0.035;
      for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(k * u * 0.6, -u * 0.7, k * u * 1.0, -u * 0.1, k * u * 0.9, u * 0.2); g.bezierCurveTo(k * u * 0.6, u * 0.4, k * u * 0.2, u * 0.1, 0, 0); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(k * u * 0.08, u * 0.08); g.lineTo(k * u * 0.45, u * 0.85); g.lineTo(k * u * 0.2, u * 0.75); g.lineTo(k * u * 0.0, u * 0.9); g.closePath(); g.fill(); g.stroke(); }
      blob(g, 0, 0, u * 0.18, u * 0.18, '#ffb3cf', '#d65f8c', s * 0.035); break;
    case 'fleurs': for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, px = Math.cos(a) * u * 0.62, py = Math.sin(a) * u * 0.62;
        g.fillStyle = '#86d6a4'; g.beginPath(); g.ellipse(px * 0.95, py * 0.95, u * 0.2, u * 0.1, a + 1.2, 0, TAU); g.fill();
        const col = ['#ffb3c7', '#fff2a8', '#c9b8ff', '#a8e6ff'][i % 4]; for (let p = 0; p < 5; p++) { const b = (p / 5) * TAU; blob(g, px + Math.cos(b) * u * 0.1, py + Math.sin(b) * u * 0.1, u * 0.09, u * 0.09, col, null); } blob(g, px, py, u * 0.06, u * 0.06, '#ffd36b', null); } break;
    case 'lapin': g.fillStyle = '#f4f0ff'; g.strokeStyle = '#b8a8d8'; g.lineWidth = s * 0.035;
      for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * u * 0.25, -u * 0.6, u * 0.14, u * 0.4, k * 0.2, 0, TAU); g.fill(); g.stroke(); blob(g, k * u * 0.25, -u * 0.6, u * 0.06, u * 0.26, '#ffc2d6', null); }
      blob(g, 0, u * 0.45, u * 0.5, u * 0.42, '#f4f0ff', '#b8a8d8', s * 0.035); blob(g, 0, -u * 0.08, u * 0.48, u * 0.42, '#f4f0ff', '#b8a8d8', s * 0.035);
      g.fillStyle = '#4a3a66'; g.beginPath(); g.arc(-u * 0.17, -u * 0.12, u * 0.06, 0, TAU); g.arc(u * 0.17, -u * 0.12, u * 0.06, 0, TAU); g.fill();
      g.strokeStyle = '#8a6a9a'; g.beginPath(); g.moveTo(-u * 0.12, u * 0.06); g.lineTo(u * 0.12, u * 0.06); g.stroke(); break;
    case 'neige': blob(g, 0, u * 0.62, u * 0.62, u * 0.22, '#c98a6b', '#9a6248', s * 0.035);
      g.fillStyle = 'rgba(200,235,255,0.55)'; g.beginPath(); g.arc(0, -u * 0.05, u * 0.7, 0, TAU); g.fill(); g.strokeStyle = 'rgba(140,180,220,0.8)'; g.lineWidth = s * 0.03; g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, u * 0.42, u * 0.55, u * 0.14, 0, 0, TAU); g.fill();
      g.fillStyle = '#ffb3c7'; g.fillRect(-u * 0.22, u * 0.0, u * 0.44, u * 0.38); g.fillStyle = '#d97a9a'; g.beginPath(); g.moveTo(-u * 0.3, u * 0.02); g.lineTo(0, -u * 0.28); g.lineTo(u * 0.3, u * 0.02); g.fill();
      g.fillStyle = '#ffe9a8'; g.fillRect(-u * 0.06, u * 0.14, u * 0.12, u * 0.12);
      for (let i = 0; i < 7; i++) { const a = t * 0.6 + i * 1.7; blob(g, Math.sin(a) * u * 0.45, -u * 0.4 + ((t * 0.15 + i * 0.14) % 0.8) * u, u * 0.04, u * 0.04, '#fff', null); }
      shine(g, -u * 0.35, -u * 0.4, u * 0.14); break;
    case 'boite': g.fillStyle = '#ffd6e4'; g.strokeStyle = '#c98aa4'; g.lineWidth = s * 0.035; g.beginPath(); g.roundRect(-u * 0.75, -u * 0.1, u * 1.5, u * 0.75, u * 0.12); g.fill(); g.stroke();
      g.fillStyle = '#ffc2d6'; g.beginPath(); g.roundRect(-u * 0.8, -u * 0.38, u * 1.6, u * 0.32, u * 0.1); g.fill(); g.stroke();
      g.fillStyle = '#ffe08a'; star(g, 0, u * 0.28, u * 0.2, 5, 0.5); g.fill();
      g.strokeStyle = '#c9a06b'; g.lineWidth = s * 0.05; g.beginPath(); g.moveTo(u * 0.8, u * 0.2); g.lineTo(u * 1.0, u * 0.2); g.stroke(); g.save(); g.translate(u * 1.0, u * 0.2); g.rotate(t * 2); g.beginPath(); g.moveTo(0, -u * 0.18); g.lineTo(0, u * 0.18); g.stroke(); g.restore(); break;
    case 'balle': blob(g, 0, 0, u * 0.8, u * 0.8, '#ff9fb8', '#d6668c', s * 0.04);
      g.save(); g.beginPath(); g.arc(0, 0, u * 0.8, 0, TAU); g.clip(); g.fillStyle = '#fff3a8'; g.fillRect(-u, -u * 0.18, u * 2, u * 0.36); g.restore();
      g.strokeStyle = '#d6668c'; g.lineWidth = s * 0.04; g.beginPath(); g.arc(0, 0, u * 0.8, 0, TAU); g.stroke(); shine(g, -u * 0.32, -u * 0.38, u * 0.16); break;
    case 'pelote': blob(g, 0, 0, u * 0.8, u * 0.8, '#a8d8ff', '#6a9ccc', s * 0.04); g.strokeStyle = '#7fb3e0'; g.lineWidth = s * 0.03;
      for (let i = -2; i <= 2; i++) { g.beginPath(); g.ellipse(0, 0, u * 0.78, u * (0.2 + Math.abs(i) * 0.12), i * 0.5, 0, TAU); g.stroke(); }
      g.strokeStyle = '#6a9ccc'; g.beginPath(); g.moveTo(u * 0.7, u * 0.3); g.quadraticCurveTo(u * 1.1, u * 0.6, u * 0.9, u * 0.95); g.stroke(); break;
    case 'etoile': g.save(); g.rotate(Math.sin(t * 2) * 0.2); star(g, 0, 0, u * 0.95, 5, 0.5); g.fillStyle = '#ffe08a'; g.fill(); g.strokeStyle = '#e0a83c'; g.lineWidth = s * 0.045; g.stroke();
      g.fillStyle = '#5a4378'; g.beginPath(); g.arc(-u * 0.18, -u * 0.05, u * 0.07, 0, TAU); g.arc(u * 0.18, -u * 0.05, u * 0.07, 0, TAU); g.fill();
      g.strokeStyle = '#5a4378'; g.lineWidth = s * 0.03; g.beginPath(); g.arc(0, u * 0.05, u * 0.12, 0.2, Math.PI - 0.2); g.stroke(); g.restore(); break;
    case 'coussins': blob(g, -u * 0.3, u * 0.2, u * 0.6, u * 0.4, '#c9b8ff', '#9a86d6', s * 0.035); blob(g, u * 0.35, u * 0.25, u * 0.55, u * 0.36, '#ffc2d6', '#d68aa8', s * 0.035); blob(g, 0, -u * 0.25, u * 0.5, u * 0.34, '#bfe8d4', '#7fbf9e', s * 0.035); break;
    case 'plante': g.fillStyle = '#e6a07a'; g.beginPath(); g.moveTo(-u * 0.45, u * 0.2); g.lineTo(u * 0.45, u * 0.2); g.lineTo(u * 0.32, u * 0.9); g.lineTo(-u * 0.32, u * 0.9); g.closePath(); g.fill();
      for (const [a, l] of [[-0.6, 0.8], [0, 1], [0.6, 0.8], [-0.25, 0.6], [0.3, 0.65]]) { g.save(); g.translate(0, u * 0.2); g.rotate(a + Math.sin(t + a * 3) * 0.05); g.fillStyle = '#7fcf9a'; g.beginPath(); g.ellipse(0, -u * l * 0.5, u * 0.14, u * l * 0.5, 0, 0, TAU); g.fill(); g.restore(); } break;
    case 'guirlande': g.strokeStyle = '#8a7a6a'; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(-u, -u * 0.3); g.quadraticCurveTo(0, u * 0.6, u, -u * 0.3); g.stroke();
      ['#ffd36b', '#ff9fb8', '#a8d8ff', '#b6f0cf', '#d6b8ff'].forEach((c, i) => { const k = (i + 0.5) / 5, px = -u + k * 2 * u, py = -u * 0.3 + 4 * k * (1 - k) * u * 0.45; blob(g, px, py + u * 0.12, u * 0.12, u * 0.16, c, null); }); break;
    case 'tapis': g.fillStyle = '#e8f3ff'; for (const [a, b, r] of [[-0.45, 0.1, 0.4], [0, -0.1, 0.5], [0.45, 0.1, 0.4], [0, 0.25, 0.45]]) { g.beginPath(); g.ellipse(a * u, b * u, r * u, r * u * 0.7, 0, 0, TAU); g.fill(); } break;
    case 'mobile': g.strokeStyle = '#b89a7a'; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(0, -u); g.lineTo(0, -u * 0.6); g.moveTo(-u * 0.7, -u * 0.6); g.lineTo(u * 0.7, -u * 0.6); g.stroke();
      [-0.7, 0, 0.7].forEach((k, i) => { g.beginPath(); g.moveTo(k * u, -u * 0.6); g.lineTo(k * u, -u * 0.1 + i % 2 * u * 0.3); g.stroke(); g.fillStyle = ['#ffe08a', '#c9b8ff', '#ffb3c7'][i]; star(g, k * u, i % 2 * u * 0.3, u * 0.22); g.fill(); }); break;
    case 'veilleuse': g.fillStyle = '#fff2b8'; g.beginPath(); g.arc(0, 0, u * 0.75, 0.6, TAU - 0.6 + Math.PI * 0.0); g.arc(u * 0.3, -u * 0.15, u * 0.6, TAU - 0.9, 0.9, true); g.fill(); g.strokeStyle = '#e0b860'; g.lineWidth = s * 0.03; g.stroke(); break;
    case 'bougie': g.fillStyle = '#2a1f33'; g.beginPath(); g.roundRect(-u * 0.28, -u * 0.35, u * 0.56, u * 1.1, u * 0.1); g.fill();
      g.fillStyle = '#1a1220'; g.beginPath(); g.ellipse(0, -u * 0.35, u * 0.28, u * 0.08, 0, 0, TAU); g.fill();
      g.fillStyle = '#8a4dff'; g.beginPath(); g.moveTo(0, u * 0.98); g.quadraticCurveTo(u * 0.2, u * 0.8, 0, u * 0.68 + Math.sin(t * 8) * u * 0.03); g.quadraticCurveTo(-u * 0.2, u * 0.8, 0, u * 0.98); g.fill(); // la flamme brûle vers le bas
      g.strokeStyle = '#555'; g.lineWidth = s * 0.02; g.beginPath(); g.moveTo(0, -u * 0.35); g.lineTo(0, -u * 0.5); g.stroke(); break;
    case 'oeuf': { const w = Math.sin(t * 1.3) * 0.06; g.rotate(w); blob(g, 0, 0, u * 0.6, u * 0.8, '#2e2340', '#5a3f7a', s * 0.035);
      g.strokeStyle = '#b06cff'; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(-u * 0.35, -u * 0.2); g.lineTo(-u * 0.1, 0); g.lineTo(u * 0.1, -u * 0.25); g.lineTo(u * 0.3, -u * 0.05); g.stroke();
      g.fillStyle = 'rgba(176,108,255,0.5)'; g.beginPath(); g.arc(-u * 0.2, u * 0.25, u * 0.08, 0, TAU); g.fill(); break; }
    case 'miroir': g.fillStyle = '#c9a06b'; g.beginPath(); g.ellipse(0, 0, u * 0.7, u * 0.95, 0, 0, TAU); g.fill();
      g.fillStyle = '#cfd8ea'; g.beginPath(); g.ellipse(0, 0, u * 0.56, u * 0.8, 0, 0, TAU); g.fill(); shine(g, -u * 0.2, -u * 0.35, u * 0.18); break;
    default: blob(g, 0, 0, u * 0.6, u * 0.6, '#ddd', null);
  }
  g.restore();
}

const cache = new Map();
/** Icône PNG (data URL) d'un objet, mise en cache pour l'interface. */
export function itemIcon(id) {
  if (cache.has(id)) return cache.get(id);
  const c = document.createElement('canvas'); c.width = c.height = 112; const g = c.getContext('2d'); drawItem(g, id, 56, 58, 76, 0.5);
  const url = c.toDataURL(); cache.set(id, url); return url;
}
