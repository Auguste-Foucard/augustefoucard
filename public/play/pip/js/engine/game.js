// Moteur de PIP : règles et simulation pures, sans DOM ni rendu.
// L'interface appelle les actions (summon, place, merge…) et lit game.events à chaque image.
import { BALANCE as B } from '../data/balance.js';
import { DICE, DICE_IDS } from '../data/dice.js';
import { ENEMIES } from '../data/enemies.js';
import { waveDef, isBossWave } from '../data/waves.js';
import { PERKS } from '../data/perks.js';
import { MAPS, FIELD } from '../data/maps.js';
import { NAMES, TRAITS, TRAIT_CHANCE } from '../data/characters.js';
import { EVENTS, EVENT_FROM, EVENT_CHANCE, GIFT, GIFTS } from '../data/events.js';
import { MASTERY } from '../data/progression.js';
import { buildPath } from './path.js';
import { Rng } from './rng.js';

const PROJECTILE_SPEED = 430;
const emptyMods = () => ({ range: 0, rate: 0, dmg: 0, shatter: 0, mergeEnergy: 0, chain: 0, kin: 0, solo: 0, low: 0, high: 0, lucky: 0, cheap: 0, interest: 0, boss: 0, execute: 0, spread: 0, madness: 0, twins: 0, popcorn: 0, gifts: 0, lottery: 0, party: 0, critMerge: 0, casting: 0 });
const weighted = (rng, table, ok = () => true) => {
  const ids = Object.keys(table).filter(ok);
  let r = rng.next() * ids.reduce((s, id) => s + (table[id].weight ?? 1), 0);
  return ids.find((id) => (r -= table[id].weight ?? 1) < 0) ?? ids[0];
};
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

export class Game {
  constructor({ deck, map = 'ruban', seed = 1, meta = {}, script = [], guest = false, mirror = false, auto = false }) {
    this.deck = [...deck];
    this.mapId = map;
    this.meta = { energy: 0, lives: 0, rerolls: 0, mastery: {}, ...meta };
    this.rng = new Rng(seed);
    this.planSeed = seed >>> 0; // vagues, boss et terrain de cette partie
    this.mirror = mirror;
    this.auto = auto;
    this.autoT = B.autoFirst;
    this.guest = null;
    if (guest) this.addGuest();
    this.script = [...script]; // premières invocations imposées (tutoriel)
    this.path = buildPath(MAPS[map].path.map((p) => this.flip(p)));
    this.slots = MAPS[map].slots.map((p) => this.flip(p)).map(([x, y]) => ({ x, y }));
    this.lives = B.lives + this.meta.lives;
    this.maxLives = this.lives;
    this.energy = B.energy + this.meta.energy;
    this.rerolls = this.meta.rerolls;
    this.wave = 0;      // dernière vague lancée
    this.cleared = 0;   // vagues terminées
    this.bosses = 0;
    this.summons = 0;
    this.phase = 'prep'; // prep | wave | perk | victory | over
    this.dice = [];
    this.ups = Object.fromEntries(this.deck.map((f) => [f, 0]));
    this.nextEvent = null;
    this.event = null;
    this.perks = [];
    this.perkChoices = null;
    this.mods = emptyMods();
    this.uid = 1;
    this.time = 0;
    this.events = [];
    this.stats = { kills: 0, merges: 0, best: 1 };
    this.clearField();
  }

  clearField() {
    this.enemies = []; this.projectiles = []; this.wells = []; this.queue = []; this.gifts = [];
    this.frenzy = 0; this.prank = null; this.stormT = 1;
    this.blocked = new Map(); // emplacement → { warn, off }
  }
  flip([x, y]) { return [this.mirror ? FIELD.w - x : x, y]; }
  // Une famille tirée au sort rejoint la partie, même si elle n'est pas encore débloquée.
  addGuest() {
    const pool = DICE_IDS.filter((id) => !this.deck.includes(id));
    if (!pool.length) return null;
    const id = this.rng.pick(pool);
    this.deck.push(id);
    if (this.ups) this.ups[id] = 0;
    this.guest = id;
    return id;
  }
  emit(type, data = {}) { this.events.push({ type, ...data }); }

  // ───────── Économie et actions du joueur ─────────

  get summonCost() { return Math.round((B.summonCost + B.summonStep * this.summons) * (1 - this.mods.cheap)); }
  get active() { return this.phase === 'prep' || this.phase === 'wave'; }
  dieAt(slot) { return this.dice.find((d) => d.slot === slot) || null; }
  get freeSlots() { return this.slots.map((_, i) => i).filter((i) => !this.dieAt(i)); }

  get attackers() { const a = this.deck.filter((f) => DICE[f].kind !== 'support'); return a.length ? a : this.deck; }
  get harmony() { return B.harmony * Math.max(0, new Set(this.dice.map((d) => d.family)).size - B.harmonyFrom); }

