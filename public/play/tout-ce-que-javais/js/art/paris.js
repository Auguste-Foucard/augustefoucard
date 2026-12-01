// TOUT CE QUE J'AVAIS — Paris, en hiver, à l'approche de Noël.
// Décors dessinés en SVG : crayon + lavis. Coordonnées du monde : 1600 × 1000.
import { P } from './bake.js';

const f2 = (n) => Math.round(n * 10) / 10;
const C = {
  ink: '#3a2d36', inkSoft: '#5b4a57',
  skyTop: '#3e3a60', skyMid: '#77689a', skyLow: '#d4a2a6', skyGlow: '#f1c7a6',
  stone: '#dcc9b6', stoneShade: '#a8929b', stoneDeep: '#7f6f84', roof: '#6c7390', roofDark: '#4c5272',
  warm: '#ffd9a0', warm2: '#ffbf75', window: '#f6c983', windowDim: '#8b7b93',
  green: '#3f4c4a', awning: '#8e3b46', awningDark: '#6c2a36', snow: '#f4eff0',
};
export { C };

// ---------- perspective d'une rue ----------
export function persp(vpx = 860, vpy = 560, f = 800) {
  return (X, Y, z) => [vpx + (f * X) / z, vpy - (f * Y) / z];
}
const poly = (pts) => 'M' + pts.map((p) => f2(p[0]) + ' ' + f2(p[1])).join(' L') + ' Z';

// ---------- ciel ----------
export function sky({ top = C.skyTop, mid = C.skyMid, low = C.skyLow, glow = C.skyGlow, horizon = 560, stars = 40, seed = 3, cold = 0 } = {}) {
  const r = P.rnd(seed);
  let s = `<defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${top}"/><stop offset="${f2(horizon / 1000 * 0.55)}" stop-color="${mid}"/>
    <stop offset="${f2(horizon / 1000 * 0.92)}" stop-color="${low}"/><stop offset="1" stop-color="${glow}"/></linearGradient></defs>
    <rect width="1600" height="1000" fill="url(#skyg)"/>`;
  // nuages au lavis
  s += '<g filter="url(#wc)" opacity="0.55">';
  for (let i = 0; i < 9; i++) {
    const x = r() * 1700 - 50, y = 60 + r() * (horizon - 200), w = 160 + r() * 380, h = 14 + r() * 26;
    s += `<path d="M${f2(x)} ${f2(y)} q${f2(w * 0.2)} ${f2(-h)} ${f2(w * 0.45)} ${f2(-h * 0.4)} q${f2(w * 0.3)} ${f2(-h * 0.9)} ${f2(w * 0.55)} ${f2(h * 0.3)} q${f2(-w * 0.4)} ${f2(h * 0.9)} ${f2(-w)} ${f2(h * 0.1)} z" fill="${i % 3 ? '#b99cb3' : '#e5b8ad'}" opacity="${f2(0.4 + r() * 0.4)}"/>`;
  }
  s += '</g>';
  // quelques étoiles
  for (let i = 0; i < stars; i++) s += `<circle cx="${f2(r() * 1600)}" cy="${f2(r() * horizon * 0.5)}" r="${f2(0.6 + r() * 1.2)}" fill="#fff6e6" opacity="${f2(0.3 + r() * 0.5)}"/>`;
  return s;
}

