/**
 * Le cadeau personnel : un paquet rouge et or à son nom, une ouverture qui monte en puissance, puis la balle au milieu de sa cour d'échecs.
 * Un seul canevas en plein écran ; les textes et les boutons restent de vrais éléments, posés selon les marges de l'iPhone.
 */
import { BALL } from '../shared/data.ts';
import { buzz, sfx } from './audio.ts';
import { fig, glow, royal } from './balls.ts';
import { back, cl, ease, hash, TAU } from './finish.ts';
import { court, diadem, PIECES, sheen } from './reine.ts';
import { drawSpin } from './render.ts';
import { star } from './trails.ts';
declare const __IMG__: { cadeau: string };
type Ctx = CanvasRenderingContext2D;
const calm = matchMedia('(prefers-reduced-motion:reduce)'), { sin, cos, PI, abs, min, max, floor, exp } = Math, smooth = (x: number) => { const q = cl(x); return q * q * (3 - 2 * q); };
/** Planche : paquet fermé, couvercle, caisse ouverte. x, y, largeur, hauteur. */
const SHUT = [0, 0, 368, 384], LID = [0, 388, 289, 166], CASE = [293, 388, 279, 174];
/** Secondes : durée du crescendo, puis depuis l'ouverture la montée de l'orbe, l'éclosion, la couronne et la fin. */
const RISE = 3, BLOOM = 1.75, CROWN = 2.75, END = 3.5, KNOCKS = [0.05, 0.75, 1.35, 1.85, 2.22, 2.5, 2.72];
export interface Royal { to: string; who: string; ball: string; /** demande au serveur d'ouvrir ; rend le bas de l'écran, ou rien si c'est refusé */ open: () => Promise<string | null>; done: () => void }

const heart = (g: Ctx, r: number, c: string, c2: string) => { g.beginPath(); g.moveTo(0, r * 0.95); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.85, -r * 1.15, 0, -r * 0.42); g.bezierCurveTo(r * 0.85, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.95); g.lineJoin = 'round'; g.lineWidth = r * 0.24; g.strokeStyle = '#4a0626'; g.stroke(); g.fillStyle = c; g.fill(); g.beginPath(); g.ellipse(-r * 0.46, -r * 0.4, r * 0.2, r * 0.13, -0.7, 0, 7); g.fillStyle = c2; g.fill(); };

