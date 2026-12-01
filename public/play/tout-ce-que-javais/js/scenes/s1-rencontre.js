// CHAPITRE 1 — TOI. La rencontre (lieu s01 du catalogue).
// Il photographie le Sacré-Cœur. Elle entre dans le cadre. Il ne photographiera plus jamais la basilique.
import { W, H, U, glow, Snow } from '../game.js';
import { draw, blurred, lightMap } from '../assets.js';
import { Viewfinder, polaroid } from './camera.js';
import { Character } from './character.js';

export class Rencontre {
  async load() {
    const g = this.game, A = g.assets;
    this.plaque = await A.get('s01.plaque');
    this.avant = await A.get('s01.avant');
    this.lui = await new Character(g, 's01.lui').load();
    this.luiMontre = await new Character(g, 's01.lui-montre').load();
    this.marche = await new Character(g, 's01.elle.marche', { zoom: 2.4 }).load();
    this.arret = await new Character(g, 's01.elle.arret', { variants: ['tourne', 'sourire', 'cligne'], zoom: 2.4 }).load();
    this.proche = await new Character(g, 's01.elle.proche', { variants: ['regarde', 'rit', 'tendre', 'cligne'] }).load();
    this.snow = new Snow(170);
  }

  enter() {
    const g = this.game;
    this.phase = 'wide';
    this.vf = new Viewfinder(g, { zoom: 1.7, aim: [1700, 600], bounds: [700, 430, W - 700, H - 480] });
    this.herState = 'absent';
    this.t = 0; this.subject = false; this.showing = false; this.montre = 0; this.approach = 0;
    this.marche.alpha = 0; this.arret.alpha = 0; this.proche.alpha = 0;
    this.arret.set(null); this.proche.set(null);
    g.focusX = W * 0.47; g.focusY = H * 0.52;
    g.sfx.ambience({ city: 0.7, murmur: 0.5, wind: 0.2, hush: 1 });
    g.sfx.setDistance(0, 0.1);
    g.music.p.warmth = 0; g.music.p.intensity = 0.3; g.music.flags = {};
    g.music.goTo('rencontre', { at: 'bar' });
    setTimeout(() => g.sfx.bell(0.06), 1800);
    const e = this.lui.anchor('ecran');
    this.hintDrag = g.hint('drag', e[0], e[1] - 300 * U / 2, 'viser avec l’appareil');
    if (/[?&]auto/.test(location.search)) setTimeout(async () => { this.onDown(); await g.wait(6); this.subject = true; this.takePhoto(); await g.wait(9); this.showPhoto(); }, 2500);
  }
  exit() { this.hintDrag && this.hintDrag.remove(); this.hintHold && this.hintHold.remove(); this.hintTap && this.hintTap.remove(); }

  herFace() { return this.arret.anchor('visage'); }

  onDown() {
    if (this.phase === 'wide') { this.phase = 'pov'; this.vf.enter(); this.hintDrag.remove(); this.povSince = this.t; }
    else if (this.phase === 'offer') this.showPhoto();
  }
  onMove(x, y, dx, dy) { if (this.phase === 'pov') this.vf.drag(dx, dy, 1); }
  onUp() { if (this.phase === 'pov' && this.vf.ready && this.subject) this.takePhoto(); }

  async takePhoto() {
    const g = this.game;
    this.phase = 'shot';
    g.sfx.shutter(); g.haptic(22);
    this.hintHold && this.hintHold.remove();
    this.captureNext = true;
    await g.wait(1.25);
    this.vf.exit();
    await polaroid(g, this.photo);
    g.addPhoto(this.photo, 'rencontre');
    this.conversation();
  }

  async conversation() {
    const g = this.game;
    this.phase = 'talk';
    g.music.set({ warmth: 0.5, intensity: 0.45 });
    this.herState = 'approach';
    await g.wait(2);
    const [fx, fy] = this.proche.anchor('visage');
    await g.say('Tu me montres ?', { x: fx + 60 * U, y: fy - 260 * U / 2, who: 'her', dur: 2.4 });
    this.phase = 'offer';
    const e = this.lui.anchor('ecran');
    this.hintTap = g.hint('tap', e[0], e[1], 'lui montrer la photo');
  }

  async showPhoto() {
    const g = this.game;
    this.phase = 'shown';
    this.hintTap && this.hintTap.remove();
    this.showing = true;
    g.sfx.paper(0.04, 0.2);
    await g.wait(0.9);
    this.proche.set('regarde');
    await g.wait(1.6);
    this.proche.set('rit');
    g.haptic(8);
    const [fx, fy] = this.proche.anchor('visage');
    await g.say('Tu as raté le Sacré-Cœur.', { x: fx, y: fy - 260 * U / 2, who: 'her', dur: 2.6 });
    this.proche.set(null);
    const [hx, hy] = this.lui.anchor('tete');
    await g.say('Non.', { x: hx + 300 * U / 2, y: hy - 80 * U / 2, who: 'him', dur: 2.4 });
    this.proche.set('tendre');
    await g.wait(2.6);
    this.done && this.done();
  }

