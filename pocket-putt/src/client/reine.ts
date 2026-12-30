/**
 * La Reine ♡, seule balle de rareté Unique : son aura nacrée, sa traînée en échiquier et sa finition « Échec et mat ».
 * Comme pour les autres balles, tout se déduit du temps écoulé : adversaires, coéquipiers et spectateurs voient exactement la même scène.
 */
import { AURAS, fig, glow, type Fig } from './balls.ts';
import { back, cl, ease, FIN, hash, halo, rays, ring, TAU } from './finish.ts';
import { A, type C, circ, fill, FX, haze, line, poly, star, U } from './trails.ts';
type Ctx = CanvasRenderingContext2D;
const { sin, cos, PI, abs, floor, min, max } = Math, IVORY = '#fff3dc', NIGHT = '#17141f', GOLD = '#ffd257';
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

/** Échiquier miniature déroulé derrière la balle : quatre cases de large. En vieillissant, chaque case se détache et devient un grain d'or. */
FX.reine = (c: C) => {
  haze(c, '#ffe6cf', 2, 0.3); haze(c, '#ffd3ec', 1.5, 0.16); const { g, l, r } = c, W = 0.92 * r, N = 4; let q = l[0];
  for (const d of l) {
    if (d === q || d.k - q.k !== 1) { q = d; continue; } const u = U(c, d), a = A(c, d), n0x = -sin(q.a), n0y = cos(q.a), n1x = -sin(d.a), n1y = cos(d.a), e = 0.12;
    if (u < 1) for (let i = 0; i < N; i++) {
      const h = hash(d.k * 3.1 + i * 17), off = 0.36 + 0.5 * h, s0 = W * ((2 * i) / N - 1), s1 = W * ((2 * i + 2) / N - 1), dark = (d.k + i) & 1;
      if (u < off) { g.globalAlpha = min(1, a * 1.3 + 0.06); g.fillStyle = dark ? NIGHT : IVORY; g.beginPath(); g.moveTo(q.x + n0x * s0, q.y + n0y * s0); g.lineTo(d.x + n1x * s0 + cos(d.a) * e, d.y + n1y * s0 + sin(d.a) * e); g.lineTo(d.x + n1x * s1 + cos(d.a) * e, d.y + n1y * s1 + sin(d.a) * e); g.lineTo(q.x + n0x * s1, q.y + n0y * s1); g.fill(); }
      else { const v = (u - off) / (1 - off), m = (s0 + s1) / 2, z = r * 0.2 * (1 - v * 0.7), x = d.x + n1x * m * (1 + v * 0.9) + (h - 0.5) * r * v, y = d.y + n1y * m * (1 + v * 0.9) - r * 0.9 * v * h; g.globalAlpha = (1 - v) * 0.95; g.fillStyle = i & 1 ? '#fff1b8' : '#ffc53a'; g.beginPath(); g.moveTo(x, y - z); g.lineTo(x + z, y); g.lineTo(x, y + z); g.lineTo(x - z, y); g.fill(); }
    }
    if (u < 0.62) { g.globalAlpha = min(1, a * 1.3) * (1 - u / 0.62); g.strokeStyle = GOLD; g.lineWidth = r * 0.1; g.beginPath(); for (const s of [-W, W]) { g.moveTo(q.x + n0x * s, q.y + n0y * s); g.lineTo(d.x + n1x * s, d.y + n1y * s); } g.stroke(); } q = d;
  }
  for (const d of l) { if (d.k % 11 !== 5) continue; const u = U(c, d); if (u >= 1) continue; const s = d.k % 22 === 5 ? 1 : -1; g.save(); g.globalAlpha = min(1, A(c, d) * 1.2); g.translate(d.x - sin(d.a) * s * r * (1.2 + 0.7 * u), d.y + cos(d.a) * s * r * (1.2 + 0.7 * u) - r * 0.9 * u); g.rotate(0.25 * s * u); fig(g, PIECES[floor(d.k / 11) % 3], r * 1.75 * back(min(1, u * 6 + 0.3)) * (1 - 0.2 * u)); g.restore(); }
};

