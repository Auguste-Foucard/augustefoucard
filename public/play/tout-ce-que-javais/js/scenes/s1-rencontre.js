// CHAPITRE 1 — TOI. La rencontre.
// Il photographie le Sacré-Cœur. Elle entre dans le cadre. Il ne photographiera plus jamais la basilique.
import { W, H, clamp, glow, Snow } from '../game.js';
import { montmartre } from '../art/montmartre.js';
import { P } from '../art/bake.js';
import { Viewfinder, polaroid } from './camera.js';
import { Her, Him, layer } from './actors.js';

// la jardinière de la terrasse (devant elle), avec de petits sapins
function planter() {
  let f = '', l = '';
  const r = P.rnd(14);
  for (let i = 0; i < 7; i++) {
    const x = 1150 + i * 72 + r() * 20, h = 90 + r() * 50;
    for (let k = 0; k < 4; k++) {
      const yy = 820 - h + k * h * 0.24, ww = 14 + k * 9;
      const d = `M${x} ${yy - 8} Q${x - ww * 0.6} ${yy + h * 0.2} ${x - ww} ${yy + h * 0.3} Q${x} ${yy + h * 0.24} ${x + ww} ${yy + h * 0.3} Q${x + ww * 0.6} ${yy + h * 0.2} ${x} ${yy - 8} Z`;
      f += P.wc(d, k % 2 ? '#3d5a4a' : '#486650');
      l += P.line(d, 1, '#2a3a30', 0.5);
    }
    f += `<circle cx="${x}" cy="${822 - h}" r="5" fill="#f3d38a"/>`;
  }
  f += P.wc('M1110 824 L1640 812 L1640 1010 L1110 1010 Z', '#8a6450');
  f += P.wc('M1110 824 L1640 812 L1640 840 L1110 850 Z', '#a77c62');
  for (let x = 1130; x < 1640; x += 46) l += P.line(`M${x} ${850 - (x - 1110) * 0.02} L${x} 1010`, 1, '#5c3f33', 0.5);
  l += P.line('M1110 824 L1640 812 M1110 850 L1640 840', 1.6, '#3a2a28', 0.8);
  return `<g filter="url(#wc)">${f}</g><g filter="url(#pencil)">${l}</g>`;
}

export class Rencontre {
  async load() {
    const g = this.game;
    this.art = montmartre();
    this.back = await g.bake(this.art.back, W, H);
    this.backBlur = await g.bake(this.art.back, W, H, { scale: 0.6, blur: 5 });
    this.street = await g.bake(this.art.street, W, H);
    this.streetBlur = await g.bake(this.art.street, W, H, { scale: 0.6, blur: 4 });
    const pl = planter();
    this.front = await g.bake(pl, W, H);
    this.frontBlur = await g.bake(pl, W, H, { scale: 0.6, blur: 4 });
    this.her = new Her(g); this.her.s = 0.44;
    await this.her.load();
    this.him = new Him(g); this.him.x = -40; this.him.y = 250;
    await this.him.load();
    this.snow = new Snow(160);
    // ampoules de la jardinière
    this.art.bulbs.push(...Array.from({ length: 14 }, (_, i) => [1150 + i * 36, 800 + Math.sin(i) * 10, 0.6]));
  }

  enter() {
    const g = this.game;
    this.phase = 'wide';
    this.vf = new Viewfinder(g, { zoom: 2.35, aim: [880, 330], bounds: [360, 230, 1460, 760] });
    this.her.x = 1760; this.her.y = 570; this.her.expr = 'away'; this.her.alpha = 0;
    this.him.alpha = 1; this.him.offer = 0;
    this.herState = 'absent';
    this.t = 0; this.subject = false; this.shot = false;
    g.focusX = 760; g.focusY = 520;
    g.sfx.ambience({ city: 0.7, murmur: 0.5, wind: 0.2, hush: 1 });
    g.sfx.setDistance(0, 0.1);
    g.music.p.warmth = 0; g.music.p.intensity = 0.3; g.music.flags = {};
    g.music.goTo('rencontre', { at: 'bar' });
    setTimeout(() => g.sfx.bell(0.06), 1800);
    this.hintDrag = g.hint('drag', 540, 470);
  }

