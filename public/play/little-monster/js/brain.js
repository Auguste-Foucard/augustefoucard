// Comportement : la créature décide seule de ce qu'elle fait (errer, jouer, dormir, se cacher,
// s'approcher ou s'éloigner du doigt) en fonction de ses statistiques et de sa mémoire.
import { clamp, rand, chance, lerp, damp } from './util.js';

export class Brain {
  constructor(cre, room) { this.cre = cre; this.room = room; this.state = 'idle'; this.timer = 1.5; this.tx = null; this.override = null; this.overT = 0; this.pointer = null; this.pointerIdle = 0; this.react = null; this.lock = 0; this.ball = null; this.food = null; this.saidApproach = 0; }

  /** Une expression temporaire (réaction à une interaction), qui prend le pas sur l'humeur. */
  express(expr, sec = 1.4) { this.react = { ...expr }; this.reactT = sec; }
  setState(s, timer = rand(2, 5), tx = null) { this.state = s; this.timer = timer; this.tx = tx; }
  /** Un état imposé (ex. manger, dormir) qui bloque les décisions spontanées. */
  force(s, sec, tx = null) { this.setState(s, sec, tx); this.lock = sec; }

  moodExpr(st, L) {
    const h = st.happy / 100, f = st.fear / 100, en = st.energy / 100, tr = st.trust / 100, c = st.corruption / 100;
    const e = { eyeOpen: 1, happyEyes: 0, pupil: lerp(0.75, 1.15, h) - f * 0.35, smile: lerp(-0.7, 0.75, h) - f * 0.5, mouth: 0, brow: -(f * 0.9 + (1 - h) * 0.4) + (L >= 4 ? 0.6 : 0),
      blush: clamp(0.15 + h * 0.5 - c * 0.3), tears: h < 0.18 ? (0.18 - h) * 4 : 0, shiver: f > 0.6 ? (f - 0.6) * 2 : 0, droop: clamp((1 - h) * 0.6 + f * 0.5 - 0.2 + (en < 0.25 ? 0.3 : 0)), sweat: f > 0.7 ? 0.8 : 0, cat: h > 0.55 && f < 0.3 ? 1 : 0, squint: en < 0.3 ? (0.3 - en) * 2 : 0 };
    if (L >= 5) { e.smile = 1.25; e.mouth = 0.12; e.brow = 0.4; e.pupil = 0.7; e.blush = 0; e.tears = 0; e.droop = 0; e.cat = 0; e.shiver = 0; e.sweat = 0; }
    else if (L === 4 && f < 0.5) { e.smile = 0.25; e.brow = 0.5; e.squint = 0.25; }
    if (tr < 0.2 && L < 4) e.brow = Math.min(e.brow, -0.4);
    return e;
  }

  update(dt, st, L, env) {
    const cre = this.cre, room = this.room; this.lock = Math.max(0, this.lock - dt); this.timer -= dt;
    // Expression
    const base = this.moodExpr(st, L); if (this.react) { this.reactT -= dt; Object.assign(base, this.react); if (this.reactT <= 0) this.react = null; }
    const there = this.tx === null || Math.abs(cre.x - this.tx) < 14;
    this.asleep = this.state === 'sleep' && there; this.hidden = this.state === 'hide' && there;
    if (this.asleep) Object.assign(base, { eyeOpen: 0, smile: 0.3, mouth: 0, brow: 0, tears: 0, shiver: 0, happyEyes: 0 });
    cre.target = base;
    cre.sleepT = this.asleep ? 1 : 0; cre.hideT = this.hidden ? 1 : 0;
    cre.ty = this.asleep ? room.bed.y + cre.R * 0.1 : this.hidden ? room.cush.y + cre.R * 0.05 : room.gy;
    cre.coverT = this.state === 'cower' ? 1 : (this.react?.cover ? 1 : 0);
    cre.armT = this.react?.arm ?? (this.state === 'cheer' ? 1 : 0);
    // Regard : le doigt s'il est là, sinon la balle, la nourriture, ou un point de la chambre.
    const p = this.pointer; if (p) this.pointerIdle += dt; else this.pointerIdle = 0;
    if (this.ball) { cre.look.x = this.ball.x; cre.look.y = this.ball.y; }
    else if (this.food) { cre.look.x = this.food.x; cre.look.y = this.food.y; }
    else if (p && !this.asleep) { cre.look.x = p.x; cre.look.y = p.y; }
    else if (L >= 5) { cre.look.x = cre.x; cre.look.y = cre.y + 200; } // il te fixe
    else if (this.timer % 3 < dt) { cre.look.x = cre.x + rand(-300, 300); cre.look.y = cre.y - rand(0, 300); }

    // Mouvement vers la cible
    const speed = cre.R * (2.2 + st.energy / 60) * (st.fear > 60 ? 1.35 : 1);
    if (this.tx !== null) { const dx = this.tx - cre.x; if (Math.abs(dx) > 6) { cre.vx = damp(cre.vx, Math.sign(dx) * speed, 8, dt); } else { cre.vx = damp(cre.vx, 0, 12, dt); if (this.state === 'wander' || this.state === 'approach' || this.state === 'retreat') this.tx = null; } }
    else cre.vx = damp(cre.vx, 0, 10, dt);
    cre.x = clamp(cre.x, room.minX, room.maxX);

    // Petits rebonds de bonheur en marchant
    if (Math.abs(cre.vx) > 10 && cre.grounded && st.happy > 65 && L < 3 && chance(dt * 1.2)) cre.jump(0.35);
    if (this.state === 'play_self') { cre.spin += dt * 9; if (cre.grounded && chance(dt * 2)) cre.jump(0.6); } else cre.spin = 0;

    // Balle
    if (this.ball && this.state === 'chase') this.tx = this.ball.x;

    if (this.lock > 0 || this.timer > 0) return this.reactToPointer(dt, st, L);
    this.decide(st, L, env);
  }

