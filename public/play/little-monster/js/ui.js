// Interface (DOM) : barre du haut, statistiques discrètes, actions en bas, bulles de dialogue,
// boutique, arbre, journal, réglages, cartes d'événements et transitions de journée.
import { ICON } from './icons.js';
import { itemIcon } from './items.js';
import { STATS, LEVELS, CARE, POWERS, TREE, BRANCHES, SHOP, SHOP_CATS, byId, DAY_START, DAY_END, SOUVENIRS, FINAL_DAY, levelOf } from './data.js';
import { OBJECTIVE_TEXT, SOUVENIR_TEXTS } from './days.js';
import { clamp, damp, fill } from './util.js';
import { haptic } from './haptics.js';

const $ = (sel, el = document) => el.querySelector(sel);
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const ENDINGS = {
  innocence: { name: 'La fin de l\'innocence', icon: 'sun' }, corruption: { name: 'La fin de la corruption', icon: 'eye' },
  abandon: { name: 'La fin de l\'abandon', icon: 'moon' }, redemption: { name: 'La fin de la rédemption', icon: 'light' }, secret: { name: 'La boîte', icon: 'sparkle' },
};

export class UI {
  constructor(G) { this.G = G; this.root = $('#ui'); this.shown = { stars: 0, frags: 0 }; this.modal = null; this.sheetOpen = null; this.tab = 'care'; this.bubbleT = 0; this.queue = []; this.build(); }
  get s() { return this.G.s; } get game() { return this.G.game; } get audio() { return this.G.audio; }

  build() {
    const r = this.root; r.innerHTML = '';
    // Haut : jour, horloge, monnaies, journal, réglages
    this.top = h('div', 'top');
    this.top.innerHTML = `<div class="daypill glass"><div class="dayline"><b class="dnum"></b><span class="lvname"></span></div><div class="clock"><i></i><span class="ctime"></span></div></div>
      <div class="right"><button class="cur glass stars" aria-label="Étoiles">${ICON.star}<b>0</b></button><button class="cur glass frags hidden" aria-label="Fragments d'ombre">${ICON.frag}<b>0</b></button></div>`;
    r.appendChild(this.top);
    this.tools = h('div', 'tools', `<button class="ib glass jbtn" aria-label="Journal">${ICON.book}</button><button class="ib glass sbtn" aria-label="Réglages">${ICON.gear}</button>`); r.appendChild(this.tools);
    $('.jbtn', this.tools).onclick = () => this.sheet('journal'); $('.sbtn', this.tools).onclick = () => this.sheet('settings');
    $('.stars', this.top).onclick = () => this.sheet('shop'); $('.frags', this.top).onclick = () => (this.s.flags.firstShard || this.s.flags.listened ? this.sheet('tree') : null);
    // Statistiques discrètes
    this.stats = h('button', 'stats glass'); this.stats.setAttribute('aria-label', 'Statistiques');
    this.stats.innerHTML = STATS.map((st) => `<span class="gauge g-${st.id}" style="--c:${st.color}"><i>${ICON[st.id]}</i><em></em><small>${st.label}</small><u></u></span>`).join('');
    this.stats.onclick = () => { this.stats.classList.toggle('open'); this.audio.play('tap'); };
    r.appendChild(this.stats);
    this.obj = h('div', 'obj glass hidden'); r.appendChild(this.obj);
    // Bulle de dialogue
    this.bubble = h('div', 'bubble'); this.bubble.innerHTML = '<span></span>'; r.appendChild(this.bubble);
    // Bas : boutique, arbre, fin de journée, puis les actions
    this.bar = h('div', 'bar');
    this.bar.innerHTML = `<button class="ib glass shop" aria-label="Boutique">${ICON.bag}<small>Boutique</small></button><button class="ib glass treeb hidden" aria-label="Arbre des pouvoirs">${ICON.tree}<small>Pouvoirs</small></button><span class="sp"></span><button class="endday glass" aria-label="Finir la journée">${ICON.moon}<span>Finir la journée</span></button>`;
    r.appendChild(this.bar);
    $('.shop', this.bar).onclick = () => this.sheet('shop'); $('.treeb', this.bar).onclick = () => this.sheet('tree');
    $('.endday', this.bar).onclick = () => this.confirmEnd();
    this.dock = h('div', 'dock glass');
    this.dock.innerHTML = `<div class="tabs hidden"><button class="on" data-t="care">${ICON.heart}Soins</button><button data-t="power">${ICON.sparkle}Surnaturel</button></div><div class="acts"></div>`;
    r.appendChild(this.dock);
    this.dock.querySelectorAll('.tabs button').forEach((b) => (b.onclick = () => { this.tab = b.dataset.t; this.audio.play('whoosh'); this.renderDock(true); }));
    this.trayEl = h('div', 'tray glass hidden'); r.appendChild(this.trayEl);
    this.hintEl = h('div', 'hint hidden'); r.appendChild(this.hintEl);
    this.toastEl = h('div', 'toast hidden'); r.appendChild(this.toastEl);
    this.bannerEl = h('div', 'banner hidden'); r.appendChild(this.bannerEl);
    this.dimEl = h('div', 'dim'); document.body.appendChild(this.dimEl);
    this.sheetWrap = h('div', 'sheet-wrap hidden'); this.sheetWrap.innerHTML = '<div class="scrim"></div><div class="sheet glass"><div class="grab"></div><header><h2></h2><button class="ib close" aria-label="Fermer">' + ICON.close + '</button></header><div class="body"></div></div>';
    r.appendChild(this.sheetWrap); $('.scrim', this.sheetWrap).onclick = () => this.closeSheet(); $('.close', this.sheetWrap).onclick = () => this.closeSheet();
    this.modalWrap = h('div', 'modal-wrap hidden'); r.appendChild(this.modalWrap);
    this.itemPop = h('img', 'itempop hidden'); r.appendChild(this.itemPop);
  }

