// Adversaire contrôlé par l'ordinateur : lit la situation avec un temps de réaction, choisit une compétence
// selon la distance et le kit, esquive les attaques puissantes annoncées, évite les bords et se rattrape.
import { ARENA } from './config.js';
import { sdRoundRect, sdRoundRectNormal, rand, clamp, wrapAngle } from './util.js';

export const DIFFICULTY = {
  facile: { label: 'Apprenti', react: 22, aggro: 0.35, dodge: 0.15, recover: 0.55, combo: 0.2, mistake: 0.3, spacing: 0.6 },
  normal: { label: 'Duelliste', react: 12, aggro: 0.6, dodge: 0.5, recover: 0.9, combo: 0.55, mistake: 0.12, spacing: 0.85 },
  difficile: { label: 'Champion', react: 6, aggro: 0.8, dodge: 0.85, recover: 1, combo: 0.9, mistake: 0.03, spacing: 1 },
};

const empty = () => ({ mx: 0, mz: 0, sx: 0, sy: 0, pressed: {}, held: {} });

/** Profil tactique déduit du kit : portée utile de chaque compétence. */
function profile(f) {
  const k = f.kit, P = {};
  for (const s of ['basic', 's1', 's2', 's3', 'ult']) {
    const m = k[s]; if (!m) continue;
    const p = m.params || {};
    const tags = m.tags || [];
    let lo = 0, hi = p.range || 1.5;
    if (tags.includes('projectile')) { lo = 2.2; hi = Math.min(p.range || 8, 8); }
    if (tags.includes('zone')) { lo = 0; hi = (p.distance || 0) + (p.radius || 1.5); }
    if (tags.includes('counter')) { lo = 0; hi = 2.2; }
    if (s === 'ult') { lo = 0; hi = Math.max(3, p.radius || p.range || 4); }
    if (f.def.id === 'berserker' && s === 's3') { lo = 1.5; hi = 4.6; }
    if (f.def.id === 'mushroom' && s === 's3') { lo = 1.2; hi = 5; }
    if (f.def.id === 'queen' && s === 's3') { hi = Math.max(hi, 1.8); }
    P[s] = { lo, hi, tags };
  }
  return P;
}

export class CPU {
  constructor(f, level = 'normal') {
    this.f = f;
    this.setLevel(level);
    this.t = 0;
    this.plan = null;        // { key, hold, until }
    this.wander = { x: 0, z: 0, t: 0 };
    this.reactQ = [];        // perceptions retardées
    this.cool = 0;
    this.prof = null;
  }
  setLevel(level) { this.level = level; this.L = DIFFICULTY[level] || DIFFICULTY.normal; }

  /** Ce que l'IA « voit » : l'état de l'adversaire avec un léger retard. */
  perceive() {
    const o = this.f.opp;
    this.reactQ.push({ x: o.pos.x, z: o.pos.z, state: o.state, move: o.move, moveFrame: o.move ? o.move.frame : 0, vis: o.visible });
    while (this.reactQ.length > this.L.react) this.reactQ.shift();
    return this.reactQ[0];
  }

