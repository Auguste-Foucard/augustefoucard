// LITTLE MONSTER · Hardcore — point d'entrée : boucle 60 i/s, entrées tactiles/souris, comportement de la créature.
import { Engine, THREE } from './engine.js';
import { World } from './world.js';
import { Creature } from './creature.js';
import { Spirits } from './spirits.js';
import { Game } from './game.js';
import { Dread } from './dread.js';
import { metaLine } from './story.js';
import { UI } from './ui.js';
import { audio } from './audio.js';
import { setHaptics, haptic } from './haptics.js';
import { load, save as saveState, freshSave, wipe, loadMeta, saveMeta } from './state.js';
import { Tweens, clamp, rand, chance, damp, lerp } from './util.js';
import { levelOf, levelPos, POWERS, LEVELS } from './data.js';

const Q = new URLSearchParams(location.search); const DEMO = Q.has('demo');
const canvas = document.getElementById('c'); const meta = loadMeta();
let s = DEMO ? demoSave() : load() || freshSave();

const engine = new Engine(canvas); const world = new World(engine); const cre = new Creature(engine.scene);
const G = { s, meta, engine, world, cre, audio, TW: new Tweens(), timeScale: 1, creatureFree: false, installPrompt: null };
G.save = (now) => { if (!DEMO) saveState(G.s, now); };
G.saveMeta = () => { if (!DEMO) saveMeta(meta); };
G.applySettings = () => { const m = meta.settings; audio.setVolumes(m.music, m.sfx); setHaptics(m.haptics); engine.motion = m.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches; engine.fixedQuality = m.quality; if (m.quality === 'low') { engine.quality = 0.6; engine.renderer.shadowMap.enabled = false; } else if (m.quality === 'high') { engine.quality = 1; engine.renderer.shadowMap.enabled = true; } resize(); };
G.restart = () => { wipe(); document.body.classList.add('leaving'); setTimeout(() => location.reload(), 500); };
G.newGame = (keep) => { const n = freshSave(); Object.assign(n, keep); n.warned = true; G.s = s = n; saveState(n, true); document.body.classList.add('leaving'); setTimeout(() => location.reload(), 700); };
G.spirits = new Spirits(G); G.ui = new UI(G); G.game = new Game(G); G.dread = new Dread(G);

// ---------- Écran ----------
function resize() { const w = innerWidth, h = innerHeight; document.documentElement.style.setProperty('--vh', h + 'px'); engine.resize(w, h); }
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 300)); G.applySettings();

// ---------- Mise en place ----------
world.show(s.room); G.game.refreshLook(false); cre.setFeatures(s.features, false);
if (s.neant) { cre.root.visible = false; G.spirits.restore(s.spirits); if (!G.spirits.list.length) G.spirits.burstFrom(new THREE.Vector3(0, 1.4, 0)); }

// ---------- Entrées ----------
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2(); let press = null; let pointer = null; let pointerT = 0;
function cast(e) { ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, engine.camera); return ray; }
function propOf(o) { while (o) { if (o.userData?.prop) return o.userData.prop; o = o.parent; } return null; }
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock(); if (G.ui.blocking()) return; const r = cast(e); pointer = { x: e.clientX, y: e.clientY };
  press = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, rub: 0 };
  if (s.neant) { const sp = G.spirits.pick(r); if (sp) { G.spirits.startDrag(sp); press.spirit = sp; canvas.setPointerCapture?.(e.pointerId); haptic('tick'); return; } }
  const anomHits = r.intersectObjects(world.anoms.filter((a) => a.g.visible).map((a) => a.core), false); if (anomHits.length) { const a = world.anoms.find((x) => x.core === anomHits[0].object); G.game.absorb(a); press = null; return; }
  // Zone de tolérance : on prend aussi l'anomalie la plus proche à l'écran
  for (const a of world.anoms) { if (!a.g.visible) continue; const p = engine.toScreen(a.g.getWorldPosition(new THREE.Vector3())); if (Math.hypot(p.x - e.clientX, p.y - e.clientY) < 34) { G.game.absorb(a); press = null; return; } }
  if (!s.neant && cre.root.visible && cre.hit(r)) { press.cre = true; canvas.setPointerCapture?.(e.pointerId); cre.kick(1.5); return; }
  const ph = r.intersectObjects(world.props, true); if (ph.length) { const p = propOf(ph[0].object); if (p) { G.game.touchProp(p); press.prop = true; } }
});
canvas.addEventListener('pointermove', (e) => {
  pointer = { x: e.clientX, y: e.clientY }; if (!press) return; const d = Math.hypot(e.clientX - press.x, e.clientY - press.y); press.moved += d;
  if (press.spirit) { G.spirits.moveDrag(cast(e)); }
  else if (press.cre) { if (cre.hit(cast(e))) { press.rub += d; if (press.rub > 40) { press.rub = 0; G.game.touchCreature(true); haptic('tick'); } } }
  press.x = e.clientX; press.y = e.clientY;
});
const up = (e) => {
  if (!press) return; const dt = performance.now() - press.t;
  if (press.spirit) { if (press.moved < 10) G.spirits.select(press.spirit); G.spirits.endDrag(); }
  else if (press.cre && press.moved < 12 && dt < 400) G.game.touchCreature(false);
  press = null; if (e.pointerType !== 'mouse') pointerT = 1.5;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pointer = null; });
