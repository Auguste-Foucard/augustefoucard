// LITTLE MONSTER — point d'entrée : écran, boucle d'animation, entrées tactiles/souris, rendu.
import { clamp, damp, rand, TAU } from './util.js';
import { load, save as saveState, freshSave, freshToday, wipe, loadMeta, saveMeta } from './state.js';
import { levelPos, levelOf, FEATURES } from './data.js';
import { audio } from './audio.js';
import { setHaptics, haptic } from './haptics.js';
import { Room } from './room.js';
import { Creature } from './creature.js';
import { Brain } from './brain.js';
import { FX } from './fx.js';
import { UI } from './ui.js';
import { Game } from './game.js';
import { Cinematic } from './endings.js';
import { drawItem } from './items.js';
import { ICON } from './icons.js';

const Q = new URLSearchParams(location.search); const DEMO = Q.has('demo');
const canvas = document.getElementById('c'); const g = canvas.getContext('2d');
const meta = loadMeta();
let s = DEMO ? demoSave() : load() || freshSave();

const G = { s, meta, audio, fx: new FX(), room: new Room(), cre: new Creature(), installPrompt: null };
G.brain = new Brain(G.cre, G.room);
G.save = (now) => { if (!DEMO) saveState(G.s, now); };
G.saveMeta = () => { if (!DEMO) saveMeta(meta); };
G.applySettings = () => { const m = meta.settings; audio.setVolumes(m.music, m.sfx); setHaptics(m.haptics); G.fx.motion = m.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches; };
G.restart = () => { wipe(); try { sessionStorage.setItem('lm.fresh', '1'); } catch { /* indisponible */ } document.body.classList.add('leaving'); setTimeout(() => location.reload(), 600); };
G.ui = new UI(G); G.game = new Game(G); G.cin = new Cinematic(G);
G.game.onEnding = (kind) => G.cin.start(kind);
G.applySettings();

// ---------- Écran ----------
let W = 0, H = 0, dpr = 1;
function viewport() {
  const vv = window.visualViewport; let w = Math.max(document.documentElement.clientWidth || 0, innerWidth || 0, vv ? vv.width : 0); let h = Math.max(document.documentElement.clientHeight || 0, innerHeight || 0, vv ? vv.height : 0);
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
  if (standalone && screen?.width) { const portrait = h >= w; const sw = portrait ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height); const sh = portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height); if (Math.abs(sw - w) < 2 && sh > h && sh - h < 140) h = sh; }
  return { w: Math.round(w), h: Math.round(h) };
}
function resize() {
  const v = viewport(); W = v.w; H = v.h; dpr = Math.min(devicePixelRatio || 1, 2);
  document.documentElement.style.setProperty('--vh', H + 'px'); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  const first = !G.room.W; G.room.layout(W, H); G.cre.R = G.room.R;
  if (first) { G.cre.x = G.room.L + G.room.SW * 0.5; G.cre.y = G.room.gy; } else G.cre.x = clamp(G.cre.x, G.room.minX, G.room.maxX);
}
addEventListener('resize', resize); window.visualViewport?.addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 350)); resize(); setTimeout(resize, 400);
addEventListener('scroll', () => { if (scrollY || scrollX) scrollTo(0, 0); }, { passive: true });