  reactToPointer(dt, st, L) {
    const p = this.pointer, cre = this.cre; if (!p || this.lock > 0 || ['sleep', 'hide', 'chase', 'eat'].includes(this.state)) return;
    const d = Math.abs(p.x - cre.x); const nearRoom = p.y > this.room.yH * 0.5;
    if (!nearRoom || this.pointerIdle < 0.9) return;
    if (st.trust > 45 && st.fear < 55 && d > cre.R * 2.2 && L < 5) { this.setState('approach', rand(2, 3), clamp(p.x - Math.sign(p.x - cre.x) * cre.R * 1.4, this.room.minX, this.room.maxX)); if (this.saidApproach-- <= 0) { this.saidApproach = 6; return 'approach'; } }
    else if ((st.trust < 22 || st.fear > 70) && d < cre.R * 2.5 && L < 4) { this.setState('retreat', rand(1.5, 2.5), clamp(cre.x + Math.sign(cre.x - p.x) * cre.R * 3, this.room.minX, this.room.maxX)); if (this.saidApproach-- <= 0) { this.saidApproach = 6; return 'away'; } }
    else if (L >= 5 && d > cre.R) { this.setState('approach', 2, clamp(p.x, this.room.minX, this.room.maxX)); }
  }

  decide(st, L, env) {
    const room = this.room, cre = this.cre; const r = Math.random();
    if (st.energy < 15 && L < 5) return this.goSleep();
    if ((st.fear > 70 || env.shadows) && L < 4 && r < 0.6) return this.setState('hide', rand(5, 9), room.cush.x);
    if (st.fear > 55 && L < 4 && r < 0.5) return this.setState('cower', rand(2, 4));
    if (L >= 5) { // il ne fait plus grand-chose : il observe
      if (r < 0.6) return this.setState('stare', rand(3, 6), room.L + room.SW * 0.5);
      return this.setState('wander', rand(2, 4), rand(room.minX, room.maxX));
    }
    if (st.happy > 60 && st.energy > 40 && r < 0.25) return this.setState('play_self', rand(1.2, 2.2));
    if (st.happy > 70 && r < 0.38) { cre.jump(0.7); return this.setState('cheer', 1.2); }
    if (r < 0.7) return this.setState('wander', rand(2, 4.5), rand(room.minX, room.maxX));
    if (st.energy < 35 && r < 0.85) return this.goSleep(rand(4, 7));
    this.setState('idle', rand(2, 4));
  }
  goSleep(sec = rand(6, 10)) { this.setState('walkbed', 0.1, this.room.bed.x); this.state = 'sleep'; this.timer = sec; this.tx = this.room.bed.x; }
  wake() { if (this.state === 'sleep') { this.setState('idle', 1.5); return true; } return false; }
}
