// Les mains. Pas un rond auquel on colle des doigts : une paume (éminence du pouce, tranche du petit doigt), quatre
// doigts à trois phalanges et un pouce à deux phalanges, chacun effilé, avec de légers renflements aux articulations,
// des ongles et des plis. Chaque geste a sa pose (tendre, saisir, verser, caresser, recueillir la pluie, pincer…) et
// les poses se mélangent : les doigts se plient et se déplient en douceur. Repère : poignet à l'origine, la main
// pointe vers +x, le pouce du côté −y ; l'unité est la longueur de la paume.
import { stroke, fill, grain, INK, ink } from './ink.js';
import { G } from './engine.js';
import { moodK, pal, mix } from './mood.js';
import { clamp, lerp, noise2 } from './util.js';

export const SKIN = { base: '#f1c3a0', shade: '#d99a80', blush: '#ee9c96' };
const FINGERS = [ // base (articulation), largeur, longueurs des phalanges, angle naturel — doigts courts et dodus de créature
  { b: [0.93, -0.27], w: 0.3, L: [0.3, 0.19, 0.15], a: -0.08 },
  { b: [0.98, -0.03], w: 0.31, L: [0.34, 0.21, 0.16], a: 0 },
  { b: [0.95, 0.2], w: 0.3, L: [0.32, 0.2, 0.15], a: 0.07 },
  { b: [0.86, 0.4], w: 0.27, L: [0.25, 0.16, 0.13], a: 0.14 },
];
const THUMB = { b: [0.26, -0.38], w: 0.33, L: [0.26, 0.21, 0.16] };
const PALM = [[0, -0.34], [0.22, -0.46], [0.55, -0.44], [0.9, -0.4], [1.02, -0.2], [1.04, 0.04], [1.0, 0.26], [0.9, 0.46], [0.55, 0.5], [0.18, 0.43], [0, 0.34]];

// Une pose : pour chaque doigt [écart, pli 1, pli 2, pli 3, raccourci], pour le pouce [angle, pli 1, pli 2, raccourci].
// palm : on voit l'intérieur de la main ; front : les doigts repliés passent devant la paume.
export const HAND_POSES = {
  open: { f: [[-0.1, 0.05, 0.08, 0.05, 1], [-0.02, 0.06, 0.1, 0.06, 1], [0.05, 0.1, 0.12, 0.08, 1], [0.13, 0.14, 0.16, 0.1, 0.98]], t: [-0.95, 0.2, 0.15, 1] },
  reach: { f: [[-0.13, 0.03, 0.06, 0.04, 1], [-0.03, 0.12, 0.18, 0.1, 0.98], [0.06, 0.3, 0.32, 0.18, 0.92], [0.15, 0.46, 0.4, 0.22, 0.86]], t: [-1.0, 0.3, 0.3, 0.95] },
  relax: { f: [[-0.04, 0.2, 0.28, 0.18, 0.95], [0, 0.26, 0.34, 0.22, 0.93], [0.04, 0.33, 0.4, 0.26, 0.91], [0.08, 0.4, 0.46, 0.28, 0.89]], t: [-0.5, 0.4, 0.3, 0.95] },
  flat: { f: [[-0.03, 0.03, 0.05, 0.03, 1], [0, 0.03, 0.05, 0.03, 1], [0.03, 0.04, 0.06, 0.04, 1], [0.06, 0.06, 0.08, 0.05, 0.98]], t: [-0.4, 0.3, 0.2, 0.95] },
  grip: { f: [[-0.02, 0.2, 0.3, 0.25, 0.42], [0, 0.22, 0.32, 0.26, 0.42], [0.03, 0.24, 0.34, 0.26, 0.4], [0.06, 0.26, 0.36, 0.26, 0.4]], t: [-0.3, 0.5, 0.3, 0.9], front: true },
  hold: { f: [[-0.03, 0.3, 0.42, 0.3, 0.62], [0, 0.32, 0.44, 0.3, 0.62], [0.03, 0.36, 0.46, 0.3, 0.6], [0.06, 0.4, 0.48, 0.3, 0.58]], t: [-0.45, 0.45, 0.3, 0.92], front: true },
  cup: { f: [[-0.1, -0.06, -0.08, -0.05, 0.92], [-0.02, -0.06, -0.1, -0.06, 0.94], [0.05, -0.05, -0.08, -0.05, 0.92], [0.13, -0.03, -0.06, -0.03, 0.88]], t: [-0.95, -0.1, -0.1, 0.92], palm: true },
  // recueillir : paume vers le ciel, vue de biais ; doigts serrés et raccourcis par la perspective, légèrement creusés
  bowl: { f: [[-0.05, 0.08, 0.1, 0.06, 0.72], [-0.01, 0.1, 0.12, 0.07, 0.74], [0.03, 0.12, 0.14, 0.08, 0.72], [0.08, 0.16, 0.16, 0.1, 0.68]], t: [-0.62, 0.15, 0.1, 0.85], palm: true },
  pinch: { f: [[-0.14, 0.3, 0.34, 0.2, 0.92], [0.0, 0.3, 0.42, 0.3, 0.6], [0.03, 0.34, 0.46, 0.3, 0.56], [0.06, 0.38, 0.48, 0.3, 0.54]], t: [-0.3, 0.3, 0.3, 1], front: true },
  point: { f: [[-0.04, 0.03, 0.05, 0.03, 1], [0, 0.24, 0.34, 0.26, 0.42], [0.03, 0.26, 0.36, 0.26, 0.4], [0.06, 0.28, 0.38, 0.26, 0.4]], t: [-0.4, 0.5, 0.3, 0.92], front: true },
};
const num = (v) => (typeof v === 'number' ? v : 0);
/** Mélange de deux poses (t de 0 à 1). */
export function mixPose(A, B, t) {
  A = typeof A === 'string' ? HAND_POSES[A] : A; B = typeof B === 'string' ? HAND_POSES[B] : B; if (t <= 0) return A; if (t >= 1) return B;
  return { f: A.f.map((r, i) => r.map((v, j) => lerp(v, B.f[i][j], t))), t: A.t.map((v, j) => lerp(v, B.t[j], t)), palm: t < 0.5 ? A.palm : B.palm, front: t < 0.5 ? A.front : B.front };
}

