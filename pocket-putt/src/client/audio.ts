/** Les bruitages et le thème de Noël sont synthétisés. La musique du jeu est un fichier fourni par le propriétaire du jeu. */
export const prefs = Object.assign({ music: 0.35, ball: 0.9, field: 0.8, ui: 0.7, haptic: true, fest: true, /** premiers tirs joués : l'aide disparaît après trois */ shots: 0 }, JSON.parse(localStorage.getItem('ppl.prefs') ?? '{}') as object);
export const savePrefs = () => { localStorage.setItem('ppl.prefs', JSON.stringify(prefs)); if (ctx) for (const b of ['music', 'ball', 'field', 'ui'] as const) bus[b].gain.setTargetAtTime(prefs[b] * (b === 'music' ? 0.5 : 1), ctx.currentTime, 0.05); };
type Bus = 'music' | 'ball' | 'field' | 'ui';
let ctx: AudioContext | null = null, noiseBuf: AudioBuffer; const bus = {} as Record<Bus, GainNode>;
export function unlock() {
  if (!ctx) {
    try { (navigator as any).audioSession && ((navigator as any).audioSession.type = 'playback'); } catch { /* non pris en charge */ }
    ctx = new AudioContext(); const master = ctx.createDynamicsCompressor(); master.connect(ctx.destination);
    for (const b of ['music', 'ball', 'field', 'ui'] as const) { bus[b] = ctx.createGain(); bus[b].connect(master); }
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; savePrefs(); next = ctx.currentTime + 0.3;
  }
  if (ctx.state !== 'running' && !document.hidden) void ctx.resume();
}
export const suspend = () => { void ctx?.suspend(); };
function tone(b: Bus, f: number, t: number, o: { v?: number; d?: number; type?: OscillatorType; to?: number; a?: number } = {}) {
  if (!ctx) return; const { v = 0.3, d = 0.15, type = 'sine', to, a = 0.002 } = o, s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(g).connect(bus[b]); s.start(t); s.stop(t + d + 0.02);
}
function noise(b: Bus, t: number, o: { v?: number; d?: number; f?: number; q?: number; type?: BiquadFilterType; to?: number } = {}) {
  if (!ctx) return; const { v = 0.3, d = 0.1, f = 1200, q = 1, type = 'bandpass', to } = o, s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(l).connect(g).connect(bus[b]); s.start(t, Math.random()); s.stop(t + d);
}
/** Bruit de roulement continu : feutré sur la pelouse, crissant dans le sable, clair et léger sur la glace. Il suit la vitesse de la balle. */
let run: { f: BiquadFilterNode; g: GainNode } | null = null; const GROUND: Record<string, [number, number, number]> = { grass: [420, 0.7, 0.085], sand: [2300, 0.6, 0.26], ice: [5200, 3.5, 0.1], mud: [300, 1, 0.2], snow: [1100, 0.7, 0.2], tape: [1900, 1.8, 0.24] };
export function rolling(s: string, v: number) {
  if (!ctx || ctx.state !== 'running') return; if (!run) { if (v < 8) return; const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noiseBuf; n.loop = true; f.type = 'bandpass'; g.gain.value = 0; n.connect(f).connect(g).connect(bus.ball); n.start(); run = { f, g }; }
  const [f, q, a] = GROUND[s] ?? GROUND.grass, u = Math.min(1, v / 650), t = ctx.currentTime; run.f.Q.setTargetAtTime(q, t, 0.04); run.f.frequency.setTargetAtTime(f * (0.6 + 0.8 * u), t, 0.04); run.g.gain.setTargetAtTime(v < 8 ? 0 : a * Math.sqrt(u), t, 0.05);
}
let lastHit = 0;
export function sfx(k: string, p = 0.5, far = 1) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime, v = far;
  if (['wall', 'stone', 'rubber', 'candy', 'mover'].includes(k)) { if (t - lastHit < 0.025) return; lastHit = t; }
  switch (k) {
    // Le putter : un claquement sec, un corps grave et un souffle, chacun d'autant plus présent que la balle part vite.
    case 'shot': tone('ball', 640 + 420 * p, t, { v: (0.2 + 0.3 * p) * v, d: 0.05 + 0.02 * p, type: 'triangle', to: 280 }); noise('ball', t, { v: (0.1 + 0.45 * p) * v, d: 0.028 + 0.02 * p, f: 3000 }); tone('ball', 120 + 50 * p, t, { v: (0.08 + 0.62 * p) * v, d: 0.08 + 0.13 * p, to: 46 }); if (p > 0.3) noise('ball', t + 0.015, { v: 0.3 * (p - 0.2) * v, d: 0.12 + 0.24 * p, f: 700, q: 0.8, to: 1800 + 2200 * p }); break;
    case 'drop': tone('ball', 900, t, { v: 0.16 * v, d: 0.05, type: 'triangle', to: 620 }); tone('ball', 620, t + 0.07, { v: 0.09 * v, d: 0.05, type: 'triangle', to: 480 }); break;
    case 'tape': noise('field', t, { v: 0.34 * v, d: 0.2, f: 3000, q: 1.6, to: 900 }); tone('field', 260, t, { v: 0.14 * v, d: 0.16, type: 'triangle', to: 120 }); break;
    case 'aim': tone('ball', 300 + 500 * p, t, { v: 0.05, d: 0.03, type: 'triangle' }); break;
    case 'wall': tone('field', 360 + 140 * p, t, { v: (0.05 + 0.42 * p) * v, d: 0.05 + 0.05 * p, type: 'triangle', to: 200 }); tone('field', 910 + 160 * p, t, { v: 0.12 * p * v, d: 0.03 }); noise('field', t, { v: 0.22 * p * v, d: 0.025, f: 2100 }); if (p > 0.45) tone('field', 110, t, { v: 0.4 * (p - 0.3) * v, d: 0.11, to: 58 }); break;
    case 'stone': tone('field', 720, t, { v: (0.06 + 0.2 * p) * v, d: 0.05, type: 'square', to: 420 }); noise('field', t, { v: 0.25 * p * v, d: 0.04, f: 3600 }); break;
    case 'rubber': tone('field', 190, t, { v: 0.4 * v, d: 0.24, to: 520 }); break;
    case 'mover': tone('field', 150, t, { v: 0.4 * v, d: 0.12, type: 'triangle', to: 90 }); break;
    case 'candy': tone('field', 1180, t, { v: (0.1 + 0.25 * p) * v, d: 0.13, type: 'triangle', to: 900 }); tone('field', 2360, t, { v: 0.06 * v, d: 0.09 }); break;
    case 'snow': noise('field', t, { v: 0.34 * v, d: 0.22, f: 900, q: 0.7, to: 380 }); break;
    case 'friend': [784, 1175].forEach((f, i) => tone('ui', f, t + i * 0.09, { v: 0.15, d: 0.22, type: 'triangle' })); break;
    case 'sand': noise('field', t, { v: 0.32 * v, d: 0.28, f: 2400, q: 0.5 }); break;
    case 'mud': noise('field', t, { v: 0.4 * v, d: 0.25, f: 420, q: 1.5, to: 160 }); break;
    case 'ice': noise('field', t, { v: 0.12 * v, d: 0.35, f: 6200, q: 4 }); break;
    case 'splash': noise('field', t, { v: 0.6 * v, d: 0.5, f: 1500, q: 0.6, to: 320 }); tone('field', 520, t + 0.08, { v: 0.2 * v, d: 0.18, to: 1100 }); tone('field', 420, t + 0.2, { v: 0.14 * v, d: 0.15, to: 900 }); break;
    case 'boost': noise('field', t, { v: 0.3 * v, d: 0.35, f: 700, q: 2, to: 3400 }); break;
    case 'portal': tone('field', 300, t, { v: 0.2 * v, d: 0.3, to: 1300 }); tone('field', 450, t + 0.05, { v: 0.14 * v, d: 0.3, to: 1700 }); break;
    case 'lip': tone('field', 1250, t, { v: 0.2 * v, d: 0.06, type: 'triangle' }); tone('field', 980, t + 0.05, { v: 0.16 * v, d: 0.07, type: 'triangle' }); break;
    case 'hole': [0, 0.055, 0.1].forEach((o, i) => tone('ball', 300 - i * 50, t + o, { v: 0.4 * v, d: 0.07, type: 'triangle', to: 150 })); [784, 988, 1175].forEach((f, i) => tone('ball', f, t + 0.16 + i * 0.07, { v: 0.2 * v, d: 0.35 })); break;
    case 'anchor': tone('ball', 220, t, { v: 0.4, d: 0.25, type: 'triangle', to: 70 }); break;
    case 'power': tone('ball', 520, t, { v: 0.2, d: 0.18, to: 1040 }); break;
    case 'click': tone('ui', 620, t, { v: 0.16, d: 0.05, type: 'triangle', to: 420 }); break;
    case 'open': tone('ui', 420, t, { v: 0.12, d: 0.1, to: 640 }); break;
    case 'error': tone('ui', 240, t, { v: 0.2, d: 0.14, type: 'triangle', to: 170 }); break;
    case 'say': tone('ui', 880, t, { v: 0.12, d: 0.08 }); tone('ui', 1180, t + 0.07, { v: 0.1, d: 0.1 }); break;
    case 'elo': tone('ui', 440 * 2 ** (p * 1.25), t, { v: 0.13, d: 0.07, type: 'triangle' }); break;
    case 'elodown': tone('ui', 330 * 2 ** (-p * 0.6), t, { v: 0.06, d: 0.07 }); break;
    case 'elofin': [1047, 1319, 1568].forEach((f, i) => tone('ui', f, t + i * 0.05, { v: 0.14, d: 0.4, type: 'triangle' })); break;
    case 'evolve': tone('ui', 180, t, { v: 0.22, d: 0.62, to: 900, type: 'triangle' }); [523, 784, 1047, 1568].forEach((f, i) => tone('ui', f, t + 0.62 + i * 0.06, { v: 0.2, d: 0.8, type: 'triangle' })); noise('ui', t + 0.62, { v: 0.18, d: 0.5, f: 5200 }); [2093, 2637, 3136, 4186].slice(0, Math.max(0, Math.round(p * 7) - 3)).forEach((f, i) => tone('ui', f, t + 0.9 + i * 0.09, { v: 0.1, d: 0.9, type: 'triangle' })); if (p > 0.7) [131, 196, 262].forEach((f) => tone('ui', f, t + 0.62, { v: 0.15, d: 1.6 })); break;
    case 'count': tone('ui', 523 + 262 * p, t, { v: 0.13 + 0.06 * p, d: 0.09, type: 'triangle' }); break;
    case 'hit': tone('ball', 1450 + 250 * p, t, { v: (0.1 + 0.4 * p) * v, d: 0.045 + 0.03 * p, type: 'triangle', to: 900 }); tone('ball', 2500, t, { v: (0.05 + 0.12 * p) * v, d: 0.03 }); noise('ball', t, { v: (0.06 + 0.3 * p) * v, d: 0.022, f: 4400 }); if (p > 0.35) tone('ball', 170, t, { v: 0.5 * p * v, d: 0.12, to: 62 }); break;
    case 'mort': noise('ball', t, { v: 0.6 * v, d: 0.45, f: 700, q: 0.7, to: 90 }); tone('ball', 220, t, { v: 0.4 * v, d: 0.5, to: 45 }); tone('ball', 440, t + 0.12, { v: 0.16 * v, d: 0.18, to: 330 }); tone('ball', 330, t + 0.3, { v: 0.16 * v, d: 0.4, to: 165 }); break;
    case 'poof': noise('ball', t, { v: 0.4 * v, d: 0.3, f: 1200, q: 0.8, to: 260 }); tone('ball', 640, t, { v: 0.2 * v, d: 0.24, to: 150 }); break;
    case 'turn': [660, 990].forEach((f, i) => tone('ui', f, t + i * 0.08, { v: 0.2, d: 0.2, type: 'triangle' })); break;
    case 'go': tone('ui', 880, t, { v: 0.3, d: 0.4, type: 'triangle' }); break;
    case 'coin': [1318, 1760].forEach((f, i) => tone('ui', f, t + i * 0.06, { v: 0.13, d: 0.14 })); break;
    case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('ui', f, t + i * 0.11, { v: 0.24, d: 0.5, type: 'triangle' }); tone('ui', f / 2, t + i * 0.11, { v: 0.1, d: 0.5 }); }); break;
    case 'lose': [494, 440, 392, 330].forEach((f, i) => tone('ui', f, t + i * 0.17, { v: 0.2, d: 0.35, type: 'triangle' })); break;
    case 'chest': noise('ui', t, { v: 0.2, d: 0.4, f: 600, to: 4000 }); [659, 831, 988, 1319].forEach((f, i) => tone('ui', f, t + 0.25 + i * 0.07, { v: 0.2, d: 0.5 })); break;
    // Coffres : un roulement qui monte, puis un accord d'autant plus riche que la balle est rare.
    case 'unbox': noise('ui', t, { v: 0.16, d: 0.85, f: 260, q: 1.2, to: 3200 }); for (let i = 0; i < 9; i++) tone('ui', 150 + i * (18 + 22 * p), t + 0.12 + 0.72 * (1 - (1 - i / 9) ** 1.6), { v: 0.1 + 0.012 * i, d: 0.07, type: 'triangle' }); break;
    case 'lid': noise('ui', t, { v: 0.2, d: 0.3, f: 500, q: 0.8, to: 5200 }); [784, 1175].forEach((f, i) => tone('ui', f, t + 0.04 + i * 0.05, { v: 0.12, d: 0.35, type: 'triangle' })); break;
    // L'aura monte : la durée et la tension suivent la rareté.
    case 'charge': { const D = [0, 0.45, 0.8, 1.2, 1.7, 2.3][p] ?? 0.5; noise('ui', t, { v: 0.05 + 0.03 * p, d: D, f: 200, q: 1.4, to: 1800 + 700 * p }); tone('ui', 82 + 8 * p, t, { v: 0.1 + 0.035 * p, d: D, type: 'triangle', to: 240 + 90 * p }); const N = 3 + 3 * p; for (let i = 0; i < N; i++) tone('ui', 330 * 2 ** ((i * 2) / 12), t + D * (1 - (1 - i / N) ** 1.7), { v: 0.05 + (0.08 * i) / N, d: 0.09 }); break; }
    case 'loot0': case 'loot1': case 'loot2': case 'loot3': case 'loot4': case 'loot5': {
      const n = Number(k[4]), notes = [[659, 988], [659, 831, 988], [587, 740, 880, 1175], [523, 659, 784, 1047, 1319], [440, 554, 659, 831, 1109, 1319, 1661], [330, 440, 554, 659, 880, 1109, 1319, 1760]][n]; noise('ui', t, { v: 0.16 + 0.05 * n, d: 0.2 + 0.12 * n, f: 900, q: 0.6, to: 5200 }); if (n >= 3) tone('ui', 98, t, { v: 0.4, d: 0.7, to: 40 });
      if (n >= 4) { noise('ui', t, { v: 0.45, d: 1, f: 2600, q: 0.5, to: 120 }); tone('ui', 1700, t, { v: 0.13, d: 0.5, type: 'sawtooth', to: 110 }); for (let i = 0; i < 5; i++) noise('ui', t + 0.08 + i * 0.09, { v: 0.2, d: 0.05, f: 4200 + 900 * (i % 3), q: 3 }); }
      notes.forEach((f, i) => { const s = t + 0.06 + i * 0.065; tone('ui', f, s, { v: 0.2, d: 0.5 + 0.15 * n, type: 'triangle' }); tone('ui', f * 2, s, { v: 0.06, d: 0.35 + 0.15 * n }); }); break;
    }
    case 'level': [392, 523, 659, 784, 1047].forEach((f, i) => tone('ui', f, t + i * 0.08, { v: 0.22, d: 0.6 })); break;
  }
}
// Musique du jeu : un morceau en quatre parties, dans un fichier adouci et ralenti. On les enchaîne dans un autre ordre au second passage,
// parfois feutrées, puis tout recommence sans coupure. Chaque partie commence sur un premier temps : [début, fin] en secondes.
declare const __MUSIC__: string;
const PARTS = [[0, 20.8], [20.8, 52.29], [52.29, 73.57], [73.57, 85.6]], ORDER: [number, boolean][] = [[0, false], [1, false], [2, true], [3, false], [0, true], [2, false], [1, true], [3, true]], FADE = 0.04, LEVEL = 0.5;
let song: AudioBuffer | null = null, loading = false, retry = 0, out: GainNode | null = null, part = 0, at = 0;
async function load() {
  if (loading || Date.now() < retry) return; loading = true;
  try { const r = await fetch(__MUSIC__); if (!r.ok) throw new Error(); song = await ctx!.decodeAudioData(await r.arrayBuffer()); } catch { retry = Date.now() + 20e3; } finally { loading = false; }
}
function playSong(c: AudioContext) {
  if (!song) { void load(); return; }
  if (!out) { out = c.createGain(); out.gain.setValueAtTime(0, c.currentTime); out.gain.linearRampToValueAtTime(LEVEL, c.currentTime + 2); out.connect(bus.music); at = c.currentTime + 0.1; }
  if (at > c.currentTime + 1.5) return;
  const [p, soft] = ORDER[part % ORDER.length], [a, b] = PARTS[p], t = Math.max(at, c.currentTime + 0.05), d = b - a, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), v = soft ? 0.85 : 1;
  s.buffer = song; f.type = 'lowpass'; f.frequency.value = soft ? 1500 : 12000; f.Q.value = 0.3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + FADE); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(0, t + d + FADE);
  s.connect(f).connect(g).connect(out); s.start(t, a); s.stop(t + d + FADE); at = t + d + (p === 3 ? 1.5 : 0); part++;
}
function stopSong(c: AudioContext) { if (!out) return; const o = out; out = null; o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0, c.currentTime, 0.25); setTimeout(() => o.disconnect(), 2000); }
let next = 0, step = 0, track: 'base' | 'noel' = 'base';
export const playing = () => ({ track, song: !!song, on: !!out });
export function setTrack(t: 'base' | 'noel') { if (t !== track) { track = t; step = 0; } }
// Thème de Noël original : mélodie de célesta en fa, grelots et basse. [degré MIDI, doubles croches] sur huit mesures.
const XM: [number, number][] = [[77, 4], [81, 2], [84, 2], [82, 4], [81, 4], [79, 4], [82, 2], [86, 2], [84, 8], [81, 4], [84, 2], [89, 2], [88, 4], [86, 4], [84, 6], [82, 2], [81, 8], [82, 4], [86, 2], [89, 2], [86, 4], [82, 4], [81, 4], [84, 2], [89, 2], [84, 8], [79, 4], [81, 2], [82, 2], [84, 4], [76, 4], [77, 12], [0, 4]], XT = new Map<number, number>(); { let at = 0; for (const [n, d] of XM) { if (n) XT.set(at, n); at += d; } }
const XC = [[53, 60, 65, 69], [55, 58, 62, 67], [50, 57, 62, 65], [48, 60, 64, 67], [58, 62, 65, 70], [53, 60, 65, 69], [48, 58, 64, 67], [53, 60, 65, 69]];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
setInterval(() => {
  if (!ctx || ctx.state !== 'running' || prefs.music <= 0.01) { if (ctx) next = ctx.currentTime + 0.2; return; }
  if (track === 'base') { playSong(ctx); next = ctx.currentTime + 0.6; return; } stopSong(ctx);
  while (next < ctx.currentTime + 0.4) {
    const s = step % 16, c = XC[Math.floor(step / 16) % 8], t = next, n = XT.get(step % 128), rest = Math.floor(step / 128) % 3 === 2; if (s % 8 === 0) tone('music', hz(c[0] - (s ? 5 : 12)), t, { v: 0.3, d: 0.6, type: 'triangle' }); if (s % 8 === 4) for (const q of c.slice(1)) tone('music', hz(q), t, { v: 0.07, d: 0.35, type: 'triangle' }); if (s % 4 === 0) { noise('music', t, { v: 0.09, d: 0.09, f: 8200, q: 3 }); noise('music', t + 0.15, { v: 0.04, d: 0.06, f: 9000, q: 3 }); } if (n && !rest) { tone('music', hz(n), t, { v: 0.19, d: 0.8 }); tone('music', hz(n) * 2, t, { v: 0.07, d: 0.5 }); tone('music', hz(n) * 4.02, t, { v: 0.03, d: 0.18 }); } if (rest && s % 2 === 0) tone('music', hz(c[1 + ((s / 2) % 3)] + 12), t, { v: 0.09, d: 0.4 }); next += 0.142; step++;
  }
}, 120);
// Retour haptique. iOS n'offre pas l'API Vibration : on déclenche l'interrupteur natif, qui vibre légèrement sur les versions récentes.
let sw: HTMLLabelElement | null = null;
export function buzz(ms = 10) { if (!prefs.haptic) return; if (navigator.vibrate) { navigator.vibrate(ms); return; } if (!sw) { sw = document.createElement('label'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; sw.setAttribute('aria-hidden', 'true'); sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(sw); } sw.click(); }
