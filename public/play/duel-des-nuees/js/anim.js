// Outils de poses et locomotion procédurale (attente vivante, marche sans glissement des pieds).
import { lerp, clamp, easeInOut } from './util.js';

/** Interpole deux poses partielles (articulations absentes = 0). */
export function mix(a, b, t) {
  const out = {};
  for (const k in a) if (k !== 'hy') out[k] = b[k] ? [lerp(a[k][0] || 0, b[k][0] || 0, t), lerp(a[k][1] || 0, b[k][1] || 0, t), lerp(a[k][2] || 0, b[k][2] || 0, t)] : [(a[k][0] || 0) * (1 - t), (a[k][1] || 0) * (1 - t), (a[k][2] || 0) * (1 - t)];
  for (const k in b) if (k !== 'hy' && !a[k]) out[k] = [(b[k][0] || 0) * t, (b[k][1] || 0) * t, (b[k][2] || 0) * t];
  out.hy = lerp(a.hy || 0, b.hy || 0, t);
  return out;
}
/** Additionne b à a (couches d'animation). */
export function add(a, b, w = 1) {
  const out = { ...a };
  for (const k in b) {
    if (k === 'hy') { out.hy = (a.hy || 0) + b.hy * w; continue; }
    const x = a[k] || [0, 0, 0];
    out[k] = [(x[0] || 0) + (b[k][0] || 0) * w, (x[1] || 0) + (b[k][1] || 0) * w, (x[2] || 0) + (b[k][2] || 0) * w];
  }
  return out;
}
/** Images clés : keys = [[t, pose, ease?], ...] avec t croissant entre 0 et 1. */
export function kf(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, p0] = keys[i - 1];
      const [t1, p1, ease] = keys[i];
      const u = (t - t0) / Math.max(t1 - t0, 1e-5);
      return mix(p0, p1, (ease || easeInOut)(clamp(u, 0, 1)));
    }
  }
  return keys[keys.length - 1][1];
}

/**
 * Locomotion : attente qui respire et marche dont la phase suit la distance parcourue.
 * st: { speed (0..1), phase, t, turn }
 */
export function locomotion(style, st) {
  const s = clamp(st.speed, 0, 1.3);
  const ph = st.phase;
  const t = st.t;
  const br = Math.sin(t * style.breath * Math.PI * 2);
  const idleW = 1 - clamp(s * 2.2, 0, 1);
  const sway = Math.sin(t * 0.9) * 0.04;
  const A = style.legSwing * s, K = style.knee * s, Ar = style.armSwing * s;
  const sinp = Math.sin(ph), cosp = Math.cos(ph);
  const lean = style.lean * s;
  const pose = {
    hips: [lean * 0.4, Math.sin(ph) * style.twist * s * 0.6 + sway * idleW, Math.sin(ph) * 0.04 * s],
    spine: [lean * 0.5 + br * 0.015 * idleW, -Math.sin(ph) * style.twist * s, sway * 0.5 * idleW],
    chest: [lean * 0.3 + br * 0.03 * idleW, -Math.sin(ph) * style.twist * s * 0.5, 0],
    neck: [-lean * 0.6 - br * 0.02 * idleW, 0, -sway * 0.6 * idleW],
    head: [-lean * 0.3 + Math.sin(t * 0.7) * 0.03 * idleW, Math.sin(t * 0.5) * 0.12 * idleW + st.turn * 0.25, Math.sin(t * 0.63) * 0.04 * idleW],
    shL: [sinp * Ar - lean * 0.2, 0, br * 0.03 * idleW + style.armOut * s],
    shR: [-sinp * Ar - lean * 0.2, 0, -br * 0.03 * idleW - style.armOut * s],
    elL: [-(0.25 + Math.max(0, sinp) * 0.5) * s * style.elbow, 0, 0],
    elR: [-(0.25 + Math.max(0, -sinp) * 0.5) * s * style.elbow, 0, 0],
    legL: [-sinp * A - lean * 0.3, 0, 0.02 * idleW],
    legR: [sinp * A - lean * 0.3, 0, -0.02 * idleW],
    kneeL: [Math.max(0, cosp) * K + 0.05 * s, 0, 0],
    kneeR: [Math.max(0, -cosp) * K + 0.05 * s, 0, 0],
    footL: [sinp * A * 0.5 - Math.max(0, cosp) * K * 0.6, 0, 0],
    footR: [-sinp * A * 0.5 - Math.max(0, -cosp) * K * 0.6, 0, 0],
    hy: -Math.abs(sinp) * style.bob * s + style.bob * 0.5 * s + br * 0.012 * idleW,
  };
  return pose;
}

