// Les gommettes : on les décolle vraiment (pli du papier par réflexion autour de la ligne de pli, légère résistance,
// craquement de l'adhésif, petite vibration), puis on les colle dans le carnet. Chacune devient aussi une étoile.
import { G, SAVE, save } from './engine.js';
import { stroke, fill, blob, handText, INK, NIGHT, ink } from './ink.js';
import { glow, burst, ribbon, hsl, Particles } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { TAU, clamp, lerp, rand, easeOut, noise2, dist } from './util.js';

export const GOM = {
  soleil: { h: 44, label: 'le soleil de la lettre', sky: [-0.55, -0.15], hues: [44, 30, 18] },
  cafe: { h: 26, label: 'le premier café', sky: [-0.15, -0.5], hues: [40, 30, 22] },
  pluie: { h: 200, label: 'la pluie dans la main', sky: [0.3, -0.32], hues: [198, 186, 150] },
  chat: { h: 346, label: 'le chat trempé', sky: [0.55, 0.12], hues: [346, 12, 24] },
  flaque: { h: 188, label: 'la piscine des flaques', sky: [0.4, 0.5], hues: [188, 172, 204] },
  chien: { h: 92, label: 'un chien nommé Cookie', sky: [0.0, 0.64], hues: [92, 48, 70] },
  ami: { h: 278, label: 'écrire à Nélya', sky: [-0.48, 0.44], hues: [278, 300, 250] },
  ciel: { h: 228, label: 'astronaute, finalement', sky: [-0.06, 0.08], hues: [228, 44, 200] },
  // troisième partie : chaque scène peut fournir l'icône (GOM.id.icon = (ctx) => …, coordonnées normalisées, rayon 1)
  rire: { h: 335, label: 'rire avec Nélya', sky: [-0.82, 0.12], hues: [335, 290, 20] },
  pousse: { h: 118, label: 'une pousse, un jour gris', sky: [0.76, -0.56], hues: [118, 90, 150] },
  bulles: { h: 170, label: 'des bulles pour rien', sky: [0.82, 0.38], hues: [170, 200, 290, 330] },
  oranges: { h: 30, label: 'les oranges de Mme Rose', sky: [-0.76, -0.62], hues: [30, 44, 16] },
  gateau: { h: 2, label: 'une part pour le voisin', sky: [0.1, -0.84], hues: [2, 340, 44] },
  danse: { h: 255, label: 'danser tout seul', sky: [-0.3, 0.86], hues: [255, 300, 200] },
  nuages: { h: 212, label: 'les nuages qui ressemblent', sky: [0.46, 0.86], hues: [212, 190, 240] },
  couchant: { h: 312, label: 'les couleurs du soir', sky: [0.88, -0.1], hues: [312, 20, 44, 260] },
};
/** Ce qu'on retrouve en touchant une gommette dans le carnet : une phrase, comme une légende de photo. */
export const MEMO = {
  soleil: 'Le soleil dessiné par l’enfant que j’étais.', cafe: 'Le premier café qu’on boit vraiment.', pluie: 'La pluie froide au creux de la main.',
  chat: 'Un chat trempé qui ronronnait quand même.', flaque: 'Des bottes jaunes et la plus belle des piscines.', chien: 'Un chien qui n’était pas à moi. Il s’appelait Cookie.',
  ami: 'Le message qu’on n’osait plus envoyer.', ciel: 'Allongé sur le toit, un peu astronaute.', rire: 'On a ri comme à dix ans.', pousse: 'Un jour gris, une graine quand même.',
  bulles: 'Des bulles, juste pour les regarder éclater.', oranges: 'Les oranges de Mme Rose, rattrapées une à une.', gateau: 'Une part de gâteau pour le voisin du dessous.',
  danse: 'Danser dans le salon, sans personne pour regarder.', nuages: 'Une baleine, un dragon, une fusée : les nuages.', couchant: 'Le ciel du soir, colorié du bout du doigt.',
};
const LINE = '#2c2542';

