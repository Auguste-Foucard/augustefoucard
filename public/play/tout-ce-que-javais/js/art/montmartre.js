// Chapitre 1 — Toi. Une rue de Montmartre à l'heure bleue, quelques jours avant Noël.
// La rue monte vers la basilique ; à droite, un petit café ; des guirlandes entre les façades.
import { P } from './bake.js';
import { C, poly, sky, facadeRow, sacreCoeur, winterTree, lamp, garland, passerby, f2 } from './paris.js';

const VPX = 830, VPY = 640, F = 820;
// la rue grimpe : le sol s'élève avec la distance
const slope = (z) => (z > 4 ? (z - 4) * 0.11 : 0);
export const pr = (X, Y, z) => [VPX + (F * X) / z, VPY - (F * (Y + slope(z))) / z];
const pt = (p) => f2(p[0]) + ' ' + f2(p[1]);

function wallSegment(side, z0, z1, h, tint, seed, { shop = null, lights, windows } = {}) {
  const r = P.rnd(seed);
  const X = side * 5.6;
  let f = '', w = '', l = '', g = '';
  const Q = (y0, y1, za, zb) => poly([pr(X, y0, za), pr(X, y1, za), pr(X, y1, zb), pr(X, y0, zb)]);
  f += P.wc(Q(-1.4, h, z0, z1), tint);
  // lavis plus sombre en haut (la nuit tombe sur les toits)
  f += P.wc(Q(h * 0.55, h, z0, z1), '#7d6f93', 0.28);
  // toit en zinc + lucarnes + cheminées
  const roofT = h + 2.4;
  f += P.wc(poly([pr(X, h, z0), pr(X + side * 1.3, roofT, z0), pr(X + side * 1.3, roofT, z1), pr(X, h, z1)]), r() < 0.5 ? C.roof : '#5f6788');
  for (let z = z0 + 0.6; z < z1 - 0.8; z += 1.9) {
    const on = r() < 0.3;
    f += `<path d="${poly([pr(X + side * 0.45, h + 0.5, z), pr(X + side * 0.45, h + 1.6, z), pr(X + side * 0.45, h + 1.6, z + 0.8), pr(X + side * 0.45, h + 0.5, z + 0.8)])}" fill="${on ? C.window : '#6a6489'}"/>`;
  }
  for (let k = 0; k < 1 + Math.floor(r() * 2); k++) {
    const z = z0 + 0.5 + r() * (z1 - z0 - 1);
    f += P.wc(poly([pr(X + side * 0.9, roofT - 0.3, z), pr(X + side * 0.9, roofT + 1.4, z), pr(X + side * 0.9, roofT + 1.4, z + 0.7), pr(X + side * 0.9, roofT - 0.3, z + 0.7)]), '#a07d76');
  }
  l += P.line(poly([pr(X, -1.4, z0), pr(X, h, z0), pr(X + side * 1.3, roofT, z0), pr(X + side * 1.3, roofT, z1), pr(X, h, z1), pr(X, -1.4, z1)]), 1.1, C.inkSoft, 0.55);
  // étages
  const floors = Math.floor((h - 3) / 3);
  for (let fl = 0; fl < floors; fl++) {
    const y0 = 2.8 + fl * 3;
    // corniche / balcon filant au 2e étage
    l += P.line('M' + pt(pr(X, y0 - 0.35, z0)) + ' L' + pt(pr(X, y0 - 0.35, z1)), fl === 1 ? 1.6 : 0.8, C.inkSoft, fl === 1 ? 0.7 : 0.35);
    for (let z = z0 + 0.7; z < z1 - 1.0; z += 2.0) {
      const on = r() < 0.42;
      const za = z, zb = z + 1.05;
      const wq = Q(y0, y0 + 2, za, zb);
      w += `<path d="${wq}" fill="${on ? (r() < 0.6 ? C.window : C.warm2) : '#5f5878'}" opacity="${on ? 0.96 : 0.85}"/>`;
      if (on) {
        // rideau, et la silhouette d'une plante ou d'une lampe
        w += `<path d="${Q(y0, y0 + 2, za, za + 0.3)}" fill="#e7a46a" opacity="0.7"/>`;
        if (r() < 0.25) w += `<path d="${Q(y0, y0 + 0.7, za + 0.4, zb - 0.2)}" fill="#6e5b5a" opacity="0.6"/>`;
        const c = pr(X, y0 + 1, (za + zb) / 2);
        windows.push([c[0], c[1], Math.abs(pr(X, 0, za)[0] - pr(X, 0, zb)[0]) * 0.9]);
      }
      // encadrement, meneau, traverse
      l += P.line(wq, 0.9, C.ink, 0.5);
      l += P.line('M' + pt(pr(X, y0, (za + zb) / 2)) + ' L' + pt(pr(X, y0 + 2, (za + zb) / 2)) + ' M' + pt(pr(X, y0 + 1.25, za)) + ' L' + pt(pr(X, y0 + 1.25, zb)), 0.7, C.ink, 0.45);
      // garde-corps en fer forgé
      if (fl === 1 || r() < 0.3) {
        const by = y0 + 0.55;
        let d = 'M' + pt(pr(X - side * 0.05, by, za - 0.1)) + ' L' + pt(pr(X - side * 0.05, by, zb + 0.1));
        for (let k = 0; k <= 4; k++) { const zz = za - 0.1 + (k * (zb - za + 0.2)) / 4; d += ' M' + pt(pr(X - side * 0.05, y0 - 0.1, zz)) + ' L' + pt(pr(X - side * 0.05, by, zz)); }
        l += P.line(d, 1.0, '#2c2430', 0.75);
      }
      // volets
      if (!on && r() < 0.3) f += `<path d="${Q(y0, y0 + 2, za - 0.4, za)}" fill="#7f8aa0" opacity="0.8"/>`;
    }
  }
  // rez-de-chaussée : boutique
  if (shop) {
    const glass = Q(-1.0, 1.9, z0 + 0.5, z1 - 0.6);
    f += P.wc(glass, shop.glass || '#f2b96c');
    g += `<path d="${glass}" fill="#ffe2ad" opacity="0.55" filter="url(#soft)"/>`;
    for (let z = z0 + 0.5; z < z1 - 0.6; z += 1.4) l += P.line('M' + pt(pr(X, -1.0, z)) + ' L' + pt(pr(X, 1.9, z)), 1.3, '#4d3026', 0.75);
    l += P.line(glass, 1.4, '#4d3026', 0.85);
    // reflets dorés sur le trottoir
    g += `<path d="${poly([pr(X, -1.45, z0 + 0.5), pr(X - side * 1.8, -1.55, z0 + 0.5), pr(X - side * 1.8, -1.55, z1 - 0.6), pr(X, -1.45, z1 - 0.6)])}" fill="#ffcf8a" opacity="0.28" filter="url(#soft)"/>`;
  } else {
    // porte cochère
    const dz = z0 + (z1 - z0) * 0.4;
    f += P.wc(Q(-1.4, 1.3, dz, dz + 0.9), '#5d4752');
    f += P.wc(Q(1.3, 1.6, dz, dz + 0.9), '#e8b874', 0.8);
    l += P.line(Q(-1.4, 1.3, dz, dz + 0.9) + ' M' + pt(pr(X, -1.4, dz + 0.45)) + ' L' + pt(pr(X, 1.3, dz + 0.45)), 1, C.ink, 0.6);
  }
  return `<g filter="url(#wc)">${f}</g><g>${w}</g><g>${g}</g><g filter="url(#pencil)">${l}</g>`;
}