  exit() { this.hintDrag && this.hintDrag.remove(); this.hintHold && this.hintHold.remove(); }

  // ----- gestes -----
  onDown() {
    if (this.phase === 'wide') {
      this.phase = 'pov';
      this.vf.enter();
      this.hintDrag.remove();
      this.game.sfx.paper(0.03, 0.15);
      this.povSince = this.t;
    }
    if (this.phase === 'offer') this.showPhoto();
  }
  onMove(x, y, dx, dy) {
    if (this.phase !== 'pov') return;
    // vers elle, le cadre glisse tout seul ; ailleurs, il résiste un peu
    this.vf.drag(dx, dy, 1);
    this.moved = (this.moved || 0) + Math.hypot(dx, dy);
  }
  onUp() {
    if (this.phase === 'pov' && this.vf.ready && this.subject) this.takePhoto();
  }

  async takePhoto() {
    const g = this.game;
    this.phase = 'shot';
    g.sfx.shutter(); g.haptic(22);
    this.hintHold && this.hintHold.remove();
    this.captureNext = true;
    await g.wait(0.35);
    await g.wait(0.9);
    this.vf.exit();
    this.her.expr = 'smile';
    await polaroid(g, this.photo, '');
    g.addPhoto(this.photo, 'rencontre');
    this.conversation();
  }

  async conversation() {
    const g = this.game;
    this.phase = 'talk';
    g.music.set({ warmth: 0.5, intensity: 0.45 });
    this.herState = 'approach';
    await g.wait(1.6);
    this.her.expr = 'look';
    const [fx, fy] = this.her.face();
    await g.say('Tu me montres ?', { x: fx + 30, y: fy - 120, who: 'her', dur: 2.4 });
    this.phase = 'offer';
    this.hintTap = g.hint('tap', this.him.screenRect().x + 60, this.him.screenRect().y + 40);
  }

  async showPhoto() {
    const g = this.game;
    if (this.phase !== 'offer') return;
    this.phase = 'shown';
    this.hintTap && this.hintTap.remove();
    this.showing = true;
    g.sfx.paper(0.04, 0.2);
    await g.wait(0.9);
    this.her.expr = 'down';
    await g.wait(1.4);
    this.her.expr = 'smile';
    g.haptic(8);
    const [fx, fy] = this.her.face();
    await g.say('Tu as raté le Sacré-Cœur.', { x: fx + 10, y: fy - 120, who: 'her', dur: 2.6 });
    this.her.expr = 'look';
    const [hx, hy] = this.him.head();
    await g.say('Non.', { x: hx + 150, y: hy - 40, who: 'him', dur: 2.4 });
    this.her.expr = 'smile';
    await g.wait(2.2);
    this.done && this.done();
  }

