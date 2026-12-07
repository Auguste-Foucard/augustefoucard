// Le thème de Nélya : la musique des retrouvailles. Tout est synthétisé comme le reste du son du jeu, mais ce n'est plus
// la nappe pentatonique : c'est une vraie petite pièce écrite, jouée sur un piano feutré (marteaux étouffés, attaque
// douce, timbre qui s'assombrit en résonnant, deux cordes légèrement désaccordées, pédale qui change avec les accords)
// et des cloches de cristal qui n'entrent qu'à mesure que la couleur revient dans le café.
//
// 72 à la noire environ, avec un vrai rubato (respirations en fin de phrase, point d'orgue avant la résolution).
// Forme : levée seule au contact des mains → phrase A en si mineur (le motif reste en suspens sur le mi) → phrase B,
// lumineuse, le motif monte d'une quarte → retour du motif tel qu'au début, mais l'accord s'assombrit (sol mineur :
// sourire, larmes) → suspension, point d'orgue → le motif se pose enfin sur le ré. Puis une coda calme qui boucle tant
// que la scène dure.
import { audio } from './audio.js';
import { clamp, rand } from './util.js';

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** Le motif de Nélya : une levée (la), une sixte qui monte (fa♯), deux pas qui redescendent (mi, ré), et une note qui
 *  reste en suspens (mi). Dans les retrouvailles, il finit par se poser sur le ré. Toutes ses notes sont dans la
 *  gamme pentatonique du jeu : on peut le glisser par-dessus n'importe quel moment de la nappe. */
export const NELYA = { notes: [69, 78, 76, 74, 76], beats: [0.5, 1, 0.5, 0.5, 2] };

