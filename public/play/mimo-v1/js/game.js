// MIMO V1 — cœur du jeu : la chambre, Mimo (un seul, toujours), les machines, les objets détachés, les points,
// le niveau, la journée, la sauvegarde automatique et la production hors ligne.
import { THREE, ROOM } from './engine.js';
import { Physics, Body } from './physics.js';
import { Room } from './room.js';
import { Mimo, PARTS } from './mimo.js';
import { MACHINES } from './machines.js';
import { SHOP, byId, UPGRADES, START_PTS, levelOf, DAY_LEN, NIGHT_F, hourOf, isNight, stageOf, recRate, OFFLINE_CAP_H, phaseOf, GAMES, gamePts, HOW } from './data.js';
import { MINIS } from './minis.js';
import { line } from './story.js';
import { audio } from './audio.js';
import { haptic as hap } from './haptics.js';
import { Tweens, clamp, damp, rand, pick, chance, lerp, fmt, TAU } from './util.js';

const KEY = 'mimov1.save';
export function freshState() {
  return { v: 1, pts: START_PTS, earned: 0, lvl: 1, day: 1, f: 0.08, owned: {}, lv: {}, belt: 1, stock: 0, basket: [], loose: [], disc: {}, hints: {},
    mimo: { wear: 0, flat: 0, squeeze: 0, dents: [], parts: {}, foam: 1, recycled: false, patches: 0, gen: 1, blood: 0 }, stains: [], mem: { throws: 0, pets: 0, sleeps: 0, reforms: 0 }, rec: {}, plays: {}, started: Date.now(), lastSeen: Date.now() };
}
export function loadState() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 1) { const b = freshState(); for (const k in b) if (s[k] === undefined) s[k] = b[k]; s.mimo = { ...b.mimo, ...s.mimo }; s.mem = { ...b.mem, ...s.mem }; s.rec = s.rec || {}; s.plays = s.plays || {}; return s; } } catch { /* stockage indisponible */ } return null; }

export class Game {
  constructor(E, ui, meta, init) {
    this.E = E; this.ui = ui; this.meta = meta; this.audio = audio; this.tw = new Tweens(); this.time = 0; this.dirty = false; this.saveT = 3; this.loose = []; this.ptr = null; this.panT = -9; this.hitstop = 0;
    this.s = init || loadState() || freshState(); this.away = Date.now() - (this.s.lastSeen || Date.now());
    this.P = new Physics(); this.room = new Room(E); this.mimo = new Mimo(E.scene); this.mimo.setState(this.s.mimo);
    const ph = this.mimo.phys(); this.mb = this.P.add(new Body({ kind: 'mimo', x: -3.3, y: ph.r + 0.05, r: ph.r, m: ph.m, bounce: ph.bounce, roll: ph.roll, friction: 0.8 }));
    this.machines = SHOP.map((d) => new MACHINES[d.id](this, d)); this.mach = Object.fromEntries(this.machines.map((m) => [m.id, m]));
    this.P.onImpact = (...a) => this.onImpact(...a); this.ai = { state: 'idle', t: 1, goal: -3.3, busy: null, sleep: false, look: 0 };
    E.onFit = () => { this.room.setCeiling(Math.min(E.view.top - 0.15, 9.5)); this.room.colliders(this.P); for (const m of this.machines) m.refresh(); };
    for (const l of this.s.loose) this.spawnLoose(l.kind, l.id, l.x, l.y, 0, 0);
    // Le sang : gouttes qui tombent, taches qui restent au sol (sauvegardées)
    this.mimo.gore = this.gore; E.debris.onSplat = (x, z, sz) => { if (!this.gore) return; this.room.addStain(x, z, sz); const st = this.s.stains; st.push([Math.round(x * 100) / 100, Math.round(z * 100) / 100, Math.round(sz * 100) / 100]); if (st.length > 90) st.shift(); this.dirty = true; };
    if (this.gore) for (const [x, z, sz] of this.s.stains || []) this.room.addStain(x, z, sz);
  }
  get gore() { return this.meta.settings.gore !== false; }
  setGore(on) { this.meta.settings.gore = on; this.mimo.gore = on; this.mimo.stKey = ''; this.mimo.setState(this.s.mimo); for (const m of this.machines) m.applyGore(); this.room.clearStains(); if (on) for (const [x, z, sz] of this.s.stains || []) this.room.addStain(x, z, sz); }
  /** Du sang gicle de Mimo : gouttes, son mouillé, vibration ; son tissu se tache. */
  bleed(x, y, z, n, o = {}) { if (!this.gore) return; this.E.debris.burst(x, y, z, n, { kind: 'blood', colors: ['#d10f2e', '#a3001b', '#ff2440', '#7a0010'], speed: o.speed ?? 4, up: o.up ?? 2, vx: o.vx || 0, size: o.size ?? 1.1, life: 3 }); audio.play('splat', { k: Math.min(1, n / 12) }); this.haptic(n > 8 ? 'strong' : 'soft'); this.s.mimo.blood = clamp((this.s.mimo.blood || 0) + n * 0.006); this.bloodDirty = true; }
  /** Une machine attrape Mimo : terreur, cris, la chambre passe au rouge. */
  terror() { const m = this.mimo; m.express({ happy: 0, eyeOpen: 1.45, pupil: 0.4, tears: 1, mouth: 1, brow: -1, sweat: 1, smile: -0.6 }, 2.5); m.shiver = 1; audio.voice('scream'); audio.play('drone', { dur: 2.2 }); this.haptic('strong'); this.say(line('beg', this), 1.6); this.s.mem.pain = (this.s.mem.pain || 0) + 1; }
  afterPain() { const m = this.mimo; m.shiver = 0.5; this.tw.at(2.5, () => (m.shiver = 0)); audio.voice('sob'); if (this.bloodDirty) { this.bloodDirty = false; this.mimo.setState(this.s.mimo); } }
  get beltY() { return this.s.owned.convoyeur ? 0.16 : 0; }
  haptic(k) { if (this.meta.settings.haptics) hap(k); }
  has(id) { return !!this.s.owned[id]; }
  mimoFree() { return !this.mb.held && !this.mb.locked; }