  canSummon() {
    if (!this.active) return 'phase';
    if (!this.freeSlots.length) return 'full';
    if (this.energy < this.summonCost) return 'energy';
    return null;
  }
  summon() {
    const why = this.canSummon();
    if (why) return { ok: false, why };
    this.energy -= this.summonCost;
    this.summons++;
    const family = this.script.length ? this.script.shift() : this.rng.pick(this.summons <= B.safeSummons ? this.attackers : this.deck);
    const level = this.mods.lucky && this.rng.next() < this.mods.lucky ? 2 : 1;
    const die = this.drop(family, level);
    if (this.mods.twins && this.rng.next() < this.mods.twins) this.drop(family, level);
    return { ok: true, die };
  }
  // Le dé tombe sur un emplacement libre au hasard ; le joueur peut ensuite le glisser ailleurs.
  drop(family, level) {
    const free = this.freeSlots;
    if (!free.length) return null;
    const trait = this.mods.casting || this.rng.next() < TRAIT_CHANCE ? weighted(this.rng, TRAITS, (t) => DICE[family].kind !== 'support' || t === 'copain') : null;
    const die = this.addDie(family, level, this.rng.pick(free), { trait });
    this.emit('place', { die, slot: die.slot });
    return die;
  }
  addDie(family, level, slot, { trait = null, name = this.rng.pick(NAMES), kills = 0 } = {}) {
    const die = { id: this.uid++, family, level, slot, trait, name, kills, cd: 0.25, heat: 0, spin: this.rng.next() * 6.28, shots: 0, targetId: 0, ramp: 0, pulses: 0, dealt: 0, stun: 0 };
    this.dice.push(die);
    this.refresh();
    return die;
  }
  canMerge(a, b) { return !!a && !!b && a !== b && a.family === b.family && a.level === b.level && a.level < B.maxLevel && this.active; }
  merge(from, into) {
    if (!this.canMerge(from, into)) return false;
    this.dice.splice(this.dice.indexOf(from), 1);
    into.dealt += from.dealt; into.kills += from.kills;
    if (!into.trait || from.trait === 'etoile') into.trait = from.trait || into.trait;
    this.levelUp(into, from.slot);
    return true;
  }
  levelUp(die, fromSlot = -1) {
    const crit = fromSlot >= 0 && die.level < B.maxLevel - 1 && this.rng.next() < B.critMerge + this.mods.critMerge;
    die.level = Math.min(B.maxLevel, die.level + (crit ? 2 : 1));
    die.cd = 0.2; die.shots = 0; die.ramp = 0;
    if (fromSlot >= 0) this.stats.merges++;
    if (fromSlot >= 0 && this.mods.party && this.phase === 'wave') this.frenzy = Math.max(this.frenzy, this.mods.party);
    this.stats.best = Math.max(this.stats.best, die.level);
    let gain = 0;
    if (this.mods.mergeEnergy) { gain = this.mods.mergeEnergy * die.level; this.energy += gain; }
    this.refresh();
    this.emit('merge', { die, fromSlot, gain, crit });
  }
  // Toujours possible ; en combat, le dé déplacé reste étourdi un instant.
  canMove(die) { return this.active && !this.isBlocked(die.slot); }
  move(die, slot) {
    if (!this.slots[slot] || slot === die.slot || !this.canMove(die)) return false;
    const other = this.dieAt(slot);
    if (other) { if (!this.canMove(other)) return false; other.slot = die.slot; }
    die.slot = slot;
    if (this.phase === 'wave') for (const d of [die, other]) if (d) d.stun = B.moveStun;
    this.refresh();
    this.emit('move', { die, slot });
    return true;
  }
  recycleValue(die) { return B.recycle[die.level - 1]; }
  recycle(die) {
    if (!this.active || !this.dice.includes(die)) return false;
    this.dice.splice(this.dice.indexOf(die), 1);
    const gain = this.recycleValue(die);
    this.energy += gain;
    this.refresh();
    this.emit('recycle', { slot: die.slot, family: die.family, gain });
    return true;
  }
  upgradeCost(family) { return this.ups[family] >= B.upgradeMax ? null : B.upgradeCost(this.ups[family]); }
  upgrade(family) {
    const cost = this.upgradeCost(family);
    if (!this.active || cost === null || this.energy < cost) return false;
    this.energy -= cost;
    this.ups[family]++;
    this.refresh();
    this.emit('upgrade', { family });
    return true;
  }

  // ───────── Statistiques des dés ─────────

