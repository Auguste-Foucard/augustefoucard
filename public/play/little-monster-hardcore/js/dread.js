// Direction de l'effroi : plus on avance, plus la maison, la créature et l'interface deviennent hostiles.
// Événements aléatoires (murmures, noir total, regard fixe, tête qui bascule, silhouette, interface qui se corrompt,
// faux plantage, coups sur la vitre, sursauts) et mises en scène à chaque changement de palier.
import { THREE } from './engine.js';
import { clamp, rand, pick, chance, lerp, damp, ease } from './util.js';
import { haptic, hapticPattern } from './haptics.js';
import { line, metaLine } from './story.js';

export class Dread {
  constructor(G) { this.G = G; this.t = 0; this.sessionT = 0; this.next = 55; this.lock = 0; this.scareCool = 150; this.stareT = 0; this.approachEv = 0; this.boost = 0; this.hb = 0; this.spT = 40; this.last = null; }
  get cfg() { return this.G.meta.settings.horror || 'cauchemar'; }
  get mult() { return this.cfg === 'doux' ? 0.4 : this.cfg === 'normal' ? 0.75 : 1; }
  /** Position d'effroi : le palier, plus 1,4 par cycle déjà terminé (la créature se souvient). */
  get lp() { return Math.min(6.9, this.G.game.lp + (this.G.s.cycle - 1) * 1.4); }
  get h() { return clamp((this.lp - 1.4) / 4.4); }
  get bucket() { const h = this.h; return h < 0.1 ? 0 : h < 0.35 ? 1 : h < 0.6 ? 2 : h < 0.85 ? 3 : 4; }
  get busy() { const G = this.G; return this.lock > 0 || G.ui.blocking() || G.game.busy > 0 || G.timeScale !== 1; }
  approachBase() { return clamp((this.lp - 4.3) / 2.6) * 0.6; }
  look(sec) { this.stareT = Math.max(this.stareT, sec); }

  update(dt) {
    const G = this.G, cre = G.cre, s = G.s; this.t += dt; this.sessionT += dt; this.lock = Math.max(0, this.lock - dt); this.scareCool -= dt; this.stareT = Math.max(0, this.stareT - dt);
    const lp = this.lp, h = this.h;
    cre.horror = s.neant ? 0 : h; cre.stare = this.stareT; cre.horrorBoost = damp(cre.horrorBoost, this.boost, 7, dt);
    cre.approach = damp(cre.approach, s.neant ? 0 : this.approachBase() + this.approachEv, 1.6, dt);
    document.body.dataset.dread = this.bucket;
    if (G.ui.blocking() && !document.body.classList.contains('scare')) return;
    // Battement de cœur de fond, de plus en plus rapide
    if (lp >= 3.2 && !s.neant && G.audio.ok) { this.hb -= dt; if (this.hb <= 0) { this.hb = lerp(1.5, 0.62, clamp((lp - 3.2) / 3.5)); G.audio.beat((0.04 + h * 0.14) * this.mult); } }
    if (s.neant) return this.spiritEvents(dt);
    if (this.busy || lp < 1) return;
    this.next -= dt * this.mult; if (this.next > 0) return; this.next = lerp(80, 14, h) * rand(0.75, 1.3); this.fire();
  }

  fire() {
    const lp = this.lp, pool = []; const add = (id, w, min) => { if (lp >= min && id !== this.last) pool.push([id, w]); };
    add('whisper', 4, 1.0); add('flicker', 3, 1.1); add('stare', 3, 1.4); add('shadow', 2, 2.0); add('line', 3, 2.0); add('blackout', 2, 2.2); add('tilt', 2, 2.5);
    add('uifault', 2, 3.0); add('breath', 2, 3.4); add('freeze', 1, 4.5); add('knock', 2, 5.4);
    if (this.cfg !== 'doux' && this.scareCool <= 0 && this.sessionT > 70 && lp >= 2.6) add('scare', 4, 2.6);
    if (!pool.length) return; let r = Math.random() * pool.reduce((a, b) => a + b[1], 0); let id = pool[0][0]; for (const [i, w] of pool) { if ((r -= w) <= 0) { id = i; break; } }
    this.last = id; this.run(id);
  }

