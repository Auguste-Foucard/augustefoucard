// Combattant : état, déplacements, compétences, éjection, chute, et animation procédurale.
import * as THREE from './three.js';
import { DT, ARENA, CHAR_SCALE } from './config.js';
import { tuning } from './tuning.js';
import { clamp, damp, dampAngle, wrapAngle, sdRoundRect, sdRoundRectNormal, lerp, rand } from './util.js';
import { locomotion, flinchPose, tumblePose, fallPose, teeterPose, dashPose, mix } from './anim.js';

const SLOTS = ['basic', 's1', 's2', 's3', 'dash', 'ult'];
const def_onFrame = (f) => !!f.def.onFrame;
const BUFFER = 9; // images de mémoire tampon des commandes

export class Fighter {
  constructor(world, def, { slot, skin = null, input = null, cpu = false, name = null }) {
    this.w = world;
    this.def = def;
    this.id = slot;
    this.slot = slot;
    this.cpu = cpu;
    this.label = name || (cpu ? 'CPU' : 'J' + (slot + 1));
    this.input = input;
    this.skin = skin || def.skins[0].id;
    this.skinDef = def.skins.find((s) => s.id === this.skin) || def.skins[0];
    this.rig = def.build(this.skin);
    this.rig.root.scale.setScalar(CHAR_SCALE);
    world.scene.add(this.rig.root);
    this.kit = tuning.kit(def.id);
    this.stats = tuning.stats(def.id);
    this.radius = this.stats.radius;
    this.pos = new THREE.Vector3();
    this.prevPos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.visYaw = 0;
    this.percent = 0; this.dispPercent = 0;
    this.stocks = 3;
    this.ult = 0;
    this.state = 'idle'; this.stateT = 0;
    this.move = null;
    this.cd = { basic: 0, s1: 0, s2: 0, s3: 0, dash: 0 };
    this.cdMax = { basic: 1, s1: 1, s2: 1, s3: 1, dash: 1 };
    this.invuln = 0; this.armor = 0; this.hitstop = 0; this.stun = 0; this.stunTotal = 1;
    this.airborne = false; this.airDashUsed = false;
    this.combo = { hits: 0, start: 0, mul: 1, last: -999 };
    this.status = {};
    this.stale = [];
    this.memo = {};
    this.buf = {};
    this.held = {};
    this.chargeGlow = 0;
    this.flash = 0;
    this.stats_ = { dealt: 0, taken: 0, maxCombo: 0, kos: 0, hits: 0 };
    this.phase = 0; this.animT = rand(0, 10);
    this.prevVel = new THREE.Vector3();
    this.acc = { x: 0, z: 0 };
    this.yawRate = 0;
    this.launchK = 0;
    this.trailOn = false;
    this.opp = null;
    this.teeter = 0;
    this.lastHitBy = null;
    this.visible = true;
    this.frozen = false;
    this.dummy = null; // comportement du mannequin d'entraînement
    this.jitter = new THREE.Vector3();
  }

  /* ---------- Requêtes ---------- */
  get sd() { return sdRoundRect(this.pos.x, this.pos.z, ARENA.hw, ARENA.hd, ARENA.r); }
  free() { return (this.state === 'idle' || this.state === 'move') && !this.move; }
  hittable() { return this.visible && this.invuln <= 0 && this.state !== 'ko' && this.state !== 'respawn'; }
  audio(name, o) { this.w.audio.play(name, { ...o, pan: this.panX() }); }
  panX() { return clamp(this.pos.x / ARENA.hw, -1, 1) * 0.6; }
  trail(on) { this.trailOn = on; this.w.vfx.weaponTrail(this, on); }
  vfxColor() { return this.skinDef.vfx; }

  setState(s) { this.state = s; this.stateT = 0; }

  place(x, z, yaw) {
    this.pos.set(x, 0, z); this.prevPos.copy(this.pos); this.vel.set(0, 0, 0);
    this.yaw = this.visYaw = yaw;
    this.airborne = false; this.airDashUsed = false;
    this.rig.root.position.copy(this.pos);
    this.rig.root.rotation.y = yaw;
  }