  // Statistiques d'un dé hors contexte (collection) ou avec ses bonus permanents et de partie.
  static baseStats(family, level, { up = 0, mastery = 0 } = {}) {
    const f = DICE[family], L = level - 1;
    const m = 1 + MASTERY.bonus * mastery;
    return {
      dmg: f.dmg * B.levelDamage[L] * (1 + (f.up.dmg || 0) * up) * m,
      interval: f.kind === 'support' ? f.interval : f.interval / (family === 'gravite' || family === 'orbite' ? 1 : B.levelRate[L]),
      range: f.range ? f.range + B.levelRange * L * (family === 'orbite' ? 0.5 : 1) : 0,
      special: f.special.values[L] * (1 + (f.up.special || 0) * up) * (f.kind === 'support' ? m : 1),
    };
  }
  refresh() {
    const D = this.dice, pos = (d) => this.slots[d.slot];
    for (const d of D) {
      const s = Game.baseStats(d.family, d.level, { up: this.ups[d.family], mastery: this.meta.mastery[d.family] || 0 });
      const near = D.filter((o) => o !== d && dist2(pos(o), pos(d)) <= B.neighbourDistance ** 2);
      let dmg = 1 + this.mods.dmg + this.harmony;
      dmg += this.mods.kin * near.filter((o) => o.family === d.family).length;
      if (!near.length) dmg += this.mods.solo;
      const t = TRAITS[d.trait] || {}, ev = this.event ? EVENTS[this.event] : {};
      dmg += (t.dmg || 0) + (t.shy && !near.length ? t.shy : 0) + (ev.dmg || 0) + near.filter((o) => o.trait === 'copain').length * TRAITS.copain.friend;
      if (d.level <= 3) dmg += this.mods.low; else dmg += this.mods.high;
      s.dmg *= dmg;
      s.rate = 1 + this.mods.rate + (t.rate || 0) + (ev.rate || 0);
      s.range *= 1 + this.mods.range + (t.range || 0) + (ev.range || 0);
      if (d.family === 'orbite') s.range = Math.min(s.range, 84);
      d.stats = s;
      d.boost = 0;
    }
    for (const r of D) {
      if (r.family !== 'resonance') continue;
      for (const d of D) if (d !== r && DICE[d.family].kind !== 'support' && dist2(pos(d), pos(r)) <= r.stats.range ** 2) d.boost = Math.max(d.boost, r.stats.special);
    }
    for (const d of D) if (d.boost) { d.stats.dmg *= 1 + d.boost; d.stats.rate += d.boost; }
    for (const d of D) if (DICE[d.family].kind !== 'support') d.stats.interval /= d.stats.rate;
  }

  // ───────── Vagues ─────────

  nextWave() { return waveDef(this.wave + 1, this.planSeed); }
  toPrep() {
    this.phase = 'prep';
    this.autoT = B.auto;
    const n = this.wave + 1;
    this.nextEvent = n >= EVENT_FROM && !isBossWave(n) && this.rng.next() < EVENT_CHANCE ? this.rng.pick(Object.keys(EVENTS)) : null;
    if (this.nextEvent) this.emit('event', { id: this.nextEvent });
  }
  startWave() {
    if (this.phase !== 'prep') return false;
    if (this.auto && this.wave && this.autoT > 0) { const gain = Math.ceil(this.autoT) * B.earlyBonus; this.energy += gain; this.emit('early', { gain }); }
    this.wave++;
    this.phase = 'wave';
    this.waveTime = 0;
    this.waveBoss = null;
    this.queue = [];
    this.event = this.nextEvent; this.nextEvent = null;
    const ev = this.event ? EVENTS[this.event] : {};
    for (const [type, count, gap, at, mul = 1] of waveDef(this.wave, this.planSeed)) {
      const k = ev.count || 1, n = Math.max(1, Math.round(count * k));
      for (let i = 0; i < n; i++) this.queue.push({ type, at: at + (i * gap) / k, mul: mul * (ev.hp || 1) });
    }
    for (let i = 0; i < (ev.thieves || 0); i++) this.queue.push({ type: 'voleur', at: 2 + i * 3.5, mul: 1 });
    for (let i = 0; i < (ev.gifts || 0); i++) this.addGift(null, 1.5 + i * 2.6);
    if (this.mods.lottery) { const gain = this.rng.int(this.mods.lottery + 1); this.energy += gain; this.emit('lottery', { gain }); }
    if (this.mods.madness) { const d = this.dice.filter((x) => x.level < B.luckyMax); if (d.length) this.levelUp(this.rng.pick(d)); }
    this.refresh();
    this.queue.sort((a, b) => a.at - b.at);
    for (const d of this.dice) { d.cd = 0.2; d.heat = 0; d.pulses = 0; d.targetId = 0; d.ramp = 0; if (d.family === 'extraction') d.cd = 2; }
    this.emit('waveStart', { wave: this.wave });
    return true;
  }
  spawn(type, { dist = 0, mul = 1, lat } = {}) {
    const def = ENEMIES[type];
    const hp = B.enemyHp(this.wave) * def.hp * mul;
    const e = {
      id: this.uid++, type, def, hp, max: hp, dist, lat: lat ?? (def.boss ? 0 : (this.rng.next() - 0.5) * 9),
      x: 0, y: 0, angle: 0, slow: 0, slowT: 0, poison: [], tick: 0, armor: def.armor ? B.enemyArmor(this.wave) * def.armor : 0,
      shield: 0, shieldT: 0, grip: 0, heldFor: 0, t: this.rng.next() * 3, flash: 0, held: 0, castCd: def.shield ? 2 : def.silence ? 4 : def.brood ? 2.5 : def.prank ? 3.5 : 0,
      size: (this.event && !def.boss && EVENTS[this.event].size) || 1, phase: 0, phaseT: 0, dead: false,
    };
    this.path.at(e.dist, e.lat, e);
    this.enemies.push(e);
    if (def.boss && !def.hidden) this.waveBoss = e;
    this.emit('spawn', { enemy: e });
    return e;
  }