  update(dt) {
    const g = this.game, vf = this.vf;
    this.t += dt;
    this.snow.update(dt, 6);
    for (const c of [this.marche, this.arret, this.proche]) c.update(dt);
    // elle arrive, quelques secondes après qu'il a commencé à viser
    if (this.herState === 'absent' && this.phase === 'pov' && this.t - this.povSince > 3.2) {
      this.herState = 'walking'; this.stepT = 0; this.walkX = W - this.marche.box.x + 40;
    }
    if (this.herState === 'walking') {
      this.marche.alpha = Math.min(1, this.marche.alpha + dt * 2);
      this.walkX = Math.max(0, this.walkX - 320 * dt);
      this.marche.dx = this.walkX;
      this.marche.dy = -Math.abs(Math.sin(this.t * 5.4)) * 9;
      this.stepT -= dt;
      if (this.stepT <= 0) { this.stepT = 0.58; g.sfx.step(0, 0.05); }
      if (this.walkX <= 0) { this.herState = 'here'; this.marche.dy = 0; }
    }
    if (this.herState === 'here' || this.herState === 'approach') {
      this.marche.alpha = Math.max(0, this.marche.alpha - dt * 3);
      this.arret.alpha = Math.min(1, this.arret.alpha + dt * 3);
    }
    if (this.herState === 'approach') {
      this.approach = Math.min(1, this.approach + dt * 0.7);
      this.arret.alpha = 1 - this.approach; this.proche.alpha = this.approach;
    }
    // est-elle dans le cadre ?
    if (this.phase === 'pov' && this.herState !== 'absent') {
      const [fx, fy] = this.herFace();
      if (vf.inFrame(fx + this.marche.dx * (this.herState === 'walking' ? 1 : 0), fy).d < 0.75 && !this.subject) {
        this.subject = true;
        g.music.flag('her'); g.haptic(10);
        vf.magnet = () => { const [x, y] = this.herFace(); return { x, y: y + 60, k: 0.9, hold: 2.5 }; };
        const fr = vf.frameRect();
        this.hintHold = g.hint('hold', fr.cx + fr.w * 0.36, fr.cy + fr.h * 0.3, 'maintenir : mise au point · relâcher : photo');
      }
    }
    vf.update(dt, { holding: g.holding && this.phase === 'pov', canFocus: this.subject && this.herState !== 'walking' });
    if (this.subject && vf.focus >= 1 && this.arret.cur !== 'sourire') {
      // elle sent qu'on la regarde ; elle se tourne, et sourit
      if (this.arret.cur !== 'tourne') { this.arret.set('tourne'); this.lookT = this.t; g.music.cue('motif'); }
      else if (this.t - this.lookT > 0.7) this.arret.set('sourire');
    }
    if (this.hintHold) { const fr = vf.frameRect(); this.hintHold.move(fr.cx + fr.w * 0.36, fr.cy + fr.h * 0.3); this.hintHold.el.style.opacity = g.holding ? 0.25 : ''; }
    const fxT = this.phase === 'pov' ? W / 2 : this.herState === 'absent' ? W * 0.38 : W * 0.55;
    g.focusX += (fxT - g.focusX) * Math.min(1, dt * 2);
    g.focusY += ((this.phase === 'pov' ? H / 2 : H * 0.52) - g.focusY) * Math.min(1, dt * 2);
    this.lui.alpha = (1 - vf.t) * (1 - this.montre);
    this.luiMontre.alpha = (1 - vf.t) * this.montre;
    this.montre += ((this.showing ? 1 : 0) - this.montre) * Math.min(1, dt * 3);
    this.lui.update(dt); this.luiMontre.update(dt);
    g.reflowUI();
  }

  drawWorld(g, { blurFar = 0, blurHer = 0, lights = true } = {}) {
    const t = this.game.time;
    draw(g, this.plaque, { blur: blurFar });
    if (lights) {
      const L = lightMap(this.plaque);
      if (L) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.22 + 0.06 * Math.sin(t * 1.3) + 0.03 * Math.sin(t * 7.1); g.drawImage(L, 0, 0, W, H); g.restore(); }
    }
    this.marche.draw(g, { blur: blurHer });
    this.arret.draw(g, { blur: blurHer });
    this.proche.draw(g);
    draw(g, this.avant, { blur: blurFar * 0.7 });
    this.snow.draw(g, 0.9);
  }

  draw(g) {
    const vf = this.vf, f = vf.focus;
    g.save();
    if (vf.t > 0) vf.apply(g);
    const blurFar = vf.t > 0.5 && this.subject ? 0.3 + 0.7 * f : 0;
    const blurHer = vf.t > 0.5 ? (this.subject ? 1 - f : 0.5) : 0;
    this.drawWorld(g, { blurFar, blurHer });
    g.restore();
    if (this.captureNext) { this.captureNext = false; this.photo = vf.capture(this.game.canvas); }
    // lui, au premier plan, et l'écran de son appareil
    const screen = (who) => {
      const e = who.base.ancres.ecran; if (!e || who.alpha < 0.01) return;
      g.save(); g.globalAlpha = who.alpha; g.beginPath(); g.rect(e[0], e[1], e[2], e[3]); g.clip();
      if (this.showing && this.photo) g.drawImage(this.photo, e[0], e[1], e[2], e[3]);
      else {
        const fw = (W * 0.82) / vf.Z, sc = e[2] / fw;
        g.translate(e[0] + e[2] / 2, e[1] + e[3] / 2); g.scale(sc, sc); g.translate(-vf.aim.x, -vf.aim.y);
        this.drawWorld(g, { lights: false });
      }
      g.restore();
      g.save(); g.globalAlpha = who.alpha * 0.18; g.fillStyle = '#28324f'; g.fillRect(e[0], e[1], e[2], e[3]); g.restore();
    };
    this.lui.draw(g); screen(this.lui);
    this.luiMontre.draw(g); screen(this.luiMontre);
    vf.drawOverlay(g);
  }
}
