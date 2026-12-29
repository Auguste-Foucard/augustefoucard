// Rendu du terrain sur canvas. Lit l'état du moteur, ne le modifie jamais.
import { DICE } from '../data/dice.js';
import { ENEMIES } from '../data/enemies.js';
import { GIFTS, GIFT } from '../data/events.js';
import { FIELD, MAPS } from '../data/maps.js';
import { CHARACTERS, TRAITS } from '../data/characters.js';
import { dieSprite, drawFace, drawPip, drawSymbol, PAD } from './dice.js';
import { drawEnemy } from './enemies.js';
import { Fx } from './fx.js';

const TAU = Math.PI * 2;
export const DIE = 40;
const sizeOf = (d) => 0.93 + d.level * 0.03; // on grandit en montant de niveau
const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
const PRISM = ['#F58E9C', '#F2B062', '#7CC890', '#7FB2F2', '#B592EC'];
const elastic = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * 13));

export class Renderer {
  constructor(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d');
    this.fx = new Fx();
    this.pop = new Map();   // identifiant de dé → { t, kind }
    this.kick = new Map();  // recul au tir
    this.joy = new Map();   // humeur passagère d'un dé → fin
    this.pip = { mood: 'sleep', until: 0 };
    this.chat = 3;
    this.ui = { selected: null, dragging: null, hover: -1 };
    this.t = 0;
  }
  setGame(game) { this.game = game; this.fx.clear(); this.pop.clear(); this.kick.clear(); this.joy.clear(); this.pip = { mood: 'sleep', until: 0 }; this.bgKey = ''; }

  resize(insetTop, insetBottom) {
    const w = this.cv.clientWidth, h = this.cv.clientHeight;
    if (!w || !h) return;
    this.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.w = w; this.h = h;
    const pw = Math.round(w * this.dpr), ph = Math.round(h * this.dpr);
    if (this.cv.width !== pw || this.cv.height !== ph) { this.cv.width = pw; this.cv.height = ph; }
    const F = this.field = MAPS[this.game.mapId].field || FIELD;
    const free = h - insetTop - insetBottom;
    this.s = Math.min(w / F.w, free / F.h);
    this.ox = (w - F.w * this.s) / 2;
    this.oy = insetTop + (free - F.h * this.s) / 2;
    this.bgKey = '';
  }
  toField(cx, cy) { const b = this.cv.getBoundingClientRect(); return { x: (cx - b.left - this.ox) / this.s, y: (cy - b.top - this.oy) / this.s }; }
  toScreen(x, y) { return { x: this.ox + x * this.s, y: this.oy + y * this.s }; }
  slotAt(p, reach = 31) {
    let best = -1, bd = reach * reach;
    this.game.slots.forEach((s, i) => { const d = (s.x - p.x) ** 2 + (s.y - p.y) ** 2; if (d < bd) { bd = d; best = i; } });
    return best;
  }