document.addEventListener('gesturestart', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.key === 'Escape') G.ui.closeSheet(); });

// ---------- Comportement de la créature ----------
let idleT = 3, walkTarget = null;
function behave(dt, t) {
  const lp = G.game.lp; const L = levelOf(G.s.xp); const busy = G.game.busy > 0;
  // Regard : le doigt, sinon la caméra (de plus en plus fixe aux derniers paliers)
  const hp = engine.toScreen(cre.headWorld());
  if (pointer && !busy) cre.lookAt.set(clamp((pointer.x - hp.x) / (innerWidth * 0.4), -1, 1), clamp((hp.y - pointer.y) / (innerHeight * 0.4), -1, 1));
  else if (!busy) cre.lookAt.set(L >= 5 ? Math.sin(t * 0.2) * 0.05 : Math.sin(t * 0.37) * 0.4, L >= 5 ? 0.1 : Math.sin(t * 0.23) * 0.2);
  // Humeur selon le palier : joie → inquiétude → regard fixe
  const joy = clamp(1 - lp / 4), fear = clamp((lp - 1.5) / 2.5) * (lp < 4.8 ? 1 : 0.3);
  cre.target = { eyeOpen: 1 + fear * 0.15, happy: 0, pupil: lerp(1.1, 0.75, clamp(lp / 5)), smile: lp < 4.5 ? lerp(0.6, -0.35, clamp(lp / 4)) : 1.15, mouth: lp > 5.5 ? 0.1 : 0, brow: lp < 4.5 ? -fear * 0.8 : 0.5, blush: lerp(0.8, 0, clamp(lp / 4.5)), tears: lp > 2.6 && lp < 4 ? (Math.sin(t * 0.3) > 0.6 ? 0.6 : 0) : 0, sweat: fear > 0.6 && lp < 4.5 ? 0.6 : 0, cat: joy > 0.6 ? 1 : 0, squint: lp > 4.8 ? 0.25 : 0 };
  cre.slump = clamp((lp - 2) / 3) * (lp < 4.8 ? 1 : 0.2);
  const hz = clamp(cre.horror + cre.horrorBoost); cre.target.eyeOpen += hz * 0.28; if (cre.stare > 0 && !busy) { cre.lookAt.set(0, 0.02); cre.target.smile = Math.max(cre.target.smile, 0.9 + hz * 0.5); cre.target.eyeOpen += 0.15; cre.target.brow = 0; }
  // Petites actions spontanées
  if (busy || !cre.root.visible) return; idleT -= dt;
  if (walkTarget) { const d = walkTarget.clone().sub(cre.pos); d.y = 0; if (d.length() < 0.08) { walkTarget = null; cre.vel.set(0, 0, 0); } else cre.vel.copy(d.normalize().multiplyScalar(L >= 5 ? 0.6 : 1.3)); }
  if (idleT <= 0) {
    idleT = rand(3, 7); const r = Math.random();
    if (L >= 6) { if (r < 0.4) G.TW.run(0.3, (k) => (cre.headPivot.rotation.z = Math.sin(k * Math.PI) * 0.6)); return; }
    if (r < 0.35) { walkTarget = new THREE.Vector3(rand(-1.2, 1.2), 0, rand(-0.8, 0.6)); if (chance(0.5)) setTimeout(() => (walkTarget = new THREE.Vector3(0, 0, 0)), 2200); }
    else if (r < 0.6 && lp < 3) { cre.jump(0.6); cre.express({ happy: 1, smile: 1, mouth: 0.4, arm: 1 }, 0.9); }
    else if (r < 0.75 && lp < 3) { G.TW.run(0.9, (k) => (cre.spinY = Math.sin(k * Math.PI) * 0.8)); }
    else if (r < 0.9 && lp >= 2 && lp < 5) { cre.express({ eyeOpen: 1.25, pupil: 0.5, cover: 1, brow: -0.8 }, 1.2); cre.shiver = 0.7; setTimeout(() => (cre.shiver = 0), 1200); }
    else { cre.armWave = 1.2; cre.express({ happy: lp < 3 ? 1 : 0, arm: 0.6 }, 1.2); setTimeout(() => (cre.armWave = 0), 1200); }
  }
}

