// Cœur du jeu : relie la créature, la physique, la chambre, les objets, les mini-jeux et l'interface.
// Économie à une seule monnaie (points), six stades persistants, sauvegarde automatique, game feel.
import { THREE } from './engine.js';
import { World } from './world.js';
import { Creature } from './creature.js';
import { Physics, Body } from './physics.js';
import { Props } from './props.js';
import { Sandbox } from './sandbox.js';
import { MINIS } from './minigames.js';
import { STAGES, stageOf, stageProgress, levelOf, levelProgress, SHOP, byId, GAMES } from './data.js';
import { audio } from './audio.js';
import { haptic as hap } from './haptics.js';
import * as store from './state.js';
import { STAGE_LINES } from './story.js';
import { Tweens, clamp, rand, pick, fmt } from './util.js';

const PAL = [[0xff9fd0, 0xffd36b, 0x9fd8ff, 0xffffff], [0xff9fd0, 0xc9a8ff, 0xffffff, 0xffd36b], [0xff6ab4, 0xff9fd8, 0xffe0f0, 0xc9a8ff], [0xff3da8, 0xb48cff, 0xffd6ea], [0xff3da8, 0x7a4aa8, 0xffb0e0], [0xe3c8cf, 0xc9a3b4, 0xff7fae]];
const WORD = { 1: ['POC', 'BOING', 'POUF', 'PAF', 'BONK'], 2: ['PAF', 'BONK', 'AÏE', 'BAM'], 3: ['KRAK', 'CRAC', 'BAM', 'SCHLAK'], 4: ['CRUNCH', 'KRAK', 'CLONG'], 5: ['SPLOTCH', 'SPLAT', 'BLURP'], 6: ['FLOP', 'PFFF', 'SPLOCH'] };
const WCOL = ['#ff6fae', '#ff6fae', '#ff3da8', '#b44cff', '#8a2be2', '#c96a8a'];
const BONUS = [0, 50, 150, 300, 600, 1000];

export class Game {
  constructor(engine, ui, meta) {
    this.engine = engine; this.ui = ui; this.meta = meta; this.audio = audio; this.tw = new Tweens(); this.time = 0; this.dirty = false; this.saveT = 0; this.recT = 0;
    this.s = store.load() || store.fresh();
    this.world = new World(engine); this.creature = new Creature(engine.scene); engine.scene.add(this.creature.shadowM);
    this.physics = new Physics(); this.props = new Props(this); this.sandbox = new Sandbox(this);
    this.physics.forces.push((b, h) => { if (!this.mini) this.props.forces(b, h); }); this.physics.onImpact = (...a) => (this.mini || this.sandbox).onImpact(...a);
    this.cb = this.physics.add(new Body({ x: 0, y: 1, r: 0.9, m: 1, bounce: 0.5, friction: 0.7, kind: 'creature' }));
    this.fx = { rebond: 0, geant: 0, plume: 0 }; this.hitstop = 0; this.slow = { k: 1, t: 0 }; this.mini = null;
    this.stage = stageOf(this.s.trauma); this.creature.setStage(this.stage); this.world.setStage(this.stage); audio.setLevel((this.stage - 1) * 0.9); this.cb.r = this.creature.radius();
    engine.onFit = () => { if (!this.mini) this.sandbox.setup(); };
  }
  has(id) { return !!this.s.owned[id]; }
  haptic(k) { if (this.meta.settings.haptics) hap(k); }
  get level() { return levelOf(this.s.earned); }

