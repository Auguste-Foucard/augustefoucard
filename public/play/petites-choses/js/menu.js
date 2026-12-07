// L'écran d'accueil : une petite île de nuit qui flotte au-dessus de la vallée. Il est assis dans l'herbe, son chat
// endormi contre lui, une tasse qui fume, la plante de la fenêtre ; au-dessus, l'arbre aux lanternes ; autour, les
// souvenirs (les gommettes déjà gagnées) suspendus à un fil doré. Le ciel trace ses constellations.
//
// On ne clique pas sur des boutons : on touche une fleur lumineuse (commencer, reprendre), un petit carnet
// (recommencer l'histoire), une étoile basse (les réglages). Plus on avance dans l'histoire, plus l'île fleurit, plus
// les souvenirs sont nombreux, plus la lumière de l'horizon se réchauffe.
import { G, SAVE, save, sleep, until, camTo, camSet, view, toScreen } from './engine.js';
import { stroke, fill, blob, INK, ink } from './ink.js';
import { glow, burst, hsl, Motes } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { Hero } from './hero.js';
import { catState, catUpdate, drawCat } from './cat.js';
import { drawSticker, GOM } from './sticker.js';
import { menuUI, confirmSheet } from './ui.js';
import { ORDER } from './story.js';
import { TAU, clamp, lerp, rand, smooth, easeOut, easeInOut, noise2 } from './util.js';

const N = (v) => +v.toFixed(1);
const R0 = (seed) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
const mixc = (a, b, t) => { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const c = (s) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t)); return `rgb(${c(16)},${c(8)},${c(0)})`; };

// ---------- les toiles des décors lointains (peintes une fois, comme les autres décors du jeu) ----------
const cache = new Map();
function layer(key, x0, y0, w, h, paint) {
  const sc = Math.min(2.6, Math.max(1, (G.dpr || 1) * (G.scale || 1) * 1.05)); let s = cache.get(key); if (s && s.sc === sc) return s;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * sc); cv.height = Math.ceil(h * sc); const g = cv.getContext('2d');
  g.setTransform(sc, 0, 0, sc, -x0 * sc, -y0 * sc); const so = ink.scale, sl = ink.local; ink.scale = G.scale || 1; ink.local = 1;
  try { paint(g); } finally { ink.scale = so; ink.local = sl; }
  s = { cv, sc, x0, y0, w, h }; cache.set(key, s); return s;
}
const blit = (ctx, s) => ctx.drawImage(s.cv, s.x0, s.y0, s.w, s.h);
const poly = (pts) => [pts.flat()];

// ---------- géographie de la scène (repère du monde : 400 × 860) ----------
const ISLE = 614; // le dessus de l'île
const HERO = { x: 138, y: ISLE + 2 };
const CAT = { x: 250, y: ISLE + 1, s: 0.36 };
const FLOWER = { x: 200, y: 772 }, BOOK = { x: 74, y: 786 }, STAR = { x: 328, y: 772 };
const MOON = { x: 334, y: 236 };
/* les constellations : elles se tracent l'une après l'autre (et restent, de plus en plus nombreuses, avec l'histoire) */
const CONST = [
  [[226, 260], [252, 248], [281, 256], [302, 240], [318, 276], [290, 292]],
  [[34, 52], [62, 40], [86, 58], [118, 46], [104, 84]],
  [[266, 334], [292, 318], [318, 330], [352, 314], [376, 346]],
  [[300, 40], [328, 64], [362, 54], [378, 86]],
];
/* le fil des souvenirs : il part de lui, s'élève vers la droite et s'enroule doucement au-dessus de la vallée */
const RIB = [[178, 486], [262, 470], [352, 440], [392, 372], [340, 318], [262, 322], [236, 362]];
function ribAt(u) { // Catmull-Rom sur les points du fil
  const n = RIB.length - 1; const f = clamp(u, 0, 1) * n; const i = Math.min(n - 1, Math.floor(f)); const t = f - i;
  const p0 = RIB[Math.max(0, i - 1)], p1 = RIB[i], p2 = RIB[i + 1], p3 = RIB[Math.min(n, i + 2)];
  const c = (k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t);
  return [c(0), c(1)];
}
const PETAL = ['#f4b8c8', '#c9b8f0', '#f6c9a0', '#f3e3a0', '#b8d8f0', '#f0a8b8'];

/** Où en est le joueur, de 0 (jamais joué) à 1 (tout vécu). */
function progress() {
  if (SAVE.done3) return 1; const i = SAVE.beat ? ORDER.indexOf(SAVE.beat) : -1;
  return clamp(Math.max(i / (ORDER.length - 1), (SAVE.gom?.length || 0) / 16), 0, 1);
}

export class Title {
  constructor(dir) {
    this.dir = dir; this.noCarnet = true; this.p = progress(); const p = this.p;
    this.resume = !!SAVE.beat; this.mem = (SAVE.gom || []).map((g) => g.id).filter((id) => GOM[id]).slice(-9);
    const seen = SAVE.menuSeen || { flowers: 0, mem: 0 };
    // l'île fleurit avec l'histoire ; les fleurs nouvelles depuis la dernière visite poussent sous nos yeux
    const R = R0(7); const nf = 5 + Math.round(p * 15);
    this.flowers = Array.from({ length: nf }, (_, i) => { const x = 22 + R() * 300; return { x, y: ISLE + 1 + this.isleDip(x) + R() * 2, h: 10 + R() * 14, c: PETAL[(R() * PETAL.length) | 0], r: 3 + R() * 2.2, ph: R() * TAU, born: i < seen.flowers ? -99 : 1.2 + (i - seen.flowers) * 0.35 }; })
      .filter((f) => Math.abs(f.x - HERO.x - 10) > 26 && Math.abs(f.x - CAT.x) > 30);
    this.memNew = seen.mem; this.wantSeen = { flowers: nf, mem: this.mem.length };
    this.stars = Array.from({ length: 120 }, () => { const y = Math.pow(Math.random(), 1.4) * 470 - 40; return { x: rand(-60, 460), y, r: rand(0.5, 1.5), ph: rand(TAU), sp: rand(0.6, 2), big: Math.random() < 0.08 }; });
    this.hero = new Hero({ x: HERO.x, y: HERO.y, s: 1.22, pose: 'read' });
    Object.assign(this.hero, { vivid: true, legsUnder: true, hunchK: 0, smileX: 0.35, worryX: -1, blushX: 0.6 + p * 0.6, noAura: true, idleLife: 0 });
    this.hero.setHand('a', 'relax'); this.hero.setHand('b', 'relax');
    this.cat = catState(); Object.assign(this.cat, { eyes: 0, happy: 1, wet: 0 }); this.nextEar = rand(2, 5);
    this.off = { x: 0, y: 0 }; this.offT = { x: 0, y: 0 }; this.press = { flower: 0, book: 0, star: 0 }; this.act = {};
    this.gaze = { t: 4, kind: 0 }; this.trail = 0; this.t0 = G.t;
    this.motes = new Motes([0, 200, 400, 200, 400, 720, 0, 720], 40, { hue: 44, a: 0.75 });
  }
  /* le dessus de l'île n'est pas plat */
  isleDip(x) { return Math.sin(x * 0.03) * 2.2 + Math.sin(x * 0.011 + 1) * 3; }
  enter() {
    camSet(200, 440, 1); camTo(200, 430, 1, 0.35); G.fade = 1; G.fadeT = 0;
    // le monde du menu se réchauffe avec l'histoire (le reste du jeu réapplique le sien au départ)
    const p = this.p; G.warm = G.warmT = 0.3 + p * 0.62; for (const k in G.color) G.color[k] = G.colorT[k] = 0.2 + p * 0.8;
    this.ui = menuUI({ resume: this.resume, onPress: (k) => this.down1(k), onGo: (k) => this.activate(k) });
  }
  leave() { this.ui?.close(); }

