// MIMO — cœur du jeu : quatre espaces (chambre, sport, atelier, usine), physique, Mimo, journées, économie,
// mini-jeux de sport, production de l'usine, sauvegarde automatique.
import { THREE } from './engine.js';
import { World } from './world.js';
import { Creature } from './creature.js';
import { Physics, Body } from './physics.js';
import { Props } from './props.js';
import { Sandbox } from './sandbox.js';
import { Days } from './days.js';
import { Sport, Atelier, Usine } from './rooms.js';
import { MINIS } from './minigames.js';
import { roomById, SHOP, byId, GAMES, gamePts, UPGRADES, FREE_CAP, factoryRate, moodOf, hourOf, levelOf } from './data.js';
import { audio } from './audio.js';
import { haptic as hap } from './haptics.js';
import * as store from './state.js';
import { Tweens, clamp, rand, fmt } from './util.js';

export class Game {
  constructor(engine, ui, meta) {
    this.engine = engine; this.ui = ui; this.meta = meta; this.audio = audio; this.tw = new Tweens(); this.time = 0; this.dirty = false; this.saveT = 0; this.recT = 0; this.facAcc = 0; this.tool = 'main';
    this.s = store.load() || store.fresh(); this.away = Date.now() - (this.s.lastSeen || Date.now());
    this.world = new World(engine); this.creature = new Creature(engine.scene); engine.scene.add(this.creature.shadowM);
    this.physics = new Physics(); this.props = new Props(this); this.sandbox = new Sandbox(this); this.days = new Days(this);
    const chambre = { id: 'chambre', ox: 0, def: roomById('chambre'), enter() {}, exit() {}, refresh() {}, update() {} };
    this.rooms = { chambre, sport: new Sport(this, roomById('sport')), atelier: new Atelier(this, roomById('atelier')), usine: new Usine(this, roomById('usine')) }; this.room = chambre;
    this.physics.onImpact = (...a) => (this.mini || this.sandbox).onImpact(...a);
    this.cb = this.physics.add(new Body({ x: 0, y: 1, r: 0.9, m: 1, bounce: 0.35, friction: 0.7, kind: 'creature' })); this.cb.r = this.creature.radius();
    this.hitstop = 0; this.slow = { k: 1, t: 0 }; this.mini = null;
    // Le cadre visible change (rotation, barre d'adresse) : on reconstruit la pièce. Un simple changement de résolution ne touche à rien.
    engine.onFit = () => { const b = engine.bounds; const key = `${b.l.toFixed(2)},${b.r.toFixed(2)},${b.top.toFixed(2)}`; if (this.mini || key === this.fitKey) return; this.fitKey = key; this.sandbox.setup(this.room.ox); this.room.refresh(); };
  }
  has(id) { return !!this.s.owned[id]; }
  haptic(k) { if (this.meta.settings.haptics) hap(k); }
  /** Niveau d'un équipement (1 à l'achat, puis ses améliorations). */
  lv(id) { return this.has(id) ? this.s.mlv[id] || 1 : 0; }
  roomOpen() { return true; }
  trust(d) { const s = this.s; s.trust = clamp(s.trust + d, 0, 100); this.dirty = true; }

  start() {
    this.enterRoom(roomById(this.s.room) ? this.s.room : 'chambre', true); const b = this.cb; const box = this.sandbox.box;
    if (!this.s.intro) { this.s.intro = true; this.sandbox.intro(); this.save(); }
    else if (!this.mimoAway && !this.spectator) { b.x = clamp((box.l + box.r) / 2 + 0.5, box.l + 1, box.r - 1); b.y = b.r + 0.02; b.vy = 3; this.sandbox.ai.state = 'wander'; this.tw.at(1.2, () => this.sandbox.say('hello', true)); }
    this.days.boot(this.away / 1000);
    if (this.s.migrated) { this.s.migrated = false; const r = this.s.legacy?.refund || 0; this.tw.at(2, () => this.ui.toast(`Bienvenue dans MIMO. Ta progression est gardée${r ? ` ; les objets retirés sont remboursés : +${fmt(r)} pièces` : ''}.`, 'star')); this.save(); }
    this.ui.refresh();
  }