  update(dt) {
    const g = this.game, vf = this.vf;
    this.t += dt;
    this.snow.update(dt, 6);
    this.her.update(dt);
    // elle arrive, quelques secondes après qu'il a commencé à viser
    if (this.herState === 'absent' && this.phase === 'pov' && this.t - this.povSince > 3.2) { this.herState = 'walking'; this.stepT = 0; }
    if (this.herState === 'walking') {
      this.her.alpha = Math.min(1, this.her.alpha + dt * 2);
      this.her.walk = 1;
      this.her.x -= 70 * dt;
      this.stepT -= dt;
      if (this.stepT <= 0) { this.stepT = 0.58; g.sfx.step(0, 0.05); }
      if (this.her.x <= 1230) { this.her.walk = 0; this.herState = 'here'; this.her.expr = 'up'; this.hereT = this.t; }
    }
    if (this.herState === 'here' && this.her.expr === 'up' && this.t - this.hereT > 4 && !this.subject) this.her.expr = 'away';
    if (this.herState === 'approach') {
      // elle s'approche de lui
      const k = Math.min(1, dt * 0.9);
      this.her.x += (1040 - this.her.x) * k; this.her.y += (452 - this.her.y) * k; this.her.s += (0.6 - this.her.s) * k;
    }
    // est-elle dans le cadre ?
    if (this.phase === 'pov' && this.herState !== 'absent') {
      const [fx, fy] = this.her.face();
      const k = vf.inFrame(fx, fy + 30);
      if (k.d < 0.75 && !this.subject) {
        this.subject = true;
        g.music.flag('her');
        g.haptic(10);
        vf.magnet = () => ({ x: fx, y: fy + 40, k: 0.9, hold: 2.5 });
        this.hintHold = g.hint('hold', vf.frameRect().cx + vf.frameRect().w * 0.36, vf.frameRect().cy + vf.frameRect().h * 0.3);
      }
    }
    vf.update(dt, { holding: g.holding && this.phase === 'pov', canFocus: this.subject });
    if (this.subject && vf.focus >= 1 && this.her.expr !== 'smile') {
      // elle sent qu'on la regarde ; elle se tourne, et sourit
      if (this.her.expr !== 'look') { this.her.expr = 'look'; this.lookT = this.t; g.music.cue('motif'); }
      else if (this.t - this.lookT > 0.7) this.her.expr = 'smile';
    }
    // cadrage : en paysage tout est visible ; en portrait on suit l'action
    const fx = this.phase === 'pov' ? W / 2 : this.herState === 'absent' ? 620 : this.phase === 'talk' || this.phase === 'offer' || this.phase === 'shown' ? 860 : 760;
    g.focusX += (fx - g.focusX) * Math.min(1, dt * 2);
    g.focusY += ((this.phase === 'pov' ? H / 2 : 520) - g.focusY) * Math.min(1, dt * 2);
    this.him.alpha = 1 - this.vf.t;
    this.him.offer += ((this.showing ? 1 : 0) - this.him.offer) * dt * 3;
    if (this.hintHold) { const fr = vf.frameRect(); this.hintHold.move(fr.cx + fr.w * 0.36, fr.cy + fr.h * 0.3); if (g.holding) this.hintHold.el.style.opacity = 0.25; }
    g.reflowUI();
  }

  drawWorld(g, { blurFar = 0, blurHer = 0, lights = true } = {}) {
    const a = this.art, t = this.game.time;
    layer(g, this.back, this.backBlur, blurFar, 0, 0, W, H);
    layer(g, this.street, this.streetBlur, blurFar * 0.9, 0, 0, W, H);
    if (lights) {
      g.globalCompositeOperation = 'lighter';
      for (const [x, y, r, kind] of a.lights) glow(g, x, y, r * (kind === 'candle' ? 1 : 1.3) * (1 + Math.sin(t * 9 + x) * 0.02), '255,206,140', kind === 'candle' ? 0.5 : 0.42);
      for (const [x, y, s] of a.bulbs) { const tw = 0.6 + 0.4 * Math.sin(t * (1.3 + (x % 5) * 0.3) + y); glow(g, x, y, 5 + s * 9, '255,228,170', 0.55 * tw + 0.2); }
      for (const [x, y, w] of a.windows) glow(g, x, y, w * 1.2, '255,200,130', 0.07);
      g.globalCompositeOperation = 'source-over';
    }
    this.her.draw(g, { blur: blurHer });
    layer(g, this.front, this.frontBlur, blurFar * 0.7, 0, 0, W, H);
    this.snow.draw(g, 0.9);
  }

  draw(g) {
    const vf = this.vf, f = vf.focus;
    // dans le viseur : la profondeur de champ suit la mise au point
    g.save();
    if (vf.t > 0) vf.apply(g);
    const blurFar = vf.t > 0.5 && this.subject ? 0.3 + 0.7 * f : 0;
    const blurHer = vf.t > 0.5 ? (this.subject ? 1 - f : 0.6) : 0;
    this.drawWorld(g, { blurFar, blurHer });
    g.restore();
    if (this.captureNext) { this.captureNext = false; this.photo = vf.capture(this.game.canvas); }
    // lui, au premier plan, et l'écran de son appareil
    this.him.draw(g, (gg, r) => {
      if (this.showing && this.photo) { gg.drawImage(this.photo, r.x, r.y, r.w, r.h); return; }
      const fw = 600 / vf.Z;
      const sc = r.w / fw;
      gg.translate(r.x + r.w / 2, r.y + r.h / 2); gg.scale(sc, sc); gg.translate(-vf.aim.x, -vf.aim.y);
      gg.drawImage(this.back, 0, 0, W, H); gg.drawImage(this.street, 0, 0, W, H);
      this.her.draw(gg);
    });
    vf.drawOverlay(g);
  }
}
