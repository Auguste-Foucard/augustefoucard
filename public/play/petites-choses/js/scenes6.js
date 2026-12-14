// Deuxième partie, suite et fin. Le parc et un chien qui rapporte la balle (il s'appelle Cookie, évidemment),
// le message qu'on n'osait plus envoyer (il s'envole en avion de papier), puis le toit, la nuit : on relie les
// étoiles du carnet, la caméra s'envole, et c'est un peu être astronaute.
import { G, SAVE, sleep, until, camTo, camSet, view, warmTo, toWorld } from './engine.js';
import { stroke, fill, blob, handText, INK, ink } from './ink.js';
import { glow, burst, chestLight, hsl, Motes, reflect, shafts, ribbon } from './light.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { say, card, stamp, carnetButton, pulseCarnet } from './ui.js';
import { Hero, arm, tube } from './hero.js';
import { drawHand, cuff, mixPose, HAND_POSES } from './hand.js';
import { obj, wash, plant } from './draw.js';
import { smoothFacing, turnHop } from './turn.js';
import { GOM, ORDER as GORDER } from './sticker.js';
import { drawDog, dogState, dogUpdate } from './dog.js';
import { gather, peak } from './scenes3.js';
import { seeded, bird, clouds } from './scenes5.js';
import { drawPark, parkLight, drawCityNight, cityNightLight, drawSunsetCity, sunsetCityLight } from './world.js';
import { TAU, clamp, lerp, rand, easeOut, easeInOut, dist, smooth } from './util.js';

const N = (v) => +v.toFixed(1);
function sky(ctx, y0, y1, stops) { const v = view(); const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([u, c]) => g.addColorStop(u, c)); ctx.fillStyle = g; ctx.fillRect(v.x0 - 20, y0, v.x1 - v.x0 + 40, y1 - y0); }

// ---------- Le parc ----------
const PG = 700; // le sol
const HOME = { x: 112, ball: 152 };
// La maîtresse de Cookie : de la même famille que le personnage (tête ronde de mochi, joues roses, liseré doré), un
// chignon piqué de deux petites feuilles, un long manteau bleu doux, une grosse écharpe pêche, des bottines.
// Repère local : semelles en (0, 0), échelle MAI.s. Foulée : longueur d'un cycle (monde), part du pas en l'air, hauteur.
const MAI = { s: 1.14, skin: '#f5c9a6', hair: '#5a3445', hairHi: '#a57a78', coat: '#6079ad', coatD: '#4a6092', scarf: '#e98a98', scarfD: '#d4728a', legs: '#37325e', shoe: '#c9735f', leaf: '#9fd08f', gap: 7.5, ua: 21, fa: 20 };
const FOULEE = { len: 58, air: 0.42, h: 7 };
function maiLoop(P, n = 5) { const out = []; const m = P.length; for (let s = 0; s < m; s++) { const p0 = P[(s - 1 + m) % m], p1 = P[s], p2 = P[(s + 1) % m], p3 = P[(s + 2) % m];
  for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)); } } out.push(out[0], out[1]); return out; }
