// La tour Eiffel scintille (lieu s12). Chapitre 3 : elle regarde la tour, lui la regarde, elle.
// Chapitre 7 : même cadrage, plaque froide. Elle n'est plus là. Pour la première fois, il photographie Paris.
import { W, H, U, clamp, glow, Snow } from '../game.js';
import { draw, lightMap } from '../assets.js';
import { Viewfinder, polaroid } from './camera.js';
import { Character } from './character.js';

export class Eiffel {
  constructor(mode = 'with') { this.mode = mode; }
  async load() {
    const g = this.game, A = g.assets, alone = this.mode === 'alone';
    this.plaque = await A.get(alone ? 's12.plaque-froide' : 's12.plaque');
    // au chapitre 7, la plaque chaude sert au souvenir : les couleurs reviennent un instant
    this.chaude = alone ? await A.get('s12.plaque') : null;
    this.lui = await new Character(g, alone ? 's12.lui-seul' : 's12.lui').load();
    this.elle = await new Character(g, 's12.elle', { variants: ['tourne', 'sourire', 'cligne'], zoom: 2.3 }).load();
    this.rain = new Snow(alone ? 240 : 0, { rain: true });
    // points de scintillement dans la silhouette de la tour (repère « tour » de la plaque)
    const T = this.plaque.ancres.tour || [930, 100, 480, 1150];
    this.tour = T;
    this.spark = Array.from({ length: 180 }, () => {
      const t = Math.pow(Math.random(), 1.3) * 0.96, hw = (0.5 * Math.pow(1 - t, 2.2) + 0.02) * T[2];
      return [T[0] + T[2] / 2 + (Math.random() * 2 - 1) * hw * 0.9, T[1] + T[3] * (1 - t)];
    });
  }

  enter() {
    const g = this.game, alone = this.mode === 'alone';
    this.t = 0; this.phase = 'wide'; this.sparkT = alone ? 9 : 4; this.sparkle = 0; this.ghost = 0; this.ghostCool = 0; this.ghostT = undefined;
    this.vf = new Viewfinder(g, { zoom: 1.7, aim: alone ? this.elle.anchor('visage') : [this.tour[0] + this.tour[2] / 2, H * 0.3], bounds: [650, 420, W - 650, H - 500] });
    this.elle.set(null); this.elle.alpha = alone ? 0 : 1;
    g.focusX = W * 0.53; g.focusY = H * 0.52;
    if (alone) {
      g.grade.cold = 0.3; g.grade.desat = 0.35;
      g.sfx.ambience({ city: 0.35, river: 0.6, rain: 0.6, murmur: 0.25, hush: 1 });
      g.sfx.setDistance(0.55, 2);
      g.music.set({ dissolve: 0, fragility: 0.25 });
      g.music.goTo('solitude');
    } else {
      g.grade.warm = 0.06;
      g.sfx.ambience({ city: 0.5, river: 0.5, murmur: 0.45, hush: 1 });
      g.sfx.setDistance(0, 1);
      g.music.set({ intensity: 0.6, warmth: 0.8 });
      if (g.music.state !== 'amour') g.music.goTo('amour');
    }
    const e = this.lui.anchor('ecran');
    this.hintDrag = g.hint('drag', e[0], e[1] - 150 * U, 'viser avec l’appareil');
    if (/[?&]auto/.test(location.search)) setTimeout(() => { this.onDown(); setTimeout(() => this.takePhoto(), 2000); }, 2500);
  }
  exit() { this.hintDrag && this.hintDrag.remove(); this.hintHold && this.hintHold.remove(); }