// ---------- immeubles parisiens (façade plate, vue de face) ----------
export function facadeRow({ x0, x1, base, seed = 1, scale = 1, lit = 0.35, tint = C.stone, shade = C.stoneShade, roof = C.roof, haze = 0 }) {
  const r = P.rnd(seed);
  let fills = '', lines = '', wins = '';
  let x = x0;
  while (x < x1) {
    const w = (90 + r() * 90) * scale;
    const floors = 4 + Math.floor(r() * 3);
    const fh = 34 * scale;
    const h = floors * fh + 20 * scale;
    const top = base - h;
    const mans = 26 * scale;
    fills += P.wc(`M${f2(x)} ${f2(base)} L${f2(x)} ${f2(top)} L${f2(x + w)} ${f2(top)} L${f2(x + w)} ${f2(base)} Z`, r() < 0.5 ? tint : shade, 0.95);
    fills += P.wc(`M${f2(x - 3 * scale)} ${f2(top)} L${f2(x + 8 * scale)} ${f2(top - mans)} L${f2(x + w - 8 * scale)} ${f2(top - mans)} L${f2(x + w + 3 * scale)} ${f2(top)} Z`, roof, 0.95);
    // cheminées
    const nch = 1 + Math.floor(r() * 3);
    for (let k = 0; k < nch; k++) {
      const cx = x + 10 * scale + r() * (w - 30 * scale), cw = (8 + r() * 10) * scale, chh = (14 + r() * 16) * scale;
      fills += P.wc(`M${f2(cx)} ${f2(top - mans + 2)} l0 ${f2(-chh)} l${f2(cw)} 0 l0 ${f2(chh)} z`, '#9a7f7c');
      for (let p = 0; p < 2 + Math.floor(r() * 3); p++) fills += `<rect x="${f2(cx + p * 4 * scale)}" y="${f2(top - mans - chh - 5 * scale)}" width="${f2(2.6 * scale)}" height="${f2(6 * scale)}" fill="#8a6f6c"/>`;
    }
    lines += P.line(`M${f2(x)} ${f2(base)} L${f2(x)} ${f2(top)} L${f2(x + w)} ${f2(top)} L${f2(x + w)} ${f2(base)}`, 1.1 * scale, C.inkSoft, 0.6);
    lines += P.line(`M${f2(x - 3 * scale)} ${f2(top)} L${f2(x + 8 * scale)} ${f2(top - mans)} L${f2(x + w - 8 * scale)} ${f2(top - mans)} L${f2(x + w + 3 * scale)} ${f2(top)}`, 1.1 * scale, C.inkSoft, 0.6);
    // lucarnes
    const nd = Math.max(1, Math.floor(w / (34 * scale)));
    for (let k = 0; k < nd; k++) {
      const dx = x + (k + 0.5) * (w / nd) - 5 * scale;
      wins += `<rect x="${f2(dx)}" y="${f2(top - mans + 7 * scale)}" width="${f2(10 * scale)}" height="${f2(13 * scale)}" fill="${r() < lit * 0.6 ? C.window : C.windowDim}" opacity="0.9"/>`;
    }
    // fenêtres
    const cols = Math.max(2, Math.floor(w / (30 * scale)));
    for (let fl = 0; fl < floors; fl++) {
      const wy = top + 14 * scale + fl * fh;
      for (let k = 0; k < cols; k++) {
        const wx = x + (k + 0.5) * (w / cols) - 6 * scale;
        const on = r() < lit;
        wins += `<rect x="${f2(wx)}" y="${f2(wy)}" width="${f2(12 * scale)}" height="${f2(20 * scale)}" fill="${on ? (r() < 0.5 ? C.window : C.warm2) : C.windowDim}" opacity="${on ? 0.95 : 0.7}"/>`;
        if (fl === 1 || fl === floors - 1) lines += P.line(`M${f2(wx - 3 * scale)} ${f2(wy + 22 * scale)} L${f2(wx + 15 * scale)} ${f2(wy + 22 * scale)}`, 1 * scale, C.ink, 0.55);
      }
      if (fl === 1) lines += P.line(`M${f2(x + 2)} ${f2(wy + 24 * scale)} L${f2(x + w - 2)} ${f2(wy + 24 * scale)}`, 1.3 * scale, C.ink, 0.5);
    }
    x += w;
  }
  return `<g filter="url(#wc)">${fills}</g><g>${wins}</g><g filter="url(#pencil)">${lines}</g>` + (haze ? `<rect x="${x0}" y="0" width="${x1 - x0 + 200}" height="${base}" fill="#8f86ad" opacity="${haze}"/>` : '');
}

