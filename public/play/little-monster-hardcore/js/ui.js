// Interface mobile : palier + expérience, points d'anomalie, réglages ; en bas les pouvoirs, l'arbre, le journal
// et la journée suivante. Feuilles, cartes, bulles, compteurs animés et transitions.
import { ICON } from './icons.js';
import { LEVELS, levelOf, levelProgress, POWERS, powerById, FAMILIES, upCost, powerPts, MAX_UP, COMBOS, ROOMS, SPIRITS, FUSIONS, TRANSMUTE_COST } from './data.js';
import { clamp, damp, fmt, rand } from './util.js';
import { haptic } from './haptics.js';

const $ = (s, el = document) => el.querySelector(s);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const PICON = { potion: 'potion', bulles: 'bubble', cristal: 'crystal', transmut: 'sun', murmure: 'curse', sceau: 'moon', reflets: 'eye', malefice: 'crown', ombre: 'shadow', nuee: 'shadow', eclipse: 'eclipse', avaleur: 'star', ralenti: 'hourglass', boucle: 'refresh', arret: 'hourglass', cornes: 'morph', oeil: 'eye', ailes: 'wings', queues: 'tail', levitation: 'orbit', pluie: 'invert', effondrement: 'orbit', felure: 'glitch', eclats: 'shard', dispersion: 'sparkle' };
const famColor = (id) => FAMILIES.find((f) => f.id === id).color;

export class UI {
  constructor(G) { this.G = G; this.root = $('#ui'); this.shownPts = G.s.pts; this.modal = null; this.sheetOpen = null; this.fam = 'all'; this.bubbleT = 0; this.queue = []; this.build(); }
  get s() { return this.G.s; } get game() { return this.G.game; } get audio() { return this.G.audio; }

  build() {
    const r = this.root; r.innerHTML = '';
    this.top = h('div', 'top', `<button class="lvl glass" aria-label="Palier"><svg class="ring" viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"/><circle class="fg" cx="22" cy="22" r="19"/></svg><b class="ln">1</b></button>
      <div class="lvtxt"><b class="lname">Innocence</b><small class="lxp"></small></div>
      <div class="pts glass" aria-label="Points d'anomalie">${ICON.frag}<b>0</b></div>
      <button class="ib glass set" aria-label="Paramètres">${ICON.gear}</button>`);
    r.appendChild(this.top); $('.set', this.top).onclick = () => this.sheet('settings'); $('.lvl', this.top).onclick = () => this.sheet('journal');
    this.daybar = h('div', 'daybar', `<div class="dayl glass"><b class="dnum"></b><span class="room"></span></div><div class="obj glass"></div>`); r.appendChild(this.daybar);
    this.navL = h('button', 'nav l glass', ICON.chevL); this.navR = h('button', 'nav r glass', ICON.chevR); r.appendChild(this.navL); r.appendChild(this.navR);
    this.navL.onclick = () => this.stepRoom(-1); this.navR.onclick = () => this.stepRoom(1);
    this.bubble = h('div', 'bubble', '<span></span>'); r.appendChild(this.bubble);
    this.dock = h('div', 'dock glass'); r.appendChild(this.dock);
    this.dock.innerHTML = `<div class="dhead"><div class="charges"></div><span class="sp"></span><button class="db tree" aria-label="Arbre des pouvoirs">${ICON.tree}<small>Arbre</small></button><button class="db jour" aria-label="Journal">${ICON.book}<small>Journal</small></button><button class="db next" aria-label="Journée suivante">${ICON.next}<small>Jour suivant</small></button></div><div class="famtabs"></div><div class="powers"></div><div class="spiritpanel hidden"></div>`;
    $('.tree', this.dock).onclick = () => this.sheet('tree'); $('.jour', this.dock).onclick = () => this.sheet('journal'); $('.next', this.dock).onclick = () => this.confirmNext();
    for (const k of ['toast', 'hint', 'banner', 'disc']) { this[k + 'El'] = h('div', `${k} hidden`); r.appendChild(this[k + 'El']); }
    this.sheetWrap = h('div', 'sheet-wrap hidden', `<div class="scrim"></div><div class="sheet glass"><div class="grab"></div><header><h2></h2><button class="ib close" aria-label="Fermer">${ICON.close}</button></header><div class="body"></div></div>`);
    r.appendChild(this.sheetWrap); $('.scrim', this.sheetWrap).onclick = () => this.closeSheet(); $('.close', this.sheetWrap).onclick = () => this.closeSheet();
    this.modalWrap = h('div', 'modal-wrap hidden'); r.appendChild(this.modalWrap);
    this.fly = h('div', 'flylayer'); document.body.appendChild(this.fly);
    this.cineEl = h('div', 'cine-text'); document.body.appendChild(this.cineEl);
    this.fadeEl = h('div', 'fade'); document.body.appendChild(this.fadeEl);
  }