/** Petit dessin imprimé sur la gommette (coordonnées normalisées, rayon 1). */
function icon(ctx, type, R) {
  ctx.save(); ctx.scale(R, R); ctx.strokeStyle = LINE; ctx.fillStyle = LINE; ctx.lineWidth = 0.07; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (GOM[type]?.icon) { GOM[type].icon(ctx); ctx.restore(); return; }
  const P = (fn) => { ctx.beginPath(); fn(ctx); ctx.stroke(); };
  const eye = (x, y, r = 0.055) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
  if (type === 'soleil') {
    ctx.beginPath(); ctx.arc(0, 0.02, 0.4, 0, TAU); ctx.stroke();
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU - 0.3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 0.52, Math.sin(a) * 0.52); ctx.lineTo(Math.cos(a) * 0.66, Math.sin(a) * 0.66); ctx.stroke(); }
    eye(-0.14, -0.05); eye(0.14, -0.05); ctx.beginPath(); ctx.arc(0, 0.04, 0.17, 0.35, Math.PI - 0.35); ctx.stroke();
  } else if (type === 'cafe') {
    ctx.beginPath(); ctx.moveTo(-0.38, -0.08); ctx.lineTo(-0.32, 0.36); ctx.quadraticCurveTo(0, 0.5, 0.32, 0.36); ctx.lineTo(0.38, -0.08); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0.46, 0.12, 0.13, -1.3, 1.5); ctx.stroke();
    P((c) => { c.moveTo(-0.12, -0.2); c.bezierCurveTo(-0.22, -0.32, -0.02, -0.4, -0.12, -0.55); c.moveTo(0.12, -0.2); c.bezierCurveTo(0.02, -0.32, 0.22, -0.4, 0.12, -0.55); });
    eye(-0.12, 0.1, 0.045); eye(0.12, 0.1, 0.045); ctx.beginPath(); ctx.arc(0, 0.16, 0.08, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (type === 'pluie') {
    ctx.beginPath(); ctx.moveTo(0, -0.55); ctx.bezierCurveTo(0.12, -0.3, 0.38, -0.05, 0.38, 0.14); ctx.arc(0, 0.14, 0.38, 0, Math.PI); ctx.bezierCurveTo(-0.38, -0.05, -0.12, -0.3, 0, -0.55); ctx.stroke();
    eye(-0.12, 0.1, 0.045); eye(0.12, 0.1, 0.045); ctx.beginPath(); ctx.arc(0, 0.17, 0.09, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.ellipse(0, 0.66, 0.3, 0.06, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  } else if (type === 'flaque') {
    ctx.beginPath(); ctx.ellipse(0, 0.32, 0.56, 0.17, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.ellipse(0, 0.32, 0.3, 0.08, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
    P((c) => { c.moveTo(-0.1, 0.12); c.quadraticCurveTo(-0.3, -0.2, -0.42, -0.08); c.moveTo(0.1, 0.12); c.quadraticCurveTo(0.3, -0.2, 0.42, -0.08); c.moveTo(0, 0.1); c.lineTo(0, -0.3); });
    for (const [x, y] of [[-0.44, -0.2], [0.44, -0.2], [0, -0.44], [-0.24, -0.46], [0.26, -0.44]]) { ctx.beginPath(); ctx.arc(x, y, 0.055, 0, TAU); ctx.fill(); }
    eye(-0.12, 0.3, 0.04); eye(0.12, 0.3, 0.04);
  } else if (type === 'chien') {
    ctx.beginPath(); ctx.arc(0, 0.04, 0.38, 0, TAU); ctx.stroke();
    P((c) => { c.moveTo(-0.3, -0.24); c.quadraticCurveTo(-0.66, -0.2, -0.56, 0.3); c.quadraticCurveTo(-0.4, 0.2, -0.34, 0.02); c.moveTo(0.3, -0.24); c.quadraticCurveTo(0.66, -0.2, 0.56, 0.3); c.quadraticCurveTo(0.4, 0.2, 0.34, 0.02); });
    eye(-0.14, -0.02); eye(0.14, -0.02); ctx.beginPath(); ctx.ellipse(0, 0.12, 0.08, 0.055, 0, 0, TAU); ctx.fill();
    P((c) => { c.moveTo(-0.12, 0.2); c.quadraticCurveTo(0, 0.3, 0.12, 0.2); }); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(0.02, 0.32, 0.05, 0.08, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1;
  } else if (type === 'ami') {
    P((c) => { c.moveTo(-0.55, 0.05); c.lineTo(0.55, -0.35); c.lineTo(0.05, 0.45); c.lineTo(-0.05, 0.12); c.closePath(); c.moveTo(-0.05, 0.12); c.lineTo(0.55, -0.35); c.moveTo(-0.05, 0.12); c.lineTo(-0.08, 0.36); c.lineTo(0.05, 0.45); });
    ctx.globalAlpha = 0.6; P((c) => { c.moveTo(-0.6, 0.38); c.quadraticCurveTo(-0.4, 0.2, -0.3, 0.42); c.quadraticCurveTo(-0.2, 0.6, -0.08, 0.5); }); ctx.globalAlpha = 1;
  } else if (type === 'ciel') {
    P((c) => { c.moveTo(0, -0.6); c.quadraticCurveTo(0.3, -0.3, 0.22, 0.22); c.lineTo(-0.22, 0.22); c.quadraticCurveTo(-0.3, -0.3, 0, -0.6); c.moveTo(-0.22, 0.04); c.lineTo(-0.4, 0.3); c.lineTo(-0.2, 0.22); c.moveTo(0.22, 0.04); c.lineTo(0.4, 0.3); c.lineTo(0.2, 0.22); c.moveTo(-0.1, 0.3); c.quadraticCurveTo(0, 0.6, 0.1, 0.3); });
    ctx.beginPath(); ctx.arc(0, -0.16, 0.1, 0, TAU); ctx.stroke(); eye(-0.05, -0.17, 0.03); eye(0.05, -0.17, 0.03);
    for (const [x, y] of [[-0.5, -0.4], [0.5, -0.5], [0.46, 0.5]]) { ctx.beginPath(); ctx.moveTo(x - 0.07, y); ctx.lineTo(x + 0.07, y); ctx.moveTo(x, y - 0.07); ctx.lineTo(x, y + 0.07); ctx.stroke(); }
  } else if (type === 'chat') { // la tête du chaton : ronde, joues duveteuses, oreilles arrondies, yeux doux, petite truffe, sourire en « w »
    ctx.beginPath(); ctx.moveTo(-0.44, 0.02); ctx.bezierCurveTo(-0.46, -0.3, 0.46, -0.3, 0.44, 0.02); ctx.bezierCurveTo(0.5, 0.18, 0.44, 0.3, 0.34, 0.33); ctx.quadraticCurveTo(0.2, 0.44, 0, 0.44); ctx.quadraticCurveTo(-0.2, 0.44, -0.34, 0.33); ctx.bezierCurveTo(-0.44, 0.3, -0.5, 0.18, -0.44, 0.02); ctx.stroke();
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sd * 0.42, -0.06); ctx.quadraticCurveTo(sd * 0.46, -0.36, sd * 0.36, -0.5); ctx.quadraticCurveTo(sd * 0.3, -0.55, sd * 0.24, -0.48); ctx.quadraticCurveTo(sd * 0.16, -0.36, sd * 0.1, -0.25); ctx.globalAlpha = 0.8; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke(); }
    ctx.save(); ctx.globalAlpha = 0.18; const g = ctx.createRadialGradient(0, 0.08, 0, 0, 0.08, 0.32); g.addColorStop(0, ctx.fillStyle); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0.08, 0.32, 0, TAU); ctx.fill(); ctx.restore(); // le masque, à peine
    for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 0.16, 0.06); ctx.scale(0.062, 0.075); ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.restore(); ctx.fill(); ctx.save(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(sd * 0.16 + 0.022, 0.035, 0.022, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(-0.045, 0.2); ctx.lineTo(0.045, 0.2); ctx.lineTo(0, 0.25); ctx.closePath(); ctx.fill();
    P((c) => { c.moveTo(0, 0.25); c.lineTo(0, 0.28); c.moveTo(-0.09, 0.29); c.quadraticCurveTo(-0.045, 0.34, 0, 0.28); c.quadraticCurveTo(0.045, 0.34, 0.09, 0.29); c.moveTo(0.3, 0.22); c.lineTo(0.56, 0.18); c.moveTo(0.3, 0.28); c.lineTo(0.54, 0.32); c.moveTo(-0.3, 0.22); c.lineTo(-0.56, 0.18); c.moveTo(-0.3, 0.28); c.lineTo(-0.54, 0.32); });
  }
  ctx.restore();
}

/** Une gommette posée ou tenue. o : rot, lift (0..1), a, faded (0..1), glowK */
export function drawSticker(ctx, x, y, R, type, o = {}) {
  const { rot = 0, lift = 0, a = 1, faded = 0, sx = 1, sy = 1 } = o; const h = GOM[type]?.h ?? 44; if (a <= 0.01) return;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y);
  if (lift > 0) { ctx.globalAlpha = a * 0.35 * lift; ctx.fillStyle = '#01030c'; ctx.beginPath(); ctx.ellipse(lift * 6, lift * 9, R * 1.02 * sx, R * 1.02 * sy, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = a; }
  ctx.rotate(rot); ctx.scale(sx * (1 + lift * 0.06), sy * (1 + lift * 0.06));
  body(ctx, R, type, h, faded);
  ctx.restore();
}
function body(ctx, R, type, h, faded = 0) {
  ctx.fillStyle = faded > 0.5 ? '#cfc6b4' : '#f6eddb'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
  ctx.fillStyle = `hsl(${h},${lerp(74, 22, faded)}%,${lerp(75, 62, faded)}%)`; ctx.beginPath(); ctx.arc(0, 0, R * 0.86, 0, TAU); ctx.fill();
  icon(ctx, type, R * 0.86);
  ctx.globalAlpha *= 0.35; ctx.strokeStyle = '#fff'; ctx.lineWidth = R * 0.07; ctx.beginPath(); ctx.arc(0, 0, R * 0.7, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
}
function halfPlane(ctx, mx, my, nx, ny, L = 4000) { const dx = -ny, dy = nx; ctx.beginPath(); ctx.moveTo(mx + dx * L, my + dy * L); ctx.lineTo(mx + dx * L + nx * L, my + dy * L + ny * L); ctx.lineTo(mx - dx * L + nx * L, my - dy * L + ny * L); ctx.lineTo(mx - dx * L, my - dy * L); ctx.closePath(); }

/** Support de papier glacé (découpe arrondie) sous une gommette encore collée. */
export function drawBacking(ctx, x, y, w, h, a = 1) {
  ctx.globalAlpha = a; ctx.fillStyle = '#e8dcc3'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 6); ctx.fill();
  ctx.globalAlpha = a * 0.5; ctx.strokeStyle = '#b8a98d'; ctx.lineWidth = 0.8; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.roundRect(x - w / 2 + 5, y - h / 2 + 5, w - 10, h - 10, 4); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
}

/**
 * Gommette qu'on décolle. A : point d'accroche sur le bord, P : point tiré. Le pli est la médiatrice de [AP] ;
 * la partie côté A se replie (réflexion) et montre le dos du papier, la partie côté P reste collée.
 */
export class Peel {
  constructor(x, y, R, type, o = {}) { Object.assign(this, { x, y, R, type, state: 'stuck', A: null, P: null, back: 0, tick: 0, onFree: null, hintA: -0.75, wob: 0, rot: 0, vx: 0, vy: 0, lift: 0, fx: x, fy: y }, o); this.idleLift = 0; }
  hits(p) { return dist(p.x, p.y, this.x, this.y) < this.R * 1.35; }
  down(p) {
    if (this.state === 'return' && this.hits(p)) { this.state = 'stuck'; this.tick = 0; } // on la reprend aussitôt, sans attendre qu'elle se recolle
    if (this.state === 'stuck' && this.hits(p)) {
      const d = dist(p.x, p.y, this.x, this.y); const a = d > this.R * 0.45 ? Math.atan2(p.y - this.y, p.x - this.x) : this.hintA;
      this.A = { x: this.x + Math.cos(a) * this.R, y: this.y + Math.sin(a) * this.R }; this.grab = { x: p.x, y: p.y }; this.P = { ...this.A }; this.state = 'peeling'; this.prog = 0; audio.paper(0.06); return true;
    }
    if (this.state === 'free' && dist(p.x, p.y, this.fx, this.fy) < this.R * 1.6) { this.held = true; this.off = { x: this.fx - p.x, y: this.fy - p.y }; return true; }
    return false;
  }
  move(p) {
    if (this.state === 'peeling') {
      const dx = p.x - this.grab.x, dy = p.y - this.grab.y; const k = 0.78; const Pn = { x: this.A.x + dx * k, y: this.A.y + dy * k };
      const sp = Math.hypot(Pn.x - this.P.x, Pn.y - this.P.y) / Math.max(G.dt, 0.008) / 600; this.P = Pn; audio.peel(sp);
      const d = Math.hypot(this.P.x - this.A.x, this.P.y - this.A.y); const prog = d / (2.3 * this.R); this.prog = prog;
      if (Math.floor(prog * 6) > this.tick) { this.tick = Math.floor(prog * 6); haptic('tick'); }
      if (prog >= 1) this.free(p);
    } else if (this.state === 'free' && this.held) { const nx = p.x + this.off.x, ny = p.y + this.off.y; this.vx = (nx - this.fx) / Math.max(G.dt, 0.008); this.vy = (ny - this.fy) / Math.max(G.dt, 0.008); this.fx = nx; this.fy = ny; }
  }
  free(p) {
    this.state = 'free'; this.held = true; this.fx = this.x; this.fy = this.y; this.off = { x: this.x - p.x, y: this.y - p.y }; this.lift = 0.4; this.pop = 1;
    audio.unstick(); haptic('soft'); this.onFree?.();
  }
  up(p) {
    if (this.state === 'peeling') { this.state = 'return'; this.from = { ...this.P }; this.rt = 0; }
    else if (this.state === 'free' && this.held) { this.held = false; this.onDrop?.(this.fx, this.fy, this); }
  }
  update(dt) {
    if (this.state === 'return') { this.rt += dt / 0.28; const k = easeOut(this.rt); this.P = { x: lerp(this.from.x, this.A.x, k), y: lerp(this.from.y, this.A.y, k) }; if (this.rt >= 1) { this.state = 'stuck'; this.tick = 0; audio.hiss({ f: 3800, q: 2, a: 0.05, dec: 0.03 }); } }
    if (this.state === 'free') { this.lift = lerp(this.lift, this.held ? 1 : 0.6, 1 - Math.exp(-dt * 8)); this.pop = Math.max(0, (this.pop || 0) - dt * 3); this.rot = lerp(this.rot, clamp(this.vx * 0.0009, -0.35, 0.35), 1 - Math.exp(-dt * 6)); this.vx *= Math.exp(-dt * 8); this.vy *= Math.exp(-dt * 8); }
    if (this.state === 'fly') { this.ft += dt / 0.55; const k = easeOut(this.ft); this.fx = lerp(this.from.x, this.to.x, k); this.fy = lerp(this.from.y, this.to.y, k) - Math.sin(k * Math.PI) * 30; this.lift = 1 - k; this.rot *= 0.9; if (this.ft >= 1) { this.state = 'placed'; this.onPlaced?.(); } }
    // la gommette encore collée soulève à peine son bord, comme une invitation
    this.idleLift = this.state === 'stuck' && this.invite ? (Math.sin(G.t * 2.2) * 0.5 + 0.5) * 0.12 : 0;
  }
  flyTo(x, y, done) { this.state = 'fly'; this.from = { x: this.fx, y: this.fy }; this.to = { x, y }; this.ft = 0; this.onPlaced = done; }
  draw(ctx) {
    const { R, type } = this; const h = GOM[type].h;
    if (this.state === 'stuck' && this.idleLift > 0.004) { const a = this.hintA; this.drawPeel(ctx, { x: this.x + Math.cos(a) * R, y: this.y + Math.sin(a) * R }, { x: this.x + Math.cos(a) * R * (1 - this.idleLift * 2.2), y: this.y + Math.sin(a) * R * (1 - this.idleLift * 2.2) }); return; }
    if (this.state === 'stuck') { drawSticker(ctx, this.x, this.y, R, type); return; }
    if (this.state === 'peeling' || this.state === 'return') { this.drawPeel(ctx, this.A, this.P); return; }
    const s = 1 + (this.pop || 0) * 0.12 * Math.sin((1 - this.pop) * 9);
    const fr = this.state === 'fly' ? lerp(R, 30, easeOut(this.ft)) : R; // elle rétrécit pour se poser dans son rond
    drawSticker(ctx, this.fx, this.fy, fr, type, { rot: this.rot, lift: this.lift, sx: s, sy: 2 - s });
  }
  drawPeel(ctx, A, P) {
    const { x, y, R, type } = this; const h = GOM[type].h; const d = Math.hypot(P.x - A.x, P.y - A.y);
    if (d < 0.5) { drawSticker(ctx, x, y, R, type); return; }
    const nx = (P.x - A.x) / d, ny = (P.y - A.y) / d; const mx = (A.x + P.x) / 2, my = (A.y + P.y) / 2;
    // partie encore collée
    ctx.save(); halfPlane(ctx, mx, my, nx, ny); ctx.clip(); ctx.translate(x, y); body(ctx, R, type, h); ctx.restore();
    // ombre portée du rabat
    const s = (x - mx) * nx + (y - my) * ny; const cx = x - 2 * s * nx, cy = y - 2 * s * ny; // centre réfléchi
    ctx.save(); halfPlane(ctx, mx, my, nx, ny); ctx.clip(); ctx.globalAlpha = 0.28; ctx.fillStyle = '#01030c'; ctx.beginPath(); ctx.arc(cx + nx * 4, cy + ny * 5, R, 0, TAU); ctx.fill(); ctx.restore();
    // rabat : le dos de la gommette (papier), ombré depuis le pli
    ctx.save(); halfPlane(ctx, mx, my, nx, ny); ctx.clip(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
    const gr = ctx.createLinearGradient(mx, my, mx + nx * R * 1.6, my + ny * R * 1.6); gr.addColorStop(0, '#fbf5e9'); gr.addColorStop(0.35, '#ece2cd'); gr.addColorStop(1, '#cdbfa3');
    ctx.fillStyle = gr; ctx.fillRect(mx - R * 4, my - R * 4, R * 8, R * 8);
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(mx - ny * R * 2, my + nx * R * 2); ctx.lineTo(mx + ny * R * 2, my - nx * R * 2); ctx.stroke();
    ctx.restore();
  }
}

// ---------- Carnet ----------
export const SLOTS = [[140, 94], [260, 94], [140, 192], [260, 192], [140, 290], [260, 290], [140, 388], [260, 388]]; // relatifs au haut de la page
export const ORDER = ['soleil', 'cafe', 'pluie', 'chat', 'flaque', 'chien', 'ami', 'ciel', 'rire', 'pousse', 'bulles', 'oranges', 'gateau', 'danse', 'nuages', 'couchant'];
export const PER_PAGE = 8; export const PAGES = Math.ceil(ORDER.length / PER_PAGE);
export const pageOf = (id) => Math.floor(Math.max(0, ORDER.indexOf(id)) / PER_PAGE);
export function slotOf(id) { const i = ORDER.indexOf(id); return SLOTS[(i < 0 ? SAVE.gom.length : i) % PER_PAGE]; }
const PAGE_TITLE = ['mes gommettes', 'et encore'];
/** Page du carnet : fond nuit un peu plus clair, trait crème, emplacements en pointillés, légendes manuscrites. */
export function drawPage(ctx, top, { a = 1, writeK = {}, except, page = 0 } = {}) {
  ctx.globalAlpha = a; const H = 500;
  const pg = `M44 ${top + 6} Q44 ${top} 50 ${top} L352 ${top} Q358 ${top} 358 ${top + 8} L356 ${top + H - 6} Q356 ${top + H} 350 ${top + H} L48 ${top + H} Q42 ${top + H} 42 ${top + H - 8} Z`;
  fill(ctx, pg, '#0f1a3d', a); stroke(ctx, pg, { w: 1.4, a });
  stroke(ctx, `M62 ${top + 4} L62 ${top + H - 4}`, { w: 1, a: a * 0.4 });
  handText(ctx, PAGE_TITLE[page] || 'mes gommettes', 84, top + 44, { size: 19, font: 'Schoolbell', color: INK, a: a * 0.75, seed: 4, jitter: 1.2 });
  stroke(ctx, `M300 ${top + 26} l4 10 l10 1 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 l10 -1 z`, { w: 1, a: a * 0.6 });
  SLOTS.forEach(([sx, sy], j) => {
    const i = page * PER_PAGE + j; const id = ORDER[i]; const has = id && SAVE.gom.some((g) => g.id === id) && id !== except;
    if (!has) { ctx.globalAlpha = a * 0.4; ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(sx, top + sy, 32, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; return; }
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, sx, top + sy, 70, GOM[id].h, a * 0.22); ctx.globalCompositeOperation = 'source-over';
    drawSticker(ctx, sx, top + sy, 30, id, { a, rot: noise2(i, 2) * 0.2 });
    const wk = writeK[id] ?? 1; if (wk > 0) { const lbl = GOM[id].label; ctx.save(); ctx.font = '17px Caveat, cursive'; const w0 = ctx.measureText(lbl).width, fs = Math.min(17, 17 * 108 / w0), w = w0 * fs / 17; ctx.beginPath(); ctx.rect(sx - w / 2 - 4, top + sy + 34, (w + 8) * wk, 28); ctx.clip(); handText(ctx, lbl, sx - w / 2, top + sy + 52, { size: fs, font: 'Caveat', color: INK, a: a * 0.85, seed: i * 5, jitter: 0.6 }); ctx.restore(); }
  });
  ctx.globalAlpha = 1;
}

// ---------- Ciel (constellation) ----------
const DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']; const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const dateLabel = (ms) => { const d = new Date(ms); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`; };
/** Étoiles du ciel personnel : une par gommette, plus une petite pour chaque moment revécu. Liées par des fils de lumière. */
export function skyStars() {
  const out = SAVE.gom.map((g) => ({ id: g.id, x: GOM[g.id]?.sky[0] ?? 0, y: GOM[g.id]?.sky[1] ?? 0, h: GOM[g.id]?.h ?? 44, big: 1, t: g.t }));
  SAVE.stars.forEach((s, i) => out.push({ id: s.id, x: s.x, y: s.y, h: GOM[s.id]?.h ?? 44, big: 0.5, t: s.t }));
  return out;
}
export function drawSky(ctx, cx, cy, sc, a = 1, { reveal = 1, sel = -1 } = {}) {
  const st = skyStars(); const t = G.t; const big = st.filter((s) => s.big === 1);
  ctx.globalCompositeOperation = 'lighter';
  if (big.length > 1) { const pts = []; for (let i = 0; i < big.length - 1; i++) { const A = big[i], B = big[i + 1]; for (let k = 0; k <= 16; k++) { const u = k / 16; const w = Math.sin(u * Math.PI) * (6 + 3 * Math.sin(t * 0.8 + i)); pts.push({ x: cx + lerp(A.x, B.x, u) * sc + Math.sin(u * 7 + t + i) * w * 0.4, y: cy + lerp(A.y, B.y, u) * sc + Math.cos(u * 5 + t * 0.7) * w * 0.4, f: clamp(reveal * big.length - i - u, 0, 1) }); } }
    ribbon(ctx, pts, { width: 0.7, alpha: a * 0.7, strands: 1, t, hueOf: (u) => lerp(big[0].h, big[big.length - 1].h, u) }); }
  st.forEach((s, i) => { const k = clamp(reveal * st.length - i, 0, 1) * a; if (k <= 0) return; const x = cx + s.x * sc, y = cy + s.y * sc; const tw = 0.8 + 0.2 * Math.sin(t * 2 + i * 1.7);
    glow(ctx, x, y, (s.big ? 40 : 18) * tw, s.h, 0.35 * k); glow(ctx, x, y, (s.big ? 10 : 5) * tw, s.h, 0.9 * k);
    ctx.globalAlpha = k * 0.9; ctx.strokeStyle = hsl(s.h, 90); ctx.lineWidth = 1; const r = (s.big ? 9 : 5) * tw; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
    if (i === sel) { glow(ctx, x, y, 60, s.h, 0.3 * k); } });
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
}
