// « Soleil d'été » : le morceau du vieux disque, pour la danse. Une pièce originale, funk-jazz qui swingue, à 115 à la
// noire, synthétisée comme tout le son du jeu : une batterie douce (grosse caisse feutrée, caisse claire aux balais avec
// des notes fantômes, charleston en croches swinguées), une contrebasse qui marche, un piano électrique qui accompagne en
// syncopes (accords de 7e et de 9e), un petit thème au vibraphone et quelques coups de cuivres.
// Forme : 16 mesures A A B A en ré majeur, qui bouclent sans couture ; les couches entrent avec l'élan de la danse
// (energy 0..1), tout s'ouvre au sommet (peak). La scène lit l'horloge musicale (beats) et les accents (since) pour que
// le personnage danse vraiment sur la batterie.
import { audio } from './audio.js';
import { clamp, rand } from './util.js';

export const BPM = 115; export const BEAT = 60 / BPM;
const SW = 0.13; // le swing : la croche du « et » arrive un peu en retard (≈ 0,63 du temps)
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const sw = (p) => (p % 1 >= 0.49 && p % 1 <= 0.51 ? p + SW : p); // place une croche « en l'air » sur le swing

// Les accords : basse (fondamentale), voicing du piano (sans fondamentale, 3-7-9-13), structure des cuivres.
const CH = {
  D: { r: 38, p: [54, 57, 61, 64], h: [66, 69, 73] }, B7: { r: 47, p: [57, 61, 63, 68], h: [63, 69, 71] },
  Em: { r: 40, p: [55, 59, 62, 66], h: [67, 71, 74] }, A7: { r: 45, p: [55, 59, 61, 66], h: [61, 67, 69] },
  G: { r: 43, p: [54, 57, 59, 62], h: [66, 71, 74] }, Gm: { r: 43, p: [58, 62, 64, 67], h: [65, 70, 74] },
  Fm: { r: 42, p: [57, 61, 64, 68], h: [64, 69, 73] },
};
const A = [[['D', 4]], [['B7', 4]], [['Em', 4]], [['A7', 4]]];
const B = [[['G', 4]], [['Gm', 4]], [['Fm', 2], ['B7', 2]], [['Em', 2], ['A7', 2]]];
const FORM = [A, A, B, A];
// Le thème (vibraphone) : [temps, note, durée] ; deux variantes de A, et la réponse du pont.
const HOOK = {
  A0: [[[0, 78, 0.5], [0.5, 81, 0.5], [1.5, 83, 0.5], [2, 81, 0.5], [2.5, 78, 1], [3.5, 74, 0.5]], [[0.5, 75, 0.5], [1, 76, 1], [2.5, 78, 0.5], [3, 81, 1]],
    [[0, 79, 0.5], [0.5, 78, 0.5], [1, 76, 0.5], [1.5, 74, 1], [3, 71, 0.5], [3.5, 73, 0.5]], [[0, 76, 1], [1.5, 73, 0.5], [2, 69, 1.5]]],
  A1: [[[0, 78, 0.5], [0.5, 81, 0.5], [1.5, 83, 0.5], [2, 86, 0.5], [2.5, 83, 1], [3.5, 81, 0.5]], [[0.5, 75, 0.5], [1, 76, 1], [2.5, 78, 0.5], [3, 81, 0.5], [3.5, 80, 0.5]],
    [[0, 79, 0.5], [0.5, 78, 0.5], [1, 76, 0.5], [1.5, 74, 0.5], [2, 71, 0.5], [2.5, 74, 1]], [[0, 73, 0.5], [0.5, 74, 1.5], [3, 69, 0.5], [3.5, 71, 0.5]]],
  B: [[[0.5, 83, 0.5], [1, 81, 0.5], [1.5, 78, 1.5]], [[0.5, 82, 0.5], [1, 81, 0.5], [1.5, 76, 1.5]],
    [[0, 76, 0.5], [0.5, 78, 0.5], [1, 81, 0.5], [2, 80, 0.5], [2.5, 81, 1]], [[0, 79, 0.5], [0.5, 78, 0.5], [1, 76, 0.5], [1.5, 73, 0.5], [2, 74, 0.5], [2.5, 76, 0.5], [3.5, 69, 0.5]]],
};
const hookOf = (n) => { const s = Math.floor((n % 16) / 4); return s === 2 ? HOOK.B : s === 3 ? HOOK.A1 : HOOK.A0; };
/** Les accords d'une mesure : [[nom, début, durée]]. */
function chordsOf(n) { const bar = FORM[Math.floor((n % 16) / 4)][n % 4]; let b = 0; return bar.map(([k, d]) => { const o = [k, b, d]; b += d; return o; }); }

