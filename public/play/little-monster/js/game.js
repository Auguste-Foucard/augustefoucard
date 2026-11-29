// Règles du jeu : statistiques, interactions, économie, anomalies, objectifs, journées, conséquences.
// Le Game relie la sauvegarde (s), la créature, la chambre, les effets, le son et l'interface.
import { clamp, rand, pick, chance, irand, fill, hex } from './util.js';
import { STATS, LEVELS, levelOf, levelPos, IRREVERSIBLE, DAY_START, DAY_END, CARE, POWERS, FEATURES, TREE, SHOP, byId, SOUVENIRS, FINAL_DAY } from './data.js';
import { DAYS, LATER, OBJECTIVE_TEXT, SOUVENIR_TEXTS } from './days.js';
import { line, memoryLine } from './lines.js';
import { freshToday, save } from './state.js';
import { COL } from './fx.js';
import { haptic } from './haptics.js';

export class Game {
  constructor(ctx) { Object.assign(this, ctx); this.ball = null; this.food = null; this.busy = 0; this.idleT = 8; this.petTicks = 0; this.anomT = 6; this.pendingEvent = null; this.sleepRun = null; this.lastLevel = levelOf(this.s.stats.corruption); }

  get L() { return levelOf(this.s.stats.corruption); }
  get lp() { return levelPos(this.s.stats.corruption); }
  get dayDef() { return DAYS[Math.min(this.s.day, FINAL_DAY)]; }
  vars() { return { name: this.s.name }; }
  say(ctx, sub, mood) { const t = line(ctx, this.L, sub); if (t) this.ui.say(this.cure(t), mood || this.moodOf()); }
  sayText(t, mood) { if (t) this.ui.say(this.cure(fill(t, this.vars())), mood || this.moodOf()); }
  /** Sous malédiction du murmure, ses mots se brouillent parfois. */
  cure(t) { if (!this.s.flags.cursedUntil || this.s.day > this.s.flags.cursedUntil || Math.random() > 0.35) return t; return t.split(' ').map((w) => (Math.random() < 0.35 ? w.replace(/[aeiouéè]/g, () => pick(['…', '#', 'ø', '̶'])) : w)).join(' '); }
  moodOf() { const st = this.s.stats; if (this.L >= 5) return 'creepy'; if (st.fear > 60) return 'scared'; if (st.happy < 30) return 'sad'; if (st.happy > 65) return 'happy'; return 'neutral'; }

  // ---------- Statistiques ----------
  /** Applique des effets (fx) en tenant compte de l'état : la confiance amortit la peur, la corruption ronge la joie… */
  apply(fx = {}, src = '') {
    const st = this.s.stats; const before = { ...st }; const out = {};
    for (const k in fx) {
      if (!(k in st)) continue; let v = fx[k];
      if (k === 'fear' && v > 0) v *= 1.2 - st.trust / 200;
      if (k === 'fear' && v < 0 && this.L >= 4) v *= 0.6;
      if ((k === 'happy' || k === 'affection') && v > 0) v *= 1 - st.corruption / 260;
      if (k === 'trust' && v > 0 && st.fear > 70) v *= 0.6;
      if (k === 'corruption' && v < 0 && st.corruption >= IRREVERSIBLE) v = 0; // irréversible
      st[k] = clamp(st[k] + v, 0, 100);
      if (k === 'corruption' && this.s.maxLevel >= 5) st[k] = Math.max(IRREVERSIBLE, st[k]);
      out[k] = st[k] - before[k];
    }
    this.ui.statDelta(out); this.checkLevel(); save(this.s); return out;
  }
  checkLevel() {
    const L = this.L; this.audio.setLevel(this.lp);
    if (L > this.lastLevel) {
      const prev = this.lastLevel; this.lastLevel = L; this.s.maxLevel = Math.max(this.s.maxLevel, L); this.ui.render();
      this.audio.duck(0, 0.3); setTimeout(() => this.audio.duck(1, 3), 2600);
      this.audio.play('level'); this.fx.shake(14); this.fx.flash([30, 0, 40], 0.7); haptic('strong');
      this.ui.banner(`Niveau ${L}`, LEVELS[L - 1].name, 'dark');
      this.journal('level', `La chambre a changé. Niveau ${L} : ${LEVELS[L - 1].name}.`);
      setTimeout(() => this.say('levelUp'), 1800);
      if (L >= 4 && prev < 4) this.s.cracks = Math.max(this.s.cracks, 2);
    } else if (L < this.lastLevel) {
      this.lastLevel = L; this.ui.render(); this.audio.play('purify'); this.fx.flash([255, 240, 200], 0.5);
      this.ui.banner('La lumière revient', LEVELS[L - 1].name, 'light'); this.journal('level', `Un peu de lumière est revenue. Niveau ${L} : ${LEVELS[L - 1].name}.`);
    }
  }
  /** Récompense : les étoiles et fragments s'envolent vers leurs compteurs. */
  reward(stars = 0, frags = 0, x = this.cre.x, y = this.cre.y - this.cre.H) {
    const s = this.s;
    if (stars < 0) { s.stars = Math.max(0, s.stars + stars); this.ui.counters(); }
    if (frags < 0) { s.frags = Math.max(0, s.frags + frags); this.ui.counters(); }
    const ns = Math.max(0, stars), nf = Math.max(0, frags);
    const per = (n) => Math.min(n, 8);
    for (let i = 0, k = per(ns); i < k; i++) { const share = Math.floor(ns / k) + (i < ns % k ? 1 : 0); this.fx.flyTo('star', x, y, () => this.ui.target('stars'), () => { s.stars += share; this.ui.counters('stars'); this.audio.play('star'); haptic('tick'); }, i * 0.06); }
    for (let i = 0, k = per(nf); i < k; i++) { const share = Math.floor(nf / k) + (i < nf % k ? 1 : 0); this.fx.flyTo('frag', x, y, () => this.ui.target('frags'), () => { s.frags += share; s.fragsEver = (s.fragsEver || 0) + share; this.ui.counters('frags'); this.audio.play('frag'); haptic('tick'); }, 0.1 + i * 0.07); }
    if (nf) this.ui.revealFrags();
    save(s);
  }
  journal(kind, text) { this.s.journal.push({ day: this.s.day, kind, text }); if (this.s.journal.length > 300) this.s.journal.shift(); }
  count(type, n = 1) { const t = this.s.today; t[type] = (t[type] || 0) + n; this.checkObjective(); }
  late() { return this.s.hour >= DAY_END; }
  spend(h) {
    const s = this.s; const before = s.hour; s.hour = Math.min(DAY_END, s.hour + h); const dh = s.hour - before;
    // Le temps passe : un peu de fatigue, l'humeur revient vers la moyenne.
    const st = s.stats; st.energy = clamp(st.energy - dh * 2.6, 0, 100); st.happy = clamp(st.happy + (50 - st.happy) * 0.02 * dh, 0, 100); st.fear = clamp(st.fear - dh * 0.8, 0, 100);
    if (s.hour >= DAY_END && before < DAY_END) { setTimeout(() => { this.say('late'); this.ui.lateHint(); this.audio.play('night'); }, 1200); }
    else if (s.hour >= 19 && before < 19) setTimeout(() => this.say('late'), 2500);
    this.ui.clock(); this.anyAction();
  }
  canAct(id, cost) {
    if (this.ui.blocking()) return false;
    if (this.sleepRun && id !== 'sleep') { this.wakeUp(true); return false; }
    if (this.busy > 0) { this.audio.play('deny'); this.cre.kick(1.5); return false; }
    if (this.late() && id !== 'pet') { this.ui.toast('Il est tard. Termine la journée.', 'moon'); this.audio.play('deny'); this.ui.pulseEndDay(); return false; }
    return true;
  }
  anyAction() { const t = this.s.today; t.any++; this.checkObjective(); this.maybeEvent(); this.maybeSouvenir(); }

