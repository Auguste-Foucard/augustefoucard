/* --------------------------------------------------------------------------
   Identité sonore originale, entièrement synthétisée (Web Audio API) :
   papier, céramique, grains, bois, petits tintements, piano doux.
   Aucun fichier audio, aucune longue réverbération.
   Safari : le contexte audio n'est créé/réveillé qu'au premier geste.
   -------------------------------------------------------------------------- */

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28]; // pentatonique majeure
const BASE = 72; // do5 (MIDI)
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const r = (a, b) => a + Math.random() * (b - a);
// I – vi – IV – V (do majeur), pour les paliers de combo
const CHORDS = [
  [60, 64, 67, 72],
  [57, 60, 64, 69],
  [53, 57, 60, 65],
  [55, 59, 62, 67],
];

class Audio57 {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.ambienceWanted = true;
    this.volume = 0.85;
    this.tempo = 1;
    this.amb = null;
  }

  /** À appeler dans un gestionnaire d'événement utilisateur (déverrouillage iOS). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC({ latencyHint: 'interactive' });
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = this.enabled ? this.volume : 0;
      // compresseur doux : évite les crêtes quand plusieurs sons se superposent
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 12;
      comp.ratio.value = 3;
      comp.attack.value = 0.004;
      comp.release.value = 0.18;
      // léger adoucissement des aigus (rien d'agressif)
      const tone = c.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 9000;
      this.master.connect(comp).connect(tone).connect(c.destination);
      this.sfx = c.createGain();
      this.sfx.connect(this.master);
      this.noiseBuf = this.makeNoise();
      // tampon silencieux : réveille la sortie audio sur iOS
      const b = c.createBufferSource();
      b.buffer = c.createBuffer(1, 1, 22050);
      b.connect(c.destination);
      b.start(0);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    if (this.enabled && this.ambienceWanted) this.startAmbience();
  }
  get ready() {
    return !!this.ctx && this.ctx.state === 'running';
  }
  setEnabled(on) {
    this.enabled = on;
    if (this.ctx) {
      const g = this.master.gain;
      g.cancelScheduledValues(this.ctx.currentTime);
      g.setTargetAtTime(on ? this.volume : 0, this.ctx.currentTime, 0.05);
      if (on && this.ambienceWanted) this.startAmbience();
      if (!on) this.stopAmbience();
    }
  }
  setAmbience(on) {
    this.ambienceWanted = on;
    if (on && this.enabled) this.startAmbience();
    else this.stopAmbience();
  }
  setTempo(t) {
    this.tempo = t;
  }

  makeNoise() {
    const c = this.ctx;
    const len = c.sampleRate * 1.5;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  /* ---------- briques de base ---------- */
  env(g, t, a, peak, dec, sus = 0.0001) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t + a + dec);
  }
  osc(type, freq, t, dur, peak, a = 0.003, dest = this.sfx, detune = 0) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (detune) o.detune.value = detune;
    this.env(g, t, a, peak, dur);
    o.connect(g).connect(dest);
    o.start(t);
    o.stop(t + a + dur + 0.05);
    return { o, g };
  }
  noise(t, dur, peak, type = 'bandpass', freq = 2000, q = 1, a = 0.002, dest = this.sfx) {
    const c = this.ctx;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    const fl = c.createBiquadFilter();
    fl.type = type;
    fl.frequency.setValueAtTime(freq, t);
    fl.Q.value = q;
    const g = c.createGain();
    this.env(g, t, a, peak, dur);
    s.connect(fl).connect(g).connect(dest);
    const off = Math.random() * 1.2;
    s.start(t, off);
    s.stop(t + a + dur + 0.05);
    return { s, fl, g };
  }
  /** Lame de bois / marimba très courte : fondamentale + partiel ×4 vite amorti. */
  wood(freq, t, peak = 0.22, dur = 0.16) {
    this.osc('sine', freq, t, dur, peak, 0.002);
    this.osc('sine', freq * 3.98, t, dur * 0.22, peak * 0.32, 0.001);
    this.osc('triangle', freq * 0.5, t, dur * 0.5, peak * 0.18, 0.002);
  }
  /** Piano doux (fondamentale, octave légère, attaque feutrée). */
  piano(freq, t, peak = 0.16, dur = 0.9) {
    const c = this.ctx;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(900, t + dur);
    lp.connect(this.sfx);
    this.osc('triangle', freq, t, dur, peak, 0.006, lp);
    this.osc('sine', freq * 2, t, dur * 0.5, peak * 0.28, 0.004, lp, r(-4, 4));
    this.osc('sine', freq, t, dur * 1.2, peak * 0.4, 0.01, lp, 3);
  }
  /** Tintement de céramique : partiels inharmoniques, déclin court. */
  ceramic(t, peak = 0.12, base = 2150) {
    const k = r(0.97, 1.03);
    this.osc('sine', base * k, t, 0.32, peak, 0.001);
    this.osc('sine', base * 1.59 * k, t, 0.2, peak * 0.6, 0.001);
    this.osc('sine', base * 2.41 * k, t, 0.12, peak * 0.35, 0.001);
    this.noise(t, 0.012, peak * 0.5, 'highpass', 5000, 0.7);
  }

  can() {
    return this.enabled && this.ctx && this.ctx.state === 'running';
  }
  now() {
    return this.ctx.currentTime + 0.005;
  }

  /* ---------- sons du jeu ---------- */
  /** Grain attrapé. step : position dans le combo → progression harmonique. */
  grain(step = 0) {
    if (!this.can()) return;
    const t = this.now();
    const note = BASE + SCALE[Math.min(step, SCALE.length - 1)];
    this.noise(t, 0.03, 0.22, 'bandpass', r(2600, 3600), 1.4); // grain contre le papier
    this.wood(mtof(note) * r(0.995, 1.005), t + 0.004, 0.17, 0.13);
  }
  special(step = 0) {
    if (!this.can()) return;
    this.grain(step);
    const t = this.now() + 0.05;
    this.osc('sine', mtof(BASE + 19), t, 0.28, 0.07, 0.004);
    this.osc('sine', mtof(BASE + 24), t + 0.06, 0.32, 0.06, 0.004);
  }
  bonus() {
    if (!this.can()) return;
    this.paper(0.9);
    const t = this.now() + 0.03;
    [0, 4, 7, 12].forEach((n, i) => this.wood(mtof(BASE + n), t + i * 0.055, 0.15, 0.18));
  }
  treat() {
    if (!this.can()) return;
    this.paper(0.6);
    const t = this.now();
    this.yip();
    this.wood(mtof(BASE + 12), t + 0.08, 0.12, 0.14);
  }
  /** Froissement de papier kraft : micro-craquements filtrés. */
  paper(amount = 1) {
    if (!this.can()) return;
    const t = this.now();
    const n = Math.round(5 + 5 * amount);
    for (let i = 0; i < n; i++) this.noise(t + r(0, 0.13 * amount), r(0.01, 0.035), r(0.05, 0.13) * amount, 'bandpass', r(1500, 4200), r(0.8, 2.4));
    this.noise(t, 0.12 * amount, 0.04, 'highpass', 2500, 0.6, 0.02);
  }
  cup() {
    if (!this.can()) return;
    this.ceramic(this.now(), 0.11);
  }
  /** Palier de combo : accord arpégé, la grille avance à chaque palier. */
  combo(level = 1) {
    if (!this.can()) return;
    const t = this.now();
    const ch = CHORDS[(level - 1) % CHORDS.length];
    const lift = level > 4 ? 12 : 0;
    ch.forEach((m, i) => this.piano(mtof(m + 12 + lift), t + i * 0.045, 0.1, 0.7));
    this.ceramic(t + 0.2, 0.05, 2600);
  }
  validate() {
    if (!this.can()) return;
    const t = this.now();
    this.wood(mtof(BASE + 7), t, 0.18, 0.2);
    this.wood(mtof(BASE + 12), t + 0.09, 0.2, 0.32);
  }
  miss() {
    if (!this.can()) return;
    const t = this.now();
    // un grain rebondit sur le comptoir en bois
    [0, 0.09, 0.15].forEach((d, i) => this.wood(r(520, 600) * (1 - i * 0.04), t + d, 0.07 / (i + 1), 0.05));
  }
  tick(strong = false) {
    if (!this.can()) return;
    const t = this.now();
    this.wood(strong ? 1180 : 940, t, strong ? 0.09 : 0.06, 0.05);
  }
  pop() {
    if (!this.can()) return;
    const t = this.now();
    this.wood(mtof(BASE + 12), t, 0.16, 0.14);
    this.noise(t, 0.015, 0.06, 'highpass', 3000, 0.7);
  }
  whoosh() {
    if (!this.can()) return;
    const t = this.now();
    const n = this.noise(t, 0.32, 0.07, 'bandpass', 700, 0.9, 0.08);
    n.fl.frequency.exponentialRampToValueAtTime(2600, t + 0.35);
  }
  unroll() {
    if (!this.can()) return;
    const t = this.now();
    const n = this.noise(t, 0.55, 0.06, 'bandpass', 900, 1.2, 0.05);
    n.fl.frequency.exponentialRampToValueAtTime(2800, t + 0.55);
    for (let i = 0; i < 7; i++) this.noise(t + i * 0.07 + r(0, 0.03), 0.02, 0.05, 'bandpass', r(2000, 3800), 2);
  }
  stamp() {
    if (!this.can()) return;
    const t = this.now();
    const { o } = this.osc('sine', 150, t, 0.16, 0.42, 0.002);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.14);
    this.noise(t, 0.07, 0.22, 'lowpass', 900, 0.7);
    this.noise(t + 0.004, 0.03, 0.08, 'bandpass', 2400, 1.2);
  }
  pour() {
    if (!this.can()) return;
    const t = this.now();
    const hiss = this.noise(t, 0.5, 0.05, 'highpass', 3200, 0.7, 0.06);
    hiss.fl.frequency.linearRampToValueAtTime(4200, t + 0.5);
    // gargouillis : bruit grave modulé
    const c = this.ctx;
    const g = this.noise(t + 0.25, 0.9, 0.12, 'lowpass', 520, 2, 0.08);
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 17;
    lg.gain.value = 260;
    lfo.connect(lg).connect(g.fl.frequency);
    lfo.start(t + 0.25);
    lfo.stop(t + 1.3);
  }
  bell() {
    if (!this.can()) return;
    const t = this.now();
    this.osc('sine', 1760, t, 0.55, 0.05, 0.002);
    this.osc('sine', 2637, t, 0.4, 0.035, 0.002);
    this.osc('sine', 1760 * 1.003, t + 0.12, 0.5, 0.035, 0.002);
  }
  /** Petit couinement joyeux de Noisette. */
  yip() {
    if (!this.can()) return;
    const t = this.now();
    const { o } = this.osc('sine', 880, t, 0.14, 0.07, 0.01);
    o.frequency.linearRampToValueAtTime(1380, t + 0.05);
    o.frequency.linearRampToValueAtTime(1120, t + 0.13);
    const { o: o2 } = this.osc('triangle', 880, t, 0.12, 0.03, 0.01);
    o2.frequency.linearRampToValueAtTime(1380, t + 0.05);
  }
  /** Petite mélodie originale de victoire (piano doux + bois). */
  victory() {
    if (!this.can()) return;
    const t = this.now() + 0.02;
    const mel = [
      [76, 0, 0.14],
      [79, 0.14, 0.14],
      [84, 0.28, 0.3],
      [83, 0.62, 0.14],
      [84, 0.76, 0.14],
      [86, 0.9, 0.14],
      [88, 1.04, 0.6],
    ];
    mel.forEach(([m, d]) => this.piano(mtof(m), t + d, 0.13, 0.8));
    [[60, 64, 67], [65, 69, 72], [67, 72, 76]].forEach((ch, i) => ch.forEach((m) => this.piano(mtof(m), t + [0, 0.62, 1.04][i], 0.045, 1.1)));
    this.ceramic(t + 1.04, 0.05, 2800);
  }
  /** Phrase descendante tendre pour l'écran « encore quelques grains ». */
  soft() {
    if (!this.can()) return;
    const t = this.now();
    [[72, 0], [67, 0.16], [69, 0.32], [64, 0.5]].forEach(([m, d]) => this.piano(mtof(m), t + d, 0.1, 0.7));
  }

  /* ---------- ambiance de coffee shop (très discrète) ---------- */
  startAmbience() {
    if (!this.ctx || this.amb) return;
    const c = this.ctx;
    const out = c.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(1, c.currentTime, 0.8);
    out.connect(this.master);
    // brouhaha : bruit filtré, amplitude lentement modulée
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520;
    bp.Q.value = 0.6;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    const g = c.createGain();
    g.gain.value = 0.018;
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 0.23;
    lg.gain.value = 0.008;
    lfo.connect(lg).connect(g.gain);
    s.connect(bp).connect(lp).connect(g).connect(out);
    s.start();
    lfo.start();
    this.amb = { out, s, lfo, timer: 0 };
    const schedule = () => {
      if (!this.amb) return;
      if (this.can()) {
        const t = this.now();
        const roll = Math.random();
        if (roll < 0.45) this.ceramicFar(t);
        else if (roll < 0.7) this.spoonFar(t);
        else if (roll < 0.85) this.noise(t, 0.4, 0.012, 'bandpass', r(300, 700), 3, 0.1, out); // murmure
      }
      this.amb.timer = setTimeout(schedule, (r(1.6, 4.2) * 1000) / this.tempo);
    };
    this.amb.timer = setTimeout(schedule, 1200);
  }
  ceramicFar(t) {
    const g = this.ctx.createGain();
    g.gain.value = 0.22;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    g.connect(lp).connect(this.amb.out);
    const k = r(0.85, 1.15);
    this.osc('sine', 2150 * k, t, 0.25, 0.08, 0.001, g);
    this.osc('sine', 3400 * k, t, 0.15, 0.04, 0.001, g);
  }
  spoonFar(t) {
    for (let i = 0; i < 3; i++) this.osc('sine', r(3800, 4400), t + i * r(0.07, 0.11), 0.06, 0.012, 0.001, this.amb.out);
  }
  stopAmbience() {
    if (!this.amb || !this.ctx) return;
    const a = this.amb;
    this.amb = null;
    clearTimeout(a.timer);
    a.out.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
    setTimeout(() => {
      try {
        a.s.stop();
        a.lfo.stop();
        a.out.disconnect();
      } catch {}
    }, 1200);
  }
}

export const audio = new Audio57();

/** Vibration légère quand le navigateur le permet (Android ; ignorée sur iOS). */
export function buzz(p) {
  try {
    if (navigator.vibrate && !document.hidden && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(p);
  } catch {}
}
