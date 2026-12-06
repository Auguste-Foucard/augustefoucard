// Décors et objets partagés, au trait. Les couleurs n'arrivent que par « lavis » : une teinte pastel posée en
// léger décalage du trait (comme une impression mal calée), qui ne s'allume qu'à mesure que le monde se colore.
import { G, view } from './engine.js';
import { stroke, fill, shape, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, hsl } from './light.js';
import { TAU, clamp, lerp, rand, noise2 } from './util.js';

export const PAL = { or: [44, 85, 70], peche: [22, 85, 74], ciel: [204, 62, 72], sauge: [140, 30, 64], rose: [348, 72, 80] };
const N = (v) => +v.toFixed(1);

/** Lavis pastel (mode « écran » : la couleur éclaire le bleu nuit au lieu de le salir). */
export function wash(ctx, d, key, a = 0.32, dx = 0, dy = 0) {
  const k = (G.color[key] || 0) * a; if (k < 0.01) return; const [h, s, l] = PAL[key];
  ctx.save(); ctx.translate(dx, dy); ctx.globalCompositeOperation = 'screen'; fill(ctx, d, `hsl(${h},${s}%,${l}%)`, k, 0, 0); ctx.restore();
}
/** Objet : masque de nuit, lavis éventuel, trait. */
export function obj(ctx, d, o = {}) { fill(ctx, d, o.fill ?? NIGHT, 1, o.seed || 0); if (o.wash) wash(ctx, d, o.wash, o.wa ?? 0.32); stroke(ctx, d, o); }
export function hatch(ctx, x0, y0, x1, y1, n = 4, o = {}) { let d = ''; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; const x = lerp(x0, x1, u), y = lerp(y0, y1, u); d += `M${N(x - (o.len || 6))} ${N(y + (o.len || 6))} L${N(x + (o.len || 6))} ${N(y - (o.len || 6))} `; } stroke(ctx, d, { w: 0.9, a: o.a ?? 0.45, double: false }); }
export function label(ctx, text, x, y, { size = 12, font = 'Jost', a = 0.8, color = INK, align = 'center', spacing = 2, weight = 500, italic = false } = {}) {
  ctx.font = `${italic ? 'italic ' : ''}${weight} ${size}px ${font === 'Jost' ? 'Jost, sans-serif' : `"${font}", serif`}`; ctx.textAlign = align; ctx.fillStyle = color; ctx.globalAlpha = a;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`; ctx.fillText(text, x, y); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; ctx.globalAlpha = 1;
}
/** Ligne de sol qui continue au-delà du cadre sur les écrans larges. */
/** Le sol : une plinthe, un parquet en perspective qui s'efface dans l'ombre, la ligne du sol à la craie. */
export function floor(ctx, y, a = 0.9) {
  const v = view(); const X0 = v.x0 - 20, X1 = v.x1 + 20, Y1 = Math.max(v.y1 + 20, y + 40);
  // ombre du sol (plus sombre vers le bas, comme si la lumière restait près du mur)
  const g = ctx.createLinearGradient(0, y, 0, Y1); g.addColorStop(0, 'rgba(40,36,80,0.32)'); g.addColorStop(0.35, 'rgba(14,14,40,0.2)'); g.addColorStop(1, 'rgba(4,4,18,0.55)');
  ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(X0, y, X1 - X0, Y1 - y);
  // lames de parquet : fuyantes vers un point au-dessus de la scène
  const vx = (v.x0 + v.x1) / 2, vy = y - 520; ctx.strokeStyle = 'rgba(243,213,169,1)'; ctx.lineWidth = 1 / (ink.scale || 1); ctx.beginPath();
  for (let i = -14; i <= 14; i++) { const bx = vx + i * 34; const k = (Y1 - vy) / (y - vy); ctx.moveTo(bx, y); ctx.lineTo(vx + (bx - vx) * k, Y1); }
  ctx.globalAlpha = 0.05 * a; ctx.stroke();
  ctx.beginPath(); for (let j = 1; j < 6; j++) { const yy = y + Math.pow(j / 6, 1.7) * (Y1 - y); ctx.moveTo(X0, yy); ctx.lineTo(X1, yy); } ctx.globalAlpha = 0.035 * a; ctx.stroke();
  // plinthe (un simple trait, sans grain : elle reste discrète)
  ctx.beginPath(); ctx.moveTo(X0, y - 9); ctx.lineTo(X1, y - 9); ctx.globalAlpha = 0.22 * a; ctx.stroke(); ctx.globalAlpha = 1;
  stroke(ctx, `M${N(X0)} ${y} L${N(X1)} ${y}`, { w: 1.4, a, seed: 2 });
}

// ---------- Pluie ----------
export class Rain {
  constructor(x0, y0, x1, y1, n = 60, o = {}) { Object.assign(this, { x0, y0, x1, y1, wind: 0.18, speed: 520, len: 16, a: 0.4 }, o); this.d = []; for (let i = 0; i < n; i++) this.d.push(this.spawn(true)); }
  spawn(any) { return { x: rand(this.x0 - 60, this.x1), y: any ? rand(this.y0, this.y1) : this.y0 - rand(0, 80), v: this.speed * rand(0.85, 1.15), l: this.len * rand(0.7, 1.3), z: rand(0.4, 1) }; }
  update(dt, hit) { for (let i = 0; i < this.d.length; i++) { const p = this.d[i]; const px = p.x, py = p.y; p.y += p.v * dt * p.z; p.x += p.v * this.wind * dt * p.z; if (hit && p.z > 0.6 && hit(p, px, py)) { this.d[i] = this.spawn(); continue; } if (p.y > this.y1) this.d[i] = this.spawn(); } }
  draw(ctx, clip) {
    ctx.save(); if (clip) { ctx.beginPath(); ctx.rect(clip[0], clip[1], clip[2] - clip[0], clip[3] - clip[1]); ctx.clip(); }
    const c = G.color.ciel; ctx.strokeStyle = c > 0.05 ? `hsl(204,${N(40 * c)}%,${N(88 - c * 8)}%)` : INK; ctx.lineCap = 'round';
    for (const p of this.d) { ctx.globalAlpha = this.a * p.z; ctx.lineWidth = 0.6 + p.z * 0.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - this.wind * p.l, p.y - p.l * p.z); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = 1;
  }
}

// ---------- Chambre ----------
export const ROOM = { floor: 660, win: [170, 236, 330, 430], bed: [36, 330], mat: 612, pillow: [58, 142] };
/** Fenêtre à petits carreaux. o : sky (fn de dessin du dehors), curtain (0 fermé → 1 ouvert), light (or du matin) */
export function windowView(ctx, o = {}) {
  const [x0, y0, x1, y1] = ROOM.win; const fr = `M${x0} ${y0} L${x1} ${y0} L${x1} ${y1} L${x0} ${y1} Z`;
  fill(ctx, fr, '#081028'); if (o.sky) { ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); o.sky(ctx); ctx.restore(); }
  stroke(ctx, fr, { w: 1.6, seed: 31 });
  const mx = (x0 + x1) / 2, my = y0 + (y1 - y0) * 0.45; stroke(ctx, `M${mx} ${y0} L${mx} ${y1} M${x0} ${my} L${x1} ${my}`, { w: 1.2, seed: 32 });
  stroke(ctx, `M${x0 - 12} ${y1 + 4} L${x1 + 12} ${y1 + 4} L${x1 + 8} ${y1 + 12} L${x0 - 8} ${y1 + 12} Z`, { w: 1.2, seed: 33 }); // rebord
}
/** Rideaux : deux pans qui se froncent vers les côtés quand on les tire. k : 0 fermé, 1 ouvert. */
export function curtains(ctx, k, sway = 0, o = {}) {
  const [x0, y0, x1, y1] = ROOM.win; const top = y0 - 22, bot = y1 + 22; const mx = (x0 + x1) / 2; stroke(ctx, `M${x0 - 26} ${top} L${x1 + 26} ${top}`, { w: 1.8, seed: 40 });
  for (const side of [-1, 1]) {
    const k1 = Array.isArray(k) ? k[side < 0 ? 0 : 1] : k; const outer = side < 0 ? x0 - 22 : x1 + 22; const inner = lerp(mx + side * 2, outer - side * 26, k1); const n = 5;
    let d = `M${N(outer)} ${top} L${N(inner)} ${top} `; const sw = sway * (1 - k1) * side;
    d += `Q${N(inner + sw * 6)} ${N((top + bot) / 2)} ${N(inner + sw * 3 + side * 4)} ${bot} `;
    for (let i = 0; i <= n; i++) { const u = i / n; const x = lerp(inner + side * 4, outer, u); d += `Q${N(x - side * 5)} ${N(bot + 7 + Math.sin(i * 2 + G.t) * 1.2)} ${N(x)} ${bot} `; }
    d += `L${N(outer)} ${top} Z`; obj(ctx, d, { w: 1.5, seed: 41 + side, wash: o.wash, wa: 0.22 });
    let folds = ''; for (let i = 1; i < 4; i++) { const u = i / 4; const xt = lerp(inner, outer, u), xb = lerp(inner + side * 4, outer, u) + Math.sin(G.t * 0.7 + i) * 1.2; folds += `M${N(xt)} ${top + 6} Q${N(xt + side * 3)} ${N((top + bot) / 2)} ${N(xb)} ${bot - 4} `; }
    stroke(ctx, folds, { w: 0.9, a: 0.5, double: false, seed: 44 + side });
  }
}
export function bed(ctx, o = {}) {
  const [bx0, bx1] = ROOM.bed; const F = ROOM.floor, M = ROOM.mat;
  obj(ctx, `M${bx0} ${F} L${bx0} ${M - 78} Q${bx0} ${M - 88} ${bx0 + 10} ${M - 88} L${bx0 + 12} ${M - 88} Q${bx0 + 20} ${M - 88} ${bx0 + 20} ${M - 78} L${bx0 + 20} ${F}`, { w: 1.5, seed: 50, wash: o.wash, wa: 0.2 });
  obj(ctx, `M${bx0 + 20} ${M} L${bx1} ${M} Q${bx1 + 6} ${M} ${bx1 + 6} ${M + 8} L${bx1 + 6} ${M + 26} L${bx0 + 20} ${M + 26} Z`, { w: 1.5, seed: 51 });
  stroke(ctx, `M${bx1 - 4} ${M + 26} L${bx1 - 4} ${F} M${bx0 + 40} ${M + 26} L${bx0 + 40} ${F}`, { w: 1.4, seed: 52 });
}
export function pillow(ctx) { const [p0, p1] = ROOM.pillow; const M = ROOM.mat; obj(ctx, `M${p0} ${M} Q${p0 - 4} ${M - 22} ${p0 + 10} ${M - 26} Q${(p0 + p1) / 2} ${M - 32} ${p1 - 8} ${M - 26} Q${p1 + 4} ${M - 20} ${p1} ${M} Z`, { w: 1.4, seed: 53 }); }
/** Couverture : k = 0 couché (jusqu'au cou), 1 assis (sur les jambes). */
export function blanket(ctx, k, o = {}) {
  const M = ROOM.mat; const [, bx1] = ROOM.bed; const x0 = o.x0 ?? lerp(128, 176, k); const topY = o.top ?? lerp(M - 36, M - 14, k);
  // bord replié (un ourlet épais) quand la couverture a été repoussée
  const lump = o.lump || 0; const mx = Math.max(x0 + 40, lerp(220, 250, k)), kx = Math.max(x0 + 70, lerp(270, 290, k));
  const d = `M${N(x0)} ${N(M + 2)} Q${N(x0 - 6 - lump * 6)} ${N(topY + 4)} ${N(x0 + 18)} ${N(topY - lump * 3)} Q${N(mx)} ${N(topY - lerp(6, 10, k))} ${N(kx)} ${N(lerp(M - 26, M - 22, k))} Q${bx1 - 4} ${M - 18} ${bx1 + 6} ${M + 4} L${bx1 + 8} ${M + 40} Q${N((x0 + bx1) / 2)} ${M + 46} ${N(x0 + 6)} ${M + 34} Z`;
  obj(ctx, d, { w: 1.5, seed: 54, wash: o.wash, wa: 0.24 }); stroke(ctx, `M${N(x0 + 30)} ${N(topY + 10)} Q${N(x0 + 70)} ${N(topY + 24)} ${N(x0 + 96)} ${M + 20}`, { w: 0.9, a: 0.45, double: false, seed: 55 });
}
export function nightstand(ctx, o = {}) { const F = ROOM.floor; obj(ctx, `M344 ${F} L344 602 L396 602 L396 ${F} M344 626 L396 626`, { w: 1.4, seed: 56 }); if (o.lamp) { stroke(ctx, `M370 602 L370 560 M354 560 L386 560 L378 534 L362 534 Z`, { w: 1.3, seed: 57 }); } }

/** Petite plante (sur le rebord, dans l'appartement) : la sauge verdit quand le monde se colore. */
export function plant(ctx, x, y, s = 1, sway = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ink.local = s;
  obj(ctx, 'M-14 0 L14 0 L11 22 L-11 22 Z', { w: 1.4, seed: 60, wash: 'peche', wa: 0.25 });
  const lf = (a, l, seed) => { const c = Math.cos(a + sway), sn = Math.sin(a + sway); const tx = c * l, ty = sn * l; const d = `M0 0 Q${N(tx * 0.5 - sn * 8)} ${N(ty * 0.5 + c * 8)} ${N(tx)} ${N(ty)} Q${N(tx * 0.5 + sn * 8)} ${N(ty * 0.5 - c * 8)} 0 0`; obj(ctx, d, { w: 1.2, seed, wash: 'sauge', wa: 0.45 }); };
  lf(-2.2, 30, 61); lf(-1.6, 38, 62); lf(-1.0, 30, 63); lf(-1.9, 22, 64);
  ctx.restore(); ink.local = 1;
}
