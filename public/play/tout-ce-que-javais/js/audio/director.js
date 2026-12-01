// TOUT CE QUE J'AVAIS — directeur musical adaptatif.
// La musique est jouée mesure par mesure, comme par un pianiste qui regarde le joueur :
// chaque mesure est interprétée (rubato, respiration, nuances) au moment où elle va sonner,
// en fonction de l'état émotionnel courant et des gestes du joueur.

import { THEME, CELLO_COUNTER, VIOLIN_DESCANT, sacrificeBar, WAITING, SOLITUDE, CODA } from './score.js';

const rnd = Math.random;
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ---------------- Les états émotionnels ----------------
// sections : suites de mesures ; flow : quelle section suit ; render : comment la mesure est jouée ;
// mix : présence de chaque instrument.

function pianoMel(ev, bar, octave, vel, extra = {}) {
  for (const [b, m, d] of bar.mel) ev.push({ inst: 'piano', role: 'mel', beat: b, midi: m + octave, vel, dur: d, ...extra });
}

const STATES = {
  // 1. RENCONTRE — piano seul, aigu, comme une boîte à musique feutrée.
  rencontre: {
    tempo: 64,
    sections: { A: [0, 1, 2, 3, 4, 5, 6, 7], A2: [8, 9, 10, 11, 12, 13, 14, 15], idle: [0, 4, 0, 6] },
    flow(cur, f) {
      if (cur === null) return 'idle';
      if (cur === 'idle') return f.her ? (f.heard ? 'A2' : 'A') : 'idle';
      if (cur === 'A') { f.heard = true; return 'idle'; }
      return 'idle';
    },
    bar: (sec, i) => THEME[i],
    render(bar, p, sec) {
      const ev = [];
      const o = 12;
      if (sec !== 'idle') pianoMel(ev, bar, o, 0.3 + 0.08 * p.intensity);
      ev.push({ inst: 'piano', role: 'bass', beat: 0, midi: bar.bass + 12, vel: 0.2 });
      ev.push({ inst: 'piano', role: 'acc', beat: 1, midi: bar.v[1] + 12, vel: 0.15 });
      ev.push({ inst: 'piano', role: 'acc', beat: 2, midi: (bar.v2 || bar.v)[2] + 12, vel: 0.14 });
      if (sec === 'idle' && rnd() < 0.45) ev.push({ inst: 'piano', role: 'acc', beat: 2.5, midi: bar.v[3] + 24, vel: 0.1 });
      if (sec === 'A2' && p.warmth > 0) ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: bar.v[3] + 12, vel: 0.22, dur: 3.2, shape: [[0, 0.6], [0.6, 1], [1, 0.7]] });
      return ev;
    },
    mix: (p) => ({ piano: 1, cello: 0, violin: 0.5 * p.warmth }),
  },

  // 2. AMOUR — la mélodie se réchauffe ; arpèges, violoncelle, violons.
  amour: {
    tempo: 69,
    sections: { A: [0, 1, 2, 3, 4, 5, 6, 7], A2: [8, 9, 10, 11, 12, 13, 14, 15] },
    flow: (cur) => (cur === 'A' ? 'A2' : 'A'),
    bar: (sec, i) => THEME[i],
    render(bar, p, sec, idx) {
      const ev = [];
      const vel = 0.44 + 0.14 * p.intensity + (bar.peak ? 0.08 : 0);
      pianoMel(ev, bar, 0, vel);
      if (bar.peak && p.intensity > 0.3) for (const [b, m, d] of bar.mel) ev.push({ inst: 'piano', role: 'mel2', beat: b, midi: m - 12, vel: vel * 0.55, dur: d });
      const v = bar.v, v2 = bar.v2 || bar.v;
      const arp = [bar.bass, v[0], v[1], v[2], v2[3], v2[2]];
      arp.forEach((m, k) => ev.push({ inst: 'piano', role: k ? 'acc' : 'bass', beat: k * 0.5, midi: m, vel: k ? 0.24 + 0.06 * p.intensity : 0.32 }));
      if (sec === 'A') {
        const cm = bar.bass < 36 ? bar.bass + 12 : bar.bass;
        ev.push({ inst: 'cello', role: 'pad', beat: 0, midi: cm, vel: 0.5 + 0.2 * p.intensity, dur: 3.15, shape: [[0, 0.75], [0.45, 1], [1, 0.82]] });
        ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: v2[3] + 12, vel: 0.28 + 0.2 * p.intensity, dur: 3.1, shape: [[0, 0.6], [0.5, 1], [1, 0.75]] });
      } else {
        ev.push({ inst: 'cello', role: 'counter', beat: 0, midi: CELLO_COUNTER[idx], vel: 0.55 + 0.25 * p.intensity, dur: 3.1, attack: 0.5, shape: [[0, 0.7], [0.55, 1], [1, 0.85]] });
        ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: VIOLIN_DESCANT[idx], vel: 0.3 + 0.3 * p.intensity, dur: 3.1, attack: 0.7, shape: [[0, 0.55], [0.6, 1], [1, 0.8]] });
        ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: v[2] + 12, vel: 0.22 + 0.15 * p.intensity, dur: 3.1, attack: 0.8 });
      }
      return ev;
    },
    mix: (p) => ({ piano: 1, cello: 0.75 + 0.25 * p.intensity, violin: 0.6 + 0.4 * p.intensity }),
  },

  // 3. SACRIFICES — l'harmonie s'assombrit, les couches disparaissent une à une (p.strip).
  sacrifices: {
    tempo: 66,
    sections: { A: [0, 1, 2, 3, 4, 5, 6, 7] },
    flow: () => 'A',
    bar: (sec, i, p) => sacrificeBar(i, p.pain),
    render(bar, p) {
      const ev = [];
      pianoMel(ev, bar, 0, 0.42 - 0.08 * p.strip);
      const v = bar.v, v2 = bar.v2 || bar.v;
      const full = [bar.bass, v[0], v[1], v[2], v2[3], v2[2]];
      full.forEach((m, k) => {
        if (p.strip > 0.45 && k % 2 === 1) return; // les croches tombent : il ne reste que les noires
        if (p.strip > 0.8 && k > 2) return;
        ev.push({ inst: 'piano', role: k ? 'acc' : 'bass', beat: k * 0.5, midi: m, vel: k ? 0.23 : 0.3 });
      });
      ev.push({ inst: 'cello', role: 'pad', beat: 0, midi: bar.bass < 36 ? bar.bass + 12 : bar.bass, vel: 0.5, dur: 3.1, shape: [[0, 0.8], [0.5, 1], [1, 0.7]] });
      ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: v2[3] + 12, vel: 0.3, dur: 3.1, attack: 0.6 });
      return ev;
    },
    mix: (p) => ({ piano: 1, cello: clamp(1 - (p.strip - 0.35) * 2.2), violin: clamp(1 - p.strip * 2.4) }),
  },

  // 4. ATTENTE — répétitions, silences, accords irrésolus. Le ré n'arrive presque jamais.
  attente: {
    tempo: 60,
    sections: { cell: [0, 1, 2, 3] },
    flow: () => 'cell',
    bar: (sec, i) => WAITING[i],
    render(bar, p, sec, idx, d) {
      const ev = [];
      if (idx === 0 && rnd() < p.fragility * 0.5) return { rest: true, ev };
      if (bar.bass) ev.push({ inst: 'piano', role: 'bass', beat: 0, midi: bar.bass, vel: 0.22 });
      ev.push({ inst: 'piano', role: 'acc', beat: 0.02, midi: bar.v[1], vel: 0.13 });
      ev.push({ inst: 'piano', role: 'acc', beat: 0.04, midi: bar.v[2], vel: 0.12 });
      for (let b = 0; b < 3; b++) {
        if (bar.pulseStop !== undefined && b > bar.pulseStop) break;
        ev.push({ inst: 'piano', role: 'pulse', beat: b, midi: bar.pulse, vel: 0.13 + (b === 0 ? 0.03 : 0) });
      }
      pianoMel(ev, bar, 0, 0.3);
      if (bar.maybe && rnd() < 0.4) ev.push({ inst: 'piano', role: 'mel', beat: bar.maybe[0], midi: bar.maybe[1], vel: 0.2, dur: bar.maybe[2] });
      if (idx === 0) ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: 79, vel: 0.18, dur: 6, attack: 1.8, shape: [[0, 0.3], [0.5, 1], [1, 0.4]] });
      return ev;
    },
    mix: () => ({ piano: 1, cello: 0, violin: 0.45 }),
  },

  // 5. RUPTURE — le violoncelle prend le thème, en do mineur. p.dissolve (0..1) éteint la musique.
  rupture: {
    tempo: 58,
    sections: { A: [0, 1, 2, 3, 4, 5, 6, 7], last: [0] },
    flow: (cur, f) => (f.lastNotes ? 'last' : 'A'),
    bar: (sec, i) => sacrificeBar(i, 1),
    render(bar, p, sec) {
      const ev = [];
      if (sec === 'last') {
        // Les dernières notes du thème : sol… mi♭… et le ré ne vient pas.
        ev.push({ inst: 'cello', role: 'last', beat: 0, midi: 55, vel: 0.55, dur: 2.6, attack: 0.35, shape: [[0, 0.8], [0.4, 1], [1, 0.6]] });
        ev.push({ inst: 'cello', role: 'last', beat: 2.4, midi: 63, vel: 0.45, dur: 4.5, attack: 0.4, release: 3.5, shape: [[0, 0.9], [0.3, 0.7], [1, 0.05]] });
        ev.push({ inst: 'piano', role: 'last', beat: 0, midi: 36, vel: 0.2, dur: 6 });
        ev.push({ inst: 'piano', role: 'last', beat: 0.03, midi: 51, vel: 0.12, dur: 6 });
        return { ev, endSilence: true };
      }
      const strong = bar.mel.length === 1;
      bar.mel.forEach(([b, m, d], k) => ev.push({
        inst: 'cello', role: 'mel', beat: b, midi: m - 12, dur: d + 0.12, vel: strong ? 0.82 : 0.6,
        attack: k ? 0.12 : 0.22, release: 0.5,
        shape: strong ? [[0, 0.7], [0.35, 1], [0.8, 0.9], [1, 0.75]] : [[0, 0.85], [0.6, 1], [1, 0.85]],
      }));
      const v2 = bar.v2 || bar.v;
      ev.push({ inst: 'piano', role: 'bass', beat: 0, midi: bar.bass < 40 ? bar.bass : bar.bass - 12, vel: 0.28 });
      bar.v.forEach((m, k) => ev.push({ inst: 'piano', role: 'acc', beat: 0.03 + k * 0.03, midi: m, vel: 0.15 }));
      if (bar.v2) bar.v2.forEach((m, k) => ev.push({ inst: 'piano', role: 'acc', beat: 2 + k * 0.03, midi: m, vel: 0.13 }));
      ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: v2[3] + 12, vel: 0.32, dur: 3.1, attack: 0.9, shape: [[0, 0.5], [0.6, 1], [1, 0.7]] });
      ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: v2[1] + 12, vel: 0.24, dur: 3.1, attack: 1.0 });
      return ev;
    },
    mix: (p) => ({ piano: 1 - 0.4 * p.dissolve, cello: 1, violin: clamp(1 - p.dissolve * 1.5) }),
  },

  // 6. SOLITUDE — quelques notes de piano, très espacées.
  solitude: {
    tempo: 56,
    sections: { cell: [0, 1, 2, 3, 4, 5] },
    flow: () => 'cell',
    bar: (sec, i) => SOLITUDE[i],
    barBeats: 6,
    pedal: 1,
    render(cell, p, sec, idx, d) {
      const ev = [];
      if (d.stateBars > 0 && rnd() < 0.12 + 0.3 * p.fragility) return { rest: true, ev };
      for (const [b, m] of cell.notes) ev.push({ inst: 'piano', role: 'mel', beat: b + gauss() * 0.15, midi: m, vel: 0.2 + rnd() * 0.07 });
      if (cell.low && rnd() < 0.7) ev.push({ inst: 'piano', role: 'bass', beat: 0, midi: cell.low, vel: 0.17 });
      return ev;
    },
    mix: () => ({ piano: 1, cello: 0, violin: 0 }),
  },

  // 7. RECONSTRUCTION — le thème initial revient, au piano seul, nostalgique et fragile.
  // p.color (0..1) : les couleurs qui reviennent font renaître un souffle de violons.
  reconstruction: {
    tempo: 58,
    sections: { A: [0, 1, 2, 3, 4, 5, 6, 7], A2: [8, 9, 10, 11, 12, 13, 14, 15], coda: [0, 1, 2], idle: [0, 4] },
    flow(cur, f) {
      if (cur === null) return 'A';
      if (cur === 'A') return 'A2';
      if (cur === 'A2') return f.ending ? 'coda' : 'idle';
      if (cur === 'idle') return f.ending ? 'coda' : 'idle';
      return 'end';
    },
    bar: (sec, i) => (sec === 'coda' ? CODA[i] : THEME[i]),
    render(bar, p, sec) {
      const ev = [];
      if (sec !== 'idle') pianoMel(ev, bar, 0, 0.32 + (bar.peak ? 0.06 : 0) - (sec === 'coda' ? 0.06 : 0));
      const v2 = bar.v2 || bar.v;
      if (sec === 'coda') {
        ev.push({ inst: 'piano', role: 'bass', beat: 0, midi: bar.bass, vel: 0.2 });
        bar.v.forEach((m, k) => ev.push({ inst: 'piano', role: 'acc', beat: 0.6 + k * 0.35, midi: m, vel: 0.13 }));
        if (bar.last) ev.push({ inst: 'piano', role: 'bass', beat: 0, midi: bar.bass - 12, vel: 0.16 });
        return { ev, slow: bar.slow, last: bar.last };
      }
      ev.push({ inst: 'piano', role: 'bass', beat: 0, midi: bar.bass, vel: 0.24 });
      ev.push({ inst: 'piano', role: 'acc', beat: 1, midi: bar.v[1], vel: 0.16 });
      ev.push({ inst: 'piano', role: 'acc', beat: 1.5, midi: bar.v[2], vel: 0.14 });
      ev.push({ inst: 'piano', role: 'acc', beat: 2, midi: v2[3], vel: 0.15 });
      if (p.color > 0.05) ev.push({ inst: 'violin', role: 'pad', beat: 0, midi: v2[2] + 12, vel: 0.15 + 0.15 * p.color, dur: 3.2, attack: 1.2 });
      return ev;
    },
    mix: (p) => ({ piano: 1, cello: 0, violin: 0.55 * p.color }),
  },
};

