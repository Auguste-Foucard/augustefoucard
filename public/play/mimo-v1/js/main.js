// MIMO V1 — point d'entrée : boucle, entrées tactiles et souris (un seul doigt), installation (PWA), mises à jour.
import { Engine } from './engine.js';
import { Game, freshState } from './game.js';
import { UI } from './ui.js';
import { audio } from './audio.js';
import { setHaptics } from './haptics.js';
import { SHOP } from './data.js';

const META = 'mimov1.meta';
const Q = new URLSearchParams(location.search); const DEMO = Q.has('demo');
const loadMeta = () => { const b = { settings: { music: 0.5, sfx: 0.85, haptics: true, gore: true }, welcomed: false }; try { const m = JSON.parse(localStorage.getItem(META) || 'null'); if (m) return { ...b, ...m, settings: { ...b.settings, ...m.settings } }; } catch { /* rien */ } return b; };
const meta = loadMeta(); const saveMeta = () => { try { localStorage.setItem(META, JSON.stringify(meta)); } catch { /* rien */ } };
const canvas = document.getElementById('c'); const E = new Engine(canvas); const ui = new UI();
const G = new Game(E, ui, meta, DEMO ? demoState() : null); G.saveMeta = saveMeta; if (DEMO) { G.save = () => {}; G.saveMeta = () => {}; }
ui.init(G); audio.setVolumes(meta.settings.music, meta.settings.sfx); setHaptics(meta.settings.haptics);

function resize() { document.documentElement.style.setProperty('--vh', innerHeight + 'px'); E.resize(innerWidth, innerHeight); ui.layout(); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 300)); resize();

// Un seul doigt actif à la fois (sauf au flipper : un doigt par côté)
let active = null;
canvas.addEventListener('pointerdown', (e) => { audio.unlock(); if (ui.blocking() || !G.started) return; const mm = G.mini; if (mm?.multi) { canvas.setPointerCapture?.(e.pointerId); mm.pdown(e.pointerId, e.clientX, e.clientY); return; } if (active !== null) return; active = e.pointerId; canvas.setPointerCapture?.(e.pointerId); G.down(e.clientX, e.clientY); });
canvas.addEventListener('pointermove', (e) => { if (e.pointerId === active) G.move(e.clientX, e.clientY); });
const up = (e) => { const mm = G.mini; if (mm?.multi) { mm.pup(e.pointerId); if (e.pointerId === active) active = null; return; } if (e.pointerId !== active) return; active = null; G.up(e.clientX, e.clientY); };
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); document.addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('pointerdown', () => audio.unlock(), { capture: true });

let last = performance.now();
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; G.update(dt); E.render(dt); E.adapt(dt); }
requestAnimationFrame(frame);
const go = () => { G.started = true; G.start(); document.body.classList.remove('entering'); };
if (!meta.welcomed && !DEMO) ui.welcome(() => { meta.welcomed = true; saveMeta(); audio.unlock(); go(); }); else go();
document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(); else audio.ctx?.resume?.().catch(() => {}); });
addEventListener('pagehide', () => G.save());
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G.save(); setTimeout(() => location.reload(), 500); });

/** Démo pour captures et tests : ?demo&pts=2000&own=all&h=10&day=3&wear=0.5&flat=0.3&squeeze=0&foam=1&recycled&parts=earL,armR&x=4 */
function demoState() {
  const s = freshState(); s.pts = +(Q.get('pts') ?? s.pts); s.earned = +(Q.get('earned') ?? 0); s.day = +(Q.get('day') || 1); if (Q.get('h')) s.f = ((+Q.get('h') - 7 + 24) % 24) / 24;
  const own = (Q.get('own') || '').split(',').filter(Boolean); for (const it of SHOP) if (own.includes('all') || own.includes(it.id)) { s.owned[it.id] = true; s.lv[it.id] = +(Q.get('lv') || 1); }
  for (const k of ['wear', 'flat', 'squeeze', 'foam']) if (Q.get(k)) s.mimo[k] = +Q.get(k); if (Q.has('recycled')) { s.mimo.recycled = true; s.mimo.gen = 2; } for (const p of (Q.get('parts') || '').split(',').filter(Boolean)) s.mimo.parts[p] = false;
  if (Q.get('stock')) s.stock = +Q.get('stock'); s.disc.hello = Q.has('intro') ? 0 : 1; meta.welcomed = true; return s;
}
if (DEMO && Q.get('x')) setTimeout(() => { G.mb.x = +Q.get('x'); G.E.camTX = +Q.get('x'); G.panT = G.time + 3; }, 300);
if (DEMO && Q.get('sheet')) setTimeout(() => ui.open(Q.get('sheet'), Q.get('tab') || undefined), 500);
if (DEMO && Q.get('mini')) setTimeout(() => G.startMini(Q.get('mini')), 400);
if (DEMO && Q.get('rec')) { for (const id of ['punch', 'basket', 'baseball', 'bowling', 'flipper']) G.s.rec[id] = +Q.get('rec'); }

// PWA : service worker, vérification de version
const VERSION = document.querySelector('meta[name="mimo-version"]')?.content || ''; const VERSIONED = /^[0-9a-f]{10}$/.test(VERSION);
let swReg = null, updating = false, lastCheck = 0;
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !DEMO) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => (swReg = r)).catch(() => {});
async function checkUpdate() { if (!VERSIONED || updating || DEMO || !navigator.onLine) return; const now = Date.now(); if (now - lastCheck < 60000) return; lastCheck = now;
  try { swReg?.update().catch(() => {}); const r = await fetch('./version.json?t=' + now, { cache: 'no-store' }); if (!r.ok) return; const { version } = await r.json(); let tried = null; try { tried = sessionStorage.getItem('mimo.upd'); } catch { /* rien */ }
    if (version && version !== VERSION && version !== tried) { if (ui.blocking()) { lastCheck = 0; return; } try { sessionStorage.setItem('mimo.upd', version); } catch { /* rien */ } updating = true; G.save(); location.reload(); } } catch { /* hors ligne */ } }
setInterval(() => { if (!document.hidden) checkUpdate(); }, 5 * 60000); setTimeout(checkUpdate, 6000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
window.__mimo = G;
