// Le personnage : une marionnette dessinée au trait, entièrement procédurale. Squelette minimal (bassin, buste, tête,
// mains et pieds en cinématique inverse), poses mélangées par angles, et une vie propre : respiration, clignements,
// petits changements de posture, mèche qui suit les mouvements de la tête. Sa « chaleur » intérieure (jamais affichée)
// ouvre peu à peu sa posture, son regard et son sourire.
import { stroke, fill, blob, grain, NIGHT, INK, BODY, ink } from './ink.js';
import { drawHand, cuff, cuffShape, rimUnder, innerLine, clipOut, mixPose, HAND_POSES, fingerTrail } from './hand.js';
import { moodK, pal } from './mood.js';
import { TAU, clamp, lerp, rand, noise2, easeInOut } from './util.js';
import { G, SAVE } from './engine.js';
import { smoothFacing, turnHop } from './turn.js';
import { GOM } from './sticker.js';

const L = { torso: 46, neck: 33, ua: 22, fa: 21, th: 27, sh: 25, r: 30 };
const PI = Math.PI;
export const POSES = {
  lie: { ta: PI + 0.16, na: -0.1, ht: 0, ha: [-34, 2], hb: [-12, 12], fa: [44, 12], fb: [50, 8], look: 0, legs: 0, arms: 0, kb: 1 },
  sitBed: { ta: -PI / 2 + 0.1, na: 0.06, ht: 0.04, ha: [28, -4], hb: [40, 0], fa: [50, 2], fb: [52, 6], look: 0.3, legs: 0, arms: 1 },
  sitEdge: { ta: -PI / 2 + 0.22, na: 0.2, ht: 0.06, ha: [-12, 0], hb: [22, 2], fa: [22, 38], fb: [32, 39], look: 0.25, legs: 1, arms: 1 },
  stand: { ta: -PI / 2 + 0.02, na: 0.08, ht: 0.02, ha: [-12, -2], hb: [16, 0], fa: [-4, 52], fb: [8, 52], look: 0.3, legs: 1, arms: 1 },
  hug: { ta: -PI / 2 + 0.3, na: 0.28, ht: 0.12, ha: [40, -28], hb: [46, -24], fa: [46, 8], fb: [55, 10], look: 0.45, legs: 1, arms: 1 },
  hold: { ta: -PI / 2 + 0.2, na: 0.42, ht: 0.18, ha: [42, -30], hb: [52, -27], fa: [46, 8], fb: [55, 10], look: 0.55, legs: 1, arms: 1 },
  table: { ta: -PI / 2 + 0.08, na: 0.1, ht: 0.04, ha: [40, -46], hb: [48, -44], fa: [30, 44], fb: [38, 46], look: 0.5, legs: 1, arms: 1 },
  jump: { ta: -PI / 2 + 0.04, na: -0.06, ht: -0.04, ha: [-30, -50], hb: [34, -52], fa: [-10, 36], fb: [14, 34], look: 0.45, legs: 1, arms: 1 },
  crouch: { ta: -PI / 2 + 0.32, na: 0.2, ht: 0.06, ha: [22, 4], hb: [30, 6], fa: [-8, 42], fb: [14, 42], look: 0.3, legs: 1, arms: 1 },
  throw: { ta: -PI / 2 - 0.1, na: -0.1, ht: -0.04, ha: [24, -8], hb: [-30, -56], fa: [-12, 52], fb: [14, 52], look: 0.5, legs: 1, arms: 1 },
  // lire assis par terre : dos presque droit, genoux un peu repliés, la lettre tenue à deux mains devant la poitrine,
  // la tête juste un peu baissée vers le papier (l'émotion passe par le regard, les épaules et la respiration)
  read: { ta: -PI / 2 + 0.1, na: 0.1, ht: -0.04, ha: [26, -40], hb: [50, -38], fa: [44, 0], fb: [58, 6], look: 0.4, legs: 1, arms: 1 },
  // dormir sur le côté : le corps à l'horizontale sous la couverture, le cou qui remonte doucement vers l'oreiller, la
  // tête posée (à peine penchée, la joue contre le tissu), le bras du dessus replié, la main en poing lâche près du menton
  lieSide: { ta: PI + 0.16, na: 0.41, ht: 0.59, eb: -1, ha: [-14, 12], hb: [-53, 0], fa: [44, 10], fb: [50, 6], look: 0, legs: 0, arms: 1, kb: 1 },
  // se redresser : appui sur le coude, puis à demi assis (la tête se redresse avant le buste)
  prop: { ta: PI + 0.72, na: 0.16, ht: 0.52, eb: -1, ha: [-38, 6], hb: [-30, 10], fa: [44, 10], fb: [50, 6], look: 0.1, legs: 0, arms: 1, kb: 1 },
  lean: { ta: PI + 1.15, na: 0.12, ht: 0.22, eb: 0, ha: [10, 8], hb: [-12, 12], fa: [48, 6], fb: [52, 6], look: 0.2, legs: 0, arms: 1, kb: 1 },
  /* assis par terre, jambes allongées devant lui (l'une un peu plus repliée), les mains posées sur les cuisses : il lit ce qu'il tient */
  floorRead: { ta: -PI / 2 + 0.14, na: 0.3, ht: 0.22, ha: [35, -30], hb: [43, -17], fa: [44, 0], fb: [58, 6], look: 0.4, legs: 1, arms: 1 },
  /* allongé sur le dos à regarder le ciel (voir lieJoints dans scenes6.js : mains derrière la nuque, une jambe pliée) */
  lieBack: { ta: PI + 0.12, na: 0.15, ht: 0.2, eb: 1, ea: -1, ha: [-66, 4], hb: [-72, -26], fa: [55, 12], fb: [24, 12], look: 0.1, legs: 1, arms: 1, kb: -1 },
  sip: { ta: -PI / 2 + 0.02, na: 0.2, ht: 0.12, ha: [26, -62], hb: [34, -60], fa: [30, 44], fb: [38, 46], look: 0.55, legs: 1, arms: 1 },
};
const KEYS = ['ta', 'na', 'ht', 'look', 'legs', 'arms', 'kb', 'eb', 'ea']; const PTS = ['ha', 'hb', 'fa', 'fb'];
const angLerp = (a, b, t) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * t; };
const lerpK = (k, a, b, t) => (k === 'ta' ? angLerp(a, b, t) : lerp(a, b, t));
const clone = (p) => ({ kb: -1, eb: 1, ea: 1, ...p, ha: [...p.ha], hb: [...p.hb], fa: [...p.fa], fb: [...p.fb] });

