// LES MAINS (lieu s03). Chapitre 1 : les rapprocher. Chapitre 6 : elles ne se rejoignent plus ; il faut les séparer.
// Les deux mains sont des calques : le code les déplace pour que le bout de l'auriculaire de lui
// (repère « bout ») rejoigne le bout de l'index d'elle (repère « bout »).
import { W, H, U, clamp, glow } from '../game.js';
import { draw } from '../assets.js';
import { panelRect } from './tableau.js';
import { Character } from './character.js';

export class Mains {
  constructor(mode = 'meet') { this.mode = mode; }
  async load() {
    const g = this.game, A = g.assets;
    this.plaque = await A.get(this.mode === 'meet' ? 's03.plaque' : 's03.plaque-froide');
    this.his = await new Character(g, 's03.main-lui').load();
    this.her = await new Character(g, 's03.main-elle', { variants: ['approche', 'retrait'] }).load();
    this.his.breathe = 0.002; this.her.breathe = 0.002;
    // tant que les calques des mains manquent : les vignettes de r00.mains, fondues au rythme du geste
    this.prov = this.his.base.placeholder || this.her.base.placeholder || this.his.base.provisoire || this.her.base.provisoire;
    if (this.prov) { this.pv = {}; for (const k of ['1', '2', '3', '4', '5']) this.pv[k] = await A.get('prov.mains.' + k, { placeholder: false }); }
  }
  enter() {
    const g = this.game;
    this.p = 0; this.sep = 0; this.herOff = 0; this.attempts = 0;
    this.touched = false; this.finished = false; this.t = 0; this.beatT = 0; this.warm = 0; this.phase = null;
    this.her.set(null);
    // écart initial entre les deux bouts de doigts, et décalage vertical à rattraper
    const a = this.his.base.ancres.bout || [this.his.base.x + this.his.base.w, this.his.base.y + this.his.base.h / 2];
    const b = this.her.base.ancres.bout || [this.her.base.x, this.her.base.y + this.her.base.h / 2];
    this.gap = b[0] - a[0]; this.gapY = b[1] - a[1];
    g.focusX = W / 2; g.focusY = H * 0.6;
    const hintAt = [a[0] - 200 * U / 2, a[1] - 160 * U / 2];
    if (this.mode === 'meet') {
      g.sfx.ambience({ city: 0.35, wind: 0.35, hush: 1 });
      g.music.set({ intensity: 0.3, warmth: 0.3 });
      g.say('Plus tard, ce soir-là.', { x: W / 2, y: H * 0.22, who: 'note', dur: 3 });
    } else {
      g.grade.cold = 0.22; g.grade.desat = 0.2;
      g.sfx.ambience({ city: 0.25, wind: 0.5, hush: 1 });
      g.music.flags = {};
      g.music.set({ dissolve: 0, intensity: 0.6, strip: 0 });
      g.music.goTo('rupture', { at: 'bar', fade: 4 });
    }
    this.hint = g.hint('drag-right', hintAt[0], hintAt[1], this.mode === 'meet' ? 'approcher sa main de la sienne' : 'chercher sa main');
    if (/[?&]auto/.test(location.search)) setTimeout(() => (this.mode === 'meet' ? this.touch() : this.separate()), 2500);
  }
  exit() { this.hint && this.hint.remove(); }

  // déplacement des mains selon le geste
  place() {
    const meet = this.mode === 'meet';
    const reach = this.gap - (meet ? 40 * U : 0);          // il parcourt presque tout l'écart…
    const herStep = meet ? Math.min(1, this.p * 1.2) * 40 * U + (this.touched ? 12 * U : 0) : 0; // …elle fait le reste
    this.his.dx = this.p * reach - this.sep * W * 0.36;
    this.his.dy = this.p * this.gapY * 0.5;
    this.her.dx = -herStep + this.herOff;
    this.her.dy = -this.p * this.gapY * 0.5 * (meet ? 1 : 0);
  }

  onMove(x, y, dx) {
    const g = this.game;
    if (this.finished) return;
    if (this.mode === 'meet') {
      const res = 1 - this.p * 0.65; // plus on s'approche, plus le geste hésite
      this.p = clamp(this.p + (dx / (W * 0.47)) * res);
      g.music.p.intensity = 0.3 + this.p * 0.5;
      if (this.p > 0.75) this.her.set('approche');
      if (this.p > 0.15 && this.hint) { this.hint.remove(); this.hint = null; }
      if (this.p >= 1) this.touch();
    } else if (this.phase !== 'separate') {
      const before = this.p;
      this.p = clamp(this.p + dx / (W * 0.4), 0, 0.75);
      if (this.p > before) { this.herOff = Math.max(this.herOff, (this.p - 0.25) * W * 0.38); this.her.set('retrait'); }
      if (this.p > 0.15 && this.hint) { this.hint.remove(); this.hint = null; }
      if (this.p >= 0.6 && !this.reached) {
        this.reached = true; this.attempts++; g.haptic(12);
        if (this.attempts === 1) g.say('Je ne peux pas.', { x: W * 0.68, y: H * 0.36, who: 'her', dur: 3 });
      }
      if (this.p < 0.3) this.reached = false;
      if (this.attempts >= 2 && this.p < 0.4) {
        this.phase = 'separate';
        const a = this.his.anchor('bout');
        this.hint = g.hint('drag-left', a[0] - 200 * U, a[1] - 80 * U, 'retirer sa main');
      }
    } else {
      // la séparation : c'est le joueur qui éloigne sa main ; la musique s'éteint avec ce geste
      if (dx < 0) this.sep = clamp(this.sep - dx / (W * 0.37));
      this.herOff += Math.max(0, -dx) * 0.6;
      g.music.p.dissolve = clamp(this.sep * 1.05);
      g.sfx.setDistance(this.sep * 0.7, 0.5);
      g.grade.desat = 0.2 + this.sep * 0.5;
      if (this.sep > 0.1 && this.hint) { this.hint.remove(); this.hint = null; }
      if (this.sep >= 1) this.separate();
    }
  }