  update(dt) {
    this.time += dt;
    if (this.phase === 'prep' && this.auto && !this.hold && this.dice.length) { this.autoT -= dt; if (this.autoT <= 0) this.startWave(); }
    if (this.phase !== 'wave') return;
    this.waveTime += dt;
    while (this.queue.length && this.queue[0].at <= this.waveTime) { const q = this.queue.shift(); this.spawn(q.type, { mul: q.mul }); }
    this.updateEnemies(dt);
    if (this.phase !== 'wave') return;
    this.updateBlocked(dt);
    this.updateWells(dt);
    this.updateSurprises(dt);
    for (const d of this.dice) this.updateDie(d, dt);
    this.updateProjectiles(dt);
    this.enemies = this.enemies.filter((e) => !e.dead);
    if (!this.queue.length && !this.enemies.length) this.endWave();
  }

  endWave() {
    this.cleared = this.wave;
    for (const g of [...this.gifts]) this.openGift(g);
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.clearField();
    this.event = null; this.refresh();
    let gain = B.waveBonus(this.wave);
    if (this.mods.interest) gain += Math.min(60, Math.floor(this.energy * this.mods.interest));
    this.energy += gain;
    this.emit('waveEnd', { wave: this.wave, gain });
    if (this.wave === B.chapterEnd) { this.phase = 'victory'; this.emit('victory'); } else if (this.wave % B.perkEvery === 0) this.offerPerks(); else this.toPrep();
  }
  // Après la victoire du chapitre : poursuivre sans fin.
  continueEndless() { if (this.phase === 'victory') this.offerPerks(); }

  offerPerks() {
    const pool = Object.keys(PERKS).filter((id) => {
      const p = PERKS[id];
      if (this.perks.filter((x) => x === id).length >= p.max) return false;
      if (p.needs && !p.needs.some((f) => this.deck.includes(f))) return false;
      if (p.slot && this.slots.length >= MAPS[this.mapId].slots.length + MAPS[this.mapId].extra.length) return false;
      if (p.guest && this.deck.length >= 6) return false;
      if (p.lives && this.lives > this.maxLives - 4) return false;
      return true;
    });
    const out = [];
    while (out.length < 3 && pool.length) out.push(pool.splice(this.rng.int(pool.length), 1)[0]);
    if (!out.length) { this.toPrep(); return; }
    this.perkChoices = out;
    this.phase = 'perk';
    this.emit('perks', { choices: out });
  }
  reroll() {
    if (this.phase !== 'perk' || this.rerolls <= 0) return false;
    this.rerolls--;
    this.offerPerks();
    return true;
  }
  choosePerk(id) {
    if (this.phase !== 'perk' || !this.perkChoices.includes(id)) return false;
    const p = PERKS[id];
    this.perks.push(id);
    for (const k in p.mods || {}) this.mods[k] += p.mods[k];
    if (p.lives) this.lives = Math.min(this.maxLives, this.lives + p.lives);
    if (p.slot) this.openSlot();
    this.perkChoices = null;
    this.toPrep();
    if (p.guest) { const f = this.addGuest(); this.emit('guest', { family: f }); this.drop(f, 3); }
    this.refresh();
    this.emit('perk', { id });
    return true;
  }
  openSlot() {
    const m = MAPS[this.mapId], extra = m.extra[this.slots.length - m.slots.length];
    if (extra) { const [x, y] = this.flip(extra); this.slots.push({ x, y }); }
  }

  // ───────── Ennemis ─────────