/** Réaction d'impact (tête et buste rejetés vers l'arrière, bras écartés). */
export function flinchPose(k) {
  return {
    spine: [-0.35 * k, 0, 0.1 * k],
    chest: [-0.25 * k, 0, 0],
    neck: [-0.2 * k, 0, 0],
    head: [-0.3 * k, 0, 0.15 * k],
    shL: [-0.6 * k, 0, 0.9 * k], shR: [-0.6 * k, 0, -0.9 * k],
    elL: [-0.5 * k, 0, 0], elR: [-0.5 * k, 0, 0],
    legL: [0.25 * k, 0, 0.15 * k], legR: [-0.15 * k, 0, -0.15 * k],
    kneeL: [0.4 * k, 0, 0], kneeR: [0.3 * k, 0, 0],
    hy: -0.04 * k,
  };
}
/** En vol après une éjection : corps groupé, membres qui battent. */
export function tumblePose(t) {
  const w = Math.sin(t * 22) * 0.25;
  return {
    spine: [0.55, 0, 0], chest: [0.3, 0, 0], neck: [0.2, 0, 0], head: [0.25, 0, 0],
    shL: [-2.2 + w, 0, 0.6], shR: [-2.2 - w, 0, -0.6],
    elL: [-0.9, 0, 0], elR: [-0.9, 0, 0],
    legL: [-1.1 - w, 0, 0.2], legR: [-0.9 + w, 0, -0.2],
    kneeL: [1.6, 0, 0], kneeR: [1.4, 0, 0],
  };
}
/** Chute dans le vide : bras en l'air, jambes qui pédalent. */
export function fallPose(t) {
  const w = Math.sin(t * 16);
  return {
    spine: [-0.3, 0, 0], head: [-0.5, 0, 0], neck: [-0.2, 0, 0],
    shL: [-2.8 + w * 0.3, 0, 0.5], shR: [-2.8 - w * 0.3, 0, -0.5],
    elL: [-0.3, 0, 0], elR: [-0.3, 0, 0],
    legL: [-0.6 + w * 0.6, 0, 0.15], legR: [-0.6 - w * 0.6, 0, -0.15],
    kneeL: [0.9 + w * 0.3, 0, 0], kneeR: [0.9 - w * 0.3, 0, 0],
  };
}
/** Au bord du vide : moulinets des bras, buste penché. */
export function teeterPose(t) {
  const w = t * 13;
  return {
    hips: [0.25, 0, 0], spine: [0.35, 0, Math.sin(w * 0.5) * 0.15], chest: [0.15, 0, 0],
    head: [0.2, 0, Math.sin(w * 0.5) * 0.2],
    shL: [Math.sin(w) * 1.2 - 1.2, 0, 1.2], shR: [Math.sin(w + 3) * 1.2 - 1.2, 0, -1.2],
    elL: [-0.3, 0, 0], elR: [-0.3, 0, 0],
    legL: [-0.5, 0, 0.1], kneeL: [0.6, 0, 0], legR: [0.25, 0, 0],
    hy: -0.03,
  };
}
/** Dash : profil fuselé, penché vers l'avant. */
export function dashPose(p) {
  return {
    hips: [0.5, 0, 0], spine: [0.35, 0, 0], chest: [0.2, 0, 0], neck: [-0.4, 0, 0], head: [-0.25, 0, 0],
    shL: [0.9, 0, 0.35], shR: [0.9, 0, -0.35], elL: [-0.3, 0, 0], elR: [-0.3, 0, 0],
    legL: [-0.9, 0, 0], kneeL: [1.1, 0, 0], legR: [0.7, 0, 0], kneeR: [0.4, 0, 0],
    hy: -0.08 + Math.sin(p * Math.PI) * 0.12,
  };
}
