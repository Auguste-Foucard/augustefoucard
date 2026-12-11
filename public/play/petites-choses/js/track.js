// Le vrai disque : un morceau enregistré (fichier audio) et sa carte rythmique (scripts/beatmap.py), lus avec la même
// interface que swing.js (start, stop, beats, since, tap, BEAT) pour que la danse se cale sur sa batterie à lui.
// Si le fichier n'est pas là (ou pas encore chargé), la scène garde « Soleil d'été », le swing synthétisé.
// Le morceau est joué une seule fois, en entier (pas de boucle) : la danse suit son déroulé (voir danse.js).
import { audio } from './audio.js';
import { clamp, rand } from './util.js';

export const SONG = 'vinyle'; /* audio/vinyle.mp3 + vinyle.json : le morceau du vieux disque (scripts/beatmap.py) */
/** Le niveau du disque dans le mixage du jeu : un morceau masterisé est bien plus fort que nos sons ; la carte donne son niveau
 * (dB RMS, voir scripts/beatmap.py) et on le ramène à celui du swing synthétisé (un morceau à -18,8 dB → 0,42). */
export const trim = (m) => clamp(0.42 * Math.pow(10, (-18.8 - (m.loud ?? -18.8)) / 20) * (m.gain ?? 1), 0.1, 1.2); /* gain : un réglage à la main, par morceau */

/** Dernier indice i tel que a[i] <= x (-1 si aucun). */
function floorIdx(a, x) { let lo = 0, hi = a.length - 1, r = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (a[m] <= x) { r = m; lo = m + 1; } else hi = m - 1; } return r; }

