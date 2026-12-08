// « Les mains » : le morceau du moment où leurs mains se touchent (Retrouvailles), un enregistrement (audio/) et sa carte
// (scripts/beatmap.py). L'intro, aiguë et scintillante, accompagne la main qui s'approche : elle boucle sans couture
// (fondu enchaîné) tant que les mains ne se sont pas touchées, et monte à mesure que la main avance. Au contact, on
// saute pile à l'entrée du groupe. Les attaques du morceau donnent l'instant de chaque éclat de lumière.
// Sans le fichier, la scène garde le thème synthétisé de Nélya (score.js).
import { audio } from './audio.js';
import { Track, trim } from './track.js';
import { clamp } from './util.js';

const LOOP = [3.024, 6.757]; const XF = 0.4; // la boucle de l'intro (deux phrases qui se ressemblent), et son fondu
export const ENTRY = 7.663; // l'attaque de l'entrée du groupe : elle tombe sur le contact

class Reel extends Track {
  bus() {
    const c = this.ctx; const o = c.createGain(); o.gain.value = 0; o.connect(audio.dry); const v = c.createGain(); v.gain.value = 0.12; o.connect(v); v.connect(audio.verbIn);
    return { in: o, o };
  }
  /** Un morceau du fichier, lancé à l'instant at depuis off ; fondu d'entrée fin (0 : net). */
  seg(off, at, fin = 0) {
    const c = this.ctx; const s = c.createBufferSource(); s.buffer = this.buf; const g = c.createGain();
    if (fin > 0) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fin); } else g.gain.setValueAtTime(1, at);
    s.connect(g); g.connect(this.out.in); s.start(at, Math.max(0, off)); const S = { s, g, off, at }; this.segs.push(S); if (this.segs.length > 4) this.segs.shift(); return S;
  }
  fadeSeg(S, at, d) { const g = S.g.gain; g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime(0, at + d); try { S.s.stop(at + d + 0.05); } catch (e) { /* déjà arrêté */ } }
  /** L'intro, qui boucle jusqu'au contact. */
  intro() {
    this.stop(0.2); if (!this.ready || !this.ctx) return false; const c = this.ctx; this.on = true; this.mode = 'intro'; this.segs = []; this.out = this.bus(); this.k = 0.5;
    const t0 = c.currentTime + 0.05; this.out.o.gain.setValueAtTime(0, t0); this.out.o.gain.linearRampToValueAtTime(trim(this.map) * this.k, t0 + 1.2);
    let S = this.seg(0, t0); let next = t0 + (LOOP[1] - 0) - XF / 2;
    this._tick = setInterval(() => { // la boucle : la prochaine reprise est posée une seconde à l'avance, en fondu enchaîné
      if (!this.on || this.mode !== 'intro') return; const now = this.ctx.currentTime; if (now + 1 < next) return;
      this.fadeSeg(S, next + XF * 0.1, XF); S = this.seg(LOOP[0] - XF / 2, next, XF); next += LOOP[1] - S.off - XF / 2;
    }, 150);
    return true;
  }
  /** Une note douce et ronde, dans le ton du morceau (fa dièse : on reste sur sa gamme pentatonique), posée sous la musique :
   *  un sinus feutré à la neuvième près, une octave au-dessus très discrète, une longue traîne dans la réverbération. */
  glow(m, vel = 0.07, pan = 0) {
    if (!audio.live()) return; const c = audio.ctx; const t = c.currentTime + 0.01; const f = 440 * Math.pow(2, (m - 69) / 12);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.05); g.gain.setTargetAtTime(0, t + 0.06, 0.6);
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; o.detune.value = 4; const h = c.createOscillator(); h.type = 'sine'; h.frequency.value = f * 2; h.detune.value = 4; const hg = c.createGain(); hg.gain.value = 0.2;
    o.connect(g); h.connect(hg); hg.connect(g); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; g.connect(lp);
    let out = lp; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -0.8, 0.8); lp.connect(p); out = p; } out.connect(audio.dry); const v = c.createGain(); v.gain.value = 0.55; out.connect(v); v.connect(audio.verbIn);
    o.start(t); h.start(t); o.stop(t + 4); h.stop(t + 4);
  }
  /** La main qui s'approche (0..1) : l'intro s'ouvre un peu. */
  open(k) { if (!this.on || this.mode !== 'intro') return; k = clamp(k, 0, 1); if (Math.abs(k - this.k) < 0.02) return; this.k = 0.5 + 0.5 * k; this.out.o.gain.setTargetAtTime(trim(this.map) * this.k, this.ctx.currentTime, 0.4); }
  /** Le contact : on saute à l'entrée du groupe (son attaque tombe 30 ms après). */
  jump(to = ENTRY - 0.03) {
    if (!this.on) return; const c = this.ctx; const at = c.currentTime + 0.01; clearInterval(this._tick); this.mode = 'main';
    for (const S of this.segs) this.fadeSeg(S, at, 0.3); this.seg(to, at); const o = this.out.o.gain; o.cancelScheduledValues(at); o.setValueAtTime(o.value, at); o.linearRampToValueAtTime(trim(this.map), at + 0.25);
  }
  /** Le niveau du morceau (1 = normal), en fondu. */
  level(k, fade = 2) { if (this.on && this.out) this.out.o.gain.setTargetAtTime(trim(this.map) * k, this.ctx.currentTime, fade / 3); }
  stop(fade = 2.5) {
    clearInterval(this._tick); if (!this.on) return; this.on = false; const o = this.out; this.out = null; const segs = this.segs || []; this.segs = []; if (!o || !this.ctx) return; const t = this.ctx.currentTime;
    o.o.gain.cancelScheduledValues(t); o.o.gain.setValueAtTime(o.o.gain.value, t); o.o.gain.setTargetAtTime(0, t, fade / 4);
    for (const S of segs) try { S.s.stop(t + fade + 0.5); } catch (e) { /* déjà arrêté */ } setTimeout(() => o.o.disconnect(), fade * 1000 + 1500);
  }
  /** L'instant du fichier qu'on entend (−1 si rien ne joue). */
  time() {
    if (!this.on || !this.segs?.length) return -1; const now = this.ctx.currentTime; let S = this.segs[0]; for (const q of this.segs) if (q.at <= now) S = q; return S.off + Math.max(0, now - S.at);
  }
  /** Les attaques du morceau entre t0 et t1 (instants du fichier), de force >= min : [[t, force]]. */
  onsets(t0, t1, min = 0) { return (this.map?.onsets || []).filter(([t, s]) => t > t0 && t <= t1 && s >= min); }
  /** Le prochain début de phrase (mesures de 4 temps comptées depuis l'entrée du groupe), après t. */
  nextBar(bars, t = this.time()) { const L = bars * 4 * (this.map?.period || 0.44); return ENTRY + Math.ceil((t - ENTRY) / L) * L; }
  get dur() { return this.map?.dur || 0; }
}
export const reel = new Reel('mains-qui-se-touchent');