  /** Après l'écran titre : objets posés, morceaux, puis l'arrivée (ou le retour) de la créature. */
  start() {
    this.sandbox.setup(); this.restoreProps(); const b = this.cb; const box = this.sandbox.box;
    if (!this.s.intro) { this.s.intro = true; this.sandbox.intro(); this.save(); }
    else { b.x = clamp(0, box.l + 1, box.r - 1); b.y = b.r + 0.02; b.vy = 4; this.sandbox.ai.state = 'seek'; this.tw.at(1.2, () => this.sandbox.say('hello', true)); }
    this.ui.refresh();
  }
  restoreProps() {
    const s = this.s; for (const id of Object.keys(s.placed)) if (s.placed[id] && !this.props.find(id)) this.spawnItem(id, true);
    if (this.stage >= 4 && !this.props.list.some((p) => p.part)) this.props.spawnParts(null, false);
  }
  spawnItem(id, restore) {
    const box = this.sandbox.box, pos = this.s.pos[id]; const mid = (box.l + box.r) / 2;
    const def = { balle: [mid + 1, box.top - 1], cube: [mid - 1, box.top - 1], trampoline: [box.l + (box.r - box.l) * 0.32, 0], ventilo: [box.l + 0.55, 0], canon: [box.r - 0.85, 0], aimant: [mid, box.top - 1.6], gravite: [box.l, 2.6] }[id];
    const [x, y] = restore && pos ? pos : def; const p = this.props.spawn(id, x, y); if (!restore) this.engine.particles.burst(new THREE.Vector3(p.x ?? x, (p.y || 0) + 0.5, 0.3), 18, { shape: 'sparkle', color: [0xffffff, 0xffd36b, 0xff9fd0], speed: 3, life: 0.8, size: 0.25 }); return p;
  }