// Les accords (main gauche), en voicings ouverts ; l'ordre sert aux motifs d'accompagnement.
const V = {
  Bm: [47, 54, 59, 61, 62], G: [43, 50, 57, 59, 62], DF: [42, 50, 57, 62, 64], Asus: [45, 52, 57, 62, 64], A: [45, 52, 57, 61, 64],
  Fm: [42, 49, 57, 61, 64], Gm6: [43, 50, 58, 62, 64], D: [38, 45, 54, 57, 64], Gmaj7: [43, 50, 59, 62, 66], Bm7: [47, 54, 57, 62, 66],
};
// Motifs d'accompagnement : [temps, indice dans l'accord, poids]
const PAT = {
  soft: [[0, 0, 1], [0.5, 1, 0.68], [1.25, 3, 0.55], [2.5, 2, 0.5]],
  half: [[0, 0, 1], [0.5, 1, 0.66], [1, 3, 0.52]],
  flow: [[0, 0, 1], [0.5, 1, 0.7], [1, 2, 0.62], [1.5, 3, 0.58], [2, 4, 0.6], [2.5, 3, 0.52], [3, 2, 0.55], [3.5, 1, 0.48]],
  roll: [[0, 0, 1], [0.07, 1, 0.8], [0.14, 2, 0.7], [0.21, 3, 0.62], [0.28, 4, 0.58]],
  coda: [[0, 0, 1], [0.5, 1, 0.6], [1, 3, 0.5], [2, 2, 0.45], [3, 4, 0.4]],
};
// La partition. ch : [accord, début, durée, motif] ; bpm : [début, fin] de mesure ; lh : nuance de la main gauche ;
// mel : [temps, note, durée, vélocité] ; bell : [temps, note, vélocité, couleur nécessaire] ; pad : cordes douces.
const BARS = [
  { ch: [['Bm', 0, 4, 'soft']], bpm: [70, 69], lh: 0.2,
    mel: [[0, 78, 1, 0.42], [1, 76, 0.5, 0.34], [1.5, 74, 0.5, 0.31], [2, 76, 2, 0.37]], bell: [] },
  { ch: [['G', 0, 4, 'soft']], bpm: [69, 68], lh: 0.2,
    mel: [[1, 74, 1, 0.32], [2, 71, 1.5, 0.29], [3.5, 69, 0.5, 0.31]], bell: [] },
  { ch: [['DF', 0, 4, 'soft']], bpm: [70, 70], lh: 0.22,
    mel: [[0, 78, 1, 0.42], [1, 76, 0.5, 0.35], [1.5, 74, 0.5, 0.33], [2, 81, 2, 0.39]], bell: [] },
  { ch: [['Asus', 0, 2, 'half'], ['A', 2, 2, 'half']], bpm: [70, 61], lh: 0.22,
    mel: [[0, 79, 1, 0.35], [1, 78, 1, 0.33], [2, 76, 1.5, 0.35], [3.5, 74, 0.5, 0.38]],
    bell: [] },
  // le monde a retrouvé ses couleurs : le motif, une quarte plus haut ; la main gauche se met à couler
  { ch: [['G', 0, 4, 'flow']], bpm: [71, 72], lh: 0.27, oct: 1, pad: 1,
    mel: [[0, 83, 1, 0.56], [1, 81, 0.5, 0.47], [1.5, 79, 0.5, 0.45], [2, 81, 2, 0.51]],
    bell: [[0, 86, 0.32, 0.5], [1.5, 91, 0.24, 0.55], [2, 90, 0.3, 0.6], [3, 88, 0.26, 0.6]] },
  { ch: [['A', 0, 4, 'flow']], bpm: [72, 72], lh: 0.28, oct: 1, pad: 1,
    mel: [[0.5, 76, 0.5, 0.41], [1, 78, 0.5, 0.43], [1.5, 79, 0.5, 0.46], [2, 81, 1.5, 0.52], [3.5, 83, 0.5, 0.5]],
    bell: [[0, 88, 0.28, 0.62], [1, 85, 0.24, 0.66], [2, 88, 0.28, 0.7], [3, 93, 0.24, 0.74]] },
  { ch: [['Fm', 0, 4, 'flow']], bpm: [72, 70], lh: 0.3, oct: 1, pad: 1,
    mel: [[0, 85, 1.5, 0.6], [1.5, 83, 0.5, 0.49], [2, 81, 1, 0.47], [3, 78, 1, 0.44]],
    bell: [[0, 90, 0.32, 0.72], [1, 88, 0.24, 0.75], [2, 85, 0.28, 0.78], [3, 81, 0.24, 0.8]] },
  { ch: [['Bm', 0, 4, 'flow']], bpm: [69, 62], lh: 0.27, oct: 1, pad: 1,
    mel: [[0, 74, 1.5, 0.43], [1.5, 76, 0.5, 0.4], [2, 78, 1.5, 0.45], [3.5, 69, 0.5, 0.36]],
    bell: [[0, 86, 0.28, 0.82], [1, 90, 0.22, 0.84], [2, 93, 0.26, 0.86], [3, 90, 0.2, 0.88]] },
  // le motif revient tel qu'au début ; dessous, l'accord s'assombrit une seconde (sol mineur) : sourire, larmes
  { ch: [['G', 0, 2, 'half'], ['Gm6', 2, 2, 'half']], bpm: [66, 63], lh: 0.25, pad: 0.85,
    mel: [[0, 78, 1, 0.48], [1, 76, 0.5, 0.4], [1.5, 74, 0.5, 0.38], [2, 76, 2, 0.45]], bell: [[0, 90, 0.24, 0.5], [2, 88, 0.2, 0.5]] },
  { ch: [['Asus', 0, 2, 'half'], ['A', 2, 2, 'half']], bpm: [62, 52], lh: 0.23, pad: 0.7, hold: 0.45,
    mel: [[0, 74, 2, 0.38], [2, 73, 1.5, 0.34], [3.5, 69, 0.5, 0.31]], bell: [[2, 85, 0.2, 0.4]] },
  // et il se pose enfin : la sixte, les deux pas, et le ré (plus de question) ; les cloches le redisent, plus haut
  { ch: [['D', 0, 4, 'roll']], bpm: [62, 60], lh: 0.27, pad: 0.7,
    mel: [[0, 78, 1, 0.42], [1, 76, 0.5, 0.34], [1.5, 74, 2.5, 0.37]], bell: [[1, 81, 0.18, 0.3], [1.5, 90, 0.2, 0.3], [2.5, 88, 0.18, 0.3], [3, 86, 0.22, 0.3]] },
  { ch: [['Gmaj7', 0, 2, 'half'], ['D', 2, 2, 'roll']], bpm: [60, 50], lh: 0.19, pad: 0.5, hold: 0.8, mel: [], bell: [[2.5, 86, 0.16, 0.2]] },
];
// La coda : quatre mesures qui tournent doucement sous les paroles ; le motif y revient de temps en temps, jamais pareil.
const CODA = [['D'], ['Bm7'], ['Gmaj7'], ['Asus', 'A']];
const CODA_MEL = [
  { bell: [[4, 90, 0.16], [5, 88, 0.13], [5.5, 86, 0.12], [6, 88, 0.15]] }, // le motif, tout en haut, aux cloches
  { mel: [[7.5, 69, 0.5, 0.24], [8, 78, 1, 0.28], [9, 76, 0.5, 0.23], [9.5, 74, 0.5, 0.21], [10, 76, 2, 0.24]] }, // au piano, à mi-voix
  { bell: [[0.5, 86, 0.12]], mel: [[12, 73, 2, 0.2]] },
];
const BEAT0 = 1.35; // la levée seule (le contact), avant la première mesure : un point d'orgue

