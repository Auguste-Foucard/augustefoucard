// Deuxième partie, suite et fin. Le parc et un chien qui rapporte la balle (il s'appelle Cookie, évidemment),
// le message qu'on n'osait plus envoyer (il s'envole en avion de papier), puis le toit, la nuit : on relie les
// étoiles du carnet, la caméra s'envole, et c'est un peu être astronaute.
import { G, SAVE, sleep, until, camTo, camSet, view, warmTo } from './engine.js';
import { stroke, fill, blob, handText, INK } from './ink.js';
import { glow, burst, chestLight, hsl, Motes, reflect, shafts, ribbon } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp, carnetButton, pulseCarnet } from './ui.js';
import { Hero, arm } from './hero.js';
import { obj, wash, plant } from './draw.js';
import { GOM, ORDER as GORDER } from './sticker.js';
import { drawDog, dogState, dogUpdate } from './dog.js';
import { gather, peak } from './scenes3.js';
import { seeded, bird, clouds } from './scenes5.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, smooth } from './util.js';

const N = (v) => +v.toFixed(1);
function sky(ctx, y0, y1, stops) { const v = view(); const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([u, c]) => g.addColorStop(u, c)); ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, y0, v.x1 - v.x0 + 40, y1 - y0); }

// ---------- Le parc ----------
const PG = 700; // le sol
const HOME = { x: 112, ball: 152 };
export class Chien {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.dog = { x: 560, dir: -1, st: dogState(), vx: 0, y: 0, vy: 0, mode: 'arrive', t: 0 }; this.dog.st.ball = true; this.dog.st.run = 1;
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, state: 'mouth', spin: 0 }; this.throws = 0; this.returns = 0; this.drag = null; this.ts = 1; this.hold = 0; this.throwK = 0; this.trail = [];
    this.hero = new Hero({ x: HOME.x, y: PG - 52 * 1.1, s: 1.1, pose: 'stand' }); this.hero.boots = '#e7bf4c'; this.hero.hunchK = 0.2;
    const R = seeded(11); this.tufts = Array.from({ length: 70 }, () => ({ x: R() * 1500 - 200, y: PG - 10 + R() * 150, s: 0.6 + R() * 0.8 }));
    this.flowers = Array.from({ length: 26 }, () => ({ x: R() * 1500 - 200, y: PG + 10 + R() * 120, h: [348, 44, 204, 290, 22][Math.floor(R() * 5)], s: 0.7 + R() * 0.6 }));
    this.cloudL = [{ x: 60, y: 160, w: 200, h: 20, v: 5, s: 7 }, { x: 500, y: 250, w: 140, h: 14, v: 8, s: 8 }];
    this.motes = new Motes([-100, 200, 600, 200, 600, 760, -100, 760], 46, { hue: 46, a: 0.8 });
  }
  get anchor() { return { x: HOME.x + 40, y: PG - 104 }; }
  async enter() {
    camSet(200, 470, 1); audio.loop('wind', true, 0.45); audio.open(1); if (!audio.musicOn) audio.startMusic();
    if (!this.opts.replay) await card('Chapitre cinq', 'Le parc', 2.2);
    stamp('midi'); await sleep(0.6);
    await until(() => this.dog.mode === 'wait'); this.hero.lookX = 0.2; this.hero.smileX = 0.2; await sleep(0.5); audio.bark(1.1); await sleep(0.4);
    if (!this.opts.replay) await say('Salut, toi.', { hold: 1.4 });
    this.hint = { kind: 'drag', x: HOME.ball, y: PG - 6, x2: HOME.ball - 70, y2: PG + 50, label: 'Tire la balle, puis lâche', delay: 1.6, ly: 800 };
    await until(() => this.throws >= 1); this.hint = null;
    // il rapporte, on relance (l'indice revient si on hésite)
    while (this.returns < 3) { await until(() => this.returns >= 3 || (this.dog.mode === 'wait' && this.ball.state === 'feet')); if (this.returns >= 3) break; const n = this.throws;
      this.hint = { kind: 'drag', x: this.ball.x, y: PG - 6, x2: this.ball.x - 70, y2: PG + 50, label: '', delay: 3, ly: 800 }; await until(() => this.throws > n); this.hint = null; }
    await sleep(0.4);
    // il se baisse pour le caresser ; c'est là que ça éclot
    this.pet = 1; this.dog.st.happy = 1; this.hero.closeT = 0.5; await sleep(0.8);
    const first = await gather(this, 'chien', { x: this.dog.x - 10, y: PG - 70 });
    if (!first) return;
    warmTo(0.88); this.pet = 0; this.hero.closeT = 0; await sleep(0.8);
    // quelqu'un l'appelle, de loin : ce n'est pas son chien. Sa maîtresse arrive au bout de l'allée, la laisse à la main.
    this.owner = { x: 470, tx: 368, wave: 0, walk: 1, a: 0 }; await sleep(0.6);
    audio.hiss({ f: 1200, q: 1, a: 0.02, dec: 0.3 }); this.owner.wave = 1; say('« Cookie ! Viens ! »', { kind: 'quiet', hold: 2, pos: 'high' }); await sleep(0.5);
    this.dog.st.ear = 1.2; this.dog.dir = 1; audio.bark(1.15, true); this.hero.lookX = 0.5; await sleep(0.4); this.dog.mode = 'toOwner';
    await until(() => this.dog.mode === 'withOwner'); this.owner.wave = 0; await sleep(1.4);
    // ils repartent ensemble ; lui reste là, un instant, sans bouger
    this.owner.tx = 900; this.dog.mode = 'leave'; this.hero.smileX = 0; await sleep(2.2);
    this.hero.lookX = 0.2; await say('Cookie.', { hold: 1.6 }); await sleep(0.4);
    await say('Il doit s’appeler Cookie !', { kind: 'child', hold: 2.6 });
    // il comprend la coïncidence, et le sourire vient tout seul
    this.hero.smileX = 0.5; this.hero.blushX = 0.3; await sleep(0.8); await say('Il n’est pas à moi.', { hold: 1.6 }); await say('C’est pas grave.', { hold: 1.8 });
    this.hero.mouth = 0.6; this.hero.smileX = 0.85; this.hero.blushX = 0.5; this.hero.perkT = 1; this.laugh = G.t; audio.arp([9, 12, 14], { kind: 'keys', vel: 0.2, gap: 0.09 }); await sleep(1.2); this.hero.mouth = 0; this.hero.perkT = 0.5;
    await sleep(1.2); this.dir.next();
  }
  update(dt0) {
    const dt = dt0 * this.ts; const h = this.hero; const D = this.dog; const B = this.ball; const st = D.st;
    // le personnage : ramasser, viser, lancer
    if (this.drag) { h.grab('b', B.x, B.y, 1); h.setHand('b', 'grip'); h.blend('stand', 'crouch', 0.15); this.throwK = 0; }
    else if (this.throwK > 0) { this.throwK = Math.max(0, this.throwK - dt0 * 2.4); h.grab('b', null); h.blend('stand', 'throw', Math.sin(this.throwK * Math.PI) * 0.9); h.setHand('b', 'open'); }
    else if (this.pet) { h.blend('stand', 'crouch', 1); h.grab('b', D.x - 30, PG - 66, 1); h.setHand('b', 'flat'); }
    else { h.blend('stand', 'crouch', B.state === 'feet' && G.idle > 3 ? 0.1 : 0); h.grab('b', null); h.setHand('b', 'relax'); }
    h.update(dt);
    // la balle
    if (B.state === 'air' || B.state === 'ground') {
      B.vy += 620 * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.spin += B.vx * dt * 0.08;
      if (B.y > PG - 7) { B.y = PG - 7; if (Math.abs(B.vy) > 120) { B.vy *= -0.45; B.vx *= 0.7; audio.thock(160, clamp(Math.abs(B.vy) / 900, 0.05, 0.2)); B.state = 'ground'; } else { B.vy = 0; B.vx *= Math.exp(-dt * 3); B.state = 'ground'; } }
      if (B.state === 'air' && G.t - (this.lastTrail || 0) > 0.03) { this.lastTrail = G.t; this.trail.push({ x: B.x, y: B.y, t: G.t }); }
    }
    this.trail = this.trail.filter((p) => G.t - p.t < 0.6);
    // le chien
    const mouth = () => ({ x: D.x + D.dir * 34 * 0.72, y: PG - D.y - 50 });
    const runTo = (tx, speed = 300) => { const dx = tx - D.x; const s = clamp(dx * 4, -speed, speed); D.vx = lerp(D.vx, s, 1 - Math.exp(-dt * 6)); D.x += D.vx * dt; if (Math.abs(D.vx) > 20) D.dir = Math.sign(D.vx); st.run = clamp(Math.abs(D.vx) / 240, 0, 1); return Math.abs(dx) < 8; };
    if (D.mode === 'arrive') { st.happy = 0.8; if (runTo(HOME.ball + 70, 260)) { D.mode = 'drop'; D.t = 0; } }
    else if (D.mode === 'drop') { D.t += dt; st.run = 0; D.dir = -1; if (D.t > 0.35 && st.ball) { st.ball = false; Object.assign(B, { state: 'ground', x: HOME.ball + 34, y: PG - 30, vx: -60, vy: -60 }); audio.thock(170, 0.12); this.returns += this.throws > 0 ? 1 : 0; } if (D.t > 0.9) { D.mode = 'wait'; B.state = B.state === 'ground' && Math.abs(B.vx) < 5 ? 'feet' : B.state; } }
    else if (D.mode === 'wait') { st.run = 0; const bow = this.hint && !G.touching ? (G.nudge || 0) * Math.max(0, Math.sin(G.t * 1.4)) ** 2 : 0; /* il s'impatiente : se dresse, s'aplatit en position de jeu, regarde la balle */ st.sit = lerp(st.sit, 1 - bow * 0.8, 1 - Math.exp(-dt * 4)); st.tilt = lerp(st.tilt || 0, bow * 0.22, 1 - Math.exp(-dt * 5)); if (bow > 0.7 && !this.bowed) { this.bowed = true; audio.bark(1.25, true); } if (bow < 0.1) this.bowed = false; st.happy = 0.9; D.dir = -1; if (B.state === 'ground' && Math.abs(B.vx) < 4 && Math.abs(B.x - HOME.ball) < 60) B.state = 'feet'; if (Math.random() < dt * 0.25 && B.state === 'feet') audio.bark(1.1, true); }
    else if (D.mode === 'chase') {
      st.sit = lerp(st.sit, 0, 1 - Math.exp(-dt * 8));
      // il court là où la balle va tomber, et saute s'il peut l'attraper en l'air
      let tx = B.x; if (B.state === 'air' && B.vy < 0 && this.throws >= 3) tx = B.x + B.vx * 0.6; else if (B.state === 'air') { const T = (-B.vy + Math.sqrt(Math.max(0, B.vy * B.vy + 2 * 620 * (PG - 60 - B.y)))) / 620; tx = B.x + B.vx * T - D.dir * 20; }
      runTo(tx, 400);
      // au troisième lancer, la balle « veut » être attrapée : elle se laisse un peu guider vers sa gueule
      if (this.throws >= 3 && B.state === 'air' && B.vy > 0) { const m = mouth(); if (Math.abs(m.x - B.x) < 200) B.vx += (m.x - B.x) * dt * 3; }
      if (B.state === 'air' && B.vy > 0 && !D.jump) { const m = mouth(); if (Math.abs(B.x - m.x) < 90 && B.y > PG - 210 && B.y < PG - 70) { D.jump = true; D.vy = 330; audio.bark(1.2, true); if (this.throws >= 3) { this.ts = 0.3; audio.swell(1, 3); } } }
      if (D.jump) { D.y += D.vy * dt; D.vy -= 900 * dt; st.air = clamp(D.y / 50, 0, 1); const m = mouth(); if (B.state === 'air' && dist(B.x, B.y, m.x, m.y) < 34 + (this.throws >= 3 ? 34 : 0)) this.caught(true); if (D.y <= 0) { D.y = 0; D.jump = false; st.air = 0; audio.thock(90, 0.12); } }
      if (B.state === 'ground' && !D.jump) { const m = mouth(); if (Math.abs(B.x - m.x) < 16) this.caught(false); }
    }
    else if (D.mode === 'return') { st.happy = 1; if (D.jump) { D.y += D.vy * dt; D.vy -= 900 * dt; st.air = clamp(D.y / 50, 0, 1); if (D.y <= 0) { D.y = 0; D.jump = false; st.air = 0; audio.thock(90, 0.12); } } if (runTo(HOME.ball + 62, 300) && !D.jump) { D.mode = 'drop'; D.t = 0; this.ts = 1; } }
    else if (D.mode === 'toOwner') { st.ball = false; st.sit = lerp(st.sit, 0, 1 - Math.exp(-dt * 8)); if (runTo(this.owner.x - 60, 320)) { D.mode = 'withOwner'; audio.bark(1.2, true); } }
    else if (D.mode === 'withOwner') { st.run = 0; D.dir = 1; st.sit = lerp(st.sit, 1, 1 - Math.exp(-dt * 4)); st.happy = 1; D.x = lerp(D.x, this.owner.x - 60, 1 - Math.exp(-dt * 3)); }
    else if (D.mode === 'leave') { st.ball = false; st.sit = 0; runTo((this.owner?.x ?? 1400) - 60, 120); D.dir = 1; }
    if (this.owner) { const O = this.owner; const dx = O.tx - O.x; O.x += clamp(dx * 2, -60, 60) * dt; O.walk = Math.abs(dx) > 2 ? 1 : 0; O.ph = (O.ph || 0) + dt * 7 * O.walk; O.a = Math.min(1, O.a + dt * 1.5); }
    if (this.pet && D.mode === 'wait') { D.x = lerp(D.x, HOME.x + 84, 1 - Math.exp(-dt * 3)); st.sit = 0.6; }
    if (st.ball) Object.assign(B, mouth(), { state: 'mouth' });
    dogUpdate(st, dt, D.vx);
    // la caméra suit la balle et le chien quand ils partent loin
    const away = D.mode === 'chase' || (D.mode === 'return' && D.x > 330) || B.state === 'air'; if (this.owner) { G.camT = { x: 236, y: 470, z: 1 }; G.camK = 0.8; if (Math.random() < dt0 * 0.35) audio.bird(rand(-0.6, 0.6), rand(0.95, 1.2)); return; }
    const fx = away ? clamp((Math.max(B.x, D.x) + HOME.x) / 2 + 60, 200, 760) : 200; G.camT = { x: fx, y: 470, z: away ? 0.92 : 1 }; G.camK = 1.6;
    if (Math.random() < dt0 * 0.35) audio.bird(rand(-0.6, 0.6), rand(0.95, 1.2));
  }
  caught(air) {
    const D = this.dog; const B = this.ball; D.st.ball = true; B.state = 'mouth'; D.mode = 'return'; audio.thock(200, 0.12); haptic(air ? 'strong' : 'soft');
    if (air) { audio.arp([7, 11, 14, 16].map((d) => audio.snap(d + this.throws)), { kind: 'kalimba', vel: 0.28, gap: 0.07 }); burst(G.P, B.x, B.y, { n: 30, speed: 110, hues: [92, 48, 70, 34], life: 1.6, k: 4, s: 3.4, grav: 40 });
      if (this.throws >= 3) { peak({ x: B.x, y: B.y }, 'chien'); setTimeout(() => { this.ts = 1; }, 700); } }
    else audio.note(audio.snap(9 + this.throws), { kind: 'keys', vel: 0.22 });
  }
  down(p) { const B = this.ball; if (B.state !== 'feet' || this.dog.mode !== 'wait') return; if (dist(p.x, p.y, B.x, B.y) < 60) { this.drag = { x0: p.x, y0: p.y }; B.state = 'hand'; audio.hiss({ f: 1500, q: 0.7, a: 0.04, dec: 0.08 }); haptic('tick'); this.dog.st.ear = 0.6; } }
  move(p) {
    if (!this.drag) return; G.idle = 0; const A = this.anchor; let dx = p.x - A.x, dy = p.y - A.y; const l = Math.hypot(dx, dy); const max = 70; if (l > max) { dx *= max / l; dy *= max / l; }
    Object.assign(this.ball, { x: A.x + dx, y: A.y + dy }); this.aim = { dx, dy }; this.dog.st.look = clamp(-dx / 60, -1, 1); if (l > 20) this.dog.st.happy = 1;
  }
  up() {
    if (!this.drag) return; this.drag = null; const B = this.ball; const A = this.anchor; const dx = A.x - B.x, dy = A.y - B.y; const pull = Math.hypot(dx, dy);
    let vx = dx * 8.5, vy = dy * 8.5; if (pull < 18) { vx = 260; vy = -380; } // un petit lancer si on a juste touché
    vx = clamp(vx, 160, 430); vy = clamp(vy, -540, -220); Object.assign(B, { state: 'air', vx, vy, x: A.x + 10, y: A.y - 4 });
    this.throws++; this.throwK = 1; this.dog.mode = 'chase'; this.dog.st.sit = 0; this.dog.dir = 1; audio.whoosh(0.1); haptic('soft'); audio.bark(1.15, true);
  }
  draw(ctx) {
    const v = view();
    sky(ctx, v.y0 - 10, 560, [[0, '#24306e'], [0.45, '#4c5a9c'], [0.8, '#c6a2a0'], [1, '#f0cf9e']]); clouds(ctx, this.cloudL, G.t);
    // au loin : une ligne d'arbres et la ville, plus lente (parallaxe)
    ctx.save(); ctx.translate(G.cam.x * 0.45 - 90, 0);
    fill(ctx, 'M-400 560 Q-340 500 -280 540 Q-220 480 -150 530 Q-90 470 -20 525 L40 525 L40 470 L80 470 L80 500 L120 440 L160 500 L200 500 L200 520 Q260 480 330 530 Q400 490 470 530 Q540 470 620 530 Q700 490 780 540 Q860 500 940 545 L1100 560 Z', '#2c3266', 1, 501, 0.4);
    stroke(ctx, 'M-400 560 Q-340 500 -280 540 Q-220 480 -150 530 Q-90 470 -20 525 L40 525 L40 470 L80 470 L80 500 L120 440 L160 500 L200 500 L200 520 Q260 480 330 530 Q400 490 470 530 Q540 470 620 530 Q700 490 780 540 Q860 500 940 545', { w: 1, a: 0.4, double: false }); ctx.restore();
    // la pelouse
    const g = ctx.createLinearGradient(0, 556, 0, v.y1); g.addColorStop(0, '#2a4066'); g.addColorStop(0.3, '#20335a'); g.addColorStop(1, '#141c40'); ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, 556, v.x1 - v.x0 + 40, v.y1 - 556);
    wash(ctx, `M${N(v.x0 - 20)} 556 L${N(v.x1 + 20)} 556 L${N(v.x1 + 20)} ${N(v.y1)} L${N(v.x0 - 20)} ${N(v.y1)} Z`, 'sauge', 0.12, 0, 0); stroke(ctx, `M${N(v.x0 - 20)} 556 L${N(v.x1 + 20)} 556`, { w: 1.2, a: 0.5, double: false });
    // l'allée
    fill(ctx, 'M-300 760 Q200 690 1500 730 L1500 770 Q200 740 -300 800 Z', '#3a3466', 0.6, 502, 0.3);
    // un grand arbre, un banc, un lampadaire
    obj(ctx, 'M18 700 Q26 600 22 470 L48 470 Q46 600 58 700 Z', { w: 1.5, seed: 503, fill: '#2a2140' });
    for (const [cx, cy, r, s] of [[34, 420, 70, 504], [-14, 470, 52, 505], [86, 460, 56, 506], [40, 360, 52, 507]]) { const b = blob(cx, cy, r, r * 0.82, s, 0.12, 30); obj(ctx, [b], { w: 1.4, seed: s, fill: '#22304e', wash: 'sauge', wa: 0.35 }); }
    obj(ctx, 'M520 640 L640 640 L640 650 L520 650 Z M528 650 L528 690 M632 650 L632 690 M520 610 L640 610 L640 618 L520 618 Z M530 618 L530 640 M630 618 L630 640', { w: 1.4, seed: 508, wash: 'peche', wa: 0.3 });
    stroke(ctx, 'M760 700 L760 520 Q760 500 778 500 M768 500 l20 0 l-5 12 l-10 0 z', { w: 1.5, seed: 509 });
    obj(ctx, 'M980 700 Q990 610 984 520 L1006 520 Q1004 610 1016 700 Z', { w: 1.4, seed: 510, fill: '#2a2140' }); for (const [cx, cy, r, s] of [[996, 470, 64, 511], [950, 510, 46, 512], [1044, 500, 50, 513]]) obj(ctx, [blob(cx, cy, r, r * 0.8, s, 0.12, 30)], { w: 1.4, seed: s, fill: '#22304e', wash: 'sauge', wa: 0.35 });
    // herbes et fleurs
    let tf = ''; for (const t of this.tufts) { if (t.x < v.x0 - 20 || t.x > v.x1 + 20) continue; const sw = Math.sin(G.t * 1.4 + t.x * 0.02) * 2; tf += `M${N(t.x - 4 * t.s)} ${N(t.y)} q${N(sw)} ${N(-8 * t.s)} ${N(-2 * t.s + sw)} ${N(-12 * t.s)} M${N(t.x)} ${N(t.y)} q${N(sw)} ${N(-10 * t.s)} ${N(2 * t.s + sw)} ${N(-16 * t.s)} M${N(t.x + 4 * t.s)} ${N(t.y)} q${N(sw)} ${N(-7 * t.s)} ${N(5 * t.s + sw)} ${N(-10 * t.s)} `; }
    stroke(ctx, tf, { w: 1, a: 0.55, double: false, halo: 0.4 });
    for (const f of this.flowers) { if (f.x < v.x0 - 20 || f.x > v.x1 + 20) continue; ctx.fillStyle = hsl(f.h, 74, 0.75); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + G.t * 0.2; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 3.4 * f.s, f.y - 8 * f.s + Math.sin(a) * 3.4 * f.s, 2.4 * f.s, 0, TAU); ctx.fill(); } ctx.fillStyle = '#f6e2a6'; ctx.beginPath(); ctx.arc(f.x, f.y - 8 * f.s, 1.6 * f.s, 0, TAU); ctx.fill(); stroke(ctx, `M${N(f.x)} ${N(f.y)} l0 ${N(-6 * f.s)}`, { w: 0.8, a: 0.5, double: false, halo: 0 }); }
    ctx.globalAlpha = 1;
    // ombres portées
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; for (const [x, w] of [[this.hero.x, 34], [this.dog.x, 30 - this.dog.y * 0.2]]) { ctx.beginPath(); ctx.ellipse(x, PG + 2, w, 5, 0, 0, TAU); ctx.fill(); }
    const B = this.ball; if (B.state !== 'mouth') { ctx.beginPath(); ctx.ellipse(B.x, PG + 1, 7 * clamp(1 - (PG - B.y) / 400, 0.3, 1), 2, 0, 0, TAU); ctx.fill(); }
    if (this.owner) this.drawOwner(ctx);
    this.hero.draw(ctx);
    drawDog(ctx, this.dog.x, PG - this.dog.y, 0.72, this.dog.st, this.dog.dir);
    if (this.dog.mode === 'withOwner' || (this.dog.mode === 'leave' && this.owner)) { const O = this.owner; const hx = O.x + 10, hy = PG - 52; stroke(ctx, `M${N(hx)} ${N(hy)} Q${N((hx + this.dog.x) / 2)} ${N(PG - 20)} ${N(this.dog.x + 8)} ${N(PG - 46)}`, { w: 1, a: 0.7, double: false, halo: 0.4 }); }
    // la balle
    if (B.state !== 'mouth') { ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.spin); ctx.fillStyle = '#e8d24a'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); stroke(ctx, 'M-6 -3 Q0 3 6 -3 M-6 3 Q0 -3 6 3', { w: 0.9, color: '#fff7c8', a: 0.85, double: false, halo: 0 }); ctx.restore(); stroke(ctx, [blob(B.x, B.y, 7, 7, 4, 0.02, 16)], { w: 1.5, double: false, halo: 0.8 }); }
    // l'élastique de visée
    if (this.drag && this.aim) { const A = this.anchor; ctx.setLineDash([3, 6]); ctx.globalAlpha = 0.5; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); let x = B.x, y = B.y, vx = Math.max(160, -this.aim.dx * 8.5), vy = Math.min(-200, -this.aim.dy * 8.5); ctx.moveTo(x, y); for (let i = 0; i < 14; i++) { const dt = 0.06; vy += 620 * dt; x += vx * dt; y += vy * dt; ctx.lineTo(x, y); } ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  }
  /** La maîtresse de Cookie : un manteau long, une écharpe, un chignon ; elle fait signe de loin. */
  drawOwner(ctx) {
    const O = this.owner; const x = O.x, y = PG; const s = 1.18; const st = Math.sin(O.ph || 0) * 5 * O.walk; ctx.save(); ctx.globalAlpha = O.a; ctx.translate(x, y); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; ctx.beginPath(); ctx.ellipse(0, 2, 26, 4, 0, 0, TAU); ctx.fill();
    stroke(ctx, `M-6 -40 L${N(-7 + st)} -2 M6 -40 L${N(7 - st)} -2`, { w: 5, color: '#2a2446', double: false, halo: 0.6 });
    stroke(ctx, `M${N(-11 + st)} -2 l9 0 M${N(3 - st)} -2 l9 0`, { w: 4, color: '#3a2a3a', double: false, halo: 0 });
    const coat = 'M-14 -86 Q-22 -60 -20 -36 L20 -36 Q22 -60 14 -86 Q0 -94 -14 -86 Z'; obj(ctx, coat, { w: 1.4, seed: 830, fill: '#4a5a7c', wash: 'sauge', wa: 0.3 });
    stroke(ctx, 'M0 -86 L0 -40', { w: 0.8, a: 0.4, double: false });
    obj(ctx, 'M-13 -90 Q0 -82 13 -90 Q14 -84 4 -80 L8 -66 L1 -68 L-2 -80 Q-12 -83 -13 -90 Z', { w: 1.1, seed: 831, fill: '#b85a5a', wash: 'rose', wa: 0.4 });
    const hd = blob(0, -104, 13, 13, 832, 0.04, 22); fill(ctx, [hd], '#f0c7a2', 1, 832, 0.4); stroke(ctx, [hd], { w: 1.6, double: false });
    fill(ctx, [blob(0, -112, 13, 8, 833, 0.05, 18)], '#3b2a2e', 1, 833, 0.4); fill(ctx, [blob(2, -122, 6, 6, 834, 0.05, 14)], '#3b2a2e', 1, 834, 0.4); stroke(ctx, [blob(2, -122, 6, 6, 834, 0.05, 14)], { w: 1, double: false, halo: 0 });
    ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.arc(-4, -103, 1.3, 0, TAU); ctx.arc(4, -103, 1.3, 0, TAU); ctx.fill(); stroke(ctx, 'M-3 -97 Q0 -95 3 -97', { w: 1, color: '#5a2a3a', double: false, halo: 0 });
    // le bras qui fait signe (ou qui tient la laisse)
    const wv = O.wave ? Math.sin(G.t * 9) * 0.5 : 0; const ax = O.wave ? -20 + wv * 8 : 12, ay = O.wave ? -122 : -52;
    stroke(ctx, `M-12 -82 Q${N(-22 + wv * 4)} -100 ${N(ax)} ${N(ay)}`, { w: 5, color: '#4a5a7c', double: false, halo: 0.6 }); fill(ctx, [blob(ax, ay, 3.6, 3.6, 835, 0.05, 12)], '#f0c7a2', 1, 835, 0); 
    stroke(ctx, 'M12 -82 Q16 -66 12 -52', { w: 5, color: '#4a5a7c', double: false, halo: 0.6 }); fill(ctx, [blob(12, -52, 3.6, 3.6, 836, 0.05, 12)], '#f0c7a2', 1, 836, 0);
    ctx.restore(); ctx.globalAlpha = 1;
  }
  light(ctx) {
    glow(ctx, 300, 150, 260, 44, 0.18); glow(ctx, 300, 150, 60, 48, 0.5);
    shafts(ctx, [200, 80, 420, 80], [-100, 760, 520, 760], 44, 0.04, G.t, 8, 31);
    for (const p of this.trail) { const a = 1 - (G.t - p.t) / 0.6; glow(ctx, p.x, p.y, 10 * a + 2, 56, 0.25 * a); }
    if (this.dog.st.happy > 0.9) glow(ctx, this.dog.x, PG - 40, 70, 70, 0.08);
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.6, G.t, [44, 92], Math.sin(this.hero.ph));
  }
}

