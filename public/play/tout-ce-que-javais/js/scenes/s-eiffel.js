// La tour Eiffel scintille. Chapitre 3 : elle regarde la tour, lui la regarde, elle.
// Chapitre 7 : même endroit, même cadrage. Elle n'est plus là. Pour la première fois, il photographie Paris.
import { W, H, clamp, glow, Snow } from '../game.js';
import { quai } from '../art/eiffel.js';
import { P } from '../art/bake.js';
import { Viewfinder, polaroid } from './camera.js';
import { Her, Him, layer } from './actors.js';

export class Eiffel {
  constructor(mode = 'with') { this.mode = mode; }
  async load() {
    const g = this.game;
    const cold = this.mode === 'alone';
    this.art = quai({ cold: cold ? 1 : 0 });
    this.back = await g.bake(this.art.back, W, H);
    this.backBlur = await g.bake(this.art.back, W, H, { scale: 0.6, blur: 5 });
    this.near = await g.bake(this.art.near, W, H);
    this.nearBlur = await g.bake(this.art.near, W, H, { scale: 0.6, blur: 4 });
    this.her = new Her(g); this.her.s = 0.9; this.her.x = 1020; this.her.y = 430;
    await this.her.load(['up', 'look', 'smile', 'away', 'blink']);
    if (cold) { this.her.makeGhost('up'); }
    this.him = new Him(g);
    await this.him.load();
    this.rain = new Snow(cold ? 220 : 0, { rain: true });
    const r = P.rnd(33);
    this.sparkPts = Array.from({ length: 160 }, () => this.art.tower.sample(r));
  }

  enter() {
    const g = this.game;
    const alone = this.mode === 'alone';
    this.t = 0; this.phase = 'wide'; this.sparkT = alone ? 9 : 4; this.spark = 0; this.ghost = 0; this.ghostCool = 0;
    this.vf = new Viewfinder(g, { zoom: 2.2, aim: alone ? [1180, 560] : [700, 360], bounds: [330, 220, 1400, 780] });
    this.her.expr = 'up'; this.her.alpha = alone ? 0 : 1;
    g.focusX = 820; g.focusY = 520;
    if (alone) {
      g.grade.cold = 0.34; g.grade.desat = 0.42;
      g.sfx.ambience({ city: 0.35, river: 0.6, rain: 0.6, murmur: 0.25, hush: 1 });
      g.sfx.setDistance(0.55, 2);
      g.music.set({ dissolve: 0, fragility: 0.25 });
      g.music.goTo('solitude');
    } else {
      g.grade.warm = 0.08;
      g.sfx.ambience({ city: 0.5, river: 0.5, murmur: 0.45, hush: 1 });
      g.sfx.setDistance(0, 1);
      g.music.set({ intensity: 0.6, warmth: 0.8 });
      if (g.music.state !== 'amour') g.music.goTo('amour');
    }
    this.hintDrag = g.hint('drag', 540, 470);
  }
  exit() { this.hintDrag && this.hintDrag.remove(); this.hintHold && this.hintHold.remove(); }

  onDown() {
    if (this.phase === 'wide') { this.phase = 'pov'; this.vf.enter(); this.hintDrag.remove(); }
  }
  onMove(x, y, dx, dy) {
    if (this.phase !== 'pov') return;
    let resist = 1;
    if (this.mode === 'with') {
      // s'éloigner d'elle coûte : le regard revient toujours vers son visage
      const [fx, fy] = this.her.face();
      const ax = this.vf.aim.x - fx, ay = this.vf.aim.y - fy;
      if (ax * -dx + ay * -dy > 0) resist = 0.45;
    }
    this.vf.drag(dx, dy, resist);
  }
  onUp() {
    if (this.phase === 'pov' && this.vf.ready && this.canShoot()) this.takePhoto();
  }
  canShoot() {
    if (this.mode === 'with') { const [fx, fy] = this.her.face(); return this.vf.inFrame(fx, fy).d < 0.8; }
    return this.vf.inFrame(610, 330).d < 0.85;
  }

  async takePhoto() {
    const g = this.game;
    this.phase = 'shot';
    g.sfx.shutter(); g.haptic(22);
    this.hintHold && this.hintHold.remove(); this.hintHold = null;
    this.captureNext = true;
    await g.wait(1.2);
    this.vf.exit();
    await polaroid(g, this.photo);
    g.addPhoto(this.photo, this.mode === 'with' ? 'tour' : 'paris');
    if (this.mode === 'with') {
      this.her.expr = 'look';
      await g.wait(1.2);
      const [fx, fy] = this.her.face();
      await g.say('Tu ne regardes jamais la tour.', { x: fx - 20, y: fy - 150, who: 'her', dur: 2.8 });
      this.her.expr = 'smile';
      const [hx, hy] = this.him.head();
      await g.say('Je sais.', { x: hx + 160, y: hy - 40, who: 'him', dur: 2.6 });
      await g.wait(2.5);
    } else {
      // la tour scintille encore. Paris reste magnifique.
      this.sparkT = 0.5;
      g.grade.desat = 0.3;
      await g.wait(6);
    }
    this.done && this.done();
  }