  resetForRound(stocks) {
    this.percent = 0; this.dispPercent = 0; this.stocks = stocks; this.ult = 0;
    for (const k in this.cd) this.cd[k] = 0;
    this.move = null; this.status = {}; this.stale = []; this.invuln = 0; this.armor = 0; this.hitstop = 0;
    this.combo = { hits: 0, start: 0, mul: 1, last: -999 };
    this.stats_ = { dealt: 0, taken: 0, maxCombo: 0, kos: 0, hits: 0 };
    this.visible = true; this.rig.setVisible(true);
    this.rig.spinX = this.rig.spinZ = this.rig.spinY = 0;
    this.setState('idle');
  }

  /* ---------- Simulation (60 Hz fixe) ---------- */
  step(inp) {
    const G = tuning.global;
    this.prevPos.copy(this.pos);
    if (this.hitstop > 0) { this.hitstop--; return; }
    this.stateT++;
    // Commandes : mémoire tampon pour un ressenti fluide
    for (const k of SLOTS) {
      if (inp.pressed[k]) this.buf[k] = BUFFER;
      else if (this.buf[k] > 0) this.buf[k]--;
      this.held[k] = !!inp.held[k];
    }
    for (const k in this.cd) if (this.cd[k] > 0) this.cd[k]--;
    if (this.invuln > 0) this.invuln--;
    if (this.armor > 0) this.armor--;
    this.tickStatus();
    if (this.state !== 'ko' && this.state !== 'respawn' && this.w.match.running) this.addUlt(G.ultChargeIdle / 60);

    switch (this.state) {
      case 'idle': case 'move': this.stepFree(inp); break;
      case 'action': this.stepMove(inp); break;
      case 'dash': this.stepDash(inp); break;
      case 'hitstun': this.stepHitstun(inp); break;
      case 'tumble': this.stepTumble(inp); break;
      case 'fall': this.stepFall(inp); break;
      case 'respawn': this.stepRespawn(); break;
      case 'ko': break;
      default: this.stepPassive(); break;
    }
    if (this.state !== 'ko') this.integrate(inp);
    // Libération de combo : une chaîne ne peut jamais durer indéfiniment
    if (this.combo.hits > 0 && this.state !== 'hitstun' && this.state !== 'tumble') {
      if (this.w.frame - this.combo.last > 24) this.combo.hits = 0, this.combo.mul = 1;
    }
  }

  tickStatus() {
    for (const k in this.status) {
      const s = this.status[k];
      s.t -= DT;
      if (s.tick) s.tick(this, s);
      if (s.t <= 0) delete this.status[k];
    }
  }

  addStatus(name, data) {
    const G = tuning.global;
    const prev = this.status[name];
    if (prev && data.amt != null) data.amt = Math.max(prev.amt, data.amt * G.statusDR + prev.amt * (1 - G.statusDR) * 0.5);
    if (prev && data.t != null) data.t = Math.max(prev.t, data.t * G.statusDR);
    this.status[name] = { ...prev, ...data };
  }

  addUlt(v) { this.ult = clamp(this.ult + v, 0, 100); }

  moveDir(inp) {
    const l = Math.hypot(inp.mx, inp.mz);
    return l > 0.2 ? { x: inp.mx / Math.max(l, 1), z: inp.mz / Math.max(l, 1), l: Math.min(l, 1) } : null;
  }

  onIce() { return this.airborne ? null : this.w.iceAt(this.pos.x, this.pos.z); }

  /** Adhérence actuelle (glace = moins de contrôle, sauf passif de la Reine). */
  grip() {
    const ice = this.onIce();
    if (!ice) return { accel: 1, fric: 1, speed: 1, ice: false };
    if (this.def.id === 'queen') {
      const p = this.kit.passive.params;
      return { accel: p.iceGrip, fric: p.iceGrip, speed: 1 + p.iceSpeedBonus, ice: true };
    }
    return { accel: ice.enemyAccel != null ? ice.enemyAccel : 0.35, fric: tuning.global.iceFriction / 40, speed: 1.08, ice: true };
  }

