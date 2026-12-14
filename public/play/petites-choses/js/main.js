// Démarrage : écran, boucle, gestes, rendu en couches (encre, lumière, interface), mises à jour de l'app installée.
import { G, STAGE, tickTimers, tickCam, tickWorld, toWorld, toScreen, load, save, SAVE, view, viewSafe } from './engine.js';
import { drawFX, glow } from './light.js';
import { ink, tickInk, NIGHT, INK, paper } from './ink.js';
import { audio } from './audio.js';
import './air.js'; // l'air principal du jeu
import { setHaptics } from './haptics.js';
import { initUI } from './ui.js';
import { clamp, TAU, easeInOut } from './util.js';
import { director } from './story.js';
import { tone } from './vie.js';

const canvas = document.getElementById('c'); const ctx = canvas.getContext('2d', { alpha: false });
const DEMO = new URLSearchParams(location.search); const HOLE = DEMO.get('hole') ? '#ff00ff' : null; /* (test : rend visible tout pixel qu'aucun décor ne couvre) */

// ---------- Écran ----------
let vignette = null;
function viewport() {
  const vv = window.visualViewport; let w = Math.max(document.documentElement.clientWidth || 0, innerWidth || 0, vv ? vv.width : 0); let h = Math.max(document.documentElement.clientHeight || 0, innerHeight || 0, vv ? vv.height : 0);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (standalone && screen && screen.width && screen.height) { const portrait = h >= w; const sw = portrait ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height); const sh = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height); if (Math.abs(sw - w) < 2 && sh > h && sh - h < 140) h = sh; }
  return { w: Math.round(w), h: Math.round(h) };
}
/* La plus grande hauteur que l'écran puisse montrer : sous les barres de Safari (translucides : on voit à travers),
   derrière l'indicateur d'accueil. Le canevas la couvre toujours ; la mise en page, elle, reste dans la zone visible. */
let probe = null;
function largeH() {
  try { if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:100vh;visibility:hidden;pointer-events:none;'; probe.style.height = 'calc(100lvh + env(safe-area-inset-bottom, 0px))'; if (!probe.style.height) probe.style.height = '100lvh'; if (!probe.style.height) probe.style.height = '100vh'; document.body.appendChild(probe); }
    return probe.getBoundingClientRect().height || 0; } catch { return 0; }
}
function resize() {
  const { w, h } = viewport(); G.dpr = Math.min(devicePixelRatio || 1, 2); document.documentElement.style.setProperty('--vh', h + 'px'); scrollTo(0, 0);
  let full = Math.max(h, Math.round(largeH())); const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (standalone && screen?.height && h >= w) full = Math.max(full, Math.max(screen.width, screen.height)); /* l'app installée : tout l'écran, quoi que dise innerHeight */
  const XH = DEMO.get('padb'); if (XH) full = h + +XH; /* (test : simule une bande cachée sous la zone utile) */
  full = Math.min(full, h + 260);
  canvas.width = Math.round(w * G.dpr); canvas.height = Math.round(full * G.dpr); canvas.style.width = w + 'px'; canvas.style.height = full + 'px';
  G.W = w; G.H = h; G.HX = full - h; G.scale = Math.min(w / STAGE.w, h / STAGE.h); if (w > h) G.scale = Math.min(h / STAGE.h * 1.02, w / STAGE.w);
  vignette = null;
}
addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 350));
addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }, { passive: true });
resize(); setTimeout(resize, 400);