/** Articulation à deux segments : renvoie le coude (ou le genou). */
function ik(rx, ry, tx, ty, a, b, bend) {
  const dx = tx - rx, dy = ty - ry; const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.5, a + b - 0.5); const th = Math.atan2(dy, dx);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)); return [rx + Math.cos(th + bend * al) * a, ry + Math.sin(th + bend * al) * a];
}
/** Spline passant par les articulations, échantillonnée. */
function spline(P, n = 8) {
  const out = []; const m = P.length;
  for (let s = 0; s < m - 1; s++) { const p0 = P[Math.max(0, s - 1)], p1 = P[s], p2 = P[s + 1], p3 = P[Math.min(m - 1, s + 2)];
    for (let k = s ? 1 : 0; k <= n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
  return out;
}
// Couleurs du personnage (pull indigo prune, pantalon nuit, chaussettes gris chaud, cheveux brun prune).
export const LOOK = { sweater: '#2a2450', sweaterDark: '#221d43', pants: '#1c1a3c', sock: '#7a6a6c', hair: '#2e2033', hairHi: '#7d5c62', line: '#a8604f', eye: '#2b1b24', lip: '#b85d5d' };

/** Géométrie d'un tube le long des articulations (sans dessin) : bords gauche/droit, bout arrondi, contour complet. */
function tubeGeo(joints, w0, w1, o = {}) {
  const S = spline(joints); const n = S.length; const Lft = [], Rgt = [];
  for (let i = 0; i < n; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const u = i / (n - 1); const w = (lerp(w0, w1, u) * (1 + (o.bag || 0) * Math.sin(u * PI))) / 2;
    Lft.push(S[i][0] + nx * w, S[i][1] + ny * w); Rgt.push(S[i][0] - nx * w, S[i][1] - ny * w); }
  const e = S[n - 1], p = S[n - 2]; const ang = Math.atan2(e[1] - p[1], e[0] - p[0]); const cap = []; const capK = o.flat ? 0.25 : 1; for (let k = 0; k <= 6; k++) { const a = ang + PI / 2 - (k / 6) * PI; cap.push(e[0] + Math.cos(ang) * Math.cos(a - ang) * w1 / 2 * capK + Math.cos(a) * 0, e[1] + Math.sin(ang) * Math.cos(a - ang) * w1 / 2 * capK); cap[cap.length - 2] += -Math.sin(ang) * Math.sin(a - ang) * w1 / 2; cap[cap.length - 1] += Math.cos(ang) * Math.sin(a - ang) * w1 / 2; }
  const rev = (from = 0) => { const r = []; for (let i = Rgt.length - 2; i >= from * 2; i -= 2) r.push(Rgt[i], Rgt[i + 1]); return r; };
  /** Le contour sans sa racine (les premiers u0 de la longueur) : pour le trait intérieur, qui s'efface vers l'épaule. */
  const from = (u0) => { const i0 = Math.round(clamp(u0, 0, 0.9) * (n - 1)); return [...Lft.slice(i0 * 2), ...cap, ...rev(i0)]; };
  return { S, n, outline: [...Lft, ...cap, ...rev()], from, end: e, ang };
}
/** Membre en tube (manche, jambe de pantalon, queue) : aplat grainé et contour de craie. o.own : régions du même
 *  personnage derrière ce membre (le liseré n'y est pas lumineux, voir rimUnder) ; le contour passe alors sous l'aplat
 *  et ne remonte pas jusqu'à la racine (o.root : part de la longueur où le trait intérieur s'efface). */
export function tube(ctx, joints, w0, w1, seed = 0, o = {}) {
  const T = tubeGeo(joints, w0, w1, o); let P;
  if (o.own) { rimUnder(ctx, [T.outline], { own: o.own, inner: [T.from(o.root ?? 0.3)], w: o.w ?? 1.8, seed, m: o.m ?? 1 }); P = fill(ctx, [T.outline], o.color || BODY, 1, seed); }
  else { P = fill(ctx, [T.outline], o.color || BODY, 1, seed); stroke(ctx, [T.outline], { w: o.w ?? 1.8, seed, double: false, a: o.a ?? 1 }); }
  if (o.folds) folds(ctx, T, w0, w1, seed);
  return { end: T.end, ang: T.ang, path: P };
}
function folds(ctx, T, w0, w1, seed) { const S = T.S, n = T.n; const d = []; for (const u of [0.3, 0.55, 0.78]) { const i = Math.round(u * (n - 1)); const c = S[i], q = S[Math.min(n - 1, i + 2)]; const ta = Math.atan2(q[1] - c[1], q[0] - c[0]); const w = lerp(w0, w1, u) * 0.32; d.push([c[0] - Math.sin(ta) * w, c[1] + Math.cos(ta) * w, c[0] + Math.cos(ta) * w * 0.8, c[1] + Math.sin(ta) * w * 0.8]); } stroke(ctx, d, { w: 0.9, a: 0.35, double: false, halo: 0, seed: seed + 5 }); }
/** Modelé d'une manche : un peu de lumière sur un bord, d'ombre sur l'autre (un volume, sans trait). */
function sleeveShade(ctx, P, a, b, w) {
  ctx.save(); ctx.clip(P); const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; const nx = -dy / l, ny = dx / l; const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const g = ctx.createLinearGradient(mx + nx * w * 0.6, my + ny * w * 0.6, mx - nx * w * 0.6, my - ny * w * 0.6); g.addColorStop(0, 'rgba(255,236,250,0.1)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(12,6,32,0.22)');
  ctx.fillStyle = g; ctx.fillRect(Math.min(a[0], b[0]) - w * 2, Math.min(a[1], b[1]) - w * 2, Math.abs(dx) + w * 4, Math.abs(dy) + w * 4); ctx.restore();
}
/**
 * Un bras dessiné d'un seul trait : manche (épaule → coude → poignet), poignet côtelé et main. Tous les liserés passent
 * d'abord, sous les aplats : il n'y a donc jamais de trait lumineux entre la manche et la main, au poignet, ni au coude
 * (bras replié). Avec o.own (les régions du même personnage derrière ce bras : buste, tête, jambes), le liseré doré ne
 * reste que sur la silhouette ; devant le corps, la manche n'a qu'un trait fin et sombre, qui s'efface vers l'épaule :
 * le bras sort du buste au lieu d'y être collé.
 * o : pts (épaule, coude, poignet), w0, w1, split, sleeve, cuffC, skin, line, tint(ctx, path), mood, seed, pose, hand
 * (taille), flip, light, hue, sq, trail, handAt, handAng, cuffAt, cuffW, cuffL.
 */
export function limb(ctx, o) {
  const { pts, w0 = 14, w1 = 12, split = false, seed = 0, pose = 'relax', hand = 10, flip = false, light = 0, hue, sq = 1, trail, own, tint } = o;
  const m = moodK(o.mood); const C = pal(m); const col = o.sleeve || C.hood, cc = o.cuffC || C.hoodDk;
  const segs = split && pts.length === 3 ? [tubeGeo([pts[0], pts[1]], w0, (w0 + w1) / 2, {}), tubeGeo([pts[1], pts[2]], (w0 + w1) / 2, w1, { flat: true })] : [tubeGeo(pts, w0, w1, { bag: 0.12, flat: true })];
  const last = segs[segs.length - 1]; const ang = last.ang;
  const cx = o.cuffAt ? o.cuffAt[0] : last.end[0] + Math.cos(ang) * w1 * 0.06, cy = o.cuffAt ? o.cuffAt[1] : last.end[1] + Math.sin(ang) * w1 * 0.06;
  const cw = o.cuffW ?? w1 * 1.08, cl = o.cuffL ?? w1 * 0.55; const K = cuffShape(cx, cy, ang, cw, cl);
  const ha = o.handAng ?? ang; const hx = o.handAt ? o.handAt[0] : cx - Math.cos(ha) * hand * 0.12, hy = o.handAt ? o.handAt[1] : cy - Math.sin(ha) * hand * 0.12;
  // 1) les liserés (sous les aplats) : manche (sans sa racine pour le trait intérieur), bords du poignet, main
  rimUnder(ctx, segs.map((g) => g.outline), { own, inner: segs.map((g, i) => g.from(i === 0 ? 0.32 : 0.2)), seed, m });
  rimUnder(ctx, K.sides, { own, seed: seed + 41, w: 1.7, m });
  drawHand(ctx, hx, hy, ha, hand, pose, { flip, seed: seed + 3, light, hue, sq, mood: o.mood, skin: o.skin, line: o.line, layer: 'rim', own });
  // 2) les aplats : la manche (et son modelé), la main, le poignet par-dessus
  const paths = segs.map((g, i) => { const P = fill(ctx, [g.outline], col, 1, seed + i); sleeveShade(ctx, P, g.S[0], g.end, i ? w1 : w0); if (tint) tint(ctx, P); return P; });
  if (split) stroke(ctx, [segs[1].from(0.12)], { w: 1.1, color: innerLine(m), a: 0.5, seed: seed + 7, double: false, halo: 0 }); // l'avant-bras devant le haut du bras : un trait fin, pas un liseré
  else folds(ctx, segs[0], w0, w1, seed);
  drawHand(ctx, hx, hy, ha, hand, pose, { flip, seed: seed + 3, light, hue, sq, mood: o.mood, skin: o.skin, line: o.line, layer: 'body' });
  cuff(ctx, cx, cy, ang, cw, cl, cc, { noRim: true, m, tint });
  if (trail) fingerTrail(trail.key, hx, hy, ha, hand, pose, flip, trail);
  return { x: cx, y: cy, ang, paths };
}
/**
 * Bras complet : manche de pull (épaule → coude → poignet), poignet côtelé et main. Utilisé par le personnage et
 * par les gros plans (verser, recueillir la pluie, caresser). Renvoie la position et l'angle du poignet.
 * own, sleeve, cuffC, skin, line, tint : voir limb().
 */
export function arm(ctx, joints, { w0 = 14, w1 = 12, pose = 'relax', hand = 10, bend = 0, flip = false, seed = 0, light = 0, hue, cuffK = 1, trail, sq = 1, mood, split = false, own, sleeve, cuffC, skin, line, tint } = {}) {
  const T = tubeGeo(split && joints.length === 3 ? [joints[1], joints[2]] : joints, w0, w1, { flat: true }); const ang = T.ang + bend; const wx = T.end[0] + Math.cos(T.ang) * w1 * 0.06, wy = T.end[1] + Math.sin(T.ang) * w1 * 0.06;
  const r = limb(ctx, { pts: joints, w0, w1, split, seed, pose, hand, flip, light, hue, sq, trail, mood, own, sleeve, cuffC, skin, line, tint, cuffAt: [wx, wy], cuffL: w1 * 0.55 * cuffK, handAng: ang, handAt: [wx - Math.cos(ang) * hand * 0.12, wy - Math.sin(ang) * hand * 0.12] });
  return { x: wx, y: wy, ang, paths: r.paths };
}

/**
 * Tête de la petite créature : un mochi rond, deux petits yeux ovales, une bouche minuscule, des joues roses, et deux
 * feuilles sur le dessus qui disent tout de son humeur (tombantes et ternes au début, dressées et corail quand elle
 * revit). o : look, open, smile, worry, blush, mouth, tear, mood, perk (redressement de joie), tuft (inertie), seed.
 */
export function drawHead(ctx, x, y, rot, o = {}) {
  const { gaze = 0, look = 0, open = 1, smile = 0, worry = 0, blush = 0, tuft = [0, 0], mouth = 0, tear = 0, seed = 3, perk = 0, breath = 0, bud = 0, leafBreath = 0.3, leafLean = 0 } = o; const m = moodK(o.mood); const C = pal(m); const t = G.t;
  const R = 30, RY = 27.5; ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  const lk = clamp(look, -1, 1); const fx = lk * 8;
  // visage : rond, un peu plus large que haut, le bas légèrement aplati (comme un mochi posé)
  const face = []; for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU; const cx = Math.cos(a), cy = Math.sin(a); const rr = 1 + 0.025 * Math.sin(a * 3 + seed) - (cy > 0 ? 0.06 * cy * cy : 0); face.push(cx * R * rr * (1 + breath * 0.01), cy * RY * rr * (1 - breath * 0.01)); }
  face.push(face[0], face[1]);
  stroke(ctx, [face], { w: 3.6, seed, double: false, halo: 1.4 });
  const fp = fill(ctx, [face], C.skin, 1, seed, 0.45);
  ctx.save(); ctx.clip(fp); const g = ctx.createRadialGradient(-8 + fx * 0.5, -12, 2, 0, 2, R * 1.25); g.addColorStop(0, 'rgba(255,246,232,0.3)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,50,90,0.32)'); ctx.fillStyle = g; ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8); ctx.restore();
  // joues
  const bl = 0.3 + clamp(blush, 0, 1) * 0.7; for (const [bx2, by2] of [[-14 + fx * 1.1, 9.5], [14 + fx * 0.9, 9.5]]) { const gr = ctx.createRadialGradient(bx2, by2, 0, bx2, by2, 6.5); gr.addColorStop(0, C.blush.replace('rgb', 'rgba').replace(')', `,${0.55 * bl})`)); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.save(); ctx.translate(bx2, by2); ctx.scale(1, 0.62); ctx.translate(-bx2, -by2); ctx.fillRect(bx2 - 7, by2 - 7, 14, 14); ctx.restore(); }
  // yeux : deux petits ovales ; fermés en arc (doux, ou heureux)
  const ey = 2.5; const gdx = gaze ? -Math.sin(rot) * gaze * 1.9 : 0, gdy = gaze ? -Math.cos(rot) * gaze * 1.9 : 0; /* gaze : regard tourné vers le haut de l'écran, quelle que soit l'inclinaison de la tête */
  for (const [i, ex] of [[0, -9 + fx * 1.15], [1, 9 + fx * 0.9]]) {
    const sc = (i === 0 ? 1 - Math.max(0, lk) * 0.18 : 1 - Math.max(0, -lk) * 0.18);
    if (open < 0.25) { const happy = smile > 0.25; stroke(ctx, happy ? `M${N(ex - 3.4 * sc)} ${ey + 1.4} Q${N(ex)} ${ey - 2.4} ${N(ex + 3.4 * sc)} ${ey + 1.4}` : `M${N(ex - 3.4 * sc)} ${ey} Q${N(ex)} ${ey + 2.6} ${N(ex + 3.4 * sc)} ${ey}`, { w: 1.6, color: '#2b1b2e', double: false, halo: 0 }); }
    else { const h = 4 * open; ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex + lk * 0.6 + gdx, ey + gdy, 2.7 * sc, h, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,248,236,0.95)'; ctx.beginPath(); ctx.arc(ex + lk * 0.6 + 0.9 + gdx, ey - h * 0.4 + gdy, 0.95, 0, TAU); ctx.fill(); }
    if (worry > 0.2) { const inner = ex < fx ? 1 : -1; stroke(ctx, `M${N(ex - 3 * inner)} ${N(ey - 7.5)} Q${N(ex)} ${N(ey - 8.5 - worry)} ${N(ex + 2.6 * inner)} ${N(ey - 9.5 - worry * 2.2)}`, { w: 1.1, color: '#3b2a3e', a: 0.55 * worry, double: false, halo: 0 }); }
  }
  if (tear > 0.02) { const tx2 = 9 + fx * 0.9 + 2, ty2 = ey + 5 + tear * 7; ctx.fillStyle = `rgba(190,225,255,${0.85 * Math.min(1, tear * 3)})`; ctx.beginPath(); ctx.moveTo(tx2, ty2 - 3.2); ctx.quadraticCurveTo(tx2 + 2, ty2, tx2, ty2 + 1.6); ctx.quadraticCurveTo(tx2 - 2, ty2, tx2, ty2 - 3.2); ctx.fill(); }
  // bouche minuscule : un trait qui sourit ou s'affaisse, un petit « o » (soupir, bâillement)
  const mx = fx * 1.05, my = 12.5;
  if (mouth > 0.12) { ctx.fillStyle = '#5a2a3a'; ctx.beginPath(); ctx.ellipse(mx, my + mouth * 1.5, 1.4 + mouth * 2.6, 1 + mouth * 4.2, 0, 0, TAU); ctx.fill(); }
  else { const w = 3.2 + Math.max(0, smile) * 2.2, c = smile * 2.2; stroke(ctx, `M${N(mx - w / 2)} ${N(my - c * 0.35)} Q${N(mx)} ${N(my + c * 1.5)} ${N(mx + w / 2)} ${N(my - c * 0.35)}`, { w: 1.3, color: '#5a2a3a', double: false, halo: 0 }); }
  // feuilles (posées sur le dessus, elles retombent sur le front quand ça ne va pas) : écart et courbure selon l'humeur, petit ressort qui suit les mouvements de tête
  const up = clamp(0.18 + m * 0.75 + perk * 0.6, 0, 1.2); const by = -RY + 3, bx = lk * 4;
  stroke(ctx, `M${N(bx)} ${N(by + 4)} Q${N(bx + 1 + tuft[0] * 0.2)} ${N(by - 2)} ${N(bx + tuft[0] * 0.3)} ${N(by - 5)}`, { w: 2.6, color: INK, double: false, halo: 0.8 });
  stroke(ctx, `M${N(bx)} ${N(by + 4)} Q${N(bx + 1 + tuft[0] * 0.2)} ${N(by - 2)} ${N(bx + tuft[0] * 0.3)} ${N(by - 5)}`, { w: 1.4, color: C.leaf, double: false, halo: 0 });
  for (const sd of [-1, 1]) {
    // à l'inspiration, les deux feuilles se soulèvent et se rapprochent un peu ; elles se reposent à l'expiration
    const spread = lerp(1.5, 0.48, Math.min(1, up)) + Math.sin(t * 1.3 + sd) * 0.05 * (0.4 + up) * (1 - leafBreath * 0.6) - breath * 0.07 * leafBreath - tuft[0] * 0.03 * sd + perk * 0.15 * Math.sin(t * 6 + sd);
    const len = lerp(22, 26, Math.min(1, up)) * (1 + perk * 0.08); const a = -PI / 2 + sd * spread + leafLean * (1 + 0.25 * sd); const ox = bx + tuft[0] * 0.3, oy = by - 5; /* leafLean : les feuilles traînent derrière un mouvement (danse) */
    const dn = 1 - Math.min(1, up); const tx = ox + Math.cos(a) * len * (1 - dn * 0.15), ty = oy + Math.sin(a) * len + dn * 11 - breath * 1.6 * leafBreath; const nx = -Math.sin(a), ny = Math.cos(a); const w = 9 * (0.85 + 0.15 * up);
    const mx = (ox + tx) / 2, my = (oy + ty) / 2 - dn * 2; const sag = 0;
    const leaf = [[ox, oy], ...qpts(ox, oy, mx + nx * w + sag, my + ny * w, tx, ty, 7).slice(1), ...qpts(tx, ty, mx - nx * w + sag, my - ny * w, ox, oy, 7).slice(1)].flat();
    stroke(ctx, [leaf], { w: 3.2, seed: seed + 30 + sd, double: false, halo: 1.2 }); fill(ctx, [leaf], C.leaf, 1, seed + 30 + sd, 0.45);
    stroke(ctx, `M${N(ox)} ${N(oy)} Q${N(mx + sag * 0.6)} ${N(my)} ${N(lerp(ox, tx, 0.85))} ${N(lerp(oy, ty, 0.85))}`, { w: 1, color: C.leafHi, a: 0.85, double: false, halo: 0 });
  }
  // une petite fleur qui a poussé entre ses feuilles, au fil des bons moments (bourgeon, puis fleur ouverte)
  if (bud > 0.02) { const ox = bx + tuft[0] * 0.3, oy = by - 5; const sw = Math.sin(t * 1.1) * 0.08 + tuft[0] * 0.02; const L2 = 8 + bud * 9; const fx = ox + Math.sin(sw) * L2, fy = oy - Math.cos(sw) * L2;
    stroke(ctx, `M${N(ox)} ${N(oy)} Q${N(ox + 2)} ${N(oy - L2 * 0.5)} ${N(fx)} ${N(fy)}`, { w: 1.4, color: '#8fcf8a', double: false, halo: 0.5 });
    const open = clamp((bud - 0.45) / 0.55, 0, 1); const pr = 2.4 + open * 2.8;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + t * 0.15; const d = open * 3.2; ctx.fillStyle = `hsla(${340 + i * 6},80%,${78 - open * 6}%,0.95)`; ctx.beginPath(); ctx.ellipse(fx + Math.cos(a) * d, fy + Math.sin(a) * d, pr * (0.55 + open * 0.45), pr * 0.6, a, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#ffe3a0'; ctx.beginPath(); ctx.arc(fx, fy, 1.2 + open * 0.9, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function qpts(x0, y0, cx, cy, x1, y1, n) { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push([v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1]); } return o; }
function closedSpline(flat, n = 4) { const P = []; for (let i = 0; i < flat.length; i += 2) P.push([flat[i], flat[i + 1]]); const out = []; const m = P.length;
  for (let s = 0; s < m; s++) { const p0 = P[(s - 1 + m) % m], p1 = P[s], p2 = P[(s + 1) % m], p3 = P[(s + 2) % m]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } }
  out.push(out[0], out[1]); return out; }
const N = (v) => +v.toFixed(1);

export class Hero {
  constructor(o = {}) {
    const { pose: p0, ...rest } = o; Object.assign(this, { x: 200, y: 600, s: 1.3, flip: 1 }, rest); this.poseName = p0 || 'hug'; smoothFacing(this, 'flip'); // « pose » est aussi une méthode : on ne l'écrase pas ; flip : demi-tour animé (turn.js)
    this.cur = clone(POSES[o.pose || 'hug']); this.from = null; this.to = null; this.t0 = 0; this.dur = 1;
    this.ph = rand(TAU); this.rate = 1; this.amp = 1; this.blink = 0; this.nextBlink = rand(1.5, 3.5); this.close = 0; this.closeT = 0;
    this.smileX = 0; this.worryX = 0; this.blushX = 0; this.mouth = 0; this.hunchK = 1; this.reach = { a: null, b: null }; this.rw = { a: 0, b: 0 };
    this.hpT = { a: 'relax', b: 'relax' }; this.hp = { a: HAND_POSES.relax, b: HAND_POSES.relax }; this.shift = 0; this.shiftT = 0; this.nextShift = rand(4, 8); this.tuft = [0, 0]; this.tv = [0, 0]; this.prevHd = null; this.sighT = -9; this.J = null; this.lookX = 0;
    this.update(0);
  }
  pose(name, dur = 1.2) { this.from = clone(this.cur); this.to = clone(POSES[name]); this.t0 = G.t; this.dur = dur; this.poseName = name; }
  sigh() { this.sighT = G.t; }
  /** Pose intermédiaire pilotée directement (le joueur tire le personnage d'une pose à l'autre). */
  blend(a, b, m) { const A = clone(POSES[a]), B = clone(POSES[b]); this.to = null; for (const k of KEYS) this.cur[k] = lerpK(k, A[k], B[k], m); for (const k of PTS) for (let i = 0; i < 2; i++) this.cur[k][i] = lerp(A[k][i], B[k][i], m); }
  /** Une main va saisir un point du monde (w : 0 = pose normale, 1 = la main y est). */
  grab(hand, x, y, w = 1) { this.reach[hand] = x === null ? null : { x, y, w }; }
  toLocal(wx, wy) { return [(wx - this.x) / (this.s * this.flip), (wy - this.y) / this.s]; }
  toWorld(p) { return { x: this.x + p[0] * this.s * this.flip, y: this.y + p[1] * this.s }; }
  update(dt) {
    if (this.to) { const m = easeInOut((G.t - this.t0) / this.dur); for (const k of KEYS) this.cur[k] = lerpK(k, this.from[k], this.to[k], m); for (const k of PTS) for (let i = 0; i < 2; i++) this.cur[k][i] = lerp(this.from[k][i], this.to[k][i], m); if (m >= 1) this.to = null; }
    const p = this.cur; const w = G.warm;
    this.ph += (dt * TAU) / (4.2 / this.rate); const b = Math.sin(this.ph) * this.amp;
    // clignements
    this.nextBlink -= dt; if (this.nextBlink <= 0) { this.blink = 1; this.nextBlink = rand(2.2, 5.5) * (Math.random() < 0.15 ? 0.15 : 1); }
    this.blink = Math.max(0, this.blink - dt * 7);
    this.close = lerp(this.close, this.closeT, 1 - Math.exp(-dt * 3)); this.perk = lerp(this.perk || 0, this.perkT || 0, 1 - Math.exp(-dt * 2.5));
    // petits changements de posture
    this.nextShift -= dt; if (this.nextShift <= 0) { this.shiftT = rand(-1, 1); this.nextShift = rand(5, 9); }
    this.shift = lerp(this.shift, this.shiftT, 1 - Math.exp(-dt * 1.2));
    // Vie propre : quand la scène attend un geste du joueur et qu'il ne se passe rien depuis quelques secondes, il ne
    // reste pas figé : il jette un regard ailleurs, baisse un peu la tête, soupire (jamais pendant qu'il dort ou marche).
    const waiting = !!G.scene?.hint && (G.idle || 0) > 4 && this.close < 0.5 && (this.idleLife ?? 1) > 0 && !(this.gait > 0.1) && dt > 0;
    if (waiting) { this.idleN = (this.idleN ?? rand(0.5, 2.5)) - dt;
      if (this.idleN <= 0) { this.idleN = rand(3.5, 6.5); const r = Math.random();
        if (r < 0.45) { this.glanceT = rand(0.35, 0.7) * (Math.random() < 0.5 ? -1 : 1); this.glanceEnd = G.t + rand(1.2, 2.2); }
        else if (r < 0.78) { this.nodT = rand(0.1, 0.2); this.nodEnd = G.t + rand(1.8, 2.8); if (G.warm < 0.5) this.sigh(); }
        else { this.sigh(); this.blink = 1; } } }
    else this.idleN = undefined;
    if (!waiting || G.t > (this.glanceEnd || 0)) this.glanceT = 0; if (!waiting || G.t > (this.nodEnd || 0)) this.nodT = 0;
    this.glance = lerp(this.glance || 0, this.glanceT || 0, 1 - Math.exp(-dt * 3.5)); this.nod = lerp(this.nod || 0, this.nodT || 0, 1 - Math.exp(-dt * 2.5)); this.tiltS = lerp(this.tiltS || 0, this.tilt || 0, 1 - Math.exp(-dt * 2.2)); /* tilt : la tête s'incline de côté (vers un téléphone, une épaule…), en radians */
    const sg = clamp((G.t - this.sighT) / 2.2, 0, 1); const sighK = sg > 0 && sg < 1 ? Math.sin(sg * PI) : 0;
    const hunch = (1 - w) * this.hunchK;
    const ta = p.ta + hunch * 0.1 + b * 0.012 + this.shift * 0.025 + sighK * 0.06; const na = p.na + hunch * 0.16 + this.shift * 0.04 + sighK * 0.12 + noise2(G.t * 0.21, 3) * 0.05 + this.nod + (this.tiltS || 0) * 0.5;
    const ux = Math.cos(ta), uy = Math.sin(ta), nx = -uy, ny = ux;
    const pel = [0, 0]; const ch = [ux * (L.torso + b * 1.2 - sighK * 2), uy * (L.torso + b * 1.2 - sighK * 2)];
    const hd = [ch[0] + Math.cos(ta + na) * L.neck, ch[1] + Math.sin(ta + na) * L.neck + b * 0.4];
    const rot = ta + na + PI / 2 + p.ht + hunch * 0.06 + noise2(G.t * 0.17, 7) * 0.04 + (this.tiltS || 0);
    const shA = [ch[0] - ux * 9 - nx * 11, ch[1] - uy * 9 - ny * 11], shB = [ch[0] - ux * 9 + nx * 10, ch[1] - uy * 9 + ny * 10];
    if (this.shrug) { const [ra, rb] = this.shrug; shA[0] += ux * ra; shA[1] += uy * ra; shB[0] += ux * rb; shB[1] += uy * rb; } // épaules haussées (danse)
    const gait = this.gait || 0; const gp = this.gph || 0; const sw = Math.sin(gp) * 17 * gait;
    // en marchant, les bras se détachent du corps et se balancent à l'opposé des jambes (les mains ne restent pas jointes devant)
    const hand = (k, sh) => { const side = k === 'ha' ? -1 : 1; const rest = [p[k][0] + (side * 4 - p[k][0]) * 0.75 * gait, p[k][1] + (8 - p[k][1]) * 0.6 * gait]; let t = [rest[0] + b * 0.6 + (k === 'ha' ? -sw : sw), rest[1] - b * 0.8 - Math.abs(sw) * 0.3]; const R = this.reach[k === 'ha' ? 'a' : 'b']; const key = k === 'ha' ? 'a' : 'b';
      this.rw[key] = lerp(this.rw[key], R ? R.w : 0, 1 - Math.exp(-dt * 6)); if (R || this.rw[key] > 0.01) { const tl = R ? this.toLocal(R.x, R.y) : t; this._last = tl; t = [lerp(t[0], tl[0], this.rw[key]), lerp(t[1], tl[1], this.rw[key])]; }
      return [t, ik(sh[0], sh[1], t[0], t[1], L.ua, L.fa, k === 'hb' ? (p.eb ?? 1) : (p.ea ?? 1))]; }; // eb / ea : sens du coude (du bras du dessus / du dessous ; −1 = vers le bas)
    const [hA, eA] = hand('ha', shA), [hB, eB] = hand('hb', shB);
    /* de profil, en marchant, les deux hanches sont presque au même endroit : les jambes passent l'une devant l'autre sans se croiser en X */
    const hsep = lerp(8, 2.5, Math.min(1, (this.gait || 0) * 1.5)); const hipA = [-nx * hsep + ux * 4, -ny * hsep + uy * 4], hipB = [nx * hsep + ux * 4, ny * hsep + uy * 4];
    // la marche : un pied se lève et passe devant pendant que l'autre pousse ; le corps monte un peu à chaque pas
    const light = clamp((SAVE.gom.length - 3) / 8, 0, 1) * (this.noTraces ? 0 : 1); const bob = -Math.abs(Math.cos(gp)) * (2.4 + light * 1.6) * gait; this.bob = bob;
    // autour de lui, quelques pétales et touches de couleur qui flottent (de plus en plus, à mesure que les bons moments s'accumulent)
    if (light > 0 && dt > 0 && !this.noAura && Math.random() < dt * 0.5 * light) { const hp = this.toWorld(this.J?.hd || [0, -80]); const g = SAVE.gom[(Math.random() * SAVE.gom.length) | 0]; G.P.add(hp.x + rand(-40, 40) * this.s, hp.y + rand(-10, 50) * this.s, rand(-6, 6), rand(-10, -3), { h: GOM[g.id]?.h ?? 44, life: rand(2.5, 4), k: 3, s: rand(1.2, 2.2), drag: 0.6, grav: -2, tur: 6, a: 0.5 }); } const stride = 15 * gait;
    /* le pas : le pied posé recule à plat, puis le talon se soulève (appui sur la pointe), le pied passe devant en l'air et se repose par le talon.
       sa, sb : où en est chaque pied (+1 devant, −1 derrière) ; pitch : inclinaison de la chaussure (pointe relevée devant, talon levé derrière). */
    const gk = Math.min(1, gait * 1.5); const sa = Math.sin(gp), sb = -sa, ca = Math.cos(gp), cb = -ca; const mid = (p.fa[0] + p.fb[0]) / 2;
    const pitchOf = (sn) => (sn > 0 ? -0.26 * sn * sn * sn : 0.55 * sn * sn) * gk; const hl = this.heel; /* heel : talons levés pilotés par une scène (danse) */ const pa = pitchOf(sa) + (hl ? hl[0] : 0), pb = pitchOf(sb) + (hl ? hl[1] : 0);
    const fa = [lerp(p.fa[0], mid - 1.5, gk) + sa * stride, p.fa[1] - Math.max(0, ca) * 10 * gait - Math.max(0, Math.sin(pa)) * 9 - bob], fb = [lerp(p.fb[0], mid + 1.5, gk) + sb * stride, p.fb[1] - Math.max(0, cb) * 10 * gait - Math.max(0, Math.sin(pb)) * 9 - bob];
    const kb = p.kb ?? -1; const kA = ik(hipA[0], hipA[1], fa[0], fa[1], L.th, L.sh, kb), kB = ik(hipB[0], hipB[1], fb[0], fb[1], L.th, L.sh, kb);
    // mèche : un petit ressort qui traîne derrière les mouvements de la tête
    const hw = this.toWorld(hd); if (this.prevHd && dt > 0) { const vx = (hw.x - this.prevHd.x) / dt, vy = (hw.y - this.prevHd.y) / dt;
      for (let i = 0; i < 2; i++) { const target = -(i ? vy : vx) * 0.05; this.tv[i] += ((target - this.tuft[i]) * 90 - this.tv[i] * 7) * dt; this.tuft[i] = clamp(this.tuft[i] + this.tv[i] * dt, -7, 7); } }
    this.prevHd = hw;
    if (this.jig && dt > 0) { /* ressort amorti sur le mouvement vertical et latéral du buste */ const m = this.mk || (this.mk = [0, 0, 0, 0]); const vy = this._py == null ? 0 : (hw.y - this._py) / dt, vx = this._px == null ? 0 : (hw.x - this._px) / dt; this._py = hw.y; this._px = hw.x;
      for (const [a, v, tg] of [[0, 1, clamp(vy * 0.03, -2.6, 2.6)], [2, 3, clamp(vx * 0.03, -2, 2)]]) { m[v] += ((tg - m[a]) * 150 - m[v] * 9) * dt; m[a] = clamp(m[a] + m[v] * dt, -3.2, 3.2); } }
    this.J = { fa, fb, pa, pb, pel, ch, hd, rot, ux, uy, nx, ny, shA, shB, hA, eA, hB, eB, hipA, hipB, kA, kB, b, sighK };
    if (this.fixJ) this.fixJ(this.J, b); /* fixJ : une scène redessine elle-même certaines articulations (bras repliés derrière la nuque…) */
  }
  get look() { return clamp(this.cur.look + this.shift * 0.06 + this.lookX + (this.glance || 0), -1, 1); }
  face() {
    const w = G.warm; const J = this.J;
    return { look: this.look, open: clamp(lerp(0.6, 1, Math.min(1, w * 1.6)) * (1 - this.blink) * (1 - this.close), 0, 1), smile: clamp(lerp(-0.25, 0.5, w) + this.smileX, -1, 1),
      worry: clamp(lerp(0.9, 0, Math.min(1, w * 1.5)) + this.worryX, 0, 1), blush: clamp((w - 0.45) * 2 + this.blushX, 0, 1), tuft: this.tuft, gaze: this.gazeUp || 0, mouth: Math.max(this.mouth, J.sighK * (this.sighMouth ?? 0.7), talkMouth(this)), tear: this.tear || 0 };
  }
  chest() { const J = this.J; return this.toWorld([J.ch[0] * 0.66 + J.nx * 4, J.ch[1] * 0.66 + J.ny * 4]); }
  head() { return this.toWorld(this.J.hd); }
  hand(k = 'b') { return this.toWorld(k === 'a' ? this.J.hA : this.J.hB); }
  /** Pose des mains (relax, hold, grip, pinch, flat, cup, open, reach, point). */
  setHand(k, name) { this.hpT[k] = name; }
  draw(ctx, between) {
    const J = this.J; const p = this.cur; const enter = () => { ctx.save(); ctx.translate(this.x, this.y + ((this.bob || 0) - turnHop(this.flipTurn, 2.5)) * this.s); ctx.scale(this.s * this.flip, this.s); ink.local = this.s; }; const leave = () => { ctx.restore(); ink.local = 1; };
    const dt = Math.min(0.05, G.dt || 0.016); for (const k of ['a', 'b']) { const T = HAND_POSES[this.hpT[k]] || HAND_POSES.relax; this.hp[k] = mixPose(this.hp[k], T, 1 - Math.exp(-dt * 7)); }
    const m = this.moodK(); const C = pal(m); const shake = this.tremble || 0;
    const limb = (sh, el, h, k, seed, own = null) => { const fa = Math.atan2(h[1] - el[1], h[0] - el[0]); const relax = this.hpT[k] === 'relax' ? 0.35 : 0; const tr = shake ? [Math.sin(G.t * 31 + seed) * shake * 0.9, Math.cos(G.t * 27 + seed) * shake * 0.7] : [0, 0];
      // handAim : orientation voulue de la main dans le monde (pour que les doigts passent dans une anse, se posent à plat…) ; le poignet plie au plus de 1,3 rad
      let bend = relax * Math.sign(Math.cos(fa) || 1); const aim = this.handAim?.[k]; if (aim != null) { let d = (aim - fa) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; bend = clamp(d, -1.3, 1.3); }
      return arm(ctx, [sh, el, [h[0] + tr[0], h[1] + tr[1]]], { w0: 16, w1: 13, pose: this.hp[k], hand: 11.5, bend, seed, flip: false, mood: m, split: this.armSplit === k || this.armSplit === true, own }); };
    const walking = (this.gait || 0) > 0.05;
    const leg = (hip, kn, f, seed, pitch = 0) => { const T = tube(ctx, [hip, kn, f], 20, 16, seed, { color: C.pants, folds: false, flat: true });
      /* petit pied rond, comme un chausson : toujours tourné vers l'avant quand il marche, et incliné selon le moment du pas */
      const a = Math.atan2(f[1] - kn[1], f[0] - kn[0]); const fx = f[0] + Math.cos(a) * 2, fy = f[1] + Math.sin(a) * 2; const dir = this.footDir ?? (walking || Math.cos(a) > -0.2 ? 1 : -1); /* footDir : pieds forcés vers l'avant (genoux pliés : le tibia penche en arrière) */
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(pitch);
      const ft = [-7, -6, 5 * dir, -7.5, 13 * dir, -2.5, 14.5 * dir, 3, 9 * dir, 7.5, -3, 7.5, -8, 2.5, -7, -6];
      const sp = closedSpline(ft, 4); stroke(ctx, [sp], { w: 3.2, seed, double: false, halo: 1.2 }); fill(ctx, [sp], this.boots || C.foot, 1, seed, 0.6); if (this.boots) stroke(ctx, `M-6 -3 Q${N(3 * dir)} -5 ${N(11 * dir)} -1`, { w: 0.9, a: 0.5, double: false, halo: 0 }); ctx.restore(); return T.path; };
    enter();
    /* armAFront : le bras du dessous passe lui aussi devant le buste (tenir quelque chose à deux mains, devant soi) */
    const aFront = !!this.armAFront && !this.armsBehind; const back = [...(this.backPaths || [])]; const legs = [];
    if (p.arms > 0.5 && !aFront) back.push(...limb(J.shA, J.eA, J.hA, 'a', 11).paths);
    if (p.arms > 0.5 && this.armsBehind) back.push(...limb(J.shB, J.eB, J.hB, 'b', 13).paths); /* armsBehind : les deux mains derrière la nuque, cachées par la tête */
    if (p.legs > 0.5) legs.push(leg(J.hipA, J.kA, J.fa, 21, J.pa));
    /* assis par terre : les deux jambes sortent de sous le sweat (la cuisse ne passe pas par-dessus le ventre) */
    if (p.legs > 0.5 && this.legsUnder) legs.push(leg(J.hipB, J.kB, J.fb, 23, J.pb));
    // corps : un sweat à capuche tout simple, rond comme un haricot (épaules étroites, ventre doux)
    const { ch, ux, uy, nx, ny } = J; const P = (bx, by, n, u) => [+(bx + nx * n + ux * u).toFixed(1), +(by + ny * n + uy * u).toFixed(1)];
    const hunch = (1 - G.warm) * this.hunchK; const br = J.b * 0.6;
    const NB = P(ch[0], ch[1], -10, 3), NF = P(ch[0], ch[1], 10, 3), SB = P(ch[0], ch[1], -20 - hunch * 2 - br, -12), SF = P(ch[0], ch[1], 20 + br, -12);
    const BB = P(0, 0, -23 - br, -5), BF = P(0, 0, 23 + br, -5);
    const s1 = P(ch[0], ch[1], -17, 3), s2 = P(ch[0], ch[1], -21 - hunch * 3, -4), s3 = P(ch[0], ch[1], 21, -4), s4 = P(ch[0], ch[1], 16, 3);
    const c3 = P(SF[0], SF[1], 5, -20), c4 = P(BF[0], BF[1], 3, 18), c5 = P(BB[0], BB[1], -3, 18), c6 = P(SB[0], SB[1], -5 - hunch * 4, -20);
    const d = `M${NB} C${s1} ${s2} ${SB} C${c6} ${c5} ${BB} Q${P(0, 0, 0, -10)} ${BF} C${c4} ${c3} ${SF} C${s3} ${s4} ${NF} Q${P(ch[0], ch[1], 0, 6)} ${NB}`.replace(/(-?\d+\.?\d*),(-?\d+\.?\d*)/g, '$1 $2');
    /* le liseré du buste : doré sur sa silhouette ; là où le bras du dessous passe derrière, un trait fin et sombre (pas de couture lumineuse à l'épaule) */
    if (back.length) { stroke(ctx, d, { w: 1.3, color: innerLine(m), a: 0.6, seed: 5, double: false, halo: 0 }); ctx.save(); clipOut(ctx, back); stroke(ctx, d, { w: 3.4, seed: 5, double: false, halo: 1.3 }); ctx.restore(); }
    else stroke(ctx, d, { w: 3.4, seed: 5, double: false, halo: 1.3 });
    const tp = fill(ctx, d, C.hood, 1, 5, 0.8);
    ctx.save(); ctx.clip(tp); const gx = ch[0] * 0.5, gy = ch[1] * 0.5; const g = ctx.createLinearGradient(gx + nx * 22, gy + ny * 22, gx - nx * 22, gy - ny * 22); g.addColorStop(0, 'rgba(255,240,255,0.12)'); g.addColorStop(1, 'rgba(10,5,30,0.28)'); ctx.fillStyle = g; ctx.fillRect(-70, -120, 140, 160);
    // poche kangourou et bas côtelé, à peine indiqués
    const k0 = P(ch[0] * 0.28, ch[1] * 0.28, -9, 0), k1 = P(ch[0] * 0.28, ch[1] * 0.28, 11, 0), k2 = P(ch[0] * 0.08, ch[1] * 0.08, 13, 0), k3 = P(ch[0] * 0.08, ch[1] * 0.08, -11, 0);
    stroke(ctx, `M${k3[0]} ${k3[1]} L${k0[0]} ${k0[1]} Q${(k0[0] + k1[0]) / 2 + ux * 2} ${(k0[1] + k1[1]) / 2 + uy * 2} ${k1[0]} ${k1[1]} L${k2[0]} ${k2[1]}`, { w: 0.9, a: 0.35, double: false, halo: 0 });
    let rib = ''; for (let i = -3; i <= 3; i++) { const a0 = P(0, 0, i * 5.4, -9), a1 = P(0, 0, i * 5.4, -4); rib += `M${a0[0]} ${a0[1]} L${a1[0]} ${a1[1]} `; } stroke(ctx, rib, { w: 0.8, a: 0.25, double: false, halo: 0 }); ctx.restore();
    // capuche roulée autour du cou (la tête s'y pose)
    const hc = P(ch[0], ch[1], -2, 2); const hood = []; for (let k = 0; k <= 24; k++) { const a = (k / 24) * TAU; const c = Math.cos(a) * 17 * (1 + 0.03 * Math.sin(a * 3)), sn = Math.sin(a) * 7.5; hood.push(+(hc[0] + nx * c + ux * sn).toFixed(1), +(hc[1] + ny * c + uy * sn).toFixed(1)); } stroke(ctx, [hood], { w: 2.6, seed: 7, double: false, halo: 1 }); const hoodP = fill(ctx, [hood], C.hoodDk, 1, 7, 0.6);
    // les traces des bons moments : de minuscules fleurs brodées sur le pull, une par gommette (les sept premières)
    const marks = this.noTraces ? [] : SAVE.gom.slice(0, 7);
    /* jig : les petites fleurs brodées bougent un peu avec lui (elles suivent le rebond du corps avec un léger retard, chacune à son rythme) */
    const jg = this.jig || 0; const jy = (i) => jg * (this.mk ? this.mk[0] : 0) * (0.7 + 0.3 * Math.sin(i * 1.9)), jx = (i) => jg * (this.mk ? this.mk[2] : 0) * Math.sin(i * 0.8 + 1);
    marks.forEach((g, i) => { const n = (i - 3) * 5.4, u = 0.5 + Math.abs(i - 3) * 0.035; const c = P(ch[0] * u, ch[1] * u, n + jx(i), jy(i)); const hh = GOM[g.id]?.h ?? 44; const rr = 1.7;
      for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; ctx.fillStyle = `hsla(${hh},70%,72%,0.9)`; ctx.beginPath(); ctx.arc(c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr, 1.25, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffe9c0'; ctx.beginPath(); ctx.arc(c[0], c[1], 0.8, 0, TAU); ctx.fill();
      /* mkGlow / mkBase : les petites fleurs brodées s'allument (une réussite de la danse les fait briller, l'une après l'autre) */
      const gk = Math.max((this.mkGlow || 0) * (0.65 + 0.35 * Math.sin(i * 1.3 + 1)), this.mkBase || 0); if (gk > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 7.5); rg.addColorStop(0, `hsla(${hh},95%,76%,${0.8 * gk})`); rg.addColorStop(1, `hsla(${hh},95%,68%,0)`); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(c[0], c[1], 7.5, 0, TAU); ctx.fill(); ctx.restore(); } });
    if (p.legs > 0.5 && !this.legsUnder) legs.push(leg(J.hipB, J.kB, J.fb, 23, J.pb));
    const bud = this.noTraces ? 0 : clamp((SAVE.gom.length - 7) / 6, 0, 1);
    const f = this.face(); drawHead(ctx, J.hd[0], J.hd[1], J.rot, { ...f, mood: m, perk: this.perk, breath: J.b, seed: 3, bud, leafBreath: this.leafBreath, leafLean: this.leafLean || 0 });
    // ce qui, du personnage, est derrière ses bras quand ils passent devant lui : le liseré lumineux n'y passe pas
    const hp = new Path2D(); hp.ellipse(J.hd[0], J.hd[1], 31, 28.5, J.rot, 0, TAU); const own = [tp, hoodP, hp, ...legs]; this.own = own;
    // endormi : le bras du dessus passe sous la couverture (seule la main en dépasse, près du visage)
    if (this.armBUnder && !this.armsBehind && p.arms > 0.5) limb(J.shB, J.eB, J.hB, 'b', 13, own);
    leave();
    if (between) between(ctx);
    const bFront = p.arms > 0.5 && !this.armBUnder && !this.armsBehind;
    if ((p.arms > 0.5 && aFront) || bFront) { enter(); let o2 = own; if (p.arms > 0.5 && aFront) o2 = [...own, ...limb(J.shA, J.eA, J.hA, 'a', 11, own).paths]; if (bFront) limb(J.shB, J.eB, J.hB, 'b', 13, o2); leave(); }
  }
  /** Humeur propre (forçable : vivid = pleinement vivant, moodX = décalage). */
  moodK() { return this.vivid ? 1 : clamp(moodK() + (this.moodX || 0), 0, 1); }
}

/** Le personnage dit sa réplique (voir say() dans ui.js) : sa bouche s'anime le temps que les mots arrivent. */
function talkMouth(h) {
  const T = G.talk; if (!T || T.who !== 'hero' || G.t > T.until) return 0; const S = G.scene; if (S && S.h !== h && S.hero !== h) return 0;
  return 0.18 + 0.22 * Math.max(0, Math.sin(G.t * 15.5)) * (0.6 + 0.4 * Math.sin(G.t * 4.3));
}