// ---------- Le message ----------
const PH = { x0: 78, x1: 322, y0: 150, y1: 690, r: 30 };
const MSG = 'Coucou ! Ça fait longtemps… Ça te dit, un café ?';
const COMP = 598; // la zone d'écriture, une fois le clavier rangé
const REPLY = ['!!!', 'Trop contente de te lire', 'Oui !! Demain, 10 h ?'];
function wrap(ctx, text, w) { const words = text.split(' '); const lines = []; let cur = ''; for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > w && cur) { lines.push(cur); cur = wd; } else cur = t; } if (cur) lines.push(cur); return lines; }
export class Message {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.typed = 0; this.sent = 0; this.lower = 0; this.plane = null; this.replies = 0; this.dots = 0; this.keyHit = null; this.swipe = null; this.letters = []; this.kbK = 1; this.scroll = 0; this.lastEnd = 0;
    this.cloudL = [{ x: 100, y: 200, w: 220, h: 18, v: 3, s: 9 }, { x: 520, y: 300, w: 160, h: 14, v: 5, s: 10 }];
  }
  async enter() {
    camSet(200, 430, 1); audio.loop('wind', true, 0.3); if (!audio.musicOn) audio.startMusic();
    if (!this.opts.replay) stamp('la fin de l’après-midi');
    await sleep(this.opts.replay ? 1.2 : 3.4); if (!this.opts.replay) { await say('Ça fait des années.', { hold: 1.8, pos: 'high' }); await say('Elle va trouver ça bizarre.', { hold: 1.8, pos: 'high' }); }
    this.hint = { kind: 'tap', x: 200, y: 640, label: 'Touche le clavier', delay: 1.4, ly: 780 };
    await until(() => this.typed >= MSG.length); this.hint = null; await sleep(0.4);
    await sleep(0.6); this.hint = { kind: 'drag', x: 296, y: COMP + 17, x2: 296, y2: COMP - 120, label: 'Glisse vers le haut', ly: 780 };
    await until(() => this.sent > 0); this.hint = null;
    // le message se plie en avion de papier et s'envole
    await sleep(0.5); this.plane = { t0: G.t, x: 250, y: 520 }; audio.paper(0.2); audio.whoosh(0.12); haptic('soft');
    const t0 = G.t; await until(() => { this.lower = easeInOut((G.t - t0) / 1.6); return this.lower >= 1; }); audio.swell(0.8, 4);
    await sleep(3.2); this.plane.gone = true;
    const t1 = G.t; await until(() => { this.lower = 1 - easeInOut((G.t - t1) / 1.2); return this.lower <= 0; });
    // on attend… elle écrit…
    this.dots = 1; await sleep(2.4); audio.buzz(0.3); haptic('strong'); this.dots = 0;
    for (let i = 0; i < REPLY.length; i++) { this.replies = i + 1; audio.note(audio.snap(12 + i * 2), { kind: 'bell', vel: 0.2 }); await sleep(i === 0 ? 0.7 : 1.1); }
    await sleep(0.6); const first = await gather(this, 'ami', { x: 200, y: 400 });
    if (!first) return;
    warmTo(0.92); await sleep(0.4); await say('Demain.', { hold: 1.8, pos: 'high' }); await sleep(0.6); this.dir.next();
  }
  update(dt) {
    this.letters = this.letters.filter((l) => (l.t += dt) < 1.2);
    this.kbK = lerp(this.kbK, this.typed < MSG.length ? 1 : 0, 1 - Math.exp(-dt * 6));
    // la conversation défile toute seule jusqu'au dernier message
    const bottom = this.sent ? 636 : this.compY() - 8; this.scroll = lerp(this.scroll, Math.max(0, this.lastEnd - bottom), 1 - Math.exp(-dt * 5));
    if (this.plane && !this.plane.gone) { const u = (G.t - this.plane.t0); this.plane.u = u; }
    if (Math.random() < dt * 0.4) audio.bird(rand(-0.6, 0.6), 1);
  }
  down(p) {
    if (this.typed < MSG.length && p.y > 600 && p.y < 700 + this.lower * 600) { // le clavier : chaque touche écrit la suite
      const n = Math.min(MSG.length, this.typed + 3); const added = MSG.slice(this.typed, n); this.typed = n; audio.key(); haptic('tick'); this.keyHit = { x: p.x, y: p.y, t: G.t };
      for (const ch of added) if (ch.trim()) this.letters.push({ ch, x: p.x + rand(-10, 10), y: p.y - 10, vx: rand(-30, 30), vy: rand(-120, -70), t: 0 });
      if (this.typed >= MSG.length) audio.note(audio.snap(9), { kind: 'keys', vel: 0.2 }); return; }
    if (this.typed >= MSG.length && !this.sent && dist(p.x, p.y, 296, this.compY() + 17) < 54) this.swipe = { y0: p.y };
  }
  move(p) { if (this.swipe && this.swipe.y0 - p.y > 60 && !this.sent) { this.sent = G.t; this.swipe = null; audio.whoosh(0.06); } }
  up() { if (this.swipe && !this.sent) { this.sent = G.t; } this.swipe = null; }
  compY() { return lerp(COMP, 560, this.kbK); }
  phone(ctx) {
    const { x0, x1, y0, y1, r } = PH; const W = x1 - x0; const cy = this.compY(); const sentK = this.sent ? clamp((G.t - this.sent) / 0.5, 0, 1) : 0;
    ctx.save(); ctx.translate(0, this.lower * 560);
    // les mains qui tiennent le téléphone, venues du bas
    ctx.fillStyle = '#0b0d22'; ctx.beginPath(); ctx.roundRect(x0, y0, W, y1 - y0, r); ctx.fill(); ctx.strokeStyle = INK; ctx.globalAlpha = 0.85; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = '#141734'; ctx.beginPath(); ctx.roundRect(x0 + 8, y0 + 8, W - 16, y1 - y0 - 16, r - 8); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0 + 8, y0 + 8, W - 16, y1 - y0 - 16, r - 8); ctx.clip();
    // en-tête du contact
    ctx.fillStyle = hsl(278, 60, 0.9); ctx.beginPath(); ctx.arc(200, 196, 17, 0, TAU); ctx.fill(); ctx.fillStyle = '#20183a'; ctx.font = '600 17px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('C', 200, 202);
    ctx.fillStyle = INK; ctx.font = '500 15px Jost, sans-serif'; ctx.fillText('Camille', 200, 234); ctx.font = 'italic 12px "Cormorant Garamond", serif'; ctx.globalAlpha = 0.6; ctx.fillText('copine de l’école', 200, 249); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(243,213,169,0.15)'; ctx.fillRect(x0 + 8, 260, W - 16, 1);
    const bubble = (text, me, y, a = 1, sc = 1) => { ctx.font = '13px Jost, sans-serif'; const lines = wrap(ctx, text, 150); const w = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 22; const h = lines.length * 17 + 12; const bx = me ? x1 - 18 - w : x0 + 18;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(bx + (me ? w : 0), y); ctx.scale(sc, sc); ctx.translate(-(me ? w : 0), 0); ctx.fillStyle = me ? '#6c4fb0' : '#2c2c52'; ctx.beginPath(); ctx.roundRect(0, 0, w, h, 12); ctx.fill(); ctx.fillStyle = me ? '#f6eefe' : INK; ctx.textAlign = 'left'; lines.forEach((l, i) => ctx.fillText(l, 11, 19 + i * 17)); ctx.restore(); return h; };
    ctx.save(); ctx.beginPath(); ctx.rect(x0 + 8, 262, W - 16, this.sent ? 640 - 262 : cy - 6 - 262); ctx.clip(); ctx.translate(0, -this.scroll);
    ctx.font = '10px Jost, sans-serif'; ctx.fillStyle = INK; ctx.globalAlpha = 0.45; ctx.textAlign = 'center'; ctx.fillText('IL Y A 4 ANS', 200, 282); ctx.globalAlpha = 1;
    let y = 292; y += bubble('Joyeux anniversaire !! On se voit bientôt ?', false, y, 0.8) + 8; y += bubble('Merci !! Oui, promis', true, y, 0.55) + 18;
    if (this.sent) { ctx.font = '10px Jost, sans-serif'; ctx.fillStyle = INK; ctx.globalAlpha = 0.45; ctx.textAlign = 'center'; ctx.fillText('AUJOURD’HUI', 200, y); ctx.globalAlpha = 1; y += 10; const fold = this.plane ? clamp((G.t - this.plane.t0) / 0.35, 0, 1) : 0; const k = this.plane?.gone ? 1 : 1 - fold; if (k > 0.01) y += bubble(MSG, true, y, k, 0.6 + 0.4 * k) + 8; else y += 50; }
    for (let i = 0; i < this.replies; i++) y += bubble(REPLY[i], false, y, 1) + 6;
    if (this.replies >= 3) { const hx = x0 + 40, hy = y + 12; ctx.fillStyle = hsl(348, 80, 0.9); ctx.beginPath(); ctx.moveTo(hx, hy + 6); ctx.bezierCurveTo(hx - 10, hy - 2, hx - 6, hy - 10, hx, hy - 4); ctx.bezierCurveTo(hx + 6, hy - 10, hx + 10, hy - 2, hx, hy + 6); ctx.fill(); }
    if (this.dots) { ctx.fillStyle = '#2c2c52'; ctx.beginPath(); ctx.roundRect(x0 + 18, y, 54, 26, 12); ctx.fill(); for (let i = 0; i < 3; i++) { ctx.fillStyle = INK; ctx.globalAlpha = 0.4 + 0.5 * Math.max(0, Math.sin(G.t * 6 - i)); ctx.beginPath(); ctx.arc(x0 + 33 + i * 12, y + 13, 3, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    this.lastEnd = y + (this.dots ? 30 : 0) + (this.replies >= 3 ? 26 : 0); ctx.restore();
    // un léger fondu en haut, là où les vieux messages disparaissent
    if (this.scroll > 2) { const g = ctx.createLinearGradient(0, 262, 0, 290); g.addColorStop(0, 'rgba(20,23,52,1)'); g.addColorStop(1, 'rgba(20,23,52,0)'); ctx.fillStyle = g; ctx.fillRect(x0 + 8, 262, W - 16, 28); }
    // la zone d'écriture (elle descend quand le clavier se range, et s'efface une fois le message parti)
    ctx.globalAlpha = 1 - sentK;
    ctx.fillStyle = '#1c1f44'; ctx.beginPath(); ctx.roundRect(x0 + 16, cy, W - 70, 34, 17); ctx.fill(); ctx.font = '13px Jost, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = INK;
    if (!this.sent) { const t = MSG.slice(0, this.typed); const lines = wrap(ctx, t, W - 96); const last = lines[lines.length - 1] || ''; ctx.globalAlpha = t ? 0.95 : 0.4; ctx.fillText(t ? (lines.length > 1 ? '…' : '') + last : 'Message', x0 + 30, cy + 22); ctx.globalAlpha = 1; if (Math.sin(G.t * 6) > 0 && this.typed < MSG.length) ctx.fillRect(x0 + 31 + (t ? ctx.measureText((lines.length > 1 ? '…' : '') + last).width : 0), cy + 9, 1.2, 16); }
    const ready = this.typed >= MSG.length && !this.sent; const nud = ready ? (G.nudge || 0) : 0; const by = cy + 17 - nud * 4 * Math.max(0, Math.sin(G.t * 3));
    if (ready) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, 296, by, 30 + nud * 14, 270, 0.25 + 0.25 * nud * (0.5 + 0.5 * Math.sin(G.t * 3))); ctx.globalCompositeOperation = 'source-over'; }
    ctx.globalAlpha = 1 - sentK; ctx.fillStyle = ready ? '#8a6ad0' : '#2c2c52'; ctx.beginPath(); ctx.arc(296, by, 17, 0, TAU); ctx.fill(); stroke(ctx, `M296 ${N(by + 9)} L296 ${N(by - 9)} M289 ${N(by - 2)} L296 ${N(by - 9)} L303 ${N(by - 2)}`, { w: 1.8, double: false, halo: ready ? 1 : 0, a: (ready ? 1 : 0.5) * (1 - sentK) });
    ctx.globalAlpha = 1;
    // le clavier : seulement le temps d'écrire, puis il se range
    if (this.kbK > 0.01) { const ky0 = 604 + (1 - this.kbK) * 96; ctx.globalAlpha = this.kbK; ctx.fillStyle = '#10122c'; ctx.fillRect(x0 + 8, ky0, W - 16, 90);
      const nk = this.typed < MSG.length ? (G.nudge || 0) : 0; const lit = Math.floor(G.t * 7) % 26;
      const rows = ['azertyuiop', 'qsdfghjklm', 'wxcvbn']; let ix = 0; rows.forEach((row, ri) => { const kw = (W - 30) / 10; const ox = x0 + 15 + (10 - row.length) * kw / 2; [...row].forEach((ch, i) => { const kx = ox + i * kw, ky = ky0 + 8 + ri * 25; const hit = this.keyHit && G.t - this.keyHit.t < 0.15 && Math.abs(this.keyHit.x - kx - kw / 2) < kw && Math.abs(this.keyHit.y - this.lower * 560 - ky - 10) < 14; const ghost = nk > 0.05 && (ix++ * 7) % 26 === lit;
        ctx.fillStyle = hit ? '#5b4a9a' : ghost ? `rgba(120,100,190,${0.5 + nk * 0.4})` : '#25284e'; ctx.beginPath(); ctx.roundRect(kx + 1.5, ky, kw - 3, 21, 4); ctx.fill(); ctx.fillStyle = INK; ctx.globalAlpha = 0.7 * this.kbK; ctx.font = '10px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ch, kx + kw / 2, ky + 14); ctx.globalAlpha = this.kbK; }); }); ctx.globalAlpha = 1; }
    ctx.restore(); ctx.textAlign = 'left';
    // les mains tiennent le bas du téléphone, les pouces sur le bord
    arm(ctx, [[-40, 1160], [20, 880], [x0 + 18, 712]], { w0: 56, w1: 42, pose: 'hold', hand: 42, seed: 601, bend: 0.1, flip: false });
    arm(ctx, [[440, 1160], [380, 880], [x1 - 18, 712]], { w0: 56, w1: 42, pose: 'hold', hand: 42, seed: 602, bend: -0.1, flip: true });
    ctx.restore();
  }
  planePos() { const u = this.plane.u || 0; // une boucle, puis il file vers le soleil couchant
    const k = clamp(u / 4.6, 0, 1); const x = 250 + Math.sin(k * TAU * 0.9) * 120 + k * 60, y = 520 - k * 380 - Math.sin(k * Math.PI * 2) * 60; const s = lerp(1.2, 0.25, k); return { x, y, s, a: Math.atan2(-380 - Math.cos(k * TAU) * 120, 60 + Math.cos(k * TAU * 0.9) * 680) }; }
  draw(ctx) {
    const v = view();
    sky(ctx, v.y0 - 10, 640, [[0, '#251f5c'], [0.4, '#6a4a86'], [0.7, '#d98a7a'], [0.9, '#f2b77a'], [1, '#f7d79c']]); clouds(ctx, this.cloudL, G.t);
    fill(ctx, `M${N(v.x0 - 20)} 640 L${N(v.x0 - 20)} 600 Q60 560 140 590 Q220 540 300 585 Q360 560 ${N(v.x1 + 20)} 590 L${N(v.x1 + 20)} 640 Z`, '#2a2a5a', 1, 610, 0.4);
    fill(ctx, `M${N(v.x0 - 20)} 640 L${N(v.x1 + 20)} 640 L${N(v.x1 + 20)} ${N(v.y1)} L${N(v.x0 - 20)} ${N(v.y1)} Z`, '#1a2146', 1, 611, 0.5);
    // l'avion de papier
    if (this.plane && !this.plane.gone && (this.plane.u || 0) > 0.3) { const P = this.planePos(); ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.a); ctx.scale(P.s, P.s); const d = 'M-22 -6 L22 0 L-22 10 L-12 1 Z M-12 1 L22 0'; fill(ctx, d, '#efe2c6', 0.95, 7, 0); stroke(ctx, d, { w: 1.2, double: false, halo: 0.8 }); ctx.restore(); }
    for (const l of this.letters) { ctx.globalAlpha = 1 - l.t / 1.2; ctx.fillStyle = INK; ctx.font = '600 14px Jost, sans-serif'; ctx.fillText(l.ch, l.x + l.vx * l.t, l.y + this.lower * 560 + l.vy * l.t + 80 * l.t * l.t); } ctx.globalAlpha = 1;
    this.phone(ctx);
  }
  light(ctx) {
    glow(ctx, 330, 600, 260, 30, 0.25); glow(ctx, 330, 600, 70, 38, 0.6); shafts(ctx, [240, 600, 420, 600], [-80, 0, 300, 0], 30, 0.035, G.t, 7, 41);
    if (this.plane && !this.plane.gone && (this.plane.u || 0) > 0.3) { const P = this.planePos(); glow(ctx, P.x, P.y, 30 * P.s + 10, 278, 0.4); if (Math.random() < 0.7) G.P.add(P.x, P.y, rand(-10, 10), rand(-10, 10), { h: [278, 300, 44, 200][(Math.random() * 4) | 0], life: rand(0.8, 1.6), k: 4, s: rand(1.4, 3), drag: 1, grav: 6, tur: 4 }); }
    if (this.replies) glow(ctx, 200, 400 + this.lower * 560, 160, 278, 0.08 * this.replies);
  }
}

// ---------- Le toit ----------
const SKY = { cx: 200, cy: 286, sc: 170 };
export class Toit {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.hub = !!opts.hub; this.links = 0; this.drag = null; this.done = this.hub; this.fly = 0; this.reveal = this.hub ? 1 : 0;
    this.hero = new Hero({ x: 210, y: 676, s: 1.05, pose: 'lie' }); this.hero.hunchK = 0; this.hero.boots = '#e7bf4c'; this.hero.lookX = 0.3; this.hero.cur.legs = 1;
    const R = seeded(23); this.field = Array.from({ length: 480 }, () => ({ x: R() * 1800 - 700, y: R() * 1700 - 1100, r: 0.4 + R() * 1.4, p: R() * TAU, h: [44, 200, 260, 330, 0][Math.floor(R() * 5)] }));
    this.city = Array.from({ length: 40 }, (_, i) => { const w = 30 + R() * 40; return { w, h: 40 + R() * 90 }; });
    this.shoot = [];
    this.pts = GORDER.filter((id) => id !== 'ciel' && SAVE.gom.some((g) => g.id === id)).map((id) => ({ id, x: SKY.cx + GOM[id].sky[0] * SKY.sc, y: SKY.cy + GOM[id].sky[1] * SKY.sc, h: GOM[id].h }));
    if (this.hub) this.links = Math.max(0, this.pts.length - 1);
  }
  async enter() {
    camSet(200, 600, 1.1); audio.loop('wind', true, 0.2); audio.open(0.6); if (!audio.musicOn) audio.startMusic(); audio.setWarm(0.95);
    if (this.hub) { camSet(200, 420, 0.86); this.hero.smileX = 0.3; carnetButton(true); if (this.opts.suite) { await this.suiteCard(); return; } await sleep(1.2); pulseCarnet(); return; }
    await card('Chapitre six', 'Astronaute', 2.4); stamp('la nuit, sur le toit');
    await sleep(0.6); camTo(200, 420, 1, 0.5); const t0 = G.t; await until(() => { this.reveal = clamp((G.t - t0) / 4, 0, 1); return this.reveal >= 1; });
    await say('Toutes mes petites choses.', { hold: 2 });
    if (this.pts.length > 1) { this.hint = this.hintFor(); await until(() => this.links >= this.pts.length - 1); this.hint = null; }
    // la constellation est complète : la caméra s'envole, on est dans les étoiles
    audio.swell(1, 8); audio.arp([2, 4, 7, 9, 11, 14, 16, 18], { kind: 'bell', vel: 0.2, gap: 0.16 }); haptic('soft');
    const t1 = G.t; camTo(200, 220, 0.64, 0.3); await until(() => { this.fly = easeInOut((G.t - t1) / 6); return this.fly >= 1; });
    this.hero.closeT = 0.4; const first = await gather(this, 'ciel', { x: SKY.cx + GOM.ciel.sky[0] * SKY.sc, y: SKY.cy + GOM.ciel.sky[1] * SKY.sc + 40 }, { scale: 1.6 });
    if (!first) return;
    camTo(200, 400, 0.8, 0.4); await sleep(1.2);
    // la réponse à la lettre, puis ce qu'il comprend (ce n'est pas une fin : une prise de conscience)
    for (const [line, hold] of [['Coucou moi du passé.', 2.2], ['Je suis pas astronaute.', 2.2], ['J’ai pas de piscine, pas de voiture qui vole.', 2.8], ['J’ai joué avec un chien. Il s’appelait Cookie.', 2.8], ['Et demain, je prends un café avec Camille.', 2.8]]) await say(line, { kind: 'child', hold });
    this.hero.closeT = 0; this.hero.lookX = 0.1; await sleep(1.2);
    for (const [line, hold] of [['Je croyais que le bonheur, c’était les grands rêves.', 3], ['Mais c’est aussi tout ça.', 2.2], ['Les petites choses que je ne regardais plus.', 3]]) await say(line, { hold });
    this.hero.smileX = 0.6; await sleep(0.8); await say('Il faudra que je continue à les remarquer.', { hold: 2.8 });
    // il s'endort là-haut, sous les étoiles ; le lendemain l'attend
    this.dir.finish2(); camTo(210, 600, 1.15, 0.25); this.hero.closeT = 1; this.hero.rate = 0.7; audio.swell(0.5, 4); await sleep(3.4);
    G.fadeColor = '#050a1f'; this.dir.next();
  }
  /** Fin provisoire (après le dernier moment écrit) : on se repose sur le toit, le carnet à portée de main. */
  async suiteCard() { await sleep(1.4); await card('à suivre', 'La suite s’écrit encore', 3); pulseCarnet(); }
  hintFor() { const a = this.pts[this.links], b = this.pts[this.links + 1]; if (!a || !b) return null; return { kind: 'drag', x: a.x, y: a.y, x2: b.x, y2: b.y, label: this.links ? '' : 'Relie les étoiles', delay: this.links ? 2.4 : 1.6, ly: 520 }; }
  update(dt) {
    const h = this.hero; h.update(dt);
    if (Math.random() < dt * (this.done ? 0.5 : 0.15)) this.shoot.push({ x: rand(-200, 600), y: rand(-600, 200), t: G.t, a: rand(0.3, 0.7) });
    this.shoot = this.shoot.filter((s) => G.t - s.t < 1.1);
    if (this.hub && Math.random() < dt * 1.5) G.P.add(rand(60, 340), rand(160, 420), 0, rand(-2, 2), { h: [44, 278, 200, 346, 92][(Math.random() * 5) | 0], life: rand(3, 5), k: 3, s: rand(1, 2.2), drag: 0.5, grav: -1, tur: 3, a: 0.6 });
  }
  down(p) {
    if (this.hub) { const near = this.pts.find((s) => dist(p.x, p.y, s.x, s.y) < 40); if (near) { audio.note(audio.snap(9 + this.pts.indexOf(near) * 2), { kind: 'bell', vel: 0.24 }); burst(G.P, near.x, near.y, { n: 18, speed: 50, hues: [near.h, near.h + 20], life: 1.6, k: 4, s: 3.4, grav: -4 }); haptic('tick'); }
      else if (p.y < 520) { audio.note(audio.snap(12 + ((Math.random() * 5) | 0)), { kind: 'glass', vel: 0.2 }); burst(G.P, p.x, p.y, { n: 10, speed: 30, hues: [44, 200, 278], life: 1.4, k: 4, s: 3, grav: -2 }); }
      else { this.hero.blink = 1; this.hero.smileX = 0.5; setTimeout(() => { this.hero.smileX = 0.3; }, 1400); }
      return; }
    if (this.links >= this.pts.length - 1) return; const a = this.pts[this.links]; if (dist(p.x, p.y, a.x, a.y) < 50) { this.drag = { x: p.x, y: p.y }; audio.note(audio.snap(7 + this.links * 2), { kind: 'glass', vel: 0.14 }); }
  }
  move(p) {
    if (!this.drag) return; this.drag = { x: p.x, y: p.y }; G.idle = 0; const b = this.pts[this.links + 1]; if (!b) return;
    if (dist(p.x, p.y, b.x, b.y) < 34) { this.links++; audio.note(audio.snap(9 + this.links * 2), { kind: 'bell', vel: 0.28 }); audio.note(audio.snap(13 + this.links * 2), { kind: 'glass', vel: 0.12, delay: 0.1 }); haptic('tick');
      burst(G.P, b.x, b.y, { n: 26, speed: 70, hues: [b.h, b.h + 20, 44], life: 1.8, k: 4, s: 3.6, grav: -4 }); this.hint = this.links < this.pts.length - 1 ? this.hintFor() : null; if (this.links >= this.pts.length - 1) this.drag = null; }
  }
  up() { this.drag = null; }
  draw(ctx) {
    const v = view();
    // la nuit : un ciel profond, une voie lactée, des milliers de petits points
    sky(ctx, v.y0 - 10, 600, [[0, '#050822'], [0.5, '#0c1236'], [0.85, '#1c1d50'], [1, '#2c2560']]);
    ctx.fillStyle = INK; for (const s of this.field) { if (s.x < v.x0 || s.x > v.x1 || s.y < v.y0 || s.y > 600) continue; ctx.globalAlpha = clamp((0.45 + 0.4 * Math.sin(G.t * 1.3 + s.p)) * (0.55 + this.fly * 0.6), 0, 1); ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    // la ville en dessous, ses fenêtres allumées
    let x = v.x0 - 30; let cd = `M${N(x)} 640 `; const lit = []; let i = 0; while (x < v.x1 + 30) { const b = this.city[i++ % this.city.length]; cd += `L${N(x)} ${N(600 - b.h)} L${N(x + b.w)} ${N(600 - b.h)} `; if (i % 2) lit.push([x + b.w * 0.3, 600 - b.h + 16], [x + b.w * 0.62, 600 - b.h + 36]); x += b.w; } cd += `L${N(x)} 640 Z`;
    fill(ctx, cd, '#17163e', 1, 701, 0.4); ctx.fillStyle = '#f2c27a'; for (const [lx, ly] of lit) { ctx.globalAlpha = 0.4 + 0.2 * Math.sin(G.t * 0.6 + lx); ctx.fillRect(lx, ly, 4, 6); } ctx.globalAlpha = 1;
    // le toit : zinc, cheminée, antenne, un plaid, des guirlandes
    fill(ctx, `M${N(v.x0 - 30)} 640 L${N(v.x1 + 30)} 640 L${N(v.x1 + 30)} ${N(v.y1)} L${N(v.x0 - 30)} ${N(v.y1)} Z`, '#24224e', 1, 702, 0.5);
    let z = ''; for (let zx = -200; zx < 700; zx += 34) z += `M${zx} 640 L${zx - 30} ${N(v.y1)} `; stroke(ctx, z, { w: 0.8, a: 0.25, double: false }); stroke(ctx, `M${N(v.x0 - 30)} 640 L${N(v.x1 + 30)} 640`, { w: 1.6, seed: 703 });
    obj(ctx, 'M320 640 L320 560 L356 560 L356 640 Z M314 552 L362 552 L362 562 L314 562 Z', { w: 1.4, seed: 704, fill: '#2e2550', wash: 'peche', wa: 0.25 });
    stroke(ctx, 'M60 640 L60 520 M44 540 L76 540 M48 556 L72 556', { w: 1.3, seed: 705 });
    let gl = 'M-60 520 Q100 560 260 524 Q340 508 420 530'; stroke(ctx, gl, { w: 0.8, a: 0.5, double: false });
    obj(ctx, 'M96 690 Q90 664 120 660 L320 662 Q342 668 336 692 Q220 702 96 690 Z', { w: 1.3, seed: 706, wash: 'rose', wa: 0.4 });
    plant(ctx, 380, 640, 0.8, Math.sin(G.t * 0.7) * 0.03);
    this.hero.draw(ctx);
  }
  light(ctx) {
    const v = view(); const f = this.fly;
    // voie lactée
    for (let i = 0; i < 9; i++) { const u = i / 8; glow(ctx, lerp(-260, 640, u), lerp(80, -520, u) + Math.sin(i * 1.7) * 30, 160 + (i % 3) * 30, [260, 220, 300][i % 3], 0.06 + f * 0.08); }
    if (f > 0) for (const s of this.field) if (s.r > 1.5) glow(ctx, s.x, s.y, 8 * s.r, s.h, 0.25 * f);
    for (const s of this.shoot) { const u = (G.t - s.t) / 1.1; const x = s.x + u * 260, y = s.y + u * 260 * s.a; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.strokeStyle = hsl(44, 90); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 50, y - 50 * s.a); ctx.stroke(); glow(ctx, x, y, 10, 44, 0.5 * Math.sin(u * Math.PI)); } ctx.globalAlpha = 1;
    // les fenêtres de la ville et la guirlande
    for (let gx = -60; gx < 420; gx += 40) { const u = (gx + 60) / 480; const gy = 520 + Math.sin(u * Math.PI) * 18 - u * 6; glow(ctx, gx, gy + 6, 12, [44, 346, 200, 92][((gx / 40) | 0) & 3], 0.5 + 0.2 * Math.sin(G.t * 2 + gx)); }
    // les étoiles du carnet, et les fils qu'on a tirés entre elles
    const P = this.pts; const k = this.reveal;
    if (this.links > 0) { const pts = []; for (let i = 0; i < this.links; i++) { const A = P[i], B = P[i + 1]; for (let j = 0; j <= 16; j++) { const u = j / 16; const w = Math.sin(u * Math.PI) * 5; pts.push({ x: lerp(A.x, B.x, u) + Math.sin(u * 7 + G.t + i) * w * 0.4, y: lerp(A.y, B.y, u) + Math.cos(u * 5 + G.t * 0.7) * w * 0.4, f: 1 }); } } ribbon(ctx, pts, { width: 1 + f * 0.6, alpha: 0.85, strands: 2, t: G.t, hueOf: (u) => lerp(P[0].h, P[P.length - 1].h, u) }); }
    if (this.drag && this.links < P.length - 1) { const A = P[this.links]; ctx.globalAlpha = 0.6; ctx.strokeStyle = hsl(A.h, 85); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(this.drag.x, this.drag.y); ctx.stroke(); ctx.globalAlpha = 1; glow(ctx, this.drag.x, this.drag.y, 16, A.h, 0.4); }
    if (!this.drag && !this.hub && this.hint && (G.nudge || 0) > 0.01 && this.links < P.length - 1) { const A = P[this.links], B = P[this.links + 1]; const u = (G.t * 0.35) % 1; const e = easeInOut(u); // une poussière d'étoile file vers la suivante
      glow(ctx, lerp(A.x, B.x, e), lerp(A.y, B.y, e) - Math.sin(u * Math.PI) * 10, 9, A.h, G.nudge * 0.7 * Math.sin(u * Math.PI)); }
    P.forEach((s, i) => { const a = clamp(k * P.length - i, 0, 1); if (a <= 0) return; const on = i <= this.links; const tw = 0.85 + 0.15 * Math.sin(G.t * 2 + i * 1.7); const nxt = i === this.links + 1 && !this.hub ? 0.5 + 0.5 * Math.sin(G.t * 4) : 0;
      glow(ctx, s.x, s.y, (on ? 46 : 30) * tw + nxt * 14, s.h, (on ? 0.4 : 0.22) * a); glow(ctx, s.x, s.y, 11 * tw, s.h, 0.95 * a);
      ctx.globalAlpha = a * 0.9; ctx.strokeStyle = hsl(s.h, 90); ctx.lineWidth = 1; const r = 10 * tw; ctx.beginPath(); ctx.moveTo(s.x - r, s.y); ctx.lineTo(s.x + r, s.y); ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x, s.y + r); ctx.stroke(); ctx.globalAlpha = 1; });
    if (SAVE.gom.some((g) => g.id === 'ciel')) { const c = { x: SKY.cx + GOM.ciel.sky[0] * SKY.sc, y: SKY.cy + GOM.ciel.sky[1] * SKY.sc }; glow(ctx, c.x, c.y, 70, 228, 0.35); glow(ctx, c.x, c.y, 16, 44, 0.9); }
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.7, G.t, [44, 228], Math.sin(this.hero.ph)); glow(ctx, 210, 680, 140, 228, 0.06 + f * 0.06);
  }
}
