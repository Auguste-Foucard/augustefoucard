/* --------------------------------------------------------------------------
   Kit de dessin « fait main ».
   Toutes les illustrations du jeu passent par ces quelques outils, ce qui
   garantit un trait unique (même épaisseur, mêmes débords aux angles, mêmes
   petites irrégularités) : la règle « un seul illustrateur ».

   Classes de tracé (voir css/base.css et spriteStyle) :
     k   trait seul            kp  trait + papier       kc  trait + crème
     kt  trait + aplat clair   ka  trait + tomette      kd  trait + trame de points
     kf  trait + brun café     ko  trait + taupe
     s   trait de détail (plus fin)
     fp/fc/ft/fa/ff/fo/fi       aplats sans trait (papier, crème, clair, tomette,
                                café, taupe, encre)
   -------------------------------------------------------------------------- */

let state = 1;
export function seed(n) {
  state = (n >>> 0) || 1;
}
export function rnd() {
  state |= 0;
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const jit = (a) => (rnd() * 2 - 1) * a;
export const f = (n) => Math.round(n * 10) / 10;

/** Trait droit tracé à la main : léger débord aux extrémités, courbure infime. */
export function hl(x1, y1, x2, y2, o = {}) {
  const ov = o.ov ?? 1.4;
  const bow = o.bow ?? 0.6;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const a = o.noStart ? 0 : ov * (0.2 + rnd());
  const b = o.noEnd ? 0 : ov * (0.2 + rnd());
  const sx = x1 - ux * a + jit(0.25);
  const sy = y1 - uy * a + jit(0.25);
  const ex = x2 + ux * b + jit(0.25);
  const ey = y2 + uy * b + jit(0.25);
  const k = Math.min(1, len / 80);
  if (len > 140) {
    const m1 = jit(bow) * 1.6;
    const m2 = jit(bow) * 1.6;
    return `M${f(sx)} ${f(sy)}C${f(sx + dx / 3 + nx * m1)} ${f(sy + dy / 3 + ny * m1)} ${f(sx + (2 * dx) / 3 + nx * m2)} ${f(sy + (2 * dy) / 3 + ny * m2)} ${f(ex)} ${f(ey)}`;
  }
  const m = jit(bow) * 2 * k;
  return `M${f(sx)} ${f(sy)}Q${f((sx + ex) / 2 + nx * m)} ${f((sy + ey) / 2 + ny * m)} ${f(ex)} ${f(ey)}`;
}

/** Rectangle « croquis » : quatre traits qui se croisent légèrement aux coins. */
export function hrect(x, y, w, h, o = {}) {
  return [hl(x, y, x + w, y, o), hl(x + w, y, x + w, y + h, o), hl(x + w, y + h, x, y + h, o), hl(x, y + h, x, y, o)].join('');
}
/** Contour fermé propre d'un rectangle (pour les aplats). */
export function rectFill(x, y, w, h, r = 0) {
  if (!r) return `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
  return `M${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h - r)}Q${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}H${f(x + r)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`;
}

/** Courbe lisse (Catmull-Rom → Bézier) passant par les points, avec tremblé optionnel. */
export function smooth(pts, closed = false, j = 0) {
  const p = pts.map(([x, y]) => [x + jit(j), y + jit(j)]);
  const n = p.length;
  const get = (i) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1);
    const p1 = get(i);
    const p2 = get(i + 1);
    const p3 = get(i + 2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? d + 'Z' : d;
}

/** Contour bouclé (fourrure, nuage, feuillage) : un arc vers l'extérieur entre chaque point. */
export function curly(pts, k = 0.42, closed = true, flip = false) {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    area += a[0] * b[1] - b[0] * a[1];
  }
  let s = area > 0 ? 1 : -1;
  if (flip) s = -s;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = (dy / len) * s;
    const ny = (-dx / len) * s;
    const h = len * k * (0.85 + rnd() * 0.3);
    const mx = (a[0] + b[0]) / 2 + jit(len * 0.06);
    const my = (a[1] + b[1]) / 2 + jit(len * 0.06);
    d += `Q${f(mx + nx * h)} ${f(my + ny * h)} ${f(b[0])} ${f(b[1])}`;
  }
  return closed ? d + 'Z' : d;
}

/** Points répartis sur une ellipse (pour les contours organiques). */
export function ellipsePts(cx, cy, rx, ry, n, j = 0, start = -Math.PI / 2) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = start + (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx + jit(j), cy + Math.sin(a) * ry + jit(j)]);
  }
  return out;
}
/** Ellipse dessinée à la main (fermée, lisse). */
export function hellipse(cx, cy, rx, ry, j = 0.35, n = 8) {
  return smooth(ellipsePts(cx, cy, rx, ry, n, j), true);
}
/** Cercle parfait (éléments graphiques : pastilles, médailles). */
export function circle(cx, cy, r) {
  return `M${f(cx - r)} ${f(cy)}a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0Z`;
}

/** Petite étoile illustrée à quatre branches (feedbacks). */
export function sparkle(cx, cy, r, inner = 0.16) {
  const i = r * inner;
  return `M${f(cx)} ${f(cy - r)}Q${f(cx + i)} ${f(cy - i)} ${f(cx + r)} ${f(cy)}Q${f(cx + i)} ${f(cy + i)} ${f(cx)} ${f(cy + r)}Q${f(cx - i)} ${f(cy + i)} ${f(cx - r)} ${f(cy)}Q${f(cx - i)} ${f(cy - i)} ${f(cx)} ${f(cy - r)}Z`;
}

export const P = (d, c = 'k', extra = '') => `<path class="${c}" d="${d}"${extra ? ' ' + extra : ''}/>`;
export const G = (inner, attrs = '') => `<g${attrs ? ' ' + attrs : ''}>${inner}</g>`;

/** Trames partagées (points façon impression). */
export function defs(pal, id = '') {
  return `<defs>
<pattern id="d57${id}" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.6" height="3.6" fill="${pal.paper}"/><circle cx="1.8" cy="1.8" r="0.95" fill="${pal.ink}"/></pattern>
<pattern id="d57s${id}" width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2.4" height="2.4" fill="${pal.paper}"/><circle cx="1.2" cy="1.2" r="0.62" fill="${pal.ink}"/></pattern>
<pattern id="d57a${id}" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.4" height="3.4" fill="${pal.paper}"/><circle cx="1.7" cy="1.7" r="0.9" fill="${pal.accent}"/></pattern>
</defs>`;
}

/** Feuille de style intégrée aux sprites (rendus hors DOM, pour le canvas). */
export function spriteStyle(pal, lw, id = '') {
  const st = `stroke:${pal.ink};stroke-width:${lw};stroke-linecap:round;stroke-linejoin:round`;
  return `<style>
.k{fill:none;${st}}.s{fill:none;${st};stroke-width:${lw * 0.7}}
.kp{fill:${pal.paper};${st}}.kc{fill:${pal.cream};${st}}.kt{fill:${pal.tint};${st}}
.ka{fill:${pal.accent};${st}}.kf{fill:${pal.coffee};${st}}.ko{fill:${pal.taupe};${st}}
.kd{fill:url(#d57${id});${st}}.kds{fill:url(#d57s${id});${st}}.kda{fill:url(#d57a${id});${st}}
.fp{fill:${pal.paper}}.fc{fill:${pal.cream}}.ft{fill:${pal.tint}}.fa{fill:${pal.accent}}
.ff{fill:${pal.coffee}}.fo{fill:${pal.taupe}}.fi{fill:${pal.ink}}
.wl{fill:none;stroke:${pal.cream};stroke-width:${lw * 0.9};stroke-linecap:round}
.cl{fill:none;stroke:${pal.coffee};stroke-width:${lw};stroke-linecap:round;stroke-linejoin:round}
.al{fill:none;stroke:${pal.accent};stroke-width:${lw};stroke-linecap:round;stroke-linejoin:round}
.bf{fill:${pal.coffee};stroke:${pal.coffee};stroke-width:${lw};stroke-linejoin:round}
.ba{fill:${pal.accent};stroke:${pal.accent};stroke-width:${lw};stroke-linejoin:round}
.bo{fill:${pal.taupe};stroke:${pal.taupe};stroke-width:${lw};stroke-linejoin:round}
</style>`;
}

/** Mélange deux couleurs hexadécimales. */
export function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
  const g = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
  const bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