  // ---------- Rendu ----------
  render() {
    const s = this.s, g = this.game; const L = levelOf(s.xp); document.body.dataset.lv = L;
    $('.ln', this.top).textContent = L; $('.lname', this.top).textContent = LEVELS[L - 1].name;
    $('.ring .fg', this.top).style.strokeDashoffset = (119.4 * (1 - (L < 7 ? levelProgress(s.xp) : 1))).toFixed(1);
    $('.lxp', this.top).textContent = L < 7 ? `${fmt(s.xp)} / ${fmt(LEVELS[L].min)}` : `${fmt(s.xp)} · Néant`;
    $('.dnum', this.daybar).textContent = `Jour ${s.day}`; $('.room', this.daybar).textContent = ROOMS.find((x) => x.id === s.room)?.name || '';
    const open = ROOMS.filter((x) => L >= x.lvl); this.navL.classList.toggle('hidden', open.length < 2 || s.neant); this.navR.classList.toggle('hidden', open.length < 2 || s.neant);
    this.objective(); this.renderDock(); this.tickPoints(true);
  }
  stepRoom(d) { const open = ROOMS.filter((x) => levelOf(this.s.xp) >= x.lvl); const i = open.findIndex((x) => x.id === this.s.room); const n = open[(i + d + open.length) % open.length]; this.audio.play('whoosh'); this.game.goRoom(n.id); }
  roomTransition(fn) { this.fadeEl.classList.add('on'); setTimeout(() => { fn(); this.render(); this.fadeEl.classList.remove('on'); }, 330); }
  renderDock() {
    const s = this.s, g = this.game; const L = levelOf(s.xp); const neant = s.neant;
    $('.famtabs', this.dock).classList.toggle('hidden', neant); $('.powers', this.dock).classList.toggle('hidden', neant); $('.spiritpanel', this.dock).classList.toggle('hidden', !neant);
    const ch = g.charges(); $('.charges', this.dock).innerHTML = neant ? `<span class="rate">${ICON.sparkle}+${fmt(this.G.spirits?.rate() || 0)}/s</span>` : `<span class="lab">Énergie</span>` + Array.from({ length: Math.max(ch, 0) + 0 }, () => '<i class="on"></i>').join('') + (ch <= 0 ? '<span class="empty">épuisée</span>' : '');
    $('.next', this.dock).classList.toggle('pulse', !neant && ch <= 0);
    if (neant) return this.renderSpiritPanel();
    const fams = FAMILIES.filter((f) => POWERS.some((p) => p.fam === f.id && g.owned(p.id)));
    const ft = $('.famtabs', this.dock); ft.innerHTML = ''; if (fams.length > 1) { for (const f of [{ id: 'all', name: 'Tous', color: '#fff' }, ...fams]) { const b = h('button', f.id === this.fam ? 'on' : '', f.id === 'all' ? 'Tous' : `${ICON[f.icon]}`); b.style.setProperty('--fc', f.color); b.setAttribute('aria-label', f.name); b.onclick = () => { this.fam = f.id; this.audio.play('tap'); this.renderDock(); }; ft.appendChild(b); } }
    const list = POWERS.filter((p) => g.owned(p.id) && (this.fam === 'all' || p.fam === this.fam)); const pw = $('.powers', this.dock); pw.innerHTML = '';
    for (const p of list) { const up = s.owned[p.id]; const b = h('button', `pw${s.today.used.includes(p.id) ? ' used' : ''}${!s.discovered[p.id] ? ' fresh' : ''}`, `<span class="ico" style="--fc:${famColor(p.fam)}">${ICON[PICON[p.id]]}${up ? `<i class="up">${'★'.repeat(up)}</i>` : ''}</span><small>${esc(p.name)}</small><em>${ICON.frag}${fmt(powerPts(p, up) * (s.discovered[p.id] ? 1 : 2))}</em>`);
      b.onclick = () => { this.press(b); this.game.use(p.id); }; pw.appendChild(b); }
    if (!list.length) pw.appendChild(h('p', 'empty', 'Aucun pouvoir. Ouvre l\'arbre.'));
    const buyable = POWERS.some((p) => L >= p.lvl && (!g.owned(p.id) ? s.pts >= p.cost : s.owned[p.id] < MAX_UP && s.pts >= upCost(p, s.owned[p.id])));
    $('.tree', this.dock).classList.toggle('pulse', buyable);
  }
  busy(sec) { this.dock.classList.add('busy'); clearTimeout(this.busyT); this.busyT = setTimeout(() => { this.dock.classList.remove('busy'); this.renderDock(); }, sec * 1000); }
  press(b) { b.classList.remove('press'); void b.offsetWidth; b.classList.add('press'); haptic('tick'); }
  pulseNext() { const b = $('.next', this.dock); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }

  // ---------- Esprits (Néant) ----------
  renderSpiritPanel() {
    const p = $('.spiritpanel', this.dock); const sel = this.selSpirit; const cost = Math.round(TRANSMUTE_COST * Math.pow(1.5, this.s.cycle - 1));
    p.innerHTML = sel ? `<div class="sp-info"><i style="--sc:${sel.color}"></i><div><b>${esc(sel.name)}</b><small>${esc(sel.trait)} · +${sel.rate}/s</small></div></div><button class="btn small tr">${ICON.refresh}<span>Transmuter · ${fmt(cost)}</span></button>`
      : `<p class="sp-hint">${ICON.merge}<span>Glisse un esprit sur un autre pour les fusionner. Touche-en un pour le voir.</span></p>`;
    const b = $('.tr', p); if (b) { b.onclick = () => this.game.transmuteSelected(); if (!sel || !['joie', 'peur', 'colere', 'tendresse', 'memoire', 'chimere'].includes(Object.keys(SPIRITS).find((k) => SPIRITS[k].name === sel.name))) b.classList.add('disabled'); }
  }
  spiritInfo(sel) { this.selSpirit = sel; if (this.s.neant) this.renderSpiritPanel(); }
  heartFound(onYes) { this.card({ kind: 'event', icon: 'heart', title: 'Le Cœur originel', text: 'Toutes les lumières sont réunies. Tu peux le recomposer, tel qu\'il était au premier jour. Tout recommencera, mais il se souviendra un peu. (Les points rapportés seront plus élevés.)', choices: [{ label: 'Le recomposer', run: onYes }, { label: 'Garder les esprits', ghost: true }] }); }

