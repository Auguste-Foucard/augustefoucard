// Boire une gorgée : la même chorégraphie pour tout le monde (le café seul, le café avec Nélya, le café machinal du
// pilote automatique), et le petit solveur qui garde la main accrochée à l'anse.
//
// La gorgée : on inspire (les épaules montent à peine), la main se referme sur l'anse, la tasse monte en arc doux (le
// coude se plie peu à peu), la tête descend à sa rencontre, les yeux se ferment, la tasse s'incline contre les lèvres,
// une gorgée (on avale), la tasse se redresse, redescend, se repose ; on expire (les épaules retombent), un sourire.
//
// La main : la tasse est accrochée rigidement à la main (jamais l'inverse) ; la main est dans le prolongement de
// l'avant-bras, à un petit pli de poignet près (borné). Si la pose voulue demanderait un poignet cassé, c'est la tasse
// qui s'incline un peu moins, et c'est son bord, pas l'anse, qui reste contre les lèvres.
import { clamp, lerp, smooth, easeInOut } from './util.js';

const PI = Math.PI;
/** Durées des temps de la gorgée (secondes). */
export const SIPT = { settle: 0.35, up: 1.3, near: 0.45, tip: 0.55, drink: 1.0, untip: 0.5, down: 1.25, after: 1.3 };
const T = (() => { let a = 0; const o = {}; for (const k of Object.keys(SIPT)) { o[k] = a; a += SIPT[k]; } o.end = a; return o; })();
export const SIP_END = T.end;
/** Les instants marquants (pour le son et le toucher). */
export const SIP_EV = { gulp: T.drink + 0.4, lip: T.tip + 0.1, down: T.after, sigh: T.down + 0.5 }; /* on expire en reposant la tasse, les yeux encore fermés */

/**
 * Où en est la gorgée au temps t (0 → SIP_END). Renvoie des valeurs de 0 à 1 :
 * up (la tasse, de sa place jusqu'aux lèvres), tip (inclinaison contre les lèvres), head (la tête qui va à la tasse),
 * eyes (fermeture des yeux), savor (le sourire de satisfaction), sh (les épaules : + inspire, − expire), gulp (on avale).
 */
export function sipCurve(t) {
  if (!(t > 0) || t >= T.end) return { up: 0, tip: 0, head: 0, eyes: 0, savor: t >= T.end ? 1 : 0, sh: 0, gulp: 0, t };
  const up = t < T.up ? -0.025 * Math.sin(clamp(t / T.up, 0, 1) * PI) /* un petit élan : la main serre l'anse */
    : t < T.tip ? easeInOut((t - T.up) / (T.tip - T.up)) * 0.93 + 0.07 * smooth(T.near, T.tip, t)
      : t < T.down ? 1 : 1 - easeInOut((t - T.down) / SIPT.down);
  const tip = t < T.tip ? 0 : t < T.drink ? easeInOut((t - T.tip) / SIPT.tip) : t < T.untip ? 1 - 0.06 * Math.sin(((t - T.drink) / SIPT.drink) * PI) : t < T.down ? 1 - easeInOut((t - T.untip) / SIPT.untip) : 0;
  const head = smooth(T.up + 0.6, T.tip + 0.15, t) * (1 - smooth(T.untip + 0.2, T.after - 0.15, t));
  const eyes = smooth(T.near - 0.45, T.tip + 0.25, t) * (1 - smooth(T.after + 0.35, T.end - 0.1, t));
  const savor = smooth(T.untip, T.after + 0.4, t);
  const sh = 0.7 * smooth(0, T.tip, t) - 1.15 * smooth(T.down + 0.3, T.after + 0.5, t) + 0.45 * smooth(T.after + 0.5, T.end, t);
  const gulp = Math.max(0, Math.sin(clamp((t - SIP_EV.gulp + 0.18) / 0.36, 0, 1) * PI));
  return { up, tip, head, eyes, savor, sh, gulp, t };
}