  run(id) {
    const G = this.G, { cre, world, engine, audio, TW, ui } = G; const h = this.h, lp = this.lp, m = this.mult;
    switch (id) {
      case 'whisper': this.lock = 3; audio.whisper(3 + ((Math.random() * 4) | 0), (0.07 + h * 0.12) * m); this.look(2); if (chance(0.45)) TW.at(1.2, () => G.game.say(line('dread', G.game.L), 'creepy')); break;
      case 'flicker': this.lock = 3; world.flicker(0.5 + h * 0.6); audio.play('lamp'); TW.at(0.3, () => audio.play('lamp')); if (lp >= 2 && chance(0.6)) TW.at(0.9, () => audio.giggle(clamp((lp - 2) / 4), (0.05 + h * 0.07) * m)); break;
      case 'stare': this.lock = 8; this.look(rand(5, 8)); this.boost = 0.15; TW.at(6, () => (this.boost = 0)); audio.tinnitus(3, 0.02 * m); break;
      case 'shadow': this.lock = 3; world.showShadow(rand(0.9, 1.5)); audio.play('creak'); haptic('soft'); break;
      case 'line': this.lock = 5; G.game.say(chance(0.5) ? metaLine(G.s, G.game.L, 0) : line('dread', G.game.L), 'creepy'); this.look(3); break;
      case 'blackout': this.blackout(rand(1.6, 2.8)); break;
      case 'tilt': this.lock = 4; { const sd = chance(0.5) ? 1 : -1; TW.to(cre, 'tiltSnap', sd * 1.15, 0.05, ease.out); audio.play('crack'); this.look(2.4); TW.at(1.7, () => { TW.to(cre, 'tiltSnap', 0, 0.06, ease.out); audio.play('crack'); }); } break;
      case 'uifault': this.lock = 4; ui.corrupt(1.2 + h); audio.staticBurst(0.6, (0.08 + h * 0.08) * m); hapticPattern([40, 30, 40, 30, 90]); TW.run(0.6, (k) => (engine.fx.glitch = Math.sin(k * Math.PI))); TW.at(0.62, () => (engine.fx.glitch = 0)); break;
      case 'breath': this.lock = 5; audio.breath(3.6, (0.08 + h * 0.12) * m); this.look(3.8); this.approachEv = 0.12; TW.to(this, 'approachEv', 0, 4, ease.inOut, 0.5); break;
      case 'freeze': this.crash(); break;
      case 'knock': this.knock(); break;
      case 'scare': this.scare(0.6 + h * 0.4); break;
    }
  }