// ---------- Entrées ----------
let press = null; let pointerTimer = 0;
const pos = (e) => ({ x: e.clientX, y: e.clientY });
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock(); if (G.cin.on || G.ui.blocking()) return; const p = pos(e); G.brain.pointer = p; G.ui.closeTray();
  const a = G.room.hitAnomaly(p.x, p.y); if (a) { G.game.collect(a); return; }
  if (G.game.kickBall(p.x, p.y)) return;
  if (G.cre.hit(p.x, p.y)) { press = { ...p, t: performance.now(), moved: 0, rub: 0, onCre: true, hold: 0 }; canvas.setPointerCapture?.(e.pointerId); G.cre.kick(1.5); }
  else press = { ...p, onCre: false, t: performance.now(), moved: 0 };
});
canvas.addEventListener('pointermove', (e) => {
  const p = pos(e); G.brain.pointer = p; if (!press) return; const d = Math.hypot(p.x - press.x, p.y - press.y); press.moved += d;
  if (press.onCre && !G.cin.on) {
    if (G.cre.hit(p.x, p.y)) { press.rub += d; if (press.rub > G.cre.R * 1.5) { press.rub = 0; G.game.petTick(p.x, p.y); audio.purr(true); haptic('tick'); } }
  }
  press.x = p.x; press.y = p.y;
});
const up = (e) => {
  if (press?.onCre && press.moved < 12 && performance.now() - press.t < 380 && !G.cin.on) G.game.boop();
  press = null; audio.purr(false); if (e.pointerType !== 'mouse') pointerTimer = 1.4;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') G.brain.pointer = null; });
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => { if (e.target === canvas) e.preventDefault(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') { G.ui.closeSheet(); G.ui.closeTray(); } });

// ---------- Rendu ----------
let last = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  if (pointerTimer > 0) { pointerTimer -= dt; if (pointerTimer <= 0 && !press) G.brain.pointer = null; }
  if (press?.onCre && press.moved < 12) { press.hold += dt; if (press.hold > 0.55) { press.hold = 0.1; G.game.petTick(); audio.purr(true); } }
  const st = G.s.stats; const L = levelOf(st.corruption); const lp = levelPos(st.corruption);
  if (!G.cin.on || G.cin.kind !== 'secret') G.brain.update(dt, st, L, { shadows: G.s.today.shadows });
  else G.brain.update(dt, st, L, {});
  const cre = G.cre; cre.y = damp(cre.y, cre.ty ?? G.room.gy, 5, dt); cre.update(dt, T, st);
  G.game.update(dt); G.cin.update(dt); G.fx.update(dt); G.ui.tick(dt); G.ui.updateBubble(cre);
  if (cre.landed) { cre.landed = false; if (Math.abs(cre.vx) < 20 && st.happy > 60) G.fx.burst('dot', cre.x, cre.y, 4, { color: [255, 255, 255], speed: 70, life: 0.35, size: 5, angle: -Math.PI / 2, spread: 1.4 }); }

  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  const [ox, oy] = G.fx.offset(); g.save(); g.translate(ox, oy);
  const inv = G.game.invertT > 0 ? G.game.invertT : 0; if (inv) { g.fillStyle = '#0c0614'; g.fillRect(-20, -20, W + 40, H + 40); const k = Math.sin(clamp((4.5 - inv) / 4.5) * Math.PI); g.translate(W / 2, H / 2); g.rotate(k * Math.PI); g.translate(-W / 2, -H / 2); }
  const env = { s: G.s, lp, hour: G.s.hour, t: T, dt, weather: G.game.dayDef?.weather, shadows: G.s.today.shadows, cre };
  G.room.draw(g, env);
  if (G.s.today.eclipse) eclipse(g, cre, 0.84);
  const ball = G.game.ball; if (ball && !ball.held) drawToy(ball);
  if (G.game.food) { const f = G.game.food; drawItem(g, f.id, f.x, f.y, cre.R * 0.6, T); }
  if (!ball && !G.cin.on) drawItem(g, G.s.toy || 'balle', G.room.toySpot.x, G.room.toySpot.y - cre.R * 0.22, cre.R * 0.45, T);
  cre.draw(g, { lp: G.cin.on && G.cin.kind === 'redemption' && G.cin.t > 7 ? 0 : lp, hue: G.s.hue, features: G.s.features, worn: G.s.worn });
  if (ball && ball.held) drawToy(ball);
  if (cre.hide > 0.3) G.room.drawCushions(g, env);
  G.room.drawFront(g, env);
  if (G.s.today.eclipse) eclipse(g, cre, 0.35);
  G.fx.draw(g);
  g.restore();
  G.cin.drawOver(g, W, H); G.fx.drawFlash(g, W, H);
  if (G.game.glitchT > 0 || (lp > 4.2 && Math.random() < 0.012)) glitchPass(G.game.glitchT > 0 ? 1 : 0.4);
}
function drawToy(b) { g.save(); g.translate(b.x, b.y); g.rotate(b.x / (b.r || 10)); drawItem(g, b.toy, 0, 0, b.r * 2, T); g.restore(); g.fillStyle = 'rgba(50,20,50,0.15)'; g.beginPath(); g.ellipse(b.x, G.room.gy + 2, b.r * clamp(1 - (G.room.gy - b.y) / 400, 0.3, 1), b.r * 0.3, 0, 0, TAU); g.fill(); }
function eclipse(g2, cre, a) { const x = cre.x, y = cre.y - cre.H * 0.6; const gr = g2.createRadialGradient(x, y, cre.R * 1.2, x, y, cre.R * 4.5); gr.addColorStop(0, 'rgba(4,0,10,0)'); gr.addColorStop(1, `rgba(4,0,10,${a})`); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); }
function glitchPass(k) {
  const n = Math.round(4 + k * 8); for (let i = 0; i < n; i++) { const y = rand(H), h = rand(4, 30), dx = rand(-30, 30) * k; try { g.drawImage(canvas, 0, y * dpr, canvas.width, h * dpr, dx, y, W, h); } catch { /* ignoré */ } }
  g.fillStyle = `rgba(255,0,120,${0.06 * k})`; g.fillRect(0, rand(H), W, rand(2, 8));
}

// ---------- Démarrage ----------
function titleScreen(onGo) {
  const t = document.createElement('div'); t.className = 'title'; const fresh = (() => { try { return sessionStorage.getItem('lm.fresh'); } catch { return null; } })();
  t.innerHTML = `<div class="logo"><small>un jeu d'Auguste Foucard</small><h1>LITTLE<br>MONSTER</h1><p>Il est tout petit. Il t'attend.<br>Il se souviendra de tout.</p></div><button class="btn big">${ICON.gift}<span>Ouvrir la boîte</span></button>${Object.keys(meta.endings).length ? `<small class="ends">${Object.keys(meta.endings).length} / 5 fins découvertes</small>` : ''}<small class="tip">Avec le son, c'est mieux.</small>`;
  document.body.appendChild(t); document.body.classList.add('titled'); requestAnimationFrame(() => t.classList.add('on'));
  t.querySelector('button').onclick = () => { audio.unlock(); haptic('strong'); audio.play('gift'); t.classList.remove('on'); document.body.classList.remove('titled'); setTimeout(() => t.remove(), 700); onGo(); };
  try { sessionStorage.removeItem('lm.fresh'); } catch { /* indisponible */ }
}
function boot() {
  G.ui.render(); document.body.classList.remove('entering');
  if (DEMO) { if (Q.has('cine')) setTimeout(() => G.cin.start(Q.get('cine')), 600); else if (!Q.has('intro')) { G.ui.render(); setTimeout(() => G.game.idleTalk(), 900); } else G.game.startDay(); return; }
  if (G.s.ending) { G.cin.start(G.s.ending); G.cin.t = 99; G.cin.si = 999; G.cin.dark = 0.6; G.cin.end(); return; }
  if (!G.s.named) { G.cre.alpha = 1; titleScreen(() => G.ui.naming(() => { G.game.journal('event', `Tu as adopté ${G.s.name}.`); G.game.startDay(true); })); return; }
  if (!G.s.today.introSeen) { G.s.today.introSeen = true; G.game.startDay(); return; }
  const away = Date.now() - (G.s.lastSeen || 0); G.game.audio.setWeather(G.game.dayDef?.weather || null); G.game.audio.setSilent(!!G.game.dayDef?.silence);
  const once = () => { removeEventListener('pointerdown', once); audio.unlock(); audio.setLevel(levelPos(G.s.stats.corruption)); };
  addEventListener('pointerdown', once);
  setTimeout(() => { G.cre.jump(0.7); away > 60_000 ? G.game.say('returned', null, 'happy') : G.game.idleTalk(); }, 900);
}
// Le premier jour démarre après le prénom : on note l'introduction comme vue.
const _start = G.game.startDay.bind(G.game); G.game.startDay = (...a) => { G.s.today.introSeen = true; _start(...a); };
requestAnimationFrame(frame); boot();
document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(true); else { checkUpdate(true); if (audio.ctx?.state === 'suspended') audio.ctx.resume().catch(() => {}); } });
addEventListener('pagehide', () => G.save(true));
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); G.installPrompt = e; });

