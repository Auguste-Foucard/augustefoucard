// Simulation du duel : coups, projectiles, zones au sol, KO, réapparition, effets de caméra.
import { CHAR_SCALE, ARENA } from './config.js';
import { tuning } from './tuning.js';
import { clamp, sdRoundRect, rand } from './util.js';

export class World {
  constructor({ scene, vfx, audio, camera, hud }) {
    this.scene = scene;
    this.vfx = vfx;
    this.audio = audio;
    this.camera = camera;
    this.hud = hud;
    this.fighters = [];
    this.projectiles = [];
    this.zones = [];
    this.frame = 0;
    this.paused = false;
    this.match = { running: false, mode: 'cpu', over: false };
    this.training = { noCooldown: false, infiniteUlt: false, showHitboxes: false, dummy: 'idle', dummyPercent: 0, lockPercent: false };
    this.timeScaleVis = 1;
    this.slowmo = 0;
    this.events = [];
    this.listeners = {};
  }

  on(evt, fn) { (this.listeners[evt] ||= []).push(fn); }
  emit(evt, ...a) { (this.listeners[evt] || []).forEach((f) => f(...a)); }

  add(f) {
    this.fighters.push(f);
    if (this.fighters.length === 2) { this.fighters[0].opp = this.fighters[1]; this.fighters[1].opp = this.fighters[0]; }
  }

  clear() {
    this.fighters.forEach((f) => f.dispose());
    this.fighters = [];
    this.projectiles.forEach((p) => p.fx && p.fx.dispose());
    this.projectiles = [];
    this.zones.forEach((z) => z.fx && z.fx.dispose());
    this.zones = [];
    this.vfx.clearTransient();
  }

  /* ---------- Pas de simulation ---------- */
  step(inputs) {
    this.frame++;
    for (let i = 0; i < this.fighters.length; i++) this.fighters[i].step(inputs[i]);
    this.stepProjectiles();
    this.stepZones();
    this.separate();
  }

  /** Les deux combattants se repoussent doucement (pas d'interpénétration). */
  separate() {
    const [a, b] = this.fighters;
    if (!a || !b || !a.visible || !b.visible) return;
    if (a.state === 'ko' || b.state === 'ko' || a.state === 'respawn' || b.state === 'respawn') return;
    if (Math.abs(a.pos.y - b.pos.y) > 1.2) return;
    const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z;
    const d = Math.hypot(dx, dz), min = a.radius + b.radius;
    if (d < min && d > 1e-4) {
      const push = (min - d) * 0.5;
      const nx = dx / d, nz = dz / d;
      a.pos.x -= nx * push; a.pos.z -= nz * push;
      b.pos.x += nx * push; b.pos.z += nz * push;
    }
  }

  /* ---------- Coups ---------- */
  hit(a, t, h) {
    if (!t || !t.hittable()) return null;
    const G = tuning.global;
    h = { ...h };
    if (h.dirX == null) { const dx = t.pos.x - a.pos.x, dz = t.pos.z - a.pos.z, l = Math.hypot(dx, dz) || 1; h.dirX = dx / l; h.dirZ = dz / l; }
    else { const l = Math.hypot(h.dirX, h.dirZ); if (l > 1e-5) { h.dirX /= l; h.dirZ /= l; } else { h.dirX = Math.sin(a.yaw); h.dirZ = Math.cos(a.yaw); } }
    // Contre (parade) : la compétence défensive intercepte le coup
    if (t.move && t.move.def.parry && t.move.data.parryActive) {
      const r = t.move.def.parry(t, a, h, this);
      if (r) return 'countered';
    }
    // Usure : un même coup répété perd en efficacité
    let stale = 1;
    if (h.moveId && !h.noStale) {
      const n = a.stale.filter((s) => s === h.moveId).length;
      stale = 1 - G.staleFactor * n;
    }
    if (a.def.modHit) a.def.modHit(a, h, this);
    let dmg = Math.round(h.damage * stale * 10) / 10;
    // Armure frontale (charge au bouclier) : les coups de face sont encaissés
    const fromFront = t.frontArmor && (Math.sin(t.yaw) * -h.dirX + Math.cos(t.yaw) * -h.dirZ) > 0.25;
    // Armure : encaisse sans être éjecté (sauf coups puissants)
    if ((t.armor > 0 || fromFront) && !h.ult) {
      t.percent += dmg * 0.6;
      t.flash = 0.8;
      a.hitstop = t.hitstop = 4;
      this.vfx.impact(t, h.element || 'neutral', 0.5, h, a);
      this.audio.play('armor', { pan: t.panX() });
      this.afterHit(a, t, dmg * 0.6, h);
      return 'armor';
    }
    t.percent = Math.min(999, t.percent + dmg);
    if (this.training.lockPercent && this.match.mode === 'training' && t.dummy) t.percent = this.training.dummyPercent;
    const kb = t.receive({ ...h, kbBase: h.kbBase * (0.85 + 0.15 * stale), kbGrowth: h.kbGrowth * stale }, a);
    // Gel de l'impact : plus fort pour les coups lourds
    const hs = Math.round(((h.hitstop != null ? h.hitstop : 4 + dmg * 0.35) + Math.min(8, kb * 0.25)) * G.hitstopScale);
    t.hitstop = hs;
    if (!h.projectile) a.hitstop = hs;
    t.flash = 1;
    t.lastHitBy = a;
    if (h.status && h.status.slow) t.addStatus('slow', { amt: h.status.slow, t: h.status.dur });
    if (h.status && h.status.burn) t.addStatus('burn', { amt: h.status.burn, t: h.status.dur, every: 0.35, acc: 0, tick: burnTick });
    const strength = clamp(kb / 14, 0.2, 1.6);
    this.vfx.impact(t, h.element || 'neutral', strength, h, a);
    if (kb > 11) this.vfx.launchTrail(t, h.element || 'neutral', strength);
    this.audio.play(h.sfx || 'hit', { pan: t.panX(), gain: 0.7 + strength * 0.35, pitch: 1.15 - strength * 0.2 });
    if (strength > 0.8) this.audio.play('impactBass', { gain: Math.min(1, strength * 0.7) });
    this.shake((h.shake != null ? h.shake : 0.08 + strength * 0.22) * G.shakeScale, 0.12 + strength * 0.15);
    this.vibrate(t, a, strength);
    this.afterHit(a, t, dmg, h);
    a.stale.push(h.moveId || 'x');
    if (a.stale.length > 6) a.stale.shift();
    this.emit('hit', { a, t, dmg, kb, strength, h });
    return 'hit';
  }