// Catmull-Rom ouvert
function smooth(P, n = 5) { const out = []; const m = P.length; for (let s = 0; s < m - 1; s++) { const p0 = P[Math.max(0, s - 1)], p1 = P[s], p2 = P[s + 1], p3 = P[Math.min(m - 1, s + 2)];
  for (let k = s ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } return out; }
function closed(P, n = 6) { const out = []; const m = P.length; for (let s = 0; s < m; s++) { const p0 = P[(s - 1 + m) % m], p1 = P[s], p2 = P[(s + 1) % m], p3 = P[(s + 2) % m];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } } out.push(out[0], out[1]); return out; }

/** Articulations d'un doigt (repère main). */
function chain(base, a0, L, bends, fs, w, sign = 1) { const P = [[base[0] - Math.cos(a0) * w * 0.6, base[1] - Math.sin(a0) * w * 0.6], [base[0], base[1]]]; let a = a0, x = base[0], y = base[1];
  for (let j = 0; j < L.length; j++) { a += bends[j] * sign; x += Math.cos(a) * L[j] * fs; y += Math.sin(a) * L[j] * fs; P.push([x, y]); } return P; }
/** Contour d'un doigt effilé, ouvert à la base ; renvoie { fillPoly, outline, tip, dir, joints }. */
function fingerShape(P, w0, wTip) {
  const S = smooth(P, 5); const n = S.length; const Lf = [], Rt = []; const jIdx = [5, 10, 15];
  for (let i = 0; i < n; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    const u = i / (n - 1); let w = lerp(w0, wTip, u * u * 0.6 + u * 0.4); for (const j of jIdx) w *= 1 + 0.07 * Math.exp(-((i - j) ** 2) / 2.5); w /= 2;
    Lf.push(S[i][0] + nx * w, S[i][1] + ny * w); Rt.push(S[i][0] - nx * w, S[i][1] - ny * w); }
  const e = S[n - 1], p = S[n - 2]; const ang = Math.atan2(e[1] - p[1], e[0] - p[0]); const r = wTip / 2; const cap = [];
  for (let k = 1; k < 9; k++) { const a = ang + Math.PI / 2 - (k / 9) * Math.PI; cap.push(e[0] + Math.cos(ang) * r * 0.25 + Math.cos(a) * r, e[1] + Math.sin(ang) * r * 0.25 + Math.sin(a) * r); }
  const rev = []; for (let i = Rt.length - 2; i >= 0; i -= 2) rev.push(Rt[i], Rt[i + 1]);
  const outline = [...Lf, ...cap, ...rev]; return { outline, tip: e, dir: ang, S, w0 };
}

