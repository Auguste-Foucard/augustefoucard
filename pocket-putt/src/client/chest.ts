/**
 * Révélation d'une balle, sortie d'un coffre ou achetée. Le coffre tombe et cogne, puis il est secoué : à chaque coup sa lumière monte d'une rareté, si bien qu'on voit et qu'on entend jusqu'où il va.
 * Puis le couvercle, les pièces qui jaillissent, la silhouette, le décor propre à la rareté, l'apparition. À partir de Légendaire, la balle montre aussi sa traînée et sa finition. Jamais plus de cinq secondes.
 * Un toucher va droit à l'apparition, un second au résultat. Tout se dessine sur un seul canevas, sans flou calculé.
 */
import { ANCIENT, BALL, ELEMENT, EPIC, LEGEND, MYTHIC, RARITIES } from '../shared/data.ts';
import type { ChestLoot } from '../shared/progress.ts';
import { buzz, finishSound, sfx } from './audio.ts';
import { bolt, glint, glow } from './balls.ts';
import { drawFinish, lasts } from './finish.ts';
import { drawBall, drawSpin } from './render.ts';
import { BEATS, SCENES, own, treasure, vortex } from './scenes.ts';
import { drawBounce } from './rebonds.ts';
import { drawTrail, feed, newPath } from './trails.ts';
declare const __IMG__: { chests: string };
/** Planche des coffres : une ligne par coffre ; fermé, couvercle seul, caisse seule. */
const CW = 300, CH = 240, sheet = new Image(); sheet.src = __IMG__.chests; document.documentElement.style.setProperty('--chests', `url("${new URL(__IMG__.chests, document.baseURI).href}")`);
export const chestPic = (type: number, c = '') => `<i class="cx ${c}" style="--n:${type}" aria-hidden="true"></i>`;
/** Lueur propre à chaque coffre. */
export const CHEST_TINT = ['#e0914a', '#ff8a3c', '#2fd98a', '#b06bff', '#ffc93a', '#8a2bff'];
const calm = matchMedia('(prefers-reduced-motion:reduce)'), GOLD = '#ffd76a';
/** Secondes par rareté : secousses, préparation, apparition. */
const KNOCK = [0.5, 0.66, 0.84, 0.94, 1.06, 1.16], HOLD = [0.18, 0.28, 0.5, 0.65, 0.8, 0.9], REV = [0.25, 0.3, 0.35, 0.4, 0.45, 0.5], ROLL = 0.65;
/** Le coffre touche le sol, puis la première secousse. */
const LAND = 0.2, FIRST = 0.32;
let run = 0;
/** Ce qui sort du coffre avant la balle : pièces, cartes, titre. */
export interface Item { rar: number; art: string; info: string; /** son à l'apparition */ snd: string; /** carte précieuse : la lumière monte avant la révélation */ wow?: boolean }
export function closeChest() { run++; document.querySelector('#unbox')?.remove(); }
/**
 * Ouverture complète, toujours dans le même ordre : du moins au plus important. Le coffre tombe, s'ouvre, et chaque toucher en sort une chose.
 * `last` : la balle, s'il y en a une ; `end` : le bas du dernier écran quand il n'y en a pas.
 */