  afterHit(a, t, dmg, h) {
    const G = tuning.global;
    a.addUlt(dmg * G.ultChargeDeal * (h.ult ? 0 : 1));
    t.addUlt(dmg * G.ultChargeTake);
    a.stats_.dealt += dmg; a.stats_.hits++;
    t.stats_.taken += dmg;
    a.stats_.maxCombo = Math.max(a.stats_.maxCombo, t.combo.hits);
    if (a.def.onLanded) a.def.onLanded(a, t, h, this);
  }

  vibrate(t, a, s) {
    const ms = Math.round(20 + s * 50);
    for (const f of [t, a]) {
      if (f.input && f.input.rumble) f.input.rumble(f === t ? s : s * 0.5, ms);
    }
  }

  /* ---------- Projectiles ---------- */
  spawnProjectile(o) {
    const p = {
      owner: o.owner, kind: o.kind, x: o.x, y: o.y, z: o.z, vx: o.vx, vz: o.vz, vy: o.vy || 0,
      radius: o.radius || 0.35, travelled: 0, range: o.range || 8, hit: o.hit, dead: false, age: 0,
      onEnd: o.onEnd, onStep: o.onStep, data: o.data || {}, gravity: o.gravity || 0,
    };
    p.fx = this.vfx.projectile(p);
    this.projectiles.push(p);
    return p;
  }