  // ---------- Pièces ----------
  enterRoom(id, initial) {
    if (this.mini) return;
    const prev = this.room; if (!initial && prev.id === id) return; if (this.sandbox.ptr?.body) this.sandbox.ptr.body.held = false; this.sandbox.ptr = null; this.sandbox.dropFetch(); this.days.walkTo = null;
    prev.exit(); this.props.clear(); this.room = this.rooms[id]; this.s.room = id; const ox = this.room.ox; this.tool = 'main';
    this.engine.follow = ox ? { off: new THREE.Vector3(ox, 0, 0) } : null; this.world.room.visible = id === 'chambre'; this.days.cushion.visible = id === 'chambre';
    if (id === 'chambre') this.world.leaveIndoor(); else this.world.setIndoor(ox);
    this.sandbox.setup(ox); this.room.enter();
    if (id === 'chambre' && this.has('ballon')) this.props.spawnBall(clamp(ox + 1.4, this.sandbox.box.l + 0.6, this.sandbox.box.r - 0.6), 1.5);
    this.placeMimo(); if (!initial) { this.audio.play('door'); this.ui.say(null); this.ui.dream(null); }
    this.ui.setRoom(id); this.ui.layout(); this.dirty = true; if (!this.s.disc[`room_${id}`] && id !== 'chambre') this.discover(`room_${id}`, `Bienvenue : ${roomById(id).name}`, 10);
    if (!initial) this.roomHint(id);
  }
  /** Indications courtes, une seule fois, jamais obligatoires. */
  roomHint(id) {
    const s = this.s, own = SHOP.filter((i) => i.room === id && this.has(i.id)); if (id === 'chambre') return;
    if (!own.length) { this.ui.hint(`Rien d'installé ici pour l'instant. La boutique a ce qu'il faut.`, 'bag'); this.tw.at(4, () => this.ui.hint(null)); return; }
    const key = `room_${id}`; if (s.hints[key]) return; s.hints[key] = 1;
    const t = { sport: 'Touche un équipement pour lancer sa partie.', atelier: 'Attrape un membre du mannequin et tire.', usine: 'La ligne tourne seule. Touche la presse si elle se bloque.' }[id]; if (t) { this.ui.hint(t, 'hand'); this.tw.at(5, () => this.ui.hint(null)); }
  }
  /** Mimo se couche à 22 h ; avant, il te suit de pièce en pièce (et joue au sport le soir aussi). */
  placeMimo() {
    const b = this.cb, c = this.creature, box = this.sandbox.box; const h = hourOf(this.s.f); const night = h >= 22 || h < 6;
    this.mimoAway = night && this.room.id !== 'chambre'; c.root.visible = !this.mimoAway; c.shadowM.visible = !this.mimoAway; b.ghost = this.mimoAway; b.held = false; b.walk = 0;
    if (this.mimoAway) { b.x = -500; b.y = 2; b.grav = 0; return; } b.grav = 1;
    if (this.room.id === 'chambre' && this.days.asleep) { b.x = this.days.bedX; b.y = b.r; return; }
    this.spectator = this.room.id === 'atelier' || this.room.id === 'usine'; this.mimoZ = this.room.id === 'atelier' ? -4.3 : this.room.id === 'usine' ? -4.2 : 0;
    if (this.spectator) { b.ghost = true; b.grav = 0; b.vx = b.vy = 0; const per = this.room.perch.position; this.perchPos = [this.room.ox + per.x, per.y + 0.95]; b.x = this.perchPos[0]; b.y = this.perchPos[1]; b.angle = 0; c.sitT = 1; return; }
    c.sitT = 0; b.x = this.room.id === 'sport' ? clamp((box.l + box.r) / 2 + 0.7, box.l + 1, box.r - 1) : clamp(box.l + 1.2, box.l + 1, box.r - 1); b.y = b.r + 0.3; b.vx = 1; b.vy = 0; this.sandbox.ai.state = 'wander'; this.sandbox.ai.t = 0;
  }
  /** À l'atelier et à l'usine, Mimo regarde depuis le fond, assis : les outils et les machines ne le touchent jamais. */
  spectate(dt) { const b = this.cb, c = this.creature; const per = this.room.perch.position; b.x = this.room.ox + per.x; b.y = per.y + 0.95; b.vx = b.vy = 0; b.angle = 0; b.held = false; c.sitT = 1; const tgt = this.room.id === 'atelier' ? this.rooms.atelier.dx + this.room.ox : this.rooms.usine.apX + this.room.ox; c.lookAt.set(clamp((tgt - b.x) / 3, -1, 1), 0.1); const mood = moodOf(this.s.trust).id; c.droopT = { joueur: 0, calme: 0.15, prudent: 0.5, craintif: 0.9 }[mood]; Object.assign(c.target, { happy: mood === 'joueur' ? 1 : 0, smile: mood === 'craintif' ? -0.2 : 0.8, eyeOpen: 1.05, blush: 0.6 }); }
  onNightfall() {}
  onBedtime() { if (this.room.id !== 'chambre' && !this.mini) { this.placeMimo(); this.ui.toast('22 h : Mimo est parti se coucher dans sa chambre.', 'moon'); } }