/** Calcule la main (repère main) pour une pose. */
function build(pose) {
  const fingers = FINGERS.map((F, i) => { const [sp, c1, c2, c3, fs] = pose.f[i]; const P = chain(F.b, F.a + sp, F.L, [c1, c2, c3], fs, F.w); return { ...fingerShape(P, F.w, F.w * 0.82), curl: c1 + c2 + c3, fs, i }; });
  const [ta, t1, t2, tfs] = pose.t; const tp = chain(THUMB.b, ta, THUMB.L, [0, num(t1), num(t2)], tfs, THUMB.w, 1);
  const thumb = fingerShape(tp, THUMB.w * 1.12, THUMB.w * 0.8);
  return { fingers, thumb, pose };
}

/**
 * Dessine une main. x, y : poignet (monde) ; ang : direction de la main ; size : longueur de paume (monde) ;
 * flip : main gauche (miroir) ; o.light : lueur sur le bout des doigts ; o.color : teinte de peau.
 */
export function drawHand(ctx, x, y, ang, size, pose = 'relax', o = {}) {
  const P = typeof pose === 'string' ? HAND_POSES[pose] : pose; const H = build(P); const flip = o.flip ? -1 : 1;
  const prevLocal = ink.local; const xf = () => { ctx.translate(x, y); ctx.rotate(ang); ctx.scale(size * (o.sq || 1), size * flip); ink.local = prevLocal * size; };
  const doRim = o.layer !== 'body', doBody = o.layer !== 'rim';
  const m = moodK(o.mood); const skin = o.skin || pal(m).skin; const lw = o.w ?? 1.7; const seed = o.seed || 0; const line = o.line || mix('#6a6577', '#b06a58', m);
  const fore = H.fingers.filter((f) => P.front && f.fs < 0.7); const back = H.fingers.filter((f) => !fore.includes(f));
  const order = (arr) => (P.palm ? arr : [...arr].reverse());
  const palm = closed(PALM, 5); const parts = [];
  if (P.palm) parts.push({ poly: H.thumb.outline, f: H.thumb, sd: 9, thumb: 1 });
  for (const f of order(back)) parts.push({ poly: f.outline, f, sd: f.i });
  parts.push({ poly: palm, palm: 1, sd: 20 });
  for (const f of order(fore)) parts.push({ poly: f.outline, f, sd: f.i, fore: 1 });
  if (!P.palm) parts.push({ poly: H.thumb.outline, f: H.thumb, sd: 9, thumb: 1 });
  // 1) liseré doré autour de toute la silhouette (l'intérieur sera recouvert par les aplats) ; own : là où la main passe
  //    devant le corps du même personnage, pas de liseré lumineux, seulement le trait fin et sombre (dessiné plus bas)
  if (doRim) { ctx.save(); clipOut(ctx, o.own); xf(); for (const q of parts) stroke(ctx, [q.poly], { w: lw * 2.1, color: o.rim || INK, seed: seed + q.sd, double: false, halo: 1.4 }); ctx.restore(); ink.local = prevLocal; }
  if (!doBody) return;
  ctx.save(); xf();
  // 2) aplats de peau, ombres douces, traits intérieurs fins et plus sombres
  for (const q of parts) {
    const pp = fill(ctx, [q.poly], skin, 1, seed + q.sd, 0.5);
    if (q.palm) { ctx.save(); ctx.clip(pp); const g = ctx.createLinearGradient(0, -0.46, 0, 0.5); g.addColorStop(0, 'rgba(255,238,215,0.2)'); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(150,60,70,0.22)'); ctx.fillStyle = g; ctx.fillRect(-0.2, -0.6, 1.4, 1.3); ctx.restore(); }
    else { ctx.save(); ctx.clip(pp); const e = q.f.tip; const g = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], 0.16); g.addColorStop(0, 'rgba(238,140,130,0.35)'); g.addColorStop(1, 'rgba(238,140,130,0)'); ctx.fillStyle = g; ctx.fillRect(e[0] - 0.2, e[1] - 0.2, 0.4, 0.4); ctx.restore(); }
    stroke(ctx, [q.poly], { w: lw * 0.62, color: line, a: q.palm ? 0.35 : 0.7, seed: seed + q.sd, double: false, halo: 0 });
    if (q.palm && P.palm) stroke(ctx, 'M0.3 -0.12 Q0.48 0.06 0.44 0.28', { w: lw * 0.5, color: line, a: 0.35, seed: seed + 21, double: false, halo: 0 });
  }
  ctx.restore(); ink.local = prevLocal;
  if (o.light) { const tips = fingertips(x, y, ang, size, P, o.flip); ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const t of tips) { const r = size * 0.5; const gr = ctx.createRadialGradient(t[0], t[1], 0, t[0], t[1], r); gr.addColorStop(0, `hsla(${o.hue ?? 40},90%,75%,${0.35 * o.light})`); gr.addColorStop(1, 'hsla(40,90%,60%,0)'); ctx.fillStyle = gr; ctx.fillRect(t[0] - r, t[1] - r, r * 2, r * 2); } ctx.restore(); }
}
function nail(ctx, f, lw, line) { const e = f.tip, a = f.dir; const r = f.w0 * 0.3; const cx = e[0] - Math.cos(a) * r * 0.9, cy = e[1] - Math.sin(a) * r * 0.9; const nx = -Math.sin(a), ny = Math.cos(a);
  const d = [[cx - Math.cos(a) * r * 0.9 + nx * r * 0.75, cy - Math.sin(a) * r * 0.9 + ny * r * 0.75, cx + Math.cos(a) * r * 0.5 + nx * r * 0.7, cy + Math.sin(a) * r * 0.5 + ny * r * 0.7, cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75, cx + Math.cos(a) * r * 0.5 - nx * r * 0.7, cy + Math.sin(a) * r * 0.5 - ny * r * 0.7, cx - Math.cos(a) * r * 0.9 - nx * r * 0.75, cy - Math.sin(a) * r * 0.9 - ny * r * 0.75]];
  fill(ctx, d, 'rgba(255,232,220,0.5)', 1, 3, 0); stroke(ctx, d, { w: lw * 0.4, color: line, a: 0.45, double: false, halo: 0 }); }
