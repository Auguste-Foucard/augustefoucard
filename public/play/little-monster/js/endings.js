// Les cinq fins, mises en scène : textes qui apparaissent, lumière, et une fragmentation de la
// créature en éclats (échantillonnée à partir de son vrai dessin) qui se recomposent ou s'envolent.
import { TAU, clamp, lerp, rand, easeInOut, easeOut, rgb, hex, fill } from './util.js';
import { ENDINGS } from './ui.js';
import { ICON } from './icons.js';

export class Cinematic {
  constructor(G) { this.G = G; this.on = false; this.shards = []; this.t = 0; this.steps = []; this.lines = null; }

  /** Découpe la créature en éclats colorés (un par petite zone opaque de son dessin). */
  shatter(step) {
    const { cre, s, game } = this.G; const R = cre.R; const pad = R * 2.6; const w = Math.ceil(pad * 2), hgt = Math.ceil(pad * 2.2);
    const c = document.createElement('canvas'); c.width = w; c.height = hgt; const g = c.getContext('2d');
    const ox = cre.x, oy = cre.y; cre.x = w / 2; cre.y = hgt - R * 0.6; const o = { lp: game.lp, hue: s.hue, features: s.features, worn: s.worn }; cre.drawOne(g, o, cre.palette(o.lp, o.hue));
    cre.x = ox; cre.y = oy;
    const data = g.getImageData(0, 0, w, hgt).data; step = step || Math.max(4, Math.round(R / 9)); const out = [];
    for (let y = 0; y < hgt; y += step) for (let x = 0; x < w; x += step) { const i = (y * w + x) * 4; if (data[i + 3] > 140) out.push({ x: ox - w / 2 + x, y: oy - (hgt - R * 0.6) + y, c: [data[i], data[i + 1], data[i + 2]], s: step * rand(0.7, 1.25), rot: rand(TAU), vr: rand(-3, 3), vx: 0, vy: 0, a: 1 }); }
    for (const p of out) { p.x0 = p.x; p.y0 = p.y; }
    this.shards = out; cre.alpha = 0; return out;
  }

  start(kind) {
    const G = this.G; this.kind = kind; this.on = true; this.t = 0; this.shards = []; this.fade = 0; this.light = 0; this.dark = 0; this.zoom = 1; this.eye = 0; this.window = 0;
    document.body.classList.add('cine'); G.ui.closeSheet(); G.ui.dim(false); G.audio.duck(0, 1.2); G.game.endPlay();
    this.box = document.createElement('div'); this.box.className = 'cine-box'; document.body.appendChild(this.box);
    this.lineEl = document.createElement('p'); this.lineEl.className = 'cine-line'; this.box.appendChild(this.lineEl);
    G.meta.endings[kind] = true; G.meta.runs = (G.meta.runs || 0) + 1; G.saveMeta(); G.s.ending = kind; G.save(true);
    this.script = SCRIPTS[kind](G, this); this.si = 0; this.next = 0;
  }
  say(text, dur = 3.2) { const el = this.lineEl; el.classList.remove('on'); setTimeout(() => { el.textContent = fill(text, { name: this.G.s.name }); el.classList.add('on'); }, 350); this.lineDur = dur; }

