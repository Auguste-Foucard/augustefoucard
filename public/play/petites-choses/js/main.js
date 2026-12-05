// Démarrage : écran, boucle, gestes, rendu en couches (encre, lumière, interface), mises à jour de l'app installée.
import { G, STAGE, tickTimers, tickCam, tickWorld, toWorld, toScreen, load, save, SAVE } from './engine.js';
import { drawFX } from './light.js';
import { ink, tickInk, NIGHT, INK, paper } from './ink.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { initUI } from './ui.js';
import { clamp, TAU, easeInOut } from './util.js';
import { director } from './story.js';

const canvas = document.getElementById('c'); const ctx = canvas.getContext('2d', { alpha: false });
const DEMO = new URLSearchParams(location.search);

// ---------- Écran ----------
let vignette = null;
function viewport() {
  const vv = window.visualViewport; let w = Math.max(document.documentElement.clientWidth || 0, innerWidth || 0, vv ? vv.width : 0); let h = Math.max(document.documentElement.clientHeight || 0, innerHeight || 0, vv ? vv.height : 0);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (standalone && screen && screen.width && screen.height) { const portrait = h >= w; const sw = portrait ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height); const sh = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height); if (Math.abs(sw - w) < 2 && sh > h && sh - h < 140) h = sh; }
  return { w: Math.round(w), h: Math.round(h) };
}
function resize() {
  const { w, h } = viewport(); G.dpr = Math.min(devicePixelRatio || 1, 2); document.documentElement.style.setProperty('--vh', h + 'px'); scrollTo(0, 0);
  canvas.width = Math.round(w * G.dpr); canvas.height = Math.round(h * G.dpr); canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  G.W = w; G.H = h; G.scale = Math.min(w / STAGE.w, h / STAGE.h); if (w > h) G.scale = Math.min(h / STAGE.h * 1.02, w / STAGE.w);
  vignette = null;
}
addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 350));
addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }, { passive: true });
resize(); setTimeout(resize, 400);

// ---------- Gestes ----------
let ptr = null;
function mk(e) { const w = toWorld(e.clientX, e.clientY); return { x: w.x, y: w.y, sx: e.clientX, sy: e.clientY, t: G.t, vx: 0, vy: 0, dx: 0, dy: 0, id: e.pointerId }; }
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock(); if (ptr) return; ptr = mk(e); try { canvas.setPointerCapture(e.pointerId); } catch { /* rien */ }
  G.touching = true; director.input('down', ptr);
});
canvas.addEventListener('pointermove', (e) => {
  if (!ptr || e.pointerId !== ptr.id) { const w = toWorld(e.clientX, e.clientY); G.hover = w; return; }
  const n = mk(e); const dt = Math.max(1 / 240, (performance.now() - (ptr.ms || performance.now() - 16)) / 1000);
  n.dx = n.x - ptr.x; n.dy = n.y - ptr.y; n.vx = ptr.vx * 0.6 + (n.dx / dt) * 0.4; n.vy = ptr.vy * 0.6 + (n.dy / dt) * 0.4; n.ms = performance.now(); n.x0 = ptr.x0 ?? ptr.x; n.y0 = ptr.y0 ?? ptr.y;
  ptr = n; director.input('move', ptr);
});
const end = (e) => { if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; G.touching = false; director.input('up', p); };
canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---------- Rendu ----------
function drawVignette() {
  if (!vignette) { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 40, 128, 128, 182); gr.addColorStop(0, 'rgba(6,6,24,0)'); gr.addColorStop(1, 'rgba(6,6,24,0.55)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); vignette = c; }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(vignette, 0, 0, canvas.width, canvas.height);
}
/** Indice de geste dessiné, discret, qui n'apparaît qu'après quelques secondes d'hésitation. */
function drawHint(h, a) {
  const z = G.cam.z; const r = 8 / z; const T = (G.t % 2.4) / 2.4; ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = 1.2 / z;
  if (h.kind === 'drag' || h.kind === 'stroke') {
    const k = easeInOut(clamp(T * 1.4, 0, 1)); const x = h.x + (h.x2 - h.x) * k, y = h.y + (h.y2 - h.y) * k; const al = a * Math.sin(Math.min(1, T * 1.25) * Math.PI);
    ctx.globalAlpha = al * 0.35; ctx.setLineDash([3 / z, 5 / z]); ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = al * 0.9; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); ctx.globalAlpha = al * 0.25; ctx.fill();
  } else {
    const k = h.kind === 'hold' ? T : (G.t % 1.6) / 1.6; ctx.globalAlpha = a * 0.8; ctx.beginPath(); ctx.arc(h.x, h.y, r, 0, TAU); ctx.stroke();
    ctx.globalAlpha = a * (1 - k) * 0.6; ctx.beginPath(); ctx.arc(h.x, h.y, r + k * 22 / z, 0, TAU); ctx.stroke();
  }
  if (h.label) { ctx.globalAlpha = a * 0.75; ctx.font = `500 ${10.5 / z}px Jost, sans-serif`; ctx.textAlign = 'center'; if ('letterSpacing' in ctx) ctx.letterSpacing = `${2.2 / z}px`; ctx.fillText(h.label.toUpperCase(), h.lx ?? h.x, h.ly ?? h.y + 26 / z); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; }
  ctx.globalAlpha = 1;
}

let last = performance.now(); let hintA = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (dt > 0.1) dt = 0.1; if (dt <= 0) return;
  G.dt = dt; G.t += dt; tickInk(G.t); tickTimers(); tickCam(dt); tickWorld(dt);
  if (!G.touching) G.idle += dt;
  director.update(dt); G.P.update(dt, G.t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = NIGHT; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const k = G.dpr * G.scale * G.cam.z; const sh = G.shake * 3; const ox = sh ? (Math.random() - 0.5) * sh : 0, oy = sh ? (Math.random() - 0.5) * sh : 0;
  ctx.setTransform(k, 0, 0, k, (G.W / 2) * G.dpr - G.cam.x * k + ox, (G.H / 2) * G.dpr - G.cam.y * k + oy); ink.scale = G.scale * G.cam.z;
  const S = G.scene;
  if (S) {
    S.draw?.(ctx);
    ctx.globalCompositeOperation = 'lighter'; S.light?.(ctx); drawFX(ctx, G.t); G.P.draw(ctx); ctx.globalCompositeOperation = 'source-over';
    S.front?.(ctx);
    const h = S.hint; const want = h && G.idle > (h.delay ?? 2.6) && !G.touching ? 1 : 0; hintA += (want - hintA) * (1 - Math.exp(-dt * (want ? 2 : 8))); if (h && hintA > 0.01) drawHint(h, hintA);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); paper(ctx, canvas.width, canvas.height, 1);
  drawVignette();
  if (G.overlay) { const ks = G.dpr * G.scale; ctx.setTransform(ks, 0, 0, ks, (G.W / 2) * G.dpr - 200 * ks, (G.H / 2) * G.dpr - 430 * ks); ink.scale = G.scale; G.overlay.draw(ctx); }
  if (G.fade > 0.003) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = G.fade; ctx.fillStyle = '#050a1f'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalAlpha = 1; }
}

// ---------- Cycle de vie ----------
load(); setHaptics(SAVE.vib); audio.on = SAVE.son;
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); audio.suspend(); } else { audio.resume(); last = performance.now(); } });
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
