// Le carnet, posé au-dessus de la scène : rituel du collage (on décolle la gommette, on la pose dans son rond
// en pointillés) et consultation (pages et ciel). Coordonnées fixes de la scène 400 × 860, indépendantes de la caméra.
import { G, SAVE, save, sleep } from './engine.js';
import { Peel, drawBacking, drawPage, drawSky, slotOf, SLOTS, ORDER, GOM, skyStars, dateLabel, drawSticker } from './sticker.js';
import { Particles, burst, glow } from './light.js';
import { handText, INK, stroke, fill } from './ink.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { clamp, lerp, easeOut, easeInOut, dist, rand } from './util.js';
import { closeBtn, gearBtn } from './ui.js';

export class Carnet {
  constructor(mode, o = {}) {
    Object.assign(this, { mode, k: 0, kT: 1, tab: 'carnet', sel: -1, writeK: {}, P: new Particles(500) }, o);
    this.top = mode === 'stick' ? 330 : 150;
    if (mode === 'stick') {
      this.px = o.sheet ? 94 : 200; this.peel = new Peel(this.px, 200, 40, o.type, { invite: true, hintA: -0.8 });
      this.peel.onDrop = (x, y, pe) => { if (y > this.top - 40) { const [sx, sy] = slotOf(o.type); pe.flyTo(sx, this.top + sy, () => this.placed()); } };
      this.writeK[o.type] = 0;
    } else { closeBtn(true, () => this.close()); gearBtn(true, () => o.onGear?.()); }
    audio.paper(0.12); this.t0 = G.t;
  }
  get done() { return this.k <= 0.001 && this.kT === 0; }
  async placed() {
    const [sx, sy] = slotOf(this.type); const x = sx, y = this.top + sy; audio.stick(); haptic('strong');
    burst(this.P, x, y, { n: 40, speed: 120, hues: GOM[this.type].hues, life: 1.6, k: 1, s: 3, drag: 2.4, grav: 0, tur: 6, ring: true });
    burst(this.P, x, y, { n: 18, speed: 40, hues: GOM[this.type].hues, life: 2.4, k: 0, s: 8, drag: 1.2, grav: -10 });
    audio.arp([7, 9, 12], { kind: 'bell', vel: 0.3, gap: 0.12 });
    if (!SAVE.gom.some((g) => g.id === this.type)) SAVE.gom.push({ id: this.type, t: Date.now() }); save();
    this.peel = null; this.justPlaced = G.t;
    const t0 = G.t; this.writing = true; while (G.t - t0 < 1.4) { this.writeK[this.type] = easeInOut((G.t - t0) / 1.4); if (Math.random() < 0.25) audio.rustle(0.15); await sleep(0.03); } this.writeK[this.type] = 1;
    // l'étoile s'envole
    this.P.add(x, y, 0, -260, { h: GOM[this.type].h, life: 1.6, k: 4, s: 7, drag: 0.6, grav: -40, tur: 0 }); audio.note(14, { kind: 'glass', vel: 0.3, delay: 0.1 });
    await sleep(1.8); this.close();
  }
  close() { if (this.kT === 0) return; this.kT = 0; audio.paper(0.08); closeBtn(false); gearBtn(false); this.onClose?.(); }
  update(dt) {
    this.k = lerp(this.k, this.kT, 1 - Math.exp(-dt * (this.kT ? 4.5 : 6))); this.peel?.update(dt); this.P.update(dt, G.t);
  }
  input(type, p) {
    if (this.kT === 0) return;
    if (this.mode === 'stick') { if (!this.peel) return; if (type === 'down') this.peel.down(p); else if (type === 'move') this.peel.move(p); else this.peel.up(p); return; }
    if (type !== 'up') return;
    const tabY = this.top + 548; if (Math.abs(p.y - tabY) < 26) { const t = p.x < 200 ? 'carnet' : 'ciel'; if (t !== this.tab) { this.tab = t; this.sel = -1; audio.paper(0.1); haptic('tick'); } return; }
    if (this.tab === 'ciel') { const st = skyStars(); let best = -1, bd = 40; st.forEach((s, i) => { const d = dist(p.x, p.y, 200 + s.x * 150, this.top + 250 + s.y * 200); if (d < bd) { bd = d; best = i; } }); this.sel = best; if (best >= 0) { audio.note(12 + (best % 4), { kind: 'glass', vel: 0.3 }); haptic('tick'); } return; }
    SLOTS.forEach(([sx, sy], i) => { const id = ORDER[i]; if (!id || !SAVE.gom.some((g) => g.id === id)) return; if (dist(p.x, p.y, sx, this.top + sy) < 44) { haptic('tick'); audio.note(10 + i, { kind: 'keys', vel: 0.35 }); if (this.onReplay) { this.close(); this.onReplay(id); } else this.wig = { i, t: G.t }; } });
  }
  draw(ctx) {
    const k = easeOut(this.k); if (k < 0.002) return; const off = (1 - k) * 520;
    ctx.globalAlpha = 0.72 * k; ctx.fillStyle = '#040817'; ctx.fillRect(-2000, -2000, 4400, 4800); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(0, off);
    if (this.mode === 'stick') {
      if (this.peel && this.peel.state !== 'placed') { if (this.peel.state === 'stuck' || this.peel.state === 'peeling' || this.peel.state === 'return') { ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.px, 200, 120, GOM[this.type].h, 0.25 * k); ctx.globalCompositeOperation = 'source-over'; } }
      if (this.sheet) { drawBacking(ctx, 200, 200, 326, 106, k); [['cafe', 166], ['pluie', 236], ['chat', 306]].forEach(([id, x], i) => drawSticker(ctx, x, 200, 30, id, { a: k * 0.55, faded: 1, rot: (i - 1) * 0.12 })); }
      else if (this.peel && ['stuck', 'peeling', 'return'].includes(this.peel.state)) drawBacking(ctx, 200, 200, 104, 104, k);
      drawPage(ctx, this.top, { a: k, writeK: this.writeK, except: this.peel ? this.type : undefined });
      if (this.peel) {
        if (this.peel.state === 'free' || this.peel.state === 'fly') { const [sx, sy] = slotOf(this.type); const pulse = 0.5 + 0.5 * Math.sin(G.t * 4); ctx.globalAlpha = 0.5 + pulse * 0.4; ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(sx, this.top + sy, 32 + pulse * 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
        this.peel.draw(ctx);
        if (this.peel.state === 'stuck' && G.t - this.t0 > 2.2) { ctx.globalAlpha = 0.6 * Math.min(1, (G.t - this.t0 - 2.2)); ctx.font = '500 10.5px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; if ('letterSpacing' in ctx) ctx.letterSpacing = '2.2px'; ctx.fillText('DÉCOLLER', this.px, 276); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; ctx.globalAlpha = 1; }
        if (this.peel.state === 'free' && !this.peel.held) { ctx.globalAlpha = 0.6; ctx.font = '500 10.5px Jost, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; if ('letterSpacing' in ctx) ctx.letterSpacing = '2.2px'; ctx.fillText('COLLER DANS LE CARNET', 200, this.top - 14); if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; ctx.globalAlpha = 1; }
      }
    } else {
      if (this.tab === 'carnet') drawPage(ctx, this.top, { a: k });
      else {
        const top = this.top; const pg = `M44 ${top + 6} Q44 ${top} 50 ${top} L352 ${top} Q358 ${top} 358 ${top + 8} L356 ${top + 494} Q356 ${top + 500} 350 ${top + 500} L48 ${top + 500} Q42 ${top + 500} 42 ${top + 492} Z`;
        fill(ctx, pg, '#060b22', k * 0.96); stroke(ctx, pg, { w: 1.2, a: k * 0.5 });
        drawSky(ctx, 200, top + 250, 150, k, { sel: this.sel });
        if (!SAVE.gom.length) handText(ctx, 'pas encore d’étoiles', 120, top + 250, { size: 18, font: 'Caveat', color: INK, a: k * 0.6 });
        const st = skyStars(); const s = st[this.sel];
        if (s) { const lbl = GOM[s.id]?.label || ''; ctx.font = '19px Caveat, cursive'; const w = ctx.measureText(lbl).width; handText(ctx, lbl, 200 - w / 2, top + 452, { size: 19, font: 'Caveat', color: INK, a: k * 0.9, seed: 3 });
          ctx.font = 'italic 14px "Cormorant Garamond", serif'; ctx.fillStyle = INK; ctx.globalAlpha = k * 0.6; ctx.textAlign = 'center'; ctx.fillText((s.big ? '' : 'revécu, ') + dateLabel(s.t), 200, top + 476); ctx.textAlign = 'left'; ctx.globalAlpha = 1; }
      }
      // onglets
      ctx.font = '500 11px Jost, sans-serif'; ctx.textAlign = 'center'; if ('letterSpacing' in ctx) ctx.letterSpacing = '2.6px';
      for (const [t, x] of [['carnet', 150], ['ciel', 250]]) { ctx.globalAlpha = k * (this.tab === t ? 0.95 : 0.4); ctx.fillStyle = INK; ctx.fillText(t.toUpperCase(), x, this.top + 552); if (this.tab === t) { ctx.fillRect(x - 12, this.top + 560, 24, 1); } }
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px'; ctx.textAlign = 'left'; ctx.globalAlpha = 1;
      if (this.onReplay && this.tab === 'carnet' && SAVE.gom.length) { ctx.font = 'italic 14px "Cormorant Garamond", serif'; ctx.fillStyle = INK; ctx.globalAlpha = k * 0.55; ctx.textAlign = 'center'; ctx.fillText('touche une gommette pour revivre ce moment', 200, this.top + 482); ctx.textAlign = 'left'; ctx.globalAlpha = 1; }
    }
    ctx.globalCompositeOperation = 'lighter'; this.P.draw(ctx, k); ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }
}
