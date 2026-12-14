// La matière et la vie. Ce qui donne aux décors l'épaisseur d'une illustration peinte, et aux gestes leur ressort :
//   · gouache()  : une matière de peinture posée sur un aplat (taches de pigment, traînées du pinceau), accrochée au décor ;
//   · Backdrop   : un fond peint une fois dans une petite toile (murs, sols, ciels), reposé tel quel à chaque image ;
//   · shadow()   : une ombre de contact douce, sous ce qui est posé ;
//   · lightQuad(): une lumière posée sur une surface (le jour de la fenêtre sur le parquet, une flaque de lampe) ;
//   · Spring     : un ressort amorti, pour l'anticipation, le rebond et le retour au calme des gestes ;
//   · Sway       : le balancement lent d'une chose légère dans un souffle d'air (feuilles, rideaux, guirlandes) ;
//   · tone()     : un voile de couleur sur toute l'image, pour l'heure et l'humeur d'une scène.
// Tout est pensé pour l'iPhone : des textures générées une fois, des toiles en cache, jamais de lecture de l'écran.
import { G, view } from './engine.js';
import { TAU, clamp, lerp, noise2 } from './util.js';

// ---------- Gouache ----------
// Deux tuiles périodiques (elles se répètent sans couture) : le pigment clair qui s'accumule, le pigment sombre qui
// reste dans les creux. Les traînées sont presque horizontales, comme un pinceau plat tiré sur le papier.
const S = 256; let T = null; const pats = new WeakMap();
const wave = (x, y, a, b, p) => Math.sin(((a * x + b * y) / S) * TAU + p);
function field(x, y, s) {
  const blot = wave(x, y, 1, 1, s) * 0.5 + wave(x, y, 2, -1, s * 1.7) * 0.4 + wave(x, y, -1, 3, s * 0.6) * 0.3 + wave(x, y, 3, 2, s * 2.3) * 0.22 + wave(x, y, 5, -4, s) * 0.14;
  const bend = wave(x, y, 2, 1, s * 3.1) * 0.5 + wave(x, y, 1, -2, s) * 0.3;
  const brk = 0.5 + 0.5 * wave(x, y, 3, 1, s * 0.37) * wave(x, y, 1, 2, s * 1.9); // les traînées s'interrompent : le pinceau se décharge
  const streak = Math.sin(((x * 1 + y * 17) / S) * TAU + bend + s) * 0.2 + Math.sin(((x * -1 + y * 41) / S) * TAU + bend * 1.7 + s * 2) * 0.12;
  return blot * 0.7 + streak * brk;
}
function tiles() {
  if (T) return T; T = {}; let seed = 11; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const mk = (s, rgb, gain, cut) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); const im = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const v = field(x, y, s) + (R() - 0.5) * 0.16; const a = clamp((v - cut) * gain, 0, 1); const i = (y * S + x) * 4; im.data[i] = rgb[0]; im.data[i + 1] = rgb[1]; im.data[i + 2] = rgb[2]; im.data[i + 3] = a * a * 255; }
    g.putImageData(im, 0, 0); return c; };
  T.light = mk(1.9, [255, 240, 222], 0.9, -0.05); T.dark = mk(5.3, [5, 5, 26], 0.9, -0.05); return T;
}
function pat(ctx, key, sc, ox, oy) {
  let m = pats.get(ctx); if (!m) pats.set(ctx, (m = {})); const p = m[key] || (m[key] = ctx.createPattern(tiles()[key], 'repeat'));
  if (p.setTransform) p.setTransform(new DOMMatrix().translateSelf(ox, oy).scaleSelf(sc, sc)); return p;
}
/**
 * Pose la matière de la gouache sur un rectangle du décor (ou sur le chemin `o.path`). Elle est accrochée au monde :
 * elle suit la caméra, comme une vraie peinture. light / dark : force des deux pigments ; sc : taille des taches.
 */
export function gouache(ctx, x0, y0, x1, y1, o = {}) {
  const { a = 1, light = 0.5, dark = 0.5, sc = 1.5, ox = 0, oy = 0, path = null } = o; const a0 = ctx.globalAlpha;
  const put = (key, k, dx) => { if (k <= 0.004) return; ctx.globalAlpha = a0 * Math.min(1, a * k); ctx.fillStyle = pat(ctx, key, sc, ox + dx, oy + dx * 0.6); if (path) ctx.fill(path); else ctx.fillRect(x0, y0, x1 - x0, y1 - y0); };
  put('dark', dark, 0); put('light', light * 0.5, 97); ctx.globalAlpha = a0;
}