// ---------- Boucle ----------
let last = performance.now(), T = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; const dw = dt * G.timeScale;
  if (pointerT > 0) { pointerT -= dt; if (pointerT <= 0 && !press) pointer = null; }
  G.TW.update(dt); G.dread.update(dt); behave(dt, T);
  const lp = G.game.lp; const mood = { fear: clamp((lp - 1.5) / 3), joy: clamp(1 - lp / 4), droop: clamp((lp - 1.8) / 2.5) * (lp < 4.8 ? 1 : 0.2) };
  if (cre.hueAnim) cre.setLook(lp, G.s.hue + cre.hueAnim);
  cre.update(G.creatureFree ? dt : dw, T, mood); cre.pos.x = clamp(cre.pos.x, -2.4, 2.4); cre.pos.z = clamp(cre.pos.z, -1.5, 1);
  if (cre.landed) { engine.particles.burst(cre.root.position.clone().setY(0.05), 6, { shape: 'dot', color: 0xffffff, speed: 1.2, flat: true, life: 0.4, size: 0.12 }); cre.landed = 0; }
  world.update(dw, T); G.spirits.update(dw, T, pointer && s.neant ? (() => { const r = cast(pointer); return G.spirits.floorPoint(r); })() : null);
  G.game.update(dt); G.ui.tick(dt); G.ui.updateBubble(engine.toScreen(cre.headWorld()));
  engine.render(dw, T); if (G.meta.settings.quality === 'auto') engine.adapt(dt);
}

function boot() {
  resize(); document.body.classList.remove('entering'); G.ui.render(); requestAnimationFrame(frame);
  if (DEMO) { G.ui.render(); if (Q.has('neant')) { s.neant = false; G.game.neant(); } if (Q.get('power')) setTimeout(() => G.game.use(Q.get('power'), { charge: +(Q.get('charge') || 0) }), 900); if (Q.get('dread')) setTimeout(() => G.dread.run(Q.get('dread')), +(Q.get('at') || 1200)); if (Q.get('tier')) setTimeout(() => G.game.levelUp(+Q.get('tier')), 1200); if (Q.get('say')) setTimeout(() => G.game.say(Q.get('say'), Q.get('mood') || 'neutral'), 900); if (Q.get('cracks2')) G.ui.setCracks(+Q.get('cracks2')); if (Q.has('day')) setTimeout(() => G.game.say(G.game.objText()), 600); return; }
  const go = () => { if (!s.today.introSeen) G.game.startDay(); else setTimeout(() => { cre.jump(0.6); const away = (Date.now() - s.lastSeen) / 1000; if (s.neant) return; if (G.dread.lp >= 2 && away > 1800) G.game.say(metaLine(s, G.game.L, away), 'creepy'); else if (away > 60) G.game.say('Coucou ! Tu es revenu !'); }, 800); };
  if (!meta.warned && !s.warned) G.ui.warning(() => { meta.warned = true; s.warned = true; G.saveMeta(); go(); }); else go();
}
boot();
document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(true); else if (audio.ctx?.state === 'suspended') audio.ctx.resume().catch(() => {}); });
addEventListener('pagehide', () => G.save(true));
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); G.installPrompt = e; });

// ---------- Démo (captures) : ?demo&xp=2000&day=12&feat=cornes,oeil&room=jeux&power=nuee ----------
function demoSave() {
  const d = freshSave(); d.warned = true; d.day = +(Q.get('day') || 8); d.xp = +(Q.get('xp') || 0); d.pts = +(Q.get('pts') || d.xp); d.room = Q.get('room') || 'chambre';
  const L = levelOf(d.xp); for (const p of POWERS) if (p.lvl <= L || Q.has('all')) d.owned[p.id] = Q.has('up') ? 2 : 0;
  for (const p of POWERS.slice(0, +(Q.get('disc') || 6))) d.discovered[p.id] = 1;
  d.features = (Q.get('feat') || '').split(',').filter(Boolean); d.hue = +(Q.get('hue') || 0); d.crystals = +(Q.get('crystals') || 0); d.cracks = +(Q.get('cracks') || 0); d.starsGone = +(Q.get('stars') || 0); d.wallEyes = Q.has('eyes');
  if (Q.has('spirits')) { d.neant = true; d.spirits = ['joie', 'peur', 'colere', 'tendresse', 'memoire', 'lumiere'].map((k, i) => ({ kind: k, x: Math.cos(i) * 2, z: Math.sin(i) - 0.5 })); }
  return d;
}

// ---------- Mises à jour (PWA) ----------
const VERSION = document.querySelector('meta[name="lmhc-version"]')?.content || ''; const VERSIONED = /^[0-9a-f]{10}$/.test(VERSION);
let swReg = null, updating = false, lastCheck = 0;
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !DEMO) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => (swReg = r)).catch(() => {});
async function checkUpdate() { if (!VERSIONED || updating || DEMO || !navigator.onLine) return; const now = Date.now(); if (now - lastCheck < 60000) return; lastCheck = now;
  try { swReg?.update().catch(() => {}); const r = await fetch('./version.json?t=' + now, { cache: 'no-store' }); if (!r.ok) return; const { version } = await r.json(); let tried = null; try { tried = sessionStorage.getItem('lmhc.upd'); } catch { /* indisponible */ }
    if (version && version !== VERSION && version !== tried) { if (G.ui.blocking() || G.game.busy > 0) { lastCheck = 0; return; } try { sessionStorage.setItem('lmhc.upd', version); } catch { /* indisponible */ } updating = true; G.save(true); location.reload(); } } catch { /* hors ligne */ } }
setInterval(() => { if (!document.hidden) checkUpdate(); }, 5 * 60000); setTimeout(checkUpdate, 6000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
window.__lm = G;
