// Aperçus animés de la boutique : chaque équipement montre son apparence et ce qu'il fait, en petite boucle 2D.
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
// Dessinés dans un canvas (aucune image à charger), seulement quand la feuille est ouverte.
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (k) => 1 - Math.pow(1 - clamp(k), 3);
const bounce = (k) => Math.abs(Math.sin(k * Math.PI));

/** Mimo en 2D : boule jaune, oreilles roses, grands yeux. sx/sy : écrasement ; rot : rotation ; mood : 'happy' | 'open' | 'wow'. */
function mimo(g, x, y, r, o = {}) {
  const { sx = 1, sy = 1, rot = 0, mood = 'happy', foam = false, curled = false } = o; const fur = foam ? '#fff0c4' : '#ffe6a8';
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(sx, sy);
  if (!curled) for (const s of [-1, 1]) { g.save(); g.translate(s * r * 0.55, -r * 0.78); g.rotate(s * 0.35); g.fillStyle = fur; g.beginPath(); g.ellipse(0, -r * 0.25, r * 0.26, r * 0.42, 0, 0, TAU); g.fill(); g.fillStyle = '#ff9ec4'; g.beginPath(); g.ellipse(0, -r * 0.22, r * 0.15, r * 0.28, 0, 0, TAU); g.fill(); g.restore(); }
  g.fillStyle = fur; g.beginPath(); g.ellipse(0, 0, r * 1.05, r, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(200,150,80,0.35)'; g.lineWidth = r * 0.06; g.stroke();
  if (foam) { g.strokeStyle = '#ff9fc4'; g.lineWidth = r * 0.05; g.setLineDash([r * 0.12, r * 0.1]); g.beginPath(); g.ellipse(0, r * 0.15, r * 0.95, r * 0.25, 0, 0, Math.PI); g.stroke(); g.setLineDash([]); }
  g.fillStyle = 'rgba(255,120,160,0.45)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * r * 0.55, r * 0.28, r * 0.17, r * 0.11, 0, 0, TAU); g.fill(); }
  g.fillStyle = '#2b1d3a'; g.strokeStyle = '#2b1d3a'; g.lineWidth = r * 0.1; g.lineCap = 'round';
  for (const s of [-1, 1]) { if (mood === 'happy') { g.beginPath(); g.arc(s * r * 0.34, r * 0.02, r * 0.14, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else { g.beginPath(); g.ellipse(s * r * 0.34, -r * 0.02, r * 0.14, r * (mood === 'wow' ? 0.2 : 0.17), 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(s * r * 0.34 - r * 0.05, -r * 0.08, r * 0.05, 0, TAU); g.fill(); g.fillStyle = '#2b1d3a'; } }
  g.lineWidth = r * 0.08; g.beginPath(); if (mood === 'wow') { g.fillStyle = '#7a2a4e'; g.ellipse(0, r * 0.32, r * 0.1, r * 0.13, 0, 0, TAU); g.fill(); } else { g.moveTo(-r * 0.14, r * 0.26); g.quadraticCurveTo(-r * 0.07, r * 0.38, 0, r * 0.28); g.quadraticCurveTo(r * 0.07, r * 0.38, r * 0.14, r * 0.26); g.stroke(); }
  g.restore();
}
const floor = (g, w, h, y, c = '#f3c88e') => { g.fillStyle = c; g.fillRect(0, y, w, h - y); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, y, w, 2); };
const shadow = (g, x, y, r, k = 1) => { g.fillStyle = `rgba(60,20,70,${0.18 * k})`; g.beginPath(); g.ellipse(x, y, r * k, r * 0.25 * k, 0, 0, TAU); g.fill(); };
const coinPop = (g, x, y, k) => { if (k <= 0 || k >= 1) return; g.globalAlpha = 1 - k; g.fillStyle = '#ffc93a'; g.beginPath(); g.arc(x, y - k * 18, 6, 0, TAU); g.fill(); g.fillStyle = '#e8a000'; g.fillRect(x - 1, y - k * 18 - 3, 2, 6); g.globalAlpha = 1; };
const box = (g, x, y, w, h, c, r = 3) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };

const P = {
  ballon(g, w, h, t) { const fy = h * 0.8; floor(g, w, h, fy, '#e9b77d'); const k = (t % 2.4) / 2.4;
    const bx = 30 + ease(Math.min(1, k * 2)) * (w - 70), by = fy - 10 - bounce(k * 6) * 40 * (1 - k); shadow(g, bx, fy, 10); g.fillStyle = '#ff6b6b'; g.beginPath(); g.arc(bx, by, 10, 0, TAU); g.fill(); g.fillStyle = '#ffd36b'; g.beginPath(); g.arc(bx, by, 10, -0.6 + t * 4, 0.6 + t * 4); g.lineTo(bx, by); g.fill();
    const mx = 30 + ease(clamp((k - 0.15) * 1.6)) * (w - 95); shadow(g, mx, fy, 20); mimo(g, mx, fy - 20 - bounce(t * 5) * 4, 20, { mood: 'open' }); },
  sac(g, w, h, t) { const fy = h * 0.86; floor(g, w, h, fy); const k = (t % 1.6) / 1.6; const th = Math.sin(k * TAU) * Math.exp(-k * 1.5) * 0.45; const px = w / 2, py = fy - 4;
    box(g, px - 20, fy - 8, 40, 9, '#ff6b6b', 4); g.strokeStyle = '#c8ccd6'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20; const sx = Math.sin(th) * a * 24, sy = -a * 24; g.lineTo(px + sx + Math.sin(a * 30) * 5, py + sy); } g.stroke();
    const cx = px + Math.sin(th) * 46, cy = py - Math.cos(th) * 46; const hit = k < 0.12; mimo(g, cx, cy, 20, { foam: true, rot: th, sx: hit ? 0.82 : 1, sy: hit ? 1.12 : 1, mood: hit ? 'wow' : 'happy' });
    const gx = hit ? cx - 30 : 10 - Math.min(1, (k - 0.12) * 3) * 30 + (k > 0.8 ? (k - 0.8) * 150 : 0); g.fillStyle = '#ff4d6d'; g.beginPath(); g.ellipse(gx, cy, 13, 11, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.fillRect(gx - 26, cy - 7, 12, 14); },
  mannequin(g, w, h, t) { const fy = h * 0.88; floor(g, w, h, fy, '#d8d2c8'); const k = (t % 2.6) / 2.6; const cx = w * 0.42; const wood = '#f0cf9a';
    box(g, cx - 12, fy - 60, 24, 30, wood, 6); box(g, cx - 11, fy - 32, 22, 16, wood, 6); g.fillStyle = wood; g.beginPath(); g.arc(cx, fy - 70, 10, 0, TAU); g.fill(); box(g, cx - 10, fy - 16, 7, 16, wood, 3); box(g, cx + 3, fy - 16, 7, 16, wood, 3); box(g, cx - 22, fy - 58, 8, 24, wood, 4);
    const fall = clamp((k - 0.3) * 2.5); const ax = cx + 18 + fall * 34, ay = fy - 56 + ease(fall) * 46 - bounce(clamp((k - 0.7) * 3)) * 8 * (k > 0.7 ? 1 : 0); g.save(); g.translate(ax, ay); g.rotate(fall * 2.2); box(g, -4, 0, 8, 24, wood, 4); g.restore();
    if (k > 0.28 && k < 0.4) { g.strokeStyle = '#5a3418'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + 10, fy - 58); g.lineTo(cx + 16, fy - 52); g.stroke(); }
    mimo(g, w * 0.82, fy - 18, 16, { mood: k > 0.35 && k < 0.7 ? 'wow' : 'happy' }); },
  panier(g, w, h, t) { const fy = h * 0.88; floor(g, w, h, fy); const k = (t % 2) / 2; const hx = w * 0.76, hy = h * 0.34;
    g.fillStyle = '#fff'; g.fillRect(hx + 22, hy - 26, 5, 40); g.fillStyle = '#7fb8ff'; g.fillRect(hx + 25, hy, 4, fy - hy);
    const x0 = 30, y0 = fy - 18; const T = clamp(k / 0.6); const bx = x0 + (hx - x0) * T, by = y0 + (hy - y0) * T - Math.sin(T * Math.PI) * 30 + (k > 0.6 ? (k - 0.6) * 160 : 0); const sq = k > 0.58 && k < 0.66;
    mimo(g, bx, Math.min(by, fy - 14), 13, { rot: T * 6, sx: sq ? 1.15 : 1, sy: sq ? 0.85 : 1, mood: 'open' });
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(hx + i * 5, hy); g.lineTo(hx + i * 3.5 + (sq ? Math.sin(t * 40) * 2 : 0), hy + 18); g.stroke(); } g.strokeStyle = '#ff6a2a'; g.lineWidth = 3; g.beginPath(); g.ellipse(hx, hy, 17, 4, 0, 0, TAU); g.stroke(); },
  marteau(g, w, h, t) { const fy = h * 0.82; floor(g, w, h, fy, '#d8d2c8'); const k = (t % 1.2) / 1.2; box(g, w * 0.25, fy - 22, w * 0.5, 22, '#f0cf9a', 4);
    const crack = Math.floor(t / 1.2) % 4; g.strokeStyle = '#5a3418'; g.lineWidth = 2; for (let i = 0; i < crack; i++) { g.beginPath(); g.moveTo(w * 0.5 - 4 + i * 5, fy - 22); g.lineTo(w * 0.5 + i * 4, fy - 12); g.lineTo(w * 0.5 - 3 + i * 6, fy - 4); g.stroke(); }
    const a = k < 0.6 ? -1.2 * ease(k / 0.6) : -1.2 + ease((k - 0.6) / 0.12) * 1.35; g.save(); g.translate(w * 0.72, fy - 24); g.rotate(a); box(g, -3, -4, 6, -50, '#c98a4a'); box(g, -14, -60, 28, 14, '#9aa4b8', 4); g.restore();
    if (k > 0.7 && k < 0.85) { g.fillStyle = '#e8c08a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(w * 0.5 + (i - 2) * 8, fy - 26 - (k - 0.7) * 120 * (1 + i % 2), 2.5, 0, TAU); g.fill(); } } },
  batte(g, w, h, t) { const fy = h * 0.86; floor(g, w, h, fy, '#8fe08a'); const k = (t % 2.2) / 2.2; const pv = { x: w * 0.22, y: fy - 12 };
    box(g, w * 0.82, fy - 28, 26, 26, '#4a8dff', 5); g.fillStyle = '#2b2b3a'; g.beginPath(); g.arc(w * 0.82 + 4, fy - 20, 7, 0, TAU); g.fill();
    const a = k < 0.42 ? 2.6 : 2.6 - ease((k - 0.42) / 0.12) * 2.4; g.save(); g.translate(pv.x, pv.y); g.rotate(-a); box(g, 0, -3, 56, 7, '#e0a860', 3); box(g, 0, -3, 14, 7, '#ff6fae', 3); g.restore();
    let bx, by; if (k < 0.48) { const T = k / 0.48; bx = w * 0.82 - T * (w * 0.82 - pv.x - 4); by = fy - 24 - T * 30; } else { const T = (k - 0.48) / 0.52; bx = pv.x + 4 + T * (w * 0.75); by = fy - 54 - Math.sin(T * Math.PI) * 30 + T * 10; }
    mimo(g, bx, by, 11, { rot: k * 20, mood: k > 0.48 ? 'open' : 'happy', sx: k > 0.48 && k < 0.53 ? 0.75 : 1, sy: k > 0.48 && k < 0.53 ? 1.2 : 1 }); },
  quilles(g, w, h, t) { g.fillStyle = '#5a3a72'; g.fillRect(0, 0, w, h); const k = (t % 2.6) / 2.6; g.fillStyle = '#f2c98e'; g.beginPath(); g.moveTo(w * 0.36, 8); g.lineTo(w * 0.64, 8); g.lineTo(w * 0.92, h); g.lineTo(w * 0.08, h); g.fill();
    const hit = k > 0.55; const pins = [[0, 0], [-1, 1], [1, 1], [-2, 2], [0, 2], [2, 2]]; for (const [i, j] of pins) { const x = w / 2 + i * 9 * (1 + j * 0.08), y = 24 + (2 - j) * 7; const f = hit ? clamp((k - 0.55 - j * 0.03) * 5) : 0; g.save(); g.translate(x + f * i * 6, y + 8); g.rotate(f * (i || 1) * 1.3); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -8, 3.5, 8, 0, 0, TAU); g.fill(); g.fillStyle = '#ff4d6d'; g.fillRect(-3, -11, 6, 2); g.restore(); }
    const T = clamp(k / 0.6); const s = 1 - T * 0.65; mimo(g, w / 2 + Math.sin(T * 2) * 4, h - 18 - T * (h - 52), 16 * s, { curled: true, rot: T * 14, mood: 'happy' }); },
  cage(g, w, h, t) { const fy = h * 0.9; g.fillStyle = '#8fe08a'; g.fillRect(0, h * 0.5, w, h); const k = (t % 2.2) / 2.2; const gx = w * 0.18, gw = w * 0.64, gy = h * 0.12, gh = h * 0.38;
    g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 1; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(gx + (gw * i) / 8, gy); g.lineTo(gx + (gw * i) / 8, gy + gh); g.stroke(); } for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(gx, gy + (gh * i) / 4); g.lineTo(gx + gw, gy + (gh * i) / 4); g.stroke(); }
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.moveTo(gx, gy + gh); g.lineTo(gx, gy); g.lineTo(gx + gw, gy); g.lineTo(gx + gw, gy + gh); g.stroke();
    const tx = gx + gw - 14, ty = gy + 12; g.strokeStyle = '#ff4d6d'; g.lineWidth = 3; g.beginPath(); g.arc(tx, ty, 9 + (k > 0.62 ? Math.sin(t * 30) * 2 : 0), 0, TAU); g.stroke();
    const T = clamp(k / 0.62); const s = 1 - T * 0.6; mimo(g, w * 0.45 + (tx - w * 0.45) * T, fy - 14 + (ty - fy + 14) * T - Math.sin(T * Math.PI) * 18, 14 * s, { rot: T * 10, mood: 'open' }); },
  presse(g, w, h, t) { const fy = h * 0.88; floor(g, w, h, fy, '#d8d2c8'); const k = (t % 2.4) / 2.4; const cx = w * 0.45; const down = k < 0.45 ? ease(k / 0.45) : k < 0.65 ? 1 : 1 - ease((k - 0.65) / 0.35);
    g.fillStyle = '#5a8adf'; g.fillRect(cx - 34, 8, 8, fy - 8); g.fillRect(cx + 26, 8, 8, fy - 8); g.fillRect(cx - 38, 6, 76, 10); const blockH = 22 * (1 - clamp((down - 0.6) / 0.4) * 0.7);
    box(g, cx - 14 - (22 - blockH) * 0.4, fy - blockH, 28 + (22 - blockH) * 0.8, blockH, '#f0cf9a', 4); const ry = 16 + down * (fy - blockH - 16 - 10); g.fillStyle = '#d8dce6'; g.fillRect(cx - 4, 16, 8, ry - 16); box(g, cx - 22, ry, 44, 10, '#6a7488', 3);
    g.fillStyle = '#ff3d3d'; g.beginPath(); g.arc(cx + 30, fy - 34, 5, 0, TAU); g.fill(); mimo(g, w * 0.84, fy - 16, 15, { mood: down > 0.9 ? 'wow' : 'happy' }); },
  boule(g, w, h, t) { const fy = h * 0.9; floor(g, w, h, fy, '#d8d2c8'); const k = (t % 2.6) / 2.6; const ax = w * 0.3, ay = 8; const th = k < 0.25 ? 1.1 : 1.1 - ease((k - 0.25) / 0.25) * 1.5 + (k > 0.5 ? Math.sin((k - 0.5) * 12) * 0.12 * (1 - k) : 0); const L = h * 0.62;
    g.fillStyle = '#ffd36b'; g.fillRect(ax - 30, ay - 4, 60, 8); const bx = ax - Math.sin(th) * L, by = ay + Math.cos(th) * L; g.strokeStyle = '#8a8e9a'; g.lineWidth = 2; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]);
    const hit = k > 0.48; for (let i = 0; i < 3; i++) for (let j = 0; j <= i; j++) { const fx = w * 0.56 + i * 14 - j * 0, fyb = fy - (j + 1) * 13; const fly = hit ? clamp((k - 0.48) * 2.5) : 0; box(g, fx + fly * (20 + i * 15), fyb - fly * (30 - j * 6) + fly * fly * 60, 13, 12, ['#ffb07a', '#9fd8ff', '#ffd36b'][(i + j) % 3], 2); }
    g.fillStyle = '#4a4e5a'; g.beginPath(); g.arc(bx, by, 13, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.arc(bx - 4, by - 4, 4, 0, TAU); g.fill(); },
  convoyeur(g, w, h, t) { const fy = h * 0.7; g.fillStyle = '#e8ecf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2b3a'; g.beginPath(); g.roundRect(8, fy, w - 16, 12, 6); g.fill(); g.fillStyle = '#ff9f43'; for (let i = 0; i < 12; i++) { const x = 8 + ((i * 18 + t * 40) % (w - 16)); g.fillRect(x, fy + 1, 8, 3); }
    box(g, 10, fy - 40, 24, 22, '#2f5fa8', 3); box(g, w - 38, fy - 8, 30, 30, '#ff7a3a', 3); for (let i = 0; i < 3; i++) { const x = 30 + ((t * 40 + i * 45) % (w - 70)); box(g, x, fy - 14, 14, 14, '#c98a4a', 2); } const k = (t * 40) % 45 / 45; coinPop(g, w - 24, fy - 16, k); },
  presse_auto(g, w, h, t) { const fy = h * 0.72; g.fillStyle = '#e8ecf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2b3a'; g.beginPath(); g.roundRect(6, fy, w - 12, 10, 5); g.fill(); const cx = w * 0.5; const k = (t % 1.2) / 1.2; const down = k < 0.2 ? ease(k / 0.2) : k < 0.3 ? 1 : 1 - ease((k - 0.3) / 0.3);
    g.fillStyle = '#b8304a'; g.fillRect(cx - 24, 6, 6, fy - 6); g.fillRect(cx + 18, 6, 6, fy - 6); g.fillRect(cx - 26, 4, 52, 9); for (let i = 0; i < 4; i++) { const x = ((t * 30 + i * 40) % (w + 20)) - 20; const done = x > cx - 4; box(g, x, fy - 12, 14, 12, done ? '#ffd36b' : '#c98a4a', done ? 6 : 2); if (done) { g.fillStyle = '#fff'; g.fillRect(x + 4, fy - 8, 6, 2); } }
    const ry = 13 + down * (fy - 12 - 13 - 6); g.fillStyle = '#d8dce6'; g.fillRect(cx - 3, 13, 6, ry - 13); box(g, cx - 14, ry, 28, 6, '#6a7488', 2); g.fillStyle = k < 0.5 ? '#9fe39a' : '#ff6b6b'; g.beginPath(); g.arc(cx + 30, 18, 4, 0, TAU); g.fill(); },
};

/** Dessine l'aperçu id dans le canvas cv au temps t (secondes). */
export function drawPreview(cv, id, t) {
  const g = cv.getContext('2d'); const dpr = cv._dpr || 1; let w = cv.width / dpr, h = cv.height / dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (w < 140) { const k = w / 150; g.scale(k, k); w = 150; h = h / k; } // petites vignettes : même dessin, réduit
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#fff7fb'); bg.addColorStop(1, '#ffeaf3'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  try { P[id]?.(g, w, h, t); } catch { /* aperçu indisponible */ }
}
export function initCanvas(cv) { const dpr = Math.min(2, window.devicePixelRatio || 1); const w = cv.clientWidth || 150, h = cv.clientHeight || 96; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv._dpr = dpr; }
