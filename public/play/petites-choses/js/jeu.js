// Le petit jeu de la danse (chapitre douze) : le joueur accompagne le personnage du doigt, en rythme avec le vrai morceau.
// Pas de score, pas de défaite, pas de combo perdu : réussir rend le spectacle plus beau, rater ne gâche rien (le personnage continue de danser).
//
//   tap   : un cercle se referme sur un cercle central ; on touche quand ils se rejoignent ;
//   dbl   : deux accents rapprochés de la batterie : deux petits toucher ;
//   hold  : une phrase de basse : on garde le doigt posé tout du long (la tenue « brk » porte le break : on relâche quand tout revient).
//
// Les événements viennent de la carte du morceau (scripts/gamemap.py, champ « game » de audio/vinyle.json), en temps du spectacle tau (s).
// L'horloge, c'est le son lui-même (track.pos().tau moins le retard de la sortie audio) : jamais de dérive entre ce qu'on entend, ce qu'on voit et ce qu'on touche.
import { clamp, lerp, TAU, easeOut } from './util.js';
import { glow } from './light.js';
import { handText } from './ink.js';

const EARLY = 0.27, LATE = 0.22, PERFECT = 0.09; // fenêtres de réussite (s) : généreuses
const LOOK = 2.9, CLOSE = 1.1; // un cercle se montre 2,9 s avant, et se referme pendant la dernière seconde
const GOLD = (a, l = 70) => `hsla(42,88%,${l}%,${a})`;
const wob = (i, s) => Math.sin(i * 2.3 + s) * 0.6 + Math.sin(i * 5.1 + s * 1.7) * 0.4;

