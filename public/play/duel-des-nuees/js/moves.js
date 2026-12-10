// Briques communes aux compétences : zone de frappe au corps à corps, poussée, direction.
import { clamp } from './util.js';

export const fwd = (f) => ({ x: Math.sin(f.yaw), z: Math.cos(f.yaw) });

/** Impulsion dans la direction du regard (u/s). */
export function lunge(f, speed) {
  const d = fwd(f);
  f.vel.x += d.x * speed;
  f.vel.z += d.z * speed;
}

/**
 * Frappe au corps à corps en arc devant le personnage.
 * o: { range, arc (degrés), offset, height, damage..., dirMode: 'fwd'|'radial' }
 * Les valeurs absentes sont lues dans les paramètres de la compétence (m.p).
 */
export function melee(w, f, m, o = {}) {
  const t = f.opp;
  const p = m.p;
  const d = fwd(f);
  const off = o.offset || 0;
  // Mode entraînement : visualisation de la zone de frappe
  if (w.training.showHitboxes && !m.data.__hb && w.vfx.hitboxArc) {
    m.data.__hb = true;
    w.vfx.hitboxArc(f.pos.x + d.x * off, f.pos.z + d.z * off, Math.atan2(d.x, d.z), (o.range != null ? o.range : p.range), o.arc != null ? o.arc : p.arc || 120);
  }
  if (!t || m.hitIds.has(t.id) || !t.hittable()) return false;
  const cx = f.pos.x + d.x * off, cz = f.pos.z + d.z * off;
  const dx = t.pos.x - cx, dz = t.pos.z - cz;
  const dist = Math.hypot(dx, dz);
  const range = (o.range != null ? o.range : p.range) + t.radius;
  if (dist > range) return false;
  const dy = t.pos.y - f.pos.y;
  if (dy > (o.height || 1.35) || dy < -0.9) return false;
  if (dist > 0.35) {
    const arc = ((o.arc != null ? o.arc : p.arc || 120) * Math.PI) / 360;
    const dot = (dx * d.x + dz * d.z) / dist;
    if (dot < Math.cos(arc)) return false;
  }
  m.hitIds.add(t.id);
  let dirX = d.x, dirZ = d.z;
  if (o.dirMode === 'radial' && dist > 0.05) { dirX = dx / dist; dirZ = dz / dist; }
  else if (dist > 0.05) {
    // Mélange direction du regard / position relative : plus naturel et lisible
    const k = 0.35;
    dirX = d.x * (1 - k) + (dx / dist) * k; dirZ = d.z * (1 - k) + (dz / dist) * k;
    const l = Math.hypot(dirX, dirZ) || 1; dirX /= l; dirZ /= l;
  }
  const res = w.hit(f, t, {
    damage: o.damage != null ? o.damage : p.damage,
    kbBase: o.kbBase != null ? o.kbBase : p.kbBase,
    kbGrowth: o.kbGrowth != null ? o.kbGrowth : p.kbGrowth,
    angle: o.angle != null ? o.angle : p.angle,
    hitstop: o.hitstop != null ? o.hitstop : p.hitstop,
    dirX, dirZ,
    element: o.element, sfx: o.sfx, shake: o.shake, strong: o.strong, status: o.status,
    moveId: m.id, stunMul: o.stunMul, carry: o.carry,
  });
  return res;
}

export const frames = (s) => Math.round(s * 60);
export const secs = (f) => f / 60;
export const pct = (v) => clamp(v, 0, 1);