/** Le temps (s) écoulé dans une mesure à `b` temps de son début, le tempo glissant de bpm0 à bpm1. */
function clock(b, [bpm0, bpm1], len = 4) { let s = 0; const n = Math.ceil(b * 16); for (let i = 0; i < n; i++) { const x = Math.min(b, (i + 0.5) / 16); s += (Math.min(b, (i + 1) / 16) - i / 16) * 60 / (bpm0 + (bpm1 - bpm0) * clamp(x / len, 0, 1)); } return s; }

class Theme {
  constructor() { this.on = false; this.light = 0; this.ev = []; this.i = 0; this.barStart = []; }
  get ctx() { return audio.ctx; }
  ready() {
    const c = this.ctx; if (!c) return false; if (this.wave) return true;
    // le spectre du piano feutré : peu d'harmoniques, la 7e presque absente (le marteau frappe vers le septième de la corde)
    const H = [0, 1, 0.46, 0.24, 0.13, 0.08, 0.045, 0.008, 0.022, 0.012, 0.006]; this.wave = c.createPeriodicWave(new Float32Array(H.length), new Float32Array(H));
    const H2 = [0, 1, 0.62, 0.38, 0.26, 0.16, 0.1, 0.06]; this.strW = c.createPeriodicWave(new Float32Array(H2.length), new Float32Array(H2)); return true;
  }
  /** Un bus de sortie propre au thème (on peut le faire taire sans toucher au reste) : sec + réverbération. */
  bus(level = 1) {
    const c = this.ctx; const o = c.createGain(); o.gain.value = level; o.connect(audio.dry);
    const v = c.createGain(); v.gain.value = 0.62; o.connect(v); v.connect(audio.verbIn);
    const b = c.createGain(); b.gain.value = 1; b.connect(o); const bv = c.createGain(); bv.gain.value = 0.75; b.connect(bv); bv.connect(audio.verbIn); const bd = c.createGain(); bd.gain.value = 0.5; b.connect(bd); bd.connect(audio.delayIn);
    return { o, b };
  }
  // ---------- les instruments ----------
  /** Piano feutré. t, off : temps absolus (contexte audio) ; vel 0..1. */
  piano(m, t, vel, off, pan = 0, out = this.out) {
    const c = this.ctx; const f = mtof(m); vel = clamp(vel, 0.05, 1);
    const g = c.createGain(); g.gain.value = 0; let o = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -0.8, 0.8); g.connect(p); o = p; } o.connect(out.o);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.45; lp.connect(g);
    const top = clamp(f * (1.5 + vel * 3.4), f * 1.25, 3400); lp.frequency.setValueAtTime(top, t); lp.frequency.setTargetAtTime(Math.max(f * 1.12, 240), t + 0.03, 0.55 + vel * 0.4);
    const atk = 0.009 + (1 - vel) * 0.016; const peak = Math.pow(vel, 1.25) * 0.34 * (m < 50 ? 0.78 : 1); const tl = clamp(3.6 - (m - 60) * 0.07, 1, 5);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + atk); g.gain.setTargetAtTime(peak * 0.42, t + atk, 0.17); g.gain.setTargetAtTime(0, t + atk + 0.42, tl);
    g.gain.setTargetAtTime(0, Math.max(off, t + atk + 0.05), 0.14 + (m < 55 ? 0.12 : 0)); // la pédale se lève
    const dc = rand(0.8, 2.2); const end = off + 1.2;
    for (const [d, a] of [[-dc, 0.52], [dc, 0.48]]) { const s = c.createOscillator(); s.setPeriodicWave(this.wave); s.frequency.value = f; s.detune.value = d; const sg = c.createGain(); sg.gain.value = a; s.connect(sg); sg.connect(lp); s.start(t); s.stop(end); }
    // le marteau feutré : un petit souffle sourd, presque rien
    const n = c.createBufferSource(); n.buffer = audio.noise; const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = clamp(f * 2, 380, 1900); nf.Q.value = 0.9;
    const ng = c.createGain(); ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(vel * 0.05, t + 0.004); ng.gain.setTargetAtTime(0, t + 0.005, 0.014); n.connect(nf); nf.connect(ng); ng.connect(o); n.start(t, Math.random() * 1.5); n.stop(t + 0.12);
  }
  /** Cloche de cristal : un fondamental et son jumeau un peu désaccordé (qui « tourne »), un éclat inharmonique bref. */
  bell(m, t, vel, pan = 0, out = this.out) {
    const c = this.ctx; const f = mtof(m); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.2, t + 0.002);
    let o = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -0.8, 0.8); g.connect(p); o = p; } o.connect(out.b);
    for (const [r, a, tau] of [[1, 1, 1.7], [1.0024, 0.5, 2.3], [2, 0.14, 0.75], [4.07, 0.08, 0.2], [6.9, 0.035, 0.08]]) {
      const s = c.createOscillator(); s.frequency.value = f * r; const sg = c.createGain(); sg.gain.setValueAtTime(a, t); sg.gain.setTargetAtTime(0, t + 0.003, tau); s.connect(sg); sg.connect(g); s.start(t); s.stop(t + tau * 6 + 0.1);
    }
  }
  /** Cordes très douces (une nappe qui suit l'harmonie du thème, dans la partie lumineuse). */
  strings(ch, t, off, lvl, out = this.out) {
    const c = this.ctx; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 950; lp.Q.value = 0.3; const g = c.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(lvl * 0.05, t + 1.4); g.gain.setTargetAtTime(0, off, 0.7); lp.connect(g); g.connect(out.o);
    for (const m of ch.slice(1)) for (const d of [-7, 6]) { const s = c.createOscillator(); s.setPeriodicWave(this.strW); s.frequency.value = mtof(m); s.detune.value = d + rand(-2, 2); const sg = c.createGain(); sg.gain.value = 0.09; s.connect(sg); sg.connect(lp); s.start(t); s.stop(off + 4); }
  }
  // ---------- la partition → des évènements datés ----------
  /** Une mesure à partir du temps t (s, relatif) : ses évènements, et le temps de la mesure suivante. */
  bar(B, t, light = true) {
    const ev = []; const at = (b) => t + clock(b, B.bpm); const lh = B.lh;
    for (const [name, b0, len, pat] of B.ch) {
      const ch = V[name]; const off = at(b0 + len) + 0.04; // la pédale change juste après l'accord suivant
      for (const [b, k, w] of PAT[pat]) { if (b >= len) continue; const m = ch[k]; ev.push({ t: at(b0 + b) + rand(-0.008, 0.008), k: 'p', m, v: lh * w * rand(0.93, 1.06), off, pan: -0.25 + (m - 38) / 120 }); }
      if (B.oct) ev.push({ t: at(b0) - 0.012, k: 'p', m: ch[0] - 12, v: lh * 0.62, off, pan: -0.3 });
      if (B.pad) ev.push({ t: at(b0) - 0.3, k: 's', ch, off: at(b0 + len) + 0.25, v: B.pad });
      for (const [b, m, d, v] of B.mel || []) if (b >= b0 && b < b0 + len) ev.push({ t: at(b) + 0.016 + rand(-0.01, 0.012), k: 'p', m, v: v * rand(0.95, 1.05), off: Math.max(at(b + d), off), pan: 0.1 });
    }
    for (const [b, m, v, need] of B.bell || []) ev.push({ t: at(b) + rand(0, 0.02), k: 'b', m, v, need: light ? need : 0, pan: (m % 2 ? 0.38 : -0.34) });
    return { ev, end: at(4) + (B.hold || 0) };
  }
  build() {
    const ev = [{ t: 0.12, k: 'p', m: 69, v: 0.34, off: BEAT0 + 0.9, pan: 0.1 }]; let t = BEAT0; this.barStart = [0];
    for (const B of BARS) { this.barStart.push(t); const r = this.bar(B, t); ev.push(...r.ev); t = r.end; }
    this.barStart.push(t); this.codaT = t; this.codaN = 0; return ev.sort((a, b) => a.t - b.t);
  }
  /** Un tour de coda (quatre mesures). */
  coda() {
    const n = this.codaN++; const extra = CODA_MEL[n % CODA_MEL.length]; let t = this.codaT; const ev = [];
    CODA.forEach((names, i) => { const ch = names.length > 1 ? [[names[0], 0, 2, 'half'], [names[1], 2, 2, 'half']] : [[names[0], 0, 4, 'coda']];
      const mel = (extra.mel || []).filter(([b]) => b >= i * 4 && b < i * 4 + 4).map(([b, ...r]) => [b - i * 4, ...r]); const bell = (extra.bell || []).filter(([b]) => b >= i * 4 && b < i * 4 + 4).map(([b, m, v]) => [b - i * 4, m, v, 0]);
      const r = this.bar({ ch, bpm: i === 3 ? [64, 58] : [64, 63], lh: 0.15, mel, bell, pad: i === 0 && n === 0 ? 0.35 : 0 }, t, false); ev.push(...r.ev); t = r.end; });
    this.codaT = t; return ev.sort((a, b) => a.t - b.t);
  }
  play(e) {
    const T = this.t0 + e.t; if (e.k === 'p') this.piano(e.m, T, e.v, this.t0 + e.off, e.pan);
    else if (e.k === 's') this.strings(e.ch, T, this.t0 + e.off, e.v);
    else { const k = clamp((this.light - e.need + 0.08) / 0.16, 0, 1); if (k > 0) this.bell(e.m, T, e.v * k * (0.55 + 0.45 * this.light), e.pan); }
  }
  // ---------- lecture ----------
  start() {
    this.stop(0.3); this.on = true; this.light = 0; this.ev = this.build(); this.i = 0; this.p0 = performance.now();
    if (!this.ready()) return; const c = this.ctx; this.t0 = c.currentTime + 0.03; this.out = this.bus(1);
    const tick = () => {
      if (c.state !== 'running') return; const now = c.currentTime - this.t0;
      while (this.i < this.ev.length && this.ev[this.i].t < now + 0.35) { const e = this.ev[this.i++]; if (e.t > now - 0.05) this.play(e); }
      if (this.i >= this.ev.length - 2 && this.codaT - now < 3) { this.ev = this.ev.slice(this.i).concat(this.coda()); this.i = 0; }
    };
    tick(); this._tick = setInterval(tick, 90);
  }
  /** Le thème s'éteint en douceur (fin de scène). */
  stop(fade = 3) {
    if (!this.on) return; this.on = false; clearInterval(this._tick); const o = this.out; this.out = null; if (!o || !this.ctx) return;
    o.o.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 4); setTimeout(() => o.o.disconnect(), fade * 1000 + 3000);
  }
  /** Le niveau d'ensemble (sous les paroles, la coda se fait plus discrète). */
  level(k, fade = 2) { if (this.out) this.out.o.gain.setTargetAtTime(k, this.ctx.currentTime, fade / 3); }
  /** Secondes écoulées depuis le début du thème (même sans son). */
  at() { if (!this.on) return Infinity; return this.ctx && this.t0 !== undefined && this.out ? this.ctx.currentTime - this.t0 : (performance.now() - this.p0) / 1000; }
  /** Le début de la mesure i (1 = la première après la levée). */
  barT(i) { return this.barStart[i] ?? 0; }
}
export const theme = new Theme();

