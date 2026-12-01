// Les deux personnages à l'écran : respiration, clignements, expressions, flou de mise au point.
import { himBack, herBody, herHead, herFace, HIM_SCREEN } from '../art/people.js';

const FACE_BOX = [112, 92, 150, 130];
export const HER_FACE = [185, 140]; // centre du visage dans la boîte locale

export class Her {
  constructor(game) { this.game = game; this.expr = 'away'; this.x = 0; this.y = 0; this.s = 0.42; this.alpha = 1; this.walk = 0; this.blinkT = 3; this.turn = 0; this.faces = {}; }
  async load(exprs = ['neutral', 'away', 'up', 'look', 'smile', 'blink', 'down'], { blur = true } = {}) {
    const g = this.game;
    const sc = Math.min(2.4, g.bakeScale * this.s * 2.6);
    const body = herBody() + herHead();
    this.sprite = await g.bake(body, 420, 640, { scale: sc });
    if (blur) this.blurSprite = await g.bake(body, 420, 640, { scale: sc * 0.5, blur: 4 });
    for (const e of exprs) this.faces[e] = await g.bake(herFace(e), 0, 0, { scale: sc, box: FACE_BOX });
  }
  // version « souvenir » : teintée sépia, plus pâle
  makeGhost(expr = 'up') {
    const tint = (src) => {
      const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
      const o = c.getContext('2d'); o.drawImage(src, 0, 0);
      o.globalCompositeOperation = 'source-atop'; o.fillStyle = 'rgba(214,170,120,0.62)'; o.fillRect(0, 0, c.width, c.height);
      return c;
    };
    this.ghostSprite = tint(this.sprite);
    if (this.faces[expr]) this.ghostFace = tint(this.faces[expr]);
  }
  face() { return [this.x + HER_FACE[0] * this.s, this.y + HER_FACE[1] * this.s]; }
  update(dt) {
    this.blinkT -= dt;
    if (this.blinkT < -0.13) this.blinkT = 2.5 + Math.random() * 3.5;
  }
  draw(g, { blur = 0, ghost = 0 } = {}) {
    if (this.alpha <= 0.01) return;
    const t = this.game.time;
    const breathe = Math.sin(t * 1.6) * 0.006;
    const bob = this.walk ? Math.abs(Math.sin(t * 5.4)) * -5 : 0;
    g.save();
    g.translate(this.x, this.y + bob);
    g.scale(this.s, this.s);
    g.globalAlpha = this.alpha;
    if (ghost) {
      // un souvenir : une esquisse sépia, qui tremble un peu
      g.globalAlpha = this.alpha * ghost;
      g.filter = 'none';
      g.translate(Math.sin(t * 7) * 1.5, 0);
    }
    // respiration : le buste se soulève à peine
    g.translate(210, 640); g.scale(1, 1 + breathe); g.translate(-210, -640);
    const gh = ghost || 1;
    if (ghost && this.ghostSprite) g.drawImage(this.ghostSprite, 0, 0, 420, 640);
    else {
      if (blur > 0.02 && this.blurSprite) { g.globalAlpha = this.alpha * gh; g.drawImage(this.blurSprite, 0, 0, 420, 640); }
      if (blur < 0.98 || !this.blurSprite) { g.globalAlpha = this.alpha * gh * (this.blurSprite ? 1 - blur : 1); g.drawImage(this.sprite, 0, 0, 420, 640); }
    }
    // la tête bouge un tout petit peu
    const tilt = Math.sin(t * 0.7) * 0.008 + this.turn * 0.04;
    g.translate(200, 200); g.rotate(tilt); g.translate(-200, -200);
    if (blur < 0.6) {
      const e = this.blinkT < 0 && (this.expr === 'away' || this.expr === 'up' || this.expr === 'neutral' || this.expr === 'look') ? 'blink' : this.expr;
      const f = this.faces[e] || this.faces.neutral;
      g.globalAlpha = this.alpha * gh * Math.max(0, 1 - blur * 1.6);
      if (f && !ghost) g.drawImage(f, FACE_BOX[0], FACE_BOX[1], FACE_BOX[2], FACE_BOX[3]);
      if (f && ghost) { g.globalAlpha = this.alpha * gh * 0.8; g.drawImage(this.ghostFace || f, FACE_BOX[0], FACE_BOX[1], FACE_BOX[2], FACE_BOX[3]); }
    }
    g.restore();
  }
}

export class Him {
  constructor(game) { this.game = game; this.x = -40; this.y = 250; this.s = 1; this.alpha = 1; this.offer = 0; }
  async load() { this.sprite = await this.game.bake(himBack(), 700, 760, { scale: Math.min(2, this.game.bakeScale) }); }
  screenRect() { return { x: this.x + (HIM_SCREEN.x + this.offer * 40) * this.s, y: this.y + HIM_SCREEN.y * this.s, w: HIM_SCREEN.w * this.s, h: HIM_SCREEN.h * this.s }; }
  head() { return [this.x + 320 * this.s, this.y + 140 * this.s]; }
  draw(g, liveView) {
    if (this.alpha <= 0.01) return;
    const t = this.game.time;
    g.save();
    g.globalAlpha = this.alpha;
    g.translate(this.x, this.y);
    g.scale(this.s, this.s);
    g.translate(320, 760); g.scale(1, 1 + Math.sin(t * 1.4 + 1) * 0.005); g.translate(-320, -760);
    g.translate(this.offer * 40, -this.offer * 6);
    g.drawImage(this.sprite, 0, 0, 700, 760);
    g.restore();
    // l'écran de l'appareil : ce qu'il vise, en direct
    if (liveView) {
      const r = this.screenRect();
      g.save();
      g.globalAlpha = this.alpha;
      g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
      liveView(g, r);
      g.fillStyle = 'rgba(40,50,80,0.18)'; g.fillRect(r.x, r.y, r.w, r.h);
      g.restore();
    }
  }
}

export function layer(g, sharp, blurred, amount, x = 0, y = 0, w, h) {
  w = w ?? sharp.logical.w; h = h ?? sharp.logical.h;
  if (amount > 0.02 && blurred) g.drawImage(blurred, x, y, w, h);
  if (amount < 0.98 || !blurred) { g.globalAlpha = blurred ? 1 - amount : 1; g.drawImage(sharp, x, y, w, h); g.globalAlpha = 1; }
}