export function openLoot(type: number, items: Item[], last: ((from: number) => void) | null, end: string) {
  closeChest(); const me = run, box = CHEST_TINT[type] ?? GOLD, total = items.length + (last ? 1 : 0), e = document.createElement('div'), slow = calm.matches; let n = -1, busy = false, wake: (() => void) | null = null; e.id = 'unbox'; e.className = 'loot'; e.style.setProperty('--c', box); e.style.setProperty('--n', String(type));
  const coins = Array.from({ length: [10, 16, 22, 28, 36, 44][type] ?? 10 }, (_, i) => `<u class="cn" style="--x:${Math.round((Math.random() - 0.5) * 340)}px;--h:${Math.round(-130 - Math.random() * 190)}px;--w:${(Math.random() * 0.22).toFixed(2)}s"><s${i % 6 === 5 ? ' class="gm"' : ''}></s></u>`).join('');
  e.innerHTML = `<div class="cbx"><i class="gw"></i><i class="cx shut"></i><i class="cx lid"></i><i class="lt"></i><i class="cx cas"></i>${coins}<em class="num"></em></div><div class="itm"></div><div class="skip">Touche pour ouvrir</div>`; document.body.append(e);
  const chest = e.querySelector<HTMLElement>('.cbx')!, slot = e.querySelector<HTMLElement>('.itm')!, left = chest.querySelector('em')!, hint = e.querySelector('.skip')!, later = (ms: number, f: () => void) => setTimeout(() => { if (me === run && e.isConnected) f(); }, slow ? 0 : ms); left.textContent = String(total);
  sfx('fall'); later(200, () => { sfx('thud', type / 5); buzz(20); }); for (const [i, ms] of [620, 860, 1080].entries()) later(ms, () => { if (n < 0) { sfx('knock', (i + type) / 8); buzz(10 + 6 * i); } });
  const next = () => {
    if (wake) return wake(); if (busy || me !== run) return; n++; const it = items[n];
    if (!it) { if (last && n === items.length) { const r = chest.getBoundingClientRect(); last(r.top + r.height / 2); } return; }
    if (!n) { e.classList.add('go'); sfx('lid'); sfx('spill', type / 5); buzz(30); }
    const c = RARITIES[it.rar].color, end0 = n === items.length - 1 && !last; e.style.setProperty('--c', n ? c : box); left.textContent = String(total - n - 1); left.classList.toggle('z', n === total - 1); chest.classList.remove('hop'); void chest.offsetWidth; chest.classList.add('hop');
    if (it.wow && !slow) {
      // l'écran s'assombrit, la carte tourne encore de dos et la lumière monte ; un toucher révèle tout de suite
      const ms = it.rar > LEGEND ? 2100 : 1500; e.classList.add('wow'); e.style.setProperty('--wt', ms + 'ms'); slot.innerHTML = `<div class="pit" style="--c:${c}"><i class="wl"></i><i class="wr"></i><div class="wc"><span class="hex"><i></i></span></div></div>`; hint.textContent = ''; sfx('charge', it.rar + ms / 10000); buzz(20);
      const go = () => { if (wake !== go) return; wake = null; e.classList.remove('wow'); const f = document.createElement('i'); f.className = 'wf'; f.style.setProperty('--c', c); f.addEventListener('animationend', () => f.remove()); e.append(f); show(it, c, end0); }; busy = true; later(300, () => { busy = false; wake = go; }); later(ms, go); return;
    }
    show(it, c, end0);
  };
  const show = (it: Item, c: string, end0: boolean) => {
    slot.innerHTML = `<div class="pit" style="--c:${n ? c : GOLD};--k:${it.rar + 1};--d:0s"><i class="ry"></i><i class="hl"></i><i class="rg"></i>${it.rar > 1 ? '<i class="rg b"></i>' : ''}${Array.from({ length: 8 + 5 * it.rar }, (_, i) => { const a = i * 2.4, r = 90 + (i % 5) * 16 + 14 * it.rar; return `<u style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r)}px"></u>`; }).join('')}<div class="it">${it.art}</div></div><div class="tx">${it.info}${end0 ? end : ''}</div>`;
    sfx('set', Math.min(1, n / 4)); later(n || slow ? 300 : 380, () => { sfx(it.snd); buzz(12 + 10 * it.rar); }); count(slot); if (end0) { e.classList.add('open'); hint.textContent = ''; } else hint.textContent = 'Touche pour continuer'; busy = true; later(260, () => { busy = false; }); // un double toucher ne saute rien
  };
  e.addEventListener('click', (q) => { if (e.classList.contains('open') || (q.target as HTMLElement).closest('[data-a]')) return; q.stopPropagation(); next(); }); later(1300, () => { if (n < 0) next(); });
}
/** Les gains se posent l'un après l'autre et se comptent. */
function count(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('.gain span').forEach((s, i) => {
    s.style.setProperty('--i', String(i)); const x = s.lastChild, n = Number(x?.textContent?.replace('+', '')); if (calm.matches || !x || !(n > 0)) return; const at = performance.now() + 220 + i * 160; x.textContent = '+0';
    const go = (now: number) => { if (!s.isConnected) return; const q = Math.min(1, Math.max(0, (now - at) / 420)); x.textContent = '+' + Math.round(n * (1 - (1 - q) ** 2)); if (q < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); setTimeout(() => { if (s.isConnected) { sfx('tick', Math.min(1, i / 3)); buzz(8); } }, 220 + i * 160);
  });
}
/** La balle. `from` : hauteur du coffre déjà à l'écran ; il se referme, remonte, et tremble une dernière fois. */
export function openChest(l: ChestLoot, info: string, from = -1) {
  closeChest(); const me = run, b = BALL.get(l.ball)!, R = Math.min(l.rar, ANCIENT), el = R === ANCIENT ? ELEMENT[l.ball] ?? '' : '', bought = l.type < 0, fresh = l.isNew, box = CHEST_TINT[l.type] ?? GOLD;
  const TINT = { nuit: '#7a1fd0', glace: '#2a9be8', feu: '#ff4a0a', '': R === LEGEND ? GOLD : R === MYTHIC ? '#8a2bff' : R === ANCIENT ? b.c2 : RARITIES[R].color }[el], colors = { nuit: ['#7a1fd0', '#c77bff', '#2a0a4a', '#ffffff'], glace: ['#8fe6ff', '#ffffff', '#2a9be8', '#d6f6ff'], feu: ['#ff4a0a', '#ffb02e', '#ffe27a', '#e8330a'], '': [['#ffffff'], ['#4fe08a', '#3aa8ff', '#ffffff'], ['#a24dff', '#d9a6ff', '#ffffff'], [GOLD, '#fff1b8', '#ff9d1f'], ['#8a2bff', '#c77bff', GOLD, '#ff9df5'], [b.c2, '#ffffff', GOLD]][R] ?? ['#ffffff'] }[el];
  // instants clés, en secondes : couvercle, silhouette, aura, apparition, démonstration, résultat
  const best = fresh && R >= LEGEND, LID = bought ? 0 : fresh ? KNOCK[R] : 0.56, OUT = LID + (bought ? 0.05 : 0.1), AURA = OUT + (fresh ? 0.25 : 0.2), BOOM = fresh ? AURA + HOLD[R] : AURA, SHOW = fresh ? REV[R] : 0.2, GO = best ? BOOM + SHOW + 0.1 : 1e9, FALL = GO + ROLL, FIN = Math.min(1.3, lasts(b)), END = best ? FALL + FIN : BOOM + SHOW + (fresh ? 0.25 : 0.2);
  const e = document.createElement('div'); e.id = 'unbox'; e.style.setProperty('--c', box); e.innerHTML = `<canvas class="sky2"></canvas>${fresh ? `<div class="nb" style="animation-delay:${OUT}s">Nouvelle balle !</div>${R ? `<div class="rn">${RARITIES[R].name}</div>` : ''}` : ''}<div class="skip">Touche pour passer</div><div class="inf">${info}</div>`; document.body.append(e);
  const cv = e.querySelector('canvas')!, g = cv.getContext('2d')!, w = e.clientWidth, h = e.clientHeight, d = Math.min(2, devicePixelRatio || 1), cx = w / 2, rnd = Math.random; cv.width = w * d; cv.height = h * d;
  const n = [10, 26, 54, 60, 90, 110][R] >> (fresh ? 0 : 1), bits = Array.from({ length: n }, (_, i) => ({ a: rnd() * 6.283, v: 90 + rnd() * [120, 220, 420, 400, 600, 640][R], r: 5 + rnd() * (R >= MYTHIC ? 14 : 9), c: colors[i % colors.length], s: 0.5 + rnd() * (R >= LEGEND ? 1.1 : 0.7), z: rnd() }));
  // les pièces et les diamants du coffre : plus il vaut cher, plus il en sort
  const spill = bought || from >= 0 ? [] : Array.from({ length: [9, 16, 22, 28, 36, 46][l.type] ?? 9 }, (_, i) => ({ vx: (rnd() - 0.5) * Math.min(w, 460) * 1.25, vy: -h * (0.46 + rnd() * 0.48), r: 7 + rnd() * 5, w: 7 + rnd() * 9, p: rnd() * 6, d: rnd() * 0.22, gem: l.gems > 0 && i % 6 === 5 }));
  let jolt = 0, landed = false, last = 0; const shake = (n: number) => { if (!calm.matches) jolt = Math.max(jolt, n); };
  let t0 = performance.now(), step = 0, open = false, glowing = box, cy = h * 0.38, size = Math.min(w * 0.24, h * 0.13, 104);
  const fit = () => { const top = (e.querySelector('.inf') as HTMLElement).offsetTop; cy = Math.max(70, (top + 24) / 2); size = Math.min(size, Math.max(34, (top - 60) / 3.1)); };
  const tint = (c: string) => { glowing = c; e.style.setProperty('--c', c); }, done = () => { if (open) return; open = true; step = 5; tint(TINT); e.classList.add('open'); fit(); count(e); };
  fit(); for (const q of e.querySelectorAll<HTMLElement>('.nb,.rn')) q.style.top = Math.max(18, cy - size * 2.15) + 'px';
  // silhouette : le contour exact de la balle, en noir
  const ink = document.createElement('canvas'), iz = Math.ceil(size * 1.1 * d); ink.width = ink.height = iz * 2; { const q = ink.getContext('2d')!; drawBall(q, b, iz, iz, size * d, 0, -1); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#05060d'; q.fillRect(0, 0, iz * 2, iz * 2); }
  const beats = BEATS[l.ball] ?? []; let knocks = 0, struck = 0, away = false, holed = false; const path = newPath(), seed = Math.floor(rnd() * 1e4), hr = size * 0.27, hx = cx, hy = cy + size * 0.95;
  /** Franchit les étapes dans l'ordre, chacune avec son son et son geste. */
  const reach = (t: number) => {
    if (step < 1) { step = 1; buzz(10); if (!bought) sfx('unbox', fresh ? 0.25 : 0); }
    if (!bought && !landed && t >= LAND) { landed = true; if (t < BOOM && from < 0) { sfx('thud', l.type / 5); buzz(18); shake(5 + l.type); } }
    // chaque secousse monte d'une couleur
    if (!bought) while (knocks <= R && t >= FIRST + ((LID - FIRST - 0.04) * knocks) / (R + 1) && t < BOOM) { tint(RARITIES[knocks].color); sfx('knock', knocks / 5); buzz(8 + 4 * knocks); shake(2.5 + 1.6 * knocks); knocks++; }
    if (fresh) while (struck < beats.length && t >= AURA + HOLD[R] * beats[struck]) { if (t < BOOM) { sfx(l.ball === 'forge' ? 'anvil' : 'set', struck / beats.length); buzz(25); } struck++; }
    if (t >= GO && !away) { away = true; sfx('shot', 0.35); } if (t >= FALL && !holed) { holed = true; if (t < END - 0.2) { sfx('hole'); finishSound(b.id); buzz(30); } } if (step < 2 && t >= LID) { step = 2; if (t < BOOM) { sfx('lid'); if (!bought) { if (from < 0) sfx('spill', l.type / 5); shake(6 + l.type); } } }
    if (step < 3 && t >= AURA) { step = 3; tint(TINT); if (fresh && t < BOOM) { e.classList.add('au'); if (R > 0) sfx('charge', R + HOLD[R] / 10); } } if (step < 4 && t >= BOOM) { step = 4; tint(TINT); e.classList.add('bm'); if (fresh) shake([2, 4, 7, 10, 14, 15][R]); sfx('loot' + (fresh ? R : Math.min(1, R))); buzz(!fresh ? 10 : R >= MYTHIC ? 60 : R >= EPIC ? 30 : 15); } if (t >= END) done();
  };
  if (calm.matches) { t0 -= END * 1000; step = 4; sfx('loot' + R); done(); }
  e.addEventListener('click', (q) => { if (open) return; q.stopPropagation(); const now = performance.now(), t = (now - t0) / 1000; t0 = now - (t < BOOM ? BOOM : END) * 1000; reach(t < BOOM ? BOOM : END); });
  const spot = (c: string, x: number, y: number, r: number, a: number) => { if (a <= 0 || r <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); }, cl = (v: number) => Math.max(0, Math.min(1, v)), ease = (v: number) => 1 - (1 - cl(v)) ** 3, back = (v: number) => { const q = v - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; }, add = () => { g.globalCompositeOperation = 'lighter'; }, over = () => { g.globalCompositeOperation = 'source-over'; };
  const part = (k: number, x: number, y: number, z: number, turn = 0) => { if (!sheet.naturalWidth) return; g.save(); g.translate(x, y); g.rotate(turn); g.drawImage(sheet, k * CW, l.type * CH, CW, CH, (-CW * z) / 2, (-CH * z) / 2, CW * z, CH * z); g.restore(); };
  const chest = (t: number) => {
    const o = ease((t - LID) / 0.3), out = cl((t - OUT) / 0.45), z = Math.min(w * 0.56, 250) / CW, away = cl((t - (fresh ? BOOM - 0.15 : AURA)) / 0.25); if (away >= 1) return; const x = cx, y = cy + out * out * (3 - 2 * out) * size * (fresh ? 2.3 : 1.2), k = t < LID ? Math.exp(-7 * Math.max(0, (((t - FIRST) / (LID - FIRST - 0.04)) * (R + 1)) % 1)) * (t > FIRST ? 0.5 + 0.12 * knocks : 0) : 0, sh = Math.sin(t * 46) * 0.12 * k; g.globalAlpha = 1 - away;
    if (!o) {
      // chute, écrasement, puis un petit rebond avant la première secousse
      const f = Math.min(1, t / LAND), dy = from < 0 ? -(1 - f * f) * (y + CH * z) : (1 - f) * (1 - f) * (from - y), s = t < LAND ? 0 : 0.24 * Math.exp(-16 * (t - LAND)) * Math.cos((t - LAND) * 34), base = y + CH * z * 0.42;
      if (t >= LAND) { const u = (t - LAND) / 0.45; if (u < 1) { for (let i = 0; i < 10; i++) { const a = i < 5 ? 3.14 : 0, r = CW * z * (0.4 + (0.18 + 0.09 * (i % 5)) * ease(u)); spot('#ffffff', x + Math.cos(a) * r, base - (i % 3) * 14 * u, 16 + 26 * u, 0.34 * (1 - u)); } } }
      spot(glowing, x, y + dy, CW * z * (0.55 + 0.12 * knocks), 0.35 + 0.65 * k); g.globalAlpha = 1; g.save(); g.translate(x, base + dy); g.scale(1 + s, 1 - s); part(0, 0, y - base - 16 * k, z * (1 + 0.1 * k), sh); g.restore();
      // la lumière fuit par la fente du couvercle, un peu plus à chaque secousse
      if (knocks) { add(); const n = 2 + knocks * 2, m = y - CH * z * 0.05 - 16 * k, q = 0.35 + 0.65 * k; for (let i = 0; i < n; i++) { const p = (i + 0.5) / n - 0.5, a = -1.571 + p * 2.6 + Math.sin(t * 9 + i * 2) * 0.05, X = x + p * CW * z * 0.7, L = CW * z * (0.35 + 0.1 * knocks) * (0.6 + 0.4 * q), b = 0.05 + 0.012 * knocks, h2 = g.createRadialGradient(X, m, 0, X, m, L); h2.addColorStop(0, '#fff6d8'); h2.addColorStop(0.3, glowing + 'a0'); h2.addColorStop(1, glowing + '00'); g.globalAlpha = q * 0.7; g.fillStyle = h2; g.beginPath(); g.moveTo(X, m); g.lineTo(X + Math.cos(a - b) * L, m + Math.sin(a - b) * L); g.lineTo(X + Math.cos(a + b) * L, m + Math.sin(a + b) * L); g.fill(); } over(); g.globalAlpha = 1; }
      if (knocks) { const u = ((((t - FIRST) / (LID - FIRST - 0.04)) * (R + 1)) % 1 + 1) % 1; g.globalAlpha = (1 - u) * 0.9; g.strokeStyle = glowing; g.lineWidth = 7 * (1 - u) + 1; g.beginPath(); g.arc(x, y, CW * z * (0.45 + 0.4 * u), 0, 7); g.stroke(); g.globalAlpha = 1; } return; }
    const top = y - CH * z * 0.06; part(1, x, y - CH * z * 0.27 * o, z * (1 + 0.03 * o), -0.09 * o); g.fillStyle = '#120a1c'; g.beginPath(); g.ellipse(x, top + 3, CW * z * 0.42, CH * z * 0.1, 0, 0, 7); g.fill();
    add(); const f = 1 - away, q = g.createLinearGradient(0, top, 0, top - h * 0.42); q.addColorStop(0, '#fffbe6'); q.addColorStop(0.25, glowing + '99'); q.addColorStop(1, glowing + '00'); g.globalAlpha = 0.55 * o * f; g.fillStyle = q; g.beginPath(); g.moveTo(x - CW * z * 0.36, top); g.lineTo(x - CW * z * 0.62, top - h * 0.42); g.lineTo(x + CW * z * 0.62, top - h * 0.42); g.lineTo(x + CW * z * 0.36, top); g.fill(); spot('#fff3c4', x, top, CW * z * 0.5, 0.8 * o * f); over(); g.globalAlpha = f; part(2, x, y, z);
  };
  /** Pièces et diamants : ils montent en gerbe, tournent sur eux-mêmes et retombent hors de l'écran. */
  const pour = (t: number) => {
    const y0 = cy + CH * (Math.min(w * 0.56, 250) / CW) * -0.05; for (const p of spill) {
      const q = t - LID - p.d; if (q <= 0) continue; const x = cx + p.vx * q, y = y0 + p.vy * q + h * 1.15 * q * q; if (y > h + 20) continue; const c = Math.cos(p.p + q * p.w), r = p.r * Math.min(1, 0.4 + q * 5); g.globalAlpha = 1; g.save(); g.translate(x, y);
      if (p.gem) { g.rotate(p.p + q * 3); g.fillStyle = '#1b7fd6'; g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r, 0); g.lineTo(0, r * 1.25); g.lineTo(-r, 0); g.fill(); g.fillStyle = '#8fe6ff'; g.beginPath(); g.moveTo(0, -r * 1.25); g.lineTo(r, 0); g.lineTo(0, 0); g.lineTo(-r * 0.5, -r * 0.4); g.fill(); }
      else { const k = Math.max(0.16, Math.abs(c)); g.scale(k, 1); g.fillStyle = '#a85a06'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.fillStyle = c > 0 ? '#ffc72e' : '#f0a818'; g.beginPath(); g.arc(0, 0, r * 0.82, 0, 7); g.fill(); g.fillStyle = '#fff2b0'; g.beginPath(); g.arc(-r * 0.22, -r * 0.24, r * 0.3, 0, 7); g.fill(); }
      g.restore();
    } g.globalAlpha = 1;
  };
  /** L'aura monte autour de la silhouette : sa couleur annonce la rareté, son ampleur la suit. */
  const aura = (k: number, t: number) => {
    spot(TINT, cx, cy, size * (1.5 + (0.6 + 0.25 * R) * k), 0.35 + 0.65 * k); add();
    const m = [0, 8, 14, 18, 24, 30][R]; for (let i = 0; i < m; i++) { const q = (t * (0.9 + 0.6 * k) + i / m) % 1, a = i * 2.4 + (el === 'nuit' ? q * 3.4 : 0), r = size * (3.4 - 2.4 * q); spot(colors[i % colors.length], cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5 + 4 * q, q * k * 1.2); }
    if (R === MYTHIC || l.ball === 'funeste') { g.save(); g.translate(cx, cy); const f = Math.floor(t * 14); for (let i = 0; i < 1 + 3 * k; i++) { g.globalAlpha = k; bolt(g, size * (1.05 + 0.3 * i * k), f * 1.7 + i * 2.1, 1.2, f + i * 7, 1.6); } g.restore(); } over();
  };
  const frame = (now: number) => {
    if (me !== run || !e.isConnected) return; const t = (now - t0) / 1000, u = t - BOOM; if (!open) reach(t); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); g.globalAlpha = 1;
    // secousse d'écran : l'image grossit d'autant, pour ne jamais montrer son bord
    const dt = Math.min(0.05, (now - last) / 1000); last = now; jolt *= Math.exp(-9 * dt); if (jolt > 0.2) { const z = 1 + (2.4 * jolt) / Math.min(w, h); g.translate(w / 2 + Math.sin(now * 0.071) * jolt, h / 2 + Math.cos(now * 0.093) * jolt); g.scale(z, z); g.translate(-w / 2, -h / 2); }
    // l'arrière-plan s'assombrit, puis le décor de la rareté — ou celui de la balle, pour une ancestrale — se met en place
    if (best && t > OUT) {
      g.globalAlpha = [0, 0, 0, 0.7, 0.82, 0.88][R] * ease((t - OUT) / 0.45) * (open ? 0.75 : 1); g.fillStyle = '#04030f'; g.fillRect(0, 0, w, h);
      if (t > AURA) { const k = cl((t - AURA) / HOLD[R]), q = { g, w, h, cx, cy, s: size, k, t, v: cl((t - AURA) / 0.2) * (t < GO ? 1 : 1 - 0.55 * cl((t - GO) / 0.3)) * (open ? 0.7 : 1) }; g.save(); if (SCENES[l.ball]) SCENES[l.ball](q); else { if (R === LEGEND) treasure(q); else vortex(q, b); g.restore(); g.save(); own(b)(q); } g.restore(); }
    }
    if (t < BOOM + 0.15) { if (!best || t < AURA) spot(glowing, cx, cy + 20, 130 + 60 * cl(t / (LID || 1)), 0.5); if (t < BOOM) { over(); if (t >= AURA) aura(fresh ? cl((t - AURA) / HOLD[R]) : 1, t); if (l.type > 0 && t > LAND && t < AURA) rays((0.1 + 0.05 * l.type) * cl((t - LAND) * 6), t * 2, 1.5 + 0.12 * l.type); if (!bought) chest(t); } }
    if (t > LID && t < LID + 2) pour(t);
    const rise = ease((t - OUT) / (fresh ? 0.5 : 0.3)), y = cy + (1 - rise) * size * (bought ? 0.4 : fresh ? 0.1 : 0.5) + (u > 0 ? Math.sin(t * 2) * 3 : 0), z = Math.max(1, size * (0.25 + 0.75 * rise));
    if (u < 0 && t > OUT) { if (fresh) { const s = z * 1.1, j = t > AURA ? (R >= EPIC ? 2.4 : 1) * cl((t - AURA) / HOLD[R]) : 0; g.globalAlpha = 1; g.drawImage(ink, cx - s + (rnd() - 0.5) * j, y - s + (rnd() - 0.5) * j, s * 2, s * 2); } else drawBall(g, b, cx, y, z, 0, -1); }
    if (u >= 0) {
      if (R >= 1 && (!best || R === LEGEND)) rays([0, 0.14, 0.26, 0.4, 0.3, 0.3][R] * cl(u * 3), t, 1.5 + R * 0.3);
      if (fresh && u < 1.6) blast(u, t); else if (u < 0.6) { spot('#ffffff', cx, cy, size * 2.2, 0.7 * (1 - u / 0.6)); sparks(u); }
      over(); g.globalAlpha = 1; if (fresh && !best) drawBounce(g, b, cx, cy, size * 0.95, u, seed, 1); // les plus simples jaillissent avec leur propre motif
      if (t >= GO && t < END && !open) { stage(t); } else { const p = ease(u / 0.3), pop = 1 + 0.16 * Math.sin(Math.min(1, u / 0.35) * Math.PI); if (fresh && u < SHOW) { // la couleur gagne la silhouette de bas en haut, derrière une ligne de lumière
          const k = u / SHOW, s = size * 1.1 * pop, line = y + s - 2 * s * k; g.drawImage(ink, cx - s, y - s, s * 2, s * 2); g.save(); g.beginPath(); g.rect(0, line, w, h); g.clip(); drawBall(g, b, cx, y, size * pop, 0, t); g.restore(); add(); g.globalAlpha = 1; const half = Math.sqrt(Math.max(0, s * s - (line - y) ** 2)); g.save(); g.translate(cx, line); g.scale(1, 0.12); spot('#ffffff', 0, 0, half * 1.5 + 8, 1); spot(TINT, 0, 0, half * 2 + 12, 1); g.restore(); over();
        } else if (best) { const v = back(cl((t - END) / 0.28)), z = size * (t < END ? 1 : Math.max(0.05, v)); const spin = t < END + 0.9 && b.img !== undefined && !calm.matches; if (spin) drawSpin(g, b, cx, y, z, t * 2.4, true); if (!spin || t > END + 0.6) { g.save(); g.globalAlpha = spin ? cl((t - END - 0.6) / 0.3) : 1; drawBall(g, b, cx, y, z, 0.07 * Math.sin(t * 1.6), spin ? -1 : t); g.restore(); } } else drawBall(g, b, cx, y, size * (fresh ? 1 : 0.9 + 0.1 * p), 0, t); }
      g.globalAlpha = 1; if (t < GO || open) for (let i = 0; i < 1 + R; i++) { const v = (t * 0.5 + i * 0.29) % 1, a = i * 2.4 + Math.floor(t * 0.5 + i * 0.29) * 1.7; glint(g, cx + Math.cos(a) * size * 1.5, cy + Math.sin(a) * size * 1.35, 9 * Math.sin(v * Math.PI), R >= LEGEND && !el ? GOLD : '#fff', Math.sin(v * Math.PI)); }
    }
    g.globalAlpha = 1; requestAnimationFrame(frame);
  };
  /** Démonstration : la balle part en boucle avec sa traînée, puis tombe dans le trou avec sa finition. */
  function stage(t: number) {
    const q = cl((t - GO) / ROLL), z = size * (1 - 0.72 * ease(q * 2.2)), pop = back(cl((t - GO) / 0.25)) * (1 - cl((t - END + 0.12) / 0.12)), X = cx + Math.sin(q * 6.283) * Math.min(w * 0.36, size * 2.1), Y = cy + (hy - cy) * q - Math.sin(q * Math.PI) * size * 0.55 * Math.cos(q * 6.283);
    spot('#7cc850', hx, hy, hr * 3.4 * pop, 0.9); g.globalAlpha = 1; g.fillStyle = '#a9e07a'; g.beginPath(); g.arc(hx, hy, hr * 1.16 * pop, 0, 7); g.fill(); g.fillStyle = '#141a26'; g.beginPath(); g.arc(hx, hy, hr * pop, 0, 7); g.fill();
    if (q < 1) feed(path, X, Y, 420, t); drawTrail(g, b, path, size * 0.28, t); g.globalAlpha = 1; if (q < 1) { if (b.img !== undefined) drawSpin(g, b, X, Y, z, t * 5, false); else drawBall(g, b, X, Y, z, t * 9, -1); } else drawFinish(g, b, hx, hy, hr, ((t - FALL) / FIN) * lasts(b), seed); g.globalAlpha = 1;
  }
  function sparks(u: number) { add(); for (const p of bits) { const q = u / p.s; if (q >= 1) continue; const z = p.v * p.s * (1 - (1 - q) ** 2.4) * 0.8; spot(p.c, cx + Math.cos(p.a) * z, cy + Math.sin(p.a) * z + 60 * q * q, p.r * (1.3 - q), (1 - q) * 1.2); } over(); }
  const ring = (u: number, from: number, c: string, wd: number, to = 0.62) => { const q = (u - from) / 0.75; if (q <= 0 || q >= 1) return; g.globalAlpha = (1 - q) ** 1.4; g.strokeStyle = c; g.lineWidth = wd * (1 - q) + 1; g.beginPath(); g.arc(cx, cy, 30 + Math.hypot(w, h) * to * (1 - (1 - q) ** 3), 0, 7); g.stroke(); };
  /** L'éclat de l'apparition, propre à chaque rareté et à chaque élément. */
  function blast(u: number, t: number) {
    const f = Math.floor(t * 16); add();
    if (R === 0) spot('#ffffff', cx, cy, size * (1.4 + u), 0.9 * (1 - u / 0.7)); else spot(TINT, cx, cy, size * (2 + 2.4 * ease(u / 0.6)), 1 - u / 1.2);
    if (R === LEGEND) { ring(u, 0, GOLD, 8, 0.4); rays(0.6 * (1 - u / 1.6), -t * 1.4, 3.2); }
    if (R === MYTHIC) { ring(u, 0, '#8a2bff', 14); ring(u, 0.09, '#e6b3ff', 6); ring(u, 0.2, GOLD, 4); ring(u, 0.45, '#c77bff', 5, 0.4); }
    if ((R === MYTHIC || l.ball === 'funeste') && u < 0.8) { g.save(); g.translate(cx, cy); for (let i = 0; i < 6; i++) { g.globalAlpha = 1 - u / 0.8; g.save(); g.rotate(i * 1.047 + (f % 5) * 0.3); g.beginPath(); g.moveTo(size, 0); for (let k = 1; k < 9; k++) g.lineTo(size + k * h * 0.055, Math.sin(f * 3.1 + k * 7 + i * 5) * 15); g.lineWidth = 6; g.strokeStyle = 'rgba(166,60,255,.5)'; g.stroke(); g.lineWidth = 2; g.strokeStyle = '#f6e9ff'; g.stroke(); g.restore(); } g.restore(); }
    if (el === 'glace') { ring(u, 0, '#d6f6ff', 12); ring(u, 0.15, '#2a9be8', 6); over(); for (const p of bits) { const q = u / (0.9 + 0.7 * p.z), a = p.a + q * 1.6, r = size + p.v * 0.75 * ease(q); if (q >= 1) continue; const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.8, z = p.r * (0.8 + p.z); g.globalAlpha = (1 - q) * 0.95; g.strokeStyle = p.c === '#2a9be8' ? '#8fe6ff' : '#ffffff'; g.lineWidth = Math.max(1, z * 0.18); g.beginPath(); for (let j = 0; j < 3; j++) { const c = Math.cos(j * 1.047 + a * 2) * z, s = Math.sin(j * 1.047 + a * 2) * z; g.moveTo(x - c, y - s); g.lineTo(x + c, y + s); } g.stroke(); } add(); }
    else if (el === 'feu') { ring(u, 0, '#ffb02e', 14); ring(u, 0.12, '#ff4a0a', 8); over(); for (const p of bits) { const q = u / (0.6 + 0.8 * p.z); if (q >= 1) continue; const r = size * 0.7 + p.v * 0.55 * ease(q), x = cx + Math.cos(p.a) * r, y = cy + Math.sin(p.a) * r * 0.75 - 170 * q * q, z = p.r * 1.7 * (1 - q); g.globalAlpha = Math.min(1, 1.5 * (1 - q)); g.fillStyle = p.c; g.beginPath(); g.moveTo(x, y - z * 2.1); g.quadraticCurveTo(x + z * 1.1, y - z * 0.2, x, y + z); g.quadraticCurveTo(x - z * 1.1, y - z * 0.2, x, y - z * 2.1); g.fill(); } add(); }
    else if (el === 'nuit') { ring(u, 0, '#7a1fd0', 14); over(); for (const p of bits) { const q = u / (0.8 + 0.8 * p.z); if (q >= 1) continue; const k = 1 - Math.abs(2 * q - 1), a = p.a + q * 5, r = size + p.v * 0.6 * k; spot(p.c === '#ffffff' ? '#c77bff' : p.c, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85, p.r * 1.8, k * 1.3); } add(); }
    else { if (R === ANCIENT) { ring(u, 0, b.c2, 14); ring(u, 0.12, '#ffffff', 6); ring(u, 0.3, GOLD, 5, 0.5); } sparks(u); }
    over(); const fl = 1 - u / (R >= MYTHIC ? 0.42 : 0.22); if (fl > 0) { g.globalAlpha = fl * [0.15, 0.25, 0.4, 0.6, 0.8, 0.8][R]; g.fillStyle = el ? colors[1] : R === ANCIENT ? '#fff6e0' : R === MYTHIC ? '#b56bff' : '#ffffff'; g.fillRect(0, 0, w, h); }
  }
  function rays(a: number, t: number, k: number) { if (a <= 0) return; const r = size * 2 * k, q = g.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, glowing); q.addColorStop(0.45, glowing + 'b0'); q.addColorStop(1, glowing + '00'); g.globalAlpha = Math.min(1, a); g.fillStyle = q; for (let i = 0; i < 12; i++) { const o = i * 0.5236 + t * 0.25, s = 0.11 + (i % 2) * 0.05; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(o - s) * r, cy + Math.sin(o - s) * r); g.lineTo(cx + Math.cos(o + s) * r, cy + Math.sin(o + s) * r); g.fill(); } }
  requestAnimationFrame(frame);
}
/** Même révélation pour une balle achetée, sans le coffre. */
export const showBall = (id: string, info: string) => openChest({ type: -1, coins: 0, gems: 0, cards: [], ball: id, rar: BALL.get(id)!.rar, isNew: true, shards: 0, left: 0 }, info);