  speedMul() {
    let m = 1;
    if (this.status.slow) m *= 1 - this.status.slow.amt;
    if (this.status.haste) m *= 1 + this.status.haste.amt;
    return m;
  }

  stepFree(inp) {
    if (this.airborne) { this.setState('tumble'); return; }
    // Compétences (avec mémoire tampon)
    if (this.tryStart(inp)) return;
    const d = this.moveDir(inp);
    const gr = this.grip();
    const maxV = this.stats.speed * this.speedMul() * gr.speed;
    const hv = this.vel;
    if (d) {
      const tx = d.x * maxV * d.l, tz = d.z * maxV * d.l;
      const a = this.stats.accel * gr.accel * DT;
      const dx = tx - hv.x, dz = tz - hv.z;
      const dl = Math.hypot(dx, dz);
      if (dl > a) { hv.x += (dx / dl) * a; hv.z += (dz / dl) * a; } else { hv.x = tx; hv.z = tz; }
      this.turnTo(Math.atan2(d.x, d.z), this.stats.turn * (gr.ice && this.def.id !== 'queen' ? 0.5 : 1));
      this.state = 'move';
    } else {
      this.friction(40 * gr.fric);
      this.state = 'idle';
      // Fait face à l'adversaire au repos (lisibilité + visée)
      if (this.opp && this.stateT > 12 && Math.hypot(hv.x, hv.z) < 0.5) {
        const ox = this.opp.pos.x - this.pos.x, oz = this.opp.pos.z - this.pos.z;
        if (Math.hypot(ox, oz) < 9) this.turnTo(Math.atan2(ox, oz), 4);
      }
    }
    // Bord de l'arène : on ne tombe pas en marchant, on vacille
    this.edgeGuard(d);
  }

  edgeGuard(d) {
    const sd = this.sd;
    this.teeter = Math.max(0, this.teeter - DT * 3);
    if (sd > -0.12) {
      const [nx, nz] = sdRoundRectNormal(this.pos.x, this.pos.z, ARENA.hw, ARENA.hd, ARENA.r);
      const out = this.vel.x * nx + this.vel.z * nz;
      if (out > 0) { this.vel.x -= nx * out; this.vel.z -= nz * out; }
      if (sd > -0.06) { this.pos.x -= nx * (sd + 0.06); this.pos.z -= nz * (sd + 0.06); }
      if (d && d.x * nx + d.z * nz > 0.3) this.teeter = 1;
      else if (!d) this.teeter = Math.max(this.teeter, 0.6);
    }
  }

  turnTo(target, k) {
    const before = this.yaw;
    this.yaw = dampAngle(this.yaw, target, k, DT);
    this.yawRate = wrapAngle(this.yaw - before) / DT;
  }

  friction(decel) {
    const v = this.vel, s = Math.hypot(v.x, v.z);
    if (s < 1e-4) { v.x = v.z = 0; return; }
    const ns = Math.max(0, s - decel * DT);
    v.x *= ns / s; v.z *= ns / s;
  }

  canUse(k) {
    if (k === 'ult') return this.ult >= 100 || this.w.training.infiniteUlt;
    if (this.w.training.noCooldown) return true;
    return this.cd[k] <= 0;
  }

  tryStart(inp) {
    const order = ['ult', 's3', 's2', 's1', 'dash', 'basic'];
    for (const k of order) {
      if (this.buf[k] > 0 && this.canUse(k)) {
        this.buf[k] = 0;
        if (k === 'dash') this.startDash(inp);
        else this.startMove(k, inp);
        return true;
      }
    }
    return false;
  }

  aim(inp) {
    const d = this.moveDir(inp);
    if (d) { this.yaw = Math.atan2(d.x, d.z); return; }
    // Assistance de visée douce vers l'adversaire proche
    if (this.opp && this.opp.visible) {
      const ox = this.opp.pos.x - this.pos.x, oz = this.opp.pos.z - this.pos.z;
      const dist = Math.hypot(ox, oz);
      const a = Math.atan2(ox, oz);
      if (dist < 7 && Math.abs(wrapAngle(a - this.yaw)) < 1.4) this.yaw = a;
    }
  }