  // ---------- Interactions bienveillantes ----------
  care(id) {
    if (!this.canAct(id)) return;
    const def = CARE.find((c) => c.id === id); this.audio.play('tap'); haptic('soft');
    switch (id) {
      case 'pet': return this.petButton(def);
      case 'feed': return this.ui.tray('food');
      case 'play': return this.startPlay(def);
      case 'sleep': return this.startSleep(def);
      case 'gift': return this.ui.tray('gift');
      case 'reassure': return this.reassure(def);
    }
  }
  /** Une caresse (bouton ou doigt qui frotte). Les gains diminuent au fil de la journée. */
  petTick(x, y) {
    const s = this.s, st = s.stats, t = s.today; const flinch = st.fear > 65 && st.trust < 30 && this.L < 5;
    if (this.brain.asleep) { if (chance(0.3)) this.fx.float('zzz', this.cre.head().x, this.cre.head().y); return; }
    this.cre.petting = 0.4; this.cre.kick(1.4); this.cre.earL.kick(-2); this.cre.earR.kick(2);
    if (flinch) { this.brain.express({ eyeOpen: 1.25, pupil: 0.55, brow: -1, smile: -0.6, shiver: 1 }, 0.8); this.cre.kick(-5); this.say('petFlinch', null, 'scared'); this.apply({ trust: 0.6, fear: -1 }); this.audio.play('boop'); return; }
    const dim = 1 / (1 + t.petGain * 0.09); t.petGain++;
    this.brain.express({ happyEyes: 1, smile: 1, blush: 1, mouth: 0.15, droop: 0, cat: 0 }, 0.7);
    this.fx.float('heart', (x ?? this.cre.x) + rand(-10, 10), (y ?? this.cre.y - this.cre.H) - 10, { color: this.L >= 4 ? hex('#c04a8a') : COL.pink, size: rand(10, 16) });
    if (chance(0.5)) this.audio.play('pet');
    this.apply({ happy: 1.6 * dim, affection: 1.1 * dim, trust: 0.45 * dim, fear: -0.6 * dim });
    this.petTicks++; if (this.petTicks % 4 === 0) { this.count('pet'); this.count('care'); s.mem.pets++; if (dim > 0.35) this.reward(1, 0, this.cre.x, this.cre.y - this.cre.H); if (t.petGain > 26 && chance(0.5)) this.say('petEnough'); else if (chance(0.45)) this.say('pet'); }
  }
  petButton(def) {
    this.busy = 1.3; this.brain.force('idle', 1.3); const head = this.cre.head();
    for (let i = 0; i < 4; i++) setTimeout(() => this.petTick(head.x + rand(-20, 20), head.y + 20), i * 220);
    this.audio.purr(true); setTimeout(() => this.audio.purr(false), 1200); this.spend(def.hours);
  }
  boop() {
    if (this.brain.asleep) return this.wakeUp(true);
    this.cre.kick(5); this.cre.jump(0.25); this.audio.play('boop'); haptic('soft');
    const st = this.s.stats; if (st.fear > 60 && this.L < 5) { this.brain.express({ eyeOpen: 1.3, pupil: 0.5, mouth: 0.4, smile: -0.5, cover: 1 }, 0.9); this.apply({ fear: 1.5 }); this.say('petFlinch'); }
    else { this.brain.express({ eyeOpen: 1.2, mouth: 0.5, smile: 0.9, happyEyes: chance(0.5) ? 1 : 0, blush: 0.9 }, 0.6); if (chance(0.4)) this.say('boop'); this.fx.burst('sparkle', this.cre.x, this.cre.y - this.cre.H * 0.5, 5, { color: COL.white, speed: 160, life: 0.6 }); }
  }
  /** Nourriture choisie dans le plateau : elle tombe, il l'attrape au vol et mâche. */
  feed(id) {
    const s = this.s, t = s.today; const item = byId(SHOP, id); if (!item) return;
    const free = id === 'biscuit' && t.freeFood > 0; if (!free && !(s.inv[id] > 0)) { this.audio.play('deny'); return; }
    if (!this.canAct('feed')) return;
    if (t.fed >= 5 && s.stats.energy > 85) { this.say('full'); this.cre.kick(3); this.audio.play('deny'); return; }
    if (free) t.freeFood--; else s.inv[id]--;
    this.ui.closeTray(); this.busy = 1.1; this.brain.wake();
    const tx = clamp(this.cre.x + rand(-30, 30), this.room.minX, this.room.maxX);
    this.food = { id, x: tx, y: -40, vy: 0, item }; this.brain.food = this.food; this.brain.force('chase', 2.2, tx); this.audio.play('drop');
    this.spend(1);
  }
  updateFood(dt) {
    const f = this.food; if (!f) return; f.vy += 900 * dt; f.y += f.vy * dt; const m = this.cre.mouthPos();
    if (Math.abs(f.x - this.cre.x) < this.cre.R * 1.2 && f.y > m.y - this.cre.R * 1.8 && this.cre.grounded && !f.jumped) { this.cre.jump(0.55); f.jumped = true; }
    if (f.y >= m.y - 4 && Math.abs(f.x - this.cre.x) < this.cre.R * 1.4) { // croc !
      this.food = null; this.brain.food = null; this.cre.chew = 1.2; this.audio.play('chomp'); haptic('soft'); this.fx.burst('crumb', m.x, m.y, 10, { color: [[245, 194, 122], [255, 143, 177], [255, 240, 200]], speed: 160, gravity: 500, life: 0.8, size: 6 });
      this.brain.express({ happyEyes: 1, smile: 1, blush: 0.9, cat: 0 }, 1.4); this.s.today.fed++; this.s.mem.feeds++;
      const eff = { ...f.item.fx }; if (this.L >= 4) eff.happy = (eff.happy || 0) * 0.4;
      this.apply(eff); this.count('feed'); this.count('care'); this.reward(1, 0, m.x, m.y - 30);
      setTimeout(() => this.say('feed'), 500);
    } else if (f.y > this.room.H) { this.food = null; this.brain.food = null; }
  }
  // Jeu de balle : on la relance en la touchant ; il la rattrape, rapporte des étoiles.
  startPlay(def) {
    const st = this.s.stats; if (st.energy < 16) { this.say('tired', null, 'sad'); this.brain.express({ squint: 0.8, droop: 0.8, smile: -0.3 }, 1.5); this.audio.play('deny'); return; }
    this.brain.wake(); this.spend(def.hours); this.playSession = { catches: 0, until: 9, throws: 0 }; this.throwBall();
    this.ui.hint('Touche la balle pour la relancer !', 3500);
  }
  throwBall(fromX, fromY) {
    const r = this.room; const toy = this.s.toy || 'balle'; const bounce = toy === 'etoile' ? 0.82 : toy === 'pelote' ? 0.45 : 0.68;
    const x = fromX ?? this.cre.x, y = fromY ?? this.cre.y - this.cre.H * 1.2; const dir = x < r.L + r.SW / 2 ? 1 : -1;
    this.ball = { x, y, vx: dir * rand(220, 420), vy: -rand(420, 620), r: this.cre.R * 0.28, bounce, toy, held: 0, rest: false };
    this.brain.ball = this.ball; this.brain.force('chase', 6, x); this.audio.play('throw'); this.playSession.throws++; this.playSession.until = 9;
  }
  kickBall(px, py) { const b = this.ball; if (!b || b.held) return false; if (Math.hypot(px - b.x, py - b.y) > Math.max(40, b.r * 2)) return false; b.vx = (b.x < px ? -1 : 1) * rand(260, 460); b.vy = -rand(500, 700); b.rest = false; this.brain.force('chase', 6, b.x); this.audio.play('throw'); haptic('soft'); this.fx.burst('sparkle', b.x, b.y, 6, { color: COL.gold, speed: 180, life: 0.5 }); this.playSession && (this.playSession.until = 9); return true; }
  updateBall(dt) {
    const b = this.ball; if (!b) return; const r = this.room, cre = this.cre; const ps = this.playSession;
    if (ps) { ps.until -= dt; if (ps.until <= 0 || ps.catches >= 5) return this.endPlay(); }
    if (b.held > 0) { b.held -= dt; const m = cre.mouthPos(); b.x = m.x; b.y = m.y; if (b.held <= 0) { b.vx = rand(-150, 150); b.vy = -260; b.rest = false; } return; }
    b.vy += 1300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const floor = r.gy - b.r;
    if (b.y > floor) { b.y = floor; if (Math.abs(b.vy) > 120) { this.audio.play('bounce', { f: 180 + rand(120) }); this.fx.burst('dot', b.x, floor + b.r, 3, { color: [255, 255, 255], speed: 60, life: 0.3, size: 4 }); } b.vy = -b.vy * b.bounce; b.vx *= 0.86; if (Math.abs(b.vy) < 60) { b.vy = 0; b.rest = true; } }
    if (b.x < r.minX - 20) { b.x = r.minX - 20; b.vx = Math.abs(b.vx) * 0.7; } if (b.x > r.maxX + 20) { b.x = r.maxX + 20; b.vx = -Math.abs(b.vx) * 0.7; }
    this.brain.tx = clamp(b.x, r.minX, r.maxX);
    const m = cre.mouthPos(); if (Math.abs(b.x - cre.x) < cre.R * 0.9 && b.y > m.y - cre.R * 1.6) {
      if (b.y < m.y - cre.R * 0.3 && cre.grounded) cre.jump(0.65);
      if (Math.abs(b.y - m.y) < cre.R * 0.9) { // attrapée !
        b.held = 0.7; ps.catches++; this.audio.play('catch'); haptic('soft'); cre.kick(4);
        const stars = b.toy === 'etoile' ? 4 : b.toy === 'pelote' ? 3 : 2;
        this.fx.burst('star', m.x, m.y, 7, { color: COL.gold, speed: 200, life: 0.8 }); this.fx.ring(m.x, m.y, COL.gold, 60);
        this.brain.express({ happyEyes: 1, smile: 1, mouth: 0.4, blush: 1 }, 1); this.apply({ happy: 3.5, energy: -3, affection: 1.5, trust: 0.8 }); this.reward(stars, 0, m.x, m.y);
        if (chance(0.5)) this.say('play'); s_mem(this.s).plays++;
        if (ps.catches === 1) { this.count('play'); this.count('care'); }
      }
    }
  }
  endPlay() { const b = this.ball; this.playSession = null; this.ball = null; this.brain.ball = null; this.brain.setState('idle', 2); if (b) this.fx.burst('sparkle', b.x, b.y, 8, { color: COL.white, speed: 120 }); }
  startSleep(def) {
    if (this.s.today.sleep >= 2) { this.say('wokeUp'); this.audio.play('deny'); return; }
    this.endPlay(); this.busy = 6.5; this.spend(def.hours); this.say('sleep', null, 'sad'); this.audio.play('sleep'); this.audio.duck(0.45, 1);
    this.brain.force('sleep', 6.5); this.ui.dim(true); this.sleepRun = { t: 6.2, z: 0 };
  }
  updateSleep(dt) {
    const r = this.sleepRun; if (!r) return; r.t -= dt; r.z -= dt;
    if (r.z <= 0 && this.brain.asleep) { r.z = 0.7; const h = this.cre.head(); this.fx.float('zzz', h.x + this.cre.R * 0.6, h.y + this.cre.R * 0.4, { size: rand(10, 16) }); }
    if (r.t <= 0) this.wakeUp(false);
  }
  wakeUp(early) {
    const r = this.sleepRun; this.sleepRun = null; this.busy = 0; this.ui.dim(false); this.audio.duck(1, 1.5); this.brain.wake(); this.cre.jump(0.4);
    const s = this.s; const nightmare = s.today.shadows && !s.tree.l1;
    if (r) {
      this.count('sleep'); this.count('care');
      const k = early ? 0.4 : 1; this.apply({ energy: 42 * k, happy: (nightmare ? -4 : 4) * k, fear: (nightmare ? 6 : s.tree.l1 ? -18 : -8) * k, trust: early ? -3 : 1 });
      this.audio.play('wake'); this.say(early ? 'wokeUp' : 'wake'); this.brain.express(early ? { brow: -0.6, squint: 0.6, smile: -0.3 } : { happyEyes: 1, smile: 0.9 }, 1.5);
    } else this.say('wokeUp');
  }
  /** Ouvre un cadeau : explosion de confettis, il le garde (sur l'étagère ou sur lui). */
  gift(id) {
    const s = this.s; const item = byId(SHOP, id); if (!item || !(s.inv[id] > 0)) { this.audio.play('deny'); return; }
    if (!this.canAct('gift')) return;
    s.inv[id]--; this.ui.closeTray(); this.brain.wake(); this.busy = 1.6;
    const h = this.cre.head(); this.audio.play('gift'); haptic('strong'); this.fx.burst('confetti', h.x, h.y, 26, { color: [COL.pink, COL.gold, COL.mint, COL.sky, COL.violet], speed: 320, gravity: 380, life: 1.6, size: 10 }); this.fx.ring(h.x, h.y, COL.gold, 110);
    this.ui.showItem(id, h.x, h.y - 40);
    this.cre.jump(0.9); this.brain.express({ happyEyes: 1, smile: 1.1, mouth: 0.7, blush: 1, arm: 1 }, 1.8);
    const eff = { ...item.fx }; if (this.L >= 4) { eff.happy = (eff.happy || 0) * 0.3; eff.affection = (eff.affection || 0) * 0.5; }
    this.apply(eff); s.mem.gifts++; s.mem.lastGift = GIFT_NAME[id] || item.name.toLowerCase();
    if (id === 'ruban' || id === 'fleurs') { s.worn = s.worn || []; if (!s.worn.includes(id)) s.worn.push(id); } else s.shelf.push(id);
    if (id === 'boite') s.flags.musicBox = true;
    this.count('gift'); this.count('care'); this.journal('gift', `Tu lui as offert : ${item.name}.`); this.spend(1);
    if (s.stats.affection > 50 && !s.flags.giftBack) { s.flags.giftBack = 1; s.later.push({ day: s.day + 2, id: 'giftBack' }); }
    setTimeout(() => this.say('gift'), 600);
  }
  reassure(def) {
    this.brain.wake(); this.endPlay(); this.busy = 1.8; this.spend(def.hours); const s = this.s;
    const weak = this.L >= 4 && !s.tree.l3; const k = this.L >= 5 ? 0.25 : weak ? 0.55 : 1;
    this.brain.force('idle', 1.8, this.room.L + this.room.SW * 0.5);
    this.cre.glow = 1; this.cre.glowC = this.L >= 4 ? [200, 150, 255] : [255, 222, 170]; this.cre.kick(-4); this.audio.play('reassure'); haptic('soft');
    this.brain.express({ happyEyes: 1, smile: 0.8, blush: 1, arm: 1, droop: 0, shiver: 0, tears: 0 }, 1.8);
    const h = this.cre.head(); this.fx.ring(this.cre.x, this.cre.y - this.cre.H * 0.5, [255, 220, 180], this.cre.R * 2.6, 1.2, 5);
    for (let i = 0; i < 5; i++) setTimeout(() => this.fx.float('heart', h.x + rand(-40, 40), h.y + 30, { color: [255, 190, 170] }), i * 160);
    const eff = { fear: -22 * k, trust: 6 * k, affection: 3 * k, happy: 3 * k }; if (s.tree.l3 && this.L >= 3) eff.corruption = -3;
    this.apply(eff); s.mem.reassures++; this.count('reassure'); this.count('care');
    setTimeout(() => this.say('reassure'), 500);
  }