  start() {
    const s = this.s; this.room.setTime(s.f); this.room.setDays(s.day - 1); this.applyBody(); if (isNight(s.f)) this.goToBed(true); this.phase = phaseOf(s.f, this.ai.sleep).id;
    if (!s.disc.hello) { s.disc.hello = 1; this.intro(); } else this.tw.at(1, () => this.say(line('hello', this), 2.2));
    this.tw.at(35, () => { if (!Object.keys(s.plays).length && !this.mini) { this.ui.nudge('play'); this.hint('Touche Mini-jeux : joue avec la mascotte de Mimo et gagne des points.', 'play'); } });
    if (this.away > 60000) this.awaySummary(this.away / 1000); this.E.camTX = this.mb.x; this.E.camX = this.E.clampX(this.mb.x); this.ui.refresh();
  }
  intro() { const b = this.mb, m = this.mimo; b.x = -3.3; b.y = 4; b.vy = -1; m.express({ eyeOpen: 1.3, mouth: 0.6 }, 1.2); this.tw.at(1.3, () => { m.express({ happy: 1, smile: 1.5, mouth: 0.7, blush: 1.2 }, 1.6); m.wave = 1.6; audio.voice('happy'); this.say('Bonjour ! Je m\'appelle Mimo. On joue ?', 2.6); });
    this.tw.at(4.5, () => { if (!this.s.disc.vol) this.hint('Attrape Mimo du doigt, soulève-le et lance-le doucement.', 'hand'); }); }