  startMove(k, inp) {
    const def = this.kit[k];
    this.aim(inp);
    const m = { id: k, def, p: def.params, frame: 0, phase: 'a', t: 0, data: {}, hitIds: new Set(), freeze: false };
    this.move = m;
    this.setState('action');
    if (k === 'ult') {
      if (!this.w.training.infiniteUlt) this.ult = 0;
      this.armor = 30;
    } else if (def.params.cooldown) {
      this.cd[k] = Math.round(def.params.cooldown * 60);
      this.cdMax[k] = this.cd[k];
    }
    if (def.start) def.start(this, m, this.w);
    this.w.onMoveStart(this, m);
  }

  timing(m) { return m.def.timing ? m.def.timing(m) : m.p; }
  moveTotal(m) {
    if (m.def.total) return m.def.total(m);
    const t = this.timing(m);
    return t.startup + t.active + t.recovery;
  }

  stepMove(inp) {
    const m = this.move;
    if (!m) { this.setState('idle'); return; }
    if (m.def.hold) m.def.hold(this, m, this.held[m.id], inp);
    const total = this.moveTotal(m);
    if (!m.freeze) m.frame++;
    const p = m.p;
    if (!m.def.total) {
      const tm = this.timing(m);
      m.tm = tm;
      if (m.frame < tm.startup) { m.phase = 'a'; m.t = m.frame / Math.max(tm.startup, 1); }
      else if (m.frame < tm.startup + tm.active) { m.phase = 's'; m.t = (m.frame - tm.startup) / Math.max(tm.active, 1); }
      else { m.phase = 'r'; m.t = (m.frame - tm.startup - tm.active) / Math.max(tm.recovery, 1); }
    } else {
      m.phase = m.frame < (p.startup || 0) ? 'a' : 'r';
      m.t = m.frame / total;
    }
    // Petite orientation possible pendant l'anticipation
    const d = this.moveDir(inp);
    if (d && (m.phase === 'a' || m.freeze) && !m.def.noAim) this.turnTo(Math.atan2(d.x, d.z), m.freeze ? 5 : 3);
    if (m.freeze && p.moveWhileCharging && d) {
      const v = this.stats.speed * p.moveWhileCharging;
      this.vel.x = damp(this.vel.x, d.x * v, 10, DT); this.vel.z = damp(this.vel.z, d.z * v, 10, DT);
    }
    if (m.def.update) m.def.update(this, m, this.w);
    if (this.move !== m) return; // la compétence a pu être interrompue
    if (!m.def.keepMomentum) this.friction(this.airborne ? 2 : 26 * (this.grip().ice ? 0.25 : 1));
    if (!this.airborne && !m.def.noEdgeGuard) this.edgeGuard(null);
    // Annulation de la récupération par un dash après un coup réussi (fluidité)
    if (m.phase === 'r' && m.hitIds.size && this.buf.dash > 0 && this.canUse('dash') && m.id === 'basic') {
      this.endMove(); this.buf.dash = 0; this.startDash(inp); return;
    }
    // Enchaînement de l'attaque de base
    if (m.id === 'basic' && m.phase === 'r' && m.t > 0.35 && this.buf.basic > 0) {
      this.endMove(); this.buf.basic = 0; this.startMove('basic', inp); return;
    }
    if (m.frame >= total) this.endMove();
  }

  endMove() {
    const m = this.move;
    if (m && m.def.end) m.def.end(this, m, this.w);
    if (this.trailOn) this.trail(false);
    this.move = null;
    this.chargeGlow = 0;
    if (this.state === 'action') this.setState(this.airborne ? 'tumble' : 'idle');
  }

  interrupt() {
    if (this.move) {
      const m = this.move;
      if (m.def.end) m.def.end(this, m, this.w);
      if (m.data.block && m.data.block.remove) m.data.block.remove();
      this.move = null;
    }
    if (this.trailOn) this.trail(false);
    this.chargeGlow = 0;
  }

