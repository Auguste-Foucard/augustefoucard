// LES MAINS. Chapitre 1 : les rapprocher. Chapitre 6 : elles ne se rejoignent plus ; il faut les séparer.
import { W, H, clamp, glow } from '../game.js';
import { balustrade } from '../art/balustrade.js';
import { hand } from '../art/people.js';

export class Mains {
  constructor(mode = 'meet') { this.mode = mode; }
  async load() {
    const g = this.game;
    const art = (this.art = balustrade());
    this.back = await g.bake(art.back, W, H, { scale: 0.7, blur: 3 });
    this.stone = await g.bake(art.stone, W, H);
    const hs = Math.min(1.8, g.bakeScale * 1.1);
    this.hisHand = await g.bake(hand({ who: 'him' }), 0, 0, { scale: hs, box: [-460, -20, 1040, 340] });
    this.herHand = await g.bake(hand({ who: 'her' }), 0, 0, { scale: hs, box: [-460, -20, 1040, 340] });
  }
  enter() {
    const g = this.game;
    this.p = 0;          // rapprochement (0..1)
    this.sep = 0;        // séparation (0..1)
    this.herOff = 0;     // elle recule (chapitre 6)
    this.attempts = 0;
    this.touched = false; this.t = 0; this.beatT = 0; this.warm = 0;
    g.focusX = W / 2; g.focusY = 640;
    if (this.mode === 'meet') {
      g.sfx.ambience({ city: 0.35, wind: 0.35, hush: 1 });
      g.music.set({ intensity: 0.3, warmth: 0.3 });
      g.say('Plus tard, ce soir-là.', { x: W / 2, y: 230, who: 'note', dur: 3 });
      this.hint = g.hint('drag-right', 470, 560);
    } else {
      g.grade.cold = 0.28; g.grade.desat = 0.25;
      g.sfx.ambience({ city: 0.25, wind: 0.5, hush: 1 });
      g.music.flags = {};
      g.music.set({ dissolve: 0, intensity: 0.6, strip: 0 });
      g.music.goTo('rupture', { at: 'bar', fade: 4 });
      this.hint = g.hint('drag-right', 470, 560);
    }
  }
  exit() { this.hint && this.hint.remove(); }

  hisX() { return -60 + this.p * 468 - this.sep * 560; }
  herX() { return 1290 - (this.mode === 'meet' ? this.p * 30 + (this.touched ? 10 : 0) : 0) + this.herOff; }

  onMove(x, y, dx) {
    const g = this.game;
    if (this.finished) return;
    if (this.mode === 'meet') {
      if (this.touched) return;
      // plus on s'approche, plus le geste hésite
      const res = 1 - this.p * 0.65;
      this.p = clamp(this.p + (dx / 750) * res);
      g.music.p.intensity = 0.3 + this.p * 0.5;
      if (this.p > 0.15 && this.hint) { this.hint.remove(); this.hint = null; }
      if (this.p >= 1) this.touch();
    } else {
      if (this.phase !== 'separate') {
        // il essaie encore : elle s'éloigne d'autant
        const before = this.p;
        this.p = clamp(this.p + dx / 650, 0, 0.75);
        if (this.p > before) this.herOff = Math.max(this.herOff, (this.p - 0.25) * 600);
        if (this.p > 0.15 && this.hint) { this.hint.remove(); this.hint = null; }
        if (this.p >= 0.6 && !this.reached) {
          this.reached = true; this.attempts++;
          g.haptic(12);
          if (this.attempts === 1) { const [x0] = [this.herX() - 200]; g.say('Je ne peux pas.', { x: W * 0.68, y: 380, who: 'her', dur: 3 }); }
        }
        if (this.p < 0.3) this.reached = false;
        if (this.attempts >= 2 && this.p < 0.4 && !this.phase) {
          this.phase = 'separate';
          this.hint = g.hint('drag-left', 520, 560);
        }
      } else {
        // la séparation : c'est le joueur qui éloigne sa main
        if (dx < 0) this.sep = clamp(this.sep - dx / 600);
        this.herOff += Math.max(0, -dx) * 0.6;
        g.music.p.dissolve = clamp(this.sep * 1.05);
        g.sfx.setDistance(this.sep * 0.7, 0.5);
        g.grade.desat = 0.25 + this.sep * 0.5;
        if (this.sep > 0.1 && this.hint) { this.hint.remove(); this.hint = null; }
        if (this.sep >= 1) this.separate();
      }
    }
  }