  // ---------- Économie (une monnaie : les pièces) ----------
  addPts(n, x, y, label, bonus = false) {
    if (n <= 0) return; const s = this.s; if (!bonus) { const left = Math.max(0, FREE_CAP - s.free); const full = Math.min(n, left); const k = full + Math.round((n - full) * 0.15); s.free += n; n = k; if (n <= 0) return; }
    s.pts += n; s.earned += n; this.dirty = true; if (x !== undefined) this.ui.pop(`+${fmt(n)}`, this.engine.toScreen(new THREE.Vector3(x, y, 0.3)), label); this.ui.points(s.pts, true); this.checkLevel();
  }
  /** Le niveau monte avec tout ce qu'on gagne. Petit cadeau à chaque niveau, sans condition. */
  checkLevel() {
    const s = this.s; const n = levelOf(s.earned); this.ui.level(); if (n <= (s.lvl || 1)) return; const gift = 10 * n; s.lvl = n; s.pts += gift; this.ui.points(s.pts, true);
    this.tw.at(0.4, () => { this.ui.banner(`Niveau ${n}`, `Cadeau : +${gift} pièces`, 'level'); this.audio.play('levelup'); this.haptic('strong'); }); this.ui.level(); this.ui.refresh();
  }
  /** Une indication pour la boutique, une seule fois, quand on peut s'offrir quelque chose. */
  nudgeShop() { const s = this.s; if (s.hints.shop || s.disc.shopSeen || this.mini || this.ui.blocking()) return; if (!this.affordable().length) return; s.hints.shop = 1; this.ui.dot('shop', true); this.ui.hint(Object.keys(s.owned).length ? 'Tu peux t\'offrir un nouvel équipement.' : 'Tu as de quoi t\'offrir un premier équipement : jette un œil à la boutique.', 'bag'); this.tw.at(6, () => this.ui.hint(null)); }
  affordable() { return SHOP.filter((i) => !this.has(i.id) && this.s.pts >= i.price); }
  buy(id) {
    const it = byId(id), s = this.s; if (!it || this.has(id) || s.pts < it.price) { this.audio.play('deny'); return false; }
    s.pts -= it.price; s.owned[id] = true; s.mlv[id] = s.mlv[id] || 1; if (id === 'mannequin') s.dummy = { parts: null, built: 1, fallen: false };
    this.ui.points(s.pts); this.audio.play('buy'); this.haptic('soft'); this.ui.toast(`${it.name} installé · ${roomById(it.room).name}`, it.icon); this.discover(`buy_${id}`, `Nouveau : ${it.name}`, 0);
    if (this.room.id === it.room) { this.room.refresh(); this.roomHint(it.room); } else this.tw.at(0.4, () => this.enterRoom(it.room)); if (id === 'ballon') this.tw.at(0.6, () => { if (this.room.id === 'chambre' && !this.props.list.some((p) => p.kind === 'ballon')) this.props.spawnBall(this.cb.x + 1.2, 2); if (!s.hints.ballon) { s.hints.ballon = 1; this.ui.hint('Lance le ballon : Mimo va le chercher.', 'ball'); this.tw.at(5, () => this.ui.hint(null)); } });
    this.save(); return true;
  }
  upgrade(id) { const lv = this.lv(id); const u = UPGRADES[id]?.[lv - 1]; if (!u || this.s.pts < u.price || !lv) { this.audio.play('deny'); return false; } this.s.pts -= u.price; this.s.mlv[id] = lv + 1; this.ui.points(this.s.pts); this.audio.play('unlock'); this.haptic('soft'); this.ui.toast(`${u.name} : ${u.desc}`, byId(id).icon); if (this.room.id === byId(id).room) this.room.refresh(); this.discover(`up_${id}${lv + 1}`, u.name, 0); this.save(); return true; }
  newDummy() { const s = this.s, a = this.rooms.atelier; const cost = a.intact() ? 0 : 30; if (s.pts < cost) { this.audio.play('deny'); return; } s.pts -= cost; this.ui.points(s.pts); a.rebuild(); this.ui.toast(cost ? 'Mannequin neuf (−30)' : 'Mannequin remis en place', 'dummy'); this.save(); }
  setTool(t) { this.tool = t; this.audio.play('click'); this.ui.refresh(); }

