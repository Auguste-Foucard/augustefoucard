// Formes organiques réutilisables pour modeler les personnages par programmation.
import * as THREE from './three.js';

const cache = new Map();
const cached = (key, make) => {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
};

export const sphere = (seg = 24) => cached('s' + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)));
export const hemi = (seg = 24) =>
  cached('h' + seg, () => new THREE.SphereGeometry(1, seg, Math.round(seg / 2), 0, Math.PI * 2, 0, Math.PI / 2));
export const capsule = (r = 0.5, l = 1, seg = 16) =>
  cached(`c${r}:${l}:${seg}`, () => new THREE.CapsuleGeometry(r, l, 6, seg));
export const cyl = (rt = 1, rb = 1, h = 1, seg = 20) =>
  cached(`y${rt}:${rb}:${h}:${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
export const cone = (r = 1, h = 1, seg = 16) => cached(`k${r}:${h}:${seg}`, () => new THREE.ConeGeometry(r, h, seg));
export const torus = (R = 1, r = 0.2, seg = 24, tseg = 10, arc = Math.PI * 2) =>
  cached(`t${R}:${r}:${seg}:${arc}`, () => new THREE.TorusGeometry(R, r, tseg, seg, arc));
export const octa = () => cached('o', () => new THREE.OctahedronGeometry(1, 0));
export const ico = (d = 1) => cached('i' + d, () => new THREE.IcosahedronGeometry(1, d));

/** Lathe à partir d'un profil [[r, y], ...] lissé par spline (jupes, chapeaux, bottes...). */
export function lathe(points, seg = 28, smoothN = 4, key = null) {
  const make = () => {
    // Le profil doit monter (y croissant) pour que les normales pointent vers l'extérieur
    const src = points[0][1] > points[points.length - 1][1] ? [...points].reverse() : points;
    const ctrl = src.map(([r, y]) => new THREE.Vector2(r, y));
    const curve = new THREE.SplineCurve(ctrl);
    const pts = curve.getPoints(Math.max(points.length * smoothN, 8));
    const g = new THREE.LatheGeometry(pts, seg);
    g.computeVertexNormals();
    return g;
  };
  return key ? cached('l' + key, make) : make();
}

/** Tube effilé le long d'une courbe (mèches, cornes, racines). */
export function taperTube(points, r0, r1, seg = 24, radial = 10, key = null) {
  const make = () => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curve, seg, 1, radial, false);
    const pos = g.attributes.position;
    const v = new THREE.Vector3();
    // Effile en recalculant chaque anneau autour du point de la courbe.
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const c = curve.getPointAt(t);
      const r = r0 + (r1 - r0) * t;
      for (let j = 0; j <= radial; j++) {
        const idx = i * (radial + 1) + j;
        v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    return g;
  };
  return key ? cached('tt' + key, make) : make();
}

/** Boîte aux arêtes très arrondies (blocs de glace, tête de marteau). */
export function roundBox(w, h, d, r = 0.1, seg = 4) {
  return cached(`rb${w}:${h}:${d}:${r}:${seg}`, () => {
    const shape = new THREE.Shape();
    const x = -w / 2 + r, y = -h / 2 + r, ww = w - 2 * r, hh = h - 2 * r;
    shape.moveTo(x, y - r);
    shape.lineTo(x + ww, y - r);
    shape.quadraticCurveTo(x + ww + r, y - r, x + ww + r, y);
    shape.lineTo(x + ww + r, y + hh);
    shape.quadraticCurveTo(x + ww + r, y + hh + r, x + ww, y + hh + r);
    shape.lineTo(x, y + hh + r);
    shape.quadraticCurveTo(x - r, y + hh + r, x - r, y + hh);
    shape.lineTo(x - r, y);
    shape.quadraticCurveTo(x - r, y - r, x, y - r);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(d - 2 * r, 0.001), bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.98,
      bevelSegments: seg, curveSegments: seg,
    });
    g.translate(0, 0, -(d - 2 * r) / 2);
    g.computeVertexNormals();
    return g;
  });
}

/** Étoile / flocon extrudé. */
export function starPrism(points = 6, outer = 1, inner = 0.45, depth = 0.2, bevel = 0.05) {
  return cached(`st${points}:${outer}:${inner}:${depth}`, () => {
    const s = new THREE.Shape();
    for (let i = 0; i < points * 2; i++) {
      const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
    });
    g.translate(0, 0, -depth / 2);
    g.computeVertexNormals();
    return g;
  });
}

/** Cristal allongé à facettes (couronne, glaçons, éclats). */
export function crystal(sides = 6, h = 1, r = 0.3, tip = 0.35) {
  return cached(`cr${sides}:${h}:${r}:${tip}`, () => {
    const pts = [
      new THREE.Vector2(0.0001, -h * 0.5),
      new THREE.Vector2(r, -h * 0.5 + tip * 0.4),
      new THREE.Vector2(r * 0.92, h * 0.5 - tip),
      new THREE.Vector2(0.0001, h * 0.5),
    ];
    const g = new THREE.LatheGeometry(pts, sides);
    g.computeVertexNormals();
    return g.toNonIndexed ? (() => { const n = g.toNonIndexed(); n.computeVertexNormals(); return n; })() : g;
  });
}

/** Pétale / mèche plate et bombée (franges, feuilles, flammes). */
export function petal(w = 0.5, h = 1, thick = 0.12, bend = 0.25) {
  return cached(`pe${w}:${h}:${thick}:${bend}`, () => {
    const g = new THREE.SphereGeometry(1, 16, 12);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const t = (y + 1) / 2; // 0 en bas, 1 en haut
      const width = Math.sin(Math.PI * Math.pow(t, 0.8)) * w;
      x *= width; z *= thick * (0.4 + 0.6 * Math.sin(Math.PI * t));
      y = t * h;
      z += Math.sin(t * Math.PI) * bend * h * 0.3 - bend * t * t * h * 0.4;
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  });
}

/** Ajoute une couleur de sommet en dégradé vertical (pierre, nuages...). */
export function vertexGradient(g, bottom, top, y0, y1) {
  const p = g.attributes.position;
  const c0 = new THREE.Color(bottom), c1 = new THREE.Color(top), c = new THREE.Color();
  const arr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(Math.max((p.getY(i) - y0) / (y1 - y0), 0), 1);
    c.copy(c0).lerp(c1, t);
    arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