/** La couronne de lumière, dessinée d'un seul trait qui avance de 0 à 1. Largeur 2, hauteur 1. */
const trait = (g: Ctx, u: number) => { const L = 5.4; for (const [c, w] of [['rgba(255,190,60,.45)', 0.26], ['#ffd257', 0.12], ['#fffbe6', 0.05]] as const) { g.beginPath(); g.moveTo(-0.68, 0.5); g.lineTo(-1, -0.42); g.quadraticCurveTo(-0.3, -0.1, 0, -0.9); g.quadraticCurveTo(0.3, -0.1, 1, -0.42); g.lineTo(0.68, 0.5); g.setLineDash([L * u, L]); line(g, c, w); } g.setLineDash([]); [[-1, -0.42, 0.28], [0, -0.9, 0.5], [1, -0.42, 0.75]].forEach(([x, y, a]) => { const k = back(cl((u - a) * 5)); if (k > 0) { circ(g, 0.13 * k, x, y); fill(g, '#fff3c4'); } }); };
/** « Échec et mat » : l'échiquier s'allume, la Reine s'élève dans une explosion d'or, sa couronne se dessine, puis tout devient étoiles. */
FIN.reine = (f) => {
  const { g, u } = f, gone = cl((u - 0.7) / 0.26), v = min(1, u / 0.05) * (1 - gone), H = 7.6, up = back(cl((u - 0.09) / 0.25)), t = u * 1.5;
  const place = max(0.5, min(1, f.top / 10.1)); if (place < 1) g.scale(place, place); // trou près du haut de l'écran : tout tient quand même, couronne comprise
  halo(f, GOLD, 7.5, 0.8); g.save(); g.translate(0, 0.35);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const d = abs(i) + abs(j), q = ease((u - 0.03 * d) * 6) * (1 - ease((u - 0.68 - 0.03 * (6 - d)) * 6)); if (q <= 0.02 || d > 5) continue; const x = (i - j) * 0.78, y = (i + j) * 0.42, k = 0.5 + 0.5 * q, dark = (i + j) & 1, w = max(0, sin((u * 3 - d * 0.16) * PI)); g.save(); g.globalAlpha = q * (dark ? 0.8 : 0.9); g.translate(x, y); g.scale(k, k); poly(g, [0, -0.42, 0.78, 0, 0, 0.42, -0.78, 0]); fill(g, dark ? '#1b1724' : '#fff0cf'); if (w > 0.1) { g.globalAlpha *= w * 0.55; fill(g, '#ffc53a'); } line(g, 'rgba(255,210,87,.7)', 0.05); g.restore(); }
  g.restore(); ring(f, '#fff3c4', 0.8, 7, 0.5, 0.08, 0.5); ring(f, GOLD, 0.8, 5.4, 0.3, 0.16, 0.62); rays(f, 18, 7.2, '#ffe9a0', 0.12, 0.08, 0.66, true);
  g.globalAlpha = v; if (u > 0.2) court(g, t, true, ['hcav', 'htour', 'hpion'], 6, 3.9 * ease((u - 0.2) * 4), 0.3, 1.9, 2.4);
  // la Reine : d'ivoire et d'or en montant, elle devient lumière avant de se dissoudre
  if (u > 0.09 && gone < 1) { const h = cl((u - 0.46) / 0.2); g.save(); g.beginPath(); g.rect(-9, -20, 18, 20.4); g.clip(); g.translate(0, 0.4 + H * (1 - up) - 0.5 * gone); lum(g, '#ffe9a0', 0, -H * 0.45, H * 0.62, 0.85); if (h < 1) { g.globalAlpha = v; fig(g, 'reine', H, true); } if (h > 0) { g.globalAlpha = v * h; fig(g, 'holo', H * 1.01, true); } g.restore(); }
  const c = cl((u - 0.32) / 0.26); if (c > 0 && gone < 1) { g.save(); g.globalAlpha = v; g.translate(0, -H - 0.75 - 0.12 * sin(t * 6)); g.scale(1.75, 1.75); trait(g, c); g.restore(); }
  g.globalAlpha = v; if (u > 0.2) court(g, t, false, ['hcav', 'htour', 'hpion'], 6, 3.9 * ease((u - 0.2) * 4), 0.3, 1.9, 2.4);
  for (let i = 0; i < 74; i++) { const h = (i * 0.618 + f.s * 0.13) % 1, h2 = (i * 0.7549 + f.s * 0.29) % 1, b = i < 12, a = b ? 0.1 + 0.05 * h2 : 0.62 + 0.14 * ((i * 0.5698) % 1), x = (u - a) / (b ? 0.5 : 0.2 + 0.16 * h); if (x <= 0 || x >= 1) continue; const w = b ? (i / 12) * TAU + h : 0, R = (2 + 4 * h2) * ease(x), Y = -H * h2, X = b ? cos(w) * R : (h - 0.5) * (3.8 - 2.4 * h2) * (1 + 2.2 * x), z = (b ? 0.36 : 0.5) * (0.6 + 0.8 * h) * sin(min(1, x * 1.4 + 0.15) * PI); if (z <= 0) continue; g.save(); g.globalAlpha = 1 - x * 0.6; g.translate(X, b ? sin(w) * R * 0.75 - 1.4 * x : Y - 2.4 * x * x); g.scale(z, z); g.rotate(h * 0.6); star(g, i % 3 ? '#ffe28a' : '#ffffff'); g.restore(); }
  g.globalAlpha = 1;
};