  startDash(inp) {
    const def = this.kit.dash, p = def.params;
    const d = this.moveDir(inp);
    let dx, dz;
    if (d) { dx = d.x; dz = d.z; }
    else if (this.airborne) {
      // Récupération : vers le centre de l'arène
      const l = Math.hypot(this.pos.x, this.pos.z) || 1; dx = -this.pos.x / l; dz = -this.pos.z / l;
    } else { dx = Math.sin(this.yaw); dz = Math.cos(this.yaw); }
    if (this.airborne) {
      if (this.airDashUsed) return;
      this.airDashUsed = true;
      this.vel.y = Math.max(this.vel.y, tuning.global.airDashPop);
    }
    this.yaw = Math.atan2(dx, dz);
    this.move = { id: 'dash', def, p, frame: 0, phase: 's', t: 0, data: { dx, dz }, hitIds: new Set() };
    this.setState('dash');
    this.cd.dash = Math.round(p.cooldown * 60); this.cdMax.dash = this.cd.dash;
    this.invuln = Math.max(this.invuln, p.iframes);
    if (def.start) def.start(this, this.move, this.w);
    this.w.vfx.dashBurst(this);
    this.audio('dash');
    this.rig.squash.kick(2.5);
  }

  stepDash(inp) {
    const m = this.move, p = m.p;
    m.frame++;
    m.t = m.frame / p.frames;
    const v0 = (p.distance / (p.frames / 60)) * 1.35;
    const sp = v0 * (1 - m.t * 0.6);
    this.vel.x = m.data.dx * sp; this.vel.z = m.data.dz * sp;
    if (m.def.onDash) m.def.onDash(this, m, this.w);
    if (!this.airborne) this.edgeGuard(null);
    if (m.frame >= p.frames) {
      if (m.def.end) m.def.end(this, m, this.w);
      this.move = null;
      this.vel.x *= 0.45; this.vel.z *= 0.45;
      this.setState(this.airborne ? 'tumble' : 'idle');
      this.buf.dash = 0;
    }
  }

  stepHitstun(inp) {
    this.stun--;
    if (!this.airborne) this.friction(tuning.global.groundFriction * (this.grip().ice ? tuning.global.iceFriction / tuning.global.groundFriction : 1));
    if (this.stun <= 0) {
      this.setState(this.airborne ? 'tumble' : 'idle');
    }
  }

  stepTumble(inp) {
    // En l'air : contrôle limité et dash de récupération
    if (!this.airborne) { this.setState(this.stun > 0 ? 'hitstun' : 'idle'); return; }
    if (this.stun > 0) { this.stun--; return; }
    const d = this.moveDir(inp);
    if (d) { this.vel.x += d.x * 9 * DT; this.vel.z += d.z * 9 * DT; }
    if (this.buf.dash > 0 && !this.airDashUsed && this.canUse('dash')) { this.buf.dash = 0; this.startDash(inp); }
  }

  stepFall(inp) {
    if (this.buf.dash > 0 && !this.airDashUsed && this.pos.y > -1.4 && this.canUse('dash')) { this.buf.dash = 0; this.startDash(inp); return; }
  }

  stepRespawn() {
    // Descente douce sur l'arène
    const T = 42, k = Math.min(1, this.stateT / T);
    const prevY = this.pos.y;
    this.pos.y = 2.6 * (1 - k) * (1 - k);
    this.vel.set(0, (this.pos.y - prevY) * 60, 0);
    if (this.stateT >= T) {
      this.pos.y = 0; this.land(); this.vel.set(0, 0, 0);
      this.setState('idle'); this.invuln = Math.round(tuning.global.respawnInvuln * 60);
    }
  }

  stepPassive() { this.friction(30); }

  integrate() {
    const G = tuning.global;
    const v = this.vel;
    if (this.state === 'respawn') return;
    if (this.airborne || this.pos.y > 0 || this.state === 'fall') {
      v.y -= G.gravity * DT;
      const drag = Math.exp(-G.airDrag * DT);
      v.x *= drag; v.z *= drag;
    }
    this.pos.x += v.x * DT; this.pos.y += v.y * DT; this.pos.z += v.z * DT;
    const sd = this.sd;
    if (this.pos.y <= 0 && v.y <= 0) {
      if (sd <= 0.02 && this.pos.y > -0.45) {
        // Atterrissage
        if (this.airborne) this.land();
        this.pos.y = 0; v.y = 0;
      } else if (sd > 0.02) {
        if (!this.airborne) { this.airborne = true; v.y = Math.min(v.y, 0); }
        if (this.state !== 'fall' && this.pos.y < -0.35 && this.state !== 'dash') this.startFall();
      }
    } else if (this.pos.y > 0.001) {
      this.airborne = true;
    }
    // Personnage au sol qui dépasse le bord (glissade après impact)
    if (!this.airborne && sd > 0.02) { this.airborne = true; }
    if (this.pos.y < G.fallKillY && this.state !== 'ko') this.w.onKO(this);
  }