  /** Noir total : seuls ses yeux brillent. Quand la lumière revient, il est plus près. */
  blackout(sec) {
    const { world, audio, cre, TW, engine } = this.G; const h = this.h; this.lock = sec + 3; audio.duck(0, 0.1); audio.play('lamp'); world.blackout = 1; cre.faceGlow = 1.3; audio.tinnitus(sec, 0.03 * this.mult); this.look(sec + 1);
    TW.at(sec * 0.5, () => audio.whisper(3, 0.11 * this.mult));
    TW.at(sec, () => { world.blackout = 0; cre.faceGlow = 0; audio.duck(1, 1.5); audio.play('lamp'); this.approachEv = 0.1 + h * 0.2; TW.to(this, 'approachEv', 0, 10, ease.inOut, 3); engine.shake(6); haptic('strong'); cre.kick(-5); });
  }
  /** Faux plantage : l'écran se fige et affiche une erreur, puis une voix te demande de ne pas partir. */
  crash() {
    const G = this.G, { audio, TW, ui } = G; this.lock = 6; audio.duck(0, 0.02); audio.staticBurst(0.3, 0.1); G.timeScale = 0; ui.crash(1.5);
    TW.at(1.6, () => { G.timeScale = 1; audio.duck(1, 3); audio.whisper(4, 0.16 * this.mult); G.game.say('Ne ferme pas le jeu.', 'creepy'); this.look(4); });
  }
  /** Quelqu'un frappe à la vitre, de l'intérieur. */
  knock() {
    const G = this.G, { audio, engine, TW, ui, cre } = G; const h = this.h; this.lock = 5; audio.knock((0.3 + h * 0.2) * this.mult, 3); this.look(4);
    [0.05, 0.25, 0.5].forEach((d, i) => TW.at(d, () => { engine.shake(10 + i * 4); haptic('strong'); cre.kick(-2); })); TW.at(0.6, () => ui.addCrack());
    this.approachEv = 0.35; TW.to(this, 'approachEv', 0, 5, ease.inOut, 1.5);
  }
  /** Sursaut : silence, battements qui s'accélèrent, puis son visage envahit l'écran avec un cri. */
  scare(strength = 1, cb = {}) {
    const G = this.G, { cre, engine, audio, TW } = G; const hp = () => cre.headWorld(); this.lock = 12; this.scareCool = lerp(150, 70, this.h) / Math.max(0.5, this.mult); document.body.classList.add('scare');
    audio.duck(0, 0.25); this.look(8); this.boost = 0;
    [0.5, 1.3, 2.0, 2.55, 3.0].forEach((b, i) => TW.at(b, () => { audio.beat(0.22 + i * 0.07); haptic('tick'); cre.kick(-1.2); }));
    TW.run(3.2, (k) => (this.boost = k * 0.3));
    TW.at(3.3, () => {
      cb.onSnap?.(); const p = hp(); engine.punchPos.set(p.x, p.y + 0.1, p.z + 3.0); engine.punchLook.copy(p); TW.run(0.07, (k) => (engine.punch = k * 0.97), 0, ease.out);
      cre.jaw = 1; this.boost = 0.55 + 0.45 * strength; audio.scream(strength); engine.shake(28); engine.flash(0xff1040, 0.85); engine.fx.invert = 1; TW.at(0.09, () => (engine.fx.invert = 0)); hapticPattern([80, 40, 160, 40, 300]);
      TW.run(0.7, (k) => (engine.roll = Math.sin(k * 40) * 0.05 * (1 - k)));
    });
    TW.at(4.5, () => { TW.run(0.5, (k) => (engine.punch = 0.97 * (1 - k)), 0, ease.inOut); cre.jaw = 0; this.boost = 0; });
    TW.at(5.4, () => { engine.punch = 0; engine.roll = 0; document.body.classList.remove('scare'); audio.duck(1, 4); this.look(0); this.approachEv = 0.25; TW.to(this, 'approachEv', 0, 12, ease.inOut, 2); G.game.say(pick(['Coucou.', 'Je te fais peur ?', 'Je suis là.', 'Encore ?']), 'creepy'); });
    TW.at(6.3, () => { this.lock = 4; cb.done?.(); });
  }
  /** Quand on le touche : il se fige, tourne la tête vers toi ou te supplie. */
  tapReact() {
    const G = this.G, { cre, audio } = G; if (this.lp < 3 || this.lock > 0) return; if (!chance(0.16 + this.h * 0.22)) return; this.lock = 3;
    cre.kick(-6); audio.whisper(2, 0.12 * this.mult); this.look(2.2); G.game.say(line('plead', G.game.L), 'creepy');
  }
  /** Avant d'utiliser un pouvoir il supplie, de plus en plus. */
  plead() { const G = this.G; if (this.lp < 2.8 || !chance(clamp(0.2 + this.h * 0.55))) return false; G.game.say(line('plead', G.game.L), 'creepy'); this.look(2); return true; }

