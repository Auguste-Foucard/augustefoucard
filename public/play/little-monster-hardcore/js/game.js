// Cœur du jeu : relie la créature, la physique, la chambre, les objets, les machines, les journées,
// les mini-jeux et l'interface. Une seule monnaie, six stades persistants, sauvegarde automatique.
import { THREE } from './engine.js';
import { World } from './world.js';
import { Creature } from './creature.js';
import { Physics, Body } from './physics.js';
import { Props } from './props.js';
import { Machines, featurePool } from './machines.js';
import { Sandbox } from './sandbox.js';
import { Days } from './days.js';
import { MINIS } from './minigames.js';
import { STAGES, stageOf, SHOP, byId, GAMES, gamePts, unlockDay, MACHINES, COMBOS, FREE_CAP, FEATURES } from './data.js';
import { audio } from './audio.js';
import { haptic as hap } from './haptics.js';
import * as store from './state.js';
import { STAGE_LINES } from './story.js';
import { Tweens, clamp, rand, pick, fmt } from './util.js';

const PAL = [[0xff9fd0, 0xffd36b, 0x9fd8ff, 0xffffff], [0xff9fd0, 0xc9a8ff, 0xffffff, 0xffd36b], [0xffc8f0, 0xff9fd8, 0xfff2b0, 0xc9a8ff], [0xffb0e8, 0xb48cff, 0xfff2b0], [0x9fd0ff, 0xc9a8ff, 0xffd6f8], [0xe9c9f2, 0xffd36b, 0xff9fd0]];
const WORD = { 1: ['POC', 'BOING', 'POUF'], 2: ['PAF', 'BONK'], 3: ['CRAC', 'BAM'], 4: ['KLING', 'BAM'], 5: ['SPLOTCH', 'FLOC'], 6: ['FLOP', 'PFFF'] };
const WCOL = ['#ff6fae', '#ff6fae', '#e05ac8', '#b44cff', '#5a8aff', '#c96aa8'];
const BONUS = [0, 80, 120, 160, 200, 260];

export class Game {
  constructor(engine, ui, meta) {
    this.engine = engine; this.ui = ui; this.meta = meta; this.audio = audio; this.tw = new Tweens(); this.time = 0; this.dirty = false; this.saveT = 0; this.recT = 0; this.wordT = 0; this.tidyT = 5;
    this.s = store.load() || store.fresh(); this.away = Date.now() - (this.s.lastSeen || Date.now());
    this.world = new World(engine); this.creature = new Creature(engine.scene); engine.scene.add(this.creature.shadowM);
    this.physics = new Physics(); this.props = new Props(this); this.machines = new Machines(this); this.sandbox = new Sandbox(this); this.days = new Days(this);
    this.baseForces = [(b, h) => { if (!this.mini) this.props.forces(b, h); }, (b, h) => { if (!this.mini) this.machines.forces(b, h); }]; this.physics.forces = [...this.baseForces];
    this.physics.onImpact = (...a) => (this.mini || this.sandbox).onImpact(...a);
    this.cb = this.physics.add(new Body({ x: 0, y: 1, r: 0.9, m: 1, bounce: 0.5, friction: 0.7, kind: 'creature' }));
    this.fx = { rebond: 0, geant: 0, plume: 0, fissureT: 0, chaiseT: 0 }; this.hitstop = 0; this.slow = { k: 1, t: 0 }; this.mini = null;
    this.stage = stageOf(this.s.trauma); this.s.stage = this.stage; this.creature.features = this.s.features; this.creature.setStage(this.stage); this.world.setStage(this.stage); audio.setLevel((this.stage - 1) * 0.5); this.cb.r = this.creature.radius();
    engine.onFit = () => { if (!this.mini) this.sandbox.setup(); };
  }
  has(id) { return !!this.s.owned[id]; }
  haptic(k) { if (this.meta.settings.haptics) hap(k); }
  unlocked(id) { return this.s.endless || this.s.day >= unlockDay(id) || this.has(id); }
  spend(n) { return this.days.spend(n); }