  // ---------- Économie ----------
  addPts(n, pos, label) {
    n = Math.round(n); if (n <= 0) return; const s = this.s; s.pts += n; s.earned += n; this.dirty = true; if (pos) this.ui.pop(`+${fmt(n)}`, this.E.toScreen(pos), label); this.ui.points(true);
    const lv = levelOf(s.earned); if (lv > s.lvl) { const gift = lv * 10; s.lvl = lv; s.pts += gift; this.tw.at(0.5, () => { this.ui.banner(`Niveau ${lv}`, `Cadeau : +${gift} points`); audio.play('levelup'); this.haptic('strong'); this.ui.points(true); }); }
    this.ui.level(); if (!s.hints.shop && !Object.keys(s.owned).length && s.disc.vol && s.pts >= SHOP[0].price) { s.hints.shop = 1; this.tw.at(1.5, () => { this.hint('Tu peux t\'offrir une première machine : touche la boutique.', 'bag'); this.ui.nudge('shop'); }); }
  }
  discover(id, name, pts = 10) { const s = this.s; if (s.disc[id]) return; s.disc[id] = Date.now(); this.dirty = true; this.ui.toast(`<small>Découverte</small> ${name}${pts ? ` <b>+${pts}</b>` : ''}`, 'sparkle'); if (pts) this.addPts(pts, null); audio.play('chime'); }
  /** Mode d'emploi d'une machine, une fois toutes les 8 s au plus. */
  machineHelp(id) { if (this.time < (this.helpT || 0)) return; this.helpT = this.time + 8; this.hint(HOW[id], 'hand'); }
  /** Toucher une machine : si Mimo est dedans elle démarre, sinon on rappelle comment s'en servir. */
  tapMachine(x, y) {
    for (const m of this.machines) { if (!m.owned || m.id === 'convoyeur' || !m.btn) continue; const z = m.zone(); if (!z) continue; if (Math.abs(x - z.x) > 0.95 || y < 0.35 || y > 3.6) continue;
      if (m.busy) return true; m.press(); return true; }
    return false;
  }
  /** Repères lumineux des zones de dépôt, visibles seulement quand on tient Mimo. */
  zonesTick(dt) {
    const show = this.ptr?.body === this.mb; if (!this.zoneM) { this.zoneM = new Map(); }
    for (const m of this.machines) { const z = m.owned ? m.zone() : null; let r = this.zoneM.get(m.id);
      if (!z) { if (r) r.visible = false; continue; }
      if (!r) { r = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 8, 40), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0, depthTest: false })); r.rotation.x = Math.PI / 2; r.renderOrder = 5; r.scale.z = 1; this.E.scene.add(r); this.zoneM.set(m.id, r); }
      r.position.set(z.x, z.y, 0.15); const near = show && Math.abs(this.mb.x - z.x) < 0.6; const a = show ? (near ? 0.95 : 0.55 + Math.sin(this.time * 5) * 0.2) : 0; r.material.opacity = damp(r.material.opacity, a, 10, dt); r.visible = r.material.opacity > 0.02; r.material.color.set(near ? '#7dffa0' : '#ffe27a'); r.scale.setScalar(near ? 1.15 : 1);
    }
  }
  hint(text, icon) { this.ui.hint(text, icon); this.tw.at(6, () => this.ui.hint(null, null, text)); }
  affordable() { return SHOP.filter((i) => !this.has(i.id) && this.s.pts >= i.price); }
  buy(id) {
    const it = byId(id), s = this.s; if (!it || this.has(id) || s.pts < it.price) { audio.play('deny'); return false; } s.pts -= it.price; s.owned[id] = true; s.lv[id] = 1; this.mach[id].refresh(); this.ui.points(); audio.play('buy'); this.haptic('soft');
    this.E.camTX = it.id === 'convoyeur' ? 2.6 : it.x; this.panT = this.time + 3; this.tw.at(0.6, () => { this.mach[id].wiggle = 0.6; audio.play('build'); this.E.debris.burst(it.x, 1.5, 0.4, 8, { colors: ['#ffffff', '#ffd36b', '#ff9fc8'], speed: 3, up: 2 }); });
    const h = HOW[id];
    this.tw.at(1.2, () => this.hint(h, 'hand')); this.tw.at(1.5, () => this.say(line('newMachine', this), 2)); this.save(); return true;
  }
  upgrade(id) { const lv = this.s.lv[id] || 1; const u = UPGRADES[id]?.[lv - 1]; if (!u || !this.has(id) || this.s.pts < u.price) { audio.play('deny'); return false; } this.s.pts -= u.price; this.s.lv[id] = lv + 1; this.mach[id].refresh(); this.ui.points(); audio.play('unlock'); this.haptic('soft'); this.ui.toast(`${u.name} : ${u.desc}`, 'up'); this.save(); return true; }

  // ---------- Matériaux de Mimo (état persistant) ----------
  /** ch : { wear, flat, squeeze, dent:[x,y,z,a], parts:{}, foam, patch, reform } */
  wearMimo(ch) {
    const m = this.s.mimo, before = stageOf(m).id;
    if (ch.reform) { Object.assign(m, { wear: 0, flat: 0, squeeze: 0, dents: [], parts: {}, foam: 1, recycled: true, patches: 0, blood: 0 }); m.gen = (m.gen || 1) + 1; this.s.mem.reforms++; this.s.basket = []; }
    if (ch.wear) m.wear = clamp(m.wear + ch.wear); if (ch.flat) m.flat = clamp(m.flat + ch.flat * (m.recycled ? 0.7 : 1), 0, 0.8); if (ch.squeeze) m.squeeze = clamp(m.squeeze + ch.squeeze * (m.recycled ? 0.7 : 1), 0, 0.8);
    if (ch.dent) { m.dents = [...m.dents, ch.dent].slice(-6); } if (ch.parts) m.parts = { ...m.parts, ...ch.parts }; if (ch.foam) m.foam = clamp(m.foam + ch.foam); if (ch.patch) m.patches = Math.min(8, m.patches + 1);
    this.mimo.setState(m); this.applyBody(); this.dirty = true; const after = stageOf(m); if (after.id !== before) this.tw.at(1.8, () => { this.ui.toast(`<small>Mimo</small> ${after.name}`, 'heart'); this.say(line('stage_' + after.id, this), 2.6); });
  }
  applyBody() { const ph = this.mimo.phys(), b = this.mb; const dy = ph.r - b.r; Object.assign(b, { r: ph.r, m: ph.m, bounce: ph.bounce, roll: ph.roll }); if (!b.locked) b.y += Math.max(0, dy); this.walkK = ph.walk; }

  // ---------- Objets détachés : pièces de Mimo, morceaux de mousse, bouts de tissu ----------
  spawnLoose(kind, id, x, y, vx, vy) {
    let mesh, r; if (kind === 'part') { mesh = this.mimo.partClone(id); r = id === 'key' ? 0.16 : 0.2; }
    else if (id === 'cloth') { mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.24), new THREE.MeshStandardMaterial({ map: this.mimo.fabric.map, roughness: 0.95 })); r = 0.14; }
    else { mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), this.mimo.foamM); r = 0.16; }
    mesh.traverse((o) => { if (o.isMesh) o.castShadow = true; }); this.E.scene.add(mesh);
    const body = this.P.add(new Body({ kind: 'loose', x: clamp(x, ROOM.L + 0.3, ROOM.R - 0.3), y: Math.max(r, y), vx, vy, r, m: 0.15, bounce: 0.35, friction: 0.9, roll: 0.6, av: rand(-6, 6) }));
    const o = { kind, id, body, mesh }; body.loose = o; this.loose.push(o); this.dirty = true; return o;
  }
  spawnPart(id, x, y, vx, vy) { return this.spawnLoose('part', id, x, y, vx, vy); }
  spawnChunk(kind, x, y, vx, vy) { if (this.loose.length > 24) { const old = this.loose.find((o) => o.kind === 'chunk'); if (old) this.removeLoose(old); } return this.spawnLoose('chunk', kind, x, y, vx, vy); }
  removeLoose(o) { this.P.remove(o.body); this.E.scene.remove(o.mesh); this.loose = this.loose.filter((x) => x !== o); this.dirty = true; }

  // ---------- Paroles (une bulle à la fois) ----------
  say(text, sec = 2) { if (!text) return; this.ui.say(text, sec); this.sayT = this.time + sec + 2; }

  // ---------- Gestes : attraper, lancer, tapoter, appuyer sur un bouton, glisser la vue ----------
  down(sx, sy) {
    if (this.mini) { this.mini.down(sx, sy); return; }
    const E = this.E, w = E.toWorld(sx, sy); this.ptr = { sx, sy, x: w.x, y: w.y, t0: this.time, path: [[w.x, w.y, this.time]], moved: 0, body: null, pan: false, cx0: E.camTX };
    for (const m of this.machines) { if (!m.owned || !m.btn) continue; const p = E.toScreen(m.btnWorld()); if (Math.hypot(p.x - sx, p.y - sy) < 34) { this.ptr.btn = m; return; } }
    const b = this.P.pick(w.x, w.y, 0.45, (o) => !o.locked && (o.kind === 'mimo' || o.kind === 'loose'));
    if (b) { this.ptr.body = b; this.ptr.off = [b.x - w.x, b.y - w.y]; b.held = true; b.tx = b.x; b.ty = b.y; b.holdK = b === this.mb ? 22 : 26; this.haptic('tick');
      if (b === this.mb) { const m = this.mimo; if (this.ai.sleep) { this.wake(); } m.kick(-6); audio.play('touch'); this.heldT = 0; m.express(this.s.mimo.foam < 1 ? { happy: 1, smile: 1.2, eyeOpen: 1.2 } : { happy: 1, smile: 1.3, mouth: 0.4 }, 0.8); if (chance(0.35)) this.say(line('held', this), 1.4); }
      return; }
    this.ptr.pan = true;
  }
  move(sx, sy) {
    if (this.mini) { this.mini.move(sx, sy); return; }
    const p = this.ptr; if (!p) return; const E = this.E, w = E.toWorld(sx, sy); p.moved += Math.hypot(sx - p.sx, sy - p.sy) > 0 ? Math.hypot(w.x - p.x, w.y - p.y) : 0; p.x = w.x; p.y = w.y; p.lsx = sx; p.path.push([w.x, w.y, this.time]); while (p.path.length > 2 && this.time - p.path[0][2] > 0.09) p.path.shift();
    if (p.body) { p.body.tx = w.x + p.off[0] * 0.5; p.body.ty = clamp(w.y + p.off[1] * 0.5, p.body.r * 0.6, this.room.ceilY - p.body.r - 0.3); }
    else if (p.pan) { const dx = (sx - p.sx) / E.w * E.view.w; E.camTX = E.clampX(p.cx0 - dx); this.panT = this.time + 4; }
  }
  up(sx, sy) {
    if (this.mini) { this.mini.up(sx, sy); return; }
    const p = this.ptr; this.ptr = null; if (!p) return; const dur = this.time - p.t0;
    if (p.btn) { p.btn.press(); return; }
    if (p.body) { const b = p.body; b.held = false; const a = p.path[0], z = p.path[p.path.length - 1]; const dt = Math.max(0.016, z[2] - a[2]); let vx = (z[0] - a[0]) / dt, vy = (z[1] - a[1]) / dt; const sp = Math.hypot(vx, vy); if (sp > 16) { vx *= 16 / sp; vy *= 16 / sp; }
      if (dur < 0.25 && p.moved < 0.25) { if (b === this.mb) this.poke(p); else { b.vy += 3; b.av += rand(-8, 8); audio.play('pop'); } return; }
      b.vx = lerp(b.vx, vx, 0.6); b.vy = lerp(b.vy, vy, 0.6); b.av = -b.vx * 1.2; if (b === this.mb) { if (Math.hypot(b.vx, b.vy) > 6) this.thrown(); else { this.mimo.kick(5); } } else if (Math.hypot(b.vx, b.vy) > 5) audio.play('whoosh'); return; }
    if (p.pan && p.moved < 0.2 && dur < 0.3) { if (!this.tapMachine(p.x, p.y)) this.tapFloor(p.x, p.y); }
  }
  poke(p) { const b = this.mb, m = this.mimo; if (this.ai.sleep) { this.wake(); return; } b.vy += 3.5; m.kick(-9); m.impact(p.x, p.y, 0.5, b.x - p.x, b.y - p.y, 5); m.express({ happy: 1, smile: 1.6, mouth: 0.6, blush: 1.2 }, 0.9); audio.voice('giggle'); this.haptic('soft'); this.s.mem.pets++; this.petN = (this.petN || 0) + 1; if (this.petN <= 12) this.addPts(1, new THREE.Vector3(b.x, b.y + 1.1, 0.4)); if (this.s.mem.pets === 5) this.discover('caresse', 'Mimo adore les chatouilles', 10); if (chance(0.3)) this.say(line('poke', this), 1.4); }
  thrown() { const m = this.mimo; this.flying = true; this.airT = 0; this.s.mem.throws++; m.express({ happy: 1, smile: 1.6, mouth: 1, blush: 1 }, 1.2); audio.voice('wee'); audio.play('whoosh'); if (chance(0.4)) this.say(line('thrown', this), 1.2); this.discover('vol', 'Premier vol', 15); this.ui.hint(null); }
  tapFloor(x, y) {
    const night = isNight(this.s.f) || hourOf(this.s.f) < 7; if (night && this.ai.sleep && x < -4.9 && y < 2.2) { this.skipNight(); return; }
    if (!this.mimoFree() || this.ai.sleep) return; this.ai.state = 'go'; this.ai.goal = clamp(x, ROOM.L + 0.9, ROOM.R - 0.9); this.ai.t = 6; this.mimo.express({ eyeOpen: 1.15, happy: 0, smile: 0.9 }, 0.6); audio.play('tap');
    this.E.debris.burst(x, 0.05, 0, 3, { colors: ['#ffffff'], speed: 0.8, up: 0.5, size: 0.5, life: 0.4 });
  }
  onImpact(a, c, s, px, py, nx, ny, seg) {
    const b = this.mb; if (a !== b && c !== b) { if (s > 3) audio.play('soft', { k: Math.min(1, s / 10) }); return; }
    const sg = a === b ? 1 : -1; this.mimo.impact(px, py, 0.4, -nx * sg, -ny * sg, s); if (s > 2.5) audio.play('squish', { k: clamp(s / 14) });
    if (s > 6 && this.flying) { this.E.shake(Math.min(4, s * 0.3)); this.haptic(s > 11 ? 'strong' : 'soft'); this.E.debris.burst(px, py, 0.3, Math.round(clamp((s - 6) / 3, 1, 5)), { colors: ['#fff3c4', '#ffeab0'], speed: 2, up: 1, size: 0.7 });
      const n = Math.min(6, Math.round((s - 5) * 0.45)); if (n > 0) this.addPts(n, new THREE.Vector3(px, py + 0.6, 0.4)); if (seg?.kind === 'ceil') this.discover('plafond', 'Jusqu\'au plafond', 10);
      this.mimo.express({ eyeOpen: 1.3, mouth: 0.8, happy: 0 }, 0.5); if (s > 10 && this.s.mimo.wear < 1) this.wearMimo({ wear: 0.01 }); }
  }

  // ---------- Mimo : comportement selon l'heure, son état et ce que tu fais ----------
  brain(dt) {
    const b = this.mb, m = this.mimo, ai = this.ai, s = this.s; const h = hourOf(s.f); const stage = stageOf(s.mimo).id;
    if (b.locked) { b.walk = 0; return; }
    if (b.held) { this.heldT = (this.heldT || 0) + dt; b.walk = 0; m.sitT = 0; m.lookAt.set(0, -0.3); return; }
    if (!b.ground) { b.walk = 0; this.airT = (this.airT || 0) + dt; return; }
    if (this.flying && b.speed < 1.5) { this.flying = false; if ((this.airT || 0) > 0.6) { m.express({ happy: 1, smile: 1.2, squint: 0.5 }, 1); if (chance(0.4)) this.say(line('landed', this), 1.4); } }
    if (b.groundT > 0.2 && b.speed < 2) { b.av = 0; b.angle = damp(b.angle, Math.round(b.angle / TAU) * TAU, 6, dt); }
    // Expression de fond selon l'état (il reste content, mais on voit ce qu'il traverse)
    const tired = h >= 19 || h < 7 ? 0.4 : 0; Object.assign(m.target, { happy: stage === 'neuf' || stage === 'recycle' ? 1 : 0, smile: { neuf: 1.2, use: 0.9, deforme: 1.0, demonte: 0.7, fragmente: 0.8, recycle: 1.3 }[stage], eyeOpen: 1 - tired * 0.3, blush: 0.6, squint: stage === 'deforme' ? 0.2 : 0, brow: stage === 'demonte' ? -0.15 : 0, sweat: 0, tears: 0, star: 0 });
    if (ai.sleep) { b.walk = 0; this.zT = (this.zT ?? 1) - dt; if (this.zT <= 0) { this.zT = 1.4; this.ui.zzz(this.E.toScreen(m.headWorld())); } return; }
    // La nuit : il va se coucher
    if (isNight(s.f) || h < 7) { if (!this.bedTry || this.time > this.bedTry) { this.bedTry = this.time + 1; this.goToBed(); } return; }
    ai.t -= dt; const L = ROOM.L + 1.3, R = -1.7;
    if (ai.t <= 0) { const r = Math.random(); ai.state = 'idle'; ai.t = rand(2.5, 5);
      if (r < 0.35) { ai.state = 'go'; ai.goal = rand(L + 1.2, R); }
      else if (r < 0.5) { const own = this.machines.filter((x) => x.owned); if (own.length) { const mm = pick(own); ai.state = 'go'; ai.goal = clamp(mm.x - 3.4, L, R); ai.look = mm.x; ai.t = 6; if ((s.mem.pain || 0) > 0) { m.express({ eyeOpen: 1.3, pupil: 0.6, brow: -0.7, happy: 0, sweat: 0.6 }, 2.5); m.shiver = 0.4; this.tw.at(2.5, () => (m.shiver = 0)); } } }
      else if (r < 0.62) { m.sitT = 1; this.tw.at(rand(2.5, 4), () => (m.sitT = 0)); }
      else if (r < 0.72) { m.wave = 1.4; m.express({ happy: 1, smile: 1.5, mouth: 0.5 }, 1.2); }
      if (this.time > (this.sayT || 0) && chance(0.3)) this.say(line('idle', this), 2.2); }
    if (ai.state === 'go') { const dx = ai.goal - b.x; if (Math.abs(dx) > 0.15) { b.walk = Math.sign(dx) * 1.6 * (this.walkK || 1) * (stage === 'deforme' ? 0.8 + Math.sin(this.time * 9) * 0.25 : 1); m.sitT = 0; } else { b.walk = 0; ai.state = 'idle'; if (ai.look) { m.lookAt.set(clamp((ai.look - b.x) / 2, -1, 1), 0.2); m.faceDir = Math.sign(ai.look - b.x) * 0.5; ai.look = 0; } } }
    else b.walk = 0;
    if (!b.walk) { const t = this.time; m.lookAt.set(Math.sin(t * 0.4) * 0.4, Math.sin(t * 0.27) * 0.15); if (this.ptr && !this.ptr.body) m.lookAt.set(clamp((this.ptr.x - b.x) / 3, -1, 1), clamp((this.ptr.y - b.y) / 3, -1, 1)); }
  }
  goToBed(now) {
    const b = this.mb, m = this.mimo; if (!this.mimoFree()) return; const bx = -6.45;
    if (!now && b.y > 1.3 && b.x > -6.1 && b.x < -4.9) { b.walk = -1.1; return; } // sur le lit : il va jusqu'à l'oreiller
    if (now || (Math.abs(b.x - bx) < 1.4 && b.y > 1.3)) { b.x = Math.max(b.x, -7.2); if (now) { b.x = bx; b.y = 1.05 + b.r; } b.walk = 0; this.ai.sleep = true; m.sleepT = 1; m.sitT = 0; this.s.mem.sleeps += now ? 0 : 1; if (!now) { audio.play('yawn'); this.say(line('sleep', this), 2); } return; }
    if (b.x > -3.6 || b.x < -4.4 && b.y < 1.2) { b.walk = (b.x > -3.6 ? -1 : 1) * 1.6 * (this.walkK || 1); return; } b.walk = 0; if (b.ground) { b.vx = -2.6; b.vy = 8.6; m.kick(-6); audio.play('hop'); } // petit saut calculé pour passer le bord du lit
  }
  wake() { const m = this.mimo; this.ai.sleep = false; m.sleepT = 0; this.bedTry = this.time + 10; m.express({ eyeOpen: 0.6, squint: 0.5, mouth: 0.3 }, 1.6); this.say(line('woken', this), 1.8); }
  skipNight() { this.skipDay(); }
  /** « Demain » : fondu, Mimo dort, on se réveille le lendemain matin (7 h). */
  skipDay() {
    if (this.skipping || this.mini) return; this.skipping = true; this.ui.fade(true); audio.play('night'); if (this.mimoFree() && !this.ai.sleep) { this.say(line('sleep', this), 1.2); }
    this.tw.at(1.2, () => { const b = this.mb; if (this.mimoFree()) { b.x = -6.45; b.y = 1.05 + b.r; b.vx = b.vy = 0; b.walk = 0; this.ai.sleep = true; this.mimo.sleepT = 1; } this.E.camTX = -3.5; this.panT = this.time + 3; this.s.f = 0.9999; this.dayTick(0.05); this.skipping = false; this.tw.at(0.4, () => this.ui.fade(false)); });
  }
  dayTick(dt) {
    const s = this.s; const was = s.f; s.f += dt / DAY_LEN; if (was < NIGHT_F && s.f >= NIGHT_F) { this.ui.toast('La nuit tombe. Mimo bâille et file au lit.', 'moon'); audio.play('night'); }
    if (s.f >= 1) { s.f -= 1; s.day++; this.room.setDays(s.day - 1); if (this.ai.sleep) { this.ai.sleep = false; this.mimo.sleepT = 0; } this.mimo.express({ happy: 1, smile: 1.5, mouth: 0.8 }, 1.6); this.mimo.wave = 1.6; audio.play('morning'); this.ui.banner(`Jour ${s.day}`, line('dayTitle', this)); this.tw.at(2.6, () => this.say(line('morning', this), 3)); this.save(); }
    this.room.setTime(s.f); const ph = phaseOf(s.f, this.ai.sleep); if (ph.id !== this.phase) { const was = this.phase; this.phase = ph.id; this.ui.phase(); if (was) this.phaseChange(ph.id); }
  }
  /** Chaque moment de la journée a sa lumière (Room.setTime), ses gestes et une réplique. */
  phaseChange(id) {
    const m = this.mimo; if (this.mini || !this.mimoFree()) return;
    if (id === 'matin') { m.wave = 1.4; m.express({ happy: 1, smile: 1.4, mouth: 0.6 }, 1.4); }
    else if (id === 'jour') { m.express({ happy: 1, smile: 1.3, mouth: 0.4 }, 1.2); this.tw.at(0.4, () => this.say(line('phase_jour', this), 2.4)); }
    else if (id === 'soir') { m.express({ eyeOpen: 0.7, squint: 0.4, smile: 1 }, 2); audio.play('yawn'); this.tw.at(0.4, () => this.say(line('phase_soir', this), 2.4)); }
  }
  awaySummary(sec) {
    const s = this.s; const h = Math.min(OFFLINE_CAP_H * 3600, sec); let pts = 0; if (this.has('recycleur')) { const r = recRate(s.lv.recycleur || 1); const n = Math.min(s.stock || 0, Math.floor(h / r.sec)); s.stock -= n; pts += n * r.pts; pts += Math.round((r.passive / 60) * h); }
    if (pts > 0) { this.tw.at(1.5, () => { this.addPts(pts, null); this.ui.toast(`<small>Pendant ton absence</small> Le recycleur a produit <b>+${fmt(pts)}</b>`, 'recycle'); }); }
    else if (sec > 3600) this.tw.at(1.5, () => this.ui.toast('<small>Pendant ton absence</small> Mimo a gardé la chambre.', 'heart'));
  }

  // ---------- Mini-jeux : une mascotte en mousse à l'image de Mimo, inanimée ; le vrai Mimo attend dans sa chambre ----------
  mascotFor() {
    if (!this.mascot) { const m = this.mascot = new Mimo(this.E.scene, { mascot: true }); m.gore = false; m.setState({ wear: 0, flat: 0, squeeze: 0, dents: [], parts: {}, foam: 1, recycled: false, patches: 0, blood: 0 }); m.fabric.map = null; m.fabric.color.set('#d4eaff'); m.fabric.emissive.set('#8fbfff'); m.fabric.emissiveIntensity = 0.22; m.fabric.needsUpdate = true; m.inner.color.set('#ffc2da'); m.setState = () => {}; m.target = { ...m.target, happy: 1, smile: 1.1, blush: 0.5 }; }
    const m = this.mascot; m.root.visible = true; m.shadow.visible = true; m.size = 1; m.override = null; m.root.position.z = 0; m.shadow.position.z = 0; m.roll.rotation.x = 0; return m;
  }
  canPlay() { if (this.mini || this.skipping) return 'busy'; if (this.machines.some((m) => m.busy) || this.mb.locked) return 'machine'; return ''; }
  startMini(id) {
    const why = this.canPlay(); if (why) { if (why === 'machine') this.ui.toast('Attends que la machine ait fini.', 'hand'); return false; } if (!MINIS[id]) return false;
    this.ui.close(true); this.ui.fade(true, 0.35); audio.play('whoosh'); this.skipping = true; if (this.ptr?.body) this.ptr.body.held = false; this.ptr = null;
    this.tw.at(0.38, () => { this.skipping = false; this.mimo.root.visible = false; this.mimo.shadow.visible = false; this.room.g.visible = false; this.ui.bubbleOff();
      this.mini = new MINIS[id](this); this.E.scene.background.set('#ffe3d1'); this.ui.miniStart(id); this.tw.at(0.05, () => this.ui.fade(false)); this.s.plays[id] = (this.s.plays[id] || 0) + 1; });
    return true;
  }
  /** Fin d'une partie : points selon le score, record, carte de résultat. */
  endMini(res) {
    const id = res.id, s = this.s; const rec = s.rec[id] || 0, best = res.score > rec; if (best) s.rec[id] = res.score; const pts = gamePts(id, res.score); this.dirty = true;
    if (best && rec > 0) audio.play('levelup'); else audio.play('chime'); this.haptic('soft');
    this.ui.miniEnd({ ...res, pts, best, rec: Math.max(rec, res.score), first: rec === 0 }, () => this.replayMini(id, pts), () => this.quitMini(pts));
  }
  replayMini(id, pts) { this.give(pts, id); this.closeMini(); this.mini = new MINIS[id](this); this.s.plays[id]++; this.ui.miniStart(id); }
  quitMini(pts = 0) {
    if (!this.mini || this.skipping) return; const id = this.mini.id; this.skipping = true; this.ui.fade(true, 0.35); audio.play('whoosh');
    this.tw.at(0.38, () => { this.skipping = false; this.closeMini(); this.E.override = null; this.E.fit(); this.room.g.visible = true; this.room.setTime(this.s.f); this.mimo.root.visible = true; this.mimo.shadow.visible = true; if (this.mascot) { this.mascot.root.visible = false; this.mascot.shadow.visible = false; }
      this.ui.miniStop(); this.tw.at(0.05, () => this.ui.fade(false)); if (pts > 0) this.tw.at(0.5, () => { this.give(pts, id); if (!this.ai.sleep) { this.mimo.express({ happy: 1, smile: 1.5, mouth: 0.6, blush: 1.1 }, 1.4); this.say(line('afterGame', this), 2); } }); this.save(); });
  }
  give(pts, id) { if (pts > 0) { this.addPts(pts, new THREE.Vector3(this.mb.x, this.mb.y + 1.4, 0.4), GAMES[id]?.name); audio.play('buy'); } }
  closeMini() { if (!this.mini) return; this.mini.dispose(); this.mini = null; this.hitstop = 0; }

  // ---------- Boucle ----------
  update(rdt) {
    this.tw.update(rdt); let dt = rdt; if (this.hitstop > 0) { this.hitstop -= rdt; dt = 0; } this.time += dt; const b = this.mb, E = this.E;
    if (this.mini) { this.mini.update(dt, this.time); this.saveT -= rdt; if (this.saveT <= 0) { this.saveT = 5; if (this.dirty) this.save(); } return; }
    if (!this.ui.blocking() && this.started) this.dayTick(rdt);
    this.brain(dt); for (const m of this.machines) m.update(dt, this.time);
    if (dt > 0) this.P.step(Math.min(dt, 1 / 30)); this.guard();
    this.mimo.update(dt, this.time, b); for (const o of this.loose) { o.mesh.position.set(o.body.x, o.body.y, 0); o.mesh.rotation.z = o.body.angle; }
    // La caméra suit Mimo (sauf si tu viens de faire glisser la vue) ; bord d'écran = défilement pendant qu'on tient un objet
    if (this.ptr?.body && this.ptr.lsx != null) { const k = this.ptr.lsx / E.w; const edge = k < 0.1 ? -1 : k > 0.9 ? 1 : 0; this.edgeT = edge ? (this.edgeT || 0) + rdt : 0; if (edge && this.edgeT > 0.35) { E.camTX = E.clampX(E.camTX + edge * 5 * rdt); this.panT = this.time + 2; } }
    else if (this.time > this.panT && !this.ptr) { const off = b.x - E.camTX; if (Math.abs(off) > E.view.w * 0.28 || b.speed > 3) E.camTX = E.clampX(damp(E.camTX, b.x, 3, rdt)); }
    this.zonesTick(rdt); this.room.follow(E.camX); this.room.alarmTick(rdt, this.gore && this.machines.some((m) => m.busy), this.time, E.camX); this.ui.bubbleAt(E.toScreen(this.mimo.headWorld()));
    this.saveT -= rdt; if (this.saveT <= 0) { this.saveT = 5; if (this.dirty) this.save(); }
  }
  /** Rien ne sort de la chambre, rien ne reste coincé hors écran. */
  guard() {
    const ceil = this.room.ceilY - 0.25; for (const o of this.P.bodies) { if (o.locked) continue; if (o.x < ROOM.L + o.r) { o.x = ROOM.L + o.r; o.vx = Math.abs(o.vx) * 0.3; } if (o.x > ROOM.R - o.r) { o.x = ROOM.R - o.r; o.vx = -Math.abs(o.vx) * 0.3; } if (o.y < o.r * 0.9) { o.y = o.r; o.vy = Math.max(0, o.vy); } if (o.y > ceil - o.r) { o.y = ceil - o.r; o.vy = Math.min(0, o.vy); } }
  }
  save() { const s = this.s; s.loose = this.loose.map((o) => ({ kind: o.kind, id: o.id, x: Math.round(o.body.x * 100) / 100, y: Math.round(o.body.y * 100) / 100 })); s.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* stockage indisponible */ } this.dirty = false; }
  reset() { try { localStorage.removeItem(KEY); } catch { /* rien */ } location.reload(); }
}
