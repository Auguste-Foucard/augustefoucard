/**
 * La Reine ♡, seule balle de rareté Unique : son aura nacrée, sa traînée en échiquier et sa finition « Échec et mat ».
 * Comme pour les autres balles, tout se déduit du temps écoulé : adversaires, coéquipiers et spectateurs voient exactement la même scène.
 */
import { AURAS, fig, glow, type Fig } from './balls.ts';
import { cl, ease, FIN, hash, halo, TAU } from './finish.ts';
import { A, type C, circ, fill, FX, haze, line, poly, star, U } from './trails.ts';
type Ctx = CanvasRenderingContext2D;
const { sin, cos, PI, floor, min, max } = Math, IVORY = '#fbe9b8', NIGHT = '#201d45', GOLD = '#ffd257';
const lum = (g: Ctx, c: string, x: number, y: number, r: number, a: number) => { const o = g.globalAlpha; g.globalAlpha = o * a; g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = o; };
export const PIECES: Fig[] = ['hcav', 'htour', 'hpion', 'holo'];

/** Reflets nacrés et dorés qui glissent sur la balle. Rayon 1. */
export function sheen(g: Ctx, t: number, a = 1) {
  g.save(); g.beginPath(); g.arc(0, 0, 0.985, 0, 7); g.clip(); g.globalCompositeOperation = 'lighter'; const o = g.globalAlpha;
  for (const [c, x, y, r, k] of [['#ff9fd0', cos(t * 0.7) * 0.75, sin(t * 0.9) * 0.6, 0.75, 0.2], ['#8fd4ff', cos(t * 0.6 + 2.4) * 0.8, sin(t * 0.8 + 2.4) * 0.65, 0.75, 0.2], ['#ffcf6a', cos(t * 0.8 + 4.4) * 0.8, sin(t * 0.65 + 4.4) * 0.65, 0.7, 0.24]] as const) lum(g, c, x, y, r, k * a);
  const u = ((t * 0.34) % 1) * 3.4 - 1.7; g.globalAlpha = o * a * 0.4; g.rotate(-0.6); const q = g.createLinearGradient(u - 0.34, 0, u + 0.34, 0); q.addColorStop(0, 'rgba(255,240,210,0)'); q.addColorStop(0.5, 'rgba(255,250,235,.9)'); q.addColorStop(1, 'rgba(255,220,240,0)'); g.fillStyle = q; g.fillRect(u - 0.34, -1.2, 0.68, 2.4); g.restore();
}
/** Couronne d'or, large de deux unités, posée sur l'origine. */
export function diadem(g: Ctx, t = 0) {
  g.save(); g.lineJoin = 'round'; const P = [-0.8, 0, -1, -0.95, -0.52, -0.46, 0, -1.2, 0.52, -0.46, 1, -0.95, 0.8, 0], q = g.createLinearGradient(-1, 0, 1, 0); for (const [s, c] of [[0, '#c77f12'], [0.28, '#ffd75e'], [0.45, '#fff6cf'], [0.62, '#ffc93c'], [1, '#b56b0a']] as const) q.addColorStop(s, c);
  poly(g, P); line(g, '#4a2406', 0.2); g.fillStyle = q; poly(g, P); g.fill(); g.beginPath(); g.moveTo(-0.8, -0.02); g.quadraticCurveTo(0, 0.24, 0.8, -0.02); g.lineTo(0.76, 0.24); g.quadraticCurveTo(0, 0.5, -0.76, 0.24); g.closePath(); line(g, '#4a2406', 0.18); g.fillStyle = q; g.fill();
  for (const [x, y, r] of [[-1, -0.98, 0.14], [0, -1.26, 0.17], [1, -0.98, 0.14]]) { circ(g, r, x, y); line(g, '#4a2406', 0.12); fill(g, '#fff8e6'); circ(g, r * 0.45, x - r * 0.25, y - r * 0.3); fill(g, '#ffffff'); }
  for (const [x, y, c] of [[-0.45, 0.17, '#ff5d86'], [0, 0.24, '#e8203f'], [0.45, 0.17, '#ff5d86']] as const) { circ(g, 0.09, x, y); fill(g, c); } const u = (t * 0.5) % 1; if (u < 0.5) { g.save(); g.globalAlpha *= sin(u * TAU); g.translate(-0.3 + u * 1.4, -0.5); g.scale(0.34, 0.34); star(g, '#ffffff'); g.restore(); } g.restore();
}
/** Pièces de lumière en orbite. `rear` : celles qui passent derrière. */
export function court(g: Ctx, t: number, rear: boolean, l: Fig[], n: number, far: number, flat: number, size: number, speed: number) {
  for (let i = 0; i < n; i++) { const w = (i / n) * TAU + t * speed, s = sin(w); if (s < 0 !== rear) continue; g.save(); g.globalAlpha *= 0.72 + 0.28 * s; g.translate(cos(w) * far, s * far * flat); g.rotate(0.1 * sin(t * 1.7 + i * 2)); fig(g, l[i % l.length], size * (1 + 0.22 * s) * (l[i % l.length] === 'holo' ? 1.3 : 1)); g.restore(); }
}
AURAS.reine = (g, t, rear) => {
  const p = 0.5 + 0.5 * sin(t * 1.8); if (rear) { lum(g, GOLD, 0, 0, 1.66 + 0.08 * p, 0.55); lum(g, '#ffe3f1', cos(t * 0.6) * 0.18, sin(t * 0.6) * 0.18, 1.5, 0.5 + 0.15 * p); }
  court(g, t, rear, PIECES, 3, 1.27, 0.36, 0.5, 0.7); if (rear) return; sheen(g, t);
  g.save(); g.translate(0, -1.03 - 0.03 * sin(t * 2)); g.scale(0.3, 0.3); diadem(g, t); g.restore();
  for (let i = 0; i < 3; i++) { const v = t * 0.5 + i / 3, u = v % 1, a = floor(v) * 2.4 + i * 2.1; g.save(); g.globalAlpha *= sin(u * PI); g.translate(cos(a) * 1.05, sin(a) * 1.05); g.scale(0.2 * sin(u * PI), 0.2 * sin(u * PI)); star(g, i ? '#fff6dc' : '#ffffff'); g.restore(); }
};