  async touch() {
    const g = this.game;
    this.touched = true; this.finished = true;
    g.haptic(30);
    g.sfx.sparkle(0.04);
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
    await g.wait(10);   // les dernières notes, puis le silence
    this.done && this.done();
  }

  update(dt) {
    const g = this.game;
    this.t += dt;
    // le cœur bat plus vite à mesure que les mains se rapprochent
    const bpm = this.mode === 'meet' ? (this.touched ? 70 : 62 + this.p * 60) : 58 - this.sep * 20;
    this.beatT -= dt;
    if (this.beatT <= 0 && (this.p > 0.05 || this.mode !== 'meet') && !(this.mode !== 'meet' && this.sep >= 1)) {
      this.beatT = 60 / bpm;
      const gain = this.mode === 'meet' ? 0.12 + this.p * 0.35 : 0.25 * (1 - this.sep);
      if (gain > 0.02) { g.sfx.heartbeat(gain); if (this.p > 0.4 && !this.touched) g.haptic(5); }
    }
    if (this.touched) { this.warm = Math.min(1, this.warm + dt * 0.3); g.grade.warm = this.warm * 0.22; }
    if (this.mode !== 'meet') {
      // sa main finit par partir, d'elle-même, quand il lâche
      if (!g.holding && this.phase !== 'separate') this.p = Math.max(0, this.p - dt * 0.4);
      if (this.sep >= 1) g.grade.dark = Math.min(0.5, g.grade.dark + dt * 0.08);
    }
    g.reflowUI();
  }

  draw(g) {
    const t = this.game.time;
    g.drawImage(this.back, 0, 0, W, H);
    // Paris en contrebas : bokeh
    g.globalCompositeOperation = 'lighter';
    for (const [x, y, r] of this.art.lights) glow(g, x, y, r * 1.6, '255,206,150', 0.18 + 0.06 * Math.sin(t * 0.8 + x));
    g.globalCompositeOperation = 'source-over';
    g.drawImage(this.stone, 0, 0, W, H);
    // ombres portées des mains sur la pierre
    const hy = 470, sy = 560;
    g.save(); g.globalAlpha = 0.22; g.fillStyle = '#3c2f3e';
    g.beginPath(); g.ellipse(this.hisX() + 330, 690, 210, 18, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(this.herX() - 330, 702, 210, 18, 0, 0, Math.PI * 2); g.fill();
    g.restore();
    // sa main à lui (vient de la gauche), un peu plus haut
    const breathe = Math.sin(t * 1.2) * 1.5;
    g.drawImage(this.hisHand, this.hisX() - 460, hy - 20 + breathe, 1040, 340);
    // sa main à elle (vient de la droite) — l'index se soulève vers lui quand il est tout près
    g.save();
    g.translate(this.herX(), sy - breathe * 0.6);
    g.scale(-1, 1);
    if (this.mode === 'meet' && this.p > 0.75) g.rotate(-(this.p - 0.75) * 0.08);
    g.drawImage(this.herHand, -460, -20, 1040, 340);
    g.restore();
    // le contact : une petite lumière chaude
    if (this.touched) {
      g.globalCompositeOperation = 'lighter';
      glow(g, W / 2 + 40, 672, 140 + Math.sin(t * 2) * 10, '255,210,150', 0.35 * this.warm);
      g.globalCompositeOperation = 'source-over';
    }
  }
}