// ---------- la basilique du Sacré-Cœur (dessin simplifié, éclairé) ----------
export function sacreCoeur(cx, base, s = 1) {
  const X = (v) => f2(cx + v * s), Y = (v) => f2(base - v * s);
  const stone = '#f2e6dc', shade = '#c9b3bf', deep = '#a993ad';
  let f = '', l = '';
  const dome = (x, w, h, y0, lantern = 0.3) => {
    const d = `M${X(x - w)} ${Y(y0)} C${X(x - w)} ${Y(y0 + h * 0.75)}, ${X(x - w * 0.35)} ${Y(y0 + h)}, ${X(x)} ${Y(y0 + h * 1.02)} C${X(x + w * 0.35)} ${Y(y0 + h)}, ${X(x + w)} ${Y(y0 + h * 0.75)}, ${X(x + w)} ${Y(y0)} Z`;
    f += P.wc(d, stone);
    f += P.wc(`M${X(x + w * 0.1)} ${Y(y0 + h)} C${X(x + w * 0.6)} ${Y(y0 + h * 0.9)}, ${X(x + w)} ${Y(y0 + h * 0.6)}, ${X(x + w)} ${Y(y0)} L${X(x + w * 0.45)} ${Y(y0)} Z`, shade, 0.7);
    l += P.line(d, 1.2 * s, C.inkSoft, 0.7);
    for (let k = -2; k <= 2; k++) l += P.line(`M${X(x + k * w * 0.32)} ${Y(y0)} Q${X(x + k * w * 0.2)} ${Y(y0 + h * 0.8)} ${X(x)} ${Y(y0 + h)}`, 0.7 * s, C.inkSoft, 0.4);
    // lanterne
    const lw = w * 0.18, lh = h * lantern;
    f += P.wc(`M${X(x - lw)} ${Y(y0 + h * 0.98)} L${X(x - lw)} ${Y(y0 + h + lh)} L${X(x + lw)} ${Y(y0 + h + lh)} L${X(x + lw)} ${Y(y0 + h * 0.98)} Z`, stone);
    f += P.wc(`M${X(x - lw * 1.2)} ${Y(y0 + h + lh)} Q${X(x)} ${Y(y0 + h + lh * 2.1)} ${X(x + lw * 1.2)} ${Y(y0 + h + lh)} Z`, stone);
    l += P.line(`M${X(x)} ${Y(y0 + h + lh * 1.7)} L${X(x)} ${Y(y0 + h + lh * 2.6)}`, 1 * s, C.inkSoft, 0.7);
    l += P.line(`M${X(x - lw)} ${Y(y0 + h)} L${X(x - lw)} ${Y(y0 + h + lh)} M${X(x + lw)} ${Y(y0 + h)} L${X(x + lw)} ${Y(y0 + h + lh)}`, 0.8 * s, C.inkSoft, 0.6);
  };
  const drum = (x, w, y0, h) => {
    f += P.wc(`M${X(x - w)} ${Y(y0)} L${X(x - w)} ${Y(y0 + h)} L${X(x + w)} ${Y(y0 + h)} L${X(x + w)} ${Y(y0)} Z`, stone);
    f += P.wc(`M${X(x + w * 0.3)} ${Y(y0)} L${X(x + w * 0.3)} ${Y(y0 + h)} L${X(x + w)} ${Y(y0 + h)} L${X(x + w)} ${Y(y0)} Z`, shade, 0.6);
    for (let k = -3; k <= 3; k++) l += P.line(`M${X(x + k * w * 0.28)} ${Y(y0 + 2)} L${X(x + k * w * 0.28)} ${Y(y0 + h - 2)}`, 0.7 * s, C.inkSoft, 0.5);
    l += P.line(`M${X(x - w)} ${Y(y0 + h)} L${X(x + w)} ${Y(y0 + h)} M${X(x - w)} ${Y(y0)} L${X(x + w)} ${Y(y0)}`, 0.9 * s, C.inkSoft, 0.6);
  };
  // corps de l'église
  f += P.wc(`M${X(-150)} ${Y(0)} L${X(-150)} ${Y(70)} L${X(150)} ${Y(70)} L${X(150)} ${Y(0)} Z`, stone);
  f += P.wc(`M${X(40)} ${Y(0)} L${X(40)} ${Y(70)} L${X(150)} ${Y(70)} L${X(150)} ${Y(0)} Z`, shade, 0.55);
  for (let k = -5; k <= 5; k++) l += P.line(`M${X(k * 26)} ${Y(8)} L${X(k * 26)} ${Y(50)}`, 0.8 * s, C.inkSoft, 0.45);
  // porche à trois arcs
  for (let k = -1; k <= 1; k++) f += P.wc(`M${X(k * 34 - 12)} ${Y(0)} L${X(k * 34 - 12)} ${Y(30)} Q${X(k * 34)} ${Y(44)} ${X(k * 34 + 12)} ${Y(30)} L${X(k * 34 + 12)} ${Y(0)} Z`, deep, 0.8);
  drum(-110, 26, 70, 40); dome(-110, 28, 50, 110, 0.4);
  drum(110, 26, 70, 40); dome(110, 28, 50, 110, 0.4);
  drum(0, 52, 70, 70); dome(0, 58, 100, 140, 0.3);
  // campanile, à droite derrière
  f += P.wc(`M${X(170)} ${Y(0)} L${X(170)} ${Y(170)} L${X(205)} ${Y(170)} L${X(205)} ${Y(0)} Z`, shade);
  dome(187, 20, 40, 170, 0.5);
  l += P.line(`M${X(-150)} ${Y(70)} L${X(150)} ${Y(70)} M${X(-150)} ${Y(0)} L${X(-150)} ${Y(70)} M${X(150)} ${Y(0)} L${X(150)} ${Y(70)}`, 1 * s, C.inkSoft, 0.6);
  return `<g filter="url(#wc)">${f}</g><g filter="url(#pencil)">${l}</g>`;
}