  // ---------- Points ----------
  flyPoints(n, x, y, label) {
    const tgt = $('.pts svg', this.top).getBoundingClientRect(); const tx = tgt.left + tgt.width / 2, ty = tgt.top + tgt.height / 2; const count = Math.min(10, 3 + Math.floor(Math.log10(n + 1) * 2)); let left = n; this.pending = (this.pending || 0) + n;
    const lab = h('div', 'fpop', `+${fmt(n)}${label ? `<small>${esc(label)}</small>` : ''}`); lab.style.left = `${x}px`; lab.style.top = `${y}px`; this.fly.appendChild(lab); setTimeout(() => lab.remove(), 1300);
    for (let i = 0; i < count; i++) { const share = i === count - 1 ? left : Math.floor(n / count); left -= share; const e = h('i', 'gem', ICON.frag); const sx = x + rand(-40, 40), sy = y + rand(-30, 20); e.style.transform = `translate(${sx}px,${sy}px) scale(0.4)`; this.fly.appendChild(e);
      setTimeout(() => { e.style.transition = `transform ${0.55 + i * 0.04}s cubic-bezier(.5,-0.4,.7,1), opacity .2s ${0.5 + i * 0.04}s`; e.style.transform = `translate(${tx}px,${ty}px) scale(0.9)`; e.style.opacity = '0'; }, 30 + i * 45);
      setTimeout(() => { e.remove(); this.pending = Math.max(0, (this.pending || 0) - share); this.bumpPts(); this.audio.play('star'); haptic('tick'); }, 620 + i * 85); }
  }
  bumpPts() { const el = $('.pts', this.top); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  tickPoints() {}
  tick(dt) {
    if (!this.flying()) this.pending = 0; const tgt = this.s.pts - (this.pending || 0); this.shownPts = Math.abs(this.shownPts - tgt) < 0.5 ? tgt : damp(this.shownPts, tgt, 9, dt);
    $('.pts b', this.top).textContent = fmt(this.shownPts);
    if (this.bubbleT > 0) { this.bubbleT -= dt; if (this.bubbleT <= 0) this.bubble.classList.remove('on'); }
    this.levelT = (this.levelT || 0) + dt; if (this.levelT > 0.5) { this.levelT = 0; const L = levelOf(this.s.xp); $('.ring .fg', this.top).style.strokeDashoffset = (119.4 * (1 - (L < 7 ? levelProgress(this.s.xp) : 1))).toFixed(1); $('.lxp', this.top).textContent = L < 7 ? `${fmt(this.s.xp)} / ${fmt(LEVELS[L].min)}` : `${fmt(this.s.xp)} · Néant`; if (this.s.neant) $('.charges .rate', this.dock) && ($('.charges', this.dock).innerHTML = `<span class="rate">${ICON.sparkle}+${fmt(this.G.spirits.rate())}/s</span>`); }
  }
  flying() { return this.fly.querySelector('.gem'); }

  // ---------- Objectif ----------
  objective() { const g = this.game; const [a, b] = g.objProgress(); const done = this.s.today.objDone; const o = $('.obj', this.daybar); o.classList.toggle('done', done); o.innerHTML = `${ICON.target}<span>${esc(g.objText())}</span><b>${done ? '✓' : `${Math.min(a, b)}/${b}`}</b>`; }

  // ---------- Bulle ----------
  say(text, mood = 'neutral', at) {
    if (!text) return; const span = $('span', this.bubble); this.bubble.className = `bubble on m-${mood}`; span.textContent = ''; this.bubbleAt = at || null;
    const chars = [...text]; let i = 0; clearInterval(this.typeT); this.audio.voice(mood === 'creepy' ? 'neutral' : 'happy', Math.min(6, 1 + Math.ceil(chars.length / 9)));
    this.typeT = setInterval(() => { span.textContent += chars[i++] || ''; if (i >= chars.length) clearInterval(this.typeT); }, 26); this.bubbleT = 2.4 + chars.length * 0.055;
  }
  updateBubble(p) { if (!this.bubble.classList.contains('on')) return; const a = this.bubbleAt || p; const w = this.bubble.offsetWidth; const x = clamp(a.x - w / 2, 10, innerWidth - w - 10); const y = clamp(a.y - this.bubble.offsetHeight - 16, 120, innerHeight - 260); this.bubble.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; this.bubble.style.setProperty('--tx', `${clamp(a.x - x, 18, w - 18).toFixed(0)}px`); }

  // ---------- Messages ----------
  toast(text, icon) { const t = this.toastEl; t.innerHTML = `${icon && ICON[icon] ? ICON[icon] : ''}<span>${esc(text)}</span>`; t.className = 'toast'; void t.offsetWidth; t.classList.add('go'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.add('hidden'), 2800); }
  hint(text, ms = 4500) { const e = this.hintEl; e.textContent = text; e.className = 'hint'; clearTimeout(this.hintT); this.hintT = setTimeout(() => e.classList.add('hidden'), ms); }
  banner(title, sub, tone = '') { const b = this.bannerEl; b.className = `banner ${tone}`; b.innerHTML = `<b>${esc(title)}</b><span>${esc(sub)}</span>`; void b.offsetWidth; b.classList.add('go'); clearTimeout(this.banT); this.banT = setTimeout(() => b.classList.add('hidden'), 2700); }
  discovery(name, fam) { const d = this.discEl; d.className = 'disc'; d.innerHTML = `${ICON.sparkle}<div><small>Découverte · ${esc(fam)}</small><b>${esc(name)}</b></div>`; void d.offsetWidth; d.classList.add('go'); clearTimeout(this.discT); this.discT = setTimeout(() => d.classList.add('hidden'), 3200); }
  combo(name, first) { this.banner(first ? 'Combinaison !' : 'Combo', name, 'combo'); }
  cine(on) { document.body.classList.toggle('cine', on); if (!on) this.cineEl.classList.remove('on'); }
  cineText(t) { const e = this.cineEl; e.classList.remove('on'); setTimeout(() => { e.textContent = t; e.classList.add('on'); }, 300); }
  blocking() { return !!this.modal || !!this.sheetOpen || document.body.classList.contains('cine'); }

  // ---------- Cartes ----------
  card({ kind = 'event', title, text, html, choices = [{ label: 'Continuer' }], icon }) {
    if (this.modal) { this.queue.push(arguments[0]); return; }
    const w = this.modalWrap; w.innerHTML = ''; w.className = `modal-wrap k-${kind}`; this.modal = kind;
    const c = h('div', 'card glass', `<div class="cicon">${ICON[icon || 'sparkle']}</div><h3>${esc(title)}</h3>${html || `<p>${esc(text)}</p>`}`); const row = h('div', 'choices');
    for (const ch of choices) { const b = h('button', `btn${ch.ghost ? ' ghost' : ''}`, `<span>${esc(ch.label)}</span>`); b.onclick = () => { haptic('soft'); this.audio.play('tap'); this.closeCard(); ch.run?.(); }; row.appendChild(b); }
    c.appendChild(row); w.appendChild(c); requestAnimationFrame(() => w.classList.add('on')); this.audio.play('open');
  }
  closeCard() { const w = this.modalWrap; w.classList.remove('on'); this.modal = null; setTimeout(() => { if (!this.modal) w.className = 'modal-wrap hidden'; const n = this.queue.shift(); if (n) this.card(n); }, 260); }
  confirmNext() { if (this.blocking() || this.game.busy > 0) return; this.audio.play('tap'); const ch = this.game.charges(); const L = levelOf(this.s.xp);
    this.card({ kind: 'confirm', icon: 'moon', title: 'Passer à la journée suivante ?', html: `<p>${ch > 0 && !this.s.neant ? `Il te reste ${ch} énergie${ch > 1 ? 's' : ''} occulte${ch > 1 ? 's' : ''}. Elles ne se gardent pas.` : 'La nuit va tomber sur la maison.'}</p>`, choices: [{ label: 'Bonne nuit', run: () => this.game.nextDay() }, { label: 'Pas encore', ghost: true }] }); }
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
    const c = h('div', 'warncard', `<div class="cicon">${ICON.warn}</div><small class="kicker">Avertissement</small><h1>LITTLE MONSTER<br><span>Hardcore</span></h1><p>Ce jeu a l'air tout mignon. Il ne le reste pas.</p><ul><li>Horreur psychologique et ambiance inquiétante</li><li>Transformations fantastiques d'une créature</li><li>Flashs lumineux, distorsions et effets de glitch</li><li>Aucune violence réaliste, aucune blessure</li></ul><button class="btn big">${ICON.play}<span>J'ai compris, commencer</span></button><small class="tip">Avec le son, c'est mieux. Sauvegarde automatique.</small>`);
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
        if (!locked) { const btn = h('button', `buy${can ? '' : ' poor'}`, max ? 'Max' : `${ICON.frag}<span>${cost === 0 ? 'Offert' : fmt(cost)}</span><small>${own ? 'Améliorer' : 'Éveiller'}</small>`); if (!max) btn.onclick = () => { if (g.buy(p.id)) { this.G.engine.flash(f.color, 0.35); this.toast(own ? `${p.name} amélioré` : `Nouveau pouvoir : ${p.name}`, PICON[p.id]); n.classList.add('bought'); setTimeout(() => this.fillSheet('tree'), 260); } else { this.audio.play('deny'); n.classList.remove('nope'); void n.offsetWidth; n.classList.add('nope'); } }; n.appendChild(btn); }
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
    const slider = (label, icon, key) => { const r = h('label', 'set', `${ICON[icon]}<span>${label}</span><input type="range" min="0" max="100" value="${Math.round(m[key] * 100)}">`); $('input', r).oninput = (e) => { m[key] = e.target.value / 100; save(); }; $('input', r).onchange = () => this.audio.play('star'); return r; };
    const toggle = (label, icon, key) => { const r = h('label', 'set', `${ICON[icon]}<span>${label}</span><input type="checkbox" ${m[key] ? 'checked' : ''}>`); $('input', r).onchange = (e) => { m[key] = e.target.checked; save(); }; return r; };
    b.appendChild(slider('Musique', 'music', 'music')); b.appendChild(slider('Effets sonores', 'sound', 'sfx')); b.appendChild(toggle('Vibrations', 'vibrate', 'haptics')); b.appendChild(toggle('Secousses et flashs', 'motion', 'motion'));
    const q = h('label', 'set', `${ICON.sparkle}<span>Qualité graphique</span><select><option value="auto">Automatique</option><option value="high">Haute</option><option value="low">Économie</option></select>`); $('select', q).value = m.quality; $('select', q).onchange = (e) => { m.quality = e.target.value; save(); }; b.appendChild(q);
    const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    b.appendChild(h('div', 'info', `${ICON.home}<p>${standalone ? 'Installé : le jeu fonctionne hors connexion.' : /iPhone|iPad/.test(navigator.userAgent) ? 'Pour l\'installer : Partager → « Sur l\'écran d\'accueil ». Il fonctionnera hors connexion.' : 'Pour l\'installer : menu du navigateur → « Installer l\'application ».'}</p>`));
    if (this.G.installPrompt) { const ib = h('button', 'btn small', 'Installer'); ib.onclick = () => { this.G.installPrompt.prompt(); this.G.installPrompt = null; ib.remove(); }; b.lastChild.appendChild(ib); }
    const reset = h('button', 'btn danger', `${ICON.refresh}<span>Recommencer une nouvelle partie</span>`); reset.onclick = () => { this.closeSheet(); setTimeout(() => this.card({ kind: 'confirm', icon: 'warn', title: 'Tout recommencer ?', text: 'Toute la progression sera effacée.', choices: [{ label: 'Effacer et recommencer', run: () => this.G.restart() }, { label: 'Annuler', ghost: true }] }), 340); }; b.appendChild(reset);
    b.appendChild(h('p', 'credits', `LITTLE MONSTER · Hardcore — un jeu d'Auguste Foucard.<br>Rendu 3D Three.js, sons générés en direct. Cycle ${this.s.cycle}.`));
  }
}