  stepProjectiles() {
    for (const p of this.projectiles) {
      if (p.dead) continue;
      p.age++;
      const dt = 1 / 60;
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      p.travelled += Math.hypot(p.vx, p.vz) * dt;
      if (p.onStep) p.onStep(p, this);
      const t = p.owner.opp;
      if (t && t.hittable()) {
        const dx = t.pos.x - p.x, dz = t.pos.z - p.z;
        const dy = p.y - (t.pos.y + 0.6);
        if (Math.hypot(dx, dz) < p.radius + t.radius && Math.abs(dy) < 1.0) {
          const l = Math.hypot(p.vx, p.vz) || 1;
          const res = this.hit(p.owner, t, { ...p.hit, dirX: p.vx / l, dirZ: p.vz / l, projectile: true, moveId: p.kind });
          if (res === 'countered') continue; // renvoyé
          this.killProjectile(p, true);
          continue;
        }
      }
      // Collision entre projectiles adverses : ils s'annulent
      for (const q of this.projectiles) {
        if (q === p || q.dead || q.owner === p.owner) continue;
        if (Math.hypot(q.x - p.x, q.z - p.z) < p.radius + q.radius) {
          this.killProjectile(p, true); this.killProjectile(q, true);
          this.audio.play('clash');
          break;
        }
      }
      if (!p.dead && (p.travelled >= p.range || p.y < -3)) this.killProjectile(p, false);
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  killProjectile(p, impact) {
    if (p.dead) return;
    p.dead = true;
    if (p.onEnd) p.onEnd(p, this, impact);
    if (p.fx) p.fx.end(impact);
  }

  /** Renvoie un projectile (contre-attaque). */
  reflect(p, newOwner) {
    p.owner = newOwner;
    p.vx *= -1.25; p.vz *= -1.25;
    p.travelled = 0;
    if (p.fx && p.fx.retint) p.fx.retint(newOwner);
  }

  /* ---------- Zones au sol ---------- */
  spawnZone(o) {
    const z = { ...o, t: 0, life: Math.round(o.duration * 60), dead: false, data: {} };
    z.fx = this.vfx.zone(z);
    // Les petites traînées de glace ne s'empilent pas à l'infini
    if (z.small) {
      const smalls = this.zones.filter((q) => q.small && q.owner === z.owner);
      if (smalls.length > 14) this.killZone(smalls[0]);
    }
    this.zones.push(z);
    return z;
  }
  stepZones() {
    for (const z of this.zones) {
      z.t++;
      if (z.update) z.update(z, this);
      if (z.t >= z.life) this.killZone(z);
    }
    this.zones = this.zones.filter((z) => !z.dead);
  }
  killZone(z) {
    if (z.dead) return;
    z.dead = true;
    if (z.onEnd) z.onEnd(z, this);
    if (z.fx) z.fx.end();
  }
  iceAt(x, z) {
    for (const q of this.zones) {
      if (q.kind !== 'ice' || q.dead) continue;
      const fade = q.life - q.t;
      if (fade < 10) continue;
      if ((x - q.x) ** 2 + (z - q.z) ** 2 < q.radius * q.radius) return q;
    }
    return null;
  }
  insideArena(x, z, margin = 0) { return sdRoundRect(x, z, ARENA.hw, ARENA.hd, ARENA.r) < -margin; }

  /* ---------- KO ---------- */
  onFallStart(f) {
    const decisive = f.stocks <= 1 && this.match.mode !== 'training';
    this.emit('fall', f, decisive);
    if (decisive) { this.slowmo = 1.1; this.camera.focusOn(f, 1.2); }
  }

  onKO(f) {
    if (f.state === 'ko') return;
    f.interrupt();
    f.setState('ko');
    f.visible = false;
    f.rig.setVisible(false);
    const killer = f.opp;
    if (killer && this.match.mode !== 'training') killer.stats_.kos++;
    this.vfx.koBlast(f);
    this.audio.play('ko');
    this.shake(0.6 * tuning.global.shakeScale, 0.5);
    this.flashScreen('#ffffff', 0.25);
    if (f.input && f.input.rumble) f.input.rumble(1, 300);
    if (this.match.mode !== 'training') f.stocks--;
    this.emit('ko', f, killer);
    if (f.stocks <= 0 && this.match.mode !== 'training') {
      this.match.over = true;
      this.emit('matchEnd', killer, f);
      return;
    }
    f.respawnIn = this.match.mode === 'training' ? 40 : 75;
  }

  updateRespawns() {
    for (const f of this.fighters) {
      if (f.state === 'ko' && f.respawnIn > 0 && !this.match.over) {
        f.respawnIn--;
        if (f.respawnIn === 0) this.respawn(f);
      }
    }
  }

  respawn(f) {
    const o = f.opp;
    // Réapparition du côté opposé à l'adversaire
    const side = o && o.pos.x > 0 ? -1 : 1;
    f.place(side * ARENA.hw * 0.45, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2);
    f.pos.y = 2.6; f.prevPos.y = 2.6; f.percent = this.match.mode === 'training' && f.dummy ? this.training.dummyPercent : 0;
    f.dispPercent = f.percent;
    f.visible = true; f.rig.setVisible(true);
    f.rig.spinX = f.rig.spinZ = 0;
    f.rig.root.scale.setScalar(CHAR_SCALE);
    f.status = {};
    f.combo = { hits: 0, start: 0, mul: 1, last: -999 };
    f.setState('respawn');
    f.invuln = 60;
    this.vfx.respawn(f);
    this.audio.play('respawn');
    this.emit('respawn', f);
  }

  /* ---------- Caméra & écran ---------- */
  shake(a, d) { this.camera.shake(a, d); }
  flashScreen(color, a) { this.emit('flash', color, a); }
  cinematic(f, d) { this.camera.focusOn(f, d, 0.12); this.emit('cinematic', f, d); }
  onMoveStart(f, m) {
    this.emit('move', f, m);
    if (m.def.tags && m.def.tags.includes('strong')) this.vfx.telegraph(f, m);
  }
  onComboBreak(f) {
    this.vfx.comboBreak(f);
    this.audio.play('break');
    this.emit('break', f);
  }
}

function burnTick(f, s) {
  s.acc += 1 / 60;
  if (s.acc >= s.every) {
    s.acc = 0;
    f.percent = Math.min(999, f.percent + s.amt);
    f.flash = Math.max(f.flash, 0.35);
    f.w.vfx.burnPuff(f);
  }
}