  async touch() {
    const g = this.game;
    this.touched = true; this.finished = true;
    g.haptic(30); g.sfx.sparkle(0.04);
    const tp = g.touchAt || [W / 2, H * 0.6]; g.bloom(tp[0], tp[1], 1.6);
    g.music.cue('note', { midi: 79, vel: 0.26, dur: 4 });
    g.music.set({ warmth: 0.8, intensity: 0.7 });
    g.music.goTo('amour', { at: 'bar', fade: 3 });
    await g.wait(9);
    this.done && this.done();
  }
  async separate() {
    const g = this.game;
    this.finished = true;
    g.music.flag('lastNotes');
    g.sfx.silence(6);
    await g.wait(10); // les dernières notes du thème, puis le silence
    this.done && this.done();
  }

  update(dt) {
    const g = this.game;
    this.t += dt;
    this.his.update(dt); this.her.update(dt);
    const bpm = this.mode === 'meet' ? (this.touched ? 70 : 62 + this.p * 60) : 58 - this.sep * 20;
    this.beatT -= dt;
    if (this.beatT <= 0 && (this.p > 0.05 || this.mode !== 'meet') && !(this.mode !== 'meet' && this.sep >= 1)) {
      this.beatT = 60 / bpm;
      const gain = this.mode === 'meet' ? 0.12 + this.p * 0.35 : 0.25 * (1 - this.sep);
      if (gain > 0.02) { g.sfx.heartbeat(gain); if (this.p > 0.4 && !this.touched) g.haptic(5); }
    }
    if (this.touched) { this.warm = Math.min(1, this.warm + dt * 0.3); g.grade.warm = this.warm * 0.22; }
    if (this.mode !== 'meet') {
      if (!g.holding && this.phase !== 'separate') { this.p = Math.max(0, this.p - dt * 0.4); if (this.p < 0.2) this.her.set(null); }
      if (this.sep >= 1) g.grade.dark = Math.min(0.5, g.grade.dark + dt * 0.08);
    }
    this.place();
    g.reflowUI();
  }

  drawProv(g) {
    g.fillStyle = '#e9e0d4'; g.fillRect(-W, -H, W * 3, H * 3);
    const v = this.pv, ref = v['1'];
    if (!ref) return;
    const rect = panelRect({ ...ref, small: true }, 'center', 1.25, this.game.visibleWorld());
    const meet = this.mode === 'meet';
    // quelles vignettes, avec quel poids
    let mixes;
    if (meet) mixes = this.p < 0.5 ? [['1', 1 - this.p * 2], ['2', this.p * 2]] : [['2', 1 - (this.p - 0.5) * 2], ['3', (this.p - 0.5) * 2]];
    else if (this.phase !== 'separate') mixes = [['2', 1 - Math.min(1, this.p * 1.6)], [this.reached || this.attempts ? '5' : '3', Math.min(1, this.p * 1.6)]];
    else mixes = [['5', 1 - this.sep]];
    if (meet && this.touched) mixes = [['3', 1 - Math.min(1, this.warm * 1.5)], ['4', Math.min(1, this.warm * 1.5)]];
    g.save();
    g.translate(rect.x + rect.w / 2, rect.y + rect.h / 2); g.rotate(-0.012); g.translate(-rect.x - rect.w / 2, -rect.y - rect.h / 2);
    g.fillStyle = 'rgba(45,34,48,0.28)'; g.fillRect(rect.x + 14 * U, rect.y + 22 * U, rect.w, rect.h);
    g.fillStyle = '#f4eee4'; g.fillRect(rect.x - 12 * U, rect.y - 12 * U, rect.w + 24 * U, rect.h + 24 * U);
    for (const [k, a] of mixes) if (v[k] && a > 0.01) { g.globalAlpha = a; g.drawImage(v[k].c, rect.x, rect.y, rect.w, rect.h); }
    g.restore();
  }

  draw(g) {
    if (this.prov) return this.drawProv(g);
    draw(g, this.plaque);
    // ombres portées sur la pierre
    g.save(); g.globalAlpha = 0.2; g.fillStyle = '#3c2f3e';
    for (const c of [this.his, this.her]) { const b = c.base; g.beginPath(); g.ellipse(b.x + b.w / 2 + c.dx, b.y + b.h * 0.92 + c.dy, b.w * 0.42, 26 * U, 0, 0, 6.283); g.fill(); }
    g.restore();
    this.his.draw(g);
    this.her.draw(g);
    if (this.touched) {
      const [x, y] = this.his.anchor('bout');
      g.save(); g.globalCompositeOperation = 'lighter';
      glow(g, x, y, (140 + Math.sin(this.t * 2) * 10) * U, '255,210,150', 0.35 * this.warm);
      g.restore();
    }
  }
}
