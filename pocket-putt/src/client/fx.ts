/** Effets plein écran : animation de victoire du gagnant et neige légère des événements. Jamais au-dessus du texte. */
import { VICTORIES } from '../shared/progress.ts';
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let run = 0;
export function stopFx() { run++; (document.querySelector('#fx') as HTMLCanvasElement).hidden = true; }
export function celebrate(id: string) {
  const v = VICTORIES[id] ?? VICTORIES.confettis, cv = document.querySelector('#fx') as HTMLCanvasElement, g = cv.getContext('2d')!, me = ++run, d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight; if (calm.matches) return;
  cv.width = w * d; cv.height = h * d; cv.hidden = false; const n = v.kind === 'gifts' ? 34 : v.kind === 'lights' ? 46 : 110, R = Math.random, t0 = performance.now();
  const q = Array.from({ length: n }, (_, i) => ({ x: v.kind === 'confetti' ? (i % 2 ? -10 : w + 10) : R() * w, y: v.kind === 'confetti' ? h * 0.62 : v.kind === 'lights' ? h * (0.1 + R() * 0.85) : -30 - R() * h * 0.7, vx: v.kind === 'confetti' ? (i % 2 ? 1 : -1) * (120 + R() * 420) : (R() - 0.5) * 50, vy: v.kind === 'confetti' ? -380 - R() * 520 : 130 + R() * 190, r: 4 + R() * 5, a: R() * 6, c: v.colors[i % v.colors.length], o: R() * 1.6 }));
  let last = t0; const k = (t: number) => {
    const s = (t - t0) / 1000, dt = Math.min(0.05, (t - last) / 1000); last = t; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); if (me !== run) return; if (s > 4) { cv.hidden = true; return; } const fade = Math.min(1, (4 - s) * 1.4);
    for (const p of q) {
      p.a += dt * 4; if (v.kind === 'confetti') p.vy += 620 * dt; p.vx *= 1 - dt * 0.7; if (v.kind !== 'lights') { p.x += (p.vx + Math.sin(p.a) * 26) * dt; p.y += p.vy * dt; } g.save(); g.translate(p.x, p.y); g.globalAlpha = fade; g.fillStyle = p.c;
      if (v.kind === 'confetti') { g.rotate(p.a); g.scale(1, Math.cos(p.a * 1.7)); g.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); }
      else if (v.kind === 'snow') { g.rotate(p.a * 0.4); g.strokeStyle = p.c; g.lineWidth = 2; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.rotate(1.047); g.beginPath(); g.moveTo(-p.r * 1.3, 0); g.lineTo(p.r * 1.3, 0); g.stroke(); } }
      else if (v.kind === 'lights') { const u = s - p.o; if (u > 0) { const z = Math.min(1, u * 4), tw = 0.6 + 0.4 * Math.sin(p.a * 2); for (const [q2, al] of [[4.5, 0.12], [2.4, 0.25], [1, 1]]) { g.globalAlpha = fade * z * al * tw; g.beginPath(); g.arc(0, 0, p.r * q2 * z, 0, 7); g.fill(); } } }
      else { g.rotate(Math.sin(p.a) * 0.3); const z = p.r * 2.1; g.fillRect(-z, -z, z * 2, z * 2); g.fillStyle = '#ffe9a8'; g.fillRect(-z * 0.2, -z, z * 0.4, z * 2); g.fillRect(-z, -z * 0.2, z * 2, z * 0.4); for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * z * 0.36, -z * 1.12, z * 0.4, z * 0.22, m * 0.5, 0, 7); g.fill(); } }
      g.restore();
    } requestAnimationFrame(k);
  }; requestAnimationFrame(k);
}
/** Quelques flocons sur le paysage du menu. S'arrête dès qu'il est masqué. */
export function snowfall(on: () => boolean) {
  const f = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), r: 1.2 + Math.random() * 2.4, s: 0.03 + Math.random() * 0.05, p: Math.random() * 6 })); let last = 0;
  const k = (t: number) => { requestAnimationFrame(k); if (t - last < 32) return; const dt = Math.min(0.1, (t - last) / 1000); last = t; const c = document.querySelector('#snow') as HTMLCanvasElement | null; if (!c || document.hidden) return; const show = on() && !calm.matches; c.hidden = !show; if (!show) return; const w = innerWidth, h = innerHeight; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d')!; g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; for (const q of f) { q.y += q.s * dt; q.x += Math.sin(t / 1400 + q.p) * 0.00025; if (q.y > 1) { q.y = -0.02; q.x = Math.random(); } g.globalAlpha = 0.75 * Math.min(1, (1 - q.y) * 3); g.beginPath(); g.arc(q.x * w, q.y * h, q.r, 0, 7); g.fill(); } }; requestAnimationFrame(k);
}