  // ---------- Découvertes et records ----------
  discover(id, name, pts = 15) { const s = this.s; if (s.disc[id]) return; s.disc[id] = Date.now(); this.dirty = true; if (pts) { this.ui.discovery(name, pts); this.addPts(pts, undefined, undefined, null, true); this.audio.play('chime'); this.tw.at(2.5, () => this.nudgeShop()); } }
  record(key, v, label) { const s = this.s; const old = s.rec[key] || 0; if (v <= old) return; s.rec[key] = v; this.dirty = true; if (old > 0 && this.time > this.recT) { this.recT = this.time + 25; this.ui.toast(label(v), 'star'); } }

  // ---------- Effets : sobres et lisibles ----------
  hitFX(x, y, nx, ny, s, o = {}) {
    const k = clamp((s - 3) / 24); const E = this.engine; const pos = new THREE.Vector3(x, y, 0.45);
    if (k > 0.6 && !o.noStop) this.hitstop = Math.max(this.hitstop, 0.02 + k * 0.05);
    E.shake((1 + k * 6) * (o.shake ?? 1));
    E.particles.burst(pos, Math.round(2 + k * 6), { shape: 'dot', color: o.dust ? [0xe8d8c0, 0xd8c8a8] : [0xffffff, 0xffe0f0], speed: 2 + k * 4, dir: [nx, ny, 0.3], spread: 0.9, g: 9, drag: 1.5, life: 0.45, size: 0.1 + k * 0.08, additive: false });
    if (o.word) this.ui.word(o.word, E.toScreen(pos), k, '#ff6fae');
    if (!o.dust) this.audio.play('thump', { k }); this.haptic(k > 0.6 ? 'strong' : k > 0.25 ? 'soft' : 'tick');
  }
  slowmo(k, sec) { if (!this.meta.settings.motion) return; this.slow = { k, t: sec }; }
  trail() {}

  // ---------- Mini-jeux (salle de sport) ----------
  startMini(id) {
    if (this.mini || !GAMES[id] || !this.has(GAMES[id].need)) return false; if (this.days.asleep || hourOf(this.s.f) >= 22 || hourOf(this.s.f) < 6) { this.ui.toast('Mimo dort. Touche la lune pour passer au matin.', 'moon'); this.audio.play('deny'); return false; }
    try {
      this.ui.closeSheets(); if (this.room.id !== 'sport') this.enterRoom('sport'); this.sandbox.ptr = null; this.cb.held = false; this.days.walkTo = null;
      if (id === 'baseball') { this.engine.wantW = 6; this.engine.fit(); }
      this.mini = new MINIS[id](this); this.s.plays[id] = (this.s.plays[id] || 0) + 1; this.ui.enterMini(id); this.ui.countdown(); this.audio.play('ready');
    } catch (e) { console.error(e); this.mini = null; this.resetScene(); return false; }
    return true;
  }
  endMini(res) {
    const s = this.s; const pts = Math.max(1, gamePts(res.id, res.score)); const old = s.rec[res.id] || 0; const rec = res.score > old; if (rec) s.rec[res.id] = res.score; this.days.note('mini', { id: res.id, score: res.score });
    this.trust(+1.5); this.ui.endCard({ ...res, name: GAMES[res.id].name, pts, rec, old }, () => this.exitMini(res.id), () => this.exitMini());
    this.tw.at(0.6, () => { this.addPts(pts, undefined, undefined, null, true); this.audio.play(rec ? 'perfect' : 'coin'); this.save(); });
  }
  exitMini(again) { if (this.mini) { try { this.mini.dispose(); } catch (e) { console.error(e); } } this.mini = null; this.resetScene(); this.ui.exitMini(); if (again) this.tw.at(0.25, () => this.startMini(again)); }
  resetScene() {
    const E = this.engine, P = this.physics; E.punch = 0; E.wantW = 5.2; E.scene.fog.near = 30; E.scene.fog.far = 60; P.g = -22; P.clearSegs('bb'); P.clearSegs('bk'); P.clearJoints('boxe');
    for (const o of [...P.bodies]) if (o !== this.cb && !this.props.list.some((p) => p.body === o)) P.remove(o);
    const c = this.creature, cb = this.cb; c.size = c.sizeT = 0.85; c.roll.rotation.set(0, 0, 0); c.root.rotation.set(0, 0, 0); Object.assign(cb, { r: c.radius(), m: 1, bounce: 0.35, friction: 0.7, drag: 0.08, held: false, walk: 0, angle: 0, av: 0 });
    this.cb.ghost = false; this.cb.maxV = 40; this.cb.grav = 1; this.creature.root.visible = true; this.spectator = false; this.mimoZ = 0; const id = this.room.id; this.room = this.rooms.chambre; E.fit(); this.enterRoom(id, true);
  }

