// Le carnet, posé au-dessus de la scène : rituel du collage (on décolle la gommette, on la pose dans son rond
// en pointillés) et consultation (pages et ciel). Coordonnées fixes de la scène 400 × 860, indépendantes de la caméra.
import { G, SAVE, save, sleep } from './engine.js';
import { Peel, drawBacking, drawPage, drawSky, slotOf, SLOTS, ORDER, GOM, MEMO, PER_PAGE, PAGES, pageOf, skyStars, dateLabel, drawSticker } from './sticker.js';
import { BLOOM } from './light.js';
import { Particles, burst, glow } from './light.js';
import { handText, INK, stroke, fill } from './ink.js';
import { audio } from './audio.js';
import { haptic } from './haptics.js';
import { clamp, lerp, easeOut, easeInOut, dist, rand } from './util.js';
import { closeBtn, gearBtn } from './ui.js';

export class Carnet {
  constructor(mode, o = {}) {
    Object.assign(this, { mode, k: 0, kT: 1, tab: 'carnet', sel: -1, writeK: {}, P: new Particles(500) }, o);
    this.top = mode === 'stick' ? 330 : 150; const lastG = SAVE.gom[SAVE.gom.length - 1]; this.page = mode === 'stick' ? pageOf(o.type) : lastG ? pageOf(lastG.id) : 0; this.pageK = this.page;
    if (mode === 'stick') {
      this.px = o.sheet ? 94 : 200; this.peel = new Peel(this.px, 200, 40, o.type, { invite: true, hintA: -0.8 });
      /* posée sur la page : elle file dans son rond ; ailleurs, elle reste à portée de doigt (jamais hors de l'écran) */
      this.peel.onDrop = (x, y, pe) => { if (y > this.top - 40) this.home(); else { pe.fx = clamp(x, 44, 356); pe.fy = clamp(y, 44, 816); } };
      this.peel.onFree = () => { this.freeT = G.t; }; this.taps = 0;
      this.writeK[o.type] = 0;
    } else { closeBtn(true, () => this.close()); gearBtn(true, () => o.onGear?.()); }
    audio.paper(0.12); this.t0 = G.t;
  }
  get done() { return this.k <= 0.001 && this.kT === 0; }
  /** La gommette décollée file se poser dans son rond. */
  home() { if (this.peel?.state !== 'free') return; const [sx, sy] = slotOf(this.type); this.peel.held = false; this.peel.flyTo(sx, this.top + sy, () => this.placed()); }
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
    await sleep(1.3); this.close();
  }
  close() { if (this.kT === 0) return; this.kT = 0; audio.paper(0.08); closeBtn(false); gearBtn(false); this.onClose?.(); }
  update(dt) {
    this.k = lerp(this.k, this.kT, 1 - Math.exp(-dt * (this.kT ? 4.5 : 6))); this.peel?.update(dt); this.P.update(dt, G.t); this.pageK = lerp(this.pageK, this.page, 1 - Math.exp(-dt * 9));
    /* garde-fou : décollée mais laissée hors de la page, elle finit par aller s'y poser toute seule */
    if (this.peel?.state === 'free' && !this.peel.held && G.t - Math.max(this.freeT || 0, this.lastUp || 0) > 8) this.home();
    if (this.memo && Math.random() < dt * 6) { const a = rand(Math.PI * 2); this.P.add(200 + Math.cos(a) * 80, this.top + 190 + Math.sin(a) * 80, -Math.cos(a) * 10, -Math.sin(a) * 10 - 8, { h: GOM[this.memo.id].hues[(Math.random() * 3) | 0], life: 2, k: 3, s: 2.6, drag: 0.8, grav: -6, tur: 8 }); }
  }
  input(type, p) {
    if (this.kT === 0) return;
    const off = (1 - easeOut(this.k)) * 520; if (off > 0.5) p = { ...p, y: p.y - off }; // pendant qu'il monte, on touche ce qu'on voit
    if (this.mode === 'stick') { const pe = this.peel; if (!pe) return;
      if (type === 'down') { this.lastTouch = G.t; if (!pe.down(p) && pe.state === 'free' && !pe.held && p.y > this.top - 60) this.home(); return; } // toucher la page : elle y va
      if (type === 'move') { pe.move(p); return; }
      this.lastUp = G.t;
      /* qui ne fait que tapoter la gommette : au troisième petit coup, elle se décolle d'elle-même */
      if (pe.state === 'peeling' && (pe.prog || 0) < 0.25 && ++this.taps >= 3) { pe.free(p); pe.held = false; return; }
      pe.up(p); return; }
    if (type === 'down') { this.dn = { x: p.x, y: p.y }; return; }
    if (type !== 'up') return;
    if (this.memo) { // le souvenir ouvert : « revivre ce moment », ou on referme
      if (this.memo.replay && Math.abs(p.y - (this.top + 452)) < 22 && Math.abs(p.x - 200) < 110) { haptic('tick'); audio.paper(0.1); const id = this.memo.id; this.close(); this.onReplay?.(id); return; }
      this.memo = null; audio.paper(0.08); return; }
    const sw = this.dn ? p.x - this.dn.x : 0; if (this.tab === 'carnet' && Math.abs(sw) > 50 && Math.abs(sw) > Math.abs(p.y - (this.dn?.y ?? p.y))) { this.turn(sw < 0 ? 1 : -1); return; }
    if (this.tab === 'carnet' && Math.abs(p.y - (this.top + 466)) < 20 && PAGES > 1) { if (p.x < 140) { this.turn(-1); return; } if (p.x > 260) { this.turn(1); return; } }
    const tabY = this.top + 548; if (Math.abs(p.y - tabY) < 26) { const t = p.x < 200 ? 'carnet' : 'ciel'; if (t !== this.tab) { this.tab = t; this.sel = -1; audio.paper(0.1); haptic('tick'); } return; }
    if (this.tab === 'ciel') { const st = skyStars(); let best = -1, bd = 40; st.forEach((s, i) => { const d = dist(p.x, p.y, 200 + s.x * 150, this.top + 250 + s.y * 200); if (d < bd) { bd = d; best = i; } }); this.sel = best; if (best >= 0) { audio.note(12 + (best % 4), { kind: 'glass', vel: 0.3 }); haptic('tick'); } return; }
    SLOTS.forEach(([sx, sy], j) => { const i = this.page * PER_PAGE + j; const id = ORDER[i]; if (!id || !SAVE.gom.some((g) => g.id === id)) return; if (dist(p.x, p.y, sx, this.top + sy) < 44) this.remember(id, sx, this.top + sy); });
  }
  turn(d) { const n = clamp(this.page + d, 0, PAGES - 1); if (n === this.page) { haptic('tick'); return; } this.page = n; audio.paper(0.16); audio.rustle(0.4); haptic('tick'); }
  /** Toucher une gommette : elle se soulève du papier, s'anime, et le moment revient (sa phrase, sa petite musique). */
  remember(id, x, y) {
    const B = BLOOM[id] || BLOOM.soleil; const g = SAVE.gom.find((q) => q.id === id); haptic('soft'); audio.paper(0.1);
    audio.arp(B.notes.slice(0, 5).map((d) => audio.snap(d)), { kind: B.kind, vel: 0.26, gap: 0.13 });
    this.memo = { id, t0: G.t, x, y, date: g?.t, replay: !!this.canReplay?.(id) };
    burst(this.P, 200, this.top + 190, { n: 46, speed: 120, hues: GOM[id].hues, life: 2.2, k: 4, s: 3.2, drag: 1.6, grav: -6, tur: 12, ring: true });
  }
  draw(ctx) {
    const k = easeOut(this.k); if (k < 0.002) return; const off = (1 - k) * 520;
    ctx.globalAlpha = 0.72 * k; ctx.fillStyle = '#040817'; ctx.fillRect(-2000, -2000, 4400, 4800); ctx.globalAlpha = 1;
    ctx.save(); ctx.translate(0, off);
    if (this.mode === 'stick') {
      if (this.peel && this.peel.state !== 'placed') { if (this.peel.state === 'stuck' || this.peel.state === 'peeling' || this.peel.state === 'return') { ctx.globalCompositeOperation = 'lighter'; glow(ctx, this.px, 200, 120, GOM[this.type].h, 0.25 * k); ctx.globalCompositeOperation = 'source-over'; } }
      if (this.sheet) { drawBacking(ctx, 200, 200, 326, 106, k); [['cafe', 166], ['pluie', 236], ['chat', 306]].forEach(([id, x], i) => drawSticker(ctx, x, 200, 30, id, { a: k * 0.55, faded: 1, rot: (i - 1) * 0.12 })); }
      else if (this.peel && ['stuck', 'peeling', 'return'].includes(this.peel.state)) drawBacking(ctx, 200, 200, 104, 104, k);
      drawPage(ctx, this.top, { a: k, writeK: this.writeK, except: this.peel ? this.type : undefined, page: this.page });
      if (this.peel) {
        if (this.peel.state === 'free' || this.peel.state === 'fly') { const [sx, sy] = slotOf(this.type); const pulse = 0.5 + 0.5 * Math.sin(G.t * 4); ctx.globalAlpha = 0.5 + pulse * 0.4; ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(sx, this.top + sy, 32 + pulse * 3, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
        this.peel.draw(ctx);
        // l'aide du carnet (celle des scènes se tait sous lui) : au bout de 3 s sans geste, quelques mots et un doigt fantôme qui mime le geste
        const help = (since) => clamp((G.t - since - 3) / 0.8, 0, 1) * (G.touching ? 0 : 1);
        const words = (txt, x, y, a) => { if (a <= 0) return; ctx.globalAlpha = 0.85 * a; ctx.font = '20px Caveat, cursive'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText(txt, x, y); ctx.textAlign = 'left'; ctx.globalAlpha = 1; };
        const pe = this.peel;
        if (pe.state === 'stuck') { const a = help(Math.max(this.t0 + 0.4, this.lastUp || 0)); const ha = pe.hintA, ax = pe.x + Math.cos(ha) * pe.R, ay = pe.y + Math.sin(ha) * pe.R; this.ghost(ctx, a, ax, ay, ax - Math.cos(ha) * 125, ay - Math.sin(ha) * 125); words('Décolle-la', this.px, 296, a); }
        if (pe.state === 'free' && !pe.held) { const a = help(Math.max(this.freeT || 0, this.lastUp || 0)); const [sx, sy] = slotOf(this.type); this.ghost(ctx, a, pe.fx, pe.fy, sx, this.top + sy); words('Colle-la dans le carnet', 200, this.top - 14, a); }
      }
    } else {
      if (this.tab === 'carnet') {
        // la page glisse légèrement quand on la tourne
        const sl = (this.pageK - this.page) * 90; ctx.save(); ctx.translate(-sl, 0); drawPage(ctx, this.top, { a: k * (1 - Math.min(0.6, Math.abs(sl) / 90)), page: this.page }); ctx.restore();
        if (PAGES > 1) { for (let i = 0; i < PAGES; i++) { ctx.globalAlpha = k * (i === this.page ? 0.9 : 0.3); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(200 + (i - (PAGES - 1) / 2) * 14, this.top + 466, i === this.page ? 3 : 2.2, 0, Math.PI * 2); ctx.fill(); }
          ctx.font = '22px Caveat, cursive'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.globalAlpha = k * (this.page > 0 ? 0.7 : 0.15); ctx.fillText('‹', 160, this.top + 473); ctx.globalAlpha = k * (this.page < PAGES - 1 ? 0.7 : 0.15); ctx.fillText('›', 240, this.top + 473); ctx.textAlign = 'left'; ctx.globalAlpha = 1; }
      }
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
      if (this.tab === 'carnet' && SAVE.gom.length && !this.memo && G.t - this.t0 > 1.2) { ctx.font = 'italic 14px "Cormorant Garamond", serif'; ctx.fillStyle = INK; ctx.globalAlpha = k * 0.5 * clamp(G.t - this.t0 - 1.2, 0, 1); ctx.textAlign = 'center'; ctx.fillText('touche une gommette pour t’en souvenir', 200, this.top + 490); ctx.textAlign = 'left'; ctx.globalAlpha = 1; }
      if (this.memo) this.drawMemo(ctx, k);
    }
    ctx.globalCompositeOperation = 'lighter'; this.P.draw(ctx, k); ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }
  /** Doigt fantôme (même trait que l'aide des scènes) : il se pose, glisse de (x0, y0) à (x1, y1), puis s'efface. */
  ghost(ctx, a, x0, y0, x1, y1) {
    if (a <= 0.01) return; const T = (G.t % 2.4) / 2.4; const press = clamp(T / 0.14, 0, 1); const u = easeInOut(clamp((T - 0.14) / 0.6, 0, 1)); const al = a * 0.85 * press * (T < 0.82 ? 1 : 1 - (T - 0.82) / 0.18);
    const x = lerp(x0, x1, u), y = lerp(y0, y1, u); const r = 9 * (1.25 - press * 0.25);
    ctx.globalCompositeOperation = 'lighter'; for (let i = 1; i <= 8; i++) { const uu = u - i * 0.05; if (uu <= 0) break; glow(ctx, lerp(x0, x1, uu), lerp(y0, y1, uu), 5 - i * 0.4, 42, al * 0.3 * (1 - i / 9)); } glow(ctx, x, y, r * 3.4, 42, al * 0.5); ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = al * 0.75; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = al * 0.18; ctx.fillStyle = INK; ctx.fill(); ctx.globalAlpha = 1;
  }
  drawMemo(ctx, k) {
    const M = this.memo; const id = M.id; const u = clamp((G.t - M.t0) / 0.7, 0, 1); const e = easeOut(u); const top = this.top; const t = G.t - M.t0;
    const pg = `M44 ${top + 6} Q44 ${top} 50 ${top} L352 ${top} Q358 ${top} 358 ${top + 8} L356 ${top + 494} Q356 ${top + 500} 350 ${top + 500} L48 ${top + 500} Q42 ${top + 500} 42 ${top + 492} Z`;
    fill(ctx, pg, '#0b1434', k * 0.985 * e); stroke(ctx, pg, { w: 1.2, a: k * 0.5 * e });
    // la gommette se décolle de sa place et vient vivre au milieu de la page
    const x = lerp(M.x, 200, e), y = lerp(M.y, top + 190, e) + Math.sin(t * 1.6) * 4 * e; const R = lerp(30, 66, e);
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, R * 3, GOM[id].h, 0.3 * k * e * (0.8 + 0.2 * Math.sin(t * 2.4))); glow(ctx, x, y, R * 1.3, GOM[id].hues[1] ?? GOM[id].h, 0.18 * k * e); ctx.globalCompositeOperation = 'source-over';
    const sq = 1 + Math.sin(t * 5) * 0.03 * Math.exp(-t * 0.8) + Math.sin(t * 2.1) * 0.015;
    drawSticker(ctx, x, y, R, id, { a: k, rot: Math.sin(t * 1.3) * 0.08, lift: 0.5 * e, sx: sq, sy: 2 - sq });
    if (u < 1) return; const a = k * clamp((G.t - M.t0 - 0.6) / 0.8, 0, 1);
    const lbl = GOM[id].label; ctx.font = '26px Caveat, cursive'; const w = ctx.measureText(lbl).width; handText(ctx, lbl, 200 - w / 2, top + 312, { size: 26, font: 'Caveat', color: INK, a: a * 0.95, seed: 7, jitter: 0.7 });
    ctx.font = 'italic 17px "Cormorant Garamond", serif'; ctx.fillStyle = INK; ctx.textAlign = 'center'; const words = (MEMO[id] || '').split(' '); const lines = []; let cur = '';
    for (const wd of words) { const tt = cur ? cur + ' ' + wd : wd; if (ctx.measureText(tt).width > 250 && cur) { lines.push(cur); cur = wd; } else cur = tt; } if (cur) lines.push(cur);
    lines.forEach((l, i) => { ctx.globalAlpha = a * 0.85 * clamp((G.t - M.t0 - 0.9 - i * 0.35) / 0.6, 0, 1); ctx.fillText(l, 200, top + 350 + i * 22); });
    if (M.date) { ctx.font = 'italic 13px "Cormorant Garamond", serif'; ctx.globalAlpha = a * 0.45; ctx.fillText(dateLabel(M.date), 200, top + 356 + lines.length * 22); }
    if (M.replay) { ctx.font = '19px Caveat, cursive'; ctx.globalAlpha = a * (0.55 + 0.15 * Math.sin(G.t * 2)); ctx.fillText('revivre ce moment', 200, top + 458); ctx.globalAlpha = a * 0.3; ctx.fillRect(150, top + 464, 100, 0.8); }
    ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
}