  // ---------- Économie ----------
  addPts(n, x, y, label) {
    if (n <= 0) return; const s = this.s; s.pts += n; s.earned += n; this.dirty = true;
    if (x !== undefined) this.ui.pop(`+${fmt(n)}`, this.engine.toScreen(new THREE.Vector3(x, y, 0.3)), label);
    this.ui.points(s.pts, true); const L = levelOf(s.earned); if (L > s.level) this.levelUp(L); else this.ui.level(L, levelProgress(s.earned));
  }
  levelUp(L) {
    const s = this.s; s.level = L; this.ui.level(L, levelProgress(s.earned)); const fresh = SHOP.filter((i) => i.lvl === L);
    this.audio.play('unlock'); this.haptic('strong'); this.ui.banner(`Niveau ${L}`, fresh.length ? `Nouveau en boutique : ${fresh.map((i) => i.name).join(', ')}` : 'Tes gestes comptent davantage.', 'level'); if (fresh.length) this.ui.dot('shop', true);
  }
  affordable() { return SHOP.filter((i) => i.lvl <= this.level && !(i.cat !== 'potion' && this.s.owned[i.id]) && this.s.pts >= i.price); }
  buy(id) {
    const it = byId(id), s = this.s; if (!it || it.lvl > this.level || s.pts < it.price || (it.cat !== 'potion' && s.owned[id])) { this.audio.play('deny'); return false; }
    s.pts -= it.price; this.ui.points(s.pts); this.audio.play('buy'); this.haptic('soft'); this.dirty = true;
    if (it.cat === 'potion') { s.potions[id] = (s.potions[id] || 0) + it.qty; this.ui.dot('inv', true); }
    else s.owned[id] = true;
    if (it.cat === 'objet') { s.placed[id] = true; this.spawnItem(id, false); this.ui.toast(`${it.name} posé dans la chambre`, it.icon); }
    if (it.cat === 'jeu') this.ui.dot('games', true);
    this.save(); return true;
  }
  togglePlace(id) { const s = this.s; if (!s.owned[id]) return; const p = this.props.find(id); if (p) { this.props.remove(p); s.placed[id] = false; } else { s.placed[id] = true; this.spawnItem(id, false); } this.audio.play('pop'); this.save(); }
  usePotion(id) {
    const s = this.s, it = byId(id); if (!s.potions[id]) return; s.potions[id]--; const box = this.sandbox.box; const b = this.cb;
    const x = clamp(b.x + (b.x > (box.l + box.r) / 2 ? -1.6 : 1.6), box.l + 0.5, box.r - 0.5); this.props.spawn(id, x, box.top - 0.8, { kind: 'potion', color: it.color, potion: it });
    this.audio.play('drop'); this.save(); if (!s.disc.potion) this.ui.hint('Attrape la potion et glisse-la sur lui.', 'potion');
  }
  applyPotion(p) {
    const it = p.potion, G = this, c = this.creature, b = this.cb; const pos = new THREE.Vector3(b.x, b.y, 0.4); this.props.remove(p); this.discover('potion', 'Première potion'); this.ui.hint(null);
    this.audio.play('glass'); this.audio.play('potion'); this.engine.particles.burst(pos, 30, { shape: 'bubble', color: [it.color, 0xffffff], speed: 4, up: 2, g: 4, life: 1.2, size: 0.3, additive: false }); this.engine.flash(it.color, 0.25); this.sandbox.say('potion', true);
    c.express({ eyeOpen: 1.3, mouth: 0.7, blush: 1 }, 1.2);
    if (it.id === 'p_rebond') this.fx.rebond = 20; if (it.id === 'p_geant') this.fx.geant = 20; if (it.id === 'p_plume') { this.fx.plume = 15; b.vy += 3; }
    if (it.id === 'p_fissure') { const n = this.stage; const gap = STAGES[n] ? STAGES[n].trauma - STAGES[n - 1].trauma : 400; this.audio.play('crack'); this.engine.shake(10); c.express({ eyeOpen: 0.2, squint: 1, mouth: 1, tears: 1 }, 2); this.addTrauma(Math.max(30, gap * 0.4)); }
    if (it.id === 'p_eclats') this.shatter();
    this.ui.toast(it.name, 'potion'); this.dirty = true;
  }
  /** Potion d'éclats : il vole en morceaux, puis les morceaux reviennent et le reforment. */
  shatter() {
    const G = this, c = this.creature, b = this.cb, E = this.engine; const pal = PAL[this.stage - 1]; const center = new THREE.Vector3(b.x, b.y, 0.3);
    E.flash(0xffffff, 0.6); E.shake(16); this.audio.play('shatterBig'); this.haptic('strong'); c.root.visible = false; this.creatureHidden = true; b.ghost = true;
    const pieces = []; E.particles.burst(center, 60, { shape: 'shard', color: pal, speed: 11, g: 14, drag: 0.6, life: 2.4, lifeMin: 2.3, size: 0.4, additive: false, update: (q, dt) => { if (q.age < 1.3) { q.vy -= 14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.y < 0.1) { q.y = 0.1; q.vy *= -0.4; q.vx *= 0.7; } q.r += q.vr * dt; } else { const k = Math.min(1, (q.age - 1.3) * 2.2); q.x += (b.x - q.x) * k * 0.25; q.y += (b.y - q.y) * k * 0.25; } } });
    this.tw.at(1.9, () => { c.root.visible = true; this.creatureHidden = false; b.ghost = false; c.kick(-14); E.flash(PAL[this.stage - 1][0], 0.4); this.audio.play('fuse'); this.addTrauma(40); this.addPts(60, b.x, b.y + 1, 'Il se reforme… presque pareil'); });
  }

  // ---------- Transformations persistantes ----------
  addTrauma(n) { if (n <= 0) return; if (this.mini) { this.pendingTrauma = (this.pendingTrauma || 0) + n; return; } this.s.trauma += n; this.dirty = true; this.ui.stageBar(stageProgress(this.s.trauma)); this.checkStage(); }
  checkStage() { const n = stageOf(this.s.trauma); if (n > this.stage && !this.transforming) this.transform(this.stage + 1); }
  transform(n) {
    const G = this, c = this.creature, b = this.cb, E = this.engine; this.transforming = true; c.shiver = 1.5; this.slowmo(0.35, 1.3); this.audio.play('stage', { n }); this.audio.duck(0.2, 0.3); this.haptic('strong');
    c.express({ eyeOpen: 1.4, pupil: 0.3, mouth: 1, brow: -1, tears: 1 }, 1.6); E.fx.chroma = 2; E.fx.wave = 1;
    this.tw.run(1.2, (k) => { E.fx.chroma = 2 * (1 - k); E.fx.wave = 1 - k; });
    this.tw.at(1.2, () => {
      this.stage = n; this.s.stage = n; c.setStage(n); this.world.setStage(n); b.r = c.radius(); audio.setLevel((n - 1) * 0.9); this.audio.duck(1, 2);
      E.flash(n >= 5 ? 0xff3da8 : 0xffffff, 0.7); E.shake(18); c.kick(-16); c.impact(b.x, b.y + b.r, 0.4, 0, -1, 30);
      E.particles.burst(new THREE.Vector3(b.x, b.y, 0.4), 70, { shape: n >= 4 ? 'shard' : 'sparkle', color: PAL[n - 1], speed: 9, g: 5, drag: 1, life: 1.6, size: 0.4, additive: n < 5 });
      E.particles.burst(new THREE.Vector3(b.x, b.y, 0.4), 1, { shape: 'ring', color: 0xffffff, speed: 0, life: 0.7, size: 2, grow: 4, alpha: 0.9 });
      if (n === 4) this.props.spawnParts(b, true);
      this.ui.stageBanner(STAGES[n - 1], STAGE_LINES[n]); this.addPts(BONUS[n - 1], b.x, b.y + 1.6, 'Nouvelle transformation'); this.discover(`stade${n}`, STAGES[n - 1].name, 0);
      this.sandbox.fear = 0.9; this.transforming = false; this.save(); this.tw.at(2.5, () => this.checkStage());
    });
  }
  discover(id, name, pts = 25) { const s = this.s; if (s.disc[id]) return; s.disc[id] = Date.now(); this.dirty = true; if (pts) { this.ui.discovery(name, pts); this.addPts(pts); this.audio.play('chime'); } }
  record(key, v, label) { const s = this.s; const old = s.rec[key] || 0; if (v <= old) return; s.rec[key] = v; this.dirty = true; if (old > 0 && this.time > this.recT) { this.recT = this.time + 4; this.ui.toast(label(v), 'star'); this.addPts(15); } }

  // ---------- Game feel ----------
  hitFX(x, y, nx, ny, s, o = {}) {
    const k = clamp((s - 3) / 24); const st = this.stage; const E = this.engine; const pos = new THREE.Vector3(x, y, 0.45); const pal = PAL[st - 1];
    if (k > 0.45 && !o.noStop) this.hitstop = Math.max(this.hitstop, 0.02 + k * 0.08);
    if (k > 0.88 && !o.noSlow && this.meta.settings.motion) this.slowmo(0.3, 0.3);
    E.shake((2 + k * 12) * (o.shake ?? 1)); if (k > 0.7) E.flash(0xffffff, 0.1 * k);
    const shape = st === 1 ? pick(['star', 'heart']) : st === 2 ? pick(['star', 'sparkle']) : st <= 3 ? 'sparkle' : st === 4 ? 'shard' : 'dot';
    E.particles.burst(pos, Math.round(5 + k * 22), { shape, color: pal, speed: 3 + k * 8, dir: [nx, ny, 0.4], spread: 0.9, g: 7, drag: 1.4, life: 0.6 + k * 0.6, size: 0.2 + k * 0.22, additive: st === 3 || st === 4 });
    E.particles.burst(pos, 1, { shape: 'ring', color: st >= 5 ? 0xff9fd8 : 0xffffff, speed: 0, life: 0.32, size: 0.5 + k * 1.4, grow: 2.6, alpha: 0.8 });
    if (st >= 5 && k > 0.2) E.particles.burst(pos, Math.round(4 + k * 10), { shape: 'dot', color: st === 5 ? [0x7a4aa8, 0xff3da8] : [0xc9a3b4, 0xe3c8cf], speed: 2 + k * 5, dir: [nx, ny, 0.3], spread: 1, g: 12, drag: 0.8, life: 1, size: 0.18, additive: false });
    if (k > 0.12 || o.word) this.ui.word(o.word || pick(WORD[st]) + (k > 0.6 ? ' !' : ''), E.toScreen(pos), k, WCOL[st - 1]);
    this.audio.play('thud', { k, st }); if (st >= 5 && k > 0.3) this.audio.play('squish', { k });
    this.haptic(k > 0.6 ? 'strong' : k > 0.25 ? 'soft' : 'tick');
  }
  slowmo(k, sec) { if (!this.meta.settings.motion) return; this.slow = { k, t: sec }; }
  trail(b, sp, colors) { if (Math.random() > 0.8) return; const st = this.stage; this.engine.particles.burst(new THREE.Vector3(b.x, b.y, 0.1), 1, { shape: 'dot', color: colors || PAL[st - 1], speed: 0.2, life: 0.35, size: b.r * 1.3 * clamp(sp / 30, 0.5, 1.1), alpha: 0.6, drag: 3, additive: true }); }

  // ---------- Mini-jeux ----------
  startMini(id) {
    if (!this.has(id) || this.mini) return; this.ui.closeSheets(); this.saveProps(); this.cb.held = false; this.sandbox.ptr = null;
    for (const p of this.props.list) if (p.kind === 'potion' && !p.used) this.s.potions[p.id] = (this.s.potions[p.id] || 0) + 1;
    this.props.clear(); this.engine.wantW = id === 'baseball' ? 6 : 5.2; this.engine.fit(); this.mini = new MINIS[id](this); this.s.plays[id] = (this.s.plays[id] || 0) + 1;
    this.ui.enterMini(id); this.ui.countdown(); this.audio.play('ready'); this.audio.duck(0.45, 0.5); this.ui.dot('games', false);
  }
  endMini(res) {
    const cfg = GAMES[res.id]; const s = this.s; const pts = Math.max(1, Math.round(res.score * cfg.toPts)); const old = s.rec[res.id] || 0; const rec = res.score > old; if (rec) s.rec[res.id] = res.score;
    this.pendingTrauma = (this.pendingTrauma || 0) + res.score * cfg.trauma; this.ui.endCard({ ...res, name: cfg.name, pts, rec, old }, () => this.exitMini(res.id), () => this.exitMini());
    this.tw.at(0.6, () => { s.pts += pts; s.earned += pts; this.ui.points(s.pts, true); this.audio.play(rec ? 'perfect' : 'coin'); const L = levelOf(s.earned); if (L > s.level) this.tw.at(1.4, () => this.levelUp(L)); this.ui.level(levelOf(s.earned), levelProgress(s.earned)); this.save(); });
  }
  exitMini(again) {
    if (!this.mini) return; this.mini.dispose(); this.mini = null; this.engine.wantW = 5.2; this.engine.fit(); this.sandbox.setup(); const b = this.cb; b.x = 0; b.y = this.sandbox.box.top - 1; b.vx = b.vy = 0; b.r = this.creature.radius(); b.ghost = false; this.creature.root.visible = true;
    this.restoreProps(); this.ui.exitMini(); this.audio.duck(1, 1);
    const tr = this.pendingTrauma || 0; this.pendingTrauma = 0; if (tr) this.tw.at(0.4, () => this.addTrauma(tr));
    if (again) this.tw.at(0.2, () => this.startMini(again));
  }

  // ---------- Sauvegarde ----------
  saveProps() { for (const p of this.props.list) if (p.d.static || p.kind === 'balle' || p.kind === 'cube') this.s.pos[p.id] = [Math.round((p.body ? p.body.x : p.x) * 100) / 100, Math.round((p.body ? Math.max(1, p.body.y) : p.y) * 100) / 100]; }
  save() { if (!this.mini) this.saveProps(); store.save(this.s); this.dirty = false; }
  reset() { store.wipe(); location.reload(); }

  // ---------- Boucle ----------
  update(rdt, t) {
    this.tw.update(rdt); let dt = rdt; if (this.hitstop > 0) { this.hitstop -= rdt; dt = 0; } else if (this.slow.t > 0) { this.slow.t -= rdt; dt *= this.slow.k; }
    this.time += dt; const b = this.cb, c = this.creature;
    // Potions actives
    if (!this.mini) { for (const k in this.fx) this.fx[k] = Math.max(0, this.fx[k] - dt); b.bounce = this.fx.rebond > 0 ? 0.93 : [0.55, 0.5, 0.45, 0.4, 0.22, 0.6][this.stage - 1]; b.grav = this.fx.plume > 0 ? -0.12 : 1; b.drag = this.fx.plume > 0 ? 0.8 : 0.05; c.sizeT = this.fx.geant > 0 ? 1.45 : 0.85; b.m = this.fx.geant > 0 ? 2.5 : 1; if (this.fx.rebond > 0 && Math.random() < dt * 10) this.trail(b, 20, [0x7fd8ff, 0xffffff]); }
    if (dt > 0) this.physics.step(Math.min(dt, 1 / 30));
    if (this.mini) this.mini.update(dt, this.time); else this.sandbox.update(dt, this.time);
    if (!this.mini || this.mini.id !== 'basket') b.r = c.radius();
    this.props.update(dt, this.time); c.update(dt, this.time, b); this.world.update(rdt, t);
    if (!this.creatureHidden) this.ui.updateBubble(this.engine.toScreen(c.headWorld()));
    this.saveT -= rdt; if (this.saveT <= 0) { this.saveT = 4; if (this.dirty) this.save(); }
  }
}