// ---------- arbre d'hiver (branches au crayon) ----------
export function winterTree(x, y, h, seed = 2, { leaves = 0.25, col = '#4a3b3e', width = 1 } = {}) {
  const r = P.rnd(seed);
  let br = '', lv = '', tips = [];
  const branch = (x0, y0, a, len, w, depth) => {
    const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
    const mx = (x0 + x1) / 2 + (r() - 0.5) * len * 0.2, my = (y0 + y1) / 2 + (r() - 0.5) * len * 0.2;
    br += `<path d="M${f2(x0)} ${f2(y0)} Q${f2(mx)} ${f2(my)} ${f2(x1)} ${f2(y1)}" stroke="${col}" stroke-width="${f2(w)}" fill="none" stroke-linecap="round"/>`;
    if (depth <= 0 || len < 8) { tips.push([x1, y1]); if (r() < leaves) lv += `<ellipse cx="${f2(x1)}" cy="${f2(y1)}" rx="${f2(3 + r() * 4)}" ry="${f2(2 + r() * 2)}" fill="${r() < 0.5 ? '#c9974a' : '#b97b3f'}" opacity="0.85"/>`; return; }
    const n = 2 + (r() < 0.35 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(x1, y1, a + (r() - 0.5) * 1.1, len * (0.62 + r() * 0.18), w * 0.66, depth - 1);
  };
  branch(x, y, -Math.PI / 2 + (r() - 0.5) * 0.15, h * 0.38, 9 * width, 6);
  return { svg: `<g filter="url(#pencil)">${br}</g><g filter="url(#wcs)">${lv}</g>`, tips };
}

// ---------- réverbère parisien ----------
export function lamp(x, base, h, { col = '#2f3a3a' } = {}) {
  const s = h / 300;
  const X = (v) => f2(x + v * s), Y = (v) => f2(base - v * s);
  let f = '', l = '';
  f += P.wc(`M${X(-10)} ${Y(0)} L${X(-6)} ${Y(40)} L${X(-3)} ${Y(240)} L${X(3)} ${Y(240)} L${X(6)} ${Y(40)} L${X(10)} ${Y(0)} Z`, col);
  f += P.wc(`M${X(-16)} ${Y(242)} L${X(-22)} ${Y(282)} L${X(22)} ${Y(282)} L${X(16)} ${Y(242)} Z`, '#f7d79a', 0.95);
  f += P.wc(`M${X(-26)} ${Y(282)} L${X(0)} ${Y(300)} L${X(26)} ${Y(282)} Z`, col);
  l += P.line(`M${X(-16)} ${Y(242)} L${X(-22)} ${Y(282)} L${X(22)} ${Y(282)} L${X(16)} ${Y(242)} Z M${X(0)} ${Y(242)} L${X(0)} ${Y(282)}`, 1.2 * s + 0.4, C.ink, 0.8);
  l += P.line(`M${X(-6)} ${Y(40)} L${X(6)} ${Y(40)} M${X(-8)} ${Y(12)} L${X(8)} ${Y(12)}`, 1.2 * s + 0.4, C.ink, 0.6);
  return { svg: `<g filter="url(#wc)">${f}</g><g filter="url(#pencil)">${l}</g>`, light: [x, base - 262 * s, 90 * s + 20] };
}

// ---------- guirlande lumineuse (chaînette) ----------
export function garland(x0, y0, x1, y1, sag, n, { wire = '#4b3e44', w = 1.2 } = {}) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)]);
  }
  const d = 'M' + pts.map((p) => f2(p[0]) + ' ' + f2(p[1])).join(' L');
  let bulbs = '';
  pts.slice(1, -1).forEach(([x, y]) => (bulbs += `<circle cx="${f2(x)}" cy="${f2(y + 2)}" r="${f2(1.6 * w + 0.5)}" fill="#f9dfa8"/>`));
  return { svg: `<path d="${d}" fill="none" stroke="${wire}" stroke-width="${w}" opacity="0.75"/>${bulbs}`, bulbs: pts.slice(1, -1).map(([x, y]) => [x, y + 2]) };
}

