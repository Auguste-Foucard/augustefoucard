/**
 * Caméra des grands terrains. La balle garde une taille confortable ; la vue la suit en douceur, regarde un peu en avant, et recule sur demande.
 * Les terrains ordinaires tiennent sur un écran : ils n'ont pas de caméra.
 */
import { sizeOf, type Course, type V } from '../shared/course.ts';
import { BALL_R } from '../shared/physics.ts';
import type { View } from './render.ts';

/** Décor peint autour du terrain, en unités. */
export const PAD = 110;
export class Camera {
  c: Course; /** échelle de jeu, échelle qui montre tout, échelle du décor peint */ near = 1; all = 1; base = 1;
  private x: number; private y: number; private s = 0; private w = 1; private h = 1; private top = 0; private fh = 1; /** boîte du terrain */ private box: number[];
  /** vue d'ensemble demandée */ wide = false; /** vue choisie aux doigts */ hand: { x: number; y: number; s: number } | null = null;
  constructor(c: Course) { this.c = c; const X = c.outline.map((p) => p[0]), Y = c.outline.map((p) => p[1]); this.box = [Math.min(...X) - 16, Math.min(...Y) - 16, Math.max(...X) + 16, Math.max(...Y) + 18]; this.x = c.start[0]; this.y = c.start[1]; }
  /** Place disponible à l'écran : largeur, hauteur, haut du terrain et sa hauteur utile. */
  fit(w: number, h: number, top: number, fh: number) {
    this.w = w; this.h = h; this.top = top; this.fh = fh; const [a, b, c, d] = this.box; this.near = Math.min((w - 4) / 344, fh / 560) * 1.12; this.all = Math.min((w - 4) / (c - a), fh / (d - b)); if (!this.s) { this.s = this.all; this.x = (a + c) / 2; this.y = (b + d) / 2; } }
  /** Point à regarder devant une balle posée : le chemin du terrain, sinon le trou. */
  ahead(x: number, y: number): V {
    const l = this.c.guide ?? [this.c.start, this.c.hole]; let best = 0, bd = Infinity; l.forEach(([a, b], i) => { const d = (a - x) ** 2 + (b - y) ** 2; if (d < bd) { bd = d; best = i; } });
    let left = 190, px = x, py = y; for (let i = best + 1; i < l.length; i++) { const d = Math.hypot(l[i][0] - px, l[i][1] - py); if (d >= left) return [px + ((l[i][0] - px) * left) / d, py + ((l[i][1] - py) * left) / d]; left -= d; [px, py] = l[i]; } return [px, py];
  }
  /** Avance d'une image vers ce qu'il faut montrer. `speed` : vitesse de la balle suivie, 0 à l'arrêt. */
  step(dt: number, to: { x: number; y: number; speed: number; /** balle à garder à l'écran quoi qu'il arrive */ keep?: V } | null) {
    const [a, b, c, d] = this.box; let X = (a + c) / 2, Y = (b + d) / 2, S = this.all, k = 3.6;
    if (this.hand) { ({ x: X, y: Y, s: S } = this.hand); k = 24; } else if (!this.wide && to) { X = to.x; Y = to.y; S = this.near * (1 - 0.2 * Math.min(1, to.speed / 1100)); if (to.speed > 30) k = 7; }
    // Le bord du terrain reste au bord de l'écran ; s'il est plus étroit, il est centré.
    const hold = (q: number, lo: number, hi: number, half: number) => (hi - lo <= half * 2 ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, q))); X = hold(X, a, c, this.w / 2 / S); Y = hold(Y, b, d, this.fh / 2 / S);
    const e = 1 - Math.exp(-dt * k); this.s *= (S / this.s) ** (1 - Math.exp(-dt * (this.hand ? 24 : 3.2))); this.x += (X - this.x) * e; this.y += (Y - this.y) * e;
    // Une balle très rapide, ou une image en retard : la vue ne la perd jamais.
    if (to?.keep && !this.hand && !this.wide) { const [u, v] = to.keep, p = Math.max(0, this.w / 2 / this.s - 26), q = Math.max(0, this.fh / 2 / this.s - 26); this.x = Math.max(u - p, Math.min(u + p, this.x)); this.y = Math.max(v - q, Math.min(v + q, this.y)); }
  }
  /** Saut immédiat, sans mouvement. */ snap(x: number, y: number) { this.x = x; this.y = y; this.s = this.near; }
  view(): View { const s = this.s; return { s, ox: this.w / 2 - s * this.x, oy: this.top + this.fh / 2 - s * this.y, w: this.w, h: this.h }; }
  /** Décor peint une fois pour toutes : dimensions en points d'écran. */
  world(): View { const [w, h] = sizeOf(this.c), s = this.near; this.base = s; return { s, ox: PAD * s, oy: PAD * s, w: (w + 2 * PAD) * s, h: (h + 2 * PAD) * s }; }
  /** Transformation du décor peint pour cette image. */
  css(jx: number, jy: number): string { const s = this.s, v = this.view(); return `translate3d(${(v.ox - PAD * s + jx).toFixed(2)}px,${(v.oy - PAD * s + jy).toFixed(2)}px,0) scale(${(s / this.base).toFixed(5)})`; }
  /** Pincement ou glissement à deux doigts : le point tenu reste sous les doigts. */
  grab(px: number, py: number, qx: number, qy: number, zoom: number) {
    const h = (this.hand ??= { x: this.x, y: this.y, s: this.s }), v = this.view(), s0 = h.s, mid = this.top + this.fh / 2; void v; const s = Math.max(this.all * 0.92, Math.min(this.near * 1.35, s0 * zoom)), wx = h.x + (px - this.w / 2) / s0, wy = h.y + (py - mid) / s0;
    h.s = s; h.x = wx - (qx - this.w / 2) / s; h.y = wy - (qy - mid) / s; const [a, b, c, d] = this.box; h.x = Math.max(a, Math.min(c, h.x)); h.y = Math.max(b, Math.min(d, h.y)); this.wide = false;
  }
  get ball() { return this.s * BALL_R * 2; }
}