  // ---------- les gestes ----------
  wake() { audio.unlock(); if (!audio.musicOn) { audio.startMusic(); audio.setWarm?.(0.2 + this.p * 0.6); } }
  down1(k) { this.wake(); this.press[k] = 1; haptic('tick'); }
  async activate(k) {
    if (this.leaving) return; this.wake(); this.act[k] = G.t; const at = k === 'flower' ? FLOWER : k === 'book' ? BOOK : STAR;
    if (k === 'flower') { this.launch(false); return; }
    if (k === 'star') {
      [12, 16, 19].forEach((d, i) => audio.note(audio.snap(d), { kind: 'glass', vel: 0.16, delay: i * 0.07 }));
      burst(G.P, at.x, at.y, { n: 16, speed: 70, hues: [48, 44, 200], life: 1.1, k: 4, s: 2.4, grav: 10, ring: true }); haptic('soft');
      await sleep(0.35); this.dir.settings(); return;
    }
    // le carnet s'ouvre ; on demande avant de tout effacer
    audio.note(audio.snap(7), { kind: 'harp', vel: 0.2 }); audio.hiss({ f: 1800, q: 0.7, a: 0.04, atk: 0.02, dec: 0.25 }); haptic('soft');
    burst(G.P, at.x + 6, at.y - 8, { n: 12, speed: 40, hues: [44, 340, 270], life: 1.3, k: 2, s: 3, grav: -10 });
    this.bookOpen = 1; await sleep(0.45);
    const yes = await confirmSheet('Recommencer l’histoire depuis le début ?', 'Le carnet et ses souvenirs seront effacés.', 'Recommencer', 'Garder mes souvenirs');
    this.bookOpen = 0; if (yes) this.launch(true); else audio.note(audio.snap(4), { kind: 'keys', vel: 0.12 });
  }
  /** On entre dans l'histoire : la fleur s'ouvre, ses pétales s'envolent vers lui, la caméra s'avance vers l'horizon
   *  et la nuit se referme doucement sur la première scène (pas de coupure). */
  async launch(restart) {
    this.leaving = true; this.goT = G.t; this.ui.leave();
    const d = document.documentElement; if (matchMedia('(pointer: coarse)').matches && d.requestFullscreen && !navigator.standalone) d.requestFullscreen().catch(() => {});
    [0, 4, 7, 12, 16].forEach((x, i) => audio.note(audio.snap(x), { kind: i < 3 ? 'harp' : 'bell', vel: 0.22 - i * 0.02, delay: i * 0.12, pan: (i - 2) * 0.15 }));
    audio.swell?.(0.6, 3); haptic('soft');
    burst(G.P, FLOWER.x, FLOWER.y - 4, { n: 26, speed: 90, hues: [340, 30, 270, 48], life: 1.6, k: 4, s: 2.6, grav: 0, ring: true });
    for (let i = 0; i < 26; i++) setTimeout(() => G.P.add(FLOWER.x + rand(-14, 14), FLOWER.y + rand(-14, 6), rand(-40, 30), rand(-120, -60), { h: [340, 25, 280, 48][i % 4], life: rand(2.4, 3.4), k: 2, s: rand(3, 5), drag: 0.6, grav: -12, tur: 26 }), i * 40);
    await sleep(0.55); camTo(214, 470, 1.65, 0.9); await sleep(1.7);
    G.fadeT = 1; await until(() => G.fade >= 0.999);
    SAVE.menuSeen = restart ? { flowers: 0, mem: 0 } : this.wantSeen; save();
    this.dir.start(restart);
  }
  down(p) { this.wake(); this.tapAt(p); }
  move(p) { this.finger(p); }
  up() {}
  /** Toucher les choses du décor : une étoile tinte, le chat bouge l'oreille et ronronne, un souvenir s'illumine. */
  tapAt(p) {
    if (this.leaving) return;
    if (Math.hypot(p.x - CAT.x, p.y - (CAT.y - 14)) < 32) { this.cat.earL = 1; this.cat.purr = 1; this.purrT = G.t + 2.5; audio.note(audio.snap(0), { kind: 'kalimba', vel: 0.12 }); haptic('tick'); return; }
    if (Math.hypot(p.x - HERO.x - 8, p.y - (HERO.y - 70)) < 36) { this.hero.blink = 1; this.smileT = G.t + 2.2; audio.note(audio.snap(9), { kind: 'kalimba', vel: 0.12 }); return; }
    for (const m of this.memPos || []) if (Math.hypot(p.x - m.x, p.y - m.y) < 22) { m.flash = G.t; audio.note(audio.snap(12 + (m.i % 5) * 2), { kind: 'glass', vel: 0.16 }); haptic('tick'); burst(G.P, m.x, m.y, { n: 10, speed: 40, hues: [GOM[m.id]?.h ?? 44], life: 1, k: 4, s: 2, grav: 0 }); return; }
    if (p.y < 470) { let best = null, bd = 30; for (const s of this.stars) { const q = this.starXY(s); const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = s; } }
      if (best) { best.ping = G.t; audio.note(audio.snap(14 + ((best.x / 60) | 0) % 6), { kind: 'glass', vel: 0.12 }); } else audio.note(audio.snap(12), { kind: 'glass', vel: 0.06 }); }
  }
  /** Le doigt laisse une traînée de poussière d'or. */
  finger(p) {
    this.trail += 1; const n = this.trail % 2 === 0 ? 2 : 1; for (let i = 0; i < n; i++) G.P.add(p.x + rand(-4, 4), p.y + rand(-4, 4), rand(-14, 14) + (p.vx || 0) * 0.05, rand(-22, -6) + (p.vy || 0) * 0.05, { h: rand(36, 52), life: rand(0.8, 1.6), k: Math.random() < 0.3 ? 4 : 3, s: rand(1.4, 2.6), drag: 1.4, grav: -8, tur: 10 });
    if ((this.trail % 9) === 0) audio.note(audio.snap(12 + (this.trail / 9 % 5) * 2), { kind: 'glass', vel: 0.04 });
  }
  starXY(s) { return { x: s.x + this.off.x * -3, y: s.y + this.off.y * -2 }; }

  // ---------- le temps ----------
  update(dt) {
    const h = this.hero, t = G.t; const P = G.ptr || G.hover;
    // parallaxe : suit le doigt (ou la souris), et dérive d'elle-même, très lentement
    if (P) { const s = toScreen(P.x, P.y); this.offT = { x: clamp((s.x / G.W - 0.5) * 2, -1, 1), y: clamp((s.y / G.H - 0.5) * 2, -1, 1) }; }
    else this.offT = { x: Math.sin(t * 0.07) * 0.35, y: Math.sin(t * 0.05 + 1) * 0.2 };
    this.off.x = lerp(this.off.x, this.offT.x, 1 - Math.exp(-dt * 1.6)); this.off.y = lerp(this.off.y, this.offT.y, 1 - Math.exp(-dt * 1.6));
    if (G.hover && !G.ptr && this.lastHover && Math.hypot(G.hover.x - this.lastHover.x, G.hover.y - this.lastHover.y) > 6 && Math.random() < 0.5) this.finger(G.hover); this.lastHover = G.hover;
    // il contemple : l'horizon, le ciel (là où une constellation se dessine), parfois le chat, parfois ses souvenirs
    const gz = this.gaze; gz.t -= dt; if (gz.t <= 0) { gz.kind = [0, 1, 0, 2, 0, 3][(Math.random() * 6) | 0]; gz.t = rand(4, 8); }
    const W = [{ look: 0.55, na: 0, ht: 0 }, { look: 0.45, na: -0.22, ht: -0.12 }, { look: 0.75, na: 0.18, ht: 0.06 }, { look: 0.6, na: -0.12, ht: -0.05 }][gz.kind];
    this.gzv = this.gzv || { ...W }; for (const k in W) this.gzv[k] = lerp(this.gzv[k], W[k], 1 - Math.exp(-dt * 0.9));
    h.blend('read', 'read', 0); h.cur.look = this.gzv.look; h.cur.na += this.gzv.na; h.cur.ht += this.gzv.ht; h.cur.ta += 0.04;
    h.rate = 0.62; h.amp = 1.5; // une respiration lente et ample
    // les mains posées sur les genoux
    const kn = h.toWorld([40, -14]); h.grab('a', kn.x - 6, kn.y + 2, 1); h.grab('b', kn.x + 4, kn.y + 4, 1); h.handAim = { a: 0.5, b: 0.7 };
    h.smileX = lerp(h.smileX, (this.smileT || 0) > t ? 0.75 : 0.32 + this.p * 0.15, 1 - Math.exp(-dt * 2));
    h.update(dt);
    // le chat dort ; une oreille frémit de temps en temps ; il ronronne quand on le touche
    const c = this.cat; this.nextEar -= dt; if (this.nextEar <= 0) { c[Math.random() < 0.5 ? 'earL' : 'earR'] = 1; this.nextEar = rand(3.5, 9); }
    c.purr = lerp(c.purr, (this.purrT || 0) > t ? 1 : 0, 1 - Math.exp(-dt * 2)); catUpdate(c, dt);
    for (const k in this.press) this.press[k] = Math.max(0, this.press[k] - dt * 3);
    // poussières lumineuses qui montent de l'herbe et des lanternes
    if (Math.random() < dt * 3) G.P.add(rand(20, 340), ISLE - rand(0, 20), rand(-4, 4), rand(-12, -4), { h: rand(36, 52), life: rand(3, 6), k: 3, s: rand(1.2, 2.4), drag: 0.6, grav: -2, tur: 6, a: 0.7 });
    if (Math.random() < dt * 1.5) G.P.add(FLOWER.x + rand(-16, 16), FLOWER.y + rand(-14, 6), rand(-4, 4), rand(-14, -6), { h: rand(30, 50), life: rand(2, 3.5), k: 3, s: rand(1.2, 2), drag: 0.6, grav: -3, tur: 6 });
    // les légendes sous la fleur, le carnet et l'étoile suivent la caméra
    const px = -this.off.x * 1.35 * 9, py = -this.off.y * 1.35 * 5; this.ui?.place({ flower: toScreen(FLOWER.x + px, FLOWER.y + py), book: toScreen(BOOK.x + px, BOOK.y + py), star: toScreen(STAR.x + px, STAR.y + py), k: G.scale * G.cam.z });
  }

  // ---------- le dessin ----------
  draw(ctx) {
    const v = view(), t = G.t, p = this.p, o = this.off; const wk = 0.25 + p * 0.75;
    const at = (d, f) => { ctx.save(); ctx.translate(-o.x * d * 9, -o.y * d * 5); f(); ctx.restore(); };
    // le ciel : bleu nuit en haut, une lueur au ras de l'horizon qui se réchauffe avec l'histoire
    const sky = ctx.createLinearGradient(0, v.y0, 0, 520);
    sky.addColorStop(0, '#060824'); sky.addColorStop(0.45, '#11164a'); sky.addColorStop(0.8, mixc('#2c3274', '#5a3f7e', wk)); sky.addColorStop(1, mixc('#3c3f80', '#c07f86', wk));
    ctx.fillStyle = sky; ctx.fillRect(v.x0 - 40, v.y0 - 40, v.x1 - v.x0 + 80, 560 - v.y0 + 40);
    at(0.12, () => this.drawSky(ctx, t));
    at(0.2, () => this.drawMoon(ctx, t));
    at(0.32, () => { blit(ctx, layer('hills1', -120, 340, 640, 200, (g) => this.paintHills(g, 0))); });
    at(0.45, () => { blit(ctx, layer('hills2', -120, 440, 640, 160, (g) => this.paintHills(g, 1))); this.drawVillage(ctx, t); });
    // brume de vallée
    const mist = ctx.createLinearGradient(0, 520, 0, 700); mist.addColorStop(0, 'rgba(40,44,110,0)'); mist.addColorStop(0.5, 'rgba(40,44,110,0.35)'); mist.addColorStop(1, 'rgba(20,22,60,0.0)');
    ctx.fillStyle = mist; ctx.fillRect(v.x0 - 40, 520, v.x1 - v.x0 + 80, 180);
    at(0.7, () => this.drawRibbon(ctx, t, 'back'));
    at(1, () => { this.drawTree(ctx, t); this.drawIsle(ctx, t); });
    at(1, () => this.drawRibbon(ctx, t, 'front'));
    at(1.35, () => this.drawMeadow(ctx, t));
    at(1.35, () => { this.drawBook(ctx, t); this.drawStar(ctx, t); this.drawFlower(ctx, t); });
    at(1.9, () => this.drawBokeh(ctx, t, v));
  }
  drawSky(ctx, t) {
    ctx.fillStyle = INK;
    for (const s of this.stars) { const tw = 0.45 + 0.55 * Math.sin(t * s.sp + s.ph) ** 2; const ping = s.ping ? Math.max(0, 1 - (t - s.ping) / 1.2) : 0; ctx.globalAlpha = Math.min(1, (s.big ? 0.9 : 0.55) * tw + ping);
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (1 + ping * 1.5), 0, TAU); ctx.fill();
      if (s.big || ping > 0) { const L = (s.big ? 4 + tw * 3 : 0) + ping * 9; ctx.globalAlpha *= 0.7; ctx.fillRect(s.x - L, s.y - 0.35, L * 2, 0.7); ctx.fillRect(s.x - 0.35, s.y - L, 0.7, L * 2); } }
    ctx.globalAlpha = 1;
    // les constellations : chacune se trace à son tour ; avec l'histoire, certaines restent
    const keep = Math.floor(this.p * 4.2), per = 16;
    CONST.forEach((C, k) => { const u = ((t + 3 + k * (per / CONST.length)) % per); const draw = k < keep ? 1 : clamp(u / 4, 0, 1), fade = k < keep ? 1 : 1 - smooth(10, 14, u);
      const segs = C.length - 1; let d = ''; for (let i = 0; i < segs; i++) { const f = clamp(draw * segs - i, 0, 1); if (f <= 0) break; const a = C[i], b = C[i + 1]; d += `M${a[0]} ${a[1]} L${N(lerp(a[0], b[0], f))} ${N(lerp(a[1], b[1], f))} `; }
      if (d) stroke(ctx, d, { w: 0.8, a: 0.42 * fade * (k < keep ? 0.8 : 1), double: false, halo: 0.6, seed: 300 + k });
      for (let i = 0; i < C.length; i++) { const lit = clamp(draw * segs - i + 1, 0, 1) * fade; ctx.globalAlpha = 0.35 + 0.6 * lit; ctx.beginPath(); ctx.arc(C[i][0], C[i][1], 1.3 + lit * 0.8, 0, TAU); ctx.fill(); } });
    ctx.globalAlpha = 1;
  }
  drawMoon(ctx, t) {
    const L = layer('moon', MOON.x - 30, MOON.y - 30, 60, 60, (g) => { g.fillStyle = '#f7ebcd'; g.beginPath(); g.arc(MOON.x, MOON.y, 17, 0, TAU); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(MOON.x - 8, MOON.y - 6, 15.5, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
      stroke(g, `M${MOON.x + 4} ${MOON.y - 16.5} A17 17 0 1 1 ${MOON.x - 16.6} ${MOON.y + 3.5}`, { w: 1.2, a: 0.8, double: false, halo: 0.8 }); });
    blit(ctx, L);
  }
  paintHills(g, i) {
    const R = R0(31 + i); const y0 = i ? 520 : 470, amp = i ? 26 : 40; const pts = []; for (let x = -120; x <= 520; x += 16) pts.push([x, y0 - amp * (0.5 + 0.5 * Math.sin(x * (i ? 0.013 : 0.009) + i * 2)) - R() * 6 - (i ? 0 : 58 * Math.exp(-(((x - 290) / 80) ** 2)) + 22 * Math.exp(-(((x - 120) / 60) ** 2)))]);
    const d = poly([...pts, [520, 600], [-120, 600]]); fill(g, d, i ? '#1b1d50' : '#23266a', 1, 40 + i, 0.6);
    stroke(g, [pts.flat()], { w: 1.1, a: i ? 0.5 : 0.32, double: false, halo: 0.6, seed: 50 + i });
    if (i) { // quelques arbres ronds sur la crête, et des champs
      for (let k = 0; k < 9; k++) { const x = -60 + k * 64 + R() * 30; const yy = y0 - amp * (0.5 + 0.5 * Math.sin(x * 0.013 + 2)) + 4; const r = 6 + R() * 5; const b = blob(x, yy - r, r, r * 1.1, k, 0.15, 18); fill(g, [b], '#1f2a52', 1, k); stroke(g, [b], { w: 0.9, a: 0.45, double: false, halo: 0, seed: k }); }
      stroke(g, 'M-100 560 Q100 548 260 566 M-80 580 Q120 570 300 588', { w: 0.8, a: 0.22, double: false, halo: 0 }); }
  }
  drawVillage(ctx, t) {
    const p = this.p; const L = layer('village', 210, 470, 250, 110, (g) => { const R = R0(77); this.houses = [];
      for (let k = 0; k < 9; k++) { const x = 222 + k * 25 + R() * 6, w = 14 + R() * 8, hh = 12 + R() * 12, y = 540 - (k % 3) * 9 + R() * 4; const roof = y - hh - 7 - R() * 4;
        const d = `M${N(x)} ${N(y)} L${N(x)} ${N(y - hh)} L${N(x + w / 2)} ${N(roof)} L${N(x + w)} ${N(y - hh)} L${N(x + w)} ${N(y)} Z`; fill(g, d, '#191b48', 1, k); stroke(g, d, { w: 0.9, a: 0.55, double: false, halo: 0.3, seed: k }); } });
    blit(ctx, L);
    // fenêtres allumées (plus nombreuses quand l'histoire avance) et le chemin de lumière qui descend vers l'île
    const R = R0(77); for (let k = 0; k < 9; k++) { const x = 222 + k * 25 + R() * 6, w = 14 + R() * 8, hh = 12 + R() * 12, y = 540 - (k % 3) * 9 + R() * 4; R(); R();
      const on = 0.55 + 0.45 * Math.sin(t * 0.3 + k * 1.7); if (k / 9 > 0.35 + p * 0.65 && on < 0.9) continue; ctx.globalAlpha = 0.65 + 0.35 * on; ctx.fillStyle = '#ffd48a'; ctx.fillRect(x + w * 0.3, y - hh * 0.62, 3, 3.4); if (w > 18) ctx.fillRect(x + w * 0.62, y - hh * 0.62, 3, 3.4); }
    ctx.globalAlpha = 1;
  }
  drawRibbon(ctx, t, side) {
    const n = Math.max(3, this.mem.length); const memPos = [];
    if (side === 'back') { let d = ''; for (let i = 0; i <= 60; i++) { const [x, y] = ribAt(i / 60); d += (i ? 'L' : 'M') + N(x + Math.sin(t * 0.6 + i * 0.2) * 1.5) + ' ' + N(y + Math.sin(t * 0.8 + i * 0.25) * 2) + ' '; }
      stroke(ctx, d, { w: 0.9, a: 0.35 + this.p * 0.2, double: false, halo: 1, seed: 70 }); return; }
    // les souvenirs : des photos suspendues au fil, une par gommette ; les cadres vides attendent les suivants
    for (let i = 0; i < n; i++) { const u = 0.1 + (i / Math.max(1, n - 1)) * 0.78; const [x, y] = ribAt(u); const id = this.mem[i]; const isNew = id && i >= this.memNew; const born = isNew ? smooth(1.5 + (i - this.memNew) * 0.5, 3 + (i - this.memNew) * 0.5, t - this.t0) : 1;
      if (born <= 0.01) continue; const sw = Math.sin(t * 0.7 + i * 1.3) * 0.1, bob = Math.sin(t * 0.9 + i) * 2.4; const mx = x + Math.sin(t * 0.6 + i * 0.2) * 1.5, my = y + Math.sin(t * 0.8 + i * 0.25) * 2 + 10 + bob;
      const fl = this.memPos?.[i]?.flash ? Math.max(0, 1 - (t - this.memPos[i].flash) / 1.5) : 0; memPos.push({ x: mx, y: my + 12, i, id, flash: this.memPos?.[i]?.flash });
      ctx.save(); ctx.translate(mx, my); ctx.rotate(sw); ctx.scale(born, born); ctx.globalAlpha = id ? 1 : 0.45;
      stroke(ctx, 'M0 -10 L0 -2', { w: 0.7, a: 0.6, double: false, halo: 0 });
      const fr = 'M-11 -2 L11 -2 L11 24 L-11 24 Z'; fill(ctx, fr, '#f3e6cc', id ? 0.95 : 0.25, 400 + i, 0.4); stroke(ctx, fr, { w: 1, a: 0.85, double: false, halo: 0.8, seed: 400 + i });
      const ph = 'M-8.5 1 L8.5 1 L8.5 17 L-8.5 17 Z'; fill(ctx, ph, id ? '#262a5c' : '#1a1c44', 1, 420 + i, 0.3);
      if (id) drawSticker(ctx, 0, 9, 6.2 * (1 + fl * 0.15), id, {}); ctx.globalAlpha = 1;
      stroke(ctx, 'M-2 -4 L-1.4 0 M2 -4 L1.4 0', { w: 1.4, color: '#c9a070', double: false, halo: 0 }); // la petite pince
      ctx.restore(); }
    this.memPos = memPos;
  }
  drawTree(ctx, t) {
    // un arbre penché au bord de l'île, sa branche passe au-dessus de lui ; feuillage peint une fois, il se balance
    const L = layer('tree', -60, 230, 320, 390, (g) => {
      const trunk = 'M14 612 C6 540 18 470 40 420 C58 380 92 340 150 318 L156 330 C104 352 72 390 58 430 C44 474 36 540 40 612 Z';
      fill(g, trunk, '#2a1f45', 1, 600, 0.6); stroke(g, trunk, { w: 1.8, seed: 600, halo: 1 });
      stroke(g, 'M58 470 C40 440 20 420 -6 410 M48 520 C70 500 84 498 96 480 M120 330 C140 300 170 296 200 300', { w: 2, seed: 601, halo: 0.8 });
      const R = R0(9); const cl = [[-10, 372, 38], [26, 336, 40], [70, 300, 44], [120, 282, 42], [168, 286, 36], [205, 304, 28], [-30, 420, 28], [96, 322, 30]];
      for (const [x, y, r] of cl) { const b = blob(x, y, r, r * 0.8, x * 0.1, 0.22, 32); fill(g, [b], '#26404a', 1, x | 0, 0.7); stroke(g, [b], { w: 1.3, a: 0.75, double: false, halo: 0.8, seed: x | 0 }); }
      for (let i = 0; i < 120; i++) { const [x, y, r] = cl[(R() * cl.length) | 0]; const a = R() * TAU, dd = R() * r * 0.8; const lx = x + Math.cos(a) * dd, ly = y + Math.sin(a) * dd * 0.8; const la = R() * TAU;
        const lf = `M${N(lx)} ${N(ly)} q${N(Math.cos(la) * 4 - Math.sin(la) * 2.5)} ${N(Math.sin(la) * 4 + Math.cos(la) * 2.5)} ${N(Math.cos(la) * 8)} ${N(Math.sin(la) * 8)} q${N(-Math.cos(la) * 4 + Math.sin(la) * 2.5)} ${N(-Math.sin(la) * 4 - Math.cos(la) * 2.5)} ${N(-Math.cos(la) * 8)} ${N(-Math.sin(la) * 8)}`;
        fill(g, lf, R() < 0.5 ? '#3d6a5a' : '#58806a', 0.75, i, 0.2); } });
    const sw = Math.sin(t * 0.5) * 0.008 + noise2(t * 0.3, 4) * 0.006; ctx.save(); ctx.translate(20, 612); ctx.rotate(sw); ctx.translate(-20, -612); blit(ctx, L);
    // des feuilles et des fleurs qui frémissent au vent (dessinées vivantes), de plus en plus de fleurs avec l'histoire
    const R = R0(19); const nb = 6 + Math.round(this.p * 18);
    for (let i = 0; i < 34; i++) { const x = -20 + R() * 230, y = 268 + R() * 120; if (Math.hypot(x - 90, y - 320) > 150) continue; const wv = Math.sin(t * 1.3 + i * 0.7 + noise2(t * 0.4, i) * 2) * 0.5; const bl = i < nb;
      ctx.save(); ctx.translate(x, y); ctx.rotate(wv + i);
      if (bl) { const c = PETAL[i % PETAL.length]; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ctx.fillStyle = c; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 2.4, 1.6, a, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(0, 0, 1.1, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = i % 2 ? '#6a9a74' : '#8ab07a'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.ellipse(3, 0, 4, 1.8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      ctx.restore(); }
    // les lanternes, suspendues à la branche (allumées une à une au fil de l'histoire)
    this.lant = []; const lit = 1 + Math.round(this.p * 4);
    [[62, 354, 34], [104, 318, 46], [146, 300, 28], [184, 304, 52], [30, 400, 26]].forEach(([x, y, len], i) => { const a = Math.sin(t * 0.9 + i * 1.7) * 0.07 + noise2(t * 0.5, i) * 0.04; const lx = x + Math.sin(a) * len, ly = y + Math.cos(a) * len;
      stroke(ctx, `M${x} ${y} L${N(lx)} ${N(ly)}`, { w: 0.7, a: 0.6, double: false, halo: 0 }); const on = i < lit;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(-a); const b = 'M-6 0 L6 0 L7 4 Q7 13 0 14 Q-7 13 -7 4 Z'; fill(ctx, b, on ? '#f6cf86' : '#3a3560', on ? 0.95 : 0.8, 700 + i, 0.3); stroke(ctx, b, { w: 1, a: 0.85, double: false, halo: 0.6, seed: 700 + i });
      if (on) { ctx.fillStyle = '#fff3cf'; ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3 + i * 2); ctx.beginPath(); ctx.arc(0, 7, 2.6, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
      stroke(ctx, 'M-4 0 L4 0 L3 -2.5 L-3 -2.5 Z', { w: 0.9, double: false, halo: 0 }); ctx.restore(); this.lant.push({ x: lx, y: ly + 7, on }); });
    ctx.restore();
  }
  drawIsle(ctx, t) {
    const L = layer('isle', -20, 580, 400, 190, (g) => {
      const top = []; for (let x = 0; x <= 352; x += 8) top.push([x, ISLE + this.isleDip(x)]);
      const under = [[356, ISLE + 6 * 0.72], [350, ISLE + 26 * 0.72], [326, ISLE + 46 * 0.72], [300, ISLE + 58 * 0.72], [270, ISLE + 82 * 0.72], [236, ISLE + 96 * 0.72], [206, ISLE + 128 * 0.72], [186, ISLE + 150 * 0.72], [170, ISLE + 124 * 0.72], [140, ISLE + 104 * 0.72], [104, ISLE + 92 * 0.72], [60, ISLE + 66 * 0.72], [24, ISLE + 50 * 0.72], [2, ISLE + 26 * 0.72], [-4, ISLE + 6 * 0.72]];
      const d = poly([...top, ...under]); fill(g, d, '#2a2350', 1, 800, 0.7);
      // strates de roche, racines qui pendent
      stroke(g, `M30 ${ISLE + 36 * 0.72} Q120 ${ISLE + 52 * 0.72} 220 ${ISLE + 44 * 0.72} M70 ${ISLE + 62 * 0.72} Q160 ${ISLE + 78 * 0.72} 260 ${ISLE + 66 * 0.72} M140 ${ISLE + 94 * 0.72} Q190 ${ISLE + 104 * 0.72} 236 ${ISLE + 90 * 0.72} M180 ${ISLE + 126 * 0.72} L196 ${ISLE + 118 * 0.72}`, { w: 0.9, a: 0.3, double: false, halo: 0 });
      stroke(g, `M90 ${ISLE + 90 * 0.72} q-4 16 2 28 M250 ${ISLE + 86 * 0.72} q6 14 0 30 q-3 6 1 12 M192 ${ISLE + 146 * 0.72} q2 10 -3 18`, { w: 1, a: 0.6, double: false, halo: 0.4, seed: 803 });
      stroke(g, d, { w: 2, seed: 801, halo: 1.2 });
      // l'herbe : un liseré vert-bleu sur le dessus
      const gr = poly([...top, ...top.slice().reverse().map(([x, y]) => [x, y + 9 + Math.sin(x * 0.2) * 2])]); fill(g, gr, '#2f4d55', 1, 802, 0.5);
    });
    blit(ctx, L);
    // brins d'herbe au vent (un seul trait pour toute l'île)
    let gd = ''; const R = R0(5); for (let i = 0; i < 70; i++) { const x = 4 + R() * 346, y = ISLE + this.isleDip(x) + 2; const hh = 5 + R() * 8; const w = Math.sin(t * 1.4 + x * 0.05) * 2.2 + noise2(t * 0.5, x * 0.02) * 2; gd += `M${N(x)} ${N(y)} q${N(w * 0.4)} ${N(-hh * 0.5)} ${N(w)} ${N(-hh)} `; }
    stroke(ctx, gd, { w: 0.9, color: '#9fc9a6', a: 0.75, double: false, halo: 0.3, seed: 810 });
    // la plante de la fenêtre, dans son pot, au bord de l'île : sa fleur s'est ouverte sous la pluie
    this.drawPot(ctx, 318, ISLE + this.isleDip(318) + 1, t);
    // la tasse qui fume, à côté de lui
    this.drawCup(ctx, 98, ISLE + this.isleDip(98) + 2, t);
    // les fleurs de l'île
    for (const f of this.flowers) { const g = f.born < 0 ? 1 : easeOut(clamp((t - this.t0 - f.born) / 1.6, 0, 1)); if (g <= 0.01) continue; const w = Math.sin(t * 1.1 + f.ph + f.x * 0.02) * 0.18 + noise2(t * 0.4, f.x) * 0.12;
      const hh = f.h * g; const tx = f.x + Math.sin(w) * hh, ty = f.y - Math.cos(w) * hh; stroke(ctx, `M${N(f.x)} ${N(f.y)} Q${N(f.x + Math.sin(w) * hh * 0.4)} ${N(f.y - hh * 0.6)} ${N(tx)} ${N(ty)}`, { w: 0.9, color: '#8fbf98', double: false, halo: 0.3 });
      const r = f.r * smooth(0.5, 1, g); if (r < 0.3) continue; ctx.fillStyle = f.c; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + f.ph + w; ctx.beginPath(); ctx.ellipse(tx + Math.cos(a) * r * 0.75, ty + Math.sin(a) * r * 0.75, r * 0.62, r * 0.42, a, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#fff1c4'; ctx.beginPath(); ctx.arc(tx, ty, r * 0.32, 0, TAU); ctx.fill(); }
    // lui, et le chat endormi contre lui
    this.hero.draw(ctx);
    drawCat(ctx, CAT.x, CAT.y - 55 * CAT.s, CAT.s, this.cat, { local: 1 });
  }
  drawPot(ctx, x, y, t) {
    const bloom = smooth(0.15, 0.45, this.p); const w = Math.sin(t * 0.9) * 0.06;
    ctx.save(); ctx.translate(x, y); const pot = 'M-10 0 L-12 -16 L12 -16 L10 0 Z'; fill(ctx, pot, '#b86a4e', 1, 820, 0.4); stroke(ctx, pot, { w: 1.2, seed: 820, halo: 0.6 }); stroke(ctx, 'M-13 -16 L13 -16 L13 -12 L-13 -12 Z', { w: 1, double: false, halo: 0 });
    ctx.rotate(w); stroke(ctx, `M0 -16 Q-2 -30 1 ${N(-36 - bloom * 10)}`, { w: 1.3, color: '#8fbf98', double: false, halo: 0.3 });
    for (const [a, l, yy] of [[-2.4, 9, -22], [-0.7, 8, -27], [-2.6, 7, -31]]) { ctx.save(); ctx.translate(0, yy); ctx.rotate(a + Math.sin(t * 1.2 + yy) * 0.08); fill(ctx, `M0 0 Q${l / 2} -3.5 ${l} 0 Q${l / 2} 3.5 0 0`, '#6fae7c', 1, 830, 0.3); ctx.restore(); }
    const fy = -36 - bloom * 10; if (bloom > 0.05) { for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3; ctx.fillStyle = '#f3a9bd'; ctx.beginPath(); ctx.ellipse(1 + Math.cos(a) * 3.6 * bloom, fy + Math.sin(a) * 3.6 * bloom, 3.4 * bloom, 2.2 * bloom, a, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#ffe7a8'; ctx.beginPath(); ctx.arc(1, fy, 1.6 * bloom, 0, TAU); ctx.fill(); } else { ctx.fillStyle = '#8fbf98'; ctx.beginPath(); ctx.ellipse(1, fy, 1.8, 3, 0, 0, TAU); ctx.fill(); }
    ctx.restore(); this.potFlower = { x: x + 1, y: y + fy, on: bloom };
  }
  drawCup(ctx, x, y, t) {
    const m = 'M-6 0 L-7 -11 L7 -11 L6 0 Z';
    ctx.save(); ctx.translate(x, y); fill(ctx, m, '#efdcc0', 1, 840, 0.3); stroke(ctx, m, { w: 1.1, seed: 840, halo: 0.6 }); stroke(ctx, 'M7 -9 q5 0 4.5 4 q-0.5 3 -5 2.6', { w: 1, double: false, halo: 0 }); stroke(ctx, 'M-6 -7 Q0 -5 6 -7', { w: 1.4, color: '#e98a72', double: false, halo: 0 });
    let d = ''; for (let i = 0; i < 2; i++) { const ph = t * 0.8 + i * 2.4; d += `M${-2 + i * 4} -13 `; for (let j = 1; j <= 7; j++) d += `L${N(-2 + i * 4 + Math.sin(ph + j * 0.8) * (1 + j * 0.6))} ${N(-13 - j * 4)} `; }
    stroke(ctx, d, { w: 0.8, a: 0.4, double: false, halo: 0.6 }); ctx.restore();
  }
  drawMeadow(ctx, t) {
    const v = view(); const L = layer('meadow', -140, 700, 680, 300, (g) => {
      const top = []; for (let x = -140; x <= 540; x += 10) top.push([x, 742 - Math.sin(x * 0.012 + 0.4) * 14 - Math.sin(x * 0.04) * 3]);
      const d = poly([...top, [540, 1000], [-140, 1000]]); const gr = g.createLinearGradient(0, 720, 0, 900); gr.addColorStop(0, '#1d2a52'); gr.addColorStop(1, '#0d1030'); fill(g, d, gr, 1, 900, 0.7);
      stroke(g, [top.flat()], { w: 1.4, a: 0.6, double: false, halo: 1, seed: 901 }); });
    blit(ctx, L);
    // l'herbe haute du premier plan, qui ondule
    let gd = ''; const R = R0(13); for (let i = 0; i < 90; i++) { const x = v.x0 - 20 + R() * (v.x1 - v.x0 + 40), y = 744 - Math.sin(x * 0.012 + 0.4) * 14 + R() * 90; const hh = 10 + R() * 18; const w = Math.sin(t * 1.2 + x * 0.03 + y * 0.01) * 3 + noise2(t * 0.45, x * 0.03) * 3; gd += `M${N(x)} ${N(y)} q${N(w * 0.3)} ${N(-hh * 0.55)} ${N(w)} ${N(-hh)} `; }
    stroke(ctx, gd, { w: 1, color: '#7fae95', a: 0.55, double: false, halo: 0.3, seed: 910 });
    // petites fleurs dans la prairie, de plus en plus nombreuses
    const nf = 4 + Math.round(this.p * 14); const R2 = R0(23); for (let i = 0; i < nf; i++) { const x = v.x0 + 10 + R2() * (v.x1 - v.x0 - 20), y = 752 + R2() * 90; if (Math.hypot(x - FLOWER.x, y - FLOWER.y) < 44 || Math.hypot(x - BOOK.x, y - BOOK.y) < 30 || Math.hypot(x - STAR.x, y - STAR.y) < 30) continue;
      const w = Math.sin(t * 1.1 + i) * 2; const c = PETAL[i % PETAL.length]; stroke(ctx, `M${N(x)} ${N(y + 10)} Q${N(x + w * 0.4)} ${N(y + 4)} ${N(x + w)} ${N(y)}`, { w: 0.8, color: '#8fbf98', double: false, halo: 0 });
      ctx.fillStyle = c; ctx.globalAlpha = 0.9; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ctx.beginPath(); ctx.arc(x + w + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 1.8, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
  }
  /** La fleur lumineuse : commencer, reprendre. Elle respire, ses pétales bougent ; touchée, elle s'ouvre en grand. */
  drawFlower(ctx, t) {
    const pr = this.press.flower, go = this.goT ? clamp((t - this.goT) / 0.9, 0, 1) : 0; const br = 1 + Math.sin(t * 1.4) * 0.03;
    const open = 0.82 + 0.06 * Math.sin(t * 0.9) + easeOut(go) * 0.4; const S = br * (1 - pr * 0.08) * (1 + easeOut(go) * 0.12);
    ctx.save(); ctx.translate(FLOWER.x, FLOWER.y); ctx.scale(S, S);
    stroke(ctx, 'M0 20 Q-3 34 2 48', { w: 2, color: '#8fbf98', double: false, halo: 0.4 }); // la tige
    ctx.save(); ctx.translate(-2, 34); ctx.rotate(-0.6 + Math.sin(t * 1.1) * 0.06); const lf = 'M0 0 Q-14 -8 -26 -2 Q-14 6 0 0 Z'; fill(ctx, lf, '#5f9c78', 1, 950, 0.3); stroke(ctx, lf, { w: 1, double: false, halo: 0.4, seed: 950 }); ctx.restore();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU - Math.PI / 2 + Math.sin(t * 0.8 + k) * 0.04 + go * 0.5; const rr = 15 * open;
      ctx.save(); ctx.rotate(a); ctx.translate(rr, 0); const pt = `M-12 0 Q-4 -13 12 -1 Q12 1 12 1 Q-4 13 -12 0 Z`;
      const g = ctx.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, '#ffd9a8'); g.addColorStop(1, '#f6a9b8'); fill(ctx, pt, g, 0.95, 960 + k, 0.25); stroke(ctx, pt, { w: 1.1, a: 0.9, double: false, halo: 0.8, seed: 960 + k }); ctx.restore(); }
    const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, 12); cg.addColorStop(0, '#fff6d8'); cg.addColorStop(1, '#ffd27a'); ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill(); stroke(ctx, [blob(0, 0, 11, 11, 3, 0.04, 20)], { w: 1, double: false, halo: 0.5 });
    ctx.fillStyle = '#7a4a3a'; ctx.globalAlpha = 0.85 * (1 - go); ctx.beginPath(); ctx.moveTo(-3, -5.5); ctx.lineTo(5.5, 0); ctx.lineTo(-3, 5.5); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1; // le petit triangle « lecture »
    ctx.restore();
  }
  /** Le petit carnet : recommencer l'histoire. Son signet se balance ; touché, sa couverture s'entrouvre. */
  drawBook(ctx, t) {
    if (!this.resume) return; const pr = this.press.book; this.bo = lerp(this.bo || 0, this.bookOpen ? 1 : 0, 0.12);
    ctx.save(); ctx.translate(BOOK.x, BOOK.y); ctx.rotate(-0.12); ctx.scale(1 - pr * 0.08, 1 - pr * 0.08);
    const pages = 'M-17 -12 L17 -12 L17 12 L-17 12 Z'; fill(ctx, pages, '#f3e6cc', 1, 970, 0.3); stroke(ctx, pages, { w: 1, double: false, halo: 0.5, seed: 970 });
    stroke(ctx, 'M-14 -6 L-2 -6 M-14 -1 L-4 -1 M-14 4 L-6 4 M3 -6 L14 -6 M3 -1 L12 -1', { w: 0.7, color: '#8a7aa8', a: 0.7 * this.bo, double: false, halo: 0 });
    const cw = 34 * (1 - this.bo * 0.55); const cover = `M-17 -13 L${N(-17 + cw)} -13 L${N(-17 + cw)} 13 L-17 13 Z`; fill(ctx, cover, '#6a5a9a', 1, 971, 0.4); stroke(ctx, cover, { w: 1.3, seed: 971, halo: 0.8 });
    if (this.bo < 0.5) { ctx.fillStyle = '#f4b8c8'; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ctx.beginPath(); ctx.arc(-1 + Math.cos(a) * 2.6, -2 + Math.sin(a) * 2.6, 2, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(-1, -2, 1.3, 0, TAU); ctx.fill(); }
    const sw = Math.sin(t * 1.3) * 3; stroke(ctx, `M10 13 Q${N(11 + sw * 0.3)} 19 ${N(9 + sw)} 25`, { w: 1.6, color: '#e98a72', double: false, halo: 0.3 }); // le signet
    ctx.restore();
  }
  /** L'étoile basse : les réglages. Elle scintille et tourne un peu sur elle-même. */
  drawStar(ctx, t) {
    const pr = this.press.star, a = this.act.star ? clamp((t - this.act.star) / 0.8, 0, 1) : 1; const spin = (1 - easeOut(a)) * TAU * 0.5 + Math.sin(t * 0.6) * 0.12; const tw = 1 + 0.12 * Math.sin(t * 2.3) + 0.06 * Math.sin(t * 5.1);
    ctx.save(); ctx.translate(STAR.x, STAR.y + Math.sin(t * 0.9) * 2); ctx.rotate(spin); ctx.scale(tw * (1 - pr * 0.1), tw * (1 - pr * 0.1));
    const st = 'M0 -14 Q2 -2 14 0 Q2 2 0 14 Q-2 2 -14 0 Q-2 -2 0 -14 Z'; fill(ctx, st, '#ffe7a8', 1, 980, 0.2); stroke(ctx, st, { w: 1.1, double: false, halo: 1, seed: 980 });
    ctx.rotate(Math.PI / 4); ctx.scale(0.5, 0.5); fill(ctx, st, '#fff4d6', 0.8, 981, 0); ctx.restore();
  }
  /** Le tout premier plan : de grandes fleurs et feuilles floues, qui bougent au vent. */
  drawBokeh(ctx, t, v) {
    const items = [[v.x0 + 8, 842, 34, '#f4b8c8', 0.0], [v.x0 - 6, 720, 26, '#5f9c78', 1], [v.x1 - 10, 852, 38, '#c9b8f0', 0.6], [v.x1 + 4, 708, 24, '#5f9c78', 2.1], [v.x1 - 54, 880, 26, '#f6c9a0', 1.4]];
    for (const [x, y, r, c, ph] of items) { const w = Math.sin(t * 0.7 + ph) * 4; ctx.save(); ctx.translate(x + w, y); ctx.rotate(Math.sin(t * 0.5 + ph) * 0.06);
      ctx.globalAlpha = 0.16; ctx.fillStyle = c; for (const f of [1.2, 1, 0.78]) { ctx.beginPath(); if (c === '#5f9c78') ctx.ellipse(0, 0, r * f, r * 0.42 * f, 0.6, 0, TAU); else for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + ph; ctx.moveTo(Math.cos(a) * r * 0.5 * f + r * 0.45 * f, Math.sin(a) * r * 0.5 * f); ctx.arc(Math.cos(a) * r * 0.5 * f, Math.sin(a) * r * 0.5 * f, r * 0.45 * f, 0, TAU); } ctx.fill(); }
      ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  light(ctx) {
    const t = G.t, p = this.p, o = this.off; const wk = 0.25 + p * 0.75; const b = 0.85 + 0.15 * Math.sin(t * 1.3);
    ctx.save(); ctx.translate(-o.x * 0.45 * 9, -o.y * 0.45 * 5); glow(ctx, 300, 500, 230, lerp(250, 22, wk), 0.18 + 0.14 * wk); glow(ctx, 300, 520, 90, lerp(240, 30, wk), 0.12 + 0.1 * wk); ctx.restore();
    ctx.save(); ctx.translate(-o.x * 0.2 * 9, -o.y * 0.2 * 5); glow(ctx, MOON.x, MOON.y, 70, 48, 0.16); ctx.restore();
    ctx.save(); ctx.translate(-o.x * 9, -o.y * 5);
    for (const l of this.lant || []) if (l.on) { glow(ctx, l.x, l.y, 34 * b, 40, 0.3); glow(ctx, l.x, l.y, 10, 48, 0.5); }
    glow(ctx, HERO.x + 20, HERO.y - 40, 110, 36, 0.07 + p * 0.05);
    if (this.potFlower?.on > 0.1) glow(ctx, this.potFlower.x, this.potFlower.y, 22, 345, 0.25 * this.potFlower.on);
    glow(ctx, 98, ISLE - 8, 18, 30, 0.12);
    for (const m of this.memPos || []) { const f = m.flash ? Math.max(0, 1 - (t - m.flash) / 1.5) : 0; if (m.id) glow(ctx, m.x, m.y, 26 + f * 20, GOM[m.id]?.h ?? 44, 0.12 + f * 0.4); }
    // de petites lumières qui voyagent le long du fil
    for (let i = 0; i < 3; i++) { const u = ((t * 0.035 + i / 3) % 1); const [x, y] = ribAt(u); ctx.save(); ctx.translate(o.x * 0.3 * 9, o.y * 0.3 * 5); glow(ctx, x, y, 9, 44, 0.5 * Math.sin(u * Math.PI)); ctx.restore(); }
    ctx.restore();
    ctx.save(); ctx.translate(-o.x * 1.35 * 9, -o.y * 1.35 * 5); const go = this.goT ? clamp((t - this.goT) / 1.2, 0, 1) : 0;
    glow(ctx, FLOWER.x, FLOWER.y, (60 + go * 260) * b, 38, 0.32 + go * 0.4); glow(ctx, FLOWER.x, FLOWER.y, 24, 46, 0.5);
    glow(ctx, STAR.x, STAR.y, 30 * b, 48, 0.32); if (this.resume) glow(ctx, BOOK.x, BOOK.y, 26, 270, 0.14 + this.press.book * 0.3);
    ctx.restore();
  }
}
