// La chambre : décor dessiné en vectoriel, qui se dégrade avec la corruption (couleurs, motifs qui
// ouvrent les yeux, papier peint qui se décolle, fissures, coulures, fenêtre qui change de monde).
import { TAU, clamp, lerp, hex, mix, rgb, shade, ramp, smooth, rand, noise } from './util.js';
import { drawItem } from './items.js';

// Une couleur par niveau (Innocence → Irréversible).
const P = (...l) => l.map(hex);
const PAL = {
  wallTop: P('#fde3ee', '#ead7ec', '#b8bfd6', '#4c3862', '#170e21'),
  wallBot: P('#fdf0e8', '#f0e2e8', '#c8ccda', '#5a4467', '#21132c'),
  dot: P('#ffffff', '#f5e8f6', '#a9b0ca', '#6e4c7e', '#3a1e4a'),
  floorA: P('#f3cfba', '#dcbdb6', '#aaa3af', '#3f2f49', '#150c1c'),
  floorB: P('#eabfa9', '#d0afa9', '#9c95a3', '#352740', '#0f0814'),
  trim: P('#fff7f2', '#f3e7ee', '#d0d3de', '#6b5378', '#2c1a38'),
  rug: P('#bfe9da', '#bcd5d3', '#8fa3ae', '#5a3456', '#2e1030'),
  rug2: P('#e5f8f0', '#dbe9e8', '#a9b9c2', '#6e4266', '#43173f'),
  curtain: P('#ffb9cf', '#dba5c6', '#8f93b8', '#6e2e5a', '#2a0e2a'),
  wood: P('#f6c9a6', '#dbb59f', '#9d8f96', '#4d3a4e', '#22152a'),
  woodD: P('#e0a982', '#c69b86', '#857880', '#3a2a3c', '#170d1d'),
  glow: P('#ffe6ad', '#ffd2a0', '#d6cfb0', '#ff7a9c', '#ff3da8'),
  bed: P('#ffd6e4', '#e9cbe6', '#b6b9d6', '#5e3f72', '#2a1838'),
  blanket: P('#c9b8ff', '#b9a9e8', '#8e93bf', '#3e2a5a', '#1d1230'),
};
const pal = (k, lp) => ramp(PAL[k], lp);

// Ciel selon l'heure (8 h → 22 h).
const SKY = [
  [8, hex('#bfe6ff'), hex('#ffe6f0')], [12, hex('#9fd5ff'), hex('#e8f7ff')], [16.5, hex('#ffc49e'), hex('#ffe0ea')],
  [19, hex('#f08c9c'), hex('#9b7bd0')], [20.5, hex('#3a3478'), hex('#7c5fa8')], [22, hex('#141a44'), hex('#34306a')],
];
function skyAt(h) {
  for (let i = 0; i < SKY.length - 1; i++) if (h <= SKY[i + 1][0]) { const t = clamp((h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0])); return [mix(SKY[i][1], SKY[i + 1][1], t), mix(SKY[i][2], SKY[i + 1][2], t)]; }
  return [SKY[SKY.length - 1][1], SKY[SKY.length - 1][2]];
}
export const daylight = (h) => (h < 17 ? 1 : h > 21 ? 0 : 1 - (h - 17) / 4);

