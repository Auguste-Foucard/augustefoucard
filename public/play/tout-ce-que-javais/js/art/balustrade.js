// Plus tard, ce soir-là : en haut des marches de Montmartre, Paris en contrebas.
// Gros plan sur la balustrade de pierre, où se posent leurs deux mains.
import { P } from './bake.js';
import { sky, facadeRow, f2 } from './paris.js';

export function balustrade() {
  const lights = [];
  let back = sky({ top: '#2a2747', mid: '#4b4371', low: '#9c7496', glow: '#d6a08e', horizon: 520, stars: 70, seed: 12 });
  // Paris en contrebas : toits, mille fenêtres (flous, comme vus à travers des larmes de froid)
  back += facadeRow({ x0: -60, x1: 1700, base: 560, seed: 81, scale: 0.32, lit: 0.55, tint: '#9d88a6', shade: '#857398', roof: '#4b4a6e', haze: 0.25 });
  back += facadeRow({ x0: -80, x1: 1700, base: 640, seed: 82, scale: 0.5, lit: 0.5, tint: '#ad97ad', shade: '#8e7c9e', roof: '#4f4d72', haze: 0.12 });
  const r = P.rnd(4);
  for (let i = 0; i < 140; i++) lights.push([r() * 1600, 440 + r() * 220, 6 + r() * 18, 'bokeh']);
  // la tour Eiffel minuscule, au loin
  back += `<path d="M1240 480 L1252 380 L1264 480 Z" fill="#e8b26a" opacity="0.9"/><ellipse cx="1252" cy="440" rx="30" ry="60" fill="#ffd28c" opacity="0.25" filter="url(#glow)"/>`;
  // la balustrade
  let st = '';
  st += P.wc('M-20 610 L1620 600 L1620 690 L-20 700 Z', '#cdbcb2');        // dessus de la pierre
  st += P.wc('M-20 696 L1620 686 L1620 1010 L-20 1010 Z', '#9d8b93');       // face avant
  st += P.wc('M-20 696 L1620 686 L1620 712 L-20 722 Z', '#7b6b78', 0.7);    // ombre sous l'arête
  st += P.wc('M-20 610 L1620 600 L1620 618 L-20 628 Z', '#ece2dc', 0.9);    // fine neige sur le bord
  for (let i = 0; i < 60; i++) st += `<ellipse cx="${f2(r() * 1600)}" cy="${f2(630 + r() * 60)}" rx="${f2(4 + r() * 18)}" ry="${f2(1.5 + r() * 3)}" fill="#f3ece8" opacity="${f2(0.3 + r() * 0.4)}"/>`;
  // balustres (en contrebas, à peine visibles)
  for (let x = 40; x < 1600; x += 150) st += P.wc(`M${x} 1010 C${x - 14} 900 ${x + 64} 900 ${x + 50} 1010 Z`, '#8a7882', 0.7);
  let ln = P.line('M-20 610 L1620 600', 1.8, '#3b2f36', 0.7) + P.line('M-20 696 L1620 686', 1.8, '#3b2f36', 0.7);
  for (let i = 0; i < 30; i++) { const x = r() * 1600; ln += P.line(`M${f2(x)} ${f2(720 + r() * 200)} l${f2(10 + r() * 30)} ${f2(r() * 4)}`, 0.8, '#5b4b55', 0.4); }
  const stone = `<g filter="url(#wc)">${st}</g><g filter="url(#pencil)">${ln}</g>`;
  return { back, stone, lights };
}
