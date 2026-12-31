import './nouvelles.ts';
import { BALL } from '../shared/data.ts';
import { ready, drawBall } from './balls.ts';
import { drawFinish, lasts } from './finish.ts';
import { bounceLasts, drawBounce } from './rebonds.ts';
import { drawTrail, newPath, feed } from './trails.ts';
import { SCENES, own, treasure, vortex } from './scenes.ts';
const W = window as any;
W.go = async (ids: string[], kind: string) => {
  await ready; await new Promise((r) => setTimeout(r, 600)); const c = document.querySelector('canvas')!, g = c.getContext('2d')!, N = kind === 'scene' ? 4 : 10, w = 150, h = kind === 'scene' ? 270 : 150; c.width = N * w; c.height = ids.length * h; const errs: string[] = [];
  ids.forEach((id, j) => { const b = BALL.get(id)!; for (let i = 0; i < N; i++) { g.save(); g.beginPath(); g.rect(i * w, j * h, w - 2, h - 2); g.clip(); g.translate(i * w, j * h); g.fillStyle = kind === 'scene' ? '#0a0a1c' : (i + j) & 1 ? '#6fbd45' : '#76c44a'; g.fillRect(0, 0, w, h); g.save();
    try {
      if (kind === 'scene') { const k = [0.25, 0.5, 0.75, 1][i], q = { g, w, h, cx: w / 2, cy: h * 0.42, s: 26, k, t: 1 + k * 1.6, v: 1 }; if (SCENES[id]) SCENES[id](q as any); else { (b.rar === 3 ? treasure : vortex)(q as any); g.restore(); g.save(); own(b)(q as any); } g.restore(); g.save(); drawBall(g, b, w / 2, h * 0.42, 26, 0, -1); }
      else if (i < 6) { const u = [0.1, 0.25, 0.42, 0.6, 0.76, 0.9][i], r = 12; g.fillStyle = '#1c2330'; g.beginPath(); g.arc(75, 105, r, 0, 7); g.fill(); drawFinish(g, b, 75, 105, r, u * lasts(b), 123, 105 / r); }
      else if (i < 8) { const u = [0.25, 0.55][i - 6]; g.fillStyle = '#c98b4e'; g.fillRect(0, 112, w, 38); drawBounce(g, b, 75, 105, 14, u * bounceLasts(b), 77, 1); }
      else if (i === 8) { const p = newPath(); let t = 0; for (let k = 0; k < 60; k++) { t = k / 60; feed(p, 10 + k * 1.95, 95 - 35 * Math.sin(k / 22), 520, t); } drawTrail(g, b, p, 9, t); g.globalAlpha = 1; drawBall(g, b, 10 + 59 * 1.95, 95 - 35 * Math.sin(59 / 22), 9, 0, -1); }
      else drawBall(g, b, 75, 75, 34, 0, 2.3);
    } catch (e) { errs.push(id + ' ' + kind + ' ' + i + ' ' + (e as Error).message); }
    g.restore(); g.restore(); } g.fillStyle = '#000'; g.font = 'bold 12px sans-serif'; g.fillStyle = kind === 'scene' ? '#fff' : '#000'; g.globalAlpha = 1; g.fillText(id, 4 , j * h + 12); });
  return errs;
};
