/** Ouverture d'un coffre : 1,4 s, 1,9 s pour une Mythique, 2,3 s pour une Ancestrale. Toucher l'écran passe directement au résultat. */
import { ANCIENT, BALL, ELEMENT, LEGEND, MYTHIC, RARITIES } from '../shared/data.ts';
import type { ChestLoot } from '../shared/progress.ts';
import { art as pic } from './art.ts';
import { buzz, sfx } from './audio.ts';
import { bolt, glint, glow } from './balls.ts';
import { drawBall } from './render.ts';
const calm = matchMedia('(prefers-reduced-motion:reduce)'), GOLD = '#ffd76a';
let run = 0, flip: (() => void) | null = null;
/** La carte d'atout trouvée avec la balle : couleur, dessin et texte. */
export interface Found { rar: number; art: string; info: string }
/** Montre la carte d'atout du coffre, s'il en reste une à voir. */
export function flipCard() { const f = flip; flip = null; f?.(); return !!f; }
export function closeChest() { run++; flip = null; document.querySelector('#unbox')?.remove(); }
export function openChest(l: ChestLoot, info: string, card: Found | null = null) {
  closeChest(); const me = run, b = BALL.get(l.ball)!, R = RARITIES[l.rar], anc = l.rar === ANCIENT, myth = l.rar >= MYTHIC, el = ELEMENT[l.ball] ?? 'nuit', T = anc ? 2.3 : myth ? 1.9 : 1.4, e = document.createElement('div'); e.id = 'unbox'; e.style.setProperty('--c', R.color); e.style.setProperty('--t', T * 0.62 + 's');
  e.innerHTML = `<canvas class="sky2"></canvas><div class="box">${pic('chest')}</div><div class="skip">Touche pour passer</div><div class="inf">${info}</div>`; document.body.append(e);
  const cv = e.querySelector('canvas')!, g = cv.getContext('2d')!, w = e.clientWidth, h = e.clientHeight, d = Math.min(2, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d;
  const boom = T * 0.62, rnd = Math.random, n = [18, 26, 40, 60, 84, 110][l.rar], cx = w / 2, TINT = anc ? { nuit: '#7a1fd0', glace: '#2a9be8', feu: '#ff4a0a' }[el] : '#8a2bff', PALE = anc ? { nuit: '#c77bff', glace: '#d6f6ff', feu: '#ffb02e' }[el] : '#e6b3ff', colors = anc ? [TINT, PALE, '#ffffff', b.c2] : myth ? ['#8a2bff', '#c77bff', '#ff9df5', GOLD] : l.rar === LEGEND ? [GOLD, '#fff1b8', '#ff9d1f'] : [R.color, '#ffffff', b.c2];
  const bits = Array.from({ length: n }, (_, i) => { const a = rnd() * 6.283, v = 90 + rnd() * (myth ? 620 : 380); return { a, v, r: 5 + rnd() * (myth ? 15 : 10), c: colors[i % colors.length], s: 0.5 + rnd() * 0.8 }; });
  let t0 = performance.now(), hit = false, open = false; const done = () => { if (open) return; open = true; e.classList.remove('go'); e.classList.add('open'); fit(); };
  let cy = h * 0.38, size = Math.min(w * 0.24, h * 0.13, 104); const fit = () => { const top = (e.querySelector('.inf') as HTMLElement).offsetTop; cy = Math.max(70, (top + 24) / 2); size = Math.min(size, Math.max(34, (top - 60) / 3.1)); };
  let glowing = anc ? TINT : R.color, two = false;
  if (card) flip = () => {
    two = true; glowing = RARITIES[card.rar].color; e.style.setProperty('--c', glowing); e.querySelector('.inf')!.innerHTML = card.info; const q = document.createElement('div'); q.className = 'pc'; q.innerHTML = card.art; e.append(q);
    const top = (e.querySelector('.inf') as HTMLElement).offsetTop, k = Math.min(1.25, (top - 40) / 190); cy = Math.max(60, top / 2); size = Math.min(90, 80 * k); q.style.top = cy + 'px'; q.style.setProperty('--k', String(k)); sfx('loot' + Math.max(1, card.rar)); buzz(20);
  };
  fit(); (e.querySelector('.box') as HTMLElement).style.top = cy + 'px';
  if (calm.matches) { t0 -= T * 1000; hit = true; done(); sfx('loot' + l.rar); } else { e.classList.add('go'); sfx('unbox', l.rar / 4); }
  e.addEventListener('click', (q) => { if (open) return; q.stopPropagation(); if (!hit) { hit = true; sfx('loot' + l.rar); buzz(25); } t0 = Math.min(t0, performance.now() - T * 1000); done(); });
  const spot = (c: string, x: number, y: number, r: number, a: number) => { if (a <= 0 || r <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); };
  const frame = (now: number) => {
    if (me !== run || !e.isConnected) return; const t = (now - t0) / 1000, u = t - boom; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    if (u < 0) { // la lumière de la rareté filtre du coffre
      const k = Math.max(0, t / boom); spot(R.color, cx, cy, 90 + 150 * k * k, 0.25 + 0.75 * k); if (l.rar >= LEGEND) { g.save(); g.translate(cx, cy); rays(k * 0.5, t, 1.1); g.restore(); }
      if (myth && (!anc || el === 'nuit')) { g.save(); g.translate(cx, cy); g.globalCompositeOperation = 'lighter'; const f = Math.floor(t * 14); for (let i = 0; i < 1 + 4 * k; i++) { g.globalAlpha = k; bolt(g, 60 + 26 * i * k, f * 1.7 + i * 2.1, 1.2, f + i * 7, 1.6); } g.restore(); } if (myth) { for (let i = 0; i < 16; i++) { const q = (t * 1.3 + i / 16) % 1, a = i * 2.4; spot(i % 4 ? (anc ? TINT : '#b45cff') : anc ? PALE : GOLD, cx + Math.cos(a) * 210 * (1 - q), cy + Math.sin(a) * 210 * (1 - q), 9, q * k); } }
    } else {
      if (!hit) { hit = true; sfx('loot' + l.rar); buzz(myth ? 60 : 25); }
      g.save(); g.translate(cx, cy); if (l.rar >= 1 || two) rays([0.16, 0.16, 0.28, 0.5, 0.42, 0.55][two ? card!.rar : l.rar] * Math.min(1, u * 3), t, 1.5 + l.rar * 0.35); g.restore();
      if (u < 1.3) {
        g.globalCompositeOperation = 'lighter'; if (myth) for (const [o, c, z] of [[0, TINT, 14], [0.09, PALE, 6], [0.2, anc ? '#ffffff' : GOLD, 4]] as const) { const q = (u - o) / 0.75; if (q > 0 && q < 1) { g.globalAlpha = (1 - q) ** 1.4; g.strokeStyle = c; g.lineWidth = z * (1 - q) + 1; g.beginPath(); g.arc(cx, cy, 30 + Math.hypot(w, h) * 0.62 * (1 - (1 - q) ** 3), 0, 7); g.stroke(); } }
        for (const p of bits) { const q = u / p.s; if (q >= 1) continue; const z = p.v * p.s * (1 - (1 - q) ** 2.4) * 0.8; spot(p.c, cx + Math.cos(p.a) * z, cy + Math.sin(p.a) * z + 60 * q * q, p.r * (1.3 - q), (1 - q) * 1.2); }
        if (myth && u < 0.7 && (!anc || el === 'nuit')) { const f = Math.floor(t * 16); g.save(); g.translate(cx, cy); for (let i = 0; i < 6; i++) { g.globalAlpha = 1 - u / 0.7; g.save(); g.rotate(i * 1.047 + (f % 5) * 0.3); g.beginPath(); g.moveTo(size, 0); for (let k = 1; k < 9; k++) g.lineTo(size + k * h * 0.055, (Math.sin(f * 3.1 + k * 7 + i * 5) * 15)); g.lineWidth = 6; g.strokeStyle = 'rgba(166,60,255,.5)'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#f6e9ff'; g.stroke(); g.restore(); } g.restore(); }
        g.globalCompositeOperation = 'source-over'; const fl = 1 - u / (myth ? 0.42 : 0.22); if (fl > 0) { g.globalAlpha = fl * (myth ? 0.85 : 0.35 + 0.12 * l.rar); g.fillStyle = anc ? PALE : myth ? '#b56bff' : '#ffffff'; g.fillRect(0, 0, w, h); }
      }
      g.globalAlpha = 1; const q = Math.min(1, u / 0.38), z = q < 1 ? 1 + 2.7 * (q - 1) ** 3 + 1.7 * (q - 1) ** 2 : 1; if (!two) drawBall(g, b, cx, cy + Math.sin(t * 2) * 3, Math.max(1, size * z), 0, t); g.globalAlpha = 1;
      for (let i = 0; i < 2 + l.rar; i++) { const v = (t * 0.5 + i * 0.29) % 1, a = i * 2.4 + Math.floor(t * 0.5 + i * 0.29) * 1.7; glint(g, cx + Math.cos(a) * size * 1.5, cy + Math.sin(a) * size * 1.35, 9 * Math.sin(v * Math.PI), l.rar >= LEGEND ? GOLD : '#fff', Math.sin(v * Math.PI)); }
      if (t >= T) done();
    }
    g.globalAlpha = 1; requestAnimationFrame(frame);
  };
  function rays(a: number, t: number, k: number) { const r = size * 2 * k, c = !two && l.rar === LEGEND ? GOLD : glowing, q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, c); q.addColorStop(0.45, c + 'b0'); q.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = q; for (let i = 0; i < 12; i++) { const o = i * 0.5236 + t * 0.25, s = 0.11 + (i % 2) * 0.05; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(o - s) * r, Math.sin(o - s) * r); g.lineTo(Math.cos(o + s) * r, Math.sin(o + s) * r); g.fill(); } }
  requestAnimationFrame(frame);
}
