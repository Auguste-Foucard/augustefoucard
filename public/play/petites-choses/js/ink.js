// L'encre : un trait crème, fin et irrégulier, qui « vibre » légèrement à huit images par seconde, comme un film
// dessiné à la main (chaque image est retracée). Les illustrations sont écrites en chemins SVG, échantillonnés une
// seule fois en points, puis tremblés à l'affichage. Les formes peuvent être remplies du bleu nuit pour se masquer.
import { noise2, clamp } from './util.js';

// Palette des illustrations de référence : bleu nuit indigo, trait crème doré, aplats sombres légèrement plus chauds.
export const INK = '#f3d5a9'; export const NIGHT = '#12153a'; export const BODY = '#1e1c45'; export const PAPER = '#efe2c6';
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

export const ink = { t: 0, frame: 0, boil: 0.5, scale: 1, local: 1 };
/** Avance l'horloge du trait : la vibration change à 8 images par seconde (« en deux » comme au dessin animé). */
export function tickInk(t) { ink.t = t; ink.frame = Math.floor(t * 8); }

// ---------- Textures : grain de crayon, craie, papier ----------
// Générées une fois, périodiques (elles se répètent sans couture), appliquées en espace écran pour que le grain
// garde la même finesse quel que soit le zoom de la caméra.
const TEX = {}; const chalkCache = new Map();
const tile = (S, fn) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); fn(g, S); return c; };
// bruit périodique : somme de sinus à fréquences entières (donc raccord parfait sur les bords)
const per = (x, y, S, s) => { let v = 0; const F = [[1, 2, 0.9], [3, 1, 0.6], [2, 5, 0.45], [7, 4, 0.3], [5, 9, 0.22], [11, 6, 0.16]]; for (const [a, b, w] of F) v += Math.sin(((a * x + b * y) / S) * 6.2832 + s * a) * w + Math.sin(((b * x - a * y) / S) * 6.2832 + s * b * 1.7) * w * 0.7; return v / 3.2; };
function textures() {
  if (TEX.ok) return TEX; TEX.ok = true; let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // grain sombre : marbrure lente + fibres diagonales de crayon + poussière fine
  TEX.dark = tile(160, (g, S) => { const im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const m = per(x, y, S, 1.3); const r = R(); const a = Math.max(0, m * 0.5 + 0.18) * 0.55 + (r < 0.16 ? 0.35 * R() : 0); const i = (y * S + x) * 4; im.data[i] = 4; im.data[i + 1] = 3; im.data[i + 2] = 18; im.data[i + 3] = Math.min(255, a * 255); } g.putImageData(im, 0, 0);
    g.strokeStyle = 'rgba(4,3,18,0.22)'; g.lineWidth = 0.7; for (let k = 0; k < 120; k++) { const x = R() * S, y = R() * S, l = 3 + R() * 7; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + l, y + oy - l * 0.8); g.stroke(); } } });
  TEX.light = tile(128, (g, S) => { const im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const m = per(x, y, S, 4.1); const r = R(); const a = (r < 0.09 ? 0.5 * R() : 0) + Math.max(0, m) * 0.18; const i = (y * S + x) * 4; im.data[i] = 255; im.data[i + 1] = 236; im.data[i + 2] = 205; im.data[i + 3] = Math.min(255, a * 255); } g.putImageData(im, 0, 0); });
  // masque de craie : le trait n'est jamais plein, il accroche le papier
  TEX.chalk = tile(96, (g, S) => { const im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const m = per(x * 2, y * 2, S * 2, 2.7); const r = R(); const a = 0.78 + m * 0.22 - (r < 0.22 ? 0.55 * R() : 0); const i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.max(0, Math.min(255, a * 255)); } g.putImageData(im, 0, 0); });
  // papier : marbrure très douce, fibres claires, pour tout l'écran
  TEX.paper = tile(256, (g, S) => { const im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const m = per(x, y, S, 9.2) + per(x * 3, y * 3, S * 3, 1.1) * 0.5; const r = R(); const v = m * 0.22 + (r - 0.5) * 0.6; const i = (y * S + x) * 4; const lt = v > 0; im.data[i] = lt ? 255 : 0; im.data[i + 1] = lt ? 240 : 0; im.data[i + 2] = lt ? 220 : 10; im.data[i + 3] = Math.min(255, Math.abs(v) * 34); } g.putImageData(im, 0, 0); });
  return TEX;
}
const pats = new WeakMap();
function pattern(ctx, key) { let m = pats.get(ctx); if (!m) pats.set(ctx, (m = {})); return m[key] || (m[key] = ctx.createPattern(textures()[key], 'repeat')); }
/** Place un motif en espace écran (px : taille d'un texel en pixels de l'écran). */
function screenSpace(ctx, p, px = 1) { if (!p.setTransform) return p; const inv = ctx.getTransform().invertSelf(); inv.scaleSelf(px, px); p.setTransform(inv); return p; }
function chalkStyle(ctx, color) {
  let c = chalkCache.get(color); if (!c) { if (chalkCache.size > 48) chalkCache.clear(); const T = textures().chalk; c = tile(T.width, (g, S) => { g.fillStyle = color; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'destination-in'; g.drawImage(T, 0, 0); }); chalkCache.set(color, c); }
  let m = pats.get(ctx); if (!m) pats.set(ctx, (m = {})); const k = 'c:' + color; const p = m[k] || (m[k] = ctx.createPattern(c, 'repeat')); return screenSpace(ctx, p, Math.max(1, ctx.getTransform().a > 3 ? 1.5 : 1));
}
/** Grain de crayon posé sur une forme déjà remplie (k : intensité). */
export function grain(ctx, P, k = 1, light = 0.5) {
  if (k <= 0) return; const a0 = ctx.globalAlpha; const px = Math.max(1, (window.devicePixelRatio || 1) * 0.75);
  ctx.globalAlpha = a0 * Math.min(1, 0.85 * k); ctx.fillStyle = screenSpace(ctx, pattern(ctx, 'dark'), px); ctx.fill(P);
  if (light > 0) { ctx.globalAlpha = a0 * 0.5 * light * k; ctx.fillStyle = screenSpace(ctx, pattern(ctx, 'light'), px); ctx.fill(P); }
  ctx.globalAlpha = a0;
}
/** Papier : grain sur tout l'écran (appelé une fois par image, en coordonnées écran). */
export function paper(ctx, w, h, a = 1) { const p = pattern(ctx, 'paper'); if (p.setTransform) p.setTransform(new DOMMatrix()); ctx.globalAlpha = a; ctx.fillStyle = p; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }

