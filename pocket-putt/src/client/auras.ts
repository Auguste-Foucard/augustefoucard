/** Effet propre à chaque carte engagée ou active : un petit signe autour de la balle, vu de tous, dès l'activation. Jamais plus large que deux balles ; tracé, sans filtre. */
import { POWERS, type PowerId } from '../shared/data.ts';
type G = CanvasRenderingContext2D;
const TAU = Math.PI * 2, CALM = matchMedia('(prefers-reduced-motion: reduce)');
type Draw = (g: G, r: number, t: number, c: string) => void;
/** Trait net : une gaine sombre, puis la couleur. */
const line = (g: G, c: string, w: number, path: () => void) => { for (const [s, l] of [['rgba(14,24,48,.6)', w + 1.5], [c, w]] as const) { g.strokeStyle = s; g.lineWidth = l; g.beginPath(); path(); g.stroke(); } };
const arc = (g: G, R: number, a: number, b: number) => { g.moveTo(Math.cos(a) * R, Math.sin(a) * R); g.arc(0, 0, R, a, b); };
const dot = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
/** Petites formes qui tournent autour de la balle. */
const orbit = (g: G, n: number, R: number, a: number, f: (k: number) => void) => { for (let k = 0; k < n; k++) { g.save(); g.rotate(a + (k * TAU) / n); g.translate(R, 0); f(k); g.restore(); } };
const shape = (g: G, pts: number[], c: string) => { g.beginPath(); for (let i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); g.closePath(); g.lineWidth = 1.1; g.strokeStyle = 'rgba(14,24,48,.75)'; g.stroke(); g.fillStyle = c; g.fill(); };
const BLADE = [5.5, 0, 0, -2.3, -3, 0, 0, 2.3];