// ---------- Démo pour captures : ?demo&cor=40&day=8&feat=horns,eye3&hour=14 ----------
function demoSave() {
  const d = freshSave(); d.named = true; d.name = Q.get('name') || 'Mochi'; d.day = +(Q.get('day') || 6); d.stats.corruption = +(Q.get('cor') || 0); d.maxLevel = levelOf(d.stats.corruption); d.hour = +(Q.get('hour') || 11);
  d.stats.happy = +(Q.get('happy') || 72); d.stats.fear = +(Q.get('fear') || 10); d.stars = 128; d.frags = +(Q.get('frags') || 24); d.flags.firstShard = true; d.flags.drawing = true;
  d.features = (Q.get('feat') || '').split(',').filter(Boolean); if (Q.get('feat') === 'all') d.features = FEATURES.map((f) => f.id);
  for (const k of (Q.get('tree') || '').split(',').filter(Boolean)) d.tree[k] = true; if (Q.get('tree') === 'all') for (const k of ['l1', 'l2', 'o1', 'o2', 'a1', 'a2', 'r1', 'r2', 'p1']) d.tree[k] = true;
  for (const k of (Q.get('decor') || 'guirlande,plante,coussins,mobile').split(',').filter(Boolean)) { d.decor[k] = true; d.owned[k] = true; }
  d.shelf = ['lapin', 'neige', 'boite']; d.worn = Q.has('worn') ? ['ruban', 'fleurs'] : []; d.roomAlt = +(Q.get('alt') || 0); d.souvenirs = [0, 1, 2]; d.today = freshToday(); d.today.introSeen = true; d.powerUsedEver = d.stats.corruption > 0;
  if (Q.has('mirror')) d.owned.miroir = true; if (Q.has('shadows')) d.today.shadows = true; return d;
}