/**
 * Traînée royale : un ruban d'échiquier bordé d'or, qui s'affine. Ses cases se détachent ensuite en éclats dorés, et une reine translucide
 * apparaît un instant dans le sillage avant de s'effacer. Tout reste derrière la balle : rien ne gêne la visée.
 */
FX.reine = (c: C) => {
  haze(c, '#ffe08a', 1.5, 0.2); const { g, l, r } = c, N = 4; let q = l[0]; const wide = (d: C['l'][number]) => r * (0.5 + 0.42 * (1 - U(c, d)));
  for (const d of l) {
    if (d === q || d.k - q.k !== 1) { q = d; continue; } const u = U(c, d), a = A(c, d), n0x = -sin(q.a), n0y = cos(q.a), n1x = -sin(d.a), n1y = cos(d.a), e = 0.12, W0 = wide(q), W1 = wide(d);
    if (u < 1) for (let i = 0; i < N; i++) {
      const h = hash(d.k * 3.1 + i * 17), off = 0.46 + 0.4 * h, p0 = (2 * i) / N - 1, p1 = (2 * i + 2) / N - 1, dark = (d.k + i) & 1;
      if (u < off) { g.globalAlpha = min(1, a * 1.5 + 0.08); g.fillStyle = dark ? NIGHT : IVORY; g.beginPath(); g.moveTo(q.x + n0x * W0 * p0, q.y + n0y * W0 * p0); g.lineTo(d.x + n1x * W1 * p0 + cos(d.a) * e, d.y + n1y * W1 * p0 + sin(d.a) * e); g.lineTo(d.x + n1x * W1 * p1 + cos(d.a) * e, d.y + n1y * W1 * p1 + sin(d.a) * e); g.lineTo(q.x + n0x * W0 * p1, q.y + n0y * W0 * p1); g.fill(); }
      else if (h > 0.25) { const v = (u - off) / (1 - off), m = (W1 * (p0 + p1)) / 2, z = r * (0.14 + 0.1 * hash(i + d.k)) * (1 - v * 0.6), k = m * (1 + v * 1.6) + (h - 0.6) * r * v, w = d.a + (h - 0.5) * 3 * v; g.save(); g.globalAlpha = 1 - v; g.translate(d.x + n1x * k, d.y + n1y * k - r * 0.5 * v * h); g.rotate(w); g.fillStyle = i & 1 ? '#ffe9a0' : '#f7c343'; g.fillRect(-z, -z, z * 2, z * 2); g.restore(); }
    }
    if (u < 0.6) { g.globalAlpha = min(1, a * 1.5) * (1 - u / 0.6); g.strokeStyle = '#ffdf7a'; g.lineWidth = r * 0.09; g.beginPath(); for (const s of [-1.16, 1.16]) { g.moveTo(q.x + n0x * W0 * s, q.y + n0y * W0 * s); g.lineTo(d.x + n1x * W1 * s, d.y + n1y * W1 * s); } g.stroke(); } q = d;
  }
  for (const d of l) { const n = d.k % 34; if (n !== 12 && n !== 20 && n !== 27) continue; const u = U(c, d), v = cl((u - 0.5) / 0.5); if (v <= 0 || v >= 1) continue; g.save(); g.translate(d.x, d.y - r * 0.5 * v);
    if (n === 20) { g.globalAlpha = 0.62 * sin(v * PI) * min(1, d.p * 4); g.translate(0, r); g.rotate(0.12 * sin(d.k)); fig(g, 'holo', r * 3.7 * (0.85 + 0.15 * ease(v * 3)), true); } else { const z = r * 0.55 * sin(v * PI); g.translate(-sin(d.a) * r * (n === 12 ? 1.6 : -1.6), cos(d.a) * r * (n === 12 ? 1.6 : -1.6)); g.scale(z, z); star(g, '#fff3c4'); } g.restore(); }
  g.globalAlpha = 1;
};

