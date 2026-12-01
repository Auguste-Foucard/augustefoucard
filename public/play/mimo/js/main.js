// MIMO — point d'entrée : boucle 60 i/s, entrées tactiles et souris, PWA.
import { Engine } from './engine.js';
import { Game } from './game.js';
import { UI } from './ui.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { loadMeta, saveMeta, fresh } from './state.js';
import { SHOP, levelOf } from './data.js';

const Q = new URLSearchParams(location.search); const DEMO = Q.has('demo');
const canvas = document.getElementById('c'); const meta = loadMeta();
const engine = new Engine(canvas); const ui = new UI();
const G = new Game(engine, ui, meta);
if (DEMO) demo(); else G.saveMeta = () => saveMeta(meta);
ui.init(G);
function applySettings() { const m = meta.settings; audio.setVolumes(m.music, m.sfx); setHaptics(m.haptics); m.motion = m.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches; engine.motion = m.motion; }
applySettings();

// ---------- Écran ----------
function resize() { const w = innerWidth, h = innerHeight; document.documentElement.style.setProperty('--vh', h + 'px'); engine.resize(w, h); ui.layout(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 300)); resize();

// ---------- Entrées : un seul doigt actif ----------
let active = null;
const target = () => G.mini || G.sandbox;
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock(); if (ui.blocking() || active !== null || !G.started) return; active = e.pointerId; canvas.setPointerCapture?.(e.pointerId); target().down(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== active) return; target().move(e.clientX, e.clientY); });
const up = (e) => { if (e.pointerId !== active) return; active = null; target().up(e.clientX, e.clientY); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
document.addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('pointerdown', () => audio.unlock(), { capture: true });

// ---------- Boucle ----------
let last = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  G.update(dt, T); engine.render(dt, T); engine.adapt(dt);
}
function boot() {
  document.body.classList.remove('entering'); requestAnimationFrame(frame);
  const go = () => { G.started = true; G.start(); };
  if (!meta.warned && !DEMO) ui.warning(() => { meta.warned = true; saveMeta(meta); audio.unlock(); go(); }); else go();
  if (DEMO && Q.get('mini')) setTimeout(() => G.startMini(Q.get('mini')), 600);
  if (DEMO && Q.get('sheet')) setTimeout(() => ui.open(Q.get('sheet'), Q.get('tab')), 400);
  // L'ancienne adresse (LITTLE MONSTER) avait son propre service worker : on le retire.
  navigator.serviceWorker?.getRegistrations?.().then((rs) => rs.forEach((r) => { if (r.scope.includes('little-monster-hardcore')) r.unregister(); })).catch(() => {});
}
boot();
document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); else if (audio.ctx?.state === 'suspended') audio.ctx.resume().catch(() => {}); });
addEventListener('pagehide', () => G.save());

// ---------- Démo (captures) : ?demo&day=10&h=11&pts=3000&own=all&room=atelier&trust=70&mini=boxe&mlv=2 (fresh : premier lancement) ----------
function demo() {
  const s = fresh(); s.intro = !Q.has('intro'); s.pts = +(Q.get('pts') ?? 100); s.earned = +(Q.get('earned') ?? (Q.has('fresh') ? 0 : s.pts)); s.lvl = levelOf(s.earned); s.day = +(Q.get('day') || 2); s.endless = Q.has('endless'); s.trust = +(Q.get('trust') ?? 75);
  if (Q.get('h')) s.f = (((+Q.get('h') - 6) + 24) % 24) / 24; if (Q.has('fresh')) { s.day = 1; s.intro = false; }
  const own = (Q.get('own') || '').split(',').filter(Boolean); for (const i of SHOP) if (own.includes('all') || own.includes(i.id)) s.owned[i.id] = true;
  if (Q.get('mlv')) for (const id of Object.keys(s.owned)) s.mlv[id] = +Q.get('mlv'); s.room = Q.get('room') || 'chambre';
  G.s = s; G.save = () => {}; G.saveMeta = () => {}; meta.warned = true; G.away = +(Q.get('away') || 0) * 3600000;
}
window.addEventListener('error', (e) => { try { G.save(); } catch { /* rien */ } console.error(e.error || e.message); });
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); try { G.save(); } catch { /* rien */ } setTimeout(() => location.reload(), 600); });

// ---------- Mises à jour (PWA) ----------
const VERSION = document.querySelector('meta[name="lmhc-version"]')?.content || ''; const VERSIONED = /^[0-9a-f]{10}$/.test(VERSION);
let swReg = null, updating = false, lastCheck = 0;
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !DEMO) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => (swReg = r)).catch(() => {});
async function checkUpdate() { if (!VERSIONED || updating || DEMO || !navigator.onLine) return; const now = Date.now(); if (now - lastCheck < 60000) return; lastCheck = now;
  try { swReg?.update().catch(() => {}); const r = await fetch('./version.json?t=' + now, { cache: 'no-store' }); if (!r.ok) return; const { version } = await r.json(); let tried = null; try { tried = sessionStorage.getItem('lmhc.upd'); } catch { /* indisponible */ }
    if (version && version !== VERSION && version !== tried) { if (ui.blocking() || G.mini || G.days.script) { lastCheck = 0; return; } try { sessionStorage.setItem('lmhc.upd', version); } catch { /* indisponible */ } updating = true; G.save(); location.reload(); } } catch { /* hors ligne */ } }
setInterval(() => { if (!document.hidden) checkUpdate(); }, 5 * 60000); setTimeout(checkUpdate, 6000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
window.__lm = G;