  updateEnemies(dt) {
    for (const e of this.enemies) {
      if (e.dead) continue;
      const def = e.def;
      e.t += dt;
      if (e.flash > 0) e.flash -= dt * 6;
      if (e.slowT > 0) { e.slowT -= dt; if (e.slowT <= 0) e.slow = 0; }
      if (e.shieldT > 0) { e.shieldT -= dt; if (e.shieldT <= 0) e.shield = 0; }
      // Des puits enchaînés ne peuvent pas retenir un ennemi indéfiniment.
      if (e.held > 0) { e.held -= dt; e.heldFor += dt; if (e.held <= 0 || e.heldFor > 3) { e.grip = DICE.gravite.immunity; e.held = e.heldFor = 0; } } else if (e.grip > 0) e.grip -= dt;

      if (e.poison.length) {
        e.tick += dt;
        if (e.tick >= 0.25) {
          let total = 0;
          for (const p of e.poison) { const v = p.dps * Math.min(0.25, p.t); total += v; p.die.dealt += Math.min(v, e.hp); p.t -= 0.25; }
          e.tick -= 0.25;
          e.poison = e.poison.filter((p) => p.t > 0.001);
          this.damage(e, total, 'poison', null);
          if (e.dead) continue;
        }
      }
      if (def.regen && e.hp < e.max) e.hp = Math.min(e.max, e.hp + e.max * def.regen * dt * (e.poison.length ? 0.35 : 1));
      if (def.shield) this.castShield(e, dt);
      if (def.silence) this.castSilence(e, dt);
      if (def.brood && (e.castCd -= dt) <= 0) {
        e.castCd = def.brood.every;
        for (let i = 0; i < def.brood.count; i++) this.spawn(def.brood.type, { dist: e.dist + 14 + i * 12 });
        this.emit('brood', { enemy: e });
      }
      if (def.prank && !this.prank && (e.castCd -= dt) <= 0) {
        e.castCd = def.prank.every;
        const pool = this.dice.filter((d) => !this.isBlocked(d.slot));
        if (pool.length > 1) { const a = pool.splice(this.rng.int(pool.length), 1)[0]; this.prank = { a, b: this.rng.pick(pool), t: def.prank.warn, time: def.prank.warn }; this.emit('prankWarn', { enemy: e }); }
      }
      if (def.phases) {
        e.phaseT += dt;
        if (e.phaseT >= def.phases.time) { e.phaseT = 0; e.phase = (e.phase + 1) % def.phases.list.length; this.emit('phase', { enemy: e }); }
      }

      let v = def.speed * (1 - e.slow);
      if (def.rage) v *= 1 + def.rage * (1 - e.hp / e.max);
      if (this.event && EVENTS[this.event].speed) v *= EVENTS[this.event].speed;
      if (def.hop) v *= e.t % 1 < 0.5 ? 0.1 : 1.9;
      if (e.held > 0) v *= def.boss ? 0.7 : 0.12;
      e.dist += v * dt;
      this.path.at(e.dist, e.lat, e);
      if (e.dist >= this.path.length - 1) {
        e.dead = true;
        this.lives = Math.max(0, this.lives - def.leak);
        this.emit(def.leak ? 'leak' : 'escape', { enemy: e, amount: def.leak });
        if (this.lives <= 0) { this.phase = 'over'; this.emit('over'); return; }
      }
    }
  }
  castShield(e, dt) {
    const s = e.def.shield;
    e.castCd -= dt;
    if (e.castCd > 0) return;
    e.castCd = s.every;
    let any = false;
    for (const o of this.enemies) {
      if (o === e || o.dead || o.def.shield || dist2(o, e) > s.radius ** 2) continue;
      o.shield = o.shieldMax = Math.max(o.shield, B.enemyHp(this.wave) * s.amount);
      o.shieldT = s.time;
      any = true;
    }
    if (any) this.emit('shield', { enemy: e, radius: s.radius });
  }
  castSilence(e, dt) {
    const s = e.def.silence;
    e.castCd -= dt;
    if (e.castCd > 0) return;
    e.castCd = s.every;
    const taken = this.dice.map((d) => d.slot).filter((i) => !this.blocked.has(i));
    for (let k = 0; k < s.count && taken.length; k++) {
      const slot = taken.splice(this.rng.int(taken.length), 1)[0];
      this.blocked.set(slot, { warn: s.warn, off: s.time });
    }
    this.emit('silence', { enemy: e });
  }
  updateBlocked(dt) {
    for (const [slot, b] of this.blocked) {
      if (b.warn > 0) { b.warn -= dt; if (b.warn <= 0) this.emit('silenced', { slot }); } else { b.off -= dt; if (b.off <= 0) this.blocked.delete(slot); }
    }
  }
  isBlocked(slot) { const b = this.blocked.get(slot); return !!b && b.warn <= 0; }

  damage(e, amount, kind, die, src = {}) {
    if (e.dead || amount <= 0) return 0;
    const def = e.def, m = this.mods;
    let v = amount;
    if (e.armor && (kind === 'direct' || kind === 'blast')) v = (v * v) / (v + e.armor * (kind === 'blast' ? 0.5 : 1));
    if (m.shatter && e.slow > 0) v *= 1 + m.shatter;
    if (m.boss && def.boss) v *= 1 + m.boss;
    if (die?.trait === 'teigneux' && def.boss) v *= 1 + TRAITS.teigneux.boss;
    if (die?.trait === 'chanceux' && this.rng.next() < TRAITS.chanceux.crit) { v *= 3; this.emit('crit', { enemy: e, die }); }
    if (def.phases) {
      const p = def.phases.list[e.phase];
      if (p === 'faille') v *= 1 + def.phases.weak;
      else if ((p === 'direct') === (kind === 'direct')) v *= 1 - def.phases.resist;
    }
    if (e.shield > 0) {
      const soak = Math.min(e.shield, v);
      e.shield -= soak; v -= soak;
      if (e.shield <= 0) this.emit('shieldBreak', { enemy: e });
      if (v <= 0) return 0;
    }
    const real = Math.min(v, e.hp);
    e.hp -= v;
    if (kind !== 'poison') e.flash = 1;
    if (die) die.dealt += real;
    if (m.execute && !def.boss && e.hp > 0 && e.hp < e.max * m.execute) { e.hp = 0; this.emit('execute', { enemy: e }); }
    if (e.hp <= 0) this.kill(e, kind, die, amount, src);
    return real;
  }
  kill(e, kind, die, amount, src) {
    if (e.dead) return;
    e.dead = true;
    const def = e.def;
    const reward = def.reward * (this.event ? EVENTS[this.event].reward || 1 : 1) + (die?.trait === 'gourmand' ? TRAITS.gourmand.greed : 0);
    this.energy += reward;
    if (die) die.kills++;
    this.stats.kills++;
    if (def.boss && !def.hidden) this.bosses++;
    this.emit('kill', { enemy: e, reward, die });
    if (def.gift || (!def.boss && this.rng.next() < GIFT.chance * (1 + this.mods.gifts))) this.addGift(e);
    if (this.mods.popcorn && (src.depth || 0) < 3 && this.rng.next() < this.mods.popcorn) this.explode(e.x, e.y, e.max * 0.6, 44, die, (src.depth || 0) + 1);
    if (def.split) {
      for (let i = 0; i < def.split.count; i++) {
        const off = (i - (def.split.count - 1) / 2) * (def.boss ? 22 : 12);
        this.spawn(def.split.type, { dist: Math.max(0, e.dist + off), lat: def.boss ? (i % 2 ? 5 : -5) : undefined });
      }
      this.emit('split', { enemy: e });
    }
    if (this.mods.spread && e.poison.length) {
      const near = this.enemies.filter((o) => !o.dead && o !== e && dist2(o, e) < 55 ** 2).slice(0, 3);
      for (const o of near) for (const p of e.poison.slice(0, 3)) this.addPoison(o, p.dps, p.t, p.die);
      if (near.length) this.emit('spread', { x: e.x, y: e.y });
    }
    if (this.mods.chain && kind === 'blast' && src.blast && (src.depth || 0) < 4) {
      this.explode(e.x, e.y, amount * this.mods.chain, src.radius * 0.9, die, (src.depth || 0) + 1);
    }
  }
  // ───────── Surprises ─────────

