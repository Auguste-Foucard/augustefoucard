// TOUT CE QUE J'AVAIS — sound design : ambiances de Paris et bruits du quotidien.
// Tout est synthétisé (aucun fichier) et passe par la même salle que la musique.

export class Sfx {
  constructor(engine) {
    this.e = engine;
    const c = (this.ctx = engine.ctx);
    this.out = c.createGain();
    this.out.gain.value = 0.9;
    // les ambiances passent par un filtre : « les sons semblent lointains » après la rupture
    this.distance = c.createBiquadFilter();
    this.distance.type = 'lowpass'; this.distance.frequency.value = 18000;
    this.amb = c.createGain(); this.amb.gain.value = 0;
    this.amb.connect(this.distance).connect(this.out);
    this.out.connect(engine.master);
    const send = c.createGain(); send.gain.value = 0.25;
    this.out.connect(send).connect(engine.reverb);
    this.noiseBuf = this.makeNoise(4, 'pink');
    this.whiteBuf = this.makeNoise(2, 'white');
    this.layers = {};
  }

  makeNoise(sec, kind) {
    const c = this.ctx;
    const b = c.createBuffer(2, Math.floor(c.sampleRate * sec), c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'white') { d[i] = w * 0.5; continue; }
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + w * 0.5362) * 0.11;
      }
    }
    return b;
  }

  loop(buf, { type = 'lowpass', f = 800, q = 0.7, gain = 0.1 }) {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = buf; s.loop = true;
    s.loopStart = Math.random() * 0.5;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); g.gain.value = 0;
    s.connect(fl).connect(g).connect(this.amb);
    s.start();
    return { g, fl, s, target: gain };
  }

  // ambiance d'une scène : { city, murmur, rain, wind, river } (0..1)
  ambience(mix, fade = 3) {
    const c = this.ctx, t = c.currentTime;
    this.amb.gain.cancelScheduledValues(t);
    this.amb.gain.setTargetAtTime(1, t, 0.5);
    const def = {
      city: () => this.loop(this.noiseBuf, { f: 320, gain: 0.5 }),
      murmur: () => { const L = this.loop(this.noiseBuf, { type: 'bandpass', f: 700, q: 1.2, gain: 0.22 }); this.wobble(L); return L; },
      rain: () => this.loop(this.whiteBuf, { type: 'highpass', f: 2500, gain: 0.05 }),
      wind: () => { const L = this.loop(this.noiseBuf, { type: 'bandpass', f: 400, q: 0.6, gain: 0.18 }); this.wobble(L, 0.07); return L; },
      river: () => this.loop(this.noiseBuf, { type: 'bandpass', f: 260, q: 0.5, gain: 0.3 }),
      hush: () => this.loop(this.whiteBuf, { type: 'highpass', f: 6000, gain: 0.012 }),
    };
    for (const k of Object.keys(def)) {
      const v = mix[k] || 0;
      if (v > 0 && !this.layers[k]) this.layers[k] = def[k]();
      const L = this.layers[k];
      if (L) { L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(v * L.target, t, fade / 3); }
    }
    if (mix.rain) this.startDrops(mix.rain); else this.stopDrops();
  }

  wobble(L, depth = 0.12) {
    const c = this.ctx;
    const o = c.createOscillator(); o.frequency.value = 0.07 + Math.random() * 0.05;
    const og = c.createGain(); og.gain.value = L.fl.frequency.value * depth;
    o.connect(og).connect(L.fl.frequency); o.start();
  }

  // les sons « s'éloignent » (après la rupture)
  setDistance(amount, time = 3) {
    const t = this.ctx.currentTime;
    this.distance.frequency.cancelScheduledValues(t);
    this.distance.frequency.setTargetAtTime(18000 * Math.pow(1 - amount * 0.97, 2) + 300, t, time / 3);
  }
  silence(time = 2) { const t = this.ctx.currentTime; this.amb.gain.cancelScheduledValues(t); this.amb.gain.setTargetAtTime(0.0001, t, time / 3); }

  startDrops(level) {
    this.dropLevel = level;
    if (this.dropTimer) return;
    const tick = () => {
      const n = 2 + Math.floor(this.dropLevel * 8);
      for (let i = 0; i < n; i++) this.blip(this.ctx.currentTime + Math.random() * 0.1, 2500 + Math.random() * 4000, 0.004, 0.02 * this.dropLevel, this.amb);
      this.dropTimer = setTimeout(tick, 100);
    };
    tick();
  }
  stopDrops() { clearTimeout(this.dropTimer); this.dropTimer = null; }

  blip(when, f, dur, gain, dest = this.out, q = 2) {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.whiteBuf;
    const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(gain, when + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(fl).connect(g).connect(dest);
    s.start(when, Math.random() * 1.5, dur + 0.05);
  }

  // ---- bruits ponctuels ----
  shutter() {
    const t = this.ctx.currentTime + 0.01;
    this.blip(t, 2400, 0.02, 0.5, this.out, 1.5);
    this.blip(t + 0.004, 800, 0.03, 0.4, this.out, 1);
    this.blip(t + 0.085, 3200, 0.018, 0.35, this.out, 1.5);
    this.blip(t + 0.09, 1100, 0.04, 0.3, this.out, 1);
  }
  focusTick() { this.blip(this.ctx.currentTime, 5200 + Math.random() * 800, 0.006, 0.05); }
  step(pan = 0, gain = 0.06) {
    const t = this.ctx.currentTime;
    this.blip(t, 1600 + Math.random() * 600, 0.03, gain, this.out, 3);
    this.blip(t + 0.012, 300, 0.05, gain * 0.8, this.out, 1);
  }
  paper(gain = 0.12, dur = 0.35) {
    const t = this.ctx.currentTime;
    for (let i = 0; i < 14; i++) this.blip(t + Math.random() * dur, 1500 + Math.random() * 5000, 0.02 + Math.random() * 0.04, gain * (0.4 + Math.random() * 0.6), this.out, 0.8);
  }
  pencil(gain = 0.03) { const t = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.blip(t + i * 0.025, 3500 + Math.random() * 2500, 0.025, gain, this.out, 4); }
  heartbeat(gain = 0.5) {
    const c = this.ctx, t = c.currentTime;
    for (const [dt, a] of [[0, 1], [0.24, 0.7]]) {
      const o = c.createOscillator(); o.frequency.setValueAtTime(62, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.18);
      const g = c.createGain(); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(gain * a, t + dt + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.22);
      o.connect(g).connect(this.e.master); o.start(t + dt); o.stop(t + dt + 0.3);
    }
  }
  // une cloche lointaine, accordée en mi bémol
  bell(gain = 0.08) {
    const c = this.ctx, t = c.currentTime;
    const f0 = 155.56;
    for (const [m, a, d] of [[0.5, 0.5, 7], [1, 1, 6], [1.19, 0.6, 4], [1.5, 0.45, 3.5], [2, 0.5, 3], [2.66, 0.25, 2], [3.01, 0.2, 1.6]]) {
      const o = c.createOscillator(); o.frequency.value = f0 * m;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * a * 0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.distance); o.start(t); o.stop(t + d + 0.1);
    }
  }
  // deux verres qui trinquent
  clink(gain = 0.08) {
    const c = this.ctx, t = c.currentTime;
    for (const [f, a, d] of [[2093, 1, 1.4], [3136, 0.6, 1], [4186, 0.4, 0.7], [5274, 0.25, 0.5]]) {
      const o = c.createOscillator(); o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004);
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * a, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.out); o.start(t); o.stop(t + d + 0.05);
    }
  }
  // des boules de billard qui s'entrechoquent
  clack(gain = 1) { const t = this.ctx.currentTime; this.blip(t, 2600, 0.03, 0.35 * gain, this.out, 3); this.blip(t + 0.002, 1200, 0.05, 0.25 * gain, this.out, 2); }
  // une note de verre, accordée sur la gamme du jeu (cloche douce : partiels inharmoniques, attaque feutrée)
  chime(midi, vel = 0.1, { pan = 0, dur = 2.4, when = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + when, f = 440 * Math.pow(2, (midi - 69) / 12);
    const out = c.createGain(); out.gain.value = 1;
    let dest = out;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); out.connect(p); p.connect(this.out); } else out.connect(this.out);
    for (const [m, a, d] of [[1, 1, 1], [2.0, 0.28, 0.55], [3.0, 0.12, 0.35], [4.16, 0.06, 0.25], [0.5, 0.14, 0.8]]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * m * (1 + (Math.random() - 0.5) * 0.002);
      const g = c.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * a, t + 0.006 + 0.01 / m);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * d);
      o.connect(g).connect(dest); o.start(t); o.stop(t + dur * d + 0.05);
    }
  }
  // un souffle qui monte (anticipation, lumière qui s'étire)
  swell(gain = 0.05, dur = 1.6, f0 = 400, f1 = 2400) {
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 1.4; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(fl).connect(g).connect(this.out); s.start(t, Math.random(), dur + 0.1);
  }
  // une respiration
  breath(gain = 0.05) { this.swell(gain, 1.8, 300, 900); }
  // un petit froissement doré : quand les lumières de la tour scintillent
  sparkle(gain = 0.03) { const t = this.ctx.currentTime; for (let i = 0; i < 18; i++) this.blip(t + Math.random() * 1.2, 6000 + Math.random() * 5000, 0.04, gain * Math.random(), this.out, 6); }
}

// ---- vibrations discrètes ----
// Android : navigator.vibrate. iPhone (iOS 18+) : un interrupteur natif invisible déclenche le retour haptique.
let hapticLabel = null;
export function haptic(ms = 10) {
  try {
    if (navigator.vibrate) { navigator.vibrate(ms); return; }
    if (!hapticLabel) {
      const id = 'tcja-haptic';
      const input = document.createElement('input');
      input.type = 'checkbox'; input.id = id; input.setAttribute('switch', '');
      input.style.cssText = 'position:fixed;left:-100px;opacity:0;pointer-events:none';
      hapticLabel = document.createElement('label');
      hapticLabel.htmlFor = id; hapticLabel.style.cssText = 'position:fixed;left:-100px;opacity:0;pointer-events:none';
      document.body.append(input, hapticLabel);
    }
    hapticLabel.click();
  } catch (e) {}
}
