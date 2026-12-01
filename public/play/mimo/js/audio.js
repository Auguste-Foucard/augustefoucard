// Son 100 % synthétisé (Web Audio) : boîte à musique kawaii (cloches, petites percussions) qui se dégrade
// au fil des sept paliers, ambiances inquiétantes, voix de la créature et un effet par pouvoir.
import { clamp, rand, pick, lerp } from './util.js';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// Berceuse originale en 3/4 : [degré de la gamme (null = silence), durée en temps].
const MELODY = [
  [2, 1], [4, 1], [7, 1], [6, 1.5], [5, 0.5], [4, 1], [5, 1], [3, 1], [1, 1], [2, 2], [null, 1],
  [2, 1], [4, 1], [7, 1], [8, 1.5], [7, 0.5], [6, 1], [5, 1], [6, 1], [4, 1], [7, 2], [null, 1],
  [5, 1], [7, 1], [5, 1], [4, 1.5], [2, 0.5], [0, 1], [3, 1], [5, 1], [3, 1], [2, 2], [null, 1],
  [1, 1], [3, 1], [5, 1], [4, 1.5], [3, 0.5], [2, 1], [1, 1], [2, 1], [-1, 1], [0, 2], [null, 1],
];
const ROOTS = [0, 4, 3, 0, 0, 4, 3, 0, 3, 0, 3, 0, 1, 4, 4, 0]; // une fondamentale par mesure
// Gammes : majeur → mineur → phrygien → gamme « cassée ».
const SCALES = [[0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10], [0, 1, 3, 5, 6, 8, 10], [0, 1, 4, 5, 6, 8, 11]];
const deg = (scale, d) => { const o = Math.floor(d / 7); const i = ((d % 7) + 7) % 7; return scale[i] + 12 * o; };