  land() {
    const impact = -this.vel.y;
    this.airborne = false; this.airDashUsed = false;
    this.rig.squash.kick(-Math.min(6, 1 + impact * 0.35));
    if (impact > 4) { this.w.vfx.dust(this.pos.x, this.pos.z, Math.min(1.5, impact / 10)); this.audio('land', { gain: Math.min(1, impact / 12) }); }
    if (this.state === 'tumble' && this.stun <= 0) this.setState('idle');
    if (this.state === 'tumble' && impact > 10) {
      // Petit rebond sur un atterrissage violent
      this.vel.y = impact * 0.25; this.airborne = true;
    }
  }

  startFall() {
    this.interrupt();
    this.setState('fall');
    this.audio('fall');
    this.w.onFallStart(this);
  }

  /* ---------- Recevoir un coup ---------- */
  receive(h, attacker) {
    const G = tuning.global;
    this.interrupt();
    const kbMul = this.status.souplesse ? 1 - this.status.souplesse.amt : 1;
    // Éjection : croît avec le pourcentage après le coup
    let kb = (h.kbBase + h.kbGrowth * (this.percent / 100)) * G.kbScale * kbMul / this.stats.weight;
    if (h.kbFixed) kb = h.kbFixed;
    const ang = (h.angle * Math.PI) / 180;
    const hor = Math.cos(ang) * kb, ver = Math.sin(ang) * kb;
    this.vel.x = h.dirX * hor; this.vel.z = h.dirZ * hor;
    this.vel.y = ver;
    if (this.vel.y > 1.2) this.airborne = true;
    // Étourdissement avec rendement décroissant pendant une chaîne
    const now = this.w.frame;
    if (now - this.combo.last > 50 || this.combo.hits === 0) { this.combo.hits = 0; this.combo.start = now; this.combo.mul = 1; }
    this.combo.hits++;
    this.combo.last = now;
    let stun = Math.min(48, 6 + kb * 2.1) * G.hitstunScale * (h.stunMul || 1) * this.combo.mul;
    this.combo.mul *= G.comboDecay;
    const tooLong = (now - this.combo.start) / 60 > G.comboBreakTime;
    if (this.combo.hits >= G.comboBreakHits || tooLong) {
      // Libération : impossible d'être bloqué indéfiniment
      stun = Math.min(stun, 6);
      this.invuln = Math.round(G.breakInvuln * 60);
      this.combo.hits = 0; this.combo.mul = 1;
      this.w.onComboBreak(this);
    }
    this.stun = Math.round(stun);
    this.stunTotal = Math.max(1, this.stun);
    this.launchK = clamp(kb / 16, 0, 1.6);
    // Tourne le dos à la trajectoire (on part en arrière)
    if (hor > 0.5) this.yaw = Math.atan2(-h.dirX, -h.dirZ);
    this.setState(this.airborne ? 'tumble' : 'hitstun');
    if (this.state === 'tumble' && this.stun <= 0) this.stun = 6;
    this.rig.squash.kick(-2 - this.launchK * 4);
    this.rig.face && this.rig.face.set('hurt', 0.5 + this.launchK * 0.4);
    this.airDashUsed = false;
    return kb;
  }