function maiIk(r, t, a, b, bend) { const dx = t[0] - r[0], dy = t[1] - r[1]; const d = clamp(Math.hypot(dx, dy), Math.abs(a - b) + 0.5, a + b - 0.5); const th = Math.atan2(dy, dx); const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)); return [r[0] + Math.cos(th + bend * al) * a, r[1] + Math.sin(th + bend * al) * a]; }
function maiQ(x0, y0, cx, cy, x1, y1, n = 8) { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push(v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1); } return o; }
function maiLeaf(ox, oy, a, len, w) { const tx = ox + Math.cos(a) * len, ty = oy + Math.sin(a) * len, nx = -Math.sin(a) * w, ny = Math.cos(a) * w, mx = (ox + tx) / 2, my = (oy + ty) / 2; return [...maiQ(ox, oy, mx + nx, my + ny, tx, ty), ...maiQ(tx, ty, mx - nx, my - ny, ox, oy)]; }
/** Sa tête : le même mochi que lui, coiffé. o : look, open, smile, mouth, happy (yeux en arc), fc (vers où elle se tourne), sway (inertie du chignon). */
function maiHead(ctx, x, y, rot, o) {
  const { look = 0, open = 1, smile = 0.4, mouth = 0, happy = false, fc = -1, sway = 0, breath = 0 } = o; const R = 29, RY = 27; const lk = clamp(look, -1, 1); const fx = lk * 7; const t = G.t;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(0.95, 0.95); const pl = ink.local; ink.local = pl * 0.95;
  // le chignon, posé haut et un peu en arrière, et les deux petites feuilles piquées dedans
  const bx = -fc * 6 + sway * 0.55, by = -RY - 5.5; const lo = [bx - fc * 5.5, by - 5];
  for (const sd of [-1, 1]) { const lf = maiLeaf(lo[0], lo[1], -Math.PI / 2 - fc * 0.45 + sd * 0.5 + sway * 0.05 + Math.sin(t * 1.4 + sd) * 0.04, 10.5, 3.6); stroke(ctx, [lf], { w: 2.4, seed: 838 + sd, double: false, halo: 1 }); fill(ctx, [lf], MAI.leaf, 1, 838 + sd, 0.4); }
  const bun = blob(bx, by, 11, 9.8, 842, 0.05, 20); stroke(ctx, [bun], { w: 3, seed: 842, double: false, halo: 1.1 }); fill(ctx, [bun], MAI.hair, 1, 842, 0.5);
  stroke(ctx, `M${N(bx - 6.5)} ${N(by + 1)} Q${N(bx - 2)} ${N(by - 7)} ${N(bx + 5)} ${N(by - 4.5)} M${N(bx - 2.5)} ${N(by + 4)} Q${N(bx + 3)} ${N(by - 1.5)} ${N(bx + 7.5)} ${N(by + 0.5)}`, { w: 1, color: MAI.hairHi, a: 0.6, double: false, halo: 0 });
  // les cheveux derrière le visage : ils dépassent d'un rien sur le dessus et les tempes
  const E = (a) => 1.075 - 0.115 * smooth(-0.2, 0.35, Math.sin(a)); const back = []; for (let k = 0; k <= 44; k++) { const a = (k / 44) * TAU; back.push(Math.cos(a) * R * E(a), Math.sin(a) * RY * E(a)); }
  stroke(ctx, [back], { w: 3.4, seed: 843, double: false, halo: 1.3 }); fill(ctx, [back], MAI.hair, 1, 843, 0.5);
  // visage : le mochi rond, un peu plus large que haut, le bas à peine aplati
  const face = []; for (let k = 0; k < 40; k++) { const a = (k / 40) * TAU; const cx = Math.cos(a), cy = Math.sin(a); const rr = 1 + 0.025 * Math.sin(a * 3 + 2) - (cy > 0 ? 0.055 * cy * cy : 0); face.push(cx * R * rr * (1 + breath * 0.01), cy * RY * rr * (1 - breath * 0.01)); } face.push(face[0], face[1]);
  stroke(ctx, [face], { w: 3.6, seed: 844, double: false, halo: 1.4 }); const fp = fill(ctx, [face], MAI.skin, 1, 844, 0.45);
  ctx.save(); ctx.clip(fp); const g = ctx.createRadialGradient(-8 + fx * 0.5, -12, 2, 0, 2, R * 1.25); g.addColorStop(0, 'rgba(255,246,232,0.3)'); g.addColorStop(0.55, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(90,50,90,0.3)'); ctx.fillStyle = g; ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8); ctx.restore();
  // la frange : deux mèches qui s'écartent d'une raie, par-dessus le front (elle recouvre le liseré du visage, le contour du haut est celui des cheveux)
  const a0 = Math.PI - 0.1, a1 = TAU + 0.1; const top = []; for (let k = 0; k <= 26; k++) { const a = lerp(a0, a1, k / 26); top.push(Math.cos(a) * R * E(a) * 0.985, Math.sin(a) * RY * E(a) * 0.985); }
  const px = fx * 1.15 - fc * 4.5, py = -15; const line = [...maiQ(top[top.length - 2], top[top.length - 1], 22 + fx * 0.7, -15.5, px, py, 10), ...maiQ(px, py, -21 + fx * 0.7, -17, top[0], top[1], 10).slice(2)];
  fill(ctx, [[...top, ...line]], MAI.hair, 1, 845, 0.5); stroke(ctx, [line], { w: 1.5, a: 0.75, seed: 845, double: false, halo: 0.6 });
  stroke(ctx, `M${N(px + 5)} ${N(py - 4)} Q${N(18 + fx * 0.6)} ${N(-21)} ${N(25.5)} ${N(-8)} M${N(px - 5)} ${N(py - 4.5)} Q${N(-17 + fx * 0.6)} ${N(-22)} ${N(-25.5)} ${N(-9)} M${N(px + 1)} ${N(py - 7)} Q${N(px + 4 - fc * 3)} ${N(-26)} ${N(bx + fc * 3)} ${N(-RY - 0.5)}`, { w: 1, color: MAI.hairHi, a: 0.7, double: false, halo: 0 });
  // joues
  for (const cx of [-13.5 + fx * 1.1, 13.5 + fx * 0.9]) { const gr = ctx.createRadialGradient(cx, 10, 0, cx, 10, 7); gr.addColorStop(0, `rgba(240,120,130,${0.5 + smile * 0.15})`); gr.addColorStop(1, 'rgba(240,120,130,0)'); ctx.fillStyle = gr; ctx.fillRect(cx - 8, 4, 16, 12); }
  // yeux : deux petits ovales, un cil ; fermés en arc quand elle fond devant son chien
  const ey = 3;
  for (const [i, ex] of [[0, -9 + fx * 1.15], [1, 9 + fx * 0.9]]) { const sc = i === 0 ? 1 - Math.max(0, lk) * 0.18 : 1 - Math.max(0, -lk) * 0.18;
    if (open < 0.25 || happy) stroke(ctx, happy ? `M${N(ex - 3.4 * sc)} ${ey + 1.4} Q${N(ex)} ${ey - 2.6} ${N(ex + 3.4 * sc)} ${ey + 1.4}` : `M${N(ex - 3.4 * sc)} ${ey} Q${N(ex)} ${ey + 2.6} ${N(ex + 3.4 * sc)} ${ey}`, { w: 1.6, color: '#2b1b2e', double: false, halo: 0 });
    else { const h = 4.1 * open; ctx.fillStyle = '#271a2c'; ctx.beginPath(); ctx.ellipse(ex + lk * 0.6, ey, 2.7 * sc, h, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,248,236,0.95)'; ctx.beginPath(); ctx.arc(ex + lk * 0.6 + 0.9, ey - h * 0.4, 0.95, 0, TAU); ctx.fill(); }
    const out = i === 0 ? -1 : 1; stroke(ctx, `M${N(ex + out * 2.5 * sc)} ${ey - 2.6} l${N(out * 2.3)} -2.1`, { w: 1, color: '#2b1b2e', a: 0.8, double: false, halo: 0 }); }
  // bouche minuscule : un sourire, ou un petit « o » quand elle appelle
  const mx = fx * 1.05, my = 13;
  if (mouth > 0.12) { ctx.fillStyle = '#6a2a3a'; ctx.beginPath(); ctx.ellipse(mx, my + mouth * 1.2, 1.4 + mouth * 2.4, 1 + mouth * 3.6, 0, 0, TAU); ctx.fill(); }
  else { const w = 3.4 + smile * 2.4, c = smile * 2.4; stroke(ctx, `M${N(mx - w / 2)} ${N(my - c * 0.35)} Q${N(mx)} ${N(my + c * 1.5)} ${N(mx + w / 2)} ${N(my - c * 0.35)}`, { w: 1.3, color: '#5a2a3a', double: false, halo: 0 }); }
  ctx.restore(); ink.local = pl;
}

export class Chien {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.dog = { x: 560, dir: -1, st: dogState(), vx: 0, y: 0, vy: 0, mode: 'hold', t: 0 }; smoothFacing(this.dog); this.dog.st.ball = true; this.dog.st.run = 1; /* il attend hors champ que le carton de chapitre se lève */
    this.ball = { x: 0, y: 0, vx: 0, vy: 0, state: 'mouth', spin: 0 }; this.throws = 0; this.returns = 0; this.drag = null; this.ts = 1; this.hold = 0; this.throwK = 0; this.trail = [];
    this.hero = new Hero({ x: HOME.x, y: PG - 52 * 1.1, s: 1.1, pose: 'stand' }); this.hero.boots = '#e7bf4c'; this.hero.hunchK = 0.2;
    const R = seeded(11); this.tufts = Array.from({ length: 70 }, () => ({ x: R() * 1500 - 200, y: PG - 10 + R() * 150, s: 0.6 + R() * 0.8 }));
    this.flowers = Array.from({ length: 26 }, () => ({ x: R() * 1500 - 200, y: PG + 10 + R() * 120, h: [348, 44, 204, 290, 22][Math.floor(R() * 5)], s: 0.7 + R() * 0.6 }));
    this.cloudL = [{ x: 60, y: 160, w: 200, h: 20, v: 5, s: 7 }, { x: 500, y: 250, w: 140, h: 14, v: 8, s: 8 }];
    this.motes = new Motes([-100, 200, 600, 200, 600, 760, -100, 760], 46, { hue: 46, a: 0.8 });
  }
  get anchor() { return { x: HOME.x + 40, y: PG - 104 }; }
  /** Le jeu de balle : entre deux lancers l'aide se tait, mais la partie continue (la poursuite, l'attrapé au ralenti, la balle à reprendre) : pas d'avance rapide. */
  get noFF() { return this.throws > 0 && this.returns < 3; }
  async enter() {
    camSet(200, 470, 1); audio.loop('wind', true, 0.45); audio.open(1); if (!audio.musicOn) audio.startMusic();
    if (!this.opts.replay) await card('Chapitre cinq', 'Sans raison', 2.2);
    stamp('midi'); await sleep(0.5); this.dog.mode = 'arrive';
    await until(() => this.dog.mode === 'wait'); this.hero.lookX = 0.2; this.hero.smileX = 0.2;
    /* la balle est à ses pieds : on peut la lancer tout de suite, l'aide le dit tout de suite */
    if (!this.throws) this.hint = { kind: 'drag', key: 'chien-balle', x: HOME.ball, y: PG - 6, x2: HOME.ball - 70, y2: PG + 50, label: 'Tire la balle, puis lâche' };
    await sleep(0.5); audio.bark(1.1); await sleep(0.4);
    if (!this.opts.replay && !this.throws) await say('Salut, toi.', { hold: 1.4 });
    await until(() => this.throws >= 1); this.hint = null;
    // il rapporte, on relance (l'indice revient si on hésite)
    while (this.returns < 3) { await until(() => this.returns >= 3 || (this.dog.mode === 'wait' && this.ball.state === 'feet')); if (this.returns >= 3) break; const n = this.throws;
      this.hint = { kind: 'drag', key: 'chien-balle', x: this.ball.x, y: PG - 6, x2: this.ball.x - 70, y2: PG + 50, label: 'Tire la balle, puis lâche' }; await until(() => this.throws > n); this.hint = null; }
    await sleep(0.4);
    // il se baisse pour le caresser ; c'est là que ça éclot
    this.pet = 1; this.dog.st.happy = 1; this.hero.closeT = 0.5; await sleep(0.8);
    const first = await gather(this, 'chien', { x: this.dog.x - 10, y: PG - 70 });
    if (!first) return;
    warmTo(0.88); this.pet = 0; this.hero.closeT = 0; await sleep(0.8);
    // quelqu'un l'appelle, de loin : ce n'est pas son chien. Sa maîtresse arrive au bout de l'allée, la laisse à la main.
    this.owner = { x: 470, tx: 368, wave: 0, walk: 1, a: 0 }; await sleep(0.6);
    audio.hiss({ f: 1200, q: 1, a: 0.02, dec: 0.3 }); this.owner.wave = 1; say('« Cookie, ici ! »', { kind: 'quiet', hold: 2, pos: 'high' }); await sleep(0.5);
    this.dog.st.ear = 1.2; this.dog.dir = 1; audio.bark(1.15, true); this.hero.lookX = 0.5; await sleep(0.4); this.dog.mode = 'toOwner';
    await until(() => this.dog.mode === 'withOwner'); this.owner.wave = 0; await sleep(1.4);
    // ils repartent ensemble ; lui reste là, un instant, sans bouger
    this.owner.tx = 900; this.dog.mode = 'leave'; this.hero.smileX = 0; await sleep(2.2);
    this.hero.lookX = 0.2; await say('Oh, c’est marrant comme prénom.', { hold: 2 }); await sleep(0.4);
    // il a entendu le prénom : inutile de le redire. Le sourire vient tout seul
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
      st.sit = lerp(st.sit, 0, 1 - Math.exp(-dt * 8)); D.ct = (D.ct || 0) + dt0;
      // il court là où la balle va tomber, et saute s'il peut l'attraper en l'air
      let tx = B.x; if (B.state === 'air' && B.vy < 0 && this.throws >= 3) tx = B.x + B.vx * 0.6; else if (B.state === 'air') { const T = (-B.vy + Math.sqrt(Math.max(0, B.vy * B.vy + 2 * 620 * (PG - 60 - B.y)))) / 620; tx = B.x + B.vx * T - D.dir * 20; }
      runTo(tx, 400);
      // au troisième lancer, la balle « veut » être attrapée : elle se laisse un peu guider vers sa gueule
      if (this.throws >= 3 && B.state === 'air' && B.vy > 0) { const m = mouth(); if (Math.abs(m.x - B.x) < 200) B.vx += (m.x - B.x) * dt * 3; }
      if (B.state === 'air' && B.vy > 0 && !D.jump) { const m = mouth(); if (Math.abs(B.x - m.x) < 90 && B.y > PG - 210 && B.y < PG - 70) { D.jump = true; D.vy = 330; audio.bark(1.2, true); if (this.throws >= 3) { this.ts = 0.3; audio.swell(1, 3); } } }
      if (D.jump) { D.y += D.vy * dt; D.vy -= 900 * dt; st.air = clamp(D.y / 50, 0, 1); const m = mouth(); if (B.state === 'air' && dist(B.x, B.y, m.x, m.y) < 34 + (this.throws >= 3 ? 34 : 0)) this.caught(true); if (D.y <= 0) { D.y = 0; D.jump = false; st.air = 0; audio.thock(90, 0.12); if (D.mode === 'chase') this.ts = 1; /* raté : plus de ralenti */ } }
      /* au sol : la gueule passe sur la balle, ou il arrive dessus (il court vers la balle, pas vers sa gueule : sans ce second cas il pouvait s'arrêter pile au-dessus, la gueule à côté) */
      if (D.mode === 'chase' && B.state === 'ground' && !D.jump) { const m = mouth(); if (Math.abs(B.x - m.x) < 16 || Math.abs(B.x - D.x) < 30) this.caught(false); }
      if (D.mode === 'chase' && D.ct > 4.5 && !D.jump && B.state !== 'air') this.caught(false); /* garde-fou : jamais de poursuite sans fin */
    }
    else if (D.mode === 'return') { st.happy = 1; if (D.jump) { D.y += D.vy * dt; D.vy -= 900 * dt; st.air = clamp(D.y / 50, 0, 1); if (D.y <= 0) { D.y = 0; D.jump = false; st.air = 0; audio.thock(90, 0.12); } } if (runTo(HOME.ball + 62, 300) && !D.jump) { D.mode = 'drop'; D.t = 0; this.ts = 1; } }
    else if (D.mode === 'toOwner') { st.ball = false; st.sit = lerp(st.sit, 0, 1 - Math.exp(-dt * 8)); if (runTo(this.owner.x - 60, 320)) { D.mode = 'withOwner'; audio.bark(1.2, true); } }
    else if (D.mode === 'withOwner') { st.run = 0; D.dir = 1; st.sit = lerp(st.sit, 1, 1 - Math.exp(-dt * 4)); st.happy = 1; D.x = lerp(D.x, this.owner.x - 60, 1 - Math.exp(-dt * 3)); }
    else if (D.mode === 'leave') { st.ball = false; st.sit = 0; runTo(Math.max(D.x, (this.owner?.x ?? 1400) - 78), 120); D.dir = 1; } /* il la laisse prendre une longueur de laisse d'avance, puis il suit */
    if (this.owner) this.ownerStep(dt);
    if (this.pet && D.mode === 'wait') { D.x = lerp(D.x, HOME.x + 84, 1 - Math.exp(-dt * 3)); st.sit = 0.6; }
    if (st.ball) Object.assign(B, mouth(), { state: 'mouth' });
    dogUpdate(st, dt, D.vx);
    // la caméra suit la balle et le chien quand ils partent loin
    const away = D.mode === 'chase' || (D.mode === 'return' && D.x > 330) || B.state === 'air'; if (this.owner) { G.camT = { x: 236, y: 470, z: 1 }; G.camK = 0.8; if (Math.random() < dt0 * 0.35) audio.bird(rand(-0.6, 0.6), rand(0.95, 1.2)); return; }
    const far = Math.max(B.x, D.x); const fx = away ? clamp(Math.max((far + HOME.x) / 2 + 60, far - 120), 200, 1100) : 200; /* la balle (et l'attrapé) restent toujours à l'écran */ G.camT = { x: fx, y: 470, z: away ? 0.92 : 1 }; G.camK = 1.6;
    if (Math.random() < dt0 * 0.35) audio.bird(rand(-0.6, 0.6), rand(0.95, 1.2));
  }
  caught(air) {
    const D = this.dog; const B = this.ball; D.st.ball = true; B.state = 'mouth'; D.mode = 'return'; audio.thock(200, 0.12); haptic(air ? 'strong' : 'soft');
    if (air) { audio.arp([7, 11, 14, 16].map((d) => audio.snap(d + this.throws)), { kind: 'kalimba', vel: 0.28, gap: 0.07 }); burst(G.P, B.x, B.y, { n: 30, speed: 110, hues: [92, 48, 70, 34], life: 1.6, k: 4, s: 3.4, grav: 40 });
      if (this.throws >= 3) { peak({ x: B.x, y: B.y }, 'chien'); setTimeout(() => { this.ts = 1; }, 700); } }
    else audio.note(audio.snap(9 + this.throws), { kind: 'keys', vel: 0.22 });
  }
  down(p) { const B = this.ball; if ((B.state !== 'feet' && B.state !== 'ground') || this.dog.mode !== 'wait' || this.returns >= 3 || this.pet || this.owner) return; /* après le troisième retour, on le caresse : plus de lancer */ if (dist(p.x, p.y, B.x, B.y) < 60) { this.drag = { x0: p.x, y0: p.y }; B.state = 'hand'; audio.hiss({ f: 1500, q: 0.7, a: 0.04, dec: 0.08 }); haptic('tick'); this.dog.st.ear = 0.6; } }
  move(p) {
    if (!this.drag) return; G.idle = 0; const A = this.anchor; let dx = p.x - A.x, dy = p.y - A.y; const l = Math.hypot(dx, dy); const max = 70; if (l > max) { dx *= max / l; dy *= max / l; }
    Object.assign(this.ball, { x: A.x + dx, y: A.y + dy }); this.aim = { dx, dy }; this.dog.st.look = clamp(-dx / 60, -1, 1); if (l > 20) this.dog.st.happy = 1;
  }
  up() {
    if (!this.drag) return; this.drag = null; const B = this.ball; const A = this.anchor; const dx = A.x - B.x, dy = A.y - B.y; const pull = Math.hypot(dx, dy);
    let vx = dx * 8.5, vy = dy * 8.5; if (pull < 18) { vx = 260; vy = -380; } // un petit lancer si on a juste touché
    vx = clamp(vx, 160, 430); vy = clamp(vy, -540, -220); Object.assign(B, { state: 'air', vx, vy, x: A.x + 10, y: A.y - 4 });
    this.throws++; this.throwK = 1; this.dog.mode = 'chase'; this.dog.ct = 0; this.dog.st.sit = 0; this.dog.dir = 1; audio.whoosh(0.1); haptic('soft'); audio.bark(1.15, true);
  }
  draw(ctx) {
    const v = view();
    drawPark(ctx, v); // le parc peint (world.js) : ciel, ville au loin, arbres en fleurs, pelouse, banc, lampadaire
    // herbes et fleurs
    let tf = ''; for (const t of this.tufts) { if (t.x < v.x0 - 20 || t.x > v.x1 + 20) continue; const sw = Math.sin(G.t * 1.4 + t.x * 0.02) * 2; tf += `M${N(t.x - 4 * t.s)} ${N(t.y)} q${N(sw)} ${N(-8 * t.s)} ${N(-2 * t.s + sw)} ${N(-12 * t.s)} M${N(t.x)} ${N(t.y)} q${N(sw)} ${N(-10 * t.s)} ${N(2 * t.s + sw)} ${N(-16 * t.s)} M${N(t.x + 4 * t.s)} ${N(t.y)} q${N(sw)} ${N(-7 * t.s)} ${N(5 * t.s + sw)} ${N(-10 * t.s)} `; }
    stroke(ctx, tf, { w: 1, a: 0.55, double: false, halo: 0.4 });
    for (const f of this.flowers) { if (f.x < v.x0 - 20 || f.x > v.x1 + 20) continue; ctx.fillStyle = hsl(f.h, 74, 0.75); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + G.t * 0.2; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 3.4 * f.s, f.y - 8 * f.s + Math.sin(a) * 3.4 * f.s, 2.4 * f.s, 0, TAU); ctx.fill(); } ctx.fillStyle = '#f6e2a6'; ctx.beginPath(); ctx.arc(f.x, f.y - 8 * f.s, 1.6 * f.s, 0, TAU); ctx.fill(); stroke(ctx, `M${N(f.x)} ${N(f.y)} l0 ${N(-6 * f.s)}`, { w: 0.8, a: 0.5, double: false, halo: 0 }); }
    ctx.globalAlpha = 1;
    // ombres portées
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; for (const [x, w] of [[this.hero.x, 34], [this.dog.x, 30 - this.dog.y * 0.2]]) { ctx.beginPath(); ctx.ellipse(x, PG + 2, w, 5, 0, 0, TAU); ctx.fill(); }
    const B = this.ball; if (B.state !== 'mouth') { ctx.beginPath(); ctx.ellipse(B.x, PG + 1, 7 * clamp(1 - (PG - B.y) / 400, 0.3, 1), 2, 0, 0, TAU); ctx.fill(); }
    if (this.owner) this.drawOwner(ctx, 'back');
    this.hero.draw(ctx);
    drawDog(ctx, this.dog.x, PG - this.dog.y, 0.72, this.dog.st, this.dog.dir);
    // son collier (on ne le remarque qu'une fois la laisse accrochée), puis le bras de sa maîtresse et la laisse, par-dessus lui
    if (this.owner) { if (this.owner.clip > 0.5) { const D = this.dog; const c = this.collar(); const s2 = D.st.sit * 1.5; const cd = `M21.5 ${N(-68 + s2)} Q27.5 ${N(-60 + s2)} 30.5 ${N(-49.5 + s2)}`; ctx.save(); ctx.translate(D.x, PG - D.y); ctx.scale(0.72 * D.dir, 0.72); ink.local = 0.72; ctx.translate(0, -c.up); stroke(ctx, cd, { w: 4.6, seed: 835, double: false, halo: 0.8 }); stroke(ctx, cd, { w: 3, color: MAI.scarfD, seed: 835, double: false, halo: 0 }); ctx.restore(); ink.local = 1; }
      this.drawOwner(ctx, 'front'); }
    // la balle
    if (B.state !== 'mouth') { ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(B.spin); ctx.fillStyle = '#e8d24a'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); stroke(ctx, 'M-6 -3 Q0 3 6 -3 M-6 3 Q0 -3 6 3', { w: 0.9, color: '#fff7c8', a: 0.85, double: false, halo: 0 }); ctx.restore(); stroke(ctx, [blob(B.x, B.y, 7, 7, 4, 0.02, 16)], { w: 1.5, double: false, halo: 0.8 }); }
    // l'élastique de visée
    if (this.drag && this.aim) { const A = this.anchor; ctx.setLineDash([3, 6]); ctx.globalAlpha = 0.5; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); let x = B.x, y = B.y, vx = Math.max(160, -this.aim.dx * 8.5), vy = Math.min(-200, -this.aim.dy * 8.5); ctx.moveTo(x, y); for (let i = 0; i < 14; i++) { const dt = 0.06; vy += 620 * dt; x += vx * dt; y += vy * dt; ctx.lineTo(x, y); } ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
  }
  /** Là où la laisse s'accroche : le haut du cou de Cookie (monde). */
  collar() { const D = this.dog; const st = D.st; const k = 0.72; const up = st.run * Math.abs(Math.sin(st.ph)) * 6 + st.air * 10; return { x: D.x + D.dir * 23 * k, y: PG - D.y + (-66 + st.sit * 1.5 - up) * k, up }; }
  /** La maîtresse marche : ses pieds se posent dans le monde et n'en bougent plus tant qu'ils portent (rien ne glisse) ;
   *  le pas se règle sur la distance parcourue, et deux petits pas la rangent, pieds joints, quand elle s'arrête. */
  ownerStep(dt) {
    const O = this.owner; const S = MAI.s; let dx = O.tx - O.x;
    if (!O.ft) { Object.assign(O, { v: clamp(dx * 2, -60, 60), face: Math.sign(dx) || -1, faceT: Math.sign(dx) || -1, g: 0, going: 0, wv: 0, br: rand(TAU), blink: 0, nb: rand(1.5, 3), fond: 0, bob: 0, lean: 0, sway: 0, swayV: 0, clip: 0, call: 0 }); O.ft = [-1, 1].map((sd) => ({ sd, x: O.x + sd * MAI.gap * S, x0: 0, tg: 0, u: 0, p0: 0, c0: 0, w: 0, T: 0.3, h: FOULEE.h, sw: 0, lift: 0 })); }
    O.v = lerp(O.v, clamp(dx * 2, -60, 60), 1 - Math.exp(-dt * 6)); O.x += O.v * dt; dx = O.tx - O.x;
    O.walk = Math.abs(dx) > 2 ? 1 : 0; O.ph = (O.ph || 0) + dt * 7 * O.walk; O.a = Math.min(1, O.a + dt * 1.5);
    const d = Math.sign(dx) || 1; if (Math.abs(dx) > 2) O.faceT = d; O.face = lerp(O.face, O.faceT, 1 - Math.exp(-dt * 7));
    const A = ((1 - FOULEE.air) * FOULEE.len) / 2; const rest = (f) => O.tx + f.sd * MAI.gap * S;
    if (Math.abs(dx) > 24) {
      /* elle part : le pied resté en arrière fait le premier pas */
      if (O.going !== d) { const lead = (O.ft[0].x - O.ft[1].x) * d <= 0 ? 0 : 1; O.g = 0.12 + lead * 0.5; O.going = d; for (const f of O.ft) f.sw = 0; }
      O.g += (Math.abs(O.v) * dt) / FOULEE.len;
      O.ft.forEach((f, i) => { const p = (O.g + i * 0.5) % 1;
        if (!f.sw && p < FOULEE.air) { f.sw = 1; f.x0 = f.x; f.p0 = p; f.tg = f.x; f.h = FOULEE.h; }
        if (f.sw && p >= FOULEE.air) { f.sw = 0; f.x = f.tg; f.u = 0; }
        else if (f.sw) { f.tg = O.x + d * ((FOULEE.air - p) * FOULEE.len + A) + f.sd * 3 * S; f.u = (p - f.p0) / (FOULEE.air - f.p0); f.x = lerp(f.x0, f.tg, smooth(0, 1, f.u)); } });
    } else {
      /* elle arrive : le pied en l'air va se ranger, puis l'autre le rejoint */
      O.going = 0; for (const f of O.ft) if (f.sw === 1) Object.assign(f, { sw: 2, x0: f.x, c0: f.u, w: 0, T: 0.26 });
      if (!O.ft.some((f) => f.sw)) { const e = O.ft.map((f) => Math.abs(f.x - rest(f))); const k = e[0] >= e[1] ? 0 : 1; if (e[k] > 2.5) Object.assign(O.ft[k], { sw: 2, x0: O.ft[k].x, c0: 0, w: 0, T: 0.24 + e[k] * 0.004, h: clamp(2 + e[k] * 0.3, 2.5, FOULEE.h) }); }
      for (const f of O.ft) if (f.sw === 2) { f.w = Math.min(1, f.w + dt / f.T); f.u = lerp(f.c0, 1, f.w); f.x = lerp(f.x0, rest(f), smooth(0, 1, f.w)); if (f.w >= 1) { f.sw = 0; f.u = 0; } }
    }
    for (const f of O.ft) f.lift = lerp(f.lift, f.sw ? Math.sin(Math.PI * f.u) * f.h : 0, 1 - Math.exp(-dt * 28));
    /* le corps : il descend un peu quand les pieds sont écartés, se penche vers où elle va ; l'écharpe et le chignon traînent derrière */
    const sep = Math.abs(O.ft[0].x - O.ft[1].x + 6 * S) / S; O.bob = lerp(O.bob, clamp((sep - 10) / 20, 0, 1) ** 2 * 2.6, 1 - Math.exp(-dt * 14)); O.lean = lerp(O.lean, (O.v / 60) * 0.05, 1 - Math.exp(-dt * 5));
    O.swayV += (((-O.v / 60) * 3.5 - O.sway) * 70 - O.swayV * 8) * dt; O.sway += O.swayV * dt;
    O.br += (dt * TAU) / 4.2; O.nb -= dt; if (O.nb <= 0) { O.blink = 1; O.nb = rand(2.4, 5); } O.blink = Math.max(0, O.blink - dt * 7);
    O.wv = lerp(O.wv, O.wave ? 1 : 0, 1 - Math.exp(-dt * 7)); if (O.wave && !O.called) { O.called = true; O.call = 1; } O.call = Math.max(0, O.call - dt / 1.1);
    const m = this.dog.mode; O.clip = m === 'withOwner' || m === 'leave' ? Math.min(1, O.clip + dt / 0.4) : 0; O.fond = lerp(O.fond, m === 'withOwner' ? 1 : 0, 1 - Math.exp(-dt * 4));
  }
  /** La maîtresse de Cookie. Deux passes : « back » (elle, derrière le chien) et « front » (le bras qui tient la laisse, par-dessus lui). */
  drawOwner(ctx, layer) {
    const O = this.owner; if (!O.ft) return;
    /* elle apparaît en fondu (sur un écran large elle n'entre pas hors champ) : dessinée à part, puis posée d'un seul tenant */
    if (O.a < 0.999) { if (layer === 'front') return; const c = (this.ownC = this.ownC || document.createElement('canvas')); if (c.width !== ctx.canvas.width || c.height !== ctx.canvas.height) { c.width = ctx.canvas.width; c.height = ctx.canvas.height; }
      const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(ctx.getTransform()); this.ownerBody(g, 'back'); this.ownerBody(g, 'front');
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = O.a; ctx.drawImage(c, 0, 0); ctx.restore(); return; }
    if (this.ownC) { this.ownC.width = this.ownC.height = 0; this.ownC = null; }
    this.ownerBody(ctx, layer);
  }
  ownerBody(ctx, layer) {
    const O = this.owner; const S = MAI.s; const t = G.t; const b = Math.sin(O.br); const fc = O.face; const sg = clamp(fc * 3, -1, 1); const ln = O.lean - O.fond * 0.035;
    const X = (y) => ln * (-y - 30), Y = (y) => y + O.bob; const feet = O.ft.map((f) => [(f.x - O.x) / S, -6.2 - f.lift]);
    ctx.save(); ctx.translate(O.x, PG + 4); ctx.scale(S, S); const pl = ink.local; ink.local = pl * S;
    const shL = [X(-106) - 15, Y(-106) - b * 0.4], shR = [X(-106) + 15, Y(-106) - b * 0.4];
    /* un bras : manche du manteau, revers, main */
    const limb = (sh, el, wr, ha, pose, flip, seed) => { const tb = tube(ctx, [sh, el, wr], 14.5, 12, seed, { color: MAI.coat, bag: 0.1, folds: true, flat: true }); const wx = tb.end[0], wy = tb.end[1];
      drawHand(ctx, wx - Math.cos(ha) * 1.2, wy - Math.sin(ha) * 1.2, ha, 10.5, pose, { skin: MAI.skin, mood: 1, seed: seed + 3, flip }); cuff(ctx, wx + Math.cos(tb.ang) * 0.7, wy + Math.sin(tb.ang) * 0.7, tb.ang, 13, 6, MAI.coatD); };
    if (layer === 'front') {
      // le bras côté chien : il fait signe, la main ouverte à côté de la tête (la laisse, passée au poignet, se balance), puis il tient la laisse accrochée au collier
      const up = smooth(0, 1, O.fond), k = smooth(0, 1, O.wv); const hT = [shL[0] - 2.5 + clamp(feet[1][0] * 0.22, -5, 5) * (1 - up) - O.clip * 3 - up * 5, shL[1] + 39.8 - Math.max(up * 14, O.clip * 12)]; const e0 = maiIk(shL, hT, MAI.ua, MAI.fa, sg);
      const u1 = lerp(Math.atan2(e0[1] - shL[1], e0[0] - shL[0]), Math.PI + 0.22, k), u2 = lerp(Math.atan2(hT[1] - e0[1], hT[0] - e0[0]), Math.PI * 1.5 - 0.42 - Math.sin(t * 9) * 0.32, k);
      const el = [shL[0] + Math.cos(u1) * MAI.ua, shL[1] + Math.sin(u1) * MAI.ua - k * 1.5], wr = [el[0] + Math.cos(u2) * MAI.fa, el[1] + Math.sin(u2) * MAI.fa]; const ha = u2 + lerp(0.25 * sg, -Math.sin(t * 9 - 0.9) * 0.3, k);
      const C = this.collar(); const cl = [(C.x - O.x) / S, (C.y - PG - 4) / S]; const hand = [wr[0] + Math.cos(ha) * 6 * (1 - k), wr[1] + Math.sin(ha) * 6 * (1 - k)]; const free = [hand[0] + O.sway * 0.9 + k * Math.sin(t * 9 - 1.7) * 4, hand[1] + 19]; const q = smooth(0, 1, O.clip);
      const e = [lerp(free[0], cl[0], q), lerp(free[1], cl[1], q)]; const slack = clamp((56 - Math.hypot(cl[0] - hand[0], cl[1] - hand[1])) * 0.5, 0, 20) * q; const mid = [(hand[0] + e[0]) / 2 + (1 - q) * 4, Math.max(hand[1], e[1]) * 0.5 + (hand[1] + e[1]) * 0.25 + slack];
      const strap = q < 0.02 ? `M${N(hand[0] - 1)} ${N(hand[1])} Q${N(hand[0] - 5.5 + O.sway * 0.5)} ${N(hand[1] + 12)} ${N(free[0])} ${N(free[1])} Q${N(hand[0] + 5.5 + O.sway * 0.5)} ${N(hand[1] + 12)} ${N(hand[0] + 1)} ${N(hand[1])}` : `M${N(hand[0])} ${N(hand[1])} Q${N(mid[0])} ${N(mid[1])} ${N(e[0])} ${N(e[1])}`;
      const band = `M${N(wr[0] - Math.sin(u2) * 6.6)} ${N(wr[1] + Math.cos(u2) * 6.6)} L${N(wr[0] + Math.sin(u2) * 6.6)} ${N(wr[1] - Math.cos(u2) * 6.6)}`; /* main levée : la dragonne autour du poignet, la laisse pend devant la manche */
      const lead = (d) => { stroke(ctx, d, { w: 3.2, seed: 836, double: false, halo: 0.8 }); stroke(ctx, d, { w: 1.9, color: MAI.scarfD, seed: 836, double: false, halo: 0 }); };
      if (k <= 0.5) lead(strap); if (q >= 0.02) { const mq = blob(e[0], e[1], 2.2, 2.2, 837, 0.04, 12); stroke(ctx, [mq], { w: 1.3, double: false, halo: 0.8 }); }
      limb(shL, el, wr, ha, mixPose(HAND_POSES.hold, HAND_POSES.open, k), k > 0.5, 846); if (k > 0.5) { lead(strap); lead(band); }
      ctx.restore(); ink.local = pl; return;
    }
    // ombre
    ctx.fillStyle = 'rgba(5,8,30,0.35)'; ctx.beginPath(); ctx.ellipse((feet[0][0] + feet[1][0]) * 0.25, -1.5, 25 + Math.abs(feet[0][0] - feet[1][0]) * 0.2, 4.4, 0, 0, TAU); ctx.fill();
    // jambes et bottines : le pied se pose à plat, le talon se lève quand il quitte le sol, la pointe quand il revient
    O.ft.forEach((f, i) => { const an = feet[i]; const hip = [f.sd * 6 + X(-56), Y(-56)]; const kn = maiIk(hip, an, 26.5, 25.5, -sg); tube(ctx, [hip, kn, an], 14, 11.5, 847 + i, { color: MAI.legs, flat: true });
      ctx.save(); ctx.translate(an[0], an[1]); ctx.rotate(sg * lerp(0.42, -0.3, f.u) * clamp(f.lift / 3, 0, 1)); const R = 6.8 + Math.max(0, fc) * 7.2, L = -6.8 + Math.min(0, fc) * 7.2;
      const sh = maiLoop([[-5.6, -6.4], [5.6, -6.4], [R * 0.78, -3], [R, 2.2], [R - 2.6, 6.2], [L + 2.6, 6.2], [L, 2.2], [L * 0.78, -3]], 4); stroke(ctx, [sh], { w: 3, seed: 849 + i, double: false, halo: 1.1 }); fill(ctx, [sh], MAI.shoe, 1, 849 + i, 0.6);
      stroke(ctx, `M${N(L * 0.55)} -1.8 Q${N((L + R) / 2)} -4.6 ${N(R * 0.62)} -0.8`, { w: 0.9, a: 0.5, double: false, halo: 0 }); ctx.restore(); });
    // le manteau : long, un peu évasé, l'ourlet suit les pas ; trois boutons, deux poches à peine indiquées
    const hem = O.sway * 0.9 + (feet[0][0] + feet[1][0]) * 0.18; const wide = clamp((Math.abs(feet[0][0] - feet[1][0]) - MAI.gap * 2) * 0.14, 0, 3.5); const side = (sd) => [[X(-113) + sd * 8, Y(-113)], [X(-107) + sd * 16.5, Y(-107.5) - b * 0.4], [X(-93) + sd * (19.5 + b * 0.5), Y(-93)], [X(-72) + sd * 18.5, Y(-72)], [X(-50) + sd * 21.5 + hem * 0.4, Y(-50)], [sd * (25 + wide) + hem, Y(-30)], [sd * 14 + hem, Y(-25.2)]];
    const coat = maiLoop([...side(-1), [hem, Y(-24.4)], ...side(1).reverse(), [X(-111), Y(-110.5)]], 5); stroke(ctx, [coat], { w: 3.4, seed: 830, double: false, halo: 1.3 }); const cp = fill(ctx, [coat], MAI.coat, 1, 830, 0.8); wash(ctx, [coat], 'ciel', 0.2);
    ctx.save(); ctx.clip(cp); const g = ctx.createLinearGradient(-22, -106, 22, -30); g.addColorStop(0, 'rgba(255,244,255,0.14)'); g.addColorStop(1, 'rgba(10,5,40,0.28)'); ctx.fillStyle = g; ctx.fillRect(-45, -122, 90, 110);
    const xo = (y) => X(y) + fc * 4.2; stroke(ctx, `M${N(xo(-108))} ${N(Y(-108))} Q${N(xo(-66) + fc * 1.5)} ${N(Y(-66))} ${N(xo(-25) + hem)} ${N(Y(-25))}`, { w: 1, a: 0.45, double: false, halo: 0 });
    for (const y of [-70, -57, -44]) { ctx.fillStyle = '#f1e2c4'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(xo(y) - fc * 3.8, Y(y), 1.7, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
    stroke(ctx, `M${N(X(-55) - 16)} ${N(Y(-56))} q4.5 2.2 9 0.4 M${N(X(-55) + 7)} ${N(Y(-55.6))} q4.5 1.8 9 -0.4 M${N(-24 + hem)} ${N(Y(-34))} Q${N(hem)} ${N(Y(-27.6))} ${N(24 + hem)} ${N(Y(-34))}`, { w: 0.9, a: 0.3, double: false, halo: 0 }); ctx.restore();
    // l'écharpe : un pan qui pend devant (il traîne un peu derrière ses pas), un boudin moelleux autour du cou
    const t0 = [X(-108) + fc * 2, Y(-106)], t1 = [X(-108) + fc * 3.5 + O.sway * 1.1 + Math.sin(t * 1.3) * 0.7, Y(-79)]; tube(ctx, [t0, [(t0[0] + t1[0]) / 2 + fc * 1.2, (t0[1] + t1[1]) / 2], t1], 12.5, 11.5, 833, { color: MAI.scarfD, flat: true });
    stroke(ctx, `M${N(t1[0] - 3.4)} ${N(t1[1] + 0.6)} l-0.5 3.2 M${N(t1[0])} ${N(t1[1] + 1.2)} l0 3.4 M${N(t1[0] + 3.4)} ${N(t1[1] + 0.6)} l0.5 3.2`, { w: 1, a: 0.7, double: false, halo: 0 });
    const hc = [X(-110), Y(-109.5) - b * 0.5]; const ring = []; for (let k = 0; k <= 26; k++) { const a = (k / 26) * TAU; ring.push(hc[0] + Math.cos(a) * 19.5 * (1 + 0.05 * Math.sin(a * 4)), hc[1] + Math.sin(a) * 9.8); }
    stroke(ctx, [ring], { w: 2.8, seed: 834, double: false, halo: 1 }); fill(ctx, [ring], MAI.scarf, 1, 834, 0.6); wash(ctx, [ring], 'rose', 0.2);
    stroke(ctx, `M${N(hc[0] - 10)} ${N(hc[1] + 5)} l4 -10 M${N(hc[0] + 4)} ${N(hc[1] + 7)} l4 -11`, { w: 0.9, a: 0.45, color: '#8c3f55', double: false, halo: 0 });
    // la tête : elle regarde vers où elle va ; devant son chien, elle fond
    const mo = O.call > 0 ? Math.sin(Math.PI * (1 - O.call)) * (0.35 + 0.2 * Math.abs(Math.sin(t * 11))) : 0;
    maiHead(ctx, X(-141), Y(-141) - b * 0.7, ln * 0.8 - O.fond * 0.07 + O.wv * 0.035 * Math.sin(t * 4.5), { look: clamp(fc * 0.55 - O.fond * 0.15, -0.8, 0.8), open: 1 - O.blink, smile: 0.45 + O.wv * 0.25 + O.fond * 0.4, mouth: mo, happy: O.fond > 0.55, fc, sway: O.sway, breath: b });
    // l'autre bras, le long du corps : il balance avec les pas
    const hR = [shR[0] + 2.5 + clamp(feet[0][0] * 0.4, -8, 8), shR[1] + 39.8]; const eR = maiIk(shR, hR, MAI.ua, MAI.fa, sg); limb(shR, eR, hR, Math.atan2(hR[1] - eR[1], hR[0] - eR[0]) + 0.25 * sg, 'relax', true, 852);
    ctx.restore(); ink.local = pl;
  }
  light(ctx) {
    parkLight(ctx, view());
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
    /* le clavier répond dès le début : l'aide arrive avec lui, les hésitations passent pendant qu'on écrit */
    await sleep(this.opts.replay ? 0.6 : 1.2); this.hint = { kind: 'tap', key: 'msg-clavier', x: 200, y: 640, label: 'Touche le clavier', ly: 780 };
    if (!this.opts.replay) { await say('Ça fait des années.', { hold: 1.8, pos: 'high' }); await say('Elle va trouver ça bizarre.', { hold: 1.8, pos: 'high' }); }
    await until(() => this.typed >= MSG.length); this.hint = null; await sleep(0.4);
    this.hint = { kind: 'drag', key: 'msg-envoi', x: 296, y: COMP + 17, x2: 296, y2: COMP - 120, label: 'Glisse vers le haut', ly: 780 };
    await until(() => this.sent > 0); this.hint = null;
    // le message se plie en avion de papier et s'envole
    await sleep(0.5); this.plane = { t0: G.t, x: 250, y: 520 }; audio.paper(0.2); audio.whoosh(0.12); haptic('soft');
    const t0 = G.t; await until(() => { this.lower = easeInOut((G.t - t0) / 1.6); return this.lower >= 1; }); audio.swell(0.8, 4);
    await sleep(2); this.plane.gone = true;
    const t1 = G.t; await until(() => { this.lower = 1 - easeInOut((G.t - t1) / 1.2); return this.lower <= 0; });
    // on attend… elle écrit…
    this.dots = 1; await sleep(1.6); audio.buzz(0.3); haptic('strong'); this.dots = 0;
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
    if (this.typed < MSG.length && p.y > 550 && p.y < 700 + this.lower * 600) { // la zone d'écriture compte aussi // le clavier : chaque touche écrit la suite
      const n = Math.min(MSG.length, this.typed + 3); const added = MSG.slice(this.typed, n); this.typed = n; audio.key(); haptic('tick'); this.keyHit = { x: p.x, y: p.y, t: G.t };
      for (const ch of added) if (ch.trim()) this.letters.push({ ch, x: p.x + rand(-10, 10), y: p.y - 10, vx: rand(-30, 30), vy: rand(-120, -70), t: 0 });
      if (this.typed >= MSG.length) { this.typedAt = G.t; audio.note(audio.snap(9), { kind: 'keys', vel: 0.2 }); } return; }
    if (this.typed >= MSG.length && !this.sent && G.t - (this.typedAt || 0) > 0.4 && dist(p.x, p.y, 296, this.compY() + 17) < 54) this.swipe = { y0: p.y };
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
    ctx.fillStyle = hsl(278, 60, 0.9); ctx.beginPath(); ctx.arc(200, 196, 17, 0, TAU); ctx.fill(); ctx.fillStyle = '#20183a'; ctx.font = '600 17px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('N', 200, 202);
    ctx.fillStyle = INK; ctx.font = '500 15px Jost, sans-serif'; ctx.fillText('Nélya', 200, 234); ctx.font = 'italic 12px "Cormorant Garamond", serif'; ctx.globalAlpha = 0.6; ctx.fillText('copine de l’école', 200, 249); ctx.globalAlpha = 1;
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
    drawSunsetCity(ctx, v); // les toits au soleil couchant, le balcon (world.js)
    // l'avion de papier
    if (this.plane && !this.plane.gone && (this.plane.u || 0) > 0.3) { const P = this.planePos(); ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.a); ctx.scale(P.s, P.s); const d = 'M-22 -6 L22 0 L-22 10 L-12 1 Z M-12 1 L22 0'; fill(ctx, d, '#efe2c6', 0.95, 7, 0); stroke(ctx, d, { w: 1.2, double: false, halo: 0.8 }); ctx.restore(); }
    for (const l of this.letters) { ctx.globalAlpha = 1 - l.t / 1.2; ctx.fillStyle = INK; ctx.font = '600 14px Jost, sans-serif'; ctx.fillText(l.ch, l.x + l.vx * l.t, l.y + this.lower * 560 + l.vy * l.t + 80 * l.t * l.t); } ctx.globalAlpha = 1;
    this.phone(ctx);
  }
  light(ctx) {
    sunsetCityLight(ctx, view());
    if (this.plane && !this.plane.gone && (this.plane.u || 0) > 0.3) { const P = this.planePos(); glow(ctx, P.x, P.y, 30 * P.s + 10, 278, 0.4); if (Math.random() < 0.7) G.P.add(P.x, P.y, rand(-10, 10), rand(-10, 10), { h: [278, 300, 44, 200][(Math.random() * 4) | 0], life: rand(0.8, 1.6), k: 4, s: rand(1.4, 3), drag: 1, grav: 6, tur: 4 }); }
    if (this.replies) glow(ctx, 200, 400 + this.lower * 560, 160, 278, 0.08 * this.replies);
  }
}

