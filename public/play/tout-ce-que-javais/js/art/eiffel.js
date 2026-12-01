// La tour Eiffel depuis le quai d'en face, la nuit. Utilisé deux fois :
// au chapitre 3 (avec elle) et au chapitre 7 (sans elle, plus froid, sous la pluie).
import { P } from './bake.js';
import { C, sky, facadeRow, winterTree, lamp, garland, passerby, f2 } from './paris.js';

const INK = '#2f2530';

// silhouette de la tour : demi-largeur en fonction de la hauteur (0 = sol, 1 = sommet)
function halfWidth(t) {
  if (t < 0.0) return 0.5;
  return 0.5 * Math.pow(1 - t, 2.2) + 0.018;
}
export function towerShape(cx, base, h) {
  const W = h * 0.62;
  const pts = (side) => { const a = []; for (let i = 0; i <= 40; i++) { const t = i / 40; a.push([cx + side * W * halfWidth(t), base - t * h]); } return a; };
  return { W, pts, sample(r) { const t = Math.pow(r(), 1.3) * 0.97; const hw = W * halfWidth(t); return [cx + (r() * 2 - 1) * hw * 0.9, base - t * h]; } };
}

export function eiffelTower(cx, base, h, { col = '#d9a764', glow = true } = {}) {
  const T = towerShape(cx, base, h);
  const L = T.pts(-1), R = T.pts(1);
  let f = '', l = '';
  // arche entre les piliers
  const archT = 0.12;
  const outline = 'M' + L.map((p) => f2(p[0]) + ' ' + f2(p[1])).join(' L') + ' L' + R.slice().reverse().map((p) => f2(p[0]) + ' ' + f2(p[1])).join(' L') + ' Z';
  f += P.wc(outline, col);
  const aw = T.W * halfWidth(archT) * 0.78;
  f += `<path d="M${f2(cx - T.W * 0.38)} ${f2(base)} Q${f2(cx - aw * 0.6)} ${f2(base - h * archT * 1.1)} ${f2(cx)} ${f2(base - h * archT * 1.05)} Q${f2(cx + aw * 0.6)} ${f2(base - h * archT * 1.1)} ${f2(cx + T.W * 0.38)} ${f2(base)} Z" fill="#1d1a33" opacity="0.9"/>`;
  // ombres internes (dentelle)
  f += `<path d="${outline}" fill="#8a5a3a" opacity="0.25"/>`;
  // plateformes
  for (const t of [0.14, 0.38, 0.86]) {
    const hw = T.W * halfWidth(t) * 1.08;
    f += P.wc(`M${f2(cx - hw)} ${f2(base - t * h)} l${f2(hw * 2)} 0 l0 ${f2(-h * 0.012)} l${f2(-hw * 2)} 0 Z`, '#f2c47e');
    l += P.line(`M${f2(cx - hw)} ${f2(base - t * h)} L${f2(cx + hw)} ${f2(base - t * h)}`, 1.6, INK, 0.8);
  }
  // treillis au crayon
  for (let i = 1; i < 40; i++) {
    const a = L[i], b = R[i], a2 = L[Math.min(40, i + 1)], b2 = R[Math.min(40, i + 1)];
    l += `<path d="M${f2(a[0])} ${f2(a[1])} L${f2(b2[0])} ${f2(b2[1])} M${f2(b[0])} ${f2(b[1])} L${f2(a2[0])} ${f2(a2[1])}" stroke="#6b4630" stroke-width="0.7" opacity="0.45" fill="none"/>`;
  }
  l += P.line('M' + L.map((p) => f2(p[0]) + ' ' + f2(p[1])).join(' L'), 1.5, INK, 0.75) + P.line('M' + R.map((p) => f2(p[0]) + ' ' + f2(p[1])).join(' L'), 1.5, INK, 0.75);
  // antenne
  l += P.line(`M${f2(cx)} ${f2(base - h)} L${f2(cx)} ${f2(base - h * 1.07)}`, 2, INK, 0.8);
  const g = glow ? `<ellipse cx="${f2(cx)}" cy="${f2(base - h * 0.4)}" rx="${f2(T.W * 0.6)}" ry="${f2(h * 0.55)}" fill="#ffd38f" opacity="0.1" filter="url(#glow)"/>` : '';
  return { svg: g + `<g filter="url(#wc)">${f}</g><g filter="url(#pencil)">${l}</g>`, shape: T };
}

