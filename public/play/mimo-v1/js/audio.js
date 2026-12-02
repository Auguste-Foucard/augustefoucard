// Sons générés en direct (Web Audio) : mécaniques (moteur, vérin, servomoteur, tournevis, machine à coudre),
// matières (mousse écrasée, tissu), voix de Mimo (petites syllabes chantées), petite boîte à musique.
import { clamp, rand, lerp } from './util.js';

class Audio {
  constructor() { this.ctx = null; this.ok = false; this.music = 0.5; this.sfx = 0.85; }
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try { const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C(); } catch { return; }
    const c = this.ctx; this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    this.sBus = c.createGain(); this.sBus.gain.value = this.sfx; this.sBus.connect(this.master); this.mBus = c.createGain(); this.mBus.gain.value = this.music * 0.22; this.mBus.connect(this.master);
    const len = c.sampleRate * 1.5; this.nb = c.createBuffer(1, len, c.sampleRate); const d = this.nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.ok = true; if (c.state === 'suspended') c.resume().catch(() => {}); this.startMusic();
  }
  setVolumes(m, s) { this.music = m; this.sfx = s; if (this.ok) { this.mBus.gain.value = m * 0.22; this.sBus.gain.value = s; } }
  tone(f, t, vol, dur, type = 'sine', glide = 1, bus) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * glide), t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(bus || this.sBus); o.start(t); o.stop(t + dur + 0.05); }
  noise(t, dur, vol, freq, q = 1, type = 'bandpass', f2) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; f.type = type; f.frequency.setValueAtTime(freq, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); f.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(this.sBus); s.start(t, rand(0.5)); s.stop(t + dur + 0.05); }
  /** Moteur qui tourne : bourdonnement filtré qui monte puis redescend. */
  motor(t, dur, base = 70) { const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(base * 0.6, t); o.frequency.linearRampToValueAtTime(base, t + 0.25); o.frequency.setValueAtTime(base, t + dur - 0.3); o.frequency.linearRampToValueAtTime(base * 0.5, t + dur);
    f.type = 'lowpass'; f.frequency.value = 600; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.2); g.gain.setValueAtTime(0.09, t + dur - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur); o.connect(f); f.connect(g); g.connect(this.sBus); o.start(t); o.stop(t + dur + 0.1); this.noise(t, dur, 0.02, 1800, 0.8); }
  play(name, o = {}) {
    if (!this.ok) return; const t = this.ctx.currentTime + 0.005, k = o.k ?? 0.6, dur = o.dur ?? 1;
    switch (name) {
      case 'splat': this.noise(t, 0.18, 0.12 + k * 0.1, 500, 1.2, 'lowpass', 160); this.tone(180, t, 0.08 + k * 0.08, 0.12, 'sine', 0.4); this.noise(t + 0.03, 0.1, 0.05, 1600, 3, 'bandpass', 700); break;
      case 'screech': for (let i = 0; i < 3; i++) this.tone(rand(1700, 2600), t + i * 0.07, 0.05, 0.45, 'sawtooth', rand(0.7, 1.3)); this.noise(t, 0.5, 0.06, 4000, 4, 'bandpass', 2500); break;
      case 'drone': { const c = this.ctx; for (const f of [55, 58.3, 82.4]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.4); g.gain.linearRampToValueAtTime(0.0001, t + dur); const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 400; o.connect(fl); fl.connect(g); g.connect(this.sBus); o.start(t); o.stop(t + dur + 0.1); } break; }
      case 'punch': this.tone(lerp(120, 80, k), t, 0.16 + k * 0.14, 0.16, 'sine', 0.5); this.noise(t, 0.09, 0.07 + k * 0.08, 900, 0.8, 'lowpass', 220); this.noise(t, 0.04, 0.03, 3000, 1.5); break;
      case 'whistle': this.tone(2100, t, 0.05, 0.18, 'sine', 1.02); this.tone(2100, t + 0.22, 0.05, 0.35, 'sine', 0.98); break;
      case 'rim': this.tone(520, t, 0.06, 0.3, 'triangle', 0.97); this.tone(1310, t, 0.025, 0.25, 'sine'); break;
      case 'swish': this.noise(t, 0.35, 0.07, 2500, 0.6, 'bandpass', 900); this.tone(990, t + 0.05, 0.03, 0.3, 'sine'); break;
      case 'smack': this.noise(t, 0.05, 0.12 + k * 0.1, 2400, 1.2, 'bandpass', 800); this.tone(lerp(300, 180, k), t, 0.12 + k * 0.1, 0.12, 'triangle', 0.6); break;
      case 'roll': this.noise(t, 1.6, 0.025 + k * 0.03, 260, 0.6, 'lowpass', 140); break;
      case 'pins': for (let i = 0; i < 3 + k * 4; i++) { const u = t + rand(0, 0.12); this.tone(rand(700, 1100), u, 0.03 + k * 0.03, 0.12, 'triangle', 0.8); this.noise(u, 0.05, 0.03, 2200, 2); } break;
      case 'flip': this.tone(240, t, 0.07, 0.06, 'square', 0.7); this.noise(t, 0.04, 0.05, 1400, 1.5); break;
      case 'bump': this.tone(lerp(600, 900, k), t, 0.07, 0.15, 'sine', 1.3); this.tone(lerp(1200, 1800, k), t + 0.02, 0.03, 0.1, 'triangle'); break;
      case 'plunger': this.noise(t, 0.12, 0.08, 1200, 1, 'bandpass', 300); this.tone(180, t, 0.08, 0.1, 'sine', 0.6); break;
      case 'tick': this.tone(1800, t, 0.03, 0.03, 'square'); break;
      case 'click': this.tone(1400, t, 0.06, 0.04, 'square'); this.tone(700, t + 0.02, 0.05, 0.05, 'triangle'); break;
      case 'tap': this.tone(900, t, 0.05, 0.06, 'triangle'); break;
      case 'touch': this.tone(520, t, 0.08, 0.1, 'sine', 1.4); break;
      case 'pop': this.tone(600, t, 0.1, 0.08, 'sine', 1.8); break;
      case 'whoosh': this.noise(t, 0.3, 0.08, 1200, 0.7, 'bandpass', 3000); break;
      case 'squish': this.tone(lerp(170, 90, k), t, 0.1 + k * 0.15, 0.14, 'sine', 0.55); this.noise(t, 0.08, 0.04 + k * 0.07, 700, 1, 'lowpass', 250); break;
      case 'soft': this.tone(220, t, 0.05 + k * 0.05, 0.07, 'triangle', 0.7); break;
      case 'thump': this.tone(lerp(130, 70, k), t, 0.2 + k * 0.2, 0.22, 'sine', 0.5); this.noise(t, 0.1, 0.06 + k * 0.08, 500, 0.8, 'lowpass', 150); break;
      case 'motor': this.motor(t, dur); break;
      case 'servo': for (let i = 0; i < 3; i++) this.tone(320 + i * 60, t + i * 0.12, 0.04, 0.12, 'square', 1.3); break;
      case 'hiss': this.noise(t, 0.5, 0.08, 5000, 0.6, 'highpass', 2500); break;
      case 'screw': for (let i = 0; i < 10; i++) { this.tone(rand(1800, 2400), t + i * (dur / 10), 0.03, 0.03, 'square'); this.noise(t + i * (dur / 10), 0.03, 0.03, 4000, 3); } this.motor(t, dur, 140); break;
      case 'sew': for (let i = 0; i < dur * 11; i++) { this.tone(260, t + i / 11, 0.05, 0.05, 'square', 0.8); this.noise(t + i / 11, 0.03, 0.03, 3000, 2); } break;
      case 'comb': this.motor(t, dur, 55); for (let i = 0; i < dur * 8; i++) this.noise(t + i / 8 + rand(0.05), 0.08, 0.05, rand(1500, 3000), 1.5); break;
      case 'clunk': this.tone(140, t, 0.18, 0.15, 'square', 0.6); this.noise(t, 0.1, 0.08, 800, 1, 'lowpass'); break;
      case 'beep': this.tone(880, t, 0.06, 0.08, 'square'); this.tone(660, t + 0.1, 0.06, 0.1, 'square'); break;
      case 'gulp': this.tone(300, t, 0.1, 0.15, 'sine', 0.4); break;
      case 'ding': this.tone(1320, t, 0.06, 0.25, 'sine'); this.tone(1980, t + 0.03, 0.03, 0.2, 'sine'); break;
      case 'buy': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.07, 0.09, 0.25, 'triangle')); break;
      case 'build': for (let i = 0; i < 4; i++) { this.tone(rand(200, 320), t + i * 0.09, 0.08, 0.08, 'square', 0.7); this.noise(t + i * 0.09, 0.05, 0.05, 1500, 2); } break;
      case 'unlock': [659, 880, 1175].forEach((f, i) => this.tone(f, t + i * 0.08, 0.08, 0.3, 'sine')); break;
      case 'levelup': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, t + i * 0.08, 0.08, 0.4, 'triangle')); break;
      case 'chime': [1047, 1319, 1568].forEach((f, i) => this.tone(f, t + i * 0.06, 0.05, 0.4, 'sine')); break;
      case 'deny': this.tone(220, t, 0.08, 0.15, 'square', 0.8); break;
      case 'yawn': this.tone(420, t, 0.06, 0.8, 'sine', 0.6); break;
      case 'hop': this.tone(330, t, 0.07, 0.15, 'sine', 1.8); break;
      case 'night': [784, 659, 523].forEach((f, i) => this.tone(f, t + i * 0.18, 0.05, 0.6, 'sine', 1, this.mBus)); break;
      case 'morning': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.12, 0.06, 0.5, 'triangle')); break;
      case 'open': this.tone(660, t, 0.05, 0.08, 'sine', 1.3); break;
      case 'close': this.tone(660, t, 0.05, 0.08, 'sine', 0.7); break;
    }
  }
  /** Voix de Mimo : syllabes chantées, aiguës et rondes. */
  voice(kind = 'happy') { if (!this.ok) return; const t = this.ctx.currentTime + 0.01; const base = kind === 'giggle' ? 760 : kind === 'wee' ? 700 : 600; const n = kind === 'giggle' ? 4 : kind === 'wee' ? 1 : 2;
    if (kind === 'scream') { const c = this.ctx, o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(700, t); o.frequency.linearRampToValueAtTime(1250, t + 0.25); o.frequency.linearRampToValueAtTime(900, t + 1.1); lfo.frequency.value = 11; lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.05); g.gain.linearRampToValueAtTime(0.0001, t + 1.2); o.connect(g); g.connect(this.sBus); o.start(t); lfo.start(t); o.stop(t + 1.3); lfo.stop(t + 1.3); return; }
    if (kind === 'sob') { for (let i = 0; i < 4; i++) this.tone(520 - i * 30, t + i * 0.22, 0.05, 0.18, 'triangle', 0.8); return; }
    for (let i = 0; i < n; i++) { const f = base * (1 + (i % 2) * 0.12) * rand(0.97, 1.03); this.tone(f, t + i * 0.09, 0.06, kind === 'wee' ? 0.5 : 0.09, 'triangle', kind === 'wee' ? 1.6 : 1.15); } }
  /** Boîte à musique très douce, en boucle. */
  startMusic() { const notes = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84, 83, 79, 76, 74]; let i = 0; const step = () => { if (!this.ok) return; if (this.ctx.state === 'running' && this.music > 0.01) { const f = 440 * Math.pow(2, (notes[i % notes.length] - 69) / 12); this.tone(f, this.ctx.currentTime + 0.02, 0.05, 0.9, 'sine', 1, this.mBus); this.tone(f * 2, this.ctx.currentTime + 0.02, 0.012, 0.5, 'sine', 1, this.mBus); } i++; setTimeout(step, 560); }; step(); }
}
export const audio = new Audio();