// ---------- Le toit ----------
/* Le cœur que dessinent les petites choses, une fois reliées. Courbe classique (16 sin³t, 13 cos t − 5 cos 2t − …),
 * parcourue à vitesse constante : HEART.at(u) donne le point à la fraction u de son contour, en partant du creux du haut,
 * dans le sens des aiguilles d'une montre (lobe droit, pointe, lobe gauche, retour au creux). */
const HEART = (() => { const C = { x: 200, y: 282 }, S = 7, M = 720; const raw = [];
  for (let i = 0; i <= M; i++) { const t = (i / M) * TAU; raw.push([C.x + 16 * Math.sin(t) ** 3 * S, C.y - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * S]); }
  const len = [0]; for (let i = 1; i <= M; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); const T = len[M];
  const at = (u) => { u = clamp(u, 0, 1) * T; let lo = 0, hi = M; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= u) lo = m; else hi = m; }
    const k = (u - len[lo]) / Math.max(1e-6, len[hi] - len[lo]); const a = raw[lo], b = raw[hi]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
    return { x: lerp(a[0], b[0], k), y: lerp(a[1], b[1], k), nx: -dy / d, ny: dx / d }; };
  const path = (ctx) => { ctx.beginPath(); for (let i = 0; i <= M; i += 6) i ? ctx.lineTo(raw[i][0], raw[i][1]) : ctx.moveTo(raw[i][0], raw[i][1]); ctx.closePath(); };
  return { at, path, c: { x: C.x, y: C.y + 2 * S } }; })();