  // Terrain fixe, dessiné une fois par taille d'écran ou ouverture d'emplacement.
  background() {
    const g = this.game, key = `${this.w}x${this.h}|${g.mapId}|${g.mirror}|${g.slots.length}`;
    if (key === this.bgKey) return;
    this.bgKey = key;
    const cv = (this.bg ||= document.createElement('canvas'));
    cv.width = this.cv.width; cv.height = this.cv.height;
    const c = cv.getContext('2d'), k = this.dpr;
    c.fillStyle = '#F7F4EE'; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(this.s * k, 0, 0, this.s * k, this.ox * k, this.oy * k);
    const line = (w, col, dy = 0) => {
      c.beginPath(); g.path.dense.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](this.edge(x), this.edgeY(y) + dy));
      c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
    };
    line(36, '#FFFFFF', 1.5); line(33, '#DDD7CA'); line(31, '#E9E4D9', 1.4);
    // Sortie.
    const end = g.path.at(g.path.length);
    this.exit = MAPS[g.mapId].hidden ? null : { x: Math.max(16, Math.min(this.field.w - 20, end.x)), y: Math.min(this.field.h - 22, end.y) };
    for (const s of g.slots) {
      c.fillStyle = '#fff'; c.beginPath(); c.roundRect(s.x - 20.5, s.y - 19, 41, 41, 12); c.fill();
      c.fillStyle = '#EAE4D8'; c.beginPath(); c.roundRect(s.x - 20.5, s.y - 20.5, 41, 41, 12); c.fill();
    }
  }
  // Prolonge le chemin jusqu'au bord réel de l'écran sur les écrans larges.
  edge(x) { return x < -20 ? -this.ox / this.s - 30 : x > this.field.w + 20 ? this.field.w + this.ox / this.s + 30 : x; }

  edgeY(y) { return y < -20 ? -this.oy / this.s - 30 : y; }
  say(d, text, life = 1.5) {
    if (this.fx.list.filter((p) => p.k === 'bubble').length > 1) return;
    const p = this.game.slots[d.slot];
    this.c.save(); this.c.font = `700 12px ${FONT}`; const w = this.c.measureText(text).width + 16; this.c.restore();
    this.fx.add({ k: 'bubble', x: Math.max(w / 2 + 3, Math.min(this.field.w - w / 2 - 3, p.x)), y: Math.max(14, p.y), text, w, font: FONT, life });
  }
  quote(d) { const l = CHARACTERS[d.family].lines; this.say(d, l[Math.floor(Math.random() * l.length)], 1.3); }

  onEvent(ev) {
    const g = this.game, fx = this.fx, at = (i) => g.slots[i];
    switch (ev.type) {
      case 'place': { const p = at(ev.slot); this.pop.set(ev.die.id, { t: 0, d: 0.55 }); fx.ring(p.x, p.y, DICE[ev.die.family].light, 14, 34, 0.4); this.joy.set(ev.die.id, this.t + 1); if (g.auto) this.say(ev.die, ev.die.trait ? `${ev.die.name}, ${TRAITS[ev.die.trait].name}` : `${ev.die.name} !`, 1.7); break; }
      case 'move': this.pop.set(ev.die.id, { t: 0.1, d: 0.45 }); break;
      case 'merge': {
        const p = at(ev.die.slot), col = DICE[ev.die.family].light;
        this.pop.set(ev.die.id, { t: 0, d: 0.7, big: true });
        fx.add({ k: 'glow', x: p.x, y: p.y, r: 58, color: col, life: 0.5, below: true });
        fx.ring(p.x, p.y, DICE[ev.die.family].color, 16, 56, 0.55, 4); fx.ring(p.x, p.y, '#fff', 10, 40, 0.4, 5);
        fx.burst(p.x, p.y, DICE[ev.die.family].color, 8 + ev.die.level * 2, 130, 3.4, 0.6);
        if (ev.gain) this.gain(p, ev.gain);
        this.joy.set(ev.die.id, this.t + 1.3);
        if (ev.crit) { fx.ring(p.x, p.y, '#FFD23F', 20, 80, 0.7, 6); this.say(ev.die, 'Fusion critique !'); } else if (Math.random() < 0.6) this.quote(ev.die);
        break;
      }
      case 'recycle': { const p = at(ev.slot); fx.burst(p.x, p.y, DICE[ev.family].light, 10, 80, 3); this.gain(p, ev.gain); break; }
      case 'upgrade': for (const d of g.dice) if (d.family === ev.family) { const p = at(d.slot); this.pop.set(d.id, { t: 0.05, d: 0.5 }); fx.ring(p.x, p.y, DICE[ev.family].color, 20, 32, 0.45); } break;
      case 'energy': { const p = at(ev.slot); this.gain(p, ev.gain); fx.ring(p.x, p.y, '#E3B766', 16, 28, 0.4); break; }
      case 'fire': this.kick.set(ev.die.id, { t: 0, a: ev.angle }); break;
      case 'hit': fx.burst(ev.x, ev.y, DICE[ev.family].light, ev.heavy ? 6 : 2, ev.heavy ? 90 : 55, ev.heavy ? 3 : 2, 0.28); if (ev.heavy) fx.ring(ev.x, ev.y, DICE.impact.color, 4, 17, 0.25); break;
      case 'blast': fx.add({ k: 'blast', x: ev.x, y: ev.y, r: ev.radius, life: 0.42, below: true }); fx.burst(ev.x, ev.y, '#F2934A', 5, 110, 2.6); break;
      case 'lightning': fx.bolt(ev.pts); break;
      case 'well': fx.ring(ev.x, ev.y, '#3B3E4E', 58, 10, 0.4); break;
      case 'kill': { const e = ev.enemy, b = e.def.boss; fx.burst(e.x, e.y, '#8A8EA2', b ? 26 : 6, b ? 170 : 75, b ? 5 : 2.8, b ? 0.9 : 0.45); fx.ring(e.x, e.y, '#A9ACBC', e.def.r * 0.6, e.def.r * (b ? 3.4 : 1.8), b ? 0.7 : 0.3, b ? 5 : 2); if (b) fx.shake = 1; break; }
      case 'execute': fx.ring(ev.enemy.x, ev.enemy.y, '#EE6A68', 18, 4, 0.3); break;
      case 'spread': fx.ring(ev.x, ev.y, '#5DB87F', 6, 46, 0.45); break;
      case 'shield': fx.ring(ev.enemy.x, ev.enemy.y, '#8CB4E8', 10, ev.radius, 0.55); break;
      case 'shieldBreak': fx.burst(ev.enemy.x, ev.enemy.y, '#A9C8F0', 6, 80, 2.4); break;
      case 'silence': fx.ring(ev.enemy.x, ev.enemy.y, '#2E3145', 24, 120, 0.8, 4); break;
      case 'silenced': { const p = at(ev.slot); fx.ring(p.x, p.y, '#2E3145', 34, 20, 0.3); break; }
      case 'phase': fx.ring(ev.enemy.x, ev.enemy.y, '#fff', 20, 48, 0.5, 5); break;
      case 'gift': { fx.burst(ev.x, ev.y, '#F2934A', 9, 120, 3.4, 0.6); fx.burst(ev.x, ev.y, '#9B72E8', 7, 90, 3, 0.6); this.text(ev.x, ev.y - 12, ev.gain ? `+${ev.gain}` : GIFTS[ev.id].name, '#7A55CC', 1.2); if (ev.id === 'bombe') { fx.add({ k: 'blast', x: ev.x, y: ev.y, r: 190, life: 0.6, below: true }); fx.shake = 0.8; } if (ev.id === 'gel') fx.ring(ev.x, ev.y, '#93B8FB', 10, 240, 0.8, 7); break; }
      case 'storm': fx.bolt([{ x: ev.x + 30, y: -60 }, { x: ev.x - 8, y: ev.y * 0.5 }, { x: ev.x, y: ev.y }]); fx.ring(ev.x, ev.y, '#9B72E8', 4, 26, 0.3); break;
      case 'crit': this.text(ev.enemy.x, ev.enemy.y - 14, '×3', '#3F9A62', 0.6); break;
      case 'prank': for (const d of [ev.a, ev.b]) { this.pop.set(d.id, { t: 0, d: 0.5 }); const p = at(d.slot); fx.burst(p.x, p.y, '#E58A3C', 6, 80, 3); } this.say(ev.a, 'Hé !', 1); break;
      case 'brood': fx.ring(ev.enemy.x, ev.enemy.y, '#C97BA0', 20, 44, 0.4); break;
      case 'waveEnd': this.pip = { mood: 'happy', until: this.t + 2 }; for (const d of g.dice) this.joy.set(d.id, this.t + 0.8 + Math.random()); break;
      case 'leak': this.pip = { mood: 'scared', until: this.t + 2.2 }; fx.ring(this.exit?.x ?? 0, this.exit?.y ?? 0, '#EE6A68', 8, 46, 0.6, 5); fx.shake = Math.min(1, 0.35 + ev.amount * 0.1); break;
      case 'perk': for (const d of g.dice) this.pop.set(d.id, { t: 0.05, d: 0.5 }); break;
    }
  }
  gain(p, n) { this.text(p.x, p.y - 18, `+${n}`, '#A8741F', 0.9); }
  text(x, y, text, color, life) { this.fx.add({ k: 'text', x, y, text, color, font: FONT, life }); }

  draw(dt) {
    const g = this.game, c = this.c;
    if (!g || !this.w) return;
    this.t += dt;
    this.fx.update(dt);
    this.background();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.bg, 0, 0);
    const k = this.dpr, sh = this.fx.calm ? 0 : this.fx.shake;
    const jx = Math.sin(this.t * 71) * sh * 4, jy = Math.cos(this.t * 83) * sh * 4;
    c.setTransform(this.s * k, 0, 0, this.s * k, (this.ox + jx) * k, (this.oy + jy) * k);

    this.drawPathCue(c, g);
    this.drawMood(c, g);
    this.drawWells(c, g);
    this.fx.draw(c, true);
    this.drawSlotStates(c, g);
    if (g.phase === 'prep' && !MAPS[g.mapId].hidden) this.drawPreview(c, g);
    this.drawPrank(c, g);
    this.chatter(g, dt);
    for (const d of [...g.dice].sort((a, b) => g.slots[a.slot].y - g.slots[b.slot].y)) if (d !== this.ui.dragging) this.drawDie(c, g, d, dt);
    for (const e of g.enemies) this.drawFoe(c, e);
    this.drawOrbits(c, g);
    this.drawBeams(c, g);
    for (const p of g.projectiles) this.drawShot(c, p);
    for (const q of g.gifts) if (q.wait <= 0) this.drawGift(c, q);
    this.fx.draw(c, false);
    if (this.ui.selected && g.dice.includes(this.ui.selected)) this.drawRange(c, g, this.ui.selected, g.slots[this.ui.selected.slot]);
    if (this.ui.rangeAt) this.drawRange(c, g, null, this.ui.rangeAt, this.ui.rangeAt.range, this.ui.rangeAt.family);
  }

  drawPathCue(c, g) {
    // Petits points qui coulent vers la sortie : le sens du chemin se lit sans texte.
    const idle = g.phase === 'prep';
    c.fillStyle = idle ? '#CDC6B7' : '#DBD5C8';
    const off = (this.t * 26) % 26;
    for (let d = off + 8; d < g.path.length; d += 26) { const p = g.path.at(d); c.beginPath(); c.arc(p.x, p.y, 1.7, 0, TAU); c.fill(); }
    const e = this.exit; if (!e) return;
    if (this.pip.until < this.t && this.pip.mood !== 'sleep') this.pip.mood = 'sleep';
    drawPip(c, e.x, e.y - 3, 27, { t: this.t, mood: this.pip.mood });
  }
  drawPreview(c, g) {
    // Aperçu de la prochaine vague : ses silhouettes patientent à l'entrée.
    const seen = new Set(); this.preview = [];
    for (const [type] of g.nextWave()) seen.add(type);
    [...seen].forEach((type, i) => {
      const def = ENEMIES[type], p = g.path.at(44 + i * 42), e = { type, def, phase: 0 };
      this.preview.push({ type, x: p.x, y: p.y });
      drawEnemy(c, e, p.x, p.y, { t: this.t * 0.5 + i, r: Math.min(15, def.r), ghost: 0.5 });
    });
  }
  drawSlotStates(c, g) {
    const ui = this.ui, sel = ui.dragging || ui.selected, seen = new Set(), twins = new Set();
    if (g.active && g.auto) for (const d of g.dice) { const k = `${d.family}${d.level}`; if (d.level < 6) (seen.has(k) ? twins : seen).add(k); }
    g.slots.forEach((s, i) => {
      const die = g.dieAt(i), free = !die;
      let glow = null;
      if (!sel && die && twins.has(`${die.family}${die.level}`)) glow = DICE[die.family].color;
      if (sel && die && g.canMerge(sel, die)) glow = DICE[die.family].color;
      if (ui.dragging && free && g.canMove(ui.dragging)) glow = '#fff';
      if (glow) {
        const p = 0.5 + 0.5 * Math.sin(this.t * 5);
        const o = 21 + p * 1.6 + (ui.hover === i ? 3 : 0);
        c.fillStyle = glow === '#fff' ? 'rgba(255,255,255,.95)' : glow; c.globalAlpha = glow === '#fff' ? 0.95 : 0.35 + p * 0.25;
        c.beginPath(); c.roundRect(s.x - o - (die ? 4 : 0), s.y - o - (die ? 4 : 0), (o + (die ? 4 : 0)) * 2, (o + (die ? 4 : 0)) * 2, 14); c.fill(); c.globalAlpha = 1;
        if (free) { c.strokeStyle = '#C9C2B3'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(s.x - 5, s.y); c.lineTo(s.x + 5, s.y); c.moveTo(s.x, s.y - 5); c.lineTo(s.x, s.y + 5); c.stroke(); }
      }
      const b = g.blocked.get(i);
      if (b && b.warn > 0) {
        const u = b.warn / ENEMIES.silence.silence.warn;
        c.strokeStyle = '#2E3145'; c.lineWidth = 2.5; c.globalAlpha = 0.5 + 0.5 * Math.sin(this.t * 14); c.beginPath(); c.arc(s.x, s.y, 27, 0, TAU); c.stroke();
        c.globalAlpha = 1; c.lineWidth = 4; c.beginPath(); c.arc(s.x, s.y, 31, -Math.PI / 2, -Math.PI / 2 + (1 - u) * TAU); c.stroke();
      }
    });
  }
  drawDie(c, g, d, dt) {
    const p = g.slots[d.slot], off = g.isBlocked(d.slot);
    let sc = 1, x = p.x, y = p.y;
    const pop = this.pop.get(d.id);
    if (pop) { pop.t += dt; const u = pop.t / pop.d; sc = this.fx.calm ? 1 : elastic(u) * (pop.big ? 1 + 0.18 * Math.max(0, 1 - u) : 1); if (u >= 1) this.pop.delete(d.id); }
    const kick = this.kick.get(d.id);
    if (kick) { kick.t += dt; const u = Math.max(0, 1 - kick.t / 0.13); x -= Math.cos(kick.a) * u * 2.2; y -= Math.sin(kick.a) * u * 2.2; if (!u) this.kick.delete(d.id); }
    if (d.family === 'resonance' && !off) {
      const u = (this.t * 0.45 + d.id * 0.3) % 1, n = d.stats.range;
      c.globalAlpha = 0.35 * (1 - u); c.strokeStyle = DICE.resonance.color; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 20 + (n - 20) * u, 0, TAU); c.stroke(); c.globalAlpha = 1;
    }
    if (d.boost && !off) { c.globalAlpha = 0.55; c.fillStyle = '#FADF7E'; c.beginPath(); c.roundRect(x - 23, y - 23, 46, 46, 14); c.fill(); c.globalAlpha = 1; }
    if (d.family === 'rafale' && d.heat > 0.6 && !off) sc *= 1 + 0.02 * Math.sin(this.t * 40);
    sc *= sizeOf(d);
    // Respiration, puis petits sauts de joie.
    const mood = this.moodOf(g, d, off, !!kick), hop = mood === 'happy' ? -Math.abs(Math.sin(this.t * 9 + d.id)) * 4 : 0, br = 1 + Math.sin(this.t * 2.6 + d.id) * 0.018;
    y += hop;
    const im = dieSprite(d.family, d.level, DIE * this.s, this.dpr), z = DIE * PAD * sc;
    if (off) c.globalAlpha = 0.45;
    c.save(); c.translate(x, y + 20 * sc); c.scale((1 / br), br); c.translate(0, -20 * sc);
    c.drawImage(im, -z / 2, -z / 2, z, z);
    const w = this.gaze(g, d, p);
    drawFace(c, d.family, DIE * sc, { mood, t: this.t, seed: d.id, trait: d.trait, ...w });
    c.restore();
    if (off) { c.globalAlpha = 1; const u = (this.t * 0.6) % 1; c.fillStyle = '#2E3145'; c.globalAlpha = 1 - u; c.font = `800 ${9 + u * 5}px ${FONT}`; c.textAlign = 'center'; c.fillText('z', x + 14 + u * 5, y - 14 - u * 12); c.globalAlpha = 1; }
    if (d === this.ui.selected) { c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.roundRect(x - 23.5, y - 23.5, 47, 47, 14); c.stroke(); }
  }
  // Où regarde un dé : l'ennemi le plus avancé près de lui, sinon au hasard, sinon Pip.
  gaze(g, d, p) {
    let best = null;
    for (const e of g.enemies) if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 130 ** 2 && (!best || e.dist > best.dist)) best = e;
    if (best) return { look: Math.atan2(best.y - p.y, best.x - p.x), gaze: 1 };
    const k = Math.floor(this.t * 0.4 + d.id * 0.61); return { look: (k * 2.4 + d.id) % 6.28, gaze: k % 3 ? 0.8 : 0 };
  }
  moodOf(g, d, off, firing) {
    if (off) return 'sleep';
    if (d.stun > 0) return 'dizzy';
    if ((this.joy.get(d.id) || 0) > this.t) return 'happy';
    const p = g.slots[d.slot], b = g.waveBoss;
    if (g.prank && (g.prank.a === d || g.prank.b === d)) return 'scared';
    if (b && !b.dead && g.phase === 'wave' && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < 85 ** 2) return 'scared';
    return firing ? 'fire' : 'idle';
  }
  // De temps en temps, quelqu'un dit quelque chose.
  chatter(g, dt) {
    if (!g.auto || !g.dice.length || !g.active || (this.chat -= dt) > 0) return;
    this.chat = 7 + Math.random() * 8;
    this.quote(g.dice[Math.floor(Math.random() * g.dice.length)]);
  }
  drawMood(c, g) {
    const id = g.event; if (!id && !(g.frenzy > 0)) return;
    const f = this.field, X = -this.ox / this.s, Y = -this.oy / this.s, W = this.w / this.s, H = this.h / this.s;
    const tint = { nuit: 'rgba(48,52,110,.2)', neige: 'rgba(150,195,255,.18)', orage: 'rgba(90,85,130,.13)', or: 'rgba(250,210,90,.13)' }[id];
    if (tint) { c.fillStyle = tint; c.fillRect(X, Y, W, H); }
    if (this.fx.calm) return;
    const bits = id === 'neige' ? 26 : ['fete', 'cadeaux'].includes(id) || g.frenzy > 0 ? 20 : id === 'nuit' ? 18 : 0;
    for (let i = 0; i < bits; i++) {
      const sx = ((i * 97.3) % f.w), sp = 14 + (i % 5) * 7;
      if (id === 'nuit') { c.globalAlpha = 0.35 + 0.35 * Math.sin(this.t * 2 + i); c.fillStyle = '#fff'; c.beginPath(); c.arc(sx, (i * 61.7) % f.h, 1.6, 0, TAU); c.fill(); continue; }
      const y = ((i * 53 + this.t * sp) % (f.h + 20)) - 10; c.globalAlpha = 0.7;
      c.fillStyle = id === 'neige' ? '#fff' : PRISM[i % 5]; c.beginPath();
      if (id === 'neige') c.arc(sx + Math.sin(this.t + i) * 8, y, 2.2, 0, TAU); else c.roundRect(sx + Math.sin(this.t * 2 + i) * 7, y, 5 * Math.abs(Math.sin(this.t * 3 + i)) + 1, 4, 1);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  drawGift(c, q) {
    const u = 1 - q.t / GIFT.delay, near = Math.max(0, u - 0.6) * 2.5, sc = Math.min(1, u * 9) * (1 + 0.06 * Math.sin(this.t * 8));
    c.save(); c.translate(q.x + Math.sin(this.t * 50) * near * 1.6, q.y - 4); c.scale(sc, sc);
    c.fillStyle = 'rgba(70,60,45,.16)'; c.beginPath(); c.ellipse(0, 13, 13, 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#9B72E8'; c.beginPath(); c.roundRect(-11, -8, 22, 20, 5); c.fill(); c.fillStyle = '#B592EC'; c.beginPath(); c.roundRect(-13, -11, 26, 8, 3.5); c.fill();
    c.fillStyle = '#FADF7E'; c.fillRect(-2.5, -11, 5, 23); c.beginPath(); c.ellipse(-5, -14.5, 5, 3.2, 0.5, 0, TAU); c.ellipse(5, -14.5, 5, 3.2, -0.5, 0, TAU); c.fill();
    c.restore();
  }
  drawPrank(c, g) {
    if (!g.prank) return;
    const a = g.slots[g.prank.a.slot], b = g.slots[g.prank.b.slot], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 34;
    c.strokeStyle = '#E58A3C'; c.lineWidth = 4; c.lineCap = 'round'; c.setLineDash([2, 10]); c.lineDashOffset = -this.t * 40; c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(mx, my, b.x, b.y); c.stroke(); c.setLineDash([]);
    for (const p of [a, b]) { c.lineWidth = 3; c.beginPath(); c.arc(p.x, p.y, 27, -Math.PI / 2, -Math.PI / 2 + (1 - g.prank.t / g.prank.time) * TAU); c.stroke(); }
  }
  drawFoe(c, e) {
    let scale = Math.min(1, 0.4 + e.dist / 40), r = e.def.r * e.size;
    const left = this.game.path.length - e.dist; if (left < 26) scale *= Math.max(0.2, left / 26);
    const hop = e.def.hop && !(e.t % 1 < 0.5) ? Math.sin((e.t % 1 - 0.5) * TAU) * 11 : 0;
    drawEnemy(c, e, e.x, e.y - hop, { hp: e.hp / e.max, t: e.t, angle: e.angle, scale, r });
    if (e.poison.length) for (let i = 0; i < Math.min(3, e.poison.length); i++) { const u = (this.t * 0.9 + i * 0.37 + e.id * 0.1) % 1; c.globalAlpha = 0.8 * (1 - u); c.fillStyle = '#5DB87F'; c.beginPath(); c.arc(e.x + Math.sin(i * 2.1 + e.id) * r * 0.7, e.y - r * 0.4 - u * r * 1.3, 2.2 * (1 - u * 0.5), 0, TAU); c.fill(); }
    if (e.slow > 0.05) { c.globalAlpha = 0.9; for (let i = 0; i < 2; i++) drawSymbol(c, 'givre', e.x + (i ? 0.8 : -0.8) * r, e.y + (i ? 0.75 : 0.5) * r, 3, '#8FB6FA'); }
    if (e.def.phases) { const ph = e.def.phases, w = ph.time - e.phaseT; if (w < ph.warn) { c.globalAlpha = 0.5 + 0.5 * Math.sin(this.t * 16); c.strokeStyle = { direct: '#A3534F', effet: '#3F7F93', faille: '#C79A3A' }[ph.list[(e.phase + 1) % ph.list.length]]; c.lineWidth = 3; c.beginPath(); c.arc(e.x, e.y, r + 9, 0, TAU); c.stroke(); } }
    c.globalAlpha = 1;
  }
  drawShot(c, p) {
    const f = DICE[p.family], cos = Math.cos(p.angle || 0), sin = Math.sin(p.angle || 0);
    const col = p.family === 'prisme' ? PRISM[(p.shard ? p.hue + 1 : p.id) % 5] : f.color;
    c.lineCap = 'round';
    const tail = (w, l) => { c.globalAlpha = 0.35; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - cos * l, p.y - sin * l); c.stroke(); c.globalAlpha = 1; };
    if (p.family === 'rafale') { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - cos * 8, p.y - sin * 8); c.stroke(); return; }
    if (p.blast) { const z = 5 + Math.sin(Math.min(1, p.age * 3) * Math.PI) * 2.5; c.fillStyle = 'rgba(70,60,45,.15)'; c.beginPath(); c.arc(p.x, p.y + 7, z * 0.8, 0, TAU); c.fill(); drawSymbol(c, 'detonation', p.x, p.y, z, col); return; }
    if (p.family === 'givre' || p.family === 'venin') { tail(4, 8); c.save(); c.translate(p.x, p.y); c.rotate(p.family === 'givre' ? p.age * 8 : (p.angle || 0) + Math.PI * 1.5 + Math.PI); drawSymbol(c, p.family, 0, 0, 5, col); c.restore(); return; }
    if (p.family === 'prisme') { tail(3, 9); drawSymbol(c, 'prisme', p.x, p.y, p.shard ? 3.6 : 5.5, col); return; }
    const r = p.heavy ? 6 : 4; tail(r * 1.6, p.heavy ? 14 : 9);
    c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.fill();
  }
  drawOrbits(c, g) {
    for (const d of g.dice) {
      if (d.family !== 'orbite' || d === this.ui.dragging || g.isBlocked(d.slot)) continue;
      const p = g.slots[d.slot], n = Math.round(d.stats.special), r = d.stats.range;
      c.strokeStyle = 'rgba(231,127,179,.2)'; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.stroke();
      const idle = g.phase !== 'wave' ? this.t * 0.6 : 0;
      for (let i = 0; i < n; i++) {
        const a = d.spin + idle + (i / n) * TAU;
        c.strokeStyle = 'rgba(231,127,179,.35)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(p.x, p.y, r, a - 0.32, a); c.stroke();
        c.fillStyle = '#E77FB3'; c.beginPath(); c.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 6, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(p.x + Math.cos(a) * r - 1.6, p.y + Math.sin(a) * r - 1.8, 1.9, 0, TAU); c.fill();
      }
    }
  }
  drawBeams(c, g) {
    c.lineCap = 'round';
    for (const d of g.dice) {
      if (d.family !== 'eclipse' || !d.targetId) continue;
      const e = g.enemies.find((x) => x.id === d.targetId); if (!e) continue;
      const p = g.slots[d.slot], w = 1.5 + d.ramp * 4.5;
      c.globalAlpha = 0.25; c.strokeStyle = '#7B7DE4'; c.lineWidth = w * 2.6; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(e.x, e.y); c.stroke();
      c.globalAlpha = 0.95; c.strokeStyle = '#4C4FBF'; c.lineWidth = w; c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = w * 0.35; c.stroke();
      c.fillStyle = '#4C4FBF'; c.beginPath(); c.arc(e.x, e.y, 3 + d.ramp * 4 + Math.sin(this.t * 30), 0, TAU); c.fill(); c.globalAlpha = 1;
    }
  }
  drawWells(c, g) {
    for (const w of g.wells) {
      const u = Math.min(1, (w.life - w.t) * 5, w.t * 5);
      c.globalAlpha = 0.16 * u; c.fillStyle = '#3B3E4E'; c.beginPath(); c.arc(w.x, w.y, w.r * u, 0, TAU); c.fill();
      c.globalAlpha = 0.75 * u; c.strokeStyle = '#3B3E4E'; c.lineWidth = 2; c.lineCap = 'round';
      for (let a = 0; a < 3; a++) { c.beginPath(); for (let i = 0; i <= 18; i++) { const t = i / 18, th = a * 2.09 - this.t * 5 + t * 3, q = 7 + (w.r - 9) * t; c.lineTo(w.x + Math.cos(th) * q, w.y + Math.sin(th) * q); } c.stroke(); }
      c.globalAlpha = u; c.fillStyle = '#2C2E3B'; c.beginPath(); c.arc(w.x, w.y, 9 + Math.sin(this.t * 12), 0, TAU); c.fill(); c.globalAlpha = 1;
    }
  }
  drawRange(c, g, d, p, range = d.stats.range, family = d.family) {
    if (!range) return;
    c.globalAlpha = 0.13; c.fillStyle = DICE[family].color; c.beginPath(); c.arc(p.x, p.y, range, 0, TAU); c.fill();
    c.globalAlpha = 0.6; c.strokeStyle = DICE[family].color; c.lineWidth = 1.5; c.stroke(); c.globalAlpha = 1;
  }
}