  update(dt) {
    if (!this.on) return; this.t += dt; const G = this.G;
    while (this.si < this.script.length && this.t >= this.script[this.si][0]) { const f = this.script[this.si++][1]; try { f(); } catch (e) { console.error(e); } }
    this.tick?.(dt, this.t);
    for (const p of this.shards) { p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  }
  drawOver(g, W, H) {
    if (!this.on) return; const t = this.t;
    if (this.dark > 0) { g.fillStyle = `rgba(6,2,12,${this.dark})`; g.fillRect(0, 0, W, H); }
    if (this.light > 0) { const gr = g.createRadialGradient(W / 2, H * 0.35, 0, W / 2, H * 0.35, Math.max(W, H)); gr.addColorStop(0, `rgba(255,248,225,${this.light})`); gr.addColorStop(1, `rgba(255,225,200,${this.light * 0.6})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    for (const p of this.shards) { if (p.a <= 0.01) continue; g.save(); g.globalAlpha = p.a; g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = rgb(p.c); g.beginPath(); g.moveTo(0, -p.s * 0.6); g.lineTo(p.s * 0.55, p.s * 0.35); g.lineTo(-p.s * 0.5, p.s * 0.45); g.closePath(); g.fill();
      if (p.glow) { g.globalCompositeOperation = 'lighter'; g.fillStyle = rgb(p.glow, 0.5 * p.a); g.beginPath(); g.arc(0, 0, p.s, 0, TAU); g.fill(); } g.restore(); }
    this.drawExtra?.(g, W, H, t);
    if (this.fade > 0) { g.fillStyle = `rgba(0,0,0,${this.fade})`; g.fillRect(0, 0, W, H); }
  }
  end() {
    const G = this.G; const k = this.kind; const meta = G.meta; const n = Object.keys(meta.endings).length;
    const card = document.createElement('div'); card.className = 'end-card';
    card.innerHTML = `<div class="cicon">${ICON[ENDINGS[k].icon]}</div><small>Fin ${n} / 5 découverte${n > 1 ? 's' : ''}</small><h1>${ENDINGS[k].name}</h1><p>${ENDTEXT[k](G.s)}</p>
      <ul><li><b>${G.s.day}</b><span>jours</span></li><li><b>${G.s.mem.pets}</b><span>caresses</span></li><li><b>${Object.values(G.s.mem.powers).reduce((a, b) => a + b, 0)}</b><span>pouvoirs</span></li><li><b>${G.s.souvenirs.length}/7</b><span>souvenirs</span></li></ul>
      <button class="btn big">${ICON.refresh}<span>Adopter une nouvelle créature</span></button>`;
    this.box.appendChild(card); requestAnimationFrame(() => card.classList.add('on'));
    card.querySelector('button').onclick = () => G.restart();
  }
}

const ENDTEXT = {
  innocence: (s) => `${s.name} n'a jamais connu l'ombre. Il est parti grandir ailleurs, avec ce que tu lui as donné : vingt jours de douceur.`,
  corruption: (s) => `Tu voulais voir ce qui allait se passer. ${s.name} aussi a fini par voir. Et maintenant, il sait exactement qui tu es.`,
  abandon: (s) => `Personne n'est venu. ${s.name} a attendu, puis il a refermé la boîte sur lui, tout doucement.`,
  redemption: (s) => `L'ombre a été profonde. Mais tu es revenu, encore et encore, jusqu'à ce que ${s.name} se souvienne de qui il était.`,
  secret: () => 'Une petite boîte tiède t\'attend devant la porte. Dedans, quelque chose respire. C\'est toi.',
};

// Chaque script : [instant (s), action]. `cin.tick` anime en continu.
const SCRIPTS = {
  corruption: (G, c) => { const { cre, room, audio, fx } = G; const cx = room.W / 2, cy = room.H * 0.45; return [
    [0.2, () => { G.brain.force('stare', 40, cx); c.say('Vingt jours.'); audio.play('rise', { dur: 4.5 }); }],
    [3.6, () => { c.say('« Merci de m\'avoir appris. »'); c.tick = (dt, t) => { fx.shake(2 + (t - 3.6) * 2); cre.glow = 0.6; cre.glowC = [255, 40, 140]; }; }],
    [6.6, () => { c.tick = null; audio.play('shatter'); fx.flash([255, 60, 160], 0.9); fx.shake(24); const sh = c.shatter(); for (const p of sh) { const a = Math.atan2(p.y - cre.y + cre.H * 0.5, p.x - cre.x); const sp = rand(200, 620); p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp; p.glow = [255, 60, 160]; } c.dark = 0; }],
    [7.2, () => { c.tick = (dt, t) => { c.dark = Math.min(0.92, c.dark + dt * 0.4); for (const [i, p] of c.shards.entries()) { const k = i / c.shards.length; const ang = k * TAU * 3 + t * 0.6; const rr = Math.min(room.W, room.H) * (0.15 + k * 0.28); const tx = cx + Math.cos(ang) * rr, ty = cy + Math.sin(ang) * rr * 0.8; p.vx += (tx - p.x) * dt * 2 - p.vx * dt * 1.2; p.vy += (ty - p.y) * dt * 2 - p.vy * dt * 1.2; } }; }],
    [10.5, () => { audio.play('eclipse'); c.say('« Maintenant, je sais ce que tu es. »', 4); c.tick = (dt, t) => { c.eye = Math.min(1, c.eye + dt * 0.5); const n = c.shards.length; for (const [i, p] of c.shards.entries()) { const k = i / n; const ang = k * TAU; const ring = k < 0.6; const ew = Math.min(room.W * 0.42, room.H * 0.5), eh = ew * 0.42; const tx = ring ? cx + Math.cos(ang / 0.6) * ew : cx + Math.cos(ang * 7) * eh * 0.55 * ((k - 0.6) / 0.4 + 0.2); const ty = ring ? cy + Math.sin(ang / 0.6) * eh * (Math.abs(Math.cos(ang / 0.6)) < 0.99 ? 1 : 1) : cy + Math.sin(ang * 7) * eh * 0.55 * ((k - 0.6) / 0.4 + 0.2); p.vx += (tx - p.x) * dt * 4 - p.vx * dt * 3; p.vy += (ty - p.y) * dt * 4 - p.vy * dt * 3; } }; }],
    [15, () => { c.say('« À mon tour de m\'occuper de toi. »', 4); }],
    [18.5, () => { G.game.glitch(1.5); audio.play('glitch'); }],
    [19.6, () => { c.tick = (dt) => { c.fade = Math.min(1, c.fade + dt * 1.2); }; c.lineEl.classList.remove('on'); }],
    [21, () => c.end()],
  ]; },
  innocence: (G, c) => { const { cre, room, audio, fx } = G; return [
    [0.2, () => { G.brain.force('idle', 40, room.win.x + room.win.w / 2); audio.duck(0.8, 2); c.say('Vingt jours. La lumière est dorée.'); c.tick = (dt) => { c.light = Math.min(0.25, c.light + dt * 0.05); }; }],
    [3.4, () => { c.say('{name} a grandi. Un peu. Assez.'); cre.jump(0.8); fx.burst('heart', cre.x, cre.y - cre.H, 10, { color: [255, 150, 180], speed: 140, up: -60, life: 1.6 }); audio.play('reassure'); }],
    [6.6, () => { c.say('Un matin, la fenêtre était ouverte.'); audio.play('unlock'); c.tick = (dt, t) => { c.light = Math.min(0.7, c.light + dt * 0.08); cre.scale = Math.min(1.18, cre.scale + dt * 0.03); cre.glow = 0.8; cre.glowC = [255, 236, 180]; if (Math.random() < dt * 14) fx.burst('sparkle', cre.x + rand(-cre.R, cre.R), cre.y - rand(cre.H), 1, { color: [255, 240, 200], speed: 30, up: -40, life: 1.4 }); }; }],
    [9.8, () => { c.say('Il s\'est retourné une dernière fois, et il t\'a fait coucou.'); cre.wave = 1; cre.armT = 1; audio.voice('happy', 4); }],
    [13, () => { c.tick = (dt) => { c.light = Math.min(0.95, c.light + dt * 0.12); cre.jy += dt * 60; cre.y -= dt * 40; cre.alpha = Math.max(0, cre.alpha - dt * 0.25); if (Math.random() < dt * 30) fx.burst('sparkle', cre.x + rand(-cre.R, cre.R), cre.y - rand(cre.H), 1, { color: [255, 250, 220], speed: 60, life: 1.6 }); }; audio.play('purify'); }],
    [16, () => c.say('Sur le mur, il a laissé son dessin : vous deux, sous un grand soleil jaune.', 4.5)],
    [21, () => { c.lineEl.classList.remove('on'); c.end(); }],
  ]; },
  abandon: (G, c) => { const { cre, room, audio, fx } = G; return [
    [0.2, () => { audio.setLevel(3.4); c.say('Personne n\'est venu.'); G.brain.force('wander', 40, room.minX); c.tick = (dt) => { c.dark = Math.min(0.45, c.dark + dt * 0.05); }; }],
    [4, () => { c.say('{name} a attendu longtemps, devant la porte.'); G.brain.express({ tears: 1, smile: -0.8, brow: -0.9, droop: 1 }, 30); }],
    [7.6, () => { c.say('Il a rangé ses jouets. Il a éteint la guirlande.'); }],
    [11, () => { c.say('Puis il est retourné dans sa boîte, et il a refermé le couvercle.'); c.tick = (dt) => { c.dark = Math.min(0.85, c.dark + dt * 0.08); cre.alpha = Math.max(0, cre.alpha - dt * 0.18); cre.scale = Math.max(0.6, cre.scale - dt * 0.04); }; }],
    [15.5, () => { audio.play('forget'); c.say('Sur le sol, un petit mot : « Je t\'ai attendu. »', 4.5); }],
    [20.5, () => { c.lineEl.classList.remove('on'); c.tick = (dt) => { c.fade = Math.min(0.6, c.fade + dt * 0.4); }; c.end(); }],
  ]; },
  redemption: (G, c) => { const { cre, room, audio, fx, s } = G; return [
    [0.2, () => { G.brain.force('idle', 40, room.L + room.SW / 2); c.say('L\'ombre a été profonde.'); }],
    [3.4, () => { c.say('Mais tu es revenu. Encore. Et encore.'); audio.play('reassure'); c.tick = (dt) => { cre.glow = Math.min(1.5, cre.glow + dt * 0.5); cre.glowC = [255, 230, 170]; fx.shake(1.5); }; }],
    [7, () => { audio.play('shatter'); fx.flash([255, 240, 210], 1); const sh = c.shatter(Math.max(5, Math.round(cre.R / 7))); s.features = []; s.hue = 0; s.stats.corruption = 0; G.game.lastLevel = 1; cre.alpha = 0;
      for (const p of sh) { const a = Math.atan2(p.y - cre.y + cre.H * 0.5, p.x - cre.x); const sp = rand(120, 420); p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp - 80; p.c = [40 + rand(30), 20, 60 + rand(40)]; }
      c.tick = (dt) => { for (const p of c.shards) { p.a = Math.max(0, p.a - dt * 0.45); p.vy += 40 * dt; if (Math.random() < dt * 2) { p.c = [255, 236, 180]; p.glow = [255, 230, 160]; } } cre.alpha = Math.min(1, cre.alpha + dt * 0.6); c.light = Math.max(0, Math.sin(Math.min(c.t - 7, 3) / 3 * Math.PI) * 0.4); };
      audio.setLevel(0); G.ui.render(); }],
    [10.5, () => { cre.jump(1); cre.kick(-8); G.brain.express({ happyEyes: 1, smile: 1.1, blush: 1, mouth: 0.6, arm: 1 }, 30); c.say('« Tu es revenu. Le vrai toi. »', 4); audio.voice('happy', 5); for (let i = 0; i < 8; i++) setTimeout(() => fx.float('heart', cre.x + rand(-60, 60), cre.y - cre.H, { color: [255, 150, 180] }), i * 180); }],
    [15, () => c.say('Sous l\'ombre, {name} avait gardé une petite place. Pour toi.', 4)],
    [20, () => { c.lineEl.classList.remove('on'); c.end(); }],
  ]; },
  secret: (G, c) => { const { cre, room, audio, fx } = G; const m = room.mirror; return [
    [0.2, () => { c.say('Dans le miroir, il n\'y avait pas {name}.'); audio.play('souvenir'); G.brain.force('idle', 40, room.L + room.SW / 2); }],
    [3.6, () => { c.say('Il y avait toi.'); c.tick = (dt) => { c.zoom = Math.min(1, c.zoom + dt * 0.25); c.dark = Math.min(0.7, c.dark + dt * 0.2); }; c.zoom = 0; }],
    [6.6, () => { c.say('Petit. Rond. Avec de très grands yeux.'); }],
    [9.8, () => { c.say('Tout au fond d\'une boîte tiède.'); audio.play('rise', { dur: 3 }); }],
    [13, () => { c.say('« Bienvenue. Je vais bien m\'occuper de toi. »', 4.5); c.eye = 0; c.tick = (dt) => { c.eye = Math.min(1, c.eye + dt * 0.35); }; audio.voice('neutral', 5); }],
    [18.5, () => { c.say('Jour 1.'); c.tick = (dt) => { c.fade = Math.min(1, c.fade + dt * 0.5); }; }],
    [21.5, () => { c.lineEl.classList.remove('on'); c.end(); }],
  ]; },
};

// Dessins spécifiques : œil géant (corruption) et vue dans le miroir (fin secrète).
const extra = Cinematic.prototype;
const baseDraw = extra.drawOver;
extra.drawOver = function (g, W, H) {
  baseDraw.call(this, g, W, H);
  if (!this.on) return;
  if (this.kind === 'corruption' && this.eye > 0) { const cx = W / 2, cy = H * 0.45, ew = Math.min(W * 0.42, H * 0.5), eh = ew * 0.42 * this.eye; const blink = this.t > 14 && this.t < 14.3 ? 0.1 : 1;
    g.save(); g.globalCompositeOperation = 'lighter'; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, ew); gr.addColorStop(0, `rgba(255,40,140,${0.35 * this.eye})`); gr.addColorStop(1, 'rgba(255,40,140,0)'); g.fillStyle = gr; g.fillRect(cx - ew, cy - ew, ew * 2, ew * 2); g.restore();
    g.fillStyle = `rgba(255,60,150,${this.eye * 0.9})`; g.beginPath(); g.ellipse(cx + Math.sin(this.t * 0.7) * ew * 0.05, cy, eh * 0.9, eh * 0.9 * blink, 0, 0, TAU); g.fill();
    g.fillStyle = '#05010a'; g.beginPath(); g.ellipse(cx + Math.sin(this.t * 0.7) * ew * 0.05, cy, eh * 0.16, eh * 0.75 * blink, 0, 0, TAU); g.fill(); }
  if (this.kind === 'secret' && this.zoom < 1.01 && this.t > 3.6) {
    const k = easeInOut(this.zoom); const room = this.G.room; const m = room.mirror; const rx = lerp(m.s * 0.4, W * 0.48, k), ry = lerp(m.s * 0.56, H * 0.45, k); const cx = lerp(m.x, W / 2, k), cy = lerp(m.y, H * 0.45, k);
    g.save(); g.fillStyle = '#c9a06b'; g.beginPath(); g.ellipse(cx, cy, rx * 1.08, ry * 1.06, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.clip();
    const gr = g.createLinearGradient(0, cy - ry, 0, cy + ry); gr.addColorStop(0, '#2a2140'); gr.addColorStop(1, '#5a4468'); g.fillStyle = gr; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    // la boîte, et toi dedans
    const bw = rx * 0.7, bh = ry * 0.35, by = cy + ry * 0.25; g.fillStyle = '#c99a72'; g.fillRect(cx - bw / 2, by - bh / 2, bw, bh); g.fillStyle = '#a87a56'; g.fillRect(cx - bw / 2, by - bh / 2, bw, bh * 0.15);
    const R = bw * 0.26; const yy = by - bh * 0.42; g.fillStyle = '#ffd6c2'; g.beginPath(); g.ellipse(cx, yy, R * 1.05, R * 0.95, 0, Math.PI, 0); g.lineTo(cx + R * 1.05, yy + R * 0.4); g.lineTo(cx - R * 1.05, yy + R * 0.4); g.fill();
    for (const s of [-1, 1]) { g.fillStyle = '#fffafc'; g.beginPath(); g.ellipse(cx + s * R * 0.42, yy - R * 0.25, R * 0.28, R * 0.34, 0, 0, TAU); g.fill(); g.fillStyle = '#3a2a5a'; g.beginPath(); g.arc(cx + s * R * 0.42, yy - R * 0.18, R * 0.22, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx + s * R * 0.36, yy - R * 0.3, R * 0.07, 0, TAU); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(cx - rx, cy - ry * 0.4); g.lineTo(cx - rx * 0.4, cy - ry); g.lineTo(cx - rx * 0.2, cy - ry); g.lineTo(cx - rx, cy - ry * 0.1); g.fill();
    // ses yeux à lui, immenses, penchés au-dessus de la boîte
    if (this.eye > 0) { const e = easeOut(this.eye); const s2 = this.G.cre; const pal = s2.pal || { iris: [106, 88, 216] };
      for (const sd of [-1, 1]) { const ex = cx + sd * rx * 0.32, ey = cy - ry * 0.55 + (1 - e) * -ry * 0.5; g.fillStyle = '#fffafc'; g.beginPath(); g.ellipse(ex, ey, rx * 0.24, ry * 0.28 * e, 0, 0, TAU); g.fill(); g.fillStyle = rgb(pal.iris); g.beginPath(); g.arc(ex, ey + ry * 0.05, rx * 0.17 * e, 0, TAU); g.fill(); g.fillStyle = '#0c0614'; g.beginPath(); g.arc(ex, ey + ry * 0.07, rx * 0.09 * e, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - rx * 0.06, ey - ry * 0.05, rx * 0.05 * e, 0, TAU); g.fill(); } }
    g.restore();
  }
};