  update(dt) {
    const g = this.game, vf = this.vf;
    this.t += dt;
    this.her.update(dt);
    this.rain.update(dt, 0);
    // le scintillement, toutes les heures… (ici, toutes les quinze secondes)
    this.sparkT -= dt;
    if (this.sparkT <= 0) { this.spark = 5; this.sparkT = 15; g.sfx.sparkle(this.mode === 'with' ? 0.04 : 0.025); }
    this.spark = Math.max(0, this.spark - dt);
    if (this.mode === 'with') {
      vf.magnet = () => { const [fx, fy] = this.her.face(); return { x: fx, y: fy + 20, k: 0.55, hold: 0.9 }; };
      const [fx, fy] = this.her.face();
      const inF = this.phase === 'pov' && vf.inFrame(fx, fy).d < 0.8;
      g.music.p.intensity = 0.55 + 0.35 * vf.focus;
      if (inF && !this.hintHold && vf.t > 0.9) this.hintHold = g.hint('hold', vf.frameRect().cx + vf.frameRect().w * 0.36, vf.frameRect().cy + vf.frameRect().h * 0.3);
      this.her.expr = this.phase === 'pov' || this.phase === 'wide' || this.phase === 'shot' ? 'up' : this.her.expr;
    } else {
      // un souvenir, là où elle se tenait
      this.ghostCool -= dt;
      const [fx, fy] = this.her.face();
      if (this.phase === 'pov' && vf.t > 0.9 && vf.inFrame(fx, fy).d < 0.6 && this.ghostCool <= 0) {
        this.ghostCool = 16; this.ghostT = 0; g.music.cue('echo', { love: true }); g.haptic(8);
      }
      if (this.ghostT !== undefined) {
        this.ghostT += dt;
        const gt = this.ghostT;
        this.ghost = gt < 1.2 ? gt / 1.2 : gt < 3.6 ? 1 : Math.max(0, 1 - (gt - 3.6) / 1.8);
        // les couleurs reviennent… brièvement
        g.grade.desat = 0.42 - 0.32 * this.ghost; g.grade.cold = 0.34 - 0.24 * this.ghost;
        if (gt > 5.5) this.ghostT = undefined;
      }
      if (this.canShoot() && this.phase === 'pov' && !this.hintHold && vf.t > 0.9) this.hintHold = g.hint('hold', vf.frameRect().cx + vf.frameRect().w * 0.36, vf.frameRect().cy + vf.frameRect().h * 0.3);
    }
    vf.update(dt, { holding: g.holding && this.phase === 'pov', canFocus: this.canShoot() });
    if (this.hintHold) { const fr = vf.frameRect(); this.hintHold.move(fr.cx + fr.w * 0.36, fr.cy + fr.h * 0.3); }
    this.him.alpha = 1 - vf.t;
    const fx = this.phase === 'pov' ? W / 2 : 860;
    g.focusX += (fx - g.focusX) * Math.min(1, dt * 2);
    g.focusY += ((this.phase === 'pov' ? H / 2 : 520) - g.focusY) * Math.min(1, dt * 2);
    g.reflowUI();
  }

  drawWorld(g, { blurFar = 0, blurHer = 0 } = {}) {
    const t = this.game.time, a = this.art;
    layer(g, this.back, this.backBlur, blurFar, 0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    // la tour s'illumine, puis scintille
    glow(g, 610, 380, 380, '255,205,130', 0.09 + (this.spark > 0 ? 0.07 : 0));
    if (this.spark > 0) {
      const env = Math.min(1, this.spark, 5 - this.spark);
      for (const [x, y] of this.sparkPts) if (Math.random() < 0.28) glow(g, x, y, 5 + Math.random() * 6, '255,255,245', 0.9 * env);
      // reflets dans la Seine
      for (let i = 0; i < 30; i++) glow(g, 540 + Math.random() * 140, 690 + Math.random() * 110, 4, '255,240,210', 0.6 * env);
    }
    for (const [x, y, r] of a.lights) glow(g, x, y, r * 1.2, '255,206,140', 0.4);
    for (const [x, y, s] of a.bulbs) glow(g, x, y, 5 + s * 9, '255,228,170', 0.4 + 0.3 * Math.sin(t * 1.7 + x));
    g.globalCompositeOperation = 'source-over';
    layer(g, this.near, this.nearBlur, blurFar * 0.8, 0, 0, W, H);
    if (this.mode === 'with') {
      this.her.draw(g, { blur: blurHer });
      // la lumière de la tour sur son visage
      if (this.spark > 0) { const [fx, fy] = this.her.face(); g.globalCompositeOperation = 'lighter'; glow(g, fx - 30, fy, 120, '255,220,170', 0.16 * Math.min(1, this.spark)); g.globalCompositeOperation = 'source-over'; }
    } else if (this.ghost > 0.01) {
      this.her.alpha = 1;
      this.her.draw(g, { ghost: this.ghost * 0.5 });
    }
    this.rain.draw(g, 0.8);
  }

  draw(g) {
    const vf = this.vf, f = vf.focus;
    g.save();
    if (vf.t > 0) vf.apply(g);
    const onHer = this.mode === 'with';
    const blurFar = vf.t > 0.5 ? (onHer ? 0.3 + 0.6 * f : 0.4 * (1 - f)) : 0;
    const blurHer = vf.t > 0.5 && onHer ? 1 - f : 0;
    this.drawWorld(g, { blurFar, blurHer });
    g.restore();
    if (this.captureNext) { this.captureNext = false; this.photo = vf.capture(this.game.canvas); }
    this.him.draw(g, (gg, r) => {
      const fw = 600 / vf.Z, sc = r.w / fw;
      gg.translate(r.x + r.w / 2, r.y + r.h / 2); gg.scale(sc, sc); gg.translate(-vf.aim.x, -vf.aim.y);
      gg.drawImage(this.back, 0, 0, W, H); gg.drawImage(this.near, 0, 0, W, H);
      if (this.mode === 'with') this.her.draw(gg);
    });
    vf.drawOverlay(g);
  }
}