// ---------------- Interprétation ----------------
const ROLE_LAG = { bass: 0, acc: 0.006, pulse: 0.004, mel: 0.018, mel2: 0.022, pad: 0.03, counter: 0.03, last: 0 };

export class Director {
  constructor(engine) {
    this.e = engine;
    this.ctx = engine.ctx;
    this.p = { intensity: 0.4, warmth: 0, strip: 0, pain: 0, fragility: 0.3, dissolve: 0, color: 0 };
    this.flags = {};
    this.state = null;
    this.queue = [];
    this.running = false;
    this.listeners = [];
  }

  on(fn) { this.listeners.push(fn); }
  emit(ev, data) { for (const l of this.listeners) l(ev, data); }

  set(params) { Object.assign(this.p, params); this.applyMix(this.ctx.currentTime, 1.5); }
  flag(name, v = true) { this.flags[name] = v; }

  start(state, when = this.ctx.currentTime + 0.1) {
    this.state = state; this.section = null; this.pos = 0; this.barCount = 0; this.stateBars = 0;
    this.nextBar = when; this.running = true; this.silenced = false;
    this.applyMix(when, 0.5);
    if (!this.timer && !(this.ctx instanceof OfflineAudioContext)) this.timer = setInterval(() => this.tick(), 40);
  }