  // ---------- Pouvoirs surnaturels ----------
  unlockedPowers() { return TREE.filter((n) => n.unlock && this.s.tree[n.id]).map((n) => n.unlock); }
  usesLeft(id) { return POWERS[id].perDay - (this.s.today.used[id] || 0); }
  power(id) {
    const def = POWERS[id]; const s = this.s; if (!def || !this.canAct(id)) return;
    if (this.usesLeft(id) <= 0) { this.ui.toast('Déjà utilisé aujourd\'hui.', 'moon'); this.audio.play('deny'); return; }
    if (def.cost && s.frags < def.cost) { this.ui.toast(`Il faut ${def.cost} fragments.`, 'frag'); this.audio.play('deny'); this.ui.shakeCounter('frags'); return; }
    if (id === 'purifier' && s.stats.corruption >= IRREVERSIBLE) { this.ui.toast('Plus rien ne peut dissiper cette ombre.', 'moon'); this.say('purify'); this.audio.play('deny'); return; }
    this.endPlay(); this.brain.wake(); this.busy = 2.4;
    if (def.cost) { s.frags -= def.cost; this.ui.counters(); }
    s.today.used[id] = (s.today.used[id] || 0) + 1; this.spend(def.hours);
    const first = !s.mem.powers[id]; s.mem.powers[id] = (s.mem.powers[id] || 0) + 1;
    if (!def.light) { s.today.power++; s.powerUsedEver = true; this.count('power'); this.ui.revealCorruption(); }
    const cx = this.cre.x, cy = this.cre.y - this.cre.H * 0.55; const fx = this.fx, cre = this.cre;
    switch (id) {
      case 'potion': this.audio.play('potion'); fx.burst('bubble', cx, cy, 18, { color: [210, 180, 255], speed: 160, up: -120, life: 1.4, size: 14 }); cre.glow = 1.2; cre.glowC = [210, 170, 255]; cre.kick(-5); s.hue = (s.hue + 38) % 360; if (!s.flags.potionEcho) { s.flags.potionEcho = 1; s.later.push({ day: s.day + 1, id: 'potionEcho' }); } break;
      case 'murmure': this.audio.play('curse'); fx.shake(6); for (let i = 0; i < 4; i++) setTimeout(() => fx.burst('smoke', cx + rand(-60, 60), cy + rand(-40, 40), 6, { color: COL.ink, speed: 50, life: 1.6, size: 18 }), i * 200); s.flags.cursedUntil = s.day + 1; this.brain.express({ eyeOpen: 1.2, pupil: 0.5, brow: -1, cover: 1 }, 2); break;
      case 'alteration': this.audio.play('alter'); fx.shake(10); fx.flash([40, 0, 50], 0.5); s.roomAlt = Math.min(5, s.roomAlt + 1); this.brain.express({ eyeOpen: 1.25, pupil: 0.5, mouth: 0.4 }, 1.6); break;
      case 'ombres': this.audio.play('shadow'); s.today.shadows = true; for (let i = 0; i < 2; i++) this.spawnAnomaly('wisp'); this.brain.force('hide', 5, this.room.cush.x); break;
      case 'metamorphose': this.morph(); break;
      case 'distorsion': this.audio.play('glitch'); this.glitch(1.6); cre.ghosts = 1; s.cracks = Math.min(6, s.cracks + 1); fx.shake(8); break;
      case 'eclipse': this.audio.play('eclipse'); s.today.eclipse = true; fx.flash([0, 0, 0], 1); fx.shake(16); this.brain.force('cower', 3); break;
      case 'oubli': this.audio.play('forget'); fx.burst('sparkle', cx, cy, 30, { color: [220, 230, 255], speed: 260, life: 1.6 }); s.flags.forgot = true; s.mem.lastGift = null; delete s.flags.love; delete s.flags.stormAlone; delete s.flags.silent; s.later.push({ day: s.day + 1, id: 'forgotten' }); this.brain.express({ eyeOpen: 1.1, pupil: 0.8, smile: 0, brow: -0.3 }, 2.5); break;
      case 'inversion': this.audio.play('invert'); this.invert(); break;
      case 'purifier': this.audio.play('purify'); cre.glow = 1.5; cre.glowC = [255, 236, 170]; fx.burst('sparkle', cx, cy, 34, { color: [COL.gold, [255, 250, 220]], speed: 300, life: 1.5 }); fx.ring(cx, cy, COL.gold, cre.R * 3, 1.2, 5); this.brain.express({ happyEyes: 1, smile: 0.9, blush: 0.9 }, 1.8); break;
    }
    if (!def.light) { fx.burst('frag', cx, cy, 10, { color: [[150, 90, 220], [90, 40, 140]], speed: 240, life: 1, size: 8 }); this.ui.flashDark(); }
    haptic('strong');
    // La créature résiste : chaque pouvoir de la journée corrompt un peu moins, et l'ombre profonde s'épaissit plus lentement.
    const eff = { ...def.fx }; if (eff.corruption > 0) eff.corruption *= Math.pow(0.6, s.today.power - 1) * [1, 0.85, 0.7, 0.55, 0.45][this.L - 1];
    this.apply(eff, id);
    if (def.frags) this.reward(0, def.frags + (first ? 3 : 0), cx, cy);
    this.journal(def.light ? 'light' : 'power', first ? `Première fois : ${def.name}.` : `${def.name}.`);
    setTimeout(() => (id === 'purifier' ? this.say('purify') : this.say('power', id, 'scared')), 900);
  }
  morph() {
    const s = this.s, cre = this.cre; this.audio.play('morph'); this.fx.shake(10); cre.glow = 1.5; cre.glowC = [180, 80, 200];
    const next = FEATURES.find((f) => !s.features.includes(f.id));
    setTimeout(() => {
      if (next) { s.features.push(next.id); cre.grow[next.id] = 0; this.ui.toast(`Transformation : ${next.name}`, 'morph'); this.journal('power', `Il lui est poussé : ${next.name.toLowerCase()}.`); }
      cre.kick(-8); this.fx.flash([120, 40, 160], 0.5); this.fx.burst('shard', cre.x, cre.y - cre.H * 0.6, 20, { color: [[60, 20, 80], [160, 90, 220]], speed: 300, gravity: 400, life: 1.2, size: 9 });
    }, 1100);
    this.brain.express({ eyeOpen: 1.3, pupil: 0.45, mouth: 0.7, smile: -0.6, shiver: 1 }, 2.2);
  }