export function quai({ cold = 0 } = {}) {
  const lights = [], bulbs = [], windows = [];
  const tint = (a, b) => (cold ? b : a);
  let back = sky({ top: tint('#2f2c52', '#262c44'), mid: tint('#5a4f80', '#46506e'), low: tint('#b98aa0', '#7d8a9e'), glow: tint('#e7b597', '#a7b0b8'), horizon: 640, stars: cold ? 10 : 50, seed: 7 });
  // l'autre rive : immeubles, arbres
  back += facadeRow({ x0: -40, x1: 1700, base: 640, seed: 71, scale: 0.55, lit: cold ? 0.3 : 0.5, tint: tint('#c2aab4', '#a8aab8'), shade: tint('#9f8aa6', '#8b8fa3'), roof: tint('#58597c', '#4d5470'), haze: 0.15 });
  const T = eiffelTower(610, 650, 560, { col: tint('#e0ac66', '#c99d6a') });
  back += T.svg;
  // arbres de la rive d'en face
  let tr = '';
  const r = P.rnd(5);
  for (let i = 0; i < 38; i++) { const x = r() * 1650, y = 628 + r() * 20, rx = 18 + r() * 30; tr += `<ellipse cx="${f2(x)}" cy="${f2(y)}" rx="${f2(rx)}" ry="${f2(rx * 0.7)}" fill="${r() < 0.5 ? '#3b3a58' : '#47436a'}"/>`; }
  back += `<g filter="url(#wc)">${tr}</g>`;
  // le pont, au loin, avec ses lampadaires
  back += `<g filter="url(#wc)">${P.wc('M-20 662 L1700 650 L1700 672 L-20 684 Z', tint('#8a7a92', '#6f7488'))}</g>`;
  for (let x = 20; x < 1650; x += 70) { lights.push([x, 652 - x * 0.007, 12, 'small']); }
  // la Seine : reflets
  let river = `<rect x="0" y="672" width="1600" height="140" fill="${tint('#2e2a4c', '#252b40')}"/>`;
  for (let i = 0; i < 70; i++) {
    const x = r() * 1600, y = 680 + r() * 120, w = 8 + r() * 46;
    const near = Math.abs(x - 610) < 160;
    river += `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(1.5 + r() * 2)}" fill="${near ? '#f2c27a' : r() < 0.5 ? '#c79a8a' : '#7d7aa3'}" opacity="${f2(near ? 0.7 : 0.4)}"/>`;
  }
  back += `<g filter="url(#wcs)">${river}</g>`;

  // ----- le quai, au premier plan -----
  let near = '';
  near += `<g filter="url(#wc)">${P.wc('M-20 800 L1620 790 L1620 1010 L-20 1010 Z', tint('#7a6c80', '#5f6274'))}${P.wc('M-20 788 L1620 778 L1620 806 L-20 816 Z', tint('#b3a2ad', '#8d909f'))}</g>`;
  // pavés du quai
  let pv = '';
  for (let y = 820; y < 1000; y += 14 + (y - 820) * 0.08) for (let x = -10 + (y % 28); x < 1610; x += 34 + (y - 820) * 0.2) pv += `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(30 + (y - 820) * 0.18)}" height="${f2(10 + (y - 820) * 0.07)}" rx="3" fill="${r() < 0.5 ? tint('#8b7d90', '#6d7183') : tint('#968697', '#787b8c')}" opacity="0.7"/>`;
  near += `<g filter="url(#wcs)">${pv}</g>`;
  // garde-corps en fer forgé
  let rail = P.line('M-20 742 L1620 732', 3, '#2c2630', 0.9) + P.line('M-20 788 L1620 778', 2.4, '#2c2630', 0.8);
  for (let x = 0; x < 1620; x += 22) rail += P.line(`M${x} ${f2(742 - x * 0.0062)} L${x} ${f2(788 - x * 0.0062)}`, 1.4, '#2c2630', 0.75);
  for (let x = 11; x < 1620; x += 44) rail += `<circle cx="${x}" cy="${f2(765 - x * 0.0062)}" r="5" fill="none" stroke="#2c2630" stroke-width="1.3" opacity="0.7"/>`;
  near += `<g filter="url(#pencil)">${rail}</g>`;
  // arbre du quai avec guirlande (à droite)
  const tree = winterTree(1460, 800, 680, 9, { leaves: cold ? 0.05 : 0.2, width: 1.2 });
  near += tree.svg;
  tree.tips.forEach((t, i) => { if (i % 3 === 0) bulbs.push([t[0], t[1], 0.5]); });
  // réverbère
  const L1 = lamp(1330, 812, 430);
  near += L1.svg; lights.push([...L1.light, 'lamp']);
  // le marché de Noël au loin, à droite
  if (!cold || true) {
    let ch = '';
    for (const [x, w] of [[1500, 120], [1590, 90]]) {
      ch += P.wc(`M${x} 790 L${x} 735 L${x + w / 2} 712 L${x + w} 735 L${x + w} 790 Z`, '#8a5c4c') + P.wc(`M${x + 8} 788 L${x + 8} 748 L${x + w - 8} 748 L${x + w - 8} 788 Z`, '#f3c27a', 0.9);
      lights.push([x + w / 2, 765, 70, 'stall']);
    }
    near += `<g filter="url(#wc)">${ch}</g>`;
  }
  const G = garland(1380, 600, 1640, 640, 40, 12, { w: 1.2 });
  near += G.svg; G.bulbs.forEach((p) => bulbs.push([p[0], p[1], 0.8]));
  // passants
  near += passerby(1060, 812, 150, { pair: true, seed: 8, col: tint('#4a4160', '#3f4459') });
  near += passerby(1250, 805, 130, { umbrella: !!cold, seed: 9, col: tint('#4a4160', '#3f4459') });

  return { back, near, lights, bulbs, windows, tower: T.shape };
}
