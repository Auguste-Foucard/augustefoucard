// L'air principal du jeu : ce qui joue, tout bas, sous presque tout. Il remplace l'ancienne nappe à quatre accords.
// Inspiré de « Press the Buttons » : un arpège de piano qui roule en croches (fondamentale, quinte, octave, tierce,
// quinte… et la septième majeure qui scintille de temps en temps), une nappe douce, une basse lente, et une mélodie
// en notes longues, tout en haut. Transposé en ré majeur, la tonalité du jeu, pour que les petits sons des gestes,
// le motif de Nélya et le reste tombent toujours juste.
//
// Il suit la chaleur du monde (audio.warm) : au début, quand tout est gris, il ne reste que quelques notes de l'arpège
// et la nappe ; plus le personnage se réchauffe, plus l'arpège se remplit, puis la basse arrive, puis la mélodie.
// Tout passe par la nappe (audio.padBus) : hush, duckPad, swell, stopMusic et le filtre qui s'ouvre avec la chaleur
// s'appliquent donc tels quels.
import { audio } from './audio.js';
import { theme } from './score.js';
import { clamp, rand } from './util.js';

const BPM = 126; const E8 = 60 / BPM / 2; // une croche
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// Les accords (2 mesures chacun) : [nom, fondamentale (MIDI, grave), tierce (demi-tons), couleur (demi-tons au-dessus
// de la fondamentale : 11 septième majeure, 10 septième, 14 neuvième, 9 sixte)]
const PROG = [
  // A : la maison
  ['D', 50, 4, 11], ['D', 50, 4, 14], ['G', 43, 4, 11], ['A', 45, 4, 14], ['D', 50, 4, 11], ['Bm', 47, 3, 10], ['G', 43, 4, 14], ['A', 45, 4, 10],
  // B : un peu de mélancolie
  ['Bm', 47, 3, 14], ['Bm', 47, 3, 10], ['G', 43, 4, 11], ['G', 43, 4, 14], ['F#m', 42, 3, 10], ['Bm', 47, 3, 10], ['G', 43, 4, 11], ['A', 45, 4, 10],
  // C : on s'éloigne, on revient (le la mineur et le sol mineur empruntés, comme à la fin du morceau)
  ['Em', 40, 3, 10], ['Em', 40, 3, 14], ['A', 45, 4, 14], ['A', 45, 4, 10], ['Am', 45, 3, 10], ['Gm', 43, 3, 9], ['D', 50, 4, 14], ['D', 50, 4, 11],
];
// La mélodie : pour chaque accord, [croche, note, durée en croches] (16 croches par accord).
const MEL = [
  [[0, 78, 6], [6, 76, 2], [8, 74, 8]], [[4, 81, 4], [8, 78, 8]], [[0, 79, 6], [6, 78, 2], [8, 76, 8]], [[0, 76, 4], [4, 73, 4], [8, 76, 8]],
  [[0, 78, 6], [6, 81, 2], [8, 86, 8]], [[0, 85, 4], [4, 83, 4], [8, 78, 8]], [[0, 79, 4], [4, 81, 4], [8, 83, 6], [14, 81, 2]], [[0, 79, 4], [4, 78, 4], [8, 76, 8]],
  [[0, 74, 8], [8, 78, 8]], [[0, 76, 6], [6, 74, 2], [8, 73, 8]], [[0, 71, 8], [8, 74, 8]], [[0, 79, 16]],
  [[0, 81, 6], [6, 78, 2], [8, 76, 8]], [[0, 74, 8], [8, 73, 4], [12, 74, 4]], [[0, 76, 8], [8, 79, 8]], [[0, 78, 4], [4, 76, 4], [8, 73, 8]],
  [[0, 79, 8], [8, 78, 4], [12, 76, 4]], [[0, 74, 16]], [[0, 73, 6], [6, 76, 2], [8, 81, 8]], [[0, 79, 16]],
  [[0, 76, 8], [8, 72, 8]], [[0, 70, 8], [8, 74, 8]], [[0, 78, 16]], [],
];
// Quelles croches de l'arpège jouent selon la chaleur (de la plus froide à la plus chaude).
const MASKS = [[0, 8], [0, 4, 8, 12], [0, 2, 4, 6, 8, 10, 12, 14], [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14], null];