function crease(ctx, f, i, lw, line) { const S = f.S; if (!S[i]) return; const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)]; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const nx = -Math.sin(ang), ny = Math.cos(ang); const r = f.w0 * 0.22; const c = S[i];
  stroke(ctx, [[c[0] + nx * r, c[1] + ny * r, c[0] + Math.cos(ang) * r * 0.35, c[1] + Math.sin(ang) * r * 0.35, c[0] - nx * r, c[1] - ny * r]], { w: lw * 0.42, color: line, a: 0.4, double: false, halo: 0 }); }

/** Bouts des doigts en coordonnées du monde (pour les filaments et les particules). */
export function fingertips(x, y, ang, size, pose = 'relax', flip = false) {
  const P = typeof pose === 'string' ? HAND_POSES[pose] : pose; const H = build(P); const c = Math.cos(ang), s = Math.sin(ang); const fy = flip ? -1 : 1;
  return [...H.fingers.map((f) => f.tip), H.thumb.tip].map(([px, py]) => [x + (px * c - py * fy * s) * size, y + (px * s + py * fy * c) * size]);
}

/** Restreint le dessin à l'extérieur des régions données (Path2D, ou { p, m } avec une DOMMatrix) : sert à ne tracer le
 *  liseré lumineux que sur la silhouette d'un personnage, jamais là où un de ses membres passe devant son propre corps. */
export function clipOut(ctx, own) {
  if (!own || !own.length || typeof Path2D === 'undefined' || !Path2D.prototype.addPath) return false;
  for (const r of own) { if (!r) continue; const R = new Path2D(); R.rect(-1e4, -1e4, 2e4, 2e4); if (r instanceof Path2D) R.addPath(r); else R.addPath(r.p, r.m); ctx.clip(R, 'evenodd'); }
  return true;
}
/** Couleur du trait intérieur (fin, sombre, jamais lumineux) : là où deux parties d'un même personnage se recouvrent. */
export const innerLine = (m = 1) => mix('#3e3654', '#6e4450', m);
/**
 * Contour « sous l'aplat » d'une partie de personnage, avant son remplissage : un trait fin et sombre partout (il
 * restera visible là où la partie passe devant le corps), puis le liseré doré seulement hors des régions own.
 * inner : polylignes du trait intérieur (par défaut les mêmes ; on y retire par ex. la racine d'une manche).
 */