// ---------- pavés (perspective) ----------
export function cobbles(pr, { zNear = 2.4, zFar = 45, xMin = -5, xMax = 5, y = -1.6, seed = 5, col = '#8c7f8e', col2 = '#a796a2' } = {}) {
  const r = P.rnd(seed);
  let s = '';
  let z = zNear;
  while (z < zFar) {
    const dz = 0.35 + z * 0.02;
    const off = r() * 0.4;
    for (let X = xMin + off; X < xMax; X += 0.42) {
      const a = pr(X + 0.03, y, z + 0.03), b = pr(X + 0.39, y, z + 0.03), c = pr(X + 0.39, y, z + dz - 0.03), d = pr(X + 0.03, y, z + dz - 0.03);
      if (a[1] > 1010 || a[0] < -40 || b[0] > 1640) continue;
      s += `<path d="${poly([a, b, c, d])}" fill="${r() < 0.5 ? col : col2}" opacity="${f2(0.55 + r() * 0.35)}"/>`;
    }
    z += dz;
  }
  return `<g filter="url(#wcs)">${s}</g>`;
}

// ---------- silhouettes de passants (lointains, adoucis) ----------
export function passerby(x, base, h, { col = '#5d506a', umbrella = false, pair = false, seed = 1 } = {}) {
  const r = P.rnd(seed);
  const s = h / 100;
  const one = (dx, lean) => {
    const X = (v) => f2(x + dx + v * s), Y = (v) => f2(base - v * s);
    return `<path d="M${X(-9)} ${Y(0)} L${X(-7)} ${Y(45)} Q${X(-13)} ${Y(70)} ${X(-10 + lean)} ${Y(82)} Q${X(0)} ${Y(88)} ${X(10 + lean)} ${Y(82)} Q${X(13)} ${Y(70)} ${X(7)} ${Y(45)} L${X(9)} ${Y(0)} Z" fill="${col}"/>
      <ellipse cx="${X(lean)}" cy="${Y(92)}" rx="${f2(7.5 * s)}" ry="${f2(9 * s)}" fill="${col}"/>`;
  };
  let svg = one(0, (r() - 0.5) * 3);
  if (pair) svg += one(20 * s, (r() - 0.5) * 3);
  if (umbrella) svg += `<path d="M${f2(x - 26 * s)} ${f2(base - 104 * s)} Q${f2(x)} ${f2(base - 135 * s)} ${f2(x + 26 * s)} ${f2(base - 104 * s)} Z" fill="#6e3d4f"/><path d="M${f2(x)} ${f2(base - 120 * s)} L${f2(x)} ${f2(base - 70 * s)}" stroke="${col}" stroke-width="${f2(1.5 * s)}"/>`;
  return `<g filter="url(#wcs)" opacity="0.85">${svg}</g>`;
}

export { poly, f2 };
