// Interface mobile. Principe : deux blocs seulement, tous deux centrés sur la même colonne.
//  · en haut : palier + points d'anomalie (au centre) + réglages, et une « voie » pour les messages ;
//  · en bas  : objectif, énergie, carrousel de pouvoirs (à charger en maintenant), arbre / journal / jour suivant.
// Tous les messages passent par une file unique : jamais deux à la fois, jamais l'un sur l'autre.
// La zone libre entre les deux blocs est mesurée : le moteur 3D y cadre et centre la créature.
import { ICON } from './icons.js';
import { LEVELS, levelOf, levelProgress, POWERS, FAMILIES, upCost, powerPts, MAX_UP, COMBOS, ROOMS, SPIRITS, FUSIONS, TRANSMUTE_COST, chargesFor } from './data.js';
import { OBJ } from './story.js';
import { clamp, damp, fmt, rand, pick } from './util.js';
import { haptic } from './haptics.js';

const $ = (s, el = document) => el.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const PICON = { potion: 'potion', bulles: 'bubble', cristal: 'crystal', transmut: 'sun', murmure: 'curse', sceau: 'moon', reflets: 'eye', malefice: 'crown', ombre: 'shadow', nuee: 'shadow', eclipse: 'eclipse', avaleur: 'star', ralenti: 'hourglass', boucle: 'refresh', arret: 'hourglass', cornes: 'morph', oeil: 'eye', ailes: 'wings', queues: 'tail', levitation: 'orbit', pluie: 'invert', effondrement: 'orbit', felure: 'glitch', eclats: 'shard', dispersion: 'sparkle' };
const famColor = (id) => FAMILIES.find((f) => f.id === id).color;
const NEXT_LABEL = ['Jour suivant', 'Jour suivant', 'Jour suivant', 'Dormir ?', 'Dormir ?', 'Fuir ?'];

export class UI {
  constructor(G) { this.G = G; this.root = $('#ui'); this.shownPts = G.s.pts; this.modal = null; this.sheetOpen = null; this.bubbleT = 0; this.queue = []; this.q = []; this.showing = false; this.crackN = 0; this.lastCharges = null; this.build(); }
  get s() { return this.G.s; } get game() { return this.G.game; } get audio() { return this.G.audio; }