  // ---------- Anomalies & souvenirs ----------
  anomalyBudget() { const s = this.s; return 2 + Math.floor(s.day / 4) + (s.tree.p1 ? 1 : 0) + (s.decor.oeuf ? 1 : 0) + (s.today.shadows ? 2 : 0) + Math.max(0, this.L - 2); }
  spawnAnomaly(kind) {
    const L = this.L; kind = kind || pick(L <= 1 ? ['glint', 'glint', 'eye'] : L === 2 ? ['glint', 'eye', 'crack', 'wisp'] : ['eye', 'crack', 'wisp', 'static', 'glint']);
    this.room.addAnomaly(kind); this.s.today.spawned++; this.audio.play('anomaly');
  }
  updateAnomalies(dt) {
    const s = this.s; if (s.day < 2 && !s.flags.firstShard) return; if (this.ui.blocking()) return;
    this.anomT -= dt; const live = this.room.anoms.filter((a) => a.kind !== 'souvenir').length;
    if (this.anomT <= 0) { this.anomT = rand(14, 26) / (s.today.shadows ? 1.8 : 1); if (live < 3 && s.today.spawned < this.anomalyBudget()) this.spawnAnomaly(); }
    for (const a of this.room.anoms) if (a.kind === 'souvenir') { a.life -= dt; if (a.life <= 0) a.gone = true; }
    const gone = this.room.anoms.filter((a) => a.gone); if (gone.length) { this.room.anoms = this.room.anoms.filter((a) => !a.gone); for (const a of gone) this.fx.burst('sparkle', a.x, a.y, 6, { color: [255, 240, 200], speed: 60 }); }
  }
  collect(a) {
    const s = this.s; this.room.anoms = this.room.anoms.filter((x) => x !== a); haptic('strong');
    if (a.kind === 'souvenir') return this.foundSouvenir(a);
    const base = a.kind === 'static' || a.kind === 'wisp' ? 3 : a.kind === 'eye' || a.kind === 'crack' ? 2 : 1; const n = Math.round((base + (this.L >= 3 ? 1 : 0)) * (s.tree.p2 ? 1.5 : 1));
    this.fx.burst('frag', a.x, a.y, 12, { color: [[176, 108, 255], [90, 40, 140], [230, 200, 255]], speed: 260, life: 0.9, size: 7 }); this.fx.ring(a.x, a.y, COL.violet, 70); this.fx.shake(3);
    this.audio.play('frag'); this.reward(0, n, a.x, a.y); s.anomaliesTotal++; this.count('anomaly');
    if (!s.flags.firstAnom) { s.flags.firstAnom = 1; this.journal('anomaly', 'Première anomalie : un éclat noir, froid comme une bille.'); }
    this.cre.look.x = a.x; this.cre.look.y = a.y; this.brain.express({ eyeOpen: 1.2, mouth: 0.4, smile: 0 }, 0.8); if (chance(0.4)) setTimeout(() => this.say('anomaly'), 300);
    this.apply({ fear: this.L >= 3 ? 1 : 0.5, corruption: 0.4 });
  }
  maybeSouvenir() {
    const s = this.s, t = s.today; if (!this.dayDef?.souvenir || t.souvenirSpawned || t.any < 2) return;
    const idx = s.souvenirs.length; if (idx >= SOUVENIRS) return;
    t.souvenirSpawned = true; setTimeout(() => { const a = this.room.addAnomaly('souvenir', { life: s.tree.p3 ? 70 : 38, bright: !!s.tree.p3, idx }); this.audio.play('souvenir'); if (s.tree.p3) this.ui.toast('Un souvenir brille quelque part…', 'star'); }, rand(3000, 8000));
  }
  foundSouvenir(a) {
    const s = this.s; const idx = s.souvenirs.length; s.souvenirs.push(idx); this.audio.play('souvenir'); this.fx.burst('sparkle', a.x, a.y, 24, { color: [COL.gold, [255, 255, 230]], speed: 220, life: 1.4 }); this.fx.ring(a.x, a.y, COL.gold, 120, 1, 4);
    this.journal('souvenir', SOUVENIR_TEXTS[idx]); this.reward(5, 2, a.x, a.y);
    this.ui.card({ kind: 'souvenir', title: `Souvenir ${idx + 1} / ${SOUVENIRS}`, text: SOUVENIR_TEXTS[idx], choices: [{ label: 'Le garder' }] });
    setTimeout(() => this.say('souvenir'), 900); save(s);
  }