  // Changer d'état : à la mesure suivante (par défaut) ou à la fin de la phrase.
  goTo(state, { at = 'bar', fade = 3 } = {}) {
    if (!this.running || this.silenced) { this.start(state); return; }
    this.pending = { state, at, fade };
  }

  applyMix(when, time = 2) {
    if (!this.state) return;
    const m = STATES[this.state].mix(this.p);
    for (const k of ['piano', 'cello', 'violin']) this.e.setLayer(k, this.silenced ? 0 : m[k], when, time);
  }

  // Silence intentionnel : la musique s'efface (les résonances restent).
  silence(fade = 3) {
    this.silenced = true; this.running = false; this.queue = [];
    for (const k of ['piano', 'cello', 'violin']) this.e.setLayer(k, 0, this.ctx.currentTime, fade);
  }

  stop() { this.silence(1); clearInterval(this.timer); this.timer = null; }

  tick() {
    if (!this.running) return;
    const now = this.ctx.currentTime;
    while (this.running && this.nextBar < now + 0.45) this.renderBar();
    this.dispatch(now + 0.22);
  }

  // ---- Une mesure, jouée comme un humain la jouerait ----
  renderBar() {
    if (this.pending && (this.pending.at === 'bar' || this.pos === 0)) {
      const { state, fade } = this.pending; this.pending = null;
      this.state = state; this.section = null; this.pos = 0; this.stateBars = 0;
      this.applyMix(this.nextBar, fade);
    }
    const S = STATES[this.state];
    if (this.section === null || this.pos >= S.sections[this.section].length) {
      this.section = S.flow(this.section, this.flags);
      this.pos = 0;
      if (this.section === 'end') { this.running = false; this.emit('end'); return; }
    }
    const idx = this.pos;
    const barData = S.bar(this.section, S.sections[this.section][idx], this.p);
    let out = S.render(barData, this.p, this.section, idx, this);
    let ev = Array.isArray(out) ? out : out.ev;
    const beats = S.barBeats || 3;
    const phrasePos = idx % 4;
    // rubato : les fins de phrase s'étirent, le milieu avance un peu
    const shapes = [[1.0, 0.98, 0.99], [0.98, 0.97, 1.01], [0.99, 0.98, 1.03], [1.02, 1.07, 1.18]];
    const sh = shapes[phrasePos];
    const tempo = S.tempo * (1 + 0.035 * (this.p.intensity - 0.4)) * (1 - 0.06 * this.p.fragility);
    const spb = (60 / tempo) * (out.slow || 1);
    const bt = [this.nextBar];
    for (let b = 0; b < beats; b++) bt.push(bt[b] + spb * (sh[b % 3] || 1) * (1 + gauss() * 0.012));
    let end = bt[beats];
    if (phrasePos === 3) end += spb * (0.2 + rnd() * 0.35); // respiration
    const beatTime = (b) => { const i = Math.min(beats - 1, Math.floor(b)); return bt[i] + (bt[i + 1] - bt[i]) * (b - i); };
    // nuance de la phrase
    const arc = [0.94, 1.0, 1.05, 0.9][phrasePos] * (1 + gauss() * 0.03);
    const pedalEnd = S.pedal ? end + (end - this.nextBar) * S.pedal : end;
    const t0 = this.nextBar;
    for (const e of ev) {
      const t = beatTime(e.beat) + (ROLE_LAG[e.role] || 0) + gauss() * 0.007;
      const vel = clamp(e.vel * arc * (1 + gauss() * 0.06) * (e.beat === 0 ? 1.04 : 1), 0.03, 1);
      const dur = e.dur ? beatTime(Math.min(beats, e.beat + e.dur)) - beatTime(e.beat) + Math.max(0, e.beat + e.dur - beats) * spb : null;
      this.queue.push({ ...e, t: Math.max(t, t0 - 0.02), vel, durS: dur, pedalOff: pedalEnd + 0.04 + rnd() * 0.03, r: rnd() });
    }
    this.queue.sort((a, b) => a.t - b.t);
    this.emit('bar', { state: this.state, section: this.section, index: idx, chord: barData.ch, time: t0, duration: end - t0 });
    this.nextBar = out.rest ? end + spb * 1.5 : end;
    this.pos++;
    this.barCount++;
    this.stateBars++;
    if (out.endSilence) {
      // après les dernières notes : silence total
      this.running = false; this.silenced = true;
      this.emit('lastNotes', { until: end + 4 });
    }
    if (out.last) { this.running = false; this.emit('end', { until: end + 6 }); }
  }