  /* ---------- Rendu / animation (taux d'affichage variable) ---------- */
  animate(dt, alpha) {
    const rig = this.rig;
    const frozen = this.hitstop > 0 || this.w.paused;
    const adt = frozen ? 0 : dt * (this.w.timeScaleVis || 1);
    this.animT += adt;
    rig.time += adt;
    // Position interpolée
    const px = lerp(this.prevPos.x, this.pos.x, alpha), py = lerp(this.prevPos.y, this.pos.y, alpha), pz = lerp(this.prevPos.z, this.pos.z, alpha);
    if (this.hitstop > 0 && this.state !== 'action') {
      this.jitter.set(rand(-1, 1), 0, rand(-1, 1)).multiplyScalar(0.045 * Math.min(1, this.hitstop / 6));
    } else this.jitter.set(0, 0, 0);
    rig.root.position.set(px + this.jitter.x, py, pz + this.jitter.z);
    // Orientation visuelle lissée
    const yawBefore = this.visYaw;
    const turnK = this.state === 'action' || this.state === 'dash' ? 40 : 18;
    if (!frozen) this.visYaw = dampAngle(this.visYaw, this.yaw, turnK, dt);
    rig.root.rotation.y = this.visYaw;
    const yawRate = dt > 0 ? wrapAngle(this.visYaw - yawBefore) / dt : 0;
    // Accélération locale (moteur des mouvements secondaires)
    if (!frozen && dt > 0) {
      const ax = (this.vel.x - this.prevVel.x) / Math.max(dt, 1 / 240), az = (this.vel.z - this.prevVel.z) / Math.max(dt, 1 / 240);
      const c = Math.cos(this.visYaw), s = Math.sin(this.visYaw);
      const lx = ax * c - az * s, lz = ax * s + az * c;
      this.acc.x = damp(this.acc.x, clamp(lx, -60, 60), 10, dt);
      this.acc.z = damp(this.acc.z, clamp(lz, -60, 60), 10, dt);
      this.prevVel.copy(this.vel);
    }
    // Choix de la pose
    const { pose, sharp } = this.computePose(adt);
    if (!frozen) {
      rig.applyPose(pose, sharp, dt);
      rig.updateSecondary(dt, { x: this.acc.x, z: this.acc.z + (this.vel.y < -2 ? -8 : 0) }, yawRate, rig.time);
      rig.squash.step(dt);
    } else if (this.hitstop > 0 && !this.w.paused) {
      // Gel d'impact : la pose rejoint très vite la pose de frappe (ou de recul) puis se fige,
      // pour que l'image gelée montre toujours le coup porté et non l'élan.
      rig.applyPose(pose, Math.max(sharp, 45), dt);
    }
    // Inclinaison dans les virages et à l'accélération
    if (this.state === 'dash' && this.def.dashSpin && this.move) {
      rig.spinX = this.move.t * Math.PI * 2;
    } else if (this.state === 'tumble' && this.launchK > 0.35) {
      rig.spinX -= adt * (6 + this.launchK * 10) * Math.min(1, Math.hypot(this.vel.x, this.vel.z) / 6);
    } else {
      const spd = Math.hypot(this.vel.x, this.vel.z);
      const leanF = this.state === 'move' ? clamp(this.acc.z * 0.004, -0.1, 0.12) + spd * 0.012 : 0;
      const leanS = this.state === 'move' ? clamp(-this.acc.x * 0.004 + yawRate * spd * -0.004, -0.15, 0.15) : 0;
      rig.spinX = damp(wrapAngle(rig.spinX), leanF, 12, dt);
      rig.spinZ = damp(rig.spinZ, leanS, 10, dt);
    }
    rig.commit();
    // Visage
    if (rig.face && !frozen) rig.face.update(dt, this.baseExpr());
    if (def_onFrame(this) && !frozen && this.visible) this.def.onFrame(this, dt, this.w.vfx);
    // Flash d'impact et charge
    this.flash = Math.max(0, this.flash - dt * 6);
    let f = this.flash;
    if (this.invuln > 0 && this.state !== 'dash' && this.state !== 'respawn') f = Math.max(f, (Math.sin(this.animT * 30) * 0.5 + 0.5) * 0.25);
    rig.fx.uFlash.value = f;
    if (rig.glowMats && !this.def.onFrame) {
      const gl = 0.35 + this.chargeGlow * 1.4 + Math.sin(this.animT * 3) * 0.05;
      for (const m of rig.glowMats) m.emissiveIntensity = gl;
    }
  }