class Audio {
  constructor() { this.ctx = null; this.ok = false; this.lv = 0; this.music = 0.6; this.sfx = 0.8; this.duckV = 1; this.silent = false; this.weather = null; this.purrNode = null; }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC({ latencyHint: 'interactive' }); this.build();
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    if (!this.started) {
      const b = this.ctx.createBuffer(1, 1, 22050); const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0);
      this.started = true; this.startMusic();
    }
    this.ok = true;
  }

  build() {
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 5; comp.attack.value = 0.005; comp.release.value = 0.3;
    this.master.connect(comp); comp.connect(c.destination);
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(3.2, 2.4);
    const vOut = c.createGain(); vOut.gain.value = 0.7; this.verb.connect(vOut); vOut.connect(this.master);
    // Bus musique : filtre (assombrit avec la corruption) + saturation (abîme le son aux derniers niveaux).
    this.mBus = c.createGain(); this.mBus.gain.value = this.music * 0.55;
    this.mDuck = c.createGain(); this.mDuck.gain.value = 1;
    this.mFilter = c.createBiquadFilter(); this.mFilter.type = 'lowpass'; this.mFilter.frequency.value = 9000;
    this.shaper = c.createWaveShaper(); this.shaper.curve = this.curve(0); this.shaper.oversample = '2x';
    this.mIn = c.createGain();
    this.mIn.connect(this.shaper); this.shaper.connect(this.mFilter); this.mFilter.connect(this.mDuck); this.mDuck.connect(this.mBus); this.mBus.connect(this.master);
    this.mSend = c.createGain(); this.mSend.gain.value = 0.45; this.mDuck.connect(this.mSend); this.mSend.connect(this.verb);
    // Bus effets.
    this.sBus = c.createGain(); this.sBus.gain.value = this.sfx; this.sBus.connect(this.master);
    this.sSend = c.createGain(); this.sSend.gain.value = 0.25; this.sBus.connect(this.sSend); this.sSend.connect(this.verb);
    // Pleurage (wow) partagé : fait vaciller la hauteur de la boîte à musique.
    this.wow = c.createOscillator(); this.wow.frequency.value = 0.6; this.wowAmt = c.createGain(); this.wowAmt.gain.value = 0; this.wow.connect(this.wowAmt); this.wow.start();
    this.noiseBuf = this.makeNoise(2);
  }
  impulse(sec, decay) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }
  makeNoise(sec) { const c = this.ctx, n = c.sampleRate * sec, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; }
  curve(k) { const n = 1024, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; a[i] = k > 0 ? ((1 + k) * x) / (1 + k * Math.abs(x)) : x; } return a; }

  setVolumes(music, sfx) {
    this.music = music; this.sfx = sfx; if (!this.ctx) return; const t = this.ctx.currentTime;
    this.mBus.gain.setTargetAtTime(music * 0.55, t, 0.08); this.sBus.gain.setTargetAtTime(sfx, t, 0.08);
  }
  /** Position continue de corruption (0..4) : tempo, gamme, filtre, saturation, pleurage. */
  setLevel(lv7) {
    this.lv7 = lv7; const lv = Math.min(4.4, lv7 * 0.72); this.lv = lv; if (!this.ctx) return; const t = this.ctx.currentTime;
    this.mFilter.frequency.setTargetAtTime(lerp(9000, 1400, clamp(lv / 4)), t, 1.5);
    this.shaper.curve = this.curve(lv < 2.5 ? 0 : (lv - 2.5) * 9);
    this.wowAmt.gain.setTargetAtTime(lv < 1 ? 0 : lv < 3 ? (lv - 1) * 5 : 10 + (lv - 3) * 22, t, 1);
  }
  /** Ambiance de nuit : grillons doux, musique plus feutrée. */
  setNight(k) { if (!this.ctx || this.nightK === k) return; this.nightK = k; const t = this.ctx.currentTime; this.mFilter.frequency.setTargetAtTime(k ? 2400 : lerp(9000, 1400, clamp(this.lv / 4)), t, 2); clearInterval(this.crickets); if (k) this.crickets = setInterval(() => { if (!this.ok || this.ctx.state !== 'running') return; const c = this.ctx.currentTime; for (let i = 0; i < 3; i++) this.blip(4200 + rand(300), c + i * 0.06, 0.012, 0.035, 'sine', 1); }, 1700); }
  /** Coupe la musique (silences dramatiques) puis la rétablit. */
  duck(to, sec = 0.6) { this.duckV = to; if (!this.ctx) return; this.mDuck.gain.setTargetAtTime(this.silent ? 0 : to, this.ctx.currentTime, sec / 3); }
  setSilent(v) { this.silent = v; this.duck(this.duckV); }

  // ---------- Musique ----------
  startMusic() {
    this.step = 0; this.nextT = this.ctx.currentTime + 0.3; this.bar = 0; this.beatInBar = 0;
    setInterval(() => this.schedule(), 90);
    this.startDrone();
  }
  schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') { if (c) this.nextT = c.currentTime + 0.2; return; }
    const lv = this.lv; const L = Math.round(lv);
    const bpm = lerp(86, 50, clamp(lv / 4)) * (L >= 4 ? rand(0.92, 1.06) : 1);
    const beat = 60 / bpm; const scale = SCALES[clamp(Math.floor(lv + 0.35), 0, 4)];
    const transpose = lv < 3 ? 0 : lv < 4 ? -1 : -12;
    while (this.nextT < c.currentTime + 0.35) {
      const [d, dur] = MELODY[this.step % MELODY.length];
      const t = this.nextT;
      if (d !== null) {
        const drop = lv < 1.5 ? 0 : lv < 3 ? 0.06 : lv < 4 ? 0.15 : 0.42; // notes qui manquent
        if (Math.random() >= drop) {
          let m = 72 + deg(scale, d) + transpose;
          let cents = lv < 1 ? 0 : Math.random() < (lv - 0.6) * 0.18 ? rand(-1, 1) * lv * 14 : 0; // notes fausses
          this.tine(mtof(m) * Math.pow(2, cents / 1200), t, 0.22, 1 + lv * 0.3);
          if (L >= 5 && Math.random() < 0.4) this.tine(mtof(m + 6), t + 0.02, 0.08, 1.5); // triton fantôme
        }
      }
      // Accompagnement : fondamentale sur le premier temps, arpège sur les suivants.
      const beatsBefore = this.beatInBar; const bar = this.bar;
      if (Math.abs(beatsBefore - Math.round(beatsBefore)) < 0.01) {
        const r = ROOTS[bar % ROOTS.length]; const bi = Math.round(beatsBefore);
        const chord = [r, r + 2, r + 4]; const note = bi === 0 ? chord[0] : chord[bi % 3];
        if (!(L >= 4 && Math.random() < 0.35)) this.tine(mtof(48 + 12 * (bi ? 1 : 0) + deg(scale, note) + transpose), t, bi === 0 ? 0.16 : 0.09, 1.6);
        if (bi === 0 && lv >= 3.2) this.heart(t, 0.12 + (lv - 3) * 0.12);
        if ((this.lv7 ?? 0) < 2.6) { this.wood(t, bi === 0 ? 0.07 : 0.04, bi === 0 ? 900 : 1300); if (bi === 2) this.wood(t + beat * 0.5, 0.025, 1700); }
      }
      this.beatInBar += dur; while (this.beatInBar >= 3 - 1e-6) { this.beatInBar -= 3; this.bar++; }
      this.step++; this.nextT += dur * beat;
      if (this.step % MELODY.length === 0) this.nextT += beat * (lv < 2 ? 1 : 3); // respiration entre deux tours
      if (lv < 1.2 && Math.random() < 0.05) this.tine(mtof(96 + pick([0, 4, 7, 12])), t + beat * 0.5, 0.04, 2); // clochettes
    }
  }
  /** Lame de boîte à musique : sinus + partiel inharmonique court. */
  tine(f, t, vol, decay = 1) {
    const c = this.ctx; const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), g2 = c.createGain();
    o.frequency.value = f; o2.frequency.value = f * 5.4; o.type = 'sine'; o2.type = 'sine';
    this.wowAmt.connect(o.detune); this.wowAmt.connect(o2.detune);
    const dec = 1.6 * decay;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0008, t + dec);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(vol * 0.35, t + 0.002); g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);
    o.connect(g); o2.connect(g2); g.connect(this.mIn); g2.connect(this.mIn);
    o.start(t); o2.start(t); o.stop(t + dec + 0.05); o2.stop(t + 0.25);
    o.onended = () => { try { this.wowAmt.disconnect(o.detune); this.wowAmt.disconnect(o2.detune); } catch { /* déjà libéré */ } };
  }
  wood(t, vol, f) { // petite percussion « bois » + clochette
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.05);
    fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = 4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.08);
    o.connect(fl); fl.connect(g); g.connect(this.mIn); o.start(t); o.stop(t + 0.1);
  }
  heart(t, vol) { // battement de cœur sourd (niveaux sombres)
    for (const [dt, v] of [[0, 1], [0.22, 0.7]]) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(70, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.18);
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(vol * v, t + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.25);
      o.connect(g); g.connect(this.mDuck); o.start(t + dt); o.stop(t + dt + 0.3);
    }
  }
  /** Nappe grave qui apparaît au Désespoir et s'épaissit ensuite. */
  startDrone() {
    const c = this.ctx; this.drone = c.createGain(); this.drone.gain.value = 0;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 3;
    for (const [m, det] of [[36, -7], [36, 6], [43, 0], [49, 4]]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det; o.connect(f); o.start(); }
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const la = c.createGain(); la.gain.value = 180; lfo.connect(la); la.connect(f.frequency); lfo.start();
    f.connect(this.drone); this.drone.connect(this.mDuck);
    // Ambiances : pluie / brouillard / parasites.
    this.amb = c.createGain(); this.amb.gain.value = 0; this.ambF = c.createBiquadFilter(); this.ambF.type = 'bandpass'; this.ambF.frequency.value = 1800; this.ambF.Q.value = 0.6;
    const n = c.createBufferSource(); n.buffer = this.noiseBuf; n.loop = true; n.connect(this.ambF); this.ambF.connect(this.amb); this.amb.connect(this.sBus); n.start();
    setInterval(() => this.updateAmb(), 500);
  }
  setWeather(w) { this.weather = w; this.updateAmb(); }
  updateAmb() {
    if (!this.ctx) return; const t = this.ctx.currentTime, lv = this.lv;
    this.drone.gain.setTargetAtTime(this.silent ? 0 : lv < 1.8 ? 0 : Math.min(0.05, (lv - 1.8) * 0.025), t, 2);
    let a = 0, f = 1800; if (this.weather === 'rain') { a = 0.05; f = 2400; } else if (this.weather === 'fog') { a = 0.018; f = 500; }
    if (lv >= 3.6) { a = Math.max(a, (lv - 3.6) * 0.04); f = 420 + Math.sin(t * 0.2) * 200; }
    this.amb.gain.setTargetAtTime(this.silent ? 0 : a, t, 1.2); this.ambF.frequency.setTargetAtTime(f, t, 1);
    if (this.weather === 'rain' && Math.random() < 0.5) this.drop();
  }
  drop() { const t = this.ctx.currentTime + rand(0.4); this.blip(rand(1800, 3800), t, 0.015, 0.04, 'sine', 0.5); }

  // ---------- Briques d'effets ----------
  out(g, send = true) { g.connect(this.sBus); return g; }
  blip(f, t, vol, dur, type = 'sine', slide = 1, dest) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f * slide), t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, dur * 0.2)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || this.sBus); o.start(t); o.stop(t + dur + 0.05); return o;
  }
  noise(t, dur, vol, f = 1200, q = 1, type = 'bandpass', fEnd) {
    const c = this.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; s.playbackRate.value = rand(0.8, 1.2); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.sBus); s.start(t, rand(1)); s.stop(t + dur + 0.05);
  }
  swell(t, dur, vol, f = 300, type = 'sawtooth', fEnd = 1200) { // montée « inversée »
    const c = this.ctx, o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = f;
    fl.type = 'lowpass'; fl.frequency.setValueAtTime(200, t); fl.frequency.exponentialRampToValueAtTime(fEnd, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.95); g.gain.linearRampToValueAtTime(0, t + dur + 0.04);
    o.connect(fl); fl.connect(g); g.connect(this.sBus); o.start(t); o.stop(t + dur + 0.1);
  }
  chord(t, notes, vol, dur, type = 'sine', att = 0.3) {
    for (const m of notes) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = mtof(m); o.detune.value = rand(-6, 6);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(this.sBus); o.start(t); o.stop(t + dur + 0.05); }
  }
  bell(m, t, vol = 0.12, dur = 1.2) { this.blip(mtof(m), t, vol, dur); this.blip(mtof(m) * 2.76, t, vol * 0.3, dur * 0.4); this.blip(mtof(m) * 5.4, t, vol * 0.12, dur * 0.2); }

  /** Voix de la créature : petites syllabes avec formant. Plus grave et doublée quand elle se corrompt. */
  voice(mood = 'neutral', n = 3) {
    if (!this.ok) return; const c = this.ctx; let t = c.currentTime + 0.01; const lv = this.lv;
    const base = lerp(620, 190, clamp(lv / 4.2)) * (mood === 'happy' ? 1.15 : mood === 'sad' ? 0.86 : mood === 'scared' ? 1.25 : 1);
    for (let i = 0; i < n; i++) {
      const d = rand(0.07, 0.13); const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(); o.type = 'triangle';
      const f0 = base * rand(0.9, 1.15); const contour = mood === 'happy' ? 1.35 : mood === 'sad' ? 0.75 : mood === 'question' && i === n - 1 ? 1.5 : rand(0.85, 1.2);
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * contour, t + d);
      if (mood === 'scared') { const v = c.createOscillator(), va = c.createGain(); v.frequency.value = 22; va.gain.value = f0 * 0.06; v.connect(va); va.connect(o.frequency); v.start(t); v.stop(t + d); }
      fl.type = 'bandpass'; fl.frequency.value = rand(900, 1800); fl.Q.value = 2.5;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(fl); fl.connect(g); g.connect(this.sBus);
      const dry = c.createGain(); dry.gain.value = 0.35; o.connect(dry); dry.connect(g);
      o.start(t); o.stop(t + d + 0.02);
      if (lv > 3) this.blip(f0 / 2, t, 0.05 * (lv - 3), d, 'sawtooth', contour); // voix doublée
      t += d + rand(0.02, 0.06);
    }
  }
  /** Ronronnement continu pendant la caresse. */
  purr(on) {
    if (!this.ok) return; const c = this.ctx;
    if (on && !this.purrNode) {
      const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 320 - this.lv * 50;
      const am = c.createGain(); am.gain.value = 0; const lfo = c.createOscillator(); lfo.frequency.value = 23 - this.lv * 3; const la = c.createGain(); la.gain.value = 0.5; lfo.connect(la); la.connect(am.gain);
      const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.5, c.currentTime, 0.15);
      s.connect(fl); fl.connect(am); am.connect(g); g.connect(this.sBus); s.start(); lfo.start(); this.purrNode = { s, lfo, g };
    } else if (!on && this.purrNode) { const p = this.purrNode; this.purrNode = null; p.g.gain.setTargetAtTime(0, c.currentTime, 0.12); setTimeout(() => { try { p.s.stop(); p.lfo.stop(); } catch { /* déjà arrêté */ } }, 600); }
  }

  // ---------- Horreur : murmures, battements, rires, cri, respiration, coups sur la vitre ----------
  /** Murmure : bouffées de bruit formantique, comme des mots chuchotés à l'oreille. */
  whisper(n = 4, vol = 0.12, pan = null) {
    if (!this.ok) return; const c = this.ctx; let t = c.currentTime + 0.02; const p = pan ?? rand(-0.9, 0.9);
    for (let i = 0; i < n; i++) {
      const d = rand(0.12, 0.36); const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.playbackRate.value = rand(0.5, 1.1);
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 4; f1.frequency.setValueAtTime(rand(500, 900), t); f1.frequency.linearRampToValueAtTime(rand(900, 2800), t + d);
      const f2 = c.createBiquadFilter(); f2.type = 'highpass'; f2.frequency.value = 3200;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * rand(0.6, 1), t + d * 0.3); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
      s.connect(f1); s.connect(f2); f1.connect(g); f2.connect(g);
      if (c.createStereoPanner) { const pn = c.createStereoPanner(); pn.pan.value = p; g.connect(pn); pn.connect(this.sBus); } else g.connect(this.sBus);
      s.start(t, rand(1)); s.stop(t + d + 0.05); t += d + rand(0.03, 0.2);
    }
  }
  /** Battement de cœur sourd (passe par le bus des effets : on l'entend même quand la musique se tait). */
  beat(vol = 0.2) { if (!this.ok) return; const c = this.ctx, t = c.currentTime + 0.01; for (const [dt, v] of [[0, 1], [0.2, 0.7]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(75, t + dt); o.frequency.exponentialRampToValueAtTime(36, t + dt + 0.16); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(vol * v, t + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.24); o.connect(g); g.connect(this.sBus); o.start(t + dt); o.stop(t + dt + 0.3); } }
  /** Rire d'enfant, aigu au début, de plus en plus grave et traînant. */
  giggle(low = 0, vol = 0.1) {
    if (!this.ok) return; const c = this.ctx; let t = c.currentTime + 0.03; const base = lerp(760, 210, low); const n = 6 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) { const d = rand(0.06, 0.11) * (1 + low * 1.5); const o = c.createOscillator(), fl = c.createBiquadFilter(), g = c.createGain(), vb = c.createOscillator(), va = c.createGain(); o.type = 'triangle'; const f = base * (1 + (i % 2) * 0.12) * rand(0.95, 1.08);
      o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (low > 0.5 ? 0.8 : 1.28), t + d); vb.frequency.value = 38; va.gain.value = f * 0.03; vb.connect(va); va.connect(o.frequency); vb.start(t); vb.stop(t + d + 0.02);
      fl.type = 'bandpass'; fl.frequency.value = rand(1100, 1900); fl.Q.value = 3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(fl); fl.connect(g); g.connect(this.sBus); o.start(t); o.stop(t + d + 0.02); t += d + rand(0.05, 0.13) * (1 + low); }
  }
  /** Cri de sursaut : oscillateurs dissonants saturés + bruit, par-dessus tout le reste. */
  scream(k = 1) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime + 0.005; const sh = c.createWaveShaper(); sh.curve = this.curve(40); sh.oversample = '2x'; const mg = c.createGain(); mg.gain.value = 0.34 * k; sh.connect(mg); mg.connect(this.master);
    const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.setValueAtTime(1100, t); fl.frequency.linearRampToValueAtTime(2200, t + 0.25); fl.frequency.linearRampToValueAtTime(1400, t + 1.1); fl.Q.value = 1.2; fl.connect(sh);
    for (const [r, ty] of [[1, 'sawtooth'], [1.5, 'square'], [1.414, 'sawtooth'], [2.03, 'sawtooth']]) { const o = c.createOscillator(), g = c.createGain(); o.type = ty; const f = 520 * r; o.frequency.setValueAtTime(f * 0.8, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.12); o.frequency.exponentialRampToValueAtTime(f * 1.2, t + 1.1);
      const vb = c.createOscillator(), va = c.createGain(); vb.frequency.value = 17; va.gain.value = f * 0.05; vb.connect(va); va.connect(o.frequency); vb.start(t); vb.stop(t + 1.3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.012); g.gain.setValueAtTime(0.5, t + 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + 1.25); o.connect(g); g.connect(fl); o.start(t); o.stop(t + 1.3); }
    const ns = c.createBufferSource(); ns.buffer = this.noiseBuf; const ng = c.createGain(); ng.gain.setValueAtTime(0.9, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.9); ns.connect(ng); ng.connect(sh); ns.start(t); ns.stop(t + 1);
    const sub = c.createOscillator(), sg = c.createGain(); sub.frequency.setValueAtTime(90, t); sub.frequency.exponentialRampToValueAtTime(32, t + 1.4); sg.gain.setValueAtTime(0.9 * k, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 1.5); sub.connect(sg); sg.connect(this.master); sub.start(t); sub.stop(t + 1.6);
  }
  /** Respiration tout près de l'oreille. */
  breath(sec = 3.4, vol = 0.13) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime + 0.02; const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true; const fl = c.createBiquadFilter(); fl.type = 'bandpass'; fl.Q.value = 0.9; const g = c.createGain(); g.gain.value = 0;
    const cyc = 2.2; for (let i = 0; t + i * cyc < t + sec; i++) { const a = t + i * cyc; fl.frequency.setValueAtTime(500, a); fl.frequency.linearRampToValueAtTime(1500, a + cyc * 0.4); fl.frequency.linearRampToValueAtTime(420, a + cyc * 0.95); g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(vol, a + cyc * 0.4); g.gain.linearRampToValueAtTime(0.0001, a + cyc * 0.95); }
    s.connect(fl); fl.connect(g); g.connect(this.sBus); s.start(t); s.stop(t + sec + 0.1);
  }
  /** Trois coups sourds, de l'autre côté de la vitre. */
  knock(vol = 0.35, n = 3) { if (!this.ok) return; const c = this.ctx; for (let i = 0; i < n; i++) { const t = c.currentTime + 0.02 + i * (0.2 + (i === 2 ? 0.1 : 0)); const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g); g.connect(this.sBus); o.start(t); o.stop(t + 0.25); this.noise(t, 0.05, vol * 0.5, 500, 1, 'lowpass'); } }
  /** Sifflement aigu (acouphène) qui monte puis retombe. */
  tinnitus(sec = 2.5, vol = 0.04) { if (!this.ok) return; const c = this.ctx, t = c.currentTime + 0.02; const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 7600; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + sec * 0.4); g.gain.linearRampToValueAtTime(0, t + sec); o.connect(g); g.connect(this.sBus); o.start(t); o.stop(t + sec + 0.05); }
  staticBurst(sec = 0.5, vol = 0.12) { if (!this.ok) return; const t = this.ctx.currentTime + 0.01; for (let i = 0; i < 6; i++) this.noise(t + i * (sec / 6), sec / 7, vol * rand(0.5, 1), rand(1500, 6000), 0.7, 'highpass'); this.blip(rand(60, 120), t, vol, sec, 'square', 0.5); }

  /** Effets nommés : un son distinct par interaction. */
  play(name, opt = {}) {
    if (!this.ok) return; const c = this.ctx, t = c.currentTime + 0.005, lv = this.lv, L = Math.round(lv);
    const dark = lv >= 3 ? -1 : 0;
    switch (name) {
      case 'tap': this.blip(1200, t, 0.05, 0.05, 'sine', 0.7); break;
      case 'open': this.noise(t, 0.25, 0.05, 900, 0.8, 'bandpass', 2600); this.blip(660, t, 0.04, 0.18, 'sine', 1.5); break;
      case 'close': this.noise(t, 0.2, 0.04, 2400, 0.8, 'bandpass', 800); break;
      case 'boop': this.blip(L >= 4 ? 300 : 880, t, 0.14, 0.12, 'sine', 1.8); this.blip(1760, t + 0.04, 0.05, 0.08, 'sine', 1.3); break;
      case 'pet': this.bell(84 + pick([0, 4, 7]) + dark * 3, t, 0.05, 0.8); break;
      case 'chomp': for (let i = 0; i < 3; i++) { this.noise(t + i * 0.13, 0.07, 0.12, 2500 + rand(800), 1.5, 'highpass'); this.blip(220, t + i * 0.13, 0.05, 0.05, 'square', 0.6); } break;
      case 'drop': this.blip(900, t, 0.08, 0.25, 'sine', 0.4); this.blip(1400, t + 0.06, 0.04, 0.12, 'sine'); break;
      case 'throw': this.noise(t, 0.3, 0.09, 600, 1, 'bandpass', 3000); break;
      case 'bounce': this.blip(opt.f || 240, t, 0.12, 0.25, 'sine', 0.55); this.blip((opt.f || 240) * 2, t, 0.03, 0.1, 'triangle', 0.6); break;
      case 'catch': this.blip(700, t, 0.09, 0.08, 'square', 1.2); this.bell(88, t + 0.05, 0.08, 0.6); this.bell(91, t + 0.12, 0.07, 0.6); break;
      case 'sleep': [79, 76, 72, 67].forEach((m, i) => this.bell(m + dark * 3, t + i * 0.28, 0.07, 1.6)); break;
      case 'wake': [67, 72, 76, 79].forEach((m, i) => this.bell(m + dark * 3, t + i * 0.12, 0.07, 1)); break;
      case 'gift': this.noise(t, 0.35, 0.06, 4000, 0.6, 'highpass'); [72, 76, 79, 84, 88].forEach((m, i) => this.bell(m + dark * 3, t + 0.15 + i * 0.07, 0.08, 1.2)); break;
      case 'reassure': this.chord(t, L >= 3 ? [57, 60, 64, 69] : [60, 64, 67, 72], 0.06, 2.4, 'sine', 0.5); this.chord(t + 0.4, [76, 79], 0.025, 2, 'triangle', 0.6); break;
      case 'star': this.bell(96 + pick([0, 2, 4, 7]), t, 0.06, 0.5); break;
      case 'frag': this.blip(2400, t, 0.05, 0.4, 'sine', 0.4); this.blip(3100, t + 0.03, 0.03, 0.35, 'sine', 0.35); this.blip(140, t, 0.06, 0.35, 'sine', 0.6); break;
      case 'coin': this.bell(88, t, 0.08, 0.4); this.bell(95, t + 0.08, 0.08, 0.7); break;
      case 'buy': this.bell(84, t, 0.08, 0.5); this.bell(88, t + 0.07, 0.08, 0.5); this.bell(91, t + 0.14, 0.09, 0.9); this.noise(t, 0.2, 0.04, 5000, 0.6, 'highpass'); break;
      case 'deny': this.blip(260, t, 0.1, 0.15, 'triangle', 0.8); this.blip(200, t + 0.12, 0.1, 0.2, 'triangle', 0.8); break;
      case 'unlock': [72, 76, 79, 84].forEach((m, i) => this.bell(m, t + i * 0.09, 0.09, 1.4)); this.swell(t, 0.5, 0.04, 200, 'sawtooth', 4000); this.noise(t + 0.4, 1.2, 0.04, 6000, 0.5, 'highpass'); break;
      case 'unlockDark': this.swell(t, 0.7, 0.08, 55, 'sawtooth', 1600); this.chord(t + 0.7, [41, 47, 53, 56], 0.05, 2.5, 'sawtooth', 0.02); this.blip(2600, t + 0.7, 0.05, 1, 'sine', 0.5); break;
      case 'level': this.swell(t, 1.6, 0.12, 49, 'sawtooth', 900); this.chord(t + 1.6, [36, 42, 48, 51], 0.08, 4, 'sawtooth', 0.01); this.noise(t + 1.6, 2.5, 0.08, 300, 0.8, 'lowpass'); break;
      case 'anomaly': this.swell(t, 0.5, 0.025, 110, 'triangle', 600); break;
      case 'souvenir': [79, 83, 86, 91].forEach((m, i) => this.bell(m, t + i * 0.18, 0.07, 2)); break;
      case 'objective': [72, 76, 79, 84, 88].forEach((m, i) => this.bell(m + dark * 3, t + i * 0.08, 0.08, 1.2)); this.chord(t + 0.4, [60, 67, 72], 0.04, 2); break;
      case 'day': this.chord(t, [48, 55, 60, 64].map((m) => m + dark * 3), 0.05, 3, 'sine', 0.8); break;
      case 'night': this.chord(t, [45, 52, 57, 60], 0.05, 3, 'sine', 0.8); break;
      case 'thunder': this.noise(t, 2.8, 0.35, 160, 0.7, 'lowpass', 60); this.noise(t, 0.25, 0.2, 2000, 0.5, 'highpass'); break;
      case 'whoosh': this.noise(t, 0.5, 0.08, 400, 1, 'bandpass', 2400); break;
      // Pouvoirs surnaturels
      case 'potion': for (let i = 0; i < 9; i++) this.blip(rand(300, 900), t + i * 0.06, 0.07, 0.09, 'sine', rand(1.4, 2.2)); this.chord(t + 0.5, [74, 78, 81], 0.04, 1.6, 'triangle'); break;
      case 'curse': this.swell(t, 1.2, 0.1, 82, 'sawtooth', 1200); this.noise(t + 0.2, 1.4, 0.07, 1400, 6, 'bandpass', 600); this.blip(110, t + 1.2, 0.12, 1.4, 'sine', 0.5); break;
      case 'shadow': for (let i = 0; i < 4; i++) this.noise(t + i * 0.25, 0.5, 0.06, rand(500, 1600), 8, 'bandpass', rand(400, 2000)); this.swell(t, 1.1, 0.06, 65, 'square', 500); break;
      case 'alter': this.blip(90, t, 0.12, 1.2, 'sawtooth', 0.7); this.noise(t, 1.3, 0.06, 700, 12, 'bandpass', 300); this.blip(60, t + 1.1, 0.2, 0.4, 'sine', 0.5); break;
      case 'morph': this.swell(t, 1.4, 0.1, 110, 'sawtooth', 3000); for (let i = 0; i < 6; i++) this.blip(rand(200, 600), t + 0.2 * i, 0.05, 0.3, 'square', 0.5); this.chord(t + 1.4, [50, 56, 61], 0.06, 2, 'triangle', 0.01); break;
      case 'glitch': for (let i = 0; i < 14; i++) this.blip(rand(80, 2400), t + i * 0.035, 0.06, 0.03, 'square'); this.noise(t, 0.5, 0.08, 3000, 0.5, 'highpass'); break;
      case 'eclipse': this.blip(55, t, 0.35, 3, 'sine', 0.5); this.noise(t, 3, 0.12, 200, 1, 'lowpass', 50); this.chord(t + 0.5, [31, 37, 43], 0.06, 4, 'sawtooth', 1.5); break;
      case 'forget': [84, 81, 77, 72, 69, 65].forEach((m, i) => this.bell(m, t + i * 0.16, 0.06 * (1 - i / 7), 1.5)); this.noise(t, 1.5, 0.04, 6000, 0.5, 'highpass', 800); break;
      case 'invert': this.blip(200, t, 0.1, 0.8, 'sine', 4); this.blip(800, t + 0.8, 0.1, 0.8, 'sine', 0.25); this.noise(t, 1.6, 0.05, 500, 3, 'bandpass', 4000); break;
      case 'purify': [72, 76, 79, 84, 88, 91].forEach((m, i) => this.bell(m, t + i * 0.08, 0.08, 2)); this.chord(t, [60, 64, 67, 72], 0.05, 3, 'sine', 0.6); this.noise(t, 2, 0.03, 8000, 0.5, 'highpass'); break;
      case 'shatter': for (let i = 0; i < 24; i++) this.blip(rand(1500, 5000), t + rand(0.5), 0.04, rand(0.1, 0.5), 'sine', rand(0.3, 0.8)); this.noise(t, 1, 0.2, 3000, 0.5, 'highpass', 600); this.blip(50, t, 0.4, 2, 'sine', 0.4); break;
      case 'rise': this.swell(t, opt.dur || 3, 0.12, 40, 'sawtooth', 5000); break;
      case 'boom': this.blip(70, t, 0.5, 2.5, 'sine', 0.3); this.noise(t, 2, 0.25, 300, 0.7, 'lowpass', 40); break;

      // Objets de la maison
      case 'click': this.blip(1800, t, 0.06, 0.04, 'square', 0.5); this.blip(900, t + 0.05, 0.05, 0.05, 'square', 0.6); break;
      case 'boing': this.blip(180, t, 0.16, 0.45, 'sine', 2.4); this.blip(360, t, 0.04, 0.3, 'triangle', 1.6); break;
      case 'musicbox': [72, 76, 79, 84, 79, 76].forEach((m, i) => this.bell(m + dark * 3, t + i * 0.18, 0.07, 1.2)); break;
      case 'blocks': for (let i = 0; i < 5; i++) { this.blip(rand(300, 600), t + i * 0.09, 0.09, 0.07, 'triangle', 0.7); this.noise(t + i * 0.09, 0.05, 0.05, 2500, 2); } break;
      case 'creak': this.blip(140, t, 0.06, 0.6, 'sawtooth', 1.3); this.blip(160, t + 0.6, 0.05, 0.5, 'sawtooth', 0.8); break;
      case 'xylo': [84, 88, 91, 96].forEach((m, i) => this.bell(m + dark * 3, t + i * 0.1, 0.09, 0.6)); break;
      case 'whirr': this.blip(400, t, 0.05, 1.5, 'sawtooth', 0.4); this.noise(t, 1.4, 0.03, 1200, 6, 'bandpass', 500); break;
      case 'splash': this.noise(t, 0.8, 0.18, 3000, 0.6, 'highpass', 900); for (let i = 0; i < 8; i++) this.blip(rand(1200, 3000), t + rand(0.4), 0.03, 0.06); break;
      case 'bloom': [79, 84, 88].forEach((m, i) => this.bell(m, t + i * 0.07, 0.07, 1)); this.noise(t, 0.4, 0.04, 6000, 0.5, 'highpass'); break;
      case 'chime': [88, 91, 95].forEach((m, i) => this.bell(m, t + i * 0.12, 0.06, 1.6)); break;
      case 'pop': this.blip(600, t, 0.12, 0.08, 'sine', 2); break;
      case 'touch': this.blip(lv > 3 ? 320 : 760, t, 0.12, 0.12, 'sine', 1.7); this.bell(91 + dark * 4, t + 0.03, 0.04, 0.4); break;
      case 'pet': this.bell(84 + pick([0, 4, 7]) + dark * 3, t, 0.05, 0.8); break;
      // Pouvoirs : anticipation, combo, palier, journée, fragments
      case 'charge': this.swell(t, opt.dur || 0.7, 0.08, 110, 'sawtooth', 2600); this.blip(220, t, 0.05, opt.dur || 0.7, 'sine', 3); break;
      case 'combo': [72, 76, 79, 83, 86, 91].forEach((m, i) => this.bell(m + dark * 2, t + i * 0.06, 0.09, 1.6)); this.swell(t, 0.5, 0.06, 80, 'sawtooth', 5000); this.blip(55, t + 0.5, 0.3, 1.5, 'sine', 0.5); break;
      case 'levelup': this.swell(t, 2, 0.14, 45, 'sawtooth', 1800); this.chord(t + 2, [36, 43, 48, 51, 55].map((m) => m + (lv < 1.5 ? 4 : 0)), 0.07, 5, 'sawtooth', 0.02); this.noise(t + 2, 3, 0.1, 400, 0.7, 'lowpass'); [84, 88, 91, 96].forEach((m, i) => this.bell(m, t + 2 + i * 0.15, 0.07, 2.5)); break;
      case 'nextday': this.chord(t, [45, 52, 57, 60].map((m) => m + dark * 2), 0.05, 2.6, 'sine', 0.6); [79, 76, 72].forEach((m, i) => this.bell(m + dark * 3, t + 0.3 + i * 0.3, 0.06, 1.6)); break;
      case 'buy': this.bell(84, t, 0.08, 0.5); this.bell(88, t + 0.07, 0.08, 0.5); this.bell(91, t + 0.14, 0.09, 0.9); this.noise(t, 0.2, 0.04, 5000, 0.6, 'highpass'); break;
      case 'absorb': this.swell(t, 0.25, 0.06, 300, 'triangle', 6000); this.blip(2400, t + 0.25, 0.05, 0.4, 'sine', 0.4); this.blip(120, t + 0.25, 0.08, 0.4, 'sine', 0.6); break;
      case 'spirit': this.bell(pick([84, 86, 88, 91, 93]), t, 0.06, 1.2); break;
      case 'fuse': this.swell(t, 0.6, 0.1, 200, 'triangle', 6000); [79, 84, 88, 91, 96].forEach((m, i) => this.bell(m, t + 0.6 + i * 0.06, 0.08, 2)); this.blip(60, t + 0.6, 0.25, 1.5, 'sine', 0.5); break;
      case 'shatterBig': for (let i = 0; i < 40; i++) this.blip(rand(1200, 6000), t + rand(0.8), 0.035, rand(0.1, 0.6), 'sine', rand(0.3, 0.8)); this.noise(t, 1.4, 0.25, 3000, 0.5, 'highpass', 500); this.blip(40, t, 0.5, 3, 'sine', 0.4); break;
      case 'bubbles': for (let i = 0; i < 12; i++) this.blip(rand(400, 1200), t + i * 0.07, 0.06, 0.1, 'sine', rand(1.5, 2.4)); break;
      case 'crystal': [96, 100, 103, 108].forEach((m, i) => this.bell(m, t + i * 0.09, 0.06, 2.4)); this.noise(t, 0.6, 0.04, 9000, 0.5, 'highpass'); break;
      case 'gold': [72, 79, 84, 88, 91, 96].forEach((m, i) => this.bell(m, t + i * 0.05, 0.09, 2.8)); this.chord(t, [48, 55, 60, 64], 0.06, 3.5, 'triangle', 0.4); break;
      case 'reflet': for (let k = 0; k < 3; k++) [76, 79, 83].forEach((m, i) => this.bell(m - k * 5, t + k * 0.25 + i * 0.05, 0.05, 1)); break;
      case 'slow': this.blip(500, t, 0.1, 1.6, 'sine', 0.25); this.swell(t, 1.2, 0.05, 60, 'sawtooth', 400); break;
      case 'rewind': for (let i = 0; i < 10; i++) this.blip(800 - i * 50, t + i * 0.06, 0.05, 0.08, 'square', 1.6); this.noise(t, 0.8, 0.06, 1500, 3, 'bandpass', 300); break;
      case 'freeze': this.noise(t, 0.3, 0.2, 6000, 0.5, 'highpass'); this.chord(t, [97, 101, 104], 0.04, 3, 'sine', 0.01); this.blip(80, t, 0.3, 0.6, 'square', 0.4); break;
      case 'horns': this.swell(t, 0.8, 0.08, 140, 'sawtooth', 3000); this.bell(76, t + 0.8, 0.1, 1.6); this.bell(83, t + 0.9, 0.08, 1.6); break;
      case 'float': this.swell(t, 1.2, 0.06, 200, 'sine', 3000); this.chord(t + 0.3, [79, 84, 88], 0.04, 2.4, 'sine', 0.6); break;
      case 'grav': this.blip(70, t, 0.3, 2.5, 'sine', 0.4); this.swell(t, 2, 0.08, 40, 'sawtooth', 900); this.noise(t, 2.5, 0.1, 200, 0.8, 'lowpass', 60); break;
      case 'crack': for (let i = 0; i < 6; i++) this.noise(t + i * 0.07, 0.05, 0.12, 4000, 2); this.blip(2600, t, 0.04, 0.8, 'sine', 0.5); break;
      case 'stars': for (let i = 0; i < 6; i++) this.bell(100 - i * 3, t + i * 0.2, 0.05 * (1 - i / 7), 1.2); this.swell(t, 1.6, 0.06, 50, 'sawtooth', 300); break;
      case 'tickc': this.blip(500 + (opt.k || 0) * 1100, t, 0.07, 0.06, 'triangle', 1.2); break;
      case 'ready': this.bell(91, t, 0.1, 0.8); this.bell(96, t + 0.07, 0.09, 1.2); this.noise(t, 0.2, 0.05, 6000, 0.6, 'highpass'); break;
      case 'perfect': [79, 84, 88, 91, 96, 100].forEach((m, i) => this.bell(m, t + i * 0.05, 0.1, 1.8)); this.swell(t, 0.3, 0.05, 200, 'sawtooth', 5000); break;
      case 'chain': { const n = Math.min(8, opt.n || 2); for (let i = 0; i < n; i++) this.bell(84 + i * 2 + dark * 2, t + i * 0.05, 0.07, 0.6); break; }
      case 'lamp': this.blip(2200, t, 0.04, 0.05, 'square', 0.3); this.noise(t, 0.08, 0.06, 4000, 1, 'highpass'); break;
      // ---------- Chocs physiques (varient avec la force k et le stade) ----------
      case 'thud': { const k = opt.k ?? 0.5, st = opt.st ?? 1; const f = lerp(260, 70, k) * (st >= 5 ? 0.7 : 1);
        this.blip(f, t, 0.12 + k * 0.3, 0.12 + k * 0.25, 'sine', 0.45); this.noise(t, 0.05 + k * 0.12, 0.05 + k * 0.22, st >= 5 ? 500 : 1400 - k * 600, 0.8, 'lowpass', 120);
        if (st <= 2) this.blip(rand(500, 800), t + 0.01, 0.05 + k * 0.06, 0.12, 'triangle', rand(1.5, 2.2)); // « pouic » de peluche
        if (st >= 3 && st <= 4 && k > 0.35) for (let i = 0; i < 4; i++) this.noise(t + 0.02 + i * 0.035, 0.03, 0.08 * k, 3500 + rand(1500), 2);
        if (st >= 5) { this.noise(t, 0.25, 0.12 * k + 0.04, 700, 3, 'bandpass', 250); this.blip(90, t + 0.03, 0.08, 0.3, 'sine', 1.6); } break; }
      case 'squish': { const k = opt.k ?? 0.3; this.noise(t, 0.18, 0.05 + k * 0.1, 900, 4, 'bandpass', 300); this.blip(200, t, 0.05, 0.15, 'sine', 1.8); break; }
      case 'punch': { const k = opt.k ?? 0.5; this.noise(t, 0.08, 0.25 + k * 0.2, 2500, 0.7, 'lowpass', 300); this.blip(140 - k * 50, t, 0.3 + k * 0.2, 0.18 + k * 0.1, 'sine', 0.4); this.noise(t, 0.03, 0.15, 5000, 1, 'highpass'); break; }
      case 'swing': this.noise(t, 0.22, 0.1, 500, 1.2, 'bandpass', 3000); break;
      case 'smack': { const k = opt.k ?? 0.8; this.blip(900, t, 0.25, 0.05, 'square', 0.3); this.noise(t, 0.12, 0.35 * k + 0.1, 3000, 0.6, 'highpass'); this.blip(180, t, 0.3, 0.35, 'sine', 0.5); this.bell(96, t + 0.02, 0.06 * k, 0.5); break; }
      case 'swish': this.noise(t, 0.35, 0.12, 6000, 0.5, 'highpass', 2000); [84, 88, 91].forEach((m, i) => this.bell(m, t + 0.1 + i * 0.06, 0.07, 1)); break;
      case 'rim': this.blip(520, t, 0.14, 0.35, 'triangle', 0.98); this.blip(1310, t, 0.05, 0.3, 'sine'); break;
      case 'board': this.blip(160, t, 0.18, 0.15, 'square', 0.7); this.noise(t, 0.08, 0.1, 900, 1, 'lowpass'); break;
      case 'crowd': this.noise(t, 1.6, 0.06 + (opt.k || 0.5) * 0.08, 1100, 0.6, 'bandpass', 1500); for (let i = 0; i < 6; i++) this.blip(rand(800, 1400), t + rand(0.6), 0.02, 0.15, 'triangle', rand(1.2, 1.6)); break;
      case 'whistle': this.blip(2100, t, 0.08, 0.25, 'sine', 1.02); this.blip(2100, t + 0.3, 0.08, 0.45, 'sine', 1.02); break;
      case 'glass': for (let i = 0; i < 10; i++) this.blip(rand(2500, 6000), t + rand(0.15), 0.05, rand(0.05, 0.3), 'sine', rand(0.6, 0.9)); this.noise(t, 0.2, 0.12, 5000, 0.6, 'highpass'); break;
      case 'tick': this.blip(1500, t, 0.05, 0.03, 'square', 0.8); break;
      case 'super': this.swell(t, 0.35, 0.12, 120, 'sawtooth', 4000); this.blip(60, t + 0.35, 0.5, 1.2, 'sine', 0.4); this.noise(t + 0.35, 0.8, 0.3, 2000, 0.6, 'lowpass', 80); break;
      case 'stage': this.swell(t, 1.2, 0.1, 70, 'sawtooth', 2400); this.noise(t + 1.1, 1.4, 0.2, 2500, 0.6, 'highpass', 400); this.chord(t + 1.2, opt.n <= 2 ? [60, 64, 67, 71] : [49, 55, 58, 62], 0.07, 3, 'triangle', 0.02); this.blip(55, t + 1.2, 0.4, 1.6, 'sine', 0.5); break;
      case 'machine': this.blip(160, t, 0.06, 2.2, 'sawtooth', 2.2); this.noise(t, 2.2, 0.04, 800, 4, 'bandpass', 2600); [79, 84, 88, 91].forEach((m, i) => this.bell(m, t + 0.4 + i * 0.4, 0.06, 1.2)); break;
      case 'piston': this.noise(t, 0.12, 0.08, 600, 2, 'bandpass', 300); this.blip(90, t, 0.1, 0.12, 'square', 0.7); this.noise(t + 0.12, 0.25, 0.04, 3000, 0.8, 'highpass'); break;
      case 'gear': for (let i = 0; i < 6; i++) this.blip(1400 + i * 60, t + i * 0.05, 0.03, 0.03, 'square', 0.8); break;
      case 'portal': this.swell(t, 0.5, 0.06, 200, 'sine', 1600); this.blip(900, t + 0.4, 0.06, 0.5, 'sine', 0.4); this.noise(t, 0.6, 0.05, 1200, 6, 'bandpass', 300); break;
      case 'breath': this.noise(t, 0.9, 0.05, 700, 0.8, 'bandpass', 400); break;
      case 'yawn': this.blip(420, t, 0.07, 0.9, 'triangle', 0.55); this.noise(t, 0.8, 0.03, 900, 1, 'bandpass', 500); break;
      // ---------- Sons mécaniques et matériaux (MIMO) ----------
      case 'door': this.noise(t, 0.25, 0.06, 500, 1.5, 'bandpass', 250); this.blip(180, t + 0.18, 0.06, 0.08, 'triangle', 0.8); break;
      case 'thump': { const k = opt.k ?? 0.5; this.blip(lerp(180, 80, k), t, 0.1 + k * 0.25, 0.1 + k * 0.15, 'sine', 0.5); this.noise(t, 0.05 + k * 0.08, 0.04 + k * 0.12, 900, 0.8, 'lowpass', 150); break; }
      case 'knock': { const k = opt.k ?? 0.6; this.blip(rand(420, 520), t, 0.12 + k * 0.12, 0.07, 'triangle', 0.7); this.noise(t, 0.04, 0.08 + k * 0.1, 1800, 2, 'bandpass'); this.blip(140, t, 0.06 * k, 0.12, 'sine', 0.6); break; }
      case 'snap': this.noise(t, 0.05, 0.25, 2500, 1.5, 'bandpass'); this.blip(900, t, 0.08, 0.05, 'square', 0.4); this.noise(t + 0.03, 0.15, 0.06, 1200, 2, 'bandpass', 400); break;
      case 'splinter': for (let i = 0; i < 7; i++) this.noise(t + i * 0.025, 0.04, 0.12, rand(1500, 3500), 3); this.blip(220, t, 0.1, 0.2, 'triangle', 0.5); break;
      case 'clang': { const k = opt.k ?? 0.8; [180, 452, 787, 1163].forEach((f, i) => this.blip(f * rand(0.98, 1.02), t, (0.12 + k * 0.1) / (i + 1), 0.6 + k * 0.6, 'sine', 0.995)); this.noise(t, 0.06, 0.2 * k, 3000, 0.7, 'highpass'); break; }
      case 'chain': for (let i = 0; i < 5; i++) this.blip(rand(2200, 3600), t + i * 0.04, 0.025, 0.05, 'square', 0.9); break;
      case 'build': for (let i = 0; i < 4; i++) { this.blip(rand(380, 520), t + i * 0.12, 0.08, 0.07, 'triangle', 0.7); this.noise(t + i * 0.12, 0.04, 0.05, 2000, 2); } this.bell(84, t + 0.5, 0.06, 0.6); break;
      case 'drop2': this.noise(t, 0.12, 0.08, 700, 1.5, 'bandpass', 300); this.blip(160, t, 0.07, 0.1, 'sine', 0.6); break;
      case 'box': { const k = opt.k ?? 0.5; this.noise(t, 0.08, 0.05 + k * 0.08, 900, 1.2, 'bandpass', 300); this.blip(130, t, 0.06 + k * 0.06, 0.08, 'sine', 0.7); break; }
      case 'stamp': this.noise(t, 0.08, 0.1, 1200, 1, 'highpass'); this.blip(95, t + 0.02, 0.35, 0.22, 'sine', 0.4); this.noise(t + 0.02, 0.2, 0.18, 400, 0.8, 'lowpass', 80); this.noise(t + 0.25, 0.3, 0.04, 4000, 0.6, 'highpass', 1500); break;
      case 'jam': this.blip(110, t, 0.15, 0.5, 'sawtooth', 0.6); this.noise(t, 0.5, 0.08, 600, 3, 'bandpass', 200); this.blip(880, t + 0.1, 0.06, 0.15, 'square'); this.blip(880, t + 0.35, 0.06, 0.15, 'square'); break;
      case 'clunk': this.blip(150, t, 0.2, 0.15, 'square', 0.6); this.noise(t, 0.1, 0.12, 800, 1, 'lowpass'); break;
      case 'ding': { const k = opt.k ?? 0.5; this.bell(k > 0.6 ? 91 : 86, t, 0.05 + k * 0.04, 0.6); this.noise(t, 0.05, 0.03, 4000, 1, 'highpass'); break; }
      case 'bzzt': this.blip(110, t, 0.08, 0.3, 'sawtooth', 1); this.blip(104, t, 0.05, 0.3, 'square', 1); break;
      case 'hiss': this.noise(t, 1.1, 0.07, 5000, 0.8, 'highpass', 2500); this.blip(70, t, 0.06, 1.1, 'sawtooth', 1.3); break;
      case 'creak2': this.blip(rand(120, 180), t, 0.04, 0.25, 'sawtooth', rand(0.9, 1.15)); break;
      case 'crunch': for (let i = 0; i < 10; i++) this.noise(t + i * 0.03, 0.05, 0.1, rand(800, 3000), 2); this.blip(90, t, 0.25, 0.4, 'sine', 0.5); break;
      case 'beep': this.blip(1320, t, 0.06, 0.1, 'square'); this.blip(1320, t + 0.15, 0.06, 0.1, 'square'); break;
      case 'foam': { const k = opt.k ?? 0.5; this.blip(lerp(160, 90, k), t, 0.12 + k * 0.2, 0.12 + k * 0.1, 'sine', 0.55); this.noise(t, 0.06 + k * 0.05, 0.05 + k * 0.1, 700, 1, 'lowpass', 200); this.blip(rand(700, 900), t + 0.02, 0.03 + k * 0.03, 0.08, 'triangle', 1.6); break; }
      case 'pins': { const k = opt.k ?? 0.6; for (let i = 0; i < 2 + Math.round(k * 3); i++) { const tt = t + rand(0.07); this.blip(rand(520, 900), tt, 0.06 + k * 0.08, 0.09, 'triangle', 0.8); this.noise(tt, 0.05, 0.05 + k * 0.06, 2400, 2, 'bandpass'); } break; }
      case 'kick': { const k = opt.k ?? 0.6; this.blip(lerp(140, 70, k), t, 0.2 + k * 0.2, 0.14, 'sine', 0.5); this.noise(t, 0.05, 0.12 + k * 0.1, 1400, 1, 'bandpass'); this.noise(t + 0.04, 0.3, 0.05 + k * 0.05, 5000, 0.5, 'highpass', 1500); break; }
      case 'net': this.noise(t, 0.4, 0.1, 2500, 0.6, 'bandpass', 900); this.blip(90, t, 0.1, 0.2, 'sine', 0.7); break;
      case 'roll': { const k = opt.k ?? 0.6; this.noise(t, 1.6, 0.05 + k * 0.05, 300, 0.7, 'lowpass', 120); this.blip(55, t, 0.08 + k * 0.06, 1.5, 'sine', 0.9); break; }
      case 'dribble': { const k = opt.k ?? 0.5; this.blip(110, t, 0.12 + k * 0.15, 0.12, 'sine', 0.7); this.noise(t, 0.04, 0.06 + k * 0.06, 700, 1.5, 'bandpass'); break; }
      case 'lullaby': [72, 76, 79, 76, 72, 74, 76, 72].forEach((m, i) => this.bell(m + dark * 3, t + i * 0.42, 0.08, 1.6)); break;
    }
  }
}
export const audio = new Audio();