function trace(P, poly, amp, seed, ox = 0, oy = 0, close = false) {
  const f = ink.frame * 1.73 + seed * 7.1; P.moveTo(poly[0] + ox + noise2(f, 0.5) * amp, poly[1] + oy + noise2(0.5, f) * amp);
  for (let k = 2; k < poly.length; k += 2) { const j = k * 0.21 + seed; P.lineTo(poly[k] + ox + noise2(j, f) * amp, poly[k + 1] + oy + noise2(f, j) * amp); }
  if (close) P.closePath();
}
/**
 * Trace un ou plusieurs chemins (chaîne SVG ou polylignes) : trait de craie qui vibre, avec un halo doux (le trait
 * semble légèrement lumineux, comme dans les illustrations) et un second passage plus fin, décalé.
 */
export function stroke(ctx, d, { w = 1.8, color = INK, a = 1, boil = ink.boil, seed = 0, double = true, halo = 1 } = {}) {
  const polys = typeof d === 'string' ? path(d) : d; if (!polys.length || a <= 0.004) return; const amp = boil / (ink.scale * ink.local); const lw = w / (Math.sqrt(ink.scale) * ink.local);
  const P = new Path2D(); polys.forEach((p, i) => trace(P, p, amp, seed + i));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (halo > 0) { ctx.strokeStyle = color; ctx.globalAlpha = a * 0.05 * halo; ctx.lineWidth = lw * 5; ctx.stroke(P); ctx.globalAlpha = a * 0.1 * halo; ctx.lineWidth = lw * 2.4; ctx.stroke(P); }
  ctx.strokeStyle = chalkStyle(ctx, color); ctx.globalAlpha = a; ctx.lineWidth = lw; ctx.stroke(P);
  if (double) { const Q = new Path2D(); polys.forEach((p, i) => trace(Q, p, amp * 1.8, seed + i + 31, 0.3, 0.25)); ctx.globalAlpha = a * 0.45; ctx.lineWidth = lw * 0.5; ctx.stroke(Q); }
  ctx.globalAlpha = 1;
}
/** Remplit une forme d'un aplat grainé (par défaut le sombre des objets ; NIGHT donne le même aplat). */
export function fill(ctx, d, color = BODY, a = 1, seed = 0, g = 1) {
  const polys = typeof d === 'string' ? path(d) : d; if (!polys.length) return; if (color === NIGHT) color = BODY;
  const P = new Path2D(); polys.forEach((p, i) => trace(P, p, ink.boil / (ink.scale * ink.local), seed + i, 0, 0, true));
  ctx.fillStyle = color; ctx.globalAlpha = a; ctx.fill(P); if (g > 0) grain(ctx, P, g * a); ctx.globalAlpha = 1; return P;
}
/** Dessine forme remplie + contour, en une fois. */
export function shape(ctx, d, o = {}) { fill(ctx, d, o.fill ?? BODY, o.fa ?? 1, o.seed || 0); stroke(ctx, d, o); }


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
