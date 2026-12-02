// TOUT CE QUE J'AVAIS — moteur audio : échantillonneur, salle de concert, bus.
// Fonctionne avec AudioContext (jeu) et OfflineAudioContext (rendu de la démo).

const BASE = new URL('../../audio/', import.meta.url).href;

// ---------- téléchargement anticipé (avant même que le son soit autorisé) ----------
const RAW = new Map();
let MANIFEST = null;
export function loadManifest() { return (MANIFEST ||= fetch(BASE + 'manifest.json').then((r) => r.json())); }
export function filesOf(manifest, instruments, layers = null) {
  const out = [];
  for (const k of instruments) {
    const ins = manifest.instruments[k];
    for (const l of ins.layers) if (!layers || layers.includes(l.name)) for (const z of l.zones) out.push(z.file);
    for (const r of ins.release || []) out.push(r.file);
  }
  return out;
}
// les octets d'un fichier, téléchargés une seule fois quel que soit le demandeur
const DECODED = new Set();
function bytes(f) { if (!RAW.has(f)) RAW.set(f, fetch(BASE + f).then((r) => r.arrayBuffer())); return RAW.get(f); }
// récupère les octets des fichiers, sans les décoder (possible dès l'écran titre)
export async function prefetch(instruments, layers = null) {
  const m = await loadManifest();
  const files = filesOf(m, instruments, layers).filter((f) => !DECODED.has(f));
  let i = 0;
  const worker = async () => { while (i < files.length) { const f = files[i++]; if (!DECODED.has(f)) await bytes(f).catch(() => {}); } };
  await Promise.all(Array.from({ length: 4 }, worker));
}

// ---------- Réverbération naturelle : réponse impulsionnelle d'une petite salle boisée ----------
function makeImpulse(ctx, seconds = 3.4, predelay = 0.018) {
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * (seconds + predelay));
  const ir = ctx.createBuffer(2, len, sr);
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff) * 2 - 1;
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    const pre = Math.floor(predelay * sr) + ch * 7;
    // premières réflexions (murs, plancher, plafond)
    const early = [0.007, 0.011, 0.017, 0.023, 0.031, 0.04, 0.052, 0.067];
    early.forEach((t, i) => {
      const k = pre + Math.floor((t + ch * 0.0013 * (i % 3)) * sr);
      if (k < len) d[k] += (0.55 - i * 0.05) * (i % 2 ? -1 : 1);
    });
    // queue diffuse : bruit filtré dont les aigus s'éteignent plus vite que les graves
    let lp = 0, lp2 = 0;
    for (let i = pre; i < len; i++) {
      const t = (i - pre) / sr;
      const bright = Math.exp(-t / 0.55);
      const a = 0.18 + 0.75 * (1 - bright); // filtre de plus en plus sombre
      const n = rnd();
      lp += (n - lp) * (1 - a);
      lp2 += (lp - lp2) * (1 - a * 0.6);
      const env = Math.exp(-t * 6.9 / seconds) * Math.min(1, t / 0.012);
      d[i] += lp2 * env * 0.9;
    }
  }
  return ir;
}

export class Engine {
  constructor(ctx) {
    this.ctx = ctx;
    this.buffers = new Map();
    this.manifest = null;
    const c = ctx;
    this.master = c.createGain();
    this.master.gain.value = 2.3;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 2.2;
    comp.attack.value = 0.02; comp.release.value = 0.35;
    this.master.connect(comp).connect(c.destination);

    this.reverb = c.createConvolver();
    this.reverb.buffer = makeImpulse(c);
    this.revReturn = c.createGain();
    this.revReturn.gain.value = 0.55;
    this.reverb.connect(this.revReturn).connect(this.master);

    // souvenirs : une seconde salle, plus lointaine et voilée
    this.far = c.createConvolver();
    this.far.buffer = makeImpulse(c, 5.5, 0.06);
    const farTone = c.createBiquadFilter();
    farTone.type = 'lowpass'; farTone.frequency.value = 2400;
    this.farReturn = c.createGain();
    this.farReturn.gain.value = 0.8;
    this.far.connect(farTone).connect(this.farReturn).connect(this.master);

    this.buses = {};
    this.bus('piano', { send: 0.32, tone: [{ type: 'lowshelf', f: 180, g: 2 }, { type: 'peaking', f: 2900, g: -2.5, q: 0.8 }, { type: 'highshelf', f: 6500, g: -7 }] });
    this.bus('cello', { send: 0.5, tone: [{ type: 'highshelf', f: 5000, g: -4 }] });
    this.bus('violin', { send: 0.58, tone: [{ type: 'highshelf', f: 6000, g: -5 }, { type: 'peaking', f: 1200, g: -1.5, q: 1 }] });
    this.bus('echo', { send: 0, far: 1.0, dry: 0.12, tone: [{ type: 'lowpass', f: 2600 }] });
  }