  onDown() { if (this.phase === 'wide') { this.phase = 'pov'; this.vf.enter(); this.hintDrag.remove(); } }
  onMove(x, y, dx, dy) {
    if (this.phase !== 'pov') return;
    let resist = 1;
    if (this.mode === 'with') {
      // s'éloigner d'elle coûte : le regard revient toujours vers son visage
      const [fx, fy] = this.elle.anchor('visage');
      if ((this.vf.aim.x - fx) * -dx + (this.vf.aim.y - fy) * -dy > 0) resist = 0.45;
    }
    this.vf.drag(dx, dy, resist);
  }
  onUp() { if (this.phase === 'pov' && this.vf.ready && this.canShoot()) this.takePhoto(); }
  canShoot() {
    if (this.mode === 'with') { const [fx, fy] = this.elle.anchor('visage'); return this.vf.inFrame(fx, fy).d < 0.8; }
    return this.vf.inFrame(this.tour[0] + this.tour[2] / 2, this.tour[1] + this.tour[3] * 0.4).d < 0.85;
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
      this.elle.set('tourne');
      await g.wait(1.2);
      const [fx, fy] = this.elle.anchor('visage');
      await g.say('Tu ne regardes jamais la tour.', { x: fx - 40 * U, y: fy - 170 * U, who: 'her', dur: 2.8 });
      this.elle.set('sourire');
      const [hx, hy] = this.lui.anchor('tete');
      await g.say('Je sais.', { x: hx + 160 * U, y: hy - 40 * U, who: 'him', dur: 2.6 });
      await g.wait(2.5);
    } else {
      this.sparkT = 0.5;
      await g.wait(6);
    }
    this.done && this.done();
  }

  update(dt) {
    const g = this.game, vf = this.vf;
    this.t += dt;
    this.elle.update(dt); this.lui.update(dt);
    this.rain.update(dt, 0);
    this.sparkT -= dt;
    if (this.sparkT <= 0) { this.sparkle = 5; this.sparkT = 15; g.sfx.sparkle(this.mode === 'with' ? 0.04 : 0.025); }
    this.sparkle = Math.max(0, this.sparkle - dt);
    const [fx, fy] = this.elle.anchor('visage');
    if (this.mode === 'with') {
      vf.magnet = () => ({ x: fx, y: fy + 40, k: 0.55, hold: 0.9 });
      g.music.p.intensity = 0.55 + 0.35 * vf.focus;
    } else {
      // un souvenir, là où elle se tenait
      this.ghostCool -= dt;
      if (this.phase === 'pov' && vf.t > 0.9 && vf.inFrame(fx, fy).d < 0.6 && this.ghostCool <= 0) {
        this.ghostCool = 16; this.ghostT = 0; g.music.cue('echo', { love: true }); g.haptic(8);
      }
      if (this.ghostT !== undefined) {
        this.ghostT += dt;
        const gt = this.ghostT;
        this.ghost = gt < 1.2 ? gt / 1.2 : gt < 3.6 ? 1 : Math.max(0, 1 - (gt - 3.6) / 1.8);
        g.grade.desat = 0.35 - 0.25 * this.ghost; g.grade.cold = 0.3 - 0.2 * this.ghost;
        if (gt > 5.5) this.ghostT = undefined;
      }
    }
    if (this.phase === 'pov' && this.canShoot() && !this.hintHold && vf.t > 0.9) { const fr = vf.frameRect(); this.hintHold = g.hint('hold', fr.cx + fr.w * 0.36, fr.cy + fr.h * 0.3, 'maintenir : mise au point · relâcher : photo'); }
    vf.update(dt, { holding: g.holding && this.phase === 'pov', canFocus: this.canShoot() });
    if (this.hintHold) { const fr = vf.frameRect(); this.hintHold.move(fr.cx + fr.w * 0.36, fr.cy + fr.h * 0.3); }
    this.lui.alpha = 1 - vf.t;
    g.focusX += ((this.phase === 'pov' ? W / 2 : W * 0.53) - g.focusX) * Math.min(1, dt * 2);
    g.focusY += ((this.phase === 'pov' ? H / 2 : H * 0.52) - g.focusY) * Math.min(1, dt * 2);
    g.reflowUI();
  }

  drawWorld(g, { blurFar = 0, blurHer = 0, lights = true } = {}) {
    const t = this.game.time;
    draw(g, this.plaque, { blur: blurFar });
    if (this.chaude && this.ghost > 0.01) draw(g, this.chaude, { blur: blurFar, alpha: this.ghost * 0.7 });
    if (lights) {
      g.save(); g.globalCompositeOperation = 'lighter';
      const L = lightMap(this.plaque);
      if (L) { g.globalAlpha = 0.2 + 0.05 * Math.sin(t * 1.1); g.drawImage(L, 0, 0, W, H); g.globalAlpha = 1; }
      if (this.sparkle > 0) {
        const env = Math.min(1, this.sparkle, 5 - this.sparkle);
        for (const [x, y] of this.spark) if (Math.random() < 0.28) glow(g, x, y, (5 + Math.random() * 6) * U, '255,255,245', 0.9 * env);
      }
      g.restore();
    }
    if (this.mode === 'with') {
      this.elle.draw(g, { blur: blurHer });
      if (this.sparkle > 0) { const [fx, fy] = this.elle.anchor('visage'); g.save(); g.globalCompositeOperation = 'lighter'; glow(g, fx - 30 * U, fy, 120 * U, '255,220,170', 0.14 * Math.min(1, this.sparkle)); g.restore(); }
    } else if (this.ghost > 0.01) {
      this.elle.alpha = 1;
      this.elle.draw(g, { ghost: this.ghost * 0.55 });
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
    this.lui.draw(g);
    const e = this.lui.base.ancres.ecran;
    if (e && this.lui.alpha > 0.01) {
      g.save(); g.globalAlpha = this.lui.alpha; g.beginPath(); g.rect(e[0], e[1], e[2], e[3]); g.clip();
      const fw = (W * 0.82) / vf.Z, sc = e[2] / fw;
      g.translate(e[0] + e[2] / 2, e[1] + e[3] / 2); g.scale(sc, sc); g.translate(-vf.aim.x, -vf.aim.y);
      this.drawWorld(g, { lights: false });
      g.restore();
    }
    vf.drawOverlay(g);
  }
}