  // ---------- Objectifs & événements ----------
  objective() { const d = this.dayDef; return d?.obj || null; }
  checkObjective() {
    const s = this.s, o = this.objective(); if (!o || s.today.objDone) return; this.ui.objective();
    if ((s.today[o.type] || 0) >= o.n) {
      s.today.objDone = true; this.audio.play('objective'); haptic('strong');
      this.ui.banner('Objectif accompli', OBJECTIVE_TEXT[o.type](o.n), 'gold'); this.fx.burst('star', this.room.W / 2, this.room.H * 0.3, 20, { color: COL.gold, speed: 300, life: 1.2 });
      setTimeout(() => this.reward(o.stars, o.frags, this.room.W / 2, this.room.H * 0.3), 500);
      this.journal('objective', `Objectif : ${OBJECTIVE_TEXT[o.type](o.n).toLowerCase()}.`); this.ui.objective();
    }
  }
  maybeEvent(force) {
    const s = this.s, t = s.today; if (t.eventDone) return; let ev = this.dayDef?.event;
    if (this.dayDef?.final && s.souvenirs.length >= SOUVENIRS && s.owned.miroir) ev = FINAL_MIRROR;
    if (!ev) return; if (!force && t.any < ev.at) return;
    t.eventDone = true; setTimeout(() => this.runEvent(ev), force ? 900 : 1500);
  }
  runEvent(ev, isLater) {
    const s = this.s; const L = this.L; const txt = typeof ev.text === 'function' ? ev.text(s, L) : ev.text;
    if (ev.id === 'storm') { this.audio.play('thunder'); this.room.thunder = 1; this.fx.shake(12); this.brain.force('cower', 3); }
    if (ev.id === 'voice' || ev.id === 'pact') { this.audio.duck(0, 0.5); this.audio.play('curse'); }
    this.ui.card({ kind: isLater ? 'later' : 'event', title: ev.title, text: fill(txt, this.vars()), choices: (ev.choices || [{ label: 'Continuer' }]).map((c) => ({ label: c.label, hint: hintOf(c), run: () => this.choose(c) })) });
    if (!ev.choices && isLater) this.applyChoice(ev);
  }
  choose(c) { this.applyChoice(c); this.audio.duck(1, 2); }
  applyChoice(c) {
    const s = this.s; if (c.fx) this.apply(c.fx); if (c.flag) s.flags[c.flag] = true;
    const st = c.stars || 0, fr = c.frags || 0; if (st || fr) this.reward(st, fr);
    if (c.later) s.later.push({ day: s.day + c.later.in, id: c.later.id });
    if (c.song) { this.audio.play('lullaby'); for (let i = 0; i < 6; i++) setTimeout(() => this.fx.float('note', this.cre.x + rand(-50, 50), this.cre.y - this.cre.H), i * 400); }
    if (c.flag === 'firstShard') { this.ui.reveal('tree'); this.ui.revealFrags(); setTimeout(() => this.spawnAnomaly('glint'), 1500); setTimeout(() => this.ui.hint('Des fragments ! L\'arbre des pouvoirs est ouvert (en bas à droite).', 5000), 2500); }
    if (c.flag === 'listened') { s.tree.listenedGift = true; this.ui.reveal('tree'); }
    if (c.flag === 'mirrorLook') s.flags.mirrorLook = true;
    if (c.say) setTimeout(() => this.sayText(typeof c.say === 'function' ? c.say(s, this.L) : c.say), 700);
    this.journal('event', c.label.replace(/[«»]/g, '').trim() + (c.flag ? '' : ''));
    save(s);
  }