/** Le motif de Nélya, cité ailleurs, discrètement. kind : 'piano' | 'bell' ; oct : octaves en plus ; home : il se pose
 *  sur le ré au lieu de rester en suspens. */
export function motif({ kind = 'piano', vel = 0.26, oct = 0, bpm = 66, delay = 0, pan = 0.1, home = false } = {}) {
  if (!audio.live() || !theme.ready()) return; const c = audio.ctx; const out = theme.quote || (theme.quote = theme.bus(1)); let t = c.currentTime + 0.03 + delay; const beat = 60 / bpm;
  NELYA.notes.forEach((m0, i) => {
    let m = m0 + oct * 12, d = NELYA.beats[i]; if (home && i === 4) { m -= 2; d = 3; }
    const w = 1 + (i === 3 ? 0.12 : 0) + (i === 4 ? 0.25 : 0); const v = vel * [0.8, 1.1, 0.9, 0.82, 0.95][i] * rand(0.94, 1.05);
    if (kind === 'bell') theme.bell(m, t + rand(0, 0.015), v, pan + (i % 2 ? 0.2 : -0.2), out); else theme.piano(m, t + rand(0, 0.012), v, t + d * beat * 1.6 + 0.6, pan, out);
    t += d * beat * w;
  });
}

// ---------- Le rapprochement des mains ----------
/** Un tintement de cristal (une note de célesta/cloche, plus clair que les cloches du thème), pour les éclats de
 *  lumière : la scène fait naître l'éclat et sa note au même instant, ils sont donc toujours synchronisés. */
