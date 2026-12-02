// Un personnage (ou des mains, un objet) : une illustration de base + ses variantes.
// Les variantes « visage » se posent par-dessus la base ; les variantes « plein calque » la remplacent.
// Fondus enchaînés entre expressions, clignements, respiration, flou, souvenir sépia.
import { draw, blurred, sepia } from '../assets.js';

export class Character {
  constructor(game, baseId, { variants = [], zoom = 1 } = {}) {
    this.game = game; this.baseId = baseId; this.names = variants; this.zoom = zoom;
    this.v = {}; this.cur = null; this.prev = null; this.k = 1;
    this.blinkT = 2 + Math.random() * 3; this.alpha = 1; this.dx = 0; this.dy = 0;
    this.breathe = 0.006; this.period = 3.8 + Math.random();
  }
  async load() {
    const A = this.game.assets;
    this.base = await A.get(this.baseId, { zoom: this.zoom });
    for (const n of this.names) {
      const v = await A.get(this.baseId + '~' + n, { zoom: this.zoom });
      // une variante pas encore dessinée ne recouvre jamais une vraie illustration
      this.v[n] = v.placeholder && !this.base.placeholder ? null : v;
    }
    return this;
  }
  get box() { return this.base; }
  anchor(name) { const a = this.base.ancres[name]; return a ? (a.length === 4 ? [a[0] + a[2] / 2 + this.dx, a[1] + a[3] / 2 + this.dy] : [a[0] + this.dx, a[1] + this.dy]) : [this.base.x + this.base.w / 2 + this.dx, this.base.y + this.dy]; }
  set(expr) {
    if (expr === this.cur) return;
    this.prev = this.cur; this.cur = expr; this.k = 0;
  }
  update(dt) {
    this.k = Math.min(1, this.k + dt / 0.35);
    this.blinkT -= dt;
    if (this.blinkT < -0.13) this.blinkT = 2.8 + Math.random() * 3.6;
  }
  layer(name) { return name ? this.v[name] : null; }
  draw(g, { blur = 0, ghost = 0, alpha = 1 } = {}) {
    const a = this.alpha * alpha;
    if (a <= 0.005 || !this.base) return;
    const t = this.game.time;
    const b = this.base;
    const pivot = [b.x + b.w / 2, b.y + b.h];
    g.save();
    g.translate(this.dx, this.dy);
    g.translate(pivot[0], pivot[1]);
    g.scale(1, 1 + Math.sin((t * 6.283) / this.period) * this.breathe);
    g.translate(-pivot[0], -pivot[1]);
    const one = (img, al) => {
      if (!img || al <= 0.005) return;
      g.globalAlpha = a * al;
      if (ghost) { g.globalAlpha = a * al * ghost; g.drawImage(sepia(img), img.x, img.y, img.w, img.h); return; }
      if (blur > 0.02) g.drawImage(blurred(img), img.x, img.y, img.w, img.h);
      if (blur < 0.98) { g.globalAlpha = a * al * (blur > 0.02 ? 1 - blur : 1); g.drawImage(img.c, img.x, img.y, img.w, img.h); }
    };
    const full = (n) => { const l = this.layer(n); return l && !(l.spec.patch) ? l : null; };
    const patch = (n) => { const l = this.layer(n); return l && l.spec.patch ? l : null; };
    // corps : base, ou variante « plein calque »
    const fc = full(this.cur), fp = full(this.prev);
    if (fc || fp) { one(fp || b, 1 - this.k); one(fc || b, this.k); } else one(b, 1);
    // visage
    one(patch(this.prev), 1 - this.k);
    one(patch(this.cur), this.k);
    // clignement (sauf yeux déjà fermés)
    if (this.blinkT < 0 && this.v.cligne && !/sourire|rit|dort|baiser/.test(this.cur || '')) one(this.v.cligne, 1);
    g.restore();
  }
}