/** Pion de lumière dans son médaillon, sur l'orbite de la Reine. */
const medal = (g: Ctx, n: Fig, s: number) => { circ(g, s); g.save(); g.globalAlpha *= 0.55; fill(g, '#3f7a2c'); g.restore(); line(g, 'rgba(255,214,98,.45)', s * 0.26); circ(g, s); line(g, '#ffeeb0', s * 0.1); fig(g, n, s * 1.25); };
/** Rubans de lumière qui montent du trou. `k` : hauteur, `a` : force. */
const wisps = (g: Ctx, t: number, k: number, a: number, H: number) => { const o = g.globalAlpha; for (const [x, w, p, h] of [[0, 0.17, 0, 1], [-0.5, 0.08, 2, 0.66], [0.45, 0.07, 4, 0.55]] as const) for (const [c, m] of [['rgba(255,200,80,.35)', 3.2], ['#fff0b4', 1]] as const) { g.globalAlpha = o * a; g.beginPath(); for (let i = 0; i <= 22; i++) { const v = i / 22, y = -H * h * k * v, X = sin(v * 5.2 - t * 3 + p) * 0.62 * v + x * sin(v * PI); if (i) g.lineTo(X, y); else g.moveTo(X, y); } line(g, c, w * m); } g.globalAlpha = o; };
/**
 * « Échec et mat », en trois temps : à 0,2 s l'échiquier s'allume autour du trou ; à 0,7 s la Reine de lumière s'en élève, un cavalier et une tour
 * en orbite ; à 1,5 s il n'en reste qu'un ruban de lumière et des éclats d'or.
 */