export function rimUnder(ctx, polys, { own, inner, w = 1.8, seed = 0, halo = 1, m = 1, ia = 0.9 } = {}) {
  if (own && own.length) {
    const ip = inner === undefined ? polys : inner; if (ip && ip.length) stroke(ctx, ip, { w: Math.max(1.6, w * 1.25), color: innerLine(m), a: ia, seed, double: false, halo: 0 });
    ctx.save(); clipOut(ctx, own); stroke(ctx, polys, { w, seed, double: false, halo }); ctx.restore();
  } else stroke(ctx, polys, { w, seed, double: false, halo });
}

/** Le contour d'un poignet côtelé : x, y = bord de la manche, ang = direction de l'avant-bras ; w : largeur, len : longueur.
 *  Renvoie le polygone, ses deux bords (la silhouette), le bord côté main et la couture côté manche. */
export function cuffShape(x, y, ang, w, len) {
  const c = Math.cos(ang), s = Math.sin(ang); const nx = -s, ny = c; const P = (u, v) => [x + c * u + nx * v, y + s * u + ny * v];
  const A = [P(-len, -w * 0.52), P(-len * 0.1, -w * 0.5), P(len * 0.08, -w * 0.38)], F = P(len * 0.12, 0), B = [P(len * 0.08, w * 0.38), P(-len * 0.1, w * 0.5), P(-len, w * 0.52)];
  const flat = (a) => a.flat();
  return { poly: flat([...A, F, ...B, A[0]]), sides: [flat(A), flat(B)], front: flat([A[2], F, B[0]]), seam: flat([B[2], A[0]]), P };
}
/** Poignet de pull côtelé (la manche s'arrête là) : x, y = bord de la manche, ang = direction de l'avant-bras.
 *  Seuls ses deux bords (la silhouette du bras) gardent le liseré doré ; la couture avec la manche et le bord posé
 *  sur la main sont des traits fins et sombres, comme dessinés à la main. o.own : voir rimUnder. */
export function cuff(ctx, x, y, ang, w, len, color = '#2a2350', o = {}) {
  const K = cuffShape(x, y, ang, w, len); const m = o.m ?? 1;
  if (!o.noRim) rimUnder(ctx, K.sides, { own: o.own, w: 1.7, seed: 41, m });
  const KP = fill(ctx, [K.poly], color, 1, 41); if (o.tint) o.tint(ctx, KP);
  stroke(ctx, [K.front, K.seam], { w: 1.05, color: innerLine(m), a: 0.62, seed: 42, double: false, halo: 0 });
  const d = []; for (let i = 1; i < 6; i++) { const v = -w * 0.46 + (i / 6) * w * 0.92; const a = K.P(-len * 0.92, v), b = K.P(len * 0.02, v * 0.85); d.push([a[0], a[1], b[0], b[1]]); }
  stroke(ctx, d, { w: 0.9, a: 0.42, double: false, halo: 0 });
}

/** Traînée du bout des doigts : quand la main bouge, chaque doigt sème quelques poussières de lumière qui suivent
 *  doucement le geste (dorées au repos, arc-en-ciel quand `rainbow` monte). key identifie la main d'une frame à l'autre. */
const TRAILS = new Map();
export function fingerTrail(key, x, y, ang, size, pose, flip = false, { rainbow = 0, k = 1 } = {}) {
  if (!G.P || !G.dt) return; const tips = fingertips(x, y, ang, size, pose, flip); const prev = TRAILS.get(key); TRAILS.set(key, { tips, t: G.t });
  if (!prev || G.t - prev.t > 0.2) return;
  for (let i = 0; i < tips.length; i++) {
    const [px, py] = prev.tips[i], [tx, ty] = tips[i]; const vx = (tx - px) / G.dt, vy = (ty - py) / G.dt; const sp = Math.hypot(vx, vy);
    const p = clamp((sp - 25) / 420, 0, 1) * k * G.dt * 22; // ~0 au repos, quelques-unes par doigt et par seconde en mouvement
    if (Math.random() > p) continue;
    const u = Math.random(); const h = Math.random() < rainbow ? (G.t * 60 + i * 72) % 360 : [44, 36, 30, 346][(Math.random() * 4) | 0];
    G.P.add(lerp(px, tx, u), lerp(py, ty, u), vx * 0.12 + (Math.random() - 0.5) * 14, vy * 0.12 - 8 - Math.random() * 10, { h, life: 0.9 + Math.random() * 1.3, k: Math.random() < 0.25 ? 4 : 3, s: 1.2 + Math.random() * 1.8, drag: 1.6, grav: -6, tur: 10, a: 0.85 });
  }
}