  // ---------- Rendu général ----------
  render() {
    const s = this.s; const L = levelOf(s.stats.corruption);
    document.body.className = document.body.className.replace(/\blv\d\b/g, '').trim() + ` lv${L}`;
    $('.dnum', this.top).textContent = `Jour ${s.day}`; $('.lvname', this.top).textContent = LEVELS[L - 1].name;
    if (s.flags.firstShard || s.flags.listened || s.frags > 0) this.revealFrags();
    if (s.flags.firstShard || s.flags.listened) this.reveal('tree');
    this.counters(); this.statsRender(); this.renderDock(); this.clock(); this.objective();
  }
  reveal(what) { if (what === 'tree') $('.treeb', this.bar).classList.remove('hidden'); }
  revealFrags() { $('.frags', this.top).classList.remove('hidden'); }
  revealCorruption() { this.stats.classList.add('known'); }
  renderDock(anim) {
    const s = this.s, game = this.game; const powers = game.unlockedPowers(); const tabs = $('.tabs', this.dock);
    tabs.classList.toggle('hidden', !powers.length); if (!powers.length) this.tab = 'care';
    tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.t === this.tab));
    const acts = $('.acts', this.dock); acts.className = 'acts ' + this.tab; acts.innerHTML = '';
    if (this.tab === 'care') for (const c of CARE) { const b = h('button', 'act', `<span class="ico">${ICON[c.icon]}</span><small>${c.label}</small>`); b.setAttribute('aria-label', c.label); b.onclick = (e) => { this.press(b); game.care(c.id); }; acts.appendChild(b); }
    else for (const id of powers) { const p = POWERS[id]; const left = game.usesLeft(id); const b = h('button', `act pw${p.light ? ' light' : ''}${left <= 0 ? ' used' : ''}`, `<span class="ico">${ICON[p.icon]}</span><small>${p.short}</small><i class="uses">${left > 0 ? left : '✓'}</i>`);
      b.setAttribute('aria-label', p.name); b.onclick = () => { this.press(b); game.power(id); setTimeout(() => this.renderDock(), 50); }; b.oncontextmenu = (e) => { e.preventDefault(); this.toast(p.desc); }; acts.appendChild(b); }
    if (anim) acts.querySelectorAll('.act').forEach((b, i) => { b.style.animationDelay = `${i * 30}ms`; b.classList.add('pop'); });
    $('.endday', this.bar).classList.toggle('late', this.s.hour >= DAY_END);
  }
  press(b) { b.classList.remove('press'); void b.offsetWidth; b.classList.add('press'); }

  // ---------- Monnaies ----------
  counters(which) { if (which) { const el = $(`.cur.${which}`, this.top); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } }
  tick(dt) {
    for (const k of ['stars', 'frags']) { const v = this.s[k]; if (Math.abs(this.shown[k] - v) < 0.5) this.shown[k] = v; else this.shown[k] = damp(this.shown[k], v, 10, dt); $(`.cur.${k} b`, this.top).textContent = Math.round(this.shown[k]); }
    this.statsRender(dt);
    if (this.bubbleT > 0) { this.bubbleT -= dt; if (this.bubbleT <= 0) this.bubble.classList.remove('on'); }
  }
  target(kind) { const r = $(`.cur.${kind} svg`, this.top).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  shakeCounter(kind) { const el = $(`.cur.${kind}`, this.top); el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); }

  // ---------- Statistiques ----------
  statsRender(dt = 1) {
    const st = this.s.stats; this.sv = this.sv || { ...st };
    for (const k of STATS) { this.sv[k.id] = damp(this.sv[k.id], st[k.id], 6, dt); const g = $(`.g-${k.id}`, this.stats); g.style.setProperty('--v', (this.sv[k.id] / 100).toFixed(3)); $('em', g).textContent = Math.round(st[k.id]); g.classList.toggle('warn', (k.id === 'fear' || k.id === 'corruption') ? st[k.id] > 60 : st[k.id] < 22); }
    if (this.s.powerUsedEver || st.corruption > 3) this.stats.classList.add('known');
  }
  statDelta(out) {
    for (const k in out) { const d = out[k]; if (Math.abs(d) < 1.5) continue; const g = $(`.g-${k}`, this.stats); if (!g) continue; const u = $('u', g); const good = (k === 'fear' || k === 'corruption') ? d < 0 : d > 0; u.textContent = (d > 0 ? '+' : '') + Math.round(d); u.className = good ? 'up' : 'down'; void u.offsetWidth; u.classList.add('show'); g.classList.remove('ping'); void g.offsetWidth; g.classList.add('ping'); }
  }

  // ---------- Horloge, objectif ----------
  clock() {
    const s = this.s; const k = clamp((s.hour - DAY_START) / (DAY_END - DAY_START)); $('.clock i', this.top).style.setProperty('--k', k.toFixed(3));
    const hh = Math.floor(s.hour), mm = Math.round((s.hour - hh) * 60); $('.ctime', this.top).textContent = `${hh} h ${String(mm).padStart(2, '0')}`;
    $('.endday', this.bar).classList.toggle('late', s.hour >= DAY_END); this.top.classList.toggle('night', s.hour >= 19);
  }
  objective() {
    const o = this.game.objective(); const s = this.s; if (!o) { this.obj.classList.add('hidden'); return; }
    const n = Math.min(o.n, s.today[o.type] || 0); this.obj.classList.remove('hidden'); this.obj.classList.toggle('done', s.today.objDone);
    this.obj.innerHTML = `${ICON.target}<span>${OBJECTIVE_TEXT[o.type](o.n)}</span><b>${s.today.objDone ? '✓' : `${n}/${o.n}`}</b>`;
  }
  lateHint() { this.toast('La nuit tombe. Tu peux finir la journée.', 'moon'); this.pulseEndDay(); this.renderDock(); }
  pulseEndDay() { const b = $('.endday', this.bar); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
  confirmEnd() {
    if (this.blocking()) return; this.audio.play('tap'); const s = this.s; const care = s.today.care;
    const warn = care < 2 ? `<p class="warn">Tu ne t'es presque pas occupé de ${esc(s.name)} aujourd'hui. Il s'en souviendra.</p>` : '';
    const fin = s.day >= FINAL_DAY ? '<p class="warn">C\'est le dernier jour. Terminer la journée mènera à la fin de l\'histoire.</p>' : '';
    this.card({ kind: 'confirm', title: 'Finir la journée ?', html: `<p>Il est ${$('.ctime', this.top).textContent}. ${esc(s.name)} va s'endormir.</p>${warn}${fin}`, choices: [{ label: 'Bonne nuit', run: () => this.game.endDay() }, { label: 'Pas encore', ghost: true }] });
  }

  // ---------- Bulle ----------
  say(text, mood = 'neutral') {
    if (!text) return; const span = $('span', this.bubble); this.bubble.className = `bubble on m-${mood}`; span.textContent = '';
    const chars = [...text]; let i = 0; clearInterval(this.typeT); this.audio.voice(mood === 'question' ? 'question' : mood, Math.min(6, 1 + Math.ceil(chars.length / 9)));
    this.typeT = setInterval(() => { span.textContent += chars[i++] || ''; if (i >= chars.length) clearInterval(this.typeT); }, this.s.stats.corruption > 85 ? 45 : 28);
    this.bubbleT = 2.2 + chars.length * 0.06;
  }
  updateBubble(cre) {
    if (!this.bubble.classList.contains('on')) return; const hd = cre.head(); const w = this.bubble.offsetWidth, vw = innerWidth;
    const x = clamp(hd.x - w / 2, 10, vw - w - 10); const y = Math.max(140, hd.y - this.bubble.offsetHeight - 14);
    this.bubble.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; this.bubble.style.setProperty('--tx', `${clamp(hd.x - x, 18, w - 18).toFixed(0)}px`);
  }

  // ---------- Plateaux (nourriture, cadeaux) ----------
  tray(kind) {
    const s = this.s; const el = this.trayEl; el.innerHTML = ''; el.classList.remove('hidden'); this.trayKind = kind; this.audio.play('open');
    const list = SHOP.filter((i) => (kind === 'food' ? i.cat === 'food' : i.cat === 'gift' || i.gift));
    const head = h('div', 'trayhead', `<b>${kind === 'food' ? 'Que veux-tu lui donner ?' : 'Quel cadeau lui offrir ?'}</b>`); const x = h('button', 'ib close', ICON.close); x.onclick = () => this.closeTray(); head.appendChild(x); el.appendChild(head);
    const row = h('div', 'trayrow'); let any = false;
    for (const it of list) {
      const n = (s.inv[it.id] || 0) + (it.id === 'biscuit' && kind === 'food' ? s.today.freeFood : 0); if (n <= 0) continue; any = true;
      const b = h('button', 'chip', `<img src="${itemIcon(it.id)}" alt=""><small>${esc(it.name)}</small><i>×${n}</i>`); b.onclick = () => { haptic('soft'); kind === 'food' ? this.game.feed(it.id) : this.game.gift(it.id); }; row.appendChild(b);
    }
    if (!any) { row.appendChild(h('p', 'empty', kind === 'food' ? 'Plus rien à manger. Passe à la boutique !' : 'Aucun cadeau. La boutique en propose de très jolis.')); const go = h('button', 'btn small', `${ICON.bag} Boutique`); go.onclick = () => { this.closeTray(); this.sheet('shop', kind === 'food' ? 'food' : 'gift'); }; row.appendChild(go); }
    el.appendChild(row);
  }
  closeTray() { if (this.trayEl.classList.contains('hidden')) return; this.trayEl.classList.add('hidden'); this.audio.play('close'); }
  showItem(id, x, y) { const im = this.itemPop; im.src = itemIcon(id); im.style.left = `${x - 40}px`; im.style.top = `${y - 40}px`; im.classList.remove('hidden', 'go'); void im.offsetWidth; im.classList.add('go'); clearTimeout(this.ipT); this.ipT = setTimeout(() => im.classList.add('hidden'), 1900); }

  // ---------- Petits messages ----------
  toast(text, icon) { const t = this.toastEl; t.innerHTML = `${icon && ICON[icon] ? ICON[icon] : ''}<span>${esc(text)}</span>`; t.classList.remove('hidden', 'go'); void t.offsetWidth; t.classList.add('go'); clearTimeout(this.toastT); this.toastT = setTimeout(() => t.classList.add('hidden'), 2600); }
  hint(text, ms = 4000) { const e = this.hintEl; e.textContent = text; e.classList.remove('hidden'); clearTimeout(this.hintT); this.hintT = setTimeout(() => e.classList.add('hidden'), ms); }
  banner(title, sub, tone = '') { const b = this.bannerEl; b.className = `banner ${tone}`; b.innerHTML = `<b>${esc(title)}</b><span>${esc(sub)}</span>`; void b.offsetWidth; b.classList.add('go'); clearTimeout(this.banT); this.banT = setTimeout(() => b.classList.add('hidden'), 2700); }
  dim(on) { this.dimEl.classList.toggle('on', on); }
  flashDark() { document.body.classList.remove('darkflash'); void document.body.offsetWidth; document.body.classList.add('darkflash'); }
  blocking() { return !!this.modal || !!this.sheetOpen || document.body.classList.contains('cine'); }

  // ---------- Cartes (événements, confirmations) ----------
  card({ kind = 'event', title, text, html, choices = [{ label: 'Continuer' }], icon }) {
    if (this.modal) { this.queue.push(arguments[0]); return; }
    const w = this.modalWrap; w.innerHTML = ''; w.className = `modal-wrap k-${kind}`; this.modal = kind; this.closeTray();
    const c = h('div', 'card glass'); const ic = icon || { event: 'sparkle', later: 'moon', souvenir: 'star', confirm: 'moon' }[kind] || 'sparkle';
    c.innerHTML = `<div class="cicon">${ICON[ic]}</div><h3>${esc(title)}</h3>${html || `<p>${esc(text)}</p>`}`;
    const row = h('div', 'choices');
    for (const ch of choices) { const b = h('button', `btn${ch.ghost ? ' ghost' : ''}`, `<span>${esc(ch.label)}</span>${ch.hint ? `<small>${esc(ch.hint)}</small>` : ''}`); b.onclick = () => { haptic('soft'); this.audio.play('tap'); this.closeCard(); ch.run?.(); }; row.appendChild(b); }
    c.appendChild(row); w.appendChild(c); requestAnimationFrame(() => w.classList.add('on')); this.audio.play(kind === 'souvenir' ? 'souvenir' : 'open');
  }
  closeCard() { const w = this.modalWrap; w.classList.remove('on'); this.modal = null; setTimeout(() => { if (!this.modal) w.className = 'modal-wrap hidden'; const n = this.queue.shift(); if (n) this.card(n); }, 260); }

  // ---------- Début et fin de journée ----------
  dayIntro({ day, title, text, objective, level, onDone }) {
    const w = this.modalWrap; this.modal = 'day'; w.innerHTML = ''; w.className = 'modal-wrap k-day';
    const c = h('div', 'dayintro'); c.innerHTML = `<small class="kicker">${esc(level)}</small><h1>Jour ${day}</h1><h2>${esc(title)}</h2><p class="story"></p>${objective ? `<div class="dobj">${ICON.target}<span>${esc(objective)}</span></div>` : ''}<button class="btn big">${ICON.sun}<span>Commencer la journée</span></button>`;
    w.appendChild(c); requestAnimationFrame(() => w.classList.add('on'));
    const p = $('.story', c); const chars = [...text]; let i = 0; const typ = setInterval(() => { p.textContent += chars[i++] || ''; if (i >= chars.length) clearInterval(typ); }, 22);
    $('button', c).onclick = () => { clearInterval(typ); p.textContent = text; haptic('soft'); this.audio.unlock(); this.audio.play('day'); w.classList.remove('on'); this.modal = null; setTimeout(() => { if (!this.modal) w.className = 'modal-wrap hidden'; onDone?.(); const n = this.queue.shift(); if (n) this.card(n); }, 420); };
  }
  summary(sm, onNext) {
    const w = this.modalWrap; this.modal = 'summary'; w.innerHTML = ''; w.className = 'modal-wrap k-summary'; const s = this.s;
    const rows = STATS.map((st) => { const d = Math.round(sm.stats[st.id] - (sm.start[st.id] ?? sm.stats[st.id])); const good = (st.id === 'fear' || st.id === 'corruption') ? d < 0 : d > 0; if (st.id === 'corruption' && !this.stats.classList.contains('known')) return ''; return `<li style="--c:${st.color}"><i>${ICON[st.id]}</i><span>${st.label}</span><b>${Math.round(sm.stats[st.id])}</b><em class="${!d ? '' : good ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d || '='}</em></li>`; }).join('');
    const c = h('div', 'card glass summary');
    c.innerHTML = `<div class="cicon">${ICON.moon}</div><h3>Fin du jour ${sm.day}</h3><ul class="srows">${rows}</ul>
      <div class="earn"><span>${ICON.star}<b>${sm.stars >= 0 ? '+' : ''}${sm.stars}</b></span>${s.frags || sm.frags ? `<span class="f">${ICON.frag}<b>${sm.frags >= 0 ? '+' : ''}${sm.frags}</b></span>` : ''}</div>
      ${sm.obj ? `<p class="sobj ${sm.objDone ? 'ok' : ''}">${ICON.target} ${esc(OBJECTIVE_TEXT[sm.obj.type](sm.obj.n))} — ${sm.objDone ? 'accompli' : 'manqué'}</p>` : ''}
      ${sm.neglect ? `<p class="warn">${esc(s.name)} t'a attendu presque toute la journée.</p>` : ''}
      <button class="btn big">${ICON.moon}<span>Dormir jusqu'au jour ${sm.day + 1}</span></button>`;
    w.appendChild(c); requestAnimationFrame(() => w.classList.add('on'));
    $('button', c).onclick = () => { haptic('soft'); w.classList.remove('on'); this.modal = null; document.body.classList.add('nightfade'); setTimeout(() => { w.className = 'modal-wrap hidden'; onNext(); setTimeout(() => document.body.classList.remove('nightfade'), 200); }, 700); };
  }

  // ---------- Feuilles (boutique, arbre, journal, réglages) ----------
  sheet(name, sub) {
    if (this.modal || document.body.classList.contains('cine')) return; this.closeTray(); this.sheetOpen = name; this.audio.play('open'); haptic('soft');
    const w = this.sheetWrap; w.classList.remove('hidden'); w.dataset.s = name; requestAnimationFrame(() => w.classList.add('on'));
    $('h2', w).textContent = { shop: 'Boutique', tree: 'Arbre des pouvoirs', journal: 'Journal', settings: 'Réglages' }[name];
    this.fillSheet(name, sub);
  }
  closeSheet() { const w = this.sheetWrap; if (!this.sheetOpen) return; w.classList.remove('on'); this.sheetOpen = null; this.audio.play('close'); setTimeout(() => { if (!this.sheetOpen) w.classList.add('hidden'); }, 320); this.renderDock(); }
  fillSheet(name, sub) { const b = $('.body', this.sheetWrap); b.innerHTML = ''; b.scrollTop = 0; this[`fill_${name}`](b, sub); }

  fill_shop(b, cat) {
    const s = this.s; const cats = SHOP_CATS.filter((c) => c.id !== 'odd' || s.day >= 9 || s.flags.listened);
    this.shopCat = cat || this.shopCat || 'food'; if (!cats.find((c) => c.id === this.shopCat)) this.shopCat = 'food';
    const tabs = h('div', 'segs'); for (const c of cats) { const t = h('button', c.id === this.shopCat ? 'on' : '', esc(c.name)); if (c.id === 'odd') t.classList.add('odd'); t.onclick = () => { this.shopCat = c.id; this.audio.play('tap'); this.fillSheet('shop'); }; tabs.appendChild(t); } b.appendChild(tabs);
    if (this.shopCat === 'odd') b.appendChild(h('p', 'lead', 'Une boutique qui n\'existait pas hier. On y paie en Fragments d\'ombre.'));
    const grid = h('div', 'grid');
    for (const it of SHOP.filter((i) => i.cat === this.shopCat)) {
      const cur = it.cur || 'stars'; const perm = it.cat === 'toy' || it.cat === 'decor' || it.id === 'miroir' || it.id === 'oeuf'; const owned = perm && (s.owned[it.id] || s.decor[it.id]);
      const n = s.inv[it.id] || 0; const can = s[cur] >= it.price;
      const card = h('div', `item${owned ? ' owned' : ''}`); card.innerHTML = `<img src="${itemIcon(it.id)}" alt=""><div><b>${esc(it.name)}</b><p>${esc(it.desc)}</p></div>`;
      const btn = h('button', `buy ${cur}${can ? '' : ' poor'}`); btn.innerHTML = owned ? (it.cat === 'toy' ? (s.toy === it.id ? 'Utilisé' : 'Utiliser') : 'Installé') : `${ICON[cur === 'stars' ? 'star' : 'frag']}<span>${it.price}</span>${n ? `<i>×${n}</i>` : ''}`;
      if (owned && it.cat === 'toy') btn.onclick = () => { s.toy = it.id; this.audio.play('tap'); this.fillSheet('shop'); };
      else if (!owned) btn.onclick = () => this.buy(it, card, btn);
      card.appendChild(btn); grid.appendChild(card);
    }
    if (this.shopCat === 'toy') { const it = { id: 'balle', name: 'Balle', desc: 'Sa toute première balle.' }; const card = h('div', 'item owned'); card.innerHTML = `<img src="${itemIcon('balle')}" alt=""><div><b>Balle</b><p>${it.desc}</p></div>`; const btn = h('button', 'buy', s.toy === 'balle' ? 'Utilisé' : 'Utiliser'); btn.onclick = () => { s.toy = 'balle'; this.fillSheet('shop'); }; card.appendChild(btn); grid.prepend(card); }
    b.appendChild(grid);
  }
  buy(it, card, btn) {
    const s = this.s; const cur = it.cur || 'stars';
    if (s[cur] < it.price) { this.audio.play('deny'); haptic('soft'); card.classList.remove('nope'); void card.offsetWidth; card.classList.add('nope'); this.shakeCounter(cur); return; }
    s[cur] -= it.price; this.audio.play('buy'); haptic('strong');
    if (it.cat === 'toy') { s.owned[it.id] = true; s.toy = it.id; }
    else if (it.cat === 'decor' || it.id === 'oeuf') { s.decor[it.id] = true; s.owned[it.id] = true; this.toast(`${it.name} installé dans la chambre`, 'sparkle'); }
    else if (it.id === 'miroir') { s.owned.miroir = true; this.toast('Le miroir est accroché au mur…', 'eye'); }
    else s.inv[it.id] = (s.inv[it.id] || 0) + 1;
    const r = btn.getBoundingClientRect(); this.G.fx.burst('sparkle', r.left + r.width / 2, r.top + r.height / 2, 10, { color: [255, 230, 160], speed: 180, life: 0.7 });
    card.classList.add('bought'); this.G.save(); setTimeout(() => this.fillSheet('shop'), 260);
  }

  fill_tree(b) {
    const s = this.s; b.appendChild(h('p', 'lead', `Les Fragments d'ombre réveillent des pouvoirs. Chaque pouvoir a un prix pour ${esc(s.name)}.`));
    const wrap = h('div', 'tree');
    for (const br of BRANCHES) {
      const col = h('div', `branch b-${br.id}`); col.style.setProperty('--bc', br.color); col.innerHTML = `<h4>${esc(br.name)}</h4>`;
      for (const n of TREE.filter((x) => x.branch === br.id)) {
        const owned = !!s.tree[n.id]; const avail = !owned && (!n.req || s.tree[n.req]); const can = avail && s.frags >= n.cost;
        const node = h('button', `node${owned ? ' owned' : avail ? ' avail' : ' locked'}${can ? ' can' : ''}`);
        node.innerHTML = `<span class="nico">${owned || avail ? (n.unlock ? ICON[POWERS[n.unlock].icon] : ICON[n.icon || 'eye']) : ICON.lock}</span><b>${esc(n.name)}</b>${owned ? '<small>Acquis</small>' : `<small>${ICON.frag}${n.cost}</small>`}`;
        node.onclick = () => this.nodeDetail(n, owned, avail); col.appendChild(node);
      }
      wrap.appendChild(col);
    }
    b.appendChild(wrap); this.detail = h('div', 'detail glass hidden'); b.appendChild(this.detail);
  }
  nodeDetail(n, owned, avail) {
    const d = this.detail; const s = this.s; this.audio.play('tap'); d.classList.remove('hidden'); const p = n.unlock ? POWERS[n.unlock] : null;
    d.innerHTML = `<b>${esc(n.name)}</b><p>${esc(n.desc)}</p>${p ? `<p class="pdesc">${esc(p.desc)}</p>` : ''}`;
    if (!owned) { const btn = h('button', `btn${!avail || s.frags < n.cost ? ' disabled' : ''}`, avail ? `${ICON.frag}<span>Éveiller · ${n.cost}</span>` : `${ICON.lock}<span>Éveille d'abord le pouvoir précédent</span>`);
      btn.onclick = () => { if (!avail) return this.audio.play('deny'); if (s.frags < n.cost) { this.audio.play('deny'); this.shakeCounter('frags'); return; } this.unlock(n); }; d.appendChild(btn); }
    d.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  unlock(n) {
    const s = this.s; s.frags -= n.cost; s.tree[n.id] = true; this.G.save();
    const dark = n.branch !== 'lueur' && n.branch !== 'oeil'; this.audio.play(dark ? 'unlockDark' : 'unlock'); haptic('strong');
    this.G.fx.flash(dark ? [60, 10, 80] : [255, 240, 200], 0.5); this.G.fx.burst(dark ? 'frag' : 'sparkle', innerWidth / 2, innerHeight * 0.45, 40, { color: dark ? [[176, 108, 255], [80, 30, 120]] : [[255, 230, 160], [255, 255, 255]], speed: 420, life: 1.4, size: 10 });
    this.G.fx.ring(innerWidth / 2, innerHeight * 0.45, dark ? [176, 108, 255] : [255, 230, 160], 260, 0.9, 6);
    this.game.journal('tree', `Pouvoir éveillé : ${n.name}.`);
    if (n.unlock) { this.tab = 'power'; this.toast(`Nouveau pouvoir : ${POWERS[n.unlock].name}`, POWERS[n.unlock].icon); }
    this.fillSheet('tree'); this.renderDock();
  }

  fill_journal(b) {
    const s = this.s; const meta = this.G.meta;
    const sv = h('div', 'souv'); sv.innerHTML = `<h4>Souvenirs cachés <small>${s.souvenirs.length} / ${SOUVENIRS}</small></h4>`;
    const row = h('div', 'srow'); for (let i = 0; i < SOUVENIRS; i++) { const has = s.souvenirs.includes(i); const e = h('button', `sv${has ? ' on' : ''}`, has ? ICON.star : '?'); e.onclick = () => has ? this.toastLong(SOUVENIR_TEXTS[i]) : this.toast('Un souvenir n\'apparaît que certains jours, et pas longtemps.'); row.appendChild(e); } sv.appendChild(row); b.appendChild(sv);
    const fin = h('div', 'souv'); fin.innerHTML = `<h4>Fins découvertes <small>${Object.keys(meta.endings).length} / 5</small></h4>`; const fr = h('div', 'ends');
    for (const k in ENDINGS) { const on = meta.endings[k]; fr.appendChild(h('span', `end${on ? ' on' : ''}`, `${on ? ICON[ENDINGS[k].icon] : ICON.lock}<small>${on ? esc(ENDINGS[k].name) : '???'}</small>`)); } fin.appendChild(fr); b.appendChild(fin);
    const list = h('div', 'log'); const byDay = {}; for (const e of s.journal) (byDay[e.day] = byDay[e.day] || []).push(e);
    const days = Object.keys(byDay).map(Number).sort((a, b2) => b2 - a); if (!days.length) list.appendChild(h('p', 'lead', 'Rien encore. Le journal se remplit de ce que vous vivez ensemble.'));
    for (const d of days) { const sec = h('section'); sec.innerHTML = `<h5>Jour ${d}</h5>` + byDay[d].map((e) => `<p class="k-${e.kind}">${esc(e.text)}</p>`).join(''); list.appendChild(sec); }
    b.appendChild(list);
  }
  toastLong(text) { this.card({ kind: 'souvenir', title: 'Souvenir', text, choices: [{ label: 'Fermer' }] }); this.closeSheet(); }

  fill_settings(b) {
    const m = this.G.meta.settings; const save = () => { this.G.saveMeta(); this.G.applySettings(); };
    const slider = (label, icon, key) => { const r = h('label', 'set'); r.innerHTML = `${ICON[icon]}<span>${label}</span><input type="range" min="0" max="100" value="${Math.round(m[key] * 100)}">`; $('input', r).oninput = (e) => { m[key] = e.target.value / 100; save(); }; $('input', r).onchange = () => this.audio.play(key === 'music' ? 'star' : 'pet'); return r; };
    const toggle = (label, icon, key) => { const r = h('label', 'set'); r.innerHTML = `${ICON[icon]}<span>${label}</span><input type="checkbox" role="switch" ${m[key] ? 'checked' : ''}>`; $('input', r).onchange = (e) => { m[key] = e.target.checked; save(); if (key === 'haptics' && m[key]) haptic('strong'); }; return r; };
    b.appendChild(slider('Musique', 'music', 'music')); b.appendChild(slider('Effets sonores', 'sound', 'sfx')); b.appendChild(toggle('Vibrations', 'vibrate', 'haptics')); b.appendChild(toggle('Secousses de l\'écran', 'motion', 'motion'));
    const name = h('label', 'set'); name.innerHTML = `${ICON.heart}<span>Son prénom</span><input type="text" maxlength="14" value="${esc(this.s.name)}">`; $('input', name).onchange = (e) => { const v = e.target.value.trim(); if (v) { this.s.name = v; this.G.save(); } }; b.appendChild(name);
    const inst = h('div', 'info'); const standalone = navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    inst.innerHTML = `${ICON.home}<p>${standalone ? 'Le jeu est installé : il fonctionne même hors connexion.' : /iPhone|iPad/.test(navigator.userAgent) ? 'Pour l\'installer : bouton Partager, puis « Sur l\'écran d\'accueil ». Il fonctionnera hors connexion.' : 'Pour l\'installer : menu du navigateur, puis « Installer l\'application » ou « Ajouter à l\'écran d\'accueil ».'}</p>`;
    if (this.G.installPrompt) { const ib = h('button', 'btn small', 'Installer'); ib.onclick = async () => { this.G.installPrompt.prompt(); this.G.installPrompt = null; ib.remove(); }; inst.appendChild(ib); }
    b.appendChild(inst);
    const reset = h('button', 'btn danger', `${ICON.refresh}<span>Recommencer une nouvelle partie</span>`); reset.onclick = () => { this.closeSheet(); setTimeout(() => this.card({ kind: 'confirm', title: 'Tout recommencer ?', html: `<p>${esc(this.s.name)} sera oublié. Les fins découvertes sont conservées.</p>`, choices: [{ label: 'Recommencer', run: () => this.G.restart() }, { label: 'Annuler', ghost: true }] }), 330); };
    b.appendChild(reset);
    b.appendChild(h('p', 'credits', 'LITTLE MONSTER — un jeu d\'Auguste Foucard. Sons et musique générés en direct.<br>Sauvegarde automatique sur cet appareil.'));
  }

  // ---------- Prénom (début de partie) ----------
  naming(onDone) {
    const w = this.modalWrap; this.modal = 'name'; w.innerHTML = ''; w.className = 'modal-wrap k-name';
    const c = h('div', 'card glass'); c.innerHTML = `<div class="cicon">${ICON.heart}</div><h3>Comment veux-tu l'appeler ?</h3><p>Il te regarde. Il attend un prénom.</p><input class="name" maxlength="14" value="${esc(this.s.name)}" aria-label="Prénom"><div class="choices"><button class="btn big">${ICON.sparkle}<span>C'est son prénom</span></button></div>`;
    w.appendChild(c); requestAnimationFrame(() => w.classList.add('on'));
    const inp = $('input', c); const go = () => { const v = inp.value.trim() || 'Mochi'; this.s.name = v; this.s.named = true; haptic('strong'); this.audio.unlock(); this.audio.play('gift'); w.classList.remove('on'); this.modal = null; setTimeout(() => { w.className = 'modal-wrap hidden'; onDone(); }, 380); };
    $('button', c).onclick = go; inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
  }
}