  bus(name, { send = 0.3, far = 0, dry = 1, tone = [] }) {
    const c = this.ctx;
    const input = c.createGain();
    let node = input;
    for (const t of tone) {
      const f = c.createBiquadFilter();
      f.type = t.type; f.frequency.value = t.f;
      if (t.g !== undefined) f.gain.value = t.g;
      if (t.q !== undefined) f.Q.value = t.q;
      node.connect(f); node = f;
    }
    const level = c.createGain(); // volume de la couche, piloté par le directeur musical
    level.gain.value = 1;
    node.connect(level);
    const dryG = c.createGain(); dryG.gain.value = dry;
    level.connect(dryG).connect(this.master);
    const sendG = c.createGain(); sendG.gain.value = send;
    level.connect(sendG).connect(this.reverb);
    const farG = c.createGain(); farG.gain.value = far;
    level.connect(farG).connect(this.far);
    this.buses[name] = { input, level, send: sendG, far: farG };
  }

  // layers : seulement certaines nuances (ex. ['p'] pour démarrer vite)
  async load(instruments = ['piano', 'cello', 'violin'], onProgress, { layers = null } = {}) {
    if (!this.manifest) this.manifest = await loadManifest();
    const todo = filesOf(this.manifest, instruments, layers).filter((f) => !this.buffers.has(f));
    let done = 0;
    const queue = todo.slice();
    const worker = async () => {
      while (queue.length) {
        const f = queue.shift();
        try {
          const ab = await bytes(f);
          const buf = await new Promise((res, rej) => this.ctx.decodeAudioData(ab.slice(0), res, rej));
          this.buffers.set(f, buf);
          DECODED.add(f); RAW.set(f, Promise.resolve(new ArrayBuffer(0))); // on libère la mémoire
        } catch (e) {}
        done++;
        onProgress && onProgress(done / todo.length);
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  }

  // l'échantillon le plus proche parmi ceux déjà chargés (la nuance demandée d'abord)
  zone(inst, layerName, midi) {
    if (!this.manifest) return { z: { file: '' }, layer: null };
    const ins = this.manifest.instruments[inst];
    let best = null, bd = 1e9, bl = null;
    for (const layer of ins.layers) {
      const pen = layer.name === layerName ? 0 : 1.5;
      for (const z of layer.zones) {
        if (!this.buffers.has(z.file)) continue;
        // on préfère transposer vers le bas (timbre plus naturel)
        const d = Math.abs(z.midi - midi) + (z.midi < midi ? 0.4 : 0) + pen;
        if (d < bd) { bd = d; best = z; bl = layer; }
      }
    }
    return { z: best || { file: '' }, layer: bl || ins.layers[0] };
  }

  // ---------- PIANO FEUTRÉ ----------
  // vel 0..1. Retourne une fonction d'arrêt (étouffoir) à appeler au relâchement de la pédale.
  piano(midi, when, vel, { bus = 'piano', dur = null, pan = 0 } = {}) {
    const c = this.ctx;
    const layerName = vel < 0.36 ? 'pp' : vel < 0.7 ? 'p' : 'mf';
    const { z, layer } = this.zone('piano', layerName, midi);
    const buf = this.buffers.get(z.file);
    if (!buf) return () => {};
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.pow(2, (midi - z.midi) / 12);
    // le feutre : un filtre qui s'ouvre avec la force de frappe
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 1100 + Math.pow(vel, 1.2) * 4200 + (midi - 60) * 25;
    f.Q.value = 0.4;
    const g = c.createGain();
    const lvl = this.dbToGain(-24 - z.db) * (0.15 + 0.85 * Math.pow(vel, 1.5)) * 0.55;
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(lvl, when + 0.004);
    let out = g;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); out = p; }
    src.connect(f).connect(g);
    out.connect(this.buses[bus].input);
    src.start(when);
    // petit bruit de mécanique : le marteau feutré contre la corde
    this.thump(when, vel, midi, bus);
    let stopped = false;
    const stop = (t, damper = true) => {
      if (stopped) return; stopped = true;
      const rel = midi < 48 ? 0.5 : midi < 72 ? 0.32 : 0.22;
      g.gain.setValueAtTime(lvl, Math.max(when + 0.01, t));
      g.gain.setTargetAtTime(0, Math.max(when + 0.01, t), rel / 3);
      try { src.stop(Math.max(when + 0.02, t) + rel * 2.5); } catch (e) {}
      if (damper) this.damper(t, vel, midi, bus);
    };
    if (dur != null) stop(when + dur);
    return stop;
  }

