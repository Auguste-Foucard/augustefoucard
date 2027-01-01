/** Boutique : illustrations, pièces et diamants qui volent vers leur compteur, et réception d'un achat. */
import { sfx } from './audio.ts';
declare const __IMG__: { tresor: string };
const calm = matchMedia('(prefers-reduced-motion:reduce)'), sheet = new Image();
document.documentElement.style.setProperty('--tresor', `url("${new URL(__IMG__.tresor, document.baseURI).href}")`);
/** Illustration n° `i` de la planche (voir scripts/tresor.mjs) : 0 à 5 pièces, 6 à 10 diamants. */
export const loot = (i: number, c = '') => `<i class="tre ${c}" style="--x:${i % 4};--y:${Math.floor(i / 4)}" aria-hidden="true"></i>`;
type Kind = 'coins' | 'gems';
const purse = (k: Kind) => document.querySelector<HTMLElement>(`.purse[data-r="${k}"]`), mid = (e: Element) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
/** Fait voler `n` pièces ou diamants depuis (x, y) jusqu'à leur compteur : ils jaillissent, flottent un instant, puis filent. `hit` est appelé à chaque arrivée, avec la part déjà arrivée. */
export function fly(k: Kind, x: number, y: number, n: number, hit: (part: number) => void): Promise<void> {
  const to = purse(k)?.querySelector('.art'); if (calm.matches || !to || !document.body.animate) { hit(1); return Promise.resolve(); }
  const box = document.createElement('div'), [tx, ty] = mid(to); box.className = 'vol'; document.body.append(box); let done = 0, snd = 0;
  return new Promise((end) => {
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i'), a = Math.random() * 6.283, d = 34 + Math.random() * 92, bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d * 0.72 - 26, s = 24 + Math.random() * 14, side = (Math.random() - 0.5) * 120, spin = (Math.random() - 0.5) * 540; e.className = 'px ' + k; e.style.width = e.style.height = s + 'px'; box.append(e);
      const T = (X: number, Y: number, S: number, R: number) => `translate3d(${(X - s / 2).toFixed(1)}px,${(Y - s / 2).toFixed(1)}px,0) scale(${S}) rotate(${R.toFixed(0)}deg)`, wait = i * (760 / n);
      const an = e.animate([
        { transform: T(x, y, 0.2, 0), opacity: 0, easing: 'cubic-bezier(.12,.8,.3,1)' }, { transform: T(bx, by, 1.1, spin * 0.35), opacity: 1, offset: 0.34, easing: 'ease-in-out' }, { transform: T(bx, by + 7, 1, spin * 0.45), opacity: 1, offset: 0.5, easing: 'cubic-bezier(.5,0,.85,.5)' },
        { transform: T((bx + tx) / 2 + side, (by + ty) / 2, 0.95, spin * 0.8), opacity: 1, offset: 0.78, easing: 'cubic-bezier(.3,.4,.6,1)' }, { transform: T(tx, ty, 0.6, spin), opacity: 1 }], { duration: 880 + Math.random() * 160, delay: wait, fill: 'both' });
      an.onfinish = () => { e.remove(); done++; hit(done / n); const p = purse(k), t = performance.now(); p?.classList.remove('bump'); void p?.offsetWidth; p?.classList.add('bump'); if (t - snd > 55) { snd = t; sfx('coin', 0.35 + 0.6 * (done / n)); } if (done === n) { box.remove(); end(); } };
    }
  });
}
/** Des diamants sont versés : la pièce entière s'illumine, le trésor tombe, les diamants jaillissent et se comptent. Un toucher les envoie dans le compteur. */
export function receive(gems: number, i: number, fmt: (n: number) => string, don = false): Promise<void> {
  if (!sheet.src) sheet.src = __IMG__.tresor;
  const e = document.createElement('div'); e.id = 'recu'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', gems + ' diamants reçus');
  e.innerHTML = `<canvas></canvas><div class="mil"><div class="ray"></div>${loot(i, 'chute')}</div><div class="bas"><h2><i class="px gems"></i><span class="num">+0</span></h2><p>${don ? 'C’est cadeau !<br>Ils' : 'Ils'} sont dans ta réserve.${don ? '' : '<br>Merci !'}</p><small>Touche pour continuer</small></div>`; document.body.append(e);
  const c = e.querySelector('canvas')!, g = c.getContext('2d')!, out = e.querySelector('h2 span')!, k = Math.min(2, devicePixelRatio || 1); let w = 0, h = 0; const size = () => { w = e.clientWidth; h = e.clientHeight; c.width = w * k; c.height = h * k; }; size(); addEventListener('resize', size);
  const born = performance.now(), many = [46, 62, 80, 100, 130][i - 6] ?? 50, R = Math.random, step = calm.matches;
  type P = { x: number; y: number; vx: number; vy: number; s: number; a: number; va: number; t: number; star: boolean }; const ps: P[] = Array.from({ length: step ? 0 : many }, (_, j) => { const a = -Math.PI / 2 + (R() - 0.5) * 2.1, v = 420 + R() * 640; return { x: (R() - 0.5) * 90, y: -20 + R() * 30, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 16 + R() * 26, a: R() * 6, va: (R() - 0.5) * 9, t: 0.52 + (j / many) * 0.85, star: j % 4 === 3 }; });
  sfx('charge', 0.5); setTimeout(() => { sfx('chest'); navigator.vibrate?.([30, 40, 60]); }, step ? 0 : 480); setTimeout(() => sfx('level'), step ? 0 : 980);
  let live = true, said = -1; const frame = () => {
    if (!live) return; requestAnimationFrame(frame); const t = (performance.now() - born) / 1000; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); const cx = w / 2, cy = h * 0.4;
    for (const p of ps) { const u = t - p.t; if (u < 0 || u > 2.6) continue; const x = cx + p.x + p.vx * u * 0.62, y = cy + p.y + p.vy * u * 0.8 + 620 * u * u; if (y > h + 40) continue; g.save(); g.translate(x, y); g.globalAlpha = Math.min(1, u * 9, (2.6 - u) * 2); if (p.star) { const r = p.s * 0.5 * (0.6 + 0.4 * Math.sin(u * 14 + p.a)); g.fillStyle = '#fff'; g.beginPath(); for (let q = 0; q < 8; q++) { const a = (q * Math.PI) / 4, z = q % 2 ? r * 0.2 : r; g.lineTo(Math.cos(a) * z, Math.sin(a) * z); } g.closePath(); g.fill(); } else if (sheet.complete && sheet.naturalWidth) { g.rotate(p.a + p.va * u); g.drawImage(sheet, 1047, 575, 150, 150, -p.s / 2, -p.s / 2, p.s, p.s); } g.restore(); }
    const n = step ? gems : Math.round(gems * (1 - (1 - Math.max(0, Math.min(1, (t - 0.7) / 1.1))) ** 3)); if (n !== said) { said = n; out.textContent = '+' + fmt(n); }
  }; frame(); requestAnimationFrame(() => e.classList.add('la'));
  return new Promise((end) => { e.addEventListener('click', () => { if (performance.now() - born < (step ? 300 : 1500) || !live) return; live = false; removeEventListener('resize', size); e.classList.add('fin'); setTimeout(() => e.remove(), 260); end(); }); });
}
/** Fait défiler les compteurs du haut d'une valeur à l'autre. `show` écrit la valeur affichée. */
export function roll(from: number, to: number, time: number, show: (n: number) => void): Promise<void> {
  if (calm.matches) { show(to); return Promise.resolve(); } const at = performance.now();
  return new Promise((end) => { const f = () => { const u = Math.min(1, (performance.now() - at) / time); show(Math.round(from + (to - from) * (1 - (1 - u) ** 1.4))); if (u < 1) requestAnimationFrame(f); else end(); }; f(); });
}