  // ---------- Journées ----------
  startDay(first) {
    const s = this.s; const d = this.dayDef; s.hour = DAY_START; this.room.anoms = []; this.anomT = 6; this.busy = 0; this.petTicks = 0;
    this.brain.setState('idle', 2, this.room.L + this.room.SW * 0.5); this.cre.alpha = 1;
    this.audio.setWeather(d?.weather || null); this.audio.setSilent(!!d?.silence); this.audio.setLevel(this.lp); this.lastLevel = this.L;
    s.dayStart = { ...s.stats, stars: s.stars, frags: s.frags };
    this.ui.render(); this.ui.clock(); this.ui.objective();
    const intro = d ? fill(d.intro(s, this.L), this.vars()) : '';
    const later = s.later.filter((l) => l.day === s.day); s.later = s.later.filter((l) => l.day !== s.day);
    const queue = later.map((l) => LATER[l.id]).filter(Boolean);
    const next = () => {
      const ev = queue.shift(); if (ev) { const txt = typeof ev.text === 'function' ? ev.text(s, this.L) : ev.text; this.applyChoice({ fx: ev.fx, stars: ev.stars, frags: ev.frags, label: ev.title, say: ev.say }); this.ui.card({ kind: 'later', title: ev.title, text: txt, choices: [{ label: 'Continuer', run: next }] }); return; }
      this.greet(); if (d?.event?.at === 0) this.maybeEvent(true); if (d?.hint) setTimeout(() => this.ui.hint(d.hint, 6000), 2500);
    };
    this.ui.dayIntro({ day: s.day, title: d?.title || '', text: intro, objective: this.objective() ? OBJECTIVE_TEXT[this.objective().type](this.objective().n) : null, level: LEVELS[this.L - 1].name, onDone: next });
    save(s, true);
  }
  greet() { const g = this.dayDef?.greet; this.cre.jump(0.6); this.audio.play('day'); setTimeout(() => this.sayText(g ? pick(g) : line('returned', this.L)), 500); }
  endDay() {
    if (this.ui.blocking()) return; const s = this.s, t = s.today; this.endPlay(); if (this.sleepRun) this.wakeUp(false);
    this.say('bye'); this.audio.play('night'); this.brain.goSleep(30);
    setTimeout(() => this.night(), 1600);
  }
  night() {
    const s = this.s, t = s.today, st = s.stats; const neglect = t.care < 2;
    if (neglect) { s.neglectStreak++; s.neglectTotal++; s.later.push({ day: s.day + 1, id: 'neglect' }); } else s.neglectStreak = 0;
    // La nuit : la créature digère la journée. Elle n'oublie pas tout.
    st.energy = clamp(st.energy + (t.sleep ? 30 : 18) + (s.decor.mobile ? 8 : 0), 45, 100);
    st.happy = clamp(st.happy + (55 - st.happy) * 0.25 - (neglect ? 10 : 0) + (s.decor.coussins ? 4 : 0), 0, 100);
    st.fear = clamp(st.fear * (s.decor.veilleuse ? 0.55 : s.tree.l1 ? 0.6 : 0.72) + (t.shadows && !s.tree.l1 ? 7 : 0) - (s.decor.guirlande ? 4 : 0), 0, 100);
    st.trust = clamp(st.trust - (neglect ? 6 : 0) + (t.care >= 6 ? 2 : 0), 0, 100);
    st.affection = clamp(st.affection - (neglect ? 5 : t.care >= 4 ? 0 : 2), 0, 100);
    let dc = 0; if (st.fear > 70) dc += 3; if (neglect) dc += 2; if (!t.power && t.care >= 4) dc -= 2; if (s.flags.pact) dc += 2;
    st.corruption = clamp(st.corruption + dc, s.maxLevel >= 5 ? IRREVERSIBLE : 0, 100);
    s.mem.yesterdayPower = t.power > 0; s.mem.yesterdayCare = t.care;
    const summary = { day: s.day, start: s.dayStart || {}, stats: { ...st }, stars: s.stars - (s.dayStart?.stars ?? s.stars), frags: s.frags - (s.dayStart?.frags ?? s.frags), obj: this.objective(), objDone: t.objDone, neglect };
    // Fins
    const end = this.checkEnding(); if (end) { save(s, true); return this.onEnding(end); }
    this.ui.summary(summary, () => { s.day++; s.today = freshToday(); this.lastLevel = this.L; this.startDay(); });
    save(s, true);
  }
  checkEnding() {
    const s = this.s, st = s.stats;
    if (s.neglectStreak >= 3 || (st.affection <= 3 && st.trust <= 8 && s.day >= 4)) return 'abandon';
    if (st.corruption >= 100 && s.day >= 15) return 'corruption';
    if (s.day < FINAL_DAY) return null;
    if (s.flags.mirrorLook) return 'secret';
    if (st.corruption >= IRREVERSIBLE) return 'corruption';
    if (s.maxLevel >= 3 && st.corruption < 30 && st.trust >= 45) return 'redemption';
    if (st.affection < 22 && st.trust < 35) return 'abandon';
    if (s.maxLevel <= 2 && st.corruption < 35) return 'innocence';
    return st.corruption >= 50 ? 'corruption' : s.maxLevel >= 3 ? 'redemption' : 'innocence';
  }

