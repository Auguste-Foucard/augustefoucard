/**
 * Le Nouvel An : compte à rebours, paquet qui s'ouvre, « 2027 » écrit en étincelles, feux d'artifice et confettis dorés au-dessus du parcours, puis les cadeaux un par un.
 * Un seul canevas ; chaque étincelle se calcule d'après le temps écoulé, sans rien garder en mémoire. Textes, gains et boutons sont de vrais éléments.
 */
import { buzz, sfx } from './audio.ts';
import { glow } from './balls.ts';
import { back, cl, ease, hash, TAU } from './finish.ts';
import { star } from './trails.ts';
const { sin, cos, PI, abs, min, max, floor, exp } = Math, calm = matchMedia('(prefers-reduced-motion:reduce)'), smooth = (x: number) => { const q = cl(x); return q * q * (3 - 2 * q); };
export interface Party { /** instant de minuit, sur l'horloge donnée par `now` : le compte à rebours est alors le vrai */ live?: number; now: () => number; /** demande au serveur ; vrai si le cadeau est remis */ claim: () => Promise<boolean>; /** cartes des gains, puis boutons */ gifts: string[]; foot: string; done: () => void }
/** Bouquets : genre 0 chrysanthème, 1 anneau, 2 palmier, 3 saule, 4 balle de golf, 5 étoile. */
interface Shell { at: number; x: number; y: number; k: number; c: string; c2: string; s: number; r: number; big: boolean; blown?: boolean; up?: boolean }
const PAL = [['#ffd23c', '#fff3c4'], ['#ff5d8f', '#ffd0e0'], ['#58c8ff', '#e2f6ff'], ['#7dff9a', '#eaffd8'], ['#c48bff', '#f2e2ff'], ['#ff9a3c', '#ffe2a8']], FLY = 0.75, GOLD = ['#ffd23c', '#ffe88a', '#f5a81c', '#fff6d8'];
/** Points d'un texte, entre -1 et 1 en largeur. */
function dots(s: string, n: number): [number, number][] {
  const c = document.createElement('canvas'), W = 360, H = 130; c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!; g.font = 'italic 900 118px "Kanit","Nunito Variable",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, W / 2, H / 2 + 6, W - 16);
  const d = g.getImageData(0, 0, W, H).data, l: [number, number][] = []; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 128) l.push([(x - W / 2) / (W / 2), (y - H / 2) / (W / 2)]);
  const o: [number, number][] = []; for (let i = 0; i < n && l.length; i++) o.push(l[floor(((i + hash(i) * 0.8) / n) * l.length) % l.length]); return o;
}
export function openParty(o: Party) {
  const e = document.createElement('div'), slow = calm.matches, N0 = o.live ? 10 : 5, STEP = o.live ? 1 : 0.82; e.id = 'nan'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Cadeau du Nouvel An'); if (o.live) e.classList.add('go');
  e.innerHTML = `<canvas></canvas><div class="tete"><h2>${o.live ? 'Bientôt minuit' : 'Un cadeau t’attend'}</h2></div><div class="voeu" aria-live="polite"><h2>Bonne année 2027 !</h2><p>Merci de faire partie de l’aventure Pocket Putt League.</p></div><button class="hit" aria-label="Ouvrir le cadeau"></button><p class="dis">Touche le cadeau</p><div class="pied"><div class="dons">${o.gifts.map((x, i) => `<div class="don" style="--i:${i}">${x}</div>`).join('')}</div><div class="fin2">${o.foot}</div></div>`; document.body.append(e);
  const cv = e.querySelector('canvas')!, g = cv.getContext('2d')!, hit = e.querySelector<HTMLButtonElement>('.hit')!, dons = [...e.querySelectorAll<HTMLElement>('.don')], voeu = e.querySelector<HTMLElement>('.voeu')!; let w = 0, h = 0, d = 1, land = document.createElement('canvas'), P: [number, number][] = [];
  const size = () => { d = min(2, devicePixelRatio || 1); w = e.clientWidth; h = e.clientHeight; cv.width = w * d; cv.height = h * d; paintLand(); }, shells: Shell[] = [], born = performance.now(); let go = 0, zero = 0, last = born, tick = -1, ok: boolean | null = null, shown = 0, open = 0, jolt = 0, slowN = 0, light = 1, next = 0, over = false;
  /** Le parcours la nuit : collines, sapins, drapeau. Dessiné une seule fois. */
  const paintLand = () => {
    land = document.createElement('canvas'); land.width = max(1, w * d); land.height = max(1, h * d); const q = land.getContext('2d')!; q.scale(d, d); const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#070b2e'); s.addColorStop(0.5, '#1b1f66'); s.addColorStop(0.8, '#4a3a92'); s.addColorStop(1, '#7a4c9c'); q.fillStyle = s; q.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { q.globalAlpha = 0.25 + 0.6 * hash(i); q.fillStyle = '#fff'; const r = 0.5 + 1.1 * hash(i + 200); q.beginPath(); q.arc(w * hash(i * 3 + 1), h * 0.72 * hash(i * 5 + 2), r, 0, 7); q.fill(); } q.globalAlpha = 1;
    const hill = (y: number, a: number, f: number, p: number, c: string) => { q.fillStyle = c; q.beginPath(); q.moveTo(0, h); for (let x = 0; x <= w + 12; x += 12) q.lineTo(x, y + a * sin((x / w) * f + p) + a * 0.4 * sin((x / w) * f * 2.3 + p * 2)); q.lineTo(w, h); q.fill(); };
    hill(h * 0.8, h * 0.03, 5, 0.6, '#2a2a78'); hill(h * 0.85, h * 0.022, 4, 2.4, '#1c2b66'); q.fillStyle = '#15244f'; for (let i = 0; i < 9; i++) { const x = w * ((i + 0.3 + 0.5 * hash(i)) / 9), y = h * (0.87 + 0.012 * hash(i + 3)), k = h * (0.03 + 0.028 * hash(i + 8)); for (let j = 0; j < 3; j++) { q.beginPath(); q.moveTo(x, y - k * (2 - j * 0.5)); q.lineTo(x + k * (0.4 + j * 0.17), y - k * (1.05 - j * 0.5)); q.lineTo(x - k * (0.4 + j * 0.17), y - k * (1.05 - j * 0.5)); q.fill(); } }
    hill(h * 0.89, h * 0.012, 3, 4.2, '#123a44'); const G = q.createLinearGradient(0, h * 0.88, 0, h); G.addColorStop(0, 'rgba(40,120,80,.55)'); G.addColorStop(1, 'rgba(10,40,50,0)'); q.fillStyle = G; q.fillRect(0, h * 0.9, w, h * 0.1);
  };
  size(); addEventListener('resize', size); void document.fonts.load('italic 900 118px "Kanit"').catch(() => 0).then(() => { P = dots('2027', slow ? 420 : 620); });
  const close = () => { if (over) return; over = true; removeEventListener('resize', size); e.remove(); o.done(); };
  const spot = (c: string, x: number, y: number, r: number, a: number) => { if (a <= 0 || r <= 0) return; g.globalAlpha = min(1, a); g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); };
  const twinkle = (x: number, y: number, r: number, a: number, c = '#fff3c4') => { if (a <= 0 || r <= 0) return; g.save(); g.globalAlpha = min(1, a); g.translate(x, y); g.scale(r, r); star(g, c); g.restore(); };
  const fire = (at: number, x: number, y: number, k: number, c: number, r: number, big = false) => shells.push({ at, x, y, k, c: PAL[c % 6][0], c2: PAL[c % 6][1], s: floor(Math.random() * 900), r, big });
  const claim = async (n = 0): Promise<void> => { const r = await o.claim(); if (!r && o.live && n < 3 && !over) { await new Promise((f) => setTimeout(f, 900)); return claim(n + 1); } ok = r; if (!r && !o.live) close(); };
  hit.onclick = () => { const now = performance.now(); if (!go) { go = now; e.classList.add('go'); buzz(20); void claim(); } else if (!o.live && !zero && ok) go = min(go, now - N0 * STEP * 1000); };
  e.addEventListener('click', (q) => { const t = q.target as HTMLElement; if (t.closest('.pied [data-a]')) { if (!t.closest('[data-keep]')) close(); return; } if (zero && shown < dons.length && performance.now() - zero > 1500) open = min(open || 1e12, performance.now() - 1900); });

  /** Un bouquet : chaque traînée va de l'étincelle à sa position un instant plus tôt. */
  const burst = (s: Shell, t: number) => {
    if (t < 0) { // la fusée monte
      const u = 1 + t / FLY; if (u < 0) return; const f = (q: number) => [s.x + (hash(s.s) - 0.5) * 46 * (1 - q) + sin(q * 9 + s.s) * 2.5, h * 0.9 + (s.y - h * 0.9) * (1 - (1 - q) ** 2)]; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { const [a, b] = f(max(0, u - i * 0.035)), [c, q] = f(max(0, u - (i + 1) * 0.035)); g.globalAlpha = (1 - i / 6) * 0.8; g.strokeStyle = i ? s.c : '#fff'; g.lineWidth = 2.6 - i * 0.34; g.beginPath(); g.moveTo(a, b); g.lineTo(c, q); g.stroke(); } return;
    }
    const life = [1.9, 1.7, 2.2, 2.9, 2.1, 1.9][s.k], u = t / life; if (u >= 1) return; const R = s.r, fade = u < 0.5 ? 1 : 1 - ((u - 0.5) / 0.5) ** 1.6, fall = [46, 40, 62, 80, 20, 24][s.k];
    if (t < 0.4) { spot('#ffffff', s.x, s.y, R * (0.2 + 0.4 * ease(t / 0.2)), 0.6 * (1 - t / 0.4)); } spot(s.c, s.x, s.y + 20 * u, R * 1.4, 0.24 * fade);
    const n = floor([64, 56, 16, 56, 64, 60][s.k] * light), tail = [0.26, 0.16, 0.5, 0.6, 0.05, 0.12][s.k], K = [3, 3.4, 2.4, 2, 4, 4][s.k], drift = (q: number) => 1 - exp(-K * q);
    for (let ring = 0; ring < (s.k === 0 ? 2 : 1); ring++) {
      g.globalAlpha = fade * (ring ? 0.95 : 1); g.strokeStyle = s.k === 3 || s.k === 2 ? '#ffc94a' : ring ? s.c2 : s.c; g.lineWidth = [2.1, 2.6, 3.4, 1.8, 2.8, 2.6][s.k] * (s.big ? 1.25 : 1) * (1 - 0.45 * u); g.beginPath(); const tips: number[] = [];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + hash(s.s + ring) * 6, z = hash(i * 7 + s.s); if (u > 0.62 && hash(i * 3 + floor(t * 16) + s.s) > 1.55 - u) continue; let vx = cos(a), vy = sin(a);
        if (s.k === 0) { const m = ring ? 0.32 + 0.16 * z : 0.72 + 0.28 * z; vx *= m; vy *= m; } else if (s.k === 1) { const c = cos(s.s), x = vx; vx = x * c - vy * 0.42 * sin(s.s); vy = x * sin(s.s) + vy * 0.42 * c; } else if (s.k === 2) { const m = 0.8 + 0.2 * z; vx *= m; vy = vy * m - 0.12; } else if (s.k === 3) { const m = 0.35 + 0.65 * z; vx *= m; vy = vy * m - 0.1; }
        else if (s.k === 4) { if (i >= 34) { const j = i - 34, rr = j < 1 ? 0 : j < 8 ? 0.36 : 0.7, aa = j < 8 ? j * 0.898 : j * 0.42; vx = cos(aa) * rr; vy = sin(aa) * rr; } else { vx = cos((i / 34) * TAU); vy = sin((i / 34) * TAU); } }
        else { const v = ((i / n) * 10) % 2, m = 0.45 + 0.55 * abs(1 - v), b = (i / n) * TAU - PI / 2; vx = cos(b) * m; vy = sin(b) * m; }
        const p = drift(t), q0 = max(0, t - tail), p0 = drift(q0), x = s.x + vx * R * p, y = s.y + vy * R * p + (fall * t * t) / 2, x0 = s.x + vx * R * p0, y0 = s.y + vy * R * p0 + (fall * q0 * q0) / 2; g.moveTo(x0, y0); g.lineTo(x + 0.01, y); if (i % 3 === 0) tips.push(x, y);
      }
      g.stroke(); g.fillStyle = '#fff'; g.globalAlpha = fade * 0.9; for (let i = 0; i < tips.length; i += 2) g.fillRect(tips[i] - 1.1, tips[i + 1] - 1.1, 2.2, 2.2);
    }
  };
  /** Le paquet : bleu nuit étoilé, ruban et nœud d'or. `lift` : le couvercle s'envole. */
  const box = (x: number, y: number, B: number, lift: number, a: number) => {
    if (a <= 0) return; g.save(); g.translate(x, y); g.globalAlpha = a; g.lineJoin = 'round'; const W = B * 0.86, H = B * 0.62, L = max(2.5, B * 0.026);
    g.fillStyle = 'rgba(4,6,30,.4)'; g.beginPath(); g.ellipse(0, H * 0.02 + 2, W * 0.62, B * 0.07, 0, 0, 7); g.fill();
    const body = () => { g.beginPath(); g.moveTo(-W / 2, -H); g.lineTo(W / 2, -H); g.lineTo(W * 0.46, 0); g.lineTo(-W * 0.46, 0); g.closePath(); }, q = g.createLinearGradient(-W / 2, 0, W / 2, 0); q.addColorStop(0, '#4b55d8'); q.addColorStop(0.55, '#3238ad'); q.addColorStop(1, '#232583'); g.fillStyle = q; body(); g.fill();
    if (lift > 0) { g.fillStyle = '#fff2b8'; g.beginPath(); g.ellipse(0, -H, W * 0.47, B * 0.06, 0, 0, 7); g.fill(); }
    g.save(); body(); g.clip(); g.fillStyle = '#ffe27a'; for (let i = 0; i < 9; i++) { g.save(); g.translate(W * (-0.4 + 0.8 * hash(i + 4)), -H * (0.12 + 0.72 * hash(i + 31))); g.rotate(i); g.scale(B * 0.045, B * 0.045); star(g, i % 3 ? '#8f9bff' : '#ffe27a'); g.restore(); } g.fillStyle = '#ffc93c'; g.fillRect(-W * 0.085, -H, W * 0.17, H); g.fillStyle = '#ffe58c'; g.fillRect(-W * 0.085, -H, W * 0.05, H); g.fillStyle = 'rgba(10,10,60,.28)'; g.fillRect(-W, -H, W * 2, B * 0.06); g.restore(); g.strokeStyle = '#0d1046'; g.lineWidth = L; body(); g.stroke();
    // étiquette
    g.save(); g.translate(W * 0.27, -H * 0.34); g.rotate(0.14); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-B * 0.13, -B * 0.066, B * 0.26, B * 0.132, B * 0.03); g.fill(); g.lineWidth = L * 0.8; g.stroke(); g.fillStyle = '#2a2f9c'; g.font = `italic 900 ${B * 0.1}px "Kanit","Nunito Variable",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2027', -B * 0.005, B * 0.006); g.restore();
    const k = ease(lift); g.translate(W * 0.5 * k, -H - B * 1.5 * k + B * 1.1 * lift * lift); g.rotate(2.4 * lift); g.globalAlpha = a * (1 - smooth((lift - 0.55) / 0.45));
    g.fillStyle = '#5b66ee'; g.beginPath(); g.roundRect(-W * 0.56, -B * 0.17, W * 1.12, B * 0.19, B * 0.035); g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-W, -B * 0.17, W * 2, B * 0.05); g.fillStyle = '#ffc93c'; g.fillRect(-W * 0.1, -B * 0.2, W * 0.2, B * 0.3); g.fillStyle = '#ffe58c'; g.fillRect(-W * 0.1, -B * 0.2, W * 0.06, B * 0.3); g.restore(); g.strokeStyle = '#0d1046'; g.lineWidth = L; g.beginPath(); g.roundRect(-W * 0.56, -B * 0.17, W * 1.12, B * 0.19, B * 0.035); g.stroke();
    for (const m of [-1, 1]) { g.save(); g.scale(m, 1); g.translate(0, -B * 0.17); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(B * 0.1, -B * 0.26, B * 0.42, -B * 0.3, B * 0.34, -B * 0.08); g.bezierCurveTo(B * 0.3, B * 0.02, B * 0.1, 0.02 * B, 0, 0); g.fillStyle = m < 0 ? '#ffd85c' : '#f7b52a'; g.fill(); g.stroke(); g.beginPath(); g.moveTo(B * 0.08, -B * 0.05); g.quadraticCurveTo(B * 0.2, -B * 0.17, B * 0.27, -B * 0.12); g.lineWidth = L * 0.7; g.stroke(); g.lineWidth = L; g.restore(); }
    g.fillStyle = '#ffe58c'; g.beginPath(); g.roundRect(-B * 0.06, -B * 0.24, B * 0.12, B * 0.11, B * 0.035); g.fill(); g.stroke(); g.restore();
  };
  /** Un chiffre du compte à rebours, qui éclate vers l'extérieur en laissant la place au suivant. */
  const digit = (n: number, u: number, x: number, y: number, S: number) => {
    const inn = back(u / 0.24), out = smooth((u - 0.74) / 0.26), k = (slow ? 1 : (0.35 + 0.65 * inn) * (1 + 0.5 * out)); g.save(); g.translate(x, y);
    g.globalAlpha = 0.9 * (1 - out); g.lineWidth = S * 0.035; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(0, 0, S * 0.78, 0, 7); g.stroke(); g.strokeStyle = '#ffd23c'; g.beginPath(); g.arc(0, 0, S * 0.78, -PI / 2, -PI / 2 + TAU * (1 - u)); g.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, r = S * (0.9 + 0.1 * exp(-u * 6)); g.strokeStyle = i % 3 ? 'rgba(255,240,190,.5)' : '#ffe88a'; g.lineWidth = S * (i % 3 ? 0.016 : 0.03); g.beginPath(); g.moveTo(cos(a) * r, sin(a) * r); g.lineTo(cos(a) * r * 1.07, sin(a) * r * 1.07); g.stroke(); }
    g.scale(k, k); g.globalAlpha = cl(u / 0.1) * (1 - out); g.font = `italic 900 ${S}px "Kanit","Nunito Variable",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const s = String(n), T = -S * 0.03, Y = S * 0.05; g.lineWidth = S * 0.17; g.strokeStyle = '#0d1046'; g.strokeText(s, T, Y + S * 0.03); const q = g.createLinearGradient(0, -S * 0.4, 0, S * 0.45); q.addColorStop(0, '#fff8dc'); q.addColorStop(0.45, '#ffd84a'); q.addColorStop(1, '#f29a12'); g.fillStyle = q; g.fillText(s, T, Y); g.restore();
  };
  const confetti = (t: number, a: number) => { const n = floor((slow ? 26 : 90) * light); for (let i = 0; i < n; i++) { const v = 0.09 + 0.09 * hash(i), q = t * v - hash(i + 9) * 0.55; if (q < 0) continue; const u = q % 1, x = w * hash(i * 3 + floor(q) * 5) + sin(t * (1 + hash(i)) + i) * 22, y = -20 + u * (h + 40), r = 3.4 + 4 * hash(i + 60); g.save(); g.globalAlpha = a * (u > 0.86 ? (1 - u) / 0.14 : 1); g.translate(x, y); g.rotate(t * (1 + 2 * hash(i + 2)) + i); g.scale(1, cos(t * (3 + 3 * hash(i + 5)) + i)); g.fillStyle = GOLD[i % 4]; if (i % 5) g.fillRect(-r, -r * 0.55, r * 2, r * 1.1); else { g.beginPath(); g.arc(0, 0, r * 0.8, 0, 7); g.fill(); } g.restore(); } };

  const boom = (now: number) => {
    zero = now; e.classList.add('boum'); sfx('an'); buzz(60); jolt = slow ? 0 : 9; if (o.live) { ok = null; void new Promise((f) => setTimeout(f, 250)).then(() => claim()); }
    const T = (now - born) / 1000, y = h * 0.2; if (slow) { fire(T + 0.8, w * 0.28, y, 0, 0, w * 0.26); fire(T + 2.6, w * 0.72, y * 1.1, 1, 2, w * 0.24); next = T + 5; return; }
    // la salve de minuit, puis des tirs plus espacés
    ([[0.05, 0.16, 0.34, 0, 0], [0.12, 0.84, 0.32, 0, 1], [0.6, 0.5, 0.12, 4, 0], [0.95, 0.22, 0.16, 1, 2], [1.15, 0.8, 0.15, 5, 0], [1.6, 0.36, 0.3, 2, 0], [1.75, 0.66, 0.33, 2, 0], [2.35, 0.14, 0.13, 0, 4], [2.5, 0.88, 0.2, 0, 3], [3, 0.5, 0.14, 3, 0]] as const).forEach(([a, x, q, k, c]) => fire(T + a + FLY * 0.6, w * x, h * q, k, c, min(w, h * 0.6) * (k === 3 ? 0.44 : 0.33), true)); next = T + 4.6;
  };
  const frame = (now: number) => {
    if (!e.isConnected) { if (!over) { over = true; removeEventListener('resize', size); } return; } requestAnimationFrame(frame); const T = (now - born) / 1000, dt = min(0.05, (now - last) / 1000); if (now - last > 27) slowN++; else slowN = max(0, slowN - 0.5); if (slowN > 24 && light > 0.45) { light -= 0.2; slowN = 0; } last = now;
    const c = o.live ? (o.now() - (o.live - N0 * 1000)) / 1000 : go ? (now - go) / 1000 : -1, k = cl(c / (N0 * STEP)), B = min(w * 0.46, h * 0.27, 230), bx = w / 2, by = h * 0.9, u = zero ? (now - zero) / 1000 : -1;
    if (!zero && c >= 0) { const n = min(N0 - 1, floor(c / STEP)); if (n > tick) { tick = n; sfx('compte', n / N0); buzz(10 + n * 2); jolt = slow ? 0 : 1.2 + n * 0.35; e.dataset.n = String(N0 - n); } if (c >= N0 * STEP && (o.live || ok)) boom(now); }
    const G0 = o.live ? 1.9 : 0.05; if (zero && !open && u >= G0 && ok) { open = now; sfx('feu', 1); buzz(40); jolt = slow ? 0 : 7; } if (zero && ok === false) { close(); return; } const v = open ? (now - open) / 1000 : -1;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(land, 0, 0); g.setTransform(d, 0, 0, d, 0, 0); jolt *= exp(-7 * dt); if (jolt > 0.2) g.translate(sin(now * 0.071) * jolt, cos(now * 0.093) * jolt);
    // le ciel prend la couleur des bouquets
    g.globalCompositeOperation = 'lighter'; if (zero) spot('#ffb84a', w / 2, h * 0.3, max(w, h) * 0.7, 0.3 * exp(-u * 1.6) + 0.1); else spot('#5a6bff', w / 2, by, B * (1.7 + 0.5 * k), 0.35 + 0.4 * k);
    for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i], t = T - s.at; if (!s.up && t > -FLY) { s.up = true; sfx('fusee', hash(s.s)); } if (!s.blown && t >= 0) { s.blown = true; sfx('feu', s.big ? 0.75 : 0.3); } burst(s, t); if (t > 3) shells.splice(i, 1); }
    if (zero && T > next) { fire(T + FLY, w * (0.1 + 0.8 * Math.random()), h * (0.09 + 0.24 * Math.random()), floor(Math.random() * 6), floor(Math.random() * 6), min(w, h * 0.6) * (0.17 + 0.1 * Math.random())); next = T + (slow ? 4 : 0.95) + 1.1 * Math.random(); }
    // 2027 en étincelles
    if (zero && u > 0.1) { const W = min(w * 0.4, h * 0.23, 260), X = voeu.offsetLeft + voeu.offsetWidth / 2, Y = voeu.offsetTop - W * 0.34, ox = w / 2, oy = o.live ? h * 0.44 : by - B * 0.5; g.globalCompositeOperation = 'lighter'; spot('#ff8a1e', X, Y, W * 1.3, 0.34 * smooth((u - 0.5) / 0.6)); g.globalCompositeOperation = 'source-over'; const lit = smooth((u - 0.45) / 0.5);
      if (lit) { g.save(); g.globalAlpha = lit; g.translate(X, Y); g.scale(W / 180, W / 180); g.font = 'italic 900 118px "Kanit","Nunito Variable",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 15; g.strokeStyle = '#0d1046'; g.strokeText('2027', 0, 6, 344); g.fillStyle = '#c9720a'; g.fillText('2027', 0, 6, 344); g.restore(); }
      const pts: [number, number, number][][] = [[], [], [], [], []]; for (let i = 0; i < P.length; i++) { const q = cl((u - 0.1 - 0.35 * hash(i)) / 0.75), z = slow ? 1 : back(q), a = hash(i + 3) * TAU, m = sin(q * PI) * 60 * hash(i + 8), b = 0.5 + 0.5 * sin(T * (2.5 + 4 * hash(i)) + i * 2), wave = max(0, 1 - abs(((T * 0.42) % 1.7) * 2 - 1.2 - P[i][0]) * 4); if (q <= 0) continue; pts[wave > 0.35 || b > 0.93 ? 4 : i & 3].push([ox + (X + P[i][0] * W - ox) * z + cos(a) * m, oy + (Y + P[i][1] * W - oy) * z + sin(a) * m, W * (0.009 + 0.006 * b + 0.007 * wave)]); }
      pts.forEach((l, i) => { g.globalAlpha = 1; g.fillStyle = i === 4 ? '#fff' : GOLD[i]; g.beginPath(); for (const [x, y, q] of l) { g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); } g.fill(); }); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) { const p = (T * 0.6 + i / 7) % 1, f = floor(T * 0.6 + i / 7), n = floor(hash(i * 9 + f) * P.length); if (P[n] && u > 1) twinkle(X + P[n][0] * W, Y + P[n][1] * W, W * 0.11 * sin(p * PI), sin(p * PI)); } }
    g.globalCompositeOperation = 'source-over';
    // le paquet : il attend, tremble de plus en plus fort, puis s'ouvre dans une colonne de lumière
    const here = o.live ? (zero ? cl((u - 1) / 0.4) : 0) : 1, gone = v < 0 ? 0 : smooth((v - 1.15) / 0.5);
    if (here && gone < 1) {
      const bounce = o.live ? -(1 - here * here) * h * 0.95 : 0, sq = o.live && here === 1 ? 1 - 0.14 * exp(-(u - 1.4) * 9) * cos((u - 1.4) * 26) : 1, bob = go || o.live ? 0 : abs(sin(T * 2.3)) * -9, rot = v < 0 ? (slow ? 0 : sin(T * 38) * 0.035 * k * k + (go || o.live ? 0 : sin(T * 2.3) * 0.03)) : 0;
      g.globalCompositeOperation = 'lighter'; spot('#ffd23c', bx, by - B * 0.4, B * (0.95 + 0.2 * k + 0.06 * sin(T * 3)), (0.4 + 0.35 * k) * here * (1 - gone)); if (v >= 0) { const L = g.createLinearGradient(0, by - B * 0.5, 0, 0), a = smooth(v / 0.15) * (1 - smooth((v - 0.5) / 0.9)); L.addColorStop(0, 'rgba(255,226,140,.62)'); L.addColorStop(1, 'rgba(255,190,70,0)'); g.fillStyle = L; g.globalAlpha = a; g.beginPath(); g.moveTo(bx - B * 0.36, by - B * 0.55); g.lineTo(bx - B * 0.95, 0); g.lineTo(bx + B * 0.95, 0); g.lineTo(bx + B * 0.36, by - B * 0.55); g.fill(); for (let i = 0; i < 46; i++) { const q = v / (0.9 + 0.5 * hash(i)); if (q >= 1) continue; const a2 = -PI / 2 + (hash(i + 5) - 0.5) * 1.5, R = h * 0.62 * (0.4 + 0.6 * hash(i + 11)) * ease(q); twinkle(bx + cos(a2) * R, by - B * 0.5 + sin(a2) * R + 120 * q * q, B * 0.09 * (1 - q), 1 - q, GOLD[i & 3]); } } g.globalCompositeOperation = 'source-over';
      g.save(); g.translate(bx, by + bounce + bob + gone * h * 0.3); g.rotate(rot); g.scale(2 - sq, sq); box(0, 0, B * (1 + 0.07 * k * (v < 0 ? 1 : 0)), v < 0 ? 0 : cl(v / 0.85), 1 - gone); g.restore();
      if (!go && !o.live) for (let i = 0; i < 6; i++) { const p = (T * 0.45 + i / 6) % 1, f = floor(T * 0.45 + i / 6); twinkle(bx + (hash(i * 4 + f) - 0.5) * B * 1.5, by - B * (0.05 + 1.05 * hash(i * 7 + f)), B * 0.08 * sin(p * PI), sin(p * PI)); }
    }
    if (c >= 0 && !zero) digit(N0 - tick, cl(c / STEP - tick), w / 2, o.live ? h * 0.44 : h * 0.33, min(w * 0.42, h * 0.24, 210)); if (zero) confetti(u, cl(u / 0.4));
    if (v >= 1.55 && shown < dons.length) { const n = min(dons.length, 1 + floor((v - 1.55) / 0.42)); while (shown < n) { dons[shown].classList.add('on'); count(dons[shown]); sfx(shown === 3 ? 'loot4' : 'loot' + (shown + 1)); buzz(18); shown++; } if (shown === dons.length) setTimeout(() => e.classList.add('fin'), 500); }
  };
  const count = (n: HTMLElement) => { const b = n.querySelector<HTMLElement>('[data-n]'); if (!b || slow) return; const to = Number(b.dataset.n), t0 = performance.now(), step = () => { const q = ease((performance.now() - t0) / 900); b.textContent = '+' + Math.round(to * q).toLocaleString('fr-FR'); if (q < 1 && b.isConnected) requestAnimationFrame(step); }; step(); };
  requestAnimationFrame(frame);
}