// ---------- Fond peint, en cache ----------
/**
 * Un fond peint une seule fois (tant que sa signature ne change pas), dans une toile de définition modeste : ce sont
 * des dégradés, de la matière, des ombres ; rien de net. À chaque image il ne coûte qu'un collage.
 *   const bd = new Backdrop(); … bd.draw(ctx, sig, [x0, y0, x1, y1], (g) => { peindre en coordonnées du monde });
 */
export class Backdrop {
  constructor(res = 0.5) { this.res = res; this.sig = null; this.cv = null; this.box = null; }
  draw(ctx, sig, box, paint, a = 1) {
    const k = Math.max(0.6, Math.min(1.6, G.dpr * G.scale * this.res)); const full = `${sig}|${box.join(',')}|${k.toFixed(2)}`;
    if (full !== this.sig) { this.sig = full; this.box = box; const c = this.cv || (this.cv = document.createElement('canvas')); const w = Math.max(2, Math.ceil((box[2] - box[0]) * k)), h = Math.max(2, Math.ceil((box[3] - box[1]) * k)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.setTransform(k, 0, 0, k, -box[0] * k, -box[1] * k); paint(g); }
    const b = this.box; const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * a; ctx.drawImage(this.cv, b[0], b[1], b[2] - b[0], b[3] - b[1]); ctx.globalAlpha = a0;
  }
}
/** La zone du monde à couvrir pour un cadrage donné (cx, cy, z), avec une marge ; arrondie pour ne pas repeindre sans cesse. */
export function coverBox(cx, cy, z, m = 60) {
  const k = G.scale * z; const hw = G.W / 2 / k, hh = G.H / 2 / k; const v = view(); const q = (n, up) => (up ? Math.ceil(n / 40) : Math.floor(n / 40)) * 40;
  return [q(Math.min(cx - hw - m, v.x0), 0), q(Math.min(cy - hh - m, v.y0), 0), q(Math.max(cx + hw + m, v.x1), 1), q(Math.max(cy + hh + m + (G.HX || 0) / k, v.y1), 1)];
}

// ---------- Ombres de contact ----------
let SH = null;
function shSprite() { if (SH) return SH; SH = document.createElement('canvas'); SH.width = SH.height = 64; const g = SH.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(4,4,22,0.95)'); r.addColorStop(0.35, 'rgba(4,4,22,0.62)'); r.addColorStop(0.7, 'rgba(4,4,22,0.2)'); r.addColorStop(1, 'rgba(4,4,22,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return SH; }
/** Une ombre douce posée au sol, sous un objet ou un personnage. (x, y) : le point de contact ; rx, ry : demi-axes. */
export function shadow(ctx, x, y, rx, ry = rx * 0.22, a = 0.5) { if (a <= 0.004) return; const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * Math.min(1, a); ctx.drawImage(shSprite(), x - rx, y - ry, rx * 2, ry * 2); ctx.globalAlpha = a0; }

// ---------- Lumière posée ----------
/**
 * Un quadrilatère de lumière posé sur une surface (à dessiner dans la passe additive) : p = [x0,y0, x1,y1, x2,y2, x3,y3]
 * dans l'ordre haut-gauche, haut-droite, bas-droite, bas-gauche. La lumière s'éteint vers le bas (fall) et ses bords
 * sont doux (deux passes). hue/sat/lum : la couleur de la lumière.
 */
export function lightQuad(ctx, p, hue, a, { sat = 60, lum = 78, fall = 0.25 } = {}) {
  if (a <= 0.004) return; const gx0 = (p[0] + p[2]) / 2, gy0 = (p[1] + p[3]) / 2, gx1 = (p[4] + p[6]) / 2, gy1 = (p[5] + p[7]) / 2; const g = ctx.createLinearGradient(gx0, gy0, gx1, gy1);
  g.addColorStop(0, `hsla(${hue},${sat}%,${lum}%,${a.toFixed(3)})`); g.addColorStop(1, `hsla(${hue},${sat}%,${lum}%,${(a * fall).toFixed(3)})`); ctx.globalAlpha = 1; ctx.fillStyle = g;
  const cx = (p[0] + p[2] + p[4] + p[6]) / 4, cy = (p[1] + p[3] + p[5] + p[7]) / 4;
  for (const [s, k] of [[1, 0.55], [1.07, 0.45]]) { ctx.globalAlpha = k; ctx.beginPath(); for (let i = 0; i < 8; i += 2) { const x = cx + (p[i] - cx) * s, y = cy + (p[i + 1] - cy) * s; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); ctx.fill(); }
  ctx.globalAlpha = 1;
}
/** Le jour d'une fenêtre à croisillons projeté sur le sol : quatre carreaux de lumière, séparés par l'ombre des montants.
 *  top = [xa, xb, y] (bord proche du mur), bot = [xa, xb, y] (bord vers nous) ; open : 0..1 (rideaux), mx/my : place des montants. */
export function windowLight(ctx, top, bot, hue, a, o = {}) {
  if (a <= 0.004) return; const { open = 1, mx = 0.5, my = 0.45, bar = 0.045, sat = 55, lum = 80, fall = 0.3 } = o;
  const P = (u, v) => [lerp(lerp(top[0], top[1], u), lerp(bot[0], bot[1], u), v), lerp(top[2], bot[2], v)];
  const u0 = 0.5 - 0.5 * open, u1 = 0.5 + 0.5 * open; const cols = open > 0.3 ? [[u0, Math.min(u1, mx - bar)], [Math.max(u0, mx + bar), u1]] : [[u0, u1]]; const rows = [[0, my - bar * 0.7], [my + bar * 0.7, 1]];
  for (const [ua, ub] of cols) { if (ub - ua < 0.004) continue; for (const [va, vb] of rows) { const q = [...P(ua, va), ...P(ub, va), ...P(ub, vb), ...P(ua, vb)]; lightQuad(ctx, q, hue, a * lerp(1, fall, va), { sat, lum, fall: lerp(1, fall, vb) / Math.max(0.01, lerp(1, fall, va)) }); } }
}

// ---------- Ressorts ----------
/** Ressort amorti. v : valeur, to : cible, k : raideur, d : amortissement. kick(s) : une impulsion (rebond, sursaut). */
export class Spring {
  constructor(v = 0, k = 140, d = 13) { this.v = v; this.to = v; this.s = 0; this.k = k; this.d = d; }
  kick(s) { this.s += s; return this; }
  set(v) { this.v = this.to = v; this.s = 0; return this; }
  update(dt) { let n = Math.max(1, Math.ceil(dt / 0.008)); if (n > 30) n = 30; const h = dt / n; for (let i = 0; i < n; i++) { this.s += ((this.to - this.v) * this.k - this.s * this.d) * h; this.v += this.s * h; } if (!isFinite(this.v)) this.set(this.to); return this.v; }
  get rest() { return Math.abs(this.to - this.v) < 0.001 && Math.abs(this.s) < 0.01; }
}
/** Écrase et étire autour d'un point d'appui (k > 0 : s'étire en hauteur ; k < 0 : s'écrase), à volume à peu près constant. */
export function squash(ctx, x, y, k) { const sy = 1 + k, sx = 1 / Math.sqrt(Math.max(0.2, sy)); ctx.translate(x, y); ctx.scale(sx, sy); ctx.translate(-x, -y); }

// ---------- Souffle ----------
/** Balancement d'une chose légère : deux lentes sinusoïdes et un peu de bruit (jamais deux fois le même mouvement). */
export function sway(t, seed = 0, amp = 1) { return (Math.sin(t * 0.63 + seed * 1.7) * 0.6 + Math.sin(t * 1.31 + seed * 0.9) * 0.25 + noise2(t * 0.21 + seed, seed * 3.1) * 1.1) * amp; }
/** La respiration : inspiration un peu plus courte que l'expiration, une pause en bas. Renvoie 0..1. */
export function breath(t, rate = 0.26, seed = 0) { const u = ((t * rate + seed) % 1 + 1) % 1; return u < 0.4 ? 0.5 - 0.5 * Math.cos((u / 0.4) * Math.PI) : u < 0.9 ? 0.5 + 0.5 * Math.cos(((u - 0.4) / 0.5) * Math.PI) : 0; }

// ---------- Voile de couleur ----------
/**
 * L'heure et l'humeur : un dégradé vertical très léger posé sur toute l'image (en coordonnées de l'écran, après le dessin
 * de la scène). G.tone = { top: [h, s, l], bot: [h, s, l], a, mode } ; mode : 'soft-light' (défaut), 'screen', 'multiply'.
 */
export function tone(ctx, w, h) {
  const tn = G.tone; if (!tn || !(tn.a > 0.004)) return; const g = ctx.createLinearGradient(0, 0, 0, h); const c = (v) => `hsl(${v[0]},${v[1]}%,${v[2]}%)`;
  g.addColorStop(0, c(tn.top)); g.addColorStop(1, c(tn.bot || tn.top)); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = tn.mode || 'soft-light'; ctx.globalAlpha = Math.min(1, tn.a); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}