// ---------- Gestes ----------
let ptr = null;
function mk(e) { const w = toWorld(e.clientX, e.clientY); return { x: w.x, y: w.y, sx: e.clientX, sy: e.clientY, t: G.t, vx: 0, vy: 0, dx: 0, dy: 0, id: e.pointerId }; }
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  /* un toucher resté « collé » (iOS avale parfois la fin d'un geste : notification, geste système, retour d'arrière-plan) ne doit jamais bloquer les suivants */
  if (ptr && (e.isPrimary || performance.now() - (ptr.seen || 0) > 700)) release();
  if (ptr) return; ptr = mk(e); ptr.seen = performance.now(); ptr.sx0 = ptr.sx; ptr.sy0 = ptr.sy; ptr.game = !ffFree(); /* un toucher né pendant une interaction lui appartient jusqu'au bout */ try { canvas.setPointerCapture(e.pointerId); } catch { /* rien */ }
  G.touching = true; G.ptr = ptr; director.input('down', ptr);
});
function release() { if (!ptr) return; const p = ptr; ptr = null; G.ptr = null; G.touching = false; director.input('up', p); }
canvas.addEventListener('pointermove', (e) => {
  if (!ptr || e.pointerId !== ptr.id) { const w = toWorld(e.clientX, e.clientY); G.hover = w; return; }
  const n = mk(e); const dt = Math.max(1 / 240, (performance.now() - (ptr.ms || performance.now() - 16)) / 1000);
  n.dx = n.x - ptr.x; n.dy = n.y - ptr.y; n.vx = ptr.vx * 0.6 + (n.dx / dt) * 0.4; n.vy = ptr.vy * 0.6 + (n.dy / dt) * 0.4; n.ms = performance.now(); n.x0 = ptr.x0 ?? ptr.x; n.y0 = ptr.y0 ?? ptr.y;
  n.sx0 = ptr.sx0; n.sy0 = ptr.sy0; n.game = ptr.game || Math.hypot(n.sx - n.sx0, n.sy - n.sy0) > 18; /* le doigt a glissé : c'est un geste, pas une attente */
  n.seen = performance.now(); ptr = n; G.ptr = n; director.input('move', ptr);
});
const end = (e) => { if (!ptr || e.pointerId !== ptr.id) return; release(); };
canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end); canvas.addEventListener('lostpointercapture', end);
addEventListener('blur', release); addEventListener('pagehide', release); document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---------- Rendu ----------
function drawVignette() {
  if (!vignette) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 40, 128, 128, 182); gr.addColorStop(0, 'rgba(6,6,24,0)'); gr.addColorStop(1, 'rgba(6,6,24,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); vignette = c; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(vignette, 0, 0, canvas.width, canvas.height);
}
/**
 * Aide progressive, toujours discrète, dans le trait du jeu :
 *  - dès qu'une interaction est possible : un repère léger sur l'élément (une onde qui pulse ; pour un glissé, une petite
 *    flèche tracée à la craie qui montre le sens) ; il s'efface dès que le joueur commence le bon geste ;
 *  - 3 s sans rien faire : l'élément scintille et un halo respire ;
 *  - 6 s : quelques mots manuscrits, tout près ;
 *  - 10 s : un doigt fantôme mime le geste.
 * S'il touche au mauvais endroit, toute l'aide arrive dès qu'il relève le doigt. G.nudge (0..1) permet aux scènes
 * d'ajouter leurs propres invitations dans le décor (la sonnerie qui vibre, un coin de papier qui se soulève…).
 */
export const HINT_STAGES = [3, 3, 10, 6]; // scintillement, halo, doigt fantôme, mots
/* Lecture du joueur, par interaction : il tâtonne (touche à côté) → l'aide complète tout de suite ; il a compris (a
 * commencé le bon geste près de l'élément) → le repère disparaît et l'aide ne revient que s'il s'arrête de nouveau. */