  build() {
    const r = this.root; r.innerHTML = '';
    this.topwrap = h('div', 'topwrap', `<div class="top">
        <button class="lvl glass" aria-label="Palier et journal"><svg class="ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="fg" cx="22" cy="22" r="19"/></svg><b class="ln">1</b></button>
        <div class="pts glass" aria-label="Points d'anomalie"><small class="dl"></small><span class="pv">${ICON.frag}<b>0</b></span></div>
        <button class="ib glass set" aria-label="Paramètres">${ICON.gear}</button>
      </div><div class="lane"></div>`);
    r.appendChild(this.topwrap); this.lane = $('.lane', this.topwrap);
    $('.set', this.topwrap).onclick = () => this.sheet('settings'); $('.lvl', this.topwrap).onclick = () => this.sheet('journal');
    this.stage = h('div', 'stage'); r.appendChild(this.stage);
    this.navL = h('button', 'nav l glass', ICON.chevL); this.navR = h('button', 'nav r glass', ICON.chevR); r.appendChild(this.navL); r.appendChild(this.navR);
    this.navL.onclick = () => this.stepRoom(-1); this.navR.onclick = () => this.stepRoom(1);
    this.bubble = h('div', 'bubble', '<span></span>'); r.appendChild(this.bubble);
    this.bottom = h('div', 'bottom', `<div class="info glass"><span class="rm"></span><i class="sep"></i><span class="ob"></span><b class="on"></b></div>
      <div class="dock glass"><div class="charges"></div><div class="powers"></div><div class="spiritpanel hidden"></div>
        <div class="btns"><button class="db tree" aria-label="Arbre des pouvoirs">${ICON.tree}<small>Arbre</small></button><button class="db jour" aria-label="Journal">${ICON.book}<small>Journal</small></button><button class="db next" aria-label="Journée suivante">${ICON.next}<small>Jour suivant</small></button></div></div>`);
    r.appendChild(this.bottom); this.dock = $('.dock', this.bottom);
    $('.tree', this.bottom).onclick = () => this.sheet('tree'); $('.jour', this.bottom).onclick = () => this.sheet('journal'); $('.next', this.bottom).onclick = () => this.confirmNext();
    this.sheetWrap = h('div', 'sheet-wrap hidden', `<div class="scrim"></div><div class="sheet glass"><div class="grab"></div><header><h2></h2><button class="ib close" aria-label="Fermer">${ICON.close}</button></header><div class="body"></div></div>`);
    r.appendChild(this.sheetWrap); $('.scrim', this.sheetWrap).onclick = () => this.closeSheet(); $('.close', this.sheetWrap).onclick = () => this.closeSheet();
    this.modalWrap = h('div', 'modal-wrap hidden'); r.appendChild(this.modalWrap);
    this.cracks = h('div', 'cracks', this.crackSvg()); document.body.appendChild(this.cracks);
    this.fly = h('div', 'flylayer'); document.body.appendChild(this.fly);
    this.cineEl = h('div', 'cine-text'); document.body.appendChild(this.cineEl);
    this.fadeEl = h('div', 'fade'); document.body.appendChild(this.fadeEl);
    this.crashEl = h('div', 'crashov hidden', `<div><b>${ICON.warn}</b><p>L'application ne répond pas.</p><small>…</small></div>`); document.body.appendChild(this.crashEl);
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => this.layout()); ro.observe(this.bottom); ro.observe($('.top', this.topwrap)); }
    addEventListener('resize', () => setTimeout(() => this.layout(), 60)); setTimeout(() => this.layout(), 50);
  }

  /** Mesure la zone libre (entre le haut et le bas) pour cadrer la créature et placer bulles et messages. */
  layout() {
    const H = innerHeight; const topEl = $('.top', this.topwrap); const topB = this.topwrap.offsetTop + topEl.offsetHeight; const botH = this.bottom.offsetHeight; const botT = H - (parseFloat(getComputedStyle(this.bottom).bottom) || 8) - botH;
    const ft = topB + 6, fb = botT - 6, fh = Math.max(120, fb - ft); const st = this.root.style;
    st.setProperty('--ft', ft + 'px'); st.setProperty('--fh', fh + 'px'); st.setProperty('--mid', ft + fh / 2 + 'px'); this.metrics = { ft, fb, laneB: topB + 62, botT };
    this.G.engine?.setInsets(ft, H - fb);
  }

  // ---------- Rendu ----------
  render() {
    const s = this.s, g = this.game; const L = levelOf(s.xp); document.body.dataset.lv = L;
    $('.ln', this.topwrap).textContent = L; this.ring();
    $('.dl', this.topwrap).textContent = `Jour ${s.day} · ${s.neant ? 'Néant' : LEVELS[L - 1].name}`;
    const open = ROOMS.filter((x) => L >= x.lvl); const multi = open.length > 1 && !s.neant; this.navL.classList.toggle('hidden', !multi); this.navR.classList.toggle('hidden', !multi);
    $('.rm', this.bottom).textContent = ROOMS.find((x) => x.id === s.room)?.name || ''; $('.rm', this.bottom).classList.toggle('hidden', s.neant);
    $('.next small', this.bottom).textContent = NEXT_LABEL[Math.min(5, Math.floor(this.G.dread?.h * 6 || 0))];
    this.objective(); this.renderDock(); this.layout();
  }
  ring() { const L = levelOf(this.s.xp); $('.ring .fg', this.topwrap).style.strokeDashoffset = (119.4 * (1 - (L < 7 ? levelProgress(this.s.xp) : 1))).toFixed(1); }
  stepRoom(d) { const open = ROOMS.filter((x) => levelOf(this.s.xp) >= x.lvl); const i = open.findIndex((x) => x.id === this.s.room); const n = open[(i + d + open.length) % open.length]; this.audio.play('whoosh'); this.game.goRoom(n.id); }
  roomTransition(fn) { this.fadeEl.classList.add('on'); setTimeout(() => { fn(); this.render(); this.fadeEl.classList.remove('on'); }, 330); }

  renderDock() {
    if (this.charge) return; const s = this.s, g = this.game; const L = levelOf(s.xp); const neant = s.neant;
    $('.powers', this.dock).classList.toggle('hidden', neant); $('.spiritpanel', this.dock).classList.toggle('hidden', !neant); $('.info', this.bottom).classList.toggle('hidden', false);
    const total = chargesFor(L), cur = Math.max(0, g.charges()); const lost = this.lastCharges !== null && cur < this.lastCharges; this.lastCharges = cur;
    $('.charges', this.dock).innerHTML = neant ? `<span class="rate">${ICON.sparkle}<b>+${fmt(this.G.spirits?.rate() || 0)}</b>/s</span>` : `<span class="lab">Énergie</span>${Array.from({ length: total }, (_, i) => `<i class="${i < cur ? 'on' : 'off'}${lost && i === cur ? ' lose' : ''}"></i>`).join('')}${cur <= 0 ? '<span class="empty">épuisée</span>' : ''}`;
    $('.next', this.bottom).classList.toggle('pulse', !neant && cur <= 0);
    if (neant) return this.renderSpiritPanel();
    const pw = $('.powers', this.dock); const sl = pw.scrollLeft; pw.innerHTML = '';
    const list = POWERS.filter((p) => g.owned(p.id)); const fresh = s.today.uses === 0 && Object.keys(s.discovered).length === 0;
    list.forEach((p, i) => {
      const up = s.owned[p.id]; const used = s.today.used.includes(p.id); const first = !s.discovered[p.id];
      const b = h('button', `pw${used ? ' used' : ''}${first ? ' fresh' : ''}${cur <= 0 ? ' dry' : ''}${fresh && i === 0 ? ' nudge' : ''}`, `<span class="frame"><span class="ico" style="--fc:${famColor(p.fam)}">${ICON[PICON[p.id]]}${up ? `<i class="up">${'★'.repeat(up)}</i>` : ''}</span></span><small>${esc(p.name)}</small><em>${ICON.frag}${fmt(powerPts(p, up) * (first ? 2 : 1))}</em>`);
      b.setAttribute('aria-label', p.name); this.bindPower(b, p.id); pw.appendChild(b);
    });
    if (!list.length) pw.appendChild(h('p', 'empty', 'Aucun pouvoir. Ouvre l\'arbre.')); pw.scrollLeft = sl;
    const buyable = POWERS.some((p) => L >= p.lvl && (!g.owned(p.id) ? s.pts >= p.cost : s.owned[p.id] < MAX_UP && s.pts >= upCost(p, s.owned[p.id]))); $('.tree', this.bottom).classList.toggle('pulse', buyable);
  }
  /** Tap = pouvoir normal. Maintenir = charger : plus c'est long, plus ça rapporte ; au maximum, « Parfait » ×1,5. */
  bindPower(btn, id) {
    let sx = 0, sy = 0;
    btn.addEventListener('pointerdown', (e) => { if (this.game.busy > 0 || this.blocking()) return; sx = e.clientX; sy = e.clientY; this.charge = { id, btn, t0: performance.now(), tick: 0, ready: false }; btn.classList.add('charging'); this.chargeLoop(); });
    btn.addEventListener('pointermove', (e) => { if (this.charge && Math.hypot(e.clientX - sx, e.clientY - sy) > 12) this.endCharge(btn, true); });
    btn.addEventListener('pointerup', () => this.endCharge(btn, false)); btn.addEventListener('pointercancel', () => this.endCharge(btn, true)); btn.addEventListener('pointerleave', () => this.endCharge(btn, true));
  }
  endCharge(btn, cancel) {
    const c = this.charge; if (!c || c.btn !== btn) return; this.charge = null; btn.classList.remove('charging', 'ready'); btn.style.setProperty('--p', '0%'); this.G.cre.shiver = 0; if (cancel) return;
    const ch = clamp((performance.now() - c.t0 - 120) / 650); this.press(btn); this.game.use(c.id, { charge: ch });
    if (ch < 0.1 && !this.s.hintCharge && this.s.today.uses <= 1) { this.s.hintCharge = true; setTimeout(() => this.hint('Astuce : maintiens une carte pour la charger. Relâche à fond : « Parfait » ×1,5 !', 5200), 2600); }
  }
  chargeLoop() {
    if (this.chargeRAF) return; const f = () => { const c = this.charge; if (!c) { this.chargeRAF = 0; return; } const k = clamp((performance.now() - c.t0 - 120) / 650); c.btn.style.setProperty('--p', (k * 100).toFixed(1) + '%'); this.G.cre.shiver = k * 0.9;
      const n = Math.floor(k * 6); if (n > c.tick) { c.tick = n; haptic('tick'); this.audio.play('tickc', { k }); this.G.cre.kick(0.8); }
      if (k >= 1 && !c.ready) { c.ready = true; c.btn.classList.add('ready'); this.audio.play('ready'); haptic('strong'); const p = this.G.cre.headWorld(); this.G.engine.particles.burst(p, 18, { shape: 'star', color: [0xffe36b, 0xffffff], speed: 2.6, life: 0.8, size: 0.26 }); }
      this.chargeRAF = requestAnimationFrame(f); }; this.chargeRAF = requestAnimationFrame(f);
  }
  /** Pendant une animation de pouvoir, l'interface s'écarte pour laisser toute la place à la scène. */
  busy(sec) { document.body.classList.add('acting'); clearTimeout(this.busyT); this.busyT = setTimeout(() => { document.body.classList.remove('acting'); this.renderDock(); }, sec * 1000); }
  press(b) { b.classList.remove('press'); void b.offsetWidth; b.classList.add('press'); haptic('tick'); }
  pulseNext() { const b = $('.next', this.bottom); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }

  // ---------- Esprits (Néant) ----------
  renderSpiritPanel() {
    const p = $('.spiritpanel', this.dock); const sel = this.selSpirit; const cost = Math.round(TRANSMUTE_COST * Math.pow(1.5, this.s.cycle - 1));
    p.innerHTML = sel ? `<div class="sp-info"><i style="--sc:${sel.color}"></i><div><b>${esc(sel.name)}</b><small>${esc(sel.trait)} · +${sel.rate}/s</small></div></div><button class="btn small tr">${ICON.refresh}<span>Transmuter · ${fmt(cost)}</span></button>` : `<p class="sp-hint">${ICON.merge}<span>Glisse un esprit sur un autre pour les fusionner. Touche-en un pour le voir.</span></p>`;
    const b = $('.tr', p); if (b) { b.onclick = () => this.game.transmuteSelected(); if (!['joie', 'peur', 'colere', 'tendresse', 'memoire', 'chimere'].includes(Object.keys(SPIRITS).find((k) => SPIRITS[k].name === sel.name))) b.classList.add('disabled'); }
  }
  spiritInfo(sel) { this.selSpirit = sel; if (this.s.neant) this.renderSpiritPanel(); }
  heartFound(onYes) { this.card({ kind: 'event', icon: 'heart', title: 'Le Cœur originel', text: 'Toutes les lumières sont réunies. Tu peux le recomposer, tel qu\'il était au premier jour. Tout recommencera. Mais il se souviendra. Et il sera pire. (Les points rapportés seront plus élevés.)', choices: [{ label: 'Le recomposer', run: onYes }, { label: 'Garder les esprits', ghost: true }] }); }

  // ---------- Points ----------
  flyPoints(n, x, y, label) {
    const tgt = $('.pv svg', this.topwrap).getBoundingClientRect(); const tx = tgt.left + tgt.width / 2, ty = tgt.top + tgt.height / 2; const crowded = this.fly.children.length > 36; const count = crowded ? 1 : Math.min(10, 2 + Math.floor(Math.log10(n + 1) * 2)); let left = n; this.pending = (this.pending || 0) + n;
    const lab = h('div', 'fpop', `+${fmt(n)}${label ? `<small>${esc(label)}</small>` : ''}`); lab.style.left = `${clamp(x, 50, innerWidth - 50)}px`; lab.style.top = `${clamp(y, 150, innerHeight - 250)}px`; this.fly.appendChild(lab); setTimeout(() => lab.remove(), 1300);
    for (let i = 0; i < count; i++) { const share = i === count - 1 ? left : Math.floor(n / count); left -= share; const e = h('i', 'gem', ICON.frag); const sx = x + rand(-40, 40), sy = y + rand(-30, 20); e.style.transform = `translate(${sx}px,${sy}px) scale(0.4)`; this.fly.appendChild(e);
      setTimeout(() => { e.style.transition = `transform ${0.55 + i * 0.04}s cubic-bezier(.5,-0.4,.7,1), opacity .2s ${0.5 + i * 0.04}s`; e.style.transform = `translate(${tx}px,${ty}px) scale(0.9)`; e.style.opacity = '0'; }, 30 + i * 45);
      setTimeout(() => { e.remove(); this.pending = Math.max(0, (this.pending || 0) - share); this.bumpPts(); this.audio.play('star'); haptic('tick'); }, 620 + i * 85); }
  }
  bumpPts() { const el = $('.pts', this.topwrap); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  tickPoints() {}
  tick(dt) {
    if (!this.flying()) this.pending = 0; const tgt = this.s.pts - (this.pending || 0); this.shownPts = Math.abs(this.shownPts - tgt) < 0.5 ? tgt : damp(this.shownPts, tgt, 9, dt); $('.pv b', this.topwrap).textContent = fmt(this.shownPts);
    if (this.bubbleT > 0) { this.bubbleT -= dt; if (this.bubbleT <= 0) this.bubble.classList.remove('on'); }
    this.slowT = (this.slowT || 0) + dt; if (this.slowT > 0.6) { this.slowT = 0; this.ring(); this.layout(); if (this.s.neant) { const r = $('.charges .rate b', this.dock); if (r) r.textContent = '+' + fmt(this.G.spirits.rate()); } }
  }
  flying() { return this.fly.querySelector('.gem'); }

  // ---------- Objectif ----------
  objective() { const g = this.game; const [a, b] = g.objProgress(); const done = this.s.today.objDone; const o = $('.info', this.bottom); o.classList.toggle('done', done); $('.ob', o).innerHTML = `${ICON.target}${esc(g.objText())}`; $('.on', o).textContent = done ? '✓' : `${Math.min(a, b)}/${b}`; $('.sep', o).style.display = this.s.neant ? 'none' : ''; }

  // ---------- Bulle (près de la créature, toujours entre le haut et le bas) ----------
  say(text, mood = 'neutral', at) {
    if (!text) return; const span = $('span', this.bubble); this.bubble.className = `bubble on m-${mood}${this.stageBusy ? ' hid' : ''}`; span.textContent = ''; this.bubbleAt = at || null;
    const chars = [...text]; let i = 0; clearInterval(this.typeT); this.audio.voice(mood === 'creepy' ? 'neutral' : 'happy', Math.min(6, 1 + Math.ceil(chars.length / 9)));
    this.typeT = setInterval(() => { span.textContent += chars[i++] || ''; if (i >= chars.length) clearInterval(this.typeT); }, mood === 'creepy' ? 48 : 26); this.bubbleT = 2.4 + chars.length * (mood === 'creepy' ? 0.08 : 0.055);
  }
  updateBubble(p) {
    if (!this.bubble.classList.contains('on') || !this.metrics) return; const a = this.bubbleAt || p; const bw = this.bubble.offsetWidth, bh = this.bubble.offsetHeight; const x = clamp(a.x - bw / 2, 10, innerWidth - bw - 10);
    const y = clamp(a.y - bh - 16, this.metrics.laneB, Math.max(this.metrics.laneB, this.metrics.botT - bh - 70)); this.bubble.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; this.bubble.style.setProperty('--tx', `${clamp(a.x - x, 18, bw - 18).toFixed(0)}px`);
  }

  // ---------- Messages : une seule file, un seul à la fois ----------
  push(it) { if (!it.big) { this.q = this.q.filter((x) => x.big || x.html !== it.html); if (this.q.filter((x) => !x.big).length > 2) this.q = this.q.filter((x) => x.big); } this.q.push(it); this.pump(); }
  pump() {
    if (this.showing || !this.q.length) return; const it = this.q.shift(); this.showing = true; const el = it.big ? this.stage : this.lane; el.innerHTML = it.html; el.className = (it.big ? 'stage ' : 'lane ') + (it.cls || ''); void el.offsetWidth; el.classList.add('go');
    const small = !it.big && this.metrics && this.metrics.fb - this.metrics.ft < 330; this.stageBusy = !!it.big || !!small; if (this.stageBusy) this.bubble.classList.add('hid');
    setTimeout(() => { el.classList.remove('go'); el.classList.add('out'); setTimeout(() => { el.innerHTML = ''; el.className = it.big ? 'stage' : 'lane'; this.showing = false; this.stageBusy = false; this.bubble.classList.remove('hid'); this.pump(); }, 260); }, it.dur);
  }
  toast(text, icon) { this.push({ html: `${icon && ICON[icon] ? ICON[icon] : ''}<span>${esc(text)}</span>`, cls: 'toast', dur: 2400 }); }
  hint(text, ms = 4500) { this.push({ html: `<span>${esc(text)}</span>`, cls: 'hint', dur: ms }); }
  discovery(name, fam) { this.push({ html: `${ICON.sparkle}<div><small>Découverte · ${esc(fam)}</small><b>${esc(name)}</b></div>`, cls: 'disc', dur: 2800 }); }
  banner(title, sub, tone = '') { this.push({ big: true, html: `<b>${esc(title)}</b><span>${esc(sub)}</span>`, cls: tone, dur: 2500 }); }
  combo(name, first) { this.banner(first ? 'Combinaison !' : 'Combo', name, 'combo'); }
  chain(n, mult) { this.push({ html: `${ICON.merge}<span>Chaîne ×${n} · points ×${mult.toFixed(1).replace('.', ',')}</span>`, cls: 'chain', dur: 1500 }); this.audio.play('chain', { n }); }
  cine(on) { document.body.classList.toggle('cine', on); if (!on) this.cineEl.classList.remove('on'); }
  cineText(t) { const e = this.cineEl; e.classList.remove('on'); setTimeout(() => { e.textContent = t; e.classList.add('on'); }, 300); }
  blocking() { return !!this.modal || !!this.sheetOpen || document.body.classList.contains('cine') || document.body.classList.contains('scare'); }

  // ---------- Effets d'interface d'horreur ----------
  crackSvg() {
    let a = 11; const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; let paths = '';
    [[30, 36], [72, 60], [50, 16]].forEach((c, i) => { let d = ''; for (let k = 0; k < 9; k++) { let ang = (k / 9) * 6.283 + rnd() * 0.5, x = c[0], y = c[1]; d += `M${x} ${y}`; const len = (12 + rnd() * 42) * (i === 0 ? 1.15 : 1); for (let j = 0; j < 5; j++) { ang += (rnd() - 0.5) * 0.9; x += Math.cos(ang) * (len / 5); y += Math.sin(ang) * (len / 5) * 1.7; d += `L${x.toFixed(1)} ${y.toFixed(1)}`; } } paths += `<path class="cr c${i + 1}" d="${d}"/>`; });
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${paths}</svg>`;
  }
  setCracks(n) { this.crackN = n; this.cracks.className = `cracks c${n}`; }
  addCrack() { this.setCracks(Math.min(3, this.crackN + 1)); this.audio.play('crack'); }
  /** Les libellés se brouillent et l'interface tremble : il s'invite dans les boutons. */
  corrupt(sec = 1.2) {
    this.root.classList.add('corrupt'); const els = [...this.root.querySelectorAll('.pw small, .db small, .rm, .ob, .charges .lab')]; const orig = els.map((e) => e.textContent); const words = ['REGARDE', 'ICI', 'NON', 'AIDE', 'TU ES LÀ', 'SORS', '…', 'MOI', 'VIENS', 'ENCORE'];
    const iv = setInterval(() => els.forEach((e) => { if (Math.random() < 0.45) e.textContent = pick(words); }), 90);
    setTimeout(() => { clearInterval(iv); els.forEach((e, i) => { if (e.isConnected) e.textContent = orig[i]; }); this.root.classList.remove('corrupt'); }, sec * 1000);
  }
  /** Faux plantage : écran noir, message d'erreur, silence. */
  crash(sec = 1.5) { const e = this.crashEl; e.classList.remove('hidden'); setTimeout(() => e.classList.add('hidden'), sec * 1000); }

  // ---------- Cartes ----------
  card({ kind = 'event', title, text, html, choices = [{ label: 'Continuer' }], icon }) {
    if (this.modal) { this.queue.push(arguments[0]); return; }
    const w = this.modalWrap; w.innerHTML = ''; w.className = `modal-wrap k-${kind}`; this.modal = kind;
    const c = h('div', 'card glass', `<div class="cicon">${ICON[icon || 'sparkle']}</div><h3>${esc(title)}</h3>${html || `<p>${esc(text)}</p>`}`); const row = h('div', 'choices');
    for (const ch of choices) { const b = h('button', `btn${ch.ghost ? ' ghost' : ''}`, `<span>${esc(ch.label)}</span>`); b.onclick = () => { haptic('soft'); this.audio.play('tap'); this.closeCard(); ch.run?.(); }; row.appendChild(b); }
    c.appendChild(row); w.appendChild(c); requestAnimationFrame(() => w.classList.add('on')); this.audio.play('open');
  }
  closeCard() { const w = this.modalWrap; w.classList.remove('on'); this.modal = null; setTimeout(() => { if (!this.modal) w.className = 'modal-wrap hidden'; const n = this.queue.shift(); if (n) this.card(n); }, 260); }
  confirmNext() {
    if (this.blocking() || this.game.busy > 0) return; this.audio.play('tap'); const ch = this.game.charges();
    this.card({ kind: 'confirm', icon: 'moon', title: 'Passer à la journée suivante ?', html: `<p>${ch > 0 && !this.s.neant ? `Il te reste ${ch} énergie${ch > 1 ? 's' : ''} occulte${ch > 1 ? 's' : ''}. Elles ne se gardent pas.` : 'La nuit va tomber sur la maison.'}</p>`, choices: [{ label: 'Bonne nuit', run: () => this.game.nextDay() }, { label: 'Pas encore', ghost: true }] });
  }
  dayIntro({ day, title, text, notes, objective, level }, onDone) {
    const w = this.modalWrap; this.modal = 'day'; w.innerHTML = ''; w.className = 'modal-wrap k-day';
    const c = h('div', 'dayintro', `<small class="kicker">${esc(level)}</small><h1>Jour ${day}</h1><h2>${esc(title)}</h2><p class="story"></p>${notes.map((n) => `<p class="note">${ICON.sparkle}<span>${esc(n)}</span></p>`).join('')}<div class="dobj">${ICON.target}<span>${esc(objective)}</span></div><button class="btn big">${ICON.sun}<span>Commencer</span></button>`);
    w.appendChild(c); requestAnimationFrame(() => w.classList.add('on'));
    const p = $('.story', c); const chars = [...text]; let i = 0; const typ = setInterval(() => { p.textContent += chars[i++] || ''; if (i >= chars.length) clearInterval(typ); }, 20);
    $('.btn', c).onclick = () => { clearInterval(typ); p.textContent = text; haptic('soft'); this.audio.unlock(); w.classList.remove('on'); this.modal = null; setTimeout(() => { if (!this.modal) w.className = 'modal-wrap hidden'; onDone?.(); const n = this.queue.shift(); if (n) this.card(n); }, 420); };
  }
  summary(sm, onNext) {
    const w = this.modalWrap; this.modal = 'summary'; w.innerHTML = ''; w.className = 'modal-wrap k-summary';
    const c = h('div', 'card glass summary', `<div class="cicon">${ICON.moon}</div><h3>Fin du jour ${sm.day}</h3><ul class="srows"><li>${ICON.frag}<span>Points gagnés</span><b>+${fmt(sm.gained)}</b></li><li>${ICON.sparkle}<span>Pouvoirs utilisés</span><b>${sm.uses}</b></li><li>${ICON.merge}<span>Combinaisons</span><b>${sm.combos}</b></li><li>${ICON.eye}<span>Anomalies absorbées</span><b>${sm.anoms}</b></li></ul><p class="sobj ${sm.objDone ? 'ok' : ''}">${ICON.target} ${esc(sm.obj)} — ${sm.objDone ? 'accompli' : 'manqué'}</p><button class="btn big">${ICON.moon}<span>Dormir jusqu'au jour ${sm.day + 1}</span></button>`);
    w.appendChild(c); requestAnimationFrame(() => w.classList.add('on'));
    $('.btn', c).onclick = () => { haptic('soft'); w.classList.remove('on'); this.modal = null; this.fadeEl.classList.add('on', 'night'); setTimeout(() => { w.className = 'modal-wrap hidden'; onNext(); setTimeout(() => this.fadeEl.classList.remove('on', 'night'), 250); }, 650); };
  }
  levelUp(L, name, news, onDone) {
    const w = this.modalWrap; if (this.modal) { this.queue.push({ kind: 'event', title: `Palier ${L} — ${name}`, text: news }); onDone?.(); return; } this.modal = 'level'; w.innerHTML = ''; w.className = `modal-wrap k-level lv${L}`;
    const c = h('div', 'levelup', `<small class="kicker">Nouveau palier</small><div class="lvnum">${L}</div><h1>${esc(name)}</h1><p>${esc(news)}</p><button class="btn big">${ICON.sparkle}<span>Continuer</span></button>`); w.appendChild(c); requestAnimationFrame(() => w.classList.add('on'));
    $('.btn', c).onclick = () => { haptic('soft'); w.classList.remove('on'); this.modal = null; setTimeout(() => { if (!this.modal) w.className = 'modal-wrap hidden'; onDone?.(); const n = this.queue.shift(); if (n) this.card(n); }, 420); };
  }
  warning(onGo) {
    const w = this.modalWrap; this.modal = 'warn'; w.innerHTML = ''; w.className = 'modal-wrap k-warn on';
    const c = h('div', 'warncard', `<div class="cicon">${ICON.warn}</div><small class="kicker">Avertissement</small><h1>LITTLE MONSTER<br><span>Hardcore</span></h1><p>Ce jeu a l'air tout mignon. Il ne le reste pas.</p><ul><li>Horreur psychologique, de plus en plus oppressante</li><li>Sursauts et bruits soudains, murmures, silences</li><li>Flashs lumineux, distorsions et effets de glitch</li><li>Une créature qui se déforme. Aucune violence réaliste.</li></ul><button class="btn big">${ICON.play}<span>J'ai compris, commencer</span></button><small class="tip">Casque conseillé. L'intensité se règle dans les paramètres.</small>`);
    w.appendChild(c); $('.btn', c).onclick = () => { haptic('strong'); this.audio.unlock(); w.classList.remove('on'); this.modal = null; setTimeout(() => { w.className = 'modal-wrap hidden'; onGo(); }, 450); };
  }

  // ---------- Feuilles ----------
  sheet(name) { if (this.modal || document.body.classList.contains('cine')) return; this.sheetOpen = name; this.audio.play('open'); haptic('soft'); const w = this.sheetWrap; w.classList.remove('hidden'); requestAnimationFrame(() => w.classList.add('on')); $('h2', w).textContent = { tree: 'Arbre des pouvoirs', journal: 'Journal des découvertes', settings: 'Paramètres' }[name]; this.fillSheet(name); }
  closeSheet() { if (!this.sheetOpen) return; const w = this.sheetWrap; w.classList.remove('on'); this.sheetOpen = null; this.audio.play('close'); setTimeout(() => { if (!this.sheetOpen) w.classList.add('hidden'); }, 320); this.renderDock(); }
  fillSheet(name) { const b = $('.body', this.sheetWrap); const st = b.scrollTop; b.innerHTML = ''; this[`fill_${name}`](b); b.scrollTop = st; }

  fill_tree(b) {
    const s = this.s, g = this.game; const L = levelOf(s.xp);
    b.appendChild(h('p', 'lead', `${ICON.frag}<span>${fmt(s.pts)} points d'anomalie à dépenser. Chaque pouvoir s'améliore 3 fois : il rapporte plus et son effet s'intensifie.</span>`));
    for (const f of FAMILIES) {
      const sec = h('section', 'fam'); sec.style.setProperty('--fc', f.color); sec.innerHTML = `<h4>${ICON[f.icon]}<span>${esc(f.name)}</span></h4>`; const row = h('div', 'nodes');
      for (const p of POWERS.filter((x) => x.fam === f.id)) {
        const own = g.owned(p.id); const up = s.owned[p.id] ?? -1; const locked = L < p.lvl; const max = own && up >= MAX_UP; const cost = own ? upCost(p, up) : p.cost; const can = !locked && !max && s.pts >= cost;
        const n = h('div', `node${own ? ' own' : ''}${locked ? ' locked' : ''}${can ? ' can' : ''}`);
        n.innerHTML = `<span class="ico" style="--fc:${f.color}">${locked ? ICON.lock : ICON[PICON[p.id]]}</span><div class="nt"><b>${locked ? '???' : esc(p.name)}</b><small>${locked ? `Palier ${p.lvl} · ${LEVELS[p.lvl - 1].name}` : esc(p.desc)}</small>${own ? `<span class="stars">${'★'.repeat(up)}${'☆'.repeat(MAX_UP - up)}</span>` : ''}</div>`;
        if (!locked) { const btn = h('button', `buy${can ? '' : ' poor'}`, max ? 'Max' : `<span>${ICON.frag}${cost === 0 ? 'Offert' : fmt(cost)}</span><small>${own ? 'Améliorer' : 'Éveiller'}</small>`); if (!max) btn.onclick = () => { if (g.buy(p.id)) { this.G.engine.flash(f.color, 0.35); this.toast(own ? `${p.name} amélioré` : `Nouveau pouvoir : ${p.name}`, PICON[p.id]); n.classList.add('bought'); setTimeout(() => this.fillSheet('tree'), 260); } else { this.audio.play('deny'); n.classList.remove('nope'); void n.offsetWidth; n.classList.add('nope'); } }; n.appendChild(btn); }
        row.appendChild(n);
      }
      sec.appendChild(row); b.appendChild(sec);
    }
  }
  fill_journal(b) {
    const s = this.s; const nDisc = Object.keys(s.discovered).length; const nCombo = Object.keys(s.combos).length;
    b.appendChild(h('div', 'stats3', `<div><b>${nDisc}<small>/25</small></b><span>Pouvoirs</span></div><div><b>${nCombo}<small>/${COMBOS.length}</small></b><span>Combinaisons</span></div><div><b>${s.features.filter((f) => f !== 'malefice').length}<small>/4</small></b><span>Transformations</span></div>`));
    const combos = h('section', 'jsec', `<h4>Combinaisons</h4>`); const cg = h('div', 'chips'); for (const c of COMBOS) { const on = s.combos[c.id]; cg.appendChild(h('span', `chip${on ? ' on' : ''}`, on ? `${ICON.merge}${esc(c.name)}` : `${ICON.lock}???`)); } combos.appendChild(cg); b.appendChild(combos);
    if (s.neant || Object.keys(s.fusions).length) { const fz = h('section', 'jsec', '<h4>Fusions d\'esprits</h4>'); const fg = h('div', 'chips'); for (const [a, c, r] of FUSIONS) { const on = s.fusions[r]; fg.appendChild(h('span', `chip${on ? ' on' : ''}`, on ? `<i style="--sc:${SPIRITS[r].color}"></i>${esc(SPIRITS[a].name)} + ${esc(SPIRITS[c].name)} → ${esc(SPIRITS[r].name)}` : `${ICON.lock}???`)); } fz.appendChild(fg); b.appendChild(fz); }
    const log = h('section', 'jsec log', '<h4>Chronique</h4>'); const by = {}; for (const e of s.journal) (by[e.day] ||= []).push(e);
    const days = Object.keys(by).map(Number).sort((a, c) => c - a); if (!days.length) log.appendChild(h('p', 'lead', 'Rien encore. Ce que tu feras ici sera noté.'));
    for (const d of days) log.appendChild(h('div', 'lday', `<h5>Jour ${d}</h5>${by[d].map((e) => `<p class="k-${e.kind}">${esc(e.text)}</p>`).join('')}`));
    b.appendChild(log);
  }
  fill_settings(b) {
    const m = this.G.meta.settings; const save = () => { this.G.saveMeta(); this.G.applySettings(); };
    const slider = (label, icon, key) => { const r = h('label', 'srow', `${ICON[icon]}<span>${label}</span><input type="range" min="0" max="100" value="${Math.round(m[key] * 100)}">`); $('input', r).oninput = (e) => { m[key] = e.target.value / 100; save(); }; $('input', r).onchange = () => this.audio.play('star'); return r; };
    const toggle = (label, icon, key) => { const r = h('label', 'srow', `${ICON[icon]}<span>${label}</span><input type="checkbox" ${m[key] ? 'checked' : ''}>`); $('input', r).onchange = (e) => { m[key] = e.target.checked; save(); }; return r; };
    b.appendChild(slider('Musique', 'music', 'music')); b.appendChild(slider('Effets sonores', 'sound', 'sfx')); b.appendChild(toggle('Vibrations', 'vibrate', 'haptics')); b.appendChild(toggle('Secousses et flashs', 'motion', 'motion'));
    const hz = h('label', 'srow', `${ICON.eye}<span>Intensité de l'horreur</span><select><option value="doux">Douce (sans sursauts)</option><option value="normal">Modérée</option><option value="cauchemar">Cauchemar</option></select>`); $('select', hz).value = m.horror || 'cauchemar'; $('select', hz).onchange = (e) => { m.horror = e.target.value; save(); }; b.appendChild(hz);
    const q = h('label', 'srow', `${ICON.sparkle}<span>Qualité graphique</span><select><option value="auto">Automatique</option><option value="high">Haute</option><option value="low">Économie</option></select>`); $('select', q).value = m.quality; $('select', q).onchange = (e) => { m.quality = e.target.value; save(); }; b.appendChild(q);
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    b.appendChild(h('div', 'info', `${ICON.home}<p>${standalone ? 'Installé : le jeu fonctionne hors connexion.' : /iPhone|iPad/.test(navigator.userAgent) ? 'Pour l\'installer : Partager → « Sur l\'écran d\'accueil ». Il fonctionnera hors connexion.' : 'Pour l\'installer : menu du navigateur → « Installer l\'application ».'}</p>`));
    if (this.G.installPrompt) { const ib = h('button', 'btn small', 'Installer'); ib.onclick = () => { this.G.installPrompt.prompt(); this.G.installPrompt = null; ib.remove(); }; b.lastChild.appendChild(ib); }
    const reset = h('button', 'btn danger', `${ICON.refresh}<span>Recommencer une nouvelle partie</span>`); reset.onclick = () => { this.closeSheet(); setTimeout(() => this.card({ kind: 'confirm', icon: 'warn', title: 'Tout recommencer ?', text: 'Toute la progression sera effacée.', choices: [{ label: 'Effacer et recommencer', run: () => this.G.restart() }, { label: 'Annuler', ghost: true }] }), 340); }; b.appendChild(reset);
    b.appendChild(h('p', 'credits', `LITTLE MONSTER · Hardcore — un jeu d'Auguste Foucard.<br>Rendu 3D Three.js, sons générés en direct. Cycle ${this.s.cycle}.`));
  }
}