const DRAW: Partial<Record<PowerId, Draw>> = {
  // Le terrain n'a plus prise : des grains rebondissent sur un anneau.
  protection: (g, r, t, c) => { line(g, c, 1.8, () => arc(g, r + 4, 0, TAU)); for (let i = 0; i < 7; i++) { const u = (t * 0.9 + i / 7) % 1, a = i * 2.4, q = r + 5 + 6 * Math.sin(u * Math.PI); g.globalAlpha = 1 - u * 0.7; dot(g, Math.cos(a) * q, Math.sin(a) * q, 1.3, '#ffe3a1'); } },
  // Un anneau élastique qui se tend et se détend.
  rebond: (g, r, t, c) => { const w = Math.abs(Math.sin(t * 4)); line(g, c, 2.4, () => g.ellipse(0, 0, r + 3.5 + 2.4 * w, r + 5.9 - 2.4 * w, 0, 0, TAU)); g.globalAlpha = 0.9; line(g, '#ffd6e5', 0.9, () => g.ellipse(0, 0, r + 3.5 + 2.4 * w, r + 5.9 - 2.4 * w, 0, 3.6, 4.6)); },
  // Trois plaques de bouclier, fermées autour de la balle.
  bouclier: (g, r, t, c) => { const R = r + 5.5; g.fillStyle = 'rgba(150,100,240,.2)'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.rotate(t * 0.6); for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3; line(g, c, 3, () => arc(g, R, a + 0.14, a + TAU / 3 - 0.14)); line(g, '#dccbff', 1, () => arc(g, R + 0.4, a + 0.3, a + 1)); } },
  // Un coussin souple.
  amortisseur: (g, r, t, c) => { const w = 0.8 * Math.sin(t * 2.4); g.globalAlpha = 0.45; g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r + 4 + w, 0, TAU); g.stroke(); g.globalAlpha = 1; orbit(g, 8, r + 4 + w, 0, () => dot(g, 0, 0, 1.5, '#d5f2df')); },
  // Deux plumes qui flottent.
  plume: (g, r, t) => orbit(g, 2, r + 6, t * 0.9, (k) => { g.rotate(1.2 + 0.35 * Math.sin(t * 2 + k * 2)); g.fillStyle = '#f2f9ff'; g.strokeStyle = '#41739f'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(0, 0, 5.4, 2, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-7, 0); g.lineTo(4, 0); g.stroke(); }),
  // Des braises.
  degel: (g, r, t) => { for (let i = 0; i < 8; i++) { const u = (t * 0.8 + i * 0.37) % 1, a = i * 2.4; g.globalAlpha = Math.sin(u * Math.PI); dot(g, Math.cos(a) * (r + 3), Math.sin(a) * (r + 3) - u * 8, 2.3 * (1 - u * 0.6), i % 2 ? '#ff8a3c' : '#ffd56b'); } },
  // Une roue à crampons.
  toutterrain: (g, r, t) => { line(g, '#b8a269', 2, () => arc(g, r + 3.2, 0, TAU)); orbit(g, 10, r + 5.4, t * 1.3, () => shape(g, [-1.4, -1.5, 1.4, -1.5, 1.4, 1.5, -1.4, 1.5], '#7d6b3a')); },
  // Un viseur fin.
  microtir: (g, r, t, c) => { g.rotate(Math.sin(t * 1.2) * 0.14); line(g, '#d6f4fa', 1.1, () => arc(g, r + 4, 0, TAU)); orbit(g, 4, r + 4, 0, () => line(g, c, 1.8, () => { g.moveTo(-2.4, 0); g.lineTo(4, 0); })); },
  // Des flammes qui poussent vers l'extérieur.
  impulsion: (g, r, t) => orbit(g, 7, r + 2, t * 1.6, (k) => { const l = 5.5 + 2.6 * Math.sin(t * 13 + k * 2.1); shape(g, [0, -2.7, l, 0, 0, 2.7], '#ff5a1f'); g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(0, -1.3); g.lineTo(l * 0.55, 0); g.lineTo(0, 1.3); g.fill(); }),
  // Une flèche qui tourne.
  effet: (g, r, t, c) => { g.rotate(t * 2.4); for (let i = 0; i < 2; i++) { g.rotate(Math.PI); line(g, c, 2.2, () => arc(g, r + 4.4, 0, 1.9)); g.save(); g.rotate(1.9); g.translate(r + 4.4, 0); shape(g, [-3, 0, 3, 0, 0, 4.6], '#c8f0ff'); g.restore(); } },
  // Quatre pointes qui serrent la balle.
  miniature: (g, r, t, c) => { const d = 2.2 * Math.abs(Math.sin(t * 3)); orbit(g, 4, r + 4 + d, 0.785, () => shape(g, [-3, 0, 2.6, -3, 2.6, 3], c)); },
  // Deux arcs aimantés, pôle rouge et pôle blanc.
  aimant: (g, r, t, c) => { g.rotate(Math.sin(t * 1.6) * 0.5); line(g, c, 2.8, () => arc(g, r + 4, 2.2, 4.08)); line(g, '#eef3fa', 2.8, () => arc(g, r + 4, -0.94, 0.94)); g.globalAlpha = 0.45 + 0.35 * Math.sin(t * 6); line(g, '#ffd0d4', 1, () => { arc(g, r + 8, -0.6, 0.6); arc(g, r + 8, 2.54, 3.74); }); },
  // Un film d'huile et ses gouttes.
  huile: (g, r, t) => { g.globalAlpha = 0.75; g.strokeStyle = '#e8ad22'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 30; i++) { const a = (i / 30) * TAU, q = r + 3.4 + 1.1 * Math.sin(a * 4 + t * 3); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.stroke(); g.globalAlpha = 1; orbit(g, 3, r + 6.5, t, () => { dot(g, 0, 0, 2.3, '#8a5b06'); dot(g, 0, 0, 1.6, '#ffd24f'); }); },
  // Un trou élargi, en vert.
  assistance: (g, r, t, c) => { for (let i = 0; i < 2; i++) { const u = (t * 0.7 + i / 2) % 1; g.globalAlpha = 1 - u; line(g, i ? '#c9f7d3' : c, 1.8, () => arc(g, r + 2 + 9 * (1 - u), 0, TAU)); } },
  // Le champ se charge : il se lèvera à l'arrêt.
  repulsion: (g, r, t, c) => { const u = (t * 0.9) % 1; g.globalAlpha = 1 - u; line(g, '#bfe0ff', 1.5, () => arc(g, r + 2 + 10 * u, 0, TAU)); g.globalAlpha = 1; orbit(g, 4, r + 4.5, t * 1.5, () => shape(g, [-2, -3, 3, 0, -2, 3], c)); },
  // Deux flèches qui se croisent.
  echange: (g, r, t) => { g.rotate(t * 1.7); for (let i = 0; i < 2; i++) { g.rotate(Math.PI); const c = i ? '#5fc9ff' : '#ff6fd0'; line(g, c, 2.3, () => arc(g, r + 4.4, 0.25, 2.3)); g.save(); g.rotate(2.3); g.translate(r + 4.4, 0); shape(g, [-3.2, 0, 3.2, 0, 0, 4.8], c); g.restore(); } },
  // Un éclat de chaque couleur.
  prisme: (g, r, t) => orbit(g, 6, r + 5, t * 0.8, (k) => { const z = 2.6 + 0.8 * Math.sin(t * 4 + k); shape(g, [-z, 0, 0, -z * 0.7, z, 0, 0, z * 0.7], ['#ff5f6d', '#ffb347', '#ffe95c', '#63e07a', '#5ab7ff', '#b987ff'][k]); }),
};
/** `prep` : en préparation, encore sans effet. Un anneau pointillé et deux lames repliées ; actif, l'ombre d'Assassin prend le relais. */
export function drawAura(g: G, id: PowerId, x: number, y: number, r: number, t: number, prep = false) {
  const f = DRAW[id]; if (!f && id !== 'assassin') return; if (CALM.matches) t = 0.4; g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round';
  if (id === 'assassin') {
    if (prep) { g.setLineDash([3, 4]); g.lineDashOffset = -t * 7; line(g, '#c9a2ff', 1.8, () => arc(g, r + 6, 0, TAU)); g.setLineDash([]); g.globalAlpha = 0.85 + 0.15 * Math.sin(t * 3.5); orbit(g, 2, r + 6, t * 0.8, () => { g.rotate(Math.PI / 2); g.scale(1.45, 1.45); shape(g, BLADE, '#8b5cf0'); }); }
    else orbit(g, 3, r + 6.5, -t * 2.2, () => { g.rotate(-Math.PI / 2); shape(g, BLADE, '#f0e4ff'); });
  } else f!(g, r, t, POWERS[id].color);
  g.restore();
}
