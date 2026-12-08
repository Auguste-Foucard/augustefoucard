// Un morceau enregistré (fichier du dossier audio/), joué tel quel sous une scène : fondu d'entrée, niveau réglable,
// fondu de sortie. Le volume est ramené à celui du reste du jeu d'après le niveau mesuré dans le fichier.
// Sans le fichier (ou tant qu'il n'est pas chargé), la scène reste silencieuse comme avant.
import { audio } from './audio.js';
import { clamp } from './util.js';

export class Song {
  constructor(name, { level = 0.4, verb = 0.1 } = {}) { this.base = new URL(`../audio/${name}.mp3`, import.meta.url).href; this.level0 = level; this.verb = verb; this.buf = null; this.raw = null; this.p = null; this.on = false; }
  get ctx() { return audio.ctx; }
  get ready() { return !!this.buf; }
  /** Charge le fichier (une fois) ; le décodage attend que le contexte audio existe. */
  load() {
    if (this.p) return this.p;
    this.p = fetch(this.base).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('pas de son')))).then((a) => { this.raw = a; return this.decode(); }).catch(() => false);
    return this.p;
  }
  async decode() {
    if (this.buf) return true; if (!this.raw || !this.ctx) return false; const raw = this.raw; this.raw = null;
    try { this.buf = await new Promise((ok, ko) => { const q = this.ctx.decodeAudioData(raw, ok, ko); if (q && q.then) q.then(ok, ko); }); } catch (e) { return false; }
    // le niveau du morceau (RMS des passages joués), pour le ramener à celui du jeu
    const d = this.buf.getChannelData(0); let s = 0, n = 0; for (let i = 0; i < d.length; i += 97) { const v = d[i]; if (Math.abs(v) > 0.005) { s += v * v; n++; } }
    const db = 10 * Math.log10(s / Math.max(1, n) + 1e-9); this.trim = clamp(this.level0 * Math.pow(10, (-18.8 - db) / 20), 0.1, 1.2); return true;
  }
  /** Lance le morceau depuis off (s), en fondu d'entrée de fade secondes. */
  start(fade = 3, off = 0) {
    this.stop(0.2); if (!this.buf || !this.ctx || !audio.live()) return false; const c = this.ctx; const t = c.currentTime + 0.05;
    const o = c.createGain(); o.gain.setValueAtTime(0, t); o.gain.linearRampToValueAtTime(this.trim, t + fade); o.connect(audio.dry); const v = c.createGain(); v.gain.value = this.verb; o.connect(v); v.connect(audio.verbIn);
    const s = c.createBufferSource(); s.buffer = this.buf; s.connect(o); s.start(t, off); this.o = o; this.s = s; this.on = true; this.k = 1; return true;
  }
  /** Change le niveau (1 = normal), en douceur. */
  level(k, fade = 2) { if (!this.on) return; this.k = k; this.o.gain.cancelScheduledValues(this.ctx.currentTime); this.o.gain.setTargetAtTime(this.trim * k, this.ctx.currentTime, fade / 3); }
  stop(fade = 3) {
    if (!this.on) return; this.on = false; const o = this.o, s = this.s; this.o = this.s = null; const t = this.ctx.currentTime;
    o.gain.cancelScheduledValues(t); o.gain.setValueAtTime(o.gain.value, t); o.gain.setTargetAtTime(0, t, fade / 4);
    try { s.stop(t + fade + 0.6); } catch (e) { /* déjà arrêté */ } setTimeout(() => o.disconnect(), fade * 1000 + 1500);
  }
}