const HS = { sig: null, age: 0, fumble: 0, tries: 0, solved: 0, fumbleAt: -99 }; G.HS = HS;
function hintPace(h) { if (!h) return 1; return clamp(h.pace ?? 1, 0.5, 1) * (HS.tries > 0 ? 1.25 : 1); }
function hintTime(h, dt) {
  const sig = h ? (h.key ?? h.kind + '|' + (h.label || '')) : null;
  /* même geste mais l'élément a sauté ailleurs (deux glissés « vers le haut » à la suite) : c'est une nouvelle interaction */
  const jump = h && HS.px != null && Math.hypot(h.x - HS.px, h.y - HS.py) > 90; if (h) { HS.px = h.x; HS.py = h.y; } else HS.px = null;
  if (sig !== HS.sig || jump) { if (HS.sig && HS.age > 0.5) HS.solved++; HS.sig = sig; HS.age = 0; HS.fumble = 0; HS.tries = 0; HS.fumbleAt = -99; }
  if (!h) return 0; HS.age += dt; return Math.min(HS.age, G.idle) + Math.min(8, HS.fumble * 3);
}
/** Appelé à chaque pression : près de l'élément → essai (il a compris) ; ailleurs → tâtonnement. */
G.hintTouch = (p) => hintTouch(p);
export function hintTouch(p) {
  const h = G.scene?.hint; if (!h || !p) return; const z = G.cam?.z || 1;
  let d; if (h.x2 != null) { const vx = h.x2 - h.x, vy = h.y2 - h.y, L = vx * vx + vy * vy || 1; const u = clamp(((p.x - h.x) * vx + (p.y - h.y) * vy) / L, 0, 1); d = Math.hypot(p.x - (h.x + vx * u), p.y - (h.y + vy * u)); } else d = Math.hypot(p.x - h.x, p.y - h.y);
  /* any : le geste se fait n'importe où (sauter, peindre le ciel…) ; explore : toucher ailleurs fait partie du jeu */
  if (h.any || d < (h.r ?? 80) / Math.sqrt(z)) { HS.tries++; HS.fumble = 0; HS.fumbleAt = -99; } else if (!h.explore) { HS.fumble++; HS.fumbleAt = G.t; }
}
/** Le repère immédiat : une onde qui pulse sur l'élément, et pour un glissé une petite flèche à la craie dans le sens du geste. */
function drawCue(h, a) {
  const z = G.cam.z; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = (G.t % 1.8) / 1.8; ctx.globalAlpha = a * 0.5 * (1 - u); ctx.strokeStyle = INK; ctx.lineWidth = 1.3 / z; ctx.beginPath(); ctx.arc(h.x, h.y, (8 + u * 24) / z, 0, TAU); ctx.stroke();
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, h.x, h.y, 22 / z, 42, a * 0.12 * (0.7 + 0.3 * Math.sin(G.t * 3.4))); ctx.globalCompositeOperation = 'source-over';
  if ((h.kind === 'drag' || h.kind === 'stroke') && h.x2 != null) {
    const dx = h.x2 - h.x, dy = h.y2 - h.y, L = Math.hypot(dx, dy) || 1; const ux = dx / L, uy = dy / L; const nx = -uy, ny = ux;
    const s0 = Math.min(18 / z, L * 0.2), s1 = Math.max(s0 + 10 / z, L - 10 / z); const bow = Math.min(10 / z, L * 0.08) * Math.sin(G.t * 0.9 + 1);
    const ax = h.x + ux * s0, ay = h.y + uy * s0, bx = h.x + ux * s1, by = h.y + uy * s1, cx = (ax + bx) / 2 + nx * bow, cy = (ay + by) / 2 + ny * bow;
    ctx.globalAlpha = a * 0.55; ctx.strokeStyle = INK; ctx.lineWidth = 1.7 / z; ctx.setLineDash([7 / z, 6 / z]); ctx.lineDashOffset = -(G.t * 26) / z;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cx, cy, bx, by); ctx.stroke(); ctx.setLineDash([]);
    const ex = bx - cx, ey = by - cy, el = Math.hypot(ex, ey) || 1; const hx = ex / el, hy = ey / el; const hl = 9 / z;
    ctx.globalAlpha = a * 0.7; ctx.lineWidth = 1.9 / z; ctx.beginPath(); ctx.moveTo(bx - hx * hl - hy * hl * 0.62, by - hy * hl + hx * hl * 0.62); ctx.lineTo(bx + hx * 1.5 / z, by + hy * 1.5 / z); ctx.lineTo(bx - hx * hl + hy * hl * 0.62, by - hy * hl - hx * hl * 0.62); ctx.stroke();
  } else if (h.kind === 'hold') { const k = (G.t % 2) / 2; ctx.globalAlpha = a * 0.55; ctx.strokeStyle = INK; ctx.lineWidth = 1.6 / z; ctx.beginPath(); ctx.arc(h.x, h.y, 14 / z, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function drawHint(h, a, ht) {
  const z = G.cam.z; const r = 9 / z; const T = (G.t % 2.6) / 2.6; ctx.lineCap = 'round'; const P = hintPace(h); const S = HINT_STAGES.map((v) => v * P);
  // les mots : seulement si nécessaire (il a tâtonné plusieurs fois, ou il est resté très longtemps sans rien trouver), jamais s'il a déjà compris le geste
  const wrong = HS.fumble >= 1 ? clamp((G.t - HS.fumbleAt - 0.2) / 0.7, 0, 1) : 0; /* il a touché à côté : on lui montre tout de suite */
  const s4 = h.label ? Math.max(clamp((ht - S[3]) / 0.8, 0, 1), wrong) * a : 0;
  const st = (i) => Math.max(clamp((ht - S[i]) / 1.2, 0, 1), wrong) * a; const s1 = st(0), s2 = st(1), s3 = st(2);
  const tx0 = h.x, ty0 = h.y;
  // 1. scintillement : trois éclats qui tournent lentement autour de l'élément
  if (s1 > 0.01) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, tx0, ty0, 30 / z, 42, s1 * 0.12 * (0.7 + 0.3 * Math.sin(G.t * 1.7)));
    for (let i = 0; i < 3; i++) { const an = G.t * 0.7 + i * 2.1, rr = (16 + 6 * Math.sin(G.t * 1.3 + i)) / z; const tw = Math.max(0, Math.sin(G.t * 2.3 + i * 1.9)); const x = tx0 + Math.cos(an) * rr, y = ty0 + Math.sin(an) * rr * 0.8;
      glow(ctx, x, y, 7 / z, 46, s1 * 0.5 * tw); ctx.globalAlpha = s1 * 0.7 * tw; ctx.strokeStyle = INK; ctx.lineWidth = 0.8 / z; const q = 3.2 * tw / z; ctx.beginPath(); ctx.moveTo(x - q, y); ctx.lineTo(x + q, y); ctx.moveTo(x, y - q); ctx.lineTo(x, y + q); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over'; }
  // 2. halo qui respire, et une onde lente
  if (s2 > 0.01) { const br = 0.6 + 0.4 * Math.sin(G.t * 2.2); ctx.globalCompositeOperation = 'lighter'; glow(ctx, tx0, ty0, 46 / z, 42, s2 * 0.2 * br); ctx.globalCompositeOperation = 'source-over';
    const u = (G.t % 2.4) / 2.4; ctx.globalAlpha = s2 * 0.35 * (1 - u); ctx.strokeStyle = INK; ctx.lineWidth = 1 / z; ctx.beginPath(); ctx.arc(tx0, ty0, (12 + u * 30) / z, 0, TAU); ctx.stroke(); }
  // 3. doigt fantôme : un bout de doigt lumineux mime le geste
  const dot = (x, y, al, rr = r) => { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, rr * 3.4, 42, al * 0.5); ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = al * 0.75; ctx.strokeStyle = INK; ctx.lineWidth = 1.2 / z; ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.stroke(); ctx.globalAlpha = al * 0.18; ctx.fillStyle = INK; ctx.fill(); };
  let ly = h.y; const g = s3 * 0.85;
  if (h.kind === 'drag' || h.kind === 'stroke') {
    if (g > 0.01) { const press = clamp(T / 0.14, 0, 1); const k = easeInOut(clamp((T - 0.14) / 0.56, 0, 1)); const x = h.x + (h.x2 - h.x) * k, y = h.y + (h.y2 - h.y) * k; const al = g * (T < 0.8 ? 1 : 1 - (T - 0.8) / 0.2) * press;
      ctx.globalCompositeOperation = 'lighter'; for (let i = 1; i <= 10; i++) { const uu = Math.max(0, k - i * 0.045); if (uu <= 0) break; glow(ctx, h.x + (h.x2 - h.x) * uu, h.y + (h.y2 - h.y) * uu, (5 - i * 0.3) / z, 42, al * 0.3 * (1 - i / 11)); } ctx.globalCompositeOperation = 'source-over';
      dot(x, y, al, r * (1.25 - press * 0.25)); }
    ly = Math.max(h.y, h.y2);
  } else if (g > 0.01) {
    const k = h.kind === 'hold' ? T : (G.t % 1.6) / 1.6; dot(h.x, h.y, g * (h.kind === 'hold' ? 1 : 0.6 + 0.4 * Math.cos(k * TAU)));
    if (h.kind === 'hold') { ctx.globalAlpha = g * 0.7; ctx.lineWidth = 1.6 / z; ctx.beginPath(); ctx.arc(h.x, h.y, r + 5 / z, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke(); }
  }
  // 4. quelques mots, écrits à la main, sans cadre, tout près de l'élément (jamais hors de l'écran)
  if (s4 > 0.01) {
    const txt = h.label; ctx.font = `${22 / z}px Caveat, cursive`; ctx.textAlign = 'center'; const tw = ctx.measureText(txt).width; const V = viewSafe(); const m = 14 / z;
    const ex = h.kind === 'drag' || h.kind === 'stroke' ? (h.x + h.x2) / 2 : h.x; const near = ly + 38 / z;
    let tx = h.lx ?? ex, ty = h.ly != null && Math.abs(h.ly - near) < 130 / z ? h.ly : near; /* un ly réglé à la main n'est gardé que s'il reste près de l'élément */
    if (ty > V.y1 - 96 / z) ty = Math.min(h.y, h.y2 ?? h.y) - 30 / z; /* pas de place dessous : on écrit au-dessus */
    tx = clamp(tx, V.x0 + tw / 2 + m, V.x1 - tw / 2 - m); ty = clamp(ty, V.y0 + 70 / z, V.y1 - 30 / z);
    const bob = Math.sin(G.t * 1.6) * 1.2 / z;
    /* un peu de nuit derrière les mots, en ovale doux (pas de cadre), pour qu'ils se lisent sur tout */
    ctx.save(); ctx.translate(tx, ty - 6 / z); ctx.scale(1, 0.3); const R = tw * 0.78; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, `rgba(6,10,32,${0.6 * s4})`); g.addColorStop(0.6, `rgba(6,10,32,${0.34 * s4})`); g.addColorStop(1, 'rgba(6,10,32,0)');
    ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill(); ctx.restore();
    ctx.globalAlpha = s4 * 0.6; ctx.fillStyle = '#060a20'; for (const [ox, oy] of [[1, 1], [-1, 1], [0, 2]]) ctx.fillText(txt, tx + ox / z, ty + bob + oy / z);
    ctx.globalAlpha = s4 * 0.95; ctx.fillStyle = INK; ctx.fillText(txt, tx, ty + bob); ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
}
// ---------- Avance rapide ----------
/* Garder le doigt posé, sans bouger, pendant un passage où le jeu n'attend rien du joueur : après une demi-seconde le
 * temps du jeu s'accélère peu à peu, jusqu'à trois fois ; on relâche, tout reprend son pas. Rien n'est sauté (les
 * répliques restent le temps d'être lues, chaque geste demandé attend toujours le joueur) et la musique, qui suit sa
 * propre horloge, ne change pas de vitesse. Dès qu'une interaction arrive, l'accéléré s'arrête et le doigt est
 * « relevé » : le geste suivant est toujours un geste voulu. Une scène peut s'y soustraire (scene.noFF) : mini-jeux
 * où l'on garde le doigt posé, passages réglés sur un morceau enregistré. */
const FF = { k: 1, held: 0, a: 0, on: false };
function ffFree() { const S = G.scene; return !!S && G.sceneName !== 'title' && !S.hint && !S.noFF && !S.busyHands && !G.overlay && !director.calm(); }
function ffTick(rdt) {
  const free = ffFree(); const flow = free && !director.busy && G.fade < 0.5;
  if (ptr && !ptr.game && flow) FF.held += rdt;
  else { if (ptr && !ptr.game && !free && FF.k > 1.25) release(); /* une interaction commence : le doigt qui accélérait ne compte pas pour elle */ else if (ptr && !free) ptr.game = true; FF.held = 0; }
  const want = FF.held > 0.5 ? 3 : 1; FF.k += (want - FF.k) * (1 - Math.exp(-rdt * (want > FF.k ? 2.4 : 14))); if (Math.abs(FF.k - want) < 0.01) FF.k = want;
  if (FF.k > 1.5 && !FF.on) { FF.on = true; SAVE.ffN = (SAVE.ffN || 0) + 1; } else if (FF.k < 1.05 && FF.on) { FF.on = false; if ((SAVE.ffN || 0) <= 4) save(); }
  FF.a += ((FF.k > 1.12 ? 1 : 0) - FF.a) * (1 - Math.exp(-rdt * 7)); G.ff = FF.k; return FF.k;
}
/* La marque de l'accéléré : trois petits chevrons à la craie, en haut à gauche ; les premières fois, trois mots avec. */
function drawFF() {
  if (FF.a < 0.02) return; const d = G.dpr; ctx.setTransform(d, 0, 0, d, 0, 0); const x = 22, y = Math.max(98, G.H * 0.12); const t = performance.now() / 1000;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 1.7;
  for (let i = 0; i < 3; i++) { const u = (t * 1.6 + i / 3) % 1; ctx.globalAlpha = FF.a * (0.3 + 0.6 * Math.sin(u * Math.PI)); const cx = x + i * 8 + u * 3; ctx.beginPath(); ctx.moveTo(cx - 3, y - 5); ctx.lineTo(cx + 2.5, y); ctx.lineTo(cx - 3, y + 5); ctx.stroke(); }
  if ((SAVE.ffN || 0) <= 3) { ctx.font = '17px Caveat, cursive'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const txt = 'en accéléré · relâche pour reprendre'; ctx.globalAlpha = FF.a * 0.5; ctx.fillStyle = '#060a20'; ctx.fillText(txt, x + 31, y + 1.5); ctx.globalAlpha = FF.a * 0.85; ctx.fillStyle = INK; ctx.fillText(txt, x + 30, y + 0.5); ctx.textBaseline = 'alphabetic'; }
  ctx.globalAlpha = 1;
}
let last = performance.now(); let hintA = 0; let cueA = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (dt > 0.1) dt = 0.1; if (dt <= 0) return;
  dt = Math.min(0.1, dt); dt = Math.min(0.2, dt * ffTick(dt)); // en accéléré, le pas reste borné (appareils lents)
  G.dt = dt; G.t += dt; tickInk(G.t); tickTimers(); tickCam(dt); tickWorld(dt);
  if (!G.touching) G.idle += dt;
  director.update(dt); G.P.update(dt, G.t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = HOLE || NIGHT; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const k = G.dpr * G.scale * G.cam.z; const sh = G.shake * 3; const ox = sh ? (Math.random() - 0.5) * sh : 0, oy = sh ? (Math.random() - 0.5) * sh : 0;
  ctx.setTransform(k, 0, 0, k, (G.W / 2) * G.dpr - G.cam.x * k + ox, (G.H / 2) * G.dpr - G.cam.y * k + oy); ink.scale = G.scale * G.cam.z;
  const S = G.scene;
  if (S) { try {
    S.draw?.(ctx);
    ctx.globalCompositeOperation = 'lighter'; S.light?.(ctx); if (S.motes) for (const m of [].concat(S.motes)) m.draw(ctx, G.t, dt, S.motesK ?? 1); drawFX(ctx, G.t); G.P.draw(ctx);
    if (G.flash > 0.01) { // l'apogée d'un bonheur : une vague de lumière qui traverse l'écran
      const f = G.flash; const at = G.flashAt || { x: G.cam.x, y: G.cam.y }; const R = 520 * (1.4 - f * 0.4); const gr = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, R);
      const fh = G.flashH ?? 42; gr.addColorStop(0, `hsla(${fh},95%,72%,${0.42 * f})`); gr.addColorStop(0.22, `hsla(${fh},90%,62%,${0.16 * f})`); gr.addColorStop(0.55, `hsla(${fh},85%,55%,${0.045 * f})`); gr.addColorStop(1, `hsla(${fh},80%,50%,0)`); ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.fillRect(at.x - R, at.y - R, R * 2, R * 2);
      G.flash = Math.max(0, f - dt * 0.7); }
    ctx.globalCompositeOperation = 'source-over';
    S.front?.(ctx);
  } catch (e) { if (!G.__drawErr) { G.__drawErr = 1; console.error('draw', G.sceneName, e); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.setLineDash([]); }
    const h = S.hint; const ht = hintTime(h, dt); const want = h && !G.touching && !G.overlay ? 1 : 0; hintA += (want - hintA) * (1 - Math.exp(-dt * (want ? 3 : 4))); const P0 = HINT_STAGES[0] * hintPace(h); G.nudge = h && !G.touching ? clamp((ht - P0) / 3, 0, 1) : Math.max(0, (G.nudge || 0) - dt * 1.6); G.hintT = ht; if (h && hintA > 0.01) { if (HS.tries === 0 && !h.noCue) { cueA = Math.min(1, cueA + dt * 2.5); } else cueA = Math.max(0, cueA - dt * 3); if (cueA > 0.01 && G.fade < 0.5) drawCue(h, cueA * hintA); drawHint(h, hintA, ht); } else cueA = Math.max(0, cueA - dt * 3);
  }
  tone(ctx, canvas.width, canvas.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0); paper(ctx, canvas.width, canvas.height, 1);
  drawVignette();
  /* si l'écran dépasse un peu le canevas (iOS : barre d'accueil, viewport raccourci), le fond de la page reprend la couleur du bas de l'image : plus de bandeau noir */
  if (now - (G.__bgT || 0) > 600) { G.__bgT = now; try { if (!G.__px) { const c = document.createElement('canvas'); c.width = c.height = 1; G.__px = c.getContext('2d', { willReadFrequently: true }); } G.__px.drawImage(canvas, Math.floor(canvas.width / 2), canvas.height - 2, 1, 1, 0, 0, 1, 1); const d = G.__px.getImageData(0, 0, 1, 1).data; const c = `rgb(${d[0]},${d[1]},${d[2]})`; document.documentElement.style.background = c; document.body.style.background = c; } catch { /* rien */ } }
  if (G.scene?.hud && !G.overlay && G.fade < 0.9) { ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0); G.scene.hud(ctx, G.W, G.H); } // le jeu de la danse : ses cercles sont en pixels de l'écran
  drawFF();
  if (G.overlay) { const ks = G.dpr * G.scale; ctx.setTransform(ks, 0, 0, ks, (G.W / 2) * G.dpr - 200 * ks, (G.H / 2) * G.dpr - 430 * ks); ink.scale = G.scale; G.overlay.draw(ctx); }
  if (G.fade > 0.003) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = G.fade; ctx.fillStyle = G.fadeColor || '#050a1f'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; }
}