// ---------- Mises à jour (comme AURA) ----------
const VERSION = document.querySelector('meta[name="lm-version"]')?.content || ''; const VERSIONED = /^[0-9a-f]{10}$/.test(VERSION);
let swReg = null; let updating = false; let lastCheck = 0;
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !DEMO) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => (swReg = r)).catch(() => {});
async function checkUpdate(force = false) {
  if (!VERSIONED || updating || DEMO || !navigator.onLine) return; const now = Date.now(); if (!force && now - lastCheck < 60_000) return; lastCheck = now;
  try { swReg?.update().catch(() => {}); const r = await fetch('./version.json?t=' + now, { cache: 'no-store' }); if (!r.ok) return; const { version } = await r.json();
    let tried = null; try { tried = sessionStorage.getItem('lm.upd'); } catch { /* indisponible */ }
    if (version && version !== VERSION && version !== tried) applyUpdate(version); } catch { /* hors ligne */ }
}
function applyUpdate(v) {
  if (G.ui.blocking() || G.cin.on || press) { setTimeout(() => applyUpdate(v), 2000); return; }
  try { sessionStorage.setItem('lm.upd', v); } catch { /* indisponible */ } updating = true; G.save(true); G.ui.toast('Mise à jour…', 'sparkle'); document.body.classList.add('leaving'); setTimeout(() => location.reload(), 900);
}
addEventListener('online', () => checkUpdate(true)); setInterval(() => { if (!document.hidden) checkUpdate(); }, 10 * 60_000); setTimeout(() => checkUpdate(true), 5000);
window.__lm = G;