export function chime(m, { vel = 0.3, pan = 0, delay = 0 } = {}) {
  if (!audio.live() || !theme.ready()) return; const c = audio.ctx; const out = theme.chOut || (theme.chOut = theme.bus(1)); const t = c.currentTime + 0.004 + delay;
  theme.bell(m, t, vel, pan, out);
  // une octave plus haut, à peine : le scintillement
  const f = mtof(m + 12); const o = c.createOscillator(); o.frequency.value = f; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.035, t + 0.002); g.gain.setTargetAtTime(0, t + 0.003, 0.35);
  let n = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -0.8, 0.8); g.connect(p); n = p; } o.connect(g); n.connect(out.b); o.start(t); o.stop(t + 2.2);
}
/** Une nappe rêveuse, tout bas (si mineur avec neuvième et onzième, sans basse), pendant que les mains se cherchent.
 *  open(k) : elle s'éclaire à mesure qu'elles se rapprochent. */
export const hum = {
  on: false,
  start(fade = 3) {
    if (this.on || !audio.ctx || !theme.ready()) return; const c = audio.ctx; const t = c.currentTime; this.on = true; const out = theme.bus(1);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = 0.4; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + fade); lp.connect(g); g.connect(out.o);
    const lfo = c.createOscillator(); lfo.frequency.value = 0.13; const lg = c.createGain(); lg.gain.value = 0.012; lfo.connect(lg); lg.connect(g.gain); lfo.start(t);
    const os = [lfo]; for (const m of [59, 66, 69, 73, 76]) for (const [type, d, a] of [['sine', -5, 0.16], ['triangle', 6, 0.1]]) { const o = c.createOscillator(); o.type = type; o.frequency.value = mtof(m); o.detune.value = d + rand(-2, 2); const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); os.push(o); }
    this.n = { lp, g, os, out };
  },
  open(k) { if (this.on && this.n) this.n.lp.frequency.setTargetAtTime(500 + k * 1700, audio.ctx.currentTime, 0.3); },
  stop(fade = 3) {
    if (!this.on) return; this.on = false; const n = this.n; this.n = null; const t = audio.ctx.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(n.g.gain.value, t); n.g.gain.linearRampToValueAtTime(0, t + fade);
    for (const o of n.os) o.stop(t + fade + 0.1); setTimeout(() => n.out.o.disconnect(), fade * 1000 + 600);
  },
};