/** Un cercle tracé à la main (légèrement irrégulier), deux passes comme un crayon repassé. */
function ring(ctx, x, y, r, seed, w, col, a, pass = 2) {
  for (let p = 0; p < pass; p++) {
    ctx.beginPath(); const n = 30, o = p * 0.9 + seed;
    for (let i = 0; i <= n; i++) { const ang = (i / n) * TAU + p * 0.2; const rr = r + wob(i, o) * (0.55 + r * 0.012); const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.closePath(); ctx.lineWidth = p ? w * 0.55 : w; ctx.strokeStyle = col; ctx.globalAlpha = a * (p ? 0.7 : 1); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export class DanceGame {
  /** map : { taps: [[tau, force]], dbl: [[tau1, tau2]], hold: [[tau0, tau1, kind]] } ; brk : [début, fin] du break. */
  constructor(map, brk) {
    this.ev = []; this.brk = brk || null; this.joy = 0; this.lastOk = -99; this.n = 0; this.alpha = 0; this.fx = []; this.shown = {}; this.live = null; this.half = null; this.lastT = 0; this.pressT = -9; this.safeB = 0;
    for (const [t, st] of map.taps || []) this.ev.push({ k: 'tap', t, t2: t, st, s: 'wait', id: this.ev.length });
    for (const [t, t2] of map.dbl || []) this.ev.push({ k: 'dbl', t, t2, s: 'wait', id: this.ev.length });
    for (const [t, t2, kind] of map.hold || []) this.ev.push({ k: 'hold', t, t2, kind, s: 'wait', id: this.ev.length });
    this.ev.sort((a, b) => a.t - b.t);
    for (const e of this.ev) { const kd = e.k === 'hold' ? (e.kind === 'brk' ? 'brk' : 'hold') : e.k; if (this.shown[kd] == null) this.shown[kd] = e.id; } // le mot va sous le premier cercle de chaque geste
    this.first = this.ev.length ? this.ev[0].t : 99; this.last = this.ev.reduce((m, e) => Math.max(m, e.t2), 0);
    try { const p = document.createElement('div'); p.style.cssText = 'position:fixed;bottom:0;left:0;padding-bottom:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none'; document.body.append(p); this.safeB = parseFloat(getComputedStyle(p).paddingBottom) || 0; p.remove(); } catch (e) { /* tant pis */ }
  }
  /** Un fond de secours quand le vrai morceau n'est pas là : un coup sur le premier et le troisième temps (BEAT : durée d'un temps). */
  static fallback(BEAT, total = 74.75) {
    const taps = []; for (let t = 14.7; t < total - 12; t += BEAT * 2) taps.push([+t.toFixed(3), 0.6]);
    return { taps, dbl: [], hold: [] };
  }
  /** Le prochain événement non résolu (pour les indications et l'anticipation). */
  next(T) { for (const e of this.ev) if (e.s === 'wait' || e.s === 'half' || e.s === 'live') { if (e.t2 + 0.5 > T) return e; } return null; }
  get active() { return this.alpha > 0.02; }

  /** Un doigt se pose à l'instant T (temps du spectacle entendu) : rend ce que ça a déclenché, ou null. */
  press(T, x, y) {
    this.pressT = T;
    // la deuxième moitié d'un double
    if (this.half) { const e = this.half; if (T >= e.t2 - EARLY && T <= e.t2 + 0.3 && T - e.p1 > 0.06) { e.s = 'hit'; this.half = null; return this.ok(e, T, e.t2, 'dbl2', x, y); } }
    let best = null, bd = 9;
    for (const e of this.ev) {
      if (e.s !== 'wait') continue; const d = T - e.t; // d < 0 : trop tôt
      const win = e.k === 'hold' ? (d >= -0.32 && d <= 0.42) : (d >= -EARLY && d <= LATE);
      if (win && Math.abs(d) < bd) { best = e; bd = Math.abs(d); }
    }
    if (!best) return { k: 'stray', x, y };
    const e = best;
    if (e.k === 'dbl') { e.s = 'half'; e.p1 = T; this.half = e; return this.ok(e, T, e.t, 'dbl1', x, y, true); }
    if (e.k === 'hold') { e.s = 'live'; this.live = e; e.h0 = T; return this.ok(e, T, e.t, 'hold', x, y, true); }
    e.s = 'hit'; return this.ok(e, T, e.t, 'tap', x, y);
  }
  ok(e, T, t, k, x, y, partial = false) {
    const d = T - t; const q = Math.abs(d) <= PERFECT ? 2 : 1; e.q = q; this.lastOk = T; this.n++;
    this.joy = clamp(this.joy + (k === 'dbl1' ? 0.02 : k === 'hold' ? 0.02 : q === 2 ? 0.05 : 0.036), 0, 1);
    this.fx.push({ t0: T, k, q, ev: e });
    return { k, q, ev: e, x, y, d };
  }
  /** Le doigt se lève à l'instant T. */
  release(T) {
    const e = this.live; if (!e) return null; this.live = null;
    const full = T >= e.t2 - (e.kind === 'brk' ? 0.55 : 0.4); e.s = full ? 'done' : 'part'; e.q = full ? (Math.abs(T - e.t2) <= 0.3 || e.kind !== 'brk' ? 2 : 1) : 0;
    this.joy = clamp(this.joy + (full ? 0.07 : 0.015), 0, 1); if (full) { this.lastOk = T; this.fx.push({ t0: T, k: 'holdEnd', q: e.q, ev: e }); }
    return { k: 'holdEnd', full, q: e.q, ev: e };
  }
  /** Chaque image : les cercles sans réponse s'éteignent d'eux-mêmes (aucun message), la joie retombe très doucement. Rend les événements résolus à cette image (fin de tenue automatique). */
  update(T, dt) {
    const out = []; this.lastT = T;
    for (const e of this.ev) {
      if (e.s === 'wait' && T > (e.k === 'hold' ? e.t + 0.42 : e.t + LATE) + 0.02) e.s = 'miss';
      else if (e.s === 'half' && T > e.t2 + 0.32) { e.s = 'done'; this.half = null; } // un seul des deux : ce n'est pas rien
      else if (e.s === 'live' && T > e.t2 + 0.5) { e.s = 'done'; e.q = 2; this.live = null; this.lastOk = T; this.joy = clamp(this.joy + 0.07, 0, 1); this.fx.push({ t0: T, k: 'holdEnd', q: 2, ev: e }); out.push({ k: 'holdEnd', full: true, q: 2, ev: e, auto: true }); }
    }
    if (T - this.lastOk > 6) this.joy = Math.max(0, this.joy - dt * 0.006);
    // la visibilité de l'ensemble : elle apparaît juste avant le premier cercle, s'éteint avec la dernière phrase
    const want = T > this.first - 1.2 && T < this.last + 1.4 ? 1 : 0; this.alpha += (want - this.alpha) * (1 - Math.exp(-dt * (want ? 2.2 : 1.5)));
    this.fx = this.fx.filter((f) => T - f.t0 < 1.4);
    return out;
  }

  // ---------- dessin (en pixels de l'écran, au bas de l'écran : le personnage reste entièrement visible) ----------
  geom(W, H) { const railY = H - Math.max(104, 78 + this.safeB); const tx = W * 0.32; return { railY, tx, sp: (W - 28 - tx) / LOOK }; }
  draw(ctx, W, H, T, t) {
    if (this.alpha < 0.02) return; const { railY, tx, sp } = this.geom(W, H); const A = this.alpha; const X = (tt) => tx + (tt - T) * sp;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // un voile très léger en bas pour que les cercles se lisent sur la moquette
    const vg = ctx.createLinearGradient(0, railY - 70, 0, H); vg.addColorStop(0, 'rgba(14,10,40,0)'); vg.addColorStop(0.6, `rgba(14,10,40,${0.34 * A})`); vg.addColorStop(1, `rgba(14,10,40,${0.5 * A})`); ctx.fillStyle = vg; ctx.fillRect(0, railY - 70, W, H - railY + 70);
    // le fil : une ligne dorée à peine ondulée, avec de petits points de repère à chaque temps (ça défile)
    const lastHit = T - this.lastOk; const pulse = Math.exp(-lastHit * 4);
    ctx.beginPath(); for (let x = 16; x <= W - 16; x += 8) { const y = railY + Math.sin(x * 0.04 + t * 1.1) * 2.2 * (0.6 + 0.4 * this.joy) - pulse * Math.sin((x - tx) * 0.05) * 1.5; x === 16 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.lineWidth = 1.3; ctx.strokeStyle = GOLD((0.3 + 0.25 * pulse) * A); ctx.stroke();
    // le centre, où les cercles viennent se poser : une petite lueur qui respire
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, tx, railY, 34 + 8 * pulse, 42, A * (0.16 + 0.26 * pulse)); ctx.globalCompositeOperation = 'source-over';
    ring(ctx, tx, railY, 17, 1.3, 1.5, GOLD(0.5 * A), 1, 2); ctx.beginPath(); ctx.arc(tx, railY, 2.6, 0, TAU); ctx.fillStyle = GOLD(0.7 * A); ctx.fill();
    // les événements
    const vis = []; for (const e of this.ev) { const dtn = e.t - T; if (dtn < -0.9 && e.s !== 'live') continue; if (e.t2 - T < -0.9) continue; if (dtn > LOOK + 0.4) break; vis.push(e); }
    for (let i = vis.length - 1; i >= 0; i--) this.drawEv(ctx, vis[i], X, railY, tx, sp, A, T, t);
    // les réussites : une onde et des étincelles qui partent du centre
    for (const f of this.fx) { const u = (T - f.t0) / (f.k === 'holdEnd' ? 1.1 : 0.8); if (u < 0 || u > 1) continue; const e = easeOut(u); const hot = f.q === 2 ? 1 : 0.7;
      ring(ctx, tx, railY, 14 + e * (f.k === 'holdEnd' ? 62 : 44), f.t0 * 3, 2.4 * (1 - u) + 0.5, GOLD((1 - u) * 0.9 * hot, 78), 1, 1);
      for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + f.t0; const r = 16 + e * (30 + (k % 3) * 8); ctx.beginPath(); ctx.arc(tx + Math.cos(a) * r, railY + Math.sin(a) * r * 0.8, 1.9 * (1 - u) + 0.3, 0, TAU); ctx.fillStyle = `hsla(${[44, 340, 200, 280][k % 4]},90%,78%,${(1 - u) * hot})`; ctx.fill(); } }
    ctx.restore();
  }
  /** Les deux petits mots qui expliquent, une seule fois chacun, quand le geste apparaît pour la première fois. */
  hint(ctx, kind, e, T, A, x, y) {
    const lab = { tap: 'touche', dbl: 'deux fois', hold: 'reste appuyé', brk: 'reste appuyé… puis relâche' }[kind]; if (!lab) return;
    if (this.shown[kind] !== e.id) return; // une seule fois par geste, sous son premier cercle
    const dtn = e.t - T; const end = e.k === 'hold' ? e.t2 - 0.3 : e.t2 + 0.1; if (T > end || dtn > 2.6) return;
    const a = clamp((2.6 - dtn) / 0.4, 0, 1) * clamp((end - T) / 0.4, 0, 1) * A; ctx.font = '20px "Caveat", cursive'; const w = ctx.measureText(lab).width;
    handText(ctx, lab, x - w / 2, y + 44, { size: 20, font: 'Caveat', color: GOLD(1, 82), a: a * 0.95, seed: 3 });
  }
  node(ctx, x, y, r, col, a, seed, twin) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `hsla(44,100%,86%,${0.85 * a})`); g.addColorStop(0.7, `hsla(38,95%,70%,${0.45 * a})`); g.addColorStop(1, `hsla(32,90%,62%,${0.2 * a})`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ring(ctx, x, y, r, seed, 1.8, col, a, 2); if (twin) ring(ctx, x, y, r - 4.5, seed + 2, 1.2, col, a * 0.8, 1);
  }
  closing(ctx, x, y, r, dtn, col, a, seed) { if (dtn > CLOSE || dtn < -LATE) return; const u = clamp(dtn / CLOSE, 0, 1); const R = r + 5 + easeOut(u) * 38; ring(ctx, x, y, R, seed + 5, 1.2 + 2.2 * (1 - u), col, a * (0.35 + 0.65 * (1 - u)), 2); }
  drawEv(ctx, e, X, railY, tx, sp, A, T, t) {
    const dtn = e.t - T; const fade = clamp((LOOK + 0.35 - dtn) / 0.6, 0, 1); let a = fade * A; const dead = e.s === 'miss' ? clamp(1 - (T - e.t - LATE) / 0.5, 0, 1) : 1; a *= dead; const col = GOLD(1);
    if (e.s === 'hit' || e.s === 'done' || e.s === 'part') return;
    if (e.k === 'tap') { const x = X(e.t); if (e.s === 'hit') return; this.node(ctx, x, railY, 12, col, a, e.id, false); this.closing(ctx, x, railY, 12, dtn, col, a, e.id); this.hint(ctx, 'tap', e, T, A, x, railY); }
    else if (e.k === 'dbl') {
      const x1 = X(e.t), x2 = X(e.t2); const done1 = e.s === 'half' || e.s === 'hit' || e.s === 'done';
      ctx.beginPath(); ctx.moveTo(x1, railY); ctx.quadraticCurveTo((x1 + x2) / 2, railY - 12, x2, railY); ctx.lineWidth = 1.5; ctx.strokeStyle = GOLD(0.55 * a); ctx.stroke();
      if (!done1) { this.node(ctx, x1, railY, 12, col, a, e.id, true); this.closing(ctx, x1, railY, 12, dtn, col, a, e.id); }
      if (e.s === 'wait' || e.s === 'half') { this.node(ctx, x2, railY, 12, col, a * (e.s === 'half' ? 1 : 0.85), e.id + 3, true); if (e.s === 'half') this.closing(ctx, x2, railY, 12, e.t2 - T, col, a, e.id + 3); else this.closing(ctx, x2, railY, 12, e.t2 - T - 0.45, col, a * 0.6, e.id + 3); }
      this.hint(ctx, 'dbl', e, T, A, x1, railY);
    } else {
      const kind = e.kind === 'brk' ? 'brk' : 'hold'; const live = e.s === 'live'; const xh = live ? tx : X(e.t); const xt = Math.min(X(e.t2), 1e4); const wend = Math.min(xt, ctx.canvas.width + 200);
      const hue = kind === 'brk' ? 330 : 42;
      // la phrase : un trait épais, doré, qui se vide à mesure qu'on la tient
      const x0 = Math.max(xh, live ? tx : -20); ctx.lineCap = 'round';
      ctx.beginPath(); for (let x = x0; x <= wend; x += 8) { const y = railY + (live ? Math.sin(x * 0.05 - t * 5) * 3.5 : Math.sin(x * 0.05 + t) * 1.2); x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.lineWidth = 16; ctx.strokeStyle = `hsla(${hue},85%,76%,${(live ? 0.5 : 0.22) * a})`; ctx.stroke(); ctx.lineWidth = 1.6; ctx.strokeStyle = `hsla(${hue},88%,72%,${0.85 * a})`; ctx.stroke();
      if (live) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, tx, railY, 44 + Math.sin(t * 9) * 6, hue, 0.45 * A); glow(ctx, Math.min(xt, W_(ctx)), railY, 26, hue, 0.3 * A); ctx.globalCompositeOperation = 'source-over'; }
      if (!live && e.s === 'wait') { this.node(ctx, xh, railY, kind === 'brk' ? 14 : 12, `hsla(${hue},90%,72%,1)`, a, e.id, kind === 'brk'); this.closing(ctx, xh, railY, 12, dtn, `hsla(${hue},90%,72%,1)`, a, e.id); }
      // la fin de la phrase : un petit rond plein
      if (xt < ctx.canvas.width / (window.devicePixelRatio || 1) - 6) { ctx.beginPath(); ctx.arc(xt, railY, 5, 0, TAU); ctx.fillStyle = `hsla(${hue},90%,76%,${0.8 * a})`; ctx.fill(); }
      this.hint(ctx, kind, e, T, A, tx, railY);
    }
  }
}
const W_ = (ctx) => ctx.canvas.width / (window.devicePixelRatio || 1);
