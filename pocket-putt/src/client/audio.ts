/** Les bruitages et le thème de Noël sont synthétisés. La musique du jeu est un fichier fourni par le propriétaire du jeu. */
import { BALL } from '../shared/data.ts';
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
function tone(b: Bus, f: number, t: number, o: { v?: number; d?: number; type?: OscillatorType; to?: number; a?: number; out?: AudioNode } = {}) {
  if (!ctx) return; const { v = 0.3, d = 0.15, type = 'sine', to, a = 0.002 } = o, s = ctx.createOscillator(), g = ctx.createGain(); s.type = type; s.frequency.setValueAtTime(Math.min(f, 18000), t); if (to) s.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(g).connect(o.out ?? bus[b]); s.start(t); s.stop(t + d + 0.02);
}
function noise(b: Bus, t: number, o: { v?: number; d?: number; f?: number; q?: number; type?: BiquadFilterType; to?: number; out?: AudioNode } = {}) {
  if (!ctx) return; const { v = 0.3, d = 0.1, f = 1200, q = 1, type = 'bandpass', to } = o, s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(l).connect(g).connect(o.out ?? bus[b]); s.start(t, Math.random()); s.stop(t + d);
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
  if (['wall', 'stone', 'rubber', 'candy', 'spring', 'mover'].includes(k)) { if (t - lastHit < 0.025) return; lastHit = t; }
  switch (k) {
    // Le putter : un claquement sec, un corps grave et un souffle, chacun d'autant plus présent que la balle part vite.
    case 'shot': tone('ball', 640 + 420 * p, t, { v: (0.2 + 0.3 * p) * v, d: 0.05 + 0.02 * p, type: 'triangle', to: 280 }); noise('ball', t, { v: (0.1 + 0.45 * p) * v, d: 0.028 + 0.02 * p, f: 3000 }); tone('ball', 120 + 50 * p, t, { v: (0.08 + 0.62 * p) * v, d: 0.08 + 0.13 * p, to: 46 }); if (p > 0.3) noise('ball', t + 0.015, { v: 0.3 * (p - 0.2) * v, d: 0.12 + 0.24 * p, f: 700, q: 0.8, to: 1800 + 2200 * p }); break;
    case 'drop': tone('ball', 900, t, { v: 0.16 * v, d: 0.05, type: 'triangle', to: 620 }); tone('ball', 620, t + 0.07, { v: 0.09 * v, d: 0.05, type: 'triangle', to: 480 }); break;
    case 'tape': noise('field', t, { v: 0.34 * v, d: 0.2, f: 3000, q: 1.6, to: 900 }); tone('field', 260, t, { v: 0.14 * v, d: 0.16, type: 'triangle', to: 120 }); break;
    case 'aim': tone('ball', 300 + 500 * p, t, { v: 0.05, d: 0.03, type: 'triangle' }); break;
    case 'wall': tone('field', 360 + 140 * p, t, { v: (0.05 + 0.42 * p) * v, d: 0.05 + 0.05 * p, type: 'triangle', to: 200 }); tone('field', 910 + 160 * p, t, { v: 0.12 * p * v, d: 0.03 }); noise('field', t, { v: 0.22 * p * v, d: 0.025, f: 2100 }); if (p > 0.45) tone('field', 110, t, { v: 0.4 * (p - 0.3) * v, d: 0.11, to: 58 }); break;
    case 'stone': tone('field', 720, t, { v: (0.06 + 0.2 * p) * v, d: 0.05, type: 'square', to: 420 }); noise('field', t, { v: 0.25 * p * v, d: 0.04, f: 3600 }); break;
    case 'rubber': tone('field', 190, t, { v: 0.4 * v, d: 0.24, to: 520 }); break;
    case 'spring': tone('field', 520 + 260 * p, t, { v: 0.3 * v, d: 0.16, type: 'triangle', to: 1040 + 500 * p }); tone('field', 1560 + 520 * p, t + 0.02, { v: 0.13 * v, d: 0.22 }); noise('field', t, { v: 0.2 * v, d: 0.03, f: 2600 }); break;
    case 'leap': tone('ball', 180, t, { v: 0.4 * v, d: 0.09, type: 'triangle', to: 420 }); tone('ball', 420, t + 0.05, { v: 0.2 * v, d: 0.45, to: 1250 }); noise('ball', t, { v: 0.3 * v, d: 0.4, f: 700, q: 1.4, to: 3600 }); break;
    case 'land': tone('ball', 150, t, { v: 0.5 * v, d: 0.13, to: 60 }); noise('field', t, { v: 0.22 * v, d: 0.09, f: 900 }); break;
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
    case 'hole': [0, 0.055, 0.1].forEach((o, i) => tone('ball', 300 - i * 50, t + o, { v: 0.4 * v, d: 0.07, type: 'triangle', to: 150 })); break;
    case 'anchor': tone('ball', 220, t, { v: 0.4, d: 0.25, type: 'triangle', to: 70 }); break;
    case 'float': noise('field', t, { v: 0.4 * v, d: 0.32, f: 900, q: 0.8, to: 2200 }); tone('field', 260, t, { v: 0.26 * v, d: 0.16, to: 620 }); tone('field', 420, t + 0.13, { v: 0.2 * v, d: 0.2, to: 880 }); break;
    case 'wave': tone('ball', 90, t, { v: 0.55 * v, d: 0.5, to: 38 }); noise('ball', t, { v: 0.4 * v, d: 0.45, f: 300, q: 0.7, to: 2600 }); tone('ball', 392, t, { v: 0.16 * v, d: 0.5, type: 'triangle', to: 784 }); break;
    case 'repel': tone('ball', 210, t, { v: 0.26 * v, d: 0.3, type: 'triangle', to: 420 }); tone('ball', 640, t, { v: 0.12 * v, d: 0.26, to: 320 }); break;
    case 'kill': noise('ball', t, { v: 0.5 * v, d: 0.6, f: 2400, q: 0.9, to: 140 }); tone('ball', 330, t, { v: 0.24 * v, d: 0.7, type: 'sawtooth', to: 62 }); tone('ball', 622, t + 0.1, { v: 0.12 * v, d: 0.7, to: 311 }); tone('ball', 659, t + 0.14, { v: 0.1 * v, d: 0.7, to: 330 }); break;
    case 'invincible': [523, 784, 1047, 1568].forEach((f, i) => { tone('ball', f, t + i * 0.06, { v: 0.17 * v, d: 0.5, type: 'triangle' }); tone('ball', f * 2, t + i * 0.06, { v: 0.06 * v, d: 0.6 }); }); noise('ball', t, { v: 0.12 * v, d: 0.6, f: 3000, to: 8000 }); break;
    case 'confusion': for (let i = 0; i < 6; i++) tone('ball', 520 - 45 * i, t + i * 0.09, { v: 0.15 * v, d: 0.16, to: (520 - 45 * i) * (i % 2 ? 0.72 : 1.35) }); noise('ball', t, { v: 0.14 * v, d: 0.7, f: 1800, q: 2, to: 260 }); break;
    case 'swap': tone('ball', 330, t, { v: 0.2 * v, d: 0.24, to: 990 }); tone('ball', 990, t + 0.1, { v: 0.18 * v, d: 0.26, to: 330 }); tone('ball', 1320, t + 0.3, { v: 0.12 * v, d: 0.2 }); break;
    // Cartes : un son court et reconnaissable chacun.
    case 'frein': noise('ball', t, { v: 0.35 * v, d: 0.3, f: 2600, q: 3, to: 700 }); tone('ball', 340, t, { v: 0.14 * v, d: 0.28, to: 120 }); break;
    case 'saut': tone('ball', 260, t, { v: 0.24 * v, d: 0.2, type: 'triangle', to: 820 }); break;
    case 'rafale': noise('ball', t, { v: 0.42 * v, d: 0.5, f: 500, q: 1.2, to: 2800 }); break;
    case 'boomerang': tone('ball', 700, t, { v: 0.18 * v, d: 0.16, to: 330 }); tone('ball', 330, t + 0.14, { v: 0.2 * v, d: 0.22, to: 880 }); break;
    case 'surcharge': noise('ball', t, { v: 0.3 * v, d: 0.28, f: 900, q: 2, to: 4200 }); tone('ball', 180, t, { v: 0.3 * v, d: 0.3, type: 'triangle', to: 720 }); break;
    case 'piege': noise('field', t, { v: 0.4 * v, d: 0.34, f: 500, q: 2, to: 140 }); tone('field', 190, t, { v: 0.2 * v, d: 0.3, to: 80 }); break;
    case 'miroir': [1568, 2093, 2637].forEach((f, i) => tone('ball', f, t + i * 0.035, { v: 0.11 * v, d: 0.35, type: 'triangle' })); break;
    case 'contre': case 'garde': case 'contresort': [880, 1320, 1760].forEach((f, i) => tone('ball', f, t + i * 0.05, { v: 0.12 * v, d: 0.4, type: 'triangle' })); tone('ball', 220, t, { v: 0.16 * v, d: 0.4 }); break;
    case 'tide': noise('ball', t, { v: 0.5 * v, d: 0.8, f: 260, q: 0.6, to: 1500 }); tone('ball', 80, t, { v: 0.45 * v, d: 0.6, to: 42 }); break;
    case 'attire': tone('ball', 110, t, { v: 0.2 * v, d: 0.6, to: 55 }); break;
    case 'colosse': tone('ball', 130, t, { v: 0.4 * v, d: 0.45, type: 'triangle', to: 65 }); noise('ball', t, { v: 0.2 * v, d: 0.3, f: 220, q: 1 }); break;
    case 'chronos': [0, 0.13, 0.26].forEach((o, i) => tone('ball', i % 2 ? 1180 : 1480, t + o, { v: 0.14 * v, d: 0.06, type: 'triangle' })); break;
    case 'portail': tone('ball', 300, t, { v: 0.2 * v, d: 0.3, to: 1300 }); tone('ball', 1300, t + 0.16, { v: 0.14 * v, d: 0.3, to: 450 }); break;
    case 'verglas': noise('ball', t, { v: 0.2 * v, d: 0.5, f: 5200, q: 4 }); tone('ball', 1760, t, { v: 0.1 * v, d: 0.4, type: 'triangle', to: 2350 }); break;
    case 'singularite': tone('ball', 65, t, { v: 0.45 * v, d: 1, to: 38 }); tone('ball', 196, t, { v: 0.12 * v, d: 0.9, to: 98 }); break;
    case 'eclipse': tone('ball', 440, t, { v: 0.14 * v, d: 0.8, type: 'triangle', to: 110 }); tone('ball', 660, t + 0.1, { v: 0.08 * v, d: 0.8, to: 165 }); break;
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
    // Coffre gagné en fin de match : il siffle en tombant, cogne, puis une montée de notes d'autant plus longue qu'il est précieux.
    case 'fall': noise('ui', t, { v: 0.12, d: 0.36, f: 3200, q: 2, to: 500 }); tone('ui', 1250, t, { v: 0.05, d: 0.36, to: 300 }); break;
    case 'cdrop': { const n = Math.round(p * 5); tone('ui', 130, t, { v: 0.5, d: 0.26, type: 'triangle', to: 46 }); noise('ui', t, { v: 0.32, d: 0.1, f: 520 }); noise('ui', t + 0.05, { v: 0.05 + 0.03 * n, d: 0.5 + 0.12 * n, f: 2400, q: 0.6, to: 7800 }); [523, 659, 784, 1047, 1319, 1568].slice(0, 2 + n).forEach((f, i) => { tone('ui', f, t + 0.12 + i * 0.07, { v: 0.17, d: 0.4 + 0.08 * n, type: 'triangle' }); tone('ui', f * 2, t + 0.12 + i * 0.07, { v: 0.05, d: 0.5 }); }); break; }
    // Pièces qui jaillissent du coffre, puis chaque gain qui se pose.
    case 'spill': { const n = 7 + Math.round(p * 9); for (let i = 0; i < n; i++) tone('ui', 1500 + 260 * ((i * 5) % 7), t + 0.05 + 0.6 * (i / n) ** 1.3, { v: 0.055, d: 0.1 }); break; }
    case 'tick': tone('ui', 880 * 2 ** ((p * 12) / 12), t, { v: 0.12, d: 0.12, type: 'triangle' }); tone('ui', 1760 * 2 ** ((p * 12) / 12), t, { v: 0.05, d: 0.18 }); break;
    case 'thud': tone('ui', 120 - 20 * p, t, { v: 0.5, d: 0.24, type: 'triangle', to: 42 }); noise('ui', t, { v: 0.3, d: 0.09, f: 480 }); break;
    case 'lid': noise('ui', t, { v: 0.2, d: 0.3, f: 500, q: 0.8, to: 5200 }); [784, 1175].forEach((f, i) => tone('ui', f, t + 0.04 + i * 0.05, { v: 0.12, d: 0.35, type: 'triangle' })); break;
    // L'aura monte : la durée et la tension suivent la rareté.
    // Une secousse du coffre : la note monte à chaque rareté franchie.
    case 'knock': tone('ui', 150, t, { v: 0.4, d: 0.12, type: 'triangle', to: 70 }); noise('ui', t, { v: 0.2, d: 0.05, f: 900 }); tone('ui', 392 * 2 ** ((p * 5 * 3) / 12), t + 0.01, { v: 0.16 + 0.1 * p, d: 0.28 + 0.3 * p, type: 'triangle' }); tone('ui', 784 * 2 ** ((p * 5 * 3) / 12), t + 0.01, { v: 0.05 + 0.07 * p, d: 0.3 + 0.4 * p }); break;
    case 'anvil': for (const [m, v2, d] of [[1, 0.32, 0.6], [2.76, 0.16, 0.35], [5.4, 0.07, 0.2]]) tone('ui', (700 + 180 * p) * m, t, { v: v2, d }); noise('ui', t, { v: 0.4, d: 0.07, f: 3200 }); tone('ui', 80, t, { v: 0.5, d: 0.3, to: 40 }); break;
    case 'set': tone('ui', 262 * 2 ** ((p * 12) / 12), t, { v: 0.3, d: 0.1, type: 'triangle' }); noise('ui', t, { v: 0.3, d: 0.03, f: 1200 }); break;
    case 'charge': { const H = p % 1; p = Math.floor(p); const D = H ? H * 10 : ([0, 0.45, 0.8, 1.2, 1.7, 2.3][p] ?? 0.5); noise('ui', t, { v: 0.05 + 0.03 * p, d: D, f: 200, q: 1.4, to: 1800 + 700 * p }); tone('ui', 82 + 8 * p, t, { v: 0.1 + 0.035 * p, d: D, type: 'triangle', to: 240 + 90 * p }); const N = 3 + 3 * p; for (let i = 0; i < N; i++) tone('ui', 330 * 2 ** ((i * 2) / 12), t + D * (1 - (1 - i / N) ** 1.7), { v: 0.05 + (0.08 * i) / N, d: 0.09 }); break; }
    case 'loot0': case 'loot1': case 'loot2': case 'loot3': case 'loot4': case 'loot5': {
      const n = Number(k[4]), notes = [[659, 988], [659, 831, 988], [587, 740, 880, 1175], [523, 659, 784, 1047, 1319], [440, 554, 659, 831, 1109, 1319, 1661], [330, 440, 554, 659, 880, 1109, 1319, 1760]][n]; noise('ui', t, { v: 0.16 + 0.05 * n, d: 0.2 + 0.12 * n, f: 900, q: 0.6, to: 5200 }); if (n >= 3) tone('ui', 98, t, { v: 0.4, d: 0.7, to: 40 });
      if (n >= 4) { noise('ui', t, { v: 0.45, d: 1, f: 2600, q: 0.5, to: 120 }); tone('ui', 1700, t, { v: 0.13, d: 0.5, type: 'sawtooth', to: 110 }); for (let i = 0; i < 5; i++) noise('ui', t + 0.08 + i * 0.09, { v: 0.2, d: 0.05, f: 4200 + 900 * (i % 3), q: 3 }); }
      notes.forEach((f, i) => { const s = t + 0.06 + i * 0.065; tone('ui', f, s, { v: 0.2, d: 0.5 + 0.15 * n, type: 'triangle' }); tone('ui', f * 2, s, { v: 0.06, d: 0.35 + 0.15 * n }); }); break;
    }
    // --- le cadeau : boîte à musique, crescendo, ouverture, révélation, couronne
    case 'boite': [784, 1047, 1319, 1047, 1568, 1319].forEach((f, i) => { tone('ui', f, t + i * 0.19, { v: 0.1, d: 0.7 }); tone('ui', f * 3, t + i * 0.19, { v: 0.018, d: 0.3 }); }); break;
    case 'montee': { // `p` secondes : un souffle, une basse qui grimpe et une harpe de plus en plus serrée
      noise('ui', t, { v: 0.03, d: 0.02 }); for (let i = 0; i < 5; i++) noise('ui', t + (p * i) / 5, { v: 0.05 + 0.035 * i, d: p / 4, f: 260 * 1.7 ** i, q: 1.2, to: 520 * 1.7 ** i });
      for (const [f, v2] of [[98, 0.16], [147, 0.1], [196, 0.09]]) tone('ui', f, t, { v: v2, d: p, type: 'triangle', to: f * 2, a: p * 0.8 }); const G = [0, 2, 4, 7, 9]; for (let i = 0; i < 26; i++) { const f = 294 * 2 ** ((G[i % 5] + 12 * Math.floor(i / 5)) / 12 / 1.35), s = t + p * (1 - (1 - i / 26) ** 1.75); tone('ui', f, s, { v: 0.045 + 0.004 * i, d: 0.4 }); tone('ui', f * 2, s, { v: 0.012 + 0.002 * i, d: 0.25 }); } break; }
    case 'fusee': tone('ui', 380 + 260 * p, t, { v: 0.035, d: 0.62, to: 1500 + 700 * p }); noise('ui', t, { v: 0.05, d: 0.6, f: 900, q: 1.2, to: 4200 }); break;
    case 'feu': { // une bombe : le coup sourd, le souffle, puis le crépitement
      tone('ui', 96 - 30 * p, t, { v: 0.16 + 0.2 * p, d: 0.5 + 0.4 * p, to: 34 }); noise('ui', t, { v: 0.13 + 0.12 * p, d: 0.45 + 0.5 * p, f: 1500, q: 0.5, to: 180 }); const N = 5 + Math.round(7 * p); for (let i = 0; i < N; i++) noise('ui', t + 0.22 + 0.09 * i + 0.05 * Math.random(), { v: 0.05 + 0.03 * p, d: 0.03, f: 3800 + 2600 * Math.random(), q: 2 }); break; }
    case 'compte': tone('ui', 196 * 2 ** (p * 12 / 12), t, { v: 0.2 + 0.12 * p, d: 0.34, type: 'triangle' }); tone('ui', 392 * 2 ** (p * 12 / 12), t, { v: 0.1, d: 0.5 }); tone('ui', 62, t, { v: 0.26 + 0.2 * p, d: 0.28, to: 42 }); noise('ui', t, { v: 0.07, d: 0.05, f: 2600 }); break;
    case 'an': [262, 330, 392, 523, 659, 784].forEach((f) => { tone('ui', f, t, { v: 0.1, d: 2.8, a: 0.03, type: 'triangle' }); tone('ui', f * 1.004, t, { v: 0.05, d: 2.8, a: 0.12 }); }); [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42], [784, 0.62], [1047, 0.76], [1319, 0.9], [1568, 1.1]].forEach(([f, o]) => { tone('ui', f, t + o, { v: 0.15, d: 0.5 + o * 0.6, type: 'triangle' }); tone('ui', f * 2, t + o, { v: 0.05, d: 0.7 }); }); break;
    case 'coup': tone('ui', 92 + 30 * p, t, { v: 0.34 + 0.2 * p, d: 0.2, type: 'triangle', to: 48 }); noise('ui', t, { v: 0.12 + 0.12 * p, d: 0.07, f: 700 }); [0, 4, 7].forEach((n, i) => tone('ui', 392 * 2 ** ((n + Math.round(p * 4) * 3) / 12), t + i * 0.012, { v: 0.07 + 0.07 * p, d: 0.45 })); break;
    case 'ouvre': tone('ui', 82, t, { v: 0.5, d: 1, to: 36 }); noise('ui', t, { v: 0.4, d: 1.1, f: 700, q: 0.5, to: 9000 }); noise('ui', t + 0.1, { v: 0.12, d: 1.8, f: 7000, q: 0.8, to: 3000 }); [392, 494, 587, 784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => { tone('ui', f, t + i * 0.035, { v: 0.15, d: 1.5 - i * 0.07, type: 'triangle' }); tone('ui', f * 2, t + i * 0.035, { v: 0.04, d: 0.8 }); }); break;
    case 'reine': tone('ui', 65, t, { v: 0.5, d: 1.5, to: 41 }); noise('ui', t, { v: 0.3, d: 1.2, f: 1500, q: 0.6, to: 8500 }); for (const f of [262, 330, 392, 523, 659, 784]) { tone('ui', f, t, { v: 0.12, d: 3, a: 0.12, type: 'triangle' }); tone('ui', f * 1.004, t, { v: 0.07, d: 3, a: 0.2 }); } [1047, 1319, 1568, 2093, 2637, 3136, 4186].forEach((f, i) => { tone('ui', f, t + 0.1 + i * 0.085, { v: 0.12, d: 1.1 }); tone('ui', f * 2.76, t + 0.1 + i * 0.085, { v: 0.018, d: 0.35 }); }); break;
    case 'sacre': for (const [m, v2, d] of [[1, 0.2, 1.8], [2, 0.09, 1.2], [2.76, 0.06, 0.8], [5.4, 0.025, 0.4]]) tone('ui', 1047 * m, t, { v: v2, d }); [1568, 2093, 2637].forEach((f, i) => tone('ui', f, t + 0.08 + i * 0.07, { v: 0.08, d: 1 })); break;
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
function stopSong(c: AudioContext, slow = 0.25) { if (!out) return; const o = out; out = null; o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0, c.currentTime, slow); setTimeout(() => o.disconnect(), slow * 8000); }
// Musique des parties : deux morceaux par ambiance (terrains habituels, Dunes d'Arabie) qui alternent, d'une partie à l'autre puis à la fin de chacun, toujours en fondu. Un seul reste en mémoire,
// et tant qu'il n'est pas arrivé, celui du menu continue.
declare const __JEU__: string[];
interface Tune { k: number; out: GainNode; src: AudioBufferSourceNode; end: number }
const CROSS = 3, AIRS = { jeu: [0, 1], desert: [2, 3] }, turn = { jeu: Math.floor(Math.random() * 2), desert: 0 }; let tune: Tune | null = null, ready: { k: number; buf: AudioBuffer } | null = null, busy = false, wait = 0;
async function fetchTune(k: number) {
  if (busy || Date.now() < wait) return; busy = true;
  try { const r = await fetch(__JEU__[k]); if (!r.ok) throw new Error(); const buf = await ctx!.decodeAudioData(await r.arrayBuffer()); if (enJeu(track)) ready = { k, buf }; } catch { wait = Date.now() + 20e3; } finally { busy = false; }
}
const enJeu = (t: Theme): t is 'jeu' | 'desert' => t === 'jeu' || t === 'desert';
function playTune(c: AudioContext, q: 'jeu' | 'desert') {
  // `autre` : le morceau en cours vient d'une autre ambiance ; on glisse vers le nouveau dès qu'il est prêt.
  const t = c.currentTime, k = AIRS[q][turn[q] % 2], autre = !!tune && !AIRS[q].includes(tune.k); if (tune && !autre && t < tune.end - 20) return;
  if (ready?.k !== k) { void fetchTune(k); if (!tune || t > tune.end) { tune = null; playSong(c); } return; }
  if (tune && !autre && t < tune.end - CROSS) return; const air = ready!.buf, soft = tune || out ? CROSS : 1.2; if (autre) stopTune(c, CROSS); const g = c.createGain(), s = c.createBufferSource(), d = air.duration; stopSong(c, 0.8); s.buffer = air; ready = null; turn[q]++;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(LEVEL, t + soft); g.gain.setValueAtTime(LEVEL, t + d - CROSS); g.gain.linearRampToValueAtTime(0, t + d); s.connect(g).connect(bus.music); s.onended = () => g.disconnect(); s.start(t); tune = { k, out: g, src: s, end: t + d };
}
function stopTune(c: AudioContext, slow = 1.6) { ready = null; if (!tune) return; const { out: g, src } = tune, t = c.currentTime; tune = null; const v = g.gain.value; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(v, t); g.gain.linearRampToValueAtTime(0, t + slow); src.stop(t + slow + 0.1); }
type Theme = 'base' | 'noel' | 'jeu' | 'desert';
let next = 0, step = 0, track: Theme = 'base';
export const playing = () => ({ track, song: !!song, on: !!out, tune: tune ? tune.k : -1 });
/** `air` : lequel des deux morceaux du désert ouvre la rencontre. */
export function setTrack(t: Theme, air = 0) { if (t !== track) { track = t; step = 0; if (t === 'desert') turn.desert = Math.max(0, air); } }
// Thème de Noël original : mélodie de célesta en fa, grelots et basse. [degré MIDI, doubles croches] sur huit mesures.
const XM: [number, number][] = [[77, 4], [81, 2], [84, 2], [82, 4], [81, 4], [79, 4], [82, 2], [86, 2], [84, 8], [81, 4], [84, 2], [89, 2], [88, 4], [86, 4], [84, 6], [82, 2], [81, 8], [82, 4], [86, 2], [89, 2], [86, 4], [82, 4], [81, 4], [84, 2], [89, 2], [84, 8], [79, 4], [81, 2], [82, 2], [84, 4], [76, 4], [77, 12], [0, 4]], XT = new Map<number, number>(); { let at = 0; for (const [n, d] of XM) { if (n) XT.set(at, n); at += d; } }
const XC = [[53, 60, 65, 69], [55, 58, 62, 67], [50, 57, 62, 65], [48, 60, 64, 67], [58, 62, 65, 70], [53, 60, 65, 69], [48, 58, 64, 67], [53, 60, 65, 69]];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
setInterval(() => {
  if (!ctx || ctx.state !== 'running' || prefs.music <= 0.01) { if (ctx) next = ctx.currentTime + 0.2; return; }
  if (enJeu(track)) { playTune(ctx, track); next = ctx.currentTime + 0.6; return; } stopTune(ctx);
  if (track === 'base') { playSong(ctx); next = ctx.currentTime + 0.6; return; } stopSong(ctx);
  while (next < ctx.currentTime + 0.4) {
    const s = step % 16, c = XC[Math.floor(step / 16) % 8], t = next, n = XT.get(step % 128), rest = Math.floor(step / 128) % 3 === 2; if (s % 8 === 0) tone('music', hz(c[0] - (s ? 5 : 12)), t, { v: 0.3, d: 0.6, type: 'triangle' }); if (s % 8 === 4) for (const q of c.slice(1)) tone('music', hz(q), t, { v: 0.07, d: 0.35, type: 'triangle' }); if (s % 4 === 0) { noise('music', t, { v: 0.09, d: 0.09, f: 8200, q: 3 }); noise('music', t + 0.15, { v: 0.04, d: 0.06, f: 9000, q: 3 }); } if (n && !rest) { tone('music', hz(n), t, { v: 0.19, d: 0.8 }); tone('music', hz(n) * 2, t, { v: 0.07, d: 0.5 }); tone('music', hz(n) * 4.02, t, { v: 0.03, d: 0.18 }); } if (rest && s % 2 === 0) tone('music', hz(c[1 + ((s / 2) % 3)] + 12), t, { v: 0.09, d: 0.4 }); next += 0.142; step++;
  }
}, 120);
// Retour haptique. iOS n'offre pas l'API Vibration : on déclenche l'interrupteur natif, qui vibre légèrement sur les versions récentes.
let sw: HTMLLabelElement | null = null;
export function buzz(ms = 10) { if (!prefs.haptic) return; if (navigator.vibrate) { navigator.vibrate(ms); return; } if (!sw) { sw = document.createElement('label'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; sw.setAttribute('aria-hidden', 'true'); sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(sw); } sw.click(); }

/**
 * Une signature sonore par balle, jouée juste après le « ploc » du trou. Chaque note : timbre (s sinus, t triangle, q carré, w scie, n souffle, b cloche, p corde pincée), fréquence, fréquence d'arrivée, départ et durée en centièmes de seconde, volume en centièmes.
 */
const FIN: Record<string, string> = {
  // Communes : une note claire
  atlas: 's988,0,0,30,16 s1319,0,8,32,12', marine: 'n900,2600,0,30,20 s660,880,4,20,12 n2200,600,22,30,12', cerise: 't1047,0,0,7,18 t1319,0,6,7,18 t1568,0,12,14,18', citron: 't1760,2200,0,8,16 t2349,0,8,20,12', coquille: 's1175,0,0,30,12 s1397,0,9,30,12 s1760,0,18,40,11', noisette: 's523,0,0,45,14 s659,0,6,45,12 s784,0,12,45,11',
  // Rares
  boussole: 't880,0,0,8,16 t1760,0,10,8,12 s1319,0,20,45,14', sillage: 'n5200,900,0,14,34 w1800,220,0,12,10 n3800,700,10,18,20', brume: 's587,0,0,60,14 s880,0,14,55,12 s1109,0,28,45,10', quartz: 's2093,0,0,25,12 s2637,0,5,25,11 s3136,0,10,35,10 n6500,0,0,12,10', comete: 'w150,70,0,34,22 n700,260,0,34,26 n3600,900,4,8,22', flocon: 's2349,0,0,30,10 s1976,0,8,30,10 s2794,0,16,45,9',
  vinyle: 'n1800,300,0,10,28 n400,2400,10,10,26 q110,0,22,10,12 q165,0,33,18,11', origami: 'n4200,1500,0,6,28 n5200,2200,9,5,24 n3600,6000,17,12,18 t1175,0,20,30,13', fougere: 't587,0,0,40,16 s880,0,5,40,12 s1175,0,12,50,10 n5200,0,0,20,6', pixel: 'q523,0,0,6,11 q659,0,6,6,11 q784,0,12,6,11 q1047,0,18,16,11',
  // Épiques
  lagon: 'n6200,3400,0,50,22 n7000,0,6,30,14 s330,392,10,20,14 s392,311,30,26,12', braise: 't90,34,0,50,48 n420,120,0,55,34 n1800,500,12,30,14', givre: 'n900,3600,0,30,22 n900,3600,28,30,18 s1568,0,10,50,11 s2093,0,20,50,10', orage: 's330,660,0,55,16 s495,990,8,55,12 s1760,0,30,40,9', rouage: 's420,300,0,60,18 s432,290,0,60,16 s640,380,16,50,12 n700,300,0,60,12', kintsugi: 't1568,0,0,12,14 t2093,0,8,14,14 t2637,0,16,40,13 n5200,0,0,10,14',
  circuit: 'q1760,0,0,4,9 q2349,0,5,4,9 q1319,0,10,4,9 q2637,0,15,5,9 w220,880,0,34,8', meduse: 's220,440,0,60,20 s660,990,8,16,12 s880,1320,20,16,11 s1100,1650,32,20,10', lotus: 's392,0,0,75,14 s587,0,10,70,12 s784,0,20,65,11 s1175,0,32,55,9', illusion: 's880,220,0,60,14 s220,880,0,60,14 s886,226,0,60,8', encre: 'n300,1100,0,26,34 s180,90,0,22,28 n1300,400,16,24,18',
  // Légendaires
  couronne: 't523,0,0,16,22 t659,0,12,16,22 t784,0,24,16,22 t1047,0,36,65,22 w523,0,36,60,6 w784,0,36,60,5', aurore: 's196,0,0,95,20 s233,0,10,90,15 s932,466,14,70,11 s1397,0,34,60,9 n400,1600,0,36,14', titan: 't65,40,0,80,55 q98,0,3,16,14 n240,90,0,70,36 t131,0,28,50,22 w196,0,28,46,7', eclipse: 's1047,0,0,30,12 s1319,0,10,30,12 s1568,0,20,30,12 s1976,0,30,30,12 s2349,0,40,60,12 s262,0,0,95,10',
  horloge: 't2200,0,0,3,24 t1700,0,12,3,24 t2200,0,24,3,24 t1700,0,36,3,24 s523,0,48,65,20 s1047,0,48,60,10 s1571,0,48,45,6', vitrail: 'n6200,2600,0,18,34 s2093,0,2,30,11 s1568,0,8,30,11 s2637,0,14,35,10 s3136,0,22,45,9 n7200,3600,14,30,14', opale: 's1319,0,0,60,11 s1661,0,8,60,11 s1976,0,16,60,11 s2489,0,24,65,10 s3322,0,34,60,7', boreale: 's330,415,0,100,14 s494,622,6,95,12 s988,740,16,80,9 n2400,5200,0,90,8',
  // Mythiques
  trounoir: 's400,38,0,85,30 n2600,120,0,85,26 w120,30,0,80,12 s48,30,92,40,60 n260,900,92,34,26', foudre: 'n6400,500,0,22,60 w1400,60,0,16,20 t70,34,4,110,55 n260,100,14,100,34 t784,0,38,14,14 t1175,0,50,60,14', totale: 's110,0,0,130,28 s165,0,8,120,18 s880,220,0,55,12 s659,0,58,65,13 s988,0,62,65,11 n300,1800,0,60,16',
  dragon: 'w95,170,0,40,24 w170,62,36,80,24 n420,1500,0,50,32 n1400,300,40,75,30 s587,880,50,60,10', polaire: 's523,0,0,120,14 s784,0,8,112,13 s1047,0,16,105,12 s1568,0,26,95,11 s2093,0,38,85,10 s3136,0,50,70,7', infini: 's440,880,0,36,15 s880,440,34,36,15 s440,880,68,36,13 s660,0,0,125,11 s1320,0,70,60,9',
  // Ancestrales
  neant: 's900,36,0,62,30 n4200,140,0,62,36 w220,40,0,60,12 t44,28,62,85,64 n180,70,62,80,42 s233,0,66,80,15 s349,0,72,72,11', funeste: 's98,87,0,145,30 s147,131,6,135,18 n380,180,0,140,26 s622,587,24,110,11 s740,698,46,95,10 s1245,1175,66,75,6', glacier: 'n5200,2600,0,40,16 s1568,2637,0,48,12 s2093,3136,8,40,10 n6800,1400,76,30,62 t120,46,76,55,40 s3136,0,78,55,10 s2349,0,86,55,9 s3729,0,94,50,7',
  blizzard: 'n700,2400,0,75,34 n2600,600,60,85,28 s294,440,14,45,20 s440,415,56,70,20 s882,832,56,62,7', lave: 't62,28,0,120,66 n260,70,0,125,48 n1500,300,4,40,34 w82,41,0,90,16 n2600,500,34,60,16 t98,40,40,70,34', phenix: 'n500,3200,0,60,34 n1900,500,46,90,24 s784,1175,14,40,16 s1175,1760,42,50,16 s1760,1568,86,60,12 t392,0,14,120,12 t587,0,42,95,11',
  // Collections de la 3.3 : les frappes, cloches et envols tombent sur les images de la finition
  ruche: 'w207,196,0,46,7 w233,247,4,44,6 w185,220,30,40,6 n420,900,0,14,16 p659,0,6,16,20 p831,0,13,16,20 p988,0,20,16,20 p1319,0,28,40,20 b1976,0,36,45,6',
  carillon: 'b1047,0,5,60,22 b1319,0,26,65,22 b1568,0,46,80,24 s523,0,46,70,10 n7000,0,5,3,8',
  koi: 'n1400,500,0,22,26 s392,880,4,14,16 p587,0,10,40,22 p659,0,19,40,20 p880,0,28,45,20 p1175,0,40,55,18 n900,300,46,30,12 s700,1300,50,10,10',
  monarque: 'n900,2400,0,9,24 n900,2400,14,9,20 n900,2600,28,9,16 s784,1568,2,34,12 b1175,0,16,45,11 b1480,0,28,45,11 b1760,0,40,60,11 p587,0,16,40,12',
  magnetite: 's70,210,0,34,30 w140,420,0,34,6 n300,2600,0,33,14 b1864,0,34,40,14 b2489,0,37,34,11 p988,0,34,20,18 n3400,0,34,4,26 n4200,0,42,3,18 n3000,0,49,3,14 s110,55,34,40,30',
  mycelium: 's262,392,0,10,18 s330,494,9,10,18 s392,587,18,10,18 s523,784,27,12,18 p784,0,36,40,16 p988,0,45,50,15 b1568,0,55,50,6 n500,260,0,50,12',
  genese: 's262,523,0,60,14 s523,262,0,60,10 p523,0,6,24,14 p784,0,15,24,14 p659,0,24,24,14 p988,0,33,24,14 p1047,0,42,30,14 p1319,0,51,60,16 b2093,0,60,60,8 s131,0,0,110,16',
  cartographe: 'n4600,1800,0,9,20 n3800,1500,8,9,18 n5000,2000,16,9,16 t1400,0,24,2,20 t1500,0,29,2,20 t1600,0,34,2,20 t1700,0,39,2,20 p440,0,46,60,18 p554,0,48,60,16 p659,0,50,65,16 b1319,0,56,60,12 s110,0,46,50,18',
  miroir: 'b2349,0,0,50,12 b2794,0,8,50,11 b3520,0,16,50,9 s1175,1760,18,50,9 n7400,2400,72,30,34 b4186,0,73,24,10 b3136,0,77,30,10 b2637,0,82,34,9 b1976,0,88,30,9 s90,45,72,30,26',
  recif: 'n600,260,0,70,24 s330,660,8,9,14 s440,880,16,9,13 s554,1108,25,9,13 s392,784,34,9,12 s659,1318,42,9,12 p523,0,48,60,16 p784,0,54,60,15 p1047,0,60,60,14 n1800,500,55,50,12',
  songe: 's392,0,0,110,11 s494,0,6,104,10 s587,0,12,98,10 s740,0,18,92,9 b1175,0,28,60,9 b1480,0,40,60,9 b1760,0,52,60,9 b2349,0,64,60,8 n1200,3600,0,80,5',
  marionnette: 'n2600,900,12,20,16 t523,0,14,3,24 t494,0,19,3,22 t523,0,24,3,24 p659,0,34,12,20 p523,0,43,12,18 p587,0,52,12,20 p784,0,61,14,22 p1047,0,72,45,22 b2093,0,72,45,7 s131,0,72,40,18',
  arbre: 's65,98,0,60,40 n220,700,0,50,22 t98,147,4,56,16 p392,0,24,60,16 p494,0,32,60,16 p587,0,40,60,16 p784,0,48,70,18 p988,0,57,75,16 b1568,0,66,70,9 b1976,0,76,60,8 n5200,3000,56,70,8 s196,0,50,85,16',
  leviathan: 's55,38,0,60,46 n200,1700,0,24,42 n1600,240,20,90,34 w82,147,16,34,16 w147,73,50,60,16 s165,294,16,34,16 s294,146,50,60,14 n4200,900,62,40,18 b880,0,56,60,8',
  sphinx: 'n1400,3800,0,60,16 s147,0,0,130,24 s220,0,6,120,16 b294,0,8,90,16 p587,0,22,40,16 p622,0,32,40,16 p740,0,42,40,16 p880,0,52,50,16 p1175,0,64,70,16 b1760,0,66,70,9',
  forge: 'b740,0,36,40,24 n3200,900,36,8,34 s82,44,36,28,46 b831,0,69,44,26 n3200,900,69,8,36 s78,42,69,30,50 b988,0,102,46,32 n3600,800,102,12,44 s70,36,102,42,62 b1480,0,103,40,14 n260,90,0,140,16',
  architecte: 't196,0,4,5,26 t247,0,11,5,26 t294,0,19,5,26 t370,0,26,5,26 t440,0,34,5,26 t554,0,41,5,26 t659,0,49,6,26 t880,0,56,8,26 b880,0,58,80,14 b1319,0,60,75,12 b1661,0,62,75,11 s110,0,56,85,28 q220,440,0,56,3',
  roi: 'n900,0,4,3,34 t330,0,4,5,28 n900,0,14,3,34 t392,0,14,5,28 n900,0,24,3,34 t494,0,24,5,28 s65,40,30,50,50 w262,0,54,60,8 w330,0,54,60,7 w392,0,54,60,7 p523,0,54,60,18 p659,0,56,60,16 p784,0,58,60,16 b1047,0,62,75,14 b2093,0,66,60,7',
  reine: 'n900,0,2,3,34 t330,0,2,5,30 s55,38,12,60,50 n700,5200,12,40,20 p523,0,14,30,14 p659,0,19,30,14 p784,0,24,30,14 p1047,0,29,34,15 p1319,0,34,40,14 w262,0,30,95,9 w392,0,30,95,8 w523,0,30,95,7 w659,0,30,95,6 b1568,0,50,60,10 b2093,0,66,70,12 b2637,0,82,60,7 p2093,0,104,20,6 p2637,0,110,20,6 p3136,0,116,24,5 p4186,0,122,26,4',
  // Football, cultures et collections de la 5.25
  buteur: 'n1200,300,0,14,40 t110,60,0,14,34 n2600,3400,14,70,14 n1500,2100,18,80,14 t784,0,20,8,14 t784,0,30,8,14 t1047,0,40,40,16',
  onze: 't523,0,0,14,18 t523,0,16,8,16 t659,0,26,14,18 t784,0,42,60,20 w392,0,42,70,6 b1568,0,60,70,10 b2093,0,80,60,8 n4200,2600,42,90,8',
  fennec: 'n900,2200,0,18,18 n1800,900,22,14,16 p587,0,10,22,16 p622,0,22,22,16 p740,0,34,30,16 p880,0,48,40,15 s1175,1480,60,24,8',
  zellige: 'p988,0,0,14,14 p1175,0,9,14,14 p1319,0,18,14,14 p1568,0,27,14,14 p1760,0,36,14,14 p1976,0,45,14,14 b1319,0,58,80,14 n5200,2600,56,40,12',
  sables: 'n1300,3000,0,60,18 n2600,900,40,90,14 p440,0,14,50,14 p466,0,30,50,13 p554,0,46,60,14 s220,0,10,120,12 b1109,0,70,60,8',
  donut: 'w392,196,0,12,8 t659,0,10,8,18 t784,0,19,8,18 t988,0,28,8,18 t1319,0,37,24,18 n3000,900,37,10,22',
  comores: 'n420,1500,0,60,20 t62,44,28,80,30 n240,90,28,60,24 p659,0,60,50,15 p784,0,72,50,15 p988,0,84,60,15 b1319,0,100,70,9 b1568,0,108,70,9 b1976,0,116,70,8 b2637,0,124,60,7 n1600,500,110,70,10',
  monarch: 'n1100,2800,0,10,22 n1100,3000,16,10,18 s587,1175,4,40,12 p784,0,20,45,14 p988,0,36,45,13 b1319,0,54,60,9 b1976,0,72,60,7',
  ariane: 's440,880,0,70,14 p659,0,10,20,14 p740,0,24,20,14 p880,0,38,20,14 p988,0,52,20,14 p1319,0,66,60,16 b2637,0,96,50,10',
  porcelaine: 'b2637,0,0,18,12 b3136,0,9,16,11 b2349,0,18,18,11 b2794,0,27,16,10 b3520,0,36,18,10 s784,1175,40,60,12 b1568,0,66,90,16 w196,0,66,50,5',
  grues: 'n4600,2000,0,7,24 n5200,2400,12,6,22 n3800,1700,24,7,20 p587,0,30,40,15 p784,0,44,40,15 p880,0,58,50,15 n800,2000,40,16,14 n800,2200,62,16,12 n800,2400,84,16,10',
  mirage: 's880,1760,0,50,11 s886,1772,8,50,10 s1109,2217,16,50,10 s1319,2637,24,60,9 b2093,0,50,50,9 s2637,660,70,50,8 n6000,1800,70,40,10',
  bulle: 's330,784,0,12,18 s440,988,16,11,17 s554,1319,32,10,16 s262,659,48,22,18 s659,0,60,110,9 s831,0,68,110,8 s988,0,76,110,8 n6800,0,150,2,20 s1760,2637,150,8,12',
  koiceleste: 'n1200,450,0,26,24 s294,587,0,60,12 p587,0,12,60,15 p880,0,30,60,14 p784,0,50,60,14 p1175,0,72,80,15 n700,1300,60,40,12 b1760,0,100,80,8 b2349,0,118,70,6',
  marees: 'n260,1300,0,70,34 n1500,300,60,110,28 s98,65,0,110,26 w147,0,50,90,7 s587,0,56,110,12 s880,0,70,100,11 b1175,0,92,90,10',
  astrale: 't2200,0,0,3,22 t1700,0,14,3,22 t2200,0,28,3,22 t1700,0,42,3,22 t2200,0,56,3,22 t1700,0,70,3,22 s262,523,0,110,12 b1047,0,120,80,20 b1568,0,122,80,14 w131,0,120,60,8 n3000,7000,118,50,14',
  aurora: 's294,392,0,150,14 s440,587,14,150,12 s659,880,34,140,10 s988,1319,60,120,8 n2200,5600,0,150,7 b1760,0,90,80,7 b2637,0,116,70,6',
  ames: 'n600,1500,0,34,18 b784,0,14,90,12 b988,0,40,90,11 b1175,0,66,90,11 b1568,0,94,90,9 s392,0,10,170,11 s587,0,30,150,9 n900,1700,70,60,8',
  jardin: 't131,196,0,30,18 n500,1500,0,60,12 p523,0,20,50,15 p659,0,38,50,15 p784,0,56,50,15 p988,0,74,60,15 p1319,0,94,80,16 b1568,0,116,90,8 b2349,0,136,80,7 n4800,2600,110,90,7 s262,0,60,150,12',
  epure: 'n4200,0,0,3,24 n4200,0,18,3,24 n4200,0,36,3,24 q440,0,4,6,7 q660,0,22,6,7 q880,0,40,6,7 t220,0,60,30,26 t330,0,72,30,24 t440,0,84,30,22 s110,0,60,120,26 b880,0,108,110,15 b1319,0,114,110,13 b1760,0,120,110,11',
  ombres: 'n2400,900,8,44,16 t98,0,0,16,32 t98,0,20,16,32 t98,0,40,30,34 w220,0,60,80,9 w262,0,60,80,8 w330,0,60,80,8 p880,0,74,40,16 p1047,0,90,40,16 p831,0,106,90,17 n3600,5200,110,80,8',
  rosace: 'b523,0,0,150,16 b784,0,20,140,14 b988,0,40,130,13 b1175,0,60,130,12 b1568,0,80,120,11 b2093,0,100,120,9 s262,0,30,190,14 s392,0,60,170,11 n6200,3000,96,60,12 b2637,0,130,90,7',
  singularite: 's140,32,0,170,40 n900,70,0,165,30 w70,36,20,140,14 s880,55,60,110,10 n200,60,168,8,30 s60,30,176,70,60 n5200,300,176,60,34 b2637,0,178,60,10 b3951,0,184,50,7',
  mondes: 'n3800,1500,0,14,22 n3400,1300,14,12,20 n4200,1700,28,14,18 t147,0,30,40,24 p440,0,46,60,16 p554,0,62,60,16 p659,0,78,70,16 w220,0,96,100,8 w277,0,96,100,7 w330,0,96,100,7 b1319,0,140,95,15 b1760,0,144,90,12 b2637,0,150,80,8',
  // Noël
  // Saisons
  s1a: 'n3200,7800,0,16,16 b1568,0,6,40,14 b2093,0,16,40,13 b2637,0,26,60,12 s4186,0,34,50,5',
  s1b: 's500,1900,0,26,10 n1400,240,28,34,34 t70,40,28,30,34 s700,2300,34,22,8 n1900,320,58,34,28 t82,46,58,30,28 b1568,0,62,50,10 n2600,500,84,40,24 b2093,0,88,60,10 n5200,3000,96,60,12',
  s2a: 'n2400,900,0,10,30 t659,0,4,10,18 t784,0,14,10,18 t988,0,24,10,18 t1319,0,34,30,18 n4600,6400,34,24,12',
  s2b: 'p440,0,0,16,18 p523,0,12,16,18 p659,0,24,16,18 p622,0,36,16,18 p659,0,48,40,20 w220,0,48,70,8 t110,0,48,50,26 b1760,0,64,70,9 n4200,6000,70,50,9',
  s3a: 'n700,2600,0,46,22 s587,880,4,30,13 s880,1175,30,34,13 p1175,0,58,34,14 n2600,900,52,40,10',
  s3b: 'n260,1700,0,60,34 n1700,300,52,64,28 s196,587,0,60,14 s294,880,18,60,11 t65,44,48,60,30 b1175,0,96,80,9',
  s4a: 'p784,0,0,16,16 p988,0,10,16,16 p1175,0,20,16,16 p1568,0,30,40,17 s2349,2637,44,14,7 s2637,2349,56,14,7',
  s4b: 's277,0,0,70,14 s415,0,14,70,12 s554,0,28,80,12 b1109,0,46,90,11 b1397,0,62,90,10 b1661,0,78,90,9 b2217,0,94,90,7 n4200,6200,60,80,6',
  xneige: 'n900,420,0,20,34 s1568,0,8,30,9', xnoel: 's1319,0,0,45,14 s2637,0,0,30,7 s1760,0,14,50,12', xepices: 'n2600,900,0,8,30 t784,0,8,10,16 t988,0,18,24,16', xrenne: 's2093,0,0,14,10 s2093,0,14,14,10 s2093,0,28,14,10 s2489,0,42,34,10', xpere: 't523,0,0,12,18 t523,0,14,12,18 t659,0,28,12,18 t784,0,42,44,18', xetoile: 's1047,0,0,50,13 s1568,0,10,50,12 s2093,0,20,60,11 s3136,0,30,60,7', xcadeau: 'n500,3000,0,22,26 t784,0,20,9,18 t1047,0,30,9,18 t1319,0,40,44,18',
};
export const hasSound = (id: string) => id in FIN;
const WAVE: Record<string, OscillatorType> = { s: 'sine', t: 'triangle', q: 'square', w: 'sawtooth' };
/** Réglage de volume par balle, mesuré : à rareté égale toutes s'entendent aussi bien, et plus c'est rare, plus c'est ample. */
const MIX: Record<string, number> = { atlas: 1.04, marine: 1.89, cerise: 1.48, citron: 1.94, coquille: 0.97, boussole: 1.36, noisette: 0.79, sillage: 2.2, brume: 0.94, quartz: 1.39, comete: 2.07, flocon: 1.41, vinyle: 2.2, origami: 2.08, fougere: 1.11, pixel: 1.88, lagon: 1.7, givre: 1.59, braise: 1.45, orage: 1.24, rouage: 1.05, kintsugi: 2.01, circuit: 2.2, meduse: 1.28, lotus: 1.0, illusion: 1.2, encre: 2.11, couronne: 1.41, aurore: 1.06, eclipse: 1.28, titan: 1.19, horloge: 1.16, vitrail: 1.35, opale: 1.18, trounoir: 1.01, boreale: 1.11, foudre: 1.07, totale: 1.06, polaire: 1.02, dragon: 1.78, infini: 1.38, neant: 1.04, funeste: 1.12, glacier: 1.45, blizzard: 1.47, lave: 1.09, phenix: 1.42, ruche: 1.26, carillon: 0.75, koi: 1.07, monarque: 1.25, mycelium: 1.55, magnetite: 1.33, genese: 1.21, cartographe: 1.26, recif: 1.61, miroir: 1.32, songe: 1.15, marionnette: 1.5, leviathan: 1.33, arbre: 1.22, sphinx: 0.94, forge: 0.87, roi: 1.14, reine: 1.06, xneige: 1.95, architecte: 1.21, xnoel: 1.03, xepices: 1.45, xrenne: 1.79, xpere: 1.58, xetoile: 1.21, xcadeau: 1.95 };
/** Les finitions des anciennes balles ont été rallongées en 5.25 : leurs notes s'étirent d'autant pour tomber sur les images. */
const ETIRE = [1.67, 1.4, 1.26, 1.39, 1.48, 1.6, 1.6], RECENT = new Set('buteur onze fennec zellige sables donut comores monarch ariane porcelaine grues mirage bulle koiceleste marees astrale aurora ames jardin epure ombres rosace singularite mondes'.split(' '));
/** Ampleur par rareté : écho (part et retour) et coup grave sous l'entrée dans le trou. */
const ROOM = [[0, 0, 0], [0.05, 0.1, 0], [0.12, 0.18, 0], [0.18, 0.24, 0.3], [0.24, 0.3, 0.4], [0.3, 0.36, 0.5], [0.34, 0.4, 0.55]];
let echo: { in: GainNode; back: GainNode } | null = null;
export function finishSound(id: string, far = 1) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + 0.09, B = BALL.get(id), R = B?.rar ?? 0, K = RECENT.has(id) || B?.skin ? 1 : ETIRE[R], [wet, back, sub] = ROOM[R], out = ctx.createGain(); out.gain.value = far * (MIX[id] ?? 1); out.connect(bus.ball);
  if (wet) { // un seul écho pour tout le jeu : il s'éteint tout seul
    if (!echo) { const a = ctx.createGain(), d = ctx.createDelay(0.5), f = ctx.createBiquadFilter(), k = ctx.createGain(); d.delayTime.value = 0.17; f.type = 'lowpass'; f.frequency.value = 2600; a.connect(d).connect(f).connect(bus.ball); f.connect(k).connect(d); echo = { in: a, back: k }; }
    echo.back.gain.value = back; const w = ctx.createGain(); w.gain.value = wet; out.connect(w).connect(echo.in);
  }
  if (sub) tone('ball', 105, t - 0.05, { v: sub, d: 0.24 + 0.06 * R, to: 38, out });
  for (const q of (FIN[id] ?? FIN.atlas).split(' ')) {
    const [f, to, a, d, v] = q.slice(1).split(',').map(Number), s = t + (a * K) / 100, L = (d > 12 ? d * Math.sqrt(K) : d) / 100, V = v / 100;
    if (q[0] === 'n') noise('ball', s, { v: V, d: L, to: to || undefined, f, q: 0.9, out });
    else if (q[0] === 'b') for (const [m, k, l] of [[1, 1, 1], [2, 0.5, 0.75], [2.76, 0.32, 0.5], [5.4, 0.14, 0.25]]) tone('ball', f * m, s, { v: V * k, d: L * l, out });
    else if (q[0] === 'p') { tone('ball', f, s, { v: V, d: L, type: 'triangle', out }); tone('ball', f * 2, s, { v: V * 0.35, d: L * 0.5, out }); noise('ball', s, { v: V * 0.35, d: 0.012, f: Math.min(9000, f * 5), out }); }
    else { tone('ball', f, s, { v: V, d: L, to: to || undefined, type: WAVE[q[0]], a: d > 40 ? 0.02 : 0.003, out }); if (!to && d >= 20 && f > 180 && q[0] !== 'w') tone('ball', f * 2, s, { v: V * 0.16, d: L * 0.55, out }); } // une octave discrète : la note brille
  }
  setTimeout(() => out.disconnect(), 5000);
}