class Air {
  constructor() { this.on = false; this.i = 0; }
  /** Les notes de l'arpège d'un accord, sur deux mesures (comme l'introduction du morceau : ça monte, ça redescend). */
  arp([, root, third, color]) {
    let r = root; while (r < 57) r += 12; // la fondamentale vers ré3–si3
    const f = r + 7, o = r + 12, t = r + 12 + third, f2 = r + 19, c = r + 12 + color;
    return [r, f, o, t, f2, t, o, f, o, t, f2, t, c, t, o, f];
  }
  out() {
    const c = audio.ctx; if (this.bus && this.bus.ctx === c) return this.bus;
    const o = c.createGain(); o.gain.value = 5; o.connect(audio.padBus); const b = c.createGain(); b.gain.value = 3; b.connect(audio.padBus);
    return (this.bus = { o, b, ctx: c });
  }
  start() {
    if (this.on || !audio.ctx || !theme.ready()) return; this.on = true; const c = audio.ctx; this.t = c.currentTime + 0.2; this.i = this.i % PROG.length; this.loopN = this.loopN || 0;
    const tick = () => { if (c.state !== 'running') { this.t = Math.max(this.t, c.currentTime + 0.1); return; } while (this.t < c.currentTime + 0.6) this.chord(); };
    tick(); clearInterval(this._t); this._t = setInterval(tick, 120);
  }
  stop() { this.on = false; clearInterval(this._t); }
  /** Programme un accord entier (deux mesures) à partir de this.t. */
  chord() {
    const c = audio.ctx, P = PROG[this.i], T0 = this.t, dur = 16 * E8, w = clamp(audio.warm, 0, 1), out = this.out();
    // l'accord en cours sert aussi aux petits sons des gestes (audio.snap)
    const root = P[1] + 12, ch = [P[1], root, root + P[2], root + 7, root + 12 + (P[3] === 14 ? 2 : P[3] - 12)];
    setTimeout(() => { audio.chord = ch; }, Math.max(0, (T0 - c.currentTime) * 1000));
    // la nappe : deux oscillateurs par note, qui se fondent d'un accord à l'autre
    const notes = [root, root + P[2], root + 7]; if (w > 0.4) notes.push(root + 12 + (P[3] === 14 ? 2 : P[3] - 12));
    for (const m of notes) for (let k = 0; k < 2; k++) {
      const o = c.createOscillator(); o.type = k ? 'triangle' : 'sine'; o.frequency.value = mtof(m); o.detune.value = (k ? 6 : -6) + rand(-3, 3);
      const g = c.createGain(); g.gain.setValueAtTime(0, T0); g.gain.linearRampToValueAtTime((k ? 0.11 : 0.07) / Math.sqrt(notes.length), T0 + 1.1);
      g.gain.setValueAtTime((k ? 0.11 : 0.07) / Math.sqrt(notes.length), T0 + dur); g.gain.linearRampToValueAtTime(0, T0 + dur + 1.4);
      o.connect(g); g.connect(audio.padBus); o.start(T0); o.stop(T0 + dur + 1.5);
    }
    // la basse : une note longue, qui arrive quand le monde se réchauffe
    if (w > 0.35) theme.piano(P[1] - (P[1] > 45 ? 12 : 0), T0 - 0.01, 0.16 + w * 0.08, T0 + dur, -0.2, out);
    // l'arpège
    const mask = MASKS[Math.min(MASKS.length - 1, Math.floor(w * 4.6))]; const seq = this.arp(P);
    seq.forEach((m, k) => {
      if (mask && !mask.includes(k)) return; const acc = k % 8 === 0 ? 1 : k % 2 === 0 ? 0.82 : 0.7;
      theme.piano(m, T0 + k * E8 + rand(-0.006, 0.006), (0.1 + w * 0.08) * acc * rand(0.9, 1.08), T0 + k * E8 + 1.3, -0.15 + (m - 57) / 60, out);
    });
    // la mélodie, en haut, quand il fait assez chaud ; un tour sur deux, pour qu'elle reste un souvenir et pas un refrain
    if (w > 0.3 && this.loopN % 2 === 1) for (const [b, m, d] of MEL[this.i]) {
      const t = T0 + b * E8 + 0.012; theme.piano(m, t, 0.15 + w * 0.1, t + d * E8 + 0.25, 0.15, out);
      if (w > 0.8 && d >= 8) theme.bell(m + 12, t + 0.02, 0.05, 0.3, out);
    }
    this.t += dur; this.i++; if (this.i >= PROG.length) { this.i = 0; this.loopN++; }
  }
}
audio.air = new Air();