  thump(when, vel, midi, bus) {
    const c = this.ctx;
    if (!this._noise) {
      const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.05), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.006));
      this._noise = b;
    }
    const s = c.createBufferSource(); s.buffer = this._noise;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 220 + midi * 3; f.Q.value = 0.9;
    const g = c.createGain(); g.gain.value = 0.012 + vel * 0.03;
    s.connect(f).connect(g).connect(this.buses[bus].input);
    s.start(when);
  }

  damper(when, vel, midi, bus) {
    const rel = this.manifest && this.manifest.instruments.piano.release;
    if (!rel || !rel.length || Math.random() < 0.35) return;
    const r = rel.reduce((a, b) => (Math.abs(b.midi - midi) < Math.abs(a.midi - midi) ? b : a));
    const buf = this.buffers.get(r.file);
    if (!buf) return;
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = buf;
    const g = c.createGain(); g.gain.value = 0.05 + vel * 0.06;
    s.connect(g).connect(this.buses[bus].input);
    s.start(when);
  }

  // ---------- CORDES ----------
  // Note tenue, avec enveloppe expressive (attaque, gonflement, relâchement).
  // shape : [[t relatif (0..1 de la durée), niveau 0..1], ...]
  strings(inst, midi, when, dur, vel, { bus = inst, attack = 0.35, release = 0.9, shape = null, pan = 0 } = {}) {
    const c = this.ctx;
    const layerName = vel > 0.72 ? 'f' : 'p';
    const { z } = this.zone(inst, layerName, midi);
    const buf = this.buffers.get(z.file);
    if (!buf) return;
    const rate = Math.pow(2, (midi - z.midi - (z.cents || 0) / 100) / 12);
    const target = this.dbToGain(-30 - z.db) * (0.25 + 0.75 * vel) * (layerName === 'f' ? 0.75 : 1.0) * 0.6;
    const out = c.createGain();
    out.gain.value = 1;
    let dest = out;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; out.connect(p); dest = p; }
    dest.connect(this.buses[bus].input);
    // enveloppe expressive
    const g = out.gain;
    g.setValueAtTime(0.0001, when);
    g.linearRampToValueAtTime(target * (shape ? shape[0][1] : 1), when + attack);
    if (shape) for (const [t, v] of shape.slice(1)) g.linearRampToValueAtTime(target * v, when + Math.max(attack + 0.01, t * dur));
    const endT = when + dur;
    let endV = target;
    if (shape) {
      endV = target * shape[shape.length - 1][1];
      for (let i = 1; i < shape.length; i++) {
        const [t1, v1] = shape[i], [t0, v0] = shape[i - 1];
        if (t1 >= 1) { endV = target * (v0 + (v1 - v0) * ((1 - t0) / Math.max(1e-3, t1 - t0))); break; }
      }
    }
    g.setValueAtTime(Math.max(0.0001, endV), endT);
    g.setTargetAtTime(0.0001, endT, release / 3);
    // lecture : les notes plus longues que l'échantillon sont prolongées par fondus enchaînés
    const usable = buf.duration / rate - 0.4;
    const total = dur + release * 2;
    let t = when, offset = 0, first = true;
    const xf = 1.2;
    while (t < when + total) {
      const s = c.createBufferSource();
      s.buffer = buf; s.playbackRate.value = rate;
      const sg = c.createGain();
      s.connect(sg).connect(out);
      const segLen = usable - offset / rate;
      if (first) sg.gain.setValueAtTime(1, t);
      else { sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(1, t + xf); }
      const segEnd = t + segLen;
      if (segEnd < when + total) {
        sg.gain.setValueAtTime(1, segEnd - xf);
        sg.gain.linearRampToValueAtTime(0, segEnd);
      }
      s.start(t, offset);
      s.stop(Math.min(segEnd, when + total) + 0.05);
      if (segEnd >= when + total) break;
      t = segEnd - xf;
      offset = 1.6 * rate + Math.random() * 0.8; // on reprend dans la partie tenue (vibrato)
      first = false;
    }
  }

  dbToGain(db) { return Math.pow(10, db / 20); }

  setLayer(name, value, when, time = 2) {
    const p = this.buses[name].level.gain;
    p.cancelScheduledValues(when);
    p.setValueAtTime(p.value, when);
    p.setTargetAtTime(Math.max(0, value), when, time / 3);
  }
}