class Swing {
  constructor() { this.on = false; this.energy = 0; this.peak = false; this.hits = []; }
  get ctx() { return audio.ctx; }
  /** Le bus du morceau : un peu « disque » (passe-haut, passe-bas doux), sec + réverbération. */
  bus() {
    const c = this.ctx; const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 38; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9500; lp.Q.value = 0.4;
    const o = c.createGain(); o.gain.value = 0; const trim = c.createGain(); trim.gain.value = 0.82; hp.connect(lp); lp.connect(trim); trim.connect(o); o.connect(audio.dry); const v = c.createGain(); v.gain.value = 0.32; o.connect(v); v.connect(audio.verbIn);
    const vs = c.createGain(); vs.gain.value = 0.5; vs.connect(audio.verbIn); const dl = c.createGain(); dl.gain.value = 0.3; dl.connect(audio.delayIn); // départs réverb / écho (vibraphone)
    return { in: hp, o, vs, dl };
  }
  pan(g, p) { const c = this.ctx; if (!c.createStereoPanner) return g; const s = c.createStereoPanner(); s.pan.value = clamp(p, -0.8, 0.8); g.connect(s); return s; }
  noiseHit(t, { f, q = 1, type = 'bandpass', a, dec, pan = 0, f2 }) {
    const c = this.ctx; const s = c.createBufferSource(); s.buffer = audio.noise; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q; if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dec * 2);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.002); g.gain.setTargetAtTime(0, t + 0.003, dec / 3); s.connect(fl); fl.connect(g); this.pan(g, pan).connect(this.out.in); s.start(t, Math.random() * 1.5); s.stop(t + dec * 2.5 + 0.05);
  }
  // ---------- la batterie ----------
  kick(t, v) { const c = this.ctx; const o = c.createOscillator(); o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.09); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2 * v, t + 0.004); g.gain.setTargetAtTime(0, t + 0.01, 0.09); o.connect(g); g.connect(this.out.in); o.start(t); o.stop(t + 0.5); this.noiseHit(t, { f: 1400, q: 0.7, a: 0.03 * v, dec: 0.012 }); }
  snare(t, v) { // balais / cercle : un souffle serré et un petit corps
    this.noiseHit(t, { f: 2300, q: 0.8, a: 0.32 * v, dec: 0.12 + v * 0.05, pan: 0.08 }); this.noiseHit(t, { f: 5200, q: 1.4, a: 0.15 * v, dec: 0.05, pan: 0.08 });
    const c = this.ctx; const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(205, t); o.frequency.exponentialRampToValueAtTime(170, t + 0.06); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28 * v, t + 0.002); g.gain.setTargetAtTime(0, t + 0.004, 0.03); o.connect(g); this.pan(g, 0.08).connect(this.out.in); o.start(t); o.stop(t + 0.2);
  }
  hat(t, v, open = false) { this.noiseHit(t, { f: 8200, q: 0.7, type: 'highpass', a: 0.24 * v, dec: open ? 0.2 : 0.035, pan: -0.25 }); }
  shimmer(t, v) { this.noiseHit(t, { f: 7000, q: 0.5, type: 'highpass', a: 0.12 * v, dec: 1.1, pan: 0.3 }); }
  // ---------- les instruments ----------
  /** Contrebasse : un pincement rond, le filtre se referme vite. */
  bass(m, t, v, d) {
    const c = this.ctx; const f = mtof(m); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.setValueAtTime(f * 7, t); lp.frequency.setTargetAtTime(f * 2.4, t + 0.01, 0.09);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.1 * v, t + 0.008); g.gain.setTargetAtTime(0.1 * v * 0.55, t + 0.01, 0.12); g.gain.setTargetAtTime(0, t + d, 0.05); lp.connect(g); this.pan(g, -0.05).connect(this.out.in);
    for (const [ty, r, a] of [['triangle', 1, 0.8], ['sine', 1, 0.6], ['sine', 2, 0.12]]) { const o = c.createOscillator(); o.type = ty; o.frequency.value = f * r; const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(lp); o.start(t); o.stop(t + d + 0.4); }
    this.noiseHit(t, { f: 900, q: 2, a: 0.012 * v, dec: 0.015, pan: -0.05 }); // le doigt sur la corde
  }
  /** Piano électrique (modulation de fréquence douce : une petite cloche à l'attaque, puis un son rond). */
  ep(m, t, v, d, pan = 0.2) {
    const c = this.ctx; const f = mtof(m); const car = c.createOscillator(); car.frequency.value = f; const mod = c.createOscillator(); mod.frequency.value = f; const mg = c.createGain(); mg.gain.setValueAtTime(f * (1.6 + v * 2.2), t); mg.gain.setTargetAtTime(f * 0.25, t, 0.12); mod.connect(mg); mg.connect(car.frequency);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09 * v, t + 0.006); g.gain.setTargetAtTime(0.09 * v * 0.5, t + 0.01, 0.35); g.gain.setTargetAtTime(0, t + d, 0.08); car.connect(g); this.pan(g, pan).connect(this.out.in);
    car.start(t); mod.start(t); car.stop(t + d + 0.5); mod.stop(t + d + 0.5);
  }
  /** Vibraphone : lame douce, petit trémolo du moteur, une longue traîne dans la réverbération. */
  vib(m, t, v, d, pan = 0.25) {
    const c = this.ctx; const f = mtof(m); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.11 * v, t + 0.004); g.gain.setTargetAtTime(0, t + 0.01, 0.55 + d * 0.25);
    const tr = c.createGain(); tr.gain.value = 0.82; const lfo = c.createOscillator(); lfo.frequency.value = 5.4; const lg = c.createGain(); lg.gain.value = 0.18; lfo.connect(lg); lg.connect(tr.gain); g.connect(tr);
    const out = this.pan(tr, pan); out.connect(this.out.in); out.connect(this.out.vs); out.connect(this.out.dl);
    for (const [r, a, tau] of [[1, 1, 1], [4, 0.22, 0.12], [10.1, 0.05, 0.04]]) { if (f * r > 16000) continue; const o = c.createOscillator(); o.frequency.value = f * r; const og = c.createGain(); og.gain.setValueAtTime(a, t); og.gain.setTargetAtTime(0, t + 0.004, tau); o.connect(og); og.connect(g); o.start(t); o.stop(t + 3); }
    lfo.start(t); lfo.stop(t + 3);
  }
  /** Un coup de cuivres feutrés (trois dents de scie désaccordées, le filtre s'ouvre et se referme). */
  stab(ms, t, v, d = 0.2) {
    const c = this.ctx; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2300 + v * 900, t + 0.03); lp.frequency.setTargetAtTime(700, t + 0.05, 0.08);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09 * v, t + 0.018); g.gain.setTargetAtTime(0, t + d, 0.06); lp.connect(g); const out = this.pan(g, 0.3); out.connect(this.out.in); out.connect(this.out.vs);
    for (const m of ms) for (const dt of [-9, 0, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = dt + rand(-2, 2); const og = c.createGain(); og.gain.value = 0.33; o.connect(og); og.connect(lp); o.start(t); o.stop(t + d + 0.4); }
  }
  // ---------- l'arrangement : une mesure → des évènements (temps en battements depuis le début) ----------
  bar(n) {
    const ev = []; const B0 = n * 4; const e = this.energy, pk = this.peak; const intro = n < 2; const E = (p, k, o = {}) => ev.push({ b: B0 + sw(p), k, ...o });
    const chs = chordsOf(n); const nextR = CH[chordsOf(n + 1)[0][0]].r;
    // batterie
    if (!intro) {
      E(0, 'kick', { v: 1 }); E(2, 'kick', { v: 0.85 }); if (e > 0.55 && n % 2 === 1) E(2.5, 'kick', { v: 0.45 }); if ((e > 0.7 || pk) && n % 4 === 3) E(3.5, 'kick', { v: 0.55 });
      E(1, 'snare', { v: 0.8 }); E(3, 'snare', { v: 0.85 }); if (e > 0.35) for (const p of [0.5, 2.5, 3.5]) if (Math.random() < 0.45) E(p, 'ghost', { v: rand(0.14, 0.22) });
    }
    for (let i = 0; i < 8; i++) { const p = i / 2; if (intro && i % 2) continue; E(p, 'hat', { v: (i % 2 ? 0.55 : 0.8) * (intro ? 0.6 : 1), open: !intro && i === 7 && n % 2 === 1 && e > 0.45 }); }
    if (pk && n % 4 === 0) E(0, 'shimmer', { v: 1 });
    // contrebasse : elle marche (fondamentale, tierce ou quinte, sixte ou octave, note d'approche chromatique)
    for (const [k, b0, d] of chs) { const r = CH[k].r; const third = k === 'Em' || k === 'Gm' || k === 'Fm' ? 3 : 4;
      const walk = d === 4 ? [r, r + (n % 2 ? 7 : third), r + (n % 2 ? 9 : 7), nextR + (Math.random() < 0.5 ? 1 : -1)] : [r, r + 7];
      walk.forEach((m, i) => E(b0 + i, 'bass', { m, v: i === 0 ? 1 : 0.8, d: BEAT * 0.86 })); }
    if (e > 0.6 && n % 2 === 1) E(3.5, 'bass', { m: nextR + 12, v: 0.55, d: BEAT * 0.4 });
    // piano électrique : coups syncopés (le « charleston »), et une anticipation de l'accord suivant toutes les quatre mesures
    for (const [k, b0, d] of chs) { const P = CH[k].p; const v = 0.55 + e * 0.25;
      if (d === 4) { E(b0, 'ep', { ms: P, v, d: BEAT * 0.45 }); E(b0 + 1.5, 'ep', { ms: P, v: v * 0.85, d: BEAT * 1.1 }); if (e > 0.4 && n % 2 === 0) E(b0 + 3, 'ep', { ms: P.slice(1), v: v * 0.6, d: BEAT * 0.3 }); }
      else { E(b0 + (n % 2 ? 0.5 : 0), 'ep', { ms: P, v, d: BEAT * 0.9 }); } }
    // le thème au vibraphone (avec l'élan), doublé à l'octave au sommet
    if (!intro && (e > 0.28 || pk)) for (const [p, m, d] of hookOf(n)[n % 4]) { E(p, 'vib', { m, v: 0.75 + e * 0.25, d }); if (pk) E(p, 'vib', { m: m + 12, v: 0.35, d, pan: -0.25 }); }
    // cuivres : deux coups tous les deux mesures, sur les contretemps (anticipation de la mesure suivante)
    if (!intro && (e > 0.6 || pk) && n % 2 === 1) { E(1.5, 'stab', { ms: CH[chs[chs.length - 1][0]].h, v: 0.8, d: 0.12 }); E(3.5, 'stab', { ms: CH[chordsOf(n + 1)[0][0]].h, v: 1, d: 0.22 }); }
    return ev;
  }
  play(e, T) {
    const v = e.v ?? 1; const j = rand(-0.004, 0.004); T += j;
    switch (e.k) {
      case 'kick': this.kick(T, v); break; case 'snare': this.snare(T, v); break; case 'ghost': this.noiseHit(T, { f: 2500, q: 0.9, a: 0.3 * v, dec: 0.05, pan: 0.08 }); break;
      case 'hat': this.hat(T, v, e.open); break; case 'shimmer': this.shimmer(T, v); break;
      case 'bass': this.bass(e.m, T, v, e.d); break; case 'vib': this.vib(e.m, T + 0.008, v, e.d * BEAT, e.pan); break; case 'stab': this.stab(e.ms, T, v, e.d); break;
      case 'ep': e.ms.forEach((m, i) => this.ep(m, T + i * 0.006 + rand(0, 0.004), v * (i === e.ms.length - 1 ? 1.1 : 0.85), e.d)); break;
    }
  }
  // ---------- lecture ----------
  start() {
    this.stop(0.2); this.on = true; this.hits = []; this.n = 0; this.q = []; this.live = audio.live() && !!this.ctx;
    this.p0 = performance.now() + 120; if (this.live) { this.t0 = this.ctx.currentTime + 0.12; this.out = this.bus(); this.out.o.gain.setTargetAtTime(1, this.ctx.currentTime, 0.05); }
    const tick = () => {
      if (!this.on) return; const now = this.beats(); const LA = 0.3 / BEAT;
      while (this.n * 4 < now + LA + 4) { const ev = this.bar(this.n++); for (const e of ev) { this.q.push(e); if (e.k === 'kick' || e.k === 'snare' || e.k === 'stab') this.hits.push({ k: e.k, b: e.b }); } this.q.sort((a, b) => a.b - b.b); }
      if (this.hits.length > 64) this.hits.splice(0, this.hits.length - 64);
      while (this.q.length && this.q[0].b < now + LA) { const e = this.q.shift(); if (this.live && this.out && e.b > now - 0.1 && this.ctx.state === 'running') this.play(e, this.t0 + e.b * BEAT); }
    };
    tick(); this._tick = setInterval(tick, 50);
  }
  stop(fade = 2.5) {
    if (!this.on) return; this.on = false; clearInterval(this._tick); const o = this.out; this.out = null; if (!o || !this.ctx) return;
    o.o.gain.cancelScheduledValues(this.ctx.currentTime); o.o.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 4); setTimeout(() => o.o.disconnect(), fade * 1000 + 2500);
  }
  /** Reprend à l'instant sec du morceau (après un silence imposé : la danse a continué sans le son). */
  seek(sec) { if (!this.on) return; if (this.live && this.ctx) this.t0 = this.ctx.currentTime - sec; else this.p0 = performance.now() - sec * 1000; }
  /** Position musicale (battements depuis le début ; négatif juste avant). */
  beats() { return this.live && this.ctx ? (this.ctx.currentTime - this.t0) / BEAT : (performance.now() - this.p0) / 1000 / BEAT; }
  /** Battements écoulés depuis le dernier évènement de ce type joué (kick, snare, stab), Infinity sinon. */
  since(k, b = this.beats()) { for (let i = this.hits.length - 1; i >= 0; i--) { const h = this.hits[i]; if (h.k === k && h.b <= b) return b - h.b; } return Infinity; }
  /** Une note de l'accord du moment (pour les gestes du joueur), jouée tout de suite au vibraphone. */
  tap(i = 0, v = 0.6) { const b = Math.max(0, this.beats()); const n = Math.floor(b / 4); const chs = chordsOf(n); const [k] = chs.find(([, b0, d]) => b - n * 4 >= b0 && b - n * 4 < b0 + d) || chs[0];
    const P = CH[k].p; const m = P[i % P.length] + 12 * (1 + Math.floor(i / P.length) % 2); if (this.live && this.out) this.vib(m, this.ctx.currentTime + 0.01, v, 0.6, rand(-0.3, 0.3)); return m; }
}
export const swing = new Swing();