export class Track {
  constructor(name) { this.base = new URL(`../audio/${name}`, import.meta.url).href; this.on = false; this.map = null; this.buf = null; this.raw = null; this.state = 'idle'; this.energy = 0; this.peak = false; }
  get ctx() { return audio.ctx; }
  /** Prêt à jouer : la carte et le son décodé. */
  get ready() { return !!(this.map && this.buf); }
  /** La durée d'un temps (moyenne du morceau). */
  get BEAT() { return this.map ? this.map.period : 0.5; }
  get title() { return this.map?.title || ''; }
  get artist() { return this.map?.artist || ''; }
  /** Va chercher la carte puis le son (une seule fois) ; le décodage attend que le contexte audio existe. */
  load() {
    if (this.state !== 'idle') return this._p; this.state = 'loading';
    this._p = (async () => {
      try {
        const r = await fetch(`${this.base}.json`); if (!r.ok) throw new Error('pas de carte'); const m = await r.json(); this.prep(m);
        const a = await fetch(`${this.base}.mp3`); if (!a.ok) throw new Error('pas de son'); this.raw = await a.arrayBuffer(); this.map = m; await this.decode();
      } catch (e) { this.state = 'idle'; this.map = null; this.raw = null; } // raté (hors ligne, décodage) : on réessaiera la prochaine fois
      return this.ready;
    })();
    return this._p;
  }
  async decode() {
    if (this.buf || !this.raw) return; const c = this.ctx; if (!c) return;
    const raw = this.raw; this.raw = null;
    try { this.buf = await new Promise((ok, ko) => { const p = c.decodeAudioData(raw, ok, ko); if (p && p.then) p.then(ok, ko); }); } catch (e) { this.state = 'idle'; this.map = null; throw e; }
    this.state = 'ready';
  }
  /** Prépare la carte : temps numérotés depuis le premier temps fort (0, 4, 8… = le 1 de chaque mesure), accents en temps. */
  prep(m) {
    const B = m.beats; const d = []; for (let i = 1; i < B.length; i++) d.push(B[i] - B[i - 1]); d.sort((x, y) => x - y); m.period = d[d.length >> 1] || 0.5;
    m.i0 = m.bar0 || 0; // l'indice du temps numéroté 0
    const tb = (t) => this.beatOf(m, t);
    m.kickB = m.kick.map(tb); m.snareB = m.snare.map(tb); m.stabB = (m.accent || []).map(tb);
    /* segs : un extrait du morceau, des passages [début, fin] (s) mis bout à bout, coupés sur un premier temps ; tau = le temps du spectacle */
    if (m.segs) { let tau = 0; m.sg = m.segs.map(([a, b]) => { const o = { tau, a, b }; tau += b - a; return o; }); m.total = tau; }
    if (m.loop) { m.lb0 = m.loop[0] - m.i0; m.lb1 = m.loop[1] - m.i0; m.lt0 = B[m.loop[0]]; m.lt1 = B[m.loop[1]]; }
  }
  /** Le temps musical (en battements, 0 = premier temps fort) d'un instant du fichier. */
  beatOf(m, t) {
    const B = m.beats; const P = m.period; if (!B.length) return t / P;
    if (t <= B[0]) return (t - B[0]) / P - m.i0; if (t >= B[B.length - 1]) return B.length - 1 + (t - B[B.length - 1]) / P - m.i0;
    const i = floorIdx(B, t); return i + (t - B[i]) / (B[i + 1] - B[i]) - m.i0;
  }
  // ---------- lecture ----------
  bus() {
    const c = this.ctx; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 14000; lp.Q.value = 0.5; // un rien de « disque »
    const o = c.createGain(); o.gain.value = 0; lp.connect(o); o.connect(audio.dry); const v = c.createGain(); v.gain.value = 0.08; o.connect(v); v.connect(audio.verbIn); // à peine de la pièce autour
    const fx = c.createGain(); fx.gain.value = 1; fx.connect(audio.dry); return { in: lp, o, fx };
  }
  /** from : l'instant du spectacle (tau, s) où reprendre — 0 au début ; plus loin quand la danse a continué pendant un silence imposé. */
  start(from = 0) {
    this.stop(0.2); if (!this.ready || !this.ctx) return false; const c = this.ctx; const m = this.map; const now = c.currentTime + 0.08;
    this.on = true; this.out = this.bus(); this.t0 = now - from; this.srcs = [];
    if (m.sg) { /* l'extrait : chaque passage démarre un souffle avant sa coupe et se fond dans le précédent (la coupe tombe sur un premier temps : le rythme ne bronche pas) */
      const X = 0.12; this.off = 0;
      m.sg.forEach((g, i) => { const pre = i ? X : 0, post = i < m.sg.length - 1 ? X : 0; const at = this.t0 + g.tau - pre; const dur = g.b - g.a + pre + post; const skip = Math.max(0, now - at); if (skip >= dur - 0.02) return; // passage déjà joué
        const s = c.createBufferSource(); s.buffer = this.buf; const gn = c.createGain(); s.connect(gn); gn.connect(this.out.in);
        gn.gain.setValueAtTime(i && !skip ? 0 : 1, at + skip); if (i && !skip) gn.gain.linearRampToValueAtTime(1, at + 2 * X); if (post) { gn.gain.setValueAtTime(1, Math.max(at + skip, at + dur - 2 * X)); gn.gain.linearRampToValueAtTime(0, at + dur); }
        if (!post && m.fade) { /* la dernière note s'éteint en douceur (courbe en cosinus), jamais coupée */ const n = 48, cv = new Float32Array(n); for (let k = 0; k < n; k++) cv[k] = 0.5 + 0.5 * Math.cos(Math.PI * k / (n - 1)); try { gn.gain.setValueCurveAtTime(cv, Math.max(at + skip, at + dur - m.fade), Math.min(m.fade, dur - skip)); } catch (e) { /* tant pis : coupée net */ } }
        s.start(at + skip, g.a - pre + skip, dur - skip); this.srcs.push(s); });
      this.src = this.srcs[0];
    } else {
      const s = c.createBufferSource(); s.buffer = this.buf;
      if (m.loop && m.lt1 > m.lt0 + 2) { s.loop = true; s.loopStart = m.lt0; s.loopEnd = m.lt1; }
      s.connect(this.out.in); this.src = s; this.srcs = [s]; this.off = m.start || 0; s.start(now, this.off + from);
    }
    this.out.o.gain.setValueAtTime(0, now); this.out.o.gain.linearRampToValueAtTime(trim(m), now + (from ? 0.3 : 0.6));
    return true;
  }
  stop(fade = 2.5) {
    if (!this.on) return; this.on = false; const o = this.out, s = this.src; this.out = null; this.src = null; if (!o || !this.ctx) return; const t = this.ctx.currentTime;
    o.o.gain.cancelScheduledValues(t); o.o.gain.setValueAtTime(o.o.gain.value, t); o.o.gain.setTargetAtTime(0, t, fade / 4);
    for (const x of this.srcs || [s]) { try { x.stop(t + fade + 0.5); } catch (e) { /* déjà arrêté */ } } setTimeout(() => { o.o.disconnect(); o.fx.disconnect(); }, fade * 1000 + 1500);
  }
  /** L'instant du fichier qu'on entend (boucle ou extrait compris), le nombre de tours de boucle déjà faits, et tau : le temps écoulé du spectacle. */
  pos() {
    const m = this.map; const el = Math.max(-1, this.ctx.currentTime - this.t0);
    if (m.sg) return { t: this.fileT(el), k: 0, tau: el };
    let t = this.off + el; let k = 0;
    if (this.src?.loop && t >= m.lt1) { const L = m.lt1 - m.lt0; k = Math.floor((t - m.lt0) / L); t -= k * L; }
    return { t, k, tau: el };
  }
  /** Le retard entre ce que la machine joue et ce qu'on entend (sortie audio) : on juge le toucher du joueur sur ce qu'il entend. */
  lat() { const c = this.ctx; return c ? Math.min(0.25, (c.outputLatency || 0) + (c.baseLatency || 0.01) + 0.012) : 0.03; }
  /** L'instant du fichier qui correspond au temps tau du spectacle (les passages de l'extrait mis bout à bout). */
  fileT(tau) { const m = this.map; if (!m?.sg) return (m?.start || 0) + tau; let g = m.sg[0]; for (const x of m.sg) if (tau >= x.tau) g = x; return g.a + (tau - g.tau); }
  /** Position musicale : battements depuis le premier temps fort (négatif avant), qui continuent de compter dans la boucle. */
  beats() { if (!this.on || !this.map || !this.ctx) return 0; const { t, k } = this.pos(); const m = this.map; return this.beatOf(m, t) + (k ? k * (m.lb1 - m.lb0) : 0); }
  /** L'énergie du morceau à cet instant (0..1, d'après la carte). */
  level(b = this.beats()) { const m = this.map; if (!m) return 0; const f = this.fold(b); const i = clamp(Math.round(f + m.i0), 0, m.energy.length - 1); return m.energy[i] ?? 0; }
  fold(b) { const m = this.map; if (!m.loop || b < m.lb1) return b; const L = m.lb1 - m.lb0; return m.lb0 + ((b - m.lb0) % L); }
  /** Battements écoulés depuis le dernier coup de ce type (kick, snare, stab), Infinity sinon. */
  since(k, b = this.beats()) {
    const m = this.map; if (!m) return Infinity; const a = k === 'kick' ? m.kickB : k === 'snare' ? m.snareB : m.stabB; const f = this.fold(b);
    const i = floorIdx(a, f); if (i >= 0 && (f === b || a[i] >= m.lb0)) return f - a[i];
    if (f !== b) { const j = floorIdx(a, m.lb1 - 1e-6); if (j >= 0) return f - m.lb0 + (m.lb1 - a[j]); } return Infinity;
  }
  /** Le geste du joueur, en rythme : un claquement de doigts (pas de note, pour ne pas jouer faux sur le disque). */
  tap(i = 0, v = 0.6) {
    if (!this.out || !audio.live()) return; const c = this.ctx; const t = c.currentTime + 0.005; const s = c.createBufferSource(); s.buffer = audio.noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400 + (i % 4) * 260 + rand(-120, 120); f.Q.value = 2.2;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16 * v, t + 0.0015); g.gain.setTargetAtTime(0, t + 0.002, 0.018);
    let n = g; if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(rand(-0.3, 0.3), -1, 1); g.connect(p); n = p; }
    s.connect(f); f.connect(g); n.connect(this.out.fx); s.start(t, Math.random() * 1.5); s.stop(t + 0.15);
  }
}
export const track = new Track(SONG);