  // ---------- Effets visuels déclenchés par les règles ----------
  glitch(sec) { this.glitchT = Math.max(this.glitchT || 0, sec); }
  invert() { this.invertT = 4.5; }

  update(dt) {
    this.busy = Math.max(0, this.busy - dt); this.cre.petting = Math.max(0, this.cre.petting - dt); this.cre.ghosts = Math.max(0, this.cre.ghosts - dt * 0.25);
    this.updateFood(dt); this.updateBall(dt); this.updateSleep(dt); this.updateAnomalies(dt);
    if (this.glitchT > 0) this.glitchT -= dt; if (this.invertT > 0) this.invertT -= dt;
    // Répliques spontanées
    if (!this.ui.blocking() && !this.brain.asleep) { this.idleT -= dt; if (this.idleT <= 0) { this.idleT = rand(11, 20); this.idleTalk(); } }
  }
  idleTalk() {
    const st = this.s.stats; const r = Math.random();
    if (st.energy < 22) return this.say('sleepy', null, 'sad');
    if (st.fear > 60) return this.say('scared', null, 'scared');
    if (st.happy < 30 && this.L < 4 && r < 0.5) return this.say('hungry');
    if (r < 0.3) { const m = memoryLine(this.s, this.L); if (m) return this.sayText(m); }
    this.say('idle', null, r < 0.5 ? 'question' : undefined);
  }
}
const s_mem = (s) => s.mem;
const GIFT_NAME = { ruban: 'le ruban rose', fleurs: 'la couronne de fleurs', lapin: 'la peluche lapin', neige: 'la boule à neige', boite: 'la boîte à musique', bougie: 'la bougie noire' };
function hintOf(c) {
  const parts = []; if (c.frags > 0) parts.push(`+${c.frags} ◆`); if (c.frags < 0) parts.push(`${c.frags} ◆`); if (c.stars > 0) parts.push(`+${c.stars} ★`); if (c.stars < 0) parts.push(`${c.stars} ★`);
  return parts.join(' · ');
}
const FINAL_MIRROR = { at: 1, id: 'mirrorEnd', title: 'Le miroir', text: 'Les sept souvenirs se sont mis à briller en même temps. Le miroir ancien s\'est voilé de buée. Quelque chose t\'attend de l\'autre côté.',
  choices: [{ label: 'Regarder dans le miroir', flag: 'mirrorLook', say: 'Tu as compris, alors.' }, { label: 'Détourner les yeux', fx: { trust: 3 }, say: 'Tant mieux. Reste avec moi.' }] };