  // ---------- Usine : production quand on n'y est pas ----------
  factoryTick(dt) {
    const s = this.s; if (!s.owned.convoyeur || this.room.id === 'usine') return; const r = factoryRate(s); this.facAcc += (r.perMin / 60) * dt * r.value * (1 - r.loss);
    if (this.facAcc >= 5) { const n = Math.floor(this.facAcc); this.facAcc -= n; s.pts += n; s.earned += n; s.factory.earned += n; s.factory.shipped += Math.max(1, Math.round(n / r.value)); this.ui.points(s.pts); this.dirty = true; }
  }

  // ---------- Sauvegarde et garde-fous ----------
  save() { store.save(this.s); this.dirty = false; }
  reset() { store.wipe(); location.reload(); }
  guard() {
    const box = this.sandbox.box, b = this.cb;
    for (const o of this.physics.bodies) { if (o.ghost || o.fixed) continue; if (o.x < box.l + o.r * 0.5) { o.x = box.l + o.r; o.vx = Math.abs(o.vx) * 0.4; } if (o.x > box.r - o.r * 0.5) { o.x = box.r - o.r; o.vx = -Math.abs(o.vx) * 0.4; } if (o.y < o.r * 0.5) { o.y = o.r; o.vy = Math.abs(o.vy) * 0.3; } if (o.y > box.top + 1.5) { o.y = box.top - o.r; o.vy = -2; } }
    if (!this.mimoAway && (b.reset || !Number.isFinite(b.x + b.y) || b.x < box.l - 3 || b.x > box.r + 3 || b.y < -2)) { b.reset = false; b.x = (box.l + box.r) / 2; b.y = box.top - 1; b.vx = b.vy = 0; b.held = false; this.creature.root.visible = true; this.audio.play('pop'); }
  }
  update(rdt, t) {
    this.tw.update(rdt); let dt = rdt; if (this.hitstop > 0) { this.hitstop -= rdt; dt = 0; } else if (this.slow.t > 0) { this.slow.t -= rdt; dt *= this.slow.k; }
    this.time += dt; const b = this.cb, c = this.creature;
    if (!this.mini) this.days.update(rdt);
    if (dt > 0) this.physics.step(Math.min(dt, 1 / 30));
    try { if (this.mini) this.mini.update(dt, this.time); else { if (this.spectator && !this.mimoAway) { this.sandbox.now = this.time; this.spectate(dt); } else if (!this.mimoAway) this.sandbox.update(dt, this.time); this.room.update(dt, this.time); this.guard(); } }
    catch (e) { console.error(e); if (this.mini) this.exitMini(); }
    this.props.update(dt); if (!this.mimoAway) c.update(dt, this.time, b, this.mini ? this.mini.mimoZ || 0 : this.mimoZ || 0); this.world.update(rdt, t); this.factoryTick(rdt);
    if (!this.mimoAway) this.ui.updateBubble(this.engine.toScreen(c.headWorld()));
    this.saveT -= rdt; if (this.saveT <= 0) { this.saveT = 4; if (this.dirty) this.save(); }
  }
}