  start() {
    this.sandbox.setup(); this.restoreProps(); const b = this.cb; const box = this.sandbox.box;
    if (!this.s.intro) { this.s.intro = true; this.sandbox.intro(); this.save(); }
    else { b.x = clamp((box.l + box.r) / 2 + 0.5, box.l + 1, box.r - 1); b.y = b.r + 0.02; b.vy = 3; this.sandbox.ai.state = 'seek'; this.tw.at(1.2, () => this.sandbox.say('hello', true)); }
    if (!this.has('boxe') && this.s.day >= 2) this.s.owned.boxe = true;
    this.days.boot(this.away / 1000);
    if (this.s.migrated) { this.s.migrated = false; this.tw.at(2, () => this.ui.toast(`Nouvelle version · ton monstre et tes objets sont gardés. Économie rééquilibrée : ${fmt(this.s.legacy?.pts || 0)} anciens points → ${fmt(this.s.pts)}.`, 'star')); this.save(); }
    this.ui.refresh();
  }
  restoreProps() {
    const s = this.s; for (const id of Object.keys(s.placed)) { if (!s.placed[id] || !s.owned[id]) continue; if (MACHINES[id]) this.machines.spawn(id); else if (!this.props.find(id)) this.spawnItem(id, true); }
    if (this.stage >= 4 && !this.props.list.some((p) => p.part)) this.props.spawnParts(null, false);
    this.makeRoom(null); // trop d'objets au sol pour cet écran : on range les plus anciens
  }
  spawnItem(id, restore) {
    const box = this.sandbox.box, pos = this.s.pos[id]; const mid = (box.l + box.r) / 2;
    const def = { balle: [mid + 1.2, box.top - 1], cube: [mid - 1.2, box.top - 1], trampoline: [box.l + 1.0, 0], ventilo: [box.r - 0.55, 0], canon: [box.r - 0.85, 0], aimant: [mid, box.top - 1.6], gravite: [box.l, 2.6] }[id];
    const [x, y] = restore && pos ? pos : def; const p = this.props.spawn(id, x, y); if (!restore) this.engine.particles.burst(new THREE.Vector3(p.x ?? x, (p.y || 0) + 0.5, 0.3), 10, { shape: 'sparkle', color: [0xffffff, 0xffd36b, 0xff9fd0], speed: 3, life: 0.8, size: 0.25 }); return p;
  }
  /** Place au sol limitée (le centre reste dégagé) : on range automatiquement le plus ancien objet posé. */
  floorCap() { const w = this.sandbox.box.r - this.sandbox.box.l; return Math.max(2, Math.floor((w - 2.6) / 1.25)); }
  makeRoom(except) {
    const floor = [...this.machines.list.filter((m) => MACHINES[m.id].place === 'floor').map((m) => ({ id: m.id, idle: m.idle ?? 0, m })), ...this.props.list.filter((p) => p.d.static && !p.d.free && !p.d.wall).map((p) => ({ id: p.id, idle: p.idle, p }))].filter((o) => o.id !== except);
    while (floor.length >= this.floorCap() + (except === null ? 1 : 0)) { floor.sort((a, b) => (b.p ? 1 : 0) - (a.p ? 1 : 0) || b.idle - a.idle); const o = floor.shift(); this.store(o.id, true); }
  }
  store(id, silent) { const p = this.props.find(id); const m = this.machines.find(id); if (p) this.props.remove(p); if (m) this.machines.remove(m); this.s.placed[id] = false; if (!silent) this.audio.play('pop'); else this.ui.toast(`Rangé dans tes affaires : ${byId(id)?.name}`, 'box'); this.dirty = true; }
  place(id) { const it = byId(id); if (!it || !this.has(id)) return; if (it.cat === 'machine' ? MACHINES[id].place === 'floor' : (it.id === 'trampoline' || it.id === 'ventilo' || it.id === 'canon')) this.makeRoom(id); this.s.placed[id] = true; if (it.cat === 'machine') { const m = this.machines.spawn(id); this.engine.particles.burst(new THREE.Vector3(m.x, (m.y || 0) + 0.8, 0.3), 12, { shape: 'sparkle', color: [0xffffff, 0xffd36b, 0xc9a8ff], speed: 3, life: 0.8, size: 0.25 }); } else this.spawnItem(id, false); this.audio.play('pop'); this.dirty = true; }
  togglePlace(id) { if (this.s.placed[id] && (this.props.find(id) || this.machines.find(id))) this.store(id); else this.place(id); this.save(); }