/* battement doux (deux coups rapprochés, puis un silence) */
const lubdub = (x) => { const p = ((x % 1.9) + 1.9) % 1.9; const b = (c, w) => Math.exp(-(((p - c) / w) ** 2)); return b(0.16, 0.07) + 0.55 * b(0.44, 0.08); };
/** Un os articulé à deux segments : le genou (ou le coude) se place du côté `up` (−1 = vers le haut de l'écran). */
function twoBone(a, f, l1, l2, up) { const dx = f[0] - a[0], dy = f[1] - a[1]; const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01) || 0.01; const t = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - t * t));
  const ux = dx / d, uy = dy / d; let nx = -uy, ny = ux; if ((ny < 0) !== (up < 0)) { nx = -nx; ny = -ny; } return [a[0] + ux * t + nx * hh, a[1] + uy * t + ny * hh]; }
/** Allongé sur le dos à regarder les étoiles : les mains croisées derrière la nuque (les coudes dessinent deux arches de part et d'autre de la tête),
 *  une jambe pliée, le pied à plat, l'autre étendue, détendue. Les hanches sortent du bout du pull, au ras du plaid. */
function lieJoints(J, b) {
  J.eB = [J.shB[0] - 12, J.shB[1] - 27]; J.hB = [J.shB[0] - 39, J.shB[1] - 17]; J.eA = [J.shA[0] - 12, J.shA[1] + 12]; J.hA = [J.shA[0] - 38, J.shA[1] - 2];
  J.hipA = [6, 6]; J.hipB = [6, 1]; J.fb = [24, 12]; J.fa = [55, 12.5];
  J.kB = twoBone(J.hipB, J.fb, 27, 25, -1); J.kA = twoBone(J.hipA, J.fa, 27, 25, -1);
  J.pb = 0.05; J.pa = -0.32 + Math.sin(G.t * 0.55) * 0.035 - b * 0.01; /* le pied tendu tombe un peu vers l'extérieur, au rythme du souffle */ }