/** Une gorgée en cours (horloge propre) ; on peut l'interrompre : tout revient alors en douceur au repos. */
export class Sip {
  constructor() { this.t = 0; this.on = false; this.ab = null; this.v = sipCurve(0); this.fired = {}; }
  start() { this.t = 0.001; this.on = true; this.ab = null; this.fired = {}; }
  /** Relâché en chemin : la tasse redescend d'où elle est (elle ne finit pas sa course vers les lèvres). */
  abort() { if (!this.on || this.ab) return; if (this.t > T.drink) return; /* déjà bue : on laisse finir */ this.ab = { from: { ...this.v }, k: 1 }; }
  get busy() { return this.on; }
  /** Avance la gorgée ; renvoie les événements franchis (gulp, lip, down, sigh). */
  update(dt) {
    const ev = [];
    if (this.ab) { this.ab.k = Math.max(0, this.ab.k - dt / 1.1); const k = easeInOut(this.ab.k), f = this.ab.from;
      this.v = { up: f.up * k, tip: f.tip * k, head: f.head * k, eyes: f.eyes * k, savor: 0, sh: f.sh * k, gulp: 0, t: 0 }; if (this.ab.k <= 0) { this.ab = null; this.on = false; ev.push('down'); } return ev; }
    if (!this.on) { this.v = sipCurve(0); return ev; }
    const t0 = this.t; this.t += dt; for (const k in SIP_EV) if (t0 < SIP_EV[k] && this.t >= SIP_EV[k] && !this.fired[k]) { this.fired[k] = true; ev.push(k); }
    if (this.t >= T.end) { this.on = false; this.t = 0; }
    this.v = sipCurve(this.on ? this.t : T.end); return ev;
  }
}

const rot = (a, x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
function ikEl(sx, sy, tx, ty, a, b, bend) { const dx = tx - sx, dy = ty - sy; const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.5, a + b - 0.5); const th = Math.atan2(dy, dx); const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)); return [sx + Math.cos(th + bend * al) * a, sy + Math.sin(th + bend * al) * a]; }

/**
 * La main qui tient une tasse par l'anse (tout dans le repère du personnage, tourné vers +x).
 * o : sh (épaule), ua, fa (segments), bend (sens du coude), pin (le point de la tasse qui doit être à un endroit
 * précis : son bord contre les lèvres, ou son pied sur la soucoupe), pinCup (ce point, dans le repère de la tasse),
 * rot (inclinaison voulue de la tasse), grip (l'anse, repère de la tasse), hand (où passe l'anse dans la main, repère
 * de la main), a0 (angle de la main par rapport à la tasse), flex (pli maximal du poignet), prev (le poignet précédent,
 * pour partir de là), minReach (distance minimale épaule → poignet).
 * Renvoie { wr (poignet), el (coude), a (angle de la main), rot (inclinaison réelle de la tasse), base (pied de la tasse), flex }.
 */