export function openRoyal(o: Royal) {
  const b = BALL.get(o.ball)!, e = document.createElement('div'), box = new Image(), slow = calm.matches; e.id = 'roy'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', `Cadeau pour ${o.to}`);
  const txt = (c: string, s: string) => { const p = document.createElement(c === 'pour' ? 'h2' : 'p'); p.className = c; p.textContent = s; return p; }, de = /^[aeiouyhàâéèêîôû]/i.test(o.who) ? 'd’' : 'de ';
  const cv = document.createElement('canvas'), head = document.createElement('div'), hit = document.createElement('button'), foot = document.createElement('div'); head.className = 'tete'; head.append(txt('pour', `Pour ${o.to}`), txt('part', `De la part ${de}${o.who}`)); hit.className = 'hit'; hit.setAttribute('aria-label', 'Ouvrir le cadeau'); foot.className = 'pied'; e.append(cv, head, hit, txt('dis', 'Touche le cadeau pour l’ouvrir'), foot); document.body.append(e);
  box.src = __IMG__.cadeau; royal(); const g = cv.getContext('2d')!; let w = 0, h = 0, d = 1; const size = () => { d = min(2, devicePixelRatio || 1); w = e.clientWidth; h = e.clientHeight; cv.width = w * d; cv.height = h * d; }; size(); addEventListener('resize', size);
  // `tap` : début du crescendo ; `boom` : ouverture. Tout le reste s'en déduit.
  const born = performance.now(); let tap = 0, boom = 0, knocked = 0, step = 0, html: string | null | undefined, jolt = 0, last = born; const over = () => { removeEventListener('resize', size); e.remove(); };
  const spot = (c: string, x: number, y: number, r: number, a: number) => { if (a <= 0 || r <= 0) return; g.globalAlpha = min(1, a); g.drawImage(glow(c), x - r, y - r, r * 2, r * 2); }, add = () => { g.globalCompositeOperation = 'lighter'; }, plain = () => { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  const pic = (q: number[], W: number, foot: boolean) => { if (box.naturalWidth) { const H = (W * q[3]) / q[2]; g.drawImage(box, q[0], q[1], q[2], q[3], -W / 2, foot ? -H : -H / 2, W, H); } };
  const twinkle = (x: number, y: number, r: number, a: number, c = '#fff3c4') => { if (a <= 0 || r <= 0) return; g.save(); g.globalAlpha = min(1, a); g.translate(x, y); g.scale(r, r); star(g, c); g.restore(); };
  const beams = (x: number, y: number, n: number, r: number, a: number, turn: number, wd: number, c: string) => { if (a <= 0) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = q; g.globalAlpha = a; g.beginPath(); for (let i = 0; i < n; i++) { const k = (i / n) * TAU + turn, s = wd * (i % 2 ? 0.6 : 1); g.moveTo(x, y); g.lineTo(x + cos(k - s) * r, y + sin(k - s) * r); g.lineTo(x + cos(k + s) * r, y + sin(k + s) * r); } g.fill(); g.globalAlpha = 1; };
  hit.onclick = async () => {
    if (tap) { if (boom && step < 4) { boom = performance.now() - END * 1000; } return; }
    tap = performance.now(); e.classList.add('go'); sfx('montee', slow ? 0.6 : RISE); buzz(20); if (slow) tap -= (RISE - 0.6) * 1000; html = await o.open(); if (html === null) { over(); o.done(); }
  };
  e.addEventListener('click', (q) => { if (q.target !== hit && boom && step < 4) hit.click(); if ((q.target as HTMLElement).closest('.pied [data-a]')) { over(); o.done(); } });

  /** Le fond : cramoisi rayonnant pour le paquet, puis nuit royale et damier. */
  const sky = (t: number, night: number, cy: number) => {
    const q = g.createRadialGradient(w / 2, cy, 0, w / 2, cy, max(w, h) * 0.72); q.addColorStop(0, '#e0335c'); q.addColorStop(0.45, '#a3143f'); q.addColorStop(1, '#4d0424'); g.globalAlpha = 1; g.fillStyle = q; g.fillRect(-20, -20, w + 40, h + 40);
    beams(w / 2, cy, 16, max(w, h), 0.16 * (1 - night), t * 0.07, 0.1, '#ff8fae'); if (!night) return;
    const n = g.createRadialGradient(w / 2, cy, 0, w / 2, cy, max(w, h) * 0.7); n.addColorStop(0, '#5a3a78'); n.addColorStop(0.42, '#231540'); n.addColorStop(1, '#0a0718'); g.globalAlpha = night; g.fillStyle = n; g.fillRect(-20, -20, w + 40, h + 40); g.globalAlpha = 1;
  };
  /** Un échiquier en perspective, sol et horizon, qui avance lentement et que des vagues de lumière traversent. */
  const floorOf = (t: number, a: number, y0: number) => {
    if (a <= 0) return; const D = h - y0 + 30, row = (z: number) => y0 + D / (1 + z * 0.62), off = (t * 0.22) % 2, W = w * 0.34;
    for (let j = 13; j >= -2; j--) { const z0 = j - off + 1, z1 = z0 + 1; if (z1 <= -1) continue; const n0 = max(-0.98, z0), s0 = 1 / (1 + n0 * 0.62), s1 = 1 / (1 + z1 * 0.62), ya = row(n0), yb = row(z1), far = cl(1 - n0 / 12), show = cl(a * 2.2 - (1 - far) * 1.1); if (show <= 0) continue;
      for (let i = -9; i < 9; i++) { const x0 = w / 2 + i * W * s1, x1 = w / 2 + (i + 1) * W * s1, x2 = w / 2 + (i + 1) * W * s0, x3 = w / 2 + i * W * s0; if (max(x1, x2) < -5 || min(x0, x3) > w + 5) continue; const dark = (i + j + 40) & 1, wv = max(0, sin(n0 * 0.7 + abs(i + 0.5) * 0.45 - t * 1.6)) ** 6; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x1, yb); g.lineTo(x2, ya); g.lineTo(x3, ya); g.closePath(); g.globalAlpha = show * far * 0.92; g.fillStyle = dark ? '#130e20' : '#e9d6b4'; g.fill(); if (wv > 0.05) { g.globalAlpha = show * far * wv * 0.6; g.fillStyle = '#ffc53a'; g.fill(); } } }
    const q = g.createLinearGradient(0, y0 - 40, 0, y0 + 90); q.addColorStop(0, 'rgba(255,205,110,0)'); q.addColorStop(0.35, 'rgba(255,214,130,.55)'); q.addColorStop(1, 'rgba(255,190,80,0)'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(0, y0 - 40, w, 130); g.globalAlpha = 1;
  };
  /** Cœurs qui montent en se balançant ; pendant le crescendo ils sont attirés par le paquet. */
  const hearts = (t: number, a: number, pull: number, x0: number, y0: number, B: number) => { for (let i = 0; i < 13; i++) { const s = 0.05 + 0.035 * hash(i), u = (t * s + hash(i + 5)) % 1, k = pull * (0.45 + 0.55 * hash(i + 2)); let x = w * (0.06 + 0.88 * hash(i * 7 + floor(t * s + hash(i + 5)))) + 14 * sin(t * 1.3 + i), y = h * (1.06 - 1.12 * u); if (abs(x - x0) < B * 0.5 && abs(y - y0) < B * 0.55 && !pull) x = x0 + (x < x0 ? -1 : 1) * B * (0.55 + 0.1 * hash(i)); const an = k * 2.6; const dx = x - x0, dy = y - y0; x = x0 + (dx * cos(an) - dy * sin(an)) * (1 - k); y = y0 + (dx * sin(an) + dy * cos(an)) * (1 - k); g.save(); g.globalAlpha = a * min(1, u * 8, (1 - u) * 6); g.translate(x, y); g.rotate(0.25 * sin(t * 1.1 + i * 2)); heart(g, (9 + 11 * hash(i + 9)) * (1 + 0.07 * sin(t * 4 + i)), i % 3 ? '#ff5d94' : '#ff8db4', '#ffd6e4'); g.restore(); } g.globalAlpha = 1; };
  const dust = (t: number, n: number, a: number) => { for (let i = 0; i < n; i++) { const v = t * (0.25 + 0.3 * hash(i)) + hash(i + 3), u = v % 1, k = floor(v); twinkle(w * hash(i * 3 + k * 7), h * hash(i * 5 + k * 11 + 2), 3 + 9 * hash(i + k), a * sin(u * PI), i % 4 ? '#ffe28a' : '#ffffff'); } g.globalAlpha = 1; };

  const frame = (now: number) => {
    if (!e.isConnected) return; requestAnimationFrame(frame); const t = (now - born) / 1000, dt = min(0.05, (now - last) / 1000); last = now; const c = tap ? (now - tap) / 1000 : 0, k = cl(c / RISE), B = min(w * 0.68, h * 0.38, 330), bx = w / 2, by = h * 0.53;
    if (tap && !boom) { while (knocked < KNOCKS.length && c >= KNOCKS[knocked]) { sfx('coup', knocked / 6); buzz(12 + 6 * knocked); jolt = slow ? 0 : 2 + 1.5 * knocked; knocked++; } if (c >= RISE && typeof html === 'string') { boom = now; foot.innerHTML = html; e.classList.add('boum'); sfx('ouvre'); buzz(70); jolt = slow ? 0 : 16; if (slow) boom -= END * 1000; } }
    const u = boom ? (now - boom) / 1000 : -1, y0 = head.offsetTop + (boom ? head.offsetHeight : 0), y1 = boom ? foot.offsetTop : h * 0.6, R = max(40, min(w * 0.27, (y1 - y0) / 3.02, 122)), cy = y0 + (y1 - y0 - R * 3.02) / 2 + R * 1.72;
    if (boom && step < 1) step = 1; if (step === 1 && u >= BLOOM) { step = 2; sfx('reine'); buzz(60); jolt = slow ? 0 : 12; e.classList.add('eclot'); } if (step === 2 && u >= CROWN) { step = 3; sfx('sacre'); buzz(30); } if (step === 3 && u >= END) { step = 4; e.classList.add('fin'); }
    g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = 'source-over'; jolt *= exp(-7 * dt); if (jolt > 0.2) g.translate(sin(now * 0.071) * jolt, cos(now * 0.093) * jolt);
    const night = u < 0 ? 0 : smooth((u - 0.5) / 1.1); sky(t, night, u < 0 ? by : by + (cy - by) * night); floorOf(t, smooth((u - 1.15) / 0.9), h * 0.52);

    // --- le paquet
    if (u < 1.7) {
      const away = cl((u - 0.62) / 0.6) ** 2, y = by + away * h * 0.68, puls = 0.5 + 0.5 * sin(t * 2.2), al = 1 - away;
      add(); spot('#ffb52e', bx, y, B * (0.95 + 0.06 * puls + 0.5 * k), (0.55 + 0.3 * k) * al); spot('#ff7aa8', bx, y, B * 1.25, 0.35 * al); beams(bx, y, 12, B * (1.15 + 0.7 * k), (0.2 + 0.28 * k) * al, t * 0.25 + k * k * 1.4, 0.09, '#ffd76a'); plain();
      hearts(t, 1 - smooth(u / 0.5) * (u > 0 ? 1 : 0), smooth(k * 1.05), bx, by, B);
      // une traîne de lumière tourne autour du paquet, d'abord derrière puis devant
      const belt = (front: boolean) => { add(); for (let n = 0; n < 2; n++) for (let i = 0; i < 34; i++) { const q = t * (1.5 + 3 * k) + n * PI - i * 0.052, s = sin(q); if (s > 0 !== front) continue; const f = 1 - i / 34, x = bx + cos(q) * B * 0.72, Y = y + B * 0.04 + s * B * 0.2 - cos(q) * B * 0.1; spot('#ffd76a', x, Y, 3 + 9 * f, f * 0.8 * al); if (!i) twinkle(x, Y, 13 + 8 * k, al, '#ffffff'); } plain(); };
      belt(false); const beat = exp(-9 * max(0, c - (KNOCKS[knocked - 1] ?? 9))) * (tap ? 1 : 0), bob = tap ? 0 : sin(t * 1.9);
      g.fillStyle = 'rgba(40,0,20,.4)'; g.globalAlpha = al; g.beginPath(); g.ellipse(bx, y + B * 0.52, B * (0.44 - 0.02 * bob), B * 0.055, 0, 0, 7); g.fill(); g.globalAlpha = 1;
      if (u < 0) { g.save(); g.translate(bx, y + B * 0.52 - (bob + 1) * 4 - beat * (9 + 2.5 * knocked)); g.rotate(sin(t * 47) * 0.05 * (beat + 0.35 * k * k) + 0.018 * sin(t * 1.4)); g.scale(1 + 0.05 * k + 0.05 * beat, 1 + 0.05 * k - 0.04 * beat + 0.012 * bob); pic(SHUT, B, true); g.restore(); if (k > 0) { // la lumière filtre sous le couvercle ; chaque coup lance un anneau et une volée d'étoiles
          add(); const m = y - B * 0.17, hum = 0.85 + 0.15 * sin(t * 21); g.save(); g.translate(bx, m); g.scale(1, 0.42); spot('#ffd76a', 0, 0, B * (0.55 + 0.2 * k), k * 0.75 * hum); spot('#fff6d8', 0, 0, B * 0.5, k * k * 0.8 * hum); g.restore();
          for (let n = 0; n < knocked; n++) { const q = (c - KNOCKS[n]) / 0.7; if (q <= 0 || q >= 1) continue; const o = 1 - (1 - q) ** 3; g.globalAlpha = (1 - q) ** 2 * 0.6; g.strokeStyle = '#ffe9a8'; g.lineWidth = 1 + 5 * (1 - q); g.beginPath(); g.ellipse(bx, m, B * (0.5 + 0.5 * o), B * (0.42 + 0.42 * o), 0, 0, 7); g.stroke(); for (let i = 0; i < 9; i++) { const a = i * 2.39996 + n * 1.3, r = B * (0.42 + (0.32 + 0.2 * ((i * 0.618) % 1)) * o); twinkle(bx + cos(a) * r, m + sin(a) * r * 0.85, (7 + 7 * ((i * 0.38) % 1)) * (1 - q * 0.6), 1 - q, i % 3 ? '#ffe28a' : '#ffffff'); } } plain(); } }
      else {
        const W = B * 0.92, l = ease(u / 0.9); g.globalAlpha = 1; g.save(); g.translate(bx, y + B * 0.52); const s = 1 + 0.16 * exp(-7 * u) * cos(u * 26); g.scale(2 - s, s); pic(CASE, W, true); g.restore();
        add(); const top = y - B * 0.02, q = g.createLinearGradient(0, top, 0, top - h * 0.62); q.addColorStop(0, 'rgba(255,240,200,.8)'); q.addColorStop(0.35, 'rgba(255,210,110,.4)'); q.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = q;
        for (let i = 0; i < 6; i++) { const f = 1 - i * 0.14, s = 0.03 * sin(t * 2.1 + i * 1.7) * W; g.globalAlpha = al * cl(u * 5) * 0.27; g.beginPath(); g.moveTo(bx - W * 0.42 * f, top + 6); g.lineTo(bx - W * 0.98 * f + s, top - h * 0.62); g.lineTo(bx + W * 0.98 * f + s, top - h * 0.62); g.lineTo(bx + W * 0.42 * f, top + 6); g.fill(); } g.save(); g.translate(bx, top); g.scale(1, 0.4); spot('#ffe9a8', 0, 0, W * 0.75, al * 0.9); g.restore(); plain();
        g.save(); g.globalAlpha = 1; g.translate(bx + l * w * 0.4, by - B * 0.2 - h * 0.86 * l); g.rotate(0.15 + l * 2.4); pic(LID, W * 1.02, false); g.restore();
      }
      if (u < 0) belt(true);
    }
    dust(t, boom ? 26 : 14 + floor(12 * k), boom ? 0.9 : 0.85);

    // --- la gerbe de l'ouverture : confettis, cœurs et étoiles
    if (u >= 0 && u < 3.4) for (let i = 0; i < 96; i++) { const a = -PI / 2 + (((i * 0.618034) % 1) - 0.5) * 2.4, v = h * (0.45 + 0.85 * ((i * 0.754878) % 1)), q = u - 0.12 * hash(i + 80), x = bx + cos(a) * v * 0.62 * (1 - exp(-2.2 * q)) + 16 * sin(q * 3 + i), y = by - B * 0.1 + sin(a) * v * 0.62 * (1 - exp(-2.6 * q)) + h * 0.13 * q * q; if (q <= 0 || y > h + 20) continue; const z = 5 + 6 * hash(i + 9); g.save(); g.globalAlpha = cl((3.4 - u) * 1.4); g.translate(x, y); if (i % 5 === 0) { g.rotate(sin(q * 3 + i) * 0.5); heart(g, z * 1.4, '#ff5d94', '#ffd6e4'); } else if (i % 5 === 1) { g.scale(z * 1.7, z * 1.7); star(g, '#fff3c4'); } else { g.rotate(i + q * 5); g.scale(1, abs(cos(q * 7 + i)) * 0.9 + 0.1); g.fillStyle = ['#ffd257', '#ffb01f', '#fff3dc'][i % 3]; g.fillRect(-z * 0.8, -z * 0.45, z * 1.6, z * 0.9); } g.restore(); }

    // --- l'orbe monte du paquet, puis éclot
    if (u > 0.15) {
      const m = smooth((u - 0.15) / (BLOOM - 0.25)), y = by - B * 0.1 + (cy - by + B * 0.1) * m, v = u - BLOOM; add();
      if (v < 0) { const r = R * (0.3 + 0.55 * m) * (1 + 0.04 * sin(t * 14)); beams(bx, y, 14, r * (2.6 + 1.6 * m), 0.4, t * 0.7, 0.07, '#ffe28a'); spot('#ffb52e', bx, y, r * 2.3, 0.8); plain(); // une bulle d'or où l'on devine déjà la reine
        const q = g.createRadialGradient(bx - r * 0.25, y - r * 0.3, r * 0.1, bx, y, r); q.addColorStop(0, '#fffbe8'); q.addColorStop(0.55, '#ffe08a'); q.addColorStop(1, '#ffad2b'); g.fillStyle = q; g.beginPath(); g.arc(bx, y, r, 0, 7); g.fill(); g.save(); g.globalAlpha = smooth((m - 0.15) / 0.5); g.translate(bx, y); fig(g, 'reine', r * 1.55); g.restore(); g.lineWidth = max(2, r * 0.05); g.strokeStyle = '#fff6d8'; g.beginPath(); g.arc(bx, y, r, 0, 7); g.stroke(); add(); spot('#fff6d8', bx, y, r * 1.5, smooth((v + 0.35) / 0.35)); for (let i = 0; i < 26; i++) { const q = (t * 1.4 + hash(i)) % 1, a = i * 2.4 + q * 3; spot('#ffe28a', bx + cos(a) * r * (3.4 - 2.6 * q), y + sin(a) * r * (3.4 - 2.6 * q), 4 + 5 * q, q); } plain(); }
      else {
        const f = ease(v / 0.5), bob = 3 * sin(t * 1.6), Y = cy + bob; beams(bx, Y, 18, R * (2.6 + 1.6 * f), 0.34 + 0.4 * exp(-3 * v), t * 0.16, 0.07, '#ffd76a'); spot('#ffb52e', bx, Y, R * 2.3, 0.6); spot('#ffd3ec', bx + cos(t * 0.6) * R * 0.3, Y + sin(t * 0.6) * R * 0.3, R * 1.9, 0.4); plain();
        g.save(); g.translate(bx, Y); g.scale(R, R); g.globalAlpha = f; const far = 1.62 + (1 - f) * 1.6; g.translate(0, 0.5); court(g, t, true, PIECES, 8, min(far, (w / 2 / R) * 0.86), 0.3, 0.58, 0.42); g.restore();
        const z = R * back(cl(v / 0.45)); if (z > 1) { drawSpin(g, b, bx, Y, z, slow ? 0 : 0.4 * sin(t * 0.9) * cl(v / 2) - 15 * exp(-2.1 * v), false); g.save(); g.translate(bx, Y); g.scale(z, z); sheen(g, t, 0.8); g.restore(); }
        g.save(); g.translate(bx, Y); g.scale(R, R); g.globalAlpha = f; g.translate(0, 0.5); court(g, t, false, PIECES, 8, min(far, (w / 2 / R) * 0.86), 0.3, 0.58, 0.42); g.restore();
        const s = u - CROWN + 0.45; if (s > 0) { const q = cl(s / 0.45), drop = (1 - q * q) * R * 0.8, set = s > 0.45 ? 0.1 * exp(-8 * (s - 0.45)) * cos((s - 0.45) * 30) : 0; g.save(); g.globalAlpha = min(1, q * 3); g.translate(bx, Y - R * 1.13 - drop - 2 * sin(t * 2)); g.scale(R * 0.36 * (1 + set), R * 0.36 * (1 - set)); g.rotate(0.03 * sin(t * 1.3)); diadem(g, t); g.restore(); if (s > 0.45 && s < 1.1) { add(); spot('#fff3c4', bx, Y - R * 1.15, R * (0.5 + s), 1 - (s - 0.45) / 0.65); plain(); } }
        if (v < 1.4) { add(); g.strokeStyle = '#fff0c0'; for (const [a, c2] of [[0, 9], [0.12, 5], [0.28, 3]]) { const q = (v - a) / 0.95; if (q > 0 && q < 1) { g.globalAlpha = (1 - q) ** 1.4; g.lineWidth = c2 * (1 - q) + 1; g.beginPath(); g.arc(bx, cy, R + max(w, h) * 0.6 * ease(q), 0, 7); g.stroke(); } } for (let i = 0; i < 60; i++) { const q = v / (0.7 + 0.7 * hash(i)); if (q >= 1) continue; const a = i * 2.39996, r = R + h * 0.34 * ((i * 0.754878) % 1) * ease(q); twinkle(bx + cos(a) * r, cy + sin(a) * r + 40 * q * q, 12 * (1 - q) * (0.5 + hash(i + 2)), 1 - q, i % 3 ? '#ffe28a' : '#ffffff'); } plain(); }
      }
    }
    const fl = u < 0 ? smooth((k - 0.93) / 0.07) * 0.5 : max(exp(-5 * u) * 0.72 * (slow ? 0 : 1), u > BLOOM ? exp(-6 * (u - BLOOM)) * 0.6 * (slow ? 0 : 1) : 0); if (fl > 0.01) { g.globalAlpha = fl; g.fillStyle = '#fff6e0'; g.fillRect(-20, -20, w + 40, h + 40); } g.globalAlpha = 1;
  };
  sfx('boite'); requestAnimationFrame(frame);
}