export class Toit {
  constructor(dir, opts = {}) {
    this.dir = dir; this.opts = opts; this.hub = !!opts.hub; this.links = 0; this.drag = null; this.done = this.hub; this.fly = 0; this.reveal = this.hub ? 1 : 0;
    this.hero = new Hero({ x: 210, y: 676, s: 1.05, pose: 'lieBack' }); this.hero.hunchK = 0; this.hero.boots = '#e7bf4c'; this.hero.lookX = 0.1; this.hero.heel = [-1.25, 0]; this.hero.footDir = 1; this.hero.armsBehind = true; this.hero.gazeUp = 1; this.hero.rate = 0.72; this.hero.fixJ = lieJoints;
    const R = seeded(23); this.field = Array.from({ length: 480 }, () => ({ x: R() * 1800 - 700, y: R() * 1700 - 1100, r: 0.4 + R() * 1.4, p: R() * TAU, h: [44, 200, 260, 330, 0][Math.floor(R() * 5)] }));
    this.city = Array.from({ length: 40 }, (_, i) => { const w = 30 + R() * 40; return { w, h: 40 + R() * 90 }; });
    this.shoot = [];
    // les petites choses du carnet, posées à égale distance sur le contour du cœur (dans l'ordre où on les a vécues)
    const ids = GORDER.filter((id) => id !== 'ciel' && SAVE.gom.some((g) => g.id === id));
    this.pts = ids.map((id, i) => { const u = i / ids.length; const q = HEART.at(u); return { id, x: q.x, y: q.y, u, h: GOM[id].h }; });
    if (this.hub) this.links = Math.max(0, this.pts.length - 1);
    // tip : jusqu'où le trait de lumière s'est déjà dessiné le long du cœur (0 → 1) ; closing : il revient seul à son départ
    this.tip = this.hub ? 1 : 0; this.closing = this.hub; this.beatT = this.hub ? -10 : null;
  }
  /** Pas d'avance rapide tant qu'il reste des étoiles à relier (on peut le faire dès qu'elles paraissent, avant l'aide), ni sur le toit en libre visite. */
  get noFF() { return this.hub || (this.revealT != null && this.links < this.pts.length - 1); }
  async enter() {
    camSet(200, 600, 1.1); audio.loop('wind', true, 0.2); audio.open(0.6); if (!audio.musicOn) audio.startMusic(); audio.setWarm(0.95);
    if (this.hub) { camSet(200, 420, 0.86); this.hero.smileX = 0.3; carnetButton(true); if (this.opts.suite) await this.suiteCard(); else { await sleep(1.2); pulseCarnet(); }
      /* s'il ne fait rien : l'aide montre le carnet (une fois ouvert, elle ne revient plus) */
      await until(() => G.idle > 6 || G.overlay || this.hubSeen); if (!G.overlay && !this.hubSeen) this.hint = this.hubHint(); return; }
    if (!this.opts.replay) await card('Chapitre six', 'Quelque part', 2.4); stamp('la nuit, sur le toit');
    await sleep(0.6); camTo(200, 420, 1, 0.5); this.revealT = G.t;
    /* les premières étoiles sont là : on peut déjà les relier, l'aide arrive avec elles (la phrase passe pendant) */
    if (this.pts.length > 1) { await until(() => this.reveal * this.pts.length >= 2); this.hint = this.hintFor(); }
    await say('Toutes mes petites choses.', { hold: 2 });
    if (this.pts.length > 1) { await until(() => this.links >= this.pts.length - 1); this.hint = null; }
    // la dernière étoile reliée, le trait continue tout seul et revient à la première : un cœur se referme
    await until(() => this.tip >= (this.pts[this.links]?.u ?? 0) - 0.002); await sleep(0.5); this.closing = true; audio.note(audio.snap(14), { kind: 'glass', vel: 0.14 });
    await until(() => this.tip >= 1); this.beatT = G.t; audio.note(audio.snap(9), { kind: 'bell', vel: 0.3 }); audio.note(audio.snap(16), { kind: 'bell', vel: 0.2, delay: 0.28 }); haptic('soft');
    const c0 = HEART.at(0); burst(G.P, c0.x, c0.y, { n: 34, speed: 60, hues: [346, 44, 20], life: 2, k: 4, s: 3.4, grav: -3 }); this.hero.smileX = 0.4; await sleep(2.4);
    // la constellation est complète : la caméra s'envole, on est dans les étoiles
    audio.swell(1, 8); audio.arp([2, 4, 7, 9, 11, 14, 16, 18], { kind: 'bell', vel: 0.2, gap: 0.16 }); haptic('soft');
    camTo(200, 220, 0.64, 0.3); this.flyT = G.t; this.noWatch = true; await until(() => this.fly >= 0.7); this.noWatch = false; /* la gommette éclot pendant la fin de l'envol */
    this.hero.closeT = 0.4; const first = await gather(this, 'ciel', { x: HEART.c.x, y: HEART.c.y + 40 }, { scale: 1.6 });
    if (!first) return;
    camTo(200, 400, 0.8, 0.4); await sleep(1.2);
    // la réponse à la lettre, puis ce qu'il comprend (ce n'est pas une fin : une prise de conscience)
    for (const [line, hold] of [['Coucou moi du passé.', 2.2], ['Je suis pas astronaute.', 2.2], ['J’ai pas de piscine, pas de voiture qui vole.', 2.8], ['Mais aujourd’hui, j’ai croisé un chien.', 2.4], ['Il s’appelait Cookie.', 2.4], ['Et demain, je prends un café avec Nélya.', 2.8], ['Je crois que je suis un peu heureux.', 3.4]]) await say(line, { kind: 'child', hold });
    this.hero.closeT = 0; this.hero.lookX = 0.1; await sleep(1.2);
    for (const [line, hold] of [['Je croyais que le bonheur, c’était les grands rêves.', 3], ['Mais c’est aussi tout ça.', 2.2], ['Les petites choses que je ne regardais plus.', 3]]) await say(line, { hold });
    this.hero.smileX = 0.6; await sleep(0.8); await say('Il faudra que je continue à les remarquer.', { hold: 2.8 });
    // il s'endort là-haut, sous les étoiles ; le lendemain l'attend
    this.dir.finish2(); camTo(210, 600, 1.15, 0.25); this.hero.closeT = 1; this.hero.rate = 0.7; audio.swell(0.5, 4); await sleep(3.4);
    G.fadeColor = '#050a1f'; this.dir.next();
  }
  /** Fin provisoire (après le dernier moment écrit) : on se repose sur le toit, le carnet à portée de main. */
  async suiteCard() { /* le carton d'abord, sur le noir : sinon le toit apparaît une seconde, disparaît sous le carton, puis revient */ await card('à suivre', 'La suite s’écrit encore', 3); pulseCarnet(); }
  hubHint() { let sx = G.W - 38, sy = 38; try { const r = document.querySelector('.carnet-btn')?.getBoundingClientRect(); if (r?.width) { sx = r.left + r.width / 2; sy = r.top + r.height / 2; } } catch { /* rien */ }
    const w = toWorld(sx, sy); return { kind: 'tap', key: 'hub', x: w.x, y: w.y, label: 'Ton carnet garde tes petites choses', explore: true }; }
  hintFor() { const a = this.pts[this.links], b = this.pts[this.links + 1]; if (!a || !b) return null; return { kind: 'drag', x: a.x, y: a.y, x2: b.x, y2: b.y, key: 'toit-' + this.links, label: this.links ? 'Jusqu’à la suivante' : 'Relie les étoiles', ly: 520 }; }
  /** la couleur du trait en u : celle des petites choses qu'il relie, fondue de l'une à l'autre */
  hueAt(u) { const P = this.pts; if (!P.length) return 346; let i = P.length - 1; while (i > 0 && P[i].u > u) i--; const A = P[i], B = P[i + 1] || { u: 1, h: P[0].h };
    const k = clamp((u - A.u) / Math.max(1e-6, B.u - A.u), 0, 1); let d = B.h - A.h; if (d > 180) d -= 360; if (d < -180) d += 360; return (A.h + d * easeInOut(k) + 360) % 360; }
  update(dt) {
    const h = this.hero; h.update(dt);
    if (this.revealT != null) this.reveal = clamp((G.t - this.revealT) / 4, 0, 1); if (this.flyT != null) this.fly = easeInOut(clamp((G.t - this.flyT) / 6, 0, 1));
    if (this.hub && G.overlay) { this.hubSeen = true; this.hint = null; }
    if (Math.random() < dt * (this.done ? 0.5 : 0.15)) this.shoot.push({ x: rand(-200, 600), y: rand(-600, 200), t: G.t, a: rand(0.3, 0.7) });
    this.shoot = this.shoot.filter((s) => G.t - s.t < 1.1);
    // le trait de lumière avance comme une plume, sans sauter : il rattrape l'étoile qu'on vient de relier
    const goal = this.closing ? 1 : this.pts[this.links]?.u ?? 0; if (this.tip < goal) { this.tip = Math.min(goal, this.tip + dt * (0.11 + (goal - this.tip) * 1.6));
      if (Math.random() < dt * 22) { const q = HEART.at(this.tip); G.P.add(q.x, q.y, rand(-8, 8), rand(-8, 4), { h: this.hueAt(this.tip), life: rand(0.8, 1.6), k: 4, s: rand(1.4, 2.6), drag: 0.9, grav: -2, tur: 4, a: 0.8 }); } }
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
    // la ville en dessous : toits, cheminées, fenêtres allumées (world.js)
    drawCityNight(ctx, v);
    // le toit : zinc, cheminée, antenne, un plaid, des guirlandes
    fill(ctx, `M${N(v.x0 - 30)} 640 L${N(v.x1 + 30)} 640 L${N(v.x1 + 30)} ${N(v.y1)} L${N(v.x0 - 30)} ${N(v.y1)} Z`, '#24224e', 1, 702, 0.5);
    let z = ''; for (let zx = -200; zx < 700; zx += 34) z += `M${zx} 640 L${zx - 30} ${N(v.y1)} `; stroke(ctx, z, { w: 0.8, a: 0.25, double: false }); stroke(ctx, `M${N(v.x0 - 30)} 640 L${N(v.x1 + 30)} 640`, { w: 1.6, seed: 703 });
    obj(ctx, 'M320 640 L320 560 L356 560 L356 640 Z M314 552 L362 552 L362 562 L314 562 Z', { w: 1.4, seed: 704, fill: '#2e2550', wash: 'peche', wa: 0.25 });
    stroke(ctx, 'M60 640 L60 520 M44 540 L76 540 M48 556 L72 556', { w: 1.3, seed: 705 });
    let gl = 'M-60 520 Q100 560 260 524 Q340 508 420 530'; stroke(ctx, gl, { w: 0.8, a: 0.5, double: false });
    obj(ctx, 'M96 690 Q90 664 120 660 L320 662 Q342 668 336 692 Q220 702 96 690 Z', { w: 1.3, seed: 706, wash: 'rose', wa: 0.4 });
    // le coussin où il a calé sa tête (il s'enfonce un peu sous la joue au rythme du souffle)
    const cb = Math.sin(this.hero.ph) * 0.6;
    obj(ctx, `M70 688 Q62 668 84 662 Q118 ${N(652 + cb)} 156 660 Q176 666 170 686 Q166 700 120 700 Q76 702 70 688 Z`, { w: 1.3, seed: 707, fill: '#3a2f63', wash: 'ciel', wa: 0.3 });
    stroke(ctx, 'M84 668 Q80 676 86 684 M156 667 Q162 676 158 686', { w: 0.8, a: 0.4, double: false });
    plant(ctx, 380, 640, 0.8, Math.sin(G.t * 0.7) * 0.03);
    this.hero.draw(ctx);
  }
  light(ctx) {
    cityNightLight(ctx, view());
    const v = view(); const f = this.fly;
    // voie lactée
    for (let i = 0; i < 9; i++) { const u = i / 8; glow(ctx, lerp(-260, 640, u), lerp(80, -520, u) + Math.sin(i * 1.7) * 30, 160 + (i % 3) * 30, [260, 220, 300][i % 3], 0.06 + f * 0.08); }
    if (f > 0) for (const s of this.field) if (s.r > 1.5) glow(ctx, s.x, s.y, 8 * s.r, s.h, 0.25 * f);
    for (const s of this.shoot) { const u = (G.t - s.t) / 1.1; const x = s.x + u * 260, y = s.y + u * 260 * s.a; ctx.globalAlpha = Math.sin(u * Math.PI) * 0.8; ctx.strokeStyle = hsl(44, 90); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 50, y - 50 * s.a); ctx.stroke(); glow(ctx, x, y, 10, 44, 0.5 * Math.sin(u * Math.PI)); } ctx.globalAlpha = 1;
    // les fenêtres de la ville et la guirlande
    for (let gx = -60; gx < 420; gx += 40) { const u = (gx + 60) / 480; const gy = 520 + Math.sin(u * Math.PI) * 18 - u * 6; glow(ctx, gx, gy + 6, 12, [44, 346, 200, 92][((gx / 40) | 0) & 3], 0.5 + 0.2 * Math.sin(G.t * 2 + gx)); }
    // les étoiles du carnet, et les fils qu'on a tirés entre elles
    const P = this.pts; const k = this.reveal;
    // le cœur : une fois refermé, il s'emplit d'une lueur rose très douce qui bat lentement
    const open = this.beatT == null ? 0 : clamp((G.t - this.beatT) / 2.2, 0, 1); const beat = this.beatT == null ? 0 : lubdub(G.t - this.beatT) * (0.35 + 0.65 * Math.max(0, 1 - (G.t - this.beatT) / 9));
    if (open > 0) { const c = HEART.c; ctx.save(); HEART.path(ctx); const g = ctx.createRadialGradient(c.x, c.y - 10, 10, c.x, c.y, 150); g.addColorStop(0, hsl(346, 82, 1)); g.addColorStop(0.7, hsl(20, 76, 0.6)); g.addColorStop(1, hsl(278, 70, 0)); ctx.fillStyle = g; ctx.globalAlpha = (0.1 + beat * 0.08) * easeOut(open); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
      glow(ctx, c.x, c.y, 150 + beat * 20, 346, (0.07 + beat * 0.07) * open); }
    // le trait de lumière, qui suit le contour du cœur jusqu'où on l'a mené (sa pointe brille comme une plume qui écrit)
    const T = this.tip; if (T > 0.003) { const pts = []; const n = Math.max(4, Math.ceil(T * 180)); for (let j = 0; j <= n; j++) { const u = (T * j) / n; const q = HEART.at(u); const w = Math.sin(G.t * 0.9 + u * 23) * 1.3 + Math.sin(G.t * 0.5 + u * 9) * 0.8; pts.push({ x: q.x + q.nx * w, y: q.y + q.ny * w, f: 1, hh: this.hueAt(u) }); }
      ribbon(ctx, pts, { width: 1 + f * 0.5 + beat * 0.7, alpha: 0.85, strands: 2, t: G.t, hueOf: (fr) => pts[Math.min(pts.length - 1, (fr * pts.length) | 0)].hh });
      if (T < 1) { const q = HEART.at(T); glow(ctx, q.x, q.y, 22, this.hueAt(T), 0.55); glow(ctx, q.x, q.y, 5, 44, 0.95); } }
    if (this.drag && this.links < P.length - 1) { const A = P[this.links]; ctx.globalAlpha = 0.6; ctx.strokeStyle = hsl(A.h, 85); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(this.drag.x, this.drag.y); ctx.stroke(); ctx.globalAlpha = 1; glow(ctx, this.drag.x, this.drag.y, 16, A.h, 0.4); }
    if (!this.drag && !this.hub && this.hint && (G.nudge || 0) > 0.01 && this.links < P.length - 1) { const A = P[this.links], B = P[this.links + 1]; const u = (G.t * 0.35) % 1; const e = easeInOut(u); // une poussière d'étoile file vers la suivante
      const q = HEART.at(lerp(A.u, B.u, e)); glow(ctx, q.x, q.y, 9, A.h, G.nudge * 0.7 * Math.sin(u * Math.PI)); } // (elle suit déjà la courbe du cœur)
    P.forEach((s, i) => { const a = clamp(k * P.length - i, 0, 1); if (a <= 0) return; const on = i <= this.links; const tw = 0.85 + 0.15 * Math.sin(G.t * 2 + i * 1.7); const nxt = i === this.links + 1 && !this.hub ? 0.5 + 0.5 * Math.sin(G.t * 4) : 0;
      glow(ctx, s.x, s.y, (on ? 46 : 30) * tw + nxt * 14, s.h, (on ? 0.4 : 0.22) * a); glow(ctx, s.x, s.y, 11 * tw, s.h, 0.95 * a);
      ctx.globalAlpha = a * 0.9; ctx.strokeStyle = hsl(s.h, 90); ctx.lineWidth = 1; const r = 10 * tw; ctx.beginPath(); ctx.moveTo(s.x - r, s.y); ctx.lineTo(s.x + r, s.y); ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x, s.y + r); ctx.stroke(); ctx.globalAlpha = 1; });
    if (SAVE.gom.some((g) => g.id === 'ciel')) { const c = HEART.c; glow(ctx, c.x, c.y, 70, 228, 0.35); glow(ctx, c.x, c.y, 16, 44, 0.9); }
    const c = this.hero.chest(); chestLight(ctx, c.x, c.y, 0.7, G.t, [44, 228], Math.sin(this.hero.ph)); glow(ctx, 210, 680, 140, 228, 0.06 + f * 0.06);
  }
}
