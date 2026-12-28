// Petits sons synthétisés, sans fichier. Démarre au premier contact (règle d'iOS).
import { save } from './save.js';
let ctx = null, out = null;
const last = {};
export function unlockAudio() {
  if (!save.sound) return;
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.32; const cp = ctx.createDynamicsCompressor(); out.connect(cp); cp.connect(ctx.destination); }
    if (ctx.state !== 'running') ctx.resume();
  } catch { ctx = null; }
}
function tone(f, { to = f, d = 0.14, v = 0.5, type = 'sine', at = 0 } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02);
}
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047];
const SOUNDS = {
  tap: () => tone(520, { to: 620, d: 0.06, v: 0.2 }),
  no: () => tone(190, { to: 140, d: 0.13, v: 0.35, type: 'triangle' }),
  summon: () => { tone(300, { to: 620, d: 0.13, v: 0.4 }); tone(780, { d: 0.12, v: 0.2, at: 0.07 }); },
  place: () => { tone(240, { to: 130, d: 0.12, v: 0.6 }); tone(700, { d: 0.05, v: 0.12 }); },
  merge: (lv = 2) => [0, 2, 4].forEach((k, i) => tone(SCALE[Math.min(10, lv + k)], { d: 0.32, v: 0.36, at: i * 0.055 })),
  upgrade: () => { tone(440, { to: 660, d: 0.12, v: 0.35 }); tone(880, { d: 0.18, v: 0.22, at: 0.08 }); },
  kill: () => tone(SCALE[3 + Math.floor(Math.random() * 5)] * 0.75, { to: 180, d: 0.08, v: 0.16, type: 'triangle' }),
  blast: () => tone(130, { to: 48, d: 0.24, v: 0.5, type: 'triangle' }),
  zap: () => tone(1300, { to: 420, d: 0.07, v: 0.09, type: 'sawtooth' }),
  leak: () => { tone(210, { to: 75, d: 0.32, v: 0.7, type: 'triangle' }); },
  boss: () => { tone(98, { to: 82, d: 0.8, v: 0.6, type: 'triangle' }); tone(147, { to: 123, d: 0.8, v: 0.3, at: 0.18, type: 'triangle' }); },
  bossDown: () => [392, 523, 659, 784].forEach((f, i) => tone(f, { d: 0.45, v: 0.35, at: i * 0.08 })),
  wave: () => { tone(330, { d: 0.12, v: 0.3 }); tone(494, { d: 0.2, v: 0.3, at: 0.1 }); },
  clear: () => [392, 494, 587].forEach((f, i) => tone(f, { d: 0.22, v: 0.28, at: i * 0.07 })),
  over: () => [392, 330, 262, 196].forEach((f, i) => tone(f, { d: 0.42, v: 0.35, at: i * 0.15 })),
  unlock: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { d: 0.6, v: 0.3, at: i * 0.09 })),
};
const GAP = { kill: 45, blast: 70, zap: 90 };
export function play(name, arg) {
  if (!save.sound || !ctx || ctx.state !== 'running') return;
  const now = performance.now();
  if (now - (last[name] || 0) < (GAP[name] || 20)) return;
  last[name] = now;
  SOUNDS[name](arg);
}