  addGift(from, wait = 0) {
    const p = from || this.path.at(this.path.length * (0.1 + 0.8 * this.rng.next()));
    this.gifts.push({ id: this.uid++, x: p.x, y: p.y, wait, t: GIFT.delay });
  }
  openGift(gift) {
    const i = this.gifts.indexOf(gift);
    if (i < 0) return false;
    this.gifts.splice(i, 1);
    const id = weighted(this.rng, GIFTS, (k) => (k !== 'copain' || this.freeSlots.length > 0) && (k !== 'niveau' || this.dice.some((d) => d.level < B.luckyMax)));
    const g = GIFTS[id];
    let gain = 0;
    if (id === 'energie') { gain = 15 + this.rng.int(20 + 5 * this.wave); this.energy += gain; }
    if (id === 'frenesie') this.frenzy = Math.max(this.frenzy, g.time);
    if (id === 'bombe') { for (const e of [...this.enemies]) this.damage(e, B.enemyHp(this.wave) * g.dmg, 'blast', null); }
    if (id === 'gel') for (const e of this.enemies) { e.slow = Math.max(e.slow, g.slow * (1 - (e.def.slowResist || 0))); e.slowT = Math.max(e.slowT, g.time); }
    if (id === 'niveau') this.levelUp(this.rng.pick(this.dice.filter((d) => d.level < B.luckyMax)));
    if (id === 'copain') this.drop(this.rng.pick(this.deck), 1 + (this.rng.next() < 0.35 ? 1 : 0));
    this.emit('gift', { id, x: gift.x, y: gift.y, gain });
    return true;
  }
  updateSurprises(dt) {
    if (this.frenzy > 0) this.frenzy -= dt;
    for (const g of [...this.gifts]) { if (g.wait > 0) g.wait -= dt; else if ((g.t -= dt) <= 0) this.openGift(g); }
    const ev = this.event && EVENTS[this.event];
    if (ev?.storm && (this.stormT -= dt) <= 0) {
      this.stormT = ev.storm;
      const e = this.enemies.length && this.rng.pick(this.enemies);
      if (e && !e.dead) { this.emit('storm', { x: e.x, y: e.y }); this.damage(e, B.enemyHp(this.wave) * 0.9, 'arc', null); }
    }
    if (this.prank && (this.prank.t -= dt) <= 0) {
      const { a, b } = this.prank; this.prank = null;
      if (this.dice.includes(a) && this.dice.includes(b)) { [a.slot, b.slot] = [b.slot, a.slot]; a.stun = b.stun = 0.6; this.refresh(); this.emit('prank', { a, b }); }
    }
  }
  addPoison(e, dps, t, die) {
    if (e.poison.length >= DICE.venin.maxStacks) {
      const weakest = e.poison.reduce((a, b) => (a.dps * a.t < b.dps * b.t ? a : b));
      e.poison.splice(e.poison.indexOf(weakest), 1);
    }
    e.poison.push({ dps, t, die });
  }
  explode(x, y, dmg, radius, die, depth = 0) {
    this.emit('blast', { x, y, radius, depth });
    for (const e of [...this.enemies]) {
      const d = Math.sqrt(dist2(e, { x, y }));
      if (!e.dead && d <= radius + e.def.r * 0.6) this.damage(e, dmg * (1 - 0.35 * Math.min(1, d / radius)), 'blast', die, { blast: true, radius, depth });
    }
  }

  // ───────── Dés ─────────

  inRange(p, range) { const r2 = range * range; return this.enemies.filter((e) => !e.dead && e.dist > 6 && dist2(e, p) <= r2); }
  static first(list) { let best = null; for (const e of list) if (!best || e.dist > best.dist) best = e; return best; }