export function montmartre() {
  const lights = [], bulbs = [], windows = [];

  // ----- fond : ciel, colline, basilique -----
  let back = sky({ horizon: 640, stars: 34, seed: 4 });
  back += `<ellipse cx="880" cy="300" rx="260" ry="170" fill="#ffe7cc" opacity="0.22" filter="url(#glow)"/>`;
  back += sacreCoeur(880, 452, 1.22);
  let hill = '';
  const r = P.rnd(9);
  for (let i = 0; i < 46; i++) {
    const x = 540 + r() * 700, y = 450 + r() * 70, rx = 26 + r() * 46;
    hill += `<ellipse cx="${f2(x)}" cy="${f2(y)}" rx="${f2(rx)}" ry="${f2(rx * 0.55)}" fill="${r() < 0.5 ? '#4b4a66' : '#5a5474'}"/>`;
  }
  back += `<g filter="url(#wc)">${hill}</g>`;
  back += facadeRow({ x0: 560, x1: 1220, base: 600, seed: 21, scale: 0.42, lit: 0.5, tint: '#bba6b2', shade: '#9e8aa3', roof: '#5c5f80', haze: 0.1 });
  // escaliers de la butte
  let st = '';
  for (let k = 0; k < 9; k++) st += P.line(`M${f2(840 - k * 3)} ${f2(530 + k * 8)} L${f2(920 + k * 3)} ${f2(530 + k * 8)}`, 1, C.inkSoft, 0.4);
  back += `<g filter="url(#pencil)">${st}</g>`;

  // ----- la rue -----
  let street = '';
  const road = poly([pr(-4.3, -1.6, 2.0), pr(4.3, -1.6, 2.0), pr(4.3, -1.6, 34), pr(-4.3, -1.6, 34)]);
  street += `<g filter="url(#wc)">${P.wc(road, '#6e6482')}</g>`;
  // pavés : petits, irréguliers, plus visibles sous la lumière
  {
    const rr = P.rnd(6);
    let s = '';
    for (let z = 2.2; z < 30;) {
      const dz = 0.22 + z * 0.018;
      const off = rr() * 0.3;
      for (let X = -4.2 + off; X < 4.2; X += 0.27 + rr() * 0.06) {
        const a = pr(X + 0.02, -1.6, z + 0.02), b = pr(X + 0.24, -1.6, z + 0.02), c = pr(X + 0.24, -1.6, z + dz - 0.02), d = pr(X + 0.02, -1.6, z + dz - 0.02);
        if (a[1] > 1010 || b[0] < -20 || a[0] > 1620) continue;
        const warm = (X > 2.2 && z > 7 && z < 22) ? 1 : 0;
        s += `<path d="${poly([a, b, c, d])}" fill="${warm ? (rr() < 0.5 ? '#b19a9c' : '#9d8a99') : (rr() < 0.5 ? '#8a7d92' : '#7a6f88')}" opacity="${f2(0.55 + rr() * 0.4)}"/>`;
      }
      z += dz;
    }
    street += `<g filter="url(#wcs)">${s}</g>`;
  }
  // trottoirs
  for (const sd of [-1, 1]) street += `<g filter="url(#wc)">${P.wc(poly([pr(sd * 4.3, -1.6, 2), pr(sd * 5.6, -1.42, 2), pr(sd * 5.6, -1.42, 40), pr(sd * 4.3, -1.6, 40)]), '#a08f9b')}</g>`;
  // reflets mouillés
  const refl = (X, z, w = 0.5, op = 0.3) => `<path d="${poly([pr(X - w, -1.6, z), pr(X + w, -1.6, z), pr(X + w * 0.25, -1.6, z * 0.55), pr(X - w * 0.25, -1.6, z * 0.55)])}" fill="${C.warm}" opacity="${op}"/>`;
  street += `<g filter="url(#soft)">${refl(4.4, 8)}${refl(4.4, 17)}${refl(-4.4, 14, 0.6, 0.22)}${refl(3.2, 13, 1.3, 0.25)}</g>`;

  // façades : de la plus lointaine à la plus proche
  const segs = [
    [1, 26, 34, 10.5, '#cbb6b2', 51], [1, 20, 26, 12, '#d8c2ae', 52], [1, 7.5, 20, 12.5, '#dfcab4', 53, { glass: '#f4bb6d' }], [1, 2.2, 7.5, 13, '#cbb3a8', 54],
    [-1, 24, 34, 11, '#c4b0b8', 61], [-1, 15, 24, 12.5, '#d3bfb1', 62, { glass: '#efc98a' }], [-1, 2.2, 15, 13, '#c9b3a6', 63],
  ];
  for (const [sd, z0, z1, h, tint, seed, shop] of segs) street += wallSegment(sd, z0, z1, h, tint, seed, { shop, lights, windows });

  // le café : store bordeaux festonné, ardoise, tables et bougies
  {
    let f = '', l = '', g = '';
    const z0 = 8, z1 = 19.4, X = 5.6;
    const aw = [pr(X, 2.5, z0), pr(X - 1.6, 1.7, z0), pr(X - 1.6, 1.7, z1), pr(X, 2.5, z1)];
    f += P.wc(poly(aw), C.awning);
    // rayures
    for (let z = z0; z < z1; z += 0.9) f += `<path d="${poly([pr(X, 2.5, z), pr(X - 1.6, 1.7, z), pr(X - 1.6, 1.7, z + 0.45), pr(X, 2.5, z + 0.45)])}" fill="#b4646a" opacity="0.55"/>`;
    let sc = 'M' + pt(aw[1]);
    const N = 14;
    for (let i = 1; i <= N; i++) {
      const za = z0 + ((z1 - z0) * (i - 0.5)) / N, zb = z0 + ((z1 - z0) * i) / N;
      const m = pr(X - 1.6, 1.32, za), e = pr(X - 1.6, 1.7, zb);
      sc += ` Q${pt(m)} ${pt(e)}`;
    }
    f += P.wc(sc + ' Z', C.awningDark);
    f += P.wc(poly([pr(X, 2.52, z0), pr(X - 1.6, 1.72, z0), pr(X - 1.6, 1.84, z1), pr(X, 2.64, z1)]), C.snow, 0.92);
    l += P.line(poly(aw), 1.4, C.ink, 0.75);
    // enseigne
    const sgn = pr(X, 3.0, 11);
    // couronne de Noël
    const wr = pr(X - 0.02, 2.0, z0 - 0.4);
    f += `<circle cx="${f2(wr[0])}" cy="${f2(wr[1])}" r="${f2(60 / z0)}" fill="none" stroke="#3e5a46" stroke-width="${f2(26 / z0)}"/><circle cx="${f2(wr[0] + 3)}" cy="${f2(wr[1] + 5)}" r="${f2(14 / z0)}" fill="#b23b45"/>`;
    // ardoise du café
    const sb = [pr(3.9, -1.6, 9.0), pr(3.9, 0.2, 9.15), pr(3.25, 0.2, 9.15), pr(3.25, -1.6, 9.0)];
    f += P.wc(poly(sb), '#2d2b31');
    l += P.line(poly(sb), 2, '#7a5636', 0.95);
    const sc2 = pr(3.58, -0.45, 9.1);
    for (let k = 0; k < 4; k++) l += P.line(`M${f2(sc2[0] - 16 + (k % 2) * 4)} ${f2(sc2[1] - 22 + k * 11)} q8 -4 16 0 t${f2(10 - k * 2)} 0`, 1.3, '#efe8e0', 0.7);
    // tables rondes et chaises bistrot
    for (const zz of [10.5, 13.5, 17]) {
      const t = pr(3.3, -0.62, zz), lg = pr(3.3, -1.6, zz), s = 9 / zz;
      f += `<ellipse cx="${f2(t[0])}" cy="${f2(t[1])}" rx="${f2(34 * s)}" ry="${f2(7 * s)}" fill="#c9a98a"/>`;
      l += P.line(`M${pt(t)} L${pt(lg)} M${f2(lg[0] - 14 * s)} ${f2(lg[1])} L${f2(lg[0] + 14 * s)} ${f2(lg[1])}`, 1.8 * s + 0.4, '#2f2629', 0.85);
      const ch = pr(2.8, -1.6, zz + 0.3);
      l += P.line(`M${f2(ch[0])} ${f2(ch[1])} l0 ${f2(-34 * s)} l${f2(-10 * s)} ${f2(-26 * s)} M${f2(ch[0])} ${f2(ch[1] - 34 * s)} l${f2(18 * s)} 0 l0 ${f2(34 * s)}`, 1.6 * s + 0.3, '#3a2c2a', 0.8);
      lights.push([t[0], t[1] - 7 * s, 60 * s, 'candle']);
      g += `<rect x="${f2(t[0] - 2.5 * s)}" y="${f2(t[1] - 10 * s)}" width="${f2(5 * s)}" height="${f2(9 * s)}" fill="#ffe8b8" opacity="0.9"/>`;
    }
    // petit sapin dans la vitrine
    const tr = pr(5.55, -1.0, 15.5), s = 9 / 15.5;
    f += P.wc(`M${f2(tr[0])} ${f2(tr[1] - 90 * s)} L${f2(tr[0] - 26 * s)} ${f2(tr[1])} L${f2(tr[0] + 26 * s)} ${f2(tr[1])} Z`, '#3f5c49');
    street += `<g filter="url(#wc)">${f}</g><g>${g}</g><g filter="url(#pencil)">${l}</g>`;
  }

  // arbres d'hiver
  for (const [X, z, h, sd] of [[-4.6, 11, 8.5, 3], [4.7, 24, 8, 4]]) {
    const b = pr(X, -1.55, z);
    const tr = winterTree(b[0], b[1], (h * F) / z, sd, { leaves: 0.35, width: (10 / z) * 1.3 });
    street += tr.svg;
    tr.tips.forEach((t, i) => { if (i % 5 === 0) bulbs.push([t[0], t[1], 0.25]); });
  }
  // réverbères
  for (const [X, z] of [[4.6, 8.4], [4.6, 18], [-4.6, 15], [4.6, 30], [-4.6, 30]]) {
    const b = pr(X, -1.5, z);
    const L = lamp(b[0], b[1], (4.4 * F) / z);
    street += L.svg;
    lights.push([...L.light, 'lamp']);
  }
  // guirlandes en travers de la rue
  for (const z of [12, 18.5, 26]) {
    const a = pr(-5.6, 6.2, z), b = pr(5.6, 6.2, z);
    const G = garland(a[0], a[1], b[0], b[1], (110 / z) * 2.4, 20, { w: 8 / z + 0.5 });
    street += G.svg;
    G.bulbs.forEach((p) => bulbs.push([p[0], p[1], 8 / z]));
  }
  // passants au loin
  street += passerby(...pr(-1.2, -1.6, 24), (1.72 * F) / 24, { pair: true, seed: 2 });
  street += passerby(...pr(2.4, -1.6, 30), (1.7 * F) / 30, { umbrella: true, seed: 3 });
  street += passerby(...pr(0.3, -1.6, 33), (1.7 * F) / 33, { seed: 5 });

  return { back, street, lights, bulbs, windows };
}