  dispatch(until) {
    while (this.queue.length && this.queue[0].t < until) this.play(this.queue.shift());
  }

  play(e) {
    const p = this.p;
    // la rupture : les notes disparaissent une à une, la mélodie en dernier
    if (p.dissolve > 0 && e.role !== 'last') {
      const keep = e.role === 'mel' ? 1.15 - p.dissolve : 1 - p.dissolve * 1.3;
      if (e.r > keep) return;
    }
    const vel = e.vel * (1 - 0.45 * p.dissolve);
    if (e.inst === 'piano') {
      const stop = this.e.piano(e.midi, e.t, vel, { bus: e.bus || 'piano' });
      const off = e.role === 'last' ? e.t + 6 : e.pedalOff;
      stop(Math.max(off, e.t + 0.15));
    } else {
      this.e.strings(e.inst, e.midi, e.t, e.durS || 2, vel, { bus: e.bus || e.inst, attack: e.attack || 0.35, release: e.release || 0.9, shape: e.shape, pan: e.inst === 'cello' ? 0.18 : -0.15 });
    }
    this.emit('note', e);
  }

  // ---- Repères musicaux déclenchés par le joueur (jamais imposés) ----
  // motif : sol–mi♭–ré joué au prochain temps, dans le tempo courant.
  cue(name, opts = {}) {
    const now = this.ctx.currentTime;
    const t = now + 0.08;
    if (name === 'motif') {
      const o = opts.octave ?? 12;
      [[0, 67], [0.62, 75], [1.25, 74]].forEach(([dt, m], k) => this.e.piano(m + o, t + dt + gauss() * 0.01, 0.28 - k * 0.02, { dur: 3 }));
    }
    if (name === 'echo') {
      // un souvenir : le thème amoureux revient, lointain
      const notes = opts.love ? [[0, 67], [0.7, 75], [1.4, 74], [2.3, 79]] : [[0, 67], [0.7, 75], [1.4, 74]];
      notes.forEach(([dt, m], k) => this.e.piano(m, t + dt * 1.1, 0.3, { bus: 'echo', dur: 4 }));
      this.e.strings('violin', 70, t, 4.5, 0.25, { bus: 'echo', attack: 1.5, release: 2.5 });
    }
    if (name === 'note') this.e.piano(opts.midi, t, opts.vel ?? 0.22, { dur: opts.dur ?? 3, bus: opts.bus || 'piano' });
  }
}

export { STATES };