  // ---------- Économie ----------
  /** bonus = points « mérités » (objectifs, mini-jeux, machines) ; sinon ce sont des points libres, plafonnés par jour. */
  addPts(n, x, y, label, bonus = false) {
    if (n <= 0) return; const s = this.s; if (!bonus) { const left = Math.max(0, FREE_CAP - s.free); const full = Math.min(n, left); const k = full + Math.round((n - full) * 0.15); s.free += n; n = k; if (n <= 0) return; }
    s.pts += n; s.earned += n; this.dirty = true;
    if (x !== undefined) this.ui.pop(`+${fmt(n)}`, this.engine.toScreen(new THREE.Vector3(x, y, 0.3)), label);
    this.ui.points(s.pts, true);
  }
  affordable() { return SHOP.filter((i) => this.unlocked(i.id) && !(i.cat !== 'potion' && this.has(i.id)) && this.s.pts >= i.price && i.price > 0); }
  buy(id) {
    const it = byId(id), s = this.s; if (!it || !this.unlocked(id) || s.pts < it.price || (it.cat !== 'potion' && this.has(id))) { this.audio.play('deny'); return false; }
    s.pts -= it.price; this.ui.points(s.pts); this.audio.play('buy'); this.haptic('soft'); this.dirty = true;
    if (it.cat === 'potion') s.potions[id] = (s.potions[id] || 0) + it.qty; else s.owned[id] = true;
    if (it.cat === 'objet' || it.cat === 'machine') { this.place(id); this.ui.toast(`${it.name} posé dans la chambre`, it.icon); if (it.cat === 'machine') s.mlv[id] = 1; }
    this.save(); return true;
  }
  upgrade(id) { const lv = this.machines.lv(id); const cost = MACHINES[id].up[lv - 1]; if (!cost || this.s.pts < cost || (lv === 2 && this.s.day < 9 && !this.s.endless)) { this.audio.play('deny'); return false; } this.s.pts -= cost; this.s.mlv[id] = lv + 1; this.ui.points(this.s.pts); this.audio.play('unlock'); this.ui.toast(`${byId(id).name} · niveau ${lv + 1} : ${MACHINES[id].lv[lv]}`, 'sparkle'); this.save(); return true; }
  usePotion(id) {
    const s = this.s, it = byId(id); if (!s.potions[id]) return; if (!this.spend(1)) return; s.potions[id]--; const box = this.sandbox.box; const b = this.cb;
    const x = clamp(b.x + (b.x > (box.l + box.r) / 2 ? -1.6 : 1.6), box.l + 0.5, box.r - 0.5); this.props.spawn(id, x, box.top - 0.8, { kind: 'potion', color: it.color, potion: it });
    this.audio.play('drop'); this.save(); if (!s.disc.potion) this.ui.hint('Attrape la potion et glisse-la sur lui.', 'potion');
  }
  applyPotion(p) {
    const it = p.potion, c = this.creature, b = this.cb; const pos = new THREE.Vector3(b.x, b.y, 0.4); this.props.remove(p); this.discover('potion', 'Première potion'); this.ui.hint(null); this.days.note('potion');
    this.audio.play('glass'); this.audio.play('potion'); this.engine.particles.burst(pos, 18, { shape: 'bubble', color: [it.color, 0xffffff], speed: 4, up: 2, g: 4, life: 1.2, size: 0.3, additive: false }); this.engine.flash(it.color, 0.2); this.sandbox.say('potion', true);
    c.express({ eyeOpen: 1.3, mouth: 0.7, blush: 1 }, 1.2); const f = this.fx; const m = (id) => this.machines.find(id)?.on || this.props.find(id)?.on;
    if (it.id === 'p_rebond') { f.rebond = 20; if (f.geant > 0) this.combine('geant_elastique'); if (f.plume > 0) this.combine('bulle'); }
    if (it.id === 'p_geant') { f.geant = 20; if (f.rebond > 0) this.combine('geant_elastique'); if (f.plume > 0) this.combine('montgolfiere'); }
    if (it.id === 'p_plume') { f.plume = 15; b.vy += 3; if (f.geant > 0) this.combine('montgolfiere'); if (f.rebond > 0) this.combine('bulle'); if (m('ventilo')) this.combine('cerf_volant'); if (m('gravgen')) this.combine('apesanteur'); }
    if (it.id === 'p_fissure') { const n = this.stage; const gap = STAGES[n] ? STAGES[n].trauma - STAGES[n - 1].trauma : 400; this.audio.play('crack'); this.engine.shake(6); c.express({ eyeOpen: 0.2, squint: 1, mouth: 0.8, tears: 1 }, 2); this.addTrauma(Math.max(30, gap * 0.4)); if (f.chaiseT > 0) this.combine('dopage'); }
    if (it.id === 'p_eclats') { this.shatter(); if (m('aimant')) this.combine('puzzle'); }
    this.ui.toast(it.name, 'potion'); this.dirty = true;
  }
  combine(id) { if (!this.s.disc[`combo_${id}`]) { this.discover(`combo_${id}`, `Combinaison : ${COMBOS[id]}`, 60); this.engine.flash(0xfff2b0, 0.25); } this.days.note('combine', id); }
  shatter() {
    const c = this.creature, b = this.cb, E = this.engine; const pal = PAL[this.stage - 1]; const center = new THREE.Vector3(b.x, b.y, 0.3);
    E.flash(0xffffff, 0.5); E.shake(10); this.audio.play('shatterBig'); this.haptic('strong'); c.root.visible = false; this.creatureHidden = true; b.ghost = true;
    E.particles.burst(center, 40, { shape: 'shard', color: pal, speed: 11, g: 14, drag: 0.6, life: 2.4, lifeMin: 2.3, size: 0.4, additive: false, update: (q, dt) => { if (q.age < 1.3) { q.vy -= 14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y < 0.1) { q.y = 0.1; q.vy *= -0.4; q.vx *= 0.7; } q.r += q.vr * dt; } else { const k = Math.min(1, (q.age - 1.3) * 2.2); q.x += (b.x - q.x) * k * 0.25; q.y += (b.y - q.y) * k * 0.25; } } });
    this.tw.at(1.9, () => { this.showCreature(); c.kick(-14); E.flash(pal[0], 0.3); this.audio.play('fuse'); this.addTrauma(40); this.addPts(40, b.x, b.y + 1, 'Il se reforme… presque pareil', true); });
  }
  showCreature() { this.creature.root.visible = true; this.creatureHidden = false; this.cb.ghost = false; }

  // ---------- Machines ----------
  useMachine(id) { this.days.note('machine', id); this.discover(`m_${id}`, byId(id).name, 30); if (id === 'chaise') this.fx.chaiseT = 30; }
  chairDone(lv) {
    const s = this.s, c = this.creature; const pool = featurePool(lv, s.features); const n = lv >= 3 ? 2 : 1; const got = [];
    for (let i = 0; i < n && pool.length; i++) { const f = pool.splice((Math.random() * pool.length) | 0, 1)[0]; s.features.push(f.id); got.push(f.name); }
    c.setFeatures(s.features); this.engine.flash(0xffd6f8, 0.5); this.audio.play('unlock'); this.addTrauma(20); this.addPts(30, this.cb.x, this.cb.y + 1.4, null, true);
    this.ui.banner(got.length ? got.join(' · ') : 'Rien de nouveau…', got.length ? 'Transformation fantastique, pour toujours.' : 'Il a juste tourné. Longtemps.', 'event'); this.days.remember('chaise', got.join(', ')); this.save();
  }
  distortDone(lv) { this.addTrauma(30 + lv * 5); this.addPts(35, this.cb.x, this.cb.y + 1.4, 'Distorsion', true); this.discover('distorsion_fin', 'Il revient de la distorsion', 30); this.engine.flash(0xc9a8ff, 0.3); }

  // ---------- Transformations persistantes ----------
  addTrauma(n) { if (n <= 0) return; if (this.mini) { this.pendingTrauma = (this.pendingTrauma || 0) + n; return; } this.s.trauma += n; this.dirty = true; this.checkStage(); }
  checkStage() { const n = stageOf(this.s.trauma); if (n > this.stage && !this.transforming) this.transform(this.stage + 1); }
  transform(n) {
    const c = this.creature, b = this.cb, E = this.engine; this.transforming = true; c.shiver = 1.2; this.slowmo(0.4, 1.2); this.audio.play('stage', { n }); this.audio.duck(0.25, 0.3); this.haptic('strong'); if (this.days.asleep) this.days.wake(true);
    c.express({ eyeOpen: 1.4, pupil: 0.6, mouth: 0.8, tears: 0.8 }, 1.6); E.fx.chroma = 1.2; E.fx.wave = 0.6;
    this.tw.run(1.2, (k) => { E.fx.chroma = 1.2 * (1 - k); E.fx.wave = 0.6 * (1 - k); });
    this.tw.at(1.2, () => {
      this.stage = n; this.s.stage = n; c.setStage(n); this.world.setStage(n); b.r = c.radius(); audio.setLevel((n - 1) * 0.5); this.audio.duck(1, 2); this.s.events.lastStageDay = this.s.day;
      E.flash(0xffffff, 0.5); E.shake(10); c.kick(-16); c.impact(b.x, b.y + b.r, 0.4, 0, -1, 30);
      E.particles.burst(new THREE.Vector3(b.x, b.y, 0.4), 40, { shape: n >= 4 ? 'sparkle' : 'star', color: PAL[n - 1], speed: 7, g: 4, drag: 1, life: 1.5, size: 0.35, additive: n >= 3 });
      if (n === 4) this.props.spawnParts(b, true);
      this.ui.stageBanner(STAGES[n - 1], STAGE_LINES[n]); this.addPts(BONUS[n - 1], b.x, b.y + 1.6, null, true); this.discover(`stade${n}`, STAGES[n - 1].name, 0); this.days.note('stage', n); this.days.remember('stade', STAGES[n - 1].name);
      this.sandbox.fear = 0.8; this.transforming = false; this.save(); this.tw.at(3, () => this.checkStage());
    });
  }
  discover(id, name, pts = 20) { const s = this.s; if (s.disc[id]) return; s.disc[id] = Date.now(); this.dirty = true; if (pts) { this.ui.discovery(name, pts); this.addPts(pts, undefined, undefined, null, true); this.audio.play('chime'); } this.days.note('disc', id); }
  record(key, v, label) { const s = this.s; const old = s.rec[key] || 0; if (v <= old) return; s.rec[key] = v; this.dirty = true; if (old > 0 && this.time > this.recT) { this.recT = this.time + 20; this.ui.toast(label(v), 'star'); this.addPts(10, undefined, undefined, null, true); } }

  // ---------- Game feel (lisible : peu d'effets, mais nets) ----------
  hitFX(x, y, nx, ny, s, o = {}) {
    const k = clamp((s - 3) / 24); const st = this.stage; const E = this.engine; const pos = new THREE.Vector3(x, y, 0.45); const pal = PAL[st - 1];
    if (k > 0.5 && !o.noStop) this.hitstop = Math.max(this.hitstop, 0.02 + k * 0.07);
    if (k > 0.9 && !o.noSlow && this.meta.settings.motion) this.slowmo(0.35, 0.25);
    E.shake((1.5 + k * 8) * (o.shake ?? 1));
    const shape = st === 1 ? pick(['star', 'heart']) : st <= 3 ? 'sparkle' : st === 4 ? 'shard' : 'bubble';
    E.particles.burst(pos, Math.round(4 + k * 14), { shape, color: pal, speed: 3 + k * 6, dir: [nx, ny, 0.4], spread: 0.9, g: 7, drag: 1.4, life: 0.5 + k * 0.5, size: 0.2 + k * 0.18, additive: st === 3 || st === 4 });
    if (k > 0.4) E.particles.burst(pos, 1, { shape: 'ring', color: 0xffffff, speed: 0, life: 0.3, size: 0.5 + k * 1.2, grow: 2.4, alpha: 0.7 });
    if ((k > 0.72 && this.time > this.wordT) || o.word) { this.wordT = this.time + 1.6; this.ui.word(o.word || pick(WORD[st]), E.toScreen(pos), k, WCOL[st - 1]); }
    this.audio.play('thud', { k, st }); if (st >= 5 && k > 0.3) this.audio.play('squish', { k });
    this.haptic(k > 0.6 ? 'strong' : k > 0.25 ? 'soft' : 'tick');
  }
  slowmo(k, sec) { if (!this.meta.settings.motion) return; this.slow = { k, t: sec }; }
  trail(b, sp, colors) { if (Math.random() > 0.55) return; this.engine.particles.burst(new THREE.Vector3(b.x, b.y, 0.1), 1, { shape: 'dot', color: colors || PAL[this.stage - 1], speed: 0.2, life: 0.3, size: b.r * 1.2 * clamp(sp / 30, 0.5, 1.1), alpha: 0.5, drag: 3, additive: true }); }

  // ---------- Mini-jeux (une énergie par partie) ----------
  startMini(id) {
    if (!this.has(id) || this.mini) return false; if (!this.spend(1)) return false;
    try {
      this.ui.closeSheets(); this.saveProps(); if (this.days.asleep) this.days.wake(true); this.cb.held = false; this.sandbox.ptr = null; this.days.walkTo = null; this.days.script = null;
      for (const p of this.props.list) if (p.kind === 'potion' && !p.used) this.s.potions[p.id] = (this.s.potions[p.id] || 0) + 1;
      this.props.clear(); for (const m of [...this.machines.list]) this.machines.remove(m); this.days.cushion.visible = false; this.physics.forces = [...this.baseForces];
      this.engine.wantW = id === 'baseball' ? 6 : 5.2; this.engine.fit(); this.showCreature(); this.creature.sleepT = 0; this.creature.sitT = 0; this.creature.sleep = 0;
      this.mini = new MINIS[id](this); this.s.plays[id] = (this.s.plays[id] || 0) + 1; this.days.note('mini_start');
      this.ui.enterMini(id); this.ui.countdown(); this.audio.play('ready'); this.audio.duck(0.45, 0.5);
    } catch (e) { console.error(e); this.mini = null; this.resetScene(); return false; }
    return true;
  }
  endMini(res) {
    const s = this.s; const pts = Math.max(1, gamePts(res.id, res.score)); const old = s.rec[res.id] || 0; const rec = res.score > old; if (rec) s.rec[res.id] = res.score;
    this.pendingTrauma = (this.pendingTrauma || 0) + res.score * GAMES[res.id].trauma; this.days.note('mini', { id: res.id, score: res.score });
    this.ui.endCard({ ...res, name: GAMES[res.id].name, pts, rec, old, energy: s.energy }, () => this.exitMini(res.id), () => this.exitMini());
    this.tw.at(0.6, () => { this.addPts(pts, undefined, undefined, null, true); this.audio.play(rec ? 'perfect' : 'coin'); this.save(); });
  }
  /** Retour à la chambre : toujours, même si un mini-jeu a planté. */
  exitMini(again) {
    if (this.mini) { try { this.mini.dispose(); } catch (e) { console.error(e); } }
    this.mini = null; this.resetScene(); this.ui.exitMini();
    const tr = this.pendingTrauma || 0; this.pendingTrauma = 0; if (tr) this.tw.at(0.4, () => this.addTrauma(tr));
    if (again) this.tw.at(0.25, () => this.startMini(again));
  }
  resetScene() {
    const E = this.engine, P = this.physics, b = this.cb, c = this.creature;
    E.follow = null; E.punch = 0; E.fx.wave = 0; E.fx.chroma = 0; E.wantW = 5.2; E.fit(); P.g = -22; P.forces = [...this.baseForces]; P.clearSegs('bb'); P.clearSegs('bk');
    for (const o of [...P.bodies]) if (o !== b && !this.props.list.some((p) => p.body === o)) P.remove(o);
    c.setForm('full'); c.pull = null; c.sizeT = 0.85; c.size = 0.85; this.showCreature(); b.maxV = 42; b.grav = 1; b.held = false; b.walk = 0; b.x = 0; b.y = this.sandbox.box.top - 1; b.vx = b.vy = b.av = 0; b.angle = 0; b.r = c.radius();
    this.world.sun.target.position.set(0, 0, 0); this.world.sun.target.updateMatrixWorld(); this.world.setTime(this.s.f); this.days.cushion.visible = true;
    this.sandbox.setup(); this.restoreProps(); this.audio.duck(1, 1);
  }

  // ---------- Sauvegarde ----------
  saveProps() { for (const p of this.props.list) if (p.d.static || p.kind === 'balle' || p.kind === 'cube') this.s.pos[p.id] = [Math.round((p.body ? p.body.x : p.x) * 100) / 100, Math.round((p.body ? Math.max(1, p.body.y) : p.y) * 100) / 100]; for (const m of this.machines.list) this.s.pos['m_' + m.id] = [m.x]; }
  save() { if (!this.mini) this.saveProps(); store.save(this.s); this.dirty = false; }
  reset() { store.wipe(); location.reload(); }

  // ---------- Garde-fous : rien ne sort de la pièce, rien ne reste coincé ----------
  guard(dt) {
    const box = this.sandbox.box, b = this.cb;
    for (const o of this.physics.bodies) {
      if (o.x < box.l + o.r * 0.5) { o.x = box.l + o.r; o.vx = Math.abs(o.vx) * 0.5; } if (o.x > box.r - o.r * 0.5) { o.x = box.r - o.r; o.vx = -Math.abs(o.vx) * 0.5; }
      if (o.y < o.r * 0.5) { o.y = o.r; o.vy = Math.abs(o.vy) * 0.5; } if (o.y > box.top + 1.5) { o.y = box.top - o.r; o.vy = -2; }
    }
    const lost = b.reset || !Number.isFinite(b.x + b.y) || Math.abs(b.x) > 40 || b.y < -2 || b.y > 60;
    if (lost) { b.reset = false; b.x = (box.l + box.r) / 2; b.y = box.top - 1; b.vx = b.vy = 0; b.held = false; this.showCreature(); this.engine.particles.burst(new THREE.Vector3(b.x, b.y, 0.3), 12, { shape: 'sparkle', color: 0xffffff, speed: 3, life: 0.6, size: 0.25 }); this.audio.play('pop'); }
    if (this.creatureHidden && !this.tw.timers.length) this.showCreature();
    // Rangement automatique des jouets et potions oubliés
    this.tidyT -= dt; if (this.tidyT <= 0) { this.tidyT = 2;
      for (const p of [...this.props.list]) { if (p.body?.held) continue; if (p.kind === 'potion' && p.idle > 45) { this.s.potions[p.id] = (this.s.potions[p.id] || 0) + 1; this.props.remove(p); this.ui.toast('Potion rangée dans tes affaires', 'potion'); }
        else if (p.d.toy && p.idle > 100 && !p.on) { this.store(p.id, true); break; } } }
  }

  // ---------- Boucle ----------
  update(rdt, t) {
    this.tw.update(rdt); let dt = rdt; if (this.hitstop > 0) { this.hitstop -= rdt; dt = 0; } else if (this.slow.t > 0) { this.slow.t -= rdt; dt *= this.slow.k; }
    this.time += dt; const b = this.cb, c = this.creature;
    if (!this.mini) { const f = this.fx; for (const k in f) f[k] = Math.max(0, f[k] - dt); b.bounce = f.rebond > 0 ? 0.88 : [0.5, 0.45, 0.42, 0.38, 0.22, 0.5][this.stage - 1]; b.grav = f.plume > 0 ? -0.12 : 1; b.drag = f.plume > 0 ? 0.8 : 0.05; if (!this.machines.list.some((m) => m.busy > 0)) c.sizeT = f.geant > 0 ? 1.45 : 0.85; b.m = f.geant > 0 ? 2.5 : 1; if (f.rebond > 0 && Math.random() < dt * 5) this.trail(b, 20, [0x7fd8ff, 0xffffff]); this.days.update(rdt); }
    if (dt > 0) this.physics.step(Math.min(dt, 1 / 30));
    try { if (this.mini) this.mini.update(dt, this.time); else { this.sandbox.update(dt, this.time); this.machines.update(dt, this.time); this.guard(rdt); } }
    catch (e) { console.error(e); if (this.mini) this.exitMini(); }
    if (!this.mini || this.mini.id !== 'basket') b.r = c.radius();
    this.props.update(dt, this.time); c.update(dt, this.time, b); this.world.update(rdt, t);
    if (!this.creatureHidden) this.ui.updateBubble(this.engine.toScreen(c.headWorld()));
    this.saveT -= rdt; if (this.saveT <= 0) { this.saveT = 4; if (this.dirty) this.save(); }
  }
}
export { FEATURES };