  /** Mise en scène du changement de palier : chaque palier est pire que le précédent. */
  tierEvent(L, reveal, done) {
    const G = this.G, { cre, world, engine, audio, TW, ui } = G; const m = this.mult; let fin = false;
    const finish = () => { if (fin) return; fin = true; ui.cine(false); document.body.classList.remove('scare'); audio.duck(1, 2); this.lock = 3; done(); }; setTimeout(finish, 14000);
    this.lock = 30; this.next = Math.max(this.next, 25);
    if (L <= 1 || L >= 7) { reveal(); return finish(); }
    if (L === 2) { ui.cine(true); audio.duck(0, 0.2);
      TW.at(0.2, () => { world.blackout = 1; audio.play('lamp'); cre.faceGlow = 1.2; this.look(6); audio.tinnitus(2.6, 0.03 * m); });
      TW.at(1.4, () => audio.whisper(4, 0.14 * m)); TW.at(2.4, () => audio.giggle(0, 0.09 * m));
      TW.at(3.2, () => { world.blackout = 0; cre.faceGlow = 0; audio.play('lamp'); engine.flash(0xffffff, 0.5); engine.shake(8); haptic('strong'); reveal(); this.approachEv = 0.25; TW.to(this, 'approachEv', 0, 12, ease.inOut, 3); });
      TW.at(4.6, finish); return; }
    if (L === 3) { ui.cine(true); audio.duck(0, 0.3); this.look(8);
      [0.4, 0.9, 1.3, 2.0, 2.2].forEach((d) => TW.at(d, () => { world.flicker(0.25); audio.play('lamp'); }));
      TW.at(1.6, () => audio.whisper(6, 0.16 * m)); TW.at(3.0, () => { TW.to(cre, 'tiltSnap', 1.2, 0.05, ease.out); audio.play('crack'); haptic('strong'); });
      TW.at(3.6, () => { audio.giggle(0.8, 0.1 * m); reveal(); engine.flash(0xaa66ff, 0.5); engine.shake(10); });
      TW.at(4.6, () => TW.to(cre, 'tiltSnap', 0, 0.06, ease.out)); TW.at(5.4, finish); return; }
    if (L === 4) { this.scare(0.85, { onSnap: reveal, done: finish }); return; }
    if (L === 5) { ui.cine(true); audio.duck(0, 0.3); this.look(8);
      TW.run(3, (k) => engine.shake(5 + k * 12)); audio.knock(0.3 * m, 3); [0.4, 1.1, 1.8].forEach((d) => TW.at(d, () => { haptic('strong'); audio.play('crack'); }));
      TW.at(2.2, () => ui.setCracks(1)); TW.at(3.0, () => { reveal(); audio.scream(0.6 * m + 0.2); engine.flash(0xff1040, 0.7); engine.shake(24); hapticPattern([80, 40, 200]); });
      TW.at(3.2, () => TW.run(0.5, (k) => (engine.roll = Math.sin(k * 30) * 0.05 * (1 - k)))); TW.at(5.2, finish); return; }
    if (L === 6) { ui.cine(true); audio.duck(0, 0.3); this.look(12); audio.breath(5, 0.12 * m);
      TW.to(this, 'approachEv', 0.55, 3.6, ease.inOut); [3.8, 4.2, 4.6].forEach((d, i) => TW.at(d, () => { audio.knock(0.4 * m, 1); engine.shake(16 + i * 4); haptic('strong'); ui.addCrack(); }));
      TW.at(5.4, () => { ui.cine(false); this.scare(1, { onSnap: reveal, done: finish }); }); return; }
  }

  // ---------- Néant : les esprits ----------
  spiritEvents(dt) {
    const G = this.G; if (G.ui.blocking() || !G.spirits.list.length) return; this.spT -= dt * this.mult; if (this.spT > 0) return; this.spT = rand(22, 40);
    const r = Math.random(); const sp = G.spirits;
    if (r < 0.4) { sp.setMood('scream', 3); G.audio.whisper(5, 0.16 * this.mult, rand(-1, 1)); G.engine.shake(5); }
    else if (r < 0.7) { sp.setMood('cry', 5); G.audio.giggle(0.9, 0.08 * this.mult); }
    else { sp.setMood('stare', 4); world_flicker(G); G.audio.beat(0.2 * this.mult); }
  }
}
function world_flicker(G) { G.world.flicker(0.6); G.audio.play('lamp'); }