  read() {
    const f = this.f, o = f.opp, L = this.L, w = f.w;
    const out = empty();
    this.t++;
    if (!this.prof) this.prof = profile(f);
    if (!o || !w.match.running) return out;
    const seen = this.perceive();
    const dx = seen.x - f.pos.x, dz = seen.z - f.pos.z;
    const dist = Math.hypot(dx, dz) || 1e-3;
    const toO = { x: dx / dist, z: dz / dist };
    const sd = sdRoundRect(f.pos.x, f.pos.z, ARENA.hw, ARENA.hd, ARENA.r);
    const center = { x: -f.pos.x, z: -f.pos.z };
    const cl = Math.hypot(center.x, center.z) || 1;
    center.x /= cl; center.z /= cl;

    // Rattrapage : en chute ou projeté hors de l'arène, dash vers le centre
    if (f.state === 'fall' || (f.airborne && sd > 0.1)) {
      out.mx = center.x; out.mz = center.z;
      if (!f.airDashUsed && Math.random() < L.recover * 0.25) out.pressed.dash = true;
      return out;
    }
    if (f.state === 'tumble') { out.mx = center.x; out.mz = center.z; return out; }

    // Continuer une compétence qui se charge (maintien)
    if (this.plan && this.plan.hold > 0 && f.move && f.move.id === this.plan.key) {
      this.plan.hold--;
      out.held[this.plan.key] = true;
      out.mx = toO.x * 0.6; out.mz = toO.z * 0.6;
      return out;
    }
    this.plan = null;
    if (f.state === 'action' || f.state === 'dash' || f.state === 'hitstun' || f.state === 'respawn' || f.state === 'ko') {
      // Enchaînement : la base se chaîne si on appuie pendant l'action
      if (f.state === 'action' && f.move && f.move.id === 'basic' && dist < 1.8 && Math.random() < L.combo * 0.2) out.pressed.basic = true;
      return out;
    }
    if (!seen.vis || o.state === 'ko') return this.idleWander(out, center, sd);

    // Esquive des attaques puissantes annoncées
    const threat = seen.move && seen.move.def.tags && seen.move.def.tags.includes('strong') && seen.moveFrame < (seen.move.p ? seen.move.p.startup || 20 : 20);
    if (threat && dist < 5 && f.canUse('dash') && Math.random() < L.dodge * 0.25) {
      // De côté et vers le centre, jamais vers le vide
      const side = { x: -toO.z, z: toO.x };
      if (side.x * center.x + side.z * center.z < 0) { side.x *= -1; side.z *= -1; }
      out.mx = side.x * 0.7 + center.x * 0.5 - toO.x * 0.3; out.mz = side.z * 0.7 + center.z * 0.5 - toO.z * 0.3;
      out.pressed.dash = true;
      return out;
    }
    // Projectile en approche
    for (const p of w.projectiles) {
      if (p.owner === f || p.dead) continue;
      const px = f.pos.x - p.x, pz = f.pos.z - p.z, pd = Math.hypot(px, pz);
      const pv = Math.hypot(p.vx, p.vz) || 1;
      const closing = (px * p.vx + pz * p.vz) / (pd * pv);
      if (pd < 4 && closing > 0.85 && Math.random() < L.dodge * 0.18) {
        if (f.def.id === 'mushroom' && f.canUse('s2') && Math.random() < 0.6) { out.pressed.s2 = true; return out; }
        const side = { x: -p.vz / pv, z: p.vx / pv };
        if (side.x * center.x + side.z * center.z < 0) { side.x *= -1; side.z *= -1; }
        out.mx = side.x; out.mz = side.z;
        if (f.canUse('dash') && Math.random() < 0.5) out.pressed.dash = true;
        return out;
      }
    }

    if (this.cool > 0) this.cool--;
    // Choix d'une compétence
    if (this.cool <= 0 && Math.random() < L.aggro * 0.22) {
      const key = this.pick(dist, o);
      if (key) {
        out.mx = toO.x; out.mz = toO.z;
        // Erreurs volontaires aux niveaux faciles
        if (Math.random() < L.mistake) { out.mx += rand(-0.8, 0.8); out.mz += rand(-0.8, 0.8); }
        out.pressed[key] = true; out.held[key] = true;
        this.plan = { key, hold: this.holdFor(key, dist) };
        this.cool = Math.round(rand(6, 22) / (0.5 + L.aggro));
        return out;
      }
    }

    // Déplacement : approche, maintien de distance, évitement des bords
    const pref = this.preferredRange();
    let mx = 0, mz = 0;
    if (dist > pref + 0.4) { mx = toO.x; mz = toO.z; }
    else if (dist < pref - 0.6) { mx = -toO.x * 0.8; mz = -toO.z * 0.8; }
    // Tourner autour de l'adversaire
    this.wander.t--;
    if (this.wander.t <= 0) { this.wander.t = Math.round(rand(30, 90)); this.wander.s = Math.random() < 0.5 ? -1 : 1; }
    mx += -toO.z * 0.45 * this.wander.s; mz += toO.x * 0.45 * this.wander.s;
    // Bord proche : on revient vers le centre
    if (sd > -1.3) { const k = clamp((sd + 1.3) / 1.0, 0, 1) * 1.6; mx += center.x * k; mz += center.z * k; }
    // Glace ennemie : on en sort
    const ice = w.iceAt(f.pos.x, f.pos.z);
    if (ice && f.def.id !== 'queen') { const ix = f.pos.x - ice.x, iz = f.pos.z - ice.z, il = Math.hypot(ix, iz) || 1; mx += ix / il * 0.8; mz += iz / il * 0.8; }
    const l = Math.hypot(mx, mz);
    if (l > 0.05) { out.mx = mx / Math.max(1, l); out.mz = mz / Math.max(1, l); }
    // Approche rapide en dash de temps en temps
    if (dist > 5 && f.canUse('dash') && Math.random() < L.aggro * 0.01 && sd < -1.5) out.pressed.dash = true;
    return out;
  }

