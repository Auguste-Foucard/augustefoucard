// L'encre : un trait crème, fin et irrégulier, qui « vibre » légèrement à huit images par seconde, comme un film
// dessiné à la main (chaque image est retracée). Les illustrations sont écrites en chemins SVG, échantillonnés une
// seule fois en points, puis tremblés à l'affichage. Les formes peuvent être remplies du bleu nuit pour se masquer.
import { noise2, clamp } from './util.js';

export const INK = '#f1e6cf'; export const NIGHT = '#0a1230'; export const PAPER = '#efe2c6';
const cache = new Map();

/** Chemin SVG (M L H V C S Q T Z, absolus et relatifs) → liste de polylignes [[x, y, x, y, …], …]. */
export function path(d) {
  let hit = cache.get(d); if (hit) return hit; const out = []; let cur = null; const tok = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, lcx = 0, lcy = 0; const num = () => +tok[i++];
  const push = (px, py) => { cur.push(px, py); };
  const cubic = (x1, y1, x2, y2, x3, y3) => { const L = Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2); const n = clamp(Math.ceil(L / 5), 3, 40);
    for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; push(u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3); } lcx = x2; lcy = y2; x = x3; y = y3; };
  const quad = (x1, y1, x2, y2) => { const L = Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1); const n = clamp(Math.ceil(L / 5), 3, 30);
    for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; push(u * u * x + 2 * u * t * x1 + t * t * x2, u * u * y + 2 * u * t * y1 + t * t * y2); } lcx = x1; lcy = y1; x = x2; y = y2; };
  const line = (nx, ny) => { const L = Math.hypot(nx - x, ny - y); const n = clamp(Math.ceil(L / 8), 1, 40); for (let k = 1; k <= n; k++) push(x + ((nx - x) * k) / n, y + ((ny - y) * k) / n); x = nx; y = ny; lcx = x; lcy = y; };
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++]; const rel = cmd === cmd.toLowerCase(); const C = cmd.toUpperCase(); const ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'M') { x = num() + ox; y = num() + oy; sx = x; sy = y; cur = [x, y]; out.push(cur); cmd = rel ? 'l' : 'L'; lcx = x; lcy = y; }
    else if (C === 'L') line(num() + ox, num() + oy);
    else if (C === 'H') line(num() + ox, y); else if (C === 'V') line(x, num() + oy);
    else if (C === 'C') cubic(num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy);
    else if (C === 'S') { const x1 = 2 * x - lcx, y1 = 2 * y - lcy; cubic(x1, y1, num() + ox, num() + oy, num() + ox, num() + oy); }
    else if (C === 'Q') quad(num() + ox, num() + oy, num() + ox, num() + oy);
    else if (C === 'T') quad(2 * x - lcx, 2 * y - lcy, num() + ox, num() + oy);
    else if (C === 'Z') { line(sx, sy); cmd = ''; }
    else i++;
  }
  if (cache.size > 600) cache.clear(); cache.set(d, out); return out;
}

export const ink = { t: 0, frame: 0, boil: 0.55, scale: 1, local: 1 };
/** Avance l'horloge du trait : la vibration change à 8 images par seconde (« en deux » comme au dessin animé). */
export function tickInk(t) { ink.t = t; ink.frame = Math.floor(t * 8); }

function trace(ctx, poly, amp, seed, ox = 0, oy = 0) {
  const f = ink.frame * 1.73 + seed * 7.1; ctx.moveTo(poly[0] + ox + noise2(f, 0.5) * amp, poly[1] + oy + noise2(0.5, f) * amp);
  for (let k = 2; k < poly.length; k += 2) { const j = k * 0.21 + seed; ctx.lineTo(poly[k] + ox + noise2(j, f) * amp, poly[k + 1] + oy + noise2(f, j) * amp); }
}
/** Trace un ou plusieurs chemins (chaîne SVG ou polylignes) avec la vibration du trait. */
export function stroke(ctx, d, { w = 1.5, color = INK, a = 1, boil = ink.boil, seed = 0, double = true } = {}) {
  const polys = typeof d === 'string' ? path(d) : d; if (!polys.length || a <= 0.004) return; const amp = boil / (ink.scale * ink.local); const lw = w / (Math.sqrt(ink.scale) * ink.local);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.globalAlpha = a; ctx.lineWidth = lw;
  ctx.beginPath(); polys.forEach((p, i) => trace(ctx, p, amp, seed + i)); ctx.stroke();
  if (double) { ctx.globalAlpha = a * 0.35; ctx.lineWidth = lw * 0.55; ctx.beginPath(); polys.forEach((p, i) => trace(ctx, p, amp * 1.6, seed + i + 31, 0.35, 0.3)); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
/** Remplit une forme (souvent du bleu nuit, pour cacher ce qui est derrière). */
export function fill(ctx, d, color = NIGHT, a = 1, seed = 0) {
  const polys = typeof d === 'string' ? path(d) : d; if (!polys.length) return; ctx.fillStyle = color; ctx.globalAlpha = a; ctx.beginPath(); polys.forEach((p, i) => { trace(ctx, p, ink.boil / (ink.scale * ink.local), seed + i); ctx.closePath(); }); ctx.fill(); ctx.globalAlpha = 1;
}
/** Dessine forme remplie + contour, en une fois. */
export function shape(ctx, d, o = {}) { fill(ctx, d, o.fill ?? NIGHT, o.fa ?? 1, o.seed || 0); stroke(ctx, d, o); }

// ---------- Courbes construites à la volée (personnage, objets animés) ----------
/** Échantillonne une courbe de Bézier cubique en polyligne. */
export function bez(x0, y0, x1, y1, x2, y2, x3, y3, n = 14, out = []) { for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push(u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3); } return out; }
/** Ellipse irrégulière (jamais parfaitement ronde, comme à main levée), avec chevauchement du trait à la fermeture. */
export function blob(cx, cy, rx, ry, seed = 0, irr = 0.06, n = 28, over = 0.12) {
  const out = []; for (let k = 0; k <= n * (1 + over); k++) { const a = (k / n) * Math.PI * 2 + seed; const q = 1 + noise2(Math.cos(a) * 1.2 + seed, Math.sin(a) * 1.2) * irr * 2; out.push(cx + Math.cos(a) * rx * q, cy + Math.sin(a) * ry * q); } return out;
}

// ---------- Écriture ----------
/**
 * Écrit un texte lettre par lettre avec de petites irrégularités (ligne de base, inclinaison, taille), comme une
 * écriture d'enfant. Renvoie la largeur. `mark` : mots à surligner (rendu par l'appelant).
 */
export function handText(ctx, str, x, y, { size = 20, font = 'Schoolbell', color = '#3b2a3a', jitter = 1, seed = 0, a = 1, measure = false } = {}) {
  ctx.font = `${size}px "${font}", "Comic Sans MS", cursive`; ctx.textBaseline = 'alphabetic'; let cx = x;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i]; const w = ctx.measureText(ch).width; if (measure) { cx += w; continue; }
    const n1 = noise2(i * 0.7 + seed, 3.1), n2 = noise2(5.3, i * 0.9 + seed); ctx.save(); ctx.translate(cx + w / 2, y + n1 * 2.2 * jitter); ctx.rotate(n2 * 0.09 * jitter); ctx.scale(1 + n1 * 0.05 * jitter, 1 + n2 * 0.07 * jitter);
    ctx.globalAlpha = a * (0.86 + 0.14 * (0.5 + n2)); ctx.fillStyle = color; ctx.fillText(ch, -w / 2, 0); ctx.restore(); cx += w;
  }
  ctx.globalAlpha = 1; return cx - x;
}
