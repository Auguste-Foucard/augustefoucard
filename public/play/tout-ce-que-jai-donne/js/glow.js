// Lueurs : des dégradés radiaux pré-calculés (bien plus rapides que d'en créer un à chaque image).
import { rgba } from './util.js';
const cache = new Map();
export function sprite(c) {
  const q = [c[0] & 0xf8, c[1] & 0xf8, c[2] & 0xf8];
  const k = q.join(',');
  let s = cache.get(k);
  if (!s) {
    s = document.createElement('canvas'); s.width = s.height = 128;
    const g = s.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, rgba(q, 1)); gr.addColorStop(0.12, rgba(q, 0.62)); gr.addColorStop(0.32, rgba(q, 0.24));
    gr.addColorStop(0.6, rgba(q, 0.06)); gr.addColorStop(1, rgba(q, 0));
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    cache.set(k, s);
  }
  return s;
}
export function glow(g, x, y, r, c, a = 1) {
  if (a <= 0.004 || r <= 0.3) return;
  g.globalAlpha = a > 1 ? 1 : a;
  g.drawImage(sprite(c), x - r, y - r, r * 2, r * 2);
}
// lueur ovale (nuages, brumes)
export function glowOval(g, x, y, rx, ry, c, a = 1) {
  if (a <= 0.004) return;
  g.globalAlpha = a > 1 ? 1 : a;
  g.drawImage(sprite(c), x - rx, y - ry, rx * 2, ry * 2);
}