// ---------- Cycle de vie ----------
load(); setHaptics(SAVE.vib); audio.on = SAVE.son;
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); audio.suspend(); } else { audio.recover(); last = performance.now(); } });
addEventListener('pagehide', save);
initUI();
document.fonts?.load('20px Schoolbell').catch(() => {}); document.fonts?.load('20px Caveat').catch(() => {}); document.fonts?.load('italic 20px "Cormorant Garamond"').catch(() => {});
(document.fonts?.ready || Promise.resolve()).then(() => { director.boot(DEMO); document.body.classList.add('ready'); requestAnimationFrame(frame); });

// ---------- Mises à jour (app installée) ----------
const VERSION = document.querySelector('meta[name="pc-version"]')?.content || ''; const VERSIONED = /^[0-9a-f]{10}$/.test(VERSION); let swReg = null; let lastCheck = 0;
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => (swReg = r)).catch(() => {});
async function checkUpdate(force = false) {
  if (!VERSIONED || DEMO.size || !navigator.onLine) return; const now = Date.now(); if (!force && now - lastCheck < 60_000) return; lastCheck = now;
  try { swReg?.update().catch(() => {}); const r = await fetch('./version.json?t=' + now, { cache: 'no-store' }); if (!r.ok) return; const { version } = await r.json();
    let tried = null; try { tried = sessionStorage.getItem('pc.upd'); } catch { /* indisponible */ }
    if (version && version !== VERSION && version !== tried && director.calm()) { try { sessionStorage.setItem('pc.upd', version); } catch { /* rien */ } save(); location.reload(); } } catch { /* hors ligne */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(true); });
setTimeout(() => checkUpdate(true), 5000);
window.__pc = { G, SAVE, audio, director, toScreen, version: VERSION };