function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export class Room {
  constructor() { this.anoms = []; this.motes = []; this.bg = null; this.bgKey = ''; this.t = 0; this.thunder = 0; this.blinkSeed = 0; }

  layout(W, H) {
    const SW = Math.min(W, 780), L = (W - SW) / 2; const yH = Math.round(H * (W > H ? 0.6 : 0.58));
    const fl = H - yH; const gy = yH + fl * 0.36;
    this.W = W; this.H = H; this.SW = SW; this.L = L; this.yH = yH; this.gy = gy;
    this.R = Math.max(34, Math.min(SW * 0.17, H * 0.105, 108));
    this.minX = L + SW * 0.14; this.maxX = L + SW * 0.86;
    this.win = { w: SW * 0.36, h: yH * 0.34 }; this.win.x = L + SW * 0.5 - this.win.w / 2; this.win.y = yH * 0.25;
    this.frame = { w: SW * 0.17, x: L + SW * 0.07, y: yH * 0.36 }; this.frame.h = this.frame.w * 1.2;
    this.shelf = { x: L + SW * 0.71, w: SW * 0.25, y: yH * 0.7 };
    this.mirror = { x: L + SW * 0.84, y: yH * 0.4, s: SW * 0.12 };
    this.bed = { x: L + SW * 0.17, y: yH + fl * 0.2, w: SW * 0.3 };
    this.cush = { x: L + SW * 0.85, y: yH + fl * 0.22, w: SW * 0.22 };
    this.toySpot = { x: L + SW * 0.66, y: gy + 4 };
    this.bgKey = '';
  }

  /** Point libre aléatoire pour une anomalie (mur ou sol), hors fenêtre et hors interface. */
  spot() {
    const { L, SW, yH, win } = this;
    for (let i = 0; i < 30; i++) {
      const onWall = Math.random() < 0.7; const x = L + SW * rand(0.08, 0.92); const y = onWall ? rand(yH * 0.3, yH * 0.92) : rand(yH + 12, this.gy - 10);
      if (x > win.x - 24 && x < win.x + win.w + 24 && y > win.y - 20 && y < win.y + win.h + 30) continue;
      if (this.anoms.some((a) => Math.hypot(a.x - x, a.y - y) < 70)) continue;
      return { x, y };
    }
    return { x: L + SW * rand(0.1, 0.9), y: yH * 0.6 };
  }
  addAnomaly(kind, extra = {}) { const p = this.spot(); const a = { kind, x: p.x, y: p.y, t: 0, born: rand(TAU), ...extra }; this.anoms.push(a); return a; }
  hitAnomaly(x, y) { let best = null, bd = 1e9; for (const a of this.anoms) { const d = Math.hypot(a.x - x, a.y - y); if (d < Math.max(34, this.R * 0.55) && d < bd) { bd = d; best = a; } } return best; }

  /** Fond statique mis en cache (murs, sol, motifs, tapis). Recalculé quand la palette change. */
  ensureBg(s, lp) {
    const key = `${this.W}x${this.H}|${lp.toFixed(2)}|${s.roomAlt}|${s.decor.tapis ? 1 : 0}|${Math.min(6, s.cracks)}`;
    if (key === this.bgKey && this.bg) return; this.bgKey = key;
    const dpr = Math.min(devicePixelRatio || 1, 2); const c = this.bg || document.createElement('canvas'); c.width = Math.round(this.W * dpr); c.height = Math.round(this.H * dpr); this.bg = c; this.bgDpr = dpr;
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { W, H, yH, L, SW } = this; const rnd = seeded(7);
    // Mur
    let gr = g.createLinearGradient(0, 0, 0, yH); gr.addColorStop(0, rgb(pal('wallTop', lp))); gr.addColorStop(1, rgb(pal('wallBot', lp))); g.fillStyle = gr; g.fillRect(0, 0, W, yH);
    // Motifs : pois et petites étoiles (puis rayures pâles au Désespoir).
    const dot = pal('dot', lp); const step = 46;
    for (let y = 20, row = 0; y < yH - 16; y += step, row++) for (let x = (row % 2) * step / 2 - step; x < W + step; x += step) {
      const k = rnd(); g.fillStyle = rgb(dot, lp < 2.5 ? 0.7 : 0.45);
      if (k < 0.75) { g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); } else { this.star(g, x, y, 5, 0.45); g.fill(); }
    }
    if (lp > 1.6) { g.fillStyle = rgb(shade(pal('wallTop', lp), -0.08), clamp((lp - 1.6) * 0.3, 0, 0.35)); for (let x = -10; x < W; x += 64) g.fillRect(x, 0, 18, yH); }
    // Papier peint décollé (altérations, Désespoir et au-delà).
    const peel = Math.min(9, s.roomAlt * 2 + Math.max(0, Math.floor((lp - 2) * 3)));
    const pr = seeded(31);
    for (let i = 0; i < peel; i++) {
      const x = L + SW * pr(), y = yH * (0.25 + pr() * 0.55), w = 22 + pr() * 30, h = 30 + pr() * 40;
      if (x > this.win.x - 40 && x < this.win.x + this.win.w + 40) continue;
      g.fillStyle = rgb(shade(pal('wallBot', lp), -0.25), 0.55); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + 4); g.lineTo(x + w * 0.8, y + h); g.lineTo(x + w * 0.1, y + h * 0.85); g.closePath(); g.fill();
      // motif caché derrière : de petits yeux
      g.fillStyle = rgb(pal('glow', lp), 0.25); g.beginPath(); g.ellipse(x + w * 0.45, y + h * 0.45, 6, 3, 0, 0, TAU); g.fill();
      g.fillStyle = rgb(shade(pal('wallTop', lp), 0.12), 0.8); g.beginPath(); g.moveTo(x + w, y + 4); g.quadraticCurveTo(x + w + 14, y + h * 0.3, x + w * 0.8, y + h * 0.5); g.lineTo(x + w * 0.8, y + h); g.closePath(); g.fill();
    }
    // Plinthe et sol
    g.fillStyle = rgb(pal('trim', lp)); g.fillRect(0, yH - 12, W, 14);
    g.fillStyle = rgb(shade(pal('trim', lp), -0.12)); g.fillRect(0, yH + 1, W, 2);
    gr = g.createLinearGradient(0, yH, 0, H); gr.addColorStop(0, rgb(pal('floorB', lp))); gr.addColorStop(1, rgb(pal('floorA', lp))); g.fillStyle = gr; g.fillRect(0, yH + 2, W, H - yH);
    // Lattes en perspective
    g.strokeStyle = rgb(shade(pal('floorB', lp), -0.1), 0.55); g.lineWidth = 1.2; const vx = W / 2, vy = yH - (H - yH) * 2.2;
    for (let i = -14; i <= 14; i++) { const bx = vx + i * SW * 0.11; g.beginPath(); g.moveTo(lerp(vx, bx, (yH - vy) / (H - vy)), yH + 2); g.lineTo(bx, H); g.stroke(); }
    for (let k = 1; k < 7; k++) { const y = yH + (H - yH) * Math.pow(k / 7, 1.5); g.globalAlpha = 0.35; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } g.globalAlpha = 1;
    // Ombre douce au pied du mur
    gr = g.createLinearGradient(0, yH, 0, yH + 40); gr.addColorStop(0, 'rgba(60,30,60,0.14)'); gr.addColorStop(1, 'rgba(60,30,60,0)'); g.fillStyle = gr; g.fillRect(0, yH, W, 40);
    // Tapis
    const rx = SW * 0.38, ry = (H - yH) * 0.15, cx = L + SW * 0.5, cy = this.gy + 6;
    if (s.decor.tapis) { g.fillStyle = rgb(mix(pal('rug2', lp), [255, 255, 255], 0.3)); for (const [a, b, r] of [[-0.5, 0.15, 0.42], [-0.15, -0.2, 0.5], [0.25, -0.15, 0.48], [0.55, 0.15, 0.4], [0, 0.3, 0.55]]) { g.beginPath(); g.ellipse(cx + a * rx, cy + b * ry, r * rx, r * ry * 1.5, 0, 0, TAU); g.fill(); } }
    else { g.fillStyle = rgb(pal('rug', lp)); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fill(); g.strokeStyle = rgb(pal('rug2', lp)); g.lineWidth = 3; g.setLineDash([6, 7]); g.beginPath(); g.ellipse(cx, cy, rx * 0.82, ry * 0.75, 0, 0, TAU); g.stroke(); g.setLineDash([]); }
    // Fissures (permanentes)
    const nc = Math.min(6, s.cracks + Math.max(0, Math.floor((lp - 3) * 4))); const cr = seeded(99); this.crackPaths = [];
    for (let i = 0; i < nc; i++) { let x = L + SW * cr(), y = yH * (0.15 + cr() * 0.5); const pts = [[x, y]]; for (let k = 0; k < 6; k++) { x += (cr() - 0.5) * 40; y += 12 + cr() * 22; pts.push([x, y]); } this.crackPaths.push(pts); }
  }
  star(g, x, y, r, inner = 0.5) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }

  /** Dessine toute la chambre (sauf la créature). env : { t, hour, lp, weather, s, cre (créature), dt } */
  draw(g, env) {
    const { s, lp, hour, t } = env; this.t = t; this.ensureBg(s, lp);
    g.drawImage(this.bg, 0, 0, this.W, this.H);
    const glow = pal('glow', lp); const dl = daylight(hour);
    this.drawWindow(g, env, dl);
    this.drawEyes(g, env);
    this.drawCracks(g, env);
    this.drawFrame(g, env);
    this.drawBunting(g, env);
    if (s.decor.guirlande) this.drawGarland(g, env, glow);
    this.drawShelf(g, env);
    if (s.owned.miroir) this.drawMirror(g, env);
    if (s.decor.veilleuse) { const vx = this.bed.x - this.bed.w * 0.35, vy = this.yH * 0.74; this.halo(g, vx, vy, 70, glow, 0.35 + 0.1 * Math.sin(t * 1.3)); drawItem(g, 'veilleuse', vx, vy, 40, t); }
    if (s.decor.plante) this.drawPlant(g, env);
    this.drawBed(g, env);
    if (s.decor.mobile) { g.save(); g.translate(this.bed.x, this.yH * 0.52); g.rotate(Math.sin(t * 0.5) * 0.06); drawItem(g, 'mobile', 0, 0, 70, t); g.restore(); }
    this.drawCushions(g, env);
    if (s.decor.oeuf) drawItem(g, 'oeuf', this.L + this.SW * 0.7, this.yH + (this.H - this.yH) * 0.1, 30, t);
    this.drawLightBeam(g, env, dl);
  }
  /** Éléments au premier plan (après la créature) : ombres, coulures, poussière, nuit. */
  drawFront(g, env) {
    const { s, lp, hour, t, dt } = env; const dl = daylight(hour); const glow = pal('glow', lp);
    if (env.shadows) this.drawShadows(g, env);
    if (lp > 3.4) this.drawDrips(g, env);
    this.drawAnomalies(g, env);
    this.updateMotes(g, env, dt);
    // Nuit : la chambre s'assombrit doucement ; lumières chaudes conservées.
    const night = (1 - dl) * 0.38 + clamp((lp - 2) * 0.08, 0, 0.25);
    if (night > 0.01) { g.fillStyle = `rgba(20,16,52,${night})`; g.fillRect(0, 0, this.W, this.H); if (s.decor.guirlande) this.garlandGlow(g, glow, night); }
    // Vignette douce (plus sombre avec la corruption)
    const v = g.createRadialGradient(this.W / 2, this.H * 0.55, Math.min(this.W, this.H) * 0.35, this.W / 2, this.H * 0.55, Math.max(this.W, this.H) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(${lp > 3 ? '20,0,20' : '80,40,80'},${0.12 + lp * 0.08})`); g.fillStyle = v; g.fillRect(0, 0, this.W, this.H);
    if (this.thunder > 0) { g.fillStyle = `rgba(255,255,255,${this.thunder * 0.6})`; g.fillRect(0, 0, this.W, this.H); this.thunder = Math.max(0, this.thunder - dt * 2.5); }
  }

  halo(g, x, y, r, c, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgb(c, a)); gr.addColorStop(1, rgb(c, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }

  drawWindow(g, env, dl) {
    const { lp, hour, t, weather } = env; const { x, y, w, h } = this.win; const r = 14;
    g.save(); g.beginPath(); g.roundRect(x, y, w, h, [w / 2, w / 2, r, r]); g.clip();
    let [top, bot] = skyAt(hour);
    if (weather === 'rain' || (lp > 2.3 && lp < 3.6)) { top = mix(top, hex('#4b5878'), 0.7); bot = mix(bot, hex('#8792ad'), 0.7); }
    if (weather === 'fog') { top = mix(top, hex('#f4f4f8'), 0.85); bot = mix(bot, hex('#ffffff'), 0.9); }
    if (lp > 3) { const k = clamp(lp - 3); top = mix(top, hex('#2a0d2c'), k); bot = mix(bot, hex('#8a1e3e'), k); }
    if (lp > 4) { top = [0, 0, 0]; bot = [20, 6, 24]; }
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, rgb(top)); gr.addColorStop(1, rgb(bot)); g.fillStyle = gr; g.fillRect(x, y, w, h);
    // Étoiles la nuit
    if (dl < 0.6 || lp > 2.5) { const rr = seeded(5); for (let i = 0; i < 26; i++) { const sx = x + rr() * w, sy = y + rr() * h * 0.8; g.fillStyle = `rgba(255,255,255,${(0.3 + 0.5 * Math.sin(t * 2 + i)) * (1 - dl)})`; g.fillRect(sx, sy, 2, 2); } }
    // Soleil / lune
    const sunT = clamp((hour - 8) / 12); const sx = x + w * (0.2 + sunT * 0.6), sy = y + h * (0.55 - Math.sin(sunT * Math.PI) * 0.35);
    if (lp < 3 && weather !== 'fog') {
      if (dl > 0.25) { this.halo(g, sx, sy, w * 0.28, hex('#fff2b0'), 0.6 * dl); g.fillStyle = `rgba(255,236,160,${dl})`; g.beginPath(); g.arc(sx, sy, w * 0.08, 0, TAU); g.fill(); }
      else { g.fillStyle = 'rgba(250,246,220,0.95)'; g.beginPath(); g.arc(x + w * 0.7, y + h * 0.3, w * 0.07, 0, TAU); g.fill(); g.fillStyle = rgb(top); g.beginPath(); g.arc(x + w * 0.73, y + h * 0.28, w * 0.065, 0, TAU); g.fill(); }
    }
    if (lp >= 3 && lp <= 4.3) { // lune rouge avec un œil
      const mx = x + w * 0.62, my = y + h * 0.32, mr = w * 0.13; this.halo(g, mx, my, mr * 3, hex('#ff4a6e'), 0.35 * clamp(lp - 3));
      g.fillStyle = rgb(mix(hex('#e8d8d0'), hex('#d23c58'), clamp(lp - 3))); g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
      if (lp > 3.3) { const look = env.cre ? clamp((env.cre.x - mx) / 300, -1, 1) : 0; const open = 0.5 + 0.5 * Math.sin(t * 0.4); g.fillStyle = '#2a0610'; g.beginPath(); g.ellipse(mx + look * mr * 0.3, my, mr * 0.18, mr * 0.55 * open, 0, 0, TAU); g.fill(); }
    }
    if (lp > 4) { // le vide : grésillements et un œil géant qui regarde parfois
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${200 + rand(55)},${rand(80)},${150 + rand(100)},${rand(0.25)})`; g.fillRect(x + rand(w), y + rand(h), rand(2, 14), 1.5); }
      const o = clamp(Math.sin(t * 0.25) * 3 - 2); if (o > 0) { g.fillStyle = '#ffe9f4'; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.55, w * 0.42, h * 0.22 * o, 0, 0, TAU); g.fill(); g.fillStyle = '#ff2d8c'; g.beginPath(); g.arc(x + w / 2 + Math.sin(t) * w * 0.1, y + h * 0.55, h * 0.16 * o, 0, TAU); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.ellipse(x + w / 2 + Math.sin(t) * w * 0.1, y + h * 0.55, h * 0.04, h * 0.14 * o, 0, 0, TAU); g.fill(); }
    }
    // Nuages
    if (lp < 2.6 && weather !== 'fog') for (let i = 0; i < 3; i++) { const cx = x + (((t * (6 + i * 3) + i * 90) % (w + 120)) - 60), cy = y + h * (0.25 + i * 0.18); g.fillStyle = `rgba(255,255,255,${0.75 - lp * 0.2})`; for (const [a, b, rr] of [[0, 0, 16], [16, -6, 14], [30, 2, 12], [-14, 3, 11]]) { g.beginPath(); g.arc(cx + a, cy + b, rr, 0, TAU); g.fill(); } }
    // Pluie
    if (weather === 'rain' || (lp > 2.3 && lp < 3.6)) { g.strokeStyle = 'rgba(210,225,255,0.55)'; g.lineWidth = 1.2; for (let i = 0; i < 40; i++) { const rx = x + ((i * 37 + t * 30) % w), ry = y + ((i * 53 + t * 420) % h); g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 10); g.stroke(); } }
    if (weather === 'fog') { for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x + ((t * 8 + i * 70) % (w + 100)) - 50, y + h * (0.2 + i * 0.16), 60, 18, 0, 0, TAU); g.fill(); } }
    g.restore();
    // Cadre, croisillons, rebord
    const wood = rgb(pal('trim', lp)); g.lineWidth = 8; g.strokeStyle = wood; g.beginPath(); g.roundRect(x, y, w, h, [w / 2, w / 2, r, r]); g.stroke();
    g.lineWidth = 5; g.beginPath(); g.moveTo(x + w / 2, y + 4); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * 0.55); g.lineTo(x + w, y + h * 0.55); g.stroke();
    g.fillStyle = wood; g.beginPath(); g.roundRect(x - 14, y + h - 2, w + 28, 12, 6); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(x + w * 0.12, y + h * 0.5); g.lineTo(x + w * 0.3, y + h * 0.1); g.lineTo(x + w * 0.38, y + h * 0.1); g.lineTo(x + w * 0.2, y + h * 0.5); g.fill();
    // Rideaux
    const cur = pal('curtain', lp); const sway = Math.sin(t * 0.8) * 4 + noise(t * 0.5) * 4;
    for (const side of [-1, 1]) {
      const cx = side < 0 ? x - 10 : x + w + 10, cw = w * 0.24; g.fillStyle = rgb(cur); g.beginPath();
      g.moveTo(cx - side * 6, y - 18); g.lineTo(cx + side * cw, y - 18);
      g.quadraticCurveTo(cx + side * cw * 0.5 + sway * side, y + h * 0.45, cx + side * cw * 0.25 + sway, y + h + 30);
      g.quadraticCurveTo(cx - side * 8, y + h + 36, cx - side * 14, y + h + 26); g.closePath(); g.fill();
      g.strokeStyle = rgb(shade(cur, -0.12)); g.lineWidth = 2; for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(cx + side * cw * k * 0.3, y - 14); g.quadraticCurveTo(cx + side * cw * k * 0.2 + sway * 0.5, y + h * 0.5, cx + side * cw * k * 0.12 + sway, y + h + 20); g.stroke(); }
      g.fillStyle = rgb(shade(cur, -0.2)); g.beginPath(); g.ellipse(cx + side * cw * 0.3 + sway * 0.6, y + h * 0.62, cw * 0.32, 5, 0, 0, TAU); g.fill();
    }
    g.fillStyle = rgb(pal('woodD', lp)); g.beginPath(); g.roundRect(x - w * 0.3, y - 24, w * 1.6, 7, 4); g.fill();
  }

  drawLightBeam(g, env, dl) {
    const { lp } = env; const a = dl * (0.085 - lp * 0.02); if (a <= 0.01) return; const { x, y, w, h } = this.win;
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createLinearGradient(0, y + h, 0, this.gy + 60); gr.addColorStop(0, `rgba(255,240,200,${a})`); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(x + 10, y + h); g.lineTo(x + w - 10, y + h); g.lineTo(x + w * 1.1, this.gy + 40); g.lineTo(x - w * 0.05, this.gy + 40); g.closePath(); g.fill(); g.restore();
  }

  drawEyes(g, env) {
    const { s, lp, t } = env; const n = Math.min(22, s.roomAlt * 4 + Math.max(0, Math.floor((lp - 2.6) * 7))); if (!n) return;
    const rr = seeded(13); const cre = env.cre;
    for (let i = 0; i < n; i++) {
      const x = this.L + this.SW * rr(), y = this.yH * (0.16 + rr() * 0.74); if (x > this.win.x - 10 && x < this.win.x + this.win.w + 10 && y > this.win.y - 10 && y < this.win.y + this.win.h + 20) continue;
      const ph = rr() * 40; const cyc = (t + ph) % 9; const open = cyc < 0.25 ? cyc / 0.25 : cyc < 6 ? 1 : cyc < 6.3 ? 1 - (cyc - 6) / 0.3 : 0; const blink = Math.abs(Math.sin(t * 0.7 + i)) > 0.985 ? 0.1 : 1;
      const o = open * blink; if (o < 0.02) { g.strokeStyle = rgb(shade(pal('wallTop', lp), -0.3), 0.6); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 7, y); g.quadraticCurveTo(x, y + 3, x + 7, y); g.stroke(); continue; }
      const sz = 6 + rr() * 5; g.fillStyle = lp > 3.5 ? '#ffe8ef' : 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(x, y, sz * 1.4, sz * o, 0, 0, TAU); g.fill();
      const lx = cre ? clamp((cre.x - x) / 200, -1, 1) * sz * 0.5 : 0, ly = cre ? clamp((cre.y - y) / 200, -1, 1) * sz * 0.3 : 0;
      g.save(); g.beginPath(); g.ellipse(x, y, sz * 1.4, sz * o, 0, 0, TAU); g.clip(); g.fillStyle = lp > 3.5 ? '#d2185a' : '#5b4a86'; g.beginPath(); g.arc(x + lx, y + ly, sz * 0.62, 0, TAU); g.fill(); g.fillStyle = '#100616'; g.beginPath(); g.ellipse(x + lx, y + ly, sz * 0.2, sz * 0.45, 0, 0, TAU); g.fill(); g.restore();
    }
  }
  drawCracks(g, env) {
    if (!this.crackPaths?.length) return; const { lp, t } = env; const c = pal('glow', lp); const a = 0.45 + 0.3 * Math.sin(t * 1.7);
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const pts of this.crackPaths) { g.shadowColor = rgb(c, 1); g.shadowBlur = 12; g.strokeStyle = rgb(c, a); g.lineWidth = 2.2; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    g.restore();
  }
  drawFrame(g, env) {
    const { s, lp, t } = env; const { x, y, w, h } = this.frame; const tilt = lp > 2.5 ? (lp - 2.5) * 0.08 : 0.02;
    g.save(); g.translate(x + w / 2, y); g.rotate(tilt); g.translate(-w / 2, 0);
    g.strokeStyle = rgb(pal('woodD', lp)); g.lineWidth = 1.5; g.beginPath(); g.moveTo(w / 2, -16); g.lineTo(4, 4); g.moveTo(w / 2, -16); g.lineTo(w - 4, 4); g.stroke();
    g.fillStyle = rgb(pal('wood', lp)); g.beginPath(); g.roundRect(-6, -6, w + 12, h + 12, 6); g.fill();
    g.fillStyle = lp > 3.5 ? '#1a1020' : '#fffdf8'; g.fillRect(0, 0, w, h);
    // Le dessin de la créature : il change avec les jours et la corruption.
    const has = s.flags.drawing || s.day >= 4;
    if (has) {
      g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 2.4;
      if (lp < 1.5) { g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(w * 0.75, h * 0.2, w * 0.12, 0, TAU); g.fill(); g.strokeStyle = '#ffd36b'; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.beginPath(); g.moveTo(w * 0.75 + Math.cos(a) * w * 0.16, h * 0.2 + Math.sin(a) * w * 0.16); g.lineTo(w * 0.75 + Math.cos(a) * w * 0.22, h * 0.2 + Math.sin(a) * w * 0.22); g.stroke(); } }
      else if (lp < 3.5) { g.fillStyle = '#9a9aa8'; g.beginPath(); g.arc(w * 0.75, h * 0.2, w * 0.12, 0, TAU); g.fill(); g.strokeStyle = '#7a8aa8'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(w * (0.15 + i * 0.13), h * 0.32); g.lineTo(w * (0.12 + i * 0.13), h * 0.42); g.stroke(); } }
      if (lp < 3.5) {
        g.strokeStyle = '#7fcf9a'; g.beginPath(); g.moveTo(0, h * 0.85); g.lineTo(w, h * 0.85); g.stroke();
        g.fillStyle = '#ffb3c7'; g.beginPath(); g.ellipse(w * 0.32, h * 0.66, w * 0.13, h * 0.13, 0, 0, TAU); g.fill(); // la créature
        g.fillStyle = '#222'; g.fillRect(w * 0.28, h * 0.62, 2, 2.5); g.fillRect(w * 0.35, h * 0.62, 2, 2.5);
        const big = lp >= 1.5 ? 1.4 : 1; g.strokeStyle = '#6a8ad6'; g.beginPath(); g.arc(w * 0.66, h * (0.55 - (big - 1) * 0.2), w * 0.07 * big, 0, TAU); g.moveTo(w * 0.66, h * (0.62 - (big - 1) * 0.1)); g.lineTo(w * 0.66, h * 0.8); g.moveTo(w * 0.66, h * 0.82); g.lineTo(w * 0.6, h * 0.88); g.moveTo(w * 0.66, h * 0.82); g.lineTo(w * 0.72, h * 0.88); g.moveTo(w * 0.66, h * 0.68); g.lineTo(w * 0.45, h * 0.66); g.stroke(); // toi
        if (lp < 1.5) { g.fillStyle = '#ff7aa2'; g.beginPath(); g.arc(w * 0.5, h * 0.5, 3, 0, TAU); g.fill(); }
        if (s.day >= 14 && lp < 1.5) for (let i = 0; i < 5; i++) { g.fillStyle = ['#ffb3c7', '#c9b8ff', '#ffe08a'][i % 3]; g.beginPath(); g.arc(w * (0.1 + i * 0.2), h * 0.9, 3, 0, TAU); g.fill(); }
      } else { // il ne reste que deux yeux
        for (const k of [0.32, 0.68]) { g.fillStyle = '#ffe8f2'; g.beginPath(); g.ellipse(w * k, h * 0.5, w * 0.13, h * 0.08, 0, 0, TAU); g.fill(); g.fillStyle = '#e01866'; g.beginPath(); g.arc(w * k + Math.sin(t) * 2, h * 0.5, w * 0.06, 0, TAU); g.fill(); }
        g.strokeStyle = '#e01866'; g.lineWidth = 1; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(rand(w), rand(h)); g.lineTo(rand(w), rand(h)); g.globalAlpha = 0.12; g.stroke(); } g.globalAlpha = 1;
      }
    } else { g.fillStyle = 'rgba(180,150,170,0.25)'; g.font = `${Math.round(w * 0.16)}px ui-rounded, system-ui`; g.textAlign = 'center'; g.fillText('?', w / 2, h / 2 + 5); }
    g.restore();
  }
  drawBunting(g, env) {
    const { lp, t } = env; const y0 = this.win.y - 42, x0 = this.L + this.SW * 0.05, x1 = this.L + this.SW * 0.95; const n = 13;
    const cols = ['#ffb3c7', '#ffe08a', '#b6f0cf', '#a8d8ff', '#d6b8ff'].map((c) => ramp([hex(c), mix(hex(c), [200, 190, 210], 0.4), mix(hex(c), [120, 130, 160], 0.7), mix(hex(c), [70, 30, 70], 0.8), [40, 15, 45]], lp));
    g.strokeStyle = rgb(pal('woodD', lp)); g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40; const x = lerp(x0, x1, k), y = y0 + Math.sin(k * Math.PI) * 26; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n; const x = lerp(x0, x1, k), y = y0 + Math.sin(k * Math.PI) * 26; const torn = lp > 2.6 && (i * 7) % 5 < (lp - 2.6) * 3;
      const sw = Math.sin(t * 1.4 + i) * 0.08; g.save(); g.translate(x, y); g.rotate(sw); g.fillStyle = rgb(cols[i % 5]);
      g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.lineTo(torn ? 3 : 0, torn ? 9 : 20); if (torn) g.lineTo(-4, 6); g.closePath(); g.fill(); g.restore();
    }
  }
  drawGarland(g, env, glow) {
    const { lp, t } = env; const y0 = this.yH * 0.16, x0 = this.L + this.SW * 0.02, x1 = this.L + this.SW * 0.98; const n = 18; this.bulbs = [];
    g.strokeStyle = 'rgba(90,70,60,0.5)'; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40; const x = lerp(x0, x1, k), y = y0 + Math.sin(k * Math.PI * 2) * 10 + Math.sin(k * Math.PI) * 18; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; const x = lerp(x0, x1, k), y = y0 + Math.sin(k * Math.PI * 2) * 10 + Math.sin(k * Math.PI) * 18 + 5;
      const off = i / n < (lp - 1) * 0.28; // les ampoules s'éteignent une à une
      const flick = lp > 1.5 && Math.sin(t * 9 + i * 3) > 0.96 ? 0.2 : 1; const c = off ? [80, 70, 90] : ramp([hex(['#ffd36b', '#ff9fb8', '#a8d8ff', '#b6f0cf'][i % 4]), glow], clamp(lp / 3)); const a = off ? 0.6 : flick;
      if (!off) { this.halo(g, x, y, 16, c, 0.35 * a); this.bulbs.push([x, y, c]); } g.fillStyle = rgb(c, off ? 0.6 : 1); g.beginPath(); g.ellipse(x, y, 4, 5.5, 0, 0, TAU); g.fill(); }
  }
  garlandGlow(g, glow, night) { if (!this.bulbs) return; g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, y, c] of this.bulbs) this.halo(g, x, y, 30, c, night * 0.5); g.restore(); }
  drawShelf(g, env) {
    const { s, lp, t } = env; const { x, w, y } = this.shelf; const wood = pal('wood', lp);
    g.fillStyle = rgb(shade(wood, -0.15)); g.fillRect(x + 8, y + 6, 6, 14); g.fillRect(x + w - 14, y + 6, 6, 14);
    g.fillStyle = rgb(wood); g.beginPath(); g.roundRect(x, y, w, 9, 4); g.fill(); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x + 4, y + 9, w - 8, 4);
    const items = s.shelf.slice(-5); const sz = Math.min(34, w / Math.max(3, items.length) - 4);
    items.forEach((id, i) => drawItem(g, id, x + w * ((i + 0.5) / Math.max(3, items.length)), y - sz * 0.48, sz, t + i));
  }
  drawMirror(g, env) {
    const { lp, t, cre } = env; const { x, y, s } = this.mirror; drawItem(g, 'miroir', x, y, s * 1.4, t);
    // Le reflet : une silhouette qui ne suit pas tout à fait.
    g.save(); g.beginPath(); g.ellipse(x, y, s * 0.39, s * 0.56, 0, 0, TAU); g.clip();
    const lag = Math.sin(t * 0.7) * 6; const c = ramp(P('#ffd3e2', '#e8c6ef', '#b8bedd', '#8a6aae', '#3a2a52'), lp);
    g.fillStyle = rgb(c, 0.8); g.beginPath(); g.ellipse(x + lag, y + s * 0.25, s * 0.26, s * 0.3, 0, 0, TAU); g.fill();
    const eo = lp > 2 ? 1 : 0.8; g.fillStyle = lp > 3 ? '#ff2d7a' : '#3a2f5a'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x + lag + k * s * 0.09, y + s * 0.14, s * 0.04, s * 0.06 * eo, 0, 0, TAU); g.fill(); }
    if (lp > 2.5) { g.strokeStyle = '#3a1030'; g.lineWidth = 1.5; g.beginPath(); g.arc(x + lag, y + s * 0.25, s * 0.1, 0.2, Math.PI - 0.2); g.stroke(); }
    g.restore();
  }
  drawPlant(g, env) { const { lp, t } = env; const x = this.L + this.SW * 0.05, y = this.yH + 6, sz = this.SW * 0.13; g.save(); if (lp > 2) { g.translate(x, y + sz * 0.4); g.rotate((lp - 2) * 0.12); g.translate(-x, -y - sz * 0.4); g.filter = `saturate(${Math.max(0.1, 1 - (lp - 2) * 0.45)}) brightness(${1 - (lp - 2) * 0.18})`; } drawItem(g, 'plante', x, y, sz, t); g.restore(); }
  drawBed(g, env) {
    const { lp } = env; const { x, y, w } = this.bed; const h = w * 0.36; const c = pal('bed', lp), bl = pal('blanket', lp);
    g.fillStyle = 'rgba(60,30,60,0.12)'; g.beginPath(); g.ellipse(x, y + h * 0.45, w * 0.55, h * 0.22, 0, 0, TAU); g.fill();
    g.fillStyle = rgb(shade(c, -0.12)); g.beginPath(); g.ellipse(x, y, w / 2, h * 0.55, 0, 0, TAU); g.fill();
    g.fillStyle = rgb(c); g.beginPath(); g.ellipse(x, y - h * 0.08, w / 2 - 8, h * 0.4, 0, 0, TAU); g.fill();
    g.fillStyle = rgb(shade(c, 0.3)); g.beginPath(); g.ellipse(x - w * 0.2, y - h * 0.2, w * 0.16, h * 0.18, -0.2, 0, TAU); g.fill();
    g.fillStyle = rgb(bl); g.beginPath(); g.moveTo(x - w * 0.05, y - h * 0.3); g.quadraticCurveTo(x + w * 0.3, y - h * 0.4, x + w * 0.44, y - h * 0.05); g.quadraticCurveTo(x + w * 0.2, y + h * 0.3, x - w * 0.1, y + h * 0.15); g.closePath(); g.fill();
    g.fillStyle = rgb(shade(bl, 0.25)); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + w * (0.05 + i * 0.09), y - h * (0.05 - i * 0.02), 2.4, 0, TAU); g.fill(); }
  }
  drawCushions(g, env) {
    const { s, lp, t } = env; const { x, y, w } = this.cush;
    const cols = [P('#c9b8ff', '#b7a9d6', '#8e93b8', '#4e3366', '#241634'), P('#ffc2d6', '#e3b4cc', '#a19bb8', '#5e2e52', '#2a1230'), P('#bfe8d4', '#c0d6cf', '#8fa1a8', '#3e3a56', '#1c1428')];
    const list = s.decor.coussins ? [[-0.25, 0.1, 0.36, 0], [0.22, 0.12, 0.34, 1], [0, -0.22, 0.32, 2], [0.32, -0.15, 0.24, 0]] : [[0, 0, 0.42, 1]];
    for (const [a, b, r, ci] of list) { const c = ramp(cols[ci], lp); const cx = x + a * w, cy = y + b * w; g.fillStyle = 'rgba(60,30,60,0.12)'; g.beginPath(); g.ellipse(cx, cy + r * w * 0.55, r * w, r * w * 0.25, 0, 0, TAU); g.fill();
      g.fillStyle = rgb(c); g.beginPath(); g.ellipse(cx, cy, r * w, r * w * 0.62, 0, 0, TAU); g.fill(); g.fillStyle = rgb(shade(c, 0.3)); g.beginPath(); g.ellipse(cx - r * w * 0.3, cy - r * w * 0.2, r * w * 0.3, r * w * 0.16, -0.3, 0, TAU); g.fill();
      g.fillStyle = rgb(shade(c, -0.15)); g.beginPath(); g.arc(cx, cy, 3, 0, TAU); g.fill(); }
  }
  drawShadows(g, env) {
    const { t, lp } = env; const spots = [[this.L + 10, this.yH * 0.25, 1], [this.L + this.SW - 10, this.yH * 0.3, -1], [this.bed.x + this.bed.w * 0.3, this.bed.y + 6, 1], [this.L + this.SW * 0.97, this.yH + (this.H - this.yH) * 0.05, -1]];
    for (const [x, y, side] of spots) {
      const r = 46 + Math.sin(t * 1.3 + x) * 6; const gr = g.createRadialGradient(x, y, 0, x, y, r * 1.6); gr.addColorStop(0, 'rgba(14,6,24,0.85)'); gr.addColorStop(0.6, 'rgba(14,6,24,0.5)'); gr.addColorStop(1, 'rgba(14,6,24,0)');
      g.fillStyle = gr; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; const rr = r * (1.2 + 0.25 * noise(i * 0.7 + t * 1.5 + x)); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); } g.fill();
      const blink = Math.sin(t * 0.9 + x) > 0.93 ? 0.15 : 1; g.fillStyle = lp > 3 ? '#ff4d8d' : '#f2e6ff';
      for (const k of [-1, 1]) { g.beginPath(); g.ellipse(x + side * 10 + k * 9, y - 4, 3.4, 5 * blink, 0, 0, TAU); g.fill(); }
    }
  }
  drawDrips(g, env) {
    const { t, lp } = env; const n = Math.floor((lp - 3.4) * 10); const rr = seeded(77);
    for (let i = 0; i < n; i++) { const x = this.L + this.SW * rr(), len = 20 + rr() * 60, sp = 0.3 + rr() * 0.5; const k = (t * sp + rr()) % 1;
      g.fillStyle = 'rgba(20,6,26,0.85)'; g.beginPath(); g.moveTo(x - 5, 0); g.quadraticCurveTo(x - 3, len * 0.6, x, len); g.quadraticCurveTo(x + 3, len * 0.6, x + 5, 0); g.fill();
      g.beginPath(); g.arc(x, len + k * this.yH * 0.8, 3 * (1 - k * 0.5), 0, TAU); g.fill(); }
  }
  updateMotes(g, env, dt) {
    const { lp } = env; const target = 26; while (this.motes.length < target) this.motes.push({ x: this.L + rand(this.SW), y: rand(this.H * 0.9), vx: rand(-6, 6), vy: rand(-8, -2), r: rand(1, 2.6), ph: rand(TAU) });
    const ash = lp > 3; g.save(); g.globalCompositeOperation = ash ? 'source-over' : 'lighter';
    for (const m of this.motes) { m.x += (m.vx + Math.sin(this.t + m.ph) * 4) * dt; m.y += (ash ? -m.vy * 1.5 : m.vy) * dt; if (m.y < -10 || m.y > this.H + 10 || m.x < this.L - 20 || m.x > this.L + this.SW + 20) { m.x = this.L + rand(this.SW); m.y = ash ? -5 : this.H * rand(0.4, 0.9); }
      g.fillStyle = ash ? `rgba(30,12,36,${0.5 + 0.3 * Math.sin(this.t * 2 + m.ph)})` : `rgba(255,240,220,${(0.25 + 0.25 * Math.sin(this.t * 2 + m.ph)) * (1 - lp / 4)})`; g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU); g.fill(); }
    g.restore();
  }

  drawAnomalies(g, env) {
    const { t, dt } = env;
    for (const a of this.anoms) {
      a.t += dt; const pop = Math.min(1, a.t * 3); const p = 0.6 + 0.4 * Math.sin(t * 3 + a.born); const x = a.x, y = a.y; const s = pop * (1 + 0.08 * Math.sin(t * 5 + a.born));
      g.save(); g.translate(x, y); g.scale(s, s);
      switch (a.kind) {
        case 'souvenir': this.halo(g, 0, 0, 40 * (a.bright ? 1.4 : 1), hex('#ffe9a8'), 0.55 * p); g.fillStyle = '#fff6d2'; this.star(g, 0, 0, 9, 0.45); g.fill(); g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); break;
        case 'eye': g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(0, 0, 14, 8 * p, 0, 0, TAU); g.fill(); g.fillStyle = '#7a3cc8'; g.beginPath(); g.arc(Math.sin(t) * 3, 0, 5.5 * Math.min(1, p * 1.4), 0, TAU); g.fill(); g.fillStyle = '#100616'; g.beginPath(); g.arc(Math.sin(t) * 3, 0, 2.2, 0, TAU); g.fill(); break;
        case 'crack': g.shadowColor = '#c06cff'; g.shadowBlur = 14; g.strokeStyle = `rgba(214,150,255,${p})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-12, -10); g.lineTo(-3, -2); g.lineTo(-7, 5); g.lineTo(5, 3); g.lineTo(12, 12); g.stroke(); break;
        case 'wisp': for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(40,16,60,${0.35 * p})`; g.beginPath(); g.arc(Math.sin(t * 2 + i) * 6, -i * 7 + Math.cos(t * 3 + i) * 2, 10 - i * 1.6, 0, TAU); g.fill(); } g.fillStyle = '#e6d6ff'; g.beginPath(); g.arc(-3, -4, 1.8, 0, TAU); g.arc(3, -4, 1.8, 0, TAU); g.fill(); break;
        case 'static': for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(${rand(150, 255)},${rand(120)},${rand(150, 255)},${0.7 * p})`; g.fillRect(rand(-14, 6), rand(-10, 10), rand(4, 14), 2); } break;
        default: this.halo(g, 0, 0, 30, hex('#b06cff'), 0.5 * p); g.fillStyle = `rgba(80,30,130,${0.9})`; g.beginPath(); g.moveTo(0, -9); g.lineTo(6, 0); g.lineTo(0, 9); g.lineTo(-6, 0); g.closePath(); g.fill(); g.fillStyle = '#e8d6ff'; g.fillRect(-1, -4, 2, 3);
      }
      g.restore();
    }
  }
}
