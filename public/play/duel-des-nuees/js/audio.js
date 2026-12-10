// Son 100 % synthétisé (Web Audio) : impacts variés, éléments, interface et musique générative douce.
import { rand, pick } from './util.js';

export class Audio {
  constructor() {
    this.ctx = null;
    this.sfxVol = 0.8;
    this.musicVol = 0.45;
    this.muted = false;
    this.last = {};
    this.music = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 1;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
      this.master.connect(comp); comp.connect(c.destination);
      this.sfx = c.createGain(); this.sfx.gain.value = this.sfxVol; this.sfx.connect(this.master);
      this.mus = c.createGain(); this.mus.gain.value = this.musicVol; this.mus.connect(this.master);
      // Réverbération douce (réponse impulsionnelle générée)
      this.verb = c.createConvolver();
      const len = c.sampleRate * 2.2, ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
      }
      this.verb.buffer = ir;
      this.verbIn = c.createGain(); this.verbIn.gain.value = 0.32;
      this.verbIn.connect(this.verb); this.verb.connect(this.master);
      this.noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const nd = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  setVolumes(sfx, music) {
    this.sfxVol = sfx; this.musicVol = music;
    if (this.ctx) { this.sfx.gain.value = sfx; this.mus.gain.value = music; }
  }
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 1; }

  /* ---------- Briques ---------- */
  out(pan = 0, verb = 0.25) {
    const c = this.ctx;
    const g = c.createGain();
    let node = g;
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    node.connect(this.sfx);
    if (verb > 0) { const s = c.createGain(); s.gain.value = verb; node.connect(s); s.connect(this.verbIn); }
    return g;
  }
  tone(dest, { f = 440, f1 = null, type = 'sine', t = 0, dur = 0.2, g = 0.3, a = 0.004, curve = 'exp', detune = 0 }) {
    const c = this.ctx, now = c.currentTime + t;
    const o = c.createOscillator(), e = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now); o.detune.value = detune;
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    e.gain.setValueAtTime(0.0001, now);
    e.gain.linearRampToValueAtTime(g, now + a);
    if (curve === 'exp') e.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    else e.gain.linearRampToValueAtTime(0.0001, now + dur);
    o.connect(e); e.connect(dest);
    o.start(now); o.stop(now + dur + 0.05);
  }
  noise(dest, { t = 0, dur = 0.2, g = 0.3, a = 0.003, type = 'bandpass', f = 1000, f1 = null, q = 1 }) {
    const c = this.ctx, now = c.currentTime + t;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    s.playbackRate.value = rand(0.9, 1.1);
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, now); fl.Q.value = q;
    if (f1) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), now + dur);
    const e = c.createGain();
    e.gain.setValueAtTime(0.0001, now); e.gain.linearRampToValueAtTime(g, now + a);
    e.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(fl); fl.connect(e); e.connect(dest);
    s.start(now, rand(0, 1.5)); s.stop(now + dur + 0.05);
  }
  pings(dest, n, lo, hi, dur = 0.35, g = 0.08, t0 = 0) {
    const scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
    for (let i = 0; i < n; i++) this.tone(dest, { f: lo * pick(scale) * (Math.random() < 0.5 ? 1 : 2) * (hi / lo > 3 ? 1.5 : 1), type: 'sine', t: t0 + i * rand(0.008, 0.03), dur: dur * rand(0.6, 1.2), g: g * rand(0.6, 1) });
  }

  /* ---------- Bibliothèque de sons ---------- */
  play(name, o = {}) {
    if (!this.ctx || this.muted) return;
    // Anti-saturation : un même son n'est pas rejoué dans les 30 ms
    const now = performance.now();
    if (this.last[name] && now - this.last[name] < 30) return;
    this.last[name] = now;
    const p = (o.pitch || 1) * rand(0.94, 1.06);
    const G = (o.gain != null ? o.gain : 1);
    const d = this.out(o.pan || 0, o.verb != null ? o.verb : 0.22);
    d.gain.value = G;
    const R = this.recipes[name];
    if (R) R.call(this, d, p);
  }

  recipes = {
    whoosh(d, p) { this.noise(d, { dur: 0.16, g: 0.22, type: 'bandpass', f: 500 * p, f1: 2200 * p, q: 1.2 }); },
    whooshBig(d, p) { this.noise(d, { dur: 0.32, g: 0.3, type: 'bandpass', f: 250 * p, f1: 1500 * p, q: 0.9 }); this.tone(d, { f: 120 * p, f1: 60, dur: 0.3, g: 0.12 }); },
    hit(d, p) {
      this.noise(d, { dur: 0.07, g: 0.35, type: 'highpass', f: 1500 * p });
      this.tone(d, { f: 190 * p, f1: 70, dur: 0.14, g: 0.45, type: 'sine' });
      this.tone(d, { f: 900 * p, f1: 400, dur: 0.04, g: 0.1, type: 'square' });
    },
    hitIce(d, p) { this.recipes.hit.call(this, d, p); this.pings(d, 3, 1800 * p, 4000, 0.25, 0.06, 0.01); },
    hitHeavy(d, p) {
      this.tone(d, { f: 140 * p, f1: 38, dur: 0.38, g: 0.6 });
      this.noise(d, { dur: 0.3, g: 0.4, type: 'lowpass', f: 1400 * p, f1: 200 });
      this.noise(d, { dur: 0.08, g: 0.3, type: 'highpass', f: 2500 });
      this.tone(d, { f: 520 * p, f1: 180, dur: 0.08, g: 0.12, type: 'sawtooth' });
    },
    impactBass(d) { this.tone(d, { f: 70, f1: 30, dur: 0.45, g: 0.5 }); },
    shatter(d, p) { this.noise(d, { dur: 0.28, g: 0.28, type: 'highpass', f: 3000 * p }); this.pings(d, 8, 1500 * p, 5000, 0.3, 0.07); this.tone(d, { f: 160, f1: 70, dur: 0.12, g: 0.3 }); },
    iceForm(d, p) { for (let i = 0; i < 4; i++) this.tone(d, { f: (900 + i * 220) * p, f1: (1400 + i * 300) * p, t: i * 0.04, dur: 0.25, g: 0.05 }); this.noise(d, { dur: 0.25, g: 0.08, type: 'highpass', f: 5000 }); },
    hammerHit(d, p) { this.tone(d, { f: 240 * p, f1: 110, dur: 0.12, g: 0.4, type: 'triangle' }); this.noise(d, { dur: 0.06, g: 0.2, type: 'bandpass', f: 1800 }); },
    hammerGround(d, p) { this.tone(d, { f: 95 * p, f1: 32, dur: 0.6, g: 0.65 }); this.noise(d, { dur: 0.45, g: 0.35, type: 'lowpass', f: 700, f1: 120 }); this.noise(d, { dur: 0.1, g: 0.25, type: 'highpass', f: 2200, t: 0.01 }); this.pings(d, 4, 1300 * p, 3500, 0.4, 0.05, 0.04); },
    chime(d, p) { const f = 880 * p; [1, 2.76, 5.4].forEach((m, i) => this.tone(d, { f: f * m, dur: 1.1 - i * 0.3, g: 0.12 / (i + 1) })); },
    freeze(d, p) { this.noise(d, { dur: 0.6, g: 0.18, type: 'highpass', f: 4000, a: 0.15 }); this.pings(d, 6, 1200 * p, 3600, 0.6, 0.05); this.tone(d, { f: 300 * p, f1: 150, dur: 0.25, g: 0.15, type: 'triangle' }); },
    chargeStart(d, p) { this.tone(d, { f: 300 * p, f1: 900 * p, dur: 0.6, g: 0.08, type: 'triangle', a: 0.2, curve: 'lin' }); },
    ultCharge(d, p) {
      for (let i = 0; i < 3; i++) this.tone(d, { f: 110 * (1 + i * 0.5) * p, f1: 330 * (1 + i * 0.5) * p, dur: 0.95, g: 0.07, type: 'sawtooth', a: 0.4, curve: 'lin', detune: i * 7 });
      this.noise(d, { dur: 0.9, g: 0.12, type: 'bandpass', f: 400, f1: 4000, a: 0.6, q: 2 });
      this.pings(d, 8, 900 * p, 3000, 0.4, 0.04, 0.2);
    },
    ultBlast(d, p) { this.recipes.hammerGround.call(this, d, p * 0.8); this.noise(d, { dur: 1.0, g: 0.35, type: 'lowpass', f: 2500, f1: 200 }); this.tone(d, { f: 55, f1: 25, dur: 0.9, g: 0.6 }); this.pings(d, 10, 1000, 4000, 0.9, 0.05, 0.05); },
    dash(d, p) { this.noise(d, { dur: 0.17, g: 0.22, type: 'bandpass', f: 2200 * p, f1: 500, q: 1.5 }); },
    land(d) { this.tone(d, { f: 120, f1: 60, dur: 0.12, g: 0.3 }); this.noise(d, { dur: 0.08, g: 0.12, type: 'lowpass', f: 800 }); },
    fall(d) { this.tone(d, { f: 1100, f1: 180, dur: 0.9, g: 0.08, type: 'sine', curve: 'lin' }); },
    ko(d) {
      this.tone(d, { f: 80, f1: 28, dur: 1.0, g: 0.7 });
      this.noise(d, { dur: 0.9, g: 0.4, type: 'lowpass', f: 3000, f1: 150 });
      [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(d, { f, t: 0.08 + i * 0.06, dur: 0.6, g: 0.08, type: 'triangle' }));
    },
    armor(d, p) { this.tone(d, { f: 520 * p, f1: 480, dur: 0.18, g: 0.18, type: 'square' }); this.noise(d, { dur: 0.1, g: 0.2, type: 'bandpass', f: 2500, q: 4 }); },
    clash(d, p) { this.tone(d, { f: 1400 * p, dur: 0.3, g: 0.1 }); this.tone(d, { f: 2100 * p, dur: 0.25, g: 0.07 }); this.noise(d, { dur: 0.12, g: 0.2, type: 'highpass', f: 3000 }); },
    respawn(d) { [659, 784, 988, 1318].forEach((f, i) => this.tone(d, { f, t: i * 0.07, dur: 0.6, g: 0.07, type: 'sine' })); },
    break(d) { this.pings(d, 5, 900, 2400, 0.5, 0.08); this.noise(d, { dur: 0.25, g: 0.15, type: 'highpass', f: 2500 }); },
    // Feu
    punch(d, p) { this.tone(d, { f: 170 * p, f1: 70, dur: 0.1, g: 0.45 }); this.noise(d, { dur: 0.07, g: 0.3, type: 'lowpass', f: 2000 * p }); },
    hitFire(d, p) { this.recipes.hit.call(this, d, p); this.noise(d, { dur: 0.3, g: 0.18, type: 'bandpass', f: 900, f1: 400, q: 0.8, t: 0.02 }); },
    fireball(d, p) { this.noise(d, { dur: 0.4, g: 0.25, type: 'bandpass', f: 300 * p, f1: 1200, q: 0.8 }); this.tone(d, { f: 90, f1: 60, dur: 0.3, g: 0.2, type: 'sawtooth' }); },
    explosion(d, p) { this.tone(d, { f: 110 * p, f1: 30, dur: 0.6, g: 0.6 }); this.noise(d, { dur: 0.55, g: 0.45, type: 'lowpass', f: 2500, f1: 150 }); this.noise(d, { dur: 0.4, g: 0.15, type: 'bandpass', f: 600, q: 0.7, t: 0.05 }); },
    flame(d, p) { this.noise(d, { dur: 0.35, g: 0.2, type: 'bandpass', f: 700 * p, f1: 1800, q: 0.7, a: 0.05 }); },
    roar(d, p) { this.tone(d, { f: 95 * p, f1: 70, dur: 0.7, g: 0.25, type: 'sawtooth', a: 0.05 }); this.noise(d, { dur: 0.7, g: 0.2, type: 'bandpass', f: 500, q: 1, a: 0.08 }); },
    // Nature
    boing(d, p) {
      const c = this.ctx, now = c.currentTime;
      const o = c.createOscillator(), e = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(180 * p, now); o.frequency.exponentialRampToValueAtTime(520 * p, now + 0.09); o.frequency.exponentialRampToValueAtTime(300 * p, now + 0.35);
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 22; lg.gain.value = 18; lfo.connect(lg); lg.connect(o.frequency);
      e.gain.setValueAtTime(0.0001, now); e.gain.linearRampToValueAtTime(0.4, now + 0.01); e.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      o.connect(e); e.connect(d); o.start(now); lfo.start(now); o.stop(now + 0.45); lfo.stop(now + 0.45);
    },
    shieldBash(d, p) { this.tone(d, { f: 300 * p, f1: 140, dur: 0.12, g: 0.4, type: 'triangle' }); this.noise(d, { dur: 0.09, g: 0.25, type: 'bandpass', f: 700 * p, q: 2 }); },
    hitNature(d, p) { this.recipes.shieldBash.call(this, d, p); this.tone(d, { f: 160 * p, f1: 60, dur: 0.14, g: 0.35 }); },
    parry(d, p) { this.tone(d, { f: 1500 * p, dur: 0.5, g: 0.15 }); this.tone(d, { f: 3000 * p, dur: 0.35, g: 0.08 }); this.tone(d, { f: 2250 * p, dur: 0.45, g: 0.06 }); },
    counter(d, p) { this.recipes.parry.call(this, d, p * 1.2); this.recipes.whooshBig.call(this, d, p); },
    roll(d, p) { this.noise(d, { dur: 0.22, g: 0.14, type: 'lowpass', f: 900 * p, f1: 400 }); this.recipes.boing.call(this, d, p * 1.6); },
    grow(d, p) { for (let i = 0; i < 4; i++) this.tone(d, { f: (160 + i * 80) * p, f1: (320 + i * 160) * p, t: i * 0.12, dur: 0.3, g: 0.12, type: 'triangle' }); },
    stomp(d, p) { this.recipes.hammerGround.call(this, d, p * 0.9); this.recipes.boing.call(this, d, p * 0.6); },
    spore(d, p) { this.noise(d, { dur: 0.3, g: 0.12, type: 'highpass', f: 2500 * p, a: 0.06 }); },
    // Interface
    uiHover(d) { this.tone(d, { f: 1320, dur: 0.05, g: 0.04, type: 'sine' }); },
    uiClick(d) { this.tone(d, { f: 660, dur: 0.18, g: 0.12, type: 'triangle' }); this.tone(d, { f: 990, t: 0.035, dur: 0.22, g: 0.09, type: 'triangle' }); },
    uiBack(d) { this.tone(d, { f: 520, f1: 390, dur: 0.18, g: 0.1, type: 'triangle' }); },
    uiSelect(d) { [523, 784, 1046].forEach((f, i) => this.tone(d, { f, t: i * 0.05, dur: 0.4, g: 0.08, type: 'triangle' })); },
    countdown(d) { this.tone(d, { f: 660, dur: 0.5, g: 0.16, type: 'triangle' }); this.tone(d, { f: 1320, dur: 0.35, g: 0.05 }); },
    fight(d) { [523, 659, 784, 1046].forEach((f) => this.tone(d, { f, dur: 0.9, g: 0.07, type: 'sawtooth' })); this.noise(d, { dur: 0.5, g: 0.2, type: 'bandpass', f: 400, f1: 3000 }); this.tone(d, { f: 90, f1: 40, dur: 0.5, g: 0.4 }); },
    victory(d) { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(d, { f, t: i * 0.11, dur: i === 6 ? 1.4 : 0.35, g: 0.09, type: 'triangle' })); },
    unlock(d) { [784, 988, 1175, 1568].forEach((f, i) => this.tone(d, { f, t: i * 0.08, dur: 0.8, g: 0.08, type: 'sine' })); },
  };

  /* ---------- Musique générative ---------- */
  startMusic(mood = 'menu') {
    if (!this.ctx) return;
    if (this.music && this.music.mood === mood) return;
    this.stopMusic();
    const c = this.ctx;
    const bus = c.createGain(); bus.gain.value = 0; bus.connect(this.mus);
    bus.gain.linearRampToValueAtTime(1, c.currentTime + 2);
    const verb = c.createGain(); verb.gain.value = 0.5; bus.connect(verb); verb.connect(this.verbIn);
    const fight = mood === 'fight';
    const bpm = fight ? 104 : 76;
    const beat = 60 / bpm;
    // Progression douce (lydien / pentatonique)
    const chords = fight
      ? [[57, 64, 69, 72], [53, 60, 65, 69], [55, 62, 67, 71], [52, 59, 64, 67]]
      : [[60, 67, 71, 76], [57, 64, 69, 72], [53, 60, 65, 69], [55, 62, 67, 74]];
    const mel = fight ? [69, 72, 74, 76, 79, 81] : [72, 74, 76, 79, 81, 84];
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let step = 0;
    let next = c.currentTime + 0.1;
    const st = { mood, bus, timer: null };
    const tick = () => {
      while (next < c.currentTime + 0.4) {
        const bar = Math.floor(step / 8) % chords.length;
        const ch = chords[bar];
        const t = next - c.currentTime;
        if (step % 8 === 0) {
          // Nappe
          ch.forEach((m, i) => this.tone(bus, { f: hz(m - 12), t, dur: beat * 8.2, g: 0.022, type: i % 2 ? 'triangle' : 'sine', a: beat * 1.5, curve: 'lin', detune: rand(-6, 6) }));
          this.tone(bus, { f: hz(ch[0] - 24), t, dur: beat * 7.5, g: fight ? 0.07 : 0.05, type: 'sine', a: 0.05 });
        }
        // Arpège pincé
        if (step % 2 === 0 || (fight && Math.random() < 0.4)) {
          const m = ch[(step >> 1) % ch.length] + (step % 4 === 0 ? 12 : 0);
          this.tone(bus, { f: hz(m), t, dur: beat * 1.6, g: fight ? 0.03 : 0.026, type: 'triangle' });
        }
        // Mélodie clairsemée
        if (Math.random() < (fight ? 0.18 : 0.12)) this.tone(bus, { f: hz(pick(mel)), t, dur: beat * 2.5, g: 0.022, type: 'sine', a: 0.02 });
        // Pulsation légère en combat
        if (fight && step % 2 === 0) {
          this.noiseHit(bus, t, step % 8 === 0 || step % 8 === 4 ? 0.07 : 0.025, step % 8 === 4 ? 'snare' : 'kick');
        }
        next += beat / 2;
        step++;
      }
    };
    st.timer = setInterval(tick, 100);
    tick();
    this.music = st;
  }
  noiseHit(bus, t, g, kind) {
    if (kind === 'kick') this.tone(bus, { f: 110, f1: 45, t, dur: 0.22, g: g * 2.2 });
    else this.noise(bus, { t, dur: 0.12, g, type: 'bandpass', f: 1800, q: 0.8 });
  }
  stopMusic() {
    if (!this.music || !this.ctx) return;
    const st = this.music;
    clearInterval(st.timer);
    const c = this.ctx;
    st.bus.gain.cancelScheduledValues(c.currentTime);
    st.bus.gain.setValueAtTime(st.bus.gain.value, c.currentTime);
    st.bus.gain.linearRampToValueAtTime(0, c.currentTime + 1.2);
    setTimeout(() => st.bus.disconnect(), 1500);
    this.music = null;
  }
}