  updateDie(d, dt) {
    if (d.stun > 0) { d.stun -= dt; d.targetId = 0; return; }
    if (this.frenzy > 0) dt *= 1 + GIFTS.frenesie.rate;
    if (this.isBlocked(d.slot)) { d.heat = 0; d.targetId = 0; d.ramp = 0; return; }
    const f = DICE[d.family], s = d.stats, p = this.slots[d.slot];
    if (d.family === 'resonance') return;
    if (d.family === 'orbite') return this.updateOrbit(d, dt, p);
    d.cd -= dt;
    if (d.family === 'extraction') {
      if (d.cd <= 0 && d.pulses < f.pulses) {
        d.pulses++; d.cd = f.interval;
        const gain = Math.round(s.special);
        this.energy += gain;
        this.emit('energy', { slot: d.slot, gain });
      }
      return;
    }
    if (d.family === 'eclipse') return this.updateBeam(d, dt, p);
    if (d.cd > 0) return;
    const list = this.inRange(p, s.range);
    if (!list.length) { d.heat = Math.max(0, d.heat - dt * 1.5); d.cd = 0; return; }
    let target = Game.first(list);
    let interval = s.interval;

    switch (d.family) {
      case 'impact': {
        const heavy = ++d.shots % 4 === 0;
        this.shoot(d, p, target, heavy ? s.dmg * s.special : s.dmg, { heavy });
        break;
      }
      case 'rafale':
        d.heat = Math.min(1, d.heat + s.interval / 2.5);
        interval = s.interval / (1 + d.heat * s.special);
        this.shoot(d, p, target, s.dmg);
        break;
      case 'givre': {
        const free = list.filter((e) => e.slowT < 0.4);
        target = Game.first(free) || target;
        this.shoot(d, p, target, s.dmg, { slow: Math.min(0.75, s.special) });
        break;
      }
      case 'detonation':
        // Vise l'ennemi le plus entouré plutôt que le premier.
        target = this.densest(list, s.special);
        this.shoot(d, p, target, s.dmg, { blast: s.special });
        break;
      case 'venin':
        target = list.reduce((a, b) => (b.poison.length < a.poison.length || (b.poison.length === a.poison.length && b.dist > a.dist) ? b : a));
        this.shoot(d, p, target, s.dmg, { poison: s.special });
        break;
      case 'arc': this.lightning(d, p, target); break;
      case 'prisme': this.shoot(d, p, target, s.dmg, { shards: Math.round(s.special) }); break;
      case 'gravite': {
        target = this.densest(list, f.wellRadius);
        this.wells.push({ x: target.x, y: target.y, dist: target.dist, t: s.special, life: s.special, r: f.wellRadius, dmg: s.dmg, tick: 0, die: d });
        this.emit('well', { x: target.x, y: target.y, slot: d.slot });
        break;
      }
    }
    d.cd = interval;
    this.emit('fire', { die: d, target, angle: Math.atan2(target.y - p.y, target.x - p.x) });
  }
  densest(list, radius) {
    let best = list[0], score = -1;
    for (const e of list) {
      let n = e.dist / this.path.length;
      for (const o of this.enemies) if (!o.dead && dist2(o, e) < radius * radius) n++;
      if (n > score) { score = n; best = e; }
    }
    return best;
  }
  shoot(die, from, target, dmg, extra = {}) {
    this.projectiles.push({ id: this.uid++, family: die.family, die, x: from.x, y: from.y, tx: target.x, ty: target.y, target, dmg, speed: extra.blast ? 300 : PROJECTILE_SPEED, age: 0, ...extra });
  }
  updateProjectiles(dt) {
    const list = this.projectiles;
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p.target && !p.target.dead) { p.tx = p.target.x; p.ty = p.target.y; }
      const dx = p.tx - p.x, dy = p.ty - p.y, l = Math.hypot(dx, dy), step = p.speed * dt;
      p.age += dt;
      p.angle = Math.atan2(dy, dx);
      if (l > step) { p.x += (dx / l) * step; p.y += (dy / l) * step; continue; }
      p.done = true;
      this.land(p);
    }
    this.projectiles = list.filter((p) => !p.done);
  }
  land(p) {
    if (p.blast) return this.explode(p.tx, p.ty, p.dmg, p.blast, p.die);
    const e = p.target;
    if (!e || e.dead) return;
    this.emit('hit', { x: p.tx, y: p.ty, family: p.family, heavy: p.heavy });
    if (p.poison) return this.addPoison(e, p.dmg, p.poison, p.die);
    if (p.slow) {
      const slow = p.slow * (1 - (e.def.slowResist || 0));
      if (slow >= e.slow) { e.slow = slow; e.slowT = DICE.givre.slowTime; }
    }
    if (p.shards) {
      const near = this.enemies.filter((o) => o !== e && !o.dead && dist2(o, e) < DICE.prisme.shardRange ** 2).sort((a, b) => dist2(a, e) - dist2(b, e));
      // Sans autre cible, la moitié des éclats retombe sur l'ennemi touché.
      for (let i = 0; i < p.shards; i++) {
        const t = near.length ? near[i % near.length] : i < p.shards / 2 ? e : null;
        if (t) this.projectiles.push({ id: this.uid++, family: 'prisme', shard: true, hue: i, die: p.die, x: e.x + Math.cos(i * 2.4) * 10, y: e.y + Math.sin(i * 2.4) * 10, tx: t.x, ty: t.y, target: t, dmg: p.dmg * DICE.prisme.shard, speed: 330, age: 0 });
      }
    }
    this.damage(e, p.dmg, 'direct', p.die);
  }
  lightning(d, p, target) {
    const f = DICE.arc, hit = [target], pts = [{ x: p.x, y: p.y }, { x: target.x, y: target.y }];
    let v = d.stats.dmg, cur = target;
    const max = Math.round(d.stats.special);
    while (hit.length < max) {
      let best = null, bd = f.jump ** 2;
      for (const o of this.enemies) if (!o.dead && !hit.includes(o)) { const q = dist2(o, cur); if (q < bd) { bd = q; best = o; } }
      if (!best) break;
      hit.push(best); pts.push({ x: best.x, y: best.y }); cur = best;
    }
    for (const e of hit) { this.damage(e, v, 'arc', d); v *= f.falloff; }
    this.emit('lightning', { pts });
  }
  updateOrbit(d, dt, p) {
    const s = d.stats, n = Math.round(s.special);
    d.spin += dt * 2.3 * s.rate;
    d.hits ||= new Map();
    for (let i = 0; i < n; i++) {
      const a = d.spin + (i / n) * Math.PI * 2, x = p.x + Math.cos(a) * s.range, y = p.y + Math.sin(a) * s.range;
      for (const e of this.enemies) {
        if (e.dead || (d.hits.get(e.id) || 0) > this.time || (e.x - x) ** 2 + (e.y - y) ** 2 > (9 + e.def.r) ** 2) continue;
        d.hits.set(e.id, this.time + DICE.orbite.interval);
        this.emit('hit', { x, y, family: 'orbite' });
        this.damage(e, s.dmg, 'direct', d);
      }
    }
    if (d.hits.size > 80) for (const [k, t] of d.hits) if (t < this.time) d.hits.delete(k);
  }
  updateBeam(d, dt, p) {
    const s = d.stats, r2 = s.range ** 2;
    let t = d.targetId ? this.enemies.find((e) => e.id === d.targetId && !e.dead && dist2(e, p) <= r2) : null;
    if (!t) {
      d.ramp = 0;
      // Choisit la cible la plus solide : c'est là que la montée en puissance rapporte.
      const list = this.inRange(p, s.range);
      t = list.length ? list.reduce((a, b) => (b.hp > a.hp ? b : a)) : null;
      d.targetId = t ? t.id : 0;
      if (!t) return;
    }
    d.ramp = Math.min(1, d.ramp + (dt * s.rate) / DICE.eclipse.rampTime);
    if (d.cd > 0) return;
    d.cd = s.interval;
    this.damage(t, s.dmg * (1 + (s.special - 1) * d.ramp), 'direct', d);
  }
  updateWells(dt) {
    for (const w of this.wells) {
      w.t -= dt; w.tick -= dt;
      const hurt = w.tick <= 0;
      if (hurt) w.tick = 0.3;
      for (const e of [...this.enemies]) {
        if (e.dead || dist2(e, w) > w.r * w.r) continue;
        const gap = w.dist - e.dist;
        // N'attire que les ennemis de la même portion de chemin, sans téléportation.
        if (e.grip <= 0 && Math.abs(gap) < w.r * 1.5) { e.dist += Math.sign(gap) * Math.min(Math.abs(gap), (e.def.boss ? 6 : 75) * dt); e.held = 0.12; }
        if (hurt) this.damage(e, w.dmg, 'blast', w.die);
      }
    }
    this.wells = this.wells.filter((w) => w.t > 0);
  }

  // ───────── Sauvegarde d'une partie (entre deux vagues) ─────────

  serialize() {
    return {
      v: 2, planSeed: this.planSeed, mirror: this.mirror, auto: this.auto, guest: this.guest, nextEvent: this.nextEvent, deck: this.deck, map: this.mapId, meta: this.meta, seed: this.rng.s, script: this.script,
      lives: this.lives, maxLives: this.maxLives, energy: this.energy, rerolls: this.rerolls, wave: this.wave, cleared: this.cleared,
      bosses: this.bosses, summons: this.summons, phase: this.phase, ups: this.ups, perks: this.perks,
      perkChoices: this.perkChoices, slots: this.slots.length, stats: this.stats,
      dice: this.dice.map(({ family, level, slot, trait, name, kills }) => ({ family, level, slot, trait, name, kills })),
    };
  }
  static restore(s) {
    const g = new Game({ deck: s.deck, map: s.map, seed: s.seed, meta: s.meta, script: s.script, mirror: s.mirror, auto: s.auto });
    g.planSeed = s.planSeed;
    if (s.wave) g.autoT = B.auto;
    while (g.slots.length < s.slots) { const n = g.slots.length; g.openSlot(); if (g.slots.length === n) break; }
    for (const id of s.perks) for (const k in PERKS[id]?.mods || {}) g.mods[k] += PERKS[id].mods[k];
    for (const k of ['lives', 'maxLives', 'energy', 'rerolls', 'wave', 'cleared', 'bosses', 'summons', 'phase', 'guest', 'nextEvent', 'ups', 'perks', 'perkChoices', 'stats']) g[k] = s[k];
    for (const d of s.dice) g.addDie(d.family, d.level, d.slot, d);
    g.rng.s = s.seed;
    g.events = [];
    return g;
  }
}
