// Le son : tout est synthétisé, rien n'est enregistré. La musique (reprise du moteur d'AURA : ré majeur pentatonique,
// nappe à deux oscillateurs désaccordés, réverbération générée) commence presque silencieuse et s'enrichit à mesure que
// le personnage se réchauffe. Les bruitages sont des bruits filtrés modelés à la main : papier, carton, adhésif,
// gommette qu'on décolle, eau, pluie, ronronnement, porcelaine.
import { clamp, rand } from './util.js';

const PENTA = [0, 2, 4, 7, 9]; const ROOT = 62;
const CHORDS = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 57, 59, 66], [45, 52, 57, 59, 64]];
const MASTER = 0.6; const PAD = 0.16;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const degreeToMidi = (d) => { const o = Math.floor(d / 5); const i = ((d % 5) + 5) % 5; return ROOT + o * 12 + PENTA[i]; };


const AS = typeof navigator !== 'undefined' && navigator.audioSession ? navigator.audioSession : null;
const IOSLIKE = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
function playbackSession() { try { if (AS && AS.type !== 'playback') AS.type = 'playback'; } catch { /* API refusée : la solution de secours prend le relais */ } }
playbackSession(); /* dès le chargement, avant même le premier geste */
/** Une seconde de silence (WAV 8 bits, 8 kHz), fabriquée ici : rien à télécharger. */
function silentWav() {
  const n = 8000, u = new Uint8Array(44 + n), v = new DataView(u.buffer); const w = (o, t) => { for (let i = 0; i < t.length; i++) u[o + i] = t.charCodeAt(i); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); u.fill(128, 44);
  let bin = ''; for (let i = 0; i < u.length; i++) bin += String.fromCharCode(u[i]); return 'data:audio/wav;base64,' + btoa(bin);
}

class Audio {
  constructor() { this.ctx = null; this.ok = false; this.on = true; this.warm = 0; this.voices = 0; this.chordIx = 0; this.padNodes = []; this.loops = {}; this.musicOn = false; this.padK = 1; }