FIN.reine = (f) => {
  const { g, u } = f, t = u * 1.5, H = 7.8, up = ease(cl((t - 0.24) / 0.36)), gone = cl((t - 1.02) / 0.26), v = 1 - gone, board = ease(cl(t / 0.2)) * (1 - ease(cl((t - 0.98) / 0.3)));
  const place = max(0.5, min(1, f.top / 9.4)); if (place < 1) g.scale(place, place); // trou près du haut de l'écran : tout tient quand même
  halo(f, GOLD, 5.6, 0.7);
  g.save(); g.beginPath(); g.rect(-9, -9, 18, 18); g.moveTo(1.06 / place, 0); g.arc(0, 0, 1.06 / place, 0, TAU, true); g.clip();
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const d = Math.hypot(i, j); if (d > 4.6 || (!i && !j)) continue; const q = cl(board * 1.7 - d * 0.15), w = max(0, sin((t * 2.4 - d * 0.2) * PI)) ** 3, k = q * (1 - (d / 5) ** 2); if (k <= 0.02) continue; g.globalAlpha = k * ((i + j) & 1 ? 0.92 : 0.3); g.fillStyle = (i + j) & 1 ? (w > 0.5 ? '#fff3b8' : '#ffe388') : '#2f7a2a'; const z = 0.5 * (0.6 + 0.4 * q); g.fillRect(i - z, (j - z) * 0.66, z * 2, z * 1.32); } g.restore();
  const o = ease(cl(t / 0.3)), rg = (1 - cl((t - 0.3) / 0.35)) * cl(t * 20); if (rg > 0) for (const [c, w] of [['rgba(255,205,80,.5)', 0.32], ['#fff6cf', 0.1]] as const) { g.globalAlpha = rg; g.beginPath(); g.ellipse(0, 0, 0.8 + 3.3 * o, (0.8 + 3.3 * o) * 0.66, 0, 0, 7); line(g, c, w); }
  const orb = ease(cl((t - 0.4) / 0.3)), R = 3.4 * orb, Y = -H * 0.5, turn = PI + 0.3 + (t - 0.7) * 0.9;
  const side = (rear: boolean) => { if (!orb || !v) return; g.globalAlpha = v * orb * 0.9; for (const [c, w] of [['rgba(255,205,80,.4)', 0.2], ['#ffefb0', 0.07]] as const) { g.beginPath(); g.ellipse(0, Y, R, R * 0.34, -0.06, rear ? PI : 0, rear ? TAU : PI); line(g, c, w); } (['hcav', 'htour'] as Fig[]).forEach((n, i) => { const a = turn + i * PI, s = sin(a); if (s < 0 !== rear) return; g.save(); g.globalAlpha = v * orb; g.translate(cos(a) * R, Y + s * R * 0.34); medal(g, n, 0.98 * (1 + 0.12 * s) * orb); g.restore(); }); };
  side(true);
  if (up > 0 && v > 0) { g.save(); g.beginPath(); g.rect(-9, -20, 18, 20.1); g.clip(); g.translate(0, H * (1 - up) - 0.7 * gone); g.globalAlpha = v * up; lum(g, '#ffd257', 0, -H * 0.5, H * 0.62, 0.85); lum(g, '#fff3c4', 0, 0, 2.4, 0.9); g.globalAlpha = v; g.scale(1 - 0.35 * gone, 1 + 0.08 * gone); fig(g, 'esprit', H, true); g.restore(); }
  side(false);
  const s = cl((t - 0.92) / 0.24), e = 1 - cl((t - 1.24) / 0.25); if (s > 0 && e > 0) { g.globalAlpha = 1; wisps(g, t, ease(s), min(s * 1.5, e), H * 0.86); }
  for (let i = 0; i < 44; i++) { const h = (i * 0.618 + f.s * 0.13) % 1, h2 = (i * 0.7549 + f.s * 0.29) % 1, b = i < 12, a = b ? 0.42 + 0.2 * h2 : 0.96 + 0.16 * h2, x = (t - a) / (b ? 0.5 : 0.36); if (x <= 0 || x >= 1) continue;
    const X = b ? (i & 1 ? 1 : -1) * (1.7 + 2.2 * h) : (h - 0.5) * (2 + 2.6 * x), y = b ? -H * (0.3 + (0.75 * ((i * 5) % 12)) / 12) : -H * 0.85 * h2 - 1.1 * x, z = (b ? 0.2 + 0.4 * h : 0.13 + 0.12 * h) * sin(min(1, x * 1.3 + 0.12) * PI); if (z <= 0) continue; g.save(); g.globalAlpha = 1 - x * 0.5; g.translate(X, y); if (b || i % 5 === 0) { g.scale(z * (b ? 1 : 2), z * (b ? 1 : 2)); star(g, '#fff6d2'); } else { g.rotate(h * 6 + x * 2); g.fillStyle = i % 3 ? '#ffd766' : '#fff0b0'; g.fillRect(-z, -z, z * 2, z * 2); } g.restore(); }
  g.globalAlpha = 1;
};
