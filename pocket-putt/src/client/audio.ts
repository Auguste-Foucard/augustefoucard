/** Tout le son est synthétisé : aucun fichier, aucune licence. */
export const prefs = Object.assign({ music: 0.35, ball: 0.9, field: 0.8, ui: 0.7, haptic: true, anywhere: true }, JSON.parse(localStorage.getItem('ppl.prefs') ?? '{}') as object);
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
let lastHit = 0;
export function sfx(k: string, p = 0.5, far = 1) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime, v = far;
  if (['wall', 'stone', 'rubber', 'mover'].includes(k)) { if (t - lastHit < 0.025) return; lastHit = t; }
  switch (k) {
    case 'shot': tone('ball', 520 + 320 * p, t, { v: 0.42 * v, d: 0.07, type: 'triangle', to: 260 }); noise('ball', t, { v: (0.18 + 0.3 * p) * v, d: 0.045, f: 2600 }); break;
    case 'aim': tone('ball', 300 + 500 * p, t, { v: 0.05, d: 0.03, type: 'triangle' }); break;
    case 'wall': tone('field', 330 + 120 * p, t, { v: (0.08 + 0.35 * p) * v, d: 0.08, type: 'triangle', to: 190 }); noise('field', t, { v: 0.16 * p * v, d: 0.03, f: 1800 }); break;
    case 'stone': tone('field', 720, t, { v: (0.06 + 0.2 * p) * v, d: 0.05, type: 'square', to: 420 }); noise('field', t, { v: 0.25 * p * v, d: 0.04, f: 3600 }); break;
    case 'rubber': tone('field', 190, t, { v: 0.4 * v, d: 0.24, to: 520 }); break;
    case 'mover': tone('field', 150, t, { v: 0.4 * v, d: 0.12, type: 'triangle', to: 90 }); break;
    case 'sand': noise('field', t, { v: 0.32 * v, d: 0.28, f: 2400, q: 0.5 }); break;
    case 'mud': noise('field', t, { v: 0.4 * v, d: 0.25, f: 420, q: 1.5, to: 160 }); break;
    case 'ice': noise('field', t, { v: 0.12 * v, d: 0.35, f: 6200, q: 4 }); break;
    case 'splash': noise('field', t, { v: 0.6 * v, d: 0.5, f: 1500, q: 0.6, to: 320 }); tone('field', 520, t + 0.08, { v: 0.2 * v, d: 0.18, to: 1100 }); tone('field', 420, t + 0.2, { v: 0.14 * v, d: 0.15, to: 900 }); break;
    case 'boost': noise('field', t, { v: 0.3 * v, d: 0.35, f: 700, q: 2, to: 3400 }); break;
    case 'jump': tone('field', 260, t, { v: 0.25 * v, d: 0.28, to: 760 }); break;
    case 'land': noise('field', t, { v: 0.3 * v, d: 0.08, f: 500 }); break;
    case 'portal': tone('field', 300, t, { v: 0.2 * v, d: 0.3, to: 1300 }); tone('field', 450, t + 0.05, { v: 0.14 * v, d: 0.3, to: 1700 }); break;
    case 'lip': tone('field', 1250, t, { v: 0.2 * v, d: 0.06, type: 'triangle' }); tone('field', 980, t + 0.05, { v: 0.16 * v, d: 0.07, type: 'triangle' }); break;
    case 'hole': [0, 0.055, 0.1].forEach((o, i) => tone('ball', 300 - i * 50, t + o, { v: 0.4 * v, d: 0.07, type: 'triangle', to: 150 })); [784, 988, 1175].forEach((f, i) => tone('ball', f, t + 0.16 + i * 0.07, { v: 0.2 * v, d: 0.35 })); break;
    case 'anchor': tone('ball', 220, t, { v: 0.4, d: 0.25, type: 'triangle', to: 70 }); break;
    case 'power': tone('ball', 520, t, { v: 0.2, d: 0.18, to: 1040 }); break;
    case 'click': tone('ui', 620, t, { v: 0.16, d: 0.05, type: 'triangle', to: 420 }); break;
    case 'open': tone('ui', 420, t, { v: 0.12, d: 0.1, to: 640 }); break;
    case 'error': tone('ui', 240, t, { v: 0.2, d: 0.14, type: 'triangle', to: 170 }); break;
    case 'say': tone('ui', 880, t, { v: 0.12, d: 0.08 }); tone('ui', 1180, t + 0.07, { v: 0.1, d: 0.1 }); break;
    case 'count': tone('ui', 440, t, { v: 0.25, d: 0.12, type: 'triangle' }); break;
    case 'go': tone('ui', 880, t, { v: 0.3, d: 0.4, type: 'triangle' }); break;
    case 'coin': [1318, 1760].forEach((f, i) => tone('ui', f, t + i * 0.06, { v: 0.13, d: 0.14 })); break;
    case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => { tone('ui', f, t + i * 0.11, { v: 0.24, d: 0.5, type: 'triangle' }); tone('ui', f / 2, t + i * 0.11, { v: 0.1, d: 0.5 }); }); break;
    case 'lose': [494, 440, 392, 330].forEach((f, i) => tone('ui', f, t + i * 0.17, { v: 0.2, d: 0.35, type: 'triangle' })); break;
    case 'chest': noise('ui', t, { v: 0.2, d: 0.4, f: 600, to: 4000 }); [659, 831, 988, 1319].forEach((f, i) => tone('ui', f, t + 0.25 + i * 0.07, { v: 0.2, d: 0.5 })); break;
    case 'level': [392, 523, 659, 784, 1047].forEach((f, i) => tone('ui', f, t + i * 0.08, { v: 0.22, d: 0.6 })); break;
  }
}
// Musique : marimba et basse, une grille de huit mesures avec de légères variations.
let next = 0, step = 0; const CH = [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [55, 59, 62, 67], [60, 64, 67, 72], [64, 67, 71, 74], [65, 69, 72, 74], [55, 62, 65, 71]], hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
setInterval(() => {
  if (!ctx || ctx.state !== 'running' || prefs.music <= 0.01) { if (ctx) next = ctx.currentTime + 0.2; return; }
  while (next < ctx.currentTime + 0.4) {
    const s = step % 16, c = CH[Math.floor(step / 16) % 8], t = next + (s % 2 ? 0.035 : 0);
    if (s === 0 || s === 10) tone('music', hz(c[0] - 12), t, { v: 0.34, d: 0.55, type: 'triangle' }); if (s === 6) tone('music', hz(c[2] - 24), t, { v: 0.25, d: 0.4, type: 'triangle' });
    if ([0, 3, 6, 8, 11, 14].includes(s) && Math.random() < 0.86) { const n = c[(s * 3 + Math.floor(step / 32)) % 4] + (Math.random() < 0.25 ? 12 : 0); tone('music', hz(n), t, { v: 0.2, d: 0.42 }); tone('music', hz(n) * 4, t, { v: 0.045, d: 0.08 }); }
    if (s % 4 === 2) noise('music', t, { v: 0.05, d: 0.05, f: 7000, type: 'highpass' }); next += 0.155; step++;
  }
}, 120);
// Retour haptique. iOS n'offre pas l'API Vibration : on déclenche l'interrupteur natif, qui vibre légèrement sur les versions récentes.
let sw: HTMLLabelElement | null = null;
export function buzz(ms = 10) { if (!prefs.haptic) return; if (navigator.vibrate) { navigator.vibrate(ms); return; } if (!sw) { sw = document.createElement('label'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; sw.setAttribute('aria-hidden', 'true'); sw.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.append(sw); } sw.click(); }