  /**
   * Le son passe comme celui d'un jeu : même quand l'iPhone est en mode silencieux, au volume « média » du téléphone.
   * navigator.audioSession (Safari 16.4+, Safari installé sur l'écran d'accueil compris) : session « playback ». Les navigateurs qui ne
   * l'ont pas (iOS plus ancien) reçoivent la solution de secours : un petit élément <audio> muet qui boucle, ce qui fait basculer
   * iOS en catégorie « lecture » (le son Web Audio n'est alors plus coupé par le bouton silencieux).
   */
  session() {
    playbackSession();
    if (IOSLIKE && !(AS && AS.type === 'playback')) this.keepAlive(); /* pas d'audioSession (ou refusée) : solution de secours */
  }
  keepAlive() {
    try {
      if (!this.el) {
        const e = document.createElement('audio'); e.src = silentWav(); e.loop = true; e.preload = 'auto'; e.setAttribute('playsinline', ''); e.setAttribute('webkit-playsinline', ''); e.setAttribute('x-webkit-airplay', 'deny'); e.disableRemotePlayback = true; e.volume = 1; e.style.display = 'none'; this.el = e;
      }
      if (this.el.paused) { const q = this.el.play(); if (q && q.catch) q.catch(() => {}); }
    } catch { /* tant pis : le son reste celui de Web Audio */ }
  }
  /** Premier geste (n'importe où : jeu, menu, boutons) : on crée le contexte, on le réveille, on joue un souffle muet. */
  unlock() {
    this.session();
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { this.ctx = new AC(); }
      this.build(); this.ctx.addEventListener?.('statechange', () => { if (this.ctx.state === 'running') { this.lost = false; this.ok = true; } else if (!document.hidden) this.lost = true; });
    }
    if (this.ctx.state !== 'running') { const q = this.ctx.resume(); if (q && q.catch) q.catch(() => {}); this.blip(); } /* « interrupted » (appel, Siri, retour d'arrière-plan) compris */
    else if (!this.started) this.blip();
    this.ok = true;
  }
  blip() { try { const b = this.ctx.createBuffer(1, 1, 22050); const s = this.ctx.createBufferSource(); s.buffer = b; s.connect(this.ctx.destination); s.start(0); this.started = true; } catch { /* rien */ } }
  get t() { return this.ctx ? this.ctx.currentTime : 0; }
  live() { return this.ok && this.on && this.ctx && this.ctx.state === 'running'; }

  build() {
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.on ? MASTER : 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -20; comp.knee.value = 16; comp.ratio.value = 5; comp.attack.value = 0.008; comp.release.value = 0.35;
    this.master.connect(comp); comp.connect(c.destination);
    this.dry = c.createGain(); this.dry.gain.value = 0.85; this.dry.connect(this.master);
    this.verb = c.createConvolver(); this.verb.buffer = this.impulse(3.6, 2.4);
    this.verbIn = c.createGain(); this.verbIn.gain.value = 0.4; this.verbIn.connect(this.verb); const vo = c.createGain(); vo.gain.value = 0.85; this.verb.connect(vo); vo.connect(this.master);
    this.delay = c.createDelay(2); this.delay.delayTime.value = 0.45; this.fb = c.createGain(); this.fb.gain.value = 0.28;
    const dLp = c.createBiquadFilter(); dLp.type = 'lowpass'; dLp.frequency.value = 2800; this.delayIn = c.createGain(); this.delayIn.gain.value = 0.1;
    this.delayIn.connect(this.delay); this.delay.connect(dLp); dLp.connect(this.fb); this.fb.connect(this.delay); dLp.connect(this.verbIn); dLp.connect(this.dry);
    // Musique : un bus à part, qu'on peut faire taire d'un coup pour le moment de la lettre.
    this.music = c.createGain(); this.music.gain.value = 1; this.music.connect(this.dry); this.music.connect(this.verbIn);
    this.padBus = c.createGain(); this.padBus.gain.value = 0;
    this.padLp = c.createBiquadFilter(); this.padLp.type = 'lowpass'; this.padLp.frequency.value = 700; this.padLp.Q.value = 0.4; this.padBus.connect(this.padLp); this.padLp.connect(this.music);
    const lfo = c.createOscillator(); lfo.frequency.value = 0.06; const lg = c.createGain(); lg.gain.value = 260; lfo.connect(lg); lg.connect(this.padLp.frequency); lfo.start();
    // Ambiance (pluie, chambre) : passe par un filtre qu'on ouvre quand la fenêtre s'ouvre.
    this.amb = c.createGain(); this.amb.gain.value = 1; this.ambLp = c.createBiquadFilter(); this.ambLp.type = 'lowpass'; this.ambLp.frequency.value = 900; this.amb.connect(this.ambLp); this.ambLp.connect(this.dry); this.ambLp.connect(this.verbIn);
    const len = c.sampleRate * 2; this.noise = c.createBuffer(1, len, c.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.brown = c.createBuffer(2, c.sampleRate * 4, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const b = this.brown.getChannelData(ch); let last = 0; for (let i = 0; i < b.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; b[i] = last * 3.4; } }
  }
  impulse(sec, decay) { const c = this.ctx; const len = Math.floor(c.sampleRate * sec); const b = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 300 ? i / 300 : 1); } return b; }

  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? MASTER : 0, this.t, 0.15); }
  /** Chaleur 0..1 : la musique s'épaissit, le filtre s'ouvre, l'écho s'allonge. */
  setWarm(w) {
    this.warm = w; if (!this.ctx) return; const t = this.t;
    this.padLp.frequency.setTargetAtTime(600 + w * 900, t, 2); this.delayIn.gain.setTargetAtTime(0.08 + w * 0.08, t, 1); this.fb.gain.setTargetAtTime(0.25 + w * 0.08, t, 1);
    if (this.musicOn) this.padBus.gain.setTargetAtTime(PAD * (0.35 + w * 0.65) * this.padK, t, 2.5);
  }
  /** Démarre / arrête la nappe. */
  startMusic() { if (!this.ctx || this.musicOn) return; this.musicOn = true; if (this.air) { this.air.start(); this.padBus.gain.setTargetAtTime(PAD * (0.35 + this.warm * 0.65) * this.padK, this.t, 3); return; } this.nextChord(); this.padBus.gain.setTargetAtTime(PAD * (0.35 + this.warm * 0.65) * this.padK, this.t, 3); clearInterval(this._padT); this._padT = setInterval(() => this.nextChord(), 14000); }
  stopMusic(fade = 2) { if (!this.ctx) return; this.musicOn = false; this.air?.stop(); this.padBus.gain.setTargetAtTime(0, this.t, fade / 3); clearInterval(this._padT); }
  /** La nappe s'efface (k = 0) quand un thème écrit prend sa place, puis revient. */
  duckPad(k, fade = 2) { this.padK = k; if (!this.ctx || !this.musicOn) return; const g = this.padBus.gain; g.cancelScheduledValues(this.t); g.setTargetAtTime(PAD * (0.35 + this.warm * 0.65) * k, this.t, fade / 3); }
  /** Silence total de la musique (lettre) puis retour. */
  hush(on, fade = 1.5) { if (!this.ctx) return; this.music.gain.setTargetAtTime(on ? 0 : 1, this.t, fade / 3); }
  swell(amount, dur = 3) { if (!this.ctx || !this.musicOn) return; const t = this.t; const base = PAD * (0.35 + this.warm * 0.65) * this.padK; const g = this.padBus.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(base * (1 + amount * 0.7), t + dur * 0.4); g.linearRampToValueAtTime(base, t + dur); }
  nextChord() {
    if (!this.ctx) return; const c = this.ctx; const t = c.currentTime; const chord = CHORDS[this.chordIx++ % CHORDS.length]; this.chord = chord;
    for (const n of this.padNodes) { n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value, t); n.g.gain.linearRampToValueAtTime(0, t + 5); n.o.stop(t + 5.2); }
    this.padNodes = []; const notes = chord.slice(0, 3 + Math.round(this.warm * 2)); if (this.warm > 0.6) notes.push(chord[0] - 12);
    for (const m of notes) for (let k = 0; k < 2; k++) {
      const o = c.createOscillator(); o.type = k ? 'triangle' : 'sine'; o.frequency.value = mtof(m); o.detune.value = (k ? 6 : -6) + rand(-3, 3);
      const g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime((k ? 0.13 : 0.08) / Math.sqrt(notes.length), t + 5.5); o.connect(g); g.connect(this.padBus); o.start(t); this.padNodes.push({ o, g });
    }
  }

  /** Note pentatonique. kind : keys | harp | piano | bell | glass | drop | kalimba */
  note(degree, { kind = 'keys', vel = 0.5, pan = 0, delay = 0, dur = 1, bus } = {}) {
    if (!this.live() || this.voices > 16) return; const c = this.ctx; const t = c.currentTime + 0.005 + delay; let f = mtof(degreeToMidi(degree)); while (f > 3200) f /= 2; /* un degré trop haut (beaucoup de gommettes) se replie d'une octave au lieu de siffler hors de l'audible */
    const out = c.createGain(); out.gain.value = 0; const p = c.createStereoPanner ? c.createStereoPanner() : null; const dest = bus || this.dry;
    if (p) { p.pan.value = clamp(pan, -0.9, 0.9); out.connect(p); p.connect(dest); p.connect(this.verbIn); p.connect(this.delayIn); } else { out.connect(dest); out.connect(this.verbIn); }
    const parts = {
      kalimba: [[1, 1, 1], [5.4, 0.14, 0.08], [2, 0.1, 0.5]], keys: [[1, 1, 1], [2, 0.3, 0.55], [3, 0.08, 0.35], [0.5, 0.1, 1.2]], harp: [[1, 0.8, 1], [2, 0.25, 0.6], [3, 0.08, 0.4]],
      piano: [[1, 0.9, 1], [2, 0.32, 0.7], [3, 0.12, 0.5], [4.01, 0.05, 0.35]], bell: [[1, 0.8, 1], [2.76, 0.3, 0.7], [5.4, 0.12, 0.5], [0.5, 0.22, 1.1]], glass: [[4, 0.4, 1], [10.8, 0.1, 0.4]], drop: [[1, 1, 1]],
    }[kind] || [[1, 1, 1]];
    const decay = { kalimba: 1.4, keys: 2.1, harp: 2.2, piano: 3.2, bell: 4.5, glass: 1.8, drop: 0.45 }[kind] * dur; const atk = kind === 'piano' ? 0.004 : 0.003;
    out.gain.linearRampToValueAtTime(vel * 0.16, t + atk); out.gain.setTargetAtTime(0, t + atk, decay / 4); const os = [];
    for (const [r, gn, df] of parts) { if (f * r > 18000 && os.length) continue; const o = c.createOscillator(); o.type = kind === 'harp' && r === 1 ? 'triangle' : 'sine'; o.frequency.value = f * r; if (kind === 'drop') { o.frequency.setValueAtTime(f * 1.7, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); }
      const g = c.createGain(); g.gain.value = gn; g.gain.setTargetAtTime(0, t, (decay * df) / 4); o.connect(g); g.connect(out); o.start(t); o.stop(t + decay * 1.3 + 0.1); os.push(o); }
    this.voices++; os[0].onended = () => { this.voices--; out.disconnect(); };
  }
  /** Note proche d'une note de l'accord en cours (pour que tout ce que fait le joueur sonne juste). */
  snap(deg) { const pcs = new Set((this.chord || CHORDS[0]).map((m) => m % 12)); for (const o of [0, -1, 1, -2, 2]) if (pcs.has(degreeToMidi(deg + o) % 12)) return deg + o; return deg; }
  arp(seq, { kind = 'keys', vel = 0.4, gap = 0.11, pan = 0 } = {}) { seq.forEach((d, i) => this.note(d, { kind, vel, delay: i * gap, pan: pan + (i - seq.length / 2) * 0.1 })); }

  // ---------- Bruitages ----------
  /** Bruit filtré bref : brique de base de tous les bruitages. */
  hiss({ f = 2000, q = 1, type = 'bandpass', a = 0.2, atk = 0.005, dec = 0.1, dur, delay = 0, pan = 0, f2, bus, rate = 1 } = {}) {
    if (!this.live()) return; const c = this.ctx; const t = c.currentTime + delay; const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = rate;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q; if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + (dur || dec * 3));
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + atk); g.gain.setTargetAtTime(0, t + atk, dec / 3);
    s.connect(fl); fl.connect(g); let o = g; if (c.createStereoPanner && pan) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); o = p; }
    o.connect(bus || this.dry); o.connect(this.verbIn); const L = dur || atk + dec * 2.5; s.start(t, Math.random() * 1.5); s.stop(t + L + 0.05);
  }
  /** Coup sourd (objet posé, carton). */
  thock(f = 140, a = 0.3, delay = 0, d = 0.12) {
    if (!this.live()) return; const c = this.ctx; const t = c.currentTime + delay; const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 0.5, t + 0.003); g.gain.setTargetAtTime(0, t + 0.004, d / 3); o.connect(g); g.connect(this.dry); g.connect(this.verbIn); o.start(t); o.stop(t + d * 3);
    this.hiss({ f: f * 8, q: 0.8, a: a * 0.25, dec: 0.03, delay });
  }
  paper(a = 0.18) { for (let i = 0; i < 3; i++) this.hiss({ f: rand(2500, 6000), q: rand(0.6, 2), a: a * rand(0.5, 1), dec: rand(0.02, 0.08), delay: i * rand(0.02, 0.06) }); }
  /** Froissement continu, piloté par la vitesse du geste. */
  rustle(speed) { if (!this.live()) return; const now = this.t; if (now - (this._rus || 0) < 0.04) return; this._rus = now; if (speed < 0.05) return; this.hiss({ f: rand(1800, 5200), q: rand(0.7, 1.6), a: clamp(speed, 0, 1) * 0.12, dec: rand(0.03, 0.07) }); }
  /** Tissu qu'on fait glisser (couverture, drap) : un souffle doux et grave, sans grain aigu, qui se fond dans la pièce. */
  cloth(speed) {
    if (!this.live()) return; const now = this.t; if (now - (this._clo || 0) < 0.07) return; this._clo = now; if (speed < 0.04) return; const k = clamp(speed, 0, 1);
    this.hiss({ f: rand(300, 640), q: 0.55, a: 0.02 + k * 0.085, atk: 0.07, dec: 0.2, rate: rand(0.8, 1) }); if (Math.random() < 0.45) this.hiss({ f: rand(900, 1400), q: 0.4, type: 'lowpass', a: 0.012 + k * 0.025, atk: 0.09, dec: 0.16 });
  }
  /** La couverture qui retombe ou se pose : un « fouf » rond et feutré (pas un choc), puis un petit souffle d'étoffe. */
  fwump(a = 0.2) {
    if (!this.live()) return; const c = this.ctx; const t = c.currentTime + 0.005; const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.22);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a * 0.4, t + 0.03); g.gain.setTargetAtTime(0, t + 0.04, 0.09); o.connect(g); g.connect(this.dry); g.connect(this.verbIn); o.start(t); o.stop(t + 0.8);
    this.hiss({ f: 420, q: 0.5, type: 'lowpass', a: a * 0.5, atk: 0.04, dec: 0.4 }); this.hiss({ f: 1100, q: 0.4, type: 'lowpass', a: a * 0.14, atk: 0.06, dec: 0.3, delay: 0.03 });
  }
  cardboard(a = 0.3) { this.thock(90, a); this.hiss({ f: 700, q: 0.7, a: a * 0.4, dec: 0.12 }); }
  /** Scotch qu'on tranche : des petits craquements serrés. */
  tape(speed) { if (!this.live()) return; const now = this.t; if (now - (this._tap || 0) < 0.025) return; this._tap = now; this.hiss({ f: rand(3000, 7000), q: 3, a: 0.06 + clamp(speed, 0, 1) * 0.1, dec: 0.012 }); if (Math.random() < 0.3) this.hiss({ f: 900, q: 2, a: 0.05, dec: 0.02 }); }
  /** Gommette qu'on décolle : crépitement de l'adhésif, plus serré quand on tire vite. */
  peel(speed) { if (!this.live()) return; const now = this.t; if (now - (this._peel || 0) < 0.018) return; this._peel = now; if (speed < 0.02) return; this.hiss({ f: rand(4000, 9000), q: 4, a: 0.03 + clamp(speed, 0, 1.2) * 0.07, dec: 0.008 }); }
  unstick() { this.hiss({ f: 5200, q: 2, a: 0.16, dec: 0.03 }); this.hiss({ f: 1800, q: 1, a: 0.08, dec: 0.05, delay: 0.01 }); }
  stick() { this.thock(220, 0.22); this.hiss({ f: 3000, q: 0.8, a: 0.06, dec: 0.06, delay: 0.01 }); }
  clink(deg = 14) { this.note(deg, { kind: 'glass', vel: 0.35 }); this.thock(320, 0.12); }
  curtain(speed) { if (!this.live()) return; const now = this.t; if (now - (this._cur || 0) < 0.05) return; this._cur = now; if (speed < 0.05) return; this.hiss({ f: rand(900, 1600), q: 0.5, a: clamp(speed, 0, 1) * 0.1, dec: 0.12, type: 'lowpass' }); }
  creak(speed) { if (!this.live()) return; const now = this.t; if (now - (this._crk || 0) < 0.07) return; this._crk = now; if (speed < 0.05) return; this.hiss({ f: rand(500, 900), q: 9, a: clamp(speed, 0, 1) * 0.07, dec: 0.05 }); }
  /** Réveil : vibration de téléphone (bourdonnement grave, haché). */
  buzz(dur = 0.5) {
    if (!this.live()) return; const c = this.ctx; const t = c.currentTime; const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 74; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = c.createGain(); g.gain.value = 0; for (let k = 0; k < dur / 0.12; k++) { g.gain.setValueAtTime(0.06, t + k * 0.12); g.gain.setValueAtTime(0.012, t + k * 0.12 + 0.08); } g.gain.setValueAtTime(0, t + dur);
    o.connect(lp); lp.connect(g); g.connect(this.dry); o.start(t); o.stop(t + dur + 0.05);
  }

  /** Miaulement : une voix filtrée qui glisse (mrrp court, ou miaou). */
  meow(short = false, pitch = 1) {
    if (!this.live()) return; const c = this.ctx; const t = c.currentTime; const d = short ? 0.28 : 0.6; const o = c.createOscillator(); o.type = 'sawtooth';
    const f0 = 430 * pitch; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * (short ? 1.5 : 1.8), t + d * 0.35); o.frequency.linearRampToValueAtTime(f0 * 1.2, t + d);
    const b1 = c.createBiquadFilter(); b1.type = 'bandpass'; b1.frequency.setValueAtTime(900, t); b1.frequency.linearRampToValueAtTime(1700, t + d * 0.4); b1.frequency.linearRampToValueAtTime(1100, t + d); b1.Q.value = 4;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.04); g.gain.setValueAtTime(0.09, t + d * 0.7); g.gain.linearRampToValueAtTime(0, t + d);
    if (short) { const am = c.createGain(); am.gain.value = 0.6; const l = c.createOscillator(); l.frequency.value = 28; const lg = c.createGain(); lg.gain.value = 0.4; l.connect(lg); lg.connect(am.gain); l.start(t); l.stop(t + d); o.connect(b1); b1.connect(am); am.connect(g); }
    else o.connect(b1), b1.connect(g);
    g.connect(this.dry); g.connect(this.verbIn); o.start(t); o.stop(t + d + 0.05);
  }

  // ---------- Boucles d'ambiance ----------
  loop(name, on, level = 1, fade = 1.5) {
    if (!this.ctx) return; const c = this.ctx; const t = c.currentTime; let L = this.loops[name];
    if (on && !L) {
      const s = c.createBufferSource(); s.loop = true; const g = c.createGain(); g.gain.value = 0; const f = c.createBiquadFilter(); let extra = null;
      if (name === 'rain') { s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 0.35; }
      else if (name === 'room') { s.buffer = this.brown; f.type = 'lowpass'; f.frequency.value = 260; }
      else if (name === 'wind') { s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.4; }
      else if (name === 'pour') { s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3; }
      else if (name === 'purr') { s.buffer = this.brown; f.type = 'lowpass'; f.frequency.value = 220; f.Q.value = 2;
        const am = c.createGain(); am.gain.value = 0.5; const lfo = c.createOscillator(); lfo.frequency.value = 25; const lg = c.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain); lfo.start(); extra = { am, lfo }; }
      s.connect(f); if (extra) { f.connect(extra.am); extra.am.connect(g); } else f.connect(g); g.connect(name === 'rain' || name === 'room' || name === 'wind' ? this.amb : this.dry);
      s.start(t, Math.random()); L = this.loops[name] = { s, g, f, extra };
    }
    if (!L) return; const base = { rain: 0.22, room: 0.25, pour: 0.18, purr: 0.55, wind: 0.16 }[name];
    L.g.gain.setTargetAtTime(on ? base * level : 0, t, fade / 3);
    if (!on) { clearTimeout(L.kill); L.kill = setTimeout(() => { if (this.loops[name] !== L) return; try { L.s.stop(); L.extra?.lfo.stop(); } catch { /* déjà arrêté */ } delete this.loops[name]; }, fade * 1000 + 600); }
    else clearTimeout(L.kill);
  }
  /** Réglage fin d'une boucle (hauteur de l'eau qui monte, ronronnement qui s'amplifie). */
  tune(name, { f, level, rate } = {}) {
    const L = this.loops[name]; if (!L) return; const t = this.t; const base = { rain: 0.22, room: 0.25, pour: 0.18, purr: 0.55, wind: 0.16 }[name];
    if (f) L.f.frequency.setTargetAtTime(f, t, 0.08); if (level !== undefined) L.g.gain.setTargetAtTime(base * level, t, 0.1); if (rate && L.extra) L.extra.lfo.frequency.setTargetAtTime(rate, t, 0.3);
  }
  /** Fenêtre : la pluie passe de feutrée à claire. */
  open(k) { if (this.ambLp) this.ambLp.frequency.setTargetAtTime(900 + k * 7000, this.t, 0.15); }
  drop(pan = 0) { this.hiss({ f: rand(2500, 5000), q: 6, a: 0.05, dec: 0.015, pan }); }

  // ---------- Dehors ----------
  /** Oiseau : deux à quatre petites glissades aiguës. */
  bird(pan = 0, pitch = 1) {
    if (!this.live()) return; const c = this.ctx; const n = 2 + ((Math.random() * 3) | 0); let t = c.currentTime + 0.01;
    for (let i = 0; i < n; i++) { const o = c.createOscillator(); o.type = 'sine'; const f = rand(2600, 3500) * pitch; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * rand(1.15, 1.55), t + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.09);
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + 0.012); g.gain.linearRampToValueAtTime(0, t + 0.095); let out = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -0.9, 0.9); g.connect(p); out = p; }
      o.connect(g); out.connect(this.dry); out.connect(this.verbIn); o.start(t); o.stop(t + 0.11); t += rand(0.09, 0.16); }
  }
  /** Plouf dans une flaque : un choc sourd, une gerbe, des gouttes qui retombent. */
  splash(a = 1, pan = 0) {
    this.thock(64, 0.3 * a); this.hiss({ f: 1400, f2: 260, type: 'lowpass', q: 0.7, a: 0.2 * a, atk: 0.004, dec: 0.22, pan }); this.hiss({ f: 2600, q: 1, a: 0.1 * a, dec: 0.1, pan });
    for (let i = 0; i < 6; i++) this.hiss({ f: rand(2800, 6500), q: 7, a: 0.035 * a, dec: 0.018, delay: 0.12 + i * rand(0.04, 0.08), pan: pan + rand(-0.3, 0.3) });
  }
  /** Ouaf : une voix brève, ronde. */
  bark(pitch = 1, short = false) {
    if (!this.live()) return; const c = this.ctx; const t = c.currentTime; const d = short ? 0.1 : 0.16; const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(330 * pitch, t); o.frequency.linearRampToValueAtTime(470 * pitch, t + d * 0.3); o.frequency.linearRampToValueAtTime(260 * pitch, t + d);
    const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1100 * pitch; b.Q.value = 2.2; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11, t + 0.015); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(b); b.connect(g); g.connect(this.dry); g.connect(this.verbIn); o.start(t); o.stop(t + d + 0.05); this.hiss({ f: 1600, q: 1, a: 0.05, dec: 0.05 });
  }
  /** Souffle d'un objet qui passe (balle lancée, avion de papier). */
  whoosh(a = 0.08, up = true) { this.hiss({ f: up ? 500 : 2600, f2: up ? 2600 : 500, q: 1.4, a, atk: 0.1, dec: 0.22, dur: 0.45 }); }
  /** Touche de clavier de téléphone. */
  key() { this.hiss({ f: rand(3200, 4600), q: 3, a: 0.045, dec: 0.012 }); this.thock(520, 0.035); }
  suspend() { if (this.el && !this.el.paused) this.el.pause(); if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); }
  resume() {
    if (!this.ctx) return; this.session();
    if (this.ctx.state !== 'running') { const q = this.ctx.resume(); if (q && q.catch) q.catch(() => {}); this.blip(); }
  }
  /** Retour dans le jeu (onglet, appli, écran verrouillé, appel) : on réveille le son, et on réessaie un instant : iOS le rend parfois avec retard. */
  recover() {
    if (!this.ctx) return; this.resume(); clearTimeout(this._rc);
    let n = 0; const again = () => { if (document.hidden || this.ctx.state === 'running') { if (this.ctx.state === 'running') this.lost = false; return; } this.resume(); if (++n < 8) this._rc = setTimeout(again, 250 * n); }; this._rc = setTimeout(again, 150);
  }
}
export const audio = new Audio();
/* Le son se débloque au premier geste, où qu'il tombe (le jeu, le menu, un bouton), et se rattrape à chaque geste ensuite
   (iOS le coupe après un appel, un verrouillage ou un retour d'arrière-plan) : on ne retire donc jamais ces écouteurs. */
if (typeof document !== 'undefined') {
  const go = () => audio.unlock();
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'mouseup', 'click', 'keydown']) document.addEventListener(ev, go, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) audio.recover(); });
  addEventListener('pageshow', () => audio.recover()); addEventListener('focus', () => audio.recover());
}