  preferredRange() {
    const id = this.f.def.id;
    if (id === 'queen') return 1.6;
    if (id === 'berserker') return 1.1;
    return 1.5;
  }

  holdFor(key, dist) {
    const f = this.f;
    if (f.def.id === 'queen' && key === 's3') return Math.round(rand(8, 45) * (dist < 1.6 ? 0.5 : 1));
    return 6;
  }

  pick(dist, o) {
    const f = this.f, P = this.prof, L = this.L;
    const cands = [];
    const add = (k, wgt) => { if (P[k] && f.canUse(k) && dist >= P[k].lo && dist <= P[k].hi * L.spacing + 0.3) cands.push([k, wgt]); };
    const oPct = o.percent;
    add('basic', 3);
    add('s1', 1.6);
    add('s2', f.def.id === 'mushroom' ? (o.state === 'action' ? 2.5 : 0.25) : 1.2);
    add('s3', oPct > 70 ? 2.6 : 1.0);
    // L'ultime est gardé pour les bons moments
    if (f.canUse('ult') && (oPct > 60 || Math.random() < 0.15)) add('ult', 3);
    // Tenter d'achever près du bord
    const osd = sdRoundRect(o.pos.x, o.pos.z, ARENA.hw, ARENA.hd, ARENA.r);
    if (osd > -1.5 && oPct > 50) cands.forEach((c) => { if (c[0] === 's3' || c[0] === 'ult') c[1] *= 2; });
    if (!cands.length) return null;
    let tot = cands.reduce((s, c) => s + c[1], 0), r = Math.random() * tot;
    for (const [k, wgt] of cands) { r -= wgt; if (r <= 0) return k; }
    return cands[0][0];
  }

  idleWander(out, center, sd) {
    if (sd > -2) { out.mx = center.x * 0.6; out.mz = center.z * 0.6; }
    return out;
  }
}

/** Mannequin d'entraînement : immobile, en mouvement, ou piloté par l'IA. */
export class Dummy {
  constructor(f) { this.f = f; this.mode = 'idle'; this.t = 0; this.cpu = new CPU(f, 'normal'); }
  read() {
    const f = this.f, out = empty();
    this.t++;
    if (this.mode === 'cpu') return this.cpu.read();
    const sd = sdRoundRect(f.pos.x, f.pos.z, ARENA.hw, ARENA.hd, ARENA.r);
    if (f.state === 'fall' || (f.airborne && sd > 0.1)) {
      const cl = Math.hypot(f.pos.x, f.pos.z) || 1;
      out.mx = -f.pos.x / cl; out.mz = -f.pos.z / cl;
      if (this.mode !== 'idle' && !f.airDashUsed) out.pressed.dash = true;
      return out;
    }
    if (this.mode === 'move') {
      const s = Math.sin(this.t / 70);
      out.mx = s; out.mz = Math.cos(this.t / 110) * 0.4;
      if (sd > -1) { const cl = Math.hypot(f.pos.x, f.pos.z) || 1; out.mx = -f.pos.x / cl; out.mz = -f.pos.z / cl; }
    }
    if (this.mode === 'dodge' && f.opp && f.opp.move && f.opp.move.frame < 4 && f.canUse('dash')) {
      const dx = f.pos.x - f.opp.pos.x, dz = f.pos.z - f.opp.pos.z, l = Math.hypot(dx, dz) || 1;
      if (l < 3.5) { out.mx = -dz / l; out.mz = dx / l; out.pressed.dash = true; }
    }
    return out;
  }
}