export function holdCup(o) {
  const { sh, ua, fa, bend = 1, pin, pinCup, grip, hand, a0, flex = 0.6 } = o; const mx = ua + fa - 1.05;
  const want = o.rot + a0; let a = want, r = o.rot, wr = o.prev ? [...o.prev] : null, el, f = 0; /* prev : le poignet de l'image d'avant (pas de saut d'une image à l'autre) */
  /* on cherche le poignet : la main en découle (avant-bras + petit pli borné), la tasse découle de la main, et son bord
     doit être là où on le veut ; on corrige le poignet peu à peu (amorti), quelques passes suffisent */
  for (let i = 0; i < 24; i++) {
    const pc = rot(r, pinCup[0] - grip[0], pinCup[1] - grip[1]); const g = [pin[0] - pc[0], pin[1] - pc[1]];
    const hg = rot(a, hand[0], hand[1]); let w = [g[0] - hg[0], g[1] - hg[1]];
    const dx = w[0] - sh[0], dy = w[1] - sh[1], d = Math.hypot(dx, dy); if (d > mx) w = [sh[0] + (dx * mx) / d, sh[1] + (dy * mx) / d];
    else if (o.minReach && d < o.minReach) { /* jamais le poignet replié contre l'épaule ; près de l'épaule la direction est instable (un rien la
      fait tourner d'un côté ou de l'autre : la tasse sautait), on la ramène donc vers « en avant et en bas », le pli naturel du coude */
      const k = smooth(0.35, 1, d / o.minReach), ux = lerp(0.68, dx / (d || 1), k), uy = lerp(0.73, dy / (d || 1), k), l = Math.hypot(ux, uy) || 1;
      w = [sh[0] + (ux / l) * o.minReach, sh[1] + (uy / l) * o.minReach]; }
    wr = wr ? [lerp(wr[0], w[0], 0.55), lerp(wr[1], w[1], 0.55)] : w;
    el = ikEl(sh[0], sh[1], wr[0], wr[1], ua, fa, bend); const fArm = Math.atan2(wr[1] - el[1], wr[0] - el[0]);
    /* le pli du poignet : borné, mais en douceur (tanh) — un butoir sec fait osciller la recherche d'une passe à l'autre,
       et la tasse tremblait quand elle se redressait contre les lèvres ; la main suit aussi avec un peu d'amorti */
    let dA = (want - fArm) % (2 * PI); if (dA > PI) dA -= 2 * PI; if (dA < -PI) dA += 2 * PI; f = flex * Math.tanh(dA / flex); a = lerp(a, fArm + f, 0.6); r = a - a0;
  }
  el = ikEl(sh[0], sh[1], wr[0], wr[1], ua, fa, bend);
  const hg = rot(a, hand[0], hand[1]); const g = [wr[0] + hg[0], wr[1] + hg[1]]; const gb = rot(r, -grip[0], -grip[1]);
  return { wr, el, a, rot: r, grip: g, base: [g[0] + gb[0], g[1] + gb[1]], flex: f };
}
/**
 * Le personnage (hero.js) tient une tasse par l'anse, de la main du dessus : le bord côté lèvres de la tasse doit être
 * en W (monde), incliné de W.rot. o : rim (ce bord) et grip (l'anse dans le poing), en unités du monde, repère de la tasse
 * (origine au milieu du pied) ; a0, flex, prev, minReach (voir holdCup) ; w (poids de la saisie, 0 → 1).
 * Pose la main (cible, poing, angle) et renvoie { base (pied de la tasse, monde), rot, wr, flex }.
 */
export function heroHold(h, W, o) {
  const s = h.s, fl = h.flip || 1, HS = 11.5;
  const R = holdCup({ sh: h.J.shB, ua: 22, fa: 21, bend: h.cur.eb ?? 1, pin: h.toLocal(W.x, W.y), pinCup: [o.rim[0] / s, o.rim[1] / s], grip: [o.grip[0] / s, o.grip[1] / s], hand: [(1.0 - 0.12) * HS, 0.02 * HS], rot: fl * W.rot, a0: o.a0, flex: o.flex ?? 0.6, prev: o.prev, minReach: o.minReach });
  /* le bout du tube de la manche est un peu en retrait du poignet dessiné */
  const fArm = Math.atan2(R.wr[1] - R.el[1], R.wr[0] - R.el[0]); const end = h.toWorld([R.wr[0] - Math.cos(fArm) * 0.78, R.wr[1] - Math.sin(fArm) * 0.78]);
  h.grab('b', end.x, end.y, o.w ?? 1); h.setHand('b', 'grip'); h.handAim = { ...(h.handAim || {}), b: R.a };
  return { base: h.toWorld(R.base), rot: fl * R.rot, wr: R.wr, flex: R.flex };
}
export const lerpAng = (a, b, t) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * t; };
export { lerp };