  baseExpr() {
    switch (this.state) {
      case 'action': {
        const m = this.move;
        if (m && m.id === 'ult') return 'attack';
        if (m && m.data.charging) return 'focus';
        return m && (m.phase === 's' || m.phase === 'a') ? 'attack' : 'focus';
      }
      case 'hitstun': case 'tumble': return 'hurt';
      case 'fall': return 'ko';
      case 'victory': return this.def.victoryExpr || 'happy';
      case 'defeat': return 'sad';
      case 'dash': return 'focus';
      default: return this.percent > 100 ? 'focus' : 'neutral';
    }
  }

  computePose(adt) {
    const def = this.def;
    const spd = Math.hypot(this.vel.x, this.vel.z);
    const st = this.stats;
    switch (this.state) {
      case 'action': {
        const m = this.move;
        if (m && m.def.pose) return m.def.pose(this, m);
        break;
      }
      case 'dash': {
        const m = this.move;
        const p = dashPose(m ? m.t : 0);
        return { pose: def.dashPose ? def.dashPose(p, m) : p, sharp: 30 };
      }
      case 'hitstun': {
        const k = clamp(this.stun / 14, 0, 1) * (0.6 + this.launchK * 0.6);
        return { pose: flinchPose(Math.max(k, 0.25)), sharp: 30 };
      }
      case 'tumble': {
        if (this.launchK > 0.35 && this.stun > 0) return { pose: tumblePose(this.animT), sharp: 18 };
        return { pose: mix(fallPose(this.animT), def.holdPose || {}, 0.3), sharp: 12 };
      }
      case 'fall': return { pose: fallPose(this.animT), sharp: 10 };
      case 'victory': return { pose: def.victoryPose(this.animT), sharp: 8 };
      case 'defeat': return { pose: def.defeatPose(this.animT), sharp: 6 };
      case 'respawn': return { pose: { ...(def.holdPose || {}), shL: [-0.3, 0, 0.9], shR: [-0.3, 0, -0.9], hy: 0 }, sharp: 8 };
      case 'intro': return { pose: def.introPose ? def.introPose(this.animT, this.stateT) : def.victoryPose(this.animT), sharp: 8 };
    }
    // Locomotion
    if (!this.airborne) this.phase += (spd * adt / st.stride) * Math.PI;
    const loco = locomotion(def.style, { speed: spd / st.speed, phase: this.phase, t: this.animT, turn: clamp(this.yawRate * 0.05, -1, 1) });
    let pose = loco;
    if (def.holdPose) {
      pose = { ...loco };
      for (const k in def.holdPose) {
        if (k === 'hy') continue;
        const h = def.holdPose[k], l = loco[k] || [0, 0, 0];
        pose[k] = [h[0] + l[0] * 0.3, h[1] + l[1] * 0.3, h[2] + l[2] * 0.3];
      }
    }
    // À l'arrêt : pose d'attente propre au personnage (fondue selon la vitesse)
    if (def.idlePose && !this.move) {
      const k = Math.max(0, 1 - spd / 1.2) * Math.min(1, this.stateT / 20);
      if (k > 0.01) {
        const ip = { ...pose };
        for (const j in def.idlePose) {
          if (j === 'hy') { ip.hy = (pose.hy || 0) + (def.idlePose.hy - (pose.hy || 0)) * k; continue; }
          const a = pose[j] || [0, 0, 0], b = def.idlePose[j], l = loco[j] || [0, 0, 0];
          ip[j] = [a[0] + (b[0] + l[0] * 0.3 - a[0]) * k, a[1] + (b[1] + l[1] * 0.3 - a[1]) * k, a[2] + (b[2] + l[2] * 0.3 - a[2]) * k];
        }
        pose = ip;
      }
    }
    if (this.teeter > 0.5 && spd < 1.5) pose = mix(pose, teeterPose(this.animT), clamp(this.teeter, 0, 1));
    if (def.idleExtra) pose = def.idleExtra(pose, this, spd);
    return { pose, sharp: 14 };
  }

  dispose() {
    this.w.scene.remove(this.rig.root);
  }
}
